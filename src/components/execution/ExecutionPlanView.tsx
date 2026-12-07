import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Clock,
  AlertTriangle,
  Wrench,
  Plus,
  Trash2,
  Copy,
  Printer,
  RotateCcw,
  ExternalLink,
  Search,
  StickyNote,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Kanban,
  List,
} from 'lucide-react';
import { ExecutionKanbanBoard } from './ExecutionKanbanBoard';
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

  // Recarrega o progresso ao trocar de projeto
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
    updateSavedState((prev) => ({
      ...prev,
      statuses: { ...prev.statuses, [stepId]: status },
    }));
  };

  const cycleStepStatus = (stepId: string) => {
    const cur = savedState.statuses[stepId] || 'todo';
    const next: ExecutionStepStatus =
      cur === 'todo' ? 'in_progress' : cur === 'in_progress' ? 'done' : 'todo';
    setStepStatus(stepId, next);
  };

  const setStepNote = (stepId: string, text: string) => {
    updateSavedState((prev) => ({
      ...prev,
      notes: { ...prev.notes, [stepId]: text },
    }));
  };

  const handleAddCustomStep = (phaseId: string) => {
    const title = newStepTitle.trim();
    if (!title) return;
    const hours = Math.max(0.5, Number(newStepHours) || 2);
    const newStep = {
      id: `custom_${Date.now()}`,
      phaseId,
      title,
      description: newStepDesc.trim(),
      estimatedHours: hours,
    };
    updateSavedState((prev) => ({
      ...prev,
      customSteps: [...prev.customSteps, newStep],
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
    if (!window.confirm('Deseja zerar o status de conclusão de todas as etapas deste projeto?')) {
      return;
    }
    updateSavedState((prev) => ({
      ...prev,
      statuses: {},
    }));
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
      {/* ── Cabeçalho Superior ── */}
      <div
        style={{
          padding: '16px 22px 14px',
          borderBottom: '1px solid var(--border-color)',
          background: 'var(--bg-surface)',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          flexShrink: 0,
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                background: 'rgba(16, 185, 129, 0.14)',
                border: '1px solid rgba(16, 185, 129, 0.35)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#10b981',
              }}
            >
              <ClipboardList size={22} />
            </div>
            <div>
              <h1 style={{ fontSize: '17px', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
                8. Plano de Execução — Construção do Motorhome
              </h1>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '2px 0 0' }}>
                Roteiro prático fase a fase sincronizado com o seu projeto ({projectName}).
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {/* Alternador Kanban / Lista */}
            <div
              style={{
                display: 'inline-flex',
                padding: '2px',
                borderRadius: '8px',
                border: '1px solid var(--border-color)',
                background: 'var(--bg-primary)',
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setLayoutMode('kanban');
                  try { localStorage.setItem('doblo_execution_layout_mode', 'kanban'); } catch {}
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  height: '28px',
                  padding: '0 10px',
                  borderRadius: '6px',
                  border: 'none',
                  background: layoutMode === 'kanban' ? 'var(--primary)' : 'transparent',
                  color: layoutMode === 'kanban' ? '#0f172a' : 'var(--text-muted)',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <Kanban size={14} />
                <span>Kanban</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setLayoutMode('list');
                  try { localStorage.setItem('doblo_execution_layout_mode', 'list'); } catch {}
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  height: '28px',
                  padding: '0 10px',
                  borderRadius: '6px',
                  border: 'none',
                  background: layoutMode === 'list' ? 'var(--primary)' : 'transparent',
                  color: layoutMode === 'list' ? '#0f172a' : 'var(--text-muted)',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <List size={14} />
                <span>Lista</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleCopyMarkdown}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                height: '32px',
                padding: '0 12px',
                borderRadius: '7px',
                border: '1px solid var(--border-color)',
                background: 'var(--bg-surface-hover)',
                color: 'var(--text-main)',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
              title="Copiar checklist completo em formato Markdown"
            >
              <Copy size={14} />
              <span>Copiar Checklist</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                height: '32px',
                padding: '0 12px',
                borderRadius: '7px',
                border: '1px solid var(--border-color)',
                background: 'var(--bg-surface-hover)',
                color: 'var(--text-main)',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
              title="Imprimir plano de execução"
            >
              <Printer size={14} />
              <span>Imprimir</span>
            </button>
            <button
              type="button"
              onClick={handleResetProgress}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                height: '32px',
                padding: '0 10px',
                borderRadius: '7px',
                border: '1px solid rgba(239, 68, 68, 0.35)',
                background: 'rgba(239, 68, 68, 0.1)',
                color: '#ef4444',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
              title="Zerar status de todas as etapas"
            >
              <RotateCcw size={13} />
              <span>Zerar</span>
            </button>
          </div>
        </div>

        {/* ── Barra de KPIs + Progresso Global ── */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: '10px',
          }}
        >
          <div
            style={{
              padding: '10px 12px',
              borderRadius: '9px',
              border: '1px solid var(--border-color)',
              background: 'var(--bg-primary)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-muted)' }}>
              <span>Progresso Geral</span>
              <strong style={{ color: '#10b981', fontSize: '13px' }}>{metrics.percent}%</strong>
            </div>
            <div
              style={{
                marginTop: '6px',
                height: '7px',
                borderRadius: '999px',
                background: 'rgba(148, 163, 184, 0.2)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${metrics.percent}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, #0ea5e9, #10b981)',
                  transition: 'width 0.25s ease',
                }}
              />
            </div>
          </div>

          <div
            style={{
              padding: '10px 12px',
              borderRadius: '9px',
              border: '1px solid var(--border-color)',
              background: 'var(--bg-primary)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Etapas Concluídas</div>
              <div style={{ fontSize: '16px', fontWeight: 700, color: '#10b981' }}>
                {metrics.done} <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 500 }}>/ {metrics.total}</span>
              </div>
            </div>
            <CheckCircle2 size={20} color="#10b981" />
          </div>

          <div
            style={{
              padding: '10px 12px',
              borderRadius: '9px',
              border: '1px solid var(--border-color)',
              background: 'var(--bg-primary)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Em Andamento</div>
              <div style={{ fontSize: '16px', fontWeight: 700, color: '#f59e0b' }}>
                {metrics.inProgress} <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 500 }}>({metrics.todo} a fazer)</span>
              </div>
            </div>
            <Clock size={20} color="#f59e0b" />
          </div>

          <div
            style={{
              padding: '10px 12px',
              borderRadius: '9px',
              border: '1px solid var(--border-color)',
              background: 'var(--bg-primary)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Esforço Restante</div>
              <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--primary)' }}>
                ~{metrics.remainingHours}h{' '}
                <span style={{ fontSize: '11.5px', color: 'var(--text-muted)', fontWeight: 500 }}>
                  (~{metrics.estimatedDays}d)
                </span>
              </div>
            </div>
            <Wrench size={19} color="#38bdf8" />
          </div>
        </div>
      </div>

      {/* ── Corpo Principal: Navegador de Fases (esq) + Lista de Etapas (dir) ── */}
      <div style={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden' }}>
        {/* Coluna Esquerda: Índice das 9 Fases */}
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
            onClick={() => setSelectedPhaseId('all')}
            style={{
              flexShrink: 0,
              textAlign: 'left',
              padding: '9px 11px',
              borderRadius: '8px',
              border: `1px solid ${selectedPhaseId === 'all' ? 'var(--primary)' : 'var(--border-color)'}`,
              background:
                selectedPhaseId === 'all' ? 'rgba(56, 189, 248, 0.14)' : 'transparent',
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
              {metrics.done}/{metrics.total}
            </span>
          </button>

          <div style={{ height: '1px', background: 'var(--border-color)', margin: '4px 0' }} />

          {phases.map((phase) => {
            const steps = onlyApplicable
              ? phase.steps.filter((s) => s.isApplicable)
              : phase.steps;
            const doneCount = steps.filter((s) => savedState.statuses[s.id] === 'done').length;
            const pct = steps.length > 0 ? Math.round((doneCount / steps.length) * 100) : 0;
            const isActive = selectedPhaseId === phase.id;

            return (
              <button
                key={phase.id}
                type="button"
                onClick={() => setSelectedPhaseId(phase.id)}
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

        {/* Coluna Direita: Filtros + Kanban ou Lista de Fases */}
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
          {/* Barra de Filtros */}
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
              {layoutMode === 'list' && (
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

          {/* Modo Kanban ou Lista de Fases */}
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
          ) : visiblePhases.length === 0 ? (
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
          ) : (
            visiblePhases.map((phase) => {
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
                  {/* Cabeçalho da Fase */}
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
                      onClick={() =>
                        setCollapsedPhases((prev) => ({ ...prev, [phase.id]: !prev[phase.id] }))
                      }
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
                          onClick={() => setViewMode(phase.relatedView!)}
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
                        onClick={() => {
                          setCollapsedPhases((prev) => ({ ...prev, [phase.id]: false }));
                          setAddingPhaseId(addingPhaseId === phase.id ? null : phase.id);
                        }}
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

                  {/* Etapas da Fase */}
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
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'flex-start',
                                justifyContent: 'space-between',
                                gap: '10px',
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', flex: 1 }}>
                                <button
                                  type="button"
                                  onClick={() => cycleStepStatus(step.id)}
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
                                  <div
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      flexWrap: 'wrap',
                                      gap: '7px',
                                    }}
                                  >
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

                                  <p
                                    style={{
                                      fontSize: '12.5px',
                                      color: 'var(--text-muted)',
                                      margin: '4px 0 0',
                                      lineHeight: 1.45,
                                    }}
                                  >
                                    {step.description}
                                  </p>
                                </div>
                              </div>

                              {/* Seletor direto de status + ações */}
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                                <select
                                  value={status}
                                  onChange={(e) =>
                                    setStepStatus(step.id, e.target.value as ExecutionStepStatus)
                                  }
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
                                  onClick={() =>
                                    setExpandedNotes((prev) => ({
                                      ...prev,
                                      [step.id]: !prev[step.id],
                                    }))
                                  }
                                  title="Adicionar/ver anotações da obra"
                                  style={{
                                    width: '26px',
                                    height: '26px',
                                    borderRadius: '6px',
                                    border: '1px solid var(--border-color)',
                                    background: noteValue.trim()
                                      ? 'rgba(245, 158, 11, 0.15)'
                                      : 'transparent',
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
                                    onClick={() => handleDeleteCustomStep(step.id)}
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

                            {/* Ferramentas + Atalho de aba */}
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
                                    onClick={() => setViewMode(step.relatedView!)}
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

                            {/* Dica de Segurança / Atenção */}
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

                            {/* Campo de Anotações da Obra */}
                            {showNote && (
                              <div style={{ marginLeft: '30px' }}>
                                <textarea
                                  value={noteValue}
                                  onChange={(e) => setStepNote(step.id, e.target.value)}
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

                      {/* Formulário inline para nova tarefa personalizada */}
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
                              onChange={(e) => setNewStepTitle(e.target.value)}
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
                              onChange={(e) => setNewStepHours(e.target.value)}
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
                            onChange={(e) => setNewStepDesc(e.target.value)}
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
                              onClick={() => setAddingPhaseId(null)}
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
                              onClick={() => handleAddCustomStep(phase.id)}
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
            })
          )}
        </main>
      </div>
    </div>
  );
};
