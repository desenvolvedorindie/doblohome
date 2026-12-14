/**
 * Utilitários de extração, agrupamento e cálculo para filetes e fitas de cortiça emborrachada 1mm
 * utilizados no assentamento das placas solares, juntas de dilatação e isolamento galvânico/acústico.
 */
import * as THREE from 'three';

export interface CorkPieceItem {
  id: string;
  name: string;
  profileSpec: string;
  material: string;
  purpose: string;
  lengthMm: number;
  widthMm: number;
  thicknessMm: number;
  lengthM: number;
  widthM: number;
  thicknessM: number;
  areaM2: number;
  qty: number;
  totalLengthM: number;
  totalAreaM2: number;
  category: string;
  categoryKey: 'seating' | 'between_panels' | 'perimeter' | 'general';
  sourceMesh?: any;
}

export interface CorkCategoryGroup {
  name: string;
  categoryKey: 'seating' | 'between_panels' | 'perimeter' | 'general';
  description: string;
  items: CorkPieceItem[];
  totalPieces: number;
  totalLinearMeters: number;
  totalAreaM2: number;
}

export interface CorkCutSegment {
  pieceId: string;
  label: string;
  lengthMm: number;
  widthMm: number;
  color: string;
  pct: number;
  purpose: string;
  categoryKey: 'seating' | 'between_panels' | 'perimeter' | 'general';
}

export interface CorkRollPlan {
  rollIndex: number;
  rollLengthMm: number;
  usedMm: number;
  wasteMm: number;
  efficiencyPct: number;
  cutsCount: number;
  segments: CorkCutSegment[];
}

export interface CorkRollOptimizationResult {
  rollLengthM: number;
  rollLengthMm: number;
  totalRolls: number;
  totalLengthNeededM: number;
  totalRolledM: number;
  totalLeftoverM: number;
  overallEfficiencyPct: number;
  rolls: CorkRollPlan[];
}

export interface CorkSheetPlacedPiece {
  pieceId: string;
  label: string;
  xMm: number;
  yMm: number;
  lengthMm: number;
  widthMm: number;
  thicknessMm: number;
  color: string;
  purpose: string;
  categoryKey: 'seating' | 'between_panels' | 'perimeter' | 'general';
  partNote?: string;
}

export interface CorkSheetPlan {
  sheetIndex: number;
  sheetLengthMm: number;
  sheetWidthMm: number;
  usedAreaM2: number;
  sheetAreaM2: number;
  efficiencyPct: number;
  cutsCount: number;
  pieces: CorkSheetPlacedPiece[];
}

export interface CorkSheetOptimizationResult {
  sheetLengthMm: number;
  sheetWidthMm: number;
  totalSheets: number;
  totalAreaNeededM2: number;
  totalSheetAreaM2: number;
  totalWasteAreaM2: number;
  overallEfficiencyPct: number;
  splicedPiecesCount: number;
  sheets: CorkSheetPlan[];
}

/**
 * Otimiza o corte 2D de filetes/fitas de cortiça em folhas comerciais (ex.: 1000×500mm, 900×600mm).
 * Filetes maiores que o comprimento da folha são divididos automaticamente em trechos para emenda de topo.
 */
