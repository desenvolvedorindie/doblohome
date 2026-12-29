import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import {
  ExecutionPhaseDefinition,
  ExecutionStepDefinition,
  ExecutionStepStatus,
} from '../../data/executionPlanData';
import { ViewMode } from '../../types';
import { ExecutionKanbanCard } from './ExecutionKanbanCard';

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
                    <ExecutionKanbanCard
                      key={step.id}
                      step={step}
                      phase={phase}
                      status={status}
                      noteVal={noteVal}
                      noteOpen={noteOpen}
                      isDragging={isDragging}
                      onDragStart={(e, id) => {
                        setDraggingStepId(id);
                        e.dataTransfer.setData('text/plain', id);
                        e.dataTransfer.effectAllowed = 'move';
                      }}
                      onDragEnd={() => {
                        setDraggingStepId(null);
                        setDragOverCol(null);
                      }}
                      onToggleNote={(id) =>
                        setOpenNotes((prev) => ({ ...prev, [id]: !prev[id] }))
                      }
                      onSetNote={onSetNote}
                      onSetStatus={onSetStatus}
                      onOpenView={onOpenView}
                      onDeleteCustomStep={onDeleteCustomStep}
                    />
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
