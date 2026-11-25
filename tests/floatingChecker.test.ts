import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { FloatingChecker } from '../src/three/FloatingChecker';

describe('FloatingChecker (Verificação de Sustentação Estrutural)', () => {
  it('deve reconhecer barras de ancoragem de base como fundação e colunas concêntricas como sustentadas', () => {
    const scene = new THREE.Scene();

    // 1. Subchassi de teto
    const subMesh = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 2.20));
    subMesh.position.set(0, 1.95, 0);
    subMesh.userData = { isBar: true, isSubchassis: true, barLabel: 'Subchassi' };
    scene.add(subMesh);

    // 2. Travessa apoiada sobre o subchassi
    const crossMesh = new THREE.Mesh(new THREE.BoxGeometry(1.40, 0.04, 0.04));
    crossMesh.position.set(0, 1.99, 0);
    crossMesh.userData = { isBar: true, barLabel: 'Travessa Transversal do Rack Base' };
    scene.add(crossMesh);

    // 3. Mecanismo interno (Gavetão Armário): haste guia de ancoragem de base
    const rodMesh = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.40, 0.018));
    rodMesh.position.set(0.30, 0.74, 0.50);
    rodMesh.userData = {
      isBar: true,
      isHardware: true,
      isBaseAnchor: true,
      moduleName: 'Gavetão Armario',
      barLabel: '🍳 Gavetão Armario • Barra de Ferro Guia de Ancoragem de Base (Quina Traseira Direita)'
    };
    scene.add(rodMesh);

    // 4. Mecanismo interno (Gavetão Armário): luva/torre concêntrica telescópica sobre a haste
    const sleeveMesh = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.40, 0.025));
    sleeveMesh.position.set(0.30, 0.75, 0.50);
    sleeveMesh.userData = {
      isBar: true,
      isHardware: true,
      moduleName: 'Gavetão Armario',
      barLabel: '🍳 Gavetão Armario • Torre Fixa de Sustentação / Coluna Guia de Ferro 25x25mm (Quina Traseira Direita)'
    };
    scene.add(sleeveMesh);

    const result = FloatingChecker.checkAll(scene);

    expect(result.floatingBars).toBe(0);
    expect(result.errorCount).toBe(0);
    expect(result.floatingList).toHaveLength(0);
  });

  it('deve apontar erro caso uma peça esteja realmente flutuando no ar sem conexão', () => {
    const scene = new THREE.Scene();

    // Peça totalmente desconectada no ar
    const floatingBar = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.04, 0.04));
    floatingBar.position.set(5.0, 3.0, 5.0);
    floatingBar.userData = { isBar: true, barLabel: 'Barra Perdida Flutuando' };
    scene.add(floatingBar);

    const result = FloatingChecker.checkAll(scene);

    expect(result.floatingBars).toBe(1);
    expect(result.floatingList[0].label).toContain('Barra Perdida');
  });
});
