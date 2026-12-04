import * as THREE from 'three';
import {
  InternalBoxItem,
  LiftActuatorType,
  LiftMechanismType,
  calculateVerticalLiftForce
} from '../../types';
import {
  getBoxThickness,
  getWoodMaterialName,
  getUpperCabinetExclusionZones,
  addPerforatedPanel,
  addTopPanel,
  addPanel,
  buildHollowBox
} from './BoxGeometryHelpers';

export class VerticalLiftBuilder {
  buildVerticalLiftModule(
    container: THREE.Group,
    w: number,
    l: number,
    h: number,
    mat: THREE.Material,
    box: InternalBoxItem,
    isSelected: boolean,
    isOpen: boolean
  ) {
    const tConfig = getBoxThickness(box);
    const tTop = tConfig.top;
    const tTopMm = Math.round(tTop * 1000);
    const woodMat = getWoodMaterialName(box.material);

    const edgeMat = new THREE.LineBasicMaterial({
      color: isSelected ? 0x38bdf8 : 0x78350f,
      linewidth: 1,
      transparent: true,
      opacity: 0.6
    });

    const hasTop = box.panels?.top ?? true;
    const hasBottom = box.panels?.bottom ?? false;
    const tBottom = hasBottom ? tConfig.bottom : 0;
    const baseInsideHeight = Math.max(0.05, h - (hasTop ? tTop : 0) - (hasBottom ? tBottom : 0));

    // Regra técnica do pistão industrial (DIN 71805 / Stabilus):
    // A haste não pode estender mais do que o curso útil que fica alojado dentro do cilindro fechado.
    const closedSpanM = Math.max(0.06, baseInsideHeight - 0.050);
    const cylLenM = Math.max(0.05, closedSpanM - 0.052);
    const maxPistonStrokeM = Math.max(0.03, cylLenM - 0.020);
    const maxLiftDist = Math.min(h, maxPistonStrokeM);
    const configuredLift = (box.liftHeightMm !== undefined ? box.liftHeightMm : Math.min(250, Math.round(maxLiftDist * 1000))) / 1000;
    const liftDist = isOpen ? Math.max(0.03, Math.min(maxLiftDist, configuredLift)) : 0;
    const mechanism: LiftMechanismType = box.liftMechanism === 'telescopic' ? 'telescopic' : 'pantograph';

    // 1. Corpo inferior oco feito com paredes de madeira (descontando o tampo móvel superior)
    const bodyHeight = Math.max(0.05, h - (hasTop ? tTop : 0));
    const bodyGroup = new THREE.Group();
    bodyGroup.name = 'VerticalLiftBaseBody';
    bodyGroup.position.set(0, hasTop ? -tTop / 2 : 0, 0);
    buildHollowBox(
      bodyGroup,
      w,
      bodyHeight,
      l,
      tConfig.default,
      mat,
      edgeMat,
      false,
      box.id,
      container,
      { ...box.panels, top: false },
      box.name,
      box
    );
    container.add(bodyGroup);

    // 2. Materiais metálicos para as barras de ferro e ferragens de elevação
    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x334155, // Aço carbono escuro / ferro estrutural
      metalness: 0.88,
      roughness: 0.32
    });

    const ironHighlightMat = new THREE.MeshStandardMaterial({
      color: 0x475569, // Ferro usinado / guias
      metalness: 0.82,
      roughness: 0.38
    });

    const chromeRodMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8, // Haste interna de elevação / aço galvanizado
      metalness: 0.95,
      roughness: 0.16
    });

    const boltMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1, // Parafusos e pinos de articulação
      metalness: 0.9,
      roughness: 0.2
    });

    const gasStrutMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b, // Corpo do pistão a gás
      metalness: 0.7,
      roughness: 0.4
    });

    // Dimensões internas livres do módulo
    const innerW = Math.max(0.06, w - tConfig.left - tConfig.right);
    const innerL = Math.max(0.06, l - tConfig.front - tConfig.rear);
    const innerBottomY = -h / 2 + (hasBottom ? tConfig.bottom : 0);
    const baseTopY = h / 2 - (hasTop ? tTop : 0);

    // Grupo do mecanismo interno de ferro
    const metalMechanismGroup = new THREE.Group();
    metalMechanismGroup.name = 'VerticalLiftIronBarsMechanism';
    container.add(metalMechanismGroup);

    // Grupo Superior Elevatório Móvel (acompanha o deslocamento vertical +Y do mecanismo telescópico)
    const lidGroup = new THREE.Group();
    lidGroup.name = 'VerticalLiftLidGroup';
    const lidCenterY = h / 2 - (hasTop ? tTop / 2 : 0) + liftDist;
    lidGroup.position.set(0, lidCenterY, 0);
    container.add(lidGroup);

    // 3. Mecanismo 'telescopic': 2× Colunas Guia Telescópicas de Ferro (tubo 25x25 encaixando sobre haste 18x18)
    // posicionadas em 2 quinas opostas em diagonal, combinadas com 2× Pistões/Atuadores na diagonal oposta
    // (garante sustentação rígida sem jogo lateral e mantém o centro da caixa livre para cuba/tubulação)
    if (mechanism === 'telescopic') {
      const sleeveW = 0.024; // Barra de ferro tubular externa 25x25mm (desce presa ao tampo)
      const sleeveH = Math.max(0.05, baseInsideHeight - 0.012);
      const rodW = 0.018;    // Barra/haste interna telescópica 18x18mm (sobe ancorada na base, encaixada dentro da externa)
      const cornerClearance = 0.0015;

      const barX = Math.max(0.02, innerW / 2 - sleeveW / 2 - cornerClearance);
      const barZ = Math.max(0.02, innerL / 2 - sleeveW / 2 - cornerClearance);

      // Diagonal oposta à dos 2 pistões ((-x,-z) e (+x,+z)):
      const guideCorners = [
        { cx: -barX, cz: barZ, cornerName: 'Quina Frente Direita' },
        { cx: barX, cz: -barZ, cornerName: 'Quina Traseira Esquerda' }
      ];

      guideCorners.forEach(({ cx, cz, cornerName }) => {
        const bracketThick = 0.002;
        const bracketH = Math.min(0.04, sleeveH * 0.25);
        const bracketW = sleeveW + 0.008;
        const signZ = cz > 0 ? 1 : -1;
        const signX = cx > 0 ? 1 : -1;

        // A) Barra Externa (Tubo Quadrado 25x25mm) montada sob o tampo móvel (desliza encaixada sobre a barra interna)
        const sleeveGeo = new THREE.BoxGeometry(sleeveW, sleeveH, sleeveW);
        const sleeveMesh = new THREE.Mesh(sleeveGeo, ironMat);
        const topOffset = hasTop ? tTop / 2 : 0;
        const sleeveYInLid = -topOffset - sleeveH / 2;
        sleeveMesh.position.set(cx, sleeveYInLid, cz);
        sleeveMesh.castShadow = true;
        sleeveMesh.receiveShadow = true;
        sleeveMesh.userData = {
          isHardware: true,
          isBar: true,
          barLabel: `${box.name} • Torre Fixa de Sustentação / Coluna Guia de Ferro 25x25mm (${cornerName})`,
          material: 'Aço Carbono / Ferro Tubo Quadrado 25×25mm Estrutural (Encaixe Telescópico Superior)',
          moduleName: box.name
        };
        lidGroup.add(sleeveMesh);

        // Flange superior sob o tampo móvel
        const topFlangeMesh = new THREE.Mesh(
          new THREE.BoxGeometry(sleeveW + 0.008, 0.004, sleeveW + 0.008),
          boltMat
        );
        topFlangeMesh.position.set(cx, -topOffset - 0.002, cz);
        lidGroup.add(topFlangeMesh);

        // Cantoneiras superiores de amarração na quina sob o tampo móvel
        const topBracketZ = new THREE.Mesh(
          new THREE.BoxGeometry(bracketW, bracketH, bracketThick),
          ironHighlightMat
        );
        topBracketZ.position.set(cx, -topOffset - bracketH / 2 - 0.002, cz + signZ * (sleeveW / 2 + bracketThick / 2));
        lidGroup.add(topBracketZ);

        const topBracketX = new THREE.Mesh(
          new THREE.BoxGeometry(bracketThick, bracketH, bracketW),
          ironHighlightMat
        );
        topBracketX.position.set(cx + signX * (sleeveW / 2 + bracketThick / 2), -topOffset - bracketH / 2 - 0.002, cz);
        lidGroup.add(topBracketX);

        // B) Barra Interna Guia de Ancoragem (18x18mm) presa na base da caixa (encaixada dentro do tubo 25x25mm)
        const rodGeo = new THREE.BoxGeometry(rodW, sleeveH, rodW);
        const rodMesh = new THREE.Mesh(rodGeo, chromeRodMat);
        const rodY = innerBottomY + sleeveH / 2 + 0.004;
        rodMesh.position.set(cx, rodY, cz);
        rodMesh.castShadow = true;
        rodMesh.receiveShadow = true;
        rodMesh.userData = {
          isHardware: true,
          isBar: true,
          isBaseAnchor: true,
          barLabel: `${box.name} • Barra de Ferro Guia de Ancoragem de Base (${cornerName})`,
          material: 'Aço Galvanizado 18×18mm c/ Bucha Guia Inferior (Encaixe Telescópico)',
          moduleName: box.name
        };
        metalMechanismGroup.add(rodMesh);

        // Sapata inferior horizontal de ancoragem metálica presa na base
        const flangeMesh = new THREE.Mesh(
          new THREE.BoxGeometry(sleeveW + 0.008, 0.004, sleeveW + 0.008),
          ironHighlightMat
        );
        flangeMesh.position.set(cx, innerBottomY + 0.002, cz);
        metalMechanismGroup.add(flangeMesh);

        // Cantoneiras 90° de fixação na quina da base
        const bracketZMesh = new THREE.Mesh(
          new THREE.BoxGeometry(bracketW, bracketH, bracketThick),
          ironHighlightMat
        );
        bracketZMesh.position.set(cx, innerBottomY + bracketH / 2 + 0.003, cz + signZ * (sleeveW / 2 + bracketThick / 2));
        metalMechanismGroup.add(bracketZMesh);

        const bracketXMesh = new THREE.Mesh(
          new THREE.BoxGeometry(bracketThick, bracketH, bracketW),
          ironHighlightMat
        );
        bracketXMesh.position.set(cx + signX * (sleeveW / 2 + bracketThick / 2), innerBottomY + bracketH / 2 + 0.003, cz);
        metalMechanismGroup.add(bracketXMesh);
      });
    }

    // 4. Mecanismo Pantográfico de Barras de Ferro em X (somente no modo 'pantograph')
    if (mechanism === 'pantograph') {
      const pantographSides = [-innerW / 2 + 0.02, innerW / 2 - 0.02];
      const spanZ = Math.max(0.12, innerL * 0.65);
      const ironBarThick = 0.006; // Espessura da barra chata de ferro (6mm)
      const ironBarHeight = 0.025; // Largura nominal da barra chata (25mm)

      const pivotBottomY = innerBottomY + 0.03;
      const pivotTopY = baseTopY + liftDist - 0.01;
      const verticalGap = Math.max(0.04, pivotTopY - pivotBottomY);
      const scissorCenterY = (pivotBottomY + pivotTopY) / 2;

      // Comprimento da barra pantográfica diagonal
      const barLen = Math.hypot(spanZ, verticalGap);
      const angle = Math.atan2(verticalGap, spanZ);

      pantographSides.forEach((px, sIdx) => {
        const sideLabel = sIdx === 0 ? 'Lateral Direita' : 'Lateral Esquerda';

        // Barra diagonal 1 (frente-baixo para trás-cima)
        const bar1Geo = new THREE.BoxGeometry(ironBarThick, ironBarHeight, barLen);
        const bar1Mesh = new THREE.Mesh(bar1Geo, ironMat);
        bar1Mesh.position.set(px, scissorCenterY, 0);
        bar1Mesh.rotation.x = angle;
        bar1Mesh.castShadow = true;
        bar1Mesh.userData = {
          isHardware: true,
          isBar: true,
          barLabel: `${box.name} • Barra de Ferro Pantográfica em X (${sideLabel} #1)`,
          material: 'Barra Chata de Ferro Estrutural 25×6mm',
          moduleName: box.name
        };
        metalMechanismGroup.add(bar1Mesh);

        // Barra diagonal 2 (trás-baixo para frente-cima)
        const bar2Geo = new THREE.BoxGeometry(ironBarThick, ironBarHeight, barLen);
        const bar2Mesh = new THREE.Mesh(bar2Geo, ironHighlightMat);
        // Desloca ligeiramente em X para as duas barras cruzarem sem sobrepor no mesmo plano
        bar2Mesh.position.set(px + (sIdx === 0 ? ironBarThick : -ironBarThick), scissorCenterY, 0);
        bar2Mesh.rotation.x = -angle;
        bar2Mesh.castShadow = true;
        bar2Mesh.userData = {
          isHardware: true,
          isBar: true,
          barLabel: `${box.name} • Barra de Ferro Pantográfica em X (${sideLabel} #2)`,
          material: 'Barra Chata de Ferro Estrutural 25×6mm',
          moduleName: box.name
        };
        metalMechanismGroup.add(bar2Mesh);

        // Pino central de articulação metálico com arruela
        const pinGeo = new THREE.CylinderGeometry(0.007, 0.007, ironBarThick * 3.5, 16);
        pinGeo.rotateZ(Math.PI / 2);
        const pinMesh = new THREE.Mesh(pinGeo, boltMat);
        pinMesh.position.set(px + (sIdx === 0 ? ironBarThick / 2 : -ironBarThick / 2), scissorCenterY, 0);
        metalMechanismGroup.add(pinMesh);

        // Trilhos / Guias horizontais de aço nas extremidades da tesoura
        const railLen = spanZ + 0.04;
        const railGeo = new THREE.BoxGeometry(0.015, 0.008, railLen);
        const railBottom = new THREE.Mesh(railGeo, ironMat);
        railBottom.position.set(px, pivotBottomY, 0);
        metalMechanismGroup.add(railBottom);

        const railTop = new THREE.Mesh(railGeo, ironMat);
        railTop.position.set(px, pivotTopY, 0);
        metalMechanismGroup.add(railTop);
      });
    }

    // 5. Acionamento:
    // - Modo 'telescopic': 2× Pistões a Gás (ou 2× Atuadores Lineares 12V) em quinas opostas em DIAGONAL
    // - Modo 'pantograph': 1× Pistão a Gás Central (ou 1× Atuador Linear 12V Central) em X=0, Z=0
    const actuatorType: LiftActuatorType =
      box.liftActuatorType === 'linear_actuator' ? 'linear_actuator' : 'gas_strut';
    const forceSpec = calculateVerticalLiftForce(box, Math.round(w * 1000), Math.round(l * 1000));

    const yBottom = innerBottomY + 0.004;
    const yTopClosed = baseTopY - 0.004;
    const closedDist = Math.max(0.08, yTopClosed - yBottom);
    const cylLen = Math.max(0.06, closedDist - 0.052);

    // Regra técnica de extensão: o curso da haste não pode exceder o comprimento que cabe dentro do cilindro
    const maxStroke = Math.max(0.03, cylLen - 0.020);
    const safeLiftDist = Math.min(liftDist, maxStroke);
    const totalH = closedDist + safeLiftDist;
    const strokeLabelMm = forceSpec.strokeMm;

    const bracketMat = new THREE.MeshStandardMaterial({
      color: 0x475569, // Base/sapata estampada em aço zincado
      metalness: 0.82,
      roughness: 0.32
    });

    // Posições dos pistões/atuadores: 2 quinas em diagonal (telescopic) ou 1 central (pantograph)
    const diagCornerX = Math.max(0.024, innerW / 2 - 0.044); // Folga limpa do sarrafo longitudinal (15mm) + meia sapata (22mm)
    const diagCornerZ = Math.max(0.024, innerL / 2 - 0.030); // Rente às paredes frontal/traseira com folga para a sapata
    const actuatorPlacements: Array<{ x: number; z: number; label: string }> =
      mechanism === 'telescopic'
        ? [
            { x: -diagCornerX, z: -diagCornerZ, label: 'Diagonal Traseira Direita' },
            { x: diagCornerX, z: diagCornerZ, label: 'Diagonal Frente Esquerda' }
          ]
        : [{ x: 0, z: 0, label: 'Central' }];

    if (actuatorType === 'linear_actuator') {
      // ── Atuador(es) Linear(es) Elétrico(s) 12V DC (IP65) ──
      const actuatorBodyMat = new THREE.MeshStandardMaterial({
        color: 0xcbd5e1, // Tubo guia externo em alumínio anodizado prata
        metalness: 0.86,
        roughness: 0.24
      });
      const gearboxMat = new THREE.MeshStandardMaterial({
        color: 0x334155, // Carcaça de redução em alumínio fundido grafite
        metalness: 0.72,
        roughness: 0.36
      });
      const motorMat = new THREE.MeshStandardMaterial({
        color: 0x0f172a, // Corpo cilíndrico do motor elétrico 12V DC preto
        metalness: 0.55,
        roughness: 0.38
      });
      const motorAccentMat = new THREE.MeshStandardMaterial({
        color: 0x0284c7, // Anel/tampa técnica azul 12V IP65
        metalness: 0.5,
        roughness: 0.35
      });
      const shaftMat = new THREE.MeshStandardMaterial({
        color: 0xf8fafc, // Haste telescópica interna em aço inox polido
        metalness: 0.96,
        roughness: 0.08
      });

      actuatorPlacements.forEach((pos) => {
        const actuatorGroup = new THREE.Group();
        actuatorGroup.name = 'LinearActuatorAssembly';
        actuatorGroup.position.set(pos.x, yBottom, pos.z);

        // (A) Base inferior de ancoragem com garfo U-clevis e pino transversal
        const basePlate = new THREE.Mesh(
          new THREE.BoxGeometry(0.052, 0.004, 0.052),
          bracketMat
        );
        basePlate.position.set(0, 0.002, 0);
        actuatorGroup.add(basePlate);

        [-0.011, 0.011].forEach((earX) => {
          const ear = new THREE.Mesh(
            new THREE.BoxGeometry(0.004, 0.022, 0.024),
            bracketMat
          );
          ear.position.set(earX, 0.015, 0);
          actuatorGroup.add(ear);
        });

        const bottomPin = new THREE.Mesh(
          new THREE.CylinderGeometry(0.004, 0.004, 0.032, 16),
          boltMat
        );
        bottomPin.rotateZ(Math.PI / 2);
        bottomPin.position.set(0, 0.018, 0);
        actuatorGroup.add(bottomPin);

        // (B) Caixa de engrenagens / redução inferior (alumínio fundido)
        const gearH = Math.min(0.044, closedDist * 0.24);
        const gearCenterY = 0.022 + gearH / 2;
        const gearbox = new THREE.Mesh(
          new THREE.BoxGeometry(0.044, gearH, 0.040),
          gearboxMat
        );
        gearbox.position.set(0, gearCenterY, 0);
        gearbox.castShadow = true;
        actuatorGroup.add(gearbox);

        // (C) Motor elétrico 12V DC apontado para o interior da caixa (evita atravessar a parede lateral)
        const motorDirX = pos.x > 0 ? -1 : 1;
        const motorRadius = 0.018;
        const motorLen = Math.min(0.115, Math.max(0.055, cylLen * 0.62));
        const motorOffsetX = motorDirX * Math.min(0.036, Math.max(0.028, innerW / 2 - 0.030));
        const motorBaseY = 0.024;
        const motorMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(motorRadius, motorRadius, motorLen, 24),
          motorMat
        );
        motorMesh.position.set(motorOffsetX, motorBaseY + motorLen / 2, 0);
        motorMesh.castShadow = true;
        actuatorGroup.add(motorMesh);

        // Tampa superior e anel de identificação 12V do motor
        const motorCap = new THREE.Mesh(
          new THREE.CylinderGeometry(motorRadius * 0.94, motorRadius, 0.008, 24),
          motorAccentMat
        );
        motorCap.position.set(motorOffsetX, motorBaseY + motorLen + 0.004, 0);
        actuatorGroup.add(motorCap);

        // Ponte de acoplamento entre caixa de engrenagens e motor 12V
        const motorBridge = new THREE.Mesh(
          new THREE.BoxGeometry(Math.abs(motorOffsetX), gearH * 0.72, 0.028),
          gearboxMat
        );
        motorBridge.position.set(motorOffsetX / 2, gearCenterY, 0);
        actuatorGroup.add(motorBridge);

        // (D) Tubo guia externo em alumínio anodizado (Ø30mm)
        const outerTubeStartY = 0.022 + gearH;
        const outerTubeLen = Math.max(0.05, closedDist - outerTubeStartY - 0.028);
        const outerTube = new THREE.Mesh(
          new THREE.CylinderGeometry(0.015, 0.015, outerTubeLen, 24),
          actuatorBodyMat
        );
        outerTube.position.set(0, outerTubeStartY + outerTubeLen / 2, 0);
        outerTube.castShadow = true;
        actuatorGroup.add(outerTube);

        // Anel raspador / vedação IP65 no topo da camisa externa
        const wiperCollar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.0162, 0.0162, 0.009, 24),
          motorMat
        );
        wiperCollar.position.set(0, outerTubeStartY + outerTubeLen + 0.0045, 0);
        actuatorGroup.add(wiperCollar);

        // (E) Haste telescópica interna em aço inox (Ø20mm) + anel técnico azul 12V junto ao terminal superior
        const shaftTopY = totalH - 0.020;
        const shaftVisLen = Math.max(0.012, shaftTopY - (outerTubeStartY + outerTubeLen + 0.009));
        const shaftInsideLen = Math.max(0.025, outerTubeLen - safeLiftDist);
        const shaftTotalLen = shaftVisLen + shaftInsideLen;
        const shaftMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.010, 0.010, shaftTotalLen, 20),
          shaftMat
        );
        shaftMesh.position.set(0, shaftTopY - shaftTotalLen / 2, 0);
        shaftMesh.castShadow = true;
        actuatorGroup.add(shaftMesh);

        // Anel técnico azul 12V sob a cabeça do fuso
        const topAccentCollar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.013, 0.013, 0.012, 20),
          motorAccentMat
        );
        topAccentCollar.position.set(0, shaftTopY - 0.006, 0);
        actuatorGroup.add(topAccentCollar);

        // (F) Cabeça de acoplamento superior + garfo U-clevis + chapa aparafusada sob o tampo móvel
        const topClevisHead = new THREE.Mesh(
          new THREE.CylinderGeometry(0.010, 0.010, 0.014, 16),
          gearboxMat
        );
        topClevisHead.position.set(0, totalH - 0.018, 0);
        actuatorGroup.add(topClevisHead);

        const topPin = new THREE.Mesh(
          new THREE.CylinderGeometry(0.004, 0.004, 0.032, 16),
          boltMat
        );
        topPin.rotateZ(Math.PI / 2);
        topPin.position.set(0, totalH - 0.016, 0);
        actuatorGroup.add(topPin);

        [-0.011, 0.011].forEach((earX) => {
          const ear = new THREE.Mesh(
            new THREE.BoxGeometry(0.004, 0.020, 0.024),
            bracketMat
          );
          ear.position.set(earX, totalH - 0.012, 0);
          actuatorGroup.add(ear);
        });

        const topPlate = new THREE.Mesh(
          new THREE.BoxGeometry(0.052, 0.004, 0.052),
          bracketMat
        );
        topPlate.position.set(0, totalH - 0.002, 0);
        actuatorGroup.add(topPlate);

        actuatorGroup.userData = {
          isHardware: true,
          isBar: false,
          hardwareType: 'linear_actuator',
          forceN: forceSpec.linearActuator.recommendedN,
          barLabel: `${box.name} • Atuador Linear Elétrico 12V (${pos.label} · ${forceSpec.linearActuator.recommendedN}N · curso ${strokeLabelMm}mm)`,
          material: 'Atuador Linear Elétrico 12V DC Alumínio / Inox IP65 c/ Fim de Curso',
          moduleName: box.name
        };
        metalMechanismGroup.add(actuatorGroup);
      });
    } else {
      // ── Pistão(ões) a Gás Industrial(is) (DIN 71805 / Stabilus LIFT-O-MAT) ──
      const gasStrutTubeMat = new THREE.MeshStandardMaterial({
        color: 0x090d16, // Pintura epóxi automotiva preta acetinada
        metalness: 0.55,
        roughness: 0.35
      });
      const gasStrutSealMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0, // Colar retentor e bucha usinada em alumínio/inox
        metalness: 0.92,
        roughness: 0.15
      });
      const gasStrutLabelMat = new THREE.MeshStandardMaterial({
        color: 0xcbd5e1, // Faixa técnica serigrafada prateada
        metalness: 0.75,
        roughness: 0.25
      });
      const gasStrutRodMat = new THREE.MeshStandardMaterial({
        color: 0xf8fafc, // Haste de precisão cromo-duro retificada espelhada
        metalness: 0.98,
        roughness: 0.05
      });
      const ballJointMat = new THREE.MeshStandardMaterial({
        color: 0x64748b, // Terminal de rótula esférica fundida DIN 71805
        metalness: 0.85,
        roughness: 0.28
      });

      const rodVisLen = Math.max(0.012, totalH - (0.022 + cylLen + 0.007) - 0.020);
      const rodInsideLen = Math.max(0.020, cylLen - safeLiftDist);
      const rodTotalLen = rodVisLen + rodInsideLen;

      actuatorPlacements.forEach((pos) => {
        const strutGroup = new THREE.Group();
        strutGroup.name = 'GasStrutAssembly';
        strutGroup.position.set(pos.x, yBottom, pos.z);

        // (A) Base inferior de ancoragem aparafusada no piso/base + garfo clevis
        const basePlate = new THREE.Mesh(
          new THREE.BoxGeometry(0.044, 0.003, 0.044),
          bracketMat
        );
        basePlate.position.set(0, 0.0015, 0);
        strutGroup.add(basePlate);

        // Parafusos da sapata inferior
        [
          [-0.014, -0.014],
          [0.014, -0.014],
          [-0.014, 0.014],
          [0.014, 0.014]
        ].forEach(([px, pz]) => {
          const screwHead = new THREE.Mesh(
            new THREE.CylinderGeometry(0.0024, 0.0024, 0.002, 12),
            boltMat
          );
          screwHead.position.set(px, 0.0038, pz);
          strutGroup.add(screwHead);
        });

        // Suporte garfo inferior + pino/esfera de articulação
        [-0.009, 0.009].forEach((earX) => {
          const ear = new THREE.Mesh(
            new THREE.BoxGeometry(0.003, 0.018, 0.018),
            bracketMat
          );
          ear.position.set(earX, 0.011, 0);
          strutGroup.add(ear);
        });

        const bottomPin = new THREE.Mesh(
          new THREE.CylinderGeometry(0.0035, 0.0035, 0.024, 14),
          boltMat
        );
        bottomPin.rotateZ(Math.PI / 2);
        bottomPin.position.set(0, 0.013, 0);
        strutGroup.add(bottomPin);

        // Terminal inferior do cilindro (olhal/rótula DIN 71805)
        const socketBody = new THREE.Mesh(
          new THREE.CylinderGeometry(0.0075, 0.0075, 0.014, 16),
          ballJointMat
        );
        socketBody.position.set(0, 0.018, 0);
        strutGroup.add(socketBody);

        // (B) Cilindro de Pressão / Camisa de Aço (Ø22mm)
        const cylMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.011, 0.011, cylLen, 24),
          gasStrutTubeMat
        );
        const cylCenterY = 0.022 + cylLen / 2;
        cylMesh.position.set(0, cylCenterY, 0);
        cylMesh.castShadow = true;
        strutGroup.add(cylMesh);

        // Tampa inferior selada da camisa
        const capMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.0114, 0.0114, 0.005, 24),
          gasStrutTubeMat
        );
        capMesh.position.set(0, 0.022 + 0.0025, 0);
        strutGroup.add(capMesh);

        // Faixa técnica serigrafada prateada (especificação da força em Newtons)
        const labelMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.0112, 0.0112, 0.026, 24),
          gasStrutLabelMat
        );
        labelMesh.position.set(0, 0.022 + cylLen * 0.44, 0);
        strutGroup.add(labelMesh);

        // Colar usinado de vedação / Guia raspadora da haste (Gland Seal Ring)
        const glandMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.0118, 0.0118, 0.007, 24),
          gasStrutSealMat
        );
        glandMesh.position.set(0, 0.022 + cylLen + 0.0035, 0);
        strutGroup.add(glandMesh);

        // (C) Haste do Pistão Retificada Cromo-Duro (Ø10mm)
        const rodMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.005, 0.005, rodTotalLen, 20),
          gasStrutRodMat
        );
        const rodTopY = totalH - 0.018;
        rodMesh.position.set(0, rodTopY - rodTotalLen / 2, 0);
        rodMesh.castShadow = true;
        strutGroup.add(rodMesh);

        // (D) Terminal Superior + garfo + chapa superior aparafusada sob o tampo elevatório
        const topSocket = new THREE.Mesh(
          new THREE.CylinderGeometry(0.0075, 0.0075, 0.014, 16),
          ballJointMat
        );
        topSocket.position.set(0, totalH - 0.016, 0);
        strutGroup.add(topSocket);

        const topPin = new THREE.Mesh(
          new THREE.CylinderGeometry(0.0035, 0.0035, 0.024, 14),
          boltMat
        );
        topPin.rotateZ(Math.PI / 2);
        topPin.position.set(0, totalH - 0.013, 0);
        strutGroup.add(topPin);

        [-0.009, 0.009].forEach((earX) => {
          const ear = new THREE.Mesh(
            new THREE.BoxGeometry(0.003, 0.018, 0.018),
            bracketMat
          );
          ear.position.set(earX, totalH - 0.011, 0);
          strutGroup.add(ear);
        });

        const topPlate = new THREE.Mesh(
          new THREE.BoxGeometry(0.044, 0.003, 0.044),
          bracketMat
        );
        topPlate.position.set(0, totalH - 0.0015, 0);
        strutGroup.add(topPlate);

        strutGroup.userData = {
          isHardware: true,
          isBar: false,
          hardwareType: 'gas_strut',
          forceN: forceSpec.gasStrut.recommendedN,
          barLabel: `${box.name} • Pistão a Gás de Elevação (${pos.label} · ${forceSpec.gasStrut.recommendedN}N · curso ${strokeLabelMm}mm)`,
          material: 'Mola a Gás Industrial DIN 71805 Aço Cromo-Duro / Epóxi',
          moduleName: box.name
        };
        metalMechanismGroup.add(strutGroup);
      });
    }

    // 6. Grupo Superior Elevatório (painel e reforços sob o tampo)
    if (hasTop) {
      const exclusionZones = box ? getUpperCabinetExclusionZones(box, w, l) : [];
      const hasCabExcl = exclusionZones.length > 0;
      const lidLabel = hasCabExcl
        ? `${box.name} • Tampo Superior Elevatório Vazado CNC c/ Apoio do Aéreo (${tTopMm}mm)`
        : isOpen
        ? `${box.name} • Tampo Superior Elevatório (+${Math.round(liftDist * 1000)}mm) (${tTopMm}mm)`
        : `${box.name} • Tampo Superior Elevatório (${tTopMm}mm)`;

      addTopPanel(
        lidGroup,
        w,
        tTop,
        l,
        0,
        0,
        0,
        mat,
        edgeMat,
        box.id,
        container,
        lidLabel,
        box,
        {
          thicknessMm: tTopMm,
          woodMaterial: woodMat,
          moduleName: box.name,
          partType: 'top_lift',
          material: `${woodMat} ${tTopMm}mm Impermeabilizado`
        }
      );

      // Moldura inferior de madeira de reforço sob o tampo (sub-quadro de ancoragem dos suportes de ferro)
      const apronThick = 0.015;
      const apronH = 0.025;
      const apronW = Math.max(0.04, innerW - 0.01);
      const apronL = Math.max(0.04, innerL - 0.01);
      const apronMat = mat;

      // Travessa longitudinal direita sob o tampo
      const apronR = new THREE.Mesh(new THREE.BoxGeometry(apronThick, apronH, apronL), apronMat);
      apronR.position.set(-apronW / 2 + apronThick / 2, -tTop / 2 - apronH / 2, 0);
      apronR.userData = {
        isWoodPart: true,
        dimW: apronThick,
        dimH: apronH,
        dimL: apronL,
        thicknessMm: 15,
        partLabel: `${box.name} • Sarrafo Reforço Sob Tampo (Direito 25×15mm)`,
        woodMaterial: woodMat,
        moduleName: box.name,
        partType: 'reinforcement'
      };
      lidGroup.add(apronR);

      // Travessa longitudinal esquerda sob o tampo
      const apronLMesh = new THREE.Mesh(new THREE.BoxGeometry(apronThick, apronH, apronL), apronMat);
      apronLMesh.position.set(apronW / 2 - apronThick / 2, -tTop / 2 - apronH / 2, 0);
      apronLMesh.userData = {
        isWoodPart: true,
        dimW: apronThick,
        dimH: apronH,
        dimL: apronL,
        thicknessMm: 15,
        partLabel: `${box.name} • Sarrafo Reforço Sob Tampo (Esquerdo 25×15mm)`,
        woodMaterial: woodMat,
        moduleName: box.name,
        partType: 'reinforcement'
      };
      lidGroup.add(apronLMesh);
    }
  }
}
