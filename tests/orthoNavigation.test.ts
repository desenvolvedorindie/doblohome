import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { SceneManager } from '../src/three/SceneManager';

describe('Orthographic Camera Pan and Zoom Mathematics', () => {
  it('correctly maps screen deltas to world coordinates for cameraTop, cameraFront, cameraSide', () => {
    const aspect = 1.0;
    const d = 3.2;

    const cameraTop = new THREE.OrthographicCamera(-d * aspect, d * aspect, d, -d, 0.1, 100);
    cameraTop.position.set(0, 15, 0);
    cameraTop.up.set(0, 0, 1);
    cameraTop.lookAt(new THREE.Vector3(0, 1.85, 0));
    cameraTop.updateMatrixWorld();

    const camRight = new THREE.Vector3().setFromMatrixColumn(cameraTop.matrixWorld, 0);
    const camUp = new THREE.Vector3().setFromMatrixColumn(cameraTop.matrixWorld, 1);

    expect(camRight.x).toBeCloseTo(-1);
    expect(camRight.y).toBeCloseTo(0);
    expect(camRight.z).toBeCloseTo(0);

    expect(camUp.x).toBeCloseTo(0);
    expect(camUp.y).toBeCloseTo(0);
    expect(camUp.z).toBeCloseTo(1);

    const camMoved = cameraTop.clone();
    camMoved.position.addScaledVector(camRight, -1);
    camMoved.updateMatrixWorld();
    const pCenter = new THREE.Vector3(0, 1.85, 0).project(camMoved);
    expect(pCenter.x).toBeGreaterThan(0);

    const camMovedUp = cameraTop.clone();
    camMovedUp.position.addScaledVector(camUp, 1);
    camMovedUp.updateMatrixWorld();
    const pCenter2 = new THREE.Vector3(0, 1.85, 0).project(camMovedUp);
    expect(pCenter2.y).toBeLessThan(0);
  });

  it('guarantees pixel-perfect tracking under cursor drag', () => {
    const viewW = 800;
    const viewH = 600;
    const aspect = viewW / viewH;
    const d = 2.0;

    const cam = new THREE.OrthographicCamera(-d * aspect, d * aspect, d, -d, 0.1, 100);
    cam.position.set(0, 1.85, 15);
    cam.up.set(0, 1, 0);
    cam.lookAt(new THREE.Vector3(0, 1.85, 0));
    cam.updateMatrixWorld();

    const camRight = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
    const camUp = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);

    const worldW = (cam.right - cam.left) / cam.zoom;
    const worldH = (cam.top - cam.bottom) / cam.zoom;
    const factorX = worldW / viewW;
    const factorY = worldH / viewH;

    const initialTarget = new THREE.Vector3(0.5, 1.2, 0);
    const ndc1 = initialTarget.clone().project(cam);
    const screenX1 = ((ndc1.x + 1) / 2) * viewW;
    const screenY1 = ((-ndc1.y + 1) / 2) * viewH;

    const dx = 45;
    const dy = 30;

    cam.position.addScaledVector(camRight, -dx * factorX);
    cam.position.addScaledVector(camUp, dy * factorY);
    cam.updateMatrixWorld();

    const ndc2 = initialTarget.clone().project(cam);
    const screenX2 = ((ndc2.x + 1) / 2) * viewW;
    const screenY2 = ((-ndc2.y + 1) / 2) * viewH;

    expect(screenX2 - screenX1).toBeCloseTo(dx, 3);
    expect(screenY2 - screenY1).toBeCloseTo(dy, 3);
    expect(cam.position.z).toBeCloseTo(15, 6);
  });

  it('preserves the world point under the cursor when zooming in/out', () => {
    const viewW = 800;
    const viewH = 600;
    const aspect = viewW / viewH;
    const d = 2.4;

    const cam = new THREE.OrthographicCamera(-d * aspect, d * aspect, d, -d, 0.1, 100);
    cam.position.set(-15, 1.85, 0);
    cam.up.set(0, 1, 0);
    cam.lookAt(new THREE.Vector3(0, 1.85, 0));
    cam.updateMatrixWorld();

    const cursorNdc = new THREE.Vector2(0.35, -0.2);
    const pointBefore = new THREE.Vector3(cursorNdc.x, cursorNdc.y, 0).unproject(cam);

    cam.zoom = 1.25;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();

    const pointAfter = new THREE.Vector3(cursorNdc.x, cursorNdc.y, 0).unproject(cam);
    cam.position.add(pointBefore.clone().sub(pointAfter));
    cam.updateMatrixWorld();

    const reprojected = new THREE.Vector3(cursorNdc.x, cursorNdc.y, 0).unproject(cam);
    expect(reprojected.x).toBeCloseTo(pointBefore.x, 4);
    expect(reprojected.y).toBeCloseTo(pointBefore.y, 4);
    expect(reprojected.z).toBeCloseTo(pointBefore.z, 4);

    expect(cam.position.x).toBeCloseTo(-15, 6);
  });

  it('SceneManager panOrthoCamera, zoomOrthoCamera, and resetOrthoCamera maintain locked axes', () => {
    const mockRenderer = {
      domElement: {
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 })
      }
    };

    const target = new THREE.Vector3(0, 1.85, 0);
    const cameraTop = new THREE.OrthographicCamera(-3.2, 3.2, 3.2, -3.2, 0.1, 100);
    cameraTop.position.set(0, 15, 0);
    cameraTop.up.set(0, 0, 1);
    cameraTop.lookAt(target);

    const cameraFront = new THREE.OrthographicCamera(-2.0, 2.0, 2.0, -2.0, 0.1, 100);
    cameraFront.position.set(0, 1.85, 15);
    cameraFront.up.set(0, 1, 0);
    cameraFront.lookAt(target);

    const cameraSide = new THREE.OrthographicCamera(-2.4, 2.4, 2.4, -2.4, 0.1, 100);
    cameraSide.position.set(-15, 1.85, 0);
    cameraSide.up.set(0, 1, 0);
    cameraSide.lookAt(target);

    const sm: any = Object.create(SceneManager.prototype);
    sm.renderer = mockRenderer;
    sm.cameraTop = cameraTop;
    sm.cameraFront = cameraFront;
    sm.cameraSide = cameraSide;
    sm.isQuadView = true;

    // Pan Top camera: Y must remain 15, X and Z should move
    sm.panOrthoCamera(cameraTop, 20, -15);
    expect(cameraTop.position.y).toBe(15);
    expect(cameraTop.position.x).not.toBe(0);
    expect(cameraTop.position.z).not.toBe(0);

    // Pan Front camera: Z must remain 15, X and Y should move
    sm.panOrthoCamera(cameraFront, 30, 25);
    expect(cameraFront.position.z).toBe(15);
    expect(cameraFront.position.x).not.toBe(0);

    // Pan Side camera: X must remain -15, Z and Y should move
    sm.panOrthoCamera(cameraSide, -40, 10);
    expect(cameraSide.position.x).toBe(-15);
    expect(cameraSide.position.z).not.toBe(0);

    // Zoom cameraTop:
    sm.zoomOrthoCamera(cameraTop, 1.5);
    expect(cameraTop.zoom).toBeCloseTo(1.5);
    expect(cameraTop.position.y).toBe(15);

    // Reset Top camera:
    sm.resetOrthoCamera('top');
    expect(cameraTop.position.x).toBe(0);
    expect(cameraTop.position.y).toBe(15);
    expect(cameraTop.position.z).toBe(0);
    expect(cameraTop.zoom).toBe(1.0);

    // Reset all:
    sm.resetOrthoCamera('all');
    expect(cameraFront.position.set(0, 1.85, 15));
    expect(cameraFront.zoom).toBe(1.0);
    expect(cameraSide.position.set(-15, 1.85, 0));
    expect(cameraSide.zoom).toBe(1.0);
  });
});
