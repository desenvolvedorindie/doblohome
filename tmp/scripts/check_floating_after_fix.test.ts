// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { SolarSystem } from '../../src/three/SolarSystem';
import { FloatingChecker } from '../../src/three/FloatingChecker';
import { DEFAULT_SOLAR_PANEL_PRESETS } from '../../src/data/solarPanelPresets';

describe('Floating Checker After Window Rail and Pillar Fix', () => {
  it('verifica sustentação com preset padrão (100W flexível)', () => {
    const scene = new THREE.Scene();
    const sys = new SolarSystem(scene);
    sys.buildSystem();

    const summary = FloatingChecker.checkAll(scene);
    console.log('Default preset summary:', {
      totalBars: summary.totalBars,
      floatingBars: summary.floatingBars,
      errorCount: summary.errorCount
    });
    if (summary.floatingList.length > 0) {
      console.log('Floating list:', summary.floatingList.map(f => f.label));
    }
    expect(summary.floatingBars).toBe(0);
    expect(summary.errorCount).toBe(0);
  });

  it('verifica sustentação com preset SolarBorn 150W', () => {
    const scene = new THREE.Scene();
    const sys = new SolarSystem(scene);
    const p150 = DEFAULT_SOLAR_PANEL_PRESETS.find(p => p.id === 'solarborn-150w-slb72m9')!;
    sys.setPanelSpecs(p150 as any);
    sys.buildSystem();

    const summary = FloatingChecker.checkAll(scene);
    console.log('SolarBorn 150W summary:', {
      totalBars: summary.totalBars,
      floatingBars: summary.floatingBars,
      errorCount: summary.errorCount
    });
    if (summary.floatingList.length > 0) {
      console.log('Floating list:', summary.floatingList.map(f => f.label));
    }
    expect(summary.floatingBars).toBe(0);
    expect(summary.errorCount).toBe(0);
  });
});
