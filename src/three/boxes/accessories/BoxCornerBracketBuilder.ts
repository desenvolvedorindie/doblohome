import * as THREE from 'three';
import { InternalBoxItem } from '../../../types';
import { getBoxThickness, isBoxSlideTray, getBoxVerticalWallPresence, applyPanelEdgeTrim } from '../BoxGeometryHelpers';

/**
 * Construtor 3D para as Cantoneiras L Inox 90° de Fixação Modular.
 * Baseado na cantoneira de aço inox 304 com nervura central estampada (reforço anti-flexão)
 * e 4 furos escareados para união das abas verticais e quinas de marcenaria campervan.
 */
export class BoxCornerBracketBuilder {
  private static sharedBracketMaterial: THREE.MeshStandardMaterial | null = null;
  private static sharedScrewMaterial: THREE.MeshStandardMaterial | null = null;

  /**
   * Obtém ou inicializa o material metálico de aço inoxidável escovado brilhante.
   */
  private static getBracketMaterial(): THREE.MeshStandardMaterial {
    if (!this.sharedBracketMaterial) {
      this.sharedBracketMaterial = new THREE.MeshStandardMaterial({
        color: 0xd8e0e8, // Inox escovado brilhante / prata metalizado
        metalness: 0.94,
        roughness: 0.22
      });
    }
    return this.sharedBracketMaterial;
  }

  /**
   * Obtém ou inicializa o material dos parafusos escareados inox.
   */
  private static getScrewMaterial(): THREE.MeshStandardMaterial {
    if (!this.sharedScrewMaterial) {
      this.sharedScrewMaterial = new THREE.MeshStandardMaterial({
        color: 0xf1f5f9, // Inox polido
        metalness: 0.96,
        roughness: 0.16
      });
    }
    return this.sharedScrewMaterial;
  }

