import React from 'react';
import {
  AwningConfig,
  CargoBoxConfig,
  CargoBoxPreset,
  LevelConfig,
  SlideRailType,
  SolarPanelPreset,
  SteelProfileUnit,
  WaterTankConfig,
  getProfileDimM
} from '../../types';
import { SolarTrayBuilder } from '../../three/SolarTrayBuilder';
import { MIN_RACK_WIDTH_MM } from '../../three/solar/SolarDefaults';

export interface RackTechnicalSheetProps {
  themeMode: 'blueprint' | 'white';
  drawerOpen: boolean;
  rackWidthMm: number;
  rackLengthMm: number;
  totalHeightMm: number;
  activePanelPreset: SolarPanelPreset;
  stackLevels: number;
  level1: LevelConfig;
  level2: LevelConfig;
  level3: LevelConfig;
  cargoBox: CargoBoxConfig;
  activeCargoBoxPreset?: CargoBoxPreset;
  waterTank: WaterTankConfig;
  awning: AwningConfig;
  slideRailType: SlideRailType;
  materialName: string;
  steelProfileUnit: SteelProfileUnit;
  panelSpacingMm: number;
  panelFrameGapMm: number;
  rackWeightTotalKg: number;
  totalSolarWatts: number;
}

interface Box3D {
  x: number; // center X (mm)
  y: number; // center Y (mm)
  z: number; // center Z (mm)
  w: number; // width X (mm)
  h: number; // height Y (mm)
  d: number; // depth Z (mm)
  kind: 'clamp' | 'base' | 'pillar' | 'rail' | 'tray' | 'panel' | 'cargobox' | 'water' | 'awning' | 'ghost';
  level?: number;
  label?: string;
}

interface TrayPlan {
  levelNum: number;
  label: string;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  cols: number;
  rows: number;
  panelW: number;
  panelL: number;
  panelsCount: number;
  slideAxis: 'x' | 'z' | 'none';
  slideSign: number;
  travelMm: number;
}

