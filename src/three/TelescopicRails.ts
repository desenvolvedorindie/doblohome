import * as THREE from 'three';
import { MaterialLibrary } from './Materials';
import { SlideRailType, SteelProfileUnit, getAluminumProfileSpec, getProfileDimM } from '../types';

/**
 * Construtor do Sistema Deslizante do Rack de Teto
 * Sistema por Trilhos de Janela de Correr em Alumínio Extrudado com Roldanas de Nylon Blindadas e Rolamentos Inox.
 * Substitui corrediças telescópicas de gaveta por um sistema de esquadria de janela de correr resistente a chuva, poeira, lama e intempéries.
 */
export class TelescopicRailsBuilder {
  /**
   * Cria geometria de tubo retangular de alumínio com fenda/rasgo longitudinal contínuo
   * usinado de uma ponta à outra ("cavado de um canto a outro") para a passagem dos parafusos guia M8 e arruelas de teflon.
   */
  public static createSlottedTubeGeometry(
    width: number,
    height: number,
    length: number,
    slotHeight: number,
    wallThickness: number,
    slotFacing: 'left' | 'right' | 'front' | 'rear',
    axis: 'z' | 'x' = 'z'
  ): THREE.BufferGeometry {
    const shape = new THREE.Shape();
    const W = width;
    const H = height;
    const t = wallThickness;
    const S = slotHeight;

    const sign = (slotFacing === 'left' || slotFacing === 'rear') ? -1 : 1;

    const uBackOuter = -sign * (W / 2);
    const uBackInner = -sign * (W / 2 - t);
    const uFrontOuter = sign * (W / 2);
    const uFrontInner = sign * (W / 2 - t);

    const vTopOuter = H / 2;
    const vTopInner = H / 2 - t;
    const vBottomOuter = -H / 2;
    const vBottomInner = -H / 2 + t;

    const vSlotTop = S / 2;
    const vSlotBottom = -S / 2;

    // Perfil tubular em C / fenda usinada contínua de ponta a ponta
    shape.moveTo(uBackOuter, vBottomOuter);
    shape.lineTo(uFrontOuter, vBottomOuter);
    shape.lineTo(uFrontOuter, vSlotBottom);
    shape.lineTo(uFrontInner, vSlotBottom);
    shape.lineTo(uFrontInner, vBottomInner);
    shape.lineTo(uBackInner, vBottomInner);
    shape.lineTo(uBackInner, vTopInner);
    shape.lineTo(uFrontInner, vTopInner);
    shape.lineTo(uFrontInner, vSlotTop);
    shape.lineTo(uFrontOuter, vSlotTop);
    shape.lineTo(uFrontOuter, vTopOuter);
    shape.lineTo(uBackOuter, vTopOuter);
    shape.closePath();

    const extrudeSettings: THREE.ExtrudeGeometryOptions = {
      depth: length,
      bevelEnabled: false
    };

    const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    geo.center();

    if (axis === 'x') {
      geo.rotateY(Math.PI / 2);
    }

    return geo;
  }

  /**
   * Cria um conjunto de Roldana de Nylon com Rolamento Blindado em Aço Inox para Trilho de Janela de Correr.
   * Inclui suporte/chassi metálico de fixação, roldana de nylon autolubrificante, rolamento blindado e eixo com trava Parlock.
   */
  public static createWindowRoller(
    mats: any,
    axis: 'x' | 'z',
    headSide: 1 | -1
  ): THREE.Group {
    const rollerGroup = new THREE.Group();

    // 1. Chassi / Suporte metálico da roldana (fixado na aba inferior da bandeja móvel)
    const bracketW = axis === 'x' ? 0.018 : 0.032;
    const bracketL = axis === 'x' ? 0.032 : 0.018;
    const bracketGeo = new THREE.BoxGeometry(bracketW, 0.012, bracketL);
    const bracket = new THREE.Mesh(bracketGeo, mats.telescopicRail);
    bracket.position.y = 0.005;
    bracket.castShadow = true;
    rollerGroup.add(bracket);

    // 2. Roda da Roldana em Nylon de Engenharia (alta resistência e baixo atrito)
    const wheelR = 0.012; // 24mm de diâmetro de rolagem
    const wheelThick = 0.007; // 7mm de espessura com garganta de guia
    const wheelGeo = new THREE.CylinderGeometry(wheelR, wheelR, wheelThick, 20);
    if (axis === 'x') {
      wheelGeo.rotateZ(Math.PI / 2);
    } else {
      wheelGeo.rotateX(Math.PI / 2);
    }
    const nylonMat = mats.flexiblePanelSubstrate || mats.telescopicRail;
    const wheel = new THREE.Mesh(wheelGeo, nylonMat);
    wheel.position.y = -0.002;
    wheel.castShadow = true;
    rollerGroup.add(wheel);

    // 3. Rolamento Central Blindado em Aço Inox (esferas de aço inox blindadas contra pó/água)
    const bearingGeo = new THREE.CylinderGeometry(0.006, 0.006, wheelThick + 0.0015, 14);
    if (axis === 'x') {
      bearingGeo.rotateZ(Math.PI / 2);
    } else {
      bearingGeo.rotateX(Math.PI / 2);
    }
    const bearing = new THREE.Mesh(bearingGeo, mats.telescopicRail);
    bearing.position.y = -0.002;
    bearing.castShadow = true;
    rollerGroup.add(bearing);

    // 4. Eixo Central M8 em Aço Inox
    const shaftLen = 0.026;
    const shaftGeo = new THREE.CylinderGeometry(0.004, 0.004, shaftLen, 12);
    if (axis === 'x') shaftGeo.rotateZ(Math.PI / 2);
    else shaftGeo.rotateX(Math.PI / 2);
    const shaft = new THREE.Mesh(shaftGeo, mats.telescopicRail);
    shaft.position.y = -0.002;
    shaft.castShadow = true;
    rollerGroup.add(shaft);

    // 5. Cabeça do parafuso flangeada sextavada
    const headGeo = new THREE.CylinderGeometry(0.007, 0.007, 0.004, 12);
    if (axis === 'x') headGeo.rotateZ(Math.PI / 2);
    else headGeo.rotateX(Math.PI / 2);
    const head = new THREE.Mesh(headGeo, mats.telescopicRail);
    head.position.y = -0.002;
    if (axis === 'x') head.position.x = headSide * 0.013;
    else head.position.z = headSide * 0.013;
    head.castShadow = true;
    rollerGroup.add(head);

    // 6. Porca Parlock Auto-travante M8 em Inox
    const nutGeo = new THREE.CylinderGeometry(0.0065, 0.0065, 0.0045, 6);
    if (axis === 'x') nutGeo.rotateZ(Math.PI / 2);
    else nutGeo.rotateX(Math.PI / 2);
    const nut = new THREE.Mesh(nutGeo, mats.telescopicRail);
    nut.position.y = -0.002;
    if (axis === 'x') nut.position.x = -headSide * 0.013;
    else nut.position.z = -headSide * 0.013;
    nut.castShadow = true;
    rollerGroup.add(nut);

    // 7. Aba / Trava de Segurança Anti-Descarrilamento
    const lockGeo = new THREE.BoxGeometry(
      axis === 'x' ? 0.004 : 0.014,
      0.008,
      axis === 'x' ? 0.014 : 0.004
    );
    const lock = new THREE.Mesh(lockGeo, mats.telescopicRail);
    lock.position.y = -0.008;
    rollerGroup.add(lock);

    rollerGroup.userData = {
      isBoltGuide: true,
      isWindowRoller: true,
      isHardware: true,
      barLabel: 'Roldana de Nylon com Rolamento Inox p/ Trilho de Janela (Guia Deslizante)',
      profileSpec: 'Roldana de Nylon Blindada c/ Rolamento Inox 28mm p/ Janela de Correr',
    };

    return rollerGroup;
  }

  /**
   * Cria um conjunto de parafuso guia deslizante M8 em Aço Inox com arruelas de Teflon/Nylon e porca Parlock.
   * Utilizado no sistema de 3 parafusos correndo entre as duas barras finas paralelas.
   * Recalculado para comprimento M8 × 25 mm (elimina a sobra excessiva que passava para o outro lado).
   */
  public static createGuideBolt(
    mats: any,
    axis: 'x' | 'z',
    headSide: 1 | -1
  ): THREE.Group {
    const boltGroup = new THREE.Group();

    // 1. Eixo central M8 em Aço Inox recalculado (haste M8 × 25 mm: elimina transpasse excessivo)
    const shaftLen = 0.025;
    const shaftGeo = new THREE.CylinderGeometry(0.004, 0.004, shaftLen, 12);
    if (axis === 'x') shaftGeo.rotateZ(Math.PI / 2);
    else shaftGeo.rotateX(Math.PI / 2);
    const shaft = new THREE.Mesh(shaftGeo, mats.telescopicRail);
    if (axis === 'x') shaft.position.x = -headSide * 0.0115;
    else shaft.position.z = -headSide * 0.0115;
    shaft.castShadow = true;
    boltGroup.add(shaft);

    // 2. Cabeça do parafuso flangeada sextavada/abaulada M8 Inox DIN 6921 / DIN 7380 (alojada na cavidade interna do tubo)
    const headGeo = new THREE.CylinderGeometry(0.0075, 0.0075, 0.0035, 12);
    if (axis === 'x') headGeo.rotateZ(Math.PI / 2);
    else headGeo.rotateX(Math.PI / 2);
    const head = new THREE.Mesh(headGeo, mats.telescopicRail);
    if (axis === 'x') head.position.x = headSide * 0.001;
    else head.position.z = headSide * 0.001;
    head.castShadow = true;
    boltGroup.add(head);

    // 3. Arruelas deslizantes espaçadoras em Nylon / Teflon de baixo atrito
    const washerGeo = new THREE.CylinderGeometry(0.0085, 0.0085, 0.002, 14);
    if (axis === 'x') washerGeo.rotateZ(Math.PI / 2);
    else washerGeo.rotateX(Math.PI / 2);
    const washerMat = mats.flexiblePanelSubstrate || mats.telescopicRail;

    // Arruela interna deslizante na fenda interna do tubo guia (encostada na face interna da chapa com a fenda)
    const washerInner = new THREE.Mesh(washerGeo, washerMat);
    if (axis === 'x') washerInner.position.x = -headSide * 0.007;
    else washerInner.position.z = -headSide * 0.007;
    washerInner.castShadow = true;
    boltGroup.add(washerInner);

    // Arruela espaçadora externa na folga de deslizamento (6mm) entre o tubo guia e a longarina da bandeja
    const washerOuter = new THREE.Mesh(washerGeo, washerMat);
    if (axis === 'x') washerOuter.position.x = -headSide * 0.013;
    else washerOuter.position.z = -headSide * 0.013;
    washerOuter.castShadow = true;
    boltGroup.add(washerOuter);

    // 4. Porca Parlock Auto-travante M8 em Inox DIN 985 (ancorada na face interna da longarina da bandeja)
    const nutGeo = new THREE.CylinderGeometry(0.0065, 0.0065, 0.006, 6);
    if (axis === 'x') nutGeo.rotateZ(Math.PI / 2);
    else nutGeo.rotateX(Math.PI / 2);
    const nut = new THREE.Mesh(nutGeo, mats.telescopicRail);
    if (axis === 'x') nut.position.x = -headSide * 0.021;
    else nut.position.z = -headSide * 0.021;
    nut.castShadow = true;
    boltGroup.add(nut);

    boltGroup.userData = {
      isBoltGuide: true,
      isThreeBoltsSlide: true,
      isHardware: true,
      barLabel: 'Parafuso Guia Deslizante M8 × 25 mm Inox c/ Arruela Teflon (Sistema 3 Parafusos)',
      profileSpec: 'Parafuso Inox M8 × 25 mm Flangeado DIN 6921 + 2x Arruelas Teflon Anti-Atrito + Porca Parlock M8 DIN 985'
    };

    return boltGroup;
  }

