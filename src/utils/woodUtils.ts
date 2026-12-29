import { groupProfilesByThickness, ProfileThicknessGroup, CutGroupThicknessSection } from './weldedJointsUtils';
import {
  InternalBoxItem,
  calculateVerticalLiftForce,
  getFoldingBracketForHeight,
  getUpperCabinetClosure
} from '../types';

export interface WoodCutGroup {
  key: string;
  label: string;
  lengthMm: number;
  widthMm: number;
  thicknessMm: number;
  lengthM: number;
  widthM: number;
  areaM2: number;
  qty: number;
  totalAreaM2: number;
  material: string;
  woodMaterial?: string;
  moduleName?: string;
  partType?: string;
  isPerforated?: boolean;
  holeDiameterMm?: number;
  spacingMm?: number;
  exclusionZones?: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>;
  hasCabinetExclusion?: boolean;
  isRearShelf?: boolean;
  isUpholstery?: boolean;
  hasCabinetCutout?: boolean;
  cutOutlineNorm?: Array<{ u: number; v: number }>;
}

export interface WoodGroupByCategory {
  key: string;
  woodMaterial: string;
  thicknessMm: number;
  totalPieces: number;
  totalAreaM2: number;
  estimatedSheets: number;
  isSolidWood?: boolean;
  barWidthMm?: number;
  totalLinearM?: number;
  barLengthM?: number;
  estimatedBars?: number;
  pieces: WoodCutGroup[];
}

export function isSolidWoodMaterial(woodMaterial?: string): boolean {
  if (!woodMaterial) return false;
  const lower = woodMaterial.toLowerCase();
  return (
    lower.includes('maciça') ||
    lower.includes('macica') ||
    lower.includes('barrote') ||
    lower.includes('sarrafo')
  );
}

export interface LinearBarCutSegment {
  id: string;
  pieceId: string;
  label: string;
  moduleName?: string;
  lengthMm: number;
  widthMm: number;
}

export interface LinearBarPlan {
  barIndex: number;
  barLengthMm: number;
  usedMm: number;
  wasteMm: number;
  efficiencyPct: number;
  segments: LinearBarCutSegment[];
}

/** Otimizador 1D (First-Fit Decreasing) para corte linear de barrotes de madeira maciça */
export function optimizeLinearBarCuts(
  pieces: LinearBarCutSegment[],
  barLengthMm = 3000,
  kerfMm = 3
): LinearBarPlan[] {
  const sorted = [...pieces].sort((a, b) => b.lengthMm - a.lengthMm);
  const bins: { usedMm: number; segments: LinearBarCutSegment[] }[] = [];

  for (const piece of sorted) {
    let placed = false;
    for (const bin of bins) {
      const needed = piece.lengthMm + (bin.segments.length > 0 ? kerfMm : 0);
      if (bin.usedMm + needed <= barLengthMm) {
        bin.segments.push(piece);
        bin.usedMm += needed;
        placed = true;
        break;
      }
    }
    if (!placed) {
      bins.push({ usedMm: piece.lengthMm, segments: [piece] });
    }
  }

  return bins.map((bin, idx) => {
    const effectiveBarLen = Math.max(barLengthMm, bin.usedMm);
    const wasteMm = Math.max(0, effectiveBarLen - bin.usedMm);
    const efficiencyPct = effectiveBarLen > 0 ? Math.round((bin.usedMm / effectiveBarLen) * 100) : 0;
    return {
      barIndex: idx + 1,
      barLengthMm: effectiveBarLen,
      usedMm: bin.usedMm,
      wasteMm,
      efficiencyPct,
      segments: bin.segments,
    };
  });
}

export interface BarCutGroup {
  key: string;
  label: string;
  profileSpec: string;
  lengthMm: number;
  lengthM: number;
  qty: number;
  totalLengthM: number;
}

export interface ProfileSummary {
  profileSpec: string;
  pieces: number;
  totalMeters: number;
  bars6m: number;
  bars3m: number;
}

/**
 * Sanitiza o nome de peças de estofaria/almofada para remover prefixos de marcenaria,
 * emojis de madeira (🪵/📦) ou nomes de gavetões herdados da caixa.
 */
export function sanitizeUpholsteryLabel(raw: string): string {
  if (!raw) return 'Almofada de Espuma D33';
  let cleaned = raw
    // Remove emojis e caracteres especiais iniciais
    .replace(/^[\s\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]+/u, '')
    .trim();

  // Se houver separador " • " e o lado esquerdo for nome de caixa/gavetão/módulo (não começa com "Almofada"), descarta o lado esquerdo
  if (cleaned.includes('•') && !cleaned.toLowerCase().startsWith('almofada')) {
    const parts = cleaned.split('•');
    if (parts.length >= 2) {
      cleaned = parts.slice(1).join('•').trim();
    }
  }

  // Remove dimensões redundantes como "(388×1259×80mm)", pois as dimensões já têm coluna própria
  cleaned = cleaned.replace(/\s*\(\d+\s*[×xX*]\s*\d+\s*[×xX*]\s*\d+\s*mm\)/gi, '').trim();

  // Remove redundâncias de palavras "Colchão Colchão" ou "Colchão Almofada"
  cleaned = cleaned.replace(/^Colchão\s+(?=Almofada)/i, '');
  cleaned = cleaned.replace(/^Colchão\s+/i, '');

  if (!cleaned.toLowerCase().includes('almofada')) {
    cleaned = `Almofada ${cleaned}`;
  }

  return cleaned.trim();
}

/**
 * Sanitiza o módulo de estofaria para garantir que peças de colchão não fiquem
 * associadas a nomes como "Gavetão Mantimentos", "Madeira" ou ícones de marcenaria.
 */
export function sanitizeUpholsteryModuleName(rawModuleName: string): string {
  if (
    !rawModuleName ||
    rawModuleName.includes('Gavetão') ||
    rawModuleName.includes('🪵') ||
    rawModuleName.includes('Armário') ||
    rawModuleName.includes('Gaveta') ||
    rawModuleName.includes('Mantimentos')
  ) {
    return '🛏️ Cama Retrátil / Sofá-Cama';
  }
  let cleaned = rawModuleName.replace(/^[\s🪵📦🍳🪚]+/u, '').trim();
  if (!cleaned.startsWith('🛏️')) {
    cleaned = `🛏️ ${cleaned}`;
  }
  return cleaned;
}

/**
 * Extrai todas as peças e chapas de madeira dos módulos internos do campervan
 * a partir do sceneManager.internalBoxesBuilder.
 */
