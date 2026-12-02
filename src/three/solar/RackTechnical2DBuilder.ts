import * as THREE from 'three';
import { SpriteTextures } from '../textures/SpriteTextures';

export interface RackTechnicalDims {
  rackWidth: number;
  rackLength: number;
  rackCenterZ: number;
  baseY: number;
  upperTrayY: number;
  trayWidthL1: number;
  trayLengthL1: number;
  trayWidthL2: number;
  trayLengthL2: number;
  stackLevels: number;
  isL2Fixed: boolean;
}

/**
 * Construtor dos Desenhos Técnicos 2D e Cotas de Engenharia Mecânica do Rack da Doblò
 * Projeta linhas de cota com setas, linhas de extensão, linhas de centro e textos
 * nas vistas ortogonais: Planta (Top), Elevação Frontal (Front) e Perfil Lateral (Side).
 */
export class RackTechnical2DBuilder {
  /**
   * Constrói uma cota técnica 2D com linhas de extensão, linha de cota,
   * setas nas duas pontas e texto da medida em mm.
   */
  static createTechnicalDimension(
    start: THREE.Vector3,
    end: THREE.Vector3,
    label: string,
    offsetNormal: THREE.Vector3,
    planeAxis: 'top' | 'front' | 'side' = 'top',
    colorHex: number = 0x38bdf8
  ): THREE.Group {
    const group = new THREE.Group();
    group.name = '__technical_dimension';

    const pA = start.clone().add(offsetNormal);
    const pB = end.clone().add(offsetNormal);

    const lineMat = new THREE.LineBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.95,
      depthTest: false
    });

    // 1. Linhas de Extensão (de chamada dos pontos cotados até a linha da cota)
    const extOverhang = offsetNormal.clone().normalize().multiplyScalar(0.04);
    const extGeoA = new THREE.BufferGeometry().setFromPoints([
      start.clone(),
      pA.clone().add(extOverhang)
    ]);
    const extLineA = new THREE.Line(extGeoA, lineMat);
    extLineA.renderOrder = 999;
    group.add(extLineA);

    const extGeoB = new THREE.BufferGeometry().setFromPoints([
      end.clone(),
      pB.clone().add(extOverhang)
    ]);
    const extLineB = new THREE.Line(extGeoB, lineMat);
    extLineB.renderOrder = 999;
    group.add(extLineB);

    // 2. Linha Principal da Cota
    const mainLineGeo = new THREE.BufferGeometry().setFromPoints([pA, pB]);
    const mainLine = new THREE.Line(mainLineGeo, lineMat);
    mainLine.renderOrder = 999;
    group.add(mainLine);

    // 3. Setas de Engenharia nas duas pontas (triângulos cônicos clássicos de CAD)
    const dirAB = pB.clone().sub(pA).normalize();
    const arrowLen = 0.045;
    const arrowW = 0.014;

    const createArrowHead = (pos: THREE.Vector3, forwardDir: THREE.Vector3) => {
      let perp = new THREE.Vector3();
      if (planeAxis === 'top') {
        perp.set(-forwardDir.z, 0, forwardDir.x);
      } else if (planeAxis === 'front') {
        perp.set(-forwardDir.y, forwardDir.x, 0);
      } else {
        perp.set(0, forwardDir.z, -forwardDir.y);
      }
      perp.normalize();

      const tip = pos.clone();
      const baseLeft = pos.clone().sub(forwardDir.clone().multiplyScalar(arrowLen)).add(perp.clone().multiplyScalar(arrowW));
      const baseRight = pos.clone().sub(forwardDir.clone().multiplyScalar(arrowLen)).sub(perp.clone().multiplyScalar(arrowW));

      const arrowGeo = new THREE.BufferGeometry().setFromPoints([tip, baseLeft, baseRight, tip]);
      const arrowMesh = new THREE.Line(arrowGeo, lineMat);
      arrowMesh.renderOrder = 999;
      return arrowMesh;
    };

    group.add(createArrowHead(pA, dirAB.clone().negate()));
    group.add(createArrowHead(pB, dirAB));

    // 4. Texto da Medida em mm (ex: "1610 mm")
    const midPoint = pA.clone().add(pB).multiplyScalar(0.5);
    const sprite = SpriteTextures.createDimensionSprite(
      label,
      '',
      'rgba(15, 23, 42, 0.95)',
      '#38bdf8'
    );
    sprite.scale.set(0.65, 0.14, 1);
    sprite.position.copy(midPoint);
    sprite.renderOrder = 1000;
    group.add(sprite);

    return group;
  }

  /**
   * Constrói Linhas de Centro (Eixos Traço-Ponto clássicos de desenho técnico mecânico)
   */
  static createCenterLine(
    start: THREE.Vector3,
    end: THREE.Vector3,
    colorHex: number = 0x0284c7
  ): THREE.Line {
    const geo = new THREE.BufferGeometry().setFromPoints([start, end]);
    const mat = new THREE.LineDashedMaterial({
      color: colorHex,
      dashSize: 0.08,
      gapSize: 0.03,
      transparent: true,
      opacity: 0.85,
      depthTest: false
    });
    const line = new THREE.Line(geo, mat);
    line.computeLineDistances();
    line.renderOrder = 998;
    return line;
  }

  /**
   * 1. VISTA SUPERIOR (Top View / Planta) - Cotas no plano horizontal XZ
   */
  static buildTopViewDrawing(dims: RackTechnicalDims): THREE.Group {
    const group = new THREE.Group();
    group.name = '__technical_top_view';

    const { rackWidth, rackLength, rackCenterZ, upperTrayY, trayWidthL1, trayLengthL1, trayWidthL2, trayLengthL2, stackLevels } = dims;
    const yPlane = upperTrayY + 0.10; // ligeiramente acima de todas as placas para ficar plano

    const halfW = rackWidth / 2;
    const halfL = rackLength / 2;
    const zFront = rackCenterZ + halfL;
    const zRear = rackCenterZ - halfL;

    // Eixo de Centro Longitudinal (Z) e Transversal (X)
    group.add(this.createCenterLine(
      new THREE.Vector3(0, yPlane, zRear - 0.25),
      new THREE.Vector3(0, yPlane, zFront + 0.25)
    ));
    group.add(this.createCenterLine(
      new THREE.Vector3(-halfW - 0.25, yPlane, rackCenterZ),
      new THREE.Vector3(halfW + 0.25, yPlane, rackCenterZ)
    ));

    // Cota 1: Comprimento Total do Rack Base (Z)
    const lenMm = Math.round(rackLength * 1000);
    group.add(this.createTechnicalDimension(
      new THREE.Vector3(halfW, yPlane, zRear),
      new THREE.Vector3(halfW, yPlane, zFront),
      `${lenMm} mm`,
      new THREE.Vector3(0.22, 0, 0),
      'top'
    ));

    // Cota 2: Largura Total do Rack Base (X)
    const widthMm = Math.round(rackWidth * 1000);
    group.add(this.createTechnicalDimension(
      new THREE.Vector3(-halfW, yPlane, zRear),
      new THREE.Vector3(halfW, yPlane, zRear),
      `${widthMm} mm`,
      new THREE.Vector3(0, 0, -0.22),
      'top'
    ));

    // Cota 3: Distância entre Sapatas nas Calhas da Doblò (1360 mm)
    group.add(this.createTechnicalDimension(
      new THREE.Vector3(-0.68, yPlane, zFront),
      new THREE.Vector3(0.68, yPlane, zFront),
      `1360 mm (Calhas Doblò)`,
      new THREE.Vector3(0, 0, 0.22),
      'top',
      0x34d399
    ));

    // Cota 4: Largura da Bandeja Solar
    const maxTrayW = stackLevels === 2 ? Math.max(trayWidthL1, trayWidthL2) : trayWidthL1;
    const trayWMm = Math.round(maxTrayW * 1000);
    group.add(this.createTechnicalDimension(
      new THREE.Vector3(-maxTrayW / 2, yPlane, rackCenterZ),
      new THREE.Vector3(maxTrayW / 2, yPlane, rackCenterZ),
      `${trayWMm} mm (Bandeja Solar)`,
      new THREE.Vector3(0, 0, 0.38),
      'top',
      0xfbbf24
    ));

    return group;
  }

  /**
   * 2. VISTA FRONTAL (Front View / Elevação) - Cotas no plano vertical XY
   */
  static buildFrontViewDrawing(dims: RackTechnicalDims): THREE.Group {
    const group = new THREE.Group();
    group.name = '__technical_front_view';

    const { rackWidth, rackCenterZ, rackLength, baseY, upperTrayY, trayWidthL2, stackLevels } = dims;
    const zFront = rackCenterZ + (rackLength / 2) + 0.12;

    const halfW = rackWidth / 2;
    const totalHeightMm = Math.round((upperTrayY - baseY + 0.04) * 1000);

    // Eixo de Centro Vertical
    group.add(this.createCenterLine(
      new THREE.Vector3(0, baseY - 0.15, zFront),
      new THREE.Vector3(0, upperTrayY + 0.25, zFront)
    ));

    // Cota 1: Largura do Rack Base (X)
    const widthMm = Math.round(rackWidth * 1000);
    group.add(this.createTechnicalDimension(
      new THREE.Vector3(-halfW, baseY, zFront),
      new THREE.Vector3(halfW, baseY, zFront),
      `${widthMm} mm`,
      new THREE.Vector3(0, -0.18, 0),
      'front'
    ));

    // Cota 2: Distância entre Sapatas nas Calhas da Van (1360 mm)
    group.add(this.createTechnicalDimension(
      new THREE.Vector3(-0.68, baseY - 0.06, zFront),
      new THREE.Vector3(0.68, baseY - 0.06, zFront),
      `1360 mm (Fixação Calhas)`,
      new THREE.Vector3(0, -0.32, 0),
      'front',
      0x34d399
    ));

    // Cota 3: Altura Total da Estrutura (Y)
    group.add(this.createTechnicalDimension(
      new THREE.Vector3(halfW, baseY, zFront),
      new THREE.Vector3(halfW, upperTrayY, zFront),
      `${totalHeightMm} mm (Altura)`,
      new THREE.Vector3(0.24, 0, 0),
      'front'
    ));

    // Cota 4: Largura da Bandeja Solar Superior (se 2 níveis)
    if (stackLevels === 2) {
      const l2WMm = Math.round(trayWidthL2 * 1000);
      group.add(this.createTechnicalDimension(
        new THREE.Vector3(-trayWidthL2 / 2, upperTrayY, zFront),
        new THREE.Vector3(trayWidthL2 / 2, upperTrayY, zFront),
        `${l2WMm} mm (Nível 2)`,
        new THREE.Vector3(0, 0.18, 0),
        'front',
        0xfbbf24
      ));
    }

    return group;
  }

  /**
   * 3. VISTA LATERAL ESQUERDA (Side View / Perfil) - Cotas no plano vertical ZY
   */
  static buildSideViewDrawing(dims: RackTechnicalDims): THREE.Group {
    const group = new THREE.Group();
    group.name = '__technical_side_view';

    const { rackWidth, rackLength, rackCenterZ, baseY, upperTrayY } = dims;
    const xSide = -(rackWidth / 2) - 0.12;

    const halfL = rackLength / 2;
    const zFront = rackCenterZ + halfL;
    const zRear = rackCenterZ - halfL;

    // Cota 1: Comprimento Total do Rack Base (Z)
    const lenMm = Math.round(rackLength * 1000);
    group.add(this.createTechnicalDimension(
      new THREE.Vector3(xSide, baseY, zRear),
      new THREE.Vector3(xSide, baseY, zFront),
      `${lenMm} mm (Comprimento Total)`,
      new THREE.Vector3(0, -0.20, 0),
      'side'
    ));

    // Cota 2: Distância Entre Sapatas de Fixação Longitudinal (1000 mm)
    const sapataFrontZ = rackCenterZ + 0.50;
    const sapataRearZ = rackCenterZ - 0.50;
    group.add(this.createTechnicalDimension(
      new THREE.Vector3(xSide, baseY - 0.06, sapataRearZ),
      new THREE.Vector3(xSide, baseY - 0.06, sapataFrontZ),
      `1000 mm (Entre Sapatas)`,
      new THREE.Vector3(0, -0.34, 0),
      'side',
      0x34d399
    ));

    // Cota 3: Altura Total da Estrutura (Y)
    const totalHeightMm = Math.round((upperTrayY - baseY + 0.04) * 1000);
    group.add(this.createTechnicalDimension(
      new THREE.Vector3(xSide, baseY, zRear),
      new THREE.Vector3(xSide, upperTrayY, zRear),
      `${totalHeightMm} mm`,
      new THREE.Vector3(0, 0, -0.24),
      'side'
    ));

    // Cota 4: Perfil 40x40 da Longarina Base
    group.add(this.createTechnicalDimension(
      new THREE.Vector3(xSide, baseY - 0.02, zFront),
      new THREE.Vector3(xSide, baseY + 0.02, zFront),
      `40 mm`,
      new THREE.Vector3(0, 0, 0.18),
      'side',
      0x60a5fa
    ));

    return group;
  }
}