  /**
   * Cria o trilho guia de janela como THREE.Mesh (para refletir perfeitamente nas peças e corte)
   * com crista de rolamento e batentes de borracha vulcanizada integrados.
   */
  private static createWindowRailMesh(
    mats: any,
    railW: number,
    railH: number,
    length: number,
    isLongitudinal: boolean
  ): THREE.Mesh {
    // 1. Calha / Perfil Principal de Alumínio de Janela de Correr
    const trackGeo = isLongitudinal
      ? new THREE.BoxGeometry(railW, railH, length)
      : new THREE.BoxGeometry(length, railH, railW);
    const track = new THREE.Mesh(trackGeo, mats.telescopicRail);
    track.castShadow = true;

    // 2. Pista Central / Crista de Rolagem para a Roldana da Janela
    const ridgeH = 0.004;
    const ridgeW = 0.004;
    const ridgeGeo = isLongitudinal
      ? new THREE.BoxGeometry(ridgeW, ridgeH, length)
      : new THREE.BoxGeometry(length, ridgeH, ridgeW);
    const ridge = new THREE.Mesh(ridgeGeo, mats.telescopicRail);
    ridge.position.y = railH / 2 + ridgeH / 2;
    track.add(ridge);

    // 3. Batentes de Fim de Curso em Borracha Vulcanizada (Stoppers nas duas extremidades)
    const stopperMat = mats.cableChain || mats.tireRubber || mats.telescopicRail;
    const stopperLen = 0.016;
    const stopperH = railH * 0.85;
    const stopperW = railW * 0.75;
    const stopperGeo = isLongitudinal
      ? new THREE.BoxGeometry(stopperW, stopperH, stopperLen)
      : new THREE.BoxGeometry(stopperLen, stopperH, stopperW);

    [-1, 1].forEach((endSign) => {
      const stopper = new THREE.Mesh(stopperGeo, stopperMat);
      if (isLongitudinal) {
        stopper.position.set(0, railH / 4, endSign * (length / 2 - stopperLen / 2));
      } else {
        stopper.position.set(endSign * (length / 2 - stopperLen / 2), railH / 4, 0);
      }
      track.add(stopper);
    });

    return track;
  }

  /**
   * Gatilho / Alavanca de bloqueio rápido lock-in / lock-out para corrediça Heavy Duty
   */
  public static createHeavyDutyLock(
    mats: any,
    axis: 'x' | 'z',
    _dirSign: number
  ): THREE.Group {
    const lockGroup = new THREE.Group();
    const baseW = axis === 'z' ? 0.014 : 0.024;
    const baseL = axis === 'z' ? 0.024 : 0.014;
    const baseGeo = new THREE.BoxGeometry(baseW, 0.022, baseL);
    const baseMesh = new THREE.Mesh(baseGeo, mats.telescopicRail);
    baseMesh.castShadow = true;
    lockGroup.add(baseMesh);

    // Alavanca com acabamento vinílico emborrachado azul industrial
    const handleW = axis === 'z' ? 0.010 : 0.018;
    const handleL = axis === 'z' ? 0.018 : 0.010;
    const handleGeo = new THREE.BoxGeometry(handleW, 0.014, handleL);
    const handleMat = mats.telescopicInner || mats.telescopicRail;
    const handleMesh = new THREE.Mesh(handleGeo, handleMat);
    handleMesh.position.y = -0.015;
    lockGroup.add(handleMesh);

    lockGroup.userData = {
      isHardware: true,
      isHeavyDutyLock: true,
      barLabel: 'Alavanca de Trava Lock-in / Lock-out (Corrediça Heavy Duty)',
      profileSpec: 'Gatilho de Travamento Rápido em Aço c/ Empunhadura Vinílica'
    };
    return lockGroup;
  }

  /**
   * Gaiola com rolamentos de esferas lineares em aço inox da corrediça Heavy Duty
   */
  public static createHeavyDutyBallBearingStrip(
    mats: any,
    length: number,
    axis: 'x' | 'z'
  ): THREE.Group {
    const stripGroup = new THREE.Group();
    const cageW = axis === 'z' ? 0.005 : length;
    const cageL = axis === 'z' ? length : 0.005;
    const cageGeo = new THREE.BoxGeometry(cageW, 0.020, cageL);
    const cage = new THREE.Mesh(cageGeo, mats.telescopicRail);
    stripGroup.add(cage);

    const ballCount = Math.max(3, Math.round(length / 0.12));
    const ballGeo = new THREE.SphereGeometry(0.0035, 8, 8);
    const ballMat = mats.telescopicRail;
    for (let i = 0; i < ballCount; i++) {
      const offset = -length / 2 + (length / Math.max(1, ballCount - 1)) * i;
      const b1 = new THREE.Mesh(ballGeo, ballMat);
      const b2 = new THREE.Mesh(ballGeo, ballMat);
      if (axis === 'z') {
        b1.position.set(0, 0.006, offset);
        b2.position.set(0, -0.006, offset);
      } else {
        b1.position.set(offset, 0.006, 0);
        b2.position.set(offset, -0.006, 0);
      }
      stripGroup.add(b1);
      stripGroup.add(b2);
    }

    stripGroup.userData = {
      isHardware: true,
      isHeavyDutyBallBearing: true,
      barLabel: 'Gaiola de Esferas Lineares em Aço Inox (Corrediça Heavy Duty)',
      profileSpec: 'Rolamentos Lineares Blindados de Alta Carga'
    };
    return stripGroup;
  }

