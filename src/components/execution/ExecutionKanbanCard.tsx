import React from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  GripVertical,
  StickyNote,
  Trash2,
} from 'lucide-react';
import {
  ExecutionPhaseDefinition,
  ExecutionStepDefinition,
  ExecutionStepStatus,
} from '../../data/executionPlanData';
import { ViewMode } from '../../types';

export interface ExecutionKanbanCardProps {
  step: ExecutionStepDefinition;
  phase: ExecutionPhaseDefinition;
  status: ExecutionStepStatus;
  noteVal: string;
  noteOpen: boolean;
  isDragging: boolean;
  onDragStart: (e: React.DragEvent, stepId: string) => void;
  onDragEnd: () => void;
  onToggleNote: (stepId: string) => void;
  onSetNote: (stepId: string, note: string) => void;
  onSetStatus: (stepId: string, status: ExecutionStepStatus) => void;
  onOpenView: (view: ViewMode) => void;
  onDeleteCustomStep: (stepId: string) => void;
}

export const ExecutionKanbanCard: React.FC<ExecutionKanbanCardProps> = ({
  step,
  phase,
  status,
  noteVal,
  noteOpen,
  isDragging,
  onDragStart,
  onDragEnd,
  onToggleNote,
  onSetNote,
  onSetStatus,
  onOpenView,
  onDeleteCustomStep,
}) => (
  <article
    draggable
    onDragStart={(e) => onDragStart(e, step.id)}
    onDragEnd={onDragEnd}
    style={{
      flexShrink: 0,
      padding: '10px 11px',
      borderRadius: '9px',
      border: '1px solid var(--border-color)',
      borderLeft: `4px solid ${phase.accentColor}`,
      background: 'var(--bg-primary)',
      opacity: isDragging ? 0.45 : status === 'done' ? 0.85 : 1,
      cursor: 'grab',
      display: 'flex',
      flexDirection: 'column',
      gap: '7px',
      boxShadow: '0 2px 6px rgba(0,0,0,0.12)',
    }}
  >
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
      <span
        style={{
          fontSize: '10.5px',
          fontWeight: 700,
          padding: '2px 7px',
          borderRadius: '5px',
          background: `${phase.accentColor}22`,
          color: phase.accentColor,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          maxWidth: '75%',
        }}
        title={`Fase ${phase.order}: ${phase.title}`}
      >
        {phase.icon} F{phase.order} · {phase.title}
      </span>

      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
        <span style={{ fontSize: '10.5px', fontWeight: 600, color: 'var(--text-muted)' }}>
          ~{step.estimatedHours}h
        </span>
        <GripVertical size={13} color="var(--text-dim)" />
      </div>
    </div>

    <div
      style={{
        fontSize: '13px',
        fontWeight: 700,
        color: 'var(--text-main)',
        lineHeight: 1.3,
        textDecoration: status === 'done' ? 'line-through' : 'none',
      }}
    >
      {step.title}
    </div>

    <p style={{ fontSize: '11.5px', color: 'var(--text-muted)', margin: 0, lineHeight: 1.4 }}>
      {step.description}
    </p>

    {step.tools.length > 0 && (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
        {step.tools.map((tool) => (
          <span
            key={tool}
            style={{
              fontSize: '10.5px',
              padding: '1px 6px',
              borderRadius: '4px',
              border: '1px solid var(--border-color)',
              background: 'var(--bg-surface)',
              color: 'var(--text-muted)',
            }}
          >
            {tool}
          </span>
        ))}
      </div>
    )}

    {step.safetyTip && (
      <div
        style={{
          padding: '5px 8px',
          borderRadius: '6px',
          border: '1px solid rgba(245, 158, 11, 0.35)',
          background: 'rgba(245, 158, 11, 0.08)',
          color: '#f59e0b',
          fontSize: '11px',
          display: 'flex',
          alignItems: 'flex-start',
          gap: '5px',
          lineHeight: 1.35,
        }}
      >
        <AlertTriangle size={12} style={{ flexShrink: 0, marginTop: '2px' }} />
        <span>{step.safetyTip}</span>
      </div>
    )}

    {noteOpen && (
      <textarea
        value={noteVal}
        onChange={(e) => onSetNote(step.id, e.target.value)}
        placeholder="Nota da obra (fornecedor, custo, data...)"
        rows={2}
        onMouseDown={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          padding: '6px 8px',
          borderRadius: '6px',
          border: '1px solid var(--border-color)',
          background: 'var(--bg-surface)',
          color: 'var(--text-main)',
          fontSize: '11.5px',
          fontFamily: 'inherit',
          resize: 'vertical',
          outline: 'none',
        }}
      />
    )}

    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '6px',
        paddingTop: '4px',
        borderTop: '1px solid var(--border-color)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap' }}>
        {step.relatedView && (
          <button
            type="button"
            onClick={() => onOpenView(step.relatedView!)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '2px 7px',
              borderRadius: '5px',
              border: '1px solid rgba(56, 189, 248, 0.35)',
              background: 'rgba(56, 189, 248, 0.1)',
              color: 'var(--primary)',
              fontSize: '10.5px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <ExternalLink size={10} />
            <span>{step.relatedViewLabel || 'Abrir'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => onToggleNote(step.id)}
          title="Anotações da obra"
          style={{
            width: '24px',
            height: '24px',
            borderRadius: '5px',
            border: '1px solid var(--border-color)',
            background: noteVal.trim() ? 'rgba(245, 158, 11, 0.15)' : 'transparent',
            color: noteVal.trim() ? '#f59e0b' : 'var(--text-muted)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <StickyNote size={12} />
        </button>

        {step.isCustom && (
          <button
            type="button"
            onClick={() => onDeleteCustomStep(step.id)}
            title="Excluir tarefa personalizada"
            style={{
              width: '24px',
              height: '24px',
              borderRadius: '5px',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              background: 'rgba(239, 68, 68, 0.1)',
              color: '#ef4444',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <Trash2 size={12} />
          </button>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
        {status !== 'todo' && (
          <button
            type="button"
            onClick={() => onSetStatus(step.id, status === 'done' ? 'in_progress' : 'todo')}
            title={status === 'done' ? 'Voltar para Em Andamento' : 'Voltar para A Fazer'}
            style={{
              height: '24px',
              padding: '0 6px',
              borderRadius: '5px',
              border: '1px solid var(--border-color)',
              background: 'var(--bg-surface)',
              color: 'var(--text-muted)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '3px',
              fontSize: '10.5px',
              cursor: 'pointer',
            }}
          >
            <ArrowLeft size={11} />
          </button>
        )}
        {status !== 'done' && (
          <button
            type="button"
            onClick={() => onSetStatus(step.id, status === 'todo' ? 'in_progress' : 'done')}
            title={status === 'todo' ? 'Mover para Em Andamento' : 'Marcar como Concluída'}
            style={{
              height: '24px',
              padding: '0 7px',
              borderRadius: '5px',
              border: `1px solid ${status === 'todo' ? 'rgba(245, 158, 11, 0.4)' : 'rgba(16, 185, 129, 0.45)'}`,
              background:
                status === 'todo' ? 'rgba(245, 158, 11, 0.12)' : 'rgba(16, 185, 129, 0.14)',
              color: status === 'todo' ? '#f59e0b' : '#10b981',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '3px',
              fontSize: '10.5px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <span>{status === 'todo' ? 'Iniciar' : 'Concluir'}</span>
            <ArrowRight size={11} />
          </button>
        )}
      </div>
    </div>
  </article>
);
