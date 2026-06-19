import type { WebSocket } from 'ws';
import type { ClientStatus, ScoreData } from '../../shared/index.js';

interface PlayerState {
  clientId: string;
  name: string;
  ws: WebSocket;
  offset: number;
  rtt: number;
  lastSyncTime: number;
}

interface ConductorState {
  clientId: string;
  name: string;
  ws: WebSocket;
}

export interface RoomState {
  id: string;
  password?: string;
  conductor?: ConductorState;
  players: Map<string, PlayerState>;
  currentScore?: ScoreData;
  isRehearsing: boolean;
  bpm: number;
  startTime?: number;
  beatsPerMeasure: number;
}

export class RoomService {
  private rooms: Map<string, RoomState> = new Map();

  createRoom(roomId: string, password?: string): RoomState {
    const room: RoomState = {
      id: roomId,
      password,
      players: new Map(),
      isRehearsing: false,
      bpm: 120,
      beatsPerMeasure: 4,
    };
    this.rooms.set(roomId, room);
    return room;
  }

  getRoom(roomId: string): RoomState | undefined {
    return this.rooms.get(roomId);
  }

  hasRoom(roomId: string): boolean {
    return this.rooms.has(roomId);
  }

  setConductor(roomId: string, clientId: string, name: string, ws: WebSocket): boolean {
    const room = this.rooms.get(roomId);
    if (!room || room.conductor) return false;
    room.conductor = { clientId, name, ws };
    return true;
  }

  addPlayer(roomId: string, clientId: string, name: string, ws: WebSocket): boolean {
    const room = this.rooms.get(roomId);
    if (!room) return false;
    room.players.set(clientId, {
      clientId,
      name,
      ws,
      offset: 0,
      rtt: 0,
      lastSyncTime: Date.now(),
    });
    return true;
  }

  removeClient(roomId: string, clientId: string): void {
    const room = this.rooms.get(roomId);
    if (!room) return;
    if (room.conductor?.clientId === clientId) {
      delete room.conductor;
    }
    room.players.delete(clientId);
    if (!room.conductor && room.players.size === 0) {
      this.rooms.delete(roomId);
    }
  }

  updatePlayerSync(roomId: string, clientId: string, offset: number, rtt: number): void {
    const room = this.rooms.get(roomId);
    if (!room) return;
    const player = room.players.get(clientId);
    if (player) {
      player.offset = offset;
      player.rtt = rtt;
      player.lastSyncTime = Date.now();
    }
    if (room.conductor?.clientId === clientId && room.conductor) {
      const playerState = room.players.get(clientId);
      if (playerState) {
        playerState.offset = offset;
        playerState.rtt = rtt;
      }
    }
  }

  setScore(roomId: string, score: ScoreData): void {
    const room = this.rooms.get(roomId);
    if (room) {
      room.currentScore = score;
    }
  }

  setBPM(roomId: string, bpm: number): void {
    const room = this.rooms.get(roomId);
    if (room) {
      room.bpm = bpm;
    }
  }

  startRehearsal(roomId: string, startTime: number): void {
    const room = this.rooms.get(roomId);
    if (room) {
      room.isRehearsing = true;
      room.startTime = startTime;
    }
  }

  pauseRehearsal(roomId: string): void {
    const room = this.rooms.get(roomId);
    if (room) {
      room.isRehearsing = false;
    }
  }

  stopRehearsal(roomId: string): void {
    const room = this.rooms.get(roomId);
    if (room) {
      room.isRehearsing = false;
      delete room.startTime;
    }
  }

  getClientsStatus(roomId: string): ClientStatus[] {
    const room = this.rooms.get(roomId);
    if (!room) return [];
    const statuses: ClientStatus[] = [];
    if (room.conductor) {
      const playerState = room.players.get(room.conductor.clientId);
      statuses.push({
        clientId: room.conductor.clientId,
        name: room.conductor.name + ' (指挥)',
        offset: playerState?.offset || 0,
        rtt: playerState?.rtt || 0,
        isPlaying: room.isRehearsing,
        currentBeat: 0,
      });
    }
    for (const player of room.players.values()) {
      if (player.clientId !== room.conductor?.clientId) {
        statuses.push({
          clientId: player.clientId,
          name: player.name,
          offset: player.offset,
          rtt: player.rtt,
          isPlaying: room.isRehearsing,
          currentBeat: 0,
        });
      }
    }
    return statuses;
  }

  broadcastToRoom(roomId: string, message: string, excludeClientId?: string): void {
    const room = this.rooms.get(roomId);
    if (!room) return;
    if (room.conductor && room.conductor.clientId !== excludeClientId) {
      if (room.conductor.ws.readyState === 1) {
        room.conductor.ws.send(message);
      }
    }
    for (const player of room.players.values()) {
      if (player.clientId !== excludeClientId && player.ws.readyState === 1) {
        player.ws.send(message);
      }
    }
  }

  getClientRoomId(clientId: string): string | undefined {
    for (const [roomId, room] of this.rooms) {
      if (room.conductor?.clientId === clientId) return roomId;
      if (room.players.has(clientId)) return roomId;
    }
    return undefined;
  }

  getAllRooms(): string[] {
    return Array.from(this.rooms.keys());
  }
}

export const roomService = new RoomService();
