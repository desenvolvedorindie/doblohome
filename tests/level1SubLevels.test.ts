import { describe, it, expect, beforeEach } from 'vitest';
import * as THREE from 'three';

const store: Record<string, string> = {};
const localStorageMock = {
  getItem: (key: string) => store[key] || null,
  setItem: (key: string, val: string) => { store[key] = String(val); },
  removeItem: (key: string) => { delete store[key]; },
  clear: () => { Object.keys(store).forEach(k => delete store[k]); }
};
(globalThis as any).localStorage = localStorageMock;
(globalThis as any).window = globalThis;

const dummyCtx = new Proxy({}, {
  get: () => () => ({ width: 100 })
});
(globalThis as any).document = {
  createElement: (tag: string) => {
    if (tag === 'canvas') {
      return {
        getContext: () => dummyCtx,
        width: 100,
        height: 100,
      };
    }
    return {};
  }
};

import { SolarSystem } from '../src/three/SolarSystem';
import { SolarPersistence, getSavedConfigSync } from '../src/context/solar/SolarPersistence';
import { SavedConfig } from '../src/types';

describe('Level 1 Sub-Níveis Escalonados (2 sub-níveis)', () => {
  beforeEach(() => {
    localStorageMock.clear();
  });

  it('1. deve manter subLevels: false por padrão e permitir ativar subLevels: true via setter', () => {
    const scene = new THREE.Scene();
    const solar = new SolarSystem(scene);

    expect(solar.getLevel1SubLevels()).toBe(false);

    solar.setLevel1SubLevels(true);
    expect(solar.getLevel1SubLevels()).toBe(true);

    solar.setLevel1SubLevels(false);
    expect(solar.getLevel1SubLevels()).toBe(false);
  });

  it('2. deve persistir e restaurar o campo subLevels no localStorage', () => {
    const dummyConfig: SavedConfig = {
      stackLevels: 2,
      level1: {
        panels: 2,
        direction: 'lateral',
        orientation: 'longitudinal',
        extensionPercent: 0,
        subLevels: true,
      },
      level2: {
        panels: 2,
        direction: 'rear',
        orientation: 'longitudinal',
        extensionPercent: 0,
      },
      structureMaterial: 'aluminum',
      aluminumColor: 'silver',
      offsetZ: -1.20,
      offsetY: -0.14,
    };

    SolarPersistence.saveConfig(dummyConfig);
    const syncConfig = getSavedConfigSync();
    expect(syncConfig?.level1?.subLevels).toBe(true);

    // Salvar como false e recarregar
    if (dummyConfig.level1) {
      dummyConfig.level1.subLevels = false;
    }
    SolarPersistence.saveConfig(dummyConfig);
    const loaded2 = getSavedConfigSync();
    expect(loaded2?.level1?.subLevels).toBe(false);
  });

  it('3. deve criar bandejas em alturas distintas (escalonadas em 38mm) quando subLevels: true', () => {
    const sceneSub = new THREE.Scene();
    const solar = new SolarSystem(sceneSub);
    solar.setStackLevels(1);
    solar.setLevel1Direction('lateral');
    solar.setLevel1SubLevels(true);

    const boxA = new THREE.Box3().setFromObject(solar.slidingLayerGroup1);
    const boxB = new THREE.Box3().setFromObject(solar.slidingLayerGroup2);

    expect(boxA.isEmpty()).toBe(false);
    expect(boxB.isEmpty()).toBe(false);

    const centerA = new THREE.Vector3();
    const centerB = new THREE.Vector3();
    boxA.getCenter(centerA);
    boxB.getCenter(centerB);

    const diffY = Math.abs(centerA.y - centerB.y);
    // Deve ter um degrau vertical de aproximadamente 38mm (0.038m)
    expect(diffY).toBeCloseTo(0.038, 2);

    // E na posição fechada (extensionPercent = 0), devem estar centralizadas (overlap sem colisão de altura)
    // evitando estourar o limite de 1.40m das barras transversais do rack
    expect(Math.abs(centerA.x)).toBeLessThan(0.05); // deslocamento de ~15mm do centro
    expect(Math.abs(centerB.x)).toBeLessThan(0.05);
  });

  it('4. em subLevels: false com lateral, as bandejas precisam ser afastadas no plano X para não colidirem no mesmo nível', () => {
    const sceneSingle = new THREE.Scene();
    const solar = new SolarSystem(sceneSingle);
    solar.setStackLevels(1);
    solar.setLevel1Direction('lateral');
    solar.setLevel1SubLevels(false);

    const boxA = new THREE.Box3().setFromObject(solar.slidingLayerGroup1);
    const boxB = new THREE.Box3().setFromObject(solar.slidingLayerGroup2);

    expect(boxA.isEmpty()).toBe(false);
    expect(boxB.isEmpty()).toBe(false);

    const centerA = new THREE.Vector3();
    const centerB = new THREE.Vector3();
    boxA.getCenter(centerA);
    boxB.getCenter(centerB);

    // Mesmo nível Y
    expect(Math.abs(centerA.y - centerB.y)).toBeCloseTo(0.0, 3);

    // No mesmo nível, precisam estar afastadas lateralmente (~0.34m)
    expect(Math.abs(centerA.x)).toBeGreaterThan(0.20);
    expect(Math.abs(centerB.x)).toBeGreaterThan(0.20);
  });

  it('5. em subLevels: true com frente/trás (longitudinal), os trilhos de janela e perfis intermediários se estendem para suportar todo o curso', () => {
    const scene = new THREE.Scene();
    const solar = new SolarSystem(scene);
    solar.setStackLevels(2);
    solar.setLevel1Panels(2);
    solar.setLevel1Direction('longitudinal'); // Frente / Trás bipartido
    solar.setLevel1Orientation('transversal');
    solar.setLevel1SubLevels(true);

    solar.setLevel2Panels(2);
    solar.setLevel2Direction('fixed');
    solar.setLevel2Orientation('longitudinal');

    // 1. Verifica trilhos de janela fixos estendidos no rack base
    const fixedBars: THREE.Mesh[] = [];
    solar.fixedFrameGroup.traverse((obj: any) => {
      if (obj.userData?.isWindowRail || obj.userData?.isRailGuide) fixedBars.push(obj);
    });
    expect(fixedBars.length).toBeGreaterThanOrEqual(4); // 2 para gaveta frontal + 2 para traseira

    // Comprimento do trilho deve cobrir a metade correspondente (ao menos 0.90m) sem atravessar de ponta a ponta
    const longRail = fixedBars.find((b) => b.userData?.isWindowRail);
    expect(longRail).toBeDefined();
    expect(longRail!.userData.barLength).toBeGreaterThanOrEqual(0.90);

    // 2. Verifica perfis intermediários telescópicos presentes nos grupos intermediários
    const inter1Bars: THREE.Mesh[] = [];
    solar.intermediateRailsGroup1.traverse((obj: any) => {
      if (obj.userData?.isRailIntermediate) inter1Bars.push(obj);
    });
    expect(inter1Bars.length).toBeGreaterThanOrEqual(2);
    expect(inter1Bars[0].userData.barLength).toBeGreaterThanOrEqual(1.0);

    const inter2Bars: THREE.Mesh[] = [];
    solar.intermediateRailsGroup2.traverse((obj: any) => {
      if (obj.userData?.isRailIntermediate) inter2Bars.push(obj);
    });
    expect(inter2Bars.length).toBeGreaterThanOrEqual(2);

    // 3. Verifica que os retângulos / blocos elevadores foram removidos dos trilhos
    const risers: THREE.Mesh[] = [];
    solar.fixedFrameGroup.traverse((obj: any) => {
      if (obj.userData?.barLabel?.includes('Pilar Elevador de Sub-Nível')) risers.push(obj);
    });
    expect(risers.length).toBe(0);

    // 4. Verifica extensão cinemática a 100%: os trilhos intermediários avançam em 50% do curso
    solar.updateExpansion(1.0);
    expect(solar.intermediateRailsGroup1.position.z).toBeGreaterThan(0.40);
    expect(solar.intermediateRailsGroup2.position.z).toBeLessThan(-0.40);
  });
});
