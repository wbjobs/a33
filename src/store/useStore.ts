import { create } from 'zustand';
import type { ScoreData, ClientStatus, RoomStatus } from '../../shared/index.js';

interface AppState {
  clientId: string;
  role: 'conductor' | 'player' | null;
  name: string;
  roomId: string;
  isConnected: boolean;
  isJoined: boolean;
  bpm: number;
  beatsPerMeasure: number;
  isRehearsing: boolean;
  currentScore: ScoreData | null;
  clients: ClientStatus[];
  error: string | null;

  setClientId: (id: string) => void;
  setRole: (role: 'conductor' | 'player' | null) => void;
  setName: (name: string) => void;
  setRoomId: (id: string) => void;
  setConnected: (connected: boolean) => void;
  setJoined: (joined: boolean) => void;
  setBPM: (bpm: number) => void;
  setBeatsPerMeasure: (beats: number) => void;
  setRehearsing: (rehearsing: boolean) => void;
  setCurrentScore: (score: ScoreData | null) => void;
  setClients: (clients: ClientStatus[]) => void;
  setError: (error: string | null) => void;
  updateClientStatus: (status: ClientStatus) => void;
  reset: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  clientId: '',
  role: null,
  name: '',
  roomId: '',
  isConnected: false,
  isJoined: false,
  bpm: 120,
  beatsPerMeasure: 4,
  isRehearsing: false,
  currentScore: null,
  clients: [],
  error: null,

  setClientId: (id) => set({ clientId: id }),
  setRole: (role) => set({ role }),
  setName: (name) => set({ name }),
  setRoomId: (id) => set({ roomId: id }),
  setConnected: (connected) => set({ isConnected: connected }),
  setJoined: (joined) => set({ isJoined: joined }),
  setBPM: (bpm) => set({ bpm }),
  setBeatsPerMeasure: (beats) => set({ beatsPerMeasure: beats }),
  setRehearsing: (rehearsing) => set({ isRehearsing: rehearsing }),
  setCurrentScore: (score) => set({ currentScore: score }),
  setClients: (clients) => set({ clients }),
  setError: (error) => set({ error }),
  updateClientStatus: (status) =>
    set((state) => {
      const clients = state.clients.map((c) =>
        c.clientId === status.clientId ? { ...c, ...status } : c
      );
      if (!clients.find((c) => c.clientId === status.clientId)) {
        clients.push(status);
      }
      return { clients };
    }),
  reset: () =>
    set({
      role: null,
      roomId: '',
      isJoined: false,
      isRehearsing: false,
      currentScore: null,
      clients: [],
      error: null,
    }),
}));
