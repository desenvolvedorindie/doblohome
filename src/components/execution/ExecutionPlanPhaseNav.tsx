import React from 'react';
import type { ExecutionPhaseDefinition, ExecutionStepStatus } from '../../data/executionPlanData';

interface ExecutionPlanPhaseNavProps {
  phases: ExecutionPhaseDefinition[];
  selectedPhaseId: string;
  onlyApplicable: boolean;
  statuses: Record<string, ExecutionStepStatus>;
  totalDone: number;
  totalCount: number;
  onSelectPhase: (phaseId: string) => void;
}

export const ExecutionPlanPhaseNav: React.FC<ExecutionPlanPhaseNavProps> = ({
  phases,
  selectedPhaseId,
  onlyApplicable,
  statuses,
  totalDone,
  totalCount,
  onSelectPhase,
}) => (
  <aside
    style={{
      width: '275px',
      flexShrink: 0,
      borderRight: '1px solid var(--border-color)',
      background: 'var(--bg-surface)',
      overflowY: 'auto',
      padding: '12px',
      display: 'flex',
      flexDirection: 'column',
      gap: '6px',
    }}
  >
    <button
      type="button"
      onClick={() => onSelectPhase('all')}
      style={{
        flexShrink: 0,
        textAlign: 'left',
        padding: '9px 11px',
        borderRadius: '8px',
        border: `1px solid ${selectedPhaseId === 'all' ? 'var(--primary)' : 'var(--border-color)'}`,
        background: selectedPhaseId === 'all' ? 'rgba(56, 189, 248, 0.14)' : 'transparent',
        color: 'var(--text-main)',
        fontSize: '12.5px',
        fontWeight: 700,
        cursor: 'pointer',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}
    >
      <span>🗺️ Todas as Fases (1–9)</span>
      <span style={{ fontSize: '11px', color: 'var(--primary)' }}>
        {totalDone}/{totalCount}
      </span>
    </button>

    <div style={{ height: '1px', background: 'var(--border-color)', margin: '4px 0' }} />

    {phases.map((phase) => {
      const steps = onlyApplicable ? phase.steps.filter((s) => s.isApplicable) : phase.steps;
      const doneCount = steps.filter((s) => statuses[s.id] === 'done').length;
      const pct = steps.length > 0 ? Math.round((doneCount / steps.length) * 100) : 0;
      const isActive = selectedPhaseId === phase.id;

      return (
        <button
          key={phase.id}
          type="button"
          onClick={() => onSelectPhase(phase.id)}
          style={{
            flexShrink: 0,
            textAlign: 'left',
            padding: '9px 10px',
            borderRadius: '8px',
            border: `1px solid ${isActive ? phase.accentColor : 'transparent'}`,
            background: isActive ? 'var(--bg-surface-hover)' : 'transparent',
            color: 'var(--text-main)',
            cursor: 'pointer',
            display: 'flex',
            flexDirection: 'column',
            gap: '5px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '12px', fontWeight: 600, lineHeight: 1.25 }}>
              {phase.icon} {phase.order}. {phase.title}
            </span>
            <span
              style={{
                fontSize: '10.5px',
                fontWeight: 700,
                color: doneCount === steps.length && steps.length > 0 ? '#10b981' : 'var(--text-muted)',
                flexShrink: 0,
              }}
            >
              {doneCount}/{steps.length}
            </span>
          </div>
          <div
            style={{
              height: '4px',
              borderRadius: '999px',
              background: 'rgba(148, 163, 184, 0.2)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${pct}%`,
                height: '100%',
                background: phase.accentColor,
                transition: 'width 0.2s ease',
              }}
            />
          </div>
        </button>
      );
    })}
  </aside>
);