  /**
   * Constrói 1 cantoneira L inox 90° orientada para fixação de ABAS VERTICAIS de marcenaria.
   * Ambas as abas (26×26mm) são verticais e se encontram em ângulo reto de 90° ao longo da altura Y (largura 22mm),
   * com nervura estampada central no vinco e 2 parafusos escareados em cada aba para união das paredes do módulo.
   */
  public static createVerticalCornerBracketMesh(): THREE.Group {
    const group = new THREE.Group();
    group.name = 'VerticalStainlessCornerBracket_90Deg';

    const mat = this.getBracketMaterial();
    const screwMat = this.getScrewMaterial();

    const legSize = 0.026;   // 26mm de aba
    const widthH = 0.022;    // 22mm de altura vertical da cantoneira
    const thickness = 0.002; // 2mm de espessura da chapa de aço inox

    // 1. Aba 1 (se estende ao longo do eixo X de 0 a +legSize, altura widthH em Y)
    // Costas da aba encostadas na madeira em Z = 0, espessura de 0 a +thickness em Z
    const leg1Geo = new THREE.BoxGeometry(legSize, widthH, thickness);
    const leg1Mesh = new THREE.Mesh(leg1Geo, mat);
    leg1Mesh.position.set(legSize / 2, 0, thickness / 2);
    group.add(leg1Mesh);

    // 2. Aba 2 (se estende ao longo do eixo Z de thickness a +legSize, altura widthH em Y)
    // Costas da aba encostadas na madeira em X = 0, espessura de 0 a +thickness em X
    const leg2Len = legSize - thickness;
    const leg2Geo = new THREE.BoxGeometry(thickness, widthH, leg2Len);
    const leg2Mesh = new THREE.Mesh(leg2Geo, mat);
    leg2Mesh.position.set(thickness / 2, 0, thickness + leg2Len / 2);
    group.add(leg2Mesh);

    // 3. Nervura Central Estampada (Gusset Triangular de Reforço no vinco interno a 45° no plano X-Z)
    const ribLength = 0.008; // 8mm de projeção
    const ribShape = new THREE.Shape();
    ribShape.moveTo(thickness, thickness);
    ribShape.lineTo(thickness + ribLength, thickness);
    ribShape.lineTo(thickness, thickness + ribLength);
    ribShape.closePath();

    const ribExtrudeSettings = {
      depth: widthH * 0.40,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.0006,
      bevelThickness: 0.0006
    };
    const ribGeo = new THREE.ExtrudeGeometry(ribShape, ribExtrudeSettings);
    ribGeo.center();
    const ribMesh = new THREE.Mesh(ribGeo, mat);
    ribMesh.position.set(thickness + ribLength / 2.8, 0, thickness + ribLength / 2.8);
    group.add(ribMesh);

    // 4. Quatro Parafusos Escareados Inox com fenda Philips (2 na Aba 1, 2 na Aba 2)
    const screwHeadRadius = 0.0035; // Diâmetro 7mm (cabeça 4.0mm)
    const screwHeadHeight = 0.0012;
    const holeSpacingY = widthH * 0.48; // Espaçamento entre os 2 parafusos verticais
    const holeOffset = legSize * 0.62;   // Posição ao longo da aba

    // Parafusos na Aba 1 (entrando em Z na madeira)
    [-holeSpacingY / 2, holeSpacingY / 2].forEach((posY) => {
      const screwGeo = new THREE.CylinderGeometry(screwHeadRadius, screwHeadRadius * 0.7, screwHeadHeight, 14);
      screwGeo.rotateX(Math.PI / 2);
      const screw = new THREE.Mesh(screwGeo, screwMat);
      screw.position.set(holeOffset, posY, thickness + screwHeadHeight / 2);
      group.add(screw);

      // Fenda cruz Philips
      const slotGeo = new THREE.BoxGeometry(0.004, 0.001, 0.0005);
      const slotMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
      const slot1 = new THREE.Mesh(slotGeo, slotMat);
      slot1.position.set(holeOffset, posY, thickness + screwHeadHeight + 0.0001);
      const slot2 = slot1.clone();
      slot2.rotation.z = Math.PI / 2;
      group.add(slot1);
      group.add(slot2);
    });

    // Parafusos na Aba 2 (entrando em X na madeira)
    [-holeSpacingY / 2, holeSpacingY / 2].forEach((posY) => {
      const screwGeo = new THREE.CylinderGeometry(screwHeadRadius, screwHeadRadius * 0.7, screwHeadHeight, 14);
      screwGeo.rotateZ(Math.PI / 2);
      const screw = new THREE.Mesh(screwGeo, screwMat);
      screw.position.set(thickness + screwHeadHeight / 2, posY, holeOffset);
      group.add(screw);

      // Fenda cruz Philips
      const slotGeo = new THREE.BoxGeometry(0.0005, 0.001, 0.004);
      const slotMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
      const slot1 = new THREE.Mesh(slotGeo, slotMat);
      slot1.position.set(thickness + screwHeadHeight + 0.0001, posY, holeOffset);
      const slot2 = slot1.clone();
      slot2.rotation.y = Math.PI / 2;
      group.add(slot1);
      group.add(slot2);
    });

    return group;
  }

