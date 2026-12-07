import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  GripVertical,
  Plus,
  StickyNote,
  Trash2,
} from 'lucide-react';
import {
  ExecutionPhaseDefinition,
  ExecutionStepDefinition,
  ExecutionStepStatus,
} from '../../data/executionPlanData';
import { ViewMode } from '../../types';

interface KanbanCardItem {
  step: ExecutionStepDefinition;
  phase: ExecutionPhaseDefinition;
  status: ExecutionStepStatus;
}

interface ExecutionKanbanBoardProps {
  phases: ExecutionPhaseDefinition[];
  selectedPhaseId: string;
  onlyApplicable: boolean;
  searchQuery: string;
  statuses: Record<string, ExecutionStepStatus>;
  notes: Record<string, string>;
  onSetStatus: (stepId: string, status: ExecutionStepStatus) => void;
  onSetNote: (stepId: string, note: string) => void;
  onOpenView: (view: ViewMode) => void;
  onAddCustomStep: (phaseId: string, title: string, desc: string, hours: number) => void;
  onDeleteCustomStep: (stepId: string) => void;
}

const COLUMNS: Array<{
  status: ExecutionStepStatus;
  title: string;
  icon: string;
  accent: string;
  bgTint: string;
}> = [
  {
    status: 'todo',
    title: 'A Fazer',
    icon: '📋',
    accent: '#94a3b8',
    bgTint: 'rgba(148, 163, 184, 0.08)',
  },
  {
    status: 'in_progress',
    title: 'Em Andamento',
    icon: '🔨',
    accent: '#f59e0b',
    bgTint: 'rgba(245, 158, 11, 0.08)',
  },
  {
    status: 'done',
    title: 'Concluídas',
    icon: '✅',
    accent: '#10b981',
    bgTint: 'rgba(16, 185, 129, 0.08)',
  },
];

