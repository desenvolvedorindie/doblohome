import * as THREE from 'three';
import { InternalBoxItem, WaterJugPlacement } from '../../../types';
import { getBoxThickness } from '../BoxGeometryHelpers';
import { getWaterJugPresetById } from '../../../data/waterJugPresets';

/**
 * Gera o perfil 2D (raio × altura a partir da base) de um garrafão de água mineral
 * retornável (10L ou 20L), preservando exatamente altura, diâmetro do corpo e diâmetro da boca.
 */
function buildBottleProfilePoints(
  bodyRadius: number,
  mouthRadius: number,
  totalHeight: number,
  ribCount: number,
  hasCap: boolean
): THREE.Vector2[] {
  const pts: THREE.Vector2[] = [];
  const halfH = totalHeight / 2;
  const push = (r: number, yFromBottom: number) => {
    pts.push(new THREE.Vector2(Math.max(0, r), yFromBottom - halfH));
  };

  const neckHeight = Math.min(0.048, Math.max(0.036, totalHeight * 0.115));
  const yBodyStart = 0.016;
  const yBodyEnd = totalHeight * 0.62;
  const yNeckBase = totalHeight - neckHeight;
  const yMouthTop = hasCap ? totalHeight - 0.002 : totalHeight;

  // 1. Fundo côncavo + base plana de apoio
  push(0, 0.008);
  push(bodyRadius * 0.58, 0.006);
  push(bodyRadius * 0.76, 0.0);
  push(bodyRadius * 0.90, 0.0);
  push(bodyRadius * 0.965, 0.005);
  push(bodyRadius, yBodyStart);

  // 2. Corpo cilíndrico com frisos horizontais estruturais (anéis de reforço)
  const ribZoneStart = yBodyStart + 0.026;
  const ribZoneEnd = yBodyEnd - 0.018;
  const ribDepth = Math.min(0.0045, bodyRadius * 0.038);
  const ribHalfH = 0.0055;
  const ribChamfer = 0.003;

  if (ribCount > 0 && ribZoneEnd > ribZoneStart + 0.03) {
    const step = (ribZoneEnd - ribZoneStart) / (ribCount + 1);
    for (let i = 1; i <= ribCount; i++) {
      const yCenter = ribZoneStart + i * step;
      push(bodyRadius, yCenter - ribHalfH - ribChamfer);
      push(bodyRadius - ribDepth, yCenter - ribHalfH);
      push(bodyRadius - ribDepth, yCenter + ribHalfH);
      push(bodyRadius, yCenter + ribHalfH + ribChamfer);
    }
  }

  push(bodyRadius, yBodyEnd);

  // 3. Ombro ergonômico curvo (transição suave do corpo para a base do gargalo)
  const shoulderSteps = 14;
  const neckBaseR = Math.min(bodyRadius * 0.9, mouthRadius * 1.12);
  for (let i = 1; i <= shoulderSteps; i++) {
    const t = i / shoulderSteps;
    // Curva suave (smoothstep + leve convexidade típica de garrafão soprado)
    const ease = t * t * (3 - 2 * t);
    const radius = bodyRadius + (neckBaseR - bodyRadius) * Math.pow(ease, 0.88);
    const y = yBodyEnd + (yNeckBase - yBodyEnd) * t;
    push(radius, y);
  }

  // 4. Gargalo cilíndrico com anel de trava (colarinho) e lábio superior da boca
  const collarY = yNeckBase + neckHeight * 0.34;
  push(mouthRadius, yNeckBase + 0.003);
  push(mouthRadius, collarY - 0.0025);
  push(mouthRadius + 0.0032, collarY - 0.0012);
  push(mouthRadius + 0.0032, collarY + 0.0016);
  push(mouthRadius, collarY + 0.0028);

  // Borda superior da boca (diâmetro nominal exato da boca)
  const lipR = mouthRadius + 0.0014;
  push(mouthRadius, yMouthTop - 0.005);
  push(lipR, yMouthTop - 0.003);
  push(lipR, yMouthTop - 0.0008);
  push(mouthRadius, yMouthTop);

  // Espessura interna da boca (visível quando destampado)
  const innerMouthR = Math.max(0.005, mouthRadius - 0.003);
  push(innerMouthR, yMouthTop);
  push(innerMouthR, yMouthTop - 0.012);

  return pts;
}

