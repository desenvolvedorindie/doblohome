import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { InternalBoxesBuilder } from '../src/three/InternalBoxesBuilder';
import { ModuleCollisionChecker } from '../src/three/boxes/ModuleCollisionChecker';
import { buildWaterJugApplianceAccessory } from '../src/three/boxes/accessories/WaterJugApplianceBuilder';
import { DEFAULT_WATER_JUG_PRESETS, getWaterJugPresetById } from '../src/data/waterJugPresets';
import { calculateInstalledItemsAndOccupants } from '../src/utils/installedItemsWeightCalculator';
import { buildTargetHoverPayload } from '../src/three/scene/raycaster/RaycasterHoverPayloads';
import { InternalBoxItem, InternalGridConfig, WaterTankConfig } from '../src/types';

describe('Garrafão de Água 10L / 20L no Módulo (Modelo 3D, Colisão, Hover e Peso)', () => {
  const defaultGrid: InternalGridConfig = {
    lengthMm: 1700,
    widthMm: 1200,
    heightMm: 400,
    colsX: 3,
    rowsZ: 4
  };

  const defaultWaterTank: WaterTankConfig = {
    enabled: false,
    lengthMm: 1000,
    diameterMm: 150
  };

  const makeBox = (overrides: Partial<InternalBoxItem> = {}): InternalBoxItem => ({
    id: 'box_water_1',
    name: 'Módulo Cozinha',
    type: 'chest',
    colStart: 0,
    colSpan: 1,
    rowStart: 0,
    rowSpan: 1,
    heightMm: 400,
    color: '#0284c7',
    material: 'plywood',
    hasWaterJug: true,
    waterJugPresetId: 'water-jug-10l',
    ...overrides
  });

  it('deve fornecer os presets oficiais de 10L (36cm x Ø23,5cm, boca Ø5cm) e 20L', () => {
    expect(DEFAULT_WATER_JUG_PRESETS.length).toBe(2);

    const jug10 = getWaterJugPresetById('water-jug-10l');
    expect(jug10.capacityLiters).toBe(10);
    expect(jug10.heightMm).toBe(360);
    expect(jug10.diameterMm).toBe(235);
    expect(jug10.mouthDiameterMm).toBe(50);

    const jug20 = getWaterJugPresetById('water-jug-20l');
    expect(jug20.capacityLiters).toBe(20);
    expect(jug20.heightMm).toBe(490);
    expect(jug20.diameterMm).toBe(275);
    expect(jug20.mouthDiameterMm).toBe(50);
  });

  it('deve construir modelo 3D do garrafão 10L respeitando exatamente 36 cm de altura, 23,5 cm de diâmetro e boca de 5 cm', () => {
    const container = new THREE.Group();
    const box = makeBox({ waterJugPresetId: 'water-jug-10l', waterJugFillPercent: 80, waterJugHasCap: true });

    buildWaterJugApplianceAccessory(container, 0.40, 0.425, 0.40, box, false);

    const jug = container.getObjectByName(`WaterJugAppliance_${box.id}`);
    expect(jug).toBeDefined();

    // Verifica subcomponentes do modelo 3D
    expect(jug?.getObjectByName('WaterJugBody')).toBeDefined();
    expect(jug?.getObjectByName('WaterJugLiquid')).toBeDefined();
    expect(jug?.getObjectByName('WaterJugMeniscus')).toBeDefined();
    expect(jug?.getObjectByName('WaterJugHandle')).toBeDefined();
    expect(jug?.getObjectByName('WaterJugCap')).toBeDefined();

    // Verifica dimensões reais no Box3 (tolerância de 2mm pela discretização radial/lábio)
    jug!.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(jug!);
    const size = bounds.getSize(new THREE.Vector3());

    expect(Math.round(size.y * 1000)).toBeGreaterThanOrEqual(358);
    expect(Math.round(size.y * 1000)).toBeLessThanOrEqual(362);
    expect(Math.round(size.x * 1000)).toBeGreaterThanOrEqual(233);
    expect(Math.round(size.x * 1000)).toBeLessThanOrEqual(237);
    expect(Math.round(size.z * 1000)).toBeGreaterThanOrEqual(233);
    expect(Math.round(size.z * 1000)).toBeLessThanOrEqual(237);

    // Verifica diâmetro da boca nos metadados e na geometria da tampa
    expect(jug?.userData?.dimensions?.mouthDiameterMm).toBe(50);
    const cap = jug?.getObjectByName('WaterJugCap');
    const capBounds = new THREE.Box3().setFromObject(cap!);
    const capDiameterMm = Math.round(capBounds.getSize(new THREE.Vector3()).x * 1000);
    // Tampa envolve a boca de 50mm com parede ~2mm de cada lado (~54-56mm)
    expect(capDiameterMm).toBeGreaterThanOrEqual(52);
    expect(capDiameterMm).toBeLessThanOrEqual(58);
  });

  it('deve construir modelo 3D do garrafão 20L com 49 cm de altura e 27,5 cm de diâmetro, e omitir água/tampa quando configurado', () => {
    const container = new THREE.Group();
    const box = makeBox({
      waterJugPresetId: 'water-jug-20l',
      waterJugFillPercent: 0,
      waterJugHasCap: false
    });

    buildWaterJugApplianceAccessory(container, 0.50, 0.50, 0.55, box, false);

    const jug = container.getObjectByName(`WaterJugAppliance_${box.id}`);
    expect(jug).toBeDefined();
    expect(jug?.getObjectByName('WaterJugLiquid')).toBeUndefined();
    expect(jug?.getObjectByName('WaterJugCap')).toBeUndefined();

    jug!.updateMatrixWorld(true);
    const size = new THREE.Box3().setFromObject(jug!).getSize(new THREE.Vector3());
    expect(Math.round(size.y * 1000)).toBeGreaterThanOrEqual(488);
    expect(Math.round(size.y * 1000)).toBeLessThanOrEqual(492);
    expect(Math.round(size.x * 1000)).toBeGreaterThanOrEqual(273);
    expect(Math.round(size.x * 1000)).toBeLessThanOrEqual(277);
  });

  it('deve ser acoplado ao DrawerSlide quando instalado em módulo gaveta/bandeja corrediça', () => {
    const builder = new InternalBoxesBuilder();
    const drawerBox = makeBox({
      id: 'box_drawer_water',
      type: 'drawer',
      heightMm: 420,
      waterJugPresetId: 'water-jug-10l',
      waterJugPlacement: 'inside'
    });

    builder.update(defaultGrid, [drawerBox]);

    const boxContainer = builder.boxesGroup.getObjectByName('BoxContainer_box_drawer_water');
    const drawerSlide = boxContainer?.getObjectByName('DrawerSlide');
    const jug = drawerSlide?.getObjectByName('WaterJugAppliance_box_drawer_water');

    expect(drawerSlide).toBeDefined();
    expect(jug).toBeDefined();
  });

  it('deve passar na checagem de colisão para 10L em módulo 400mm e apontar colisão para 20L (490mm) em módulo de 400mm', () => {
    const builder = new InternalBoxesBuilder();

    // 10L (360mm) em baú de 400mm (vão útil 385mm) -> cabe sem colisão
    const box10 = makeBox({ id: 'box_fit_10l', heightMm: 400, waterJugPresetId: 'water-jug-10l' });
    builder.update(defaultGrid, [box10]);
    const res10 = ModuleCollisionChecker.check(builder.boxesGroup, [box10]);
    expect(res10.issues.length).toBe(0);

    // 20L (490mm) em baú de 400mm -> ultrapassa o tampo e acusa colisão
    const box20 = makeBox({ id: 'box_overflow_20l', heightMm: 400, waterJugPresetId: 'water-jug-20l' });
    builder.update(defaultGrid, [box20]);
    const res20 = ModuleCollisionChecker.check(builder.boxesGroup, [box20]);
    expect(res20.issues.length).toBeGreaterThan(0);
    expect(res20.issues[0].kind).toBe('outside');
    expect(res20.issues[0].detail).toContain('tampo');
  });

  it('deve gerar payload de hover e contabilizar peso correto no calculador de peso/CG', () => {
    const container = new THREE.Group();
    const box = makeBox({ waterJugPresetId: 'water-jug-10l', waterJugFillPercent: 50 });
    buildWaterJugApplianceAccessory(container, 0.40, 0.425, 0.40, box, false);

    const jug = container.getObjectByName(`WaterJugAppliance_${box.id}`)!;
    const hover = buildTargetHoverPayload(jug);
    expect(hover.isAppliance).toBe(true);
    expect(hover.applianceType).toBe('water_jug');
    expect(hover.barProfile).toContain('Ø235');
    expect(hover.barProfile).toContain('360 mm');
    expect(hover.barProfile).toContain('Boca Ø50 mm');

    const weightResult = calculateInstalledItemsAndOccupants({
      internalGrid: defaultGrid,
      internalBoxes: [box],
      waterTank: defaultWaterTank,
      isPortaPottiFull: false,
      includeOccupants: false
    });

    const jugWeightItem = weightResult.items.find((it) => it.id === 'water_jug');
    expect(jugWeightItem).toBeDefined();
    // 0.45 kg vazio + 5.0 kg de água (50% de 10L) = 5.45 kg
    expect(jugWeightItem?.totalWeightKg).toBeCloseTo(5.45, 2);
  });
});
