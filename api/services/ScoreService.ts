import type { ScoreData, ScorePublish } from '../../shared/index.js';
import { MESSAGE_TYPES, WSMessage } from '../../shared/index.js';
import { roomService } from './RoomService.js';

export class ScoreService {
  publishScore(roomId: string, score: ScoreData): boolean {
    const room = roomService.getRoom(roomId);
    if (!room) return false;

    roomService.setScore(roomId, score);

    const publishMessage: ScorePublish = {
      score,
      publishedAt: Date.now(),
    };

    const message: WSMessage<ScorePublish> = {
      type: MESSAGE_TYPES.SCORE_PUBLISH,
      data: publishMessage,
      timestamp: Date.now(),
    };

    roomService.broadcastToRoom(roomId, JSON.stringify(message));
    return true;
  }

  getCurrentScore(roomId: string): ScoreData | undefined {
    return roomService.getRoom(roomId)?.currentScore;
  }
}

export const scoreService = new ScoreService();
