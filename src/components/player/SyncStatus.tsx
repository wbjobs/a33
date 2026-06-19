import React from 'react';
import { Wifi, Clock, Signal, CheckCircle, AlertTriangle, XCircle } from 'lucide-react';
import { formatOffset, formatRTT, getSyncQualityColor, getSyncQualityText } from '../../utils/syncUtils.js';

interface SyncStatusProps {
  offset: number;
  rtt: number;
  isConnected: boolean;
  isSynchronized: boolean;
  syncQuality: 'excellent' | 'good' | 'fair' | 'poor';
}

export const SyncStatus: React.FC<SyncStatusProps> = ({
  offset,
  rtt,
  isConnected,
  isSynchronized,
  syncQuality,
}) => {
  const getStatusIcon = () => {
    if (!isConnected) return <XCircle className="w-5 h-5 text-red-500" />;
    if (!isSynchronized) return <AlertTriangle className="w-5 h-5 text-yellow-500" />;
    return <CheckCircle className="w-5 h-5" style={{ color: getSyncQualityColor(syncQuality) }} />;
  };

  const getStatusText = () => {
    if (!isConnected) return '未连接';
    if (!isSynchronized) return '同步中...';
    return getSyncQualityText(syncQuality);
  };

  return (
    <div className="bg-[#16213e] rounded-lg p-4 shadow-lg border border-[#e9b44c]/20">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-[#e9b44c] flex items-center gap-2">
          <Signal className="w-5 h-5" />
          同步状态
        </h3>
        <div className="flex items-center gap-2">
          {getStatusIcon()}
          <span
            className="text-sm font-medium"
            style={{ color: isConnected ? getSyncQualityColor(syncQuality) : '#ef4444' }}
          >
            {getStatusText()}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-[#1a1a2e] rounded-lg p-3">
          <div className="flex items-center gap-2 text-gray-400 text-sm mb-1">
            <Clock className="w-4 h-4" />
            <span>时钟偏移</span>
          </div>
          <div
            className="text-2xl font-mono font-bold"
            style={{ color: getSyncQualityColor(Math.abs(offset) < 10 ? 'excellent' : Math.abs(offset) < 20 ? 'good' : Math.abs(offset) < 50 ? 'fair' : 'poor') }}
          >
            {formatOffset(offset)}
          </div>
        </div>

        <div className="bg-[#1a1a2e] rounded-lg p-3">
          <div className="flex items-center gap-2 text-gray-400 text-sm mb-1">
            <Wifi className="w-4 h-4" />
            <span>网络延迟</span>
          </div>
          <div
            className="text-2xl font-mono font-bold"
            style={{ color: getSyncQualityColor(rtt < 50 ? 'excellent' : rtt < 100 ? 'good' : rtt < 200 ? 'fair' : 'poor') }}
          >
            {formatRTT(rtt)}
          </div>
        </div>
      </div>

      <div className="mt-4 text-xs text-gray-500">
        <p className="mb-1">💡 时钟同步原理：</p>
        <p>基于NTP思想，通过与服务器交换时间戳计算设备间的时钟偏移量。系统会取最近8次采样的中位数来过滤网络抖动，确保节拍器在毫秒级精度同步启动。</p>
      </div>
    </div>
  );
};
