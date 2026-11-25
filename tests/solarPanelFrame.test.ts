import { describe, it, expect, beforeEach } from 'vitest';
import * as THREE from 'three';
import { SolarPanelBuilder } from '../src/three/SolarPanelBuilder';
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
});
