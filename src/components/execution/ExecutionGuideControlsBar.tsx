import React from 'react';
import { Pause, Play, RotateCcw, SkipBack, SkipForward, Volume2, VolumeX } from 'lucide-react';
import type { LiveSlide } from './executionGuideTts';

interface ExecutionGuideControlsBarProps {
  slides: LiveSlide[];
  slideIdx: number;
  isPlaying: boolean;
  isMuted: boolean;
  speechRate: number;
  onRestart: () => void;
  onPrev: () => void;
  onTogglePlay: () => void;
  onNext: () => void;
  onSelectSlide: (idx: number) => void;
  onCycleRate: () => void;
  onToggleMute: () => void;
}

export const ExecutionGuideControlsBar: React.FC<ExecutionGuideControlsBarProps> = ({
  slides,
  slideIdx,
  isPlaying,
  isMuted,
  speechRate,
  onRestart,
  onPrev,
  onTogglePlay,
  onNext,
  onSelectSlide,
  onCycleRate,
  onToggleMute,
}) => {
  const progressPct = Math.round(((slideIdx + 1) / slides.length) * 100);

  return (
    <div
      style={{
        padding: '10px 18px',
        background: 'rgba(15, 23, 42, 0.96)',
        borderTop: '1px solid rgba(148, 163, 184, 0.2)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        flexWrap: 'wrap',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <button type="button" className="btn-compact" onClick={onRestart} title="Reiniciar">
          <RotateCcw size={14} />
        </button>
        <button type="button" className="btn-compact" onClick={onPrev} disabled={slideIdx === 0}>
          <SkipBack size={14} />
        </button>
        <button
          type="button"
          className="btn-compact primary active"
          onClick={onTogglePlay}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
        >
          {isPlaying ? <Pause size={14} /> : <Play size={14} />}
          <span>{isPlaying ? 'Pausar' : 'Reproduzir'}</span>
        </button>
        <button
          type="button"
          className="btn-compact"
          onClick={onNext}
          disabled={slideIdx === slides.length - 1}
        >
          <SkipForward size={14} />
        </button>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, justifyContent: 'center' }}>
        {slides.map((s, idx) => (
          <button
            key={s.id}
            type="button"
            onClick={() => onSelectSlide(idx)}
            style={{
              height: 8,
              width: idx === slideIdx ? 28 : 14,
              borderRadius: 999,
              border: 'none',
              cursor: 'pointer',
              background: idx <= slideIdx ? '#38bdf8' : 'rgba(148, 163, 184, 0.3)',
              transition: 'all 0.2s',
            }}
            title={s.title}
          />
        ))}
        <span style={{ fontSize: 11, color: '#94a3b8', marginLeft: 6 }}>{progressPct}%</span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <button
          type="button"
          className="btn-compact"
          onClick={onCycleRate}
          title="Velocidade da narração"
        >
          {speechRate.toFixed(1)}x
        </button>
        <button
          type="button"
          className="btn-compact"
          onClick={onToggleMute}
          title={isMuted ? 'Ativar áudio' : 'Silenciar'}
        >
          {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
        </button>
      </div>
    </div>
  );
};