export function optimizeCorkSheetPlan(
  items: CorkPieceItem[],
  sheetLengthMm: number = 1000,
  sheetWidthMm: number = 500,
  kerfMm: number = 2
): CorkSheetOptimizationResult {
  const safeL = Math.max(100, Math.round(sheetLengthMm));
  const safeW = Math.max(100, Math.round(sheetWidthMm));
  // Respeita a orientação exata escolhida pelo usuário (permite girar a folha 90°)
  const maxSpan = safeL;
  const minSpan = safeW;

  const colorForCat = (cat: CorkPieceItem['categoryKey']) =>
    cat === 'seating'
      ? '#f59e0b'
      : cat === 'between_panels'
        ? '#38bdf8'
        : cat === 'perimeter'
          ? '#34d399'
          : '#a78bfa';

  type RawStrip = {
    pieceId: string;
    label: string;
    lengthMm: number;
    widthMm: number;
    thicknessMm: number;
    color: string;
    purpose: string;
    categoryKey: CorkPieceItem['categoryKey'];
    partNote?: string;
  };

  const strips: RawStrip[] = [];
  let splicedPiecesCount = 0;

  items.forEach((it) => {
    const pieceW = Math.max(5, Math.min(minSpan, Math.round(it.widthMm)));
    const color = colorForCat(it.categoryKey);
    for (let i = 0; i < it.qty; i++) {
      const totalL = Math.max(10, Math.round(it.lengthMm));
      if (totalL <= maxSpan) {
        strips.push({
          pieceId: `${it.id}_${i}`,
          label: it.name,
          lengthMm: totalL,
          widthMm: pieceW,
          thicknessMm: it.thicknessMm,
          color,
          purpose: it.purpose,
          categoryKey: it.categoryKey,
        });
      } else {
        splicedPiecesCount += 1;
        const partsCount = Math.ceil(totalL / maxSpan);
        let remaining = totalL;
        for (let p = 0; p < partsCount; p++) {
          const segL = Math.min(maxSpan, remaining);
          remaining -= segL;
          strips.push({
            pieceId: `${it.id}_${i}_p${p + 1}`,
            label: it.name,
            lengthMm: segL,
            widthMm: pieceW,
            thicknessMm: it.thicknessMm,
            color,
            purpose: it.purpose,
            categoryKey: it.categoryKey,
            partNote: `Emenda ${p + 1}/${partsCount}`,
          });
        }
      }
    }
  });

  // Ordena por largura decrescente (faixas paralelas com estilete) e depois comprimento decrescente
  strips.sort((a, b) => b.widthMm - a.widthMm || b.lengthMm - a.lengthMm);

  interface ShelfRow {
    yMm: number;
    rowHeightMm: number;
    usedXMm: number;
  }
  interface WorkingSheet {
    rows: ShelfRow[];
    usedYMm: number;
    pieces: CorkSheetPlacedPiece[];
  }

  const workingSheets: WorkingSheet[] = [];

  for (const strip of strips) {
    let placed = false;

    for (const sh of workingSheets) {
      // 1. Tenta encaixar em uma faixa (linha) já aberta com altura compatível
      for (const row of sh.rows) {
        if (strip.widthMm <= row.rowHeightMm) {
          const nextX = row.usedXMm > 0 ? row.usedXMm + kerfMm : 0;
          if (nextX + strip.lengthMm <= maxSpan) {
            sh.pieces.push({
              ...strip,
              xMm: nextX,
              yMm: row.yMm,
            });
            row.usedXMm = nextX + strip.lengthMm;
            placed = true;
            break;
          }
        }
      }
      if (placed) break;

      // 2. Tenta abrir uma nova faixa horizontal nesta folha
      const nextY = sh.usedYMm > 0 ? sh.usedYMm + kerfMm : 0;
      if (nextY + strip.widthMm <= minSpan) {
        const newRow: ShelfRow = {
          yMm: nextY,
          rowHeightMm: strip.widthMm,
          usedXMm: strip.lengthMm,
        };
        sh.rows.push(newRow);
        sh.usedYMm = nextY + strip.widthMm;
        sh.pieces.push({
          ...strip,
          xMm: 0,
          yMm: nextY,
        });
        placed = true;
        break;
      }
    }

    if (!placed) {
      workingSheets.push({
        rows: [{ yMm: 0, rowHeightMm: strip.widthMm, usedXMm: strip.lengthMm }],
        usedYMm: strip.widthMm,
        pieces: [
          {
            ...strip,
            xMm: 0,
            yMm: 0,
          },
        ],
      });
    }
  }

  const sheetAreaM2 = (maxSpan * minSpan) / 1_000_000;
  let totalUsedAreaM2 = 0;

  const sheets: CorkSheetPlan[] = workingSheets.map((ws, idx) => {
    const usedAreaM2 = ws.pieces.reduce((s, p) => s + (p.lengthMm * p.widthMm) / 1_000_000, 0);
    totalUsedAreaM2 += usedAreaM2;
    const efficiencyPct = sheetAreaM2 > 0 ? +((usedAreaM2 / sheetAreaM2) * 100).toFixed(1) : 0;
    return {
      sheetIndex: idx + 1,
      sheetLengthMm: maxSpan,
      sheetWidthMm: minSpan,
      usedAreaM2: +usedAreaM2.toFixed(4),
      sheetAreaM2: +sheetAreaM2.toFixed(4),
      efficiencyPct,
      cutsCount: ws.pieces.length,
      pieces: ws.pieces,
    };
  });

  const totalSheetAreaM2 = +(sheets.length * sheetAreaM2).toFixed(3);
  const totalAreaNeededM2 = +totalUsedAreaM2.toFixed(3);
  const totalWasteAreaM2 = +Math.max(0, totalSheetAreaM2 - totalAreaNeededM2).toFixed(3);
  const overallEfficiencyPct =
    totalSheetAreaM2 > 0 ? +((totalAreaNeededM2 / totalSheetAreaM2) * 100).toFixed(1) : 0;

  return {
    sheetLengthMm: maxSpan,
    sheetWidthMm: minSpan,
    totalSheets: sheets.length,
    totalAreaNeededM2,
    totalSheetAreaM2,
    totalWasteAreaM2,
    overallEfficiencyPct,
    splicedPiecesCount,
    sheets,
  };
}

