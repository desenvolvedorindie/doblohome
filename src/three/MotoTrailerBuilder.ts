import * as THREE from 'three';

/**
 * Reboque (carretinha) realista e compacto para 1 moto (estilo Free Hobby / Shopping das Carretas).
 * Comporta Honda Elite 125 (1,83 m), Pop 110i (1,86 m) e CG 160 (2,03 m).
 * Sistema de coordenadas local:
 * - Origem (0, 0, 0) no solo, exatamente abaixo da munheca de engate (bola Ø50mm na traseira da Doblò).
 * - +Z aponta para a frente (Doblò), -Z estende-se para trás.
 * - +Y para cima (rodas apoiadas exatamente em Y = 0).
 */
export const MOTO_TRAILER_SPECS = {
  name: 'Reboque Misto (Quadriciclo + Moto no Centro)',
  hitchY: 0.36,
  deckY: 0.34,          // Altura da face superior da calha central (moto) e das pranchas laterais (quadriciclo)
  railStartZ: -0.82,    // Início da plataforma (lado do engate / roda dianteira)
  railEndZ: -3.02,      // Fim da plataforma (traseira do reboque)
  railLengthM: 2.20,    // Comprimento útil (comporta Quadriciclo ~2,02m e Motos até CG 160 2,03m)
  railWidthM: 0.20,     // Largura interna da calha central em U para a moto (20 cm)
  quadTrackCenterX: 0.50, // Centro lateral das 2 pranchas antiderrapantes do quadriciclo (±50 cm)
  quadTrackWidthM: 0.36,  // Largura de cada prancha lateral do quadriciclo (36 cm -> cobre ±32 a ±68 cm)
  axleZ: -1.96,         // Posição do eixo central
  trackWidthM: 1.72,    // Bitola entre centros dos pneus do reboque
  sideRailX: 0.71,      // Posição lateral das 2 longarinas principais (vão interno útil = 1,38 m)
  wheelRadiusM: 0.25,   // Pneu aro 13" (Ø 500 mm)
  motoCenterZ: -1.84,   // Centro da moto apoiada na calha central
  quadCenterZ: -1.92,   // Centro do quadriciclo apoiado nas 2 pranchas laterais
  weightKg: 125,        // Peso tara estimado da carretinha mista (quadriciclo + moto central)
} as const;

