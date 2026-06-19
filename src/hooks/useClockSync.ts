import { useState, useEffect, useRef, useCallback } from 'react';
import {
  MESSAGE_TYPES,
  type TimeSyncResponse,
  type WSMessage,
} from '../../shared/index.js';
import { ClockSyncService } from '../utils/syncUtils.js';

interface UseClockSyncOptions {
  sendMessage: (type: string, data: unknown) => void;
  clientId: string;
  enabled?: boolean;
  lastMessage?: WSMessage | null;
}

interface SyncResult {
  offset: number;
  rtt: number;
  lastSyncTime: number;
  isSynchronized: boolean;
  syncQuality: 'excellent' | 'good' | 'fair' | 'poor';
}

const SAMPLE_COUNT = 8;
const SYNC_INTERVAL = 2000;

export function useClockSync({
  sendMessage,
  clientId,
  enabled = true,
  lastMessage,
}: UseClockSyncOptions): SyncResult {
  const [offset, setOffset] = useState(0);
  const [rtt, setRTT] = useState(0);
  const [lastSyncTime, setLastSyncTime] = useState(0);
  const [isSynchronized, setIsSynchronized] = useState(false);

  const offsetSamples = useRef<number[]>([]);
  const rttSamples = useRef<number[]>([]);
  const syncIntervalRef = useRef<number | null>(null);
  const sendMessageRef = useRef(sendMessage);
  sendMessageRef.current = sendMessage;

  const calculateSyncQuality = useCallback((rttValue: number, offsetValue: number): 'excellent' | 'good' | 'fair' | 'poor' => {
    if (rttValue < 50 && Math.abs(offsetValue) < 10) return 'excellent';
    if (rttValue < 100 && Math.abs(offsetValue) < 20) return 'good';
    if (rttValue < 200 && Math.abs(offsetValue) < 50) return 'fair';
    return 'poor';
  }, []);

  const syncQuality = calculateSyncQuality(rtt, offset);

  const sendSyncRequest = useCallback(() => {
    if (!enabled || !clientId) return;

    const t1 = Date.now();
    sendMessageRef.current(MESSAGE_TYPES.TIME_SYNC_REQUEST, {
      clientId,
      t1,
    });
  }, [enabled, clientId]);

  useEffect(() => {
    if (!lastMessage) return;
    if (lastMessage.type !== MESSAGE_TYPES.TIME_SYNC_RESPONSE) return;

    const response = lastMessage.data as TimeSyncResponse;
    const t4 = Date.now();
    const { t1, t2, t3 } = response;

    const result = ClockSyncService.calculateOffsetAndRTT(t1, t2, t3, t4);

    offsetSamples.current.push(result.offset);
    rttSamples.current.push(result.rtt);

    if (offsetSamples.current.length > SAMPLE_COUNT) {
      offsetSamples.current.shift();
    }
    if (rttSamples.current.length > SAMPLE_COUNT) {
      rttSamples.current.shift();
    }

    const filteredOffset = ClockSyncService.medianFilter(offsetSamples.current);
    const filteredRTT = ClockSyncService.medianFilter(rttSamples.current);

    setOffset(filteredOffset);
    setRTT(filteredRTT);
    setLastSyncTime(Date.now());

    if (offsetSamples.current.length >= 4) {
      setIsSynchronized(true);
    }
  }, [lastMessage]);

  useEffect(() => {
    if (!enabled) {
      if (syncIntervalRef.current) {
        clearInterval(syncIntervalRef.current);
        syncIntervalRef.current = null;
      }
      return;
    }

    sendSyncRequest();

    syncIntervalRef.current = window.setInterval(() => {
      sendSyncRequest();
    }, SYNC_INTERVAL);

    return () => {
      if (syncIntervalRef.current) {
        clearInterval(syncIntervalRef.current);
        syncIntervalRef.current = null;
      }
    };
  }, [enabled, sendSyncRequest]);

  return {
    offset,
    rtt,
    lastSyncTime,
    isSynchronized,
    syncQuality,
  };
}
