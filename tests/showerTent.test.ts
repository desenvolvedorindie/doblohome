import { describe, it, expect } from 'vitest';
import { ShowerTentSystem } from '../src/three/ShowerTentSystem';
import { extractShowerTentHardwareStats } from '../src/utils/showerTentHardwareUtils';
import { calculateRackWeightItems } from '../src/utils/rackWeightCalculator';
import { DEFAULT_AWNING_CONFIG, DEFAULT_CARGO_BOX_CONFIG, DEFAULT_WATER_TANK_CONFIG } from '../src/three/solar/SolarDefaults';

describe('ShowerTentSystem — Banheiro Dobrável Overland (Lado Oposto ao Toldo)', () => {
  it('1. Deve montar sempre no lado oposto ao toldo', () => {
    const onDriver = new ShowerTentSystem(
      { enabled: true, widthMm: 1000, extensionMm: 1000, isOpen: false, fabricColor: '#374151' },
      'passenger'
    );
    expect(onDriver.getMountSide()).toBe('driver');

    const onPassenger = new ShowerTentSystem(
      { enabled: true, widthMm: 1000, extensionMm: 1000, isOpen: false, fabricColor: '#374151' },
      'driver'
    );
    expect(onPassenger.getMountSide()).toBe('passenger');
  });

  it('2. Quando fechado (openProgress = 0), guarda ambos os braços dentro da bolsa protetora', () => {
    const closed = new ShowerTentSystem(
      { enabled: true, widthMm: 1000, extensionMm: 1000, isOpen: false, openProgress: 0, fabricColor: '#374151' },
      'passenger'
    );
    const meshes = closed.group.children[0].children;
    const bag = meshes.find((m: any) => m.userData?.isShowerBag);
    const walls = meshes.filter((m: any) => m.userData?.isShowerFabric);
    expect(bag).toBeDefined();
    expect(walls.length).toBe(0);
  });

  it('3. Quando aberto (openProgress = 1), desdobra ambos os braços a 90° e estende as 4 paredes da cabine', () => {
    const open = new ShowerTentSystem(
      { enabled: true, widthMm: 1000, extensionMm: 1000, isOpen: true, openProgress: 1.0, fabricColor: '#374151' },
      'passenger'
    );
    const meshes = open.group.children[0].children;
    const bag = meshes.find((m: any) => m.userData?.isShowerBag);
    const arms = meshes.filter((m: any) => m.userData?.isShowerArm);
    const walls = meshes.filter((m: any) => m.userData?.isShowerFabric);

    expect(bag).toBeUndefined();
    expect(arms.length).toBe(2);
    expect(walls.length).toBe(4);
    // Ambos os braços devem estender para o lado +X (driver, oposto ao passageiro)
    arms.forEach((arm: any) => {
      expect(arm.position.x).toBeGreaterThan(0.70);
    });
  });

  it('4. extractShowerTentHardwareStats e calculateRackWeightItems devem calcular peças, tecido e peso do banheiro', () => {
    const stats = extractShowerTentHardwareStats(
      { enabled: true, widthMm: 1000, extensionMm: 1000, isOpen: false, fabricColor: '#374151' },
      'passenger'
    );
    expect(stats.mountSide).toBe('driver');
    expect(stats.totalProfilePieces).toBe(3); // 1 barra 30×30 + 2 braços Ø22
    expect(stats.fittings.length).toBe(4);
    expect(stats.fabricItems.length).toBe(5);
    expect(stats.totalWeightKg).toBeGreaterThan(3);

    const rackRes = calculateRackWeightItems({
      structureMaterial: 'aluminum',
      slideRailType: 'window_profile',
      rackJointType: 'welded',
      stackLevels: 2,
      panelCount: 4,
      cargoBox: { ...DEFAULT_CARGO_BOX_CONFIG, enabled: false },
      waterTank: { ...DEFAULT_WATER_TANK_CONFIG, enabled: false },
      awning: { ...DEFAULT_AWNING_CONFIG, enabled: false },
      showerTent: { enabled: true, widthMm: 1000, extensionMm: 1000, isOpen: false, fabricColor: '#374151' },
      isWaterFull: false
    });

    const showerItem = rackRes.items.find((i) => i.id === 'shower_tent');
    expect(showerItem).toBeDefined();
    expect(showerItem!.totalWeightKg).toBe(stats.totalWeightKg);
  });
});
