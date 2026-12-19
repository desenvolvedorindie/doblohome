import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import {
  FUSE_BOX_PRESETS,
  getFuseBoxPreset,
  normalizeFuseWayCount,
} from '../src/data/fuseBoxPresets';
import { FuseBoxBuilder } from '../src/three/power/FuseBoxBuilder';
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

describe('Modelos Predefinidos de Caixa de Fusíveis (6WAY e 12WAY)', () => {
  it('1. Catálogo deve conter exatamente os 2 modelos predefinidos com dimensões e furação reais', () => {
    expect(FUSE_BOX_PRESETS).toHaveLength(2);

    const p6 = FUSE_BOX_PRESETS[0];
    expect(p6.id).toBe('fuse_box_6way');
    expect(p6.wayCount).toBe(6);
    expect(p6.hasNegativeBus).toBe(false);
    expect(p6.dimensionsMm).toEqual({ width: 54, height: 131, depth: 38.5 });
    expect(p6.mountingHolesMm).toEqual({
      dx: 35,
      dy: 107,
      count: 2,
      pattern: 'diagonal_tl_br',
    });
    expect(p6.weightKg).toBe(0.16);

    const p12 = FUSE_BOX_PRESETS[1];
    expect(p12.id).toBe('fuse_box_12way');
    expect(p12.wayCount).toBe(12);
    expect(p12.hasNegativeBus).toBe(true);
    expect(p12.dimensionsMm).toEqual({ width: 84, height: 163, depth: 38.5 });
    expect(p12.mountingHolesMm).toEqual({
      dx: 63.5,
      dy: 139,
      count: 4,
      pattern: 'four_corners',
    });
    expect(p12.weightKg).toBe(0.31);
  });

  it('2. getFuseBoxPreset e normalizeFuseWayCount devem resolver IDs e quantidades de vias corretamente', () => {
    expect(normalizeFuseWayCount(4)).toBe(6);
    expect(normalizeFuseWayCount(6)).toBe(6);
    expect(normalizeFuseWayCount(8)).toBe(12);
    expect(normalizeFuseWayCount(12)).toBe(12);
    expect(normalizeFuseWayCount(undefined)).toBe(12);

    expect(getFuseBoxPreset('fuse_box_6way').id).toBe('fuse_box_6way');
    expect(getFuseBoxPreset('fuse_box_6').id).toBe('fuse_box_6way');
    expect(getFuseBoxPreset(6).id).toBe('fuse_box_6way');
    expect(getFuseBoxPreset('fuse_box_12way').id).toBe('fuse_box_12way');
    expect(getFuseBoxPreset('fuse_box_12').id).toBe('fuse_box_12way');
    expect(getFuseBoxPreset(12).id).toBe('fuse_box_12way');
    expect(getFuseBoxPreset(undefined).id).toBe('fuse_box_12way');
  });

  it('3. FuseBoxBuilder 6WAY deve gerar malha 3D de 54 × 131 × 38.5 mm com 6 fusíveis, 2 furos e trava amarela', () => {
    const fb = FuseBoxBuilder.createFuseBoxMesh('fuse_box_6way');
    fb.updateMatrixWorld(true);
    const size = new THREE.Vector3();
    new THREE.Box3().setFromObject(fb).getSize(size);

    expect(size.x * 1000).toBeCloseTo(54, 0);
    expect(size.y * 1000).toBeCloseTo(131, 0);
    expect(size.z * 1000).toBeCloseTo(38.5, 0);

    expect(fb.name).toBe('FuseBox_6Way');
    expect(fb.getObjectByName('BladeFuses')?.children).toHaveLength(6);
    // 2 furos diagonais × (aro + parafuso M4) = 4 meshes
    expect(fb.getObjectByName('MountingHoles')?.children).toHaveLength(4);
    expect(fb.getObjectByName('YellowPushLatch')).toBeDefined();
    expect(fb.getObjectByName('TranslucentCover')).toBeDefined();
    expect(fb.getObjectByName('MainStuds')).toBeUndefined();
    expect(fb.getObjectByName('NegativeBusBank')).toBeUndefined();
  });

  it('4. FuseBoxBuilder 12WAY deve gerar malha 3D de 84 × 163 × 38.5 mm com 12 fusíveis, barra negativa, bornes #10-32 e 4 furos', () => {
    const fb = FuseBoxBuilder.createFuseBoxMesh('fuse_box_12way');
    fb.updateMatrixWorld(true);
    const size = new THREE.Vector3();
    new THREE.Box3().setFromObject(fb).getSize(size);

    expect(size.x * 1000).toBeCloseTo(84, 0);
    expect(size.y * 1000).toBeCloseTo(163, 0);
    expect(size.z * 1000).toBeCloseTo(38.5, 0);

    expect(fb.name).toBe('FuseBox_12Way');
    expect(fb.getObjectByName('BladeFuses')?.children).toHaveLength(12);
    // 4 furos nos cantos × (aro + parafuso M4) = 8 meshes
    expect(fb.getObjectByName('MountingHoles')?.children).toHaveLength(8);
    expect(fb.getObjectByName('NegativeMainStud')).toBeDefined();
    expect(fb.getObjectByName('PositiveMainStud')).toBeDefined();
    // NegativeBusBank: 2 chapas estanhadas + 12 parafusos #8-32 = 14 filhos
    expect(fb.getObjectByName('NegativeBusBank')?.children).toHaveLength(14);
    expect(fb.getObjectByName('YellowPushLatch')).toBeDefined();
    expect(fb.getObjectByName('TranslucentCover')).toBeDefined();
  });

  it('5. BoxElectronicsBuilder deve instalar os modelos 6WAY e 12WAY sem colisões em paredes e piso', () => {
    const r = runCollisionCheck([
      {
        id: 'box_fb_test',
        name: 'Baú Elétrico',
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
            id: 'fuse_box',
            instanceId: 'fb_6',
            presetId: 'fuse_box_6way',
            fuseWayCount: 6,
            mountFace: 'left_wall',
            position: 'top_left',
            rotationDeg: 0,
          },
          {
            id: 'fuse_box',
            instanceId: 'fb_12',
            presetId: 'fuse_box_12way',
            fuseWayCount: 12,
            mountFace: 'rear_wall',
            position: 'top_center',
            rotationDeg: 0,
          },
          {
            id: 'fuse_box',
            instanceId: 'fb_floor',
            presetId: 'fuse_box_12way',
            fuseWayCount: 12,
            mountFace: 'bottom',
            position: 'center',
            rotationDeg: 90,
          },
        ],
      },
    ]);

    expect(r.componentsChecked).toBe(3);
    expect(r.issues, r.issues.map((i) => i.detail).join('; ')).toHaveLength(0);
  });
});
