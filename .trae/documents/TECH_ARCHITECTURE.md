## 1. 架构设计

```mermaid
flowchart TD
    subgraph "客户端层"
        A["指挥家端 (React)"]
        B["乐手端 (React)"]
    end
    
    subgraph "传输层"
        C["WebSocket (ws)"]
    end
    
    subgraph "服务层"
        D["Express HTTP Server"]
        E["时钟同步服务"]
        F["房间管理服务"]
        G["乐谱广播服务"]
        H["排练控制服务"]
    end
    
    subgraph "状态层"
        I["内存状态存储 (Map)"]
    end
    
    A -->|WebSocket| C
    B -->|WebSocket| C
    C -->|消息路由| D
    D --> E
    D --> F
    D --> G
    D --> H
    E --> I
    F --> I
    G --> I
    H --> I
```

## 2. 技术描述
- **前端**：React@18 + TypeScript + Vite + TailwindCSS@3 + Zustand
- **后端**：Express@4 + TypeScript + ws (WebSocket库)
- **音频**：Web Audio API 实现节拍器声音
- **绘图**：Canvas API 实现五线谱和音符绘制
- **初始化工具**：vite-init
- **部署方式**：前后端同域部署，Vite开发时使用代理

## 3. 路由定义
| 路由 | 用途 |
|------|------|
| / | 首页/房间管理页 |
| /conductor/:roomId | 指挥家控制台 |
| /player/:roomId | 乐手端页面 |

## 4. WebSocket消息协议

### 4.1 消息类型定义
```typescript
// 基础消息结构
interface WSMessage<T = unknown> {
  type: string;
  data: T;
  timestamp: number;
}

// 时钟同步消息
type TimeSyncRequest = { clientId: string; t1: number };
type TimeSyncResponse = {
  clientId: string;
  t1: number;  // 客户端发送时间
  t2: number;  // 服务器接收时间
  t3: number;  // 服务器发送时间
};

// 房间消息
type JoinRoomRequest = { roomId: string; role: 'conductor' | 'player'; password?: string; name: string };
type JoinRoomResponse = { success: boolean; roomId: string; clientId: string; existingScore?: ScoreData };
type ClientJoined = { clientId: string; role: string; name: string };
type ClientLeft = { clientId: string };

// 乐谱消息
type ScorePublish = { score: ScoreData; publishedAt: number };
type ScoreUpdate = { score: ScoreData };

// 排练控制消息
type RehearsalStart = { 
  startTime: number;  // 服务器时间戳，用于所有客户端同步启动
  bpm: number;
  beatsPerMeasure: number;
};
type RehearsalPause = { pausedAt: number };
type RehearsalStop = { stoppedAt: number };
type BPMUpdate = { bpm: number };

// 状态同步
type ClientStatus = {
  clientId: string;
  offset: number;       // 时钟偏移量(ms)
  rtt: number;          // 往返延迟(ms)
  isPlaying: boolean;
  currentBeat: number;
};
type RoomStatus = {
  clients: ClientStatus[];
  isRehearsing: boolean;
  bpm: number;
  currentScore?: ScoreData;
};
```

### 4.2 时钟同步算法 (NTP思想)
```
客户端计算偏移量和延迟：
offset = ((t2 - t1) + (t3 - t4)) / 2
rtt = (t4 - t1) - (t3 - t2)

其中：
t1 = 客户端发送时间 (本地时钟)
t2 = 服务器接收时间 (服务器时钟)
t3 = 服务器发送时间 (服务器时钟)
t4 = 客户端接收时间 (本地时钟)

为提高精度，连续进行8次采样，取中位数作为最终偏移量。
```

## 5. 核心数据模型

### 5.1 乐谱数据结构
```typescript
interface Note {
  id: string;
  pitch: string;           // 音高: C4, D5, etc.
  duration: number;        // 时值: 1=全音符, 2=二分, 4=四分, 8=八分, etc.
  measure: number;         // 小节号
  position: number;        // 小节内位置 (0-1)
  x: number;               // Canvas X坐标
  y: number;               // Canvas Y坐标
  ledgerLines?: number;    // 加线数（正数为上加线，负数为下加线）
  accidental?: 'sharp' | 'flat' | 'natural';
  dot?: boolean;           // 附点
}

interface Clef {
  type: 'treble' | 'bass' | 'alto' | 'tenor';
  x: number;
}

interface KeySignature {
  sharps?: number;   // 0-7
  flats?: number;    // 0-7
}

interface TimeSignature {
  beats: number;     // 分子
  noteValue: number; // 分母
}

interface ScoreData {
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
```

