export class AudioMetronome {
  private audioContext: AudioContext | null = null;
  private isPlaying: boolean = false;
  private nextBeatTime: number = 0;
  private currentBeat: number = 0;
  private bpm: number = 120;
  private beatsPerMeasure: number = 4;
  private schedulerInterval: number | null = null;
  private lookahead: number = 25;
  private scheduleAheadTime: number = 0.1;
  private onBeatCallback: ((beat: number, time: number) => void) | null = null;

  constructor() {
    this.initAudioContext();
  }

  private initAudioContext(): void {
    if (typeof window !== 'undefined') {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
  }

  public resume(): Promise<void> {
    if (this.audioContext?.state === 'suspended') {
      return this.audioContext.resume();
    }
    return Promise.resolve();
  }

  public setBPM(bpm: number): void {
    this.bpm = bpm;
  }

  public setBeatsPerMeasure(beats: number): void {
    this.beatsPerMeasure = beats;
  }

  public setOnBeatCallback(callback: (beat: number, time: number) => void): void {
    this.onBeatCallback = callback;
  }

  public startAt(serverStartTime: number, clockOffset: number): void {
    if (!this.audioContext) this.initAudioContext();
    if (!this.audioContext) return;

    this.stop();

    const localStartTime = serverStartTime - clockOffset;
    const now = Date.now();
    const delayMs = Math.max(0, localStartTime - now);
    const secondsPerBeat = 60.0 / this.bpm;
    const audioStartTime = this.audioContext.currentTime + (delayMs / 1000);

    this.isPlaying = true;
    this.nextBeatTime = audioStartTime;
    this.currentBeat = 0;

    this.schedulerInterval = window.setInterval(() => {
      this.scheduler();
    }, this.lookahead);
  }

  public stop(): void {
    this.isPlaying = false;
    if (this.schedulerInterval) {
      clearInterval(this.schedulerInterval);
      this.schedulerInterval = null;
    }
    this.currentBeat = 0;
  }

  public pause(): void {
    this.isPlaying = false;
    if (this.schedulerInterval) {
      clearInterval(this.schedulerInterval);
      this.schedulerInterval = null;
    }
  }

  public resumeAt(serverResumeTime: number, clockOffset: number, currentBeat: number): void {
    if (!this.audioContext) this.initAudioContext();
    if (!this.audioContext) return;

    const localResumeTime = serverResumeTime - clockOffset;
    const now = Date.now();
    const delayMs = Math.max(0, localResumeTime - now);
    const secondsPerBeat = 60.0 / this.bpm;
    const audioStartTime = this.audioContext.currentTime + (delayMs / 1000);

    this.isPlaying = true;
    this.nextBeatTime = audioStartTime;
    this.currentBeat = currentBeat;

    this.schedulerInterval = window.setInterval(() => {
      this.scheduler();
    }, this.lookahead);
  }

  private scheduler(): void {
    if (!this.audioContext || !this.isPlaying) return;

    while (this.nextBeatTime < this.audioContext.currentTime + this.scheduleAheadTime) {
      this.scheduleBeat(this.nextBeatTime, this.currentBeat);
      const secondsPerBeat = 60.0 / this.bpm;
      this.nextBeatTime += secondsPerBeat;
      this.currentBeat = (this.currentBeat + 1) % this.beatsPerMeasure;
    }
  }

  private scheduleBeat(time: number, beat: number): void {
    if (!this.audioContext) return;

    const isDownbeat = beat === 0;
    const osc = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();

    osc.connect(gain);
    gain.connect(this.audioContext.destination);

    osc.frequency.value = isDownbeat ? 1000 : 800;
    osc.type = 'sine';

    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(isDownbeat ? 0.5 : 0.3, time + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.1);

    osc.start(time);
    osc.stop(time + 0.1);

    if (this.onBeatCallback) {
      this.onBeatCallback(beat, time);
    }
  }

  public getCurrentBeat(): number {
    return this.currentBeat;
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  public getBPM(): number {
    return this.bpm;
  }

  public destroy(): void {
    this.stop();
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
  }
}

export const metronome = new AudioMetronome();
