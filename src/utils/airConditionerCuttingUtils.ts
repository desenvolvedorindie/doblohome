import { AirConditionerConfig, DEFAULT_AIR_CONDITIONER_CONFIG } from '../types';

export interface AcMetalonCutItem {
  id: string;
  label: string;
  lengthMm: number;
  qty: number;
  profileSpec: string;
  material: string;
  totalLinearMm: number;
  weightKg: number;
  notes: string;
}

export interface AcAcmSheetItem {
  id: string;
  label: string;
  lengthMm: number;
  widthMm: number;
  thicknessMm: number;
  qty: number;
  areaM2: number;
  totalAreaM2: number;
  weightKg: number;
  notes: string;
}

export interface AcBarPlanSegment {
  label: string;
  lengthMm: number;
  color: string;
}

export interface AcCommercialBarPlan {
  barIndex: number;
  barLengthMm: number;
  usedMm: number;
  wasteMm: number;
  efficiencyPct: number;
  segments: AcBarPlanSegment[];
}

export interface AcHardwareItem {
  label: string;
  qty: number;
  unit: string;
  spec: string;
  notes: string;
}

export interface AirConditionerCuttingStats {
  enabled: boolean;
  frameWidthMm: number;
  frameHeightMm: number;
  boxDepthMm: number;
  profileSizeMm: number;
  wallThicknessMm: number;
  hasSideAcmPanels: boolean;
  metalonItems: AcMetalonCutItem[];
  totalMetalonPieces: number;
  totalMetalonLinearM: number;
  metalonKgPerMeter: number;
  metalonWeightKg: number;
  plan6m: AcCommercialBarPlan[];
  plan3m: AcCommercialBarPlan[];
  acmItems: AcAcmSheetItem[];
  totalAcmPieces: number;
  totalAcmAreaM2: number;
  acmWeightKg: number;
  hardwareItems: AcHardwareItem[];
  hardwareWeightKg: number;
  totalStructureWeightKg: number;
  totalAllCutPieces: number;
}

/**
 * Constantes geométricas da Caixa Estrutural do Ar Condicionado na porta direita traseira
 * (sincronizadas 1:1 com AirConditionerSystem.ts).
 */
export const AC_FRAME_WIDTH_MM = 541;
export const AC_FRAME_HEIGHT_MM = 680;
export const AC_METALON_SIZE_MM = 10;
export const AC_METALON_WALL_MM = 1.2;
export const AC_ACM_THICKNESS_MM = 6;

// Densidade do Alumínio Estrutural 6063-T5 = 2.700 kg/m³
const ALU_DENSITY_KG_M3 = 2700;

export function getAcMetalonProfileSpecs(requestedSizeMm?: number): {
  profileSizeMm: 10 | 20;
  wallThicknessMm: number;
  kgPerMeter: number;
} {
  const profileSizeMm: 10 | 20 = requestedSizeMm === 20 ? 20 : 10;
  const wallThicknessMm = profileSizeMm === 20 ? 1.5 : AC_METALON_WALL_MM;
  const innerSideMm = profileSizeMm - 2 * wallThicknessMm;
  const sectionAreaM2 =
    (profileSizeMm * profileSizeMm - innerSideMm * innerSideMm) / 1_000_000;
  const kgPerMeter = +(sectionAreaM2 * ALU_DENSITY_KG_M3).toFixed(4);
  return { profileSizeMm, wallThicknessMm, kgPerMeter };
}

const INNER_SIDE_MM = AC_METALON_SIZE_MM - 2 * AC_METALON_WALL_MM; // 7.6 mm
const SECTION_AREA_M2 = (AC_METALON_SIZE_MM * AC_METALON_SIZE_MM - INNER_SIDE_MM * INNER_SIDE_MM) / 1_000_000;
export const AC_METALON_ALU_KG_PER_M = +(SECTION_AREA_M2 * ALU_DENSITY_KG_M3).toFixed(4); // ~0.1140 kg/m

// Chapa de ACM 6 mm (núcleo polietileno 5mm + dupla pele de alumínio 0,5mm) ≈ 7,3 kg/m²
const ACM_6MM_KG_PER_M2 = 7.3;
const SAW_KERF_MM = 3;

const SEGMENT_COLORS = ['#38bdf8', '#0ea5e9', '#10b981', '#f59e0b'];

