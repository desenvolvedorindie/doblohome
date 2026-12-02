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

  it('constrói corrediças telescópicas Heavy Duty com 3 estágios, esferas inox e trava lock-in/lock-out', () => {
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
      0.40, // baseTopY
      0.90, // travelDistance
      false, // hasSubLevels
      2.00, // rackLength
      0.40, // rackBaseTopY
      'heavy_duty'
    );

    // 1. Calhas fixas Heavy Duty no rack base
    const fixedGuides: THREE.Object3D[] = [];
    fixedGroup.traverse((obj: any) => {
      if (obj.userData?.isHeavyDutySlide && obj.userData?.isRailGuide) fixedGuides.push(obj);
    });
    expect(fixedGuides.length).toBe(2);
    expect(fixedGuides[0].userData.barLabel).toContain('Corrediça Telescópica Heavy Duty - Calha Fixa');

    // 2. Estágio intermediário e gaiola de esferas
    const interBeams: THREE.Object3D[] = [];
    interGroup.traverse((obj: any) => {
      if (obj.userData?.isHeavyDutySlide && obj.userData?.isRailIntermediate) interBeams.push(obj);
    });
    expect(interBeams.length).toBe(2);

    const ballBearings: THREE.Object3D[] = [];
    interGroup.traverse((obj: any) => {
      if (obj.userData?.isHeavyDutyBallBearing) ballBearings.push(obj);
    });
    expect(ballBearings.length).toBe(2);

    // 3. Trilho móvel e trava de segurança na bandeja móvel
    const runners: THREE.Object3D[] = [];
    const locks: THREE.Object3D[] = [];
    movingGroup.traverse((obj: any) => {
      if (obj.userData?.isHeavyDutySlide && obj.userData?.isRailRunner) runners.push(obj);
      if (obj.userData?.isHeavyDutyLock) locks.push(obj);
    });
    expect(runners.length).toBe(2);
    expect(locks.length).toBe(2);
  });

  it('constrói sistema de 3 parafusos guia correndo entre 2 barras finas paralelas (longitudinal)', () => {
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
      0.40,       // baseTopY
      0.90,       // travelDistance
      false,      // hasSubLevels
      2.00,       // rackLength
      0.40,       // rackBaseTopY
      'three_bolts'
    );

    // 1. Os tubos retangulares de alumínio com fenda usinada de ponta a ponta (1 por lado = 2 tubos no rack base)
    const guideTubes: THREE.Object3D[] = [];
    fixedGroup.traverse((obj: any) => {
      if (obj.userData?.isThinGuideBar || obj.userData?.isSlottedGuideTube) guideTubes.push(obj);
    });
    expect(guideTubes.length).toBe(2); // 1 esquerda + 1 direita
    expect(guideTubes[0].userData.barLabel).toContain('Tubo Retangular Guia');
    expect(guideTubes[0].userData.profileSpec).toContain('Tubo Retangular Alumínio 30×20×2mm');

    // 2. Os 3 parafusos guia por lado (total 6 parafusos guia na bandeja móvel)
    const guideBolts: THREE.Object3D[] = [];
    movingGroup.traverse((obj: any) => {
      if (obj.userData?.isThreeBoltsSlide && obj.userData?.isHardware) guideBolts.push(obj);
    });
    expect(guideBolts.length).toBe(6);

    // Agrupa parafusos do lado esquerdo (X < 0) e verifica ordenação em Z
    const leftBolts = guideBolts.filter((b) => b.position.x < 0).sort((a, b) => a.position.z - b.position.z);
    expect(leftBolts.length).toBe(3);

    // Com dirSign = +1:
    // 2 parafusos na ponta final da longarina estendida (anti-tombamento) em Z menor
    // 1 parafuso no começo (fixação fechado) em Z maior
    const tailExtension = 0.22;
    const [b1, b2, bFront] = leftBolts;
    expect(b1.position.z).toBeCloseTo(zCenter - dirSign * (trayLength / 2 + tailExtension - 0.04), 3);
    expect(b2.position.z).toBeCloseTo(zCenter - dirSign * (trayLength / 2 + tailExtension - 0.10), 3);
    expect(bFront.position.z).toBeCloseTo(zCenter + dirSign * (trayLength / 2 - 0.05), 3);

    // Distância de braço anti-tombamento entre os 2 parafusos juntos (mais juntos para ficarem recuados)
    const torqueArm = Math.abs(b2.position.z - b1.position.z);
    expect(torqueArm).toBeCloseTo(0.06, 2);

    // Verifica que há batentes e travas entre os intervalos
    const stoppers: THREE.Object3D[] = [];
    fixedGroup.traverse((obj: any) => {
      if (obj.userData?.isRailStopper) stoppers.push(obj);
    });
    expect(stoppers.length).toBeGreaterThanOrEqual(4);

    // 3. Garante que NÃO há perfis ou estruturas pesadas acompanhando a placa móvel
    const runners: THREE.Object3D[] = [];
    movingGroup.traverse((obj: any) => {
      if (obj.userData?.isRailRunner) runners.push(obj);
    });
    expect(runners.length).toBe(0);

    // 4. Os tubos retangulares da gaveta dianteira (dirSign = +1) ocupam apenas a metade dianteira até o pilar dianteiro, sem ir de um canto a outro
    const tubeBox = new THREE.Box3().setFromObject(guideTubes[0]);
    const zPillarRear = zCenter - (2.00 / 2);
    const zPillarFront = zCenter + (2.00 / 2);
    expect(tubeBox.max.z).toBeCloseTo(zPillarFront, 2);
    expect(tubeBox.max.z).toBeLessThanOrEqual(zPillarFront + 0.01);
    // Não se estende de um canto a outro até o pilar traseiro (fica contido na metade dianteira)
    expect(tubeBox.min.z).toBeGreaterThan(zPillarRear + 0.10);
  });

  it('constrói guias laterais com sistema de 3 parafusos e barras finas paralelas', () => {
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
      0.40, // baseTopY
      0.80, // travelDistance
      false,
      1.20,
      0.40,
      'three_bolts'
    );

    const guideTubes: THREE.Object3D[] = [];
    fixedGroup.traverse((obj: any) => {
      if (obj.userData?.isThinGuideBar || obj.userData?.isSlottedGuideTube) guideTubes.push(obj);
    });
    expect(guideTubes.length).toBe(2);

    const guideBolts: THREE.Object3D[] = [];
    movingGroup.traverse((obj: any) => {
      if (obj.userData?.isThreeBoltsSlide && obj.userData?.isHardware) guideBolts.push(obj);
    });
    expect(guideBolts.length).toBe(6);

    const runners: THREE.Object3D[] = [];
    movingGroup.traverse((obj: any) => {
      if (obj.userData?.isRailRunner) runners.push(obj);
    });
    expect(runners.length).toBe(0);
  });

  it('calcula o peso e especificação corretos para o sistema de 3 parafusos guia', () => {
    const weightResult = calculateWeightBalance({
      panelCount: 4,
      stackLevels: 2,
      structureMaterial: 'aluminum',
      aluminumProfileType: '2020',
      slideRailType: 'three_bolts',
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
    expect(slidingItem!.name).toContain('3 Parafusos Guia');
    expect(slidingItem!.icon).toBe('🔩');
    expect(slidingItem!.specification).toContain('tubo retangular');
  });

  it('recalcula parafuso da corrediça para M8 × 25 mm eliminando transpasse e inclui especificação na BOM', () => {
    const mats = {
      telescopicRail: new THREE.MeshStandardMaterial({ color: 0xcccccc }),
      flexiblePanelSubstrate: new THREE.MeshStandardMaterial({ color: 0xffffff })
    };

    const boltGroup = TelescopicRailsBuilder.createGuideBolt(mats, 'x', 1);

    // 1. Verifica especificação e dimensões do parafuso guia recalculado (M8 × 25 mm)
    expect(boltGroup.userData.barLabel).toContain('M8 × 25 mm');
    expect(boltGroup.userData.profileSpec).toContain('M8 × 25 mm');
    expect(boltGroup.userData.profileSpec).toContain('DIN 6921');
    expect(boltGroup.userData.profileSpec).toContain('Porca Parlock M8 DIN 985');

    // 2. Verifica a geometria do eixo (haste cilíndrica de 25 mm)
    const shaft = boltGroup.children[0] as THREE.Mesh;
    const cylGeo = shaft.geometry as THREE.CylinderGeometry;
    expect(cylGeo.parameters.height).toBeCloseTo(0.025, 3);
    expect(cylGeo.parameters.radiusTop).toBeCloseTo(0.004, 3); // M8 = raio 4mm

    // 3. Verifica que a extensão total em X não ultrapassa o limite da porca Parlock (elimina transpasse)
    const box = new THREE.Box3().setFromObject(boltGroup);
    const totalSpanX = box.max.x - box.min.x;
    expect(totalSpanX).toBeLessThanOrEqual(0.030); // ~28mm total incluído cabeça, arruelas e porca
  });
});
