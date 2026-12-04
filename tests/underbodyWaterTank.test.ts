import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import {
  calculateUnderbodyWaterTankStats,
  UNDERBODY_TANK_LIMITS,
} from '../src/utils/underbodyWaterTankUtils';
import { UnderbodyWaterTankSystem } from '../src/three/UnderbodyWaterTankSystem';
import { calculateWeightBalance } from '../src/utils/weightCalculator';
import {
  DEFAULT_AWNING_CONFIG,
  DEFAULT_CARGO_BOX_CONFIG,
  DEFAULT_UNDERBODY_WATER_TANK_CONFIG,
  DEFAULT_WATER_TANK_CONFIG,
} from '../src/three/solar/SolarDefaults';
import { DEFAULT_INTERNAL_GRID } from '../src/data/internalBoxesPresets';
import { buildHydraulicSystemTemplates } from '../src/utils/hydraulicCatalog';
import { resolveSceneHoverTarget } from '../src/three/scene/raycaster/RaycasterTargetResolver';
import { buildTargetHoverPayload } from '../src/three/scene/raycaster/RaycasterHoverPayloads';

describe('Caixa d\'Água no Espaço do Step (Sob o Assoalho da Doblò Adventure)', () => {
  it('calcula dimensões, volume útil, vão livre e peso corretamente para o padrão 60L', () => {
    const stats = calculateUnderbodyWaterTankStats(DEFAULT_UNDERBODY_WATER_TANK_CONFIG);

    expect(stats.widthMm).toBe(600);
    expect(stats.lengthMm).toBe(550);
    expect(stats.heightMm).toBe(200);
    expect(stats.grossLiters).toBe(66);
    expect(stats.usableLiters).toBeCloseTo(60.1, 1);
    expect(stats.topYM).toBe(UNDERBODY_TANK_LIMITS.topYM);
    expect(stats.bottomYM).toBeCloseTo(0.245, 3);
    expect(stats.groundClearanceMm).toBe(245);
    expect(stats.dryWeightKg).toBeGreaterThan(4);
    expect(stats.fullWeightKg).toBeCloseTo(stats.dryWeightKg + stats.usableLiters, 1);
  });

  it('respeita os limites dimensionais do vão do step mesmo com valores fora da faixa', () => {
    const stats = calculateUnderbodyWaterTankStats({
      widthMm: 1200,
      lengthMm: 150,
      heightMm: 500,
      offsetZMm: 300,
    });

    expect(stats.widthMm).toBe(UNDERBODY_TANK_LIMITS.widthMaxMm);
    expect(stats.lengthMm).toBe(UNDERBODY_TANK_LIMITS.lengthMinMm);
    expect(stats.heightMm).toBe(UNDERBODY_TANK_LIMITS.heightMaxMm);
    expect(stats.offsetZMm).toBe(UNDERBODY_TANK_LIMITS.offsetZMaxMm);
  });

  it('constrói a geometria 3D apenas quando habilitada e posicionada no vão traseiro sob o assoalho', () => {
    const system = new UnderbodyWaterTankSystem({ ...DEFAULT_UNDERBODY_WATER_TANK_CONFIG, enabled: false });
    expect(system.group.children[0].children.length).toBe(0);

    system.setConfig({ enabled: true, widthMm: 600, lengthMm: 550, heightMm: 200 });
    const meshesGroup = system.group.children[0];
    expect(meshesGroup.children.length).toBeGreaterThan(0);

    const body = meshesGroup.getObjectByName('UnderbodyWaterTankBody');
    expect(body).toBeDefined();

    system.group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(body!);
    // Deve ficar abaixo do assoalho (0.465m) e acima do solo (> 0.20m)
    expect(box.max.y).toBeLessThanOrEqual(0.465);
    expect(box.min.y).toBeGreaterThan(0.20);
    // Deve ficar entre o eixo traseiro (~ -1.35m) e o para-choque (~ -2.05m)
    expect(box.max.z).toBeLessThan(-1.35);
    expect(box.min.z).toBeGreaterThan(-2.05);
  });

  it('integra ao balanceamento de peso sem sobrecarregar o teto e reduzindo o CG vertical', () => {
    const baseParams = {
      structureMaterial: 'aluminum' as const,
      stackLevels: 1,
      panelCount: 2,
      cargoBox: { ...DEFAULT_CARGO_BOX_CONFIG, enabled: false },
      waterTank: { ...DEFAULT_WATER_TANK_CONFIG, enabled: false },
      awning: { ...DEFAULT_AWNING_CONFIG, enabled: false },
      internalGrid: DEFAULT_INTERNAL_GRID,
      internalBoxes: [],
      includeOccupants: false,
      isWaterFull: true,
    };

    const withoutTank = calculateWeightBalance({
      ...baseParams,
      underbodyWaterTank: { ...DEFAULT_UNDERBODY_WATER_TANK_CONFIG, enabled: false },
    });

    const withTank = calculateWeightBalance({
      ...baseParams,
      underbodyWaterTank: { ...DEFAULT_UNDERBODY_WATER_TANK_CONFIG, enabled: true },
    });

    expect(withTank.roofTotalKg).toBe(withoutTank.roofTotalKg);
    expect(withTank.waterTotalKg).toBeGreaterThan(60);
    expect(withTank.totalFullKg).toBeGreaterThan(withoutTank.totalFullKg);
    // Como a caixa fica a ~0.345m do solo (abaixo do CG base do veículo ~0.72m), reduz o CG vertical combinado
    expect(withTank.cg.combinedCg.yMm).toBeLessThan(withoutTank.cg.combinedCg.yMm);
  });

  it('expõe a caixa d\'água do step no catálogo do diagrama hidráulico', () => {
    const templates = buildHydraulicSystemTemplates(
      DEFAULT_WATER_TANK_CONFIG,
      [],
      undefined,
      [],
      { ...DEFAULT_UNDERBODY_WATER_TANK_CONFIG, enabled: true }
    );
    const underbodyTpl = templates.find((t) => t.catalogId === 'sys_water_tank_underbody');
    expect(underbodyTpl).toBeDefined();
    expect(underbodyTpl?.capacityLiters).toBeCloseTo(60.1, 1);
  });

  it('resolve o hover do mouse e monta o tooltip para a caixa d\'água do step', () => {
    const system = new UnderbodyWaterTankSystem({ ...DEFAULT_UNDERBODY_WATER_TANK_CONFIG, enabled: true });
    const body = system.group.getObjectByName('UnderbodyWaterTankBody')!;
    expect(body).toBeDefined();

    const mockSceneManager: any = {
      viewMode: 'assembled',
      scene: new THREE.Scene(),
      solarSystem: { group: new THREE.Group() },
      vehicle: { group: new THREE.Group() },
      internalBoxesBuilder: { group: new THREE.Group() },
      underbodyWaterTankSystem: system,
      raycaster: {
        intersectObjects: () => [{ object: body, distance: 1.5 }],
      },
    };
    mockSceneManager.scene.add(system.group);

    const target = resolveSceneHoverTarget(mockSceneManager, null);
    expect(target).not.toBeNull();
    expect(target?.name).toBe('UnderbodyWaterTankAssembly');

    const payload = buildTargetHoverPayload(target!);
    expect(payload.name).toContain('Caixa d\'Água do Step');
    expect(payload.barProfile).toBe('600 × 550 × 200 mm');
    expect(payload.capacity).toContain('60.1 Litros');
  });
});
