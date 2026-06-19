import React, { useRef, useEffect, useCallback } from 'react';
import type { ScoreData, Note } from '../../shared/index.js';
import { getPitchYPosition } from '../utils/music.js';

interface StaffRendererProps {
  score: ScoreData | null;
  width?: number;
  height?: number;
  editable?: boolean;
  selectedDuration?: number;
  onNoteAdd?: (note: Note) => void;
  onNoteClick?: (note: Note, e: React.MouseEvent) => void;
  onNoteMove?: (noteId: string, x: number, y: number) => void;
  className?: string;
}

const STAFF_SPACING = 10;
const STAFF_LINE_COUNT = 5;
const NOTE_HEAD_WIDTH = 12;
const NOTE_HEAD_HEIGHT = 9;
const MEASURE_WIDTH = 300;
const PADDING_LEFT = 80;
const PADDING_TOP = 60;

export const StaffRenderer: React.FC<StaffRendererProps> = ({
  score,
  width = 1400,
  height = 300,
  editable = false,
  selectedDuration = 4,
  onNoteAdd,
  onNoteClick,
  onNoteMove,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const draggingNoteRef = useRef<Note | null>(null);
  const dragOffsetRef = useRef({ x: 0, y: 0 });

  const getYPosition = useCallback(
    (pitch: string) => {
      const clef = score?.clef || { type: 'treble', x: 30 };
      return getPitchYPosition(pitch, clef, STAFF_SPACING).y;
    },
    [score]
  );

  const drawStaff = useCallback(
    (ctx: CanvasRenderingContext2D) => {
      if (!score) return;

      const staffY = PADDING_TOP + STAFF_SPACING * 4;

      ctx.strokeStyle = '#333';
      ctx.lineWidth = 1;

      for (let i = 0; i < STAFF_LINE_COUNT; i++) {
        const y = staffY - i * STAFF_SPACING;
        ctx.beginPath();
        ctx.moveTo(PADDING_LEFT, y);
        ctx.lineTo(width - 20, y);
        ctx.stroke();
      }

      for (let m = 0; m <= score.measures; m++) {
        const x = PADDING_LEFT + m * MEASURE_WIDTH;
        ctx.beginPath();
        ctx.moveTo(x, staffY - STAFF_SPACING * 4);
        ctx.lineTo(x, staffY);
        ctx.stroke();
      }

      ctx.font = 'bold 48px serif';
      ctx.fillStyle = '#1a1a2e';
      ctx.fillText('𝄞', PADDING_LEFT + 10, staffY - STAFF_SPACING * 2 + 10);

      if (score.timeSignature) {
        ctx.font = 'bold 24px serif';
        ctx.fillText(score.timeSignature.beats.toString(), PADDING_LEFT + 60, staffY - STAFF_SPACING * 2 - 5);
        ctx.fillText(score.timeSignature.noteValue.toString(), PADDING_LEFT + 60, staffY - 5);
      }
    },
    [score, width]
  );

  const drawNote = useCallback(
    (ctx: CanvasRenderingContext2D, note: Note, isDragging = false) => {
      if (!score) return;

      const staffY = PADDING_TOP + STAFF_SPACING * 4;
      const noteY = staffY + note.y;

      if (note.ledgerLines) {
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 1;
        const absLedger = Math.abs(note.ledgerLines);
        const direction = note.ledgerLines > 0 ? -1 : 1;
        for (let i = 1; i <= absLedger; i++) {
          const ledgerY = staffY + direction * (STAFF_SPACING * 4 + i * STAFF_SPACING);
          ctx.beginPath();
          ctx.moveTo(note.x - 10, ledgerY);
          ctx.lineTo(note.x + 10, ledgerY);
          ctx.stroke();
        }
      }

      ctx.save();
      if (isDragging) {
        ctx.globalAlpha = 0.7;
      }

      ctx.fillStyle = '#1a1a2e';
      ctx.beginPath();
      ctx.ellipse(note.x, noteY, NOTE_HEAD_WIDTH / 2, NOTE_HEAD_HEIGHT / 2, -0.3, 0, Math.PI * 2);
      ctx.fill();

      if (note.duration < 1) {
        ctx.fillStyle = '#f5f0e1';
        ctx.beginPath();
        ctx.ellipse(note.x, noteY, NOTE_HEAD_WIDTH / 3, NOTE_HEAD_HEIGHT / 3, -0.3, 0, Math.PI * 2);
        ctx.fill();
      }

      if (note.duration <= 4) {
        ctx.strokeStyle = '#1a1a2e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        const stemX = note.x + (note.duration < 1 ? -NOTE_HEAD_WIDTH / 2 : NOTE_HEAD_WIDTH / 2);
        const stemY = note.y < 0 ? noteY - STAFF_SPACING * 3 : noteY + STAFF_SPACING * 3;
        ctx.moveTo(stemX, noteY);
        ctx.lineTo(stemX, stemY);
        ctx.stroke();
      }

      if (note.dot) {
        ctx.fillStyle = '#1a1a2e';
        ctx.beginPath();
        ctx.arc(note.x + NOTE_HEAD_WIDTH, noteY, 2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.font = '10px sans-serif';
      ctx.fillStyle = '#666';
      ctx.textAlign = 'center';
      ctx.fillText(note.pitch, note.x, noteY + NOTE_HEAD_HEIGHT + 15);

      ctx.restore();
    },
    [score]
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, width, height);

    ctx.fillStyle = '#f5f0e1';
    ctx.fillRect(0, 0, width, height);

    drawStaff(ctx);

    if (score) {
      score.notes.forEach((note) => {
        if (note !== draggingNoteRef.current) {
          drawNote(ctx, note);
        }
      });
    }

    if (draggingNoteRef.current) {
      drawNote(ctx, draggingNoteRef.current, true);
    }
  }, [score, width, height, drawStaff, drawNote]);

  useEffect(() => {
    draw();
  }, [draw]);

  const getNoteAtPosition = useCallback(
    (x: number, y: number): Note | null => {
      if (!score) return null;

      for (const note of score.notes) {
        const dx = Math.abs(note.x - x);
        const staffY = PADDING_TOP + STAFF_SPACING * 4;
        const noteY = staffY + note.y;
        const dy = Math.abs(noteY - y);
        if (dx < NOTE_HEAD_WIDTH && dy < NOTE_HEAD_HEIGHT) {
          return note;
        }
      }
      return null;
    },
    [score]
  );

  const snapToGrid = useCallback(
    (x: number, y: number): { x: number; y: number; pitch: string; ledgerLines: number } => {
      const measure = Math.floor((x - PADDING_LEFT) / MEASURE_WIDTH);
      const positionInMeasure = ((x - PADDING_LEFT) % MEASURE_WIDTH) / MEASURE_WIDTH;
      const snappedPosition = Math.round(positionInMeasure * 4) / 4;
      const snappedX = PADDING_LEFT + measure * MEASURE_WIDTH + snappedPosition * MEASURE_WIDTH;

      const staffY = PADDING_TOP + STAFF_SPACING * 4;
      const relativeY = y - staffY;
      const snappedLine = Math.round(relativeY / (STAFF_SPACING / 2)) * (STAFF_SPACING / 2);

      const pitches = ['C5', 'D5', 'E5', 'F5', 'G5', 'A5', 'B5', 'C6', 'D6', 'E6', 'F6', 'G6', 'A6', 'B6'];
      const positions = [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7];
      const pitchIndex = positions.findIndex((p) => p * (STAFF_SPACING / 2) === snappedLine);
      const pitch = pitchIndex >= 0 ? pitches[pitchIndex] : 'C5';

      const { ledgerLines } = getPitchYPosition(pitch, score?.clef || { type: 'treble', x: 30 }, STAFF_SPACING);

      return { x: snappedX, y: snappedLine, pitch, ledgerLines };
    },
    [score]
  );

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!editable || !score) return;

      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const existingNote = getNoteAtPosition(x, y);
      if (existingNote) {
        onNoteClick?.(existingNote, e);
        return;
      }

      if (x < PADDING_LEFT) return;

      const snapped = snapToGrid(x, y);
      const measure = Math.floor((x - PADDING_LEFT) / MEASURE_WIDTH);
      const positionInMeasure = ((snapped.x - PADDING_LEFT) % MEASURE_WIDTH) / MEASURE_WIDTH;

      const newNote: Note = {
        id: Math.random().toString(36).substr(2, 9),
        pitch: snapped.pitch,
        duration: selectedDuration,
        measure,
        position: positionInMeasure,
        x: snapped.x,
        y: snapped.y,
        ledgerLines: snapped.ledgerLines,
      };

      onNoteAdd?.(newNote);
    },
    [editable, score, selectedDuration, getNoteAtPosition, snapToGrid, onNoteAdd, onNoteClick]
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!editable) return;

      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const note = getNoteAtPosition(x, y);
      if (note && onNoteMove) {
        draggingNoteRef.current = note;
        dragOffsetRef.current = { x: x - note.x, y: y - (PADDING_TOP + STAFF_SPACING * 4 + note.y) };
        e.preventDefault();
      }
    },
    [editable, getNoteAtPosition, onNoteMove]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!draggingNoteRef.current || !onNoteMove) return;

      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left - dragOffsetRef.current.x;
      const y = e.clientY - rect.top - dragOffsetRef.current.y;

      const snapped = snapToGrid(x, y);
      const measure = Math.floor((snapped.x - PADDING_LEFT) / MEASURE_WIDTH);
      const positionInMeasure = ((snapped.x - PADDING_LEFT) % MEASURE_WIDTH) / MEASURE_WIDTH;

      draggingNoteRef.current = {
        ...draggingNoteRef.current,
        pitch: snapped.pitch,
        x: snapped.x,
        y: snapped.y,
        measure,
        position: positionInMeasure,
        ledgerLines: snapped.ledgerLines,
      };

      onNoteMove(draggingNoteRef.current.id, snapped.x, snapped.y);
      draw();
    },
    [snapToGrid, onNoteMove, draw]
  );

  const handleMouseUp = useCallback(() => {
    if (draggingNoteRef.current && onNoteMove) {
      const note = draggingNoteRef.current;
      onNoteMove(note.id, note.x, note.y);
    }
    draggingNoteRef.current = null;
    draw();
  }, [onNoteMove, draw]);

  return (
    <div ref={containerRef} className={`relative overflow-auto ${className}`}>
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        onClick={handleCanvasClick}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        className={`rounded-lg shadow-lg ${editable ? 'cursor-crosshair' : ''}`}
        style={{ background: '#f5f0e1' }}
      />
    </div>
  );
};
