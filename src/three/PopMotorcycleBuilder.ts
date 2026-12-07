import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const POP_110I_GLB_URL = '/assets/pop110es/Pop110iES.glb';

/**
 * Honda Pop 110i (underbone / "cub" de pisada baixa) — modelo procedural 3D.
 * Dimensões de ficha técnica: 1.860 × 0.675 × 0.990 m, entre-eixos 1.227 m,
 * altura do banco 0.765 m, aro 17" (60/100) na frente e atrás, ~98 kg em ordem de marcha.
 *
 * Sistema de coordenadas local: origem no solo, no centro do entre-eixos;
 * frente = +Z, topo = +Y, lado direito da moto (escapamento) = -X.
 */
export const POP_110I_SPECS = {
  name: 'Honda Pop 110i',
  lengthM: 1.86,
  widthM: 0.675,
  heightM: 0.99,
  wheelbaseM: 1.227,
  seatHeightM: 0.765,
  wheelRadiusM: 0.26,
  weightKg: 98,
  cgHeightM: 0.45,
} as const;

type Vec3 = [number, number, number];

export interface PopMotorcycleOptions {
  /** Cor da carenagem (padrão vermelho Honda 0xc8102e). */
  bodyColor?: number;
  /** Ativa farol/lanterna emissivos (padrão true). */
  lightsOn?: boolean;
}

export class PopMotorcycleBuilder {
  private static glbTemplate: THREE.Group | null = null;
  private static glbLoadPromise: Promise<THREE.Group | null> | null = null;