export const RackTechnicalSheet: React.FC<RackTechnicalSheetProps> = ({
  themeMode,
  drawerOpen,
  rackWidthMm,
  rackLengthMm,
  totalHeightMm,
  activePanelPreset,
  stackLevels,
  level1,
  level2,
  level3,
  cargoBox,
  activeCargoBoxPreset,
  waterTank,
  awning,
  slideRailType,
  materialName,
  steelProfileUnit,
  panelSpacingMm,
  panelFrameGapMm,
  rackWeightTotalKg,
  totalSolarWatts,
}) => {
  const isWhite = themeMode === 'white';
  const paperBg = isWhite ? '#ffffff' : '#0b1329';
  const mainStroke = isWhite ? '#0f172a' : '#f8fafc';
  const dimColor = isWhite ? '#0284c7' : '#38bdf8';
  const centerLineColor = isWhite ? '#dc2626' : '#f87171';
  const textColor = isWhite ? '#0f172a' : '#f8fafc';
  const slideAccentColor = isWhite ? '#ea580c' : '#fb923c';
  const slideFillColor = isWhite ? '#fed7aa' : '#7c2d12';
  const level2Accent = isWhite ? '#0284c7' : '#38bdf8';
  const level2Fill = isWhite ? '#e0f2fe' : '#0c4a6e';
  const level3Accent = isWhite ? '#059669' : '#34d399';
  const level3Fill = isWhite ? '#d1fae5' : '#064e3b';
  const cargoColor = isWhite ? '#475569' : '#94a3b8';
  const cargoFill = isWhite ? '#e2e8f0' : '#1e293b';
  const waterColor = isWhite ? '#0891b2' : '#22d3ee';
  const awningColor = isWhite ? '#d97706' : '#fbbf24';

  const p40 = Math.round(getProfileDimM(40, steelProfileUnit) * 1000);
  const p30 = Math.round(getProfileDimM(30, steelProfileUnit) * 1000);
  const clampH = 60;
  const calhaSpanMm = 1100; // Longarinas da Doblò em ±550mm

  const spacingM = (panelSpacingMm ?? 1.0) / 1000;
  const frameGapM = (panelFrameGapMm ?? 1.0) / 1000;
  const panelSpecs = {
    width: activePanelPreset?.width || 0.676,
    length: activePanelPreset?.length || 1.27,
    thickness: activePanelPreset?.thickness || 0.003,
    hasAluminumFrame: Boolean(activePanelPreset?.hasAluminumFrame)
  };
  const panelThickMm = Math.max(4, Math.round(panelSpecs.thickness * 1000));
  const panelWatts = activePanelPreset?.powerWatts || 155;
  const panelModel = activePanelPreset?.model || activePanelPreset?.name || 'Painel Solar';

  // --- Construção Paramétrica Fiel ao 3D (em mm, origem X=0, Z=0, Y=0 na base das presilhas) ---
  const boxes: Box3D[] = [];
  const trays: TrayPlan[] = [];

  // 1. Presilhas U-Clamp nas longarinas da Doblò (±550mm)
  const railMinLocalZ = -1810 + 1200 - 400; // -1010 relativo ao RACK_OFFSET_Z
  const railMaxLocalZ = -340 + 1200 - 400;  // +460 relativo ao RACK_OFFSET_Z
  const zFrontEdge = rackLengthMm / 2 - p40 / 2;
  const zRearEdge = -rackLengthMm / 2 + p40 / 2;
  const zClampFront = !cargoBox.enabled
    ? Math.round(Math.max(zRearEdge, Math.min(zFrontEdge, railMaxLocalZ)))
    : Math.round(zFrontEdge - 150);
  const zClampRear = !cargoBox.enabled
    ? Math.round(Math.min(zFrontEdge, Math.max(zRearEdge, railMinLocalZ)))
    : Math.round(zRearEdge + 150);
  const sapataSpanLongMm = Math.abs(zClampFront - zClampRear);

  [
    [-550, zClampFront],
    [550, zClampFront],
    [-550, zClampRear],
    [550, zClampRear]
  ].forEach(([cx, cz]) => {
    boxes.push({ x: cx, y: clampH / 2, z: cz, w: 60, h: clampH, d: 60, kind: 'clamp' });
  });

  // 2. Baú de Teto / Subchassi + Tubo de Água (se habilitados)
  let baseRackCenterY = clampH + p40 / 2;
  if (cargoBox.enabled) {
    const subCY = clampH + p40 / 2;
    // Subchassi 40x40
    boxes.push({ x: -rackWidthMm / 2 + p40 / 2, y: subCY, z: 0, w: p40, h: p40, d: rackLengthMm, kind: 'base' });
    boxes.push({ x: rackWidthMm / 2 - p40 / 2, y: subCY, z: 0, w: p40, h: p40, d: rackLengthMm, kind: 'base' });
    boxes.push({ x: 0, y: subCY, z: zFrontEdge, w: rackWidthMm - p40 * 2, h: p40, d: p40, kind: 'base' });
    boxes.push({ x: 0, y: subCY, z: zRearEdge, w: rackWidthMm - p40 * 2, h: p40, d: p40, kind: 'base' });

    const boxWMm = cargoBox.width || activeCargoBoxPreset?.width || 1000;
    const boxLMm = cargoBox.length || activeCargoBoxPreset?.length || 1600;
    const boxHMm = cargoBox.height || 330;
    const isTelescopic = cargoBox.isTelescopic !== false;
    const maxLift = isTelescopic ? Math.max(60, boxHMm - 100) : 0;
    const liftMm = isTelescopic ? Math.min(maxLift, Math.max(0, cargoBox.verticalLiftMm || 0)) : 0;
    const boxCenterY = clampH + p40 + boxHMm / 2;
    boxes.push({ x: 0, y: boxCenterY, z: 0, w: boxWMm, h: boxHMm, d: boxLMm, kind: 'cargobox', label: 'Baú de Teto' });

    baseRackCenterY = clampH + p40 + boxHMm + 5 + liftMm + p40 / 2;
  }

  // Tubo PVC d'água em U (se habilitado)
  if (waterTank.enabled) {
    const diam = Math.max(80, Math.min(350, Math.round(waterTank.diameterMm || 200)));
    const pipeLen = Math.min(rackLengthMm, waterTank.lengthMm || 1500);
    const isOutside = waterTank.pipePlacement === 'outside';
    const pipeX = isOutside ? (rackWidthMm / 2 + diam / 2 + 10) : (rackWidthMm / 2 - p40 - diam / 2 - 10);
    const pipeY = cargoBox.enabled ? (clampH + p40 + diam / 2) : (baseRackCenterY - p40 / 2 - diam / 2);
    boxes.push({ x: -pipeX, y: pipeY, z: 0, w: diam, h: diam, d: pipeLen, kind: 'water' });
    boxes.push({ x: pipeX, y: pipeY, z: 0, w: diam, h: diam, d: pipeLen, kind: 'water' });
    const connZ = (waterTank.connectionPosition === 'rear') ? (-pipeLen / 2 + diam / 2) : (pipeLen / 2 - diam / 2);
    boxes.push({ x: 0, y: pipeY, z: connZ, w: Math.max(200, pipeX * 2 - diam), h: diam, d: diam, kind: 'water' });
  }

  // 3. Rack Base 40x40
  boxes.push({ x: -rackWidthMm / 2 + p40 / 2, y: baseRackCenterY, z: 0, w: p40, h: p40, d: rackLengthMm, kind: 'base' });
  boxes.push({ x: rackWidthMm / 2 - p40 / 2, y: baseRackCenterY, z: 0, w: p40, h: p40, d: rackLengthMm, kind: 'base' });
  boxes.push({ x: 0, y: baseRackCenterY, z: zFrontEdge, w: rackWidthMm - p40 * 2, h: p40, d: p40, kind: 'base' });
  boxes.push({ x: 0, y: baseRackCenterY, z: zRearEdge, w: rackWidthMm - p40 * 2, h: p40, d: p40, kind: 'base' });

  if (!cargoBox.enabled) {
    if (Math.abs(zClampFront - zFrontEdge) > 30) {
      boxes.push({ x: 0, y: baseRackCenterY, z: zClampFront, w: rackWidthMm - p40 * 2, h: p40, d: p40, kind: 'base' });
    }
    if (Math.abs(zClampRear - zRearEdge) > 30 && Math.abs(zClampRear - zClampFront) > 50) {
      boxes.push({ x: 0, y: baseRackCenterY, z: zClampRear, w: rackWidthMm - p40 * 2, h: p40, d: p40, kind: 'base' });
    }
  }

  // 4. Níveis de Bandejas (1, 2, 3)
  const isL1Fixed = !level1.direction || level1.direction === 'fixed';
  const isSingleFixed = stackLevels === 1 && isL1Fixed;
  const isL2Fixed = !level2.direction || level2.direction === 'fixed';
  const isL3Fixed = !level3.direction || level3.direction === 'fixed';

  const baseTopY = baseRackCenterY + p40 / 2;
  const yL1Lower = isSingleFixed ? (baseTopY - p30 / 2) : (baseTopY + p40 / 2);
  const subDeltaL1 = (!isSingleFixed && level1.subLevels) ? p40 : 0;
  const yL1Upper = yL1Lower + subDeltaL1;

  const delta12 = isL2Fixed ? (p40 / 2 + p30 * 1.5) : p40;
  const yL2Lower = yL1Upper + delta12;
  const subDeltaL2 = (stackLevels >= 2 && !isL2Fixed && level2.subLevels) ? p40 : 0;
  const yL2Upper = yL2Lower + subDeltaL2;

  const delta23 = isL3Fixed ? (isL2Fixed ? (p30 + 20) : (p40 / 2 + p30 * 1.5)) : p40;
  const yL3 = yL2Upper + delta23;

  const topDeckDims = SolarTrayBuilder.calculateTrayDimensions(
    stackLevels === 3 ? level3.panels : (stackLevels >= 2 ? level2.panels : level1.panels),
    stackLevels === 3 ? level3.orientation : (stackLevels >= 2 ? level2.orientation : level1.orientation),
    panelSpecs,
    spacingM,
    frameGapM
  );
  const topDeckW = Math.round(topDeckDims.trayWidth * 1000);
  const topDeckL = Math.round(topDeckDims.trayLength * 1000);

  const buildLevelTrays = (
    levelNum: number,
    cfg: LevelConfig,
    yLower: number,
    yUpper: number,
    isFixedLevel: boolean
  ) => {
    const dir = cfg.direction || 'fixed';
    const panels = Math.max(1, cfg.panels || 1);
    const orient = cfg.orientation || 'longitudinal';
    const hasSub = Boolean(cfg.subLevels) && dir !== 'fixed';

    if (dir === 'fixed') {
      const dims = SolarTrayBuilder.calculateTrayDimensions(
        panels,
        orient,
        panelSpecs,
        spacingM,
        frameGapM,
        isSingleFixed && levelNum === 1 ? 0.040 : 0.030,
        isSingleFixed && levelNum === 1 ? (0.040 + 2 * frameGapM) : undefined
      );
      const w = Math.round(dims.trayWidth * 1000);
      const d = Math.round(dims.trayLength * 1000);
      trays.push({
        levelNum,
        label: `Bandeja N${levelNum} Fixa`,
        x: 0,
        y: yLower,
        z: 0,
        w,
        h: p30,
        d,
        cols: dims.cols,
        rows: dims.rows,
        panelW: Math.round(dims.panelW * 1000),
        panelL: Math.round(dims.panelL * 1000),
        panelsCount: panels,
        slideAxis: 'none',
        slideSign: 0,
        travelMm: 0
      });
      boxes.push({ x: 0, y: yLower, z: 0, w, h: p30, d, kind: 'tray', level: levelNum });
      boxes.push({ x: 0, y: yLower + p30 / 2 + panelThickMm / 2, z: 0, w: w - p30 * 2, h: panelThickMm, d: d - p30 * 2, kind: 'panel', level: levelNum });
      return;
    }

    if (dir === 'longitudinal') {
      const frontCount = panels === 1 ? 0 : (panels <= 2 ? 1 : 2);
      const rearCount = panels === 1 ? 1 : (panels <= 2 ? 1 : (panels === 3 ? 1 : 2));
      const borderFrontZ = topDeckL / 2;
      const borderRearZ = -topDeckL / 2;
      const clearMargin = 50;

      // Trilhos longitudinais nas laterais da bandeja
      const refW = Math.round(SolarTrayBuilder.calculateTrayDimensions(Math.max(frontCount, rearCount), orient, panelSpecs, spacingM, frameGapM).trayWidth * 1000);
      boxes.push({ x: -refW / 2 - 14, y: yLower, z: 0, w: 18, h: 24, d: rackLengthMm - 80, kind: 'rail', level: levelNum });
      boxes.push({ x: refW / 2 + 14, y: yLower, z: 0, w: 18, h: 24, d: rackLengthMm - 80, kind: 'rail', level: levelNum });

      if (frontCount > 0) {
        const fDims = SolarTrayBuilder.calculateTrayDimensions(frontCount, orient, panelSpecs, spacingM, frameGapM);
        const w = Math.round(fDims.trayWidth * 1000);
        const d = Math.round(fDims.trayLength * 1000);
        const zStart = Math.round(borderFrontZ - d / 2);
        const travel = Math.max(200, d + clearMargin);
        const yPos = hasSub ? yUpper : yLower;
        const zCur = drawerOpen ? zStart + travel : zStart;
        trays.push({
          levelNum,
          label: `N${levelNum} Dianteira`,
          x: 0,
          y: yPos,
          z: zStart,
          w,
          h: p30,
          d,
          cols: fDims.cols,
          rows: fDims.rows,
          panelW: Math.round(fDims.panelW * 1000),
          panelL: Math.round(fDims.panelL * 1000),
          panelsCount: frontCount,
          slideAxis: 'z',
          slideSign: +1,
          travelMm: travel
        });
        boxes.push({ x: 0, y: yPos, z: zCur, w, h: p30, d, kind: 'tray', level: levelNum });
        boxes.push({ x: 0, y: yPos + p30 / 2 + panelThickMm / 2, z: zCur, w: w - p30 * 2, h: panelThickMm, d: d - p30 * 2, kind: 'panel', level: levelNum });
        if (drawerOpen) {
          boxes.push({ x: 0, y: yPos, z: zStart, w, h: p30, d, kind: 'ghost', level: levelNum });
        }
      }

      if (rearCount > 0) {
        const rDims = SolarTrayBuilder.calculateTrayDimensions(rearCount, orient, panelSpecs, spacingM, frameGapM);
        const w = Math.round(rDims.trayWidth * 1000);
        const d = Math.round(rDims.trayLength * 1000);
        const zStart = Math.round(borderRearZ + d / 2);
        const travel = Math.max(200, d + clearMargin);
        const yPos = yLower;
        const zCur = drawerOpen ? zStart - travel : zStart;
        trays.push({
          levelNum,
          label: `N${levelNum} Traseira`,
          x: 0,
          y: yPos,
          z: zStart,
          w,
          h: p30,
          d,
          cols: rDims.cols,
          rows: rDims.rows,
          panelW: Math.round(rDims.panelW * 1000),
          panelL: Math.round(rDims.panelL * 1000),
          panelsCount: rearCount,
          slideAxis: 'z',
          slideSign: -1,
          travelMm: travel
        });
        boxes.push({ x: 0, y: yPos, z: zCur, w, h: p30, d, kind: 'tray', level: levelNum });
        boxes.push({ x: 0, y: yPos + p30 / 2 + panelThickMm / 2, z: zCur, w: w - p30 * 2, h: panelThickMm, d: d - p30 * 2, kind: 'panel', level: levelNum });
        if (drawerOpen) {
          boxes.push({ x: 0, y: yPos, z: zStart, w, h: p30, d, kind: 'ghost', level: levelNum });
        }
      }
      return;
    }

    // Lateral
    const wingCount = panels >= 2 ? Math.ceil(panels / 2) : 1;
    const wDims = SolarTrayBuilder.calculateTrayDimensions(wingCount, orient, panelSpecs, spacingM, frameGapM, 0.030, undefined, true);
    const w = Math.round(wDims.trayWidth * 1000);
    const d = Math.round(wDims.trayLength * 1000);
    const clearMargin = 50;
    const travel = Math.max(200, w + clearMargin);

    // Trilhos transversais nas pontas Z da asa
    boxes.push({ x: 0, y: yLower, z: -d / 2 - 14, w: rackWidthMm - 80, h: 24, d: 18, kind: 'rail', level: levelNum });
    boxes.push({ x: 0, y: yLower, z: d / 2 + 14, w: rackWidthMm - 80, h: 24, d: 18, kind: 'rail', level: levelNum });

    if (panels >= 2) {
      const borderX = Math.max(topDeckW / 2, w + 10);
      const xStartLeft = hasSub ? 0 : Math.round(-borderX + w / 2);
      const xStartRight = hasSub ? 0 : Math.round(borderX - w / 2);
      const xCurLeft = drawerOpen ? xStartLeft - travel : xStartLeft;
      const xCurRight = drawerOpen ? xStartRight + travel : xStartRight;

      const yLeft = hasSub ? yUpper : yLower;
      const yRight = yLower;

      trays.push({
        levelNum,
        label: `N${levelNum} Asa Esq.`,
        x: xStartLeft,
        y: yLeft,
        z: 0,
        w,
        h: p30,
        d,
        cols: wDims.cols,
        rows: wDims.rows,
        panelW: Math.round(wDims.panelW * 1000),
        panelL: Math.round(wDims.panelL * 1000),
        panelsCount: wingCount,
        slideAxis: 'x',
        slideSign: -1,
        travelMm: travel
      });
      boxes.push({ x: xCurLeft, y: yLeft, z: 0, w, h: p30, d, kind: 'tray', level: levelNum });
      boxes.push({ x: xCurLeft, y: yLeft + p30 / 2 + panelThickMm / 2, z: 0, w: w - p30 * 2, h: panelThickMm, d: d - p30 * 2, kind: 'panel', level: levelNum });
      if (drawerOpen) {
        boxes.push({ x: xStartLeft, y: yLeft, z: 0, w, h: p30, d, kind: 'ghost', level: levelNum });
      }

      trays.push({
        levelNum,
        label: `N${levelNum} Asa Dir.`,
        x: xStartRight,
        y: yRight,
        z: 0,
        w,
        h: p30,
        d,
        cols: wDims.cols,
        rows: wDims.rows,
        panelW: Math.round(wDims.panelW * 1000),
        panelL: Math.round(wDims.panelL * 1000),
        panelsCount: panels - wingCount,
        slideAxis: 'x',
        slideSign: +1,
        travelMm: travel
      });
      boxes.push({ x: xCurRight, y: yRight, z: 0, w, h: p30, d, kind: 'tray', level: levelNum });
      boxes.push({ x: xCurRight, y: yRight + p30 / 2 + panelThickMm / 2, z: 0, w: w - p30 * 2, h: panelThickMm, d: d - p30 * 2, kind: 'panel', level: levelNum });
      if (drawerOpen) {
        boxes.push({ x: xStartRight, y: yRight, z: 0, w, h: p30, d, kind: 'ghost', level: levelNum });
      }
    } else {
      const xStart = 0;
      const xCur = drawerOpen ? xStart + travel : xStart;
      trays.push({
        levelNum,
        label: `N${levelNum} Lateral`,
        x: xStart,
        y: yLower,
        z: 0,
        w,
        h: p30,
        d,
        cols: wDims.cols,
        rows: wDims.rows,
        panelW: Math.round(wDims.panelW * 1000),
        panelL: Math.round(wDims.panelL * 1000),
        panelsCount: 1,
        slideAxis: 'x',
        slideSign: +1,
        travelMm: travel
      });
      boxes.push({ x: xCur, y: yLower, z: 0, w, h: p30, d, kind: 'tray', level: levelNum });
      boxes.push({ x: xCur, y: yLower + p30 / 2 + panelThickMm / 2, z: 0, w: w - p30 * 2, h: panelThickMm, d: d - p30 * 2, kind: 'panel', level: levelNum });
    }
    void isFixedLevel;
  };

  buildLevelTrays(1, level1, yL1Lower, yL1Upper, isL1Fixed);
  if (stackLevels >= 2) {
    const effL2Y = isL2Fixed ? (yL2Lower - p30) : yL2Lower;
    buildLevelTrays(2, level2, effL2Y, yL2Upper, isL2Fixed);
  }
  if (stackLevels === 3) {
    const effL3Y = isL3Fixed ? (yL3 - p30) : yL3;
    buildLevelTrays(3, level3, effL3Y, yL3, isL3Fixed);
  }

  // 5. Pilares Verticais (SpacerPosts) quando há 2 ou 3 níveis
  if (stackLevels >= 2) {
    const topTargetY = stackLevels === 3 ? (yL3 - p30 / 2) : (yL2Lower - p30 / 2);
    const pillarH = Math.max(20, topTargetY - baseTopY);
    const pillarCenterY = baseTopY + pillarH / 2;
    const px = Math.min(rackWidthMm / 2 - p40 / 2, topDeckW / 2 - p30 / 2);
    const pz = Math.min(rackLengthMm / 2 - p40 / 2, topDeckL / 2 - p30 / 2);
    [
      [-px, -pz],
      [px, -pz],
      [-px, pz],
      [px, pz]
    ].forEach(([cx, cz]) => {
      boxes.push({ x: cx, y: pillarCenterY, z: cz, w: p30, h: pillarH, d: p30, kind: 'pillar' });
    });
  }

  // 6. Toldo (Awning) se habilitado
  if (awning.enabled) {
    const awLen = Math.min(rackLengthMm + 400, 2200);
    if (awning.side === 'rear') {
      boxes.push({ x: 0, y: baseRackCenterY + 15, z: -rackLengthMm / 2 - 55, w: 1600, h: 80, d: 80, kind: 'awning' });
    } else {
      const sign = awning.side === 'driver' ? -1 : 1;
      boxes.push({ x: sign * (rackWidthMm / 2 + 50), y: baseRackCenterY + 15, z: 0, w: 80, h: 80, d: awLen, kind: 'awning' });
    }
  }

  const getLevelStroke = (lvl?: number) => {
    if (lvl === 2) return level2Accent;
    if (lvl === 3) return level3Accent;
    return slideAccentColor;
  };
  const getLevelFill = (lvl?: number) => {
    if (lvl === 2) return level2Fill;
    if (lvl === 3) return level3Fill;
    return slideFillColor;
  };

  // Envelopes reais (mm) para escalonamento dinâmico sem cortes
  const minX = Math.min(...boxes.map((b) => b.x - b.w / 2), -rackWidthMm / 2);
  const maxX = Math.max(...boxes.map((b) => b.x + b.w / 2), rackWidthMm / 2);
  const minZ = Math.min(...boxes.map((b) => b.z - b.d / 2), -rackLengthMm / 2);
  const maxZ = Math.max(...boxes.map((b) => b.z + b.d / 2), rackLengthMm / 2);
  const maxY = Math.max(...boxes.map((b) => b.y + b.h / 2), totalHeightMm);

  const slidingTrays = trays.filter((t) => t.slideAxis !== 'none');
  const maxStrokeMm = slidingTrays.length > 0 ? Math.max(...slidingTrays.map((t) => t.travelMm)) : 0;
  const maxLongStrokeMm = trays.filter((t) => t.slideAxis === 'z').reduce((acc, t) => Math.max(acc, t.travelMm), 0);
  const maxLatStrokeMm = trays.filter((t) => t.slideAxis === 'x').reduce((acc, t) => Math.max(acc, t.travelMm), 0);

  // --- Helpers de Escala das Vistas ---
  // Vista 1: Frontal (X, Y)
  const frontScale = Math.min(460 / Math.max(1000, maxX - minX), 135 / Math.max(150, maxY));
  const frontCx = 275;
  const frontBottomY = 182;
  const fX = (xMm: number) => frontCx + xMm * frontScale;
  const fY = (yMm: number) => frontBottomY - yMm * frontScale;

  // Vista 3: Superior / Planta (X, Z -> SVG x, -z para frente ficar para cima)
  const topScale = Math.min(470 / Math.max(1000, maxX - minX), 360 / Math.max(1400, maxZ - minZ));
  const topCx = 280;
  const topCy = 245;
  const tX = (xMm: number) => topCx + xMm * topScale;
  const tY = (zMm: number) => topCy - zMm * topScale;

  // Vista 4: Lateral (Z, Y)
  const sideScale = Math.min(480 / Math.max(1400, maxZ - minZ), 115 / Math.max(150, maxY));
  const sideCx = 310;
  const sideBottomY = 148;
  const sX = (zMm: number) => sideCx - zMm * sideScale; // Frente (+Z) à esquerda
  const sY = (yMm: number) => sideBottomY - yMm * sideScale;

  // Vista 2: Isométrica 3D (x, y, z)
  const isoCos = 0.866;
  const isoSin = 0.5;
  const rawIsoProj = (xMm: number, yMm: number, zMm: number) => ({
    px: (xMm - zMm) * isoCos,
    py: (xMm + zMm) * isoSin - yMm
  });
  const cornerPts = [
    rawIsoProj(minX, 0, minZ),
    rawIsoProj(maxX, 0, minZ),
    rawIsoProj(minX, 0, maxZ),
    rawIsoProj(maxX, 0, maxZ),
    rawIsoProj(minX, maxY, minZ),
    rawIsoProj(maxX, maxY, minZ),
    rawIsoProj(minX, maxY, maxZ),
    rawIsoProj(maxX, maxY, maxZ),
  ];
  const isoMinX = Math.min(...cornerPts.map((p) => p.px));
  const isoMaxX = Math.max(...cornerPts.map((p) => p.px));
  const isoMinY = Math.min(...cornerPts.map((p) => p.py));
  const isoMaxY = Math.max(...cornerPts.map((p) => p.py));
  const isoScale = Math.min(285 / Math.max(100, isoMaxX - isoMinX), 152 / Math.max(100, isoMaxY - isoMinY));
  const isoOffsetX = 165 - ((isoMinX + isoMaxX) / 2) * isoScale;
  const isoOffsetY = 98 - ((isoMinY + isoMaxY) / 2) * isoScale;
  const isoPt = (xMm: number, yMm: number, zMm: number) => {
    const p = rawIsoProj(xMm, yMm, zMm);
    return { x: isoOffsetX + p.px * isoScale, y: isoOffsetY + p.py * isoScale };
  };

  // Ordenação Painter's Algorithm para blocos 3D em Isometria
  const sortedIsoBoxes = [...boxes].sort((a, b) => {
    const da = a.x + a.z + a.y * 0.6;
    const db = b.x + b.z + b.y * 0.6;
    return da - db;
  });

  const renderIsoBox = (b: Box3D, idx: number) => {
    const x0 = b.x - b.w / 2, x1 = b.x + b.w / 2;
    const y0 = b.y - b.h / 2, y1 = b.y + b.h / 2;
    const z0 = b.z - b.d / 2, z1 = b.z + b.d / 2;

    const p000 = isoPt(x0, y0, z0);
    const p100 = isoPt(x1, y0, z0);
    const p101 = isoPt(x1, y0, z1);
    const p001 = isoPt(x0, y0, z1);
    const p010 = isoPt(x0, y1, z0);
    const p110 = isoPt(x1, y1, z0);
    const p111 = isoPt(x1, y1, z1);
    const p011 = isoPt(x0, y1, z1);

    const pts = (arr: Array<{ x: number; y: number }>) => arr.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

    if (b.kind === 'ghost') {
      return (
        <polygon
          key={`iso-ghost-${idx}`}
          points={pts([p010, p110, p111, p011])}
          fill="none"
          stroke="#94a3b8"
          strokeWidth="0.9"
          strokeDasharray="3,2"
        />
      );
    }

    let stroke = mainStroke;
    let topFill = isWhite ? '#f1f5f9' : '#1e293b';
    let sideFill = isWhite ? '#cbd5e1' : '#334155';
    let sw = 0.9;

    if (b.kind === 'tray' || b.kind === 'panel') {
      stroke = getLevelStroke(b.level);
      topFill = b.kind === 'panel' ? getLevelFill(b.level) : (isWhite ? '#fff7ed' : '#1e293b');
      sideFill = getLevelFill(b.level);
      sw = b.kind === 'tray' ? 1.1 : 0.7;
    } else if (b.kind === 'rail') {
      stroke = getLevelStroke(b.level);
      topFill = getLevelFill(b.level);
      sideFill = getLevelFill(b.level);
      sw = 0.75;
    } else if (b.kind === 'cargobox') {
      stroke = cargoColor;
      topFill = cargoFill;
      sideFill = isWhite ? '#cbd5e1' : '#0f172a';
      sw = 1.0;
    } else if (b.kind === 'water') {
      stroke = waterColor;
      topFill = isWhite ? '#cffafe' : '#164e63';
      sideFill = isWhite ? '#a5f3fc' : '#083344';
      sw = 0.85;
    } else if (b.kind === 'awning') {
      stroke = awningColor;
      topFill = isWhite ? '#fef3c7' : '#78350f';
      sideFill = topFill;
      sw = 0.85;
    } else if (b.kind === 'clamp') {
      stroke = mainStroke;
      topFill = isWhite ? '#94a3b8' : '#475569';
      sideFill = topFill;
    }

    return (
      <g key={`iso-box-${idx}`}>
        {/* Face Frontal (+Z) */}
        <polygon points={pts([p001, p101, p111, p011])} fill={sideFill} stroke={stroke} strokeWidth={sw} />
        {/* Face Direita (+X) */}
        <polygon points={pts([p100, p101, p111, p110])} fill={sideFill} stroke={stroke} strokeWidth={sw} />
        {/* Face Superior (+Y) */}
        <polygon points={pts([p010, p110, p111, p011])} fill={topFill} stroke={stroke} strokeWidth={sw} />
      </g>
    );
  };

  const renderRect2D = (
    x: number,
    y: number,
    w: number,
    h: number,
    b: Box3D,
    key: string
  ) => {
    if (b.kind === 'ghost') {
      return (
        <rect
          key={key}
          x={x}
          y={y}
          width={Math.max(1, w)}
          height={Math.max(1, h)}
          fill="none"
          stroke="#94a3b8"
          strokeWidth="0.9"
          strokeDasharray="3,3"
        />
      );
    }

    let fill = 'url(#techHatch)';
    let stroke = mainStroke;
    let sw = 1.2;
    let opacity = 1;

    if (b.kind === 'clamp') {
      fill = isWhite ? '#cbd5e1' : '#334155';
      sw = 1.2;
    } else if (b.kind === 'base' || b.kind === 'pillar') {
      fill = 'url(#techHatch)';
      sw = 1.3;
    } else if (b.kind === 'cargobox') {
      fill = cargoFill;
      stroke = cargoColor;
      sw = 1.3;
      opacity = 0.85;
    } else if (b.kind === 'water') {
      fill = isWhite ? '#cffafe' : '#164e63';
      stroke = waterColor;
      sw = 1.2;
    } else if (b.kind === 'awning') {
      fill = isWhite ? '#fef3c7' : '#78350f';
      stroke = awningColor;
      sw = 1.2;
    } else if (b.kind === 'rail') {
      fill = getLevelFill(b.level);
      stroke = getLevelStroke(b.level);
      sw = 1.0;
    } else if (b.kind === 'tray') {
      fill = 'url(#slideHatch)';
      stroke = getLevelStroke(b.level);
      sw = 1.4;
    } else if (b.kind === 'panel') {
      fill = getLevelFill(b.level);
      stroke = getLevelStroke(b.level);
      sw = 1.0;
    }

    return (
      <rect
        key={key}
        x={x}
        y={y}
        width={Math.max(1.5, w)}
        height={Math.max(1.5, h)}
        fill={fill}
        fillOpacity={opacity}
        stroke={stroke}
        strokeWidth={sw}
      />
    );
  };

  // Resumo dos níveis para o Carimbo
  const formatLvlSummary = (n: number, cfg: LevelConfig) => {
    const dir = cfg.direction === 'fixed' ? 'Fixo' : (cfg.direction === 'lateral' ? 'Lateral' : 'Long.');
    return `N${n}:${cfg.panels}p(${dir})`;
  };
  const levelsSummary = [
    formatLvlSummary(1, level1),
    stackLevels >= 2 ? formatLvlSummary(2, level2) : null,
    stackLevels === 3 ? formatLvlSummary(3, level3) : null,
  ].filter(Boolean).join(' + ');

  const extrasSummary = [
    cargoBox.enabled ? `Baú ${cargoBox.width || 1000}×${cargoBox.length || 1600}` : null,
    waterTank.enabled ? `Água Ø${waterTank.diameterMm}mm` : null,
    awning.enabled ? `Toldo` : null
  ].filter(Boolean).join(' | ') || 'Sem Baú / Água';

  return (
    <g id="folha-01-rack">
      {/* ════════════════════════════════════════════════════════════════
          1. VISTA FRONTAL EM CORTE A-A (Sectional Front View - Superior Esquerda)
         ════════════════════════════════════════════════════════════════ */}
      <g transform="translate(42, 42)">
        <text x="0" y="0" fontSize="12" fontWeight="800" fill={textColor}>
          1. VISTA FRONTAL EM CORTE A-A (Sectional Front View)
        </text>

        {/* Linha de Centro Vertical */}
        <line x1={frontCx} y1="14" x2={frontCx} y2={frontBottomY + 46} stroke={centerLineColor} strokeWidth="0.9" strokeDasharray="12,3,3,3" />

        {/* Renderização em ordem de profundidade Z */}
        {boxes
          .filter((b) => b.kind !== 'ghost')
          .sort((a, b) => a.z - b.z)
          .map((b, i) =>
            renderRect2D(
              fX(b.x - b.w / 2),
              fY(b.y + b.h / 2),
              b.w * frontScale,
              b.h * frontScale,
              b,
              `front-${i}`
            )
          )}

        {/* Cotas da Vista Frontal */}
        {/* Largura do Rack Base */}
        <line x1={fX(-rackWidthMm / 2)} y1={frontBottomY + 6} x2={fX(-rackWidthMm / 2)} y2={frontBottomY + 26} stroke={dimColor} strokeWidth="0.75" />
        <line x1={fX(rackWidthMm / 2)} y1={frontBottomY + 6} x2={fX(rackWidthMm / 2)} y2={frontBottomY + 26} stroke={dimColor} strokeWidth="0.75" />
        <line x1={fX(-rackWidthMm / 2)} y1={frontBottomY + 21} x2={fX(rackWidthMm / 2)} y2={frontBottomY + 21} stroke={dimColor} strokeWidth="1.2" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
        <rect x={frontCx - 42} y={frontBottomY + 13} width="84" height="14" fill={paperBg} />
        <text x={frontCx} y={frontBottomY + 24} fontSize="9.5" fontWeight="800" fill={dimColor} textAnchor="middle">
          Rack: {rackWidthMm} mm
        </text>

        {/* Distância entre Longarinas da Doblò (1100 mm) */}
        <line x1={fX(-550)} y1={frontBottomY + 2} x2={fX(-550)} y2={frontBottomY + 46} stroke={dimColor} strokeWidth="0.7" />
        <line x1={fX(550)} y1={frontBottomY + 2} x2={fX(550)} y2={frontBottomY + 46} stroke={dimColor} strokeWidth="0.7" />
        <line x1={fX(-550)} y1={frontBottomY + 41} x2={fX(550)} y2={frontBottomY + 41} stroke={dimColor} strokeWidth="1.1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
        <rect x={frontCx - 64} y={frontBottomY + 34} width="128" height="13" fill={paperBg} />
        <text x={frontCx} y={frontBottomY + 44} fontSize="8.8" fontWeight="700" fill={dimColor} textAnchor="middle">
          {calhaSpanMm} mm (Longarinas Doblò)
        </text>

        {/* Cota de Altura Total à Direita */}
        <line x1={fX(maxX) + 8} y1={fY(totalHeightMm)} x2={fX(maxX) + 42} y2={fY(totalHeightMm)} stroke={dimColor} strokeWidth="0.75" />
        <line x1={fX(maxX) + 8} y1={fY(0)} x2={fX(maxX) + 42} y2={fY(0)} stroke={dimColor} strokeWidth="0.75" />
        <line x1={fX(maxX) + 35} y1={fY(totalHeightMm)} x2={fX(maxX) + 35} y2={fY(0)} stroke={dimColor} strokeWidth="1.2" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
        <rect x={fX(maxX) + 12} y={(fY(totalHeightMm) + fY(0)) / 2 - 8} width="56" height="15" fill={paperBg} />
        <text x={fX(maxX) + 40} y={(fY(totalHeightMm) + fY(0)) / 2 + 3} fontSize="9" fontWeight="800" fill={dimColor} textAnchor="middle">
          {totalHeightMm} mm
        </text>

        {/* Legenda dos níveis ativos no topo da vista */}
        <text x="0" y="16" fontSize="8.5" fontWeight="700" fill={slideAccentColor}>
          {levelsSummary} {drawerOpen && maxLatStrokeMm > 0 ? `| Extensão Lateral: ${maxLatStrokeMm}mm` : ''}
        </text>
      </g>

      {/* ════════════════════════════════════════════════════════════════
          2. PERSPECTIVA ISOMÉTRICA (3D) COTADA — TODA A ESTRUTURA
         ════════════════════════════════════════════════════════════════ */}
      <g transform="translate(665, 38)">
        <rect x="0" y="0" width="640" height="232" fill={isWhite ? '#f8fafc' : '#0f172a'} stroke={mainStroke} strokeWidth="1.5" rx="6" />
        <text x="14" y="19" fontSize="11.2" fontWeight="900" fill={textColor}>
          2. PERSPECTIVA ISOMÉTRICA (3D) COTADA — ESTRUTURA COMPLETA
        </text>

        <g transform="translate(8, 28)">
          {/* Curva de referência do teto */}
          <path d="M 15 155 Q 150 138 295 158" fill="none" stroke="#94a3b8" strokeWidth="0.7" strokeDasharray="3,3" />
          <text x="18" y="168" fontSize="6.8" fontWeight="600" fill="#94a3b8">Ref. Teto Fiat Doblò</text>

          {/* Projeção 3D de todos os blocos da estrutura */}
          {sortedIsoBoxes.map((b, i) => renderIsoBox(b, i))}

          {/* Cotas Isométricas Reais */}
          {(() => {
            const pL1 = isoPt(-rackWidthMm / 2, 0, -rackLengthMm / 2);
            const pL2 = isoPt(rackWidthMm / 2, 0, -rackLengthMm / 2);
            const pC2 = isoPt(rackWidthMm / 2, 0, rackLengthMm / 2);
            return (
              <>
                <line x1={pL1.x} y1={pL1.y + 8} x2={pL2.x} y2={pL2.y + 8} stroke={dimColor} strokeWidth="1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
                <text x={(pL1.x + pL2.x) / 2 - 12} y={(pL1.y + pL2.y) / 2 + 19} fontSize="7.5" fontWeight="800" fill={dimColor}>
                  L: {rackWidthMm}mm
                </text>
                <line x1={pL2.x} y1={pL2.y + 8} x2={pC2.x} y2={pC2.y + 8} stroke={dimColor} strokeWidth="1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
                <text x={(pL2.x + pC2.x) / 2 + 14} y={(pL2.y + pC2.y) / 2 + 19} fontSize="7.5" fontWeight="800" fill={dimColor}>
                  C: {rackLengthMm}mm
                </text>
              </>
            );
          })()}

          {/* Seta de Vista Frontal */}
          <g transform="translate(225, 172)">
            <rect x="0" y="0" width="18" height="14" fill={paperBg} stroke={textColor} strokeWidth="1" rx="2" />
            <text x="9" y="10" fontSize="8.5" fontWeight="900" fill={textColor} textAnchor="middle">F</text>
            <text x="23" y="10" fontSize="7.2" fontWeight="700" fill={textColor}>Vista Frontal (+Z)</text>
          </g>
        </g>

        {/* Coluna Direita: Detalhe do Trilho / Corrediça */}
        <g transform="translate(338, 30)">
          <rect x="0" y="0" width="290" height="188" fill={isWhite ? '#fff7ed' : '#1c1917'} stroke={slideAccentColor} strokeWidth="1.2" rx="4" />
          <text x="10" y="16" fontSize="9" fontWeight="900" fill={slideAccentColor}>
            {slideRailType === 'heavy_duty'
              ? 'DETALHE: CORREDIÇA HEAVY DUTY'
              : slideRailType === 'three_bolts'
                ? 'DETALHE: 3 PARAFUSOS GUIA'
                : 'DETALHE: TRILHO DE JANELA'}
          </text>
          <line x1="10" y1="22" x2="280" y2="22" stroke={slideAccentColor} strokeWidth="0.75" />
          <line x1="115" y1="28" x2="115" y2="152" stroke={slideAccentColor} strokeWidth="0.7" strokeOpacity="0.3" strokeDasharray="3,2" />

          {slideRailType === 'heavy_duty' ? (
            <g transform="translate(18, 38)">
              <rect x="14" y="0" width="6" height="54" fill={isWhite ? '#94a3b8' : '#475569'} stroke={mainStroke} strokeWidth="1" />
              <rect x="21" y="6" width="5" height="42" fill={slideAccentColor} stroke={mainStroke} strokeWidth="0.8" />
              <rect x="27" y="11" width="5" height="32" fill={isWhite ? '#cbd5e1' : '#334155'} stroke={mainStroke} strokeWidth="0.8" />
              <text x="38" y="22" fontSize="7.8" fontWeight="800" fill={dimColor}>53 mm</text>
              <text x="38" y="36" fontSize="7.8" fontWeight="800" fill={slideAccentColor}>19 mm</text>
              <text x="42" y="72" fontSize="7.2" fontWeight="800" fill={textColor} textAnchor="middle">Aço Zincado 150 kg</text>
            </g>
          ) : slideRailType === 'three_bolts' ? (
            <g transform="translate(8, 32)">
              <text x="50" y="8" fontSize="7" fontWeight="800" fill={dimColor} textAnchor="middle">Barra Sup. Anti-Tomb.</text>
              <g transform="translate(24, 18)">
                <rect x="0" y="0" width="52" height="7" fill={isWhite ? '#cbd5e1' : '#334155'} stroke={mainStroke} strokeWidth="1" />
                <rect x="0" y="29" width="52" height="7" fill={isWhite ? '#cbd5e1' : '#334155'} stroke={mainStroke} strokeWidth="1" />
                <rect x="6" y="16" width="40" height="4" fill="#94a3b8" stroke={mainStroke} strokeWidth="0.6" />
                <rect x="20" y="9" width="10" height="18" fill="#f8fafc" stroke={slideAccentColor} strokeWidth="0.9" />
                <rect x="9" y="8" width="3" height="20" fill="#f8fafc" stroke={slideAccentColor} strokeWidth="0.8" />
              </g>
              <text x="50" y="70" fontSize="7" fontWeight="800" fill={dimColor} textAnchor="middle">Barra Inf. (Carga)</text>
              <text x="50" y="82" fontSize="6.8" fontWeight="700" fill={textColor} textAnchor="middle">Parafuso M8 Horizontal</text>
              <text x="50" y="94" fontSize="6.5" fontWeight="600" fill={slideAccentColor} textAnchor="middle">Luva &amp; Arruela Teflon</text>
            </g>
          ) : (
            <g transform="translate(16, 38)">
              <path d="M 10 0 L 26 0 L 26 6 L 15 6 L 15 48 L 26 48 L 26 54 L 10 54 Z" fill={isWhite ? '#cbd5e1' : '#334155'} stroke={mainStroke} strokeWidth="1" />
              <circle cx="23" cy="27" r="9" fill="#f8fafc" stroke={slideAccentColor} strokeWidth="1.2" />
              <circle cx="23" cy="27" r="3.2" fill="#0284c7" stroke="#0f172a" strokeWidth="0.8" />
              <text x="38" y="22" fontSize="7.8" fontWeight="800" fill={dimColor}>24 mm</text>
              <text x="38" y="37" fontSize="7.8" fontWeight="800" fill={slideAccentColor}>20 mm</text>
              <text x="42" y="72" fontSize="7.2" fontWeight="800" fill={textColor} textAnchor="middle">Linha 25/20 Nylon</text>
            </g>
          )}

          <g transform="translate(124, 34)">
            <text x="0" y="10" fontSize="7.8" fontWeight="800" fill={textColor}>• {levelsSummary}</text>
            <text x="0" y="24" fontSize="7.5" fontWeight="700" fill={textColor}>• {trays.length} Bandeja(s) Ativa(s)</text>
            <text x="0" y="38" fontSize="7.5" fontWeight="700" fill={textColor}>• Curso Máx: {maxStrokeMm} mm</text>
            <text x="0" y="52" fontSize="7.5" fontWeight="700" fill={slideAccentColor}>• {extrasSummary}</text>
            <text x="0" y="66" fontSize="7.5" fontWeight="700" fill={dimColor}>• Potência: {totalSolarWatts} W</text>
            <text x="0" y="80" fontSize="7.5" fontWeight="700" fill={textColor}>• Peso Total: {rackWeightTotalKg} kg</text>
            <text x="0" y="94" fontSize="7.3" fontWeight="600" fill="#64748b">• Trava Lock-in / Lock-out</text>
          </g>

          <rect x="10" y="158" width="270" height="20" fill={isWhite ? '#fed7aa' : '#431407'} rx="3" />
          <text x="145" y="171" fontSize="7.8" fontWeight="800" fill={slideAccentColor} textAnchor="middle">
            {cargoBox.enabled ? 'Fixação via Subchassi + Baú Basculante' : 'Fixação direta nas longarinas da Doblò'}
          </text>
        </g>
      </g>

      {/* ════════════════════════════════════════════════════════════════
          3. VISTA SUPERIOR / PLANTA COMPLETA (Top View - Inferior Esquerda)
         ════════════════════════════════════════════════════════════════ */}
      <g transform="translate(42, 304)">
        <text x="0" y="0" fontSize="12" fontWeight="800" fill={textColor}>
          3. VISTA SUPERIOR / PLANTA COMPLETA COM BANDAS &amp; TRILHOS (Top View)
        </text>
        <text x="0" y="15" fontSize="8.5" fontWeight="700" fill={dimColor}>
          Frente (+Z) para cima • {trays.length} bandeja(s) projetadas ({drawerOpen ? 'Posição Aberta' : 'Posição Recolhida'})
        </text>

        {/* Eixos de Centro Traço-Ponto */}
        <line x1={topCx} y1="28" x2={topCx} y2="470" stroke={centerLineColor} strokeWidth="0.9" strokeDasharray="12,3,3,3" />
        <line x1="25" y1={topCy} x2="540" y2={topCy} stroke={centerLineColor} strokeWidth="0.9" strokeDasharray="12,3,3,3" />

        {/* Renderização em Planta (X, Z) ordenada por Y (de baixo para cima) */}
        {boxes
          .sort((a, b) => a.y - b.y)
          .map((b, i) =>
            renderRect2D(
              tX(b.x - b.w / 2),
              tY(b.z + b.d / 2),
              b.w * topScale,
              b.d * topScale,
              b,
              `top-${i}`
            )
          )}

        {/* Grade Individual de Placas e Rótulo de Cada Bandeja na Planta */}
        {trays.map((tr, idx) => {
          const dx = tr.slideAxis === 'x' && drawerOpen ? tr.slideSign * tr.travelMm : 0;
          const dz = tr.slideAxis === 'z' && drawerOpen ? tr.slideSign * tr.travelMm : 0;
          const curX = tr.x + dx;
          const curZ = tr.z + dz;
          const stroke = getLevelStroke(tr.levelNum);
          const innerW = tr.w - p30 * 2;
          const innerD = tr.d - p30 * 2;
          const cellW = innerW / Math.max(1, tr.cols);
          const cellD = innerD / Math.max(1, tr.rows);

          return (
            <g key={`top-tray-detail-${idx}`}>
              {/* Divisórias das placas dentro da bandeja */}
              {Array.from({ length: Math.max(0, tr.cols - 1) }).map((_, ci) => {
                const lx = tX(curX - innerW / 2 + (ci + 1) * cellW);
                return (
                  <line
                    key={`c-${ci}`}
                    x1={lx}
                    y1={tY(curZ + innerD / 2)}
                    x2={lx}
                    y2={tY(curZ - innerD / 2)}
                    stroke={stroke}
                    strokeWidth="0.8"
                    strokeDasharray="3,2"
                  />
                );
              })}
              {Array.from({ length: Math.max(0, tr.rows - 1) }).map((_, ri) => {
                const ly = tY(curZ - innerD / 2 + (ri + 1) * cellD);
                return (
                  <line
                    key={`r-${ri}`}
                    x1={tX(curX - innerW / 2)}
                    y1={ly}
                    x2={tX(curX + innerW / 2)}
                    y2={ly}
                    stroke={stroke}
                    strokeWidth="0.8"
                    strokeDasharray="3,2"
                  />
                );
              })}

              {/* Setas de curso quando recolhida */}
              {!drawerOpen && tr.slideAxis !== 'none' && (
                <line
                  x1={tX(curX)}
                  y1={tY(curZ)}
                  x2={tX(curX + (tr.slideAxis === 'x' ? tr.slideSign * Math.min(350, tr.travelMm * 0.5) : 0))}
                  y2={tY(curZ + (tr.slideAxis === 'z' ? tr.slideSign * Math.min(350, tr.travelMm * 0.5) : 0))}
                  stroke={stroke}
                  strokeWidth="1.6"
                  markerEnd="url(#arrowOrange)"
                />
              )}

              {/* Etiqueta da Bandeja */}
              <rect
                x={tX(curX) - 42}
                y={tY(curZ) - 7}
                width="84"
                height="13"
                fill={paperBg}
                fillOpacity="0.88"
                stroke={stroke}
                strokeWidth="0.6"
                rx="2"
              />
              <text
                x={tX(curX)}
                y={tY(curZ) + 3}
                fontSize="7.4"
                fontWeight="800"
                fill={stroke}
                textAnchor="middle"
              >
                {tr.label} ({tr.panelsCount}p)
              </text>
            </g>
          );
        })}

        {/* Cotas da Planta */}
        {/* Largura do Rack (embaixo) */}
        <line x1={tX(-rackWidthMm / 2)} y1={tY(minZ) + 6} x2={tX(-rackWidthMm / 2)} y2={tY(minZ) + 28} stroke={dimColor} strokeWidth="0.75" />
        <line x1={tX(rackWidthMm / 2)} y1={tY(minZ) + 6} x2={tX(rackWidthMm / 2)} y2={tY(minZ) + 28} stroke={dimColor} strokeWidth="0.75" />
        <line x1={tX(-rackWidthMm / 2)} y1={tY(minZ) + 22} x2={tX(rackWidthMm / 2)} y2={tY(minZ) + 22} stroke={dimColor} strokeWidth="1.2" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
        <rect x={topCx - 42} y={tY(minZ) + 14} width="84" height="14" fill={paperBg} />
        <text x={topCx} y={tY(minZ) + 25} fontSize="9.5" fontWeight="800" fill={dimColor} textAnchor="middle">
          {rackWidthMm} mm
        </text>

        {/* Comprimento do Rack (à direita) */}
        <line x1={tX(maxX) + 8} y1={tY(rackLengthMm / 2)} x2={tX(maxX) + 38} y2={tY(rackLengthMm / 2)} stroke={dimColor} strokeWidth="0.75" />
        <line x1={tX(maxX) + 8} y1={tY(-rackLengthMm / 2)} x2={tX(maxX) + 38} y2={tY(-rackLengthMm / 2)} stroke={dimColor} strokeWidth="0.75" />
        <line x1={tX(maxX) + 32} y1={tY(rackLengthMm / 2)} x2={tX(maxX) + 32} y2={tY(-rackLengthMm / 2)} stroke={dimColor} strokeWidth="1.2" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
        <rect x={tX(maxX) + 6} y={topCy - 8} width="54" height="15" fill={paperBg} />
        <text x={tX(maxX) + 33} y={topCy + 3} fontSize="9.5" fontWeight="800" fill={dimColor} textAnchor="middle">
          {rackLengthMm} mm
        </text>
      </g>

      {/* ════════════════════════════════════════════════════════════════
          4. VISTA LATERAL COMPLETA COM CURSO DAS BANDEJAS (Side View)
         ════════════════════════════════════════════════════════════════ */}
      <g transform="translate(665, 294)">
        <text x="0" y="0" fontSize="12" fontWeight="800" fill={textColor}>
          4. VISTA LATERAL COMPLETA (Side View — Frente à Esquerda)
        </text>

        {boxes
          .filter((b) => b.kind !== 'ghost')
          .sort((a, b) => a.x - b.x)
          .map((b, i) =>
            renderRect2D(
              sX(b.z + b.d / 2),
              sY(b.y + b.h / 2),
              b.d * sideScale,
              b.h * sideScale,
              b,
              `side-${i}`
            )
          )}

        {/* Cotas da Vista Lateral */}
        {/* Comprimento Total do Rack */}
        <line x1={sX(rackLengthMm / 2)} y1={sideBottomY + 6} x2={sX(rackLengthMm / 2)} y2={sideBottomY + 28} stroke={dimColor} strokeWidth="0.75" />
        <line x1={sX(-rackLengthMm / 2)} y1={sideBottomY + 6} x2={sX(-rackLengthMm / 2)} y2={sideBottomY + 28} stroke={dimColor} strokeWidth="0.75" />
        <line x1={sX(rackLengthMm / 2)} y1={sideBottomY + 22} x2={sX(-rackLengthMm / 2)} y2={sideBottomY + 22} stroke={dimColor} strokeWidth="1.2" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
        <rect x={(sX(rackLengthMm / 2) + sX(-rackLengthMm / 2)) / 2 - 36} y={sideBottomY + 14} width="72" height="14" fill={paperBg} />
        <text x={(sX(rackLengthMm / 2) + sX(-rackLengthMm / 2)) / 2} y={sideBottomY + 25} fontSize="9.5" fontWeight="800" fill={dimColor} textAnchor="middle">
          {rackLengthMm} mm
        </text>

        {/* Distância Longitudinal entre Sapatas */}
        <line x1={sX(zClampFront)} y1={sideBottomY + 2} x2={sX(zClampFront)} y2={sideBottomY + 46} stroke={dimColor} strokeWidth="0.7" />
        <line x1={sX(zClampRear)} y1={sideBottomY + 2} x2={sX(zClampRear)} y2={sideBottomY + 46} stroke={dimColor} strokeWidth="0.7" />
        <line x1={sX(zClampFront)} y1={sideBottomY + 41} x2={sX(zClampRear)} y2={sideBottomY + 41} stroke={dimColor} strokeWidth="1.1" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
        <rect x={(sX(zClampFront) + sX(zClampRear)) / 2 - 50} y={sideBottomY + 34} width="100" height="13" fill={paperBg} />
        <text x={(sX(zClampFront) + sX(zClampRear)) / 2} y={sideBottomY + 44} fontSize="8.8" fontWeight="700" fill={dimColor} textAnchor="middle">
          {sapataSpanLongMm} mm (Sapatas)
        </text>

        {/* Cota de Curso Longitudinal se aplicável */}
        {drawerOpen && maxLongStrokeMm > 0 && (
          <g>
            <line x1={sX(maxZ)} y1="18" x2={sX(rackLengthMm / 2)} y2="18" stroke={slideAccentColor} strokeWidth="1.2" markerStart="url(#arrowOrange)" markerEnd="url(#arrowOrange)" />
            <rect x={(sX(maxZ) + sX(rackLengthMm / 2)) / 2 - 42} y="10" width="84" height="13" fill={paperBg} />
            <text x={(sX(maxZ) + sX(rackLengthMm / 2)) / 2} y="20" fontSize="8.2" fontWeight="800" fill={slideAccentColor} textAnchor="middle">
              Curso: {maxLongStrokeMm} mm
            </text>
          </g>
        )}
      </g>

      {/* ════════════════════════════════════════════════════════════════
          5. CARIMBO OFICIAL DE ENGENHARIA (Title Block ABNT / ISO)
         ════════════════════════════════════════════════════════════════ */}
      <g transform="translate(665, 510)">
        <rect x="0" y="0" width="640" height="310" fill={isWhite ? '#f8fafc' : '#0f172a'} stroke={mainStroke} strokeWidth="2" />
        <line x1="0" y1="44" x2="640" y2="44" stroke={mainStroke} strokeWidth="1.5" />
        <line x1="0" y1="92" x2="640" y2="92" stroke={mainStroke} strokeWidth="1.5" />
        <line x1="0" y1="146" x2="640" y2="146" stroke={mainStroke} strokeWidth="1.5" />
        <line x1="0" y1="200" x2="640" y2="200" stroke={mainStroke} strokeWidth="1.5" />
        <line x1="0" y1="254" x2="640" y2="254" stroke={mainStroke} strokeWidth="1.5" />
        <line x1="320" y1="92" x2="320" y2="254" stroke={mainStroke} strokeWidth="1.5" />

        <text x="16" y="28" fontSize="12" fontWeight="900" fill={textColor}>
          DOBLÒ SOLAR EXPANDER — RACK DE TETO &amp; BANDEJAS SOLARES
        </text>

        <text x="16" y="62" fontSize="8.5" fontWeight="800" fill={slideAccentColor}>CONFIGURAÇÃO DOS NÍVEIS &amp; BANDEJAS:</text>
        <text x="16" y="79" fontSize="9.5" fontWeight="900" fill={slideAccentColor}>
          {levelsSummary} | {trays.length} bandeja(s) | Curso Máx: {maxStrokeMm}mm
        </text>

        <text x="16" y="112" fontSize="8" fontWeight="700" fill="#64748b">PAINEL SOLAR &amp; POTÊNCIA TOTAL:</text>
        <text x="16" y="130" fontSize="9.5" fontWeight="800" fill={dimColor}>
          {panelModel} ({panelWatts}W) — Total: {totalSolarWatts}W
        </text>

        <text x="334" y="112" fontSize="8" fontWeight="700" fill="#64748b">ESTRUTURA / PERFIL:</text>
        <text x="334" y="130" fontSize="9.2" fontWeight="800" fill={textColor}>
          {materialName}
        </text>

        <text x="16" y="166" fontSize="8" fontWeight="700" fill="#64748b">ENVELOPE TÉCNICO REAL (C×L×A):</text>
        <text x="16" y="184" fontSize="9.5" fontWeight="800" fill={textColor}>
          {rackLengthMm} × {rackWidthMm} × {totalHeightMm} mm
        </text>

        <text x="334" y="166" fontSize="8" fontWeight="700" fill="#64748b">PESO RACK + PAINÉIS + ACESSÓRIOS:</text>
        <text x="334" y="184" fontSize="9.5" fontWeight="800" fill={rackWeightTotalKg > 100 ? '#ef4444' : '#10b981'}>
          {rackWeightTotalKg} kg (Limite Dinâmico Teto: 100 kg)
        </text>

        <text x="16" y="220" fontSize="8" fontWeight="700" fill="#64748b">ACESSÓRIOS INTEGRADOS NO RACK:</text>
        <text x="16" y="238" fontSize="8.8" fontWeight="800" fill={textColor}>
          {extrasSummary}
        </text>

        <text x="334" y="220" fontSize="8" fontWeight="700" fill="#64748b">NORMA / PROJEÇÃO:</text>
        <text x="334" y="238" fontSize="8.8" fontWeight="800" fill={textColor}>
          NBR 10067 / 1º Diedro ISO 128
        </text>
        <g transform="translate(560, 212)">
          <line x1="-4" y1="11" x2="34" y2="11" stroke={centerLineColor} strokeWidth="0.75" strokeDasharray="4,2" />
          <polygon points="0,6 12,3 12,19 0,16" fill="none" stroke={textColor} strokeWidth="1" />
          <circle cx="23" cy="11" r="3.5" fill="none" stroke={textColor} strokeWidth="1" />
          <circle cx="23" cy="11" r="7" fill="none" stroke={textColor} strokeWidth="1" />
        </g>

        <text x="16" y="286" fontSize="8.5" fontWeight="600" fill="#64748b">
          APLICAÇÃO: FIAT DOBLÒ (LONGARINAS 1100mm ENTRE CENTROS | CARGA ESTÁTICA 300kg)
        </text>
        <text x="455" y="286" fontSize="8.5" fontWeight="800" fill={dimColor}>
          DESENHO PARAMÉTRICO — REV. 3.0
        </text>
      </g>
    </g>
  );
};
