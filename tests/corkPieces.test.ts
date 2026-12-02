// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import * as THREE from 'three';
import { extractCorkStats } from '../src/utils/corkUtils';
import { SolarPanelBuilder } from '../src/three/SolarPanelBuilder';
import { TrayLevelBuilder } from '../src/three/tray/TrayLevelBuilder';
import { MaterialLibrary } from '../src/three/Materials';
import { BarsLineupCollector } from '../src/three/scene/BarsLineupCollector';
import { BarsLineupBuilder } from '../src/three/scene/BarsLineupBuilder';

describe('Lista de Peças de Cortiça & Filetes 1mm', () => {
  beforeEach(() => {
    MaterialLibrary.init();
  });

  it('1. extractCorkStats deve extrair todos os filetes de cortiça da cena 3D', () => {
    const rootGroup = new THREE.Group();

    // 1. Cria painel rígido com 4 filetes de cortiça de assentamento
    const rigidPanel = SolarPanelBuilder.createFlexiblePanelMesh(
      0.676,
      1.270,
      0.030,
      'Painel_Rigido_Teste',
      {
        hasAluminumFrame: true,
        frameProfileMm: 30,
        thickness: 0.030,
        frameColor: 'silver'
      }
    );
    rootGroup.add(rigidPanel);

    // 2. Cria bandeja com filetes entre placas e perimetrais
    const trayGroup = new THREE.Group();
    const trayDims = {
      trayWidth: 1.40,
      trayLength: 1.30,
      panelW: 0.676,
      panelL: 1.270,
      cols: 2,
      rows: 1,
      panelCount: 2
    };
    TrayLevelBuilder.buildTrayLevel(
      trayGroup,
      trayDims as any,
      { hasAluminumFrame: true, frameProfileMm: 30, thickness: 0.030 },
      'steel',
      'silver',
      'mm',
      2.0,
      1.5,
      1,
      2.06,
      false,
      0,
      0,
      0.001, // 1mm de espaçamento entre placas
      0.001  // 1mm de folga perimetral
    );
    rootGroup.add(trayGroup);

    const mockSceneManager = {
      solarSystem: {
        group: rootGroup
      }
    };

    const stats = extractCorkStats(mockSceneManager);

    expect(stats.totalPieces).toBeGreaterThanOrEqual(8);
    expect(stats.totalLinearMeters).toBeGreaterThan(0);
    expect(stats.totalAreaM2).toBeGreaterThan(0);
    expect(stats.standardRolls5m).toBeGreaterThanOrEqual(1);

    // Categorias devem estar presentes
    expect(stats.categories.length).toBeGreaterThanOrEqual(2);
    const catKeys = stats.categories.map(c => c.categoryKey);
    expect(catKeys).toContain('seating');
    expect(catKeys).toContain('between_panels');
  });

  it('2. extractCorkStats com fallbackConfig deve calcular lista executiva mesmo sem cena montada', () => {
    const fallback = {
      panelLengthMm: 1270,
      panelWidthMm: 676,
      hasAluminumFrame: true,
      level1Panels: 2,
      level2Panels: 2,
      panelSpacingMm: 1,
      panelFrameGapMm: 1
    };

    const stats = extractCorkStats(null, fallback);

    expect(stats.totalPieces).toBeGreaterThan(0);
    expect(stats.totalLinearMeters).toBeGreaterThan(10);
    expect(stats.items.length).toBeGreaterThanOrEqual(3);

    // Verifica que há filetes de assentamento, entre placas e perimetrais
    const seatingItems = stats.items.filter(i => i.categoryKey === 'seating');
    expect(seatingItems.length).toBeGreaterThanOrEqual(2);
    expect(seatingItems[0].thicknessMm).toBe(1);

    const betweenItems = stats.items.filter(i => i.categoryKey === 'between_panels');
    expect(betweenItems.length).toBeGreaterThanOrEqual(1);

    const perimItems = stats.items.filter(i => i.categoryKey === 'perimeter');
    expect(perimItems.length).toBeGreaterThanOrEqual(1);
  });

  it('3. BarsLineupCollector deve coletar os itens de cortiça em sortedCorkRows', () => {
    const solarGroup = new THREE.Group();
    const panel = SolarPanelBuilder.createFlexiblePanelMesh(
      0.676,
      1.270,
      0.030,
      'Painel_Rigido_Lineup',
      { hasAluminumFrame: true, frameProfileMm: 30, thickness: 0.030, frameColor: 'silver' }
    );
    solarGroup.add(panel);

    const mockSolarSystem = {
      group: solarGroup,
      cargoBoxConfig: { enabled: false },
      cargoBoxSystem: null
    };

    const mockInternalBoxesBuilder = {
      group: new THREE.Group()
    };

    const result = BarsLineupCollector.collect(mockSolarSystem, mockInternalBoxesBuilder);

    expect(result.corkItems.length).toBe(4);
    expect(result.sortedCorkRows.length).toBe(1);
    expect(result.sortedCorkRows[0].type).toBe('cork');
    expect(result.sortedCorkRows[0].items.length).toBe(4);
  });

  it('4. BarsLineupBuilder deve construir as peças de cortiça no solo 3D quando filter="cork"', () => {
    const barsLineupGroup = new THREE.Group();
    const solarGroup = new THREE.Group();

    const panel = SolarPanelBuilder.createFlexiblePanelMesh(
      0.676,
      1.270,
      0.030,
      'Painel_Rigido_Build',
      { hasAluminumFrame: true, frameProfileMm: 30, thickness: 0.030, frameColor: 'silver' }
    );
    solarGroup.add(panel);

    const mockSolarSystem = {
      group: solarGroup,
      cargoBoxConfig: { enabled: false },
      cargoBoxSystem: null,
      showDimensions: true
    };

    const mockInternalBoxesBuilder = {
      group: new THREE.Group()
    };

    const count = BarsLineupBuilder.build(
      barsLineupGroup,
      mockSolarSystem,
      mockInternalBoxesBuilder,
      'cork' as any
    );

    expect(count).toBe(4);
    const corkMeshes: THREE.Object3D[] = [];
    barsLineupGroup.traverse((obj: any) => {
      if (obj.userData?.isCorkPart) corkMeshes.push(obj);
    });
    expect(corkMeshes.length).toBe(4);
  });

  it('5. optimizeCorkRollPlan deve empacotar filetes em rolos lineares com cálculo de sobras e eficiência', () => {
    const fallback = {
      panelLengthMm: 1270,
      panelWidthMm: 676,
      hasAluminumFrame: true,
      level1Panels: 2,
      level2Panels: 2,
      panelSpacingMm: 1,
      panelFrameGapMm: 1
    };

    const stats = extractCorkStats(null, fallback);
    expect(stats.rollPlan10m).toBeDefined();
    expect(stats.rollPlan10m.totalRolls).toBeGreaterThanOrEqual(1);
    expect(stats.rollPlan10m.totalLengthNeededM).toBeGreaterThan(0);
    expect(stats.rollPlan10m.overallEfficiencyPct).toBeGreaterThan(0);
    expect(stats.rollPlan10m.overallEfficiencyPct).toBeLessThanOrEqual(100);

    // Cada rolo de 10m não pode exceder 10.000 mm de cortes
    stats.rollPlan10m.rolls.forEach((roll) => {
      expect(roll.rollLengthMm).toBe(10000);
      expect(roll.usedMm).toBeLessThanOrEqual(10000);
      expect(roll.wasteMm).toBe(10000 - roll.usedMm);
      expect(roll.cutsCount).toBe(roll.segments.length);
      expect(roll.segments.length).toBeGreaterThan(0);
    });

    // Teste para rolo de 5m
    expect(stats.rollPlan5m).toBeDefined();
    expect(stats.rollPlan5m.totalRolls).toBeGreaterThanOrEqual(stats.rollPlan10m.totalRolls);
    stats.rollPlan5m.rolls.forEach((roll) => {
      expect(roll.rollLengthMm).toBe(5000);
      expect(roll.usedMm).toBeLessThanOrEqual(5000);
    });
  });
});
