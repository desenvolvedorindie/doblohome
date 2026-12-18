import * as THREE from 'three';
import { InternalBoxItem, SinkPreset, SinkShape, SinkFinish } from '../../../types';
import { getBoxThickness } from '../BoxGeometryHelpers';
import { DEFAULT_SINK_PRESETS, loadSinkPresets } from '../../../data/sinkPresets';

/**
 * Constrói a Cuba de Pia (Redonda ou Retangular) seguindo rigorosamente o desenho técnico:
 * 1. Flange perimetral superior de sobrepor/apoio sobre o tampo com chanfro de vedação.
 * 2. Bojo estampado com profundidade útil, paredes com ângulo de desmoldagem e cantos suaves.
 * 3. Fundo com escoamento convergente e válvula de 3 1/2" (Ø90mm) ou 2" (Ø70mm) com cesto inox perfurado.
 * 4. Torneira monocomando bica rebatível de camping em latão cromado/inox.
 * 5. Gabarito técnico de recorte do tampo e informações de engenharia de marcenaria.
 */
export function buildSinkApplianceAccessory(
  container: THREE.Group,
  w: number,
  l: number,
  h: number,
  box: InternalBoxItem,
  _isSelected: boolean,
  _isOpen: boolean = false,
  isBedOpen: boolean = false
) {
  // Quando o próprio móvel é o sofá-cama estendido, oculta a pia para não colidir com as ripas/colchão
  if (box.type === 'slat_bed' && isBedOpen) {
    return;
  }

  const liftLid = container.getObjectByName('VerticalLiftLidGroup') as THREE.Group | undefined;
  const drawerSlide = container.getObjectByName('DrawerSlide') as THREE.Group | undefined;
  const targetParent = liftLid || drawerSlide || container;

  const allPresets = loadSinkPresets();
  const preset: SinkPreset =
    (box.sinkPresetId && allPresets.find(p => p.id === box.sinkPresetId)) ||
    DEFAULT_SINK_PRESETS[0];

  const shape: SinkShape = box.sinkShape || preset.shape || 'round';
  const isRound = shape === 'round';

  // Dimensões físicas em milímetros e metros
  const rawW = box.sinkWidthMm || preset.width || (isRound ? 300 : 340);
  const rawL = isRound ? rawW : (box.sinkLengthMm || preset.length || 300);
  const rawD = box.sinkDepthMm || preset.depth || 135;
  const flangeMm = box.sinkFlangeMm || preset.flangeWidthMm || 18;
  const drainMm = box.sinkDrainMm || preset.drainDiameterMm || 90;

  const sWM = rawW / 1000;
  const sLM = rawL / 1000;
  const sDM = rawD / 1000;
  const flangeM = flangeMm / 1000;
  const drainRadiusM = (drainMm / 2) / 1000;

  const finish: SinkFinish = box.sinkFinish || preset.finish || 'inox';

  // Materiais realistas de acordo com o acabamento da cuba
  let sinkColor = 0xcfd8dc; // Inox 304 escovado padrão
  let sinkMetalness = 0.92;
  let sinkRoughness = 0.24;

  if (finish === 'black') {
    sinkColor = 0x1e293b; // Black Matte PVD
    sinkMetalness = 0.65;
    sinkRoughness = 0.38;
  } else if (finish === 'gold') {
    sinkColor = 0xd4af37; // Gold PVD
    sinkMetalness = 0.88;
    sinkRoughness = 0.26;
  }

  const sinkMat = new THREE.MeshStandardMaterial({
    color: sinkColor,
    metalness: sinkMetalness,
    roughness: sinkRoughness,
    side: THREE.DoubleSide
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: finish === 'black' ? 0x0f172a : (finish === 'gold' ? 0xd4af37 : 0xe2e8f0),
    metalness: 0.95,
    roughness: 0.15,
    side: THREE.DoubleSide
  });

  const drainMat = new THREE.MeshStandardMaterial({
    color: finish === 'black' ? 0x0f172a : 0xf1f5f9,
    metalness: 0.92,
    roughness: 0.2,
    side: THREE.DoubleSide
  });

  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x09090b,
    roughness: 0.85,
    metalness: 0.1
  });

  const pvcPipeMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.5,
    metalness: 0.2
  });

  const sinkGroup = new THREE.Group();
  sinkGroup.name = `SinkAppliance_${box.id}`;
  sinkGroup.rotation.y = ((box.sinkRotation || 0) * Math.PI) / 180;

  const tConfig = getBoxThickness(box);
  const tTop = tConfig.top;

  // ─── 1. FLANGE SUPERIOR E BOJO ESTAMPADO DA CUBA ─────────────────────────────
  const bowlGroup = new THREE.Group();
  bowlGroup.name = 'SinkBowlGroup';

  const flangeThickness = 0.002; // Chapa de 2 mm estampada sobre a bancada

  if (isRound) {
    // CUBA REDONDA:
    const outerRadius = sWM / 2;
    const innerRadius = Math.max(0.04, outerRadius - flangeM);
    const bottomRadius = Math.max(0.035, innerRadius * 0.86); // Ângulo de desmoldagem

    // Aba perimetral de sobrepor (anel plano com chanfro de apoio)
    const flangeShape = new THREE.Shape();
    flangeShape.absarc(0, 0, outerRadius, 0, Math.PI * 2, false);
    const flangeHole = new THREE.Path();
    flangeHole.absarc(0, 0, innerRadius, 0, Math.PI * 2, true);
    flangeShape.holes.push(flangeHole);

    const flangeGeo = new THREE.ExtrudeGeometry(flangeShape, {
      depth: flangeThickness,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.0008,
      bevelThickness: 0.0005
    });
    const flangeMesh = new THREE.Mesh(flangeGeo, sinkMat);
    flangeMesh.rotation.x = -Math.PI / 2;
    flangeMesh.position.y = 0;
    flangeMesh.castShadow = true;
    flangeMesh.receiveShadow = true;
    bowlGroup.add(flangeMesh);

    // Bojo cônico estampado com fundo suave
    const bowlHeight = sDM;
    const bowlGeo = new THREE.CylinderGeometry(
      innerRadius,
      bottomRadius,
      bowlHeight,
      48,
      1,
      true
    );
    const bowlMesh = new THREE.Mesh(bowlGeo, sinkMat);
    bowlMesh.position.y = -bowlHeight / 2;
    bowlMesh.castShadow = true;
    bowlMesh.receiveShadow = true;
    bowlGroup.add(bowlMesh);

    // Fundo da cuba com suave caimento cônico para a válvula central
    const bottomGeo = new THREE.CylinderGeometry(
      bottomRadius,
      drainRadiusM,
      0.004,
      48,
      1,
      false
    );
    const bottomMesh = new THREE.Mesh(bottomGeo, sinkMat);
    bottomMesh.position.y = -bowlHeight;
    bottomMesh.receiveShadow = true;
    bowlGroup.add(bottomMesh);
  } else {
    // CUBA RETANGULAR ESTAMPADA (parede contínua c/ cantos arredondados + curva suave na base + fundo estanque):
    const cornerR = Math.min(0.04, Math.max(0.014, (preset.cornerRadMm || 25) / 1000));
    const innerW = Math.max(0.08, sWM - 2 * flangeM);
    const innerL = Math.max(0.08, sLM - 2 * flangeM);
    const bowlHeight = sDM;

    // Helper para gerar retângulo com cantos arredondados no THREE.Shape (para a aba superior)
    const createRoundedRectPath = (wM: number, lM: number, rM: number) => {
      const p = new THREE.Path();
      const hw = wM / 2;
      const hl = lM / 2;
      const r = Math.min(rM, hw, hl);
      p.moveTo(-hw + r, hl);
      p.lineTo(hw - r, hl);
      p.quadraticCurveTo(hw, hl, hw, hl - r);
      p.lineTo(hw, -hl + r);
      p.quadraticCurveTo(hw, -hl, hw - r, -hl);
      p.lineTo(-hw + r, -hl);
      p.quadraticCurveTo(-hw, -hl, -hw, -hl + r);
      p.lineTo(-hw, hl - r);
      p.quadraticCurveTo(-hw, hl, -hw + r, hl);
      return p;
    };

    // Helper para amostrar um anel contínuo de retângulo com cantos arredondados no plano X×Z
    const sampleRoundedRectRing = (wM: number, lM: number, rM: number, segsPerCorner = 8) => {
      const hw = Math.max(0.002, wM / 2);
      const hl = Math.max(0.002, lM / 2);
      const r = Math.min(Math.max(0.001, rM), hw - 0.0005, hl - 0.0005);
      const corners = [
        { cx: hw - r, cz: hl - r, start: 0, end: Math.PI / 2 },
        { cx: -hw + r, cz: hl - r, start: Math.PI / 2, end: Math.PI },
        { cx: -hw + r, cz: -hl + r, start: Math.PI, end: (Math.PI * 3) / 2 },
        { cx: hw - r, cz: -hl + r, start: (Math.PI * 3) / 2, end: Math.PI * 2 }
      ];
      const pts: Array<{ x: number; z: number }> = [];
      for (const c of corners) {
        for (let s = 0; s <= segsPerCorner; s++) {
          const a = c.start + ((c.end - c.start) * s) / segsPerCorner;
          pts.push({
            x: c.cx + Math.cos(a) * r,
            z: c.cz + Math.sin(a) * r
          });
        }
      }
      return pts;
    };

    // Constrói malha contínua (loft) ligando anéis horizontais sem frestas
    const buildLoftGeometry = (rings: Array<{ y: number; pts: Array<{ x: number; z: number }> }>) => {
      const positions: number[] = [];
      const indices: number[] = [];
      const n = rings[0].pts.length;

      for (const ring of rings) {
        for (const pt of ring.pts) {
          positions.push(pt.x, ring.y, pt.z);
        }
      }

      for (let r = 0; r < rings.length - 1; r++) {
        const rowA = r * n;
        const rowB = (r + 1) * n;
        for (let i = 0; i < n; i++) {
          const next = (i + 1) % n;
          const a0 = rowA + i;
          const a1 = rowA + next;
          const b0 = rowB + i;
          const b1 = rowB + next;
          indices.push(a0, b0, a1);
          indices.push(a1, b0, b1);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    };

    // 1) Aba perimetral retangular superior com cantos arredondados
    const outerPath = createRoundedRectPath(sWM, sLM, cornerR + flangeM);
    const flangeShape = new THREE.Shape(outerPath.getPoints(24));
    const innerHole = createRoundedRectPath(innerW, innerL, cornerR);
    flangeShape.holes.push(innerHole);

    const flangeGeo = new THREE.ExtrudeGeometry(flangeShape, {
      depth: flangeThickness,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.0008,
      bevelThickness: 0.0005,
      curveSegments: 24
    });
    const flangeMesh = new THREE.Mesh(flangeGeo, sinkMat);
    flangeMesh.name = 'RectSinkFlange';
    flangeMesh.rotation.x = -Math.PI / 2;
    flangeMesh.position.y = 0;
    flangeMesh.castShadow = true;
    flangeMesh.receiveShadow = true;
    bowlGroup.add(flangeMesh);

    // 2) Paredes perimetrais contínuas estampadas com os 4 cantos arredondados (sem frestas)
    const bottomFilletR = Math.min(0.024, bowlHeight * 0.25, innerW * 0.18, innerL * 0.18);
    const yFilletStart = -(bowlHeight - bottomFilletR);
    const wallBottomW = innerW * 0.97;
    const wallBottomL = innerL * 0.97;
    const wallBottomR = Math.max(0.008, cornerR * 0.95);

    const wallRings = [
      { y: 0.0006, pts: sampleRoundedRectRing(innerW, innerL, cornerR) },
      { y: yFilletStart * 0.5, pts: sampleRoundedRectRing((innerW + wallBottomW) / 2, (innerL + wallBottomL) / 2, (cornerR + wallBottomR) / 2) },
      { y: yFilletStart, pts: sampleRoundedRectRing(wallBottomW, wallBottomL, wallBottomR) }
    ];
    const wallsMesh = new THREE.Mesh(buildLoftGeometry(wallRings), sinkMat);
    wallsMesh.name = 'RectSinkWalls';
    wallsMesh.castShadow = true;
    wallsMesh.receiveShadow = true;
    bowlGroup.add(wallsMesh);

    // 3) Curva de concordância suave na base (transição arredondada de 90° parede -> fundo)
    const filletSteps = 8;
    const baseCurveRings: Array<{ y: number; pts: Array<{ x: number; z: number }> }> = [];
    for (let step = 0; step <= filletSteps; step++) {
      const theta = (step / filletSteps) * (Math.PI / 2);
      const yRing = yFilletStart - Math.sin(theta) * bottomFilletR;
      const shrink = (1 - Math.cos(theta)) * bottomFilletR;
      const wRing = Math.max(0.02, wallBottomW - 2 * shrink);
      const lRing = Math.max(0.02, wallBottomL - 2 * shrink);
      const rRing = Math.max(0.005, wallBottomR - shrink * 0.65);
      baseCurveRings.push({
        y: yRing,
        pts: sampleRoundedRectRing(wRing, lRing, rRing)
      });
    }
    const baseCurveMesh = new THREE.Mesh(buildLoftGeometry(baseCurveRings), sinkMat);
    baseCurveMesh.name = 'RectSinkBaseCurve';
    baseCurveMesh.castShadow = true;
    baseCurveMesh.receiveShadow = true;
    bowlGroup.add(baseCurveMesh);

    // 4) Fundo estanque arredondado conectado à borda da curva da base (com leve caimento p/ o ralo)
    const lastCurveRing = baseCurveRings[baseCurveRings.length - 1];
    const bottomCenterRing = {
      y: -bowlHeight - 0.002,
      pts: lastCurveRing.pts.map(() => ({ x: 0, z: 0 }))
    };
    const bottomMesh = new THREE.Mesh(buildLoftGeometry([lastCurveRing, bottomCenterRing]), sinkMat);
    bottomMesh.name = 'RectSinkBottom';
    bottomMesh.receiveShadow = true;
    bowlGroup.add(bottomMesh);
  }

  sinkGroup.add(bowlGroup);

  // ─── 2. VÁLVULA DE ESCOAMENTO (RALO COM CESTO E SIFÃO INOX) ─────────────────
  const drainGroup = new THREE.Group();
  drainGroup.name = 'SinkDrainGroup';
  const drainY = -sDM;

  // Anel metálico rebaixado da válvula
  const drainBezelGeo = new THREE.CylinderGeometry(drainRadiusM, drainRadiusM * 0.95, 0.003, 32);
  const drainBezelMesh = new THREE.Mesh(drainBezelGeo, drainMat);
  drainBezelMesh.position.set(0, drainY + 0.002, 0);
  drainGroup.add(drainBezelMesh);

  // Cesto com furos radiais
  const strainerGeo = new THREE.CylinderGeometry(drainRadiusM * 0.85, drainRadiusM * 0.80, 0.004, 24);
  const strainerMesh = new THREE.Mesh(strainerGeo, chromeMat);
  strainerMesh.position.set(0, drainY + 0.001, 0);
  drainGroup.add(strainerMesh);

  // Pino central de puxar/vedar o ralo
  const stopperPinGeo = new THREE.CylinderGeometry(0.003, 0.003, 0.016, 16);
  const stopperPinMesh = new THREE.Mesh(stopperPinGeo, chromeMat);
  stopperPinMesh.position.set(0, drainY + 0.008, 0);
  drainGroup.add(stopperPinMesh);

  const stopperCapGeo = new THREE.SphereGeometry(0.0055, 16, 12);
  const stopperCapMesh = new THREE.Mesh(stopperCapGeo, chromeMat);
  stopperCapMesh.position.set(0, drainY + 0.016, 0);
  drainGroup.add(stopperCapMesh);

  // Rosca inferior e saída do sifão sob a cuba (visível no interior do móvel)
  const siphonBaseGeo = new THREE.CylinderGeometry(drainRadiusM * 0.7, drainRadiusM * 0.6, 0.035, 24);
  const siphonBaseMesh = new THREE.Mesh(siphonBaseGeo, pvcPipeMat);
  siphonBaseMesh.position.set(0, drainY - 0.020, 0);
  drainGroup.add(siphonBaseMesh);

  // Mangueira flexível sanfonada de escoamento cinza descendo
  const hoseGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.09, 16);
  const hoseMesh = new THREE.Mesh(hoseGeo, rubberMat);
  hoseMesh.position.set(0, drainY - 0.070, 0);
  drainGroup.add(hoseMesh);

  sinkGroup.add(drainGroup);

  // ─── 3. TORNEIRA MONOCOMANDO DOBRÁVEL DE CAMPING (OPCIONAL) ─────────────────
  const hasFaucet = box.hasFaucet !== false;
  if (hasFaucet) {
    const faucetGroup = new THREE.Group();
    faucetGroup.name = 'SinkFaucetGroup';

    // Determina a posição da torneira relativa à borda da cuba
    const fPos = box.faucetPosition || 'back';
    const faucetOffsetX = (box.faucetOffsetX || 0) / 1000;
    const faucetOffsetZ = (box.faucetOffsetZ || 0) / 1000;
    let fOffsetX = 0;
    let fOffsetZ = 0;
    const fDistZ = (sLM / 2) + 0.035;
    const fDistX = (sWM / 2) + 0.035;

    if (fPos === 'back') {
      fOffsetZ = -fDistZ;
    } else if (fPos === 'front') {
      fOffsetZ = fDistZ;
    } else if (fPos === 'left') {
      fOffsetX = fDistX;
    } else { // 'right'
      fOffsetX = -fDistX;
    }

    fOffsetX += faucetOffsetX;
    fOffsetZ += faucetOffsetZ;

    faucetGroup.position.set(fOffsetX, 0, fOffsetZ);

    // Anel de vedação de bancada preto
    const gasketGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.003, 24);
    const gasketMesh = new THREE.Mesh(gasketGeo, rubberMat);
    gasketMesh.position.set(0, 0.0015, 0);
    faucetGroup.add(gasketMesh);

    // Base cilíndrica de latão cromado
    const baseGeo = new THREE.CylinderGeometry(0.020, 0.020, 0.040, 24);
    const baseMesh = new THREE.Mesh(baseGeo, chromeMat);
    baseMesh.position.set(0, 0.020, 0);
    faucetGroup.add(baseMesh);

    // Manopla lateral monocomando 1/4 de volta
    const handleStemGeo = new THREE.CylinderGeometry(0.004, 0.004, 0.022, 16);
    const handleStemMesh = new THREE.Mesh(handleStemGeo, chromeMat);
    handleStemMesh.rotation.z = Math.PI / 2;
    handleStemMesh.position.set(0.016, 0.030, 0);
    faucetGroup.add(handleStemMesh);

    const handleLeverGeo = new THREE.CylinderGeometry(0.005, 0.005, 0.045, 16);
    const handleLeverMesh = new THREE.Mesh(handleLeverGeo, chromeMat);
    handleLeverMesh.position.set(0.027, 0.045, 0);
    faucetGroup.add(handleLeverMesh);

    // Articulação dobrável da bica
    const hingeGeo = new THREE.SphereGeometry(0.012, 16, 12);
    const hingeMesh = new THREE.Mesh(hingeGeo, chromeMat);
    hingeMesh.position.set(0, 0.046, 0);
    faucetGroup.add(hingeMesh);

    // Bica móvel giratória em L com arejador
    const spoutGroup = new THREE.Group();
    spoutGroup.name = 'FaucetSpout';

    // Haste vertical
    const verticalPipeGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.12, 16);
    const verticalPipeMesh = new THREE.Mesh(verticalPipeGeo, chromeMat);
    verticalPipeMesh.position.set(0, 0.046 + 0.06, 0);
    spoutGroup.add(verticalPipeMesh);

    // Curva 90° e haste horizontal voltada para o centro da cuba
    const horizontalPipeGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.075, 16);
    const horizontalPipeMesh = new THREE.Mesh(horizontalPipeGeo, chromeMat);
    horizontalPipeMesh.rotation.x = Math.PI / 2;
    horizontalPipeMesh.position.set(0, 0.046 + 0.12, 0.035);
    spoutGroup.add(horizontalPipeMesh);

    // Bico arejador na ponta da bica despejando na cuba
    const aeratorGeo = new THREE.CylinderGeometry(0.009, 0.008, 0.015, 16);
    const aeratorMesh = new THREE.Mesh(aeratorGeo, chromeMat);
    aeratorMesh.position.set(0, 0.046 + 0.115, 0.072);
    spoutGroup.add(aeratorMesh);

    faucetGroup.add(spoutGroup);
    sinkGroup.add(faucetGroup);
  }

  // ─── 4. TÁBUA DE CORTE EMBUTIDA DENTRO DA CUBA (RENTE COM O TAMPO) ────────
  if (box.hasCuttingBoard) {
    const cuttingBoardGroup = new THREE.Group();
    cuttingBoardGroup.name = 'SinkCuttingBoardGroup';

    // Materiais nobres de madeira (Teca Náutica / Madeira Maciça tratada)
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0xba6a28, // Tom quente dourado de madeira nobre Teca / Muiracatiara
      roughness: 0.62,
      metalness: 0.04
    });

    const juiceGrooveMat = new THREE.MeshStandardMaterial({
      color: 0x7c3809, // Sulco usinado coletor de sucos levemente mais escuro
      roughness: 0.82,
      metalness: 0.02
    });

    // Apoio interno da cuba em aço inox escovado
    const supportLipMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.88,
      roughness: 0.28,
      side: THREE.DoubleSide
    });

    const cbThickness = 0.018; // 18 mm de espessura maciça

    let boardMesh: THREE.Mesh;
    let boardWidthMm: number;
    let boardLengthMm: number;

    if (isRound) {
      // TÁBUA DE CORTE REDONDA (EMBUTIDA DENTRO DA CUBA):
      const outerRadius = sWM / 2;
      const innerRadius = Math.max(0.04, outerRadius - flangeM);
      // Diâmetro menor que o vão interno para entrar e sair suavemente da cuba (2 mm de folga perimetral)
      const boardRadius = Math.max(0.038, innerRadius - 0.002);
      boardWidthMm = Math.round(boardRadius * 2 * 1000);
      boardLengthMm = boardWidthMm;

      // Degrau/anel de apoio interno em inox onde a tábua assenta dentro da cuba
      const lipGeo = new THREE.RingGeometry(boardRadius - 0.005, innerRadius, 48);
      const lipMesh = new THREE.Mesh(lipGeo, supportLipMat);
      lipMesh.rotation.x = -Math.PI / 2;
      lipMesh.position.y = -cbThickness;
      cuttingBoardGroup.add(lipMesh);

      // Shape da tábua com furo pega náutico passante (Ø24mm)
      const slabShape = new THREE.Shape();
      slabShape.absarc(0, 0, boardRadius, 0, Math.PI * 2, false);

      const fingerHole = new THREE.Path();
      const holeRadius = 0.012; // Ø24mm
      const holeOffset = boardRadius * 0.60;
      fingerHole.absarc(0, holeOffset, holeRadius, 0, Math.PI * 2, true);
      slabShape.holes.push(fingerHole);

      const slabGeo = new THREE.ExtrudeGeometry(slabShape, {
        depth: cbThickness,
        bevelEnabled: true,
        bevelSegments: 2,
        steps: 1,
        bevelSize: 0.0010,
        bevelThickness: 0.0008
      });
      boardMesh = new THREE.Mesh(slabGeo, woodMat);
      boardMesh.rotation.x = -Math.PI / 2;
      // Posiciona de modo que o topo da tábua fique perfeitamente rente (y = 0) com a madeira do tampo
      boardMesh.position.y = -cbThickness;
      boardMesh.castShadow = true;
      boardMesh.receiveShadow = true;

      // Canaleta perimetral coletora de sucos (Juice Groove) rente à face superior
      const grooveRadius = boardRadius * 0.82;
      const grooveGeo = new THREE.RingGeometry(grooveRadius - 0.0035, grooveRadius, 48);
      const grooveMesh = new THREE.Mesh(grooveGeo, juiceGrooveMat);
      grooveMesh.rotation.x = -Math.PI / 2;
      grooveMesh.position.y = 0.0002;
      cuttingBoardGroup.add(grooveMesh);
    } else {
      // TÁBUA DE CORTE RETANGULAR COM CANTOS ARREDONDADOS (EMBUTIDA DENTRO DA CUBA):
      const cornerR = Math.min(0.04, Math.max(0.012, (preset.cornerRadMm || 25) / 1000));
      const innerW = Math.max(0.08, sWM - 2 * flangeM);
      const innerL = Math.max(0.08, sLM - 2 * flangeM);

      // Dimensões ligeiramente menores que o vão interno para entrar e sair suavemente (2 mm de folga por lado)
      const boardW = Math.max(0.076, innerW - 0.004);
      const boardL = Math.max(0.076, innerL - 0.004);
      const boardCornerR = Math.max(0.006, cornerR - 0.002);

      boardWidthMm = Math.round(boardW * 1000);
      boardLengthMm = Math.round(boardL * 1000);

      const createRoundedRectPath = (wM: number, lM: number, rM: number) => {
        const p = new THREE.Path();
        const hw = wM / 2;
        const hl = lM / 2;
        const r = Math.min(rM, hw, hl);
        p.moveTo(-hw + r, hl);
        p.lineTo(hw - r, hl);
        p.quadraticCurveTo(hw, hl, hw, hl - r);
        p.lineTo(hw, -hl + r);
        p.quadraticCurveTo(hw, -hl, hw - r, -hl);
        p.lineTo(-hw + r, -hl);
        p.quadraticCurveTo(-hw, -hl, -hw, -hl + r);
        p.lineTo(-hw, hl - r);
        p.quadraticCurveTo(-hw, hl, -hw + r, hl);
        return p;
      };

      // Abas de apoio em inox nos cantos internos da cuba
      const tabOuterPath = createRoundedRectPath(innerW, innerL, cornerR);
      const tabShape = new THREE.Shape(tabOuterPath.getPoints());
      const tabInnerPath = createRoundedRectPath(innerW - 0.008, innerL - 0.008, Math.max(0.004, cornerR - 0.004));
      tabShape.holes.push(tabInnerPath);
      const tabGeo = new THREE.ShapeGeometry(tabShape);
      const tabMesh = new THREE.Mesh(tabGeo, supportLipMat);
      tabMesh.rotation.x = -Math.PI / 2;
      tabMesh.position.y = -cbThickness;
      cuttingBoardGroup.add(tabMesh);

      const outerPath = createRoundedRectPath(boardW, boardL, boardCornerR);
      const slabShape = new THREE.Shape(outerPath.getPoints());

      // Recorte oval (stadium) para Cesto Coador em Aço Inox no lado direito da tábua
      const basketW = Math.min(0.175, boardW * 0.38);
      const basketL = Math.min(0.325, boardL * 0.80);
      const basketCenterX = (boardW / 2) - 0.022 - (basketW / 2);
      const basketR = basketW / 2;

      const createStadiumPath = (cx: number, cy: number, wM: number, lM: number, rM: number) => {
        const p = new THREE.Path();
        const hw = wM / 2;
        const hl = lM / 2;
        const r = Math.min(rM, hw, hl);
        p.moveTo(cx - hw + r, cy + hl);
        p.lineTo(cx + hw - r, cy + hl);
        p.quadraticCurveTo(cx + hw, cy + hl, cx + hw, cy + hl - r);
        p.lineTo(cx + hw, cy - hl + r);
        p.quadraticCurveTo(cx + hw, cy - hl, cx + hw - r, cy - hl);
        p.lineTo(cx - hw + r, cy - hl);
        p.quadraticCurveTo(cx - hw, cy - hl, cx - hw, cy - hl + r);
        p.lineTo(cx - hw, cy + hl - r);
        p.quadraticCurveTo(cx - hw, cy + hl, cx - hw + r, cy + hl);
        return p;
      };

      const basketCutout = createStadiumPath(basketCenterX, 0, basketW - 0.012, basketL - 0.012, Math.max(0.01, basketR - 0.006));
      slabShape.holes.push(basketCutout);

      // Furo náutico pega passante Ø24mm no lado esquerdo da tábua
      const fingerHole = new THREE.Path();
      const holeRadius = 0.012; // Ø24mm
      const holePosX = -(boardW / 2) + 0.032;
      const holePosZ = (boardL / 2) - 0.032;
      fingerHole.absarc(holePosX, holePosZ, holeRadius, 0, Math.PI * 2, true);
      slabShape.holes.push(fingerHole);

      const slabGeo = new THREE.ExtrudeGeometry(slabShape, {
        depth: cbThickness,
        bevelEnabled: true,
        bevelSegments: 2,
        steps: 1,
        bevelSize: 0.0010,
        bevelThickness: 0.0008
      });
      boardMesh = new THREE.Mesh(slabGeo, woodMat);
      boardMesh.rotation.x = -Math.PI / 2;
      // Posiciona de modo que o topo da tábua fique perfeitamente rente (y = 0) com a madeira do tampo
      boardMesh.position.y = -cbThickness;
      boardMesh.castShadow = true;
      boardMesh.receiveShadow = true;

      // Cesto Coador em Aço Inox encaixado na abertura da tábua
      const sinkDepthM = Math.max(0.08, (preset.depth || 140) / 1000);
      const basketDepth = Math.min(0.0687, Math.max(0.032, sinkDepthM - cbThickness - 0.015));
      const basketMat = new THREE.MeshStandardMaterial({
        color: 0xd1d5db,
        metalness: 0.88,
        roughness: 0.24,
        side: THREE.DoubleSide
      });

      // Aba superior do cesto apoiada sobre a tábua
      const rimOuter = createStadiumPath(basketCenterX, 0, basketW, basketL, basketR);
      const rimShape = new THREE.Shape(rimOuter.getPoints());
      const rimInner = createStadiumPath(basketCenterX, 0, basketW - 0.016, basketL - 0.016, Math.max(0.01, basketR - 0.008));
      rimShape.holes.push(rimInner);
      const rimGeo = new THREE.ExtrudeGeometry(rimShape, {
        depth: 0.0018,
        bevelEnabled: false
      });
      const rimMesh = new THREE.Mesh(rimGeo, basketMat);
      rimMesh.rotation.x = -Math.PI / 2;
      rimMesh.position.y = 0.0003;
      rimMesh.castShadow = true;
      cuttingBoardGroup.add(rimMesh);

      // Paredes do cesto coador (anel extrudado para baixo)
      const wallOuter = createStadiumPath(basketCenterX, 0, basketW - 0.016, basketL - 0.016, Math.max(0.01, basketR - 0.008));
      const wallShape = new THREE.Shape(wallOuter.getPoints());
      const wallInner = createStadiumPath(basketCenterX, 0, basketW - 0.020, basketL - 0.020, Math.max(0.008, basketR - 0.010));
      wallShape.holes.push(wallInner);
      const wallGeo = new THREE.ExtrudeGeometry(wallShape, {
        depth: basketDepth,
        bevelEnabled: false
      });
      const wallMesh = new THREE.Mesh(wallGeo, basketMat);
      wallMesh.rotation.x = -Math.PI / 2;
      wallMesh.position.y = -basketDepth;
      wallMesh.castShadow = true;
      wallMesh.receiveShadow = true;
      cuttingBoardGroup.add(wallMesh);

      // Fundo perfurado do cesto coador
      const bottomOuter = createStadiumPath(basketCenterX, 0, basketW - 0.018, basketL - 0.018, Math.max(0.009, basketR - 0.009));
      const bottomShape = new THREE.Shape(bottomOuter.getPoints());
      const holeR = 0.0032;
      const cols = 3;
      const rows = 5;
      const spanX = (basketW - 0.055) / Math.max(1, cols - 1);
      const spanZ = (basketL - 0.08) / Math.max(1, rows - 1);
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
          const hx = basketCenterX - (basketW - 0.055) / 2 + c * spanX;
          const hy = -(basketL - 0.08) / 2 + r * spanZ;
          const drainDot = new THREE.Path();
          drainDot.absarc(hx, hy, holeR, 0, Math.PI * 2, true);
          bottomShape.holes.push(drainDot);
        }
      }
      const bottomGeo = new THREE.ExtrudeGeometry(bottomShape, {
        depth: 0.0015,
        bevelEnabled: false
      });
      const bottomMesh = new THREE.Mesh(bottomGeo, basketMat);
      bottomMesh.rotation.x = -Math.PI / 2;
      bottomMesh.position.y = -basketDepth;
      bottomMesh.receiveShadow = true;
      cuttingBoardGroup.add(bottomMesh);

      // Canaleta perimetral de sucos na área útil de corte (lado esquerdo)
      const grooveW = Math.max(0.04, boardW - basketW - 0.036);
      const grooveL = boardL - 0.024;
      const grooveR = Math.max(0.004, boardCornerR - 0.008);
      const grooveCenterX = -(boardW / 2) + 0.012 + grooveW / 2;
      const grooveOuterPath = createStadiumPath(grooveCenterX, 0, grooveW, grooveL, grooveR);
      const grooveShape = new THREE.Shape(grooveOuterPath.getPoints());
      const grooveInnerPath = createStadiumPath(grooveCenterX, 0, grooveW - 0.006, grooveL - 0.006, Math.max(0.002, grooveR - 0.003));
      grooveShape.holes.push(grooveInnerPath);

      const grooveGeo = new THREE.ShapeGeometry(grooveShape);
      const grooveMesh = new THREE.Mesh(grooveGeo, juiceGrooveMat);
      grooveMesh.rotation.x = -Math.PI / 2;
      grooveMesh.position.y = 0.0002;
      cuttingBoardGroup.add(grooveMesh);
    }

    cuttingBoardGroup.add(boardMesh);

    const cbUserData = {
      isInternalBox: true,
      isWoodPart: true,
      partType: 'cutting_board',
      boxId: box.id,
      boxRoot: container,
      moduleName: box.name,
      partLabel: `${box.name} • Tábua de Corte ${isRound ? 'Redonda' : 'Retangular'} Embutida na Cuba (${boardWidthMm}×${boardLengthMm}×18mm)`,
      woodMaterial: 'Teca Nobre Maciça',
      material: 'Madeira Nobre Maciça Teca 18mm com Óleo Mineral e Cera de Abelha',
      thicknessMm: 18,
      dimW: boardWidthMm / 1000,
      dimL: boardLengthMm / 1000,
      dimH: cbThickness,
      category: '🪵 Acessórios & Marcenaria',
      technicalSpec: {
        shape,
        widthMm: boardWidthMm,
        lengthMm: boardLengthMm,
        thicknessMm: 18,
        fingerHoleMm: 24,
        isFlushWithCountertop: true,
        features: [
          'Encaixe embutido dentro da cuba, perfeitamente rente com a madeira do tampo',
          'Folga perimetral de 2mm para remoção e inserção suaves sem travar',
          'Canaleta coletora de suco usinada CNC na face superior',
          'Puxador náutico ergonômico passante Ø24mm para saque com um dedo',
          'Tratamento atóxico com óleo mineral puro e cera de abelha'
        ]
      }
    };

    cuttingBoardGroup.userData = cbUserData;
    boardMesh.userData = cbUserData;

    sinkGroup.add(cuttingBoardGroup);
  }

  // ─── 5. POSICIONAMENTO DO CONJUNTO SOBRE A BANCADA / TAMPO ───────────────────
  const alignX = box.sinkAlignX || 'center';
  const alignZ = box.sinkAlignZ || 'center';
  const offsetX = (box.sinkOffsetX || 0) / 1000;
  const offsetZ = (box.sinkOffsetZ || 0) / 1000;

  let posX = 0;
  if (alignX === 'left') {
    posX = (w / 2) - (sWM / 2) - 0.03;
  } else if (alignX === 'right') {
    posX = (-w / 2) + (sWM / 2) + 0.03;
  }
  posX += offsetX;

  let posZ = 0;
  if (alignZ === 'front') {
    posZ = (l / 2) - (sLM / 2) - 0.03;
  } else if (alignZ === 'back') {
    posZ = (-l / 2) + (sLM / 2) + 0.03;
  }
  posZ += offsetZ;

  // A flange assenta perfeitamente sobre a face superior do tampo do móvel.
  // Quando instalado em módulo com elevação vertical (pistão a gás),
  // acopla diretamente no grupo móvel do tampo (VerticalLiftLidGroup) para subir e descer junto!
  const hasTop = box.panels?.top ?? true;
  const posY = liftLid ? (hasTop ? tTop / 2 : 0) : (h / 2);

  sinkGroup.position.set(posX, posY, posZ);

  // ─── 5. METADADOS TÉCNICOS DE ENGENHARIA E MARCAÇÃO DE CORTE CNC ───────────
  const isCustomDimensions = box.sinkPresetId === 'sink-custom' || Boolean(box.sinkWidthMm || box.sinkLengthMm);
  const cutoutWidthMm = isCustomDimensions
    ? Math.round((sWM - 2 * flangeM + 0.005) * 1000)
    : (preset.cutoutWidthMm || Math.round((sWM - 2 * flangeM + 0.005) * 1000));
  const cutoutLengthMm = isCustomDimensions
    ? Math.round((sLM - 2 * flangeM + 0.005) * 1000)
    : (preset.cutoutLengthMm || Math.round((sLM - 2 * flangeM + 0.005) * 1000));

  const uData = {
    isInternalBox: true,
    isHardware: true,
    isAppliance: true,
    applianceType: 'sink',
    boxId: box.id,
    boxRoot: container,
    moduleName: box.name,
    partLabel: `${box.name} • Cuba ${isRound ? 'Redonda' : 'Retangular'} (${Math.round(sWM * 1000)}×${Math.round(sLM * 1000)}×${Math.round(sDM * 1000)}mm)`,
    category: '🚰 Louças, Cubas & Metais',
    technicalSpec: {
      shape,
      finish,
      widthMm: Math.round(sWM * 1000),
      lengthMm: Math.round(sLM * 1000),
      depthMm: Math.round(sDM * 1000),
      flangeMm,
      drainMm,
      hasFaucet,
      hasCuttingBoard: Boolean(box.hasCuttingBoard),
      cutoutWidthMm,
      cutoutLengthMm,
      cutoutShape: isRound ? 'circle' : 'rounded_rect'
    }
  };

  sinkGroup.userData = uData;
  bowlGroup.userData = uData;
  drainGroup.userData = uData;

  targetParent.add(sinkGroup);
}
