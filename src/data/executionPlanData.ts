import { InternalBoxItem, InternalGridConfig, ViewMode } from '../types';
import { buildExecutionPlanPhasesPart1 } from './executionPlanPhasesPart1';
import { buildExecutionPlanPhasesPart2 } from './executionPlanPhasesPart2';

export type ExecutionStepStatus = 'todo' | 'in_progress' | 'done';

export interface ExecutionStepDefinition {
  id: string;
  phaseId: string;
  title: string;
  description: string;
  details?: string;
  tools: string[];
  estimatedHours: number;
  safetyTip?: string;
  relatedView?: ViewMode;
  relatedViewLabel?: string;
  /** Se false, o subsistema está desativado no projeto atual (aparece como opcional) */
  isApplicable: boolean;
  isCustom?: boolean;
}

export interface ExecutionPhaseDefinition {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  icon: string;
  accentColor: string;
  relatedView?: ViewMode;
  relatedViewLabel?: string;
  steps: ExecutionStepDefinition[];
}

export interface CustomExecutionStep {
  id: string;
  phaseId: string;
  title: string;
  description: string;
  estimatedHours: number;
}

export interface ExecutionPlanSavedState {
  statuses: Record<string, ExecutionStepStatus>;
  notes: Record<string, string>;
  customSteps: CustomExecutionStep[];
  updatedAt?: string;
}

export interface ExecutionPlanProjectSnapshot {
  structureMaterialLabel: string;
  stackLevels: number;
  panelCount: number;
  panelName: string;
  totalWatts: number;
  cargoBoxEnabled: boolean;
  waterTankEnabled: boolean;
  waterTankLiters: number;
  underbodyWaterEnabled: boolean;
  underbodyWaterLiters: number;
  awningEnabled: boolean;
  airConditionerEnabled: boolean;
  internalBoxCount: number;
  internalBoxNames: string[];
  internalBoxes?: InternalBoxItem[];
  internalGrid?: InternalGridConfig;
  batteryName: string;
  mpptName: string;
  b2bEnabled: boolean;
  b2bAmps: number;
  usinaEnabled: boolean;
  fridgeName: string;
  stoveName: string;
  portaPottiName: string;
  hasMotoTrailer: boolean;
}

const STORAGE_PREFIX = 'doblo_execution_plan_v1_';

export function loadExecutionPlanState(projectId: string): ExecutionPlanSavedState {
  const empty: ExecutionPlanSavedState = { statuses: {}, notes: {}, customSteps: [] };
  if (typeof localStorage === 'undefined') return empty;
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${projectId || 'default'}`);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    return {
      statuses: parsed?.statuses && typeof parsed.statuses === 'object' ? parsed.statuses : {},
      notes: parsed?.notes && typeof parsed.notes === 'object' ? parsed.notes : {},
      customSteps: Array.isArray(parsed?.customSteps) ? parsed.customSteps : [],
      updatedAt: parsed?.updatedAt,
    };
  } catch {
    return empty;
  }
}

export function saveExecutionPlanState(projectId: string, state: ExecutionPlanSavedState): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(
      `${STORAGE_PREFIX}${projectId || 'default'}`,
      JSON.stringify({ ...state, updatedAt: new Date().toISOString() })
    );
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Gera o plano de execução completo e ordenado de construção do Motorhome Fiat Doblò,
 * sincronizado com os subsistemas habilitados no projeto atual.
 */
export function buildExecutionPlanPhases(
  snap: ExecutionPlanProjectSnapshot,
  customSteps: CustomExecutionStep[] = []
): ExecutionPhaseDefinition[] {
  const modulesPreview =
    snap.internalBoxNames.length > 0
      ? snap.internalBoxNames.slice(0, 6).join(', ') + (snap.internalBoxNames.length > 6 ? '…' : '')
      : 'nenhum módulo cadastrado ainda';

  const phases: ExecutionPhaseDefinition[] = [
    ...buildExecutionPlanPhasesPart1(snap, modulesPreview),
    ...buildExecutionPlanPhasesPart2(snap, modulesPreview),
  ];

  // Anexa tarefas personalizadas criadas pelo usuário na respectiva fase
  if (customSteps.length > 0) {
    for (const cs of customSteps) {
      const targetPhase = phases.find((p) => p.id === cs.phaseId);
      if (targetPhase) {
        targetPhase.steps.push({
          id: cs.id,
          phaseId: cs.phaseId,
          title: cs.title,
          description: cs.description || 'Tarefa personalizada adicionada ao plano de execução.',
          tools: [],
          estimatedHours: cs.estimatedHours || 2,
          isApplicable: true,
          isCustom: true,
        });
      }
    }
  }

  return phases;
}

/**
 * Gera um documento Markdown limpo com o progresso atual do plano de execução
 * para copiar ou salvar como checklist de oficina.
 */
export function exportExecutionPlanToMarkdown(
  projectName: string,
  phases: ExecutionPhaseDefinition[],
  state: ExecutionPlanSavedState,
  onlyApplicable: boolean
): string {
  const lines: string[] = [
    `# Plano de Execução — ${projectName}`,
    `_Gerado pelo DoblóHome Studio em ${new Date().toLocaleDateString('pt-BR')}_`,
    '',
  ];

  for (const phase of phases) {
    const steps = onlyApplicable ? phase.steps.filter((s) => s.isApplicable) : phase.steps;
    if (steps.length === 0) continue;
    lines.push(`## ${phase.order}. ${phase.title}`);
    lines.push(`_${phase.subtitle}_`);
    lines.push('');
    for (const step of steps) {
      const st = state.statuses[step.id] || 'todo';
      const box = st === 'done' ? '[x]' : st === 'in_progress' ? '[-]' : '[ ]';
      const opt = !step.isApplicable ? ' _(opcional / desativado no projeto)_' : '';
      lines.push(`- ${box} **${step.title}** (~${step.estimatedHours}h)${opt}`);
      lines.push(`  - ${step.description}`);
      if (step.tools.length > 0) {
        lines.push(`  - Ferramentas: ${step.tools.join(', ')}`);
      }
      if (step.safetyTip) {
        lines.push(`  - ⚠️ Atenção: ${step.safetyTip}`);
      }
      const userNote = state.notes[step.id]?.trim();
      if (userNote) {
        lines.push(`  - 📝 Nota: ${userNote}`);
      }
    }
    lines.push('');
  }

  return lines.join('\n');
}