/** Cria a geometria trapezoidal dobrada realista do para-lama de carretinha (topo reto + abas 50° + fundo interno) */
export function buildTrapezoidalFenderGroup(
  side: 1 | -1,
  fenderMat: THREE.Material,
  mudflapMat: THREE.Material,
  stripeMat?: THREE.Material
): THREE.Group {
  const grp = new THREE.Group();
  const fenderW = 0.22;     // Largura X: vai da face externa da longarina (±0.45) até fora do pneu (±0.67)
  const plateT = 0.005;     // Espessura visual da chapa dobrada
  const topHalfZ = 0.16;    // Topo plano: 320 mm de comprimento
  const botHalfZ = 0.31;    // Base inclinada: 620 mm total frente-trás

  // Coordenadas relativas ao centro do eixo (Y_axle = 0.25m, topo do pneu = +0.25m acima do eixo)
  const yTop = 0.305;   // 55 mm acima do topo do pneu (+0.25m) -> 0.555 m do solo
  const yBot = -0.05;   // 50 mm abaixo do centro do eixo -> 0.20 m do solo (bem claro do chão)

  const outerPts: [number, number][] = [
    [-botHalfZ, yBot],
    [-topHalfZ, yTop],
    [topHalfZ, yTop],
    [botHalfZ, yBot],
  ];
  const innerPts: [number, number][] = [
    [botHalfZ - plateT, yBot],
    [topHalfZ - plateT * 0.6, yTop - plateT],
    [-topHalfZ + plateT * 0.6, yTop - plateT],
    [-botHalfZ + plateT, yBot],
  ];

  const shellShape = new THREE.Shape();
  shellShape.moveTo(outerPts[0][0], outerPts[0][1]);
  for (let i = 1; i < outerPts.length; i++) shellShape.lineTo(outerPts[i][0], outerPts[i][1]);
  for (let i = 0; i < innerPts.length; i++) shellShape.lineTo(innerPts[i][0], innerPts[i][1]);
  shellShape.closePath();

  const shellGeo = new THREE.ExtrudeGeometry(shellShape, {
    depth: fenderW,
    bevelEnabled: false,
  });
  // Extrusão está em Z [0, fenderW] e shape em XY (x2d = Z local, y2d = Y local).
  // rotateY(-Math.PI / 2): x2d -> +Z, z_extrude -> -X. Ajustamos para crescer de x=0 até side*fenderW:
  if (side > 0) {
    shellGeo.rotateY(Math.PI / 2); // z_extrude [0, fenderW] -> +X [0, fenderW], x2d -> -Z (simétrico!)
  } else {
    shellGeo.translate(0, 0, -fenderW);
    shellGeo.rotateY(Math.PI / 2); // z_extrude [-fenderW, 0] -> -X [-fenderW, 0]
  }
  const shellMesh = new THREE.Mesh(shellGeo, fenderMat);
  grp.add(shellMesh);

  // Fechamento lateral interno (chapa trapezoidal vertical encostada/soldada diretamente na longarina!)
  const backShape = new THREE.Shape();
  backShape.moveTo(-botHalfZ, yBot);
  backShape.lineTo(-topHalfZ, yTop);
  backShape.lineTo(topHalfZ, yTop);
  backShape.lineTo(botHalfZ, yBot);
  backShape.closePath();
  const backGeo = new THREE.ExtrudeGeometry(backShape, { depth: 0.004, bevelEnabled: false });
  backGeo.rotateY(Math.PI / 2);
  const backMesh = new THREE.Mesh(backGeo, fenderMat);
  backMesh.position.x = side > 0 ? 0 : -0.004;
  grp.add(backMesh);

  // Para-barro de borracha preta pendurado na aba traseira (-Z) do para-lama
  const flapH = 0.14;
  const flap = new THREE.Mesh(new THREE.BoxGeometry(fenderW - 0.01, flapH, 0.006), mudflapMat);
  flap.position.set(side * (fenderW / 2), yBot - flapH / 2 + 0.01, -botHalfZ);
  grp.add(flap);

  // Faixa refletiva amarelo/preto na aba traseira do para-lama (estilo carretinha real)
  if (stripeMat) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(fenderW - 0.02, 0.042, 0.004), stripeMat);
    const midRearZ = -(topHalfZ + botHalfZ) / 2 - 0.005;
    const midRearY = (yTop + yBot) / 2 + 0.02;
    stripe.position.set(side * (fenderW / 2), midRearY, midRearZ);
    stripe.rotation.x = Math.atan2(botHalfZ - topHalfZ, yTop - yBot);
    grp.add(stripe);
  }

  return grp;
}