  /** Retorna um clone pronto do modelo GLB da Pop 110i ES se já estiver em cache. */
  static getCachedGlbClone(): THREE.Group | null {
    if (!this.glbTemplate) return null;
    const clone = this.glbTemplate.clone(true);
    clone.name = 'PopMotorcycle';
    clone.userData = { ...this.glbTemplate.userData, applianceRoot: clone };
    clone.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.userData = { ...o.userData, isSharedGlbAsset: true, applianceRoot: clone };
      }
    });
    return clone;
  }

  /** Carrega (uma única vez, com cache) o modelo 3D real /assets/pop110es/Pop110iES.glb normalizado em escala 1:1. */
  static loadGlbModel(url: string = POP_110I_GLB_URL): Promise<THREE.Group | null> {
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
          wrapper.name = 'PopMotorcycle';

          // No Pop110iES.glb, a frente (guidão/Dianteira001) aponta em +X e a placa traseira em -X.
          // Rotacionamos -90° em Y para alinhar a frente em +Z (mesma convenção do reboque e da Doblò).
          raw.rotation.y = -Math.PI / 2;
          raw.updateMatrixWorld(true);

          const rawBox = new THREE.Box3().setFromObject(raw);
          const rawSize = rawBox.getSize(new THREE.Vector3());
          const targetLength = POP_110I_SPECS.lengthM; // 1.86 m
          if (rawSize.z > 0.01) {
            const s = targetLength / rawSize.z;
            raw.scale.setScalar(s);
          }
          raw.updateMatrixWorld(true);

          // Centraliza em X e Z e apoia os pneus na calha (desconto de 17 cm para compensar folga/cavalete inferior do GLB)
          const scaledBox = new THREE.Box3().setFromObject(raw);
          const scaledCenter = scaledBox.getCenter(new THREE.Vector3());
          raw.position.set(-scaledCenter.x, -scaledBox.min.y - 0.17, -scaledCenter.z);

          raw.traverse((o) => {
            if ((o as THREE.Mesh).isMesh) {
              o.castShadow = true;
              o.receiveShadow = true;
              o.userData = { ...o.userData, isSharedGlbAsset: true };
            }
          });

          wrapper.add(raw);
          // Não incluir referência circular (applianceRoot: wrapper) no template, pois Object3D.clone() faz JSON.stringify(userData)
          wrapper.userData = {
            isAppliance: true,
            isCabinCargoMoto: true,
            isGlbPopModel: true,
            name: 'Honda Pop 110i ES 2025 (3D)',
            category: '🛵 Carga • Moto',
            barProfile: `${Math.round(POP_110I_SPECS.lengthM * 1000)} × ${Math.round(POP_110I_SPECS.widthM * 1000)} × ${Math.round(POP_110I_SPECS.heightM * 1000)} mm · Entre-eixos ${Math.round(POP_110I_SPECS.wheelbaseM * 1000)} mm`,
            material: 'Honda Pop 110i ES 2025 · Modelo GLB 3D (by DevanirGrau)',
            capacity: `${POP_110I_SPECS.weightKg} kg`,
            purpose: 'Honda Pop 110i ES 2025 em escala real 1:1.',
          };

          this.glbTemplate = wrapper;
          resolve(wrapper);
        },
        undefined,
        (err) => {
          console.warn('[PopMotorcycleBuilder] Falha ao carregar Pop110iES.glb, mantendo fallback procedural:', err);
          this.glbLoadPromise = null;
          resolve(null);
        }
      );
    });

    return this.glbLoadPromise.then(() => this.getCachedGlbClone());
  }

  static build(options: PopMotorcycleOptions = {}): THREE.Group {
    const bodyColor = options.bodyColor ?? 0xc8102e;
    const lightsOn = options.lightsOn ?? true;

    const root = new THREE.Group();
    root.name = 'PopMotorcycle';

    const redMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.32, metalness: 0.25 });
    const blackPlasticMat = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.55, metalness: 0.1 });
    const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x2b2f36, roughness: 0.45, metalness: 0.75 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.18, metalness: 0.95 });
    const engineMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.5, metalness: 0.7 });
    const rubberMat = new THREE.MeshStandardMaterial({ color: 0x0b0b0d, roughness: 0.92, metalness: 0.02 });
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x0d0e11, roughness: 0.85, metalness: 0.02 });
    const lensMat = new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: new THREE.Color(lightsOn ? 0xfef08a : 0x000000),
      emissiveIntensity: lightsOn ? 0.9 : 0,
      roughness: 0.1,
      metalness: 0.2,
    });
    const tailLensMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: new THREE.Color(lightsOn ? 0xb91c1c : 0x000000),
      emissiveIntensity: lightsOn ? 0.75 : 0,
      roughness: 0.2,
    });

    const add = (obj: THREE.Object3D, name?: string) => {
      if (name) obj.name = name;
      obj.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      root.add(obj);
      return obj;
    };

    const rbox = (w: number, h: number, l: number, r: number, mat: THREE.Material, pos: Vec3, rot: Vec3 = [0, 0, 0]) => {
      const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, l, 4, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, l / 2 - 0.001)), mat);
      m.position.set(...pos);
      m.rotation.set(...rot);
      return m;
    };

    const tube = (a: Vec3, b: Vec3, radius: number, mat: THREE.Material) => {
      const va = new THREE.Vector3(...a);
      const vb = new THREE.Vector3(...b);
      const dir = vb.clone().sub(va);
      const len = dir.length();
      const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 12), mat);
      m.position.copy(va.clone().add(vb).multiplyScalar(0.5));
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      return m;
    };

    const R = POP_110I_SPECS.wheelRadiusM;
    const frontAxleZ = POP_110I_SPECS.wheelbaseM / 2;
    const rearAxleZ = -POP_110I_SPECS.wheelbaseM / 2;

    // ─── RODAS (pneu, aro de raios, cubo, freio a tambor) ───────────────────
    const buildWheel = (z: number, label: string) => {
      const wheel = new THREE.Group();
      wheel.name = label;
      wheel.position.set(0, R, z);

      const tireTube = 0.036;
      const tire = new THREE.Mesh(new THREE.TorusGeometry(R - tireTube, tireTube, 14, 40), rubberMat);
      tire.rotation.y = Math.PI / 2;
      tire.scale.set(1, 1, 1);
      wheel.add(tire);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(R - tireTube * 2 + 0.006, 0.008, 8, 36), chromeMat);
      rim.rotation.y = Math.PI / 2;
      wheel.add(rim);

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.1, 16), chromeMat);
      hub.rotation.z = Math.PI / 2;
      wheel.add(hub);

      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.074, 0.06, 20), darkMetalMat);
      drum.rotation.z = Math.PI / 2;
      wheel.add(drum);

      const spokeInner = 0.04;
      const spokeOuter = R - tireTube * 2 + 0.006;
      const spokeLen = spokeOuter - spokeInner;
      const spokeCount = 16;
      for (let i = 0; i < spokeCount; i++) {
        const ang = (i / spokeCount) * Math.PI * 2;
        const side = i % 2 === 0 ? 0.018 : -0.018;
        const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.0016, spokeLen, 4), chromeMat);
        const midR = spokeInner + spokeLen / 2;
        spoke.position.set(side, Math.sin(ang) * midR, Math.cos(ang) * midR);
        spoke.rotation.x = Math.PI / 2 - ang;
        wheel.add(spoke);
      }
      return wheel;
    };
    add(buildWheel(frontAxleZ, 'PopFrontWheel'));
    add(buildWheel(rearAxleZ, 'PopRearWheel'));

    // ─── GARFO DIANTEIRO, MESA, GUIDÃO ──────────────────────────────────────
    const headTop: Vec3 = [0, 0.86, 0.41];
    const forkBottom: Vec3 = [0, R, frontAxleZ];
    [-0.085, 0.085].forEach((x) => {
      add(tube([x, 0.80, 0.43], [x, R, frontAxleZ], 0.0155, chromeMat));
      add(tube([x, 0.58, 0.51], [x, 0.4, 0.56], 0.021, darkMetalMat)); // bengala/ capa do amortecedor
    });
    add(tube([-0.085, 0.82, 0.425], [0.085, 0.82, 0.425], 0.014, darkMetalMat)); // mesa inferior
    add(tube(headTop, [0, 0.95, 0.39], 0.016, darkMetalMat)); // coluna de direção
    const bar = tube([-0.3, 0.97, 0.385], [0.3, 0.97, 0.385], 0.0115, darkMetalMat);
    add(bar, 'PopHandlebar');
    [-1, 1].forEach((s) => {
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.0165, 0.0165, 0.1, 12), rubberMat);
      grip.rotation.z = Math.PI / 2;
      grip.position.set(s * 0.285, 0.97, 0.385);
      add(grip);
      // manetes de freio/embreagem
      add(tube([s * 0.215, 0.975, 0.4], [s * 0.15, 0.97, 0.47], 0.004, chromeMat));
    });

    // Retrovisores
    [-1, 1].forEach((s) => {
      add(tube([s * 0.265, 0.975, 0.385], [s * 0.3, 1.0, 0.36], 0.0055, chromeMat));
      const mirror = new THREE.Mesh(new THREE.SphereGeometry(0.044, 16, 12), blackPlasticMat);
      mirror.scale.set(1, 0.72, 0.28);
      mirror.position.set(s * 0.31, 1.01, 0.355);
      mirror.rotation.y = -s * 0.3;
      add(mirror);
    });

    // Capa do guidão + farol
    add(rbox(0.27, 0.12, 0.17, 0.045, redMat, [0, 0.94, 0.4], [-0.12, 0, 0]), 'PopHeadlightCover');
    const headlight = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 14), lensMat);
    headlight.scale.set(1, 0.95, 0.55);
    headlight.position.set(0, 0.885, 0.49);
    add(headlight, 'PopHeadlight');
    const headlightRing = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.007, 8, 24), chromeMat);
    headlightRing.position.set(0, 0.885, 0.505);
    add(headlightRing);

    // Painel/velocímetro
    const dash = rbox(0.13, 0.05, 0.075, 0.018, blackPlasticMat, [0, 1.0, 0.345], [-0.35, 0, 0]);
    add(dash);

    // Paralama dianteiro (arco aberto sobre a roda)
    const frontFender = new THREE.Mesh(
      new THREE.CylinderGeometry(R + 0.026, R + 0.026, 0.1, 28, 1, true, 0.22, 1.85),
      redMat
    );
    (frontFender.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    frontFender.rotation.z = Math.PI / 2;
    frontFender.position.set(0, R, frontAxleZ);
    add(frontFender, 'PopFrontFender');

    // ─── PROTETOR DE PERNAS / PISADA BAIXA ──────────────────────────────────
    add(rbox(0.31, 0.5, 0.045, 0.02, redMat, [0, 0.56, 0.355], [-0.2, 0, 0]), 'PopLegShield');
    add(rbox(0.38, 0.035, 0.34, 0.015, blackPlasticMat, [0, 0.275, 0.11]), 'PopFloorboard');
    [-1, 1].forEach((s) => {
      add(rbox(0.035, 0.1, 0.4, 0.014, redMat, [s * 0.185, 0.31, 0.1]));
      // apoio de pés
      add(tube([s * 0.19, 0.31, -0.03], [s * 0.24, 0.31, -0.03], 0.009, darkMetalMat));
    });

    // ─── QUADRO UNDERBONE, MOTOR, ESCAPE ────────────────────────────────────
    add(tube([0, 0.8, 0.41], [0, 0.37, 0.02], 0.026, darkMetalMat), 'PopFrameSpine');
    add(tube([0, 0.37, 0.02], [0, 0.4, -0.38], 0.022, darkMetalMat));
    [-0.065, 0.065].forEach((x) => {
      add(tube([x, 0.62, -0.1], [x, 0.43, -0.34], 0.012, darkMetalMat));
    });

    const crankcase = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.24, 0.3, 4, 0.04), engineMat);
    crankcase.position.set(0, 0.3, -0.1);
    add(crankcase, 'PopEngine');
    [-1, 1].forEach((s) => {
      const cover = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.03, 20), engineMat);
      cover.rotation.z = Math.PI / 2;
      cover.position.set(s * 0.115, 0.3, -0.17);
      add(cover);
    });
    const cylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.058, 0.16, 18), engineMat);
    cylinder.position.set(0, 0.44, 0.06);
    cylinder.rotation.x = 1.2;
    add(cylinder, 'PopCylinder');
    // Aletas de arrefecimento do cilindro
    for (let i = 0; i < 4; i++) {
      const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.006, 18), darkMetalMat);
      fin.position.set(0, 0.43 + i * 0.012, 0.045 + i * 0.037);
      fin.rotation.x = 1.2;
      add(fin);
    }
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 18), darkMetalMat);
    head.position.set(0, 0.5, 0.11);
    head.rotation.x = 1.2;
    add(head);

    // Escapamento (lado direito da moto = -X)
    const header = tube([-0.035, 0.38, 0.12], [-0.13, 0.25, -0.1], 0.013, chromeMat);
    add(header);
    add(tube([-0.13, 0.25, -0.1], [-0.15, 0.26, -0.3], 0.013, chromeMat));
    const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.043, 0.36, 18), chromeMat);
    muffler.rotation.x = Math.PI / 2;
    muffler.position.set(-0.155, 0.27, -0.52);
    muffler.rotation.y = 0.04;
    add(muffler, 'PopMuffler');
    const mufflerShield = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.052, 0.3, 16, 1, true, 0, Math.PI),
      darkMetalMat
    );
    (mufflerShield.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    mufflerShield.rotation.x = Math.PI / 2;
    mufflerShield.rotation.z = Math.PI / 2;
    mufflerShield.position.set(-0.155, 0.29, -0.52);
    add(mufflerShield);
    const mufflerTip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.04, 14), darkMetalMat);
    mufflerTip.rotation.x = Math.PI / 2;
    mufflerTip.position.set(-0.155, 0.27, -0.71);
    add(mufflerTip);

    // Transmissão: corrente + coroa e protetor
    add(tube([0.085, 0.3, -0.17], [0.085, R, rearAxleZ], 0.01, darkMetalMat));
    const chainGuard = rbox(0.022, 0.05, 0.4, 0.008, blackPlasticMat, [0.105, 0.285, -0.4]);
    add(chainGuard);

    // ─── BALANÇA TRASEIRA E AMORTECEDORES ───────────────────────────────────
    [-0.085, 0.085].forEach((x) => {
      add(tube([x, 0.31, -0.2], [x, R, rearAxleZ], 0.015, darkMetalMat));
      add(tube([x, 0.34, -0.55], [x * 1.1, 0.62, -0.42], 0.012, darkMetalMat)); // haste do amortecedor
      const spring = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 10), darkMetalMat);
      spring.position.set(x * 1.07, 0.5, -0.47);
      spring.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(x * 0.1, 0.28, 0.13).normalize()
      );
      add(spring);
    });

    // ─── CARENAGENS LATERAIS, BANCO, TAMPA TRASEIRA ─────────────────────────
    // Tanque / tampa frontal do banco
    add(rbox(0.22, 0.12, 0.3, 0.05, redMat, [0, 0.69, 0.06], [-0.05, 0, 0]), 'PopTank');
    // Tampa de combustível
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.012, 14), chromeMat);
    cap.position.set(0, 0.757, 0.07);
    add(cap);

    // Carenagens laterais sob o banco
    [-1, 1].forEach((s) => {
      add(rbox(0.045, 0.2, 0.5, 0.02, redMat, [s * 0.13, 0.57, -0.3], [0, 0, s * 0.08]), 'PopSideCover');
    });

    // Banco (assento)
    add(rbox(0.285, 0.075, 0.62, 0.032, seatMat, [0, 0.725, -0.31], [0.04, 0, 0]), 'PopSeat');
    // Base do banco (cinza escuro)
    add(rbox(0.26, 0.04, 0.55, 0.015, blackPlasticMat, [0, 0.675, -0.31]));

    // Rabeta / paralama traseiro
    add(rbox(0.19, 0.05, 0.28, 0.025, redMat, [0, 0.67, -0.74], [0.38, 0, 0]), 'PopTail');
    const rearFender = new THREE.Mesh(
      new THREE.CylinderGeometry(R + 0.022, R + 0.022, 0.1, 24, 1, true, 1.6, 0.95),
      redMat
    );
    rearFender.rotation.z = Math.PI / 2;
    rearFender.position.set(0, R, rearAxleZ);
    add(rearFender, 'PopRearFender');

    // Lanterna traseira + pisca + placa
    const taillight = rbox(0.12, 0.045, 0.04, 0.012, tailLensMat, [0, 0.665, -0.885], [0.35, 0, 0]);
    add(taillight, 'PopTaillight');
    const plate = rbox(0.2, 0.13, 0.008, 0.004, new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.5 }), [0, 0.5, -0.83], [-0.2, 0, 0]);
    add(plate, 'PopLicensePlate');
    [-1, 1].forEach((s) => {
      add(tube([s * 0.075, 0.62, -0.8], [s * 0.1, 0.6, -0.84], 0.004, chromeMat));
      const blinker = new THREE.Mesh(
        new THREE.SphereGeometry(0.02, 10, 8),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: new THREE.Color(0x92400e), emissiveIntensity: 0.45, roughness: 0.3 })
      );
      blinker.position.set(s * 0.105, 0.6, -0.845);
      add(blinker);
    });

    // Alça traseira
    add(tube([-0.1, 0.68, -0.52], [-0.1, 0.72, -0.78], 0.009, chromeMat));
    add(tube([0.1, 0.68, -0.52], [0.1, 0.72, -0.78], 0.009, chromeMat));
    add(tube([-0.1, 0.72, -0.78], [0.1, 0.72, -0.78], 0.009, chromeMat));

    // Cavalete lateral (lado esquerdo da moto = +X) recolhido
    add(tube([0.14, 0.23, -0.18], [0.2, 0.15, -0.27], 0.009, darkMetalMat), 'PopSideStand');

    // Emblema "POP 110i" lateral (placa de logo simples)
    [-1, 1].forEach((s) => {
      const badge = rbox(0.004, 0.034, 0.15, 0.002, chromeMat, [s * 0.158, 0.58, -0.3], [0, 0, s * 0.08]);
      add(badge);
    });

    root.userData = {
      isAppliance: true,
      isCabinCargoMoto: true,
      applianceRoot: root,
      name: `${POP_110I_SPECS.name} (Moto no Interior)`,
      category: '🛵 Carga Interna • Moto',
      barProfile: `${Math.round(POP_110I_SPECS.lengthM * 1000)} × ${Math.round(POP_110I_SPECS.widthM * 1000)} × ${Math.round(POP_110I_SPECS.heightM * 1000)} mm · Entre-eixos ${Math.round(POP_110I_SPECS.wheelbaseM * 1000)} mm`,
      material: 'Honda Pop 110i · Motor 109,1 cc 4T SOHC · Aro 17" (60/100) · Banco 765 mm',
      capacity: `${POP_110I_SPECS.weightKg} kg (seca abastecida)`,
      purpose: 'Moto transportada no corredor central da Doblò, representada em escala real 1:1.',
    };

    return root;
  }
}
