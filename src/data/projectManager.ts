import { dbGet, dbSet, dbDelete } from './db';
import { Project, ProjectData, ProjectMetadata } from '../types/project';
import { PROJECT_TEMPLATES, getDefaultProjectConfig } from './projectTemplates';
import { DEFAULT_INTERNAL_GRID } from './internalBoxesPresets';

export const DOBLO_PROJECTS_INDEX_KEY = 'doblo_projects_index';
export const DOBLO_PROJECT_DATA_PREFIX = 'doblo_project_data_';
export const DOBLO_ACTIVE_PROJECT_ID_KEY = 'doblo_active_project_id';
export const DOBLO_RECENT_PROJECTS_KEY = 'doblo_recent_projects';

const EXTRA_WORKSPACE_KEYS = {
  electricalDiagram: 'doblo_electrical_planar_v1',
  electricalCustomTemplates: 'doblo_electrical_custom_templates_v1',
  hydraulicDiagram: 'doblo_hydraulic_planar_v1',
  hydraulicCustomTemplates: 'doblo_hydraulic_custom_templates_v1',
  appliances: 'doblo_solar_loads',
} as const;

const PRESET_STORAGE_KEYS = [
  'doblo_solar_panel_presets',
  'doblo_cargo_box_presets',
  'doblo_fridge_presets',
  'doblo_porta_potti_presets',
  'doblo_stove_presets',
  'doblo_sink_presets',
  'doblo_battery_presets',
  'doblo_mppt_presets',
  'doblo_b2b_presets',
] as const;

export class ProjectManager {
  /**
   * Retorna a lista de todos os projetos cadastrados
   */
  static async getProjectsList(): Promise<ProjectMetadata[]> {
    try {
      const list = await dbGet<ProjectMetadata[]>(DOBLO_PROJECTS_INDEX_KEY);
      if (Array.isArray(list)) {
        return list;
      }
    } catch (e) {
      console.warn('[ProjectManager] Erro ao carregar índice de projetos:', e);
    }
    return [];
  }

