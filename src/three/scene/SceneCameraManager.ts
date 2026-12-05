import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CameraPreset } from '../../types';

export class SceneCameraManager {
  private static currentAnimationId: number | null = null;

  // Posição fixa dos olhos do motorista sentado na Fiat Doblò (+X = esquerda/motorista, +Z = dianteira)
  static readonly DRIVER_EYE_POS = new THREE.Vector3(0.36, 1.42, 0.42);
  static readonly DRIVER_LOOK_REAR = new THREE.Vector3(0.0, 1.28, -2.075);
  static readonly DRIVER_LOOK_FRONT = new THREE.Vector3(0.36, 1.32, 3.2);
  private static readonly DRIVER_ORBIT_RADIUS = 0.01;
  private static readonly DEFAULT_FOV = 42;
  private static readonly DRIVER_FOV = 65;

  static restoreFreeOrbitControls(camera: THREE.PerspectiveCamera, controls: OrbitControls) {
    controls.enablePan = true;
    controls.enableZoom = true;
    controls.minDistance = 1.2;
    controls.maxDistance = 55;
    controls.minPolarAngle = 0;
    controls.maxPolarAngle = Math.PI * 0.85;
    controls.rotateSpeed = 1.0;
    if (camera.near !== 0.1) {
      camera.near = 0.1;
      camera.updateProjectionMatrix();
    }
  }

  static lockDriverSeatControls(camera: THREE.PerspectiveCamera, controls: OrbitControls) {
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.minDistance = SceneCameraManager.DRIVER_ORBIT_RADIUS;
    controls.maxDistance = SceneCameraManager.DRIVER_ORBIT_RADIUS;
    controls.minPolarAngle = Math.PI * 0.12;
    controls.maxPolarAngle = Math.PI * 0.88;
    controls.rotateSpeed = -0.45;
    camera.fov = SceneCameraManager.DRIVER_FOV;
    camera.near = 0.03;
    camera.updateProjectionMatrix();
  }

  private static computeDriverCameraPose(direction: 'rear' | 'front' = 'rear'): {
    pos: THREE.Vector3;
    target: THREE.Vector3;
  } {
    const eye = SceneCameraManager.DRIVER_EYE_POS.clone();
    const lookPoint =
      direction === 'front'
        ? SceneCameraManager.DRIVER_LOOK_FRONT
        : SceneCameraManager.DRIVER_LOOK_REAR;
    const forward = lookPoint.clone().sub(eye).normalize();
    // Coloca a câmera 1cm atrás do ponto de pivô (olhos do motorista) para que arrastar gire a cabeça no lugar fixo
    const pos = eye.clone().sub(forward.multiplyScalar(SceneCameraManager.DRIVER_ORBIT_RADIUS));
    return { pos, target: eye };
  }

  static setDriverLookDirection(
    camera: THREE.PerspectiveCamera,
    controls: OrbitControls,
    direction: 'rear' | 'front',
    duration: number = 550
  ) {
    if (SceneCameraManager.currentAnimationId !== null) {
      cancelAnimationFrame(SceneCameraManager.currentAnimationId);
      SceneCameraManager.currentAnimationId = null;
    }

    const { pos, target } = SceneCameraManager.computeDriverCameraPose(direction);
    SceneCameraManager.lockDriverSeatControls(camera, controls);

    const startDir = controls.target.clone().sub(camera.position);
    if (startDir.lengthSq() < 1e-8) {
      camera.position.copy(pos);
      controls.target.copy(target);
      controls.update();
      return;
    }
    startDir.normalize();
    const endDir = target.clone().sub(pos).normalize();

    if (startDir.dot(endDir) > 0.9998) {
      camera.position.copy(pos);
      controls.target.copy(target);
      controls.update();
      return;
    }

    const fullRot = new THREE.Quaternion();
    if (startDir.dot(endDir) < -0.9998) {
      // Gira horizontalmente pelo eixo Y (sobre o ombro direito) para evitar inversão vertical
      fullRot.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI);
    } else {
      fullRot.setFromUnitVectors(startDir, endDir);
    }

    const identity = new THREE.Quaternion();
    const stepRot = new THREE.Quaternion();
    const startTime = performance.now();

    function step(now: number) {
      const t = Math.min(1.0, (now - startTime) / duration);
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

      stepRot.copy(identity).slerp(fullRot, ease);
      const curDir = startDir.clone().applyQuaternion(stepRot).normalize();
      camera.position.copy(target).sub(curDir.multiplyScalar(SceneCameraManager.DRIVER_ORBIT_RADIUS));
      controls.target.copy(target);
      controls.update();

      if (t < 1.0) {
        SceneCameraManager.currentAnimationId = requestAnimationFrame(step);
      } else {
        SceneCameraManager.currentAnimationId = null;
        camera.position.copy(pos);
        controls.target.copy(target);
        controls.update();
      }
    }