export const ExecutionKanbanBoard: React.FC<ExecutionKanbanBoardProps> = ({
  phases,
  selectedPhaseId,
  onlyApplicable,
  searchQuery,
  statuses,
  notes,
  onSetStatus,
  onSetNote,
  onOpenView,
  onAddCustomStep,
  onDeleteCustomStep,
}) => {
  const [draggingStepId, setDraggingStepId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<ExecutionStepStatus | null>(null);
  const [openNotes, setOpenNotes] = useState<Record<string, boolean>>({});
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [newTitle, setNewTitle] = useState<string>('');
  const [newDesc, setNewDesc] = useState<string>('');
  const [newHours, setNewHours] = useState<string>('2');
  const [newPhaseId, setNewPhaseId] = useState<string>(
    selectedPhaseId !== 'all' ? selectedPhaseId : phases[0]?.id || 'phase-1-prep'
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const cardsByCol: Record<ExecutionStepStatus, KanbanCardItem[]> = {
    todo: [],
    in_progress: [],
    done: [],
  };

  for (const phase of phases) {
    if (selectedPhaseId !== 'all' && phase.id !== selectedPhaseId) continue;
    for (const step of phase.steps) {
      if (onlyApplicable && !step.isApplicable) continue;
      if (normalizedQuery) {
        const hay = [
          phase.title,
          step.title,
          step.description,
          step.safetyTip || '',
          step.tools.join(' '),
          notes[step.id] || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(normalizedQuery)) continue;
      }
      const status = statuses[step.id] || 'todo';
      cardsByCol[status].push({ step, phase, status });
    }
  }

  const handleDropOnColumn = (targetStatus: ExecutionStepStatus, e: React.DragEvent) => {
    e.preventDefault();
    const stepId = e.dataTransfer.getData('text/plain') || draggingStepId;
    if (stepId) {
      onSetStatus(stepId, targetStatus);
    }
    setDraggingStepId(null);
    setDragOverCol(null);
  };

  const handleSubmitNew = () => {
    const title = newTitle.trim();
    if (!title) return;
    const targetPhase = selectedPhaseId !== 'all' ? selectedPhaseId : newPhaseId;
    onAddCustomStep(targetPhase, title, newDesc.trim(), Math.max(0.5, Number(newHours) || 2));
    setNewTitle('');
    setNewDesc('');
    setNewHours('2');
    setShowAddForm(false);
  };

  return (
    <div
      style={{
        flex: 1,
        minHeight: 0,
        display: 'grid',
        gridTemplateColumns: 'repeat(3, minmax(290px, 1fr))',
        gap: '14px',
        overflowX: 'auto',
        overflowY: 'hidden',
        paddingBottom: '4px',
      }}
    >
      {COLUMNS.map((col) => {
        const items = cardsByCol[col.status];
        const colHours = items.reduce((acc, it) => acc + it.step.estimatedHours, 0);
        const isOver = dragOverCol === col.status;

        return (
          <div
            key={col.status}
            onDragOver={(e) => {
              e.preventDefault();
              if (dragOverCol !== col.status) setDragOverCol(col.status);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                setDragOverCol(null);
              }
            }}
            onDrop={(e) => handleDropOnColumn(col.status, e)}
            style={{
              display: 'flex',
              flexDirection: 'column',
              minHeight: 0,
              borderRadius: '12px',
              border: `1.5px solid ${isOver ? col.accent : 'var(--border-color)'}`,
              background: isOver ? col.bgTint : 'var(--bg-surface)',
              transition: 'border-color 0.15s ease, background 0.15s ease',
              overflow: 'hidden',
            }}
          >
            {/* Cabeçalho da Coluna Kanban */}
            <div
              style={{
                flexShrink: 0,
                padding: '11px 14px',
                borderBottom: '1px solid var(--border-color)',
                borderTop: `3px solid ${col.accent}`,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '15px' }}>{col.icon}</span>
                <span style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-main)' }}>
                  {col.title}
                </span>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    padding: '1px 8px',
                    borderRadius: '999px',
                    background: 'rgba(148, 163, 184, 0.16)',
                    color: col.accent,
                  }}
                >
                  {items.length}
                </span>
              </div>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>
                ~{colHours}h
              </span>
            </div>

            {/* Lista Scrollável de Cards */}
            <div
              style={{
                flex: 1,
                minHeight: 0,
                overflowY: 'auto',
                padding: '10px',
                display: 'flex',
                flexDirection: 'column',
                gap: '9px',
              }}
            >
              {items.length === 0 ? (
                <div
                  style={{
                    flexShrink: 0,
                    padding: '24px 12px',
                    textAlign: 'center',
                    borderRadius: '8px',
                    border: '1px dashed var(--border-color)',
                    color: 'var(--text-dim)',
                    fontSize: '12px',
                  }}
                >
                  Arraste etapas para cá ou use as setas dos cards.
                </div>
              ) : (
                items.map(({ step, phase, status }) => {
                  const noteVal = notes[step.id] || '';
                  const noteOpen = Boolean(openNotes[step.id] || noteVal.trim().length > 0);
                  const isDragging = draggingStepId === step.id;

                  return (
                    <article
                      key={step.id}
                      draggable
                      onDragStart={(e) => {
                        setDraggingStepId(step.id);
                        e.dataTransfer.setData('text/plain', step.id);
                        e.dataTransfer.effectAllowed = 'move';
                      }}
                      onDragEnd={() => {
                        setDraggingStepId(null);
                        setDragOverCol(null);
                      }}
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
                      {/* Linha topo: Fase + horas + grip */}
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '6px',
                        }}
                      >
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
                          <span
                            style={{
                              fontSize: '10.5px',
                              fontWeight: 600,
                              color: 'var(--text-muted)',
                            }}
                          >
                            ~{step.estimatedHours}h
                          </span>
                          <GripVertical size={13} color="var(--text-dim)" />
                        </div>
                      </div>

                      {/* Título */}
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

                      {/* Descrição */}
                      <p
                        style={{
                          fontSize: '11.5px',
                          color: 'var(--text-muted)',
                          margin: 0,
                          lineHeight: 1.4,
                        }}
                      >
                        {step.description}
                      </p>

                      {/* Ferramentas compactas */}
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

                      {/* Alerta de segurança compacto */}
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

                      {/* Nota da obra */}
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

                      {/* Rodapé do Card: Atalho + Nota + Mover Coluna */}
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
                            onClick={() =>
                              setOpenNotes((prev) => ({ ...prev, [step.id]: !prev[step.id] }))
                            }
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

                        {/* Botões rápidos de mover coluna */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          {status !== 'todo' && (
                            <button
                              type="button"
                              onClick={() =>
                                onSetStatus(step.id, status === 'done' ? 'in_progress' : 'todo')
                              }
                              title={
                                status === 'done' ? 'Voltar para Em Andamento' : 'Voltar para A Fazer'
                              }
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
                              onClick={() =>
                                onSetStatus(step.id, status === 'todo' ? 'in_progress' : 'done')
                              }
                              title={
                                status === 'todo'
                                  ? 'Mover para Em Andamento'
                                  : 'Marcar como Concluída'
                              }
                              style={{
                                height: '24px',
                                padding: '0 7px',
                                borderRadius: '5px',
                                border: `1px solid ${status === 'todo' ? 'rgba(245, 158, 11, 0.4)' : 'rgba(16, 185, 129, 0.45)'}`,
                                background:
                                  status === 'todo'
                                    ? 'rgba(245, 158, 11, 0.12)'
                                    : 'rgba(16, 185, 129, 0.14)',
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
                })
              )}

              {/* Botão / Form de nova tarefa na coluna A Fazer */}
              {col.status === 'todo' && (
                <div style={{ flexShrink: 0, marginTop: '2px' }}>
                  {!showAddForm ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedPhaseId !== 'all') setNewPhaseId(selectedPhaseId);
                        setShowAddForm(true);
                      }}
                      style={{
                        width: '100%',
                        height: '32px',
                        borderRadius: '8px',
                        border: '1px dashed rgba(16, 185, 129, 0.45)',
                        background: 'rgba(16, 185, 129, 0.07)',
                        color: '#10b981',
                        fontSize: '12px',
                        fontWeight: 600,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '5px',
                        cursor: 'pointer',
                      }}
                    >
                      <Plus size={14} />
                      <span>Adicionar tarefa</span>
                    </button>
                  ) : (
                    <div
                      style={{
                        padding: '10px',
                        borderRadius: '8px',
                        border: '1px dashed rgba(16, 185, 129, 0.5)',
                        background: 'var(--bg-primary)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '7px',
                      }}
                    >
                      {selectedPhaseId === 'all' && (
                        <select
                          value={newPhaseId}
                          onChange={(e) => setNewPhaseId(e.target.value)}
                          style={{
                            height: '28px',
                            padding: '0 8px',
                            borderRadius: '6px',
                            border: '1px solid var(--border-color)',
                            background: 'var(--bg-surface)',
                            color: 'var(--text-main)',
                            fontSize: '11.5px',
                          }}
                        >
                          {phases.map((p) => (
                            <option key={p.id} value={p.id}>
                              Fase {p.order}: {p.title}
                            </option>
                          ))}
                        </select>
                      )}
                      <input
                        type="text"
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        placeholder="Título da tarefa..."
                        style={{
                          height: '30px',
                          padding: '0 8px',
                          borderRadius: '6px',
                          border: '1px solid var(--border-color)',
                          background: 'var(--bg-surface)',
                          color: 'var(--text-main)',
                          fontSize: '12px',
                        }}
                      />
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <input
                          type="text"
                          value={newDesc}
                          onChange={(e) => setNewDesc(e.target.value)}
                          placeholder="Descrição (opcional)"
                          style={{
                            flex: 1,
                            height: '28px',
                            padding: '0 8px',
                            borderRadius: '6px',
                            border: '1px solid var(--border-color)',
                            background: 'var(--bg-surface)',
                            color: 'var(--text-main)',
                            fontSize: '11.5px',
                          }}
                        />
                        <input
                          type="number"
                          min="0.5"
                          step="0.5"
                          value={newHours}
                          onChange={(e) => setNewHours(e.target.value)}
                          title="Horas estimadas"
                          style={{
                            width: '62px',
                            height: '28px',
                            padding: '0 6px',
                            borderRadius: '6px',
                            border: '1px solid var(--border-color)',
                            background: 'var(--bg-surface)',
                            color: 'var(--text-main)',
                            fontSize: '11.5px',
                          }}
                        />
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px' }}>
                        <button
                          type="button"
                          onClick={() => setShowAddForm(false)}
                          style={{
                            height: '26px',
                            padding: '0 8px',
                            borderRadius: '5px',
                            border: '1px solid var(--border-color)',
                            background: 'transparent',
                            color: 'var(--text-muted)',
                            fontSize: '11.5px',
                            cursor: 'pointer',
                          }}
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          onClick={handleSubmitNew}
                          style={{
                            height: '26px',
                            padding: '0 10px',
                            borderRadius: '5px',
                            border: 'none',
                            background: '#10b981',
                            color: '#fff',
                            fontSize: '11.5px',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          Salvar
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