function packLinearBars(
  items: AcMetalonCutItem[],
  barLengthMm: number
): AcCommercialBarPlan[] {
  const expanded: Array<{ label: string; lengthMm: number; color: string }> = [];
  items.forEach((item, idx) => {
    const color = SEGMENT_COLORS[idx % SEGMENT_COLORS.length];
    for (let i = 0; i < item.qty; i++) {
      expanded.push({
        label: item.label,
        lengthMm: item.lengthMm,
        color,
      });
    }
  });

  // First-Fit Decreasing (maior peça primeiro)
  expanded.sort((a, b) => b.lengthMm - a.lengthMm);

  const bars: Array<{ usedMm: number; segments: AcBarPlanSegment[] }> = [];
  for (const cut of expanded) {
    let placed = false;
    for (const bar of bars) {
      const kerf = bar.segments.length > 0 ? SAW_KERF_MM : 0;
      if (bar.usedMm + kerf + cut.lengthMm <= barLengthMm) {
        bar.usedMm += kerf + cut.lengthMm;
        bar.segments.push({ ...cut });
        placed = true;
        break;
      }
    }
    if (!placed) {
      bars.push({
        usedMm: cut.lengthMm,
        segments: [{ ...cut }],
      });
    }
  }

  return bars.map((bar, idx) => {
    const wasteMm = Math.max(0, barLengthMm - bar.usedMm);
    const efficiencyPct = +((bar.usedMm / barLengthMm) * 100).toFixed(1);
    const segments = [...bar.segments];
    if (wasteMm > 0) {
      segments.push({
        label: 'Sobra Aproveitável',
        lengthMm: wasteMm,
        color: '#334155',
      });
    }
    return {
      barIndex: idx + 1,
      barLengthMm,
      usedMm: bar.usedMm,
      wasteMm,
      efficiencyPct,
      segments,
    };
  });
}

/**
 * Extrai o plano de corte completo (Metalon Alumínio 10×10 mm + Chapas ACM 4 mm + Ferragens)
 * e o peso real em alumínio da estrutura externa do Ar Condicionado na porta direita traseira.
 */
