// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import {
  buildExecutionPlanPhases,
  exportExecutionPlanToMarkdown,
  loadExecutionPlanState,
  saveExecutionPlanState,
  ExecutionPlanProjectSnapshot,
} from '../src/data/executionPlanData';

const baseSnapshot: ExecutionPlanProjectSnapshot = {
  structureMaterialLabel: 'Metalon Alumínio',
  stackLevels: 1,
  panelCount: 4,
  panelName: 'Painel 155W',
  totalWatts: 620,
  cargoBoxEnabled: true,
  waterTankEnabled: true,
  waterTankLiters: 95,
  underbodyWaterEnabled: false,
  underbodyWaterLiters: 0,
  awningEnabled: true,
  airConditionerEnabled: false,
  internalBoxCount: 6,
  internalBoxNames: ['Cama', 'Cozinha', 'Aéreo Esq', 'Aéreo Dir', 'Elétrica', 'Geladeira'],
  batteryName: 'LiFePO4 200Ah',
  mpptName: 'MPPT 40A',
  b2bEnabled: true,
  b2bAmps: 40,
  usinaEnabled: true,
  fridgeName: 'Geladeira 45L 12V',
  stoveName: 'Fogão 1 Boca',
  portaPottiName: 'Porta Potti 20L',
  hasMotoTrailer: true,
};

describe('Plano de Execução (Workspace 8)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('gera as 9 fases ordenadas e sincroniza aplicabilidade com o projeto', () => {
    const phases = buildExecutionPlanPhases(baseSnapshot);
    expect(phases.length).toBe(9);
    expect(phases[0].order).toBe(1);
    expect(phases[8].order).toBe(9);

    const acStep = phases.flatMap((p) => p.steps).find((s) => s.id === 'p4-ac');
    const awningStep = phases.flatMap((p) => p.steps).find((s) => s.id === 'p4-awning');
    const trailerStep = phases.flatMap((p) => p.steps).find((s) => s.id === 'p9-trailer');

    expect(acStep?.isApplicable).toBe(false);
    expect(awningStep?.isApplicable).toBe(true);
    expect(trailerStep?.isApplicable).toBe(true);
  });

  it('persiste status, anotações e tarefas personalizadas por projeto e exporta Markdown', () => {
    saveExecutionPlanState('proj-doblo-1', {
      statuses: { 'p1-docs': 'done', 'p1-strip': 'in_progress' },
      notes: { 'p1-docs': 'Agendar vistoria CSV' },
      customSteps: [
        {
          id: 'custom_1',
          phaseId: 'phase-1-prep',
          title: 'Instalar câmera de ré',
          description: 'Passar cabo pela coluna esquerda',
          estimatedHours: 2,
        },
      ],
    });

    const loaded = loadExecutionPlanState('proj-doblo-1');
    expect(loaded.statuses['p1-docs']).toBe('done');
    expect(loaded.notes['p1-docs']).toBe('Agendar vistoria CSV');
    expect(loaded.customSteps.length).toBe(1);

    const phases = buildExecutionPlanPhases(baseSnapshot, loaded.customSteps);
    expect(phases[0].steps.some((s) => s.id === 'custom_1' && s.isCustom)).toBe(true);

    const md = exportExecutionPlanToMarkdown('Doblò Camper', phases, loaded, true);
    expect(md).toContain('# Plano de Execução — Doblò Camper');
    expect(md).toContain('- [x] **Validar documentação');
    expect(md).toContain('- [-] **Desmontar bancos traseiros');
    expect(md).toContain('Instalar câmera de ré');
    expect(md).toContain('Agendar vistoria CSV');
  });
});
