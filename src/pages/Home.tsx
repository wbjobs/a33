import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Music, Users, Crown, Lock, ArrowRight } from 'lucide-react';

export const Home: React.FC = () => {
  const navigate = useNavigate();
  const [role, setRole] = useState<'conductor' | 'player'>('player');
  const [roomId, setRoomId] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomId.trim() || !name.trim()) return;

    localStorage.setItem('rehearsal_role', role);
    localStorage.setItem('rehearsal_name', name);
    localStorage.setItem('rehearsal_room', roomId);
    if (password) {
      localStorage.setItem('rehearsal_password', password);
    }

    if (role === 'conductor') {
      navigate(`/conductor/${roomId}`);
    } else {
      navigate(`/player/${roomId}`);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1a1a2e] via-[#16213e] to-[#0f0f23] flex items-center justify-center p-4 overflow-hidden relative">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className="absolute text-[#e9b44c]/10 animate-pulse"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              fontSize: `${20 + Math.random() * 40}px`,
              animationDelay: `${Math.random() * 2}s`,
              animationDuration: `${2 + Math.random() * 3}s`,
            }}
          >
            𝄞
          </div>
        ))}
      </div>

      <div className="relative z-10 w-full max-w-md">
        <div className="text-center mb-8 animate-fadeIn">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-[#e9b44c]/20 rounded-full mb-6">
            <Music className="w-10 h-10 text-[#e9b44c]" />
          </div>
          <h1 className="text-4xl font-bold text-white mb-2" style={{ fontFamily: 'Playfair Display, serif' }}>
            交响乐排练室
          </h1>
          <p className="text-gray-400">实时乐谱共享 · 精准时钟同步 · 多设备节拍器</p>
        </div>

        <div className="bg-[#16213e]/80 backdrop-blur-xl rounded-2xl p-6 shadow-2xl border border-[#e9b44c]/20 animate-slideUp">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="flex gap-3 mb-6">
              <button
                type="button"
                onClick={() => setRole('conductor')}
                className={`flex-1 py-3 px-4 rounded-xl font-medium transition-all flex items-center justify-center gap-2 ${
                  role === 'conductor'
                    ? 'bg-[#e9b44c] text-[#1a1a2e]'
                    : 'bg-[#1a1a2e] text-gray-400 hover:bg-[#1a1a2e]/80'
                }`}
              >
                <Crown className="w-5 h-5" />
                指挥家
              </button>
              <button
                type="button"
                onClick={() => setRole('player')}
                className={`flex-1 py-3 px-4 rounded-xl font-medium transition-all flex items-center justify-center gap-2 ${
                  role === 'player'
                    ? 'bg-[#b83b5e] text-white'
                    : 'bg-[#1a1a2e] text-gray-400 hover:bg-[#1a1a2e]/80'
                }`}
              >
                <Users className="w-5 h-5" />
                乐手
              </button>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                你的名称
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="输入你的名称"
                className="w-full px-4 py-3 bg-[#1a1a2e] border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-[#e9b44c] transition-colors"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                房间名称
              </label>
              <input
                type="text"
                value={roomId}
                onChange={(e) => setRoomId(e.target.value)}
                placeholder="输入房间名称"
                className="w-full px-4 py-3 bg-[#1a1a2e] border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-[#e9b44c] transition-colors"
                required
              />
            </div>

            {role === 'conductor' && (
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2 flex items-center gap-2">
                  <Lock className="w-4 h-4" />
                  房间密码 (可选)
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="设置房间密码"
                  className="w-full px-4 py-3 bg-[#1a1a2e] border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-[#e9b44c] transition-colors"
                />
              </div>
            )}

            <button
              type="submit"
              className="w-full py-4 bg-gradient-to-r from-[#e9b44c] to-[#d4a040] text-[#1a1a2e] font-bold rounded-xl hover:from-[#f0c050] hover:to-[#e0b040] transition-all transform hover:scale-[1.02] flex items-center justify-center gap-2 shadow-lg shadow-[#e9b44c]/20"
            >
              {role === 'conductor' ? '创建房间' : '加入房间'}
              <ArrowRight className="w-5 h-5" />
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-gray-700">
            <p className="text-xs text-gray-500 text-center">
              💡 提示：指挥家创建房间后，乐手输入相同房间名即可加入
            </p>
          </div>
        </div>

        <div className="mt-8 text-center text-xs text-gray-600">
          <p>基于 NTP 思想的时钟同步 · 毫秒级精度</p>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(-20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(40px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.8s ease-out;
        }
        .animate-slideUp {
          animation: slideUp 0.6s ease-out 0.2s both;
        }
      `}</style>
    </div>
  );
};
