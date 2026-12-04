// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { SceneCameraManager } from '../src/three/scene/SceneCameraManager';

function createMockControls() {
  return {
    enablePan: true,
    enableZoom: true,
    minDistance: 1.2,
    maxDistance: 55,
    minPolarAngle: 0,
    maxPolarAngle: Math.PI * 0.85,
    rotateSpeed: 1.0,
    target: new THREE.Vector3(0, 1.85, 0),
    update: vi.fn(),
  } as any;
}

describe('Visão Fixa do Motorista (SceneCameraManager)', () => {
  it('posiciona a câmera fixa nos olhos do motorista (+X, +Z, Y=1.42m) olhando para trás (-Z) com pan/zoom travados', () => {
    const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 250);
    const controls = createMockControls();

    SceneCameraManager.setDriverLookDirection(camera, controls, 'rear');

    // Pivô fixo nos olhos do motorista (lado esquerdo = +X, banco dianteiro = +Z)
    expect(controls.target.x).toBeCloseTo(SceneCameraManager.DRIVER_EYE_POS.x, 3);
    expect(controls.target.y).toBeCloseTo(SceneCameraManager.DRIVER_EYE_POS.y, 3);
    expect(controls.target.z).toBeCloseTo(SceneCameraManager.DRIVER_EYE_POS.z, 3);
    expect(controls.target.x).toBeGreaterThan(0);
    expect(controls.target.z).toBeGreaterThan(0);

    // Câmera posicionada a 1cm atrás do olho olhando para trás (-Z)
    const lookDir = controls.target.clone().sub(camera.position).normalize();
    expect(lookDir.z).toBeLessThan(-0.9);
    expect(camera.position.distanceTo(controls.target)).toBeCloseTo(0.01, 4);

    // Posição fixa travada (sem pan/zoom, somente rotação da cabeça)
    expect(controls.enablePan).toBe(false);
    expect(controls.enableZoom).toBe(false);
    expect(controls.minDistance).toBeCloseTo(0.01, 4);
    expect(controls.maxDistance).toBeCloseTo(0.01, 4);
    expect(camera.fov).toBe(65);
    expect(camera.near).toBeCloseTo(0.03, 3);
  });

  it('permite virar a visão para frente (+Z) mantendo o assento fixo e restaura controles livres ao sair', () => {
    const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 250);
    const controls = createMockControls();

    SceneCameraManager.setDriverLookDirection(camera, controls, 'front');
    const lookFront = controls.target.clone().sub(camera.position).normalize();
    expect(lookFront.z).toBeGreaterThan(0.9);
    expect(controls.target.equals(SceneCameraManager.DRIVER_EYE_POS)).toBe(true);

    SceneCameraManager.restoreFreeOrbitControls(camera, controls);
    expect(controls.enablePan).toBe(true);
    expect(controls.enableZoom).toBe(true);
    expect(controls.minDistance).toBe(1.2);
    expect(controls.maxDistance).toBe(55);
    expect(controls.rotateSpeed).toBe(1.0);
    expect(camera.near).toBe(0.1);
  });
});
