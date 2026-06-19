import type { Note, Clef, KeySignature, TimeSignature, ScoreData } from '../../shared/index.js';
import { generateId } from '../../shared/index.js';

const PITCH_ORDER = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

const TREBLE_CLEF_PITCHES: Record<string, number> = {
  'C4': -6, 'D4': -5, 'E4': -4, 'F4': -3, 'G4': -2, 'A4': -1, 'B4': 0,
  'C5': 1, 'D5': 2, 'E5': 3, 'F5': 4, 'G5': 5, 'A5': 6, 'B5': 7,
  'C6': 8, 'D6': 9, 'E6': 10, 'F6': 11, 'G6': 12,
};

export function getPitchYPosition(pitch: string, clef: Clef, staffSpacing: number): {
  y: number;
  ledgerLines: number;
} {
  const positions = clef.type === 'treble' ? TREBLE_CLEF_PITCHES : TREBLE_CLEF_PITCHES;
  const position = positions[pitch] ?? 0;
  const y = position * (staffSpacing / 2);
  const ledgerLines: number[] = [];
  if (position < -5) {
    for (let i = -6; i >= position; i -= 2) {
      ledgerLines.push(i);
    }
  } else if (position > 5) {
    for (let i = 6; i <= position; i += 2) {
      ledgerLines.push(i);
    }
  }
  return {
    y,
    ledgerLines: ledgerLines.length > 0 ? (position < -5 ? -ledgerLines.length : ledgerLines.length) : 0,
  };
}

export function getNoteDurationWidth(duration: number, measureWidth: number): number {
  const baseWidth = measureWidth / 8;
  switch (duration) {
    case 1: return baseWidth * 8;
    case 2: return baseWidth * 4;
    case 4: return baseWidth * 2;
    case 8: return baseWidth;
    case 16: return baseWidth * 0.5;
    default: return baseWidth * 2;
  }
}

export function createNote(
  pitch: string,
  duration: number,
  measure: number,
  position: number,
  x: number,
  y: number,
  ledgerLines?: number
): Note {
  return {
    id: generateId(),
    pitch,
    duration,
    measure,
    position,
    x,
    y,
    ledgerLines,
  };
}

export function createDefaultScore(): ScoreData {
  return {
    id: generateId(),
    title: '新乐谱',
    clef: { type: 'treble', x: 30 },
    keySignature: { sharps: 0 },
    timeSignature: { beats: 4, noteValue: 4 },
    measures: 8,
    notes: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

export function createSampleScore(): ScoreData {
  const score = createDefaultScore();
  const pitches = ['C5', 'D5', 'E5', 'F5', 'G5', 'A5', 'B5', 'C6'];
  const notes: Note[] = [];

  for (let m = 0; m < 4; m++) {
    for (let i = 0; i < 4; i++) {
      const pitchIndex = (m * 4 + i) % pitches.length;
      notes.push(createNote(
        pitches[pitchIndex],
        4,
        m,
        i * 0.25,
        100 + m * 300 + i * 70,
        0,
        0
      ));
    }
  }
  score.notes = notes;
  return score;
}

export function semitoneToPitch(semitone: number): string {
  const octave = Math.floor(semitone / 12) - 1;
  const noteIndex = semitone % 12;
  const noteNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  return noteNames[noteIndex] + octave;
}

export function pitchToSemitone(pitch: string): number {
  const match = pitch.match(/^([A-G])(#|b)?(\d)$/);
  if (!match) return 60;
  const [, note, accidental, octaveStr] = match;
  const octave = parseInt(octaveStr);
  const noteValues: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  let semitone = (octave + 1) * 12 + noteValues[note];
  if (accidental === '#') semitone += 1;
  if (accidental === 'b') semitone -= 1;
  return semitone;
}

export function transposePitch(pitch: string, semitones: number): string {
  const current = pitchToSemitone(pitch);
  return semitoneToPitch(current + semitones);
}
