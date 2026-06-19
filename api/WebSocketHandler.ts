import { WebSocketServer, type WebSocket } from 'ws';
import type { Server } from 'http';
import {
  MESSAGE_TYPES,
  type WSMessage,
  type JoinRoomRequest,
  type JoinRoomResponse,
  type TimeSyncRequest,
  type TimeSyncResponse,
  type ScorePublish,
  type BPMUpdate,
  type ClientStatus,
  generateId,
} from '../shared/index.js';
import { roomService } from './services/RoomService.js';
import { ClockSyncService } from './services/ClockSyncService.js';
import { scoreService } from './services/ScoreService.js';
import { rehearsalService } from './services/RehearsalService.js';

interface ClientInfo {
  clientId: string;
  ws: WebSocket;
  roomId?: string;
  role?: 'conductor' | 'player';
  name?: string;
  offsetSamples: number[];
  rttSamples: number[];
  currentOffset: number;
  currentRTT: number;
  lastPingTime: number;
}

const clients = new Map<string, ClientInfo>();

export function setupWebSocket(server: Server): void {
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws: WebSocket, request) => {
    console.log('New WebSocket connection from:', request.socket.remoteAddress, 'URL:', request.url);
    const clientId = generateId();
    const clientInfo: ClientInfo = {
      clientId,
      ws,
      offsetSamples: [],
      rttSamples: [],
      currentOffset: 0,
      currentRTT: 0,
      lastPingTime: Date.now(),
    };
    clients.set(clientId, clientInfo);
    console.log('Client connected:', clientId, 'Total clients:', clients.size);

    ws.on('message', (data: Buffer) => {
      try {
        const message: WSMessage = JSON.parse(data.toString());
        handleMessage(clientId, message, ws);
      } catch (e) {
        console.error('Error parsing message:', e);
      }
    });

    ws.on('close', (code, reason) => {
      console.log('Client disconnected:', clientId, 'code:', code, 'reason:', reason.toString());
      handleDisconnect(clientId);
    });

    ws.on('error', (error) => {
      console.error('WebSocket error for client', clientId, ':', error);
    });

    ws.on('pong', () => {
      const client = clients.get(clientId);
      if (client) {
        client.lastPingTime = Date.now();
      }
    });

    // 不立即发送消息，等客户端先发 JOIN_ROOM 消息后再回复
  });

  setInterval(() => {
    for (const client of clients.values()) {
      if (Date.now() - client.lastPingTime > 60000) {
        client.ws.terminate();
        handleDisconnect(client.clientId);
      } else {
        try {
          client.ws.ping();
        } catch (e) {
          // ignore
        }
      }
    }
  }, 30000);

  console.log('WebSocket server ready');
}

function handleMessage(clientId: string, message: WSMessage, ws: WebSocket): void {
  const client = clients.get(clientId);
  if (!client) return;

  switch (message.type) {
    case MESSAGE_TYPES.TIME_SYNC_REQUEST:
      handleTimeSyncRequest(client, message.data as TimeSyncRequest, ws);
      break;
    case MESSAGE_TYPES.JOIN_ROOM:
      handleJoinRoom(client, message.data as JoinRoomRequest, ws);
      break;
    case MESSAGE_TYPES.SCORE_PUBLISH:
      handleScorePublish(client, message.data as ScorePublish);
      break;
    case MESSAGE_TYPES.REHEARSAL_START:
      handleRehearsalStart(client);
      break;
    case MESSAGE_TYPES.REHEARSAL_PAUSE:
      handleRehearsalPause(client);
      break;
    case MESSAGE_TYPES.REHEARSAL_STOP:
      handleRehearsalStop(client);
      break;
    case MESSAGE_TYPES.BPM_UPDATE:
      handleBPMUpdate(client, message.data as BPMUpdate);
      break;
    case MESSAGE_TYPES.CLIENT_STATUS:
      handleClientStatus(client, message.data as ClientStatus);
      break;
    case MESSAGE_TYPES.PING:
      sendMessage(ws, MESSAGE_TYPES.PONG, { timestamp: Date.now() });
      break;
    default:
      console.log('Unknown message type:', message.type);
  }
}

function handleTimeSyncRequest(
  client: ClientInfo,
  request: TimeSyncRequest,
  ws: WebSocket
): void {
  const t2 = Date.now();
  const response: TimeSyncResponse = {
    clientId: request.clientId,
    t1: request.t1,
    t2: t2,
    t3: Date.now(),
  };
  sendMessage(ws, MESSAGE_TYPES.TIME_SYNC_RESPONSE, response);
}

