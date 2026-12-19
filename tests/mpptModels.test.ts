import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { DEFAULT_MPPT_PRESETS } from '../src/data/mpptPresets';
import { MpptBuilder } from '../src/three/power/MpptBuilder';
import { InternalBoxesBuilder } from '../src/three/InternalBoxesBuilder';
import { ModuleCollisionChecker } from '../src/three/boxes/ModuleCollisionChecker';
import { DEFAULT_INTERNAL_GRID } from '../src/data/internalBoxesPresets';
import type { InternalBoxItem } from '../src/types/internalBoxes';

function runCollisionCheck(boxes: InternalBoxItem[]) {
  const builder = new InternalBoxesBuilder();
  const scene = new THREE.Scene();
  scene.add(builder.group);
  builder.update({ ...DEFAULT_INTERNAL_GRID, colsX: 2, rowsZ: 2 }, boxes, null, false, null);
  return ModuleCollisionChecker.check(builder.boxesGroup, boxes);
}

describe('Modelos MPPT 60A Fiéis (Kingbo MPK8-6048, Branco 150V e FGLMVZ 180V)', () => {
  it('1. Deve conter os 3 modelos oficiais com dimensões, tensão PV e peso corretos', () => {
    expect(DEFAULT_MPPT_PRESETS).toHaveLength(3);

    const [kingbo, white150, fglmvz] = DEFAULT_MPPT_PRESETS;
    expect(kingbo.id).toBe('kingbo-mppt-60a');
    expect(kingbo.maxPvVoltage).toBe(250);
    expect(kingbo.dimensionsMm).toEqual({ width: 202, height: 215, depth: 100 });
    expect(kingbo.weightKg).toBe(3.2);

    expect(white150.id).toBe('mppt-60a-150v-white');
    expect(white150.maxPvVoltage).toBe(150);
    expect(white150.dimensionsMm).toEqual({ width: 165, height: 210, depth: 90 });
    expect(white150.weightKg).toBe(1.65);

    expect(fglmvz.id).toBe('fglmvz-mppt-60a-180v');
    expect(fglmvz.maxPvVoltage).toBe(180);
    expect(fglmvz.dimensionsMm).toEqual({ width: 230, height: 240, depth: 100 });
    expect(fglmvz.weightKg).toBe(2.5);
  });

  it('2. Deve construir as 3 malhas 3D com dimensões exatas e subconjuntos característicos', () => {
    // 1. Kingbo MPK8-6048
    const kb = MpptBuilder.createMPPTMesh({ presetId: 'kingbo-mppt-60a' });
    kb.updateMatrixWorld(true);
    const sKb = new THREE.Vector3();
    new THREE.Box3().setFromObject(kb).getSize(sKb);
    expect(sKb.x * 1000).toBeCloseTo(202, 0);
    expect(sKb.y * 1000).toBeCloseTo(215, 0);
    expect(sKb.z * 1000).toBeCloseTo(100, 0);
    expect(kb.getObjectByName('MpptFrontPanel')).toBeDefined();
    expect(kb.getObjectByName('MpptBottomTerminals')).toBeDefined();
    expect(kb.getObjectByName('MpptTempSensorPort')).toBeDefined();
    expect(kb.getObjectByName('MpptRs485Port')).toBeDefined();

    // 2. MPPT-60A 150V Branco
    const w150 = MpptBuilder.createMPPTMesh({ presetId: 'mppt-60a-150v-white' });
    w150.updateMatrixWorld(true);
    const sW = new THREE.Vector3();
    new THREE.Box3().setFromObject(w150).getSize(sW);
    expect(sW.x * 1000).toBeCloseTo(165, 0);
    expect(sW.y * 1000).toBeCloseTo(210, 0);
    expect(sW.z * 1000).toBeCloseTo(90, 0);
    expect(w150.getObjectByName('MpptFrontPanel')).toBeDefined();
    expect(w150.getObjectByName('MpptTopFan')).toBeDefined();
    expect(w150.getObjectByName('MpptBottomTerminals')).toBeDefined();

    // 3. FGLMVZ 60A 180V Prata
    const fg = MpptBuilder.createMPPTMesh({ presetId: 'fglmvz-mppt-60a-180v' });
    fg.updateMatrixWorld(true);
    const sFg = new THREE.Vector3();
    new THREE.Box3().setFromObject(fg).getSize(sFg);
    expect(sFg.x * 1000).toBeCloseTo(230, 0);
    expect(sFg.y * 1000).toBeCloseTo(240, 0);
    expect(sFg.z * 1000).toBeCloseTo(100, 0);
    expect(fg.getObjectByName('MpptFrontPanel')).toBeDefined();
    expect(fg.getObjectByName('MpptBottomTerminals')).toBeDefined();
  });

  it('3. BoxElectronicsBuilder deve instalar os 3 modelos MPPT sem colisões', () => {
    for (const preset of DEFAULT_MPPT_PRESETS) {
      const r = runCollisionCheck([
        {
          id: `box_${preset.id}`,
          name: 'Baú Solar',
          type: 'chest',
          colStart: 0,
          colSpan: 2,
          rowStart: 0,
          rowSpan: 2,
          heightMm: 450,
          color: '#2563eb',
          material: 'plywood',
          electronics: [
            {
              id: 'mppt',
              presetId: preset.id,
              mountFace: 'rear_wall',
              position: 'top_center',
              rotationDeg: 0,
            },
          ],
        },
      ]);
      expect(r.componentsChecked, preset.id).toBe(1);
      expect(r.issues, `${preset.id}: ${r.issues.map((i) => i.detail).join('; ')}`).toHaveLength(0);
    }
  });
});
