import * as THREE from 'three';
import { MaterialLibrary } from './Materials';

export interface UClampBracketOptions {
  label?: string;
  profileSpec?: string;
  isSubchassis?: boolean;
  boltSpacing?: number;
  depth?: number;
  plateThickness?: number;
  dip?: number;
  frameMat?: THREE.Material;
}

/**
 * Construtor da Presilha em U com 2 Parafusos para fixação na calha/longarina do teto da Fiat Doblò.
 * Substitui o bloco primitivo genérico de sapata por um conjunto mecânico fotorrealista com:
 * 1. Assento/calço superior de apoio sob o perfil 40x40
 * 2. Dois parafusos verticais M8 zincados/inox com rosca
 * 3. Uma única presilha estampada em chapa de aço curvada em U com abas perfuradas (na parte inferior)
 * 4. Arruelas planas e porcas sextavadas travantes inferiores sob as abas da presilha
 */
export class UClampBracketBuilder {
  private static cachedClampGeo: THREE.BufferGeometry | null = null;
  private static cachedSaddleGeo: THREE.BufferGeometry | null = null;
  private static cachedBoltGeo: THREE.BufferGeometry | null = null;
  private static cachedWasherGeo: THREE.BufferGeometry | null = null;
  private static cachedNutGeo: THREE.BufferGeometry | null = null;
  private static cachedCollarGeo: THREE.BufferGeometry | null = null;
  private static cachedHitboxGeo: THREE.BufferGeometry | null = null;

  private static clampMat: THREE.MeshStandardMaterial | null = null;
  private static boltMat: THREE.MeshStandardMaterial | null = null;
  private static saddleMat: THREE.MeshStandardMaterial | null = null;

  private static initMaterials() {
    if (!this.clampMat) {
      this.clampMat = new THREE.MeshStandardMaterial({
        color: 0x1c1f26,
        metalness: 0.72,
        roughness: 0.32,
        name: 'UClampBlackSteel'
      });
    }
    if (!this.boltMat) {
      this.boltMat = new THREE.MeshStandardMaterial({
        color: 0xd8d8dc,
        metalness: 0.88,
        roughness: 0.20,
        name: 'UClampSilverBolt'
      });
    }
    if (!this.saddleMat) {
      this.saddleMat = new THREE.MeshStandardMaterial({
        color: 0x181a20,
        metalness: 0.60,
        roughness: 0.38,
        name: 'UClampUpperSaddle'
      });
    }
  }