/**
 * Calcula o raio interno aproximado do garrafão em uma dada altura (a partir da base),
 * para moldar o volume de água interno respeitando a parede e o ombro cônico.
 */
function sampleInnerRadiusAtY(
  yFromBottom: number,
  bodyRadius: number,
  mouthRadius: number,
  totalHeight: number
): number {
  const wallT = 0.0038;
  const innerBodyR = Math.max(0.01, bodyRadius - wallT);
  const yBodyStart = 0.016;
  const yBodyEnd = totalHeight * 0.62;
  const neckHeight = Math.min(0.048, Math.max(0.036, totalHeight * 0.115));
  const yNeckBase = totalHeight - neckHeight;
  const neckBaseR = Math.max(0.01, Math.min(bodyRadius * 0.9, mouthRadius * 1.12) - wallT);

  if (yFromBottom <= yBodyStart) {
    const t = Math.max(0, yFromBottom / yBodyStart);
    return innerBodyR * (0.82 + 0.18 * t);
  }
  if (yFromBottom <= yBodyEnd) {
    return innerBodyR;
  }
  const t = Math.min(1, Math.max(0, (yFromBottom - yBodyEnd) / Math.max(0.01, yNeckBase - yBodyEnd)));
  const ease = t * t * (3 - 2 * t);
  return innerBodyR + (neckBaseR - innerBodyR) * Math.pow(ease, 0.88);
}

/**
 * Constrói e instala o modelo 3D realista de um Garrafão de Água Mineral (10L ou 20L)
 * no interior do módulo (baú, nicho, gaveta ou bandeja corrediça) ou sobre o tampo/bancada.
 */
