import * as THREE from 'three';
import { ShowerTentConfig } from '../types/showerTent';
import { AwningSide } from '../types/awning';
import { buildMetalonCapMesh } from './metalon/MetalonRectGeometry';

/**
 * Sistema 3D do Banheiro Dobrável Overland (Cabine de Banho Retrátil).
 * Montado sempre no lado OPOSTO ao Toldo na longarina lateral do rack.
 * Possui 2 pivôs (dianteiro e traseiro) que dobram ambos os braços para dentro
 * (guardados juntos dentro da bolsa protetora em PVC 1000D quando fechado)
 * e abrem a 90° dos dois lados formando a cabine quadrada com cortina até o solo.
 */
export class ShowerTentSystem {
  public group: THREE.Group;
  private meshesGroup: THREE.Group;
  private config: ShowerTentConfig;
  private awningSide: AwningSide;

  public baseY: number;
  public rackOffsetZ: number;
  public rackWidth: number;
  public rackLength: number;

  constructor(
    config: ShowerTentConfig,
    awningSide: AwningSide = 'passenger',
    baseY: number = 2.06,
    rackOffsetZ: number = 0.40,
    rackWidth: number = 1.40,
    rackLength: number = 1.80
  ) {
    this.config = { ...config };
    this.awningSide = awningSide;
    this.baseY = baseY;
    this.rackOffsetZ = rackOffsetZ;
    this.rackWidth = rackWidth;
    this.rackLength = rackLength;

    this.group = new THREE.Group();
    this.meshesGroup = new THREE.Group();
    this.group.add(this.meshesGroup);

    this.build();
  }

  public getMountSide(): 'passenger' | 'driver' {
    if (this.config.side === 'passenger' || this.config.side === 'driver') {
      return this.config.side;
    }
    return this.awningSide === 'driver' ? 'passenger' : 'driver';
  }

  public setConfig(config: Partial<ShowerTentConfig>, awningSide?: AwningSide) {
    this.config = { ...this.config, ...config };
    if (awningSide !== undefined) {
      this.awningSide = awningSide;
    }
    this.build();
  }

  public build() {
    while (this.meshesGroup.children.length > 0) {
      const child = this.meshesGroup.children[0] as THREE.Mesh;
      this.meshesGroup.remove(child);
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
        else child.material.dispose();
      }
    }

    if (!this.config.enabled) return;

    const mountSide = this.getMountSide();
    const sideSign = mountSide === 'passenger' ? -1 : 1; // Passageiro = -X, Motorista = +X

    const widthM = Math.max(0.80, Math.min(1.40, (this.config.widthMm || 1000) / 1000));
    const extM = widthM; // Cabine quadrada: braços dobram exatamente no comprimento da largura da bolsa
    const progress = this.config.openProgress !== undefined
      ? Math.max(0, Math.min(1, this.config.openProgress))
      : (this.config.isOpen ? 1.0 : 0.0);

    const rackOuterX = sideSign * (this.rackWidth / 2);
    const bracketStandoff = 0.022;
    const caseW = 0.11;
    const caseH = 0.11;
    const caseL = widthM + 0.05; // +50mm de folga para zíper e ponteiras na bolsa
    const mountX = rackOuterX + sideSign * (bracketStandoff + caseW / 2);
    const maxOffsetZ = Math.max(0, (this.rackLength - caseL) / 2);
    const clampedOffsetZ = Math.max(-maxOffsetZ, Math.min(maxOffsetZ, (this.config.offsetZMm || 0) / 1000));
    const caseCenterZ = this.rackOffsetZ + clampedOffsetZ;
    const caseY = this.baseY + 0.055;

