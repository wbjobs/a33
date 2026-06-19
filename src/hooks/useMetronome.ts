import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { AudioMetronome } from '../utils/audio.js';

interface UseMetronomeOptions {
  bpm: number;
  beatsPerMeasure: number;
  clockOffset: number;
  onBeat?: (beat: number) => void;
}

interface UseMetronomeResult {
  currentBeat: number;
  isPlaying: boolean;
  startAt: (serverStartTime: number) => void;
  stop: () => void;
  pause: () => void;
  resumeAt: (serverResumeTime: number, currentBeat: number) => void;
  audioMetronome: AudioMetronome | null;
}

export function useMetronome({
  bpm,
  beatsPerMeasure,
  clockOffset,
  onBeat,
}: UseMetronomeOptions): UseMetronomeResult {
  const [currentBeat, setCurrentBeat] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioMetronomeRef = useRef<AudioMetronome | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  useEffect(() => {
    audioMetronomeRef.current = new AudioMetronome();
    audioMetronomeRef.current.setBPM(bpm);
    audioMetronomeRef.current.setBeatsPerMeasure(beatsPerMeasure);
    audioMetronomeRef.current.setOnBeatCallback((beat) => {
      setCurrentBeat(beat);
      onBeat?.(beat);
    });

    return () => {
      if (audioMetronomeRef.current) {
        audioMetronomeRef.current.destroy();
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (audioMetronomeRef.current) {
      audioMetronomeRef.current.setBPM(bpm);
    }
  }, [bpm]);

  useEffect(() => {
    if (audioMetronomeRef.current) {
      audioMetronomeRef.current.setBeatsPerMeasure(beatsPerMeasure);
    }
  }, [beatsPerMeasure]);

  const startAt = useCallback(
    (serverStartTime: number) => {
      if (!audioMetronomeRef.current) return;

      audioMetronomeRef.current.resume().then(() => {
        audioMetronomeRef.current?.startAt(serverStartTime, clockOffset);
        setIsPlaying(true);
      });
    },
    [clockOffset]
  );

  const stop = useCallback(() => {
    if (audioMetronomeRef.current) {
      audioMetronomeRef.current.stop();
      setIsPlaying(false);
      setCurrentBeat(0);
    }
  }, []);

  const pause = useCallback(() => {
    if (audioMetronomeRef.current) {
      audioMetronomeRef.current.pause();
      setIsPlaying(false);
    }
  }, []);

  const resumeAt = useCallback(
    (serverResumeTime: number, currentBeat: number) => {
      if (!audioMetronomeRef.current) return;

      audioMetronomeRef.current.resume().then(() => {
        audioMetronomeRef.current?.resumeAt(serverResumeTime, clockOffset, currentBeat);
        setIsPlaying(true);
      });
    },
    [clockOffset]
  );

  return {
    currentBeat,
    isPlaying,
    startAt,
    stop,
    pause,
    resumeAt,
    audioMetronome: audioMetronomeRef.current,
  };
}
