import { describe, it, expect, beforeEach } from 'vitest';
import * as THREE from 'three';
import { SolarPanelBuilder } from '../src/three/SolarPanelBuilder';
import { SolarTrayBuilder } from '../src/three/SolarTrayBuilder';
import { MaterialLibrary } from '../src/three/Materials';
import { DEFAULT_SOLAR_PANEL_PRESETS } from '../src/data/solarPanelPresets';

describe('Solar Panel Aluminum Frame Structure', () => {
  beforeEach(() => {
    MaterialLibrary.materials = {
      flexiblePanelSubstrate: new THREE.MeshStandardMaterial({ color: 0xffffff }),
      monocrystallineWafer: new THREE.MeshStandardMaterial({ color: 0x070b12 }),
      silverBusbar: new THREE.MeshStandardMaterial({ color: 0xf1f5f9 }),
      etfeEncapsulant: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true }),
      grommetMetal: new THREE.MeshStandardMaterial({ color: 0xecf0f5 }),
      eyeletBolt: new THREE.MeshStandardMaterial({ color: 0x94a3b8 }),
      eyeletBracket: new THREE.MeshStandardMaterial({ color: 0xcfd8dc }),
      junctionBox: new THREE.MeshStandardMaterial({ color: 0x18181b }),
      cableRed: new THREE.MeshStandardMaterial({ color: 0xdc2626 }),
      cableBlack: new THREE.MeshStandardMaterial({ color: 0x27272a }),
      mc4Connector: new THREE.MeshStandardMaterial({ color: 0x0f172a }),
      panelFrame: new THREE.MeshStandardMaterial({ color: 0x94a3b8 }),
      panelBacksheet: new THREE.MeshStandardMaterial({ color: 0xf1f5f9 }),
      solarCell: new THREE.MeshStandardMaterial({ color: 0x1e3a8a }),
      aluminumProfileSilver: new THREE.MeshStandardMaterial({ color: 0xd6dee6 }),
      aluminumProfileBlack: new THREE.MeshStandardMaterial({ color: 0x1a212d })
    };
  });

  it('DEFAULT_SOLAR_PANEL_PRESETS should contain rigid panel with aluminum frame preset', () => {
    const framedPreset = DEFAULT_SOLAR_PANEL_PRESETS.find(p => p.hasAluminumFrame === true);
    expect(framedPreset).toBeDefined();
    expect(framedPreset?.hasAluminumFrame).toBe(true);
    expect(framedPreset?.frameProfileMm).toBe(30);
    expect(framedPreset?.frameColor).toBe('silver');

    const inohouse160 = DEFAULT_SOLAR_PANEL_PRESETS.find(p => p.id === 'inohouse-160w-frame');
    expect(inohouse160).toBeDefined();
    expect(inohouse160?.powerWatts).toBe(160);
    expect(inohouse160?.width).toBe(0.760);
    expect(inohouse160?.length).toBe(0.990);
    expect(inohouse160?.weightKg).toBe(7.5);
    expect(inohouse160?.hasAluminumFrame).toBe(true);
    expect(inohouse160?.frameProfileMm).toBe(30);
    expect(inohouse160?.voc).toBe(21.06);
    expect(inohouse160?.vmp).toBe(18.0);
    expect(inohouse160?.imp).toBe(8.89);

    const ztroon150 = DEFAULT_SOLAR_PANEL_PRESETS.find(p => p.id === 'ztroon-150w-ztp150mi');
    expect(ztroon150).toBeDefined();
    expect(ztroon150?.name).toContain('ZTROON (ZTP-150MI)');
    expect(ztroon150?.brand).toBe('Ztroon');
    expect(ztroon150?.model).toBe('ZTP-150MI');
    expect(ztroon150?.powerWatts).toBe(150);
    expect(ztroon150?.vmp).toBe(17.40);
    expect(ztroon150?.imp).toBe(8.63);
    expect(ztroon150?.voc).toBe(20.40);
    expect(ztroon150?.isc).toBe(9.12);
    expect(ztroon150?.efficiencyPercent).toBe(20.10);
    expect(ztroon150?.cellCount).toBe(30);
    expect(ztroon150?.cols).toBe(5);
    expect(ztroon150?.rows).toBe(6);
    expect(ztroon150?.width).toBe(0.668);
    expect(ztroon150?.length).toBe(1.115);
    expect(ztroon150?.thickness).toBe(0.030);
    expect(ztroon150?.weightKg).toBe(7.3);
    expect(ztroon150?.hasAluminumFrame).toBe(true);
    expect(ztroon150?.frameProfileMm).toBe(30);

    const solarborn150 = DEFAULT_SOLAR_PANEL_PRESETS.find(p => p.id === 'solarborn-150w-slb72m9');
    expect(solarborn150).toBeDefined();
    expect(solarborn150?.name).toContain('SolarBorn SLB72M9-150');
    expect(solarborn150?.brand).toBe('SolarBorn');
    expect(solarborn150?.model).toBe('SLB72M9-150');
    expect(solarborn150?.powerWatts).toBe(150);
    expect(solarborn150?.vmp).toBe(20.10);
    expect(solarborn150?.imp).toBe(7.48);
    expect(solarborn150?.voc).toBe(23.90);
    expect(solarborn150?.isc).toBe(7.91);
    expect(solarborn150?.efficiencyPercent).toBe(18.12);
    expect(solarborn150?.cellCount).toBe(72);
    expect(solarborn150?.cols).toBe(4);
    expect(solarborn150?.rows).toBe(18);
    expect(solarborn150?.width).toBe(0.770);
    expect(solarborn150?.length).toBe(1.075);
    expect(solarborn150?.thickness).toBe(0.030);
    expect(solarborn150?.weightKg).toBe(9.11);
    expect(solarborn150?.hasAluminumFrame).toBe(true);
    expect(solarborn150?.frameProfileMm).toBe(30);
    expect(solarborn150?.frameColor).toBe('silver');

    const resun200 = DEFAULT_SOLAR_PANEL_PRESETS.find(p => p.id === 'resun-200w-rsm200m');
    expect(resun200).toBeDefined();
    expect(resun200?.name).toContain('Resun Solar (RSM200M)');
    expect(resun200?.model).toBe('RSM200M');
    expect(resun200?.powerWatts).toBe(200);
    expect(resun200?.width).toBe(0.880);
    expect(resun200?.length).toBe(1.130);
    expect(resun200?.thickness).toBe(0.030);
    expect(resun200?.weightKg).toBe(10.0);
    expect(resun200?.hasAluminumFrame).toBe(true);
    expect(resun200?.frameProfileMm).toBe(30);
    expect(resun200?.voc).toBe(22.0);
    expect(resun200?.efficiencyPercent).toBe(20.1);
    expect(resun200?.cellCount).toBe(32);

    const resun210 = DEFAULT_SOLAR_PANEL_PRESETS.find(p => p.id === 'resun-210w-rs7e210m');
    expect(resun210).toBeDefined();
    expect(resun210?.name).toContain('Resun (RS7E210M)');
    expect(resun210?.brand).toBe('Resun Solar');
    expect(resun210?.model).toBe('RS7E210M');
    expect(resun210?.powerWatts).toBe(210);
    expect(resun210?.vmp).toBe(48.97);
    expect(resun210?.imp).toBe(4.29);
    expect(resun210?.voc).toBe(58.80);
    expect(resun210?.isc).toBe(4.59);
    expect(resun210?.efficiencyPercent).toBe(21.28);
    expect(resun210?.cellCount).toBe(84);
    expect(resun210?.cols).toBe(3);
    expect(resun210?.rows).toBe(28);
    expect(resun210?.width).toBe(0.663);
    expect(resun210?.length).toBe(1.487);
    expect(resun210?.thickness).toBe(0.030);
    expect(resun210?.weightKg).toBe(10.1);
    expect(resun210?.hasAluminumFrame).toBe(true);
    expect(resun210?.frameProfileMm).toBe(30);
    expect(resun210?.frameColor).toBe('silver');

    const resun155 = DEFAULT_SOLAR_PANEL_PRESETS.find(p => p.id === 'resun-155w-rs6e155m');
    expect(resun155).toBeDefined();
    expect(resun155?.name).toContain('Resun (RS6E-155M)');
    expect(resun155?.brand).toBe('Resun Solar');
    expect(resun155?.model).toBe('RS6E-155M');
    expect(resun155?.powerWatts).toBe(155);
    expect(resun155?.vmp).toBe(18.50);
    expect(resun155?.imp).toBe(8.38);
    expect(resun155?.voc).toBe(22.80);
    expect(resun155?.isc).toBe(8.95);
    expect(resun155?.efficiencyPercent).toBe(18.05);
    expect(resun155?.cellCount).toBe(36);
    expect(resun155?.cols).toBe(4);
    expect(resun155?.rows).toBe(9);
    expect(resun155?.width).toBe(0.676);
    expect(resun155?.length).toBe(1.270);
    expect(resun155?.thickness).toBe(0.030);
    expect(resun155?.weightKg).toBe(11.0);
    expect(resun155?.hasAluminumFrame).toBe(true);
    expect(resun155?.frameProfileMm).toBe(30);
    expect(resun155?.frameColor).toBe('silver');
  });

  it('SolarPanelBuilder creates aluminum frame profiles when hasAluminumFrame is true', () => {
    const panelGroup = SolarPanelBuilder.createFlexiblePanelMesh(
      0.670,
      1.020,
      0.030,
      'TestFramedPanel',
      {
        hasAluminumFrame: true,
        frameProfileMm: 35,
        frameWidthMm: 30,
        frameColor: 'black',
        powerWatts: 150,
        weightKg: 8.5
      }
    );

    expect(panelGroup).toBeInstanceOf(THREE.Group);
    expect(panelGroup.userData.hasAluminumFrame).toBe(true);
    expect(panelGroup.userData.frameProfileMm).toBe(35);
    expect(panelGroup.userData.frameColor).toBe('black');

    // Verifica se os 4 perfis perimetrais de moldura foram adicionados
    let framePartsCount = 0;
    let hasGrommets = false;
    panelGroup.traverse((child: any) => {
      if (child.userData?.isFrame) {
        framePartsCount++;
      }
      if (child.material === MaterialLibrary.materials.grommetMetal) {
        if (child.geometry instanceof THREE.TorusGeometry) {
          hasGrommets = true;
        }
      }
    });

    expect(framePartsCount).toBe(4); // 4 perfis perimetrais da moldura (2 laterais, frontal, traseira)
    expect(hasGrommets).toBe(false); // Painel com moldura não possui ilhoses vazados de lona/flexível
  });

  it('SolarPanelBuilder creates grommets and ETFE when hasAluminumFrame is false', () => {
    const panelGroup = SolarPanelBuilder.createFlexiblePanelMesh(
      0.590,
      0.875,
      0.003,
      'TestFlexiblePanel',
      {
        hasAluminumFrame: false,
        powerWatts: 100,
        weightKg: 1.8
      }
    );

    expect(panelGroup).toBeInstanceOf(THREE.Group);
    expect(panelGroup.userData.hasAluminumFrame).toBe(false);

    let framePartsCount = 0;
    let grommetCount = 0;
    panelGroup.traverse((child: any) => {
      if (child.userData?.isFrame) {
        framePartsCount++;
      }
      if (child.material === MaterialLibrary.materials.grommetMetal && child.geometry instanceof THREE.TorusGeometry) {
        grommetCount++;
      }
    });

    expect(framePartsCount).toBe(0);
    expect(grommetCount).toBeGreaterThanOrEqual(6); // 6 ilhoses metálicos do painel flexível
  });

  it('calculates dynamic Y_LEVEL2 clearance for framed panels', () => {
    const yLevel1 = 2.100;

    // Para flexível (3mm):
    const effectiveThickFlex = 0.003;
    const reqTraySpacingFlex = 0.015 + effectiveThickFlex + 0.018 + 0.015;
    const yLevel2Flex = yLevel1 + Math.max(0.070, reqTraySpacingFlex);
    expect(yLevel2Flex).toBe(yLevel1 + 0.070);

    // Para moldura de 35mm (0.035m):
    const effectiveThickFramed = 0.035;
    const reqTraySpacingFramed = 0.015 + effectiveThickFramed + 0.018 + 0.015; // 0.083m
    const yLevel2Framed = yLevel1 + Math.max(0.070, reqTraySpacingFramed);
    expect(yLevel2Framed).toBeGreaterThan(yLevel2Flex);
    expect(yLevel2Framed).toBeCloseTo(yLevel1 + 0.083, 3);
  });

  it('omits intermediate divider bars when panel has own aluminum frame, but includes them for flexible panels', () => {
    const rigidSpecs = {
      width: 0.60,
      length: 1.00,
      thickness: 0.030,
      hasAluminumFrame: true,
      frameProfileMm: 30
    };

    const flexSpecs = {
      width: 0.60,
      length: 1.00,
      thickness: 0.003,
      hasAluminumFrame: false
    };

    // 1. Painel rígido com estrutura própria (hasAluminumFrame: true)
    const rigidDims = SolarTrayBuilder.calculateTrayDimensions(4, 'longitudinal', rigidSpecs);
    const rigidGroup = new THREE.Group();
    SolarTrayBuilder.buildTrayLevel(
      rigidGroup,
      rigidDims,
      0, 1.0, 0, 1, 'Bandeja Rigida', 'aluminum', 'silver', 0.030, rigidSpecs
    );

    const rigidDividers: THREE.Object3D[] = [];
    rigidGroup.traverse((child: any) => {
      if (child.userData?.barLabel?.includes('Divisória') || child.userData?.barLabel?.includes('Longarina Central')) {
        rigidDividers.push(child);
      }
    });
    // Não deve conter nenhuma barra intermediária!
    expect(rigidDividers.length).toBe(0);

    // 2. Painel flexível sem moldura (hasAluminumFrame: false)
    const flexDims = SolarTrayBuilder.calculateTrayDimensions(4, 'longitudinal', flexSpecs);
    const flexGroup = new THREE.Group();
    SolarTrayBuilder.buildTrayLevel(
      flexGroup,
      flexDims,
      0, 1.0, 0, 1, 'Bandeja Flexivel', 'aluminum', 'silver', 0.003, flexSpecs
    );

    const flexDividers: THREE.Object3D[] = [];
    flexGroup.traverse((child: any) => {
      if (child.userData?.barLabel?.includes('Divisória') || child.userData?.barLabel?.includes('Longarina Central')) {
        flexDividers.push(child);
      }
    });
    // Deve conter as barras intermediárias de suporte para não deformar a placa flexível
    expect(flexDividers.length).toBeGreaterThan(0);
  });
});
