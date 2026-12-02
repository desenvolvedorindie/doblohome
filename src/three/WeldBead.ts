import * as THREE from 'three';

/**
 * Construtor de Cordões de Solda 3D (Weld Beads)
 * Renderiza cordões de solda MIG/TIG contínuos nas quinas em esquadria 45°
 * e nas juntas em T entre travessas transversais e longarinas do rack.
 */
export class WeldBeadBuilder {
  private static beadMaterial: THREE.MeshStandardMaterial | null = null;
  /** Visibilidade global dos cordões de solda (aplicada também aos cordões recriados em rebuilds) */
  public static beadsVisible = true;

  /** Aplica a visibilidade global a todos os cordões de solda dentro de uma raiz */
  public static applyVisibility(root: THREE.Object3D, visible: boolean = this.beadsVisible) {
    root.traverse((o: any) => {
      if (o.userData?.isWeldBead) o.visible = visible;
    });
  }

  public static getMaterial(): THREE.MeshStandardMaterial {
    if (!this.beadMaterial) {
      this.beadMaterial = new THREE.MeshStandardMaterial({
        color: 0x94a3b8, // Tom prateado metálico de cordão de solda recém-feito/escovado
        roughness: 0.45,
        metalness: 0.88,
        bumpScale: 0.002,
        envMapIntensity: 1.3
      });
    }
    return this.beadMaterial;
  }

  /**
   * Cria um cordão de solda para quina em esquadria 45° (face superior e lateral externa)
   */
  public static createMiter45WeldBead(
    profileSize: number,
    angleY: number,
    corner?: 'FL' | 'FR' | 'RL' | 'RR'
  ): THREE.Group {
    const group = new THREE.Group();
    const mat = this.getMaterial();
    const beadRadius = profileSize * 0.07; // ~2.8mm para 40x40, ~2.1mm para 30x30
    const miterLen = profileSize * Math.SQRT2 * 0.98;

    // Se corner for explicitamente fornecido, mapeia o ângulo exato em radianos
    // Mantém compatibilidade com angleY direto quando corner não for passado
    let resolvedAngle = angleY;
    if (corner) {
      switch (corner) {
        case 'FL': resolvedAngle = Math.PI / 4; break;       // 45° (Dianteira Esquerda)
        case 'FR': resolvedAngle = 3 * Math.PI / 4; break;   // 135° (Dianteira Direita)
        case 'RL': resolvedAngle = -Math.PI / 4; break;      // -45° (Traseira Esquerda)
        case 'RR': resolvedAngle = -3 * Math.PI / 4; break;  // -135° (Traseira Direita)
      }
    }

    // 1. Cordão de solda superior diagonal na face de topo do tubo
    // No referencial local, o eixo X vai de -miterLen/2 (quina externa) até +miterLen/2 (quina interna)
    const topGeo = new THREE.CylinderGeometry(beadRadius, beadRadius, miterLen, 12);
    topGeo.rotateZ(Math.PI / 2);
    topGeo.scale(1, 0.65, 1.25); // formato abaulado com relevo
    const topBead = new THREE.Mesh(topGeo, mat);
    topBead.position.y = profileSize / 2 + beadRadius * 0.35;
    topBead.castShadow = true;
    group.add(topBead);

    // 2. Cordão de solda vertical exatamente na quina externa do encontro em 45°
    // No eixo X local em -miterLen/2, que rotacionado projeta exatamente na aresta externa (90° apex)
    const vertGeo = new THREE.CylinderGeometry(beadRadius * 0.95, beadRadius * 0.95, profileSize * 0.98, 12);
    vertGeo.scale(1.1, 1, 0.7);
    const vertBead = new THREE.Mesh(vertGeo, mat);
    vertBead.position.set(-miterLen / 2, 0, 0);
    vertBead.castShadow = true;
    group.add(vertBead);

    group.rotation.y = resolvedAngle;
    const beadData = {
      isWeldBead: true,
      weldType: 'miter45',
      weldRoot: group,
      barLabel: 'Cordão de Solda Contínuo Quina 45° (MIG)',
      profileSpec: 'Cordão de Solda Contínuo MIG Penetração Total',
      weldProcess: 'Solda MIG/MAG Contínua',
      fillerMaterial: 'Arame AWS ER70S-6 (Aço Carbono Cobreado)',
      jointType: 'Quina em Esquadria 45°',
      purpose: 'União monolítica de alta penetração entre os perfis em esquadria 45° nos cantos da estrutura.'
    };
    group.userData = beadData;
    group.visible = this.beadsVisible;
    topBead.userData = { weldRoot: group, isWeldBeadPart: true };
    vertBead.userData = { weldRoot: group, isWeldBeadPart: true };

    return group;
  }

