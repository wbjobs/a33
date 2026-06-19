import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Crown, LogOut, CheckCircle2 } from 'lucide-react';
import { StaffRenderer } from '../components/StaffRenderer.js';
import { Toolbar } from '../components/conductor/Toolbar.js';
import { DeviceMonitor } from '../components/conductor/DeviceMonitor.js';
import { useWebSocket } from '../hooks/useWebSocket.js';
import { useClockSync } from '../hooks/useClockSync.js';
import { useMetronome } from '../hooks/useMetronome.js';
import { useAppStore } from '../store/useStore.js';
import { createDefaultScore, createSampleScore } from '../utils/music.js';
import type { Note, ScoreData, WSMessage, JoinRoomResponse, RehearsalStart, ScorePublish, RoomStatus, ClientStatus } from '../../shared/index.js';
import { MESSAGE_TYPES } from '../../shared/index.js';

export const Conductor: React.FC = () => {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();

  const [score, setScore] = useState<ScoreData>(createDefaultScore());
  const [selectedDuration, setSelectedDuration] = useState(4);
  const [toast, setToast] = useState<string | null>(null);

  const {
    clientId,
    name,
    bpm,
    isRehearsing,
    beatsPerMeasure,
    clients,
    setClientId,
    setBPM,
    setRehearsing,
    setCurrentScore,
    setClients,
    setError,
    reset,
  } = useAppStore();

  const nameRef = useRef(localStorage.getItem('rehearsal_name') || '指挥家');
  const passwordRef = useRef(localStorage.getItem('rehearsal_password') || '');

  const showToast = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 3000);
  }, []);

  const { sendMessage, isConnected, lastMessage } = useWebSocket({
    onMessage: (message) => {
      // 只处理不依赖metronome的消息
      switch (message.type) {
        case MESSAGE_TYPES.JOIN_ROOM_RESPONSE: {
          const data = message.data as JoinRoomResponse;
          if (data.success) {
            setClientId(data.clientId);
            setBPM(data.bpm);
            if (data.existingScore) {
              setScore(data.existingScore);
              setCurrentScore(data.existingScore);
            }
          } else if (data.error) {
            setError(data.error);
            showToast(data.error);
          }
          break;
        }
        case MESSAGE_TYPES.ROOM_STATUS: {
          const data = message.data as RoomStatus;
          setClients(data.clients);
          setRehearsing(data.isRehearsing);
          setBPM(data.bpm);
          if (data.currentScore) {
            setScore(data.currentScore);
            setCurrentScore(data.currentScore);
          }
          break;
        }
        case MESSAGE_TYPES.CLIENT_STATUS: {
          const data = message.data as ClientStatus;
          useAppStore.getState().updateClientStatus(data);
          break;
        }
        case MESSAGE_TYPES.BPM_UPDATE: {
          const data = message.data as { bpm: number };
          setBPM(data.bpm);
          break;
        }
      }
    },
  });

  const hasJoinedRef = useRef(false);
  useEffect(() => {
    if (isConnected && !hasJoinedRef.current) {
      hasJoinedRef.current = true;
      const request = {
        roomId: roomId!,
        role: 'conductor' as const,
        name: nameRef.current,
        password: passwordRef.current || undefined,
      };
      sendMessage(MESSAGE_TYPES.JOIN_ROOM, request);
    }
  }, [isConnected, roomId, sendMessage]);

  const syncResult = useClockSync({
    sendMessage,
    clientId,
    enabled: isConnected,
    lastMessage,
  });

  const metronome = useMetronome({
    bpm,
    beatsPerMeasure,
    clockOffset: syncResult.offset,
  });

  // 处理依赖metronome的消息
  useEffect(() => {
    if (!lastMessage) return;
    switch (lastMessage.type) {
      case MESSAGE_TYPES.REHEARSAL_START: {
        const data = lastMessage.data as RehearsalStart;
        metronome.startAt(data.startTime);
        setRehearsing(true);
        break;
      }
      case MESSAGE_TYPES.REHEARSAL_STOP: {
        metronome.stop();
        setRehearsing(false);
        break;
      }
      case MESSAGE_TYPES.REHEARSAL_PAUSE: {
        metronome.pause();
        setRehearsing(false);
        break;
      }
    }
  }, [lastMessage, metronome, setRehearsing]);

  useEffect(() => {
    if (isConnected && syncResult.isSynchronized) {
      const status: ClientStatus = {
        clientId,
        name: nameRef.current,
        offset: syncResult.offset,
        rtt: syncResult.rtt,
        isPlaying: isRehearsing,
        currentBeat: metronome.currentBeat,
      };
      sendMessage(MESSAGE_TYPES.CLIENT_STATUS, status);
    }
  }, [syncResult.offset, syncResult.rtt, isConnected, syncResult.isSynchronized, clientId, isRehearsing, metronome.currentBeat, sendMessage]);

  useEffect(() => {
    if (!roomId) {
      navigate('/');
    }
  }, [roomId, navigate]);

  const handleNoteAdd = useCallback((note: Note) => {
    setScore((prev) => ({
      ...prev,
      notes: [...prev.notes, note],
      updatedAt: Date.now(),
    }));
  }, []);

  const handleNoteClick = useCallback((note: Note, e: React.MouseEvent) => {
    if (e.button === 2 || e.ctrlKey) {
      setScore((prev) => ({
        ...prev,
        notes: prev.notes.filter((n) => n.id !== note.id),
        updatedAt: Date.now(),
      }));
    }
  }, []);

  const handleNoteMove = useCallback((noteId: string, x: number, y: number) => {
    setScore((prev) => ({
      ...prev,
      notes: prev.notes.map((n) =>
        n.id === noteId
          ? { ...n, x, y }
          : n
      ),
      updatedAt: Date.now(),
    }));
  }, []);

  const handlePublish = useCallback(() => {
    const publish: ScorePublish = {
      score,
      publishedAt: Date.now(),
    };
    sendMessage(MESSAGE_TYPES.SCORE_PUBLISH, publish);
    setCurrentScore(score);
    showToast('乐谱已发布');
  }, [score, sendMessage, setCurrentScore, showToast]);

  const handleStart = useCallback(() => {
    sendMessage(MESSAGE_TYPES.REHEARSAL_START, {});
  }, [sendMessage]);

  const handlePause = useCallback(() => {
    sendMessage(MESSAGE_TYPES.REHEARSAL_PAUSE, {});
  }, [sendMessage]);

  const handleStop = useCallback(() => {
    sendMessage(MESSAGE_TYPES.REHEARSAL_STOP, {});
  }, [sendMessage]);

  const handleBPMChange = useCallback(
    (newBPM: number) => {
      setBPM(newBPM);
      sendMessage(MESSAGE_TYPES.BPM_UPDATE, { bpm: newBPM });
    },
    [setBPM, sendMessage]
  );

  const handleClear = useCallback(() => {
    setScore((prev) => ({
      ...prev,
      notes: [],
      updatedAt: Date.now(),
    }));
  }, []);

  const handleLoadSample = useCallback(() => {
    setScore(createSampleScore());
  }, []);

  const handleLogout = useCallback(() => {
    reset();
    localStorage.removeItem('rehearsal_role');
    localStorage.removeItem('rehearsal_name');
    localStorage.removeItem('rehearsal_room');
    localStorage.removeItem('rehearsal_password');
    navigate('/');
  }, [reset, navigate]);

  if (!roomId) {
    return <div className="text-white">无效的房间ID</div>;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1a1a2e] via-[#16213e] to-[#0f0f23]">
      {toast && (
        <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 bg-[#e9b44c] text-[#1a1a2e] px-6 py-3 rounded-lg font-medium shadow-lg flex items-center gap-2 animate-slideDown">
          <CheckCircle2 className="w-5 h-5" />
          {toast}
        </div>
      )}

      <header className="bg-[#16213e]/80 backdrop-blur-xl border-b border-[#e9b44c]/20 sticky top-0 z-40">
        <div className="max-w-[1920px] mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Crown className="w-6 h-6 text-[#e9b44c]" />
              <h1 className="text-xl font-bold text-white">指挥家控制台</h1>
            </div>
            <div className="h-6 w-px bg-gray-600" />
            <div>
              <span className="text-gray-400 text-sm">房间: </span>
              <span className="text-[#e9b44c] font-medium">{roomId}</span>
            </div>
            <div className="h-6 w-px bg-gray-600" />
            <div>
              <span className="text-gray-400 text-sm">指挥: </span>
              <span className="text-white font-medium">{nameRef.current}</span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div
              className={`flex items-center gap-2 px-3 py-1 rounded-full text-sm ${
                isConnected ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isConnected ? 'bg-green-400 animate-pulse' : 'bg-red-400'
                }`}
              />
              {isConnected ? '已连接' : '未连接'}
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 bg-[#1a1a2e] hover:bg-[#b83b5e] text-gray-300 hover:text-white rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
              退出
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1920px] mx-auto p-4">
        <div className="mb-4">
          <Toolbar
            bpm={bpm}
            onBPMChange={handleBPMChange}
            isRehearsing={isRehearsing}
            onStart={handleStart}
            onPause={handlePause}
            onStop={handleStop}
            onPublish={handlePublish}
            selectedDuration={selectedDuration}
            onDurationChange={setSelectedDuration}
            onClear={handleClear}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          <div className="lg:col-span-3 space-y-4">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-lg font-bold text-white">乐谱编辑器</h2>
              <button
                onClick={handleLoadSample}
                className="text-sm text-[#e9b44c] hover:text-[#d4a040] transition-colors"
              >
                加载示例乐谱
              </button>
            </div>
            <div className="bg-[#16213e] rounded-lg p-4 shadow-lg border border-[#e9b44c]/20">
              <div className="text-sm text-gray-400 mb-3">
                💡 提示：点击五线谱添加音符，拖拽移动音符位置，Ctrl+点击删除音符
              </div>
              <div className="overflow-x-auto">
                <StaffRenderer
                  score={score}
                  width={Math.max(1400, score.measures * 300 + 200)}
                  height={300}
                  editable={true}
                  selectedDuration={selectedDuration}
                  onNoteAdd={handleNoteAdd}
                  onNoteClick={handleNoteClick}
                  onNoteMove={handleNoteMove}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-[#16213e] rounded-lg p-4 border border-[#e9b44c]/20">
                <div className="text-sm text-gray-400 mb-1">小节数</div>
                <div className="text-2xl font-bold text-white">{score.measures}</div>
              </div>
              <div className="bg-[#16213e] rounded-lg p-4 border border-[#e9b44c]/20">
                <div className="text-sm text-gray-400 mb-1">音符数量</div>
                <div className="text-2xl font-bold text-white">{score.notes.length}</div>
              </div>
              <div className="bg-[#16213e] rounded-lg p-4 border border-[#e9b44c]/20">
                <div className="text-sm text-gray-400 mb-1">时钟偏移</div>
                <div className="text-2xl font-bold text-[#e9b44c]">{syncResult.offset.toFixed(1)}ms</div>
              </div>
              <div className="bg-[#16213e] rounded-lg p-4 border border-[#e9b44c]/20">
                <div className="text-sm text-gray-400 mb-1">网络延迟</div>
                <div className="text-2xl font-bold text-[#b83b5e]">{syncResult.rtt.toFixed(0)}ms</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-1">
            <DeviceMonitor clients={clients} bpm={bpm} isRehearsing={isRehearsing} />
          </div>
        </div>
      </main>

      <style>{`
        @keyframes slideDown {
          from { opacity: 0; transform: translate(-50%, -20px); }
          to { opacity: 1; transform: translate(-50%, 0); }
        }
        .animate-slideDown {
          animation: slideDown 0.3s ease-out;
        }
      `}</style>
    </div>
  );
};