export function buildWaterJugApplianceAccessory(
  container: THREE.Group,
  w: number,
  l: number,
  h: number,
  box: InternalBoxItem,
  _isSelected: boolean,
  isBedOpen: boolean = false
) {
  const placement: WaterJugPlacement = box.waterJugPlacement === 'top' ? 'top' : 'inside';

  // Quando instalado sobre o tampo de um módulo cama aberto, oculta para não atravessar o colchão
  if (placement === 'top' && box.type === 'slat_bed' && isBedOpen) {
    return;
  }

  const liftLid = container.getObjectByName('VerticalLiftLidGroup') as THREE.Group | undefined;
  const drawerSlide = container.getObjectByName('DrawerSlide') as THREE.Group | undefined;

  const targetParent =
    placement === 'top'
      ? liftLid || container
      : drawerSlide || container;

  const preset = getWaterJugPresetById(box.waterJugPresetId);

  const jugH = preset.heightMm / 1000;
  const jugD = preset.diameterMm / 1000;
  const jugR = jugD / 2;
  const mouthD = preset.mouthDiameterMm / 1000;
  const mouthR = mouthD / 2;

  const fillPercent = Math.max(0, Math.min(100, box.waterJugFillPercent ?? 100));
  const hasCap = box.waterJugHasCap !== false;
  const ribCount = preset.size === '20l' ? 4 : 3;

  const jugGroup = new THREE.Group();
  jugGroup.name = `WaterJugAppliance_${box.id}`;

  // 1. Casco externo do garrafão em PET/PP azul cristal translúcido
  const bottleMat = new THREE.MeshPhysicalMaterial({
    color: 0x60c5ff,
    roughness: 0.14,
    metalness: 0.04,
    transparent: true,
    opacity: 0.44,
    clearcoat: 0.9,
    clearcoatRoughness: 0.1,
    side: THREE.DoubleSide,
    depthWrite: false
  });

  const profilePts = buildBottleProfilePoints(jugR, mouthR, jugH, ribCount, hasCap);
  const bottleGeo = new THREE.LatheGeometry(profilePts, 48);
  const bottleMesh = new THREE.Mesh(bottleGeo, bottleMat);
  bottleMesh.name = 'WaterJugBody';
  bottleMesh.castShadow = true;
  bottleMesh.receiveShadow = true;
  bottleMesh.renderOrder = 2;
  jugGroup.add(bottleMesh);

  // 2. Volume interno de água potável (proporcional a waterJugFillPercent)
  if (fillPercent > 0) {
    const maxWaterY = jugH * 0.79; // Nível cheio natural (no início do ombro)
    const minWaterY = 0.012;
    const waterTopY = minWaterY + ((maxWaterY - minWaterY) * fillPercent) / 100;

    const waterPts: THREE.Vector2[] = [];
    const halfH = jugH / 2;
    waterPts.push(new THREE.Vector2(0, 0.010 - halfH));
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const y = 0.010 + ((waterTopY - 0.010) * i) / steps;
      const r = sampleInnerRadiusAtY(y, jugR, mouthR, jugH);
      waterPts.push(new THREE.Vector2(r, y - halfH));
    }
    const topWaterR = sampleInnerRadiusAtY(waterTopY, jugR, mouthR, jugH);
    waterPts.push(new THREE.Vector2(0, waterTopY - halfH));

    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.12,
      metalness: 0.08,
      transparent: true,
      opacity: 0.62
    });
    const waterGeo = new THREE.LatheGeometry(waterPts, 40);
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.name = 'WaterJugLiquid';
    waterMesh.renderOrder = 1;
    jugGroup.add(waterMesh);

    // Superfície superior da água (menisco com brilho claro)
    const meniscusMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      roughness: 0.08,
      metalness: 0.15,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide
    });
    const meniscusGeo = new THREE.CircleGeometry(Math.max(0.01, topWaterR - 0.0005), 40);
    const meniscusMesh = new THREE.Mesh(meniscusGeo, meniscusMat);
    meniscusMesh.name = 'WaterJugMeniscus';
    meniscusMesh.rotation.x = -Math.PI / 2;
    meniscusMesh.position.y = waterTopY - halfH + 0.0004;
    meniscusMesh.renderOrder = 1;
    jugGroup.add(meniscusMesh);
  }

  // 3. Alça lateral ergonômica moldada no ombro (respeitando rigorosamente o diâmetro externo máximo)
  const yShoulderStart = jugH * 0.62;
  const neckH = Math.min(0.048, Math.max(0.036, jugH * 0.115));
  const yShoulderTop = jugH - neckH;
  const halfH = jugH / 2;
  const handleTubeR = 0.0075;
  const handleMaxX = jugR - handleTubeR - 0.001;

  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(jugR * 0.88, yShoulderStart - 0.005 - halfH, 0),
    new THREE.Vector3(handleMaxX, yShoulderStart + (yShoulderTop - yShoulderStart) * 0.25 - halfH, 0),
    new THREE.Vector3(jugR * 0.82, yShoulderStart + (yShoulderTop - yShoulderStart) * 0.68 - halfH, 0),
    new THREE.Vector3(jugR * 0.50, yShoulderTop - 0.010 - halfH, 0)
  ]);

  const handleMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    roughness: 0.22,
    metalness: 0.05,
    transparent: true,
    opacity: 0.68,
    clearcoat: 0.8
  });
  const handleGeo = new THREE.TubeGeometry(handleCurve, 20, handleTubeR, 12, false);
  const handleMesh = new THREE.Mesh(handleGeo, handleMat);
  handleMesh.name = 'WaterJugHandle';
  handleMesh.castShadow = true;
  jugGroup.add(handleMesh);

  // 4. Faixa/rótulo minimalista central de água mineral (não excede diâmetro externo)
  const labelH = jugH * 0.14;
  const labelGeo = new THREE.CylinderGeometry(jugR + 0.0002, jugR + 0.0002, labelH, 48, 1, true);
  const labelMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    roughness: 0.35,
    metalness: 0.05,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide
  });
  const labelMesh = new THREE.Mesh(labelGeo, labelMat);
  labelMesh.name = 'WaterJugLabel';
  labelMesh.position.y = jugH * 0.34 - halfH;
  labelMesh.renderOrder = 3;
  jugGroup.add(labelMesh);

  // 5. Tampa azul de pressão + lacre higiênico branco na boca Ø50mm (opcional)
  if (hasCap) {
    const capGroup = new THREE.Group();
    capGroup.name = 'WaterJugCap';

    const capH = 0.018;
    const capOuterR = mouthR + 0.0022;
    const capMat = new THREE.MeshStandardMaterial({
      color: 0x0369a1,
      roughness: 0.32,
      metalness: 0.1
    });

    const capGeo = new THREE.CylinderGeometry(capOuterR, capOuterR, capH, 32);
    const capMesh = new THREE.Mesh(capGeo, capMat);
    // Topo da tampa exatamente alinhado em +jugH / 2 para manter altura total nominal fiel
    capMesh.position.y = halfH - capH / 2;
    capMesh.castShadow = true;
    capGroup.add(capMesh);

    // Anel/lacre branco na base da tampa
    const sealH = 0.0045;
    const sealMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.4,
      metalness: 0.05
    });
    const sealGeo = new THREE.CylinderGeometry(capOuterR + 0.0006, capOuterR + 0.0006, sealH, 32);
    const sealMesh = new THREE.Mesh(sealGeo, sealMat);
    sealMesh.position.y = halfH - capH - sealH / 2 + 0.001;
    capGroup.add(sealMesh);

    jugGroup.add(capGroup);
  }

  // ── POSICIONAMENTO NO MÓDULO (INTERIOR OU SOBRE O TAMPO) ──
  const tConfig = getBoxThickness(box);
  const isInsideDrawer = placement === 'inside' && Boolean(drawerSlide && drawerSlide.userData?.dL !== undefined);
  const trayT = drawerSlide?.userData?.tBottom || 0.015;

  let availW: number;
  let availD: number;
  if (placement === 'top') {
    availW = Math.max(0.01, w - 0.02);
    availD = Math.max(0.01, l - 0.02);
  } else if (isInsideDrawer && drawerSlide) {
    availW = Math.max(0.01, drawerSlide.userData.dW - 2 * trayT - 0.006);
    availD = Math.max(0.01, drawerSlide.userData.dL - 2 * trayT - 0.006);
  } else {
    const hasLeft = box.panels?.left ?? true;
    const hasRight = box.panels?.right ?? true;
    const hasFront = box.panels?.front ?? true;
    const hasRear = box.panels?.rear ?? true;
    availW = Math.max(0.01, w - (hasLeft ? tConfig.left : 0) - (hasRight ? tConfig.right : 0) - 0.006);
    availD = Math.max(0.01, l - (hasFront ? tConfig.front : 0) - (hasRear ? tConfig.rear : 0) - 0.006);
  }

  const slackX = Math.max(0, (availW - jugD) / 2);
  const slackZ = Math.max(0, (availD - jugD) / 2);

  const jugElec = (box.electronics || []).find((e) => e.id === 'water_jug');
  let posOffsetX = 0;
  let posOffsetZ = 0;

  if (jugElec && jugElec.wallUMm !== undefined && jugElec.wallVMm !== undefined) {
    const tLeft = (box.panels?.left ?? true) ? tConfig.left : 0;
    const tRear = (box.panels?.rear ?? true) ? tConfig.rear : 0;
    const rawX = (w / 2 - tLeft) - jugElec.wallUMm / 1000;
    const rawZ = (-l / 2 + tRear) + jugElec.wallVMm / 1000;
    posOffsetX = Math.max(-slackX, Math.min(slackX, rawX)) + (jugElec.customOffsetXmm || 0) / 1000;
    posOffsetZ = Math.max(-slackZ, Math.min(slackZ, rawZ)) + (jugElec.customOffsetZmm || 0) / 1000;
  } else if (jugElec) {
    const p = jugElec.position || 'center';
    if (p.includes('left')) posOffsetX = slackX;
    else if (p.includes('right')) posOffsetX = -slackX;
    if (p.includes('front')) posOffsetZ = slackZ;
    else if (p.includes('rear')) posOffsetZ = -slackZ;
    posOffsetX += (jugElec.customOffsetXmm || 0) / 1000;
    posOffsetZ += (jugElec.customOffsetZmm || 0) / 1000;
  } else {
    let alignXOffset = 0;
    if (box.waterJugAlignX === 'left') alignXOffset = -slackX;
    else if (box.waterJugAlignX === 'right') alignXOffset = slackX;

    let alignZOffset = 0;
    if (box.waterJugAlignZ === 'front') alignZOffset = -slackZ;
    else if (box.waterJugAlignZ === 'back') alignZOffset = slackZ;

    posOffsetX = alignXOffset + (box.waterJugOffsetX || 0) / 1000;
    posOffsetZ = alignZOffset + (box.waterJugOffsetZ || 0) / 1000;
  }

  if (placement === 'top') {
    const hasTop = box.panels?.top ?? true;
    const posY = liftLid ? (hasTop ? tConfig.top / 2 : 0) + jugH / 2 : h / 2 + jugH / 2;
    jugGroup.position.set(posOffsetX, posY, posOffsetZ);
  } else if (drawerSlide && drawerSlide.userData?.trayTopY !== undefined) {
    const posX = (drawerSlide.userData.cabCenterX || 0) + posOffsetX;
    const posZ = (drawerSlide.userData.cabCenterZ || 0) + posOffsetZ;
    const posY = drawerSlide.userData.trayTopY + jugH / 2;
    jugGroup.position.set(posX, posY, posZ);
  } else {
    const hasBottom = Boolean(box.panels?.bottom);
    const bottomThickness = hasBottom ? tConfig.bottom : 0;
    const bottomY = -h / 2 + jugH / 2 + bottomThickness;
    jugGroup.position.set(posOffsetX, bottomY, posOffsetZ);
  }

  const currentWaterLiters = +((preset.capacityLiters * fillPercent) / 100).toFixed(1);
  const currentWeightKg = +(preset.weightEmptyKg + currentWaterLiters).toFixed(2);

  const partData = {
    isAppliance: true,
    isWaterJug: true,
    applianceType: 'water_jug' as const,
    boxId: box.id,
    boxRoot: container,
    applianceRoot: jugGroup,
    partLabel: `${preset.shortName} (${preset.heightMm}×Ø${preset.diameterMm}mm)`,
    name: `${preset.name} (${fillPercent}% cheio)`,
    category: '💧 Abastecimento de Água',
    capacity: `${preset.capacityLiters} Litros (${currentWaterLiters} L atuais)`,
    dimensions: {
      widthMm: preset.diameterMm,
      depthMm: preset.diameterMm,
      heightMm: preset.heightMm,
      diameterMm: preset.diameterMm,
      mouthDiameterMm: preset.mouthDiameterMm
    },
    weightKg: currentWeightKg,
    weightEmptyKg: preset.weightEmptyKg,
    weightFullKg: preset.weightFullKg,
    fillPercent,
    material: preset.material,
    features: preset.features,
    purpose: `Garrafão de água potável ${preset.capacityLiters}L (altura ${preset.heightMm / 10} cm, diâmetro ${preset.diameterMm / 10} cm, boca ${preset.mouthDiameterMm / 10} cm) instalado ${placement === 'top' ? 'sobre o tampo do' : 'no interior do'} módulo '${box.name}'.`
  };

  jugGroup.userData = partData;
  jugGroup.traverse((c: any) => {
    if (c.isMesh) {
      c.userData = partData;
    }
  });

  targetParent.add(jugGroup);
}
