import React from 'react';
import { Play, Pause, Square, Upload, Music, Trash2 } from 'lucide-react';

interface ToolbarProps {
  bpm: number;
  onBPMChange: (bpm: number) => void;
  isRehearsing: boolean;
  onStart: () => void;
  onPause: () => void;
  onStop: () => void;
  onPublish: () => void;
  selectedDuration: number;
  onDurationChange: (duration: number) => void;
  onClear: () => void;
}

const durations = [
  { value: 1, label: '全音符' },
  { value: 2, label: '二分音符' },
  { value: 4, label: '四分音符' },
  { value: 8, label: '八分音符' },
  { value: 16, label: '十六分音符' },
];

export const Toolbar: React.FC<ToolbarProps> = ({
  bpm,
  onBPMChange,
  isRehearsing,
  onStart,
  onPause,
  onStop,
  onPublish,
  selectedDuration,
  onDurationChange,
  onClear,
}) => {
  return (
    <div className="bg-[#16213e] rounded-lg p-4 shadow-lg border border-[#e9b44c]/20">
      <div className="flex flex-wrap items-center gap-6">
        <div className="flex items-center gap-3">
          <Music className="w-6 h-6 text-[#e9b44c]" />
          <span className="text-white font-medium">音符时值:</span>
          <div className="flex gap-2">
            {durations.map((d) => (
              <button
                key={d.value}
                onClick={() => onDurationChange(d.value)}
                className={`px-3 py-1.5 rounded text-sm font-medium transition-all ${
                  selectedDuration === d.value
                    ? 'bg-[#e9b44c] text-[#1a1a2e]'
                    : 'bg-[#1a1a2e] text-gray-300 hover:bg-[#e9b44c]/20'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        <div className="h-8 w-px bg-gray-600" />

        <div className="flex items-center gap-3">
          <span className="text-white font-medium">BPM:</span>
          <input
            type="range"
            min="40"
            max="240"
            value={bpm}
            onChange={(e) => onBPMChange(Number(e.target.value))}
            className="w-32 accent-[#e9b44c]"
          />
          <span className="text-[#e9b44c] font-bold w-12 text-center">{bpm}</span>
        </div>

        <div className="h-8 w-px bg-gray-600" />

        <div className="flex items-center gap-2">
          {!isRehearsing ? (
            <button
              onClick={onStart}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-500 text-white rounded-lg font-medium transition-all hover:scale-105"
            >
              <Play className="w-5 h-5" />
              开始排练
            </button>
          ) : (
            <button
              onClick={onPause}
              className="flex items-center gap-2 px-4 py-2 bg-yellow-600 hover:bg-yellow-500 text-white rounded-lg font-medium transition-all hover:scale-105"
            >
              <Pause className="w-5 h-5" />
              暂停
            </button>
          )}
          <button
            onClick={onStop}
            className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg font-medium transition-all hover:scale-105"
          >
            <Square className="w-5 h-5" />
            停止
          </button>
        </div>

        <div className="h-8 w-px bg-gray-600" />

        <div className="flex items-center gap-2">
          <button
            onClick={onPublish}
            className="flex items-center gap-2 px-4 py-2 bg-[#e9b44c] hover:bg-[#d4a040] text-[#1a1a2e] rounded-lg font-medium transition-all hover:scale-105"
          >
            <Upload className="w-5 h-5" />
            发布乐谱
          </button>
          <button
            onClick={onClear}
            className="flex items-center gap-2 px-4 py-2 bg-[#b83b5e] hover:bg-[#a33050] text-white rounded-lg font-medium transition-all hover:scale-105"
          >
            <Trash2 className="w-5 h-5" />
            清空
          </button>
        </div>
      </div>
    </div>
  );
};
