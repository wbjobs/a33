import React from 'react';
import { Wifi, WifiOff, Clock, Radio } from 'lucide-react';
import type { ClientStatus } from '../../../shared/index.js';
import { formatOffset, formatRTT, getSyncQualityColor } from '../../utils/syncUtils.js';

interface DeviceMonitorProps {
  clients: ClientStatus[];
  bpm: number;
  isRehearsing: boolean;
}

export const DeviceMonitor: React.FC<DeviceMonitorProps> = ({ clients, bpm, isRehearsing }) => {
  const getStatusColor = (offset: number, rtt: number) => {
    if (rtt < 50 && Math.abs(offset) < 10) return 'border-green-500';
    if (rtt < 100 && Math.abs(offset) < 20) return 'border-yellow-500';
    if (rtt < 200 && Math.abs(offset) < 50) return 'border-orange-500';
    return 'border-red-500';
  };

  const getStatusBg = (offset: number, rtt: number) => {
    if (rtt < 50 && Math.abs(offset) < 10) return 'bg-green-500/10';
    if (rtt < 100 && Math.abs(offset) < 20) return 'bg-yellow-500/10';
    if (rtt < 200 && Math.abs(offset) < 50) return 'bg-orange-500/10';
    return 'bg-red-500/10';
  };

  return (
    <div className="bg-[#16213e] rounded-lg p-4 shadow-lg border border-[#e9b44c]/20 h-full">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-[#e9b44c] flex items-center gap-2">
          <Radio className="w-5 h-5" />
          设备状态监控
        </h3>
        <div className="flex items-center gap-4 text-sm">
          <span className="text-gray-400">
            BPM: <span className="text-[#e9b44c] font-bold">{bpm}</span>
          </span>
          <span
            className={`px-2 py-1 rounded text-xs font-bold ${
              isRehearsing ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'
            }`}
          >
            {isRehearsing ? '排练中' : '已停止'}
          </span>
        </div>
      </div>

      <div className="text-sm text-gray-400 mb-3">
        在线设备: <span className="text-white font-bold">{clients.length}</span> 台
      </div>

      <div className="space-y-3 max-h-96 overflow-y-auto">
        {clients.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <WifiOff className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p>暂无设备连接</p>
          </div>
        ) : (
          clients.map((client) => (
            <div
              key={client.clientId}
              className={`p-3 rounded-lg border-l-4 ${getStatusColor(
                client.offset,
                client.rtt
              )} ${getStatusBg(client.offset, client.rtt)} transition-all`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-white">{client.name}</span>
                <div className="flex items-center gap-1">
                  <Wifi
                    className="w-4 h-4"
                    style={{ color: getSyncQualityColor(client.rtt < 50 ? 'excellent' : client.rtt < 100 ? 'good' : client.rtt < 200 ? 'fair' : 'poor') }}
                  />
                  <span className="text-xs text-gray-400">RTT: {formatRTT(client.rtt)}</span>
                </div>
              </div>
              <div className="flex items-center gap-4 text-xs">
                <div className="flex items-center gap-1">
                  <Clock className="w-3 h-3 text-gray-400" />
                  <span className="text-gray-400">偏移:</span>
                  <span
                    className="font-mono"
                    style={{ color: getSyncQualityColor(Math.abs(client.offset) < 10 ? 'excellent' : Math.abs(client.offset) < 20 ? 'good' : Math.abs(client.offset) < 50 ? 'fair' : 'poor') }}
                  >
                    {formatOffset(client.offset)}
                  </span>
                </div>
                {client.isPlaying && (
                  <span className="text-green-400 flex items-center gap-1">
                    <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                    播放中
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <div className="mt-4 pt-4 border-t border-gray-700">
        <h4 className="text-sm font-medium text-gray-300 mb-2">同步质量说明</h4>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-green-500" />
            <span className="text-gray-400">极佳: {'<'}10ms</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-yellow-500" />
            <span className="text-gray-400">良好: {'<'}20ms</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-orange-500" />
            <span className="text-gray-400">一般: {'<'}50ms</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-red-500" />
            <span className="text-gray-400">较差: {'>'}50ms</span>
          </div>
        </div>
      </div>
    </div>
  );
};
