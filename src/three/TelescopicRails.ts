import * as THREE from 'three';
import { MaterialLibrary } from './Materials';

/**
 * Construtor do Sistema Deslizante do Rack de Teto
 * Sistema por Trilhos de Janela de Correr em Alumínio Extrudado com Roldanas de Nylon Blindadas e Rolamentos Inox.
 * Substitui corrediças telescópicas de gaveta por um sistema de esquadria de janela de correr resistente a chuva, poeira, lama e intempéries.
 */
export class TelescopicRailsBuilder {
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
   * Método de compatibilidade que redireciona para a roldana de janela
   */
  public static createGuideBolt(
    mats: any,
    axis: 'x' | 'z',
    headSide: 1 | -1
  ): THREE.Group {
    return this.createWindowRoller(mats, axis, headSide);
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
   * Adiciona trilhos de janela e roldanas para expansão longitudinal (frente/trás)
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
    baseTopY: number
  ) {
    const mats = MaterialLibrary.materials;
    const railH = 0.020; // Altura do perfil de esquadria 20mm
    const railW = 0.024; // Largura do trilho de janela 24mm

    const railX_L = (xCenter - width / 2) - (railW / 2);
    const railX_R = (xCenter + width / 2) + (railW / 2);

    // 1. Trilho de Janela de Correr em Alumínio Fixo no Rack Base (Mesh primário para refletir em peças e corte)
    // O trilho assenta-se diretamente sobre a face superior do rack base (baseTopY), sem flutuar no ar
    const extraTrack = Math.max(0.18, Math.min(0.35, length * 0.20));
    const baseTrackLength = length + extraTrack;
    const zBaseTrack = zCenter + directionSign * (extraTrack / 2);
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

    // Braquetes de ancoragem vertical do trilho de janela nas travessas do rack base
    const bracketHeight = railH;
    const bracketGeo = new THREE.BoxGeometry(railW + 0.015, bracketHeight, 0.04);
    const bracketCenterY = baseTopY + bracketHeight / 2;

    const zBrackets = baseTrackLength > 1.40
      ? [
          zBaseTrack - (baseTrackLength / 2) + 0.08,
          zBaseTrack,
          zBaseTrack + (baseTrackLength / 2) - 0.08
        ]
      : [
          zBaseTrack - (baseTrackLength / 2) + 0.08,
          zBaseTrack + (baseTrackLength / 2) - 0.08
        ];
    zBrackets.forEach((zb, bIdx) => {
      const bL = new THREE.Mesh(bracketGeo, mats.telescopicRail);
      bL.position.set(railX_L, bracketCenterY, zb);
      bL.userData = {
        isBar: true,
        isBracket: true,
        barLength: 0.04,
        barLabel: `Braquete de Ancoragem do Trilho de Janela (#${bIdx + 1})`,
        profileSpec: 'Braquete de Ancoragem Alumínio 35x40mm'
      };
      if (fixedGroup) fixedGroup.add(bL);

      const bR = new THREE.Mesh(bracketGeo, mats.telescopicRail);
      bR.position.set(railX_R, bracketCenterY, zb);
      bR.userData = {
        isBar: true,
        isBracket: true,
        barLength: 0.04,
        barLabel: `Braquete de Ancoragem do Trilho de Janela (#${bIdx + 1})`,
        profileSpec: 'Braquete de Ancoragem Alumínio 35x40mm'
      };
      if (fixedGroup) fixedGroup.add(bR);
    });

    // 2. Perfil de Alumínio Deslizante Solidário à Bandeja Móvel (Folha da Janela)
    const innerX_L = railX_L + railW;
    const innerX_R = railX_R - railW;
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
   * Adiciona trilhos de janela e roldanas para expansão lateral (asas/toldo)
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
    baseTopY: number
  ) {
    const mats = MaterialLibrary.materials;
    const railH = 0.020;
    const railL = 0.024;

    const railZ_F = (zCenter + length / 2) + (railL / 2);
    const railZ_R = (zCenter - length / 2) - (railL / 2);

    // 1. Trilhos de Janela transversais fixos de alumínio no rack base
    // O trilho transversal assenta-se diretamente sobre a face superior do rack base (baseTopY)
    const extraTrack = Math.max(0.15, Math.min(0.40, width * 0.30));
    const baseTrackWidth = width + extraTrack;
    const xBaseTrack = xCenter + directionSign * (extraTrack / 2);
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

    // Suportes verticais conectando os trilhos de janela à base do rack
    const bracketHeight = railH;
    const bracketGeo = new THREE.BoxGeometry(0.035, bracketHeight, railL + 0.010);
    const bracketCenterY = baseTopY + bracketHeight / 2;
    const xAnchorPoints = baseTrackWidth > 1.20
      ? [
          xBaseTrack - (baseTrackWidth / 2) + 0.06,
          xBaseTrack,
          xBaseTrack + (baseTrackWidth / 2) - 0.06
        ]
      : [
          xBaseTrack - (baseTrackWidth / 2) + 0.06,
          xBaseTrack + (baseTrackWidth / 2) - 0.06
        ];

    xAnchorPoints.forEach((bx, bIdx) => {
      const bF = new THREE.Mesh(bracketGeo, mats.telescopicRail);
      bF.position.set(bx, bracketCenterY, railZ_F);
      bF.userData = {
        isBar: true,
        isBracket: true,
        barLength: 0.035,
        barLabel: `Braquete de Ancoragem Transversal do Trilho de Janela (#${bIdx + 1})`,
        profileSpec: 'Braquete de Ancoragem Alumínio 35x35mm'
      };
      if (fixedGroup) fixedGroup.add(bF);

      const bR = new THREE.Mesh(bracketGeo, mats.telescopicRail);
      bR.position.set(bx, bracketCenterY, railZ_R);
      bR.userData = {
        isBar: true,
        isBracket: true,
        barLength: 0.035,
        barLabel: `Braquete de Ancoragem Transversal do Trilho de Janela (#${bIdx + 1})`,
        profileSpec: 'Braquete de Ancoragem Alumínio 35x35mm'
      };
      if (fixedGroup) fixedGroup.add(bR);
    });

    // 2. Perfis intermediários se houver estágio telescópico
    const innerZ_F = railZ_F - railL;
    const innerZ_R = railZ_R + railL;

    if (intermediateGroup) {
      const midGeo = new THREE.BoxGeometry(width * 0.95, railH * 0.85, railL * 0.85);
      const midF = new THREE.Mesh(midGeo, mats.telescopicRail);
      midF.position.set(xCenter + directionSign * 0.03, yLevel, (railZ_F + innerZ_F) / 2);
      midF.castShadow = true;
      intermediateGroup.add(midF);

      const midR = new THREE.Mesh(midGeo, mats.telescopicRail);
      midR.position.set(xCenter + directionSign * 0.03, yLevel, (railZ_R + innerZ_R) / 2);
      midR.castShadow = true;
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
