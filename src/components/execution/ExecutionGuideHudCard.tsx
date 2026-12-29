import React from 'react';
import type { LiveSlide } from './executionGuideTts';

interface ExecutionGuideHudCardProps {
  slide: LiveSlide;
}

export const ExecutionGuideHudCard: React.FC<ExecutionGuideHudCardProps> = ({ slide }) => (
  <div
    style={{
      position: 'absolute',
      left: 20,
      bottom: 20,
      width: 'min(490px, 90%)',
      background: 'rgba(15, 23, 42, 0.9)',
      border: '1px solid rgba(56, 189, 248, 0.45)',
      borderRadius: 14,
      padding: '18px 20px',
      backdropFilter: 'blur(8px)',
      boxShadow: '0 14px 36px rgba(0, 0, 0, 0.5)',
    }}
  >
    <div
      style={{
        display: 'inline-block',
        fontSize: 10,
        fontWeight: 800,
        letterSpacing: '0.08em',
        color: '#0f172a',
        background: '#38bdf8',
        borderRadius: 5,
        padding: '3px 8px',
        marginBottom: 8,
      }}
    >
      {slide.badge}
    </div>
    <div style={{ fontSize: 19, fontWeight: 800, color: '#f8fafc', lineHeight: 1.25, marginBottom: 8 }}>
      {slide.title}
    </div>
    <div
      style={{
        fontSize: 13.5,
        color: '#cbd5e1',
        lineHeight: 1.48,
        marginBottom: 12,
        whiteSpace: 'pre-line',
        maxHeight: 200,
        overflowY: 'auto',
        paddingRight: 4,
      }}
    >
      {slide.detail}
    </div>
    {slide.safetyTip && (
      <div
        style={{
          fontSize: 12,
          color: '#fde68a',
          background: 'rgba(245, 158, 11, 0.14)',
          border: '1px solid rgba(245, 158, 11, 0.35)',
          borderRadius: 8,
          padding: '6px 10px',
          marginBottom: 10,
        }}
      >
        ⚠️ {slide.safetyTip}
      </div>
    )}
    {slide.tools.length > 0 && (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {slide.tools.map((tool) => (
          <span
            key={tool}
            style={{
              fontSize: 11,
              fontWeight: 600,
              color: '#7dd3fc',
              background: 'rgba(56, 189, 248, 0.14)',
              border: '1px solid rgba(56, 189, 248, 0.35)',
              borderRadius: 999,
              padding: '3px 10px',
            }}
          >
            🔧 {tool}
          </span>
        ))}
      </div>
    )}
  </div>
);
