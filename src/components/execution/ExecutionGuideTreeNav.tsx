import React, { useEffect, useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronRight } from 'lucide-react';
import { dbGet, dbSet } from '../../data/db';
import type { ExecutionPhaseDefinition } from '../../data/executionPlanData';
import { SidebarResizer } from '../layout/SidebarResizer';
import { buildLiveSlides } from './executionGuideTts';

interface ExecutionGuideTreeNavProps {
  phases: ExecutionPhaseDefinition[];
  activePhaseId: string;
  activeSlideIdx: number;
  onSelectStep: (phaseId: string, slideIdx: number) => void;
}

export const ExecutionGuideTreeNav: React.FC<ExecutionGuideTreeNavProps> = ({
  phases,
  activePhaseId,
  activeSlideIdx,
  onSelectStep,
}) => {
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() => ({
    [activePhaseId]: true,
  }));
  const [panelWidth, setPanelWidth] = useState<number>(340);

  useEffect(() => {
    dbGet<number>('doblo_guide_tree_width').then((saved) => {
      if (typeof saved === 'number' && saved >= 240 && saved <= 620) {
        setPanelWidth(saved);
      }
    });
  }, []);

  const handleSetWidth = (next: number) => {
    setPanelWidth(next);
    void dbSet('doblo_guide_tree_width', next);
  };

  useEffect(() => {
    setExpanded((prev) => ({ ...prev, [activePhaseId]: true }));
  }, [activePhaseId]);

  const togglePhase = (phaseId: string) => {
    setExpanded((prev) => ({ ...prev, [phaseId]: !prev[phaseId] }));
  };

  return (
    <aside
      style={{
        position: 'relative',
        width: panelWidth,
        flexShrink: 0,
        borderLeft: '1px solid var(--border-color)',
        background: 'var(--bg-surface)',
        display: 'flex',
        flexDirection: 'column',
        minHeight: 0,
      }}
    >
      <SidebarResizer
        side="right"
        width={panelWidth}
        setWidth={handleSetWidth}
        minWidth={240}
        maxWidth={620}
      />
      <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border-color)' }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
          Árvore do Plano de Execução
        </div>
      </div>

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '10px 10px',
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
        }}
      >
        {phases.map((phase) => {
          const isPhaseActive = phase.id === activePhaseId;
          const isOpen = Boolean(expanded[phase.id]);
          const phaseSlides = buildLiveSlides(phase);

          return (
            <div key={phase.id} style={{ display: 'flex', flexDirection: 'column' }}>
              <button
                type="button"
                onClick={() => togglePhase(phase.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  width: '100%',
                  textAlign: 'left',
                  padding: '7px 8px',
                  borderRadius: 8,
                  border: isPhaseActive ? '1px solid rgba(56, 189, 248, 0.45)' : '1px solid transparent',
                  background: isPhaseActive ? 'rgba(56, 189, 248, 0.1)' : 'transparent',
                  color: 'var(--text-main)',
                  cursor: 'pointer',
                  fontSize: 12.5,
                  fontWeight: 700,
                }}
              >
                {isOpen ? <ChevronDown size={14} color="#94a3b8" /> : <ChevronRight size={14} color="#94a3b8" />}
                <span>{phase.icon}</span>
                <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  F{phase.order} · {phase.title}
                </span>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    color: 'var(--text-muted)',
                    background: 'rgba(148, 163, 184, 0.15)',
                    borderRadius: 999,
                    padding: '1px 6px',
                  }}
                >
                  {Math.max(0, phaseSlides.length - 1)}
                </span>
              </button>

              {isOpen && (
                <div
                  style={{
                    marginLeft: 14,
                    paddingLeft: 10,
                    marginTop: 3,
                    marginBottom: 4,
                    borderLeft: '1px solid rgba(148, 163, 184, 0.28)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 3,
                  }}
                >
                  {phaseSlides.map((s, idx) => {
                    const isCurrent = isPhaseActive && idx === activeSlideIdx;
                    const isDone = isPhaseActive && idx < activeSlideIdx;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => onSelectStep(phase.id, idx)}
                        style={{
                          textAlign: 'left',
                          padding: '6px 9px',
                          borderRadius: 7,
                          border: isCurrent ? '1px solid #38bdf8' : '1px solid transparent',
                          background: isCurrent ? 'rgba(56, 189, 248, 0.14)' : 'transparent',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 6,
                        }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              fontSize: 10,
                              fontWeight: 700,
                              color: isCurrent ? '#38bdf8' : 'var(--text-muted)',
                            }}
                          >
                            {idx === 0 ? 'Visão Geral' : `Passo ${idx}`}
                            {s.estimatedHours !== undefined ? ` • ${s.estimatedHours}h` : ''}
                          </div>
                          <div
                            style={{
                              fontSize: 12,
                              fontWeight: isCurrent ? 700 : 500,
                              color: 'var(--text-main)',
                              lineHeight: 1.3,
                            }}
                          >
                            {s.title}
                          </div>
                        </div>
                        {isDone && <CheckCircle2 size={12} color="#10b981" style={{ flexShrink: 0 }} />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
};