function handleJoinRoom(
  client: ClientInfo,
  request: JoinRoomRequest,
  ws: WebSocket
): void {
  const { roomId, role, password, name } = request;

  if (client.roomId) {
    roomService.removeClient(client.roomId, client.clientId);
  }

  let room = roomService.getRoom(roomId);

  if (role === 'conductor') {
    if (!room) {
      room = roomService.createRoom(roomId, password);
    } else if (room.password && room.password !== password) {
      sendMessage(ws, MESSAGE_TYPES.JOIN_ROOM_RESPONSE, {
        success: false,
        roomId,
        clientId: client.clientId,
        bpm: 120,
        beatsPerMeasure: 4,
        error: '房间密码错误',
      } as JoinRoomResponse);
      return;
    }

    if (!roomService.setConductor(roomId, client.clientId, name, ws)) {
      sendMessage(ws, MESSAGE_TYPES.JOIN_ROOM_RESPONSE, {
        success: false,
        roomId,
        clientId: client.clientId,
        bpm: 120,
        beatsPerMeasure: 4,
        error: '该房间已有指挥家',
      } as JoinRoomResponse);
      return;
    }

    roomService.addPlayer(roomId, client.clientId, name, ws);
  } else {
    if (!room) {
      sendMessage(ws, MESSAGE_TYPES.JOIN_ROOM_RESPONSE, {
        success: false,
        roomId,
        clientId: client.clientId,
        bpm: 120,
        beatsPerMeasure: 4,
        error: '房间不存在，请先由指挥家创建',
      } as JoinRoomResponse);
      return;
    }
    roomService.addPlayer(roomId, client.clientId, name, ws);
  }

  client.roomId = roomId;
  client.role = role;
  client.name = name;

  const existingScore = scoreService.getCurrentScore(roomId);
  const currentRoom = roomService.getRoom(roomId);

  sendMessage(ws, MESSAGE_TYPES.JOIN_ROOM_RESPONSE, {
    success: true,
    roomId,
    clientId: client.clientId,
    existingScore,
    bpm: currentRoom?.bpm || 120,
    beatsPerMeasure: currentRoom?.beatsPerMeasure || 4,
  } as JoinRoomResponse);

  const joinedMessage = {
    clientId: client.clientId,
    role,
    name,
  };
  roomService.broadcastToRoom(roomId, JSON.stringify({
    type: MESSAGE_TYPES.CLIENT_JOINED,
    data: joinedMessage,
    timestamp: Date.now(),
  }), client.clientId);

  rehearsalService.broadcastRoomStatus(roomId);
}

function handleScorePublish(client: ClientInfo, publish: ScorePublish): void {
  if (client.role !== 'conductor' || !client.roomId) return;
  scoreService.publishScore(client.roomId, publish.score);
  rehearsalService.broadcastRoomStatus(client.roomId);
}

function handleRehearsalStart(client: ClientInfo): void {
  if (client.role !== 'conductor' || !client.roomId) return;
  rehearsalService.startRehearsal(client.roomId, 2000);
}

function handleRehearsalPause(client: ClientInfo): void {
  if (client.role !== 'conductor' || !client.roomId) return;
  rehearsalService.pauseRehearsal(client.roomId);
}

function handleRehearsalStop(client: ClientInfo): void {
  if (client.role !== 'conductor' || !client.roomId) return;
  rehearsalService.stopRehearsal(client.roomId);
}

function handleBPMUpdate(client: ClientInfo, update: BPMUpdate): void {
  if (client.role !== 'conductor' || !client.roomId) return;
  rehearsalService.updateBPM(client.roomId, update.bpm);
}

function handleClientStatus(client: ClientInfo, status: ClientStatus): void {
  if (!client.roomId) return;

  client.offsetSamples.push(status.offset);
  client.rttSamples.push(status.rtt);
  if (client.offsetSamples.length > 8) client.offsetSamples.shift();
  if (client.rttSamples.length > 8) client.rttSamples.shift();

  client.currentOffset = ClockSyncService.medianFilter(client.offsetSamples);
  client.currentRTT = ClockSyncService.medianFilter(client.rttSamples);

  roomService.updatePlayerSync(
    client.roomId,
    client.clientId,
    client.currentOffset,
    client.currentRTT
  );

  rehearsalService.broadcastRoomStatus(client.roomId);
}

function handleDisconnect(clientId: string): void {
  const client = clients.get(clientId);
  if (client && client.roomId) {
    roomService.removeClient(client.roomId, clientId);
    roomService.broadcastToRoom(client.roomId, JSON.stringify({
      type: MESSAGE_TYPES.CLIENT_LEFT,
      data: { clientId },
      timestamp: Date.now(),
    }));
    rehearsalService.broadcastRoomStatus(client.roomId);
  }
  clients.delete(clientId);
}

function sendMessage<T>(ws: WebSocket, type: string, data: T): void {
  if (ws.readyState === 1) {
    const message: WSMessage<T> = {
      type,
      data,
      timestamp: Date.now(),
    };
    ws.send(JSON.stringify(message));
  }
}