  /**
   * Adiciona corrediças telescópicas industriais Heavy Duty para expansão longitudinal
   */
  public static addLongitudinalHeavyDutyRails(
    fixedGroup: THREE.Group,
    intermediateGroup: THREE.Group,
    movingGroup: THREE.Group,
    width: number,
    length: number,
    xCenter: number,
    yLevel: number,
    zCenter: number,
    directionSign: number,
    baseTopY: number,
    travelDistance?: number,
    hasSubLevels?: boolean,
    rackLength?: number,
    rackBaseTopY?: number,
    rackCenterZ?: number
  ) {
    const mats = MaterialLibrary.materials;
    const railH = 0.053; // Altura perfil 53mm
    const railW = 0.019; // Largura do conjunto 19mm

    const railX_L = (xCenter - width / 2) - (railW / 2);
    const railX_R = (xCenter + width / 2) + (railW / 2);

    const stroke = travelDistance || 0;
    let baseTrackLength: number;
    let zBaseTrack: number;

    if (rackLength) {
      const rCenterZ = (rackCenterZ !== undefined) ? rackCenterZ : -0.15;
      const zRackMin = +(rCenterZ - rackLength / 2 + 0.02).toFixed(4);
      const zRackMax = +(rCenterZ + rackLength / 2 - 0.02).toFixed(4);
      if (directionSign > 0) {
        const zMin = +(rCenterZ - 0.05).toFixed(4);
        baseTrackLength = +(zRackMax - zMin).toFixed(4);
        zBaseTrack = +((zMin + zRackMax) / 2).toFixed(4);
      } else if (directionSign < 0) {
        const zMax = +(rCenterZ + 0.05).toFixed(4);
        baseTrackLength = +(zMax - zRackMin).toFixed(4);
        zBaseTrack = +((zRackMin + zMax) / 2).toFixed(4);
      } else {
        baseTrackLength = +(zRackMax - zRackMin).toFixed(4);
        zBaseTrack = +((zRackMin + zRackMax) / 2).toFixed(4);
      }
    } else {
      const extraTrack = Math.max(0.25, Math.min(0.50, length * 0.35));
      baseTrackLength = +(length + stroke * 0.85 + extraTrack).toFixed(4);
      zBaseTrack = +(zCenter + directionSign * (stroke * 0.25)).toFixed(4);
    }

    const railCenterY = baseTopY + railH / 2;

    // 1. Calha Fixa Base Heavy Duty (Aço Zincado)
    const outerGeo = new THREE.BoxGeometry(railW * 0.35, railH, baseTrackLength);

    const outerL = new THREE.Mesh(outerGeo, mats.telescopicRail);
    outerL.position.set(railX_L - railW * 0.30, railCenterY, zBaseTrack);
    outerL.castShadow = true;
    outerL.userData = {
      isBar: true,
      isTelescopicRail: true,
      isHeavyDutySlide: true,
      isRailGuide: true,
      barLength: baseTrackLength,
      barLabel: 'Corrediça Telescópica Heavy Duty - Calha Fixa Base',
      profileSpec: 'Aço Zincado 53×19mm Heavy Duty (Cap. 150kg)'
    };
    if (fixedGroup) fixedGroup.add(outerL);

    const outerR = new THREE.Mesh(outerGeo, mats.telescopicRail);
    outerR.position.set(railX_R + railW * 0.30, railCenterY, zBaseTrack);
    outerR.castShadow = true;
    outerR.userData = {
      isBar: true,
      isTelescopicRail: true,
      isHeavyDutySlide: true,
      isRailGuide: true,
      barLength: baseTrackLength,
      barLabel: 'Corrediça Telescópica Heavy Duty - Calha Fixa Base',
      profileSpec: 'Aço Zincado 53×19mm Heavy Duty (Cap. 150kg)'
    };
    if (fixedGroup) fixedGroup.add(outerR);

    // 2. Braço Extensor Intermediário Telescópico
    if (intermediateGroup) {
      const interLength = Math.max(length * 1.30, +(length * 0.70 + stroke * 0.85).toFixed(4));
      const zMidCenter = +(zCenter + directionSign * (stroke * 0.25)).toFixed(4);
      const interGeo = new THREE.BoxGeometry(railW * 0.32, railH * 0.82, interLength);

      const interL = new THREE.Mesh(interGeo, mats.telescopicInner || mats.telescopicRail);
      interL.position.set(railX_L, yLevel, zMidCenter);
      interL.castShadow = true;
      interL.userData = {
        isBar: true,
        isTelescopicRail: true,
        isHeavyDutySlide: true,
        isRailIntermediate: true,
        barLength: interLength,
        barLabel: 'Corrediça Telescópica Heavy Duty - Estágio Intermediário',
        profileSpec: 'Aço Laminado Estágio Intermediário c/ Gaiola de Esferas'
      };
      intermediateGroup.add(interL);

      const interR = new THREE.Mesh(interGeo, mats.telescopicInner || mats.telescopicRail);
      interR.position.set(railX_R, yLevel, zMidCenter);
      interR.castShadow = true;
      interR.userData = {
        isBar: true,
        isTelescopicRail: true,
        isHeavyDutySlide: true,
        isRailIntermediate: true,
        barLength: interLength,
        barLabel: 'Corrediça Telescópica Heavy Duty - Estágio Intermediário',
        profileSpec: 'Aço Laminado Estágio Intermediário c/ Gaiola de Esferas'
      };
      intermediateGroup.add(interR);

      const cageL = TelescopicRailsBuilder.createHeavyDutyBallBearingStrip(mats, interLength * 0.8, 'z');
      cageL.position.set(railX_L, yLevel, zMidCenter);
      intermediateGroup.add(cageL);

      const cageR = TelescopicRailsBuilder.createHeavyDutyBallBearingStrip(mats, interLength * 0.8, 'z');
      cageR.position.set(railX_R, yLevel, zMidCenter);
      intermediateGroup.add(cageR);
    }

    // 3. Trilho Interno Solidário à Bandeja Móvel
    const innerGeo = new THREE.BoxGeometry(railW * 0.32, railH * 0.68, length);

    const innerL = new THREE.Mesh(innerGeo, mats.telescopicRail);
    innerL.position.set(railX_L + railW * 0.30, yLevel, zCenter);
    innerL.castShadow = true;
    innerL.userData = {
      isBar: true,
      isTelescopicRail: true,
      isHeavyDutySlide: true,
      isRailRunner: true,
      barLength: length,
      barLabel: 'Corrediça Telescópica Heavy Duty - Trilho Móvel da Gaveta',
      profileSpec: 'Trilho Interno Deslizante Heavy Duty Solidário à Bandeja'
    };
    if (movingGroup) movingGroup.add(innerL);

    const innerR = new THREE.Mesh(innerGeo, mats.telescopicRail);
    innerR.position.set(railX_R - railW * 0.30, yLevel, zCenter);
    innerR.castShadow = true;
    innerR.userData = {
      isBar: true,
      isTelescopicRail: true,
      isHeavyDutySlide: true,
      isRailRunner: true,
      barLength: length,
      barLabel: 'Corrediça Telescópica Heavy Duty - Trilho Móvel da Gaveta',
      profileSpec: 'Trilho Interno Deslizante Heavy Duty Solidário à Bandeja'
    };
    if (movingGroup) movingGroup.add(innerR);

    // 4. Alavanca / Gatilho de Bloqueio Rápido Frontal (Lock-in / Lock-out)
    const lockZ = zCenter + directionSign * (length / 2 - 0.02);
    const lockL = TelescopicRailsBuilder.createHeavyDutyLock(mats, 'z', directionSign);
    lockL.position.set(railX_L + railW * 0.30, yLevel, lockZ);
    if (movingGroup) movingGroup.add(lockL);

    const lockR = TelescopicRailsBuilder.createHeavyDutyLock(mats, 'z', directionSign);
    lockR.position.set(railX_R - railW * 0.30, yLevel, lockZ);
    if (movingGroup) movingGroup.add(lockR);

    // Braquetes de acoplamento da bandeja móvel
    const trayBracketGeo = new THREE.BoxGeometry(0.012, railH * 0.5, 0.035);
    const stepZ = length / 3;
    for (let i = -1; i <= 1; i++) {
      const bz = zCenter + i * stepZ;
      const tbL = new THREE.Mesh(trayBracketGeo, mats.telescopicRail);
      tbL.position.set(railX_L + railW * 0.45, yLevel, bz);
      tbL.userData = {
        isBar: true,
        isBracket: true,
        barLength: 0.035,
        barLabel: 'Braquete de Acoplamento da Gaveta à Corrediça Heavy Duty',
        profileSpec: 'Cantoneira de Fixação Aço Zincado'
      };
      if (movingGroup) movingGroup.add(tbL);

      const tbR = new THREE.Mesh(trayBracketGeo, mats.telescopicRail);
      tbR.position.set(railX_R - railW * 0.45, yLevel, bz);
      tbR.userData = {
        isBar: true,
        isBracket: true,
        barLength: 0.035,
        barLabel: 'Braquete de Acoplamento da Gaveta à Corrediça Heavy Duty',
        profileSpec: 'Cantoneira de Fixação Aço Zincado'
      };
      if (movingGroup) movingGroup.add(tbR);
    }
  }

  /**
   * Adiciona corrediças telescópicas industriais Heavy Duty para expansão lateral
   */
  public static addLateralHeavyDutyRails(
    fixedGroup: THREE.Group,
    intermediateGroup: THREE.Group,
    movingGroup: THREE.Group,
    width: number,
    length: number,
    xCenter: number,
    yLevel: number,
    zCenter: number,
    directionSign: number,
    baseTopY: number,
    travelDistance?: number,
    hasSubLevels?: boolean,
    rackWidth?: number,
    rackBaseTopY?: number
  ) {
    const mats = MaterialLibrary.materials;
    const railH = 0.053;
    const railL = 0.019;

    const railZ_F = (zCenter + length / 2) + (railL / 2);
    const railZ_R = (zCenter - length / 2) - (railL / 2);

    const stroke = travelDistance || 0;
    let baseTrackWidth: number;
    let xBaseTrack: number;

    const rWidth = rackWidth || (width * 1.5);
    const xRackMin = +(-rWidth / 2 + 0.02).toFixed(4);
    const xRackMax = +(+rWidth / 2 - 0.02).toFixed(4);

    // O trilho de parafusos transversal prolonga-se por toda a largura do rack, de ponta a ponta
    baseTrackWidth = +(xRackMax - xRackMin).toFixed(4);
    xBaseTrack = +((xRackMin + xRackMax) / 2).toFixed(4);

    const railCenterY = baseTopY + railH / 2;

    // 1. Calha Fixa Base Transversal
    const outerGeo = new THREE.BoxGeometry(baseTrackWidth, railH, railL * 0.35);

    const outerF = new THREE.Mesh(outerGeo, mats.telescopicRail);
    outerF.position.set(xBaseTrack, railCenterY, railZ_F + railL * 0.30);
    outerF.castShadow = true;
    outerF.userData = {
      isBar: true,
      isTelescopicRail: true,
      isHeavyDutySlide: true,
      isRailGuide: true,
      barLength: baseTrackWidth,
      barLabel: 'Corrediça Telescópica Heavy Duty Transversal - Calha Fixa',
      profileSpec: 'Aço Zincado 53×19mm Heavy Duty (Cap. 150kg)'
    };
    if (fixedGroup) fixedGroup.add(outerF);

    const outerR = new THREE.Mesh(outerGeo, mats.telescopicRail);
    outerR.position.set(xBaseTrack, railCenterY, railZ_R - railL * 0.30);
    outerR.castShadow = true;
    outerR.userData = {
      isBar: true,
      isTelescopicRail: true,
      isHeavyDutySlide: true,
      isRailGuide: true,
      barLength: baseTrackWidth,
      barLabel: 'Corrediça Telescópica Heavy Duty Transversal - Calha Fixa',
      profileSpec: 'Aço Zincado 53×19mm Heavy Duty (Cap. 150kg)'
    };
    if (fixedGroup) fixedGroup.add(outerR);

    // 2. Braço Extensor Intermediário
    if (intermediateGroup) {
      const midTrackWidth = (stroke > 0.15 || hasSubLevels)
        ? Math.max(width * 1.30, +(width * 0.70 + stroke * 0.85).toFixed(4))
        : width * 0.95;
      const xMidCenter = (stroke > 0.15 || hasSubLevels)
        ? +(xCenter + directionSign * (stroke * 0.25)).toFixed(4)
        : +(xCenter + directionSign * 0.03).toFixed(4);

      const midGeo = new THREE.BoxGeometry(midTrackWidth, railH * 0.82, railL * 0.32);
      const midF = new THREE.Mesh(midGeo, mats.telescopicInner || mats.telescopicRail);
      midF.position.set(xMidCenter, yLevel, railZ_F);
      midF.castShadow = true;
      midF.userData = {
        isBar: true,
        isTelescopicRail: true,
        isHeavyDutySlide: true,
        isRailIntermediate: true,
        barLength: midTrackWidth,
        barLabel: 'Corrediça Telescópica Heavy Duty Transversal - Estágio Intermediário',
        profileSpec: 'Aço Laminado Estágio Intermediário Transversal'
      };
      intermediateGroup.add(midF);

      const midR = new THREE.Mesh(midGeo, mats.telescopicInner || mats.telescopicRail);
      midR.position.set(xMidCenter, yLevel, railZ_R);
      midR.castShadow = true;
      midR.userData = {
        isBar: true,
        isTelescopicRail: true,
        isHeavyDutySlide: true,
        isRailIntermediate: true,
        barLength: midTrackWidth,
        barLabel: 'Corrediça Telescópica Heavy Duty Transversal - Estágio Intermediário',
        profileSpec: 'Aço Laminado Estágio Intermediário Transversal'
      };
      intermediateGroup.add(midR);

      const cageF = TelescopicRailsBuilder.createHeavyDutyBallBearingStrip(mats, midTrackWidth * 0.8, 'x');
      cageF.position.set(xMidCenter, yLevel, railZ_F);
      intermediateGroup.add(cageF);

      const cageR = TelescopicRailsBuilder.createHeavyDutyBallBearingStrip(mats, midTrackWidth * 0.8, 'x');
      cageR.position.set(xMidCenter, yLevel, railZ_R);
      intermediateGroup.add(cageR);
    }

    // 3. Trilho Interno Solidário à Bandeja Lateral
    const innerGeo = new THREE.BoxGeometry(width, railH * 0.68, railL * 0.32);

    const innerF = new THREE.Mesh(innerGeo, mats.telescopicRail);
    innerF.position.set(xCenter, yLevel, railZ_F - railL * 0.30);
    innerF.castShadow = true;
    innerF.userData = {
      isBar: true,
      isTelescopicRail: true,
      isHeavyDutySlide: true,
      isRailRunner: true,
      barLength: width,
      barLabel: 'Corrediça Telescópica Heavy Duty - Trilho Móvel Lateral',
      profileSpec: 'Trilho Interno Deslizante Heavy Duty Solidário à Bandeja Lateral'
    };
    if (movingGroup) movingGroup.add(innerF);

    const innerR = new THREE.Mesh(innerGeo, mats.telescopicRail);
    innerR.position.set(xCenter, yLevel, railZ_R + railL * 0.30);
    innerR.castShadow = true;
    innerR.userData = {
      isBar: true,
      isTelescopicRail: true,
      isHeavyDutySlide: true,
      isRailRunner: true,
      barLength: width,
      barLabel: 'Corrediça Telescópica Heavy Duty - Trilho Móvel Lateral',
      profileSpec: 'Trilho Interno Deslizante Heavy Duty Solidário à Bandeja Lateral'
    };
    if (movingGroup) movingGroup.add(innerR);

    // 4. Gatilhos de trava lateral
    const lockX = xCenter + directionSign * (width / 2 - 0.02);
    const lockF = TelescopicRailsBuilder.createHeavyDutyLock(mats, 'x', directionSign);
    lockF.position.set(lockX, yLevel, railZ_F - railL * 0.30);
    if (movingGroup) movingGroup.add(lockF);

    const lockR = TelescopicRailsBuilder.createHeavyDutyLock(mats, 'x', directionSign);
    lockR.position.set(lockX, yLevel, railZ_R + railL * 0.30);
    if (movingGroup) movingGroup.add(lockR);
  }

