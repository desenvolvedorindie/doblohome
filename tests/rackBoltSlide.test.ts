import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { TelescopicRailsBuilder } from '../src/three/TelescopicRails';
import { MaterialLibrary } from '../src/three/Materials';
import { calculateWeightBalance } from '../src/utils/weightCalculator';

describe('Sistema Deslizante do Rack por Trilhos de Janela de Correr e Roldanas de Nylon', () => {
  MaterialLibrary.materials.telescopicRail = new THREE.MeshStandardMaterial({ color: 0xe2e8f0 });
  MaterialLibrary.materials.flexiblePanelSubstrate = new THREE.MeshStandardMaterial({ color: 0xffffff });

  it('constrói trilhos de janela longitudinais com perfis de esquadria e roldanas de nylon blindadas', () => {
    const fixedGroup = new THREE.Group();
    const interGroup = new THREE.Group();
    const movingGroup = new THREE.Group();

    TelescopicRailsBuilder.addLongitudinalRails(
      fixedGroup,
      interGroup,
      movingGroup,
      1.10, // width
      1.20, // length
      0,    // xCenter
      0.45, // yLevel
      0.10, // zCenter
      1,    // directionSign
      0.40  // baseTopY
    );

    // 1. Verifica trilhos de janela de alumínio fixos no rack base
    const fixedBars: THREE.Mesh[] = [];
    fixedGroup.traverse((obj: any) => {
      if (obj.userData?.isRailGuide || obj.userData?.isWindowRail) fixedBars.push(obj);
    });
    expect(fixedBars.length).toBeGreaterThanOrEqual(2);
    const fixedGuide = fixedBars.find((b) => b.userData?.isRailGuide);
    expect(fixedGuide).toBeDefined();
    expect(fixedGuide!.userData.barLabel).toContain('Trilho de Janela de Correr em Alumínio');
    expect(fixedGuide!.userData.profileSpec).toContain('Perfil Alumínio Guia 20x20 c/ Canal de Janela');

    // 2. Verifica perfis de alumínio deslizantes na bandeja móvel
    const movingBars: THREE.Mesh[] = [];
    movingGroup.traverse((obj: any) => {
      if (obj.isMesh && obj.userData?.isBar) movingBars.push(obj);
    });
    expect(movingBars.length).toBeGreaterThanOrEqual(2);
    const movingRunner = movingBars.find((b) => b.userData?.isRailRunner);
    expect(movingRunner).toBeDefined();
    expect(movingRunner!.userData.barLabel).toContain('Perfil Alumínio Deslizante da Bandeja sobre Trilho de Janela');

    // 3. Verifica roldanas de nylon com rolamento inox blindado
    const rollers: THREE.Object3D[] = [];
    movingGroup.traverse((obj: any) => {
      if (obj.userData?.isWindowRoller || obj.userData?.isBoltGuide) rollers.push(obj);
    });
    expect(rollers.length).toBeGreaterThanOrEqual(4);
    expect(rollers[0].userData.barLabel).toContain('Roldana de Nylon com Rolamento Inox p/ Trilho de Janela');

    // 4. Garante que não há braços pesados de corrediça telescópica de gaveta no interGroup
    expect(interGroup.children.length).toBe(0);
  });

  it('constrói guias laterais com trilhos de janela transversais e roldanas', () => {
    const fixedGroup = new THREE.Group();
    const interGroup = new THREE.Group();
    const movingGroup = new THREE.Group();

    TelescopicRailsBuilder.addLateralRails(
      fixedGroup,
      interGroup,
      movingGroup,
      1.10, // width
      1.20, // length
      0,    // xCenter
      0.45, // yLevel
      0.10, // zCenter
      1,    // directionSign
      0.40  // baseTopY
    );

    const fixedBars: THREE.Mesh[] = [];
    fixedGroup.traverse((obj: any) => {
      if (obj.userData?.isRailGuide || obj.userData?.isWindowRail) fixedBars.push(obj);
    });
    const fixedGuide = fixedBars.find((b) => b.userData?.isRailGuide);
    expect(fixedGuide).toBeDefined();
    expect(fixedGuide!.userData.barLabel).toContain('Trilho de Janela Transversal');

    const rollers: THREE.Object3D[] = [];
    movingGroup.traverse((obj: any) => {
      if (obj.userData?.isWindowRoller || obj.userData?.isBoltGuide) rollers.push(obj);
    });
    expect(rollers.length).toBeGreaterThanOrEqual(4);
  });

  it('calcula peso do sistema deslizante de forma otimizada com trilhos de janela e roldanas de nylon', () => {
    const weightResult = calculateWeightBalance({
      panelCount: 4,
      stackLevels: 2,
      structureMaterial: 'aluminum',
      aluminumProfileType: '2020',
      activePanelPreset: {
        id: 'p100',
        name: 'Painel 100W',
        powerWatts: 100,
        lengthMm: 1050,
        widthMm: 540,
        thicknessMm: 2.5,
        weightKg: 1.8,
        voc: 21.6,
        isc: 5.8,
        vmp: 18.0,
        imp: 5.5,
        priceBrl: 450,
        efficiencyPct: 19.5,
      },
      b2bPreset: {
        id: 'b2b_30',
        name: 'B2B 30A',
        ratedCurrentA: 30,
        priceBrl: 1200,
        maxEfficiencyPct: 92,
        weightKg: 1.8,
        chargePhases: 3,
        compatibleBatteries: ['lifepo4'],
        hasSmartAlternatorSupport: true,
      },
      activeBatteryPreset: {
        id: 'bat_100',
        name: 'LiFePO4 100Ah',
        type: 'lifepo4',
        capacityAh: 100,
        voltageNominal: 12.8,
        priceBrl: 2200,
        weightKg: 10.5,
        bmsAmps: 100,
        dimensions: { lengthMm: 330, widthMm: 172, heightMm: 215 },
        maxContinuousCurrentAmps: 100,
        efficiencyPct: 95,
        peakPowerWatts: 1280,
      },
      internalBoxes: [],
      installedAccessories: [],
      cargoBox: { enabled: false, isTelescopic: false, length: 1600 } as any,
      awning: { enabled: false } as any,
      waterTank: { enabled: false } as any,
      internalGrid: { widthMm: 1200, lengthMm: 1500, colsX: 3, rowsZ: 4, hasFloor: true } as any,
    });

    const slidingItem = weightResult.items.find((it) => it.id === 'sliding_trays_slides');
    expect(slidingItem).toBeDefined();
    expect(slidingItem!.name).toContain('Trilhos de Janela de Correr');
    expect(slidingItem!.specification).toContain('sem corrediças metálicas');
    expect(slidingItem!.totalWeightKg).toBeLessThan(10);
  });

  it('garante trilho de janela estendido e configuração anti-tombamento (2 roldanas na traseira e 1 na dianteira)', () => {
    const fixedGroup = new THREE.Group();
    const interGroup = new THREE.Group();
    const movingGroup = new THREE.Group();

    const trayLength = 1.20;
    const zCenter = 0.50;
    const dirSign = +1;

    TelescopicRailsBuilder.addLongitudinalRails(
      fixedGroup,
      interGroup,
      movingGroup,
      0.90,       // width
      trayLength, // length
      0,          // xCenter
      0.45,       // yLevel
      zCenter,    // zCenter
      dirSign,    // directionSign
      0.40        // baseTopY
    );

    // 1. O trilho fixo deve ser estendido além do comprimento nominal da gaveta para cobrir o curso das roldanas
    const fixedBars: THREE.Object3D[] = [];
    fixedGroup.traverse((obj: any) => {
      if (obj.userData?.isRailGuide || obj.userData?.isWindowRail) fixedBars.push(obj);
    });
    expect(fixedBars.length).toBe(2); // L e R
    expect(fixedBars[0].userData.barLength).toBeGreaterThan(trayLength);

    // 2. As roldanas de janela devem ser exatamente 6 (3 por lado): 2 na extremidade traseira e 1 na extremidade dianteira
    const rollers: THREE.Object3D[] = [];
    movingGroup.traverse((obj: any) => {
      if (obj.userData?.isWindowRoller || obj.userData?.isBoltGuide) rollers.push(obj);
    });
    expect(rollers.length).toBe(6);

    // Agrupa por lado (X positivo e X negativo)
    const leftRollers = rollers.filter((b) => b.position.x < 0).sort((a, b) => a.position.z - b.position.z);
    expect(leftRollers.length).toBe(3);

    // Com dirSign = +1 (frente):
    // As 2 roldanas traseiras estão em Z menor (extremidade de engaste, oposta ao sentido de abertura)
    // A 1 roldana dianteira está em Z maior (extremidade de fim de curso)
    const [t1, t2, f1] = leftRollers;
    expect(t1.position.z).toBeCloseTo(zCenter - dirSign * (trayLength / 2 - 0.05), 3);
    expect(t2.position.z).toBeCloseTo(zCenter - dirSign * (trayLength / 2 - 0.18), 3);
    expect(f1.position.z).toBeCloseTo(zCenter + dirSign * (trayLength / 2 - 0.05), 3);

    // Distância de engaste (braço de alavanca anti-tombamento) entre as 2 roldanas traseiras deve ser ~13cm
    const torqueArm = Math.abs(t2.position.z - t1.position.z);
    expect(torqueArm).toBeCloseTo(0.13, 2);
  });
});