  /**
   * Cria um cordão de solda de filete para junta em T (onde a travessa encosta na longarina)
   */
  public static createTeeWeldBead(
    profileSize: number,
    alongAxis: 'x' | 'z'
  ): THREE.Group {
    const group = new THREE.Group();
    const mat = this.getMaterial();
    const beadRadius = profileSize * 0.065;
    const len = profileSize * 0.96;

    const teeData = {
      isWeldBead: true,
      weldType: 'tee',
      weldRoot: group,
      barLabel: 'Cordão de Solda Filete Junta em T (MIG)',
      profileSpec: 'Cordão de Solda MIG Filete Bilateral Penetração Total',
      weldProcess: 'Solda MIG/MAG Filete',
      fillerMaterial: 'Arame AWS ER70S-6 (Aço Carbono Cobreado)',
      jointType: 'Junta em T (Travessa com Longarina)',
      purpose: 'União e travamento estrutural rígido entre a travessa transversal e a longarina do rack.'
    };
    group.userData = teeData;
    group.visible = this.beadsVisible;

    // 1. Cordão de filete superior (aresta superior do encontro)
    const topGeo = new THREE.CylinderGeometry(beadRadius, beadRadius, len, 8);
    if (alongAxis === 'z') {
      topGeo.rotateX(Math.PI / 2);
    } else {
      topGeo.rotateZ(Math.PI / 2);
    }
    topGeo.scale(1.15, 0.65, 1.15);
    const topBead = new THREE.Mesh(topGeo, mat);
    topBead.position.y = profileSize / 2 + beadRadius * 0.35;
    topBead.castShadow = true;
    topBead.userData = teeData;
    group.add(topBead);

    // 2. Dois cordões verticais nas laterais do encontro em T
    const vertGeo = new THREE.CylinderGeometry(beadRadius * 0.9, beadRadius * 0.9, profileSize * 0.95, 8);
    vertGeo.scale(1.05, 1, 0.75);
    [-len / 2, len / 2].forEach(offset => {
      const vertBead = new THREE.Mesh(vertGeo, mat);
      if (alongAxis === 'z') {
        vertBead.position.set(0, 0, offset);
      } else {
        vertBead.position.set(offset, 0, 0);
      }
      vertBead.castShadow = true;
      vertBead.userData = teeData;
      group.add(vertBead);
    });

    return group;
  }

  /**
   * Adiciona cordões de solda nas juntas em T das travessas do rack base
   */
  public static addBaseRackWelds(
    targetGroup: THREE.Group,
    width: number,
    length: number,
    zCenter: number,
    baseY: number,
    profileSize: number,
    crossZs: number[]
  ) {
    const halfW = width / 2;
    const halfL = length / 2;
    const zFront = zCenter + halfL - profileSize / 2;
    const zRear = zCenter - halfL + profileSize / 2;

    // Juntas em T das travessas transversais intermediárias
    crossZs.forEach(cz => {
      // Pula as travessas de ponta
      if (Math.abs(cz - zFront) < 0.05 || Math.abs(cz - zRear) < 0.05) return;

      // Junta em T na face interna da longarina esquerda
      const tLeft = this.createTeeWeldBead(profileSize, 'z');
      tLeft.position.set(-halfW + profileSize, baseY, cz);
      targetGroup.add(tLeft);

      // Junta em T na face interna da longarina direita
      const tRight = this.createTeeWeldBead(profileSize, 'z');
      tRight.position.set(halfW - profileSize, baseY, cz);
      targetGroup.add(tRight);
    });
  }

  /**
   * Adiciona cordões de solda na bandeja móvel.
   * As bandejas móveis utilizam perfis retos com ponteiras plásticas nas extremidades das longarinas,
   * dispensando cordões em esquadria 45° nas quinas externas.
   */
  public static addTrayCornersWelds(
    _targetGroup: THREE.Group,
    _width: number,
    _length: number,
    _xCenter: number,
    _yLevel: number,
    _zCenter: number,
    _profileSize: number,
    _tailExtension: number = 0,
    _directionSign: number = 0
  ) {
    // Quinas externas das bandejas não recebem solda em 45° pois os perfis possuem corte reto de topo e ponteiras.
  }
}