  /**
   * Adiciona sistema de 3 parafusos guia correndo entre 2 barras finas paralelas (expansão longitudinal)
   * Configuração anti-tombamento:
   * - 2 parafusos meio juntos na ponta final (engaste que impede a gaveta de tombar quando aberta)
   * - 1 parafuso na ponta do começo (apoio e fixação quando a gaveta está recolhida/fechada)
   * - 2 barras finas paralelas montadas com canal central por onde os parafusos deslizam
   */
  public static addLongitudinalThreeBoltsRails(
    fixedGroup: THREE.Group,
    _intermediateGroup: THREE.Group,
    movingGroup: THREE.Group,
    width: number,
    length: number,
    xCenter: number,
    yLevel: number,
    zCenter: number,
    directionSign: number,
    baseTopY: number,
    travelDistance?: number,
    hasSubLevels?: boolean,
    rackLength?: number,
    rackBaseTopY?: number,
    rackCenterZ?: number,
    l2Length?: number,
    skipRailTubes: boolean = false,
    profileUnit: SteelProfileUnit = 'mm'
  ) {
    const mats = MaterialLibrary.materials;
    const railH = 0.020;
    const thinBarW = 0.020; // 20mm de largura horizontal do tubo retangular
    const thinBarH = 0.008; // 8mm de espessura vertical de referência
    const slotGapY = 0.010; // 10mm de fenda horizontal livre para o parafuso M8

    // Folga mecânica livre (6mm) entre a face da longarina da bandeja e o tubo retangular
    // Evita aperto ou atrito por contato direto, garantindo curso suave com arruela espaçadora de Teflon
    const clearanceGap = 0.006;
    const railX_L = (xCenter - width / 2) - clearanceGap - (thinBarW / 2);
    const railX_R = (xCenter + width / 2) + clearanceGap + (thinBarW / 2);

    const stroke = travelDistance || 0;
    const tailExtension = 0.22;

    let baseTrackLength: number;
    let zBaseTrack: number;

    // Centro longitudinal de referência (alinhado aos pilares de sustentação e bandejas)
    const refCenterZ = (rackCenterZ !== undefined) ? rackCenterZ : zCenter;

    // Envergadura longitudinal dos pilares de sustentação verticais:
    // O vão entre os pilares dianteiros e traseiros é delimitado por l2Length (ou rackLength se isolado)
    const pillarSpan = l2Length ? l2Length : (rackLength ? rackLength : Math.max(length * 2, 1.80));
    const zPillarRearEdge = +(refCenterZ - pillarSpan / 2).toFixed(4);
    const zPillarFrontEdge = +(refCenterZ + pillarSpan / 2).toFixed(4);

    // O trilho NÃO vai de um canto a outro da estrutura:
    // - Gaveta Dianteira / De Cima (directionSign > 0): ocupa apenas a metade dianteira,
    //   estendendo-se do centro (com engaste de apoio para os parafusos traseiros/cauda) até o pilar dianteiro.
    // - Gaveta Traseira / De Baixo (directionSign < 0): ocupa apenas a metade traseira,
    //   estendendo-se do pilar traseiro até o centro (com engaste de apoio para os parafusos dianteiros/cauda).
    // - Sem bipartição (directionSign === 0): abrange toda a envergadura entre os pilares dianteiro e traseiro.
    let zTrackMin: number;
    let zTrackMax: number;

    if (!hasSubLevels || directionSign === 0) {
      zTrackMin = zPillarRearEdge;
      zTrackMax = zPillarFrontEdge;
    } else if (directionSign > 0) {
      zTrackMax = zPillarFrontEdge;
      const zRearBolt = +(zCenter - directionSign * (length / 2 + tailExtension - 0.04)).toFixed(4);
      zTrackMin = +(Math.min(refCenterZ, zRearBolt - 0.03)).toFixed(4);
    } else {
      zTrackMin = zPillarRearEdge;
      const zFrontBolt = +(zCenter - directionSign * (length / 2 + tailExtension - 0.04)).toFixed(4);
      zTrackMax = +(Math.max(refCenterZ, zFrontBolt + 0.03)).toFixed(4);
    }

    baseTrackLength = +(zTrackMax - zTrackMin).toFixed(4);
    zBaseTrack = +((zTrackMin + zTrackMax) / 2).toFixed(4);

    // 1. TUBOS RETANGULARES DE ALUMÍNIO C/ FENDA LONGITUDINAL CONTÍNUA M8 (ESQUERDA E DIREITA)
    // O tubo retangular (40×20×2mm) substitui o par de barras chatas paralelas soltas:
    // Uma fenda longitudinal contínua fresada de 10mm de uma ponta à outra na face voltada para a bandeja
    // permite a passagem e o deslizamento dos parafusos guia M8 e arruelas de teflon com alinhamento perfeito,
    // encostando diretamente na estrutura inferior e superior para solda/fixação contínua.
    const tubeW = getProfileDimM(20, profileUnit); // 20mm (mm) ou ¾" = 19,05mm (inch)
    const tubeH = getProfileDimM(40, profileUnit); // 40mm (mm) ou 1 ½" = 38,1mm (inch)
    const wallThick = 0.002; // 2mm de espessura de parede do perfil tubular
    const slotH = 0.010; // 10mm de fenda usinada de ponta a ponta ("cavado de um canto a outro")

    const leftTubeGeo = TelescopicRailsBuilder.createSlottedTubeGeometry(tubeW, tubeH, baseTrackLength, slotH, wallThick, 'right', 'z');
    const rightTubeGeo = TelescopicRailsBuilder.createSlottedTubeGeometry(tubeW, tubeH, baseTrackLength, slotH, wallThick, 'left', 'z');

    const leftTube = new THREE.Mesh(leftTubeGeo, mats.telescopicRail);
    leftTube.position.set(railX_L, yLevel, zBaseTrack);
    leftTube.castShadow = true;
    leftTube.userData = {
      isBar: true,
      isTelescopicRail: true,
      isRailGuide: true,
      isThinGuideBar: true,
      isSlottedGuideTube: true,
      barLength: baseTrackLength,
      barLabel: 'Tubo Retangular Guia Deslizante c/ Fenda M8 (Esquerda)',
      profileSpec: `${getAluminumProfileSpec('40x20', profileUnit, 2.0)} c/ Fenda Longitudinal M8`,
      material: 'Alumínio Estrutural 6063-T5'
    };
    if (fixedGroup && !skipRailTubes) fixedGroup.add(leftTube);

    const rightTube = new THREE.Mesh(rightTubeGeo, mats.telescopicRail);
    rightTube.position.set(railX_R, yLevel, zBaseTrack);
    rightTube.castShadow = true;
    rightTube.userData = {
      isBar: true,
      isTelescopicRail: true,
      isRailGuide: true,
      isThinGuideBar: true,
      isSlottedGuideTube: true,
      barLength: baseTrackLength,
      barLabel: 'Tubo Retangular Guia Deslizante c/ Fenda M8 (Direita)',
      profileSpec: `${getAluminumProfileSpec('40x20', profileUnit, 2.0)} c/ Fenda Longitudinal M8`,
      material: 'Alumínio Estrutural 6063-T5'
    };
    if (fixedGroup && !skipRailTubes) fixedGroup.add(rightTube);

    // 1.1 LIGAÇÃO VERTICAL DE BAIXO PARA CIMA ENTRE OS TUBOS RETANGULARES DESLIZANTES (2 SUB-NÍVEIS)
    if (hasSubLevels && directionSign > 0 && fixedGroup) {
      const subLevelDeltaY = tubeH;
      const gapY = +(subLevelDeltaY - tubeH).toFixed(4);
      const yGapCenter = +(yLevel - (tubeH / 2) - (gapY / 2)).toFixed(4);

      // Limites em Z do tubo inferior (direção traseira)
      const zLowerMin = zPillarRearEdge;
      const zBoltLower = +(refCenterZ + (length / 2 - 0.05)).toFixed(4);
      const zLowerMax = +(Math.max(refCenterZ, zBoltLower + 0.03)).toFixed(4);

      const zOverlapMin = Math.max(zTrackMin, zLowerMin);
      const zOverlapMax = Math.min(zTrackMax, zLowerMax);
      const zOverlapLen = +(zOverlapMax - zOverlapMin).toFixed(4);
      const zOverlapCenter = +((zOverlapMin + zOverlapMax) / 2).toFixed(4);

      if (zOverlapLen > 0.10 && gapY > 0.0005) {
        // A. Perfil espaçador horizontal maciço no vão de 8mm entre o topo do tubo inferior e a base do tubo superior
        const spacerGeo = new THREE.BoxGeometry(tubeW, gapY, zOverlapLen);
        const spacerL = new THREE.Mesh(spacerGeo, mats.telescopicRail);
        spacerL.position.set(railX_L, yGapCenter, zOverlapCenter);
        spacerL.castShadow = true;
        spacerL.userData = {
          isBar: true,
          isTelescopicRail: true,
          isRailGuide: true,
          barLength: zOverlapLen,
          barLabel: 'Perfil Espaçador de Ligação entre Guias Deslizantes (2 Sub-Níveis)',
          profileSpec: 'Perfil Maciço de União Alumínio 20×8mm (Sub-Nível Inferior ao Superior)',
          purpose: 'Ligação e assentamento estrutural rígido de baixo para cima entre o tubo retangular guia inferior e o superior.'
        };
        fixedGroup.add(spacerL);

        const spacerR = new THREE.Mesh(spacerGeo, mats.telescopicRail);
        spacerR.position.set(railX_R, yGapCenter, zOverlapCenter);
        spacerR.castShadow = true;
        spacerR.userData = {
          isBar: true,
          isTelescopicRail: true,
          isRailGuide: true,
          barLength: zOverlapLen,
          barLabel: 'Perfil Espaçador de Ligação entre Guias Deslizantes (2 Sub-Níveis)',
          profileSpec: 'Perfil Maciço de União Alumínio 20×8mm (Sub-Nível Inferior ao Superior)',
          purpose: 'Ligação e assentamento estrutural rígido de baixo para cima entre o tubo retangular guia inferior e o superior.'
        };
        fixedGroup.add(spacerR);

        // B. Colunas / Chapas verticais de amarração mecânica na face externa (de baixo para cima)
        // Conecta desde o fundo do tubo inferior até o topo do tubo superior (altura total = 68mm)
        const plateH = +(tubeH * 2 + gapY).toFixed(4); // 0.068m
        const plateW = 0.040; // 40mm de largura ao longo de Z
        const plateThick = 0.003; // 3mm de chapa
        const plateGeo = new THREE.BoxGeometry(plateThick, plateH, plateW);

        const plateZPositions = [
          +(zOverlapMin + 0.030).toFixed(4),
          zOverlapCenter,
          +(zOverlapMax - 0.030).toFixed(4)
        ];

        plateZPositions.forEach((pz, idx) => {
          const colL = new THREE.Mesh(plateGeo, mats.weldedSteelMetalon || mats.telescopicRail);
          colL.position.set(railX_L - tubeW / 2 - plateThick / 2, yGapCenter, pz);
          colL.castShadow = true;
          colL.userData = {
            isBar: true,
            isHardware: true,
            isTelescopicRail: true,
            barLength: plateH,
            barLabel: `Coluna de Ligação Vertical entre Tubos Guia #${idx + 1} (Esquerda)`,
            profileSpec: 'Chapa de Ligação Vertical 68×40×3mm Alumínio 6063-T5',
            purpose: 'Amarração e travamento mecânico vertical de baixo para cima entre os tubos retangulares deslizantes dos 2 sub-níveis.'
          };
          fixedGroup.add(colL);

          const colR = new THREE.Mesh(plateGeo, mats.weldedSteelMetalon || mats.telescopicRail);
          colR.position.set(railX_R + tubeW / 2 + plateThick / 2, yGapCenter, pz);
          colR.castShadow = true;
          colR.userData = {
            isBar: true,
            isHardware: true,
            isTelescopicRail: true,
            barLength: plateH,
            barLabel: `Coluna de Ligação Vertical entre Tubos Guia #${idx + 1} (Direita)`,
            profileSpec: 'Chapa de Ligação Vertical 68×40×3mm Alumínio 6063-T5',
            purpose: 'Amarração e travamento mecânico vertical de baixo para cima entre os tubos retangulares deslizantes dos 2 sub-níveis.'
          };
          fixedGroup.add(colR);
        });
      }
    }

    // Batentes de fim de curso nas duas pontas extremas da fenda horizontal do trilho
    const stopperMat = mats.cableChain || mats.tireRubber || mats.telescopicRail;
    const stopperGeo = new THREE.BoxGeometry(tubeW * 0.9, slotH * 0.9, 0.015);
    [-1, 1].forEach((endSign) => {
      const zEnd = +(zBaseTrack + endSign * (baseTrackLength / 2 - 0.012)).toFixed(4);
      const stL = new THREE.Mesh(stopperGeo, stopperMat);
      stL.position.set(railX_L, yLevel, zEnd);
      stL.userData = { isHardware: true, isRailStopper: true, barLabel: 'Batente Extremo de Segurança do Trilho de Parafusos' };
      if (fixedGroup) fixedGroup.add(stL);

      const stR = new THREE.Mesh(stopperGeo, stopperMat);
      stR.position.set(railX_R, yLevel, zEnd);
      stR.userData = { isHardware: true, isRailStopper: true, barLabel: 'Batente Extremo de Segurança do Trilho de Parafusos' };
      if (fixedGroup) fixedGroup.add(stR);
    });

    // Trava entre os intervalos de curso (limitador mecânico anti-descarrilamento)
    const zLimitStop = +(zCenter + directionSign * (-(length / 2 + tailExtension - 0.10) + stroke + 0.030)).toFixed(4);
    const isInsideRail = (zLimitStop > zBaseTrack - baseTrackLength / 2 + 0.03) && (zLimitStop < zBaseTrack + baseTrackLength / 2 - 0.03);
    if (isInsideRail) {
      const lockMat = mats.telescopicRail;
      const lockGeo = new THREE.BoxGeometry(thinBarW * 0.95, slotGapY * 0.95, 0.018);

      const lockL = new THREE.Mesh(lockGeo, lockMat);
      lockL.position.set(railX_L, yLevel, zLimitStop);
      lockL.userData = { isHardware: true, isRailStopper: true, barLabel: 'Trava Limitadora de Curso do Trilho (Anti-Descarrilamento)' };
      if (fixedGroup) fixedGroup.add(lockL);

      const lockR = new THREE.Mesh(lockGeo, lockMat);
      lockR.position.set(railX_R, yLevel, zLimitStop);
      lockR.userData = { isHardware: true, isRailStopper: true, barLabel: 'Trava Limitadora de Curso do Trilho (Anti-Descarrilamento)' };
      if (fixedGroup) fixedGroup.add(lockR);
    }

    // 2. OS 3 PARAFUSOS GUIA HORIZONTAIS FIXADOS NA LONGARINA DA BANDEJA
    // (2 parafusos mais juntos na ponta final da longarina estendida para ficarem mais recuados por dentro da estrutura + 1 no começo para apoio fechado)
    const boltZPositions = [
      zCenter - directionSign * (length / 2 + tailExtension - 0.04), // Parafuso traseiro 1 (ponta final da extensão da longarina)
      zCenter - directionSign * (length / 2 + tailExtension - 0.10), // Parafuso traseiro 2 (anti-tombamento mais junto e recuado)
      zCenter + directionSign * (length / 2 - 0.05)                  // Parafuso dianteiro (começo / fixação fechado)
    ];

    boltZPositions.forEach((bz) => {
      const boltL = TelescopicRailsBuilder.createGuideBolt(mats, 'x', -1);
      boltL.position.set(railX_L, yLevel, bz);
      boltL.userData = {
        isHardware: true,
        isBoltGuide: true,
        isThreeBoltsSlide: true,
        barLabel: 'Parafuso Guia Deslizante M8 × 25 mm Inox c/ Arruelas Teflon e Porca Parlock',
        profileSpec: 'Parafuso M8 × 25 mm Aço Inox 304 DIN 6921/7380 c/ 2x Arruelas Teflon Anti-Atrito e Porca Parlock M8'
      };
      if (movingGroup) movingGroup.add(boltL);

      const boltR = TelescopicRailsBuilder.createGuideBolt(mats, 'x', 1);
      boltR.position.set(railX_R, yLevel, bz);
      boltR.userData = {
        isHardware: true,
        isBoltGuide: true,
        isThreeBoltsSlide: true,
        barLabel: 'Parafuso Guia Deslizante M8 × 25 mm Inox c/ Arruelas Teflon e Porca Parlock',
        profileSpec: 'Parafuso M8 × 25 mm Aço Inox 304 DIN 6921/7380 c/ 2x Arruelas Teflon Anti-Atrito e Porca Parlock M8'
      };
      if (movingGroup) movingGroup.add(boltR);
    });
  }

