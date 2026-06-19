export class ClockSyncService {
  static calculateOffsetAndRTT(
    t1: number,
    t2: number,
    t3: number,
    t4: number
  ): { offset: number; rtt: number } {
    const offset = ((t2 - t1) + (t3 - t4)) / 2;
    const rtt = (t4 - t1) - (t3 - t2);
    return { offset, rtt };
  }

  static medianFilter(samples: number[]): number {
    if (samples.length === 0) return 0;
    const sorted = [...samples].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    if (sorted.length % 2 === 0) {
      return (sorted[mid - 1] + sorted[mid]) / 2;
    }
    return sorted[mid];
  }

  static meanFilter(samples: number[]): number {
    if (samples.length === 0) return 0;
    return samples.reduce((a, b) => a + b, 0) / samples.length;
  }

  static calculateServerTime(localTime: number, offset: number): number {
    return localTime + offset;
  }

  static calculateLocalTime(serverTime: number, offset: number): number {
    return serverTime - offset;
  }
}

export function formatOffset(offset: number): string {
  const abs = Math.abs(offset);
  if (abs < 1) return '< 1ms';
  if (abs < 1000) return `${offset.toFixed(1)}ms`;
  return `${(offset / 1000).toFixed(2)}s`;
}

export function formatRTT(rtt: number): string {
  if (rtt < 1) return '< 1ms';
  if (rtt < 1000) return `${rtt.toFixed(0)}ms`;
  return `${(rtt / 1000).toFixed(2)}s`;
}

export function getSyncQualityColor(
  quality: 'excellent' | 'good' | 'fair' | 'poor'
): string {
  switch (quality) {
    case 'excellent':
      return '#22c55e';
    case 'good':
      return '#eab308';
    case 'fair':
      return '#f97316';
    case 'poor':
      return '#ef4444';
  }
}

export function getSyncQualityText(
  quality: 'excellent' | 'good' | 'fair' | 'poor'
): string {
  switch (quality) {
    case 'excellent':
      return '同步极佳';
    case 'good':
      return '同步良好';
    case 'fair':
      return '同步一般';
    case 'poor':
      return '同步较差';
  }
}