export function extractAirConditionerCutStats(
  config?: Partial<AirConditionerConfig>
): AirConditionerCuttingStats {
  const cfg: AirConditionerConfig = {
    ...DEFAULT_AIR_CONDITIONER_CONFIG,
    ...(config || {}),
  };

  const { profileSizeMm, wallThicknessMm, kgPerMeter } = getAcMetalonProfileSpecs(
    cfg.frameProfileSizeMm
  );
  const boxDepthMm = Math.max(40, Math.min(150, Math.round(cfg.frameBoxDepthMm ?? 80)));
  const hasSideAcmPanels = Boolean(cfg.frameBoxSidePanels);
  const frameWidthMm = AC_FRAME_WIDTH_MM;
  const frameHeightMm = AC_FRAME_HEIGHT_MM;
  const innerSpanXMm = frameWidthMm - profileSizeMm * 2; // 521 mm (10×10) ou 501 mm (20×20)
  const rawInnerDepthMm = boxDepthMm - profileSizeMm * 2;
  const innerDepthMm = rawInnerDepthMm > 0 ? rawInnerDepthMm : 0;

  const profileSpec = `Metalon Alumínio ${profileSizeMm}×${profileSizeMm} mm (parede ${wallThicknessMm} mm)`;
  const aluMaterial = `Alumínio Estrutural 6063-T5 (Tubo Quadrado ${profileSizeMm}×${profileSizeMm} mm)`;

  const makeMetalonItem = (
    id: string,
    label: string,
    lengthMm: number,
    qty: number,
    notes: string
  ): AcMetalonCutItem => {
    const totalLinearMm = lengthMm * qty;
    const weightKg = +((totalLinearMm / 1000) * kgPerMeter).toFixed(3);
    return {
      id,
      label,
      lengthMm,
      qty,
      profileSpec,
      material: aluMaterial,
      totalLinearMm,
      weightKg,
      notes,
    };
  };

  const metalonItems: AcMetalonCutItem[] = [
    makeMetalonItem(
      'ac_m_vertical',
      'Montante Vertical (Quadros Frontal e Traseiro)',
      frameHeightMm,
      4,
      '2 verticais no quadro junto ao ACM + 2 verticais no quadro de apoio da condensadora'
    ),
    makeMetalonItem(
      'ac_m_horizontal',
      'Travessa Topo/Base (Quadros Frontal e Traseiro)',
      innerSpanXMm,
      4,
      '2 horizontais no quadro frontal + 2 horizontais no quadro traseiro (encaixe interno)'
    ),
    makeMetalonItem(
      'ac_m_mount_bar',
      'Travessa Horizontal dos Coxins (Condensadora)',
      innerSpanXMm,
      2,
      '2 travessas na face traseira para fixação dos 4 coxins antivibração da condensadora'
    ),
    ...(innerDepthMm > 0
      ? [
          makeMetalonItem(
            'ac_m_depth_post',
            `Coluna de Profundidade dos Cantos (Caixa ${boxDepthMm} mm)`,
            innerDepthMm,
            4,
            `4 barras nos cantos unindo quadro frontal ↔ traseiro (espaço interno livre p/ fios e mangueiras)`
          ),
        ]
      : []),
  ];

  const totalMetalonPieces = metalonItems.reduce((acc, it) => acc + it.qty, 0);
  const totalMetalonLinearM = +(
    metalonItems.reduce((acc, it) => acc + it.totalLinearMm, 0) / 1000
  ).toFixed(2);
  const metalonWeightKg = +(totalMetalonLinearM * kgPerMeter).toFixed(2);

  const plan6m = packLinearBars(metalonItems, 6000);
  const plan3m = packLinearBars(metalonItems, 3000);

  // Chapas de ACM 6 mm
  const acmItems: AcAcmSheetItem[] = [];
  const mainAcmArea = +((0.560 * 0.490)).toFixed(3);
  acmItems.push({
    id: 'ac_acm_window',
    label: 'Chapa ACM 6mm — Substituição Vidro Porta Direita',
    lengthMm: 560,
    widthMm: 490,
    thicknessMm: AC_ACM_THICKNESS_MM,
    qty: 1,
    areaM2: mainAcmArea,
    totalAreaM2: mainAcmArea,
    weightKg: +(mainAcmArea * ACM_6MM_KG_PER_M2).toFixed(2),
    notes: 'Fecha o vão do vidro direito traseiro com furos vedados p/ mangueiras, fiação 12V e dreno',
  });

  if (hasSideAcmPanels) {
    const sideArea = +(((frameHeightMm / 1000) * (boxDepthMm / 1000))).toFixed(3);
    acmItems.push({
      id: 'ac_acm_side_lr',
      label: 'Tira Lateral ACM 6mm (Esq./Dir. da Caixa de Fios)',
      lengthMm: frameHeightMm,
      widthMm: boxDepthMm,
      thicknessMm: AC_ACM_THICKNESS_MM,
      qty: 2,
      areaM2: sideArea,
      totalAreaM2: +(sideArea * 2).toFixed(3),
      weightKg: +(sideArea * 2 * ACM_6MM_KG_PER_M2).toFixed(2),
      notes: `Fechamento lateral esquerdo e direito ao redor da caixa de metalon ${profileSizeMm}×${profileSizeMm} mm`,
    });

    const topBotLenMm = frameWidthMm + AC_ACM_THICKNESS_MM * 2;
    const tbArea = +(((topBotLenMm / 1000) * (boxDepthMm / 1000))).toFixed(3);
    acmItems.push({
      id: 'ac_acm_side_tb',
      label: 'Tira Topo/Base ACM 6mm (Caixa de Fios)',
      lengthMm: topBotLenMm,
      widthMm: boxDepthMm,
      thicknessMm: AC_ACM_THICKNESS_MM,
      qty: 2,
      areaM2: tbArea,
      totalAreaM2: +(tbArea * 2).toFixed(3),
      weightKg: +(tbArea * 2 * ACM_6MM_KG_PER_M2).toFixed(2),
      notes: 'Fechamento superior e inferior da caixa de fiação em ACM 6mm',
    });
  }

  const totalAcmPieces = acmItems.reduce((acc, it) => acc + it.qty, 0);
  const totalAcmAreaM2 = +acmItems.reduce((acc, it) => acc + it.totalAreaM2, 0).toFixed(3);
  const acmWeightKg = +(totalAcmAreaM2 * ACM_6MM_KG_PER_M2).toFixed(2);

  const hardwareItems: AcHardwareItem[] = [
    {
      label: 'Coxins Antivibração + Parafusos M8 Inox',
      qty: 4,
      unit: 'cj',
      spec: 'Ø26 × 6 mm Borracha Shore 65A + M8 Inox',
      notes: 'Fixam a condensadora nas 2 travessas horizontais reduzindo vibração na porta',
    },
    {
      label: 'Calços de Borracha + Parafusos M6 Inox (Ancoragem Porta)',
      qty: 6,
      unit: 'cj',
      spec: '20×24×4 mm + M6 Inox c/ porca travante',
      notes: `Prendem o quadro frontal de alumínio ${profileSizeMm}×${profileSizeMm} nas colunas sólidas da porta direita`,
    },
    {
      label: 'Rebites Pop Inox + Selante PU Automotivo',
      qty: 8,
      unit: 'un',
      spec: 'Rebite Ø4,8 mm Inox + Vedação PU Preta',
      notes: 'Fixação estanque da chapa de ACM 6 mm no vão do vidro original',
    },
    {
      label: 'Passa-Muros de Borracha Vedados',
      qty: 4,
      unit: 'un',
      spec: '1× Mangueiras + 1× Chicote 12V + 2× Dreno',
      notes: 'Passagem estanque pelo ACM evitando infiltração de água para dentro do veículo',
    },
  ];

  // Parafusos inox, coxins, passa-muros e selante PU ≈ 0.35 kg
  const hardwareWeightKg = 0.35;
  const totalStructureWeightKg = +(metalonWeightKg + acmWeightKg + hardwareWeightKg).toFixed(2);

  return {
    enabled: Boolean(cfg.enabled),
    frameWidthMm,
    frameHeightMm,
    boxDepthMm,
    profileSizeMm,
    wallThicknessMm,
    hasSideAcmPanels,
    metalonItems,
    totalMetalonPieces,
    totalMetalonLinearM,
    metalonKgPerMeter: kgPerMeter,
    metalonWeightKg,
    plan6m,
    plan3m,
    acmItems,
    totalAcmPieces,
    totalAcmAreaM2,
    acmWeightKg,
    hardwareItems,
    hardwareWeightKg,
    totalStructureWeightKg,
    totalAllCutPieces: totalMetalonPieces + totalAcmPieces,
  };
}
