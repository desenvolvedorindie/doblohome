import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import {
  BUSBAR_PRESETS,
  getBusbarPreset,
} from '../src/data/busbarPresets';
import { BusbarBuilder } from '../src/three/power/BusbarBuilder';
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

describe('Modelos Predefinidos de Barramento (Heavy Duty, Híbrido e Borne)', () => {
  it('1. Catálogo deve conter os 4 modelos predefinidos com dimensões, corrente, furação e peso reais', () => {
    expect(BUSBAR_PRESETS).toHaveLength(4);

    const [p6, p4, pCombo, pSingle] = BUSBAR_PRESETS;

    expect(p6.id).toBe('busbar_hd_6m8');
    expect(p6.dimensionsMm).toEqual({ width: 170, height: 32, depth: 43 });
    expect(p6.maxAmps).toBe(250);
    expect(p6.mountingHoleSpacingMm).toBe(152);
    expect(p6.weightKg).toBe(0.34);

    expect(p4.id).toBe('busbar_hd_4m8');
    expect(p4.dimensionsMm).toEqual({ width: 138, height: 32, depth: 43 });
    expect(p4.maxAmps).toBe(250);
    expect(p4.mountingHoleSpacingMm).toBe(120);
    expect(p4.weightKg).toBe(0.26);

    expect(pCombo.id).toBe('busbar_combo_2m6_6m4');
    expect(pCombo.dimensionsMm).toEqual({ width: 148, height: 28, depth: 38 });
    expect(pCombo.maxAmps).toBe(150);
    expect(pCombo.mountingHoleSpacingMm).toBe(130);
    expect(pCombo.weightKg).toBe(0.18);

    expect(pSingle.id).toBe('busbar_single_m8');
    expect(pSingle.studCount).toBe(1);
    expect(pSingle.defaultTermCount).toBe(1);
    expect(pSingle.dimensionsMm).toEqual({ width: 45, height: 43, depth: 45 });
    expect(pSingle.maxAmps).toBe(250);
    expect(pSingle.mountingHoleSpacingMm).toBe(31);
    expect(pSingle.weightKg).toBe(0.09);
  });

  it('2. getBusbarPreset deve resolver IDs diretos e fallbacks legados', () => {
    expect(getBusbarPreset('busbar_hd_6m8').id).toBe('busbar_hd_6m8');
    expect(getBusbarPreset('busbar_hd_4m8').id).toBe('busbar_hd_4m8');
    expect(getBusbarPreset('busbar_combo_2m6_6m4').id).toBe('busbar_combo_2m6_6m4');
    expect(getBusbarPreset('busbar_single_m8').id).toBe('busbar_single_m8');

    expect(getBusbarPreset({ studSize: 'M4' }).id).toBe('busbar_combo_2m6_6m4');
    expect(getBusbarPreset({ studSize: 'M6' }).id).toBe('busbar_combo_2m6_6m4');
    expect(getBusbarPreset({ termCount: 1 }).id).toBe('busbar_single_m8');
    expect(getBusbarPreset({ termCount: 4 }).id).toBe('busbar_hd_4m8');
    expect(getBusbarPreset(undefined).id).toBe('busbar_hd_6m8');
  });

  it('3. Heavy Duty 6× M8 e 4× M8 devem ter dimensões exatas, tampa translúcida e 2 porcas de borracha', () => {
    const bb6 = BusbarBuilder.createBusbarMesh(true, 'busbar_hd_6m8');
    bb6.updateMatrixWorld(true);
    const s6 = new THREE.Vector3();
    new THREE.Box3().setFromObject(bb6).getSize(s6);
    expect(s6.x * 1000).toBeCloseTo(170, 0);
    expect(s6.y * 1000).toBeCloseTo(32, 0);
    expect(s6.z * 1000).toBeCloseTo(43, 0);
    expect(bb6.name).toBe('BusbarPos_HD_6M8');
    expect(bb6.getObjectByName('BusbarStuds')?.children).toHaveLength(6);
    expect(bb6.getObjectByName('PolycarbonateCover')).toBeDefined();
    expect(bb6.getObjectByName('InsulatedRubberNuts')?.children).toHaveLength(2);

    const bb4 = BusbarBuilder.createBusbarMesh(false, 'busbar_hd_4m8');
    bb4.updateMatrixWorld(true);
    const s4 = new THREE.Vector3();
    new THREE.Box3().setFromObject(bb4).getSize(s4);
    expect(s4.x * 1000).toBeCloseTo(138, 0);
    expect(s4.y * 1000).toBeCloseTo(32, 0);
    expect(s4.z * 1000).toBeCloseTo(43, 0);
    expect(bb4.name).toBe('BusbarNeg_HD_4M8');
    expect(bb4.getObjectByName('BusbarStuds')?.children).toHaveLength(4);
    expect(bb4.getObjectByName('InsulatedRubberNuts')?.children).toHaveLength(2);
  });

  it('4. Híbrido 2× M6 + 6× M4 deve ter 148 × 28 × 38 mm, 2 prisioneiros, 6 parafusos e 2 porcas cegas', () => {
    const bb = BusbarBuilder.createBusbarMesh(true, 'busbar_combo_2m6_6m4');
    bb.updateMatrixWorld(true);
    const size = new THREE.Vector3();
    new THREE.Box3().setFromObject(bb).getSize(size);
    expect(size.x * 1000).toBeCloseTo(148, 0);
    expect(size.y * 1000).toBeCloseTo(28, 0);
    expect(size.z * 1000).toBeCloseTo(38, 0);
    expect(bb.name).toBe('BusbarPos_Combo_2M6_6M4');
    expect(bb.getObjectByName('BusbarStuds')?.children).toHaveLength(2);
    expect(bb.getObjectByName('BusbarScrews')?.children).toHaveLength(6);
    expect(bb.getObjectByName('AcornCapNuts')?.children).toHaveLength(4); // 2 colares + 2 domos
  });

  it('5. Borne 1× M8 deve ter 45 × 43 × 45 mm e 1 prisioneiro central com dupla porca', () => {
    const bb = BusbarBuilder.createBusbarMesh(false, 'busbar_single_m8');
    bb.updateMatrixWorld(true);
    const size = new THREE.Vector3();
    new THREE.Box3().setFromObject(bb).getSize(size);
    expect(size.x * 1000).toBeCloseTo(45, 0);
    expect(size.y * 1000).toBeCloseTo(43, 0);
    expect(size.z * 1000).toBeCloseTo(45, 0);
    expect(bb.name).toBe('BusbarNeg_Single_M8');
    // post + lowerNut + lockWasher + upperNut = 4 meshes
    expect(bb.getObjectByName('BusbarStuds')?.children).toHaveLength(4);
  });

  it('6. BoxElectronicsBuilder deve instalar todos os 4 modelos (+ e −) sem colisões', () => {
    const r = runCollisionCheck([
      {
        id: 'box_bb_test',
        name: 'Baú Barramentos',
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
            id: 'busbar_pos',
            instanceId: 'bb_hd6',
            presetId: 'busbar_hd_6m8',
            mountFace: 'rear_wall',
            position: 'top_left',
            rotationDeg: 0,
          },
          {
            id: 'busbar_neg',
            instanceId: 'bb_hd4',
            presetId: 'busbar_hd_4m8',
            mountFace: 'rear_wall',
            position: 'top_right',
            rotationDeg: 0,
          },
          {
            id: 'busbar_pos',
            instanceId: 'bb_combo',
            presetId: 'busbar_combo_2m6_6m4',
            mountFace: 'left_wall',
            position: 'top_center',
            rotationDeg: 0,
          },
          {
            id: 'busbar_neg',
            instanceId: 'bb_single',
            presetId: 'busbar_single_m8',
            mountFace: 'bottom',
            position: 'center',
            rotationDeg: 0,
          },
        ],
      },
    ]);

    expect(r.componentsChecked).toBe(4);
    expect(r.issues, r.issues.map((i) => i.detail).join('; ')).toHaveLength(0);
  });
});
