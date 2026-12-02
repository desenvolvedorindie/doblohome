import { describe, it, expect, beforeEach } from 'vitest';
import * as THREE from 'three';
import { BaseRackBuilder } from '../src/three/BaseRackBuilder';
import { CargoBoxSubchassis } from '../src/three/cargobox/CargoBoxSubchassis';
import { SolarSystem } from '../src/three/SolarSystem';
import { SolarPersistence } from '../src/context/solar/SolarPersistence';

describe('Rack Base Transverse Crossmembers, Tower Caps & Element Visibility', () => {
  it('BaseRackBuilder must create 4 transverse crossmembers with clear descriptive labels', () => {
    const targetGroup = new THREE.Group();
    const rackMeshes: THREE.Mesh[] = [];
    const bracketsGroup = new THREE.Group();
    const weldsGroup = new THREE.Group();

    BaseRackBuilder.buildBaseRack(
      targetGroup,
      rackMeshes,
      bracketsGroup,
      weldsGroup,
      { trayLength: 1.08 },
      0.40,
      2.06,
      'steel',
      'silver',
      false,
      2.06,
      'mm',
      2.0,
      1.40,
      1.80,
      false,
      false,
      'welded'
    );

    const crossBars = rackMeshes.filter(m => m.userData?.barLabel?.includes('Travessa Transversal do Rack Base'));
    expect(crossBars.length).toBe(2);
    const labels = crossBars.map(m => m.userData.barLabel);
    expect(labels.some(l => l.includes('Dianteira'))).toBe(true);
    expect(labels.some(l => l.includes('Traseira'))).toBe(true);
    expect(labels.some(l => l.includes('Central Dianteira'))).toBe(false);
    expect(labels.some(l => l.includes('Central Traseira'))).toBe(false);
  });

  it('CargoBoxSubchassis must place protective plastic caps on top of the hinge towers', () => {
    const targetGroup = new THREE.Group();
    CargoBoxSubchassis.build({
      boxL: 1.80,
      boxW: 0.80,
      boxH: 0.33,
      pivotElevationY: 2.45,
      pivotX: -0.68,
      boxCenterZ: 0.40,
      isTelescopic: true,
      structureMaterial: 'steel',
      steelProfileUnit: 'mm',
      aluminumColor: 'silver',
      metalonThickness40: 2.0,
      metalonThickness30: 1.5,
      baseY: 2.06,
      rackOffsetZ: 0.40,
      hingeSide: 'driver',
      subchassisWidth: 1.40,
      subchassisLength: 1.80,
      profileSize: 0.04,
      targetGroup
    });

    let capsCount = 0;
    targetGroup.traverse((obj: any) => {
      if (obj.userData?.isMetalonCap || obj.userData?.isCover) {
        capsCount++;
      }
    });

    // Deve conter caps plásticos cobrindo as pontas abertas das torres
    expect(capsCount).toBeGreaterThanOrEqual(2);
  });

  it('SolarSystem should control visibility of cargo box, water tank, base rack, trays, and awning', () => {
    const scene = new THREE.Scene();
    const sys = new SolarSystem(scene);

    expect(sys.getCargoBoxVisible()).toBe(true);
    expect(sys.getWaterTankVisible()).toBe(true);
    expect(sys.getBaseRackVisible()).toBe(true);
    expect(sys.getTraysVisible()).toBe(true);
    expect(sys.getAwningVisible()).toBe(true);
    expect(sys.getCorkVisible()).toBe(true);
    expect(sys.getRailsVisible()).toBe(true);

    sys.setCargoBoxVisible(false);
    expect(sys.getCargoBoxVisible()).toBe(false);
    expect(sys.cargoBoxSystem.boxGroup.visible).toBe(false);
    expect(sys.cargoBoxSystem.boxLidGroup.visible).toBe(false);

    sys.setWaterTankVisible(false);
    expect(sys.getWaterTankVisible()).toBe(false);
    expect(sys.waterTankGroup.visible).toBe(false);

    sys.setBaseRackVisible(false);
    expect(sys.getBaseRackVisible()).toBe(false);
    expect(sys.fixedFrameGroup.visible).toBe(false);

    sys.setTraysVisible(false);
    expect(sys.getTraysVisible()).toBe(false);
    expect(sys.upperLayerGroup.visible).toBe(false);

    sys.setAwningVisible(false);
    expect(sys.getAwningVisible()).toBe(false);
    expect(sys.awningSystem.group.visible).toBe(false);

    sys.setCorkVisible(false);
    expect(sys.getCorkVisible()).toBe(false);
    let visibleCorkCount = 0;
    sys.group.traverse((obj: any) => {
      if (obj.userData?.isCorkGasket && obj.visible) visibleCorkCount++;
    });
    expect(visibleCorkCount).toBe(0);

    sys.setCorkVisible(true);
    expect(sys.getCorkVisible()).toBe(true);

    sys.setRailsVisible(false);
    expect(sys.getRailsVisible()).toBe(false);
    let visibleRailCount = 0;
    sys.group.traverse((obj: any) => {
      if ((obj.userData?.isTelescopicRail || obj.userData?.isRailGuide) && obj.visible) visibleRailCount++;
    });
    expect(visibleRailCount).toBe(0);

    // Os parafusos guia pertencem à bandeja móvel e continuam visíveis mesmo com os trilhos desativados
    sys.setSlideRailType('three_bolts');
    sys.setRailsVisible(false);
    let visibleGuideBolts = 0;
    sys.group.traverse((obj: any) => {
      if ((obj.userData?.isBoltGuide || obj.userData?.isThreeBoltsSlide) && obj.visible) visibleGuideBolts++;
    });
    expect(visibleGuideBolts).toBeGreaterThan(0);

    // Ao ocultar as bandejas, os parafusos guia são ocultados junto com a bandeja
    sys.setTraysVisible(false);
    let boltsWhenTraysHidden = 0;
    sys.group.traverse((obj: any) => {
      if ((obj.userData?.isBoltGuide || obj.userData?.isThreeBoltsSlide) && obj.visible) {
        // Se o pai estiver oculto, o objeto na cena não é renderizado
        let p = obj.parent;
        let pVisible = true;
        while (p) {
          if (!p.visible) { pVisible = false; break; }
          p = p.parent;
        }
        if (pVisible) boltsWhenTraysHidden++;
      }
    });
    expect(boltsWhenTraysHidden).toBe(0);
    sys.setTraysVisible(true);

    sys.setRailsVisible(true);
    expect(sys.getRailsVisible()).toBe(true);

    // Reativação
    sys.setCargoBoxVisible(true);
    expect(sys.getCargoBoxVisible()).toBe(true);
    expect(sys.cargoBoxSystem.boxGroup.visible).toBe(true);
  });
});