  /**
   * Constrói 1 cantoneira L inox 90° orientada para FIXAÇÃO DO TAMPO SUPERIOR (parede vertical com face inferior do tampo).
   * Aba horizontal fica rente sob o tampo (Z de 0 a +legSize, Y de -thickness a 0) com 2 parafusos subindo em +Y para a madeira do tampo.
   * Aba vertical fica encostada na face interna da parede (Z de 0 a +thickness, Y de -legSize a -thickness) com 2 parafusos entrando em -Z na madeira da parede.
   * Nervura estampada no vinco reforça a cantoneira em 90°.
   */
  public static createHorizontalTopBracketMesh(): THREE.Group {
    const group = new THREE.Group();
    group.name = 'HorizontalStainlessTopBracket_90Deg';

    const mat = this.getBracketMaterial();
    const screwMat = this.getScrewMaterial();

    const legSize = 0.026;   // 26mm de aba
    const widthW = 0.022;    // 22mm de largura da cantoneira
    const thickness = 0.002; // 2mm de espessura

    // 1. Aba Horizontal (sob o tampo: Y de -thickness até 0, Z de 0 a +legSize, X de -widthW/2 a +widthW/2)
    const horizGeo = new THREE.BoxGeometry(widthW, thickness, legSize);
    const horizMesh = new THREE.Mesh(horizGeo, mat);
    horizMesh.position.set(0, -thickness / 2, legSize / 2);
    group.add(horizMesh);

    // 2. Aba Vertical (encostada na parede: Z de 0 a +thickness, Y de -legSize a -thickness, X de -widthW/2 a +widthW/2)
    const vertLen = legSize - thickness;
    const vertGeo = new THREE.BoxGeometry(widthW, vertLen, thickness);
    const vertMesh = new THREE.Mesh(vertGeo, mat);
    vertMesh.position.set(0, -thickness - vertLen / 2, thickness / 2);
    group.add(vertMesh);

    // 3. Nervura Central Estampada (Gusset triangular no vinco no plano Y-Z a 45° em X=0)
    const ribLength = 0.008; // 8mm
    const ribShape = new THREE.Shape();
    ribShape.moveTo(0, -thickness);
    ribShape.lineTo(ribLength, -thickness);
    ribShape.lineTo(0, -thickness - ribLength);
    ribShape.closePath();

    const ribExtrudeSettings = {
      depth: 0.002,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.0004,
      bevelThickness: 0.0004
    };
    const ribGeo = new THREE.ExtrudeGeometry(ribShape, ribExtrudeSettings);
    ribGeo.center();
    ribGeo.rotateY(Math.PI / 2);
    const ribMesh = new THREE.Mesh(ribGeo, mat);
    ribMesh.position.set(0, -thickness - ribLength / 3, thickness + ribLength / 3);
    group.add(ribMesh);

    // 4. Quatro Parafusos Inox (2 na Aba Horizontal subindo em +Y, 2 na Aba Vertical entrando em -Z)
    const screwHeadRadius = 0.0035;
    const screwHeadHeight = 0.0012;
    const holeSpacingX = widthW * 0.48;
    const holeOffset = legSize * 0.62;

    // Parafusos na Aba Horizontal (apontando para cima +Y, entrando no tampo superior)
    [-holeSpacingX / 2, holeSpacingX / 2].forEach((posX) => {
      const screwGeo = new THREE.CylinderGeometry(screwHeadRadius, screwHeadRadius * 0.7, screwHeadHeight, 14);
      const screw = new THREE.Mesh(screwGeo, screwMat);
      screw.position.set(posX, -thickness - screwHeadHeight / 2, holeOffset);
      group.add(screw);

      const slotGeo = new THREE.BoxGeometry(0.004, 0.0005, 0.001);
      const slotMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
      const slot1 = new THREE.Mesh(slotGeo, slotMat);
      slot1.position.set(posX, -thickness - screwHeadHeight - 0.0001, holeOffset);
      const slot2 = slot1.clone();
      slot2.rotation.y = Math.PI / 2;
      group.add(slot1);
      group.add(slot2);
    });

    // Parafusos na Aba Vertical (apontando para -Z, entrando na parede vertical)
    [-holeSpacingX / 2, holeSpacingX / 2].forEach((posX) => {
      const screwGeo = new THREE.CylinderGeometry(screwHeadRadius, screwHeadRadius * 0.7, screwHeadHeight, 14);
      screwGeo.rotateX(Math.PI / 2);
      const screw = new THREE.Mesh(screwGeo, screwMat);
      screw.position.set(posX, -holeOffset, thickness + screwHeadHeight / 2);
      group.add(screw);

      const slotGeo = new THREE.BoxGeometry(0.004, 0.001, 0.0005);
      const slotMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
      const slot1 = new THREE.Mesh(slotGeo, slotMat);
      slot1.position.set(posX, -holeOffset, thickness + screwHeadHeight + 0.0001);
      const slot2 = slot1.clone();
      slot2.rotation.z = Math.PI / 2;
      group.add(slot1);
      group.add(slot2);
    });

    return group;
  }

