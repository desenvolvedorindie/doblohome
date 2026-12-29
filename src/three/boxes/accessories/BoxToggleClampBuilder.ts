import * as THREE from 'three';
import { InternalBoxItem } from '../../../types';
import { getBoxThickness, isBoxSlideTray, getBoxVerticalWallPresence, applyPanelEdgeTrim } from '../BoxGeometryHelpers';

/**
 * Construtor 3D para Fecho Rápido Toggle Clamp (Trava Rápida de Pressão Ajustável GH-4001)
 * com alavanca de manopla vermelha, haste roscada regulável, alça triangular de tração
 * e contra-fecho de piso para travamento instantâneo de módulos campervan sem ferramentas.
 */
export class BoxToggleClampBuilder {
  private static sharedSteelMat: THREE.MeshStandardMaterial | null = null;
  private static sharedRedVinylMat: THREE.MeshStandardMaterial | null = null;
  private static sharedRivetMat: THREE.MeshStandardMaterial | null = null;

  private static getMaterials() {
    if (!this.sharedSteelMat) {
      this.sharedSteelMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0, // Aço zincado brilhante / prata metalizado
        metalness: 0.94,
        roughness: 0.22
      });
      this.sharedRedVinylMat = new THREE.MeshStandardMaterial({
        color: 0xdc2626, // Vinil vermelho brilhante clássico de ferramentas toggle clamp
        metalness: 0.15,
        roughness: 0.45
      });
      this.sharedRivetMat = new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        metalness: 0.96,
        roughness: 0.15
      });
    }
    return {
      steelMat: this.sharedSteelMat,
      redMat: this.sharedRedVinylMat,
      rivetMat: this.sharedRivetMat
    };
  }

  /**
   * Constrói 1 Fecho Rápido Toggle Clamp completo (corpo + alavanca vermelha + haste triangular + contra-fecho de piso).
   * Altura aproximada ~55mm, largura ~24mm, projeção de tração ~35mm.
   */
  /**
   * Constrói 1 Fecho Rápido Toggle Clamp completo (corpo + alavanca vermelha + haste triangular + contra-fecho de piso).
   * Alinhado com precisão milimétrica para que a face inferior do contra-fecho de piso (catch plate)
   * fique exatamente em Y = 0 (perfeitamente rente com a superfície do chão / assoalho da van),
   * sem qualquer reentrância ou saliência abaixo do piso.
   */
  /**
   * Constrói 1 Fecho Rápido Toggle Clamp completo (GH-4001) com articulação e engate 100% contínuos:
   * 1. Contra-fecho de piso (Catch Plate) assentado rente em Y = 0;
   * 2. Gancho / alça triangular de tração engatado na aba do contra-fecho;
   * 3. Fuso roscado ajustável conectado diretamente do gancho até a bucha articulada da alavanca;
   * 4. Alavanca basculante de aço com pivô na base;
   * 5. Manopla em U de vinil vermelho integrada na alavanca (sem partes flutuando).
   */
  public static createToggleClampMesh(): THREE.Group {
    const group = new THREE.Group();
    group.name = 'QuickRelease_ToggleClamp_GH4001';

    const { steelMat, redMat, rivetMat } = this.getMaterials();

    // =========================================================================
    // 1. BASE / FLANGE DE FIXAÇÃO NA PAREDE DO MÓVEL
    // =========================================================================
    const baseGroup = new THREE.Group();
    baseGroup.name = 'BaseFlange';

    const baseW = 0.026;
    const baseH = 0.038;
    const baseT = 0.002;
    const baseBottomY = 0.003;

    // Chapa traseira encostada na madeira (Z de -baseT a 0)
    const baseBackGeo = new THREE.BoxGeometry(baseW, baseH, baseT);
    const baseBackMesh = new THREE.Mesh(baseBackGeo, steelMat);
    baseBackMesh.position.set(0, baseBottomY + baseH / 2, -baseT / 2);
    baseGroup.add(baseBackMesh);

    // Flanges laterais com furos de articulação (projetam em +Z de 0 a 0.013)
    const flangeD = 0.013;
    const flangeXLeft = -baseW / 2 + 0.0015;
    const flangeXRight = baseW / 2 - 0.0015;
    [flangeXLeft, flangeXRight].forEach((fx) => {
      const flangeGeo = new THREE.BoxGeometry(0.002, baseH * 0.72, flangeD);
      const flangeMesh = new THREE.Mesh(flangeGeo, steelMat);
      flangeMesh.position.set(fx, baseBottomY + baseH * 0.46, flangeD / 2);
      baseGroup.add(flangeMesh);
    });

    // 4 Parafusos escareados de fixação na madeira
    [-baseW * 0.32, baseW * 0.32].forEach((bx) => {
      [baseH * 0.22, baseH * 0.80].forEach((by) => {
        const screwGeo = new THREE.CylinderGeometry(0.0028, 0.0028, 0.0025, 10);
        screwGeo.rotateX(Math.PI / 2);
        const screw = new THREE.Mesh(screwGeo, rivetMat);
        screw.position.set(bx, baseBottomY + by, -baseT);
        baseGroup.add(screw);
      });
    });

    group.add(baseGroup);

    // =========================================================================
    // 2. CONTRA-FECHO DE PISO (Catch Plate assentada 100% rente no piso: Y = 0)
    // =========================================================================
    const catchGroup = new THREE.Group();
    catchGroup.name = 'FloorCatchPlate';

    // Chapa base no piso (28×16×2mm) - Face inferior em Y = 0
    const catchBaseGeo = new THREE.BoxGeometry(0.028, 0.002, 0.016);
    const catchBaseMesh = new THREE.Mesh(catchBaseGeo, steelMat);
    catchBaseMesh.position.set(0, 0.001, 0.022);
    catchGroup.add(catchBaseMesh);

    // Parafusos escareados no piso
    [-0.008, 0.008].forEach((cx) => {
      const catchScrewGeo = new THREE.CylinderGeometry(0.0025, 0.0025, 0.0022, 10);
      const catchScrew = new THREE.Mesh(catchScrewGeo, rivetMat);
      catchScrew.position.set(cx, 0.0018, 0.024);
      catchGroup.add(catchScrew);
    });

    // Aba de captura curvada onde a barra inferior do gancho engata (em Z = 0.016, Y = 0.005)
    const hookLipGeo = new THREE.BoxGeometry(0.022, 0.006, 0.004);
    const hookLipMesh = new THREE.Mesh(hookLipGeo, steelMat);
    hookLipMesh.position.set(0, 0.005, 0.016);
    catchGroup.add(hookLipMesh);

    group.add(catchGroup);

    // =========================================================================
    // 3. PIVÔ PRINCIPAL DA ALAVANCA
    // =========================================================================
    const mainPivotY = 0.026;
    const mainPivotZ = 0.010;

    const mainPivotPinGeo = new THREE.CylinderGeometry(0.0025, 0.0025, baseW + 0.002, 12);
    mainPivotPinGeo.rotateZ(Math.PI / 2);
    const mainPivotPin = new THREE.Mesh(mainPivotPinGeo, rivetMat);
    mainPivotPin.position.set(0, mainPivotY, mainPivotZ);
    group.add(mainPivotPin);

    // =========================================================================
    // 4. ALAVANCA DE AÇO + MANOPLA DE VINIL VERMELHO EM U
    //    A alavanca sobe a partir do pivô principal e a manopla vermelha veste o topo
    // =========================================================================
    const leverGroup = new THREE.Group();
    leverGroup.name = 'LeverHandleGroup';

    // Dois braços paralelos de chapa de aço cromado
    const armXSpacing = 0.017;
    const armH = 0.030;
    [-armXSpacing / 2, armXSpacing / 2].forEach((ax) => {
      const armGeo = new THREE.BoxGeometry(0.0025, armH, 0.006);
      const armMesh = new THREE.Mesh(armGeo, steelMat);
      armMesh.position.set(ax, mainPivotY + armH / 2, mainPivotZ + 0.001);
      leverGroup.add(armMesh);
    });

    // Manopla Emborrachada Vermelha (Grip em U envolvente sobre os braços da alavanca)
    // Desce encapando os dois braços de aço e fecha no topo em arco
    const gripW = 0.005;
    const gripH = 0.018;
    const gripD = 0.009;
    const gripTopY = mainPivotY + armH + 0.003;

    // Perna esquerda da manopla vermelha
    const gripLeftGeo = new THREE.BoxGeometry(gripW, gripH, gripD);
    const gripLeftMesh = new THREE.Mesh(gripLeftGeo, redMat);
    gripLeftMesh.position.set(-armXSpacing / 2, gripTopY - gripH / 2, mainPivotZ + 0.001);
    leverGroup.add(gripLeftMesh);

    // Perna direita da manopla vermelha
    const gripRightGeo = new THREE.BoxGeometry(gripW, gripH, gripD);
    const gripRightMesh = new THREE.Mesh(gripRightGeo, redMat);
    gripRightMesh.position.set(armXSpacing / 2, gripTopY - gripH / 2, mainPivotZ + 0.001);
    leverGroup.add(gripRightMesh);

    // Arco superior da manopla vermelha (unindo as duas pernas em U sem nada solto)
    const gripBridgeGeo = new THREE.BoxGeometry(armXSpacing + gripW, gripW, gripD);
    const gripBridgeMesh = new THREE.Mesh(gripBridgeGeo, redMat);
    gripBridgeMesh.position.set(0, gripTopY, mainPivotZ + 0.001);
    leverGroup.add(gripBridgeMesh);

    group.add(leverGroup);

    // =========================================================================
    // 5. BUCHA ARTICULADA (Trunnion) + FUSO ROSCADO REGULÁVEL
    //    Articula entre os dois braços da alavanca e conecta fisicamente ao gancho
    // =========================================================================
    const trunnionY = 0.019;
    const trunnionZ = 0.012;

    // Eixo cilíndrico transversal articulador (passa entre os dois braços da alavanca)
    const trunnionGeo = new THREE.CylinderGeometry(0.0028, 0.0028, armXSpacing, 12);
    trunnionGeo.rotateZ(Math.PI / 2);
    const trunnionMesh = new THREE.Mesh(trunnionGeo, steelMat);
    trunnionMesh.position.set(0, trunnionY, trunnionZ);
    group.add(trunnionMesh);

    // Bloco central com rosca
    const collarGeo = new THREE.BoxGeometry(0.006, 0.005, 0.006);
    const collarMesh = new THREE.Mesh(collarGeo, steelMat);
    collarMesh.position.set(0, trunnionY, trunnionZ);
    group.add(collarMesh);

    // Ponto onde o fuso encontra o topo do gancho triangular
    const hookApexY = 0.011;
    const hookApexZ = 0.015;

    // Fuso roscado metálico conectando a bucha ao topo do gancho (sem vão livre)
    const rodDy = hookApexY - trunnionY;
    const rodDz = hookApexZ - trunnionZ;
    const rodLen = Math.sqrt(rodDy * rodDy + rodDz * rodDz);
    const rodAngleX = Math.atan2(rodDz, -rodDy);

    const rodGeo = new THREE.CylinderGeometry(0.0022, 0.0022, rodLen, 12);
    const rodMesh = new THREE.Mesh(rodGeo, steelMat);
    rodMesh.position.set(0, (trunnionY + hookApexY) / 2, (trunnionZ + hookApexZ) / 2);
    rodMesh.rotation.x = rodAngleX;
    group.add(rodMesh);

    // Porca sextavada de regulagem de pressão
    const nutGeo = new THREE.CylinderGeometry(0.0045, 0.0045, 0.0035, 6);
    const nutMesh = new THREE.Mesh(nutGeo, steelMat);
    nutMesh.position.set(0, (trunnionY + hookApexY) / 2, (trunnionZ + hookApexZ) / 2);
    nutMesh.rotation.x = rodAngleX;
    group.add(nutMesh);

    // =========================================================================
    // 6. GANCHO / ALÇA TRIANGULAR DE TRAÇÃO (Loop de Arame em Aço)
    //    Conectado diretamente ao fuso no topo e engatado na aba do contra-fecho embaixo
    // =========================================================================
    const hookBottomY = 0.005;
    const hookBottomZ = 0.016;
    const hookW = 0.024;
    const wireR = 0.0016;

    // Barra horizontal inferior que engata no contra-fecho
    const bottomBarGeo = new THREE.CylinderGeometry(wireR, wireR, hookW, 10);
    bottomBarGeo.rotateZ(Math.PI / 2);
    const bottomBar = new THREE.Mesh(bottomBarGeo, steelMat);
    bottomBar.position.set(0, hookBottomY, hookBottomZ);
    group.add(bottomBar);

    // Pernas inclinadas do triângulo subindo da barra inferior até o ápice do fuso
    const legDy = hookApexY - hookBottomY;
    const legDz = hookApexZ - hookBottomZ;
    const legDx = hookW / 2;
    const hookLegLen = Math.sqrt(legDx * legDx + legDy * legDy + legDz * legDz);

    [-1, 1].forEach((dir) => {
      const legGeo = new THREE.CylinderGeometry(wireR, wireR, hookLegLen, 10);
      const legMesh = new THREE.Mesh(legGeo, steelMat);
      legMesh.position.set(dir * (hookW / 4), (hookBottomY + hookApexY) / 2, (hookBottomZ + hookApexZ) / 2);
      legMesh.rotation.z = -dir * Math.atan2(legDx, legDy);
      legMesh.rotation.x = Math.atan2(legDz, legDy);
      group.add(legMesh);
    });

    return group;
  }

  /**
   * Constrói os Fechos Rápidos Toggle Clamp na parte inferior dos módulos
   * para travamento instantâneo sem ferramentas ao assoalho da Doblò.
   * 
   * As presilhas são posicionadas estritamente nas QUINAS inferiores do móvel
   * (subdivididas em 2 nas extremidades dianteira e traseira de cada lateral),
   * garantindo que a zona central (z = 0) fique 100% livre e desimpedida
   * de qualquer colisão com o pistão a gás ou ferragens mecânicas.
   */
  public static buildModuleFloorToggleClamps(
    container: THREE.Group,
    w: number,
    l: number,
    h: number,
    box: InternalBoxItem,
    isSelected: boolean
  ) {
    // 1. Bandeja corrediça (slide_tray): desliza sobre trilhos telescópicos e NÃO recebe presilhas de piso
    if (isBoxSlideTray(box)) {
      return;
    }

    // 2. Verifica quais paredes verticais realmente existem no móvel
    const { hasLeft, hasRight, hasFront, hasRear } = getBoxVerticalWallPresence(box);

    // Se nenhuma parede vertical existir no móvel, não há onde parafusar presilhas
    if (!hasLeft && !hasRight && !hasFront && !hasRear) {
      return;
    }

    const clampsGroup = new THREE.Group();
    clampsGroup.name = `FloorToggleClamps_${box.id}`;

    const tConfig = getBoxThickness(box);
    const hasBottom = box.panels?.bottom ?? false;
    // O chão da van / base de apoio está em -h/2 (ou acima do fundo caso exista painel de fundo no móvel).
    // O contra-fecho da presilha tem sua face inferior em Y = 0, assentando 100% rente com o chão.
    const floorY = hasBottom ? (-h / 2 + tConfig.bottom) : (-h / 2);
    const clampY = floorY;

    const innerXLeft = w / 2 - tConfig.left;
    const innerXRight = -w / 2 + tConfig.right;
    const innerZFront = l / 2 - tConfig.front;
    const innerZRear = -l / 2 + tConfig.rear;

    // Calcula limites reais de cada parede após eventuais cortes (panelTrims)
    const trims = box.panelTrims;
    const getWallBoundsZ = (face: 'left' | 'right', tWall: number) => {
      const tr = applyPanelEdgeTrim(face, tWall, h, l, 0, 0, 0, trims);
      const touchesFloor = (tr.posY - tr.h / 2) <= floorY + 0.015;
      return { touchesFloor, minZ: tr.posZ - tr.l / 2, maxZ: tr.posZ + tr.l / 2 };
    };
    const getWallBoundsX = (face: 'front' | 'rear', tWall: number) => {
      const tr = applyPanelEdgeTrim(face, w, h, tWall, 0, 0, 0, trims);
      const touchesFloor = (tr.posY - tr.h / 2) <= floorY + 0.015;
      return { touchesFloor, minX: tr.posX - tr.w / 2, maxX: tr.posX + tr.w / 2 };
    };

    interface ClampPlacement {
      x: number;
      y: number;
      z: number;
      rotY: number;
      cornerLabel: string;
    }

    const clampConfigs: ClampPlacement[] = [];

    const sideMode = (side: 'left' | 'right' | 'front' | 'rear') =>
      box.toggleClampSides?.[side] ?? 'inside';

    const pushWallFaces = (mode: string): Array<'inside' | 'outside'> => {
      if (mode === 'none') return [];
      if (mode === 'both') return ['inside', 'outside'];
      return [mode === 'outside' ? 'outside' : 'inside'];
    };

    // 1. Parede Lateral Esquerda (+X)
    const leftFaces = hasLeft ? pushWallFaces(sideMode('left')) : [];
    if (leftFaces.length > 0) {
      const b = getWallBoundsZ('left', tConfig.left);
      const spanZ = b.maxZ - b.minZ;
      if (b.touchesFloor && spanZ >= 0.06) {
        const mZ = Math.min(0.080, Math.max(0.030, spanZ * 0.14));
        leftFaces.forEach((faceKind) => {
          const isOut = faceKind === 'outside';
          const xPos = isOut ? (w / 2 + 0.002) : (innerXLeft - 0.002);
          const yPos = isOut ? (-h / 2) : clampY;
          const rotY = isOut ? Math.PI / 2 : -Math.PI / 2;
          const posLabel = isOut ? 'Por Fora' : 'Por Dentro';
          clampConfigs.push(
            { x: xPos, y: yPos, z: b.maxZ - mZ, rotY, cornerLabel: `Lateral Esquerda (${posLabel}) • Quina Dianteira` },
            { x: xPos, y: yPos, z: b.minZ + mZ, rotY, cornerLabel: `Lateral Esquerda (${posLabel}) • Quina Traseira` }
          );
        });
      }
    }

    // 2. Parede Lateral Direita (-X)
    const rightFaces = hasRight ? pushWallFaces(sideMode('right')) : [];
    if (rightFaces.length > 0) {
      const b = getWallBoundsZ('right', tConfig.right);
      const spanZ = b.maxZ - b.minZ;
      if (b.touchesFloor && spanZ >= 0.06) {
        const mZ = Math.min(0.080, Math.max(0.030, spanZ * 0.14));
        rightFaces.forEach((faceKind) => {
          const isOut = faceKind === 'outside';
          const xPos = isOut ? (-w / 2 - 0.002) : (innerXRight + 0.002);
          const yPos = isOut ? (-h / 2) : clampY;
          const rotY = isOut ? -Math.PI / 2 : Math.PI / 2;
          const posLabel = isOut ? 'Por Fora' : 'Por Dentro';
          clampConfigs.push(
            { x: xPos, y: yPos, z: b.maxZ - mZ, rotY, cornerLabel: `Lateral Direita (${posLabel}) • Quina Dianteira` },
            { x: xPos, y: yPos, z: b.minZ + mZ, rotY, cornerLabel: `Lateral Direita (${posLabel}) • Quina Traseira` }
          );
        });
      }
    }

    // 3. Parede Frontal (+Z)
    const frontFaces = hasFront ? pushWallFaces(sideMode('front')) : [];
    if (frontFaces.length > 0) {
      const b = getWallBoundsX('front', tConfig.front);
      const spanX = b.maxX - b.minX;
      if (b.touchesFloor && spanX >= 0.06) {
        const mX = Math.min(0.065, Math.max(0.025, spanX * 0.18));
        frontFaces.forEach((faceKind) => {
          const isOut = faceKind === 'outside';
          const zPos = isOut ? (l / 2 + 0.002) : (innerZFront - 0.002);
          const yPos = isOut ? (-h / 2) : clampY;
          const rotY = isOut ? 0 : Math.PI;
          const posLabel = isOut ? 'Por Fora' : 'Por Dentro';
          clampConfigs.push(
            { x: b.maxX - mX, y: yPos, z: zPos, rotY, cornerLabel: `Parede Frontal (${posLabel}) • Quina Esquerda` },
            { x: b.minX + mX, y: yPos, z: zPos, rotY, cornerLabel: `Parede Frontal (${posLabel}) • Quina Direita` }
          );
        });
      }
    }

    // 4. Parede Traseira (-Z)
    const rearFaces = hasRear ? pushWallFaces(sideMode('rear')) : [];
    if (rearFaces.length > 0) {
      const b = getWallBoundsX('rear', tConfig.rear);
      const spanX = b.maxX - b.minX;
      if (b.touchesFloor && spanX >= 0.06) {
        const mX = Math.min(0.065, Math.max(0.025, spanX * 0.18));
        rearFaces.forEach((faceKind) => {
          const isOut = faceKind === 'outside';
          const zPos = isOut ? (-l / 2 - 0.002) : (innerZRear + 0.002);
          const yPos = isOut ? (-h / 2) : clampY;
          const rotY = isOut ? Math.PI : 0;
          const posLabel = isOut ? 'Por Fora' : 'Por Dentro';
          clampConfigs.push(
            { x: b.maxX - mX, y: yPos, z: zPos, rotY, cornerLabel: `Parede Traseira (${posLabel}) • Quina Esquerda` },
            { x: b.minX + mX, y: yPos, z: zPos, rotY, cornerLabel: `Parede Traseira (${posLabel}) • Quina Direita` }
          );
        });
      }
    }

    if (clampConfigs.length === 0) {
      return;
    }

    clampConfigs.forEach((cfg, idx) => {
      const clampMesh = this.createToggleClampMesh();
      clampMesh.position.set(cfg.x, cfg.y, cfg.z);
      clampMesh.rotation.y = cfg.rotY;

      clampMesh.userData = {
        isHardware: true,
        partLabel: `Fecho Rápido Toggle Clamp GH-4001 (${cfg.cornerLabel})`,
        name: 'Fecho Rápido de Pressão Ajustável (Toggle Clamp)',
        category: '🔩 Travamento Rápido sem Ferramentas',
        purpose: 'Fixação e travamento instantâneo do módulo ao assoalho sem ferramentas com liberação manual rápida',
        moduleName: box.name,
        boxId: box.id,
        hardwareType: 'toggle_clamp',
        capacityKg: 100,
        cornerLocation: cfg.cornerLabel,
        screwSpec: '4× Parafuso Philips Inox 4.0×16mm (Base) + 2× Parafuso Soberbo Inox (Piso)'
      };

      clampsGroup.add(clampMesh);
    });

    container.add(clampsGroup);
  }
}
