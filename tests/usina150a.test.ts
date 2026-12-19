import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { UsinaChargerBuilder } from '../src/three/power/UsinaChargerBuilder';
import { ELECTRONIC_COMPONENTS_CATALOG } from '../src/types/electronics';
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

describe('Fonte Spark Usina Smart Connect 150A - 12V (360 × 200 × 80 mm)', () => {
  it('1. Catálogo eletrônico deve refletir dimensões e peso oficiais', () => {
    const meta = ELECTRONIC_COMPONENTS_CATALOG.usina;
    expect(meta.dimensionsMm).toEqual({ width: 360, height: 80, depth: 200 });
    expect(meta.weightKg).toBe(2.9);
    expect(meta.shortName).toBe('Usina 150A');
  });

  it('2. Malha 3D deve ter dimensões exatas (360 × 80 × 200 mm) e subconjuntos nas posições reais', () => {
    const usina = UsinaChargerBuilder.createUsinaMesh({ includeCables: false });
    usina.updateMatrixWorld(true);
    const size = new THREE.Vector3();
    new THREE.Box3().setFromObject(usina).getSize(size);

    expect(size.x * 1000).toBeCloseTo(360, 0);
    expect(size.y * 1000).toBeCloseTo(80, 0);
    expect(size.z * 1000).toBeCloseTo(200, 0);

    const chassis = usina.getObjectByName('UsinaMainChassis');
    const leftCap = usina.getObjectByName('UsinaEndCap_Left');
    const rightCap = usina.getObjectByName('UsinaEndCap_Right');
    const topPanel = usina.getObjectByName('UsinaTopPanel');
    const acSwitch = usina.getObjectByName('UsinaAcSwitch');
    const dcBlock = usina.getObjectByName('UsinaDcTerminalBlock');
    const cooler = usina.getObjectByName('UsinaSmartCooler');

    expect(chassis).toBeDefined();
    expect(leftCap).toBeDefined();
    expect(rightCap).toBeDefined();
    expect(topPanel).toBeDefined();
    expect(acSwitch).toBeDefined();
    expect(dcBlock).toBeDefined();
    expect(cooler).toBeDefined();

    // Posições mundiais locais
    const pAc = new THREE.Vector3();
    const pDc = new THREE.Vector3();
    const pCooler = new THREE.Vector3();
    acSwitch!.getWorldPosition(pAc);
    dcBlock!.getWorldPosition(pDc);
    cooler!.getWorldPosition(pCooler);

    expect(leftCap!.position.x).toBeLessThan(0);
    expect(rightCap!.position.x).toBeGreaterThan(0);
    expect(topPanel!.position.y).toBeGreaterThan(0);
    expect(pAc.x).toBeLessThan(0);
    expect(pAc.z).toBeGreaterThan(0);     // inferior esquerda
    expect(pDc.x).toBeGreaterThan(0);
    expect(pDc.z).toBeGreaterThan(0);     // inferior direita (baia 35mm²)
    expect(pCooler.x).toBeGreaterThan(0);
    expect(pCooler.z).toBeLessThan(0);    // traseira direita
  });

  it('3. BoxElectronicsBuilder deve instalar a Usina 150A em paredes e piso sem colisões', () => {
    const r = runCollisionCheck([
      {
        id: 'box_usina_test',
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
            id: 'usina',
            mountFace: 'bottom',
            position: 'center',
            rotationDeg: 0,
          },
        ],
      },
    ]);

    expect(r.componentsChecked).toBe(1);
    expect(r.issues, r.issues.map((i) => i.detail).join('; ')).toHaveLength(0);

    const rWall = runCollisionCheck([
      {
        id: 'box_usina_wall',
        name: 'Baú Elétrico Parede',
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
            id: 'usina',
            mountFace: 'rear_wall',
            position: 'mid_center',
            rotationDeg: 0,
          },
        ],
      },
    ]);

    expect(rWall.componentsChecked).toBe(1);
    expect(rWall.issues, rWall.issues.map((i) => i.detail).join('; ')).toHaveLength(0);
  });
});