export function extractWoodCutGroups(sceneManager: any): {
  totalPieces: number;
  totalAreaM2: number;
  standardSheets: number;
  cutGroups: WoodCutGroup[];
} {
  const groupsMap = new Map<string, WoodCutGroup>();
  let totalPieces = 0;
  let totalAreaM2 = 0;

  if (sceneManager && sceneManager.internalBoxesBuilder) {
    sceneManager.internalBoxesBuilder.group.traverse((obj: any) => {
      const isWood = Boolean(obj.userData?.isWoodPart);
      const isUpholstery = Boolean(obj.userData?.isUpholstery);
      if (!obj.isMesh || !obj.userData || (!isWood && !isUpholstery)) return;
      if (obj.userData.isInternalBoxHitbox) return;
      if (obj.userData.isFoldedSofaVisual) return;
      if (obj.userData.partType === 'cutting_board') return;

      if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
      const bb = obj.geometry.boundingBox;
      const dx = Number(obj.userData.dimW) || (bb ? Math.abs(bb.max.x - bb.min.x) : 0.05);
      const dy = Number(obj.userData.dimH) || (bb ? Math.abs(bb.max.y - bb.min.y) : 0.015);
      const dz = Number(obj.userData.dimL) || (bb ? Math.abs(bb.max.z - bb.min.z) : 0.05);
      const dims = [dx, dy, dz].sort((a, b) => b - a);

      const lengthM = dims[0];
      const widthM = Math.max(0.015, dims[1]);
      const thicknessM = Math.max(0.003, dims[2]);
      const areaM2 = lengthM * widthM;

      const lengthMm = Math.round(lengthM * 1000);
      const widthMm = Math.round(widthM * 1000);
      const thicknessMm = Number(obj.userData.thicknessMm) || Math.round(thicknessM * 1000);
      const isPerforated = Boolean(obj.userData.isPerforated);
      const hasCabinetExclusion = Boolean(obj.userData.hasCabinetExclusion);
      const isRearShelf = Boolean(obj.userData.isRearShelf);
      const hasCabinetCutout = Boolean(obj.userData.hasCabinetCutout);

      const woodMaterial = isUpholstery
        ? String(obj.userData.woodMaterial || 'Espuma D33 (Colchão)')
        : String(
          obj.userData.woodMaterial ||
          (obj.userData.material?.includes('MDF')
            ? 'MDF Branco Ultra'
            : obj.userData.material?.includes('Maciça')
              ? 'Madeira Nobre Maciça'
              : 'Compensado Naval')
        );

      const moduleName = isUpholstery
        ? sanitizeUpholsteryModuleName(String(obj.userData.moduleName || ''))
        : String(obj.userData.moduleName || '');
      const partType = isUpholstery ? 'upholstery' : String(obj.userData.partType || '');
      const holeDiameterMm = obj.userData.holeDiameterMm ? Number(obj.userData.holeDiameterMm) : 40;
      const spacingMm = obj.userData.spacingMm ? Number(obj.userData.spacingMm) : 85;
      const exclusionZones = obj.userData.exclusionZones || undefined;

      let rawLabel = String(obj.userData.partLabel || obj.userData.name || `${isUpholstery ? 'Almofada Colchão' : 'Chapa'} ${woodMaterial} ${thicknessMm}mm`)
        .replace(/\s*\(#\d+\)/g, '')
        .replace(/\s+#\d+/g, '')
        .trim();

      if (partType === 'slat' && (rawLabel.includes('Ripa Fixa') || rawLabel.includes('ripa fixa'))) {
        rawLabel = moduleName ? `${moduleName} • Ripa Fixa do Estrado (${lengthMm}×${widthMm}×${thicknessMm}mm)` : `Ripa Fixa do Estrado (${lengthMm}×${widthMm}×${thicknessMm}mm)`;
      } else if (partType === 'slat' && (rawLabel.includes('Ripa Móvel') || rawLabel.includes('ripa móvel') || rawLabel.includes('Ripa Movel'))) {
        rawLabel = moduleName ? `${moduleName} • Ripa Móvel do Estrado (${lengthMm}×${widthMm}×${thicknessMm}mm)` : `Ripa Móvel do Estrado (${lengthMm}×${widthMm}×${thicknessMm}mm)`;
      } else if (partType === 'leg') {
        const isHinged = Boolean(obj.userData.isHingedBed) ||
          rawLabel.includes('Cama Dobradiça') ||
          rawLabel.includes('Dobradiça') ||
          String(obj.userData.partLabel || '').includes('Cama Dobradiça') ||
          String(obj.userData.partLabel || '').includes('Dobradiça');

        if (isHinged) {
          rawLabel = moduleName
            ? `${moduleName} • Cama Dobradiça - Pé Articulado (${lengthMm}×${widthMm}×${thicknessMm}mm)`
            : `Cama Dobradiça - Pé Articulado (${lengthMm}×${widthMm}×${thicknessMm}mm)`;
        } else {
          rawLabel = moduleName
            ? `${moduleName} • Pé de Apoio Articulado (${lengthMm}×${widthMm}×${thicknessMm}mm)`
            : `Pé de Apoio Articulado (${lengthMm}×${widthMm}×${thicknessMm}mm)`;
        }
      }
      const label = isUpholstery ? sanitizeUpholsteryLabel(rawLabel) : rawLabel;
      const material = isUpholstery
        ? String(obj.userData.material || 'Espuma D33 Revestida em Tecido Impermeável')
        : String(obj.userData.material || `${woodMaterial} ${thicknessMm}mm Impermeabilizado`);

      totalPieces += 1;
      totalAreaM2 += areaM2;

      const key = `${woodMaterial}__${thicknessMm}__${label}__${widthMm}x${lengthMm}${isPerforated ? '__perf' : ''}${hasCabinetExclusion ? '__cabex' : ''}${hasCabinetCutout ? '__cutout' : ''}${isRearShelf ? '__shelf' : ''}`;
      const existing = groupsMap.get(key);
      if (existing) {
        existing.qty += 1;
        existing.totalAreaM2 += areaM2;
      } else {
        groupsMap.set(key, {
          key,
          label,
          lengthMm,
          widthMm,
          thicknessMm,
          lengthM,
          widthM,
          areaM2,
          qty: 1,
          totalAreaM2: areaM2,
          material,
          woodMaterial,
          moduleName,
          partType,
          isPerforated,
          holeDiameterMm,
          spacingMm,
          exclusionZones,
          hasCabinetExclusion,
          isRearShelf,
          isUpholstery,
          hasCabinetCutout,
          cutOutlineNorm: obj.userData.cutOutlineNorm
        });
      }
    });
  }

  const cutGroups = Array.from(groupsMap.values()).sort((a, b) => {
    if (Math.abs(b.totalAreaM2 - a.totalAreaM2) > 0.0001) return b.totalAreaM2 - a.totalAreaM2;
    if (b.lengthMm !== a.lengthMm) return b.lengthMm - a.lengthMm;
    return a.label.localeCompare(b.label);
  });

  const woodArea = cutGroups.filter(g => !g.isUpholstery).reduce((acc, g) => acc + g.totalAreaM2, 0);
  const standardSheets = Math.max(1, Math.ceil((woodArea * 1.10) / 2.977));

  return {
    totalPieces,
    totalAreaM2,
    standardSheets,
    cutGroups
  };
}

/**
 * Agrupa as peças de madeira por [Tipo de Madeira] + [Espessura] estilo Corte Cloud.
 * Peças de Madeira Maciça são agrupadas como barrotes lineares por [Seção Largura × Espessura].
 */
export function groupWoodCutPieces(cutGroups: WoodCutGroup[]): WoodGroupByCategory[] {
  const map = new Map<string, WoodGroupByCategory>();

  cutGroups.forEach((group) => {
    const woodMat = group.woodMaterial || 'Compensado Naval';
    const thick = group.thicknessMm || 15;
    const isSolid = isSolidWoodMaterial(woodMat);
    const sectionWidthMm = isSolid ? Math.round(Math.min(group.lengthMm, group.widthMm)) : undefined;
    const cutLengthMm = isSolid ? Math.round(Math.max(group.lengthMm, group.widthMm)) : 0;
    const key = isSolid ? `${woodMat}__${sectionWidthMm}x${thick}` : `${woodMat}__${thick}`;

    if (!map.has(key)) {
      map.set(key, {
        key,
        woodMaterial: woodMat,
        thicknessMm: thick,
        totalPieces: 0,
        totalAreaM2: 0,
        estimatedSheets: 0,
        isSolidWood: isSolid,
        barWidthMm: sectionWidthMm,
        totalLinearM: 0,
        barLengthM: isSolid ? 3.0 : undefined,
        estimatedBars: isSolid ? 0 : undefined,
        pieces: []
      });
    }

    const cat = map.get(key)!;
    cat.pieces.push(group);
    cat.totalPieces += group.qty;
    cat.totalAreaM2 += group.totalAreaM2;
    if (isSolid) {
      cat.totalLinearM = +((cat.totalLinearM || 0) + (cutLengthMm * group.qty) / 1000).toFixed(3);
    }
  });

  const result = Array.from(map.values());
  result.forEach((cat) => {
    if (cat.isSolidWood) {
      const barLengthMm = Math.round((cat.barLengthM || 3.0) * 1000);
      const flatSegments: LinearBarCutSegment[] = [];
      cat.pieces.forEach((p) => {
        const segLen = Math.round(Math.max(p.lengthMm, p.widthMm));
        const segW = Math.round(Math.min(p.lengthMm, p.widthMm));
        for (let i = 0; i < p.qty; i++) {
          flatSegments.push({
            id: `${p.key}_${i}`,
            pieceId: p.key,
            label: p.label,
            moduleName: p.moduleName,
            lengthMm: segLen,
            widthMm: segW,
          });
        }
      });
      const plans = optimizeLinearBarCuts(flatSegments, barLengthMm, 3);
      cat.estimatedBars = Math.max(1, plans.length);
      cat.estimatedSheets = cat.estimatedBars;
      cat.totalLinearM = +(cat.totalLinearM || 0).toFixed(2);
      return;
    }

    const isFoam = cat.woodMaterial.includes('Espuma') || cat.pieces.some(p => p.isUpholstery);
    const sheetArea = isFoam ? 1.90 * 1.40 : cat.woodMaterial.includes('MDF') ? 2.75 * 1.83 : 2.44 * 1.22;
    const wasteFactor = isFoam ? 1.15 : 1.10;
    cat.estimatedSheets = Math.max(1, Math.ceil((cat.totalAreaM2 * wasteFactor) / sheetArea));
  });

  return result.sort((a, b) => {
    if (a.woodMaterial !== b.woodMaterial) return a.woodMaterial.localeCompare(b.woodMaterial);
    if (a.thicknessMm !== b.thicknessMm) return b.thicknessMm - a.thicknessMm;
    return (b.barWidthMm || 0) - (a.barWidthMm || 0);
  });
}

export type UpholsteryFabricId =
  | 'acquablock'
  | 'suede'
  | 'facto'
  | 'nautico'
  | 'lona_algodao'
  | 'oxford_impermeavel';

export interface UpholsteryFabricSpec {
  id: UpholsteryFabricId;
  name: string;
  rollWidthM: number; // Largura útil do rolo de tecido (ex: 1.40m ou 1.50m)
  seamAllowanceMm: number; // Margem de costura recomendada por lado (ex: 15mm ou 20mm)
  wasteFactor: number; // Fator de perda de corte e sentido do fio/estampa (ex: 1.12 a 1.18)
  waterproofLevel: string;
  zipperRecommendedMm: number; // Zíper embutido por almofada
  notes: string;
}

export const UPHOLSTERY_FABRIC_SPECS: UpholsteryFabricSpec[] = [
  {
    id: 'acquablock',
    name: 'Acquablock (Karsten Impermeável)',
    rollWidthM: 1.40,
    seamAllowanceMm: 15,
    wasteFactor: 1.12,
    waterproofLevel: '💧 Hidrorrepelente Antimofo / UV',
    zipperRecommendedMm: 50,
    notes: 'Rolo padrão 1,40m • Ideal para campervan (fácil limpeza, respirável e resistente a respingos)'
  },
  {
    id: 'suede',
    name: 'Suede Aveludado Automotivo / Estofaria',
    rollWidthM: 1.40,
    seamAllowanceMm: 15,
    wasteFactor: 1.15,
    waterproofLevel: '🛋️ Toque Macio Conforto Térmico',
    zipperRecommendedMm: 50,
    notes: 'Rolo 1,40m • Exige corte no mesmo sentido do pelo (fio) para não dar diferença de tonalidade'
  },
  {
    id: 'facto',
    name: 'Facto / Couríssimo Automotivo Premium',
    rollWidthM: 1.40,
    seamAllowanceMm: 15,
    wasteFactor: 1.12,
    waterproofLevel: '🛡️ 100% Impermeável Lavável',
    zipperRecommendedMm: 50,
    notes: 'Rolo 1,40m • Alta resistência à abrasão; recomenda-se tela aerada (spacer) no fundo para respiro da espuma'
  },
  {
    id: 'nautico',
    name: 'Tecido Náutico Sintético c/ Proteção UV',
    rollWidthM: 1.40,
    seamAllowanceMm: 18,
    wasteFactor: 1.14,
    waterproofLevel: '⚓ 100% Impermeável Antimofo Marítimo',
    zipperRecommendedMm: 60,
    notes: 'Rolo 1,40m • Costura reforçada com linha de nylon plastificada resistente a umidade extrema e maresia'
  },
  {
    id: 'lona_algodao',
    name: 'Lona de Algodão Encerada / Sarja Pesada',
    rollWidthM: 1.50,
    seamAllowanceMm: 20,
    wasteFactor: 1.15,
    waterproofLevel: '🏕️ Respirável Rústico Overland (Alta Gramatura)',
    zipperRecommendedMm: 50,
    notes: 'Rolo 1,50m • Muito fresca no calor e super resistente a rasgos; considerar ~3% de pré-encolhimento'
  },
  {
    id: 'oxford_impermeavel',
    name: 'Oxford Impermeável Resinada / Ripstop 600D',
    rollWidthM: 1.50,
    seamAllowanceMm: 15,
    wasteFactor: 1.10,
    waterproofLevel: '☔ Impermeável Leve de Secagem Rápida',
    zipperRecommendedMm: 40,
    notes: 'Rolo 1,50m • Ótimo custo-benefício, leve, não desfia fácil e aproveitamento excelente na largura 1,50m'
  }
];

export interface CushionCoverBreakdown {
  key: string;
  label: string;
  qty: number;
  lengthMm: number;
  widthMm: number;
  thicknessMm: number;
  topBottomAreaM2: number;  // 2 × (L × W) - Tampo Superior + Tampo Inferior
  sidesStripAreaM2: number; // 2 × (L + W) × H - Faixas Laterais (Fole /Caixa)
  netSurfaceAreaM2: number; // Área líquida total dos 6 planos da almofada (por unidade)
  cutAreaWithSeamM2: number; // Área de corte incluindo margem de costura nas 6 faces (por unidade)
  totalNetAreaM2: number;   // Multiplicado pela quantidade (qty)
  totalCutAreaM2: number;   // Multiplicado pela quantidade (qty)
  zipperLengthM: number;    // Comprimento de zíper (L + 10cm de virada nas pontas) × qty
}

export interface FabricEstimateRow {
  fabric: UpholsteryFabricSpec;
  totalCutAreaWithWasteM2: number; // Área total de corte com margem de costura + fator de perda
  linearMetersNeeded: number;      // Metros lineares de compra (totalCutAreaWithWasteM2 / rollWidthM)
  recommendedBuyMeters: number;    // Arredondado para cima a cada 0.1m (ou 0.5m comercial)
}

export interface UpholsteryStats {
  totalPieces: number;
  totalAreaM2: number; // Área projetada na planta (1 face / base da espuma)
  totalVolumeLiters: number;
  estimatedSheets1900: number; // Bloco padrão 1.90m x 1.40m
  cushions: WoodCutGroup[];
  // Estatísticas de cobertura têxtil (6 planos das almofadas: tampo + fundo + 4 faixas laterais)
  totalTopBottomAreaM2: number;
  totalSidesAreaM2: number;
  totalSurfaceNetAreaM2: number; // Soma exata dos 6 planos de todas as almofadas
  totalCutAreaWithSeamM2: number; // Com margem de costura de 15mm em cada peça
  totalZipperMeters: number;
  cushionBreakdowns: CushionCoverBreakdown[];
  fabricEstimates: FabricEstimateRow[];
}

/**
 * Extrai resumo específico de espumas/estofarias (colchão campervan)
 * e calcula a cobertura completa dos planos (6 faces por almofada) para os tecidos:
 * Acquablock, Suede, Facto, Tecidos Náuticos, Lona de Algodão e Oxford Impermeável.
 */
export function extractUpholsteryStats(cutGroups: WoodCutGroup[]): UpholsteryStats {
  const cushions = cutGroups.filter(g => g.isUpholstery);
  const totalPieces = cushions.reduce((acc, c) => acc + c.qty, 0);
  const totalAreaM2 = cushions.reduce((acc, c) => acc + c.totalAreaM2, 0);
  const totalVolumeLiters = cushions.reduce(
    (acc, c) => acc + (c.totalAreaM2 * (c.thicknessMm / 1000) * 1000),
    0
  );
  // Bloco de espuma padrão 1.90m x 1.40m = 2.66 m²
  const estimatedSheets1900 = Math.max(totalPieces > 0 ? 1 : 0, Math.ceil((totalAreaM2 * 1.15) / 2.66));

  const defaultSeamM = 0.015; // 15mm (1,5 cm) de margem de costura para cada lado das partes cortadas
  let totalTopBottomAreaM2 = 0;
  let totalSidesAreaM2 = 0;
  let totalSurfaceNetAreaM2 = 0;
  let totalCutAreaWithSeamM2 = 0;
  let totalZipperMeters = 0;

  const cushionBreakdowns: CushionCoverBreakdown[] = cushions.map((c) => {
    const Lm = c.lengthMm / 1000;
    const Wm = c.widthMm / 1000;
    const Hm = (c.thicknessMm || 80) / 1000;

    // 1. Área líquida dos 6 planos da almofada (1 unidade):
    // Tampo Superior + Tampo Inferior = 2 × (L × W)
    const topBottomAreaM2 = 2 * (Lm * Wm);
    // 4 Faixas Laterais (Fole perimetral) = 2 × (L + W) × H
    const sidesStripAreaM2 = 2 * (Lm + Wm) * Hm;
    const netSurfaceAreaM2 = topBottomAreaM2 + sidesStripAreaM2;

    // 2. Área de corte dos moldes com margem de costura (1,5cm para cada lado = +3cm em cada dimensão):
    const cutTopBottom = 2 * ((Lm + 2 * defaultSeamM) * (Wm + 2 * defaultSeamM));
    const cutSides =
      2 * ((Lm + 2 * defaultSeamM) * (Hm + 2 * defaultSeamM)) +
      2 * ((Wm + 2 * defaultSeamM) * (Hm + 2 * defaultSeamM));
    const cutAreaWithSeamM2 = cutTopBottom + cutSides;

    const totalNet = netSurfaceAreaM2 * c.qty;
    const totalCut = cutAreaWithSeamM2 * c.qty;
    // Zíper instalado na face maior + 10cm virando nas quinas para facilitar vestir a espuma
    const zipperLengthM = (Lm + 0.10) * c.qty;

    totalTopBottomAreaM2 += topBottomAreaM2 * c.qty;
    totalSidesAreaM2 += sidesStripAreaM2 * c.qty;
    totalSurfaceNetAreaM2 += totalNet;
    totalCutAreaWithSeamM2 += totalCut;
    totalZipperMeters += zipperLengthM;

    return {
      key: c.key,
      label: c.label,
      qty: c.qty,
      lengthMm: c.lengthMm,
      widthMm: c.widthMm,
      thicknessMm: c.thicknessMm || 80,
      topBottomAreaM2,
      sidesStripAreaM2,
      netSurfaceAreaM2,
      cutAreaWithSeamM2,
      totalNetAreaM2: totalNet,
      totalCutAreaM2: totalCut,
      zipperLengthM
    };
  });

  // 3. Cálculo específico para cada tipo de tecido (Acquablock, Suede, Facto, Náutico, Lona de Algodão, Oxford Impermeável)
  const fabricEstimates: FabricEstimateRow[] = UPHOLSTERY_FABRIC_SPECS.map((fabric) => {
    const seamM = fabric.seamAllowanceMm / 1000;
    let fabricRawCutAreaM2 = 0;

    cushions.forEach((c) => {
      const Lm = c.lengthMm / 1000;
      const Wm = c.widthMm / 1000;
      const Hm = (c.thicknessMm || 80) / 1000;

      const cTopBottom = 2 * ((Lm + 2 * seamM) * (Wm + 2 * seamM));
      const cSides =
        2 * ((Lm + 2 * seamM) * (Hm + 2 * seamM)) +
        2 * ((Wm + 2 * seamM) * (Hm + 2 * seamM));
      fabricRawCutAreaM2 += (cTopBottom + cSides) * c.qty;
    });

    const totalCutAreaWithWasteM2 = fabricRawCutAreaM2 * fabric.wasteFactor;
    const linearMetersNeeded = totalCutAreaWithWasteM2 / fabric.rollWidthM;
    const recommendedBuyMeters = Math.ceil(linearMetersNeeded * 10) / 10;

    return {
      fabric,
      totalCutAreaWithWasteM2,
      linearMetersNeeded,
      recommendedBuyMeters
    };
  });

  return {
    totalPieces,
    totalAreaM2,
    totalVolumeLiters,
    estimatedSheets1900,
    cushions,
    totalTopBottomAreaM2,
    totalSidesAreaM2,
    totalSurfaceNetAreaM2,
    totalCutAreaWithSeamM2,
    totalZipperMeters,
    cushionBreakdowns,
    fabricEstimates
  };
}

export interface MetalonCapSummary {
  sizeSpec: '40x40' | '30x30';
  sizeMm: number;
  label: string;
  qty: number;
  purpose: string;
}

export interface RackHardwareSummary {
  name: string;
  spec: string;
  qty: number;
  purpose: string;
  icon?: string;
}

/**
 * Extrai todas as barras metálicas estruturais (Perfis T-Slot / Metalon / Trilhos de Janela), ferragens e CAPs / Ponteiras
 */
export function extractBarStats(sceneManager: any): {
  totalPieces: number;
  totalMeters: number;
  totalBars6m: number;
  cutGroups: BarCutGroup[];
  profileSummaries: ProfileSummary[];
  thicknessGroups: ProfileThicknessGroup[];
  cutThicknessGroups: CutGroupThicknessSection[];
  metalonCaps: MetalonCapSummary[];
  totalCaps: number;
  rackHardware: RackHardwareSummary[];
} {
  const groupsMap = new Map<string, BarCutGroup>();
  const profileMap = new Map<string, ProfileSummary>();
  const capCounts: Record<'40x40' | '30x30', number> = { '40x40': 0, '30x30': 0 };
  let windowRollersCount = 0;
  let threeBoltsGuidesCount = 0;
  let windowRailsCount = 0;
  let heavyDutySlidesCount = 0;
  let heavyDutyLocksCount = 0;
  let heavyDutyBallBearingsCount = 0;
  let totalPieces = 0;
  let totalMeters = 0;

  if (sceneManager && sceneManager.solarSystem) {
    const cargoDisabled = !sceneManager.solarSystem.cargoBoxConfig?.enabled;
    const cargoGroup = sceneManager.solarSystem.cargoBoxSystem?.group;

    sceneManager.solarSystem.group.traverse((obj: any) => {
      // Coleta ferragens móveis (Roldanas de Janela, Parafusos Guia de 3 Parafusos, ou Travas Heavy Duty)
      if (obj.userData?.isThreeBoltsSlide && obj.userData?.isHardware) {
        threeBoltsGuidesCount += 1;
      } else if (obj.userData?.isWindowRoller) {
        windowRollersCount += 1;
      }
      if (obj.userData?.isHeavyDutyLock) {
        heavyDutyLocksCount += 1;
      }
      if (obj.userData?.isHeavyDutyBallBearing) {
        heavyDutyBallBearingsCount += 1;
      }

      if (!obj.isMesh || !obj.userData || !obj.userData.isBar) return;

      if (cargoDisabled && cargoGroup) {
        let p = obj.parent;
        while (p) {
          if (p === cargoGroup) return;
          p = p.parent;
        }
      }

      if (obj.userData?.isHeavyDutySlide && obj.userData?.isRailGuide) {
        heavyDutySlidesCount += 1;
      }

      if (obj.userData?.isWindowRail || (obj.userData?.isRailGuide && String(obj.userData?.barLabel).includes('Trilho de Janela'))) {
        windowRailsCount += 1;
      }

      const lengthM = Number(obj.userData.barLength) || 0;
      const lengthMm = Math.round(lengthM * 1000);
      const rawLabel = String(obj.userData.barLabel || 'Barra Estrutural')
        .replace(/\s*\(#\d+\)/g, '')
        .trim();
      const profileSpec = String(obj.userData.profileSpec || 'Perfil Estrutural');

      // Conta CAPs/Ponteiras anexados diretamente neste perfil 3D
      if (Array.isArray(obj.children)) {
        obj.children.forEach((child: any) => {
          if (child?.name === 'MetalonCapMesh' || child?.userData?.isMetalonCap) {
            const capSizeMm = Number(child.userData?.capSizeMm) || (profileSpec.includes('40') || profileSpec.includes('1 ½') ? 40 : 30);
            const sizeKey: '40x40' | '30x30' = capSizeMm >= 35 ? '40x40' : '30x30';
            capCounts[sizeKey] += 1;
          }
        });
      }

      totalPieces += 1;
      totalMeters += lengthM;

      const key = `${profileSpec}__${rawLabel}__${lengthMm}`;
      const existing = groupsMap.get(key);
      if (existing) {
        existing.qty += 1;
        existing.totalLengthM += lengthM;
      } else {
        groupsMap.set(key, {
          key,
          label: rawLabel,
          profileSpec,
          lengthMm,
          lengthM,
          qty: 1,
          totalLengthM: lengthM
        });
      }

      const pSum = profileMap.get(profileSpec);
      if (pSum) {
        pSum.pieces += 1;
        pSum.totalMeters += lengthM;
      } else {
        profileMap.set(profileSpec, {
          profileSpec,
          pieces: 1,
          totalMeters: lengthM,
          bars6m: 0,
          bars3m: 0
        });
      }
    });
  }

  const cutGroups = Array.from(groupsMap.values()).sort((a, b) => {
    if (b.lengthMm !== a.lengthMm) return b.lengthMm - a.lengthMm;
    return a.label.localeCompare(b.label);
  });

  const profileSummaries = Array.from(profileMap.values())
    .map((p) => ({
      ...p,
      bars6m: Math.max(1, Math.ceil((p.totalMeters * 1.05) / 6.0)),
      bars3m: Math.max(1, Math.ceil((p.totalMeters * 1.05) / 3.0))
    }))
    .sort((a, b) => b.totalMeters - a.totalMeters);

  const totalBars6m = profileSummaries
    .filter((p) =>
      p.profileSpec.includes('T-Slot') ||
      p.profileSpec.includes('Metalon') ||
      p.profileSpec.includes('Tubo Retangular') ||
      p.profileSpec.includes('Tubo Telescópico') ||
      p.profileSpec.includes('Perfil Alumínio') ||
      p.profileSpec.includes('Perfil U') ||
      p.profileSpec.includes('Trilho')
    )
    .reduce((acc, p) => acc + p.bars6m, 0);

  const { thicknessGroups, cutThicknessGroups } = groupProfilesByThickness(profileSummaries, cutGroups);

  const metalonCaps: MetalonCapSummary[] = [];
  if (capCounts['40x40'] > 0) {
    metalonCaps.push({
      sizeSpec: '40x40',
      sizeMm: 40,
      label: 'CAP / Ponteira Plástica 40×40 mm (PEAD Preto c/ Aletas)',
      qty: capCounts['40x40'],
      purpose: 'Vedação e acabamento das pontas abertas das longarinas 40×40 (rack base e subchassi)'
    });
  }
  if (capCounts['30x30'] > 0) {
    metalonCaps.push({
      sizeSpec: '30x30',
      sizeMm: 30,
      label: 'CAP / Ponteira Plástica 30×30 mm (PEAD Preto c/ Aletas)',
      qty: capCounts['30x30'],
      purpose: 'Vedação e acabamento das pontas abertas das bandejas solares e travessas superiores 30×30'
    });
  }
  const totalCaps = capCounts['40x40'] + capCounts['30x30'];

  const rackHardware: RackHardwareSummary[] = [];
  if (threeBoltsGuidesCount > 0) {
    rackHardware.push({
      name: 'Parafusos Guia Deslizantes M8 × 25 mm Inox c/ Arruelas Teflon (Sistema 3 Parafusos)',
      spec: 'Parafuso M8 × 25 mm Aço Inox 304 flangeado DIN 6921/7380 + 2x Arruelas Teflon Anti-Atrito Ø18×2mm + Porca Parlock M8 DIN 985 (comprimento recalculado p/ não transpassar a estrutura)',
      qty: threeBoltsGuidesCount,
      purpose: 'Guia deslizante e retenção anti-tombamento (2 parafusos na cauda) e fixação frontal (1 parafuso) na fenda guia (haste de 25mm na medida exata da porca Parlock)',
      icon: '🔩'
    });
    rackHardware.push({
      name: 'Batentes de Fim de Curso em Borracha Vulcanizada (Stoppers)',
      spec: 'Borracha vulcanizada anti-impacto 16×18mm c/ parafuso de trava',
      qty: 4,
      purpose: 'Amortecimento de impacto e travamento de fim de curso das gavetas no canal de barras finas',
      icon: '🛑'
    });
  }
  if (windowRollersCount > 0) {
    rackHardware.push({
      name: 'Roldanas de Nylon c/ Rolamento Blindado Inox (Janela de Correr)',
      spec: 'Roda Nylon Ø24mm c/ canal côncavo + rolamento blindado inox 608ZZ',
      qty: windowRollersCount,
      purpose: 'Deslizamento suave e rolagem das bandejas solares sobre os trilhos de esquadria de janela',
      icon: '🪟'
    });
    rackHardware.push({
      name: 'Eixos Parafuso M8 × 25 mm Inox c/ Porca Auto-Travante Parlock',
      spec: 'Parafuso M8 × 25 mm Aço Inox A2 flangeado + Porca Parlock M8 autotravante DIN 985',
      qty: windowRollersCount,
      purpose: 'Fixação e articulação giratória central das roldanas nas abas da bandeja móvel',
      icon: '🔩'
    });
  }
  if (windowRailsCount > 0 && threeBoltsGuidesCount === 0) {
    rackHardware.push({
      name: 'Batentes de Fim de Curso em Borracha Vulcanizada (Stoppers)',
      spec: 'Borracha vulcanizada anti-impacto 16×18mm c/ parafuso de trava',
      qty: windowRailsCount * 2,
      purpose: 'Amortecimento de impacto e travamento de fim de curso das gavetas nos trilhos de janela',
      icon: '🛑'
    });
  }
  if (heavyDutySlidesCount > 0) {
    const pairsCount = Math.max(1, Math.round(heavyDutySlidesCount / 2));
    rackHardware.push({
      name: 'Corrediça Telescópica Heavy Duty Industrial (Aço Zincado)',
      spec: 'Par de Corrediças 3 estágios 53×19mm reforçadas, curso total, esferas inox (150kg)',
      qty: pairsCount,
      purpose: 'Extração telescópica completa e deslizamento de alta carga das bandejas solares',
      icon: '🗄️'
    });
    if (heavyDutyLocksCount > 0) {
      rackHardware.push({
        name: 'Gatilhos de Trava Lock-in / Lock-out (Corrediça Heavy Duty)',
        spec: 'Trava mecânica de segurança em aço c/ acabamento vinílico emborrachado',
        qty: heavyDutyLocksCount,
        purpose: 'Travamento e retenção das gavetas durante tráfego em rodovia e off-road',
        icon: '🔒'
      });
    }
    if (heavyDutyBallBearingsCount > 0) {
      rackHardware.push({
        name: 'Gaiolas de Esferas Lineares em Aço Inox (Mancais Lineares)',
        spec: 'Rolamentos lineares blindados de esferas de aço inox de precisão',
        qty: heavyDutyBallBearingsCount,
        purpose: 'Suporte de carga radial/axial e rolagem sem atrito no curso telescópico',
        icon: '⚙️'
      });
    }
  }

  return {
    totalPieces,
    totalMeters,
    totalBars6m,
    cutGroups,
    profileSummaries,
    thicknessGroups,
    cutThicknessGroups,
    metalonCaps,
    totalCaps,
    rackHardware
  };
}

export interface ModuleHardwareItem {
  key: string;
  label: string;
  category: string;
  spec?: string;
  qty: number;
  icon?: string;
  purpose?: string;
  notes?: string;
}

export interface ModuleConnectorItem {
  key: string;
  label: string;
  spec: string;
  qty: number;
  screwsQty: number;
  screwSpec: string;
  icon?: string;
}

export interface ModulePiecesSummary {
  moduleId: string;
  moduleName: string;
  moduleType: string;
  dimensions?: { widthMm: number; lengthMm: number; heightMm: number };
  woodPieces: WoodCutGroup[];
  totalWoodPieces: number;
  totalWoodAreaM2: number;
  connectors: ModuleConnectorItem[];
  totalConnectors: number;
  totalScrews: number;
  hardware: ModuleHardwareItem[];
  totalHardware: number;
}

/**
 * Agrupa todas as peças de marcenaria, conectores inox 90° (cantoneiras com nervura e 4 furos)
 * e ferragens mecânicas (pistões a gás, mãos francesas dobráveis, corrediças, dobradiças, push-locks)
 * módulo por módulo para montagem completa e fabricação guiada.
 */
export function extractModuleSummaries(
  cutGroups: WoodCutGroup[],
  internalBoxes: InternalBoxItem[] = [],
  internalGrid?: { widthMm?: number; lengthMm?: number; cols?: number; rows?: number }
): {
  modules: ModulePiecesSummary[];
  totalAllWoodPieces: number;
  totalAllWoodAreaM2: number;
  totalAllConnectors: number;
  totalAllScrews: number;
  totalAllHardware: number;
} {
  const assignedKeys = new Set<string>();
  const modules: ModulePiecesSummary[] = [];

  let totalAllWoodPieces = 0;
  let totalAllWoodAreaM2 = 0;
  let totalAllConnectors = 0;
  let totalAllScrews = 0;
  let totalAllHardware = 0;

  const gridCols = Math.max(1, internalGrid?.cols || 3);
  const gridRows = Math.max(1, internalGrid?.rows || 4);
  const cellWMm = (internalGrid?.widthMm || 1200) / gridCols;
  const cellLMm = (internalGrid?.lengthMm || 1700) / gridRows;

  // 1. Processa cada caixa/módulo configurado no projeto
  internalBoxes.forEach((box) => {
    // Peças de madeira que pertencem a este módulo
    const woodPieces = cutGroups.filter((g) => {
      if (g.isUpholstery) return false;
      const matchModule = g.moduleName && (g.moduleName === box.name || g.moduleName.toLowerCase() === box.name.toLowerCase());
      const matchLabel = g.label && (g.label.startsWith(box.name) || g.label.includes(box.name));
      if (matchModule || matchLabel) {
        assignedKeys.add(g.key);
        return true;
      }
      return false;
    });

    const totalWoodPieces = woodPieces.reduce((acc, p) => acc + p.qty, 0);
    const totalWoodAreaM2 = woodPieces.reduce((acc, p) => acc + p.totalAreaM2, 0);

    // Paredes verticais existentes no móvel (considerando direção de abertura se for gaveta/cama)
    let hasLeft = box.panels?.left ?? true;
    let hasRight = box.panels?.right ?? true;
    let hasFront = box.panels?.front ?? true;
    let hasRear = box.panels?.rear ?? true;
    if (box.type === 'drawer' || box.type === 'slide_tray') {
      const slideDir = box.slideDirection || 'rear';
      if (slideDir === 'rear') hasRear = false;
      else if (slideDir === 'front') hasFront = false;
      else if (slideDir === 'left') hasLeft = false;
      else if (slideDir === 'right') hasRight = false;
    } else if (box.type === 'slat_bed') {
      const dir = box.slatBedDirection || 'left';
      if (dir === 'left') hasLeft = false;
      else if (dir === 'right') hasRight = false;
      else if (dir === 'front') hasFront = false;
      else if (dir === 'rear') hasRear = false;
    }

    // Conectores metálicos: Cantoneira L Inox 90° com nervura estampada e 4 furos escareados
    // Quinas válidas da base (exigem ambas as paredes adjacentes):
    // NOTA: Módulo extensível para cima (vertical_lift) NÃO utiliza cantoneiras internas,
    // pois os ferros de correr (pantógrafo / colunas telescópicas) colidem com as cantoneiras.
    const isVerticalLift = box.type === 'vertical_lift';
    let validCorners = 0;
    if (!isVerticalLift) {
      if (hasRear && hasRight) validCorners++;
      if (hasRear && hasLeft) validCorners++;
      if (hasFront && hasLeft) validCorners++;
      if (hasFront && hasRight) validCorners++;
    }

    const boxHeightMm = box.heightMm ?? 400;
    const boxWidthMm = Math.max(50, Math.round(box.colSpan * cellWMm + (box.extraWidthMm || 0)));
    const boxLengthMm = Math.max(50, Math.round(box.rowSpan * cellLMm + (box.extraLengthMm || 0)));
    // 2 cantoneiras por quina interna (1 em cima e 1 em baixo):
    let connectorQty = validCorners * 2;
    if (boxHeightMm > 650 && validCorners > 0) connectorQty += validCorners; // nível intermediário se muito alto
    if (!isVerticalLift && box.upperCabinet) connectorQty += 4;
    if (!isVerticalLift && box.openShelves && box.openShelves > 0) connectorQty += box.openShelves * 2;

    const connectors: ModuleConnectorItem[] = [];
    if (connectorQty > 0) {
      connectors.push({
        key: `${box.id}_corner_brackets`,
        label: 'Cantoneira L Inox 90° c/ Nervura de Reforço (Abas Verticais • Superior e Inferior)',
        spec: 'Aço Inox 304 • 26×26×22 mm • Chapa 2.0 mm estampada anti-flexão para união das paredes verticais (aos pares: 1 em cima e 1 em baixo)',
        qty: connectorQty,
        screwsQty: connectorQty * 4,
        screwSpec: 'Parafusos Philips Inox 4.0×16 mm Cabeça Escareada',
        icon: '📐'
      });
    }

    // Cantoneiras horizontais para fixação oculta do tampo superior (sem parafusos aparentes na bancada)
    // Apenas para módulos que possuem tampo fixo estático (baú basculante, módulo elevatório extensível para cima [pantográfico], cama retrátil e bandeja não usam)
    const hasFixedTop =
      (box.panels?.top ?? false) &&
      box.type !== 'chest' &&
      box.type !== 'vertical_lift' &&
      box.type !== 'slat_bed' &&
      box.type !== 'slide_tray' &&
      !box.hasBed;
    let topLidBracketQty = 0;
    if (hasFixedTop) {
      const getBracketCount = (dimMm: number) => {
        if (dimMm < 350) return 1;
        if (dimMm <= 750) return 2;
        return 3;
      };
      const wInnerMm = Math.max(100, boxWidthMm - 30);
      const lInnerMm = Math.max(100, boxLengthMm - 30);
      if (hasFront) topLidBracketQty += getBracketCount(wInnerMm);
      if (hasRear) topLidBracketQty += getBracketCount(wInnerMm);
      if (hasLeft) topLidBracketQty += getBracketCount(lInnerMm);
      if (hasRight) topLidBracketQty += getBracketCount(lInnerMm);

      if (topLidBracketQty > 0) {
        connectors.push({
          key: `${box.id}_top_lid_brackets`,
          label: 'Cantoneira L Inox 90° Fixação Oculta do Tampo Superior (Sem Furos na Bancada)',
          spec: `Aço Inox 304 • 26×26×22 mm • Chapa 2.0 mm estampada (${topLidBracketQty} cantoneiras distribuídas sob o tampo fixando nas paredes verticais)`,
          qty: topLidBracketQty,
          screwsQty: topLidBracketQty * 4,
          screwSpec: 'Parafusos Philips Inox 4.0×14 mm Cabeça Escareada',
          icon: '📐'
        });
      }
    }

    // Fixação do Módulo no Piso / Assoalho: Grampos Toggle Clamp GH-4001 (padrão) ou Cantoneira L Inox 90°
    const floorMountType = box.floorMountType || 'clamps';
    const isSlideTray = box.type === 'slide_tray' || box.drawerMode === 'slide_tray';
    let floorAnchorQty = 0;
    if (!isSlideTray) {
      const countForSide = (present: boolean, mode?: string) => {
        if (!present) return 0;
        if (floorMountType !== 'clamps') return 2;
        const m = mode ?? 'inside';
        return m === 'none' ? 0 : m === 'both' ? 4 : 2;
      };
      floorAnchorQty += countForSide(hasLeft, box.toggleClampSides?.left);
      floorAnchorQty += countForSide(hasRight, box.toggleClampSides?.right);
      floorAnchorQty += countForSide(hasFront, box.toggleClampSides?.front);
      floorAnchorQty += countForSide(hasRear, box.toggleClampSides?.rear);
    }

    if (!isSlideTray && floorMountType === 'corner_bracket' && floorAnchorQty > 0) {
      connectors.push({
        key: `${box.id}_floor_brackets`,
        label: 'Cantoneiras L Inox 90° Fixação do Módulo no Piso',
        spec: `Aço Inox 304 • 26×26×22 mm • Chapa 2.0 mm ancorando a base no assoalho (${floorAnchorQty} cantoneiras nas quinas inferiores)`,
        qty: floorAnchorQty,
        screwsQty: floorAnchorQty * 4,
        screwSpec: 'Parafusos Philips Inox 4.0×16 mm Cabeça Escareada',
        icon: '📐'
      });
    }

    const totalConnectors = connectors.reduce((acc, c) => acc + c.qty, 0);
    const totalScrews = connectors.reduce((acc, c) => acc + c.screwsQty, 0);

    // Ferragens Mecânicas do Módulo
    const hardware: ModuleHardwareItem[] = [];

    // 0. Travamento Instantâneo sem Ferramentas ao Assoalho (Fecho Rápido Toggle Clamp GH-4001)
    // NÃO se aplica a bandeja corrediça (slide_tray), pois ela desliza sobre trilhos telescópicos.
    // Inclui 2 presilhas nas quinas de CADA parede vertical existente no módulo.
    if (!isSlideTray && floorMountType === 'clamps') {
      const toggleClampQty = floorAnchorQty;

      if (toggleClampQty > 0) {
        hardware.push({
          key: `${box.id}_floor_toggle_clamps`,
          label: 'Fecho Rápido de Pressão Ajustável Inox 304 (Toggle Clamp GH-4001)',
          category: '🔩 Travamento Rápido sem Ferramentas',
          spec: `Aço Zincado / Inox • Modelo GH-4001 • Carga 100 kgf • Manopla vinil vermelho c/ regulagem roscada e contra-fecho de piso (${toggleClampQty} presilhas nas quinas de todas as paredes)`,
          qty: toggleClampQty,
          icon: '🧰',
          purpose: 'Fixação e travamento instantâneo do módulo ao assoalho sem ferramentas com liberação rápida manual (2 presilhas nas quinas de cada parede existente)',
          notes: 'Instalado nas quinas inferiores de todas as paredes existentes do módulo (desobstruindo 100% o centro/área do pistão a gás e áreas sem parede). Permite retirar ou reinstalar o módulo inteiro do campervan em segundos sem precisar de nenhuma chave'
        });
      }
    }

    // A. Mesa Dobrável Traseira (rearFoldShelf)
    if (box.rearFoldShelf) {
      const shelfDepthMm = box.rearShelfDepthMm || 350;
      const bracketSpec = getFoldingBracketForHeight(boxHeightMm, box.rearShelfBracketInches, shelfDepthMm);

      hardware.push({
        key: `${box.id}_rear_shelf_bracket`,
        label: `Suporte Articulado Dobrável Inox c/ Trava Automática 90° e Gatilho (Par)`,
        category: '🔩 Ferragens de Sustentação & Articulação',
        spec: `Mão Francesa Dobrável Inox ${bracketSpec.inches}" (${bracketSpec.lengthMm} mm) • Carga: ${bracketSpec.maxLoadKg} kg`,
        qty: 1, // 1 par = 2 suportes
        icon: '🪑',
        purpose: 'Suporte articulado em aço inox com trava automática a 90° e gatilho de liberação rápida para tampo rebatível',
        notes: 'Acompanha par de braços móveis, canaletas verticais e eixo pino inox'
      });

      hardware.push({
        key: `${box.id}_rear_shelf_screws`,
        label: 'Kit Parafusos Inox para Fixação da Mesa Dobrável',
        category: '🔩 Parafusos & Fixadores',
        spec: '6× Philips 4.0×16mm (tampo) + 6× Philips 4.5×35mm (parede do baú)',
        qty: 12,
        icon: '🔩',
        purpose: 'Fixação firme da mão francesa no tampo de madeira maciça e no painel do móvel'
      });
    }

    // B. Armário Aéreo Superior (upperCabinet)
    if (box.upperCabinet) {
      const closure = getUpperCabinetClosure(box);
      if (closure === 'sliding_doors') {
        hardware.push({
          key: `${box.id}_upper_sliding_tracks`,
          label: 'Kit Trilhos Duplos Alumínio Superior e Inferior para Portas de Correr',
          category: '🔩 Ferragens para Portas de Correr',
          spec: 'Alumínio Anodizado Fosco • Canaleta Dupla 28mm',
          qty: 2,
          icon: '🛤️',
          purpose: 'Deslizamento suave e silencioso das 2 folhas de porta do armário aéreo'
        });
        hardware.push({
          key: `${box.id}_upper_recessed_pulls`,
          label: 'Puxador Concha Embutido Náutico',
          category: '🔩 Ferragens para Portas de Correr',
          spec: 'Aço Inox Escovado / Zamac • Diâmetro 28 mm embutido',
          qty: 2,
          icon: '🔘',
          purpose: 'Pega ergonômica sem ressaltos no corredor'
        });
        hardware.push({
          key: `${box.id}_upper_sliding_lock`,
          label: 'Trava Náutica Anti-Abertura para Porta de Correr',
          category: '🔩 Ferragens para Portas de Correr',
          spec: 'Trava mecânica de pressão anti-vibração para trânsito rodoviário',
          qty: 1,
          icon: '🔒',
          purpose: 'Evita a abertura acidental das folhas em curvas e frenagens da van'
        });
      } else if (closure === 'doors') {
        hardware.push({
          key: `${box.id}_upper_gas_strut`,
          label: 'Pistão a Gás Pneumático 80N para Porta Basculante',
          category: '🔩 Pistões a Gás & Amortecedores',
          spec: 'Mola pneumática 80N (~8 kgf) • Curso 70 mm • Corpo preto acetinado c/ haste cromada',
          qty: 1,
          icon: '🚀',
          purpose: 'Sustentação e abertura suave da porta basculante do armário aéreo mantendo-a erguida',
          notes: 'Permite acesso livre com as duas mãos ao armário sem necessidade de segurar a porta'
        });
        hardware.push({
          key: `${box.id}_upper_piano_hinge`,
          label: 'Dobradiça Articulador Superior Contínua Inox',
          category: '🔩 Articulações & Dobradiças',
          spec: 'Inox 304 Polido • Eixo articulador de alta rigidez longitudinal',
          qty: 1,
          icon: '🚪',
          purpose: 'Articulação do topo da porta basculante com rotação até 75°'
        });
        hardware.push({
          key: `${box.id}_upper_push_lock`,
          label: 'Botão Trava Push-Lock Náutico Cromado c/ Roseta',
          category: '🔩 Fechos & Travas Náuticas',
          spec: 'Zamac cromado brilhante com corpo em ABS naval e contra-fecho',
          qty: 1,
          icon: '🔘',
          purpose: 'Trava mecânica de botão retrátil que impede abertura em movimento'
        });
      }
    }

    // C. Módulo Gavetão / Bandeja Corrediça (drawer / slide_tray)
    if (box.type === 'drawer' || box.type === 'slide_tray' || box.drawerMode === 'slide_tray') {
      const isTray = box.type === 'slide_tray' || box.drawerMode === 'slide_tray';
      const hasSlides = !isTray || (box.slideTrayHasSlides ?? (box.slideTrayRunner !== 'wheels'));
      const hasWheels = isTray && (box.slideTrayHasWheels ?? (box.slideTrayRunner === 'wheels'));
      if (hasWheels) {
        const perSide = Math.max(2, Math.min(4, Math.round(box.slideTrayWheelsPerSide ?? 2)));
        hardware.push({
          key: `${box.id}_slide_mini_wheels`,
          label: 'Mini Rodinha de Aço c/ Roda Ø12,7mm (Bandeja Corrediça)',
          category: '🔩 Corrediças & Trilhos',
          spec: 'Suporte aço zincado 28 × 12,5 mm (furos Ø3,2mm) • Roda Ø12,7mm (1/2") • Altura de montagem 13 mm (0,52")',
          qty: perSide * 2,
          icon: '🛞',
          purpose: 'Apoio e deslizamento suave da bandeja com mini rodinhas de 13 mm',
          notes: `${perSide} por lado (${perSide * 2} no total)`
        });
      }
      if (hasSlides)
      hardware.push({
        key: `${box.id}_telescopic_slides`,
        label: `Par de Corrediças Telescópicas Reforçadas Extração Total (${isTray ? 'Bandeja' : 'Gavetão'})`,
        category: '🔩 Corrediças & Trilhos',
        spec: 'Aço Zincado / Inox Reforçado • Carga 45 kg • Espessura 12.7 mm (Folga: 13 mm por lado • 26 mm total no vão) • Trava de fim de curso',
        qty: 1, // 1 par
        icon: '🗄️',
        purpose: 'Deslizamento telescópico suave com abertura 100% útil para fora do móvel respeitando a folga técnica de 13 mm por lado',
        notes: 'O corte das peças de madeira da bandeja/gaveta desconta rigorosamente 26 mm (13 mm esquerda + 13 mm direita) do vão interno da carcaça para acomodar as corrediças telescópicas'
      });
      const hasHandle = box.drawerHandle ?? true;
      if (hasHandle) {
        hardware.push({
          key: `${box.id}_drawer_pull`,
          label: 'Puxador Náutico Embutido Inox / Alça Ergonômica',
          category: '🔩 Puxadores',
          spec: 'Aço Inox 304 escovado • Fixação embutida rente à face frontal',
          qty: 1,
          icon: '🚪',
          purpose: 'Pega de abertura sem saliência que atrapalhe o trânsito interno'
        });
      }
      hardware.push({
        key: `${box.id}_drawer_lock`,
        label: 'Fecho / Trava Basculante 180° p/ Gaveta Corrediça (3" Preto Fosco)',
        category: '🔩 Fechos & Travas Náuticas',
        spec: 'Aço Carbono Preto Fosco • 70×50×20 mm (entre furos 43 mm) • Haste vazada 180° c/ pino e 4 parafusos (1 de cada lado)',
        qty: 2,
        icon: '🔒',
        purpose: 'Trava mecânica basculante 180° na frente da gaveta/bandeja corrediça para impedir abertura em movimento'
      });
    }

    // D. Baú com Tampa Basculante (chest)
    if (box.type === 'chest' && (box.panels?.top ?? true)) {
      hardware.push({
        key: `${box.id}_chest_gas_strut`,
        label: 'Pistão a Gás Pneumático 100N Sustentador de Tampa de Baú',
        category: '🔩 Pistões a Gás & Amortecedores',
        spec: 'Mola pneumática 100N (~10 kgf) • Olhal esférico articulado • Terminal de fixação inox',
        qty: 1,
        icon: '🚀',
        purpose: 'Amortecimento e sustentação da tampa basculante mantendo-a erguida para acesso fácil',
        notes: 'Facilita abrir e fechar a tampa pesada com colchão/almofada em cima'
      });
      hardware.push({
        key: `${box.id}_chest_hinges`,
        label: 'Par de Dobradiças Inox Reforçadas para Basculamento de Baú',
        category: '🔩 Articulações & Dobradiças',
        spec: 'Inox 304 com 4 furos escareados por aba e pino reforçado',
        qty: 2,
        icon: '🚪',
        purpose: 'Articulação basculante superior da tampa do baú'
      });
      hardware.push({
        key: `${box.id}_chest_flush_pull`,
        label: 'Puxador Embutido Passa-Mão / Furo Ergonômico CNC',
        category: '🔩 Puxadores',
        spec: 'Rebaixo usinado ou concha embutida inox',
        qty: 1,
        icon: '🔘',
        purpose: 'Abertura rápida da tampa sem saliências'
      });
    }

    // D2. Módulo Extensível para Cima (vertical_lift): 2× em Diagonal (telescopic) OU 1× Central (pantograph)
    if (box.type === 'vertical_lift') {
      const topLiftPiece = woodPieces.find((p) => p.partType === 'top_lift');
      const effWidthMm = topLiftPiece ? Math.min(topLiftPiece.widthMm, topLiftPiece.lengthMm) : boxWidthMm;
      const effLengthMm = topLiftPiece ? Math.max(topLiftPiece.widthMm, topLiftPiece.lengthMm) : boxLengthMm;
      const liftForce = calculateVerticalLiftForce(box, effWidthMm, effLengthMm);
      const isLinear = box.liftActuatorType === 'linear_actuator';
      const isDiagonal = box.liftMechanism === 'telescopic';
      const posLabel = isDiagonal ? 'em Diagonal' : 'Central';

      if (isLinear) {
        hardware.push({
          key: `${box.id}_vertical_lift_actuator`,
          label: `Atuador Linear Elétrico 12V DC ${posLabel} (${liftForce.linearActuator.recommendedN}N · Curso ${liftForce.strokeMm}mm)`,
          category: '⚡ Atuadores & Automação',
          spec: `Atuador linear 12V IP65 • Força comercial ${liftForce.linearActuator.recommendedN}N${isDiagonal ? '/un' : ''} (~${liftForce.linearActuator.recommendedKgf} kgf, mín. ${liftForce.linearActuator.requiredN}N p/ ${liftForce.totalMovingMassKg} kg móveis) • Curso ${liftForce.strokeMm} mm • ~${liftForce.linearActuator.estimatedAmps12V}A c/ fim de curso e suportes garfo U`,
          qty: liftForce.linearActuator.qty,
          icon: '⚡',
          purpose: isDiagonal
            ? 'Elevação motorizada em 2 quinas opostas em diagonal (sem barras de canto) com autotravamento'
            : 'Elevação motorizada central do tampo elevatório com autotravamento em qualquer altura',
          notes: `Dimensionado com fator de segurança +50% sobre ${liftForce.gravityForceN}N (tampo ${liftForce.lidWoodKg}kg + ferragem ${liftForce.movingHardwareKg}kg${liftForce.topAppliancesKg > 0 ? ` + equip. ${liftForce.topAppliancesKg}kg` : ''} + carga útil ${liftForce.payloadKg}kg)`
        });
      } else {
        hardware.push({
          key: `${box.id}_vertical_lift_gas_strut`,
          label: `Pistão a Gás ${posLabel} Industrial (${liftForce.gasStrut.recommendedN}N · Curso ${liftForce.strokeMm}mm)`,
          category: '🔩 Pistões a Gás & Amortecedores',
          spec: `Mola a gás DIN 71805 • Força comercial ${liftForce.gasStrut.recommendedN}N${isDiagonal ? '/un' : ''} (~${liftForce.gasStrut.recommendedKgf} kgf, mín. ${liftForce.gasStrut.requiredN}N p/ ${liftForce.totalMovingMassKg} kg móveis) • Curso ${liftForce.strokeMm} mm • sapatas c/ garfo`,
          qty: liftForce.gasStrut.qty,
          icon: '🚀',
          purpose: isDiagonal
            ? 'Par de pistões em quinas opostas em diagonal para elevação suave sem barras de canto'
            : 'Assistência vertical central única para elevação suave e sustentação do tampo móvel',
          notes: `Dimensionado com margem +20% sobre ${liftForce.gravityForceN}N (tampo ${liftForce.lidWoodKg}kg + ferragem ${liftForce.movingHardwareKg}kg${liftForce.topAppliancesKg > 0 ? ` + equip. ${liftForce.topAppliancesKg}kg` : ''} + carga útil ${liftForce.payloadKg}kg)`
        });
      }
    }

    // E. Cama Dobradiça / Retrátil (slat_bed ou hasBed)
    if (box.type === 'slat_bed' || box.hasBed) {
      if (box.bedMode === 'hinged') {
        hardware.push({
          key: `${box.id}_bed_hinges`,
          label: 'Kit 3× Dobradiças Pivotantes Inox para Tampo Articulado de Cama',
          category: '🔩 Articulações & Dobradiças',
          spec: 'Inox 304 de alta resistência para suporte de peso humano',
          qty: 3,
          icon: '🛏️',
          purpose: 'União pivotante articulada do tampo rebatível da cama dobradiça'
        });
        hardware.push({
          key: `${box.id}_bed_folding_legs`,
          label: 'Par de Pés Articulados de Apoio com Eixo e Trava de Segurança',
          category: '🔩 Pés & Apoios Estruturais',
          spec: 'Madeira / Aço c/ sapatas de borracha anti-derrapante para proteção do piso',
          qty: 2,
          icon: '🦶',
          purpose: 'Sustentação da extremidade suspensa do estrado quando aberto em modo cama'
        });
      } else {
        hardware.push({
          key: `${box.id}_slat_guides`,
          label: 'Kit de Guias Laterais e Batentes de Fricção para Ripas Móveis',
          category: '🔩 Guias & Limitadores',
          spec: 'Polímero auto-lubrificante POM / Nylon naval anti-ruído',
          qty: 1,
          icon: '🛏️',
          purpose: 'Alinhamento preciso das ripas do pente móvel durante o puxamento'
        });
        if ((box.slatBedSupportMode ?? 'hooks') === 'hooks') {
          hardware.push({
            key: `${box.id}_slat_interlocking_hooks`,
            label: 'Gancho de Encaixe Inox Macho-Fêmea para Ripas (Suporte Embutido Z)',
            category: '🔩 Ferragens de Sustentação & Articulação',
            spec: 'Aço Inox 304 (par macho + fêmea com parafusos escareados — 4 conjuntos: 2 na frente + 2 atrás na ripa inteiriça)',
            qty: 4,
            icon: '🪝',
            purpose: 'Engate rápido e sustentação direta da ponta de cada ripa móvel no módulo oposto, dispensando painel frontal e pés'
          });
        }
      }

      const useLegPanel = box.bedMode === 'hinged' || box.slatBedSupportMode === 'leg_panel';
      const hasBedHandle = useLegPanel && (box.bedHandle !== undefined ? box.bedHandle : (box.drawerHandle ?? true));
      if (hasBedHandle) {
        hardware.push({
          key: `${box.id}_bed_pull_handle`,
          label: 'Puxador Metálico da Longarina Móvel da Cama',
          category: '🔩 Puxadores',
          spec: 'Alça em perfil de alumínio/inox escovado para puxamento frontal da cama',
          qty: 1,
          icon: '🚪',
          purpose: 'Pega ergonômica para puxar e recolher a longarina móvel da cama'
        });
      }
    }

    // F. Cuba / Pia de Bancada (hasSink)
    if (box.hasSink) {
      const isRound = (box.sinkShape || 'round') === 'round';
      const sinkW = box.sinkWidthMm || (isRound ? 300 : 340);
      const sinkL = isRound ? sinkW : (box.sinkLengthMm || 300);
      const drainMm = box.sinkDrainMm || 90;

      hardware.push({
        key: `${box.id}_sink_drain_valve`,
        label: `Válvula Inox ${drainMm === 90 ? '3 1/2"' : '2"'} de Escoamento com Cesto Coletor e Vedação`,
        category: '🚰 Hidráulica & Metais',
        spec: `Válvula ${drainMm === 90 ? '3 1/2"' : '2"'} em Aço Inox AISI 304 com cesto removível e vedação nitrílica para cuba ${isRound ? 'redonda' : 'retangular'} (${sinkW}x${sinkL}mm)`,
        qty: 1,
        icon: '🚰',
        purpose: 'Escoamento de água limpa e retenção de detritos na cuba da pia'
      });
      hardware.push({
        key: `${box.id}_sink_flexible_siphon`,
        label: 'Sifão Articulado Anti-Odor Sanfonado c/ Saída Hidráulica',
        category: '🚰 Hidráulica & Metais',
        spec: 'Polipropileno naval cinza extensível com vedação cônica anti-refluxo de odores',
        qty: 1,
        icon: '🧴',
        purpose: 'Ligação do esgoto da pia ao tanque de água cinza ou dreno externo'
      });
      hardware.push({
        key: `${box.id}_sink_mounting_clamps`,
        label: 'Kit 4× Grampos U-Clamp de Ancoragem Rígida da Cuba na Bancada',
        category: '🔩 Ferragens de Fixação',
        spec: 'Grampos metálicos com parafusos de aperto inferior contra o tampo de compensado',
        qty: 4,
        icon: '🗜️',
        purpose: 'Trava e pressão perimetral contínua da flange sobre a vedação de silicone da bancada'
      });

      if (box.hasFaucet !== false) {
        hardware.push({
          key: `${box.id}_sink_folding_faucet`,
          label: 'Torneira Monocomando Bica Móvel Dobrável de Camping (Giratória 360° / Rebatível 90°)',
          category: '🚰 Hidráulica & Metais',
          spec: 'Latão forjado cromado com cartucho cerâmico 1/4 de volta e arejador econômico',
          qty: 1,
          icon: '🚰',
          purpose: 'Abastecimento de água com bica rebatível que permite fechar tampos e rebater camas'
        });
      }

      if (box.hasCuttingBoard) {
        const isRound = (box.sinkShape || 'round') === 'round';
        const sinkW = box.sinkWidthMm || (isRound ? 300 : 340);
        const sinkL = isRound ? sinkW : (box.sinkLengthMm || 300);
        const flangeMm = box.sinkFlangeMm || 18;
        const cbW = Math.max(80, sinkW - 2 * flangeMm - 4);
        const cbL = Math.max(80, (isRound ? sinkW - 2 * flangeMm : sinkL - 2 * flangeMm) - 4);
        hardware.push({
          key: `${box.id}_sink_cutting_board`,
          label: `Tábua de Corte Embutida na Cuba (${isRound ? 'Redonda' : 'Retangular c/ Recorte'} em Madeira Nobre Teca)`,
          category: '🪵 Acessórios & Marcenaria',
          spec: `Tábua de corte em madeira nobre teca maciça 18mm no formato interno da cuba (${cbW}×${cbL}mm), rente com a madeira do tampo, com furo náutico passante Ø24mm e canaleta coletora de sucos${!isRound ? ' + recorte para cesto coador' : ''}`,
          qty: 1,
          icon: '🪵',
          purpose: 'Ampliação contínua da bancada rente ao tampo e preparo de alimentos dentro da cuba sem deslocamento no trânsito rodoviário'
        });
        if (!isRound) {
          hardware.push({
            key: `${box.id}_sink_strainer_basket`,
            label: 'Cesto Coador em Aço Inox (Encaixe na Tábua da Cuba)',
            category: '🪵 Acessórios & Marcenaria',
            spec: 'Cesto coador/escorredor perfurado em aço inox (ref. Tramontina 325×175×68,7mm) compatível com o recorte da tábua de corte',
            qty: 1,
            icon: '🧺',
            purpose: 'Lavar e escorrer alimentos diretamente na tábua encaixada sobre a cuba'
          });
        }
      }
    }

    const totalHardware = hardware.reduce((acc, h) => acc + h.qty, 0);

    totalAllWoodPieces += totalWoodPieces;
    totalAllWoodAreaM2 += totalWoodAreaM2;
    totalAllConnectors += totalConnectors;
    totalAllScrews += totalScrews;
    totalAllHardware += totalHardware;

    const typeLabels: Record<string, string> = {
      chest: 'Baú c/ Tampa Basculante',
      drawer: 'Gavetão Telescópico',
      slide_tray: 'Bandeja Corrediça Rasa',
      open: 'Nicho Aberto c/ Prateleiras',
      slat_bed: 'Sofá-Cama Retrátil',
      vertical_lift: 'Módulo Elevatório Pantográfico'
    };

    modules.push({
      moduleId: box.id,
      moduleName: box.name,
      moduleType: typeLabels[box.type] || box.type,
      dimensions: {
        widthMm: boxWidthMm,
        lengthMm: boxLengthMm,
        heightMm: boxHeightMm
      },
      woodPieces,
      totalWoodPieces,
      totalWoodAreaM2,
      connectors,
      totalConnectors,
      totalScrews,
      hardware,
      totalHardware
    });
  });

  // 2. Peças de madeira que não caíram em nenhum módulo acima (ex: Mesa Central Dinette ou Assoalho)
  const remainingWoodPieces = cutGroups.filter((g) => !g.isUpholstery && !assignedKeys.has(g.key));
  if (remainingWoodPieces.length > 0) {
    const tablePieces = remainingWoodPieces.filter(p => (p.label || '').toLowerCase().includes('mesa'));
    const otherPieces = remainingWoodPieces.filter(p => !(p.label || '').toLowerCase().includes('mesa'));

    if (tablePieces.length > 0) {
      const totalTableWoodPieces = tablePieces.reduce((acc, p) => acc + p.qty, 0);
      const totalTableWoodAreaM2 = tablePieces.reduce((acc, p) => acc + p.totalAreaM2, 0);
      totalAllWoodPieces += totalTableWoodPieces;
      totalAllWoodAreaM2 += totalTableWoodAreaM2;

      modules.push({
        moduleId: 'central_table_module',
        moduleName: '🍽️ Mesa Dinette Central Náutica Removível',
        moduleType: 'Mesa Central c/ Haste Giratória',
        woodPieces: tablePieces,
        totalWoodPieces: totalTableWoodPieces,
        totalWoodAreaM2: totalTableWoodAreaM2,
        connectors: [],
        totalConnectors: 0,
        totalScrews: 0,
        hardware: [
          {
            key: 'dinette_lagun_base',
            label: 'Suporte Giratório Náutico Tipo Lagun em Alumínio Anodizado',
            category: '🔩 Ferragens Náuticas',
            spec: 'Braço articulado duplo 360° com manoplas de fixação rápida',
            qty: 1,
            icon: '🪑',
            purpose: 'Permite rotação livre e ajuste de altura da mesa dinette central'
          }
        ],
        totalHardware: 1
      });
      totalAllHardware += 1;
    }

    if (otherPieces.length > 0) {
      const totalOtherWoodPieces = otherPieces.reduce((acc, p) => acc + p.qty, 0);
      const totalOtherWoodAreaM2 = otherPieces.reduce((acc, p) => acc + p.totalAreaM2, 0);
      totalAllWoodPieces += totalOtherWoodPieces;
      totalAllWoodAreaM2 += totalOtherWoodAreaM2;

      modules.push({
        moduleId: 'general_pieces_module',
        moduleName: '🪵 Peças Gerais & Assoalho Estrutural',
        moduleType: 'Estrutura & Piso',
        woodPieces: otherPieces,
        totalWoodPieces: totalOtherWoodPieces,
        totalWoodAreaM2: totalOtherWoodAreaM2,
        connectors: [
          {
            key: 'floor_fixing_brackets',
            label: 'Cantoneira L Inox 90° c/ Nervura e 4 Furos (Fixação de Assoalho)',
            spec: 'Aço Inox 304 • 26×26×22 mm • Chapa 2.0 mm com nervura de reforço',
            qty: 4,
            screwsQty: 16,
            screwSpec: 'Parafusos Philips Inox 4.0×16 mm Cabeça Escareada',
            icon: '📐'
          }
        ],
        totalConnectors: 4,
        totalScrews: 16,
        hardware: [],
        totalHardware: 0
      });
      totalAllConnectors += 4;
      totalAllScrews += 16;
    }
  }

  return {
    modules,
    totalAllWoodPieces,
    totalAllWoodAreaM2,
    totalAllConnectors,
    totalAllScrews,
    totalAllHardware
  };
}

