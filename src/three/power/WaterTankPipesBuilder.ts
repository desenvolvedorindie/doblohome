import * as THREE from 'three';
import { MaterialLibrary } from '../Materials';
import { TextureGenerator } from '../Textures';
import { MIN_RACK_WIDTH_M } from '../solar/SolarDefaults';

/**
 * Curva paramétrica para o joelho PVC 90°
 */
export class QuarterArcCurve extends THREE.Curve<THREE.Vector3> {
  constructor(
    public centerX: number,
    public centerZ: number,
    public radius: number,
    public startAngle: number,
    public endAngle: number
  ) {
    super();
  }
  getPoint(t: number, optionalTarget = new THREE.Vector3()): THREE.Vector3 {
    const angle = this.startAngle + t * (this.endAngle - this.startAngle);
    return optionalTarget.set(
      this.centerX + this.radius * Math.cos(angle),
      0,
      this.centerZ + this.radius * Math.sin(angle)
    );
  }
}

export class WaterTankPipesBuilder {
  /**
   * Constrói a Caixa d'Água em formato de U 100% instalada DENTRO da estrutura de ferro (subchassi 1,40m × 2,20m)
   * Suporta configuração da conexão frontal ou traseira, com montagem do Tê 90°, pedaço de cano vertical,
   * CAP superior e tampinha hermética de inspeção/abastecimento no topo do CAP.
   */
  static buildWaterTankPipes(
    targetGroup: THREE.Group,
    enabled: boolean,
    lengthMmInput: number,
    baseY: number,
    zCenter: number,
    labelsGroup?: THREE.Group,
    diameterMmInput: number = 200,
    cargoBoxEnabled: boolean = true,
    cargoBoxLengthM: number = 1.60,
    connectionPosition: 'front' | 'rear' = 'front',
    connectionSide: 'left' | 'center' | 'right' = 'center',
    teeOffsetMmInput: number = 0,
    inletLocation: 'transverse' | 'lateral' = 'transverse',
    lateralTeePosition: 'front' | 'middle' | 'rear' = 'middle',
    lateralTeeOffsetMmInput: number = 0,
    subchassisWidthInput?: number,
    subchassisLengthInput?: number,
    cargoBoxWidthM: number = 1.00,
    outletFaucetSide: 'left' | 'right' | 'both' | 'none' = 'right',
    pipePlacement: 'inside' | 'outside' = 'inside'
  ) {
    if (!enabled) return;

    const mats = MaterialLibrary.materials;
    const BASE_MAX_MM = 2200;
    const lengthMm = Math.max(400, Math.min(BASE_MAX_MM, Math.round(lengthMmInput || BASE_MAX_MM)));
    const diameterMm = Math.max(80, Math.min(350, Math.round(diameterMmInput || 200)));
    const radiusMm = +(diameterMm / 2).toFixed(1);
    const lateralLengthM = lengthMm / 1000;
    const radiusM = radiusMm / 1000;
    const radiusDm = radiusMm / 100;
    const isRear = connectionPosition === 'rear';

    const pipeMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.35,
      metalness: 0.25
    });
    const capMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.45,
      metalness: 0.20
    });
    const waterAccentMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: new THREE.Color(0x0284c7),
      emissiveIntensity: 0.45,
      roughness: 0.2,
      metalness: 0.3
    });
    const clampMat = mats.stainlessHinge || new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.25,
      metalness: 0.85
    });
    const brassMat = mats.kingboBrass || new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.3,
      metalness: 0.8
    });

    // A estrutura se expande para manter o baú em seu tamanho nominal integral + canos de PVC laterais + folgas (quando por dentro)
    // Quando por fora, a estrutura reduz ao mínimo necessário ao redor do baú
    const isOutside = pipePlacement === 'outside';
    const OUTSIDE_PIPE_GAP = 0.008;
    const defaultSubchassisW = MIN_RACK_WIDTH_M;
    const defaultSubchassisL = 1.80;
    const subchassisW = subchassisWidthInput ?? (
      cargoBoxEnabled
        ? (isOutside
            ? Math.max(defaultSubchassisW, (cargoBoxWidthM || 1.00) + 0.08 + 0.06)
            : Math.max(defaultSubchassisW, (cargoBoxWidthM || 1.00) + 4 * radiusM + 0.020))
        : defaultSubchassisW
    );
    const subchassisL = subchassisLengthInput ?? (
      cargoBoxEnabled
        ? (isOutside
            ? Math.max(defaultSubchassisL, (cargoBoxLengthM || 1.60) * 1.025 + 0.08 + 0.035)
            : Math.max(defaultSubchassisL, (cargoBoxLengthM || 1.60) * 1.025 + 2 * radiusM + 0.08 + 0.035))
        : defaultSubchassisL
    );

    const baseHalfWidth = subchassisW / 2;
    const railCenterX = baseHalfWidth - 0.02;
    const pipeOffsetX = isOutside
      ? (baseHalfWidth + OUTSIDE_PIPE_GAP + radiusM)
      : (baseHalfWidth - radiusM);
    // O cano de PVC apoia-se no plano superior das travessas do subchassi (baseY + 0.02m)
    const pipeCenterY = baseY + 0.02 + radiusM;

    const zFrontFrame = zCenter + subchassisL / 2;
    const zRearFrame = zCenter - subchassisL / 2;
    const zInnerFront = zFrontFrame - 0.04;
    const zInnerRear = zRearFrame + 0.04;

    const bendR = Math.max(0.06, radiusM * 1.35);

    // Z da tubulação transversal (frente ou trás)
    const zTransversePipe = isOutside
      ? (isRear ? (zRearFrame - OUTSIDE_PIPE_GAP - radiusM) : (zFrontFrame + OUTSIDE_PIPE_GAP + radiusM))
      : (isRear ? (zInnerRear + radiusM) : (zInnerFront - radiusM));
    // Ponto onde as laterais começam a correr ao longo do chassi
    const zPipeStart = isRear ? (zTransversePipe + bendR) : (zTransversePipe - bendR);
    const maxAvailableLateral = isRear ? (zInnerFront - zPipeStart) : (zPipeStart - zInnerRear);
    const lateralPipeLengthM = isOutside
      ? Math.max(0.20, lateralLengthM - bendR)
      : Math.max(0.20, Math.min(lateralLengthM - bendR, maxAvailableLateral));
    const zEndCaps = isRear ? (zPipeStart + lateralPipeLengthM) : (zPipeStart - lateralPipeLengthM);

    const transversePipeSpan = (pipeOffsetX - bendR) * 2;
    const transversePipeLengthM = Math.max(0.20, transversePipeSpan);

    const isLateralInlet = inletLocation === 'lateral';
    const lateralTeeSign: -1 | 1 = connectionSide === 'left' ? -1 : 1;

    // Dimensões do Tê 90° e divisões
    const teeRunLengthM = Math.min(0.24, radiusM * 2.2);
    const teeSocketDepthM = Math.max(0.035, radiusM * 0.35);
    const teeCollarRadiusM = radiusM * 1.07;
    const verticalNippleLengthM = Math.max(0.08, Math.min(0.14, +(radiusM * 1.0).toFixed(3)));
    const teeBranchHeightM = radiusM + 0.038;
    const teeHalfEffectiveM = teeRunLengthM / 2 - teeSocketDepthM;
    const minStubM = 0.04;

    // --- Se a entrada for no cano transversal ---
    const xElbowLeft = -pipeOffsetX + bendR;
    const xElbowRight = pipeOffsetX - bendR;
    const maxOffsetM = Math.max(0, (pipeOffsetX - bendR) - teeHalfEffectiveM - minStubM);

    let teeX = 0;
    if (teeOffsetMmInput !== 0) {
      teeX = Math.max(-maxOffsetM, Math.min(maxOffsetM, teeOffsetMmInput / 1000));
    } else if (connectionSide === 'left') {
      teeX = -maxOffsetM;
    } else if (connectionSide === 'right') {
      teeX = maxOffsetM;
    } else {
      teeX = 0;
    }

    const leftTransSegmentLengthM = isLateralInlet
      ? transversePipeLengthM
      : Math.max(0.04, +((teeX - teeHalfEffectiveM) - xElbowLeft).toFixed(3));
    const rightTransSegmentLengthM = isLateralInlet
      ? 0
      : Math.max(0.04, +(xElbowRight - (teeX + teeHalfEffectiveM)).toFixed(3));
    const xLeftCenter = xElbowLeft + leftTransSegmentLengthM / 2;
    const xRightCenter = xElbowRight - rightTransSegmentLengthM / 2;

    // --- Se a entrada for no cano lateral ---
    const zFrontLateral = Math.max(zPipeStart, zEndCaps);
    const zRearLateral = Math.min(zPipeStart, zEndCaps);
    const zMaxLateralTee = zFrontLateral - teeHalfEffectiveM - minStubM;
    const zMinLateralTee = zRearLateral + teeHalfEffectiveM + minStubM;

    let lateralTeeZ = (zFrontLateral + zRearLateral) / 2;
    if (lateralTeeOffsetMmInput !== 0) {
      lateralTeeZ = Math.max(zMinLateralTee, Math.min(zMaxLateralTee, ((zFrontLateral + zRearLateral) / 2) + lateralTeeOffsetMmInput / 1000));
    } else if (lateralTeePosition === 'front') {
      lateralTeeZ = zMaxLateralTee;
    } else if (lateralTeePosition === 'rear') {
      lateralTeeZ = zMinLateralTee;
    } else {
      lateralTeeZ = (zFrontLateral + zRearLateral) / 2;
    }

    const lateralSegFrontM = Math.max(0.04, +(zFrontLateral - (lateralTeeZ + teeHalfEffectiveM)).toFixed(3));
    const lateralSegRearM = Math.max(0.04, +((lateralTeeZ - teeHalfEffectiveM) - zRearLateral).toFixed(3));
    const zLateralSegFrontCenter = zFrontLateral - lateralSegFrontM / 2;
    const zLateralSegRearCenter = zRearLateral + lateralSegRearM / 2;

    const totalEffectiveLengthM = 2 * lateralLengthM + transversePipeLengthM + Math.PI * bendR;
    const singleLateralLiters = +(Math.PI * radiusDm * radiusDm * (lateralLengthM * 10)).toFixed(1);
    const frontCircuitLiters = +(Math.PI * radiusDm * radiusDm * ((transversePipeLengthM + Math.PI * bendR) * 10)).toFixed(1);
    const totalLiters = +(Math.PI * radiusDm * radiusDm * (totalEffectiveLengthM * 10)).toFixed(1);

    // Helper para construir o conjunto completo do Tê 90°, niple vertical, CAP superior e tampinha
    const capTopHeightM = Math.max(0.040, radiusM * 0.38);
    const capTopRadiusM = radiusM * 1.055;
    const yNippleBottom = pipeCenterY + teeBranchHeightM - 0.020;
    const yNippleCenter = yNippleBottom + verticalNippleLengthM / 2;
    const yCapTopCenter = yNippleBottom + verticalNippleLengthM - capTopHeightM / 2 + 0.012;
    const yCapTopSurface = yCapTopCenter + capTopHeightM / 2;

    const createTeeBocalAssembly = (axis: 'X' | 'Z', posX: number, posZ: number): THREE.Group => {
      const g = new THREE.Group();
      g.name = `TeeBocalAssembly_${axis}`;

      // A) Corpo do Tê 90°
      const teeBodyGeo = new THREE.CylinderGeometry(radiusM * 1.04, radiusM * 1.04, teeRunLengthM, 28);
      if (axis === 'X') {
        teeBodyGeo.rotateZ(Math.PI / 2);
      } else {
        teeBodyGeo.rotateX(Math.PI / 2);
      }
      const teeBodyMesh = new THREE.Mesh(teeBodyGeo, capMat);
      teeBodyMesh.position.set(posX, pipeCenterY, posZ);
      teeBodyMesh.castShadow = true;
      g.add(teeBodyMesh);

      // Bolsas de encaixe do Tê
      if (axis === 'X') {
        const teeCollarGeoX = new THREE.CylinderGeometry(teeCollarRadiusM, teeCollarRadiusM, 0.024, 24);
        teeCollarGeoX.rotateZ(Math.PI / 2);
        const collarL = new THREE.Mesh(teeCollarGeoX, capMat);
        collarL.position.set(posX - teeRunLengthM / 2 + 0.012, pipeCenterY, posZ);
        g.add(collarL);

        const collarR = new THREE.Mesh(teeCollarGeoX, capMat);
        collarR.position.set(posX + teeRunLengthM / 2 - 0.012, pipeCenterY, posZ);
        g.add(collarR);
      } else {
        const teeCollarGeoZ = new THREE.CylinderGeometry(teeCollarRadiusM, teeCollarRadiusM, 0.024, 24);
        teeCollarGeoZ.rotateX(Math.PI / 2);
        const collarF = new THREE.Mesh(teeCollarGeoZ, capMat);
        collarF.position.set(posX, pipeCenterY, posZ + teeRunLengthM / 2 - 0.012);
        g.add(collarF);

        const collarB = new THREE.Mesh(teeCollarGeoZ, capMat);
        collarB.position.set(posX, pipeCenterY, posZ - teeRunLengthM / 2 + 0.012);
        g.add(collarB);
      }

      // Derivação vertical do Tê 90° (para cima)
      const teeBranchGeo = new THREE.CylinderGeometry(radiusM * 1.04, radiusM * 1.04, teeBranchHeightM, 28);
      const teeBranchMesh = new THREE.Mesh(teeBranchGeo, capMat);
      teeBranchMesh.position.set(posX, pipeCenterY + teeBranchHeightM / 2, posZ);
      teeBranchMesh.castShadow = true;
      g.add(teeBranchMesh);

      // Bolsa vertical superior do Tê
      const teeCollarTopGeo = new THREE.CylinderGeometry(teeCollarRadiusM, teeCollarRadiusM, 0.024, 24);
      const teeCollarTop = new THREE.Mesh(teeCollarTopGeo, capMat);
      teeCollarTop.position.set(posX, pipeCenterY + teeBranchHeightM - 0.012, posZ);
      g.add(teeCollarTop);

      // Niple vertical
      const nippleGeo = new THREE.CylinderGeometry(radiusM, radiusM, verticalNippleLengthM, 28);
      const nippleMesh = new THREE.Mesh(nippleGeo, pipeMat);
      nippleMesh.position.set(posX, yNippleCenter, posZ);
      nippleMesh.castShadow = true;
      g.add(nippleMesh);

      // CAP Superior
      const capTopGeo = new THREE.CylinderGeometry(capTopRadiusM, capTopRadiusM, capTopHeightM, 28);
      const capTopMesh = new THREE.Mesh(capTopGeo, capMat);
      capTopMesh.position.set(posX, yCapTopCenter, posZ);
      capTopMesh.castShadow = true;
      g.add(capTopMesh);

      // Anel reforçado da bolsa do CAP superior
      const capTopRingGeo = new THREE.CylinderGeometry(capTopRadiusM * 1.03, capTopRadiusM * 1.03, 0.014, 28);
      const capTopRingMesh = new THREE.Mesh(capTopRingGeo, capMat);
      capTopRingMesh.position.set(posX, yCapTopCenter - capTopHeightM / 2 + 0.007, posZ);
      g.add(capTopRingMesh);

      // Flange da tampinha
      const fillerFlangeRadius = Math.min(0.038, radiusM * 0.40);
      const fillerFlangeH = 0.014;
      const fillerFlangeGeo = new THREE.CylinderGeometry(fillerFlangeRadius, fillerFlangeRadius * 1.05, fillerFlangeH, 20);
      const fillerFlangeMesh = new THREE.Mesh(fillerFlangeGeo, capMat);
      fillerFlangeMesh.position.set(posX, yCapTopSurface + fillerFlangeH / 2, posZ);
      g.add(fillerFlangeMesh);

      // Tampinha rosqueável
      const fillerCapRadius = Math.min(0.044, radiusM * 0.46);
      const fillerCapH = 0.016;
      const fillerCapGeo = new THREE.CylinderGeometry(fillerCapRadius, fillerCapRadius, fillerCapH, 20);
      const fillerCap = new THREE.Mesh(fillerCapGeo, waterAccentMat);
      fillerCap.position.set(posX, yCapTopSurface + fillerFlangeH + fillerCapH / 2, posZ);
      fillerCap.castShadow = true;
      g.add(fillerCap);

      // Aletas de aperto
      const fillerTabGeo = new THREE.BoxGeometry(fillerCapRadius * 1.8, 0.008, 0.016);
      const fillerTabMesh = new THREE.Mesh(fillerTabGeo, waterAccentMat);
      fillerTabMesh.position.set(posX, yCapTopSurface + fillerFlangeH + fillerCapH + 0.004, posZ);
      g.add(fillerTabMesh);

      // Válvula de respiro
      const breatherMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.022, 12), brassMat);
      if (axis === 'X') {
        const breatherOffsetDir = posX >= 0 ? -1 : 1;
        breatherMesh.position.set(posX + breatherOffsetDir * radiusM * 0.55, yCapTopSurface + 0.011, posZ);
      } else {
        breatherMesh.position.set(posX, yCapTopSurface + 0.011, posZ - radiusM * 0.55);
      }
      g.add(breatherMesh);

      return g;
    };

    const waterTankMasterGroup = new THREE.Group();
    waterTankMasterGroup.name = "WaterTank_UShape_Assembly";

    // 1. Canos Laterais
    const sides: Array<{ sign: -1 | 1; sideName: string }> = [
      { sign: -1, sideName: 'Lado Esquerdo (Motorista)' },
      { sign: 1, sideName: 'Lado Direito (Passageiro)' }
    ];

    sides.forEach(({ sign }) => {
      const lateralPipeGroup = new THREE.Group();
      lateralPipeGroup.name = `WaterTankLateral_${sign < 0 ? 'Left' : 'Right'}`;

      const zLateralCenter = isRear
        ? (zPipeStart + lateralPipeLengthM / 2)
        : (zPipeStart - lateralPipeLengthM / 2);

      const hasLateralTee = isLateralInlet && sign === lateralTeeSign;

      if (hasLateralTee) {
        // Cano lateral dividido pelo Tê 90° em 2 segmentos (dianteiro e traseiro)
        const frontSegGeo = new THREE.CylinderGeometry(radiusM, radiusM, lateralSegFrontM, 28);
        frontSegGeo.rotateX(Math.PI / 2);
        const frontSegMesh = new THREE.Mesh(frontSegGeo, pipeMat);
        frontSegMesh.position.set(sign * pipeOffsetX, pipeCenterY, zLateralSegFrontCenter);
        frontSegMesh.castShadow = true;
        frontSegMesh.receiveShadow = true;
        lateralPipeGroup.add(frontSegMesh);

        const rearSegGeo = new THREE.CylinderGeometry(radiusM, radiusM, lateralSegRearM, 28);
        rearSegGeo.rotateX(Math.PI / 2);
        const rearSegMesh = new THREE.Mesh(rearSegGeo, pipeMat);
        rearSegMesh.position.set(sign * pipeOffsetX, pipeCenterY, zLateralSegRearCenter);
        rearSegMesh.castShadow = true;
        rearSegMesh.receiveShadow = true;
        lateralPipeGroup.add(rearSegMesh);

        // Monta o conjunto do Tê 90° + bocal vertical + tampinha orientado ao longo de Z
        const lateralTeeAssembly = createTeeBocalAssembly('Z', sign * pipeOffsetX, lateralTeeZ);
        lateralPipeGroup.add(lateralTeeAssembly);

        // Abraçadeiras segurando cada um dos dois segmentos úteis
        [zLateralSegFrontCenter, zLateralSegRearCenter].forEach((bz) => {
          const strapGeo = new THREE.CylinderGeometry(radiusM * 1.03, radiusM * 1.03, 0.022, 24);
          strapGeo.rotateX(Math.PI / 2);
          const strapMesh = new THREE.Mesh(strapGeo, clampMat);
          strapMesh.position.set(sign * pipeOffsetX, pipeCenterY, bz);
          lateralPipeGroup.add(strapMesh);

          const armLen = Math.max(0.025, Math.abs(railCenterX - pipeOffsetX) + 0.02);
          const armGeo = new THREE.BoxGeometry(armLen, 0.032, 0.026);
          const armMesh = new THREE.Mesh(armGeo, clampMat);
          const armCenterX = (pipeOffsetX + railCenterX) / 2;
          armMesh.position.set(sign * armCenterX, pipeCenterY - 0.015, bz);
          lateralPipeGroup.add(armMesh);
        });
      } else {
        // Cano lateral contínuo normal
        const bodyGeo = new THREE.CylinderGeometry(radiusM, radiusM, lateralPipeLengthM, 28);
        bodyGeo.rotateX(Math.PI / 2);
        const bodyMesh = new THREE.Mesh(bodyGeo, pipeMat);
        bodyMesh.position.set(sign * pipeOffsetX, pipeCenterY, zLateralCenter);
        bodyMesh.castShadow = true;
        bodyMesh.receiveShadow = true;
        lateralPipeGroup.add(bodyMesh);

        // Abraçadeiras nas laterais contínuas
        const bracketCount = lateralPipeLengthM >= 1.4 ? 3 : 2;
        for (let i = 0; i < bracketCount; i++) {
          const frac = bracketCount === 2 ? (i === 0 ? 0.22 : 0.78) : (0.15 + i * 0.35);
          const bz = isRear
            ? (zPipeStart + lateralPipeLengthM * frac)
            : (zPipeStart - lateralPipeLengthM * frac);

          const strapGeo = new THREE.CylinderGeometry(radiusM * 1.03, radiusM * 1.03, 0.022, 24);
          strapGeo.rotateX(Math.PI / 2);
          const strapMesh = new THREE.Mesh(strapGeo, clampMat);
          strapMesh.position.set(sign * pipeOffsetX, pipeCenterY, bz);
          lateralPipeGroup.add(strapMesh);

          const armLen = Math.max(0.025, Math.abs(railCenterX - pipeOffsetX) + 0.02);
          const armGeo = new THREE.BoxGeometry(armLen, 0.032, 0.026);
          const armMesh = new THREE.Mesh(armGeo, clampMat);
          const armCenterX = (pipeOffsetX + railCenterX) / 2;
          armMesh.position.set(sign * armCenterX, pipeCenterY - 0.015, bz);
          lateralPipeGroup.add(armMesh);
        }
      }

      // CAP de fechamento na ponta da lateral
      const capLen = 0.045;
      const capRadius = radiusM * 1.05;
      const domeH = Math.max(0.020, radiusM * 0.26);

      const capBodyGeo = new THREE.CylinderGeometry(capRadius, capRadius, capLen, 28);
      capBodyGeo.rotateX(Math.PI / 2);
      const endCap = new THREE.Mesh(capBodyGeo, capMat);
      const zCapCenter = isRear ? (zEndCaps + capLen / 2 - 0.005) : (zEndCaps - capLen / 2 + 0.005);
      endCap.position.set(sign * pipeOffsetX, pipeCenterY, zCapCenter);
      endCap.castShadow = true;
      lateralPipeGroup.add(endCap);

      // Domo abaulado do CAP
      const domePts: THREE.Vector2[] = [];
      const domeSegs = 10;
      for (let di = 0; di <= domeSegs; di++) {
        const dFrac = di / domeSegs;
        const dAng = dFrac * (Math.PI / 2);
        const zDomeSign = isRear ? 1 : -1;
        domePts.push(new THREE.Vector2(capRadius * Math.cos(dAng), zDomeSign * domeH * Math.sin(dAng)));
      }
      const domeGeo = new THREE.LatheGeometry(domePts, 28);
      domeGeo.rotateX(Math.PI / 2);
      const capDome = new THREE.Mesh(domeGeo, capMat);
      const zDomeCenter = isRear ? (zEndCaps + capLen - 0.005) : (zEndCaps - capLen + 0.005);
      capDome.position.set(sign * pipeOffsetX, pipeCenterY, zDomeCenter);
      capDome.castShadow = true;
      lateralPipeGroup.add(capDome);

      // Torneira de saída de água 1/2" instalada diretamente na face externa do CAP de extremidade
      const sideKey: 'left' | 'right' = sign < 0 ? 'left' : 'right';
      const hasFaucetOnThisCap =
        outletFaucetSide === 'both' || outletFaucetSide === sideKey;

      if (hasFaucetOnThisCap) {
        const zOutSign: 1 | -1 = isRear ? 1 : -1;
        const faucetX = sign * pipeOffsetX;
        // Posicionada na metade inferior do CAP para drenar a água por gravidade
        const faucetY = pipeCenterY - radiusM * 0.34;
        // Face externa do domo do CAP na altura faucetY (perfil elipsoidal suave do domo)
        const yNorm = Math.min(0.85, Math.abs(faucetY - pipeCenterY) / capRadius);
        const domeProtrusionAtY = domeH * Math.sqrt(Math.max(0.1, 1 - yNorm * yNorm));
        const zCapFace = zDomeCenter + zOutSign * domeProtrusionAtY;

        const faucetGroup = new THREE.Group();
        faucetGroup.name = `WaterTankCapFaucet_${sideKey === 'left' ? 'Left' : 'Right'}`;
        faucetGroup.position.set(faucetX, faucetY, zCapFace);

        const rubberSealMat = new THREE.MeshStandardMaterial({
          color: 0x111827,
          roughness: 0.9,
          metalness: 0.05
        });
        const faucetMeta = {
          isHardware: true,
          isWaterTankFaucet: true,
          faucetSide: sideKey,
          partLabel: `Torneira de Saída d'Água 1/2" no CAP ${isRear ? 'Dianteiro' : 'Traseiro'} (${sideKey === 'left' ? 'Esquerdo / Motorista' : 'Direito / Passageiro'})`,
          category: '🚰 Hidráulica & Saída d\'Água'
        };

        // 1. Anel de vedação EPDM + Flange/Contra-porca sextavada colada ao CAP
        const gasketGeo = new THREE.CylinderGeometry(0.022, 0.023, 0.006, 20);
        gasketGeo.rotateX(Math.PI / 2);
        const gasketMesh = new THREE.Mesh(gasketGeo, rubberSealMat);
        gasketMesh.position.set(0, 0, zOutSign * 0.002);
        faucetGroup.add(gasketMesh);

        const hexNutGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.012, 6);
        hexNutGeo.rotateX(Math.PI / 2);
        const hexNutMesh = new THREE.Mesh(hexNutGeo, brassMat);
        hexNutMesh.position.set(0, 0, zOutSign * 0.010);
        hexNutMesh.castShadow = true;
        faucetGroup.add(hexNutMesh);

        // 2. Corpo horizontal da torneira (niple 1/2" + câmara de esfera)
        const bodyLen = 0.056;
        const bodyGeo = new THREE.CylinderGeometry(0.0105, 0.0105, bodyLen, 16);
        bodyGeo.rotateX(Math.PI / 2);
        const bodyMesh = new THREE.Mesh(bodyGeo, clampMat);
        bodyMesh.position.set(0, 0, zOutSign * (0.014 + bodyLen / 2));
        bodyMesh.castShadow = true;
        faucetGroup.add(bodyMesh);

        // Câmara esférica do registro 1/4 de volta (latão)
        const ballHousingZ = zOutSign * 0.044;
        const ballHousing = new THREE.Mesh(new THREE.SphereGeometry(0.0155, 16, 14), brassMat);
        ballHousing.position.set(0, 0, ballHousingZ);
        ballHousing.castShadow = true;
        faucetGroup.add(ballHousing);

        // Haste superior + porca + alavanca azul de 1/4 de volta
        const stemMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0065, 0.020, 12), brassMat);
        stemMesh.position.set(0, 0.019, ballHousingZ);
        faucetGroup.add(stemMesh);

        const leverPivot = new THREE.Group();
        leverPivot.position.set(0, 0.028, ballHousingZ);
        const leverArm = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.007, 0.052), waterAccentMat);
        leverArm.position.set(0, 0.003, zOutSign * 0.018);
        leverArm.castShadow = true;
        leverPivot.add(leverArm);

        const leverCap = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.006, 12), clampMat);
        leverCap.position.set(0, 0.005, 0);
        leverPivot.add(leverCap);
        faucetGroup.add(leverPivot);

        // 3. Curva 90° + Bico voltado para baixo (-Y) com engate rápido de mangueira
        const spoutElbowZ = zOutSign * 0.070;
        const spoutElbow = new THREE.Mesh(new THREE.SphereGeometry(0.0115, 14, 12), clampMat);
        spoutElbow.position.set(0, 0, spoutElbowZ);
        faucetGroup.add(spoutElbow);

        const spoutDropLen = 0.038;
        const spoutDrop = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.008, spoutDropLen, 16), clampMat);
        spoutDrop.position.set(0, -spoutDropLen / 2, spoutElbowZ);
        spoutDrop.castShadow = true;
        faucetGroup.add(spoutDrop);

        // Bico serrilhado / engate rápido de mangueira em latão na ponta inferior
        const nozzleTipLen = 0.016;
        const nozzleTip = new THREE.Mesh(new THREE.CylinderGeometry(0.0092, 0.0072, nozzleTipLen, 14), brassMat);
        nozzleTip.position.set(0, -spoutDropLen - nozzleTipLen / 2 + 0.002, spoutElbowZ);
        faucetGroup.add(nozzleTip);

        faucetGroup.userData = faucetMeta;
        faucetGroup.traverse((child) => {
          child.userData = { ...(child.userData || {}), ...faucetMeta };
        });

        lateralPipeGroup.add(faucetGroup);
      }

      waterTankMasterGroup.add(lateralPipeGroup);
    });

    // 2. Joelhos de 90°
    if (!isRear) {
      // Conexão na dianteira: joelho curva de zTransversePipe para trás (-Z)
      const leftElbowCurve = new QuarterArcCurve(
        -pipeOffsetX + bendR,
        zTransversePipe - bendR,
        bendR,
        Math.PI / 2,
        Math.PI
      );
      const leftElbowGeo = new THREE.TubeGeometry(leftElbowCurve, 16, radiusM, 24, false);
      const leftElbowMesh = new THREE.Mesh(leftElbowGeo, pipeMat);
      leftElbowMesh.position.y = pipeCenterY;
      leftElbowMesh.castShadow = true;
      leftElbowMesh.receiveShadow = true;
      waterTankMasterGroup.add(leftElbowMesh);

      const rightElbowCurve = new QuarterArcCurve(
        pipeOffsetX - bendR,
        zTransversePipe - bendR,
        bendR,
        Math.PI / 2,
        0
      );
      const rightElbowGeo = new THREE.TubeGeometry(rightElbowCurve, 16, radiusM, 24, false);
      const rightElbowMesh = new THREE.Mesh(rightElbowGeo, pipeMat);
      rightElbowMesh.position.y = pipeCenterY;
      rightElbowMesh.castShadow = true;
      rightElbowMesh.receiveShadow = true;
      waterTankMasterGroup.add(rightElbowMesh);
    } else {
      // Conexão na traseira: joelho curva de zTransversePipe para frente (+Z)
      const leftElbowCurve = new QuarterArcCurve(
        -pipeOffsetX + bendR,
        zTransversePipe + bendR,
        bendR,
        -Math.PI / 2,
        -Math.PI
      );
      const leftElbowGeo = new THREE.TubeGeometry(leftElbowCurve, 16, radiusM, 24, false);
      const leftElbowMesh = new THREE.Mesh(leftElbowGeo, pipeMat);
      leftElbowMesh.position.y = pipeCenterY;
      leftElbowMesh.castShadow = true;
      leftElbowMesh.receiveShadow = true;
      waterTankMasterGroup.add(leftElbowMesh);

      const rightElbowCurve = new QuarterArcCurve(
        pipeOffsetX - bendR,
        zTransversePipe + bendR,
        bendR,
        -Math.PI / 2,
        0
      );
      const rightElbowGeo = new THREE.TubeGeometry(rightElbowCurve, 16, radiusM, 24, false);
      const rightElbowMesh = new THREE.Mesh(rightElbowGeo, pipeMat);
      rightElbowMesh.position.y = pipeCenterY;
      rightElbowMesh.castShadow = true;
      rightElbowMesh.receiveShadow = true;
      waterTankMasterGroup.add(rightElbowMesh);
    }

    // Bolsas de encaixe dos joelhos
    const socketRingGeoZ = new THREE.CylinderGeometry(radiusM * 1.055, radiusM * 1.055, 0.032, 24);
    socketRingGeoZ.rotateX(Math.PI / 2);
    const socketRingGeoX = new THREE.CylinderGeometry(radiusM * 1.055, radiusM * 1.055, 0.032, 24);
    socketRingGeoX.rotateZ(Math.PI / 2);

    [-pipeOffsetX, pipeOffsetX].forEach((xPos) => {
      const ringZ = new THREE.Mesh(socketRingGeoZ, capMat);
      ringZ.position.set(xPos, pipeCenterY, zPipeStart);
      waterTankMasterGroup.add(ringZ);
    });

    [-pipeOffsetX + bendR, pipeOffsetX - bendR].forEach((xPos) => {
      const ringX = new THREE.Mesh(socketRingGeoX, capMat);
      ringX.position.set(xPos, pipeCenterY, zTransversePipe);
      waterTankMasterGroup.add(ringX);
    });

    // 3. Conexão Transversal
    const transverseGroup = new THREE.Group();
    transverseGroup.name = `WaterTankTransverseAssembly_${isRear ? 'Rear' : 'Front'}`;

    if (isLateralInlet) {
      // Quando a entrada está no cano lateral, a tubulação transversal é um cano contínuo sem divisões
      const fullTransGeo = new THREE.CylinderGeometry(radiusM, radiusM, transversePipeLengthM, 28);
      fullTransGeo.rotateZ(Math.PI / 2);
      const fullTransMesh = new THREE.Mesh(fullTransGeo, pipeMat);
      fullTransMesh.position.set(0, pipeCenterY, zTransversePipe);
      fullTransMesh.castShadow = true;
      fullTransMesh.receiveShadow = true;
      transverseGroup.add(fullTransMesh);

      // Abraçadeiras simétricas do cano transversal contínuo
      [-0.25, 0.25].forEach((fx) => {
        const transStrap = new THREE.Mesh(socketRingGeoX.clone(), clampMat);
        transStrap.position.set(fx, pipeCenterY, zTransversePipe);
        transverseGroup.add(transStrap);

        const transArmLen = radiusM + 0.02 + (isOutside ? OUTSIDE_PIPE_GAP : 0);
        const transArmGeo = new THREE.BoxGeometry(0.032, 0.032, transArmLen);
        const transArm = new THREE.Mesh(transArmGeo, clampMat);
        const armZDir = isOutside ? (isRear ? 1 : -1) : (isRear ? -1 : 1);
        const armZOffset = armZDir * (transArmLen / 2);
        transArm.position.set(fx, pipeCenterY - 0.015, zTransversePipe + armZOffset);
        transverseGroup.add(transArm);
      });
    } else {
      // Quando a entrada está no cano transversal: Tê 90° + canos esquerdo e direito
      const transTeeAssembly = createTeeBocalAssembly('X', teeX, zTransversePipe);
      transverseGroup.add(transTeeAssembly);

      // Cano Transversal Esquerdo
      const leftTransGeo = new THREE.CylinderGeometry(radiusM, radiusM, leftTransSegmentLengthM, 28);
      leftTransGeo.rotateZ(Math.PI / 2);
      const leftTransMesh = new THREE.Mesh(leftTransGeo, pipeMat);
      leftTransMesh.position.set(xLeftCenter, pipeCenterY, zTransversePipe);
      leftTransMesh.castShadow = true;
      leftTransMesh.receiveShadow = true;
      transverseGroup.add(leftTransMesh);

      // Cano Transversal Direito
      const rightTransGeo = new THREE.CylinderGeometry(radiusM, radiusM, rightTransSegmentLengthM, 28);
      rightTransGeo.rotateZ(Math.PI / 2);
      const rightTransMesh = new THREE.Mesh(rightTransGeo, pipeMat);
      rightTransMesh.position.set(xRightCenter, pipeCenterY, zTransversePipe);
      rightTransMesh.castShadow = true;
      rightTransMesh.receiveShadow = true;
      transverseGroup.add(rightTransMesh);

      // Abraçadeiras nos centros dos segmentos transversais úteis
      [xLeftCenter, xRightCenter].forEach((fx) => {
        const transStrap = new THREE.Mesh(socketRingGeoX.clone(), clampMat);
        transStrap.position.set(fx, pipeCenterY, zTransversePipe);
        transverseGroup.add(transStrap);

        const transArmLen = radiusM + 0.02 + (isOutside ? OUTSIDE_PIPE_GAP : 0);
        const transArmGeo = new THREE.BoxGeometry(0.032, 0.032, transArmLen);
        const transArm = new THREE.Mesh(transArmGeo, clampMat);
        const armZDir = isOutside ? (isRear ? 1 : -1) : (isRear ? -1 : 1);
        const armZOffset = armZDir * (transArmLen / 2);
        transArm.position.set(fx, pipeCenterY - 0.015, zTransversePipe + armZOffset);
        transverseGroup.add(transArm);
      });
    }

    waterTankMasterGroup.add(transverseGroup);

    // 4. Metadados para clique e inspeção técnica
    const posDesc = isRear ? 'Traseira (acima do porta-malas)' : 'Dianteira (frente do rack)';
    const sideDesc = isLateralInlet
      ? `Cano Lateral ${lateralTeeSign < 0 ? 'Esquerdo (Motorista)' : 'Direito (Passageiro)'} (${lateralTeePosition === 'front' ? 'Dianteira' : lateralTeePosition === 'rear' ? 'Traseira' : 'Meio'})`
      : ((Math.abs(teeX) < 0.02 && connectionSide === 'center')
          ? 'Centro'
          : (teeX < 0 ? 'Lado Esquerdo (Motorista)' : 'Lado Direito (Passageiro)'));

    const waterUserData = {
      isElectrical: true,
      isElectricalRoot: true,
      electricalType: 'water' as const,
      name: `Caixa d'Água em U (Conexão ${posDesc} · Tê 90° ${sideDesc} + CAP + Tampinha · Ø${diameterMm}mm)`,
      category: `Reservatório Hidráulico Contínuo em U ao Redor do Baú (Ø${diameterMm}mm)`,
      voltage: `Raio: ${radiusMm} mm (Ø${diameterMm} mm) • Extensão Total: ${totalEffectiveLengthM.toFixed(2)} m`,
      capacity: `${totalLiters} Litros Total (${singleLateralLiters}L lateral esq. + ${singleLateralLiters}L lateral dir. + ${frontCircuitLiters}L circuito transversal)`,
      current: isLateralInlet
        ? `Estrutura: 1× Transversal (${(transversePipeLengthM * 1000).toFixed(0)}mm) + 1× Lateral Oposta (${(lateralPipeLengthM * 1000).toFixed(0)}mm) + Lateral Div. (${(lateralSegFrontM * 1000).toFixed(0)}mm + ${(lateralSegRearM * 1000).toFixed(0)}mm) + Niple (${(verticalNippleLengthM * 1000).toFixed(0)}mm) + Tê 90°`
        : `Estrutura: 2× Laterais (${(lateralPipeLengthM * 1000).toFixed(0)}mm) + Transv. Esq. (${(leftTransSegmentLengthM * 1000).toFixed(0)}mm) + Transv. Dir. (${(rightTransSegmentLengthM * 1000).toFixed(0)}mm) + Niple (${(verticalNippleLengthM * 1000).toFixed(0)}mm) + Tê 90°`,
      power: `Peso da Água: +${totalLiters} kg cheio`,
      material: `Tubos PVC Série R Ø${diameterMm}mm + 1× Tê 90° + 2× Joelhos 90° + 3× CAPs + 10× Anéis de Borracha (Junta Elástica, sem cola) + Tampinha + Registros Latão 1/2"`,
      purpose: isOutside
        ? `Reserva de água contínua em U instalada POR FORA da estrutura (reduzida ao mínimo ao redor do baú), com entrada de água no ${sideDesc}`
        : `Reserva de água contínua em U instalada no quadro interno, com entrada de água no ${sideDesc}`,
      efficiency: isOutside
        ? `Instalada por fora da estrutura de ferro (${(subchassisW * 1000).toFixed(0)}mm × ${(subchassisL * 1000).toFixed(0)}mm)`
        : '100% embutido dentro da largura da estrutura de ferro',
      features: [
        `Estrutura contínua em U dentro do ferro (${totalLiters} L)`,
        `Conexão e travessa U posicionadas na ${posDesc}`,
        `Entrada de água (cano T) posicionada no ${sideDesc}`,
        `1× Tê PVC 90° Ø${diameterMm}mm para bocal de inspeção e enchimento`,
        `1× Niple vertical de ${(verticalNippleLengthM * 1000).toFixed(0)}mm entre o Tê e o CAP superior`,
        `1× CAP Ø${diameterMm}mm com Tampinha rosqueável no topo para abastecimento e inspeção`,
        '2× Registros de latão na traseira para saída de água e ducha',
        'Nível equalizado por gravidade e vedação estanque hermética'
      ]
    };

    waterTankMasterGroup.userData = waterUserData;
    waterTankMasterGroup.traverse((c) => {
      if ((c as any).isMesh) {
        c.userData = { ...waterUserData, isElectricalRoot: false, electricalRoot: waterTankMasterGroup };
      }
    });

    targetGroup.add(waterTankMasterGroup);

    // 5. Etiqueta 3D
    if (typeof document !== 'undefined') {
      const posShortLabel = isRear ? 'TRASEIRA' : 'DIANTEIRA';
      const sideShortLabel = isLateralInlet
        ? `LATERAL ${lateralTeeSign < 0 ? 'ESQUERDA / MOTORISTA' : 'DIREITA / PASSAGEIRO'}`
        : ((Math.abs(teeX) < 0.02 && connectionSide === 'center')
            ? 'CENTRO'
            : (teeX < 0 ? 'ESQUERDA / MOTORISTA' : 'DIREITA / PASSAGEIRO'));

      const waterLabel = TextureGenerator.createDimensionSprite(
        `💧 CAIXA D'ÁGUA EM U (${posShortLabel} · ${sideShortLabel}): R=${radiusMm}mm / Ø${diameterMm}mm (${totalLiters} L)`,
        `Tê 90° + Bocal • ${isLateralInlet ? `Lateral Div. ${(lateralSegFrontM * 1000).toFixed(0)}mm / ${(lateralSegRearM * 1000).toFixed(0)}mm` : `Transv. ${(leftTransSegmentLengthM * 1000).toFixed(0)}mm / ${(rightTransSegmentLengthM * 1000).toFixed(0)}mm`}`,
        'rgba(8, 47, 73, 0.94)',
        '#38bdf8'
      );

      if (isLateralInlet) {
        waterLabel.position.set(lateralTeeSign * pipeOffsetX, yCapTopSurface + 0.16, lateralTeeZ);
      } else {
        waterLabel.position.set(teeX, yCapTopSurface + 0.16, zTransversePipe);
      }

      if (labelsGroup) {
        labelsGroup.add(waterLabel);
      } else {
        targetGroup.add(waterLabel);
      }
    }
  }
}