  /**
   * Constrói o Mesh composto da Presilha em U com 2 Parafusos.
   * A origem do mesh (0, 0, 0) fica no centro geométrico da fixação (Y = 0 correspondente ao centro da sapata antiga).
   * A face superior do calço fica em Y = +0.030m (encostando na face inferior da longarina do rack).
   */
  static create(options: UClampBracketOptions = {}): THREE.Mesh {
    this.initMaterials();

    const boltSpacing = options.boltSpacing ?? 0.052; // 52mm entre centros dos parafusos
    const depth = options.depth ?? 0.034;             // 34mm de profundidade (ao longo de Z)
    const t = options.plateThickness ?? 0.0035;       // 3.5mm espessura da chapa de aço
    const dip = options.dip ?? 0.018;                 // 18mm de profundidade do berço em U
    const halfSpan = boltSpacing / 2 + 0.011;          // 37mm meia-largura das orelhas da chapa
    const flatHalf = boltSpacing / 2 - 0.008;          // 18mm início da transição curvada

    const label = options.label ?? 'Presilha em U / Sapata com 2 Parafusos';
    const profileSpec = options.profileSpec ?? 'Presilha em U c/ 2 Parafusos M8 e Porcas Travantes';
    const isSubchassis = options.isSubchassis ?? true;

    // 1. Geometria da ÚNICA Chapa Curvada da Presilha em U (na parte inferior)
    const earY = -0.016; // Nível das orelhas da chapa (46mm abaixo da barra do rack)
    if (!this.cachedClampGeo) {
      const shape = new THREE.Shape();
      shape.moveTo(-halfSpan, 0);
      shape.lineTo(-flatHalf, 0);
      shape.bezierCurveTo(
        -flatHalf * 0.5, -dip * 0.85,
        -flatHalf * 0.2, -dip + t,
        0, -dip + t
      );
      shape.bezierCurveTo(
        flatHalf * 0.2, -dip + t,
        flatHalf * 0.5, -dip * 0.85,
        flatHalf, 0
      );
      shape.lineTo(halfSpan, 0);
      shape.lineTo(halfSpan, -t);
      shape.lineTo(flatHalf, -t);
      shape.bezierCurveTo(
        flatHalf * 0.5, -dip * 0.85 - t * 0.5,
        flatHalf * 0.2, -dip,
        0, -dip
      );
      shape.bezierCurveTo(
        -flatHalf * 0.2, -dip,
        -flatHalf * 0.5, -dip * 0.85 - t * 0.5,
        -flatHalf, -t
      );
      shape.lineTo(-halfSpan, -t);
      shape.closePath();

      const extrudeSettings: THREE.ExtrudeGeometryOptions = {
        depth: depth,
        bevelEnabled: true,
        bevelThickness: 0.001,
        bevelSize: 0.001,
        bevelSegments: 2,
        steps: 1
      };

      const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
      geo.computeBoundingBox();
      const bb = geo.boundingBox!;
      const cX = (bb.max.x + bb.min.x) / 2;
      const cZ = (bb.max.z + bb.min.z) / 2;
      // Posiciona as orelhas diretamente no nível inferior correto (Y = earY)
      geo.translate(-cX, earY, -cZ);
      this.cachedClampGeo = geo;
    }

    const clampMat = this.clampMat!;
    const boltMat = this.boltMat!;
    const saddleMat = this.saddleMat!;

    // Cria o mesh principal baseado na ÚNICA chapa da presilha em U
    const mainMesh = new THREE.Mesh(this.cachedClampGeo, clampMat);
    mainMesh.castShadow = true;
    mainMesh.receiveShadow = true;

    // Metadados para interoperabilidade com o motor de física/sustentação
    mainMesh.userData = {
      isBar: true,
      barLength: 0.08,
      barLabel: label,
      profileSpec: profileSpec,
      isSubchassis: isSubchassis,
      isBaseAnchor: true
    };

    // 2. Calço / Assento Superior de Apoio (Upper Saddle) sob a barra do rack
    if (!this.cachedSaddleGeo) {
      const saddleW = halfSpan * 2 - 0.004; // ~70mm
      const saddleH = 0.008; // 8mm
      const saddleD = depth + 0.004; // 38mm
      this.cachedSaddleGeo = new THREE.BoxGeometry(saddleW, saddleH, saddleD);
    }
    const saddleMesh = new THREE.Mesh(this.cachedSaddleGeo, saddleMat);
    // Face superior em Y = +0.030 (toca na face inferior da barra do rack)
    saddleMesh.position.set(0, 0.030 - 0.004, 0);
    saddleMesh.castShadow = true;
    mainMesh.add(saddleMesh);

    // 2.1 Colares superiores guias dos parafusos
    if (!this.cachedCollarGeo) {
      this.cachedCollarGeo = new THREE.CylinderGeometry(0.0055, 0.0055, 0.003, 16);
    }
    const leftCollar = new THREE.Mesh(this.cachedCollarGeo, clampMat);
    leftCollar.position.set(-boltSpacing / 2, 0.030 - 0.008 - 0.0015, 0);
    mainMesh.add(leftCollar);

    const rightCollar = new THREE.Mesh(this.cachedCollarGeo, clampMat);
    rightCollar.position.set(boltSpacing / 2, 0.030 - 0.008 - 0.0015, 0);
    mainMesh.add(rightCollar);

    // 3. Os 2 Parafusos Verticais Rosqueados M8
    const boltLength = 0.068; // 68mm
    if (!this.cachedBoltGeo) {
      const boltRadius = 0.004; // M8
      this.cachedBoltGeo = new THREE.CylinderGeometry(boltRadius, boltRadius, boltLength, 16);
    }
    const boltY = 0.030 - boltLength / 2;

    const leftBolt = new THREE.Mesh(this.cachedBoltGeo, boltMat);
    leftBolt.position.set(-boltSpacing / 2, boltY, 0);
    leftBolt.castShadow = true;
    mainMesh.add(leftBolt);

    const rightBolt = new THREE.Mesh(this.cachedBoltGeo, boltMat);
    rightBolt.position.set(boltSpacing / 2, boltY, 0);
    rightBolt.castShadow = true;
    mainMesh.add(rightBolt);

    // 4. Arruelas planas e Porcas Sextavadas Inferiores sob as orelhas da presilha
    if (!this.cachedWasherGeo) {
      this.cachedWasherGeo = new THREE.CylinderGeometry(0.007, 0.007, 0.0015, 16);
    }
    if (!this.cachedNutGeo) {
      this.cachedNutGeo = new THREE.CylinderGeometry(0.0065, 0.0065, 0.0055, 6);
    }

    [-boltSpacing / 2, boltSpacing / 2].forEach(x => {
      // Arruela imediatamente sob a orelha da chapa em U
      const washerY = earY - t - 0.0015 / 2;
      const washer = new THREE.Mesh(this.cachedWasherGeo!, boltMat);
      washer.position.set(x, washerY, 0);
      mainMesh.add(washer);

      // Porca sextavada apertada sob a arruela
      const nutY = washerY - 0.0015 / 2 - 0.0055 / 2;
      const nut = new THREE.Mesh(this.cachedNutGeo!, boltMat);
      nut.position.set(x, nutY, 0);
      nut.castShadow = true;
      mainMesh.add(nut);
    });

    // 5. Hitbox para CollisionChecker (evita falsos positivos com a barra do rack)
    if (!this.cachedHitboxGeo) {
      this.cachedHitboxGeo = new THREE.BoxGeometry(0.060, 0.056, 0.040);
    }
    const hitbox = new THREE.Mesh(this.cachedHitboxGeo);
    hitbox.name = '__hitbox';
    hitbox.visible = false;
    hitbox.position.set(0, -0.002, 0);
    mainMesh.add(hitbox);

    return mainMesh;
  }
}