export interface CorkStatsResult {
  totalPieces: number;
  totalLinearMeters: number;
  totalAreaM2: number;
  standardRolls5m: number;
  standardRolls10m: number;
  items: CorkPieceItem[];
  categories: CorkCategoryGroup[];
  rollPlan10m: CorkRollOptimizationResult;
  rollPlan5m: CorkRollOptimizationResult;
}

/**
 * Otimiza o plano de corte linear em rolos contínuos de fita de cortiça (1D bin-packing FFD)
 */
export function optimizeCorkRollPlan(items: CorkPieceItem[], rollLengthM: number = 10): CorkRollOptimizationResult {
  const rollLengthMm = Math.max(1000, Math.round(rollLengthM * 1000));
  const pieces: {
    pieceId: string;
    label: string;
    lengthMm: number;
    widthMm: number;
    purpose: string;
    categoryKey: 'seating' | 'between_panels' | 'perimeter' | 'general';
  }[] = [];

  items.forEach(it => {
    for (let i = 0; i < it.qty; i++) {
      pieces.push({
        pieceId: `${it.id}_${i}`,
        label: it.name,
        lengthMm: it.lengthMm,
        widthMm: it.widthMm,
        purpose: it.purpose,
        categoryKey: it.categoryKey
      });
    }
  });

  // Ordenação decrescente de comprimento (First-Fit Decreasing)
  pieces.sort((a, b) => b.lengthMm - a.lengthMm);

  const rolls: CorkRollPlan[] = [];
  pieces.forEach(p => {
    let placed = false;
    for (const r of rolls) {
      if (r.usedMm + p.lengthMm <= rollLengthMm) {
        const color =
          p.categoryKey === 'seating'
            ? '#f59e0b'
            : p.categoryKey === 'between_panels'
              ? '#38bdf8'
              : p.categoryKey === 'perimeter'
                ? '#34d399'
                : '#a78bfa';

        r.segments.push({
          pieceId: p.pieceId,
          label: p.label,
          lengthMm: p.lengthMm,
          widthMm: p.widthMm,
          purpose: p.purpose,
          categoryKey: p.categoryKey,
          color,
          pct: +(p.lengthMm / rollLengthMm * 100).toFixed(2)
        });
        r.usedMm += p.lengthMm;
        r.cutsCount += 1;
        placed = true;
        break;
      }
    }

    if (!placed) {
      const color =
        p.categoryKey === 'seating'
          ? '#f59e0b'
          : p.categoryKey === 'between_panels'
            ? '#38bdf8'
            : p.categoryKey === 'perimeter'
              ? '#34d399'
              : '#a78bfa';

      rolls.push({
        rollIndex: rolls.length + 1,
        rollLengthMm,
        usedMm: p.lengthMm,
        wasteMm: 0,
        efficiencyPct: 0,
        cutsCount: 1,
        segments: [{
          pieceId: p.pieceId,
          label: p.label,
          lengthMm: p.lengthMm,
          widthMm: p.widthMm,
          purpose: p.purpose,
          categoryKey: p.categoryKey,
          color,
          pct: +(p.lengthMm / rollLengthMm * 100).toFixed(2)
        }]
      });
    }
  });

  let totalUsedMm = 0;
  rolls.forEach(r => {
    r.wasteMm = Math.max(0, rollLengthMm - r.usedMm);
    r.efficiencyPct = +((r.usedMm / rollLengthMm) * 100).toFixed(1);
    totalUsedMm += r.usedMm;
  });

  const totalRolledM = +(rolls.length * rollLengthM).toFixed(2);
  const totalLengthNeededM = +(totalUsedMm / 1000).toFixed(2);
  const totalLeftoverM = +(totalRolledM - totalLengthNeededM).toFixed(2);
  const overallEfficiencyPct = rolls.length > 0
    ? +((totalUsedMm / (rolls.length * rollLengthMm)) * 100).toFixed(1)
    : 0;

  return {
    rollLengthM,
    rollLengthMm,
    totalRolls: rolls.length,
    totalLengthNeededM,
    totalRolledM,
    totalLeftoverM,
    overallEfficiencyPct,
    rolls
  };
}

