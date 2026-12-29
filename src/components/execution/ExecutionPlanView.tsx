import React, { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { ExecutionKanbanBoard } from './ExecutionKanbanBoard';
import { ExecutionPlanHeader } from './ExecutionPlanHeader';
import { ExecutionPlanPhaseNav } from './ExecutionPlanPhaseNav';
import { ExecutionPlanListView } from './ExecutionPlanListView';
import { useSolar } from '../../context/SolarContext';
import { useProject } from '../../context/ProjectContext';
import { isPopMotorcycleItem } from '../../three/CabinCargoVisualizer';
import {
  buildExecutionPlanPhases,
  exportExecutionPlanToMarkdown,
  loadExecutionPlanState,
  saveExecutionPlanState,
  ExecutionPlanSavedState,
  ExecutionStepStatus,
} from '../../data/executionPlanData';

type StatusFilter = 'all' | ExecutionStepStatus;

export const ExecutionPlanView: React.FC = () => {
  const {
    structureMaterial,
    stackLevels,
    energyStats,
    activePanelPreset,
    cargoBox,
    waterTank,
    underbodyWaterTank,
    awning,
    airConditioner,
    internalBoxes,
    activeBatteryPreset,
    activeMpptPreset,
    activeB2bPreset,
    b2bCharger,
    usinaCharger,
    activeFridgePreset,
    activeStovePreset,
    activePortaPottiPreset,
    cabinCargoItems,
    setViewMode,
    flashToast,
  } = useSolar();

  const { currentProject } = useProject();
  const projectId = currentProject?.id || 'default';
  const projectName = currentProject?.name || 'Motorhome Fiat Doblò';

  const [savedState, setSavedState] = useState<ExecutionPlanSavedState>(() =>
    loadExecutionPlanState(projectId)
  );
  const [layoutMode, setLayoutMode] = useState<'kanban' | 'list'>(() => {
    try {
      const saved = localStorage.getItem('doblo_execution_layout_mode');
      return saved === 'list' ? 'list' : 'kanban';
    } catch {
      return 'kanban';
    }
  });
  const [selectedPhaseId, setSelectedPhaseId] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [onlyApplicable, setOnlyApplicable] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedNotes, setExpandedNotes] = useState<Record<string, boolean>>({});
  const [collapsedPhases, setCollapsedPhases] = useState<Record<string, boolean>>({});
  const [addingPhaseId, setAddingPhaseId] = useState<string | null>(null);
  const [newStepTitle, setNewStepTitle] = useState<string>('');
  const [newStepDesc, setNewStepDesc] = useState<string>('');
  const [newStepHours, setNewStepHours] = useState<string>('2');

  useEffect(() => {
    setSavedState(loadExecutionPlanState(projectId));
  }, [projectId]);

  const updateSavedState = (updater: (prev: ExecutionPlanSavedState) => ExecutionPlanSavedState) => {
    setSavedState((prev) => {
      const next = updater(prev);
      saveExecutionPlanState(projectId, next);
      return next;
    });
  };

  const materialLabel =
    structureMaterial === 'aluminum'
      ? 'Alumínio T-Slot'
      : structureMaterial === 'aluminum_tube'
        ? 'Metalon Alumínio'
        : 'Metalon Aço';

  const hasMotoTrailer = useMemo(
    () => (cabinCargoItems || []).some((it) => it.enabled !== false && isPopMotorcycleItem(it)),
    [cabinCargoItems]
  );

  const phases = useMemo(() => {
    const waterLiters = Math.round(
      2 *
        Math.PI *
        Math.pow(((waterTank.diameterMm || 200) / 1000) / 2, 2) *
        ((waterTank.lengthMm || 2000) / 1000) *
        1000
    );
    const underbodyLiters = Math.round(underbodyWaterTank.capacityLiters || 0);

    return buildExecutionPlanPhases(
      {
        structureMaterialLabel: materialLabel,
        stackLevels,
        panelCount: energyStats.panelCount || 4,
        panelName: activePanelPreset?.name || 'Painéis Solares',
        totalWatts: Math.round(energyStats.nominalPowerW || 0),
        cargoBoxEnabled: Boolean(cargoBox?.enabled),
        waterTankEnabled: Boolean(waterTank?.enabled),
        waterTankLiters: waterLiters,
        underbodyWaterEnabled: Boolean(underbodyWaterTank?.enabled),
        underbodyWaterLiters: underbodyLiters,
        awningEnabled: Boolean(awning?.enabled),
        airConditionerEnabled: Boolean(airConditioner?.enabled),
        internalBoxCount: internalBoxes.length,
        internalBoxNames: internalBoxes.map((b) => b.name),
        internalBoxes,
        batteryName: activeBatteryPreset?.name || 'Bateria Estacionária',
        mpptName: activeMpptPreset?.name || 'Controlador MPPT',
        b2bEnabled: Boolean(b2bCharger?.enabled),
        b2bAmps: activeB2bPreset?.chargingAmps || 40,
        usinaEnabled: Boolean(usinaCharger?.enabled),
        fridgeName: activeFridgePreset?.name || 'Geladeira 12V',
        stoveName: activeStovePreset?.name || 'Fogão',
        portaPottiName: activePortaPottiPreset?.name || 'Porta Potti',
        hasMotoTrailer,
      },
      savedState.customSteps
    );
  }, [
    materialLabel,
    stackLevels,
    energyStats.panelCount,
    energyStats.nominalPowerW,
    activePanelPreset,
    cargoBox,
    waterTank,
    underbodyWaterTank,
    awning,
    airConditioner,
    internalBoxes,
    activeBatteryPreset,
    activeMpptPreset,
    activeB2bPreset,
    b2bCharger,
    usinaCharger,
    activeFridgePreset,
    activeStovePreset,
    activePortaPottiPreset,
    hasMotoTrailer,
    savedState.customSteps,
  ]);

  const metrics = useMemo(() => {
    const allSteps = phases.flatMap((p) =>
      onlyApplicable ? p.steps.filter((s) => s.isApplicable) : p.steps
    );
    const total = allSteps.length;
    let done = 0;
    let inProgress = 0;
    let totalHours = 0;
    let remainingHours = 0;

    for (const st of allSteps) {
      const status = savedState.statuses[st.id] || 'todo';
      totalHours += st.estimatedHours;
      if (status === 'done') {
        done += 1;
      } else {
        if (status === 'in_progress') inProgress += 1;
        remainingHours += st.estimatedHours;
      }
    }

    const percent = total > 0 ? Math.round((done / total) * 100) : 0;
    return {
      total,
      done,
      inProgress,
      todo: total - done - inProgress,
      percent,
      totalHours,
      remainingHours,
      estimatedDays: Math.ceil(remainingHours / 6),
    };
  }, [phases, savedState.statuses, onlyApplicable]);

  const setStepStatus = (stepId: string, status: ExecutionStepStatus) => {
    updateSavedState((prev) => ({ ...prev, statuses: { ...prev.statuses, [stepId]: status } }));
  };

  const cycleStepStatus = (stepId: string) => {
    const cur = savedState.statuses[stepId] || 'todo';
    setStepStatus(stepId, cur === 'todo' ? 'in_progress' : cur === 'in_progress' ? 'done' : 'todo');
  };

  const setStepNote = (stepId: string, text: string) => {
    updateSavedState((prev) => ({ ...prev, notes: { ...prev.notes, [stepId]: text } }));
  };

  const handleAddCustomStep = (phaseId: string) => {
    const title = newStepTitle.trim();
    if (!title) return;
    const hours = Math.max(0.5, Number(newStepHours) || 2);
    updateSavedState((prev) => ({
      ...prev,
      customSteps: [
        ...prev.customSteps,
        { id: `custom_${Date.now()}`, phaseId, title, description: newStepDesc.trim(), estimatedHours: hours },
      ],
    }));
    setNewStepTitle('');
    setNewStepDesc('');
    setNewStepHours('2');
    setAddingPhaseId(null);
    flashToast('Tarefa adicionada ao plano de execução');
  };

  const handleDeleteCustomStep = (stepId: string) => {
    updateSavedState((prev) => {
      const nextStatuses = { ...prev.statuses };
      const nextNotes = { ...prev.notes };
      delete nextStatuses[stepId];
      delete nextNotes[stepId];
      return {
        ...prev,
        statuses: nextStatuses,
        notes: nextNotes,
        customSteps: prev.customSteps.filter((c) => c.id !== stepId),
      };
    });
    flashToast('Tarefa personalizada removida');
  };

  const handleCopyMarkdown = async () => {
    const md = exportExecutionPlanToMarkdown(projectName, phases, savedState, onlyApplicable);
    try {
      await navigator.clipboard.writeText(md);
      flashToast('Checklist copiado em Markdown para a área de transferência');
    } catch {
      flashToast('Não foi possível copiar automaticamente');
    }
  };

  const handleResetProgress = () => {
    if (!window.confirm('Deseja zerar o status de conclusão de todas as etapas deste projeto?')) return;
    updateSavedState((prev) => ({ ...prev, statuses: {} }));
    flashToast('Progresso do plano de execução zerado');
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const visiblePhases = useMemo(() => {
    return phases
      .filter((p) => selectedPhaseId === 'all' || p.id === selectedPhaseId)
      .map((p) => {
        const filteredSteps = p.steps.filter((s) => {
          if (onlyApplicable && !s.isApplicable) return false;
          const st = savedState.statuses[s.id] || 'todo';
          if (statusFilter !== 'all' && st !== statusFilter) return false;
          if (normalizedQuery) {
            const hay = [
              s.title,
              s.description,
              s.safetyTip || '',
              s.tools.join(' '),
              savedState.notes[s.id] || '',
            ]
              .join(' ')
              .toLowerCase();
            if (!hay.includes(normalizedQuery)) return false;
          }
          return true;
        });
        return { ...p, filteredSteps };
      })
      .filter((p) => p.filteredSteps.length > 0 || addingPhaseId === p.id);
  }, [
    phases,
    selectedPhaseId,
    onlyApplicable,
    statusFilter,
    normalizedQuery,
    savedState.statuses,
    savedState.notes,
    addingPhaseId,
  ]);

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--bg-primary)',
        color: 'var(--text-main)',
        overflow: 'hidden',
        userSelect: 'text',
      }}
    >
      <ExecutionPlanHeader
        projectName={projectName}
        layoutMode={layoutMode}
        onChangeLayoutMode={(mode) => {
          setLayoutMode(mode);
          try { localStorage.setItem('doblo_execution_layout_mode', mode); } catch {}
        }}
        onCopyMarkdown={handleCopyMarkdown}
        onResetProgress={handleResetProgress}
        metrics={metrics}
      />

      <div style={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden' }}>
        <ExecutionPlanPhaseNav
          phases={phases}
          selectedPhaseId={selectedPhaseId}
          onlyApplicable={onlyApplicable}
          statuses={savedState.statuses}
          totalDone={metrics.done}
          totalCount={metrics.total}
          onSelectPhase={setSelectedPhaseId}
        />

        <main
          style={{
            flex: 1,
            overflowY: layoutMode === 'kanban' ? 'hidden' : 'auto',
            padding: layoutMode === 'kanban' ? '14px 18px 14px' : '16px 22px 48px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
            minWidth: 0,
            minHeight: 0,
          }}
        >
          <div
            style={{
              flexShrink: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '10px',
              padding: '10px 12px',
              borderRadius: '10px',
              border: '1px solid var(--border-color)',
              background: 'var(--bg-surface)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              {layoutMode === 'list' &&
                (
                  [
                    ['all', 'Todas'],
                    ['todo', 'A fazer'],
                    ['in_progress', 'Em andamento'],
                    ['done', 'Concluídas'],
                  ] as Array<[StatusFilter, string]>
                ).map(([key, label]) => {
                  const active = statusFilter === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setStatusFilter(key)}
                      style={{
                        height: '28px',
                        padding: '0 10px',
                        borderRadius: '6px',
                        border: `1px solid ${active ? 'var(--primary)' : 'var(--border-color)'}`,
                        background: active ? 'rgba(56, 189, 248, 0.16)' : 'transparent',
                        color: active ? 'var(--primary)' : 'var(--text-muted)',
                        fontSize: '12px',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      {label}
                    </button>
                  );
                })}

              {layoutMode === 'kanban' && (
                <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)' }}>
                  💡 Arraste os cards entre colunas ou clique em <strong>Iniciar / Concluir</strong>
                </span>
              )}

              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '12px',
                  color: 'var(--text-muted)',
                  marginLeft: '8px',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={onlyApplicable}
                  onChange={(e) => setOnlyApplicable(e.target.checked)}
                />
                <span>Apenas itens ativos no projeto</span>
              </label>
            </div>

            <div style={{ position: 'relative', minWidth: '220px', flex: '0 1 260px' }}>
              <Search
                size={14}
                style={{
                  position: 'absolute',
                  left: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                }}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar etapa, ferramenta ou nota..."
                style={{
                  width: '100%',
                  height: '30px',
                  padding: '0 10px 0 30px',
                  borderRadius: '7px',
                  border: '1px solid var(--border-color)',
                  background: 'var(--bg-primary)',
                  color: 'var(--text-main)',
                  fontSize: '12px',
                  outline: 'none',
                }}
              />
            </div>
          </div>

          {layoutMode === 'kanban' ? (
            <ExecutionKanbanBoard
              phases={phases}
              selectedPhaseId={selectedPhaseId}
              onlyApplicable={onlyApplicable}
              searchQuery={searchQuery}
              statuses={savedState.statuses}
              notes={savedState.notes}
              onSetStatus={setStepStatus}
              onSetNote={setStepNote}
              onOpenView={setViewMode}
              onAddCustomStep={(phaseId, title, desc, hours) => {
                updateSavedState((prev) => ({
                  ...prev,
                  customSteps: [
                    ...prev.customSteps,
                    { id: `custom_${Date.now()}`, phaseId, title, description: desc, estimatedHours: hours },
                  ],
                }));
                flashToast('Tarefa adicionada ao Kanban');
              }}
              onDeleteCustomStep={handleDeleteCustomStep}
            />
          ) : (
            <ExecutionPlanListView
              visiblePhases={visiblePhases}
              savedState={savedState}
              collapsedPhases={collapsedPhases}
              expandedNotes={expandedNotes}
              addingPhaseId={addingPhaseId}
              newStepTitle={newStepTitle}
              newStepDesc={newStepDesc}
              newStepHours={newStepHours}
              onToggleCollapsePhase={(id) =>
                setCollapsedPhases((prev) => ({ ...prev, [id]: !prev[id] }))
              }
              onToggleExpandNote={(id) =>
                setExpandedNotes((prev) => ({ ...prev, [id]: !prev[id] }))
              }
              onOpenAddingPhase={(id) => {
                setCollapsedPhases((prev) => ({ ...prev, [id]: false }));
                setAddingPhaseId(addingPhaseId === id ? null : id);
              }}
              onCycleStepStatus={cycleStepStatus}
              onSetStepStatus={setStepStatus}
              onSetStepNote={setStepNote}
              onDeleteCustomStep={handleDeleteCustomStep}
              onChangeNewStepTitle={setNewStepTitle}
              onChangeNewStepDesc={setNewStepDesc}
              onChangeNewStepHours={setNewStepHours}
              onCancelAdding={() => setAddingPhaseId(null)}
              onSubmitCustomStep={handleAddCustomStep}
              onOpenView={setViewMode}
            />
          )}
        </main>
      </div>
    </div>
  );
};
