import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Clock,
  ExternalLink,
  Plus,
  StickyNote,
  Trash2,
} from 'lucide-react';
import type {
  ExecutionPhaseDefinition,
  ExecutionPlanSavedState,
  ExecutionStepDefinition,
  ExecutionStepStatus,
} from '../../data/executionPlanData';
import type { ViewMode } from '../../types';

const STATUS_META: Record<
  ExecutionStepStatus,
  { label: string; color: string; bg: string; border: string }
> = {
  todo: {
    label: 'A fazer',
    color: 'var(--text-muted)',
    bg: 'rgba(148, 163, 184, 0.12)',
    border: 'rgba(148, 163, 184, 0.28)',
  },
  in_progress: {
    label: 'Em andamento',
    color: '#f59e0b',
    bg: 'rgba(245, 158, 11, 0.14)',
    border: 'rgba(245, 158, 11, 0.45)',
  },
  done: {
    label: 'Concluída',
    color: '#10b981',
    bg: 'rgba(16, 185, 129, 0.14)',
    border: 'rgba(16, 185, 129, 0.45)',
  },
};

export interface VisibleExecutionPhase extends ExecutionPhaseDefinition {
  filteredSteps: ExecutionStepDefinition[];
}

interface ExecutionPlanListViewProps {
  visiblePhases: VisibleExecutionPhase[];
  savedState: ExecutionPlanSavedState;
  collapsedPhases: Record<string, boolean>;
  expandedNotes: Record<string, boolean>;
  addingPhaseId: string | null;
  newStepTitle: string;
  newStepDesc: string;
  newStepHours: string;
  onToggleCollapsePhase: (phaseId: string) => void;
  onToggleExpandNote: (stepId: string) => void;
  onOpenAddingPhase: (phaseId: string) => void;
  onCycleStepStatus: (stepId: string) => void;
  onSetStepStatus: (stepId: string, status: ExecutionStepStatus) => void;
  onSetStepNote: (stepId: string, note: string) => void;
  onDeleteCustomStep: (stepId: string) => void;
  onChangeNewStepTitle: (v: string) => void;
  onChangeNewStepDesc: (v: string) => void;
  onChangeNewStepHours: (v: string) => void;
  onCancelAdding: () => void;
  onSubmitCustomStep: (phaseId: string) => void;
  onOpenView: (view: ViewMode) => void;
}

