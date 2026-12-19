import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { InverterBuilder } from '../src/three/power/InverterBuilder';
import { DEFAULT_INVERTER_PRESETS } from '../src/data/inverterPresets';
import { mapSchematicNodeToComponentId } from '../src/components/module-wiring/ModuleWiringView';

const sizeMm = (obj: THREE.Object3D) => {
  obj.updateMatrixWorld(true);
  const s = new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3());
  return { x: s.x * 1000, y: s.y * 1000, z: s.z * 1000 };
};

describe('Inversor Spark Usina Connect 2000W / 1000W', () => {
  it('preset padrão 2000W reflete ficha técnica oficial', () => {
    const p = DEFAULT_INVERTER_PRESETS.find((x) => x.id === 'usina-connect-2000w-12v-220v')!;
    expect(p).toBeDefined();
    expect(p.continuousWatts).toBe(2000);
    expect(p.peakWatts).toBe(4000);
    expect(p.maxInputAmps).toBe(237);
    expect(p.nominalOutputAmps).toBe(9.1);
    expect(p.peakOutputAmps).toBe(18.2);
    expect(p.efficiencyPct).toBe(92);
    expect(p.recommendedWireMm2).toBe(70);
    expect(p.recommendedFuseAmps).toBe(250);
    expect(p.weightKg).toBe(3.8);
    expect(p.dimensionsMm).toEqual({ width: 275, height: 78, depth: 320 });
  });

  it.each([
    ['usina-connect-2000w-12v-220v', 275, 78, 320],
    ['usina-connect-1000w-12v-220v', 220, 75, 250]
  ])('modelo %s tem Box3 exato %i × %i × %i mm', (presetId, w, h, d) => {
    const mesh = InverterBuilder.createInverterMesh({ presetId });
    const s = sizeMm(mesh);
    expect(s.x).toBeCloseTo(w, 0);
    expect(s.y).toBeCloseTo(h, 0);
    expect(s.z).toBeCloseTo(d, 0);
    expect(mesh.userData.electricalType).toBe('inverter');
  });

  it('possui todos os detalhes das 5 fotos (coolers, Connect, bloco DC, borne 3 vias, tomada NBR)', () => {
    const mesh = InverterBuilder.createInverterMesh({ presetId: 'usina-connect-2000w-12v-220v' });
    const names = new Set<string>();
    mesh.traverse((o) => {
      if (o.name) names.add(o.name);
    });
    [
      'UsinaInvChassis',
      'UsinaInvTopLabel',
      'UsinaInvOnOffBtn',
      'UsinaInvStatusLed',
      'UsinaInvFan_L',
      'UsinaInvFan_R',
      'UsinaInvConnectPort',
      'UsinaInvEntryLabel',
      'UsinaInvDcBlock',
      'UsinaInvDcLug_Pos',
      'UsinaInvDcLug_Neg',
      'UsinaInvRemoteTerminal',
      'UsinaInvToroid',
      'UsinaInvExitLabel',
      'UsinaInvAcBlock3Way',
      'UsinaInvNbrSocket'
    ].forEach((n) => expect(names.has(n)).toBe(true));
  });

  it('mapSchematicNodeToComponentId reconhece nós de inversor e ignora chave comutadora', () => {
    expect(mapSchematicNodeToComponentId({ catalogId: 'sys_inverter', label: 'Inversor Usina 2000W' })).toBe('inverter');
    expect(mapSchematicNodeToComponentId({ catalogId: 'inverter_2500', label: 'Inversor 12V -> 220V' })).toBe('inverter');
    expect(mapSchematicNodeToComponentId({ catalogId: 'inverter_2000_custom', label: 'Usina 2000W' })).toBe('inverter');
    expect(mapSchematicNodeToComponentId({ catalogId: 'custom_1', label: 'Inversor Senoidal 2000W' })).toBe('inverter');
    expect(
      mapSchematicNodeToComponentId({
        catalogId: 'transfer_switch_ac',
        kind: 'transfer_switch',
        label: 'Chave Comutadora Rede / Inversor'
      })
    ).toBeNull();
  });
});
