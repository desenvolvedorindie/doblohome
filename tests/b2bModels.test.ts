import { describe, it, expect, beforeEach } from 'vitest';
import * as THREE from 'three';
import { B2BChargerBuilder } from '../src/three/power/B2BChargerBuilder';
import { DEFAULT_B2B_PRESETS, loadB2bPresets, loadActiveB2bPresetId, saveB2bPresets, getB2bPresetById } from '../src/data/b2bPresets';

const sizeMm = (g: THREE.Object3D) => {
  const s = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());
  return { x: s.x * 1000, y: s.y * 1000, z: s.z * 1000 };
};

describe('Carregador OLYS DC-DC B2B 30A / 60A', () => {
  beforeEach(() => {
    try { localStorage.clear(); } catch { /* sem localStorage */ }
  });

  it('catálogo curado possui apenas os modelos OLYS 30A e 60A', () => {
    expect(DEFAULT_B2B_PRESETS.map(p => p.id)).toEqual(['b2b1230-30a', 'olys-b2b-60a']);
    expect(getB2bPresetById('olys-b2b-60a').chargingAmps).toBe(60);
    expect(getB2bPresetById('inexistente').id).toBe('b2b1230-30a');
  });

  it('ignora presets customizados salvos', () => {
    saveB2bPresets([...DEFAULT_B2B_PRESETS, { ...DEFAULT_B2B_PRESETS[0], id: 'custom', name: 'X' }]);
    expect(loadB2bPresets().map(p => p.id)).toEqual(['b2b1230-30a', 'olys-b2b-60a']);
    expect(['b2b1230-30a', 'olys-b2b-60a']).toContain(loadActiveB2bPresetId());
  });

  it.each([
    ['b2b1230-30a', 224],
    ['olys-b2b-60a', 245]
  ])('modelo %s tem Box3 190 × %i × 70 mm', (presetId, h) => {
    const mesh = B2BChargerBuilder.createB2BMesh({ presetId });
    const s = sizeMm(mesh);
    expect(s.x).toBeCloseTo(190, 0);
    expect(s.y).toBeCloseTo(h, 0);
    expect(s.z).toBeCloseTo(70, 0);
    expect(mesh.userData.electricalType).toBe('b2b');
  });

  it('possui bornes, DIP, bluetooth, bloco verde e display', () => {
    const mesh = B2BChargerBuilder.createB2BMesh({ presetId: 'olys-b2b-60a' });
    const names = new Set<string>();
    mesh.traverse(o => names.add(o.name));
    ['OlysHood_StartII', 'OlysHood_Com', 'OlysHood_BordI', 'OlysDipSwitch', 'OlysBluetoothConnector', 'OlysGreenTerminalBlock', 'OlysDisplayPort', 'OlysTopLabel'].forEach(n => expect(names.has(n)).toBe(true));
    expect(mesh.name).toBe('OlysB2B60A');
  });
});
