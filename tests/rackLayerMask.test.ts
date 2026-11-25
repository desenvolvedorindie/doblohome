// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import * as THREE from 'three';
import { SolarSystem } from '../src/three/SolarSystem';
import { SceneManager } from '../src/three/SceneManager';
import { MaterialLibrary } from '../src/three/Materials';

describe('Rack Layer Mask / Fatiamento de Camadas (Inferior vs Superior)', () => {
  let scene: THREE.Scene;
  let solarSystem: SolarSystem;

  beforeEach(() => {
    MaterialLibrary.init();
    scene = new THREE.Scene();
    solarSystem = new SolarSystem(scene);
  });

  it('inicia por padrão com máscara "all" (estrutura completa visível)', () => {
    expect(solarSystem.rackLayerMask).toBe('all');
    expect(solarSystem.fixedFrameGroup.visible).toBe(true);
    expect(solarSystem.upperLayerGroup.visible).toBe(true);
    expect(solarSystem.slidingLayerGroup1.visible).toBe(true);
  });

  it('setRackLayerMask("lower") isola o rack base inferior e oculta as bandejas solares', () => {
    solarSystem.setRackLayerMask('lower');

    expect(solarSystem.rackLayerMask).toBe('lower');
    // Camada Inferior (Base do Rack) visível:
    expect(solarSystem.fixedFrameGroup.visible).toBe(true);
    expect(solarSystem.weldGussetsGroup.visible).toBe(true);
    expect(solarSystem.aluminumBracketsGroup.visible).toBe(true);

    // Camada Superior (Bandejas e Painéis Solares) oculta:
    expect(solarSystem.upperLayerGroup.visible).toBe(false);
    expect(solarSystem.slidingLayerGroup1.visible).toBe(false);
    expect(solarSystem.slidingLayerGroup2.visible).toBe(false);
    expect(solarSystem.slidingLayerGroup3.visible).toBe(false);
    expect(solarSystem.intermediateRailsGroup1.visible).toBe(false);
    expect(solarSystem.intermediateRailsGroup2.visible).toBe(false);
  });

  it('setRackLayerMask("upper") isola as bandejas solares e oculta o rack base inferior', () => {
    solarSystem.setRackLayerMask('upper');

    expect(solarSystem.rackLayerMask).toBe('upper');
    // Camada Inferior oculta:
    expect(solarSystem.fixedFrameGroup.visible).toBe(false);
    expect(solarSystem.weldGussetsGroup.visible).toBe(false);
    expect(solarSystem.aluminumBracketsGroup.visible).toBe(false);

    // Camada Superior visível:
    expect(solarSystem.upperLayerGroup.visible).toBe(true);
    expect(solarSystem.slidingLayerGroup1.visible).toBe(true);
    expect(solarSystem.slidingLayerGroup2.visible).toBe(true);
    expect(solarSystem.slidingLayerGroup3.visible).toBe(true);
    expect(solarSystem.intermediateRailsGroup1.visible).toBe(true);
  });

  it('setRackLayerMask("all") restaura a visibilidade de todas as camadas', () => {
    solarSystem.setRackLayerMask('lower');
    expect(solarSystem.upperLayerGroup.visible).toBe(false);

    solarSystem.setRackLayerMask('all');
    expect(solarSystem.rackLayerMask).toBe('all');
    expect(solarSystem.fixedFrameGroup.visible).toBe(true);
    expect(solarSystem.upperLayerGroup.visible).toBe(true);
    expect(solarSystem.slidingLayerGroup1.visible).toBe(true);
  });

  it('preserva a máscara de fatiamento selecionada após rebuild (buildSystem)', () => {
    solarSystem.setRackLayerMask('lower');
    expect(solarSystem.upperLayerGroup.visible).toBe(false);

    // Rebuild do sistema (ex: usuário alterou número de painéis ou orientação)
    solarSystem.buildSystem();

    expect(solarSystem.rackLayerMask).toBe('lower');
    expect(solarSystem.fixedFrameGroup.visible).toBe(true);
    expect(solarSystem.upperLayerGroup.visible).toBe(false);
    expect(solarSystem.slidingLayerGroup1.visible).toBe(false);
  });

  it('gerencia a visibilidade do baú de teto entre subchassi (inferior) e baú (superior) quando ativo', () => {
    solarSystem.cargoBoxConfig.enabled = true;
    solarSystem.buildSystem();

    // No modo inferior: subchassi visível, baú de teto oculto para desobstruir vista de topo
    solarSystem.setRackLayerMask('lower');
    if (solarSystem.cargoBoxSystem?.subchassisGroup) {
      expect(solarSystem.cargoBoxSystem.subchassisGroup.visible).toBe(true);
    }
    if (solarSystem.cargoBoxSystem?.boxGroup) {
      expect(solarSystem.cargoBoxSystem.boxGroup.visible).toBe(false);
    }

    // No modo superior: baú superior visível, subchassi inferior oculto
    solarSystem.setRackLayerMask('upper');
    if (solarSystem.cargoBoxSystem?.subchassisGroup) {
      expect(solarSystem.cargoBoxSystem.subchassisGroup.visible).toBe(false);
    }
    if (solarSystem.cargoBoxSystem?.boxGroup) {
      expect(solarSystem.cargoBoxSystem.boxGroup.visible).toBe(true);
    }
  });

  it('SceneManager propaga setRackLayerMask para o solarSystem', () => {
    const sceneManager = Object.create(SceneManager.prototype);
    sceneManager.solarSystem = solarSystem;
    sceneManager.rackLayerMask = 'all';
    sceneManager.setRackLayerMask = SceneManager.prototype.setRackLayerMask;

    sceneManager.setRackLayerMask('lower');
    expect(sceneManager.rackLayerMask).toBe('lower');
    expect(solarSystem.rackLayerMask).toBe('lower');
    expect(solarSystem.upperLayerGroup.visible).toBe(false);

    sceneManager.setRackLayerMask('upper');
    expect(sceneManager.rackLayerMask).toBe('upper');
    expect(solarSystem.rackLayerMask).toBe('upper');
    expect(solarSystem.fixedFrameGroup.visible).toBe(false);
    expect(solarSystem.upperLayerGroup.visible).toBe(true);
  });
});
