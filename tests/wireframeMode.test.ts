import { describe, it, expect, beforeEach } from 'vitest';
import * as THREE from 'three';
import { SceneManager } from '../src/three/SceneManager';
import { MaterialLibrary } from '../src/three/Materials';

describe('Desenho Técnico CAD Mode (sem vértices diagonais)', () => {
  beforeEach(() => {
    MaterialLibrary.materials = {
      testMat: new THREE.MeshStandardMaterial({ color: 0xffffff, wireframe: false }),
      vehicleMat: new THREE.MeshStandardMaterial({ color: 0x222222, wireframe: false })
    };
    MaterialLibrary.initialized = true;
  });

  it('setTechnicalDrawing ativa o modo técnico com contornos limpos e SEM arestas diagonais', () => {
    const sceneManager = Object.create(SceneManager.prototype);
    sceneManager.scene = new THREE.Scene();
    sceneManager.isTechnicalDrawing = false;
    sceneManager.setTechnicalDrawing = SceneManager.prototype.setTechnicalDrawing;
    sceneManager.setWireframe = SceneManager.prototype.setWireframe;
    sceneManager.applyTechnicalDrawing = SceneManager.prototype.applyTechnicalDrawing;
    sceneManager.applyWireframe = SceneManager.prototype.applyWireframe;

    const testGeo = new THREE.BoxGeometry(1, 1, 1);
    const testMesh = new THREE.Mesh(testGeo, new THREE.MeshStandardMaterial({ color: 0x3b82f6 }));
    sceneManager.scene.add(testMesh);

    // Adiciona uma caixa de módulo simulada com contorno perimetral
    const moduleBoxFrame = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)),
      new THREE.LineBasicMaterial({ color: 0x0ea5e9 })
    );
    moduleBoxFrame.name = '__module_box_frame';
    moduleBoxFrame.visible = false;
    sceneManager.scene.add(moduleBoxFrame);

    expect(sceneManager.isTechnicalDrawing).toBe(false);
    expect(sceneManager.isWireframe).toBe(false);
    expect((testMesh.material as THREE.MeshStandardMaterial).wireframe).toBe(false);
    expect(moduleBoxFrame.visible).toBe(false);

    // Ativa Modo Desenho Técnico
    sceneManager.setTechnicalDrawing(true);
    expect(sceneManager.isTechnicalDrawing).toBe(true);
    expect(sceneManager.isWireframe).toBe(true);

    // CRUCIAL: mat.wireframe DEVE permanecer false para NÃO desenhar diagonais
    expect((testMesh.material as THREE.MeshStandardMaterial).wireframe).toBe(false);
    expect(MaterialLibrary.materials.testMat.wireframe).toBe(false);
    expect(MaterialLibrary.materials.vehicleMat.wireframe).toBe(false);

    // PolygonOffset ativo para desenho técnico limpo
    expect((testMesh.material as THREE.MeshStandardMaterial).polygonOffset).toBe(true);

    // Contorno da caixa do módulo visível
    expect(moduleBoxFrame.visible).toBe(true);

    // Arestas de contorno criadas no mesh (EdgesGeometry sem diagonais)
    expect(testMesh.userData.__technicalEdgesLine).toBeDefined();
    expect(testMesh.userData.__technicalEdgesLine.visible).toBe(true);

    // Desativa Modo Desenho Técnico
    sceneManager.setTechnicalDrawing(false);
    expect(sceneManager.isTechnicalDrawing).toBe(false);
    expect(sceneManager.isWireframe).toBe(false);
    expect((testMesh.material as THREE.MeshStandardMaterial).polygonOffset).toBe(false);
    expect(moduleBoxFrame.visible).toBe(false);
    expect(testMesh.userData.__technicalEdgesLine.visible).toBe(false);
  });
});
