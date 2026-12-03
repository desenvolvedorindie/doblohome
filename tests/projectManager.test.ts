import { describe, it, expect, beforeEach } from 'vitest';
import { ProjectManager } from '../src/data/projectManager';
import { dbGet, dbSet, dbClear } from '../src/data/db';

describe('ProjectManager (Sistema Multi-Projetos estilo ANN)', () => {
  beforeEach(async () => {
    if (typeof dbClear === 'function') {
      await dbClear();
    }
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.clear();
    }
  });

  it('deve criar um novo projeto e registrar no índice e nos recentes', async () => {
    const proj = await ProjectManager.createProject(
      'Doblò Expedição Patagônia',
      'full_camper',
      'Projeto para viagem de longo curso'
    );

    expect(proj).toBeDefined();
    expect(proj.id).toMatch(/^proj_/);
    expect(proj.name).toBe('Doblò Expedição Patagônia');
    expect(proj.data).toBeDefined();
    expect(proj.data.config.stackLevels).toBe(2);

    const list = await ProjectManager.getProjectsList();
    expect(list.length).toBe(1);
    expect(list[0].id).toBe(proj.id);
    expect(list[0].name).toBe('Doblò Expedição Patagônia');

    const activeId = await ProjectManager.getActiveProjectId();
    expect(activeId).toBe(proj.id);

    const recents = await ProjectManager.getRecentProjectIds();
    expect(recents).toContain(proj.id);
  });

  it('deve duplicar um projeto existente mantendo a integridade dos dados', async () => {
    const original = await ProjectManager.createProject('Projeto Base', 'roof_overland');
    const copy = await ProjectManager.duplicateProject(original.id);

    expect(copy.id).not.toBe(original.id);
    expect(copy.name).toBe('Projeto Base (Cópia)');

    const list = await ProjectManager.getProjectsList();
    expect(list.length).toBe(2);

    const copyData = await ProjectManager.getProjectData(copy.id);
    expect(copyData).toBeDefined();
    expect(copyData?.config.stackLevels).toBe(original.data.config.stackLevels);
  });

  it('deve atualizar dados do projeto e metadados no índice', async () => {
    const proj = await ProjectManager.createProject('Projeto Teste', 'blank');
    const updatedData = { ...proj.data };
    updatedData.internalBoxes = [
      {
        id: 'box_custom_1',
        name: 'Armário Custom',
        type: 'chest' as const,
        colStart: 0,
        colSpan: 1,
        rowStart: 0,
        rowSpan: 1,
        heightMm: 400,
        color: '#ff0000',
        material: 'plywood' as const,
      },
    ];

    await ProjectManager.saveProjectData(proj.id, updatedData, {
      name: 'Projeto Teste Renomeado',
    });

    const list = await ProjectManager.getProjectsList();
    const updatedMeta = list.find((p) => p.id === proj.id);
    expect(updatedMeta?.name).toBe('Projeto Teste Renomeado');
    expect(updatedMeta?.modulesCount).toBe(1);

    const loadedData = await ProjectManager.getProjectData(proj.id);
    expect(loadedData?.internalBoxes.length).toBe(1);
  });

  it('deve excluir um projeto e remover do índice e dos recentes', async () => {
    const proj1 = await ProjectManager.createProject('Projeto 1', 'blank');
    const proj2 = await ProjectManager.createProject('Projeto 2', 'blank');

    let list = await ProjectManager.getProjectsList();
    expect(list.length).toBe(2);

    await ProjectManager.deleteProject(proj1.id);

    list = await ProjectManager.getProjectsList();
    expect(list.length).toBe(1);
    expect(list[0].id).toBe(proj2.id);

    const recents = await ProjectManager.getRecentProjectIds();
    expect(recents).not.toContain(proj1.id);
  });

  it('deve exportar e importar projeto completo em JSON (3D, elétrica 2D, hidráulica 2D, cargas e presets)', async () => {
    const proj = await ProjectManager.createProject('Projeto Exportável', 'full_camper');

    // Simula diagramas 2D, cargas e preset customizado salvos no IndexedDB
    await dbSet('doblo_electrical_planar_v1', {
      nodes: [{ id: 'n1', data: { label: 'Bateria' } }],
      edges: [{ id: 'e1', source: 'n1', target: 'n2' }],
      edgeStyle: 'smoothstep',
      iconScale: 1.2,
    });
    await dbSet('doblo_hydraulic_planar_v1', {
      nodes: [{ id: 'h1', data: { label: 'Bomba 12V' } }],
      edges: [],
      edgeStyle: 'smoothstep',
    });
    await dbSet('doblo_solar_loads', [
      { id: 'app_1', name: 'Geladeira 12V', watts: 64, hours: 10, qty: 1, enabled: true },
    ]);
    await dbSet('doblo_solar_panel_presets', [
      { id: 'custom-panel-1', name: 'Painel Custom 180W', powerWatts: 180, vmp: 19.5, imp: 9.2, voc: 23.0, isc: 9.8 },
    ]);

    const jsonStr = await ProjectManager.exportProjectJson(proj.id);
    const parsed = JSON.parse(jsonStr);

    expect(parsed.exportVersion).toBe(2);
    expect(parsed.name).toBe('Projeto Exportável');
    expect(parsed.data.electricalDiagram.nodes).toHaveLength(1);
    expect(parsed.data.hydraulicDiagram.nodes).toHaveLength(1);
    expect(parsed.data.appliances).toHaveLength(1);
    expect(parsed.data.customPresets.doblo_solar_panel_presets).toHaveLength(1);

    // Limpa o banco para simular importação em outro dispositivo / backup
    await dbClear();

    const imported = await ProjectManager.importProjectJson(jsonStr);
    expect(imported).toBeDefined();
    expect(imported.name).toBe('Projeto Exportável');
    expect(imported.id).not.toBe(proj.id);

    const list = await ProjectManager.getProjectsList();
    expect(list.some((p) => p.id === imported.id)).toBe(true);

    // Verifica restauração integral de elétrica 2D, hidráulica 2D, cargas e presets
    const restoredElectrical = await dbGet<any>('doblo_electrical_planar_v1');
    const restoredHydraulic = await dbGet<any>('doblo_hydraulic_planar_v1');
    const restoredLoads = await dbGet<any[]>('doblo_solar_loads');
    const restoredPanels = await dbGet<any[]>('doblo_solar_panel_presets');

    expect(restoredElectrical?.nodes?.[0]?.id).toBe('n1');
    expect(restoredHydraulic?.nodes?.[0]?.id).toBe('h1');
    expect(restoredLoads?.[0]?.name).toBe('Geladeira 12V');
    expect(restoredPanels?.[0]?.id).toBe('custom-panel-1');

    // Validação de JSON inválido ou malformado
    await expect(ProjectManager.importProjectJson('{json invalido')).rejects.toThrow('sintaxe inválida');
    await expect(ProjectManager.importProjectJson('{"foo": 123}')).rejects.toThrow('não reconhecido');
  });

  it('deve migrar transparentemente dados legados na primeira inicialização', async () => {
    // Simula dados legados
    await dbSet('doblo_solar_config', {
      stackLevels: 2,
      level1: { panels: 2, direction: 'longitudinal', orientation: 'longitudinal' },
      level2: { panels: 2, direction: 'fixed', orientation: 'longitudinal' },
    });
    await dbSet('doblo_internal_boxes', [
      {
        id: 'box_legacy_1',
        name: 'Módulo Legado',
        type: 'chest',
        colStart: 0,
        colSpan: 1,
        rowStart: 0,
        rowSpan: 1,
        heightMm: 400,
        color: '#2563eb',
        material: 'plywood',
      },
    ]);

    const migrated = await ProjectManager.ensureInitialProjectMigration();
    expect(migrated).not.toBeNull();
    expect(migrated?.name).toContain('DoblóHome');
    expect(migrated?.modulesCount).toBe(1);

    const list = await ProjectManager.getProjectsList();
    expect(list.length).toBe(1);
    expect(list[0].id).toBe(migrated?.id);
  });
});