/**
 * Extrai todas as peças e filetes de cortiça da cena 3D (userData.isCorkGasket === true)
 * ou gera a lista executiva a partir dos parâmetros do rack/placas solares.
 */
export function extractCorkStats(sceneManager?: any, fallbackConfig?: {
  panelLengthMm?: number;
  panelWidthMm?: number;
  hasAluminumFrame?: boolean;
  level1Panels?: number;
  level2Panels?: number;
  panelSpacingMm?: number;
  panelFrameGapMm?: number;
}): CorkStatsResult {
  const itemsMap = new Map<string, CorkPieceItem>();
  let totalPiecesCount = 0;
  let totalMetersCount = 0;
  let totalAreaCount = 0;

  // 1. Tenta extrair diretamente das malhas 3D em sceneManager.solarSystem.group
  if (sceneManager && sceneManager.solarSystem && sceneManager.solarSystem.group) {
    sceneManager.solarSystem.group.traverse((obj: any) => {
      if (!obj.isMesh || !obj.userData || !obj.userData.isCorkGasket) return;

      if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
      const bb = obj.geometry.boundingBox;
      const dx = bb ? Math.abs(bb.max.x - bb.min.x) : 0.03;
      const dy = bb ? Math.abs(bb.max.y - bb.min.y) : 0.001;
      const dz = bb ? Math.abs(bb.max.z - bb.min.z) : 0.5;
      const dims = [dx, dy, dz].sort((a, b) => b - a);

      const lengthM = dims[0];
      const widthM = dims[1];
      const thicknessM = dims[2];

      const lengthMm = Math.round(lengthM * 1000);
      const widthMm = Math.max(1, Math.round(widthM * 1000));
      const thicknessMm = Math.max(1, Math.round(thicknessM * 1000));

      const rawLabel = String(obj.userData.barLabel || 'Filete de Cortiça 1mm');
      const profileSpec = String(obj.userData.profileSpec || `Fita de Cortiça ${thicknessMm}mm × ${widthMm}mm`);
      const material = String(obj.userData.material || 'Cortiça Emborrachada Alta Densidade 1mm');
      const purpose = String(
        obj.userData.purpose ||
        'Amortecimento de vibrações veiculares e isolamento galvânico entre a moldura de alumínio e o rack de metalon'
      );

      let categoryKey: 'seating' | 'between_panels' | 'perimeter' | 'general' = 'general';
      let category = '🪵 Outros Filetes de Cortiça';

      if (rawLabel.includes('Assentamento')) {
        categoryKey = 'seating';
        category = '🪵 Assentamento de Placas & Isolamento Galvânico';
      } else if (rawLabel.includes('Entre Placas')) {
        categoryKey = 'between_panels';
        category = '↔️ Juntas de Dilatação Entre Placas Solares';
      } else if (rawLabel.includes('Placa-Estrutura')) {
        categoryKey = 'perimeter';
        category = '🔲 Juntas Perimetrais Placa-Estrutura';
      }

      const key = `${categoryKey}_${rawLabel}_${lengthMm}_${widthMm}_${thicknessMm}`;
      const areaM2 = +(lengthM * widthM).toFixed(4);

      if (itemsMap.has(key)) {
        const existing = itemsMap.get(key)!;
        existing.qty += 1;
        existing.totalLengthM = +(existing.totalLengthM + lengthM).toFixed(3);
        existing.totalAreaM2 = +(existing.totalAreaM2 + areaM2).toFixed(4);
      } else {
        itemsMap.set(key, {
          id: key,
          name: rawLabel,
          profileSpec,
          material,
          purpose,
          lengthMm,
          widthMm,
          thicknessMm,
          lengthM: +lengthM.toFixed(3),
          widthM: +widthM.toFixed(3),
          thicknessM: +thicknessM.toFixed(4),
          areaM2,
          qty: 1,
          totalLengthM: +lengthM.toFixed(3),
          totalAreaM2: areaM2,
          category,
          categoryKey,
          sourceMesh: obj
        });
      }

      totalPiecesCount += 1;
      totalMetersCount += lengthM;
      totalAreaCount += areaM2;
    });
  }

  // 2. Se a cena não possuir malhas ainda, calcula a partir do fallbackConfig nominal
  if (itemsMap.size === 0 && fallbackConfig) {
    const pL = (fallbackConfig.panelLengthMm || 1270) / 1000;
    const pW = (fallbackConfig.panelWidthMm || 676) / 1000;
    const hasFrame = fallbackConfig.hasAluminumFrame ?? true;
    const l1Panels = fallbackConfig.level1Panels ?? 2;
    const l2Panels = fallbackConfig.level2Panels ?? 2;
    const totalPanels = l1Panels + l2Panels;
    const spacingMm = fallbackConfig.panelSpacingMm || 1;
    const frameGapMm = fallbackConfig.panelFrameGapMm || 1;

    // A. Assentamento da moldura das placas
    if (hasFrame) {
      const frameW = 0.030; // 30mm
      const crossW = +(pW - 2 * frameW).toFixed(3);
      const lMm = Math.round(pL * 1000);
      const crossWMm = Math.round(crossW * 1000);

      // Longitudinais da moldura (2 por placa)
      const qtyLong = totalPanels * 2;
      const keyLong = `seating_long_${lMm}_30_1`;
      const areaLong = +(pL * frameW).toFixed(4);
      itemsMap.set(keyLong, {
        id: keyLong,
        name: 'Filete de Cortiça 1mm (Assentamento da Moldura na Estrutura - Lateral)',
        profileSpec: 'Fita de Cortiça Emborrachada 1mm × 30mm',
        material: 'Cortiça Emborrachada Alta Densidade 1mm',
        purpose: 'Amortecimento de vibrações veiculares e isolamento galvânico entre a moldura de alumínio e o rack de metalon',
        lengthMm: lMm,
        widthMm: 30,
        thicknessMm: 1,
        lengthM: pL,
        widthM: frameW,
        thicknessM: 0.001,
        areaM2: areaLong,
        qty: qtyLong,
        totalLengthM: +(pL * qtyLong).toFixed(3),
        totalAreaM2: +(areaLong * qtyLong).toFixed(4),
        category: '🪵 Assentamento de Placas & Isolamento Galvânico',
        categoryKey: 'seating'
      });
      totalPiecesCount += qtyLong;
      totalMetersCount += pL * qtyLong;
      totalAreaCount += areaLong * qtyLong;

      // Transversais da moldura (2 por placa)
      const qtyCross = totalPanels * 2;
      const keyCross = `seating_cross_${crossWMm}_30_1`;
      const areaCross = +(crossW * frameW).toFixed(4);
      itemsMap.set(keyCross, {
        id: keyCross,
        name: 'Filete de Cortiça 1mm (Assentamento da Moldura na Estrutura - Topo/Base)',
        profileSpec: 'Fita de Cortiça Emborrachada 1mm × 30mm',
        material: 'Cortiça Emborrachada Alta Densidade 1mm',
        purpose: 'Amortecimento de vibrações veiculares e isolamento galvânico entre a moldura de alumínio e o rack de metalon',
        lengthMm: crossWMm,
        widthMm: 30,
        thicknessMm: 1,
        lengthM: crossW,
        widthM: frameW,
        thicknessM: 0.001,
        areaM2: areaCross,
        qty: qtyCross,
        totalLengthM: +(crossW * qtyCross).toFixed(3),
        totalAreaM2: +(areaCross * qtyCross).toFixed(4),
        category: '🪵 Assentamento de Placas & Isolamento Galvânico',
        categoryKey: 'seating'
      });
      totalPiecesCount += qtyCross;
      totalMetersCount += crossW * qtyCross;
      totalAreaCount += areaCross * qtyCross;
    }

    // B. Juntas entre placas
    if (spacingMm > 0) {
      const activeLevels = [l1Panels, l2Panels].filter(p => p > 1);
      for (const count of activeLevels) {
        const seams = count - 1;
        const keySeam = `between_seam_${Math.round(pL * 1000)}_${spacingMm}_30`;
        const areaSeam = +(pL * 0.030).toFixed(4);
        itemsMap.set(keySeam, {
          id: keySeam,
          name: `Filete de Cortiça ${spacingMm}mm Entre Placas Solares`,
          profileSpec: `Fita de Cortiça ${spacingMm}mm × 30mm`,
          material: 'Cortiça Emborrachada',
          purpose: 'Junta de vedação acústica e anti-atrito entre as placas solares adjacentes, prevenindo atrito e ruídos com a vibração veicular',
          lengthMm: Math.round(pL * 1000),
          widthMm: 30,
          thicknessMm: spacingMm,
          lengthM: pL,
          widthM: 0.030,
          thicknessM: spacingMm / 1000,
          areaM2: areaSeam,
          qty: seams,
          totalLengthM: +(pL * seams).toFixed(3),
          totalAreaM2: +(areaSeam * seams).toFixed(4),
          category: '↔️ Juntas de Dilatação Entre Placas Solares',
          categoryKey: 'between_panels'
        });
        totalPiecesCount += seams;
        totalMetersCount += pL * seams;
        totalAreaCount += areaSeam * seams;
      }
    }

    // C. Juntas perimetrais placa-estrutura
    if (frameGapMm > 0) {
      const activeCount = (l1Panels > 0 ? 1 : 0) + (l2Panels > 0 ? 1 : 0);
      const totalW = pW * 2;
      const keyPerimL = `perim_lat_${Math.round(pL * 1000)}_${frameGapMm}_30`;
      const areaPerimL = +(pL * 0.030).toFixed(4);
      itemsMap.set(keyPerimL, {
        id: keyPerimL,
        name: `Filete de Cortiça ${frameGapMm}mm (Placa-Estrutura Lateral)`,
        profileSpec: `Fita de Cortiça ${frameGapMm}mm × 30mm`,
        material: 'Cortiça Emborrachada',
        purpose: 'Amortecimento de vibrações veiculares e isolamento acústico entre as placas e a estrutura de metalon',
        lengthMm: Math.round(pL * 1000),
        widthMm: 30,
        thicknessMm: frameGapMm,
        lengthM: pL,
        widthM: 0.030,
        thicknessM: frameGapMm / 1000,
        areaM2: areaPerimL,
        qty: activeCount * 2,
        totalLengthM: +(pL * activeCount * 2).toFixed(3),
        totalAreaM2: +(areaPerimL * activeCount * 2).toFixed(4),
        category: '🔲 Juntas Perimetrais Placa-Estrutura',
        categoryKey: 'perimeter'
      });
      totalPiecesCount += activeCount * 2;
      totalMetersCount += pL * activeCount * 2;
      totalAreaCount += areaPerimL * activeCount * 2;

      const keyPerimF = `perim_front_${Math.round(totalW * 1000)}_${frameGapMm}_30`;
      const areaPerimF = +(totalW * 0.030).toFixed(4);
      itemsMap.set(keyPerimF, {
        id: keyPerimF,
        name: `Filete de Cortiça ${frameGapMm}mm (Placa-Estrutura Dianteira/Traseira)`,
        profileSpec: `Fita de Cortiça ${frameGapMm}mm × 30mm`,
        material: 'Cortiça Emborrachada',
        purpose: 'Amortecimento de vibrações veiculares e isolamento acústico entre as placas e a estrutura de metalon',
        lengthMm: Math.round(totalW * 1000),
        widthMm: 30,
        thicknessMm: frameGapMm,
        lengthM: totalW,
        widthM: 0.030,
        thicknessM: frameGapMm / 1000,
        areaM2: areaPerimF,
        qty: activeCount * 2,
        totalLengthM: +(totalW * activeCount * 2).toFixed(3),
        totalAreaM2: +(areaPerimF * activeCount * 2).toFixed(4),
        category: '🔲 Juntas Perimetrais Placa-Estrutura',
        categoryKey: 'perimeter'
      });
      totalPiecesCount += activeCount * 2;
      totalMetersCount += totalW * activeCount * 2;
      totalAreaCount += areaPerimF * activeCount * 2;
    }
  }

  const items = Array.from(itemsMap.values()).sort((a, b) => b.lengthMm - a.lengthMm);

  // Agrupamento por categoria
  const catDefs: { key: 'seating' | 'between_panels' | 'perimeter' | 'general'; name: string; desc: string }[] = [
    {
      key: 'seating',
      name: '🪵 Assentamento de Placas & Isolamento Galvânico',
      desc: 'Filetes de 1mm colados sob o perímetro das molduras das placas solares. Impedem corrosão galvânica alumínio-aço e absorvem trepidação.'
    },
    {
      key: 'between_panels',
      name: '↔️ Juntas de Dilatação Entre Placas Solares',
      desc: 'Fitas verticais e horizontais inseridas no vão entre painéis adjacentes. Absorvem oscilação térmica e eliminam atrito direto placa-a-placa.'
    },
    {
      key: 'perimeter',
      name: '🔲 Juntas Perimetrais Placa-Estrutura',
      desc: 'Amortecimento perimetral entre as bordas externas das placas e as longarinas/travessas do rack ou gaveta móvel.'
    },
    {
      key: 'general',
      name: '🪵 Outros Filetes de Cortiça',
      desc: 'Demais vedações, calços e fitas de assentamento em cortiça de alta densidade.'
    }
  ];

  const categories: CorkCategoryGroup[] = catDefs
    .map(def => {
      const catItems = items.filter(it => it.categoryKey === def.key);
      const totalPieces = catItems.reduce((acc, it) => acc + it.qty, 0);
      const totalLinearMeters = +catItems.reduce((acc, it) => acc + it.totalLengthM, 0).toFixed(2);
      const totalAreaM2 = +catItems.reduce((acc, it) => acc + it.totalAreaM2, 0).toFixed(3);
      return {
        name: def.name,
        categoryKey: def.key,
        description: def.desc,
        items: catItems,
        totalPieces,
        totalLinearMeters,
        totalAreaM2
      };
    })
    .filter(cat => cat.items.length > 0);

  const roundedMeters = +totalMetersCount.toFixed(2);
  const roundedArea = +totalAreaCount.toFixed(3);
  const standardRolls5m = Math.max(1, Math.ceil(roundedMeters / 5));
  const standardRolls10m = Math.max(1, Math.ceil(roundedMeters / 10));

  const rollPlan10m = optimizeCorkRollPlan(items, 10);
  const rollPlan5m = optimizeCorkRollPlan(items, 5);

  return {
    totalPieces: totalPiecesCount,
    totalLinearMeters: roundedMeters,
    totalAreaM2: roundedArea,
    standardRolls5m,
    standardRolls10m,
    items,
    categories,
    rollPlan10m,
    rollPlan5m
  };
}