export const ExecutionPlanListView: React.FC<ExecutionPlanListViewProps> = ({
  visiblePhases,
  savedState,
  collapsedPhases,
  expandedNotes,
  addingPhaseId,
  newStepTitle,
  newStepDesc,
  newStepHours,
  onToggleCollapsePhase,
  onToggleExpandNote,
  onOpenAddingPhase,
  onCycleStepStatus,
  onSetStepStatus,
  onSetStepNote,
  onDeleteCustomStep,
  onChangeNewStepTitle,
  onChangeNewStepDesc,
  onChangeNewStepHours,
  onCancelAdding,
  onSubmitCustomStep,
  onOpenView,
}) => {
  if (visiblePhases.length === 0) {
    return (
      <div
        style={{
          padding: '40px 20px',
          textAlign: 'center',
          borderRadius: '12px',
          border: '1px dashed var(--border-color)',
          color: 'var(--text-muted)',
          fontSize: '13px',
        }}
      >
        Nenhuma etapa encontrada para os filtros atuais.
      </div>
    );
  }

  return (
    <>
      {visiblePhases.map((phase) => {
        const isCollapsed = Boolean(collapsedPhases[phase.id]);
        const doneInPhase = phase.filteredSteps.filter(
          (s) => savedState.statuses[s.id] === 'done'
        ).length;

        return (
          <section
            key={phase.id}
            style={{
              flexShrink: 0,
              borderRadius: '12px',
              border: '1px solid var(--border-color)',
              background: 'var(--bg-surface)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                padding: '12px 16px',
                borderBottom: isCollapsed ? 'none' : '1px solid var(--border-color)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '10px',
                borderLeft: `4px solid ${phase.accentColor}`,
              }}
            >
              <button
                type="button"
                onClick={() => onToggleCollapsePhase(phase.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-main)',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                {isCollapsed ? <ChevronRight size={16} /> : <ChevronDown size={16} />}
                <span style={{ fontSize: '18px' }}>{phase.icon}</span>
                <div>
                  <div style={{ fontSize: '14.5px', fontWeight: 700 }}>
                    Fase {phase.order}: {phase.title}
                  </div>
                  <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                    {phase.subtitle}
                  </div>
                </div>
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span
                  style={{
                    fontSize: '11.5px',
                    fontWeight: 700,
                    padding: '3px 8px',
                    borderRadius: '999px',
                    background: 'rgba(148, 163, 184, 0.14)',
                    color: 'var(--text-main)',
                  }}
                >
                  {doneInPhase}/{phase.filteredSteps.length} concluídas
                </span>

                {phase.relatedView && (
                  <button
                    type="button"
                    onClick={() => onOpenView(phase.relatedView!)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      height: '27px',
                      padding: '0 9px',
                      borderRadius: '6px',
                      border: '1px solid var(--border-color)',
                      background: 'var(--bg-primary)',
                      color: 'var(--primary)',
                      fontSize: '11.5px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <ExternalLink size={12} />
                    <span>{phase.relatedViewLabel || 'Abrir Aba'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onOpenAddingPhase(phase.id)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    height: '27px',
                    padding: '0 9px',
                    borderRadius: '6px',
                    border: '1px solid rgba(16, 185, 129, 0.4)',
                    background: 'rgba(16, 185, 129, 0.12)',
                    color: '#10b981',
                    fontSize: '11.5px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <Plus size={13} />
                  <span>Tarefa</span>
                </button>
              </div>
            </div>

            {!isCollapsed && (
              <div style={{ padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {phase.filteredSteps.map((step) => {
                  const status: ExecutionStepStatus = savedState.statuses[step.id] || 'todo';
                  const meta = STATUS_META[status];
                  const noteValue = savedState.notes[step.id] || '';
                  const showNote = Boolean(expandedNotes[step.id] || noteValue.trim().length > 0);

                  return (
                    <div
                      key={step.id}
                      style={{
                        padding: '11px 13px',
                        borderRadius: '9px',
                        border: `1px solid ${status === 'done' ? 'rgba(16, 185, 129, 0.35)' : 'var(--border-color)'}`,
                        background: 'var(--bg-primary)',
                        opacity: status === 'done' ? 0.82 : 1,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px' }}>
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', flex: 1 }}>
                          <button
                            type="button"
                            onClick={() => onCycleStepStatus(step.id)}
                            title="Clique para alternar: A fazer → Em andamento → Concluída"
                            style={{
                              background: 'transparent',
                              border: 'none',
                              padding: '2px 0 0',
                              cursor: 'pointer',
                              color: meta.color,
                              flexShrink: 0,
                            }}
                          >
                            {status === 'done' ? (
                              <CheckCircle2 size={20} color="#10b981" />
                            ) : status === 'in_progress' ? (
                              <Clock size={20} color="#f59e0b" />
                            ) : (
                              <Circle size={20} color="var(--text-muted)" />
                            )}
                          </button>

                          <div style={{ flex: 1 }}>
                            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '7px' }}>
                              <span
                                style={{
                                  fontSize: '13.5px',
                                  fontWeight: 700,
                                  textDecoration: status === 'done' ? 'line-through' : 'none',
                                  color: 'var(--text-main)',
                                }}
                              >
                                {step.title}
                              </span>
                              <span
                                style={{
                                  fontSize: '11px',
                                  padding: '1px 7px',
                                  borderRadius: '999px',
                                  background: 'rgba(148, 163, 184, 0.14)',
                                  color: 'var(--text-muted)',
                                  fontWeight: 600,
                                }}
                              >
                                ~{step.estimatedHours}h
                              </span>
                              {!step.isApplicable && (
                                <span
                                  style={{
                                    fontSize: '10.5px',
                                    padding: '1px 7px',
                                    borderRadius: '999px',
                                    background: 'rgba(100, 116, 139, 0.2)',
                                    color: 'var(--text-muted)',
                                  }}
                                >
                                  Opcional (desativado no projeto)
                                </span>
                              )}
                              {step.isCustom && (
                                <span
                                  style={{
                                    fontSize: '10.5px',
                                    padding: '1px 7px',
                                    borderRadius: '999px',
                                    background: 'rgba(56, 189, 248, 0.16)',
                                    color: 'var(--primary)',
                                  }}
                                >
                                  Personalizada
                                </span>
                              )}
                            </div>
                            <p style={{ fontSize: '12.5px', color: 'var(--text-muted)', margin: '4px 0 0', lineHeight: 1.45 }}>
                              {step.description}
                            </p>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                          <select
                            value={status}
                            onChange={(e) => onSetStepStatus(step.id, e.target.value as ExecutionStepStatus)}
                            aria-label={`Status da etapa ${step.title}`}
                            style={{
                              height: '26px',
                              padding: '0 8px',
                              borderRadius: '6px',
                              border: `1px solid ${meta.border}`,
                              background: meta.bg,
                              color: meta.color,
                              fontSize: '11.5px',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            <option value="todo">A fazer</option>
                            <option value="in_progress">Em andamento</option>
                            <option value="done">Concluída</option>
                          </select>

                          <button
                            type="button"
                            onClick={() => onToggleExpandNote(step.id)}
                            title="Adicionar/ver anotações da obra"
                            style={{
                              width: '26px',
                              height: '26px',
                              borderRadius: '6px',
                              border: '1px solid var(--border-color)',
                              background: noteValue.trim() ? 'rgba(245, 158, 11, 0.15)' : 'transparent',
                              color: noteValue.trim() ? '#f59e0b' : 'var(--text-muted)',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer',
                            }}
                          >
                            <StickyNote size={13} />
                          </button>

                          {step.isCustom && (
                            <button
                              type="button"
                              onClick={() => onDeleteCustomStep(step.id)}
                              title="Remover tarefa personalizada"
                              style={{
                                width: '26px',
                                height: '26px',
                                borderRadius: '6px',
                                border: '1px solid rgba(239, 68, 68, 0.35)',
                                background: 'rgba(239, 68, 68, 0.1)',
                                color: '#ef4444',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                              }}
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      </div>

                      {(step.tools.length > 0 || step.relatedView) && (
                        <div
                          style={{
                            paddingLeft: '30px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            flexWrap: 'wrap',
                            gap: '8px',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '5px' }}>
                            {step.tools.length > 0 && (
                              <span style={{ fontSize: '11px', color: 'var(--text-dim)', marginRight: '2px' }}>
                                🔧
                              </span>
                            )}
                            {step.tools.map((tool) => (
                              <span
                                key={tool}
                                style={{
                                  fontSize: '11px',
                                  padding: '2px 7px',
                                  borderRadius: '5px',
                                  border: '1px solid var(--border-color)',
                                  background: 'var(--bg-surface)',
                                  color: 'var(--text-muted)',
                                }}
                              >
                                {tool}
                              </span>
                            ))}
                          </div>

                          {step.relatedView && (
                            <button
                              type="button"
                              onClick={() => onOpenView(step.relatedView!)}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '2px 8px',
                                borderRadius: '5px',
                                border: '1px solid rgba(56, 189, 248, 0.35)',
                                background: 'rgba(56, 189, 248, 0.1)',
                                color: 'var(--primary)',
                                fontSize: '11px',
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              <ExternalLink size={11} />
                              <span>{step.relatedViewLabel || 'Abrir aba'}</span>
                            </button>
                          )}
                        </div>
                      )}

                      {step.safetyTip && (
                        <div
                          style={{
                            marginLeft: '30px',
                            padding: '7px 10px',
                            borderRadius: '7px',
                            border: '1px solid rgba(245, 158, 11, 0.35)',
                            background: 'rgba(245, 158, 11, 0.08)',
                            color: '#f59e0b',
                            fontSize: '11.5px',
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '7px',
                            lineHeight: 1.4,
                          }}
                        >
                          <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: '2px' }} />
                          <span>{step.safetyTip}</span>
                        </div>
                      )}

                      {showNote && (
                        <div style={{ marginLeft: '30px' }}>
                          <textarea
                            value={noteValue}
                            onChange={(e) => onSetStepNote(step.id, e.target.value)}
                            placeholder="Anotações da obra (fornecedor, custo, medidas conferidas, data...)"
                            rows={2}
                            style={{
                              width: '100%',
                              padding: '7px 10px',
                              borderRadius: '7px',
                              border: '1px solid var(--border-color)',
                              background: 'var(--bg-surface)',
                              color: 'var(--text-main)',
                              fontSize: '12px',
                              fontFamily: 'inherit',
                              resize: 'vertical',
                              outline: 'none',
                            }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}

                {addingPhaseId === phase.id && (
                  <div
                    style={{
                      padding: '12px',
                      borderRadius: '9px',
                      border: '1px dashed rgba(16, 185, 129, 0.5)',
                      background: 'rgba(16, 185, 129, 0.06)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                    }}
                  >
                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#10b981' }}>
                      Nova tarefa personalizada na Fase {phase.order}
                    </div>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <input
                        type="text"
                        value={newStepTitle}
                        onChange={(e) => onChangeNewStepTitle(e.target.value)}
                        placeholder="Título da etapa (ex: Instalar câmera de ré)"
                        style={{
                          flex: '1 1 240px',
                          height: '32px',
                          padding: '0 10px',
                          borderRadius: '6px',
                          border: '1px solid var(--border-color)',
                          background: 'var(--bg-primary)',
                          color: 'var(--text-main)',
                          fontSize: '12.5px',
                        }}
                      />
                      <input
                        type="number"
                        min="0.5"
                        step="0.5"
                        value={newStepHours}
                        onChange={(e) => onChangeNewStepHours(e.target.value)}
                        placeholder="Horas"
                        title="Horas estimadas"
                        style={{
                          width: '90px',
                          height: '32px',
                          padding: '0 10px',
                          borderRadius: '6px',
                          border: '1px solid var(--border-color)',
                          background: 'var(--bg-primary)',
                          color: 'var(--text-main)',
                          fontSize: '12.5px',
                        }}
                      />
                    </div>
                    <input
                      type="text"
                      value={newStepDesc}
                      onChange={(e) => onChangeNewStepDesc(e.target.value)}
                      placeholder="Descrição ou observações (opcional)"
                      style={{
                        height: '32px',
                        padding: '0 10px',
                        borderRadius: '6px',
                        border: '1px solid var(--border-color)',
                        background: 'var(--bg-primary)',
                        color: 'var(--text-main)',
                        fontSize: '12px',
                      }}
                    />
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                      <button
                        type="button"
                        onClick={onCancelAdding}
                        style={{
                          height: '28px',
                          padding: '0 10px',
                          borderRadius: '6px',
                          border: '1px solid var(--border-color)',
                          background: 'transparent',
                          color: 'var(--text-muted)',
                          fontSize: '12px',
                          cursor: 'pointer',
                        }}
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={() => onSubmitCustomStep(phase.id)}
                        style={{
                          height: '28px',
                          padding: '0 12px',
                          borderRadius: '6px',
                          border: 'none',
                          background: '#10b981',
                          color: '#fff',
                          fontSize: '12px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Adicionar Etapa
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        );
      })}
    </>
  );
};