  /**
   * Adiciona sistema de 3 parafusos guia para expansão lateral entre 2 barras finas paralelas
   */
  public static addLateralThreeBoltsRails(
    fixedGroup: THREE.Group,
    _intermediateGroup: THREE.Group,
    movingGroup: THREE.Group,
    width: number,
    length: number,
    xCenter: number,
    yLevel: number,
    zCenter: number,
    directionSign: number,
    baseTopY: number,
    travelDistance?: number,
    hasSubLevels?: boolean,
    rackWidth?: number,
    _rackBaseTopY?: number,
    skipRailTubes: boolean = false,
    profileUnit: SteelProfileUnit = 'mm'
  ) {
    const mats = MaterialLibrary.materials;
    const railH = 0.020;
    const thinBarL = 0.020; // 20mm de espessura horizontal do perfil tubular
    const thinBarH = 0.008; // 8mm de espessura vertical de referência
    const slotGapY = 0.010; // 10mm de fenda horizontal livre para o parafuso M8

    // Folga mecânica livre (6mm) entre a travessa da bandeja e o tubo retangular
    const clearanceGap = 0.006;
    const railZ_F = (zCenter + length / 2) + clearanceGap + (thinBarL / 2);
    const railZ_R = (zCenter - length / 2) - clearanceGap - (thinBarL / 2);

    const stroke = travelDistance || 0;
    let baseTrackWidth: number;
    let xBaseTrack: number;

    const rWidth = rackWidth || (width * 1.5);
    const xRackMin = +(-rWidth / 2 + 0.02).toFixed(4);
    const xRackMax = +(+rWidth / 2 - 0.02).toFixed(4);

    // O trilho de parafusos transversal prolonga-se por toda a largura do rack, de ponta a ponta
    baseTrackWidth = +(xRackMax - xRackMin).toFixed(4);
    xBaseTrack = +((xRackMin + xRackMax) / 2).toFixed(4);

    // 1. TUBOS RETANGULARES DE ALUMÍNIO TRANSVERSAIS C/ FENDA LONGITUDINAL CONTÍNUA M8
    // Substitui as 4 barras chatas transversais soltas por 2 tubos retangulares de alumínio (40×20×2mm)
    // usinados/cavados com fenda contínua de 10mm de ponta a ponta para o curso dos parafusos guia M8
    const tubeW = getProfileDimM(20, profileUnit); // 20mm (mm) ou ¾" = 19,05mm (inch)
    const tubeH = getProfileDimM(40, profileUnit); // 40mm (mm) ou 1 ½" = 38,1mm (inch)
    const wallThick = 0.002; // 2mm de espessura de parede
    const slotH = 0.010; // 10mm de rasgo fresado contínuo

    const frontTubeGeo = TelescopicRailsBuilder.createSlottedTubeGeometry(tubeW, tubeH, baseTrackWidth, slotH, wallThick, 'rear', 'x');
    const rearTubeGeo = TelescopicRailsBuilder.createSlottedTubeGeometry(tubeW, tubeH, baseTrackWidth, slotH, wallThick, 'front', 'x');

    // Tubo retangular transversal dianteiro fixo no rack base
    const frontTube = new THREE.Mesh(frontTubeGeo, mats.telescopicRail);
    frontTube.position.set(xBaseTrack, yLevel, railZ_F);
    frontTube.castShadow = true;
    frontTube.userData = {
      isBar: true,
      isTelescopicRail: true,
      isRailGuide: true,
      isThinGuideBar: true,
      isSlottedGuideTube: true,
      barLength: baseTrackWidth,
      barLabel: 'Tubo Retangular Guia Deslizante Transversal c/ Fenda M8 (Dianteiro)',
      profileSpec: `${getAluminumProfileSpec('40x20', profileUnit, 2.0)} c/ Fenda Longitudinal M8`,
      material: 'Alumínio Estrutural 6063-T5'
    };
    if (fixedGroup && !skipRailTubes) fixedGroup.add(frontTube);

    // Tubo retangular transversal traseiro fixo no rack base
    const rearTube = new THREE.Mesh(rearTubeGeo, mats.telescopicRail);
    rearTube.position.set(xBaseTrack, yLevel, railZ_R);
    rearTube.castShadow = true;
    rearTube.userData = {
      isBar: true,
      isTelescopicRail: true,
      isRailGuide: true,
      isThinGuideBar: true,
      isSlottedGuideTube: true,
      barLength: baseTrackWidth,
      barLabel: 'Tubo Retangular Guia Deslizante Transversal c/ Fenda M8 (Traseiro)',
      profileSpec: `${getAluminumProfileSpec('40x20', profileUnit, 2.0)} c/ Fenda Longitudinal M8`,
      material: 'Alumínio Estrutural 6063-T5'
    };
    if (fixedGroup && !skipRailTubes) fixedGroup.add(rearTube);

    // 1.1 LIGAÇÃO VERTICAL DE BAIXO PARA CIMA ENTRE OS TUBOS RETANGULARES TRANSVERSAIS (2 SUB-NÍVEIS)
    // No modo lateral, a asa esquerda (directionSign < 0) fica no sub-nível superior (yUpper)
    if (hasSubLevels && directionSign < 0 && fixedGroup) {
      const subLevelDeltaY = tubeH;
      const gapY = +(subLevelDeltaY - tubeH).toFixed(4);
      const yGapCenter = +(yLevel - (tubeH / 2) - (gapY / 2)).toFixed(4);

      if (gapY > 0.0005) {
        // Perfil espaçador transversal maciço sob cada trilho transversal
        const spacerGeoX = new THREE.BoxGeometry(baseTrackWidth, gapY, tubeW);
        [railZ_F, railZ_R].forEach(rz => {
          const spacer = new THREE.Mesh(spacerGeoX, mats.telescopicRail);
          spacer.position.set(xBaseTrack, yGapCenter, rz);
          spacer.castShadow = true;
          spacer.userData = {
            isBar: true,
            isTelescopicRail: true,
            isRailGuide: true,
            barLength: baseTrackWidth,
            barLabel: 'Perfil Espaçador de Ligação Transversal entre Guias (2 Sub-Níveis)',
            profileSpec: 'Perfil Maciço de União Alumínio 20×8mm (Sub-Nível Inferior ao Superior)',
            purpose: 'Ligação e assentamento estrutural rígido de baixo para cima entre o tubo retangular guia inferior e o superior.'
          };
          fixedGroup.add(spacer);
        });
      }

      // Chapas verticais de amarração mecânica de baixo para cima
      const plateH = +(tubeH * 2 + gapY).toFixed(4); // 68mm
      const plateW = 0.040; // 40mm
      const plateThick = 0.003; // 3mm
      const plateGeoX = new THREE.BoxGeometry(plateW, plateH, plateThick);

      const plateXPositions = [
        +(xBaseTrack - baseTrackWidth / 2 + 0.04).toFixed(4),
        xBaseTrack,
        +(xBaseTrack + baseTrackWidth / 2 - 0.04).toFixed(4)
      ];

      plateXPositions.forEach((px, idx) => {
        const colF = new THREE.Mesh(plateGeoX, mats.weldedSteelMetalon || mats.telescopicRail);
        colF.position.set(px, yGapCenter, railZ_F + tubeW / 2 + plateThick / 2);
        colF.castShadow = true;
        colF.userData = {
          isBar: true,
          isHardware: true,
          isTelescopicRail: true,
          barLength: plateH,
          barLabel: `Coluna de Ligação Vertical Transversal #${idx + 1} (Dianteira)`,
          profileSpec: 'Chapa de Ligação Vertical 68×40×3mm Alumínio 6063-T5',
          purpose: 'Amarração e travamento mecânico vertical de baixo para cima entre os tubos retangulares deslizantes dos 2 sub-níveis.'
        };
        fixedGroup.add(colF);

        const colR = new THREE.Mesh(plateGeoX, mats.weldedSteelMetalon || mats.telescopicRail);
        colR.position.set(px, yGapCenter, railZ_R - tubeW / 2 - plateThick / 2);
        colR.castShadow = true;
        colR.userData = {
          isBar: true,
          isHardware: true,
          isTelescopicRail: true,
          barLength: plateH,
          barLabel: `Coluna de Ligação Vertical Transversal #${idx + 1} (Traseira)`,
          profileSpec: 'Chapa de Ligação Vertical 68×40×3mm Alumínio 6063-T5',
          purpose: 'Amarração e travamento mecânico vertical de baixo para cima entre os tubos retangulares deslizantes dos 2 sub-níveis.'
        };
        fixedGroup.add(colR);
      });
    }

    // Batentes de fim de curso nas duas pontas extremas da fenda transversal
    const stopperMat = mats.cableChain || mats.tireRubber || mats.telescopicRail;
    const stopperGeo = new THREE.BoxGeometry(0.015, slotGapY * 0.9, thinBarL * 0.9);
    [-1, 1].forEach((endSign) => {
      const xEnd = +(xBaseTrack + endSign * (baseTrackWidth / 2 - 0.012)).toFixed(4);
      [railZ_F, railZ_R].forEach((rz) => {
        const st = new THREE.Mesh(stopperGeo, stopperMat);
        st.position.set(xEnd, yLevel, rz);
        st.userData = { isHardware: true, isRailStopper: true, barLabel: 'Batente Extremo de Segurança Transversal' };
        if (fixedGroup) fixedGroup.add(st);
      });
    });

    // Trava limitadora de curso entre os intervalos (anti-descarrilamento)
    const xLimitStop = +(xCenter + directionSign * (-(width / 2 + 0.22 - 0.10) + stroke + 0.030)).toFixed(4);
    const isInsideLateralRail = (xLimitStop > xBaseTrack - baseTrackWidth / 2 + 0.03) && (xLimitStop < xBaseTrack + baseTrackWidth / 2 - 0.03);
    if (isInsideLateralRail) {
      const lockMat = mats.telescopicRail;
      const lockGeo = new THREE.BoxGeometry(0.018, slotGapY * 0.95, thinBarL * 0.95);
      [railZ_F, railZ_R].forEach((rz) => {
        const lock = new THREE.Mesh(lockGeo, lockMat);
        lock.position.set(xLimitStop, yLevel, rz);
        lock.userData = { isHardware: true, isRailStopper: true, barLabel: 'Trava Limitadora de Curso Transversal (Anti-Descarrilamento)' };
        if (fixedGroup) fixedGroup.add(lock);
      });
    }

    const tailExtension = 0.22;
    // 2. OS 3 PARAFUSOS GUIA TRANSVERSAIS HORIZONTAIS FIXADOS NA BANDEJA
    // (2 parafusos mais juntos na ponta final da extensão da longarina + 1 no começo para apoio fechado)
    const boltXPositions = [
      xCenter - directionSign * (width / 2 + tailExtension - 0.04), // Parafuso traseiro 1 (ponta final interna da extensão)
      xCenter - directionSign * (width / 2 + tailExtension - 0.10), // Parafuso traseiro 2 (anti-tombamento mais junto / recuado)
      xCenter + directionSign * (width / 2 - 0.05)                  // Parafuso dianteiro (começo / fixação fechado)
    ];

    boltXPositions.forEach((bx) => {
      const boltF = TelescopicRailsBuilder.createGuideBolt(mats, 'z', 1);
      boltF.position.set(bx, yLevel, railZ_F);
      boltF.userData = {
        isHardware: true,
        isBoltGuide: true,
        isThreeBoltsSlide: true,
        barLabel: 'Parafuso Guia Deslizante M8 × 25 mm Inox c/ Arruelas Teflon e Porca Parlock',
        profileSpec: 'Parafuso M8 × 25 mm Aço Inox 304 DIN 6921/7380 c/ 2x Arruelas Teflon Anti-Atrito e Porca Parlock M8'
      };
      if (movingGroup) movingGroup.add(boltF);

      const boltR = TelescopicRailsBuilder.createGuideBolt(mats, 'z', -1);
      boltR.position.set(bx, yLevel, railZ_R);
      boltR.userData = {
        isHardware: true,
        isBoltGuide: true,
        isThreeBoltsSlide: true,
        barLabel: 'Parafuso Guia Deslizante M8 × 25 mm Inox c/ Arruelas Teflon e Porca Parlock',
        profileSpec: 'Parafuso M8 × 25 mm Aço Inox 304 DIN 6921/7380 c/ 2x Arruelas Teflon Anti-Atrito e Porca Parlock M8'
      };
      if (movingGroup) movingGroup.add(boltR);
    });
  }

