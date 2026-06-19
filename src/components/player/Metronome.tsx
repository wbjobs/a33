import React from 'react';

interface MetronomeProps {
  currentBeat: number;
  beatsPerMeasure: number;
  bpm: number;
  isPlaying: boolean;
}

export const Metronome: React.FC<MetronomeProps> = ({
  currentBeat,
  beatsPerMeasure,
  bpm,
  isPlaying,
}) => {
  return (
    <div className="bg-[#16213e] rounded-lg p-6 shadow-lg border border-[#e9b44c]/20">
      <div className="text-center">
        <div className="text-sm text-gray-400 mb-2">BPM</div>
        <div className="text-5xl font-bold text-[#e9b44c] mb-4">{bpm}</div>

        <div className="flex justify-center gap-3 mb-6">
          {Array.from({ length: beatsPerMeasure }).map((_, i) => (
            <div
              key={i}
              className={`w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold transition-all duration-100 ${
                isPlaying && currentBeat === i
                  ? i === 0
                    ? 'bg-[#e9b44c] text-[#1a1a2e] scale-125 shadow-lg shadow-[#e9b44c]/50'
                    : 'bg-[#b83b5e] text-white scale-110 shadow-lg shadow-[#b83b5e]/50'
                  : 'bg-[#1a1a2e] text-gray-500 border border-gray-600'
              }`}
            >
              {i + 1}
            </div>
          ))}
        </div>

        {isPlaying ? (
          <div className="flex items-center justify-center gap-2 text-green-400">
            <span className="w-3 h-3 bg-green-400 rounded-full animate-pulse" />
            <span className="font-medium">节拍器运行中</span>
          </div>
        ) : (
          <div className="text-gray-500">等待指挥家开始...</div>
        )}
      </div>

      <div className="mt-6 pt-6 border-t border-gray-700">
        <div className="h-2 bg-[#1a1a2e] rounded-full overflow-hidden">
          <div
            className={`h-full bg-gradient-to-r from-[#e9b44c] to-[#b83b5e] transition-all duration-150 ${
              isPlaying ? 'animate-pulse' : ''
            }`}
            style={{
              width: isPlaying ? `${((currentBeat + 1) / beatsPerMeasure) * 100}%` : '0%',
            }}
          />
        </div>
        <div className="flex justify-between text-xs text-gray-500 mt-1">
          <span>第1拍</span>
          <span>第{beatsPerMeasure}拍</span>
        </div>
      </div>
    </div>
  );
};