  /**
   * Salva a lista de projetos
   */
  static async saveProjectsList(list: ProjectMetadata[]): Promise<void> {
    await dbSet(DOBLO_PROJECTS_INDEX_KEY, list);
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem(DOBLO_PROJECTS_INDEX_KEY, JSON.stringify(list));
      } catch {
        // Ignora cota
      }
    }
  }

  /**
   * Obtém os dados completos de um projeto pelo ID
   */
  static async getProjectData(id: string): Promise<ProjectData | null> {
    try {
      const data = await dbGet<ProjectData>(`${DOBLO_PROJECT_DATA_PREFIX}${id}`);
      if (data) return data;
    } catch (e) {
      console.warn(`[ProjectManager] Erro ao carregar dados do projeto ${id}:`, e);
    }
    return null;
  }

  /**
   * Salva os dados de um projeto e atualiza o metadata no índice
   */
  static async saveProjectData(
    id: string,
    data: ProjectData,
    metaUpdates?: Partial<ProjectMetadata>
  ): Promise<void> {
    await dbSet(`${DOBLO_PROJECT_DATA_PREFIX}${id}`, data);

    const list = await this.getProjectsList();
    const idx = list.findIndex((p) => p.id === id);

    const panelsCount =
      (data.config?.level1?.panels || 0) + (data.config?.level2?.panels || 0);
    const modulesCount = Array.isArray(data.internalBoxes) ? data.internalBoxes.length : 0;

    const now = new Date().toISOString();

    if (idx >= 0) {
      list[idx] = {
        ...list[idx],
        ...metaUpdates,
        modulesCount,
        panelsCount,
        updatedAt: now,
      };
    } else if (metaUpdates?.name) {
      list.unshift({
        id,
        name: metaUpdates.name,
        description: metaUpdates.description || '',
        createdAt: metaUpdates.createdAt || now,
        updatedAt: now,
        templateId: metaUpdates.templateId || 'custom',
        modulesCount,
        panelsCount,
      });
    }

    await this.saveProjectsList(list);
  }

  /**
   * Atualiza apenas os metadados de um projeto (proprietários, valor, ano, nome, etc.)
   */
  static async updateProjectMetadata(
    id: string,
    updates: Partial<ProjectMetadata>
  ): Promise<ProjectMetadata | null> {
    const list = await this.getProjectsList();
    const idx = list.findIndex((p) => p.id === id);
    if (idx < 0) return null;

    const updated: ProjectMetadata = {
      ...list[idx],
      ...updates,
      id: list[idx].id,
      updatedAt: new Date().toISOString(),
    };
    list[idx] = updated;
    await this.saveProjectsList(list);
    return updated;
  }

  /**
   * Cria um novo projeto
   */
  static async createProject(
    name: string,
    templateId = 'full_camper',
    description?: string,
    layoutPresetId?: string
  ): Promise<Project> {
    const template =
      PROJECT_TEMPLATES.find((t) => t.id === templateId) || PROJECT_TEMPLATES[0];
    const data = template.createData(layoutPresetId);

    const id = `proj_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();

    const metadata: ProjectMetadata = {
      id,
      name: name.trim() || 'Novo Projeto Dobló',
      description: description || template.description,
      createdAt: now,
      updatedAt: now,
      templateId,
      modulesCount: data.internalBoxes.length,
      panelsCount: (data.config.level1?.panels || 0) + (data.config.level2?.panels || 0),
    };

    const list = await this.getProjectsList();
    list.unshift(metadata);
    await this.saveProjectsList(list);
    await dbSet(`${DOBLO_PROJECT_DATA_PREFIX}${id}`, data);

    await this.addRecentProjectId(id);
    await this.setActiveProjectId(id);

    return { ...metadata, data };
  }

  /**
   * Duplica um projeto existente
   */
  static async duplicateProject(id: string): Promise<Project> {
    const list = await this.getProjectsList();
    const sourceMeta = list.find((p) => p.id === id);
    const sourceData = await this.getProjectData(id);

    if (!sourceMeta || !sourceData) {
      throw new Error('Projeto de origem não encontrado.');
    }

    const newId = `proj_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();

    const newMetadata: ProjectMetadata = {
      ...sourceMeta,
      id: newId,
      name: `${sourceMeta.name} (Cópia)`,
      createdAt: now,
      updatedAt: now,
    };

    const clonedData = JSON.parse(JSON.stringify(sourceData));

    list.unshift(newMetadata);
    await this.saveProjectsList(list);
    await dbSet(`${DOBLO_PROJECT_DATA_PREFIX}${newId}`, clonedData);
    await this.addRecentProjectId(newId);

    return { ...newMetadata, data: clonedData };
  }

  /**
   * Exclui um projeto
   */
  static async deleteProject(id: string): Promise<void> {
    const list = await this.getProjectsList();
    const filtered = list.filter((p) => p.id !== id);
    await this.saveProjectsList(filtered);

    try {
      await dbDelete(`${DOBLO_PROJECT_DATA_PREFIX}${id}`);
    } catch {
      // Ignora erro se dbDelete não existir
    }

    await this.removeRecentProjectId(id);

    const activeId = await this.getActiveProjectId();
    if (activeId === id) {
      await this.setActiveProjectId(null);
    }
  }

  /**
   * ID do projeto atualmente ativo
   */
  static async getActiveProjectId(): Promise<string | null> {
    try {
      const activeId = await dbGet<string>(DOBLO_ACTIVE_PROJECT_ID_KEY);
      if (activeId) return activeId;
    } catch {}
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(DOBLO_ACTIVE_PROJECT_ID_KEY);
    }
    return null;
  }

  /**
   * Define o projeto ativo (ou null para fechar projeto e voltar à tela inicial)
   */
  static async setActiveProjectId(id: string | null): Promise<void> {
    if (id) {
      await dbSet(DOBLO_ACTIVE_PROJECT_ID_KEY, id);
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(DOBLO_ACTIVE_PROJECT_ID_KEY, id);
      }
    } else {
      try {
        await dbDelete(DOBLO_ACTIVE_PROJECT_ID_KEY);
      } catch {}
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(DOBLO_ACTIVE_PROJECT_ID_KEY);
      }
    }
  }

  /**
   * Projetos recentes
   */
  static async getRecentProjectIds(): Promise<string[]> {
    try {
      const recents = await dbGet<string[]>(DOBLO_RECENT_PROJECTS_KEY);
      if (Array.isArray(recents)) return recents;
    } catch {}
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const raw = window.localStorage.getItem(DOBLO_RECENT_PROJECTS_KEY);
        if (raw) return JSON.parse(raw);
      } catch {}
    }
    return [];
  }

  static async addRecentProjectId(id: string): Promise<void> {
    const recents = await this.getRecentProjectIds();
    const next = [id, ...recents.filter((r) => r !== id)].slice(0, 10);
    await dbSet(DOBLO_RECENT_PROJECTS_KEY, next);
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(DOBLO_RECENT_PROJECTS_KEY, JSON.stringify(next));
    }
  }

  static async removeRecentProjectId(id: string): Promise<void> {
    const recents = await this.getRecentProjectIds();
    const next = recents.filter((r) => r !== id);
    await dbSet(DOBLO_RECENT_PROJECTS_KEY, next);
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(DOBLO_RECENT_PROJECTS_KEY, JSON.stringify(next));
    }
  }

  static async clearRecentProjects(): Promise<void> {
    await dbSet(DOBLO_RECENT_PROJECTS_KEY, []);
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(DOBLO_RECENT_PROJECTS_KEY);
    }
  }

  /**
   * Exporta um projeto completo para string JSON (3D, módulos, grid, elétrica 2D, hidráulica 2D, cargas e presets)
   */
  static async exportProjectJson(id: string): Promise<string> {
    const list = await this.getProjectsList();
    const meta = list.find((p) => p.id === id);
    const data = await this.getProjectData(id);

    if (!meta || !data) {
      throw new Error('Projeto não encontrado para exportação.');
    }

    const activeId = await this.getActiveProjectId();
    const isActive = activeId === id;

    // Se for o projeto ativo, incorpora os estados mais recentes de elétrica 2D, hidráulica 2D, cargas e presets
    const enrichedData: ProjectData = { ...data };

    const readIfMissingOrActive = async <T>(key: string, currentVal: T | undefined): Promise<T | undefined> => {
      if (isActive || currentVal === undefined) {
        const fromDb = await dbGet<T>(key);
        if (fromDb !== null && fromDb !== undefined) return fromDb;
      }
      return currentVal;
    };

    const electricalDiagram = await readIfMissingOrActive(
      EXTRA_WORKSPACE_KEYS.electricalDiagram,
      data.electricalDiagram
    );
    if (electricalDiagram !== undefined) enrichedData.electricalDiagram = electricalDiagram;

    const electricalCustomTemplates = await readIfMissingOrActive<unknown[]>(
      EXTRA_WORKSPACE_KEYS.electricalCustomTemplates,
      data.electricalCustomTemplates
    );
    if (Array.isArray(electricalCustomTemplates) && electricalCustomTemplates.length > 0) {
      enrichedData.electricalCustomTemplates = electricalCustomTemplates;
    }

    const hydraulicDiagram = await readIfMissingOrActive(
      EXTRA_WORKSPACE_KEYS.hydraulicDiagram,
      data.hydraulicDiagram
    );
    if (hydraulicDiagram !== undefined) enrichedData.hydraulicDiagram = hydraulicDiagram;

    const hydraulicCustomTemplates = await readIfMissingOrActive<unknown[]>(
      EXTRA_WORKSPACE_KEYS.hydraulicCustomTemplates,
      data.hydraulicCustomTemplates
    );
    if (Array.isArray(hydraulicCustomTemplates) && hydraulicCustomTemplates.length > 0) {
      enrichedData.hydraulicCustomTemplates = hydraulicCustomTemplates;
    }

    const appliances = await readIfMissingOrActive<unknown[]>(
      EXTRA_WORKSPACE_KEYS.appliances,
      data.appliances
    );
    if (Array.isArray(appliances)) {
      enrichedData.appliances = appliances;
    }

    const customPresets: Record<string, unknown> = { ...(data.customPresets || {}) };
    for (const presetKey of PRESET_STORAGE_KEYS) {
      const val = await dbGet<unknown>(presetKey);
      if (val !== null && val !== undefined) {
        customPresets[presetKey] = val;
      }
    }
    if (Object.keys(customPresets).length > 0) {
      enrichedData.customPresets = customPresets;
    }

    const payload: Project = {
      exportVersion: 2,
      exportedAt: new Date().toISOString(),
      app: 'DoblóHome Studio',
      ...meta,
      modulesCount: Array.isArray(enrichedData.internalBoxes) ? enrichedData.internalBoxes.length : meta.modulesCount,
      panelsCount:
        (enrichedData.config?.level1?.panels || 0) +
        (enrichedData.config?.level2?.panels || 0),
      data: enrichedData,
    };
    return JSON.stringify(payload, null, 2);
  }

  /**
   * Importa um projeto completo a partir de JSON (restaurando 3D, módulos, elétrica 2D, hidráulica 2D, cargas e presets)
   */
  static async importProjectJson(jsonStr: string): Promise<Project> {
    let parsed: any;
    try {
      parsed = JSON.parse(jsonStr);
    } catch {
      throw new Error('Arquivo JSON corrompido ou com sintaxe inválida.');
    }

    if (!parsed || typeof parsed !== 'object' || !parsed.name || !parsed.data || typeof parsed.data !== 'object') {
      throw new Error('Arquivo JSON inválido. Formato de projeto DoblóHome não reconhecido.');
    }

    const importedData: ProjectData = {
      config: parsed.data.config || getDefaultProjectConfig(),
      internalBoxes: Array.isArray(parsed.data.internalBoxes) ? parsed.data.internalBoxes : [],
      internalGrid: parsed.data.internalGrid || JSON.parse(JSON.stringify(DEFAULT_INTERNAL_GRID)),
      partsFilter: parsed.data.partsFilter || 'all',
      ...(parsed.data.electricalDiagram !== undefined ? { electricalDiagram: parsed.data.electricalDiagram } : {}),
      ...(Array.isArray(parsed.data.electricalCustomTemplates) ? { electricalCustomTemplates: parsed.data.electricalCustomTemplates } : {}),
      ...(parsed.data.hydraulicDiagram !== undefined ? { hydraulicDiagram: parsed.data.hydraulicDiagram } : {}),
      ...(Array.isArray(parsed.data.hydraulicCustomTemplates) ? { hydraulicCustomTemplates: parsed.data.hydraulicCustomTemplates } : {}),
      ...(Array.isArray(parsed.data.appliances) ? { appliances: parsed.data.appliances } : {}),
      ...(parsed.data.customPresets && typeof parsed.data.customPresets === 'object' ? { customPresets: parsed.data.customPresets } : {}),
    };

    const newId = `proj_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();

    const metadata: ProjectMetadata = {
      id: newId,
      name: String(parsed.name).trim() || 'Projeto Importado',
      description: parsed.description || 'Projeto importado de arquivo JSON',
      createdAt: now,
      updatedAt: now,
      templateId: parsed.templateId || 'imported',
      modulesCount: importedData.internalBoxes.length,
      panelsCount:
        (importedData.config?.level1?.panels || 0) +
        (importedData.config?.level2?.panels || 0),
      ...(Array.isArray(parsed.owners) ? { owners: parsed.owners } : {}),
      ...(typeof parsed.vehicleValue === 'number' ? { vehicleValue: parsed.vehicleValue } : {}),
      ...(typeof parsed.vehicleYear === 'number' ? { vehicleYear: parsed.vehicleYear } : {}),
      ...(typeof parsed.vehicleModel === 'string' ? { vehicleModel: parsed.vehicleModel } : {}),
      ...(Array.isArray(parsed.referenceLinks) ? { referenceLinks: parsed.referenceLinks } : {}),
    };

    const list = await this.getProjectsList();
    list.unshift(metadata);
    await this.saveProjectsList(list);
    await dbSet(`${DOBLO_PROJECT_DATA_PREFIX}${newId}`, importedData);

    // Restaura diagramas 2D (Elétrica / Hidráulica), lista de cargas e presets customizados se presentes no JSON
    if (importedData.electricalDiagram !== undefined) {
      await dbSet(EXTRA_WORKSPACE_KEYS.electricalDiagram, importedData.electricalDiagram);
    }
    if (Array.isArray(importedData.electricalCustomTemplates)) {
      await dbSet(EXTRA_WORKSPACE_KEYS.electricalCustomTemplates, importedData.electricalCustomTemplates);
    }
    if (importedData.hydraulicDiagram !== undefined) {
      await dbSet(EXTRA_WORKSPACE_KEYS.hydraulicDiagram, importedData.hydraulicDiagram);
    }
    if (Array.isArray(importedData.hydraulicCustomTemplates)) {
      await dbSet(EXTRA_WORKSPACE_KEYS.hydraulicCustomTemplates, importedData.hydraulicCustomTemplates);
    }
    if (Array.isArray(importedData.appliances)) {
      await dbSet(EXTRA_WORKSPACE_KEYS.appliances, importedData.appliances);
    }
    if (importedData.customPresets && typeof importedData.customPresets === 'object') {
      for (const presetKey of PRESET_STORAGE_KEYS) {
        const val = importedData.customPresets[presetKey];
        if (val !== undefined && val !== null) {
          await dbSet(presetKey, val);
          if (typeof window !== 'undefined' && window.localStorage) {
            try {
              window.localStorage.setItem(presetKey, JSON.stringify(val));
            } catch {}
          }
        }
      }
    }

    await this.addRecentProjectId(newId);
    await this.setActiveProjectId(newId);

    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent('doblo-project-imported', { detail: { projectId: newId } }));
    }

    return { ...metadata, data: importedData };
  }

  /**
   * Migração transparente do estado legado (caso existam configurações no banco mas nenhum projeto no índice)
   */
  static async ensureInitialProjectMigration(): Promise<Project | null> {
    const list = await this.getProjectsList();
    if (list.length > 0) {
      const activeId = await this.getActiveProjectId();
      if (activeId) {
        const found = list.find((p) => p.id === activeId);
        if (found) {
          const data = await this.getProjectData(activeId);
          if (data) return { ...found, data };
        }
      }
      return null;
    }

    // Se a lista estiver vazia, verifica se há dados legados em doblo_solar_config
    try {
      const legacyConfig = await dbGet<any>('doblo_solar_config');
      const legacyBoxes = await dbGet<any[]>('doblo_internal_boxes');
      const legacyGrid = await dbGet<any>('doblo_internal_grid');
      const legacyParts = await dbGet<any>('doblo_parts_filter');

      if (legacyConfig || legacyBoxes) {
        const defaultData: ProjectData = {
          config: legacyConfig || getDefaultProjectConfig(),
          internalBoxes: Array.isArray(legacyBoxes) ? legacyBoxes : [],
          internalGrid: legacyGrid || JSON.parse(JSON.stringify(DEFAULT_INTERNAL_GRID)),
          partsFilter: (legacyParts as any) || 'all',
        };

        const id = 'proj_default_doblo';
        const now = new Date().toISOString();
        const metadata: ProjectMetadata = {
          id,
          name: 'DoblóHome Motorhome (Principal)',
          description: 'Projeto restaurado automaticamente da configuração existente',
          createdAt: now,
          updatedAt: now,
          templateId: 'full_camper',
          modulesCount: defaultData.internalBoxes.length,
          panelsCount:
            (defaultData.config.level1?.panels || 0) +
            (defaultData.config.level2?.panels || 0),
        };

        await this.saveProjectsList([metadata]);
        await dbSet(`${DOBLO_PROJECT_DATA_PREFIX}${id}`, defaultData);
        await this.addRecentProjectId(id);
        await this.setActiveProjectId(id);

        console.info('[ProjectManager] Migração inicial de projeto legado realizada com sucesso.');
        return { ...metadata, data: defaultData };
      }
    } catch (e) {
      console.warn('[ProjectManager] Erro durante verificação de migração:', e);
    }

    return null;
  }
}