### 5.2 房间状态结构
```typescript
interface RoomState {
  id: string;
  password?: string;
  conductor?: {
    clientId: string;
    name: string;
    ws: WebSocket;
  };
  players: Map<string, {
    clientId: string;
    name: string;
    ws: WebSocket;
    offset: number;
    rtt: number;
    lastSyncTime: number;
  }>;
  currentScore?: ScoreData;
  isRehearsing: boolean;
  bpm: number;
  startTime?: number;      // 排练开始的服务器时间戳
  beatsPerMeasure: number;
}
```

## 6. 服务端架构

```mermaid
flowchart LR
    A["WebSocket连接"] --> B["消息路由器"]
    B --> C["房间管理器"]
    B --> D["时钟同步服务"]
    B --> E["乐谱服务"]
    B --> F["排练控制服务"]
    
    C --> G["内存状态存储"]
    D --> G
    E --> G
    F --> G
    
    D --> H["偏移量计算算法"]
    H --> I["采样缓冲区(最近8次)"]
    I --> J["中位数过滤器"]
```

### 6.1 目录结构
```
e:\trae3\a33\
├── src/                          # 前端代码
│   ├── components/
│   │   ├── conductor/            # 指挥家组件
│   │   │   ├── ScoreEditor.tsx   # 乐谱编辑器
│   │   │   ├── Toolbar.tsx       # 工具栏
│   │   │   └── DeviceMonitor.tsx # 设备监控
│   │   ├── player/               # 乐手组件
│   │   │   ├── ScoreViewer.tsx   # 乐谱查看器
│   │   │   ├── Metronome.tsx     # 节拍器
│   │   │   └── SyncStatus.tsx    # 同步状态
│   │   ├── common/               # 公共组件
│   │   │   └── RoomForm.tsx      # 房间表单
│   │   └── StaffRenderer.tsx     # 五线谱渲染器
│   ├── hooks/
│   │   ├── useWebSocket.ts       # WebSocket Hook
│   │   ├── useClockSync.ts       # 时钟同步Hook
│   │   └── useMetronome.ts       # 节拍器Hook
│   ├── pages/
│   │   ├── Home.tsx              # 首页
│   │   ├── Conductor.tsx         # 指挥家页
│   │   └── Player.tsx            # 乐手页
│   ├── store/
│   │   └── useStore.ts           # Zustand状态管理
│   ├── types/
│   │   └── index.ts              # 类型定义
│   └── utils/
│       ├── music.ts              # 音乐理论工具
│       └── audio.ts              # 音频工具
├── api/                          # 后端代码
│   ├── index.ts                  # 入口文件
│   ├── services/
│   │   ├── ClockSyncService.ts   # 时钟同步服务
│   │   ├── RoomService.ts        # 房间服务
│   │   ├── ScoreService.ts       # 乐谱服务
│   │   └── RehearsalService.ts   # 排练控制服务
│   ├── types/
│   │   └── index.ts              # 类型定义
│   └── utils/
│       └── sync.ts               # 同步算法
└── shared/                       # 共享类型
    └── index.ts
```

## 7. 关键技术实现要点

### 7.1 时钟同步服务
- 客户端每2秒发起一次时间同步请求
- 服务器收到后立即响应，记录接收和发送时间戳
- 客户端维护最近8次同步结果，取中位数过滤网络抖动
- 偏移量用于调整节拍器启动时间：`localStartTime = serverStartTime - offset`

### 7.2 节拍器精准播放
- 使用 Web Audio API 的 `AudioContext.currentTime` 获取高精度音频时间
- 提前调度节拍事件，避免事件循环延迟
- 根据时钟偏移量动态调整首次节拍的调度时间
- 使用 `requestAnimationFrame` 同步视觉效果

### 7.3 乐谱绘制系统
- Canvas 2D 绘制五线谱、谱号、调号、拍号
- 支持拖拽放置音符，点击调整音高
- 音符宽度根据时值比例计算
- SVG 导出用于乐手端轻量级渲染

### 7.4 WebSocket连接管理
- 心跳检测，30秒无响应自动重连
- 消息队列，断线期间缓存消息
- 房间广播使用循环遍历发送