    const metalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.35 });
    const pinMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.25 });
    const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.35 });
    const caseMat = new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.2, roughness: 0.8 });
    const strapMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65 });
    const capMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.15, roughness: 0.75 });

    // 1. Bolsa Protetora PVC 1000D quando fechado (ou ocultável para inspeção)
    if (progress <= 0.005 && !this.config.hideCover) {
      const bagGeo = new THREE.BoxGeometry(caseW, caseH, caseL);
      const bagMesh = new THREE.Mesh(bagGeo, caseMat);
      bagMesh.position.set(mountX, caseY, caseCenterZ);
      bagMesh.castShadow = true;
      bagMesh.receiveShadow = true;
      bagMesh.userData = {
        isShowerTent: true,
        isShowerBag: true,
        partLabel: `Bolsa do Banheiro Dobrável (${Math.round(caseL * 1000)}×110×110mm)`
      };
      this.meshesGroup.add(bagMesh);

      // 2 Cintas de retenção da bolsa
      [-caseL * 0.3, caseL * 0.3].forEach((dz) => {
        const strapGeo = new THREE.BoxGeometry(caseW + 0.005, caseH + 0.005, 0.028);
        const strap = new THREE.Mesh(strapGeo, strapMat);
        strap.position.set(mountX, caseY, caseCenterZ + dz);
        this.meshesGroup.add(strap);
      });
    }

    // 2. 2 Suportes reforçados em "L" fixando a base ao rack
    [-widthM * 0.35, widthM * 0.35].forEach((dz) => {
      const hArm = new THREE.Mesh(
        new THREE.BoxGeometry(bracketStandoff + caseW * 0.5, 0.006, 0.045),
        darkMetalMat
      );
      hArm.position.set(
        rackOuterX + sideSign * ((bracketStandoff + caseW * 0.5) / 2),
        this.baseY + 0.003,
        caseCenterZ + dz
      );
      this.meshesGroup.add(hArm);

      const vArm = new THREE.Mesh(
        new THREE.BoxGeometry(0.006, 0.055, 0.045),
        darkMetalMat
      );
      vArm.position.set(
        mountX - sideSign * (caseW * 0.25),
        this.baseY + 0.03,
        caseCenterZ + dz
      );
      this.meshesGroup.add(vArm);
    });

    // 3. Barra Base Fixa (Backbone 30×30mm) com 2 pivôs (traseiro e dianteiro)
    const backboneGeo = new THREE.BoxGeometry(0.030, 0.030, widthM);
    const backbone = new THREE.Mesh(backboneGeo, darkMetalMat);
    backbone.position.set(mountX - sideSign * 0.020, this.baseY + 0.025, caseCenterZ);
    backbone.userData = { isShowerTent: true, isShowerProfile: true, partLabel: 'Barra Base Fixa Banheiro 30×30mm' };
    this.meshesGroup.add(backbone);

    const pivotRearZ = caseCenterZ - widthM / 2 + 0.025;
    const pivotFrontZ = caseCenterZ + widthM / 2 - 0.025;
    const pivotX = mountX + sideSign * 0.005;
    const armRadius = 0.011; // Tubo redondo Ø22mm

    // Os 2 braços dobram em 2 etapas sequenciais:
    // - Etapa 1 (0% -> 50%): Braço traseiro (nível inferior) abre de 0° até 90° enquanto o dianteiro permanece fechado
    // - Etapa 2 (50% -> 100%): Braço dianteiro (nível superior +24mm) abre de 0° até 90°
    const rearArmY = this.baseY + 0.025;
    const frontArmY = rearArmY + 0.024;
    const rearProgress = Math.min(1, progress * 2);
    const frontProgress = Math.max(0, Math.min(1, (progress - 0.5) * 2));
    const rearOpenAngle = rearProgress * (Math.PI / 2);
    const frontOpenAngle = frontProgress * (Math.PI / 2);

    const rearDirX = sideSign * Math.sin(rearOpenAngle);
    const rearDirZ = Math.cos(rearOpenAngle); // 0 -> +Z (para dentro), PI/2 -> 0
    const frontDirX = sideSign * Math.sin(frontOpenAngle);
    const frontDirZ = -Math.cos(frontOpenAngle); // 0 -> -Z (para dentro), PI/2 -> 0

    const rearPivotPt = new THREE.Vector3(pivotX, rearArmY, pivotRearZ);
    const rearTipPt = new THREE.Vector3(pivotX + rearDirX * extM, rearArmY, pivotRearZ + rearDirZ * extM);

    const frontPivotPt = new THREE.Vector3(pivotX, frontArmY, pivotFrontZ);
    const frontTipPt = new THREE.Vector3(pivotX + frontDirX * extM, frontArmY, pivotFrontZ + frontDirZ * extM);

    // Pinos dos 2 pivôs
    [pivotRearZ, pivotFrontZ].forEach((pz, pIdx) => {
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.065, 12), pinMat);
      pin.position.set(pivotX, (rearArmY + frontArmY) / 2, pz);
      pin.userData = { isShowerTent: true, partLabel: `Pivô Dobrável #${pIdx + 1}` };
      this.meshesGroup.add(pin);
    });

    const buildArmMesh = (startPt: THREE.Vector3, endPt: THREE.Vector3, label: string, isRear: boolean) => {
      const armGeo = new THREE.CylinderGeometry(armRadius, armRadius, extM, 14);
      armGeo.rotateX(Math.PI / 2);
      const mesh = new THREE.Mesh(armGeo, metalMat);
      mesh.position.copy(startPt).add(endPt).multiplyScalar(0.5);
      mesh.lookAt(endPt);
      mesh.castShadow = true;
      mesh.userData = {
        isShowerTent: true,
        isShowerArm: true,
        isRearArm: isRear,
        partLabel: label
      };

      const cap = buildMetalonCapMesh(armRadius * 2, armRadius * 2, 0.003, capMat, { centered: true });
      cap.position.set(0, 0, extM / 2 + 0.001);
      mesh.add(cap);
      this.meshesGroup.add(mesh);
    };

    if (progress > 0.005 || this.config.hideCover) {
      buildArmMesh(rearPivotPt, rearTipPt, 'Braço Dobrável Traseiro (Ø22mm)', true);
      buildArmMesh(frontPivotPt, frontTipPt, 'Braço Dobrável Dianteiro (Ø22mm)', false);
    }

    // 4. Cortina / Cabine de Banho suspensa por 4 alças com fivelas (150mm abaixo dos braços)
    if (progress > 0.08) {
      const fabricMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(this.config.fabricColor || '#374151'),
        roughness: 0.9,
        metalness: 0.02,
        side: THREE.DoubleSide
      });

      const strapDrop = 0.15; // 150mm de alça regulável abaixo da haste traseira
      const topY = rearArmY - strapDrop;
      const innerInset = 0.12; // 120mm de recuo da carroceria para a cortina cair livre
      const rearInnerPt = rearPivotPt.clone().lerp(rearTipPt, innerInset / extM);
      const frontInnerPt = frontPivotPt.clone().lerp(frontTipPt, innerInset / extM);
      const rearOuterPt = rearPivotPt.clone().lerp(rearTipPt, 0.96);
      const frontOuterPt = frontPivotPt.clone().lerp(frontTipPt, 0.96);

      // 4 alças verticais com fivelas envolvendo o tubo correspondente (traseiro em rearArmY, dianteiro em frontArmY) até topY
      [rearInnerPt, frontInnerPt, rearOuterPt, frontOuterPt].forEach((cornerPt, cIdx) => {
        const armCenterY = cornerPt.y;
        const strapTopY = armCenterY + armRadius + 0.002; // abraça o topo do tubo
        const actualStrapLen = Math.max(0.05, strapTopY - topY);
        const strapGeo = new THREE.BoxGeometry(0.022, actualStrapLen, 0.024);
        const strap = new THREE.Mesh(strapGeo, strapMat);
        strap.position.set(cornerPt.x, (strapTopY + topY) / 2, cornerPt.z);
        strap.userData = { isShowerTent: true, partLabel: `Alça de Suspensão c/ Fivela #${cIdx + 1}` };
        this.meshesGroup.add(strap);
      });

      const dropHeight = Math.max(0.10, (topY - 0.03) * Math.min(1, (progress - 0.08) / 0.92));
      const bottomY = topY - dropHeight;
      const wallCenterY = (topY + bottomY) / 2;

      const addWall = (p1: THREE.Vector3, p2: THREE.Vector3, label: string) => {
        const len = Math.hypot(p2.x - p1.x, p2.z - p1.z);
        if (len < 0.05 || dropHeight < 0.05) return;
        const geo = new THREE.PlaneGeometry(len, dropHeight);
        const mesh = new THREE.Mesh(geo, fabricMat);
        mesh.position.set((p1.x + p2.x) / 2, wallCenterY, (p1.z + p2.z) / 2);
        const angle = Math.atan2(p2.x - p1.x, p2.z - p1.z);
        mesh.rotation.y = angle + Math.PI / 2;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData = { isShowerTent: true, isShowerFabric: true, partLabel: label };
        this.meshesGroup.add(mesh);
      };

      // Parede Traseira, Parede Dianteira, Parede Externa (porta com zíper) e Parede Interna (junto ao carro)
      addWall(rearInnerPt, rearOuterPt, 'Parede Traseira do Banheiro');
      addWall(frontInnerPt, frontOuterPt, 'Parede Dianteira do Banheiro');
      addWall(rearOuterPt, frontOuterPt, 'Parede Externa com Zíper de Entrada');
      addWall(rearInnerPt, frontInnerPt, 'Parede Interna junto ao Veículo');
    }
  }
}
