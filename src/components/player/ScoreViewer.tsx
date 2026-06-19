import React from 'react';
import { StaffRenderer } from '../StaffRenderer.js';
import type { ScoreData } from '../../../shared/index.js';
import { Music } from 'lucide-react';

interface ScoreViewerProps {
  score: ScoreData | null;
}

export const ScoreViewer: React.FC<ScoreViewerProps> = ({ score }) => {
  if (!score) {
    return (
      <div className="bg-[#16213e] rounded-lg p-8 shadow-lg border border-[#e9b44c]/20 text-center">
        <Music className="w-16 h-16 mx-auto mb-4 text-gray-600" />
        <h3 className="text-xl font-bold text-gray-400 mb-2">等待乐谱</h3>
        <p className="text-gray-500">指挥家尚未发布乐谱，请稍候...</p>
      </div>
    );
  }

  return (
    <div className="bg-[#16213e] rounded-lg p-4 shadow-lg border border-[#e9b44c]/20">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-xl font-bold text-[#e9b44c]">{score.title}</h2>
          <p className="text-sm text-gray-400">
            {score.measures} 小节 · {score.timeSignature.beats}/{score.timeSignature.noteValue} 拍
          </p>
        </div>
        <div className="text-right">
          <span className="text-sm text-gray-400">音符数量</span>
          <p className="text-2xl font-bold text-white">{score.notes.length}</p>
        </div>
      </div>
      <div className="overflow-x-auto">
        <StaffRenderer
          score={score}
          width={Math.max(1200, score.measures * 300 + 200)}
          height={300}
          editable={false}
        />
      </div>
    </div>
  );
};
