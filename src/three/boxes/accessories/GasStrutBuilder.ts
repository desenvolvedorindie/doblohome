import * as THREE from 'three';
import { InternalBoxItem } from '../../../types';

export interface GasStrutOptions {
  forceN?: number; // Ex: 60N, 80N, 100N, 120N
  label?: string;
  extendedLengthM?: number; // Comprimento total aberto (ex: 0.220m)
  strokeLengthM?: number;   // Curso da haste (ex: 0.080m)
  isOpen?: boolean;
  baseNormal?: THREE.Vector3; // Normal da superfície onde a base do pistão é parafusada
  doorNormal?: THREE.Vector3; // Normal da superfície da porta/tampa onde a haste é parafusada
}

/**
 * Construtor 3D para Pistões a Gás Pneumáticos (Gas Strut / Amortecedores)
 * Usado em portas basculantes de armários aéreos e tampas de baú campervan.
 */
export class GasStrutBuilder {
  private static sharedCylinderMat: THREE.MeshStandardMaterial | null = null;
  private static sharedRodMat: THREE.MeshStandardMaterial | null = null;
  private static sharedBracketMat: THREE.MeshStandardMaterial | null = null;

  private static getMaterials() {
    if (!this.sharedCylinderMat) {
      this.sharedCylinderMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b, // Preto acetinado do corpo cilíndrico
        metalness: 0.35,
        roughness: 0.65
      });
      this.sharedRodMat = new THREE.MeshStandardMaterial({
        color: 0xf8fafc, // Aço cromado polido brilhante da haste
        metalness: 0.98,
        roughness: 0.10
      });
      this.sharedBracketMat = new THREE.MeshStandardMaterial({
        color: 0xd8e0e8, // Suporte de fixação inox
        metalness: 0.92,
        roughness: 0.25
      });
    }
    return {
      cylinderMat: this.sharedCylinderMat,
      rodMat: this.sharedRodMat,
      bracketMat: this.sharedBracketMat
    };
  }

  /**
   * Constrói 1 pistão a gás pneumático orientado verticalmente/inclinado.
   */
  public static createGasStrutMesh(
    box: InternalBoxItem,
    options: GasStrutOptions = {}
  ): THREE.Group {
    const { cylinderMat, rodMat, bracketMat } = this.getMaterials();
    const group = new THREE.Group();
    group.name = `GasStrut_${box.id}`;

    const force = options.forceN || 80;
    const isOpen = Boolean(options.isOpen);
    const strokeM = options.strokeLengthM || 0.070;
    const bodyLengthM = 0.120; // 120mm corpo cilíndrico
    const cylinderRadius = 0.007; // 14mm diâmetro
    const rodRadius = 0.003;     // 6mm diâmetro

    // A extensão da haste varia conforme a abertura
    const currentExtensionM = isOpen ? strokeM : strokeM * 0.15;
    const totalLengthM = bodyLengthM + currentExtensionM;

    // 1. Corpo Cilíndrico Pressurizado (Preto acetinado)
    const cylinderGeo = new THREE.CylinderGeometry(cylinderRadius, cylinderRadius, bodyLengthM, 16);
    const cylinderMesh = new THREE.Mesh(cylinderGeo, cylinderMat);
    cylinderMesh.position.set(0, bodyLengthM / 2, 0);
    group.add(cylinderMesh);

    // Terminal olhal esférico da base fixa
    const baseJointGeo = new THREE.SphereGeometry(0.006, 12, 12);
    const baseJoint = new THREE.Mesh(baseJointGeo, bracketMat);
    baseJoint.position.set(0, 0, 0);
    group.add(baseJoint);

    // Chapa de fixação na carcaça
    const baseBracketGeo = new THREE.BoxGeometry(0.016, 0.002, 0.024);
    const baseBracket = new THREE.Mesh(baseBracketGeo, bracketMat);
    baseBracket.position.set(0, -0.002, 0);
    group.add(baseBracket);

    // 2. Haste Deslizante Cromada Telescópica
    const rodTotalLength = strokeM + 0.020;
    const rodGeo = new THREE.CylinderGeometry(rodRadius, rodRadius, rodTotalLength, 14);
    const rodMesh = new THREE.Mesh(rodGeo, rodMat);
    rodMesh.position.set(0, bodyLengthM + currentExtensionM / 2, 0);
    group.add(rodMesh);

    // Terminal olhal da haste (fixado na porta/tampa)
    const topJointGeo = new THREE.SphereGeometry(0.0055, 12, 12);
    const topJoint = new THREE.Mesh(topJointGeo, bracketMat);
    topJoint.position.set(0, bodyLengthM + currentExtensionM, 0);
    group.add(topJoint);

    // Chapa de fixação na porta/tampa
    const topBracketGeo = new THREE.BoxGeometry(0.014, 0.002, 0.020);
    const topBracket = new THREE.Mesh(topBracketGeo, bracketMat);
    topBracket.position.set(0, bodyLengthM + currentExtensionM + 0.002, 0);
    group.add(topBracket);

    const partLabel = options.label || `Pistão a Gás Pneumático ${force}N para Porta Basculante`;

    group.userData = {
      isHardware: true,
      partLabel,
      name: `Pistão a Gás ${force}N Pneumático Amortecedor`,
      category: '🔩 Ferragens Marítimas & Camper',
      purpose: 'Sustentação e amortecimento com amortecedor a gás para abertura suave da tampa/porta',
      moduleName: box.name,
      boxId: box.id,
      hardwareType: 'gas_strut',
      forceN: force
    };

    return group;
  }

  /**
   * Constrói 1 pistão a gás pneumático conectado exatamente entre dois pontos 3D:
   * `pBase` (carcaça/lateral interna) e `pDoor` (face interna da porta/tampa).
   */
  public static createGasStrutBetweenPoints(
    box: InternalBoxItem,
    pBase: THREE.Vector3,
    pDoor: THREE.Vector3,
    options: GasStrutOptions = {}
  ): THREE.Group {
    const { cylinderMat, rodMat, bracketMat } = this.getMaterials();
    const group = new THREE.Group();
    group.name = `GasStrut_${box.id}`;

    const force = options.forceN || 80;
    const relDoor = new THREE.Vector3().subVectors(pDoor, pBase);
    const dist = Math.max(0.06, relDoor.length());
    const dir = relDoor.clone().normalize();

    const cylinderRadius = 0.0065;
    const rodRadius = 0.003;
    const bodyLengthM = Math.min(dist * 0.56, 0.14);
    const rodLengthM = Math.max(0.015, dist - bodyLengthM);

    // Subgrupo rotacionado ao longo do eixo do pistão (corpo + haste + olhais)
    const strutAxisGroup = new THREE.Group();
    strutAxisGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);

    // 1. Corpo Cilíndrico Pressurizado (Preto acetinado) a partir da base (0 -> bodyLengthM)
    const cylinderMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(cylinderRadius, cylinderRadius, bodyLengthM, 16),
      cylinderMat
    );
    cylinderMesh.position.set(0, bodyLengthM / 2, 0);
    strutAxisGroup.add(cylinderMesh);

    // Terminal olhal esférico na base
    const baseJoint = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 12, 12), bracketMat);
    strutAxisGroup.add(baseJoint);

    // 2. Haste Cromada Telescópica (bodyLengthM -> dist)
    const rodMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(rodRadius, rodRadius, rodLengthM, 14),
      rodMat
    );
    rodMesh.position.set(0, bodyLengthM + rodLengthM / 2, 0);
    strutAxisGroup.add(rodMesh);

    // Terminal olhal na porta/tampa
    const topJoint = new THREE.Mesh(new THREE.SphereGeometry(0.005, 12, 12), bracketMat);
    topJoint.position.set(0, dist, 0);
    strutAxisGroup.add(topJoint);

    group.add(strutAxisGroup);

    // Chapas de fixação orientadas rente às superfícies da madeira (carcaça e porta)
    const up = new THREE.Vector3(0, 1, 0);
    const baseN = (options.baseNormal ? options.baseNormal.clone().normalize() : dir.clone());
    const baseBracket = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.002, 0.022), bracketMat);
    baseBracket.quaternion.setFromUnitVectors(up, baseN);
    baseBracket.position.copy(baseN).multiplyScalar(-0.001);
    group.add(baseBracket);

    const doorN = (options.doorNormal ? options.doorNormal.clone().normalize() : dir.clone().negate());
    const topBracket = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.002, 0.020), bracketMat);
    topBracket.quaternion.setFromUnitVectors(up, doorN);
    topBracket.position.copy(relDoor).addScaledVector(doorN, -0.001);
    group.add(topBracket);

    group.position.copy(pBase);

    const partLabel = options.label || `Pistão a Gás Pneumático ${force}N para Porta Basculante`;
    group.userData = {
      isHardware: true,
      partLabel,
      name: `Pistão a Gás ${force}N Pneumático Amortecedor`,
      category: '🔩 Ferragens Marítimas & Camper',
      purpose: 'Sustentação e amortecimento com amortecedor a gás para abertura suave da tampa/porta',
      moduleName: box.name,
      boxId: box.id,
      hardwareType: 'gas_strut',
      forceN: force
    };

    return group;
  }
}
