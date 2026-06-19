export interface Note {
  id: string;
  pitch: string;
  duration: number;
  measure: number;
  position: number;
  x: number;
  y: number;
  ledgerLines?: number;
  accidental?: 'sharp' | 'flat' | 'natural';
  dot?: boolean;
}

export interface Clef {
  type: 'treble' | 'bass' | 'alto' | 'tenor';
  x: number;
}

export interface KeySignature {
  sharps?: number;
  flats?: number;
}

export interface TimeSignature {
  beats: number;
  noteValue: number;
}

export interface ScoreData {
  id: string;
  title: string;
  clef: Clef;
  keySignature: KeySignature;
  timeSignature: TimeSignature;
  measures: number;
  notes: Note[];
  createdAt: number;
  updatedAt: number;
}

export interface WSMessage<T = unknown> {
  type: string;
  data: T;
  timestamp: number;
}

export interface TimeSyncRequest {
  clientId: string;
  t1: number;
}

export interface TimeSyncResponse {
  clientId: string;
  t1: number;
  t2: number;
  t3: number;
}

export interface JoinRoomRequest {
  roomId: string;
  role: 'conductor' | 'player';
  password?: string;
  name: string;
}

export interface JoinRoomResponse {
  success: boolean;
  roomId: string;
  clientId: string;
  existingScore?: ScoreData;
  bpm: number;
  beatsPerMeasure: number;
  error?: string;
}

export interface ClientJoined {
  clientId: string;
  role: string;
  name: string;
}

export interface ClientLeft {
  clientId: string;
}

export interface ScorePublish {
  score: ScoreData;
  publishedAt: number;
}

export interface RehearsalStart {
  startTime: number;
  bpm: number;
  beatsPerMeasure: number;
}

export interface RehearsalPause {
  pausedAt: number;
}

export interface RehearsalStop {
  stoppedAt: number;
}

export interface BPMUpdate {
  bpm: number;
}

export interface ClientStatus {
  clientId: string;
  name: string;
  offset: number;
  rtt: number;
  isPlaying: boolean;
  currentBeat: number;
}

export interface RoomStatus {
  clients: ClientStatus[];
  isRehearsing: boolean;
  bpm: number;
  currentScore?: ScoreData;
}

export const MESSAGE_TYPES = {
  TIME_SYNC_REQUEST: 'time_sync_request',
  TIME_SYNC_RESPONSE: 'time_sync_response',
  JOIN_ROOM: 'join_room',
  JOIN_ROOM_RESPONSE: 'join_room_response',
  CLIENT_JOINED: 'client_joined',
  CLIENT_LEFT: 'client_left',
  SCORE_PUBLISH: 'score_publish',
  REHEARSAL_START: 'rehearsal_start',
  REHEARSAL_PAUSE: 'rehearsal_pause',
  REHEARSAL_STOP: 'rehearsal_stop',
  BPM_UPDATE: 'bpm_update',
  CLIENT_STATUS: 'client_status',
  ROOM_STATUS: 'room_status',
  PING: 'ping',
  PONG: 'pong',
} as const;

export function generateId(): string {
  return Math.random().toString(36).substring(2, 15);
}
