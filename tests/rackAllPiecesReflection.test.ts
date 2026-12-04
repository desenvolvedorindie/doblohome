// @vitest-environment jsdom
import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { SolarSystem } from '../src/three/SolarSystem';
import { MaterialLibrary } from '../src/three/Materials';
import { extractBarStats } from '../src/utils/woodUtils';
import { BarsLineupCollector } from '../src/three/scene/BarsLineupCollector';

describe('Reflexão Completa de Todas as Peças do Rack em Peças & Corte', () => {
  beforeAll(() => {
    const dummyCtx: any = new Proxy({}, {
      get: () => () => ({ width: 100 })
    });
    HTMLCanvasElement.prototype.getContext = (() => dummyCtx) as any;
  });

  MaterialLibrary.materials.telescopicRail = new THREE.MeshStandardMaterial({ color: 0xe2e8f0 });
  MaterialLibrary.materials.flexiblePanelSubstrate = new THREE.MeshStandardMaterial({ color: 0xffffff });
  MaterialLibrary.materials.weldedSteelMetalon = new THREE.MeshStandardMaterial({ color: 0x333b47 });
  MaterialLibrary.materials.aluminumProfile = new THREE.MeshStandardMaterial({ color: 0xd4d4d8 });
  MaterialLibrary.materials.solarPanel = new THREE.MeshStandardMaterial({ color: 0x1e293b });

  it('reflete todas as peças do rack (longarinas, travessas, trilhos de janela, perfis deslizantes e braquetes) em extractBarStats', () => {
    const scene = new THREE.Scene();
    const solarSystem = new SolarSystem(scene);
    solarSystem.stackLevels = 2;
    solarSystem.level1 = { panels: 2, slideDirection: 'longitudinal', orientation: 'longitudinal' };
    solarSystem.level2 = { panels: 2, slideDirection: 'fixed', orientation: 'longitudinal' };
    solarSystem.buildSystem();

    const stats = extractBarStats({ solarSystem });

    // 1. Todas as peças devem estar presentes (mais de 60 peças estruturais com otimizações)
    expect(stats.totalPieces).toBeGreaterThanOrEqual(60);
    expect(stats.totalMeters).toBeGreaterThan(40);

    // 2. Trilhos de Janela em Alumínio devem estar refletidos
    const windowRails = stats.cutGroups.find(g => g.label.includes('Trilho de Janela'));
    expect(windowRails).toBeDefined();
    expect(windowRails!.qty).toBe(4); // 2 para gaveta dianteira, 2 para traseira
    expect(windowRails!.lengthMm).toBeGreaterThan(1100);

    // 3. Perfis Deslizantes da Bandeja sobre Trilho de Janela devem estar refletidos
    const runners = stats.cutGroups.find(g => g.label.includes('Perfil Alumínio Deslizante'));
    expect(runners).toBeDefined();
    expect(runners!.qty).toBe(4);

    // 4. Braquetes de Acoplamento do Trilho de Janela devem estar refletidos (Braquetes de Ancoragem removidos)
    const railBrackets = stats.cutGroups.find(g => g.label.includes('Braquete de Ancoragem'));
    expect(railBrackets).toBeUndefined();

    const trayBrackets = stats.cutGroups.find(g => g.label.includes('Braquete de Acoplamento'));
    expect(trayBrackets).toBeDefined();
    expect(trayBrackets!.qty).toBeGreaterThanOrEqual(8);

    // 5. Roldanas de Nylon com Rolamento Inox e Batentes de Fim de Curso no rackHardware
    expect(stats.rackHardware).toBeDefined();
    const rollersHw = stats.rackHardware.find(h => h.name.includes('Roldanas de Nylon'));
    expect(rollersHw).toBeDefined();
    expect(rollersHw!.qty).toBe(12); // 6 por gaveta (4 na traseira anti-tombamento + 2 na dianteira)

    const stoppersHw = stats.rackHardware.find(h => h.name.includes('Batentes de Fim de Curso'));
    expect(stoppersHw).toBeDefined();
    expect(stoppersHw!.qty).toBe(8); // 2 batentes por trilho de janela
  });

  it('reflete todas as peças metálicas do rack no 3D BarsLineupCollector', () => {
    const scene = new THREE.Scene();
    const solarSystem = new SolarSystem(scene);
    solarSystem.stackLevels = 2;
    solarSystem.level1 = { panels: 2, slideDirection: 'longitudinal', orientation: 'longitudinal' };
    solarSystem.level2 = { panels: 2, slideDirection: 'fixed', orientation: 'longitudinal' };
    solarSystem.buildSystem();

    const lineup = BarsLineupCollector.collect(solarSystem, { group: new THREE.Group() });

    expect(lineup.metalItems.length).toBeGreaterThanOrEqual(60);

    // Deve conter linhas para tubos 40x40, 30x30, trilhos de janela e braquetes
    const windowRailRow = lineup.sortedMetalRows.find(r => r.profileSpec?.includes('Canal de Janela') || r.title.includes('CANAL DE JANELA'));
    expect(windowRailRow).toBeDefined();
    expect(windowRailRow!.items.length).toBe(4);

    const runnerRow = lineup.sortedMetalRows.find(r => r.profileSpec?.includes('Encaixe de Roldana') || r.title.includes('ENCAIXE DE ROLDANA'));
    expect(runnerRow).toBeDefined();
    expect(runnerRow!.items.length).toBe(4);
  });

  it('em nível único fixo (stackLevels = 1, fixed), usa apenas a estrutura inferior 40x40 com longarinas sem bandeja 30x30 sobreposta', () => {
    const scene = new THREE.Scene();
    const solarSystem = new SolarSystem(scene);
    solarSystem.stackLevels = 1;
    solarSystem.level1 = { panels: 4, slideDirection: 'fixed', orientation: 'longitudinal' };
    solarSystem.buildSystem();

    const stats = extractBarStats({ solarSystem });
    const trayPerimeterBars = stats.cutGroups.filter(
      (g) =>
        g.label.includes('Longarina da Bandeja') ||
        g.label.includes('Travessa Frontal da Bandeja') ||
        g.label.includes('Travessa Traseira da Bandeja')
    );
    expect(trayPerimeterBars.length).toBe(0);

    const supportLongarinas = stats.cutGroups.filter((g) => g.label.includes('Apoio das Placas'));
    expect(supportLongarinas.length).toBeGreaterThanOrEqual(1);
    const totalSupportQty = supportLongarinas.reduce((sum, g) => sum + g.qty, 0);
    expect(totalSupportQty).toBeGreaterThanOrEqual(1);

    // Topo das placas solares fica exatamente nivelado com o topo da estrutura 40x40 (sem ficar acima)
    solarSystem.group.updateMatrixWorld(true);
    const rackBox = new THREE.Box3();
    solarSystem.fixedFrameGroup.traverse((obj: any) => {
      if (obj.isMesh && obj.userData?.barLabel?.includes('Longarina Lateral do Rack Base')) {
        rackBox.expandByObject(obj);
      }
    });
    const panelTops: number[] = [];
    solarSystem.slidingLayerGroup1.traverse((obj: any) => {
      if (obj.userData?.isElectricalRoot && obj.userData?.isPanel) {
        const halfH = ((obj.userData.hasAluminumFrame ? obj.userData.frameProfileMm : 3) || 3) / 2000;
        const worldPos = new THREE.Vector3();
        obj.getWorldPosition(worldPos);
        panelTops.push(worldPos.y + halfH);
      }
    });
    expect(panelTops.length).toBe(4);
    panelTops.forEach((topY) => {
      expect(topY).toBeCloseTo(rackBox.max.y, 3);
    });

    // Também com painéis rígidos de moldura 30mm: topo fica nivelado no mesmo nível da estrutura 40x40
    solarSystem.PANEL_SPECS = {
      ...solarSystem.PANEL_SPECS,
      width: 0.67,
      length: 1.12,
      thickness: 0.03,
      hasAluminumFrame: true,
      frameProfileMm: 30,
    } as any;
    solarSystem.buildSystem();
    solarSystem.group.updateMatrixWorld(true);

    const rigidRackBox = new THREE.Box3();
    solarSystem.fixedFrameGroup.traverse((obj: any) => {
      if (obj.isMesh && obj.userData?.barLabel?.includes('Longarina Lateral do Rack Base')) {
        rigidRackBox.expandByObject(obj);
      }
    });
    const rigidPanelTops: number[] = [];
    solarSystem.slidingLayerGroup1.traverse((obj: any) => {
      if (obj.userData?.isElectricalRoot && obj.userData?.isPanel) {
        const halfH = (obj.userData.frameProfileMm || 30) / 2000;
        const worldPos = new THREE.Vector3();
        obj.getWorldPosition(worldPos);
        rigidPanelTops.push(worldPos.y + halfH);
      }
    });
    expect(rigidPanelTops.length).toBe(4);
    rigidPanelTops.forEach((topY) => {
      expect(topY).toBeCloseTo(rigidRackBox.max.y, 3);
    });
  });
});
