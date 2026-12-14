import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const QUADRICICLO_GLB_URL = '/assets/quadriciclo.glb';

/**
 * Quadriciclo (ATV 4x4) — modelo 3D real /assets/quadriciclo.glb em escala 1:1.
 * Sistema de coordenadas local: origem no solo (Y = 0 nos pneus), centralizado em X e Z,
 * frente (faróis) apontando em +Z (mesma convenção do reboque e da Doblò).
 */
export const QUADRICICLO_SPECS = {
  name: 'Quadriciclo (ATV)',
  lengthM: 2.02,
  widthM: 1.32,
  heightM: 1.21,
  wheelbaseM: 1.28,
  trackWidthM: 1.04,
  weightKg: 240,
  cgHeightM: 0.52,
} as const;

export class QuadricicloBuilder {
  private static glbTemplate: THREE.Group | null = null;
  private static glbLoadPromise: Promise<THREE.Group | null> | null = null;

  /** Retorna um clone pronto do modelo GLB do quadriciclo se já estiver em cache. */
  static getCachedGlbClone(): THREE.Group | null {
    if (!this.glbTemplate) return null;
    const clone = this.glbTemplate.clone(true);
    clone.name = 'QuadricicloATV';
    clone.userData = { ...this.glbTemplate.userData, applianceRoot: clone };
    clone.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.userData = { ...o.userData, isSharedGlbAsset: true, applianceRoot: clone };
      }
    });
    return clone;
  }

  /** Carrega (uma única vez, com cache) /assets/quadriciclo.glb normalizado em escala 1:1. */
  static loadGlbModel(url: string = QUADRICICLO_GLB_URL): Promise<THREE.Group | null> {
    if (this.glbTemplate) return Promise.resolve(this.getCachedGlbClone());
    if (
      typeof window === 'undefined' ||
      !/^https?:/i.test(window.location?.protocol || '') ||
      /jsdom/i.test(window.navigator?.userAgent || '')
    ) {
      return Promise.resolve(null);
    }
    if (this.glbLoadPromise) {
      return this.glbLoadPromise.then(() => this.getCachedGlbClone());
    }

    const loader = new GLTFLoader();
    this.glbLoadPromise = new Promise((resolve) => {
      loader.load(
        url,
        (gltf) => {
          const raw = gltf.scene;
          const wrapper = new THREE.Group();
          wrapper.name = 'QuadricicloATV';

          // Remove o plano/estúdio de fundo exportado pelo SketchUp (3DGeom-72 / 3DGeom-73)
          const toRemove: THREE.Object3D[] = [];
          raw.traverse((obj) => {
            if (obj.name === '3DGeom-72' || obj.name === '3DGeom-73') {
              toRemove.push(obj);
            }
          });
          toRemove.forEach((obj) => obj.parent?.remove(obj));

          // Alinha o nó principal do quadriciclo (remove inclinação ~19° vinda do SketchUp)
          const rootContainer = raw.children[0] || raw;
          for (const child of rootContainer.children) {
            if (child.children.length >= 3 && Math.abs(child.quaternion.z) > 0.05) {
              child.quaternion.identity();
              child.position.set(0, 0, 0);
            }
          }

          // Rotaciona 180° em Y para a frente (faróis lamp03) apontar em +Z (direção da Doblò)
          raw.rotation.y = Math.PI;
          raw.updateMatrixWorld(true);

          const rawBox = new THREE.Box3().setFromObject(raw);
          const rawSize = rawBox.getSize(new THREE.Vector3());
          const longestHoriz = Math.max(rawSize.z, rawSize.x);
          if (longestHoriz > 0.01) {
            const s = QUADRICICLO_SPECS.lengthM / longestHoriz;
            raw.scale.setScalar(s);
          }
          raw.updateMatrixWorld(true);

          // Centraliza em X e Z e apoia exatamente os 4 pneus em Y = 0
          const scaledBox = new THREE.Box3().setFromObject(raw);
          const scaledCenter = scaledBox.getCenter(new THREE.Vector3());
          raw.position.set(-scaledCenter.x, -scaledBox.min.y, -scaledCenter.z);

          raw.traverse((o) => {
            if ((o as THREE.Mesh).isMesh) {
              o.castShadow = true;
              o.receiveShadow = true;
              o.userData = { ...o.userData, isSharedGlbAsset: true };
            }
          });

          wrapper.add(raw);
          wrapper.userData = {
            isAppliance: true,
            isCabinCargoQuad: true,
            isGlbQuadModel: true,
            name: `${QUADRICICLO_SPECS.name} (3D)`,
            category: '🛞 Carga • Quadriciclo',
            barProfile: `${Math.round(QUADRICICLO_SPECS.lengthM * 1000)} × ${Math.round(QUADRICICLO_SPECS.widthM * 1000)} × ${Math.round(QUADRICICLO_SPECS.heightM * 1000)} mm`,
            material: 'Quadriciclo ATV 4x4 · Modelo GLB 3D',
            capacity: `${QUADRICICLO_SPECS.weightKg} kg`,
            purpose: 'Quadriciclo ATV em escala real 1:1 sobre o reboque misto.',
          };

          this.glbTemplate = wrapper;
          resolve(wrapper);
        },
        undefined,
        (err) => {
          console.warn('[QuadricicloBuilder] Falha ao carregar quadriciclo.glb, mantendo fallback procedural:', err);
          this.glbLoadPromise = null;
          resolve(null);
        }
      );
    });

    return this.glbLoadPromise.then(() => this.getCachedGlbClone());
  }

  /** Fallback procedural leve exibido enquanto o GLB (11 MB) carrega. */
  static build(): THREE.Group {
    const root = new THREE.Group();
    root.name = 'QuadricicloATV';

    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.35, metalness: 0.25 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x181b20, roughness: 0.65, metalness: 0.3 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f1115, roughness: 0.92, metalness: 0.04 });

    const wheelR = 0.29;
    const wheelW = 0.22;
    const wheelGeo = new THREE.CylinderGeometry(wheelR, wheelR, wheelW, 20);
    wheelGeo.rotateZ(Math.PI / 2);

    [
      [-0.50, wheelR, 0.62],
      [0.50, wheelR, 0.62],
      [-0.50, wheelR, -0.62],
      [0.50, wheelR, -0.62],
    ].forEach(([wx, wy, wz]) => {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(wx, wy, wz);
      w.castShadow = true;
      w.receiveShadow = true;
      root.add(w);
    });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.34, 1.78), bodyMat);
    chassis.position.set(0, 0.56, 0);
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    root.add(chassis);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.72), darkMat);
    seat.position.set(0, 0.80, -0.18);
    root.add(seat);

    const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.78, 10), darkMat);
    handlebar.rotation.z = Math.PI / 2;
    handlebar.position.set(0, 1.02, 0.42);
    root.add(handlebar);

    root.userData = {
      isAppliance: true,
      isCabinCargoQuad: true,
      name: QUADRICICLO_SPECS.name,
      category: '🛞 Carga • Quadriciclo',
      capacity: `${QUADRICICLO_SPECS.weightKg} kg`,
    };
    return root;
  }
}
