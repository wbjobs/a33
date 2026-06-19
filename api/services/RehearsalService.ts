import type {
  RehearsalStart,
  RehearsalPause,
  RehearsalStop,
  BPMUpdate,
  RoomStatus,
} from '../../shared/index.js';
import { MESSAGE_TYPES, WSMessage } from '../../shared/index.js';
import { roomService } from './RoomService.js';

export class RehearsalService {
  startRehearsal(roomId: string, delayMs: number = 2000): boolean {
    const room = roomService.getRoom(roomId);
    if (!room) return false;

    const startTime = Date.now() + delayMs;
    roomService.startRehearsal(roomId, startTime);

    const startMessage: RehearsalStart = {
      startTime,
      bpm: room.bpm,
      beatsPerMeasure: room.beatsPerMeasure,
    };

    const message: WSMessage<RehearsalStart> = {
      type: MESSAGE_TYPES.REHEARSAL_START,
      data: startMessage,
      timestamp: Date.now(),
    };

    roomService.broadcastToRoom(roomId, JSON.stringify(message));
    this.broadcastRoomStatus(roomId);
    return true;
  }

  pauseRehearsal(roomId: string): boolean {
    const room = roomService.getRoom(roomId);
    if (!room) return false;

    roomService.pauseRehearsal(roomId);

    const pauseMessage: RehearsalPause = {
      pausedAt: Date.now(),
    };

    const message: WSMessage<RehearsalPause> = {
      type: MESSAGE_TYPES.REHEARSAL_PAUSE,
      data: pauseMessage,
      timestamp: Date.now(),
    };

    roomService.broadcastToRoom(roomId, JSON.stringify(message));
    this.broadcastRoomStatus(roomId);
    return true;
  }

  stopRehearsal(roomId: string): boolean {
    const room = roomService.getRoom(roomId);
    if (!room) return false;

    roomService.stopRehearsal(roomId);

    const stopMessage: RehearsalStop = {
      stoppedAt: Date.now(),
    };

    const message: WSMessage<RehearsalStop> = {
      type: MESSAGE_TYPES.REHEARSAL_STOP,
      data: stopMessage,
      timestamp: Date.now(),
    };

    roomService.broadcastToRoom(roomId, JSON.stringify(message));
    this.broadcastRoomStatus(roomId);
    return true;
  }

  updateBPM(roomId: string, bpm: number): boolean {
    const room = roomService.getRoom(roomId);
    if (!room) return false;

    roomService.setBPM(roomId, bpm);

    const bpmMessage: BPMUpdate = { bpm };
    const message: WSMessage<BPMUpdate> = {
      type: MESSAGE_TYPES.BPM_UPDATE,
      data: bpmMessage,
      timestamp: Date.now(),
    };

    roomService.broadcastToRoom(roomId, JSON.stringify(message));
    this.broadcastRoomStatus(roomId);
    return true;
  }

  broadcastRoomStatus(roomId: string): void {
    const room = roomService.getRoom(roomId);
    if (!room) return;

    const status: RoomStatus = {
      clients: roomService.getClientsStatus(roomId),
      isRehearsing: room.isRehearsing,
      bpm: room.bpm,
      currentScore: room.currentScore,
    };

    const message: WSMessage<RoomStatus> = {
      type: MESSAGE_TYPES.ROOM_STATUS,
      data: status,
      timestamp: Date.now(),
    };

    roomService.broadcastToRoom(roomId, JSON.stringify(message));
  }
}

export const rehearsalService = new RehearsalService();
