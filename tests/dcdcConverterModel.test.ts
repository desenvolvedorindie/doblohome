import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { DcdcConverterBuilder } from '../src/three/power/DcdcConverterBuilder';
import { ELECTRONIC_COMPONENTS_CATALOG } from '../src/types/electronics';

const sizeMm = (obj: THREE.Object3D) => {
  obj.updateMatrixWorld(true);
  const s = new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3());
  return { x: s.x * 1000, y: s.y * 1000, z: s.z * 1000 };
};

describe('Conversor DC-DC 100×80×39 mm (carcaça alumínio fundido)', () => {
  it('catálogo eletrônico usa dimensões exatas 80 × 100 × 39 mm', () => {
    expect(ELECTRONIC_COMPONENTS_CATALOG.dcdc_converter.dimensionsMm).toEqual({
      width: 80,
      height: 100,
      depth: 39
    });
  });

  it('carcaça sem rabichos tem Box3 80 × 100 × 39 mm', () => {
    const mesh = DcdcConverterBuilder.createDcdcConverterMesh({ includeLeads: false });
    const s = sizeMm(mesh);
    expect(s.x).toBeCloseTo(80, 0);
    expect(s.y).toBeCloseTo(100, 0);
    expect(s.z).toBeCloseTo(39, 0);
  });

  it('com rabichos mantém largura 80 mm, altura 39 mm e soma 12 mm nos fios', () => {
    const mesh = DcdcConverterBuilder.createDcdcConverterMesh({ includeLeads: true });
    const s = sizeMm(mesh);
    expect(s.x).toBeCloseTo(80, 0);
    expect(s.y).toBeCloseTo(112, 0);
    expect(s.z).toBeCloseTo(39, 0);
    expect(mesh.userData.electricalType).toBe('dcdc_converter');
  });

  it('contém 11 aletas, 4 pinos, bloco epóxi, 4 fios e furação 70 × 48 mm', () => {
    const mesh = DcdcConverterBuilder.createDcdcConverterMesh({ includeLeads: true });
    const byName = new Map<string, THREE.Object3D>();
    mesh.traverse((o) => {
      if (o.name) byName.set(o.name, o);
    });

    expect(byName.has('DcdcBody')).toBe(true);
    expect(byName.has('DcdcBottomPotting')).toBe(true);
    expect(byName.has('DcdcFrontPotting')).toBe(true);

    for (let i = 0; i < 11; i++) {
      expect(byName.has(`DcdcFin_${i}`)).toBe(true);
    }
    for (let i = 0; i < 4; i++) {
      expect(byName.has(`DcdcCastBoss_${i}`)).toBe(true);
    }
    ['Yellow', 'Black', 'White', 'Red'].forEach((color) => {
      expect(byName.has(`DcdcLead_${color}`)).toBe(true);
      expect(byName.has(`DcdcLeadGrommet_${color}`)).toBe(true);
    });

    const holeLT = byName.get('DcdcMountHole_L_T')!;
    const holeRT = byName.get('DcdcMountHole_R_T')!;
    const holeLB = byName.get('DcdcMountHole_L_B')!;
    expect(Math.abs(holeRT.position.x - holeLT.position.x) * 1000).toBeCloseTo(70, 1);
    expect(Math.abs(holeLT.position.y - holeLB.position.y) * 1000).toBeCloseTo(48, 1);
  });
});