  /**
   * Adiciona trilhos para expansão longitudinal (frente/trás)
   * Suporta sistema por perfil de esquadria de janela, 3 parafusos guia ou corrediças telescópicas Heavy Duty
   */
  static addLongitudinalRails(
    fixedGroup: THREE.Group,
    intermediateGroup: THREE.Group,
    movingGroup: THREE.Group,
    width: number,
    length: number,
    xCenter: number,
    yLevel: number,
    zCenter: number,
    directionSign: number,
    baseTopY: number,
    travelDistance?: number,
    hasSubLevels?: boolean,
    rackLength?: number,
    rackBaseTopY?: number,
    slideRailType: SlideRailType = 'window_profile',
    rackCenterZ?: number,
    l2Length?: number,
    skipRailTubes: boolean = false,
    profileUnit: SteelProfileUnit = 'mm'
  ) {
    if (slideRailType === 'heavy_duty') {
      return this.addLongitudinalHeavyDutyRails(
        fixedGroup,
        intermediateGroup,
        movingGroup,
        width,
        length,
        xCenter,
        yLevel,
        zCenter,
        directionSign,
        baseTopY,
        travelDistance,
        hasSubLevels,
        rackLength,
        rackBaseTopY,
        rackCenterZ
      );
    }
    if (slideRailType === 'three_bolts') {
      return this.addLongitudinalThreeBoltsRails(
        fixedGroup,
        intermediateGroup,
        movingGroup,
        width,
        length,
        xCenter,
        yLevel,
        zCenter,
        directionSign,
        baseTopY,
        travelDistance,
        hasSubLevels,
        rackLength,
        rackBaseTopY,
        rackCenterZ,
        l2Length,
        skipRailTubes,
        profileUnit
      );
    }
    const mats = MaterialLibrary.materials;
    const railH = 0.020; // Altura do perfil de esquadria 20mm
    const railW = 0.024; // Largura do trilho de janela 24mm

    const railX_L = (xCenter - width / 2) - (railW / 2);
    const railX_R = (xCenter + width / 2) + (railW / 2);

    // 1. Trilho de Janela de Correr em Alumínio Fixo no Rack Base (Mesh primário para refletir em peças e corte)
    // O trilho assenta-se diretamente sobre a face superior do rack base (baseTopY), sem flutuar no ar
    let baseTrackLength: number;
    let zBaseTrack: number;

    const stroke = travelDistance || 0;
    if (rackLength) {
      const rCenterZ = (rackCenterZ !== undefined) ? rackCenterZ : zCenter;
      const pillarSpan = Math.max(rackLength, 1.80);
      const zRackMin = +(rCenterZ - pillarSpan / 2 + 0.02).toFixed(4);
      const zRackMax = +(rCenterZ + pillarSpan / 2 - 0.02).toFixed(4);

      if (directionSign > 0) {
        // Metade dianteira (Gaveta Dianteira / De Cima)
        const zMin = +(rCenterZ - 0.05).toFixed(4);
        baseTrackLength = +(zRackMax - zMin).toFixed(4);
        zBaseTrack = +((zMin + zRackMax) / 2).toFixed(4);
      } else if (directionSign < 0) {
        // Metade traseira (Gaveta Traseira / De Baixo)
        const zMax = +(rCenterZ + 0.05).toFixed(4);
        baseTrackLength = +(zMax - zRackMin).toFixed(4);
        zBaseTrack = +((zRackMin + zMax) / 2).toFixed(4);
      } else {
        baseTrackLength = +(zRackMax - zRackMin).toFixed(4);
        zBaseTrack = +((zRackMin + zRackMax) / 2).toFixed(4);
      }
    } else {
      const extraTrack = Math.max(0.25, Math.min(0.50, length * 0.35));
      baseTrackLength = +(length + stroke * 0.85 + extraTrack).toFixed(4);
      zBaseTrack = +(zCenter + directionSign * (stroke * 0.25)).toFixed(4);
    }
    const railCenterY = baseTopY + railH / 2;

    const outerL = this.createWindowRailMesh(mats, railW, railH, baseTrackLength, true);
    outerL.position.set(railX_L, railCenterY, zBaseTrack);
    outerL.userData = {
      isBar: true,
      isTelescopicRail: true,
      isRailGuide: true,
      isWindowRail: true,
      barLength: baseTrackLength,
      barLabel: 'Trilho de Janela de Correr em Alumínio (Perfil Alumínio Guia Fixo)',
      profileSpec: 'Perfil Alumínio Guia 20x20 c/ Canal de Janela e Pista p/ Roldana'
    };
    if (fixedGroup) fixedGroup.add(outerL);

    const outerR = this.createWindowRailMesh(mats, railW, railH, baseTrackLength, true);
    outerR.position.set(railX_R, railCenterY, zBaseTrack);
    outerR.userData = {
      isBar: true,
      isTelescopicRail: true,
      isRailGuide: true,
      isWindowRail: true,
      barLength: baseTrackLength,
      barLabel: 'Trilho de Janela de Correr em Alumínio (Perfil Alumínio Guia Fixo)',
      profileSpec: 'Perfil Alumínio Guia 20x20 c/ Canal de Janela e Pista p/ Roldana'
    };
    if (fixedGroup) fixedGroup.add(outerR);

    // 2. Perfis Intermediários Telescópicos se houver curso telescópico ativo
    const innerX_L = railX_L + railW;
    const innerX_R = railX_R - railW;
    const midX_L = (railX_L + innerX_L) / 2;
    const midX_R = (railX_R + innerX_R) / 2;

    if (intermediateGroup && (stroke > 0.15 || hasSubLevels)) {
      const midTrackLength = Math.max(
        length * 1.30,
        +(length * 0.70 + stroke * 0.85).toFixed(4)
      );
      const zMidCenter = +(zCenter + directionSign * (stroke * 0.25)).toFixed(4);
      const midGeo = new THREE.BoxGeometry(railW * 0.85, railH * 0.85, midTrackLength);

      const midL = new THREE.Mesh(midGeo, mats.telescopicRail);
      midL.position.set(midX_L, yLevel, zMidCenter);
      midL.castShadow = true;
      midL.userData = {
        isBar: true,
        isTelescopicRail: true,
        isRailIntermediate: true,
        barLength: midTrackLength,
        barLabel: 'Perfil Alumínio Intermediário Telescópico do Trilho de Janela',
        profileSpec: 'Perfil Alumínio 20x20 Intermediário Telescópico c/ Pistas Guia'
      };
      intermediateGroup.add(midL);

      const midR = new THREE.Mesh(midGeo, mats.telescopicRail);
      midR.position.set(midX_R, yLevel, zMidCenter);
      midR.castShadow = true;
      midR.userData = {
        isBar: true,
        isTelescopicRail: true,
        isRailIntermediate: true,
        barLength: midTrackLength,
        barLabel: 'Perfil Alumínio Intermediário Telescópico do Trilho de Janela',
        profileSpec: 'Perfil Alumínio 20x20 Intermediário Telescópico c/ Pistas Guia'
      };
      intermediateGroup.add(midR);
    }

    // 3. Perfil de Alumínio Deslizante Solidário à Bandeja Móvel (Folha da Janela)
    const innerGeo = new THREE.BoxGeometry(railW, railH, length);

    const innerL = new THREE.Mesh(innerGeo, mats.telescopicRail);
    innerL.position.set(innerX_L, yLevel, zCenter);
    innerL.castShadow = true;
    innerL.userData = {
      isBar: true,
      isTelescopicRail: true,
      isRailRunner: true,
      barLength: length,
      barLabel: 'Perfil Alumínio Deslizante da Bandeja sobre Trilho de Janela',
      profileSpec: 'Perfil Alumínio 20x20 Deslizante c/ Encaixe de Roldana de Janela'
    };
    if (movingGroup) movingGroup.add(innerL);

    const innerR = new THREE.Mesh(innerGeo, mats.telescopicRail);
    innerR.position.set(innerX_R, yLevel, zCenter);
    innerR.castShadow = true;
    innerR.userData = {
      isBar: true,
      isTelescopicRail: true,
      isRailRunner: true,
      barLength: length,
      barLabel: 'Perfil Alumínio Deslizante da Bandeja sobre Trilho de Janela',
      profileSpec: 'Perfil Alumínio 20x20 Deslizante c/ Encaixe de Roldana de Janela'
    };
    if (movingGroup) movingGroup.add(innerR);

    // 3. Roldanas de Nylon com Rolamento em Aço Inox para Janela de Correr
    // Configuração anti-tombamento: 2 roldanas na extremidade traseira e 1 na dianteira
    const rollerZPositions = [
      zCenter - directionSign * (length / 2 - 0.05), // Roldana traseira 1
      zCenter - directionSign * (length / 2 - 0.18), // Roldana traseira 2 (anti-tombamento)
      zCenter + directionSign * (length / 2 - 0.05)  // Roldana dianteira (fim de curso)
    ];

    const rollerX_L = (railX_L + innerX_L) / 2;
    const rollerX_R = (railX_R + innerX_R) / 2;

    rollerZPositions.forEach(rz => {
      const rollerL = this.createWindowRoller(mats, 'x', -1);
      rollerL.position.set(rollerX_L, yLevel, rz);
      if (movingGroup) movingGroup.add(rollerL);

      const rollerR = this.createWindowRoller(mats, 'x', 1);
      rollerR.position.set(rollerX_R, yLevel, rz);
      if (movingGroup) movingGroup.add(rollerR);
    });

    // Braquetes de acoplamento da bandeja móvel sobre as roldanas
    const trayBracketGeo = new THREE.BoxGeometry(0.012, railH, 0.035);
    const stepZ = length / 3;
    for (let i = -1; i <= 1; i++) {
      const bz = zCenter + i * stepZ;
      const tbL = new THREE.Mesh(trayBracketGeo, mats.telescopicRail);
      tbL.position.set(innerX_L + railW / 2 + 0.005, yLevel, bz);
      tbL.userData = {
        isBar: true,
        isBracket: true,
        barLength: 0.035,
        barLabel: 'Braquete de Acoplamento da Gaveta ao Trilho de Janela',
        profileSpec: 'Braquete de Fixação Alumínio 12x20mm'
      };
      if (movingGroup) movingGroup.add(tbL);

      const tbR = new THREE.Mesh(trayBracketGeo, mats.telescopicRail);
      tbR.position.set(innerX_R - railW / 2 - 0.005, yLevel, bz);
      tbR.userData = {
        isBar: true,
        isBracket: true,
        barLength: 0.035,
        barLabel: 'Braquete de Acoplamento da Gaveta ao Trilho de Janela',
        profileSpec: 'Braquete de Fixação Alumínio 12x20mm'
      };
      if (movingGroup) movingGroup.add(tbR);
    }
  }