  /**
   * Adiciona as cantoneiras L inox 90°:
   * 1. Nas ABAS VERTICAIS das quinas internas dos módulos (aos pares: 1 em cima e 1 em baixo),
   *    unindo as paredes verticais com esquadro estrutural rígido.
   * 2. Sob o TAMPO SUPERIOR (se for tampo fixo normal), unindo a face inferior do tampo às paredes verticais
   *    para fixação oculta sem parafusos aparentes na superfície da bancada.
   */
  public static buildModuleCornerBrackets(
    container: THREE.Group,
    w: number,
    l: number,
    h: number,
    box: InternalBoxItem,
    isSelected: boolean
  ) {
    // Módulo extensível para cima (vertical_lift): o mecanismo de ferro móvel
    // (colunas telescópicas ou tesouras pantográficas de correr) desliza rente às quinas internas,
    // portanto não pode ter cantoneiras para evitar colisão mecânica com os ferros de correr.
    if (box.type === 'vertical_lift') {
      return;
    }

    const bracketsGroup = new THREE.Group();
    bracketsGroup.name = `CornerBrackets_${box.id}`;

    const tConfig = getBoxThickness(box);
    const hasBottom = box.panels?.bottom ?? false;
    const hasTop = box.panels?.top ?? (box.type === 'chest');
    const tTop = hasTop ? tConfig.top : 0;
    const bottomY = -h / 2 + (hasBottom ? tConfig.bottom : 0.001);
    const topY = h / 2 - tTop - 0.001;
    const innerH = Math.max(0.05, topY - bottomY);

    // Faces internas das paredes verticais de madeira
    const innerXLeft = w / 2 - tConfig.left;
    const innerXRight = -w / 2 + tConfig.right;
    const innerZFront = l / 2 - tConfig.front;
    const innerZRear = -l / 2 + tConfig.rear;

    // Paredes verticais existentes no móvel e limites reais após cortes (panelTrims)
    const { hasLeft, hasRight, hasFront, hasRear } = getBoxVerticalWallPresence(box);
    const trims = box.panelTrims;
    const getTrimmedWall = (face: 'left' | 'right' | 'front' | 'rear', pw: number, pl: number) => {
      const tr = applyPanelEdgeTrim(face, pw, innerH, pl, 0, (bottomY + topY) / 2, 0, trims);
      return {
        minY: tr.posY - tr.h / 2,
        maxY: tr.posY + tr.h / 2,
        minX: tr.posX - tr.w / 2,
        maxX: tr.posX + tr.w / 2,
        minZ: tr.posZ - tr.l / 2,
        maxZ: tr.posZ + tr.l / 2,
      };
    };
    const leftTr = getTrimmedWall('left', tConfig.left, l);
    const rightTr = getTrimmedWall('right', tConfig.right, l);
    const frontTr = getTrimmedWall('front', w, tConfig.front);
    const rearTr = getTrimmedWall('rear', w, tConfig.rear);

    const tol = 0.015;
    const overlapY = (a: { minY: number; maxY: number }, b: { minY: number; maxY: number }) => ({
      minY: Math.max(a.minY, b.minY),
      maxY: Math.min(a.maxY, b.maxY),
    });

    // =========================================================================
    // 1. CANTONEIRAS VERTICAIS DE QUINA (Abas Verticais Parede-Parede)
    // =========================================================================
    const cornerConfigs = [
      // 1. Quina Traseira-Direita
      {
        x: innerXRight, z: innerZRear, rotY: 0, name: 'Quina Traseira-Direita',
        ov: overlapY(rearTr, rightTr),
        valid: hasRear && hasRight && rightTr.minZ <= innerZRear + tConfig.rear + tol && rearTr.minX <= innerXRight + tol
      },
      // 2. Quina Traseira-Esquerda
      {
        x: innerXLeft, z: innerZRear, rotY: -Math.PI / 2, name: 'Quina Traseira-Esquerda',
        ov: overlapY(rearTr, leftTr),
        valid: hasRear && hasLeft && leftTr.minZ <= innerZRear + tConfig.rear + tol && rearTr.maxX >= innerXLeft - tol
      },
      // 3. Quina Frontal-Esquerda
      {
        x: innerXLeft, z: innerZFront, rotY: Math.PI, name: 'Quina Frontal-Esquerda',
        ov: overlapY(frontTr, leftTr),
        valid: hasFront && hasLeft && leftTr.maxZ >= innerZFront - tConfig.front - tol && rearTr.maxX !== undefined && frontTr.maxX >= innerXLeft - tol
      },
      // 4. Quina Frontal-Direita
      {
        x: innerXRight, z: innerZFront, rotY: Math.PI / 2, name: 'Quina Frontal-Direita',
        ov: overlapY(frontTr, rightTr),
        valid: hasFront && hasRight && rightTr.maxZ >= innerZFront - tConfig.front - tol && frontTr.minX <= innerXRight + tol
      }
    ].filter((c) => c.valid && (c.ov.maxY - c.ov.minY) >= 0.05);

    if (cornerConfigs.length > 0) {
      cornerConfigs.forEach((cfg, idx) => {
        const ovH = cfg.ov.maxY - cfg.ov.minY;
        const cornerMarginY = Math.max(0.025, Math.min(0.080, ovH * 0.20));
        const yBottom = cfg.ov.minY + cornerMarginY;
        const yTop = cfg.ov.maxY - cornerMarginY;
        const heightLevels = ovH > 0.65
          ? [yBottom, cfg.ov.minY + ovH * 0.50, yTop]
          : ovH >= 0.10
            ? [yBottom, yTop]
            : [(cfg.ov.minY + cfg.ov.maxY) / 2];

        heightLevels.forEach((yLevel) => {
          const posName = yLevel === yBottom ? 'Inferior' : (yLevel === yTop ? 'Superior' : 'Intermediária');
          const bracket = this.createVerticalCornerBracketMesh();
          bracket.position.set(cfg.x, yLevel, cfg.z);
          bracket.rotation.y = cfg.rotY;

          bracket.userData = {
            isHardware: true,
            isConnector: true,
            partLabel: `Cantoneira L Inox 90° Abas Verticais (${cfg.name} • ${posName}) (#${idx + 1})`,
            name: 'Cantoneira L Inox 90° Estampada p/ Abas Verticais (4 Furos)',
            category: '📐 Conectores & Cantoneiras Inox',
            purpose: 'União estrutural rígida das abas verticais de marcenaria nas quinas internas do módulo (1 em cima e 1 em baixo)',
            moduleName: box.name,
            boxId: box.id,
            hardwareType: 'corner_bracket',
            screwSpec: '4× Parafuso Philips Inox 4.0×16mm Escareado'
          };

          bracketsGroup.add(bracket);
        });
      });
    }

    // =========================================================================
    // 2. CANTONEIRAS HORIZONTAIS DE FIXAÇÃO DO TAMPO SUPERIOR
    //    Apenas para módulos com tampo fixo estático (baú basculante, módulo elevatório
    //    extensível para cima [pantográfico], sofá-cama móvel e bandeja não usam)
    // =========================================================================
    const hasFixedTop =
      (box.panels?.top ?? false) &&
      box.type !== 'chest' &&
      box.type !== 'slat_bed' &&
      box.type !== 'slide_tray' &&
      !box.hasBed;
    if (hasFixedTop) {
      const getFactors = (dimM: number) => {
        if (dimM < 0.35) return [0.5];
        if (dimM <= 0.75) return [0.28, 0.72];
        return [0.20, 0.50, 0.80];
      };

      const innerW = Math.max(0.05, innerXLeft - innerXRight);
      const innerL = Math.max(0.05, innerZFront - innerZRear);
      const xFactors = getFactors(innerW);
      const zFactors = getFactors(innerL);

      let topBracketIdx = 0;

      // 1. Parede Traseira
      if (hasRear) {
        xFactors.forEach((fx) => {
          topBracketIdx++;
          const x = innerXRight + innerW * fx;
          const b = this.createHorizontalTopBracketMesh();
          b.position.set(x, topY, innerZRear);
          b.rotation.y = 0;
          b.userData = {
            isHardware: true,
            isConnector: true,
            partLabel: `Cantoneira L Inox 90° Fixação Tampo Superior (Parede Traseira) (#${topBracketIdx})`,
            name: 'Cantoneira L Inox 90° Fixação Tampo Superior (4 Furos)',
            category: '📐 Conectores & Cantoneiras Inox',
            purpose: 'Fixação oculta inferior do tampo de bancada às paredes verticais (sem parafusos aparentes na superfície)',
            moduleName: box.name,
            boxId: box.id,
            hardwareType: 'top_lid_bracket',
            screwSpec: '4× Parafuso Philips Inox 4.0×14mm Escareado'
          };
          bracketsGroup.add(b);
        });
      }

      // 2. Parede Frontal
      if (hasFront) {
        xFactors.forEach((fx) => {
          topBracketIdx++;
          const x = innerXRight + innerW * fx;
          const b = this.createHorizontalTopBracketMesh();
          b.position.set(x, topY, innerZFront);
          b.rotation.y = Math.PI;
          b.userData = {
            isHardware: true,
            isConnector: true,
            partLabel: `Cantoneira L Inox 90° Fixação Tampo Superior (Parede Frontal) (#${topBracketIdx})`,
            name: 'Cantoneira L Inox 90° Fixação Tampo Superior (4 Furos)',
            category: '📐 Conectores & Cantoneiras Inox',
            purpose: 'Fixação oculta inferior do tampo de bancada às paredes verticais (sem parafusos aparentes na superfície)',
            moduleName: box.name,
            boxId: box.id,
            hardwareType: 'top_lid_bracket',
            screwSpec: '4× Parafuso Philips Inox 4.0×14mm Escareado'
          };
          bracketsGroup.add(b);
        });
      }

      // 3. Parede Lateral Direita (-X)
      if (hasRight) {
        zFactors.forEach((fz) => {
          topBracketIdx++;
          const z = innerZRear + innerL * fz;
          const b = this.createHorizontalTopBracketMesh();
          b.position.set(innerXRight, topY, z);
          b.rotation.y = -Math.PI / 2;
          b.userData = {
            isHardware: true,
            isConnector: true,
            partLabel: `Cantoneira L Inox 90° Fixação Tampo Superior (Lateral Direita) (#${topBracketIdx})`,
            name: 'Cantoneira L Inox 90° Fixação Tampo Superior (4 Furos)',
            category: '📐 Conectores & Cantoneiras Inox',
            purpose: 'Fixação oculta inferior do tampo de bancada às paredes verticais (sem parafusos aparentes na superfície)',
            moduleName: box.name,
            boxId: box.id,
            hardwareType: 'top_lid_bracket',
            screwSpec: '4× Parafuso Philips Inox 4.0×14mm Escareado'
          };
          bracketsGroup.add(b);
        });
      }

      // 4. Parede Lateral Esquerda (+X)
      if (hasLeft) {
        zFactors.forEach((fz) => {
          topBracketIdx++;
          const z = innerZRear + innerL * fz;
          const b = this.createHorizontalTopBracketMesh();
          b.position.set(innerXLeft, topY, z);
          b.rotation.y = Math.PI / 2;
          b.userData = {
            isHardware: true,
            isConnector: true,
            partLabel: `Cantoneira L Inox 90° Fixação Tampo Superior (Lateral Esquerda) (#${topBracketIdx})`,
            name: 'Cantoneira L Inox 90° Fixação Tampo Superior (4 Furos)',
            category: '📐 Conectores & Cantoneiras Inox',
            purpose: 'Fixação oculta inferior do tampo de bancada às paredes verticais (sem parafusos aparentes na superfície)',
            moduleName: box.name,
            boxId: box.id,
            hardwareType: 'top_lid_bracket',
            screwSpec: '4× Parafuso Philips Inox 4.0×14mm Escareado'
          };
          bracketsGroup.add(b);
        });
      }
    }

    // 3. FIXAÇÃO DO MÓDULO NO PISO (CANTONEIRA L INOX 90° QUANDO SELECIONADA NO LUGAR DOS GRAMPOS TOGGLE CLAMP)
    // Posicionada em floorY (-h/2 ou acima do fundo) respeitando os cortes da madeira (panelTrims) e paredes existentes
    if (box.floorMountType === 'corner_bracket' && !isBoxSlideTray(box)) {
      const floorY = hasBottom ? (-h / 2 + tConfig.bottom) : (-h / 2);
      const getFloorWallBoundsZ = (face: 'left' | 'right', tWall: number) => {
        const tr = applyPanelEdgeTrim(face, tWall, h, l, 0, 0, 0, trims);
        const touchesFloor = (tr.posY - tr.h / 2) <= floorY + 0.015;
        return { touchesFloor, minZ: tr.posZ - tr.l / 2, maxZ: tr.posZ + tr.l / 2 };
      };
      const getFloorWallBoundsX = (face: 'front' | 'rear', tWall: number) => {
        const tr = applyPanelEdgeTrim(face, w, h, tWall, 0, 0, 0, trims);
        const touchesFloor = (tr.posY - tr.h / 2) <= floorY + 0.015;
        return { touchesFloor, minX: tr.posX - tr.w / 2, maxX: tr.posX + tr.w / 2 };
      };

      const floorConfigs: Array<{ x: number; y: number; z: number; rotY: number; label: string }> = [];

      if (hasLeft) {
        const b = getFloorWallBoundsZ('left', tConfig.left);
        const spanZ = b.maxZ - b.minZ;
        if (b.touchesFloor && spanZ >= 0.06) {
          const mZ = Math.min(0.080, Math.max(0.030, spanZ * 0.14));
          floorConfigs.push(
            { x: innerXLeft, y: floorY, z: b.maxZ - mZ, rotY: -Math.PI / 2, label: 'Lateral Esquerda • Quina Dianteira' },
            { x: innerXLeft, y: floorY, z: b.minZ + mZ, rotY: -Math.PI / 2, label: 'Lateral Esquerda • Quina Traseira' }
          );
        }
      }
      if (hasRight) {
        const b = getFloorWallBoundsZ('right', tConfig.right);
        const spanZ = b.maxZ - b.minZ;
        if (b.touchesFloor && spanZ >= 0.06) {
          const mZ = Math.min(0.080, Math.max(0.030, spanZ * 0.14));
          floorConfigs.push(
            { x: innerXRight, y: floorY, z: b.maxZ - mZ, rotY: Math.PI / 2, label: 'Lateral Direita • Quina Dianteira' },
            { x: innerXRight, y: floorY, z: b.minZ + mZ, rotY: Math.PI / 2, label: 'Lateral Direita • Quina Traseira' }
          );
        }
      }
      if (hasFront) {
        const b = getFloorWallBoundsX('front', tConfig.front);
        const spanX = b.maxX - b.minX;
        if (b.touchesFloor && spanX >= 0.06) {
          const mX = Math.min(0.065, Math.max(0.025, spanX * 0.18));
          floorConfigs.push(
            { x: b.maxX - mX, y: floorY, z: innerZFront, rotY: 0, label: 'Parede Frontal • Quina Esquerda' },
            { x: b.minX + mX, y: floorY, z: innerZFront, rotY: 0, label: 'Parede Frontal • Quina Direita' }
          );
        }
      }
      if (hasRear) {
        const b = getFloorWallBoundsX('rear', tConfig.rear);
        const spanX = b.maxX - b.minX;
        if (b.touchesFloor && spanX >= 0.06) {
          const mX = Math.min(0.065, Math.max(0.025, spanX * 0.18));
          floorConfigs.push(
            { x: b.maxX - mX, y: floorY, z: innerZRear, rotY: Math.PI, label: 'Parede Traseira • Quina Esquerda' },
            { x: b.minX + mX, y: floorY, z: innerZRear, rotY: Math.PI, label: 'Parede Traseira • Quina Direita' }
          );
        }
      }

      floorConfigs.forEach((cfg, idx) => {
        const fb = this.createHorizontalTopBracketMesh();
        fb.position.set(cfg.x, cfg.y, cfg.z);
        fb.rotation.x = Math.PI;
        fb.rotation.y = cfg.rotY;
        fb.userData = {
          isHardware: true,
          isConnector: true,
          partLabel: `Cantoneira L Inox 90° Fixação no Piso (${cfg.label}) #${idx + 1}`,
          name: 'Cantoneira L Inox 90° Fixação no Piso (4 Furos)',
          category: '📐 Conectores & Cantoneiras Inox',
          purpose: 'Ancoragem rígida da base do módulo ao assoalho da Doblò',
          moduleName: box.name,
          boxId: box.id,
          hardwareType: 'floor_corner_bracket',
          screwSpec: '4× Parafuso Philips Inox 4.0×16mm Escareado'
        };
        bracketsGroup.add(fb);
      });
    }

    if (bracketsGroup.children.length > 0) {
      container.add(bracketsGroup);
    }
  }
}
