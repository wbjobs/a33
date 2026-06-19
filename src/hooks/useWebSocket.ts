import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import type { WSMessage } from '../../shared/index.js';

interface UseWebSocketOptions {
  url?: string;
  autoConnect?: boolean;
  onMessage?: (message: WSMessage) => void;
  onOpen?: () => void;
  onClose?: () => void;
  onError?: (error: Event) => void;
}

interface UseWebSocketResult {
  sendMessage: (type: string, data: unknown) => void;
  isConnected: boolean;
  isConnecting: boolean;
  reconnect: () => void;
  close: () => void;
  lastMessage: WSMessage | null;
}

export function useWebSocket({
  url,
  autoConnect = true,
  onMessage,
  onOpen,
  onClose,
  onError,
}: UseWebSocketOptions = {}): UseWebSocketResult {
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [lastMessage, setLastMessage] = useState<WSMessage | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const messageQueue = useRef<{ type: string; data: unknown }[]>([]);
  const reconnectAttempts = useRef(0);
  const shouldReconnect = useRef(true);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onMessageRef = useRef(onMessage);
  const onOpenRef = useRef(onOpen);
  const onCloseRef = useRef(onClose);
  const onErrorRef = useRef(onError);
  onMessageRef.current = onMessage;
  onOpenRef.current = onOpen;
  onCloseRef.current = onClose;
  onErrorRef.current = onError;

  const wsUrl = useMemo(() => {
    if (url) return url;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const hostname = window.location.hostname;
    const devPort = '3002';
    const isDev = window.location.port === '5173' || window.location.port === '5174';
    if (isDev) {
      return `${protocol}//${hostname}:${devPort}/ws`;
    }
    const host = window.location.host;
    return `${protocol}//${host}/ws`;
  }, [url]);

  const sendMessage = useCallback((type: string, data: unknown) => {
    const message: WSMessage = {
      type,
      data,
      timestamp: Date.now(),
    };
    const messageStr = JSON.stringify(message);

    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(messageStr);
    } else {
      messageQueue.current.push({ type, data });
    }
  }, []);

  const flushQueue = useCallback(() => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    while (messageQueue.current.length > 0) {
      const msg = messageQueue.current.shift();
      if (msg) {
        sendMessage(msg.type, msg.data);
      }
    }
  }, [sendMessage]);

  const connect = useCallback(() => {
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }

    if (wsRef.current) {
      shouldReconnect.current = false;
      wsRef.current.close();
      wsRef.current = null;
    }

    setIsConnecting(true);
    shouldReconnect.current = true;

    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setIsConnected(true);
      setIsConnecting(false);
      reconnectAttempts.current = 0;
      flushQueue();
      onOpenRef.current?.();
    };

    ws.onmessage = (event) => {
      try {
        const message: WSMessage = JSON.parse(event.data);
        setLastMessage(message);
        onMessageRef.current?.(message);
      } catch (e) {
        console.error('Error parsing WebSocket message:', e);
      }
    };

    ws.onclose = (event) => {
      if (wsRef.current !== ws) return;

      setIsConnected(false);
      setIsConnecting(false);
      onCloseRef.current?.();

      if (shouldReconnect.current && reconnectAttempts.current < 10) {
        reconnectAttempts.current++;
        const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 30000);
        reconnectTimerRef.current = setTimeout(connect, delay);
      }
    };

    ws.onerror = (event) => {
      if (wsRef.current !== ws) return;
      onErrorRef.current?.(event);
    };
  }, [wsUrl, flushQueue]);

  const reconnect = useCallback(() => {
    reconnectAttempts.current = 0;
    connect();
  }, [connect]);

  const close = useCallback(() => {
    shouldReconnect.current = false;
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setIsConnected(false);
    setIsConnecting(false);
  }, []);

  useEffect(() => {
    if (autoConnect) {
      connect();
    }
    return () => {
      close();
    };
  }, [autoConnect, connect, close]);

  return {
    sendMessage,
    isConnected,
    isConnecting,
    reconnect,
    close,
    lastMessage,
  };
}