  /**
   * Adiciona trilhos para expansão lateral (asas/toldo)
   * Suporta perfil de janela ou corrediças Heavy Duty
   */
  static addLateralRails(
    fixedGroup: THREE.Group,
    intermediateGroup: THREE.Group,
    movingGroup: THREE.Group,
    width: number,
    length: number,
    xCenter: number,
    yLevel: number,
    zCenter: number,
    directionSign: number,
    baseTopY: number,
    travelDistance?: number,
    hasSubLevels?: boolean,
    rackWidth?: number,
    rackBaseTopY?: number,
    slideRailType: SlideRailType = 'window_profile',
    skipRailTubes: boolean = false,
    profileUnit: SteelProfileUnit = 'mm'
  ) {
    if (slideRailType === 'heavy_duty') {
      return this.addLateralHeavyDutyRails(
        fixedGroup,
        intermediateGroup,
        movingGroup,
        width,
        length,
        xCenter,
        yLevel,
        zCenter,
        directionSign,
        baseTopY,
        travelDistance,
        hasSubLevels,
        rackWidth,
        rackBaseTopY
      );
    }
    if (slideRailType === 'three_bolts') {
      return this.addLateralThreeBoltsRails(
        fixedGroup,
        intermediateGroup,
        movingGroup,
        width,
        length,
        xCenter,
        yLevel,
        zCenter,
        directionSign,
        baseTopY,
        travelDistance,
        hasSubLevels,
        rackWidth,
        rackBaseTopY,
        skipRailTubes,
        profileUnit
      );
    }
    const mats = MaterialLibrary.materials;
    const railH = 0.020;
    const railL = 0.024;

    const railZ_F = (zCenter + length / 2) + (railL / 2);
    const railZ_R = (zCenter - length / 2) - (railL / 2);

    // 1. Trilhos de Janela transversais fixos de alumínio no rack base
    // O trilho transversal assenta-se diretamente sobre a face superior do rack base (baseTopY)
    let baseTrackWidth: number;
    let xBaseTrack: number;

    const stroke = travelDistance || 0;
    if (stroke > 0.15 || hasSubLevels) {
      const xRearLimit = xCenter - directionSign * (width / 2 + 0.05);
      const forwardReach = Math.max(
        width / 2 + (hasSubLevels ? stroke * 0.75 : stroke * 0.50),
        rackWidth ? (rackWidth / 2 - 0.04) : (width + 0.25)
      );
      const xFrontLimit = xCenter + directionSign * forwardReach;
      const xMin = Math.min(xRearLimit, xFrontLimit);
      const xMax = Math.max(xRearLimit, xFrontLimit);
      baseTrackWidth = +(xMax - xMin).toFixed(4);
      xBaseTrack = +((xMin + xMax) / 2).toFixed(4);
    } else {
      const extraTrack = Math.max(0.15, Math.min(0.40, width * 0.30));
      baseTrackWidth = width + extraTrack;
      xBaseTrack = xCenter + directionSign * (extraTrack / 2);
    }
    const railCenterY = baseTopY + railH / 2;

    const outerF = this.createWindowRailMesh(mats, railL, railH, baseTrackWidth, false);
    outerF.position.set(xBaseTrack, railCenterY, railZ_F);
    outerF.userData = {
      isBar: true,
      isTelescopicRail: true,
      isRailGuide: true,
      isWindowRail: true,
      barLength: baseTrackWidth,
      barLabel: 'Trilho de Janela Transversal em Alumínio (Perfil Alumínio Guia)',
      profileSpec: 'Perfil Alumínio Guia 20x20 c/ Canal de Janela e Pista p/ Roldana'
    };
    if (fixedGroup) fixedGroup.add(outerF);

    const outerR = this.createWindowRailMesh(mats, railL, railH, baseTrackWidth, false);
    outerR.position.set(xBaseTrack, railCenterY, railZ_R);
    outerR.userData = {
      isBar: true,
      isTelescopicRail: true,
      isRailGuide: true,
      isWindowRail: true,
      barLength: baseTrackWidth,
      barLabel: 'Trilho de Janela Transversal em Alumínio (Perfil Alumínio Guia)',
      profileSpec: 'Perfil Alumínio Guia 20x20 c/ Canal de Janela e Pista p/ Roldana'
    };
    if (fixedGroup) fixedGroup.add(outerR);

    // 2. Perfis intermediários se houver estágio telescópico
    const innerZ_F = railZ_F - railL;
    const innerZ_R = railZ_R + railL;

    if (intermediateGroup) {
      const midTrackWidth = (stroke > 0.15 || hasSubLevels)
        ? Math.max(width * 1.30, +(width * 0.70 + stroke * 0.85).toFixed(4))
        : width * 0.95;
      const xMidCenter = (stroke > 0.15 || hasSubLevels)
        ? +(xCenter + directionSign * (stroke * 0.25)).toFixed(4)
        : +(xCenter + directionSign * 0.03).toFixed(4);

      const midGeo = new THREE.BoxGeometry(midTrackWidth, railH * 0.85, railL * 0.85);
      const midF = new THREE.Mesh(midGeo, mats.telescopicRail);
      midF.position.set(xMidCenter, yLevel, (railZ_F + innerZ_F) / 2);
      midF.castShadow = true;
      midF.userData = {
        isBar: true,
        isTelescopicRail: true,
        isRailIntermediate: true,
        barLength: midTrackWidth,
        barLabel: 'Perfil Alumínio Intermediário Transversal do Trilho de Janela',
        profileSpec: 'Perfil Alumínio 20x20 Intermediário Telescópico Transversal'
      };
      intermediateGroup.add(midF);

      const midR = new THREE.Mesh(midGeo, mats.telescopicRail);
      midR.position.set(xMidCenter, yLevel, (railZ_R + innerZ_R) / 2);
      midR.castShadow = true;
      midR.userData = {
        isBar: true,
        isTelescopicRail: true,
        isRailIntermediate: true,
        barLength: midTrackWidth,
        barLabel: 'Perfil Alumínio Intermediário Transversal do Trilho de Janela',
        profileSpec: 'Perfil Alumínio 20x20 Intermediário Telescópico Transversal'
      };
      intermediateGroup.add(midR);
    }

    // 3. Perfis transversais deslizantes de alumínio da bandeja lateral
    const innerGeo = new THREE.BoxGeometry(width, railH, railL);

    const innerF = new THREE.Mesh(innerGeo, mats.telescopicRail);
    innerF.position.set(xCenter, yLevel, innerZ_F);
    innerF.castShadow = true;
    innerF.userData = {
      isBar: true,
      isTelescopicRail: true,
      isRailRunner: true,
      barLength: width,
      barLabel: 'Perfil Alumínio Deslizante da Bandeja Lateral sobre Trilho de Janela',
      profileSpec: 'Perfil Alumínio 20x20 Deslizante c/ Suporte de Roldana de Janela'
    };
    if (movingGroup) movingGroup.add(innerF);

    const innerR = new THREE.Mesh(innerGeo, mats.telescopicRail);
    innerR.position.set(xCenter, yLevel, innerZ_R);
    innerR.castShadow = true;
    innerR.userData = {
      isBar: true,
      isTelescopicRail: true,
      isRailRunner: true,
      barLength: width,
      barLabel: 'Perfil Alumínio Deslizante da Bandeja Lateral sobre Trilho de Janela',
      profileSpec: 'Perfil Alumínio 20x20 Deslizante c/ Suporte de Roldana de Janela'
    };
    if (movingGroup) movingGroup.add(innerR);

    // 4. Roldanas de Janela transversais com rolamento inox
    const rollerXPositions = [
      xCenter - directionSign * (width / 2 - 0.05), // Roldana traseira 1
      xCenter - directionSign * (width / 2 - 0.18), // Roldana traseira 2
      xCenter + directionSign * (width / 2 - 0.05)  // Roldana dianteira
    ];

    const rollerZ_F = (railZ_F + innerZ_F) / 2;
    const rollerZ_R = (railZ_R + innerZ_R) / 2;

    rollerXPositions.forEach(bx => {
      const rollerF = this.createWindowRoller(mats, 'z', 1);
      rollerF.position.set(bx, yLevel, rollerZ_F);
      if (movingGroup) movingGroup.add(rollerF);

      const rollerR = this.createWindowRoller(mats, 'z', -1);
      rollerR.position.set(bx, yLevel, rollerZ_R);
      if (movingGroup) movingGroup.add(rollerR);
    });
  }
}
