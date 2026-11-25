import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { BarsLineupBuilder } from '../src/three/scene/BarsLineupBuilder';
import { SceneManager } from '../src/three/SceneManager';

describe('Controle de Visibilidade de Labels e Cotas na Tela de Peças (bars_lineup)', () => {
  it('1. Deve ocultar e reexibir todos os sprites de labels da bancada de peças ao alterar setDimensionsVisible', () => {
    const lineupGroup = new THREE.Group();
    const mockSolarSystem = {
      group: new THREE.Group(),
      showDimensions: true,
      dimensionsGroup: new THREE.Group(),
      cargoBoxConfig: { enabled: false },
      cargoBoxSystem: null,
      setDimensionsVisible(v: boolean) {
        this.showDimensions = v;
        this.dimensionsGroup.visible = v;
      }
    };
    const mockInternalBoxes = {
      group: new THREE.Group(),
      boxesGroup: new THREE.Group()
    };

    // Barra no rack mock para gerar pelo menos 1 peça na bancada
    const barMesh = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 1.5), new THREE.MeshBasicMaterial());
    barMesh.userData = { isBar: true, barLength: 1.5, barLabel: 'Longarina Teste' };
    mockSolarSystem.group.add(barMesh);

    const sm: any = {
      showDimensions: true,
      solarSystem: mockSolarSystem,
      internalBoxesBuilder: mockInternalBoxes,
      barsLineupGroup: lineupGroup,
      currentLineupFilter: 'all',
      isWireframe: false
    };

    // Vincula os métodos de SceneManager ao mock
    sm.setDimensionsVisible = SceneManager.prototype.setDimensionsVisible.bind(sm);
    sm.updateBarsLineupLabelsVisibility = SceneManager.prototype.updateBarsLineupLabelsVisibility.bind(sm);
    sm.buildBarsLineup = SceneManager.prototype.buildBarsLineup.bind(sm);

    // 1. Constrói a bancada com dimensões ativas
    sm.buildBarsLineup('all');

    const sprites = lineupGroup.children.filter((c: any) => c.isSprite);
    expect(sprites.length).toBeGreaterThan(0);
    // Todos os sprites começam visíveis
    sprites.forEach((s: any) => {
      expect(s.visible).toBe(true);
    });

    // 2. Desativa os labels / cotas
    sm.setDimensionsVisible(false);

    expect(sm.showDimensions).toBe(false);
    expect(mockSolarSystem.dimensionsGroup.visible).toBe(false);

    // Todos os sprites na tela de peças devem desaparecer (visible = false)
    sprites.forEach((s: any) => {
      expect(s.visible).toBe(false);
    });

    // 3. Reativa os labels / cotas
    sm.setDimensionsVisible(true);
    expect(sm.showDimensions).toBe(true);
    expect(mockSolarSystem.dimensionsGroup.visible).toBe(true);
    sprites.forEach((s: any) => {
      expect(s.visible).toBe(true);
    });
  });

  it('2. Ao reconstruir a bancada de peças com showDimensions = false, os novos labels já nascem invisíveis', () => {
    const lineupGroup = new THREE.Group();
    const mockSolarSystem = {
      group: new THREE.Group(),
      showDimensions: false,
      dimensionsGroup: new THREE.Group(),
      cargoBoxConfig: { enabled: false },
      cargoBoxSystem: null,
      setDimensionsVisible(v: boolean) {
        this.showDimensions = v;
      }
    };
    const mockInternalBoxes = {
      group: new THREE.Group(),
      boxesGroup: new THREE.Group()
    };

    const barMesh = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 1.2), new THREE.MeshBasicMaterial());
    barMesh.userData = { isBar: true, barLength: 1.2, barLabel: 'Travessa Teste' };
    mockSolarSystem.group.add(barMesh);

    const sm: any = {
      showDimensions: false,
      solarSystem: mockSolarSystem,
      internalBoxesBuilder: mockInternalBoxes,
      barsLineupGroup: lineupGroup,
      currentLineupFilter: 'all',
      isWireframe: false
    };

    sm.setDimensionsVisible = SceneManager.prototype.setDimensionsVisible.bind(sm);
    sm.updateBarsLineupLabelsVisibility = SceneManager.prototype.updateBarsLineupLabelsVisibility.bind(sm);
    sm.buildBarsLineup = SceneManager.prototype.buildBarsLineup.bind(sm);

    // Constrói com showDimensions desativado
    sm.buildBarsLineup('all');

    const sprites = lineupGroup.children.filter((c: any) => c.isSprite);
    expect(sprites.length).toBeGreaterThan(0);
    sprites.forEach((s: any) => {
      expect(s.visible).toBe(false);
    });
  });
});
