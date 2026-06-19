import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Users, LogOut } from 'lucide-react';
import { ScoreViewer } from '../components/player/ScoreViewer.js';
import { Metronome } from '../components/player/Metronome.js';
import { SyncStatus } from '../components/player/SyncStatus.js';
import { useWebSocket } from '../hooks/useWebSocket.js';
import { useClockSync } from '../hooks/useClockSync.js';
import { useMetronome } from '../hooks/useMetronome.js';
import { useAppStore } from '../store/useStore.js';
import type { WSMessage, JoinRoomResponse, RehearsalStart, ScorePublish, RoomStatus, ClientStatus } from '../../shared/index.js';
import { MESSAGE_TYPES } from '../../shared/index.js';

export const Player: React.FC = () => {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();

  const {
    clientId,
    bpm,
    beatsPerMeasure,
    isRehearsing,
    currentScore,
    setClientId,
    setBPM,
    setBeatsPerMeasure,
    setRehearsing,
    setCurrentScore,
    setConnected,
    reset,
  } = useAppStore();

  const nameRef = useRef(localStorage.getItem('rehearsal_name') || '乐手');

  const { sendMessage, isConnected, lastMessage } = useWebSocket({
    onMessage: (message) => {
      // 只处理不依赖metronome的消息
      switch (message.type) {
        case MESSAGE_TYPES.JOIN_ROOM_RESPONSE: {
          const data = message.data as JoinRoomResponse;
          if (data.success) {
            setClientId(data.clientId);
            setBPM(data.bpm);
            setBeatsPerMeasure(data.beatsPerMeasure);
            if (data.existingScore) {
              setCurrentScore(data.existingScore);
            }
          } else if (data.error) {
            alert(data.error);
            navigate('/');
          }
          break;
        }
        case MESSAGE_TYPES.SCORE_PUBLISH: {
          const data = message.data as ScorePublish;
          setCurrentScore(data.score);
          break;
        }
        case MESSAGE_TYPES.ROOM_STATUS: {
          const data = message.data as RoomStatus;
          setRehearsing(data.isRehearsing);
          setBPM(data.bpm);
          if (data.currentScore) {
            setCurrentScore(data.currentScore);
          }
          break;
        }
        case MESSAGE_TYPES.BPM_UPDATE: {
          const data = message.data as { bpm: number };
          setBPM(data.bpm);
          break;
        }
      }
    },
    onOpen: () => {
      setConnected(true);
    },
    onClose: () => {
      setConnected(false);
    },
  });

  const hasJoinedRef = useRef(false);
  useEffect(() => {
    if (isConnected && !hasJoinedRef.current) {
      hasJoinedRef.current = true;
      const request = {
        roomId: roomId!,
        role: 'player' as const,
        name: nameRef.current,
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
    if (isConnected && syncResult.isSynchronized && clientId) {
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

  const handleLogout = useCallback(() => {
    reset();
    localStorage.removeItem('rehearsal_role');
    localStorage.removeItem('rehearsal_name');
    localStorage.removeItem('rehearsal_room');
    navigate('/');
  }, [reset, navigate]);

  if (!roomId) {
    return <div className="text-white">无效的房间ID</div>;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1a1a2e] via-[#16213e] to-[#0f0f23]">
      <header className="bg-[#16213e]/80 backdrop-blur-xl border-b border-[#b83b5e]/20 sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Users className="w-6 h-6 text-[#b83b5e]" />
              <h1 className="text-xl font-bold text-white">乐手端</h1>
            </div>
            <div className="h-6 w-px bg-gray-600 hidden sm:block" />
            <div className="hidden sm:block">
              <span className="text-gray-400 text-sm">房间: </span>
              <span className="text-[#b83b5e] font-medium">{roomId}</span>
            </div>
            <div className="h-6 w-px bg-gray-600 hidden sm:block" />
            <div className="hidden sm:block">
              <span className="text-gray-400 text-sm">乐手: </span>
              <span className="text-white font-medium">{nameRef.current}</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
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
              <span className="hidden sm:inline">{isConnected ? '已连接' : '未连接'}</span>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 bg-[#1a1a2e] hover:bg-[#b83b5e] text-gray-300 hover:text-white rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">退出</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-1">
            <Metronome
              currentBeat={metronome.currentBeat}
              beatsPerMeasure={beatsPerMeasure}
              bpm={bpm}
              isPlaying={isRehearsing && metronome.isPlaying}
            />
          </div>
          <div className="md:col-span-1">
            <SyncStatus
              offset={syncResult.offset}
              rtt={syncResult.rtt}
              isConnected={isConnected}
              isSynchronized={syncResult.isSynchronized}
              syncQuality={syncResult.syncQuality}
            />
          </div>
        </div>

        <ScoreViewer score={currentScore} />

        {isRehearsing && (
          <div className="bg-[#b83b5e]/20 border border-[#b83b5e]/50 rounded-lg p-4 text-center">
            <div className="flex items-center justify-center gap-2 text-[#b83b5e] font-medium">
              <span className="w-3 h-3 bg-[#b83b5e] rounded-full animate-ping" />
              <span className="w-3 h-3 bg-[#b83b5e] rounded-full animate-pulse" />
              排练进行中
              <span className="w-3 h-3 bg-[#b83b5e] rounded-full animate-pulse" />
              <span className="w-3 h-3 bg-[#b83b5e] rounded-full animate-ping" />
            </div>
            <p className="text-sm text-gray-400 mt-2">
              请跟随节拍器演奏。当前 BPM: {bpm}
            </p>
          </div>
        )}

        {!isRehearsing && currentScore && (
          <div className="bg-[#e9b44c]/10 border border-[#e9b44c]/30 rounded-lg p-4 text-center">
            <p className="text-[#e9b44c] font-medium">等待指挥家开始排练...</p>
            <p className="text-sm text-gray-400 mt-1">
              请确保您的设备已连接并完成时钟同步
            </p>
          </div>
        )}

        {!currentScore && (
          <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4 text-center">
            <p className="text-gray-400">等待指挥家发布乐谱...</p>
          </div>
        )}
      </main>

      <footer className="fixed bottom-0 left-0 right-0 bg-[#16213e]/95 backdrop-blur-xl border-t border-gray-700 py-3 px-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between text-sm">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-gray-400">偏移:</span>
              <span className="font-mono text-[#e9b44c]">{syncResult.offset.toFixed(1)}ms</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-gray-400">延迟:</span>
              <span className="font-mono text-[#b83b5e]">{syncResult.rtt.toFixed(0)}ms</span>
            </div>
          </div>
          <div className="text-gray-500 text-xs">
            {syncResult.isSynchronized ? '✓ 时钟已同步' : '⟳ 同步中...'}
          </div>
        </div>
      </footer>
    </div>
  );
};
