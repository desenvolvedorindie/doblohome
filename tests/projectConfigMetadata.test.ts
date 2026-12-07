import { describe, it, expect, beforeEach, vi } from 'vitest';

const store = new Map<string, unknown>();

vi.mock('../src/data/db', () => ({
  dbGet: vi.fn(async (key: string) => store.get(key) ?? null),
  dbSet: vi.fn(async (key: string, val: unknown) => {
    store.set(key, val);
  }),
  dbDelete: vi.fn(async (key: string) => {
    store.delete(key);
  }),
}));

import { ProjectManager } from '../src/data/projectManager';

describe('ProjectManager - Project Config Metadata (owners, vehicleValue, vehicleYear)', () => {
  beforeEach(() => {
    store.clear();
  });

  it('updates owners, vehicleValue, vehicleYear and preserves them on export/import', async () => {
    const created = await ProjectManager.createProject('Doblò Expedição');

    const updated = await ProjectManager.updateProjectMetadata(created.id, {
      owners: [
        { id: 'o1', name: 'Ana Silva', role: 'Proprietária' },
        { id: 'o2', name: 'Carlos Souza', role: 'Co-proprietário' },
      ],
      vehicleValue: 52000,
      vehicleYear: 2019,
      vehicleModel: 'Fiat Doblò Cargo 1.8',
    });

    expect(updated).not.toBeNull();
    expect(updated?.owners).toHaveLength(2);
    expect(updated?.owners?.[0].name).toBe('Ana Silva');
    expect(updated?.vehicleValue).toBe(52000);
    expect(updated?.vehicleYear).toBe(2019);
    expect(updated?.vehicleModel).toBe('Fiat Doblò Cargo 1.8');

    const exportedJson = await ProjectManager.exportProjectJson(created.id);
    const imported = await ProjectManager.importProjectJson(exportedJson);

    expect(imported.owners).toEqual([
      { id: 'o1', name: 'Ana Silva', role: 'Proprietária' },
      { id: 'o2', name: 'Carlos Souza', role: 'Co-proprietário' },
    ]);
    expect(imported.vehicleValue).toBe(52000);
    expect(imported.vehicleYear).toBe(2019);
    expect(imported.vehicleModel).toBe('Fiat Doblò Cargo 1.8');
  });

  it('returns null when updating a non-existent project', async () => {
    const res = await ProjectManager.updateProjectMetadata('missing_id', {
      vehicleYear: 2020,
    });
    expect(res).toBeNull();
  });
});