/** Cria textura zebrada amarelo/preto para sinalização traseira realista */
function createHazardStripeTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 128, 64);
  ctx.fillStyle = '#0f172a';
  for (let x = -64; x < 192; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x + 12, 64);
    ctx.lineTo(x + 36, 0);
    ctx.lineTo(x + 24, 0);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export class MotoTrailerBuilder {
  static build(): THREE.Group {
    const root = new THREE.Group();
    root.name = 'MotoTrailer';

    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x181c22,
      metalness: 0.72,
      roughness: 0.34,
    });
    const glossBlackMat = new THREE.MeshStandardMaterial({
      color: 0x11151b,
      metalness: 0.62,
      roughness: 0.26,
    });
    const galvanizedMat = new THREE.MeshStandardMaterial({
      color: 0xa1a9b4,
      metalness: 0.85,
      roughness: 0.28,
    });
    const checkerPlateMat = new THREE.MeshStandardMaterial({
      color: 0xd1d5db,
      metalness: 0.88,
      roughness: 0.32,
    });
    const rubberMat = new THREE.MeshStandardMaterial({
      color: 0x0f1115,
      roughness: 0.92,
      metalness: 0.04,
    });
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0x1e242c,
      metalness: 0.78,
      roughness: 0.3,
    });
    const redLatchMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.35,
      metalness: 0.3,
    });
    const tailRedMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: new THREE.Color(0x991b1b),
      emissiveIntensity: 0.55,
      roughness: 0.2,
    });
    const hazardTex = createHazardStripeTexture();
    const hazardMat = new THREE.MeshStandardMaterial({
      color: hazardTex ? 0xffffff : 0xfacc15,
      ...(hazardTex ? { map: hazardTex } : {}),
      roughness: 0.45,
      metalness: 0.15,
    });

    const addShadow = (obj: THREE.Object3D) => {
      obj.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      root.add(obj);
      return obj;
    };

    const {
      hitchY,
      deckY,
      railStartZ,
      railEndZ,
      railLengthM,
      railWidthM,
      quadTrackCenterX,
      quadTrackWidthM,
      axleZ,
      trackWidthM,
      sideRailX,
      wheelRadiusM,
    } = MOTO_TRAILER_SPECS;

    const chassisY = deckY - 0.032; // Linha central das longarinas 50×40 mm (~0.308 m)
    const sideRailW = 0.040;        // Largura X da longarina (40 mm) -> face externa em ±(sideRailX + 0.02) = ±0.45 m
    const sideRailH = 0.055;        // Altura Y da longarina (55 mm)
    const sideRailOuterX = sideRailX + sideRailW / 2; // 0.45 m

    // 1. Engate na Doblò (barra + bola Ø50mm) + Munheca com alavanca vermelha + Pedestal recolhido
    const hitchGroup = new THREE.Group();
    hitchGroup.name = 'TrailerHitch';

    const towBar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.18), steelMat);
    towBar.position.set(0, hitchY - 0.04, 0.09);
    hitchGroup.add(towBar);

    const towNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.05, 12), galvanizedMat);
    towNeck.position.set(0, hitchY - 0.015, 0);
    hitchGroup.add(towNeck);

    const towBall = new THREE.Mesh(new THREE.SphereGeometry(0.025, 14, 12), galvanizedMat);
    towBall.position.set(0, hitchY, 0);
    hitchGroup.add(towBall);

    // Munheca preta com gatilho vermelho (igual às fotos)
    const coupler = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.056, 0.16), steelMat);
    coupler.position.set(0, hitchY + 0.005, -0.05);
    hitchGroup.add(coupler);

    const redLatch = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.006, 8, 12, Math.PI * 1.15), redLatchMat);
    redLatch.position.set(0, hitchY + 0.052, -0.02);
    redLatch.rotation.y = Math.PI / 2;
    hitchGroup.add(redLatch);

    // Ponta curta do cambão ligando a munheca ao vértice do chassi em "A"
    const noseStub = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.24), steelMat);
    noseStub.position.set(0, chassisY + 0.02, -0.18);
    hitchGroup.add(noseStub);

    addShadow(hitchGroup);

    // 2. Chassi em "A" + 2 Longarinas Laterais Contínuas (55×40 mm) — dão apoio direto aos para-lamas e lanternas!
    const chassisGroup = new THREE.Group();
    chassisGroup.name = 'TrailerChassis';

    const aFrameStartZ = -0.26;
    const aFrameKneeZ = -0.86; // Longarinas em "A" abrem até a frente da plataforma (±sideRailX) para apoiar as pranchas do quadriciclo
    const parallelLen = Math.abs(railEndZ - aFrameKneeZ);

    [-1, 1].forEach((side) => {
      // Trecho dianteiro inclinado em "A" (vértice no engate -> início do trecho paralelo)
      const pStart = new THREE.Vector3(side * 0.025, chassisY, aFrameStartZ);
      const pKnee = new THREE.Vector3(side * sideRailX, chassisY, aFrameKneeZ);
      const segVec = new THREE.Vector3().subVectors(pKnee, pStart);
      const frontRail = new THREE.Mesh(new THREE.BoxGeometry(sideRailW, sideRailH, segVec.length()), glossBlackMat);
      frontRail.position.copy(pStart).add(pKnee).multiplyScalar(0.5);
      frontRail.lookAt(pKnee);
      chassisGroup.add(frontRail);

      // Trecho paralelo lateral (passa rente ao interior da roda e segue até o suporte da lanterna em railEndZ)
      const rearRail = new THREE.Mesh(new THREE.BoxGeometry(sideRailW, sideRailH, parallelLen), glossBlackMat);
      rearRail.position.set(side * sideRailX, chassisY, (aFrameKneeZ + railEndZ) / 2);
      chassisGroup.add(rearRail);
    });

    // 4 Travessas transversais ligando as 2 longarinas e apoiando a calha central da moto + 2 pranchas do quadriciclo
    const innerSpanX = sideRailX * 2 - sideRailW;
    [
      railStartZ - 0.06,
      railStartZ - 0.58,
      axleZ + 0.16,
      axleZ - 0.58,
    ].forEach((cz) => {
      const cross = new THREE.Mesh(new THREE.BoxGeometry(innerSpanX, 0.045, 0.045), steelMat);
      cross.position.set(0, chassisY, cz);
      chassisGroup.add(cross);
    });

    // 6 argolas de amarração soldadas na face externa das longarinas (frente, centro e traseira — p/ moto e quadriciclo)
    const ringGeo = new THREE.TorusGeometry(0.018, 0.004, 8, 14);
    [
      [-sideRailOuterX - 0.01, chassisY, railStartZ - 0.08],
      [sideRailOuterX + 0.01, chassisY, railStartZ - 0.08],
      [-sideRailOuterX - 0.01, chassisY, axleZ + 0.45],
      [sideRailOuterX + 0.01, chassisY, axleZ + 0.45],
      [-sideRailOuterX - 0.01, chassisY, railEndZ + 0.25],
      [sideRailOuterX + 0.01, chassisY, railEndZ + 0.25],
    ].forEach(([rx, ry, rz]) => {
      const ring = new THREE.Mesh(ringGeo, steelMat);
      ring.position.set(rx, ry, rz);
      chassisGroup.add(ring);
    });

    addShadow(chassisGroup);

    // 3. Calha central em perfil U + Chapa xadrez antiderrapante + Trava-roda dobrado + Alça traseira
    const railGroup = new THREE.Group();
    railGroup.name = 'TrailerMotoRail';
    const railCenterZ = (railStartZ + railEndZ) / 2;

    const railFloor = new THREE.Mesh(new THREE.BoxGeometry(railWidthM, 0.008, railLengthM), glossBlackMat);
    railFloor.position.set(0, deckY - 0.004, railCenterZ);
    railGroup.add(railFloor);

    // 2 placas antiderrapantes de alumínio xadrez no piso da calha (igual às fotos 2 e 6)
    const frontGrip = new THREE.Mesh(new THREE.BoxGeometry(railWidthM - 0.03, 0.004, 0.34), checkerPlateMat);
    frontGrip.position.set(0, deckY + 0.001, railStartZ - 0.25);
    railGroup.add(frontGrip);

    const rearGrip = new THREE.Mesh(new THREE.BoxGeometry(railWidthM - 0.03, 0.004, 0.62), checkerPlateMat);
    rearGrip.position.set(0, deckY + 0.001, railEndZ + 0.48);
    railGroup.add(rearGrip);

    // Abas laterais dobradas da calha em U
    const sideLipH = 0.052;
    [-1, 1].forEach((side) => {
      const lip = new THREE.Mesh(new THREE.BoxGeometry(0.006, sideLipH, railLengthM), glossBlackMat);
      lip.position.set(side * (railWidthM / 2), deckY + sideLipH / 2 - 0.004, railCenterZ);
      railGroup.add(lip);
    });

    // Berço trava-roda dianteiro em chapa dobrada inclinada (igual às fotos 1, 3 e 5)
    const chockGroup = new THREE.Group();
    chockGroup.position.set(0, deckY, railStartZ);
    const chockFrontPlate = new THREE.Mesh(new THREE.BoxGeometry(railWidthM + 0.01, 0.24, 0.008), glossBlackMat);
    chockFrontPlate.position.set(0, 0.11, 0.02);
    chockFrontPlate.rotation.x = -0.22;
    chockGroup.add(chockFrontPlate);
    [-1, 1].forEach((side) => {
      const chockWing = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.20, 0.28), glossBlackMat);
      chockWing.position.set(side * (railWidthM / 2), 0.10, -0.11);
      chockGroup.add(chockWing);
    });
    railGroup.add(chockGroup);

    // Alça traseira em U sob a ponta da calha (encaixe da rampa — fotos 2 e 6)
    const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, railWidthM - 0.03, 10), steelMat);
    handleBar.rotation.z = Math.PI / 2;
    handleBar.position.set(0, deckY - 0.012, railEndZ - 0.045);
    railGroup.add(handleBar);
    [-1, 1].forEach((side) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.05, 8), steelMat);
      leg.rotation.x = Math.PI / 2;
      leg.position.set(side * (railWidthM / 2 - 0.02), deckY - 0.012, railEndZ - 0.02);
      railGroup.add(leg);
    });

    // 3.1 Duas Pranchas Laterais Antiderrapantes para o Quadriciclo (ATV) + Batentes dianteiros de roda
    [-1, 1].forEach((side) => {
      const qx = side * quadTrackCenterX;
      // Base da prancha lateral em chapa de aço
      const trackFloor = new THREE.Mesh(
        new THREE.BoxGeometry(quadTrackWidthM, 0.008, railLengthM),
        glossBlackMat
      );
      trackFloor.position.set(qx, deckY - 0.004, railCenterZ);
      railGroup.add(trackFloor);

      // Chapa xadrez antiderrapante sobre toda a prancha do quadriciclo
      const trackGrip = new THREE.Mesh(
        new THREE.BoxGeometry(quadTrackWidthM - 0.03, 0.004, railLengthM - 0.08),
        checkerPlateMat
      );
      trackGrip.position.set(qx, deckY + 0.001, railCenterZ);
      railGroup.add(trackGrip);

      // Guia lateral externa baixa (30mm) na borda da prancha para segurança das rodas do quadriciclo
      const outerCurb = new THREE.Mesh(
        new THREE.BoxGeometry(0.006, 0.032, railLengthM),
        glossBlackMat
      );
      outerCurb.position.set(qx + side * (quadTrackWidthM / 2), deckY + 0.012, railCenterZ);
      railGroup.add(outerCurb);

      // Batente frontal inclinado para encostar os pneus dianteiros do quadriciclo
      const frontStop = new THREE.Mesh(
        new THREE.BoxGeometry(quadTrackWidthM, 0.14, 0.008),
        glossBlackMat
      );
      frontStop.position.set(qx, deckY + 0.068, railStartZ + 0.01);
      frontStop.rotation.x = -0.18;
      railGroup.add(frontStop);
    });

    addShadow(railGroup);

    // 4. Eixo reto + Feixe de molas sob as longarinas + 2 Rodas Aro 13" + 2 Para-lamas trapezoidais soldados nas longarinas!
    const axleGroup = new THREE.Group();
    axleGroup.name = 'TrailerAxle';

    const axleTube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, trackWidthM, 14), steelMat);
    axleTube.rotation.z = Math.PI / 2;
    axleTube.position.set(0, wheelRadiusM, axleZ);
    axleGroup.add(axleTube);

    // 2 Feixes de molas + jumelos fixados diretamente sob as 2 longarinas (±sideRailX)
    [-1, 1].forEach((side) => {
      const sx = side * sideRailX;
      const springLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.022, 0.62), steelMat);
      springLeaf.position.set(sx, wheelRadiusM + 0.028, axleZ);
      axleGroup.add(springLeaf);

      // Jumelos dianteiro e traseiro conectando o feixe de molas à longarina
      [-0.29, 0.29].forEach((dz) => {
        const shackle = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.055, 0.032), steelMat);
        shackle.position.set(sx, chassisY - 0.03, axleZ + dz);
        axleGroup.add(shackle);
      });
    });

    // 2 Rodas completas (pneu + aro preto aço + cubo) apoiadas exatamente em Y = 0
    const tireW = 0.145;
    [-1, 1].forEach((side) => {
      const wx = side * (trackWidthM / 2);
      const wheelGrp = new THREE.Group();
      wheelGrp.name = side < 0 ? 'TrailerWheelRight' : 'TrailerWheelLeft';
      wheelGrp.position.set(wx, wheelRadiusM, axleZ);

      const tire = new THREE.Mesh(new THREE.CylinderGeometry(wheelRadiusM, wheelRadiusM, tireW, 24), rubberMat);
      tire.rotation.z = Math.PI / 2;
      wheelGrp.add(tire);

      const rim = new THREE.Mesh(new THREE.CylinderGeometry(wheelRadiusM * 0.58, wheelRadiusM * 0.58, tireW + 0.006, 16), rimMat);
      rim.rotation.z = Math.PI / 2;
      wheelGrp.add(rim);

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, tireW + 0.02, 12), galvanizedMat);
      hub.rotation.z = Math.PI / 2;
      wheelGrp.add(hub);

      axleGroup.add(wheelGrp);

      // Para-lama trapezoidal soldado DIRETAMENTE na face externa da longarina (±sideRailOuterX = ±0.45 m) — ZERO FLUTUAÇÃO!
      const fenderGrp = buildTrapezoidalFenderGroup(side as 1 | -1, glossBlackMat, rubberMat, hazardMat);
      fenderGrp.name = side < 0 ? 'TrailerFenderRight' : 'TrailerFenderLeft';
      fenderGrp.position.set(side * sideRailOuterX, wheelRadiusM, axleZ);
      axleGroup.add(fenderGrp);
    });

    addShadow(axleGroup);

    // 5. Suportes traseiros independentes de lanternas + faixa zebrada nas pontas das 2 longarinas (fotos 2, 6 e 7)
    const lightsGroup = new THREE.Group();
    lightsGroup.name = 'TrailerRearLightBar';
    [-1, 1].forEach((side) => {
      const lx = side * sideRailX;
      // Chapa vertical traseira soldada na ponta da longarina
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.006), glossBlackMat);
      plate.position.set(lx + side * 0.04, chassisY - 0.03, railEndZ - 0.005);
      lightsGroup.add(plate);

      // Faixa zebrada amarelo/preto na parte inferior da chapa
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.095, 0.008), hazardMat);
      stripe.position.set(lx + side * 0.04, chassisY - 0.085, railEndZ - 0.008);
      lightsGroup.add(stripe);

      // Lanterna oval/retangular vermelha na parte superior da chapa
      const lightHousing = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.052, 0.024), rubberMat);
      lightHousing.position.set(lx + side * 0.04, chassisY + 0.03, railEndZ - 0.018);
      lightsGroup.add(lightHousing);

      const redLens = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.038, 0.01), tailRedMat);
      redLens.position.set(lx + side * 0.04, chassisY + 0.03, railEndZ - 0.03);
      lightsGroup.add(redLens);
    });
    addShadow(lightsGroup);

    root.userData = {
      isMotoTrailer: true,
      name: MOTO_TRAILER_SPECS.name,
      category: '🏍️ Reboque Misto (Quadriciclo + Moto)',
      material: 'Chassi em A 55×40mm (1,46m) · Calha Central Moto + 2 Pranchas Quadriciclo · Aro 13"',
      capacity: `Tara ~${MOTO_TRAILER_SPECS.weightKg} kg · Plataforma ${Math.round(railLengthM * 1000)}×1380 mm`,
    };

    return root;
  }
}