    SceneCameraManager.currentAnimationId = requestAnimationFrame(step);
  }

  static createCamera(container: HTMLElement): THREE.PerspectiveCamera {
    const width = container.clientWidth || window.innerWidth || 800;
    const height = container.clientHeight || window.innerHeight || 600;
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 250);
    camera.position.set(3.4, 3.2, 4.2);
    return camera;
  }

  static createControls(camera: THREE.PerspectiveCamera, domElement: HTMLElement): OrbitControls {
    const controls = new OrbitControls(camera, domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.2;
    controls.maxDistance = 55;
    controls.maxPolarAngle = Math.PI * 0.85;
    controls.target.set(0, 1.85, 0);
    controls.update();
    return controls;
  }

  static onResize(container: HTMLElement, camera: THREE.PerspectiveCamera, renderer: THREE.WebGLRenderer) {
    if (!container) return;
    const width = container.clientWidth || window.innerWidth || 800;
    const height = container.clientHeight || window.innerHeight || 600;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
  }

  static setCameraPreset(
    camera: THREE.PerspectiveCamera,
    controls: OrbitControls,
    view: CameraPreset
  ) {
    if (view === 'driver') {
      const { pos, target } = SceneCameraManager.computeDriverCameraPose('rear');
      // Libera temporariamente o raio durante a transição suave até o assento do motorista
      controls.enablePan = false;
      controls.enableZoom = false;
      controls.minDistance = SceneCameraManager.DRIVER_ORBIT_RADIUS;
      controls.maxDistance = 55;
      camera.near = 0.03;
      camera.updateProjectionMatrix();

      SceneCameraManager.animateCameraTo(
        camera,
        controls,
        pos,
        target,
        650,
        SceneCameraManager.DRIVER_FOV,
        () => {
          SceneCameraManager.lockDriverSeatControls(camera, controls);
          camera.position.copy(pos);
          controls.target.copy(target);
          controls.update();
        }
      );
      return;
    }

    SceneCameraManager.restoreFreeOrbitControls(camera, controls);

    const targetLookAt = new THREE.Vector3(0, 1.85, 0);
    let targetPos = new THREE.Vector3();

    switch (view) {
      case 'iso':
        targetPos.set(3.4, 3.2, 4.2);
        break;
      case 'top':
        targetPos.set(0.01, 7.5, 0);
        break;
      case 'front':
        targetPos.set(0, 2.2, 5.8);
        break;
      case 'side':
        targetPos.set(5.5, 2.2, 0);
        break;
      case 'left':
        targetPos.set(-5.5, 2.2, 0);
        break;
      case 'panels':
        targetPos.set(1.6, 2.7, -1.2);
        targetLookAt.set(0, 2.1, -0.68);
        break;
    }

    SceneCameraManager.animateCameraTo(
      camera,
      controls,
      targetPos,
      targetLookAt,
      750,
      SceneCameraManager.DEFAULT_FOV
    );
  }

  static animateCameraTo(
    camera: THREE.PerspectiveCamera,
    controls: OrbitControls,
    targetPos: THREE.Vector3,
    targetLookAt: THREE.Vector3,
    duration: number = 750,
    targetFov?: number,
    onComplete?: () => void
  ) {
    if (SceneCameraManager.currentAnimationId !== null) {
      cancelAnimationFrame(SceneCameraManager.currentAnimationId);
      SceneCameraManager.currentAnimationId = null;
    }

    const startPos = camera.position.clone();
    const startLookAt = controls.target.clone();
    const startFov = camera.fov;
    const endFov = targetFov ?? startFov;
    const startTime = performance.now();

    function step(now: number) {
      const elapsed = now - startTime;
      const t = Math.min(elapsed / duration, 1.0);
      const ease = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;

      camera.position.lerpVectors(startPos, targetPos, ease);
      controls.target.lerpVectors(startLookAt, targetLookAt, ease);
      if (Math.abs(endFov - startFov) > 0.01) {
        camera.fov = startFov + (endFov - startFov) * ease;
        camera.updateProjectionMatrix();
      }
      controls.update();

      if (t < 1.0) {
        SceneCameraManager.currentAnimationId = requestAnimationFrame(step);
      } else {
        SceneCameraManager.currentAnimationId = null;
        onComplete?.();
      }
    }

    SceneCameraManager.currentAnimationId = requestAnimationFrame(step);
  }

  static focusOnBox(
    boxesGroup: THREE.Group,
    camera: THREE.PerspectiveCamera,
    controls: OrbitControls,
    boxId: string | null
  ) {
    SceneCameraManager.restoreFreeOrbitControls(camera, controls);

    if (!boxId) {
      SceneCameraManager.animateCameraTo(
        camera,
        controls,
        new THREE.Vector3(1.6, 2.0, -2.5),
        new THREE.Vector3(0, 0.60, -0.85),
        750,
        SceneCameraManager.DEFAULT_FOV
      );
      return;
    }

    const boxContainer = boxesGroup.getObjectByName(`BoxContainer_${boxId}`);
    if (!boxContainer) return;

    const boxAABB = new THREE.Box3().setFromObject(boxContainer);
    const center = new THREE.Vector3();
    boxAABB.getCenter(center);
    const size = new THREE.Vector3();
    boxAABB.getSize(size);

    const maxDim = Math.max(size.x, size.y, size.z, 0.45);
    const signX = center.x >= 0 ? 1 : -1;
    const camOffset = new THREE.Vector3(signX * maxDim * 1.5, maxDim * 1.25, maxDim * 1.7);
    const targetCamPos = center.clone().add(camOffset);

    SceneCameraManager.animateCameraTo(camera, controls, targetCamPos, center, 750, SceneCameraManager.DEFAULT_FOV);
  }
}
