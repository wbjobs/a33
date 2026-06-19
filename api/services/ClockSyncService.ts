import type { WebSocket } from 'ws';
import { MESSAGE_TYPES, TimeSyncRequest, TimeSyncResponse, WSMessage } from '../../shared/index.js';

export class ClockSyncService {
  handleTimeSyncRequest(
    ws: WebSocket,
    request: TimeSyncRequest
  ): void {
    const t2 = Date.now();
    const response: TimeSyncResponse = {
      clientId: request.clientId,
      t1: request.t1,
      t2: t2,
      t3: Date.now(),
    };

    const message: WSMessage<TimeSyncResponse> = {
      type: MESSAGE_TYPES.TIME_SYNC_RESPONSE,
      data: response,
      timestamp: Date.now(),
    };

    if (ws.readyState === 1) {
      ws.send(JSON.stringify(message));
    }
  }

  static calculateOffsetAndRTT(t1: number, t2: number, t3: number, t4: number): {
    offset: number;
    rtt: number;
  } {
    const offset = ((t2 - t1) + (t3 - t4)) / 2;
    const rtt = (t4 - t1) - (t3 - t2);
    return { offset, rtt };
  }

  static medianFilter(samples: number[]): number {
    if (samples.length === 0) return 0;
    const sorted = [...samples].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    if (sorted.length % 2 === 0) {
      return (sorted[mid - 1] + sorted[mid]) / 2;
    }
    return sorted[mid];
  }
}

export const clockSyncService = new ClockSyncService();
