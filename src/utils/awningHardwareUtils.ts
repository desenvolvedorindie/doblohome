import { AwningConfig, AwningSide, AwningType } from '../types/awning';

/**
 * Utilitários para Cálculo e Otimização do Plano de Corte Linear da Ferragem do Toldo Retrátil Overland
 * (Toldo Asa de Morcego 270° e Toldo Traseiro Reto para Fiat Doblò).
 *
 * Mantém o cálculo da ferragem e o plano de corte 100% SEPARADOS da estrutura principal do rack solar
 * e da marcenaria da van.
 */

export interface AwningProfileItem {
  key: string;
  label: string;
  spec: string;
  profileType: 'rectangular_tube' | 'round_tube' | 'channel_u' | 'angle_bracket';
  dimensionsMm: string;
  lengthMm: number;
  lengthM: number;
  qty: number;
  totalLengthM: number;
  weightKgPerMeter: number;
  totalWeightKg: number;
  purpose: string;
  color: string;
}

export interface AwningFittingItem {
  key: string;
  label: string;
  spec: string;
  qty: number;
  unit: string;
  material: string;
  group: 'pivot_assembly' | 'mounting_brackets' | 'hardware' | 'telescopic_locks' | 'anchoring';
  notes: string;
}

export interface AwningCutSegment {
  label: string;
  lengthMm: number;
  color: string;
  pct: number;
  isWaste?: boolean;
}

export interface AwningArmWrapStripsSpec {
  stripsPerArm: number;
  seamFlangeMm: number;
  endHemMarginMm: number;
  finishedLengthMm: number;
  cutLengthMm: number;
  roundArmCount: number;
  roundTubeDiameterMm: number;
  roundArcMm: number;
  roundStripWidthMm: number;
  roundStripsQty: number;
  fixedArmCount: number;
  fixedTubeSizeMm: number;
  fixedArcMm: number;
  fixedStripWidthMm: number;
  fixedStripsQty: number;
  totalStripsQty: number;
  totalStripsAreaM2: number;
}

export interface AwningCoverCutSpec {
  material: string;
  color: string;
  caseWidthMm: number;
  caseHeightMm: number;
  caseLengthMm: number;
  bodyCutWidthMm: number;
  bodyCutLengthMm: number;
  endCapCutWidthMm: number;
  endCapCutHeightMm: number;
  endCapsQty: number;
  zipperLengthMm: number;
  totalAreaM2: number;
  notes: string;
}

export interface AwningFabricCutPiece {
  fabricType: string;
  color: string;
  patternType: 'single_rectangular' | 'batwing_sectors' | 'continuous';
  cutWidthMm: number;
  cutLengthMm: number;
  finishedWidthMm: number;
  finishedLengthMm: number;
  hemmingMarginMm: number;
  seamAllowanceMm?: number;
  grossAreaM2: number;
  netAreaM2: number;
  sectorCount?: number;
  sectorRadiusMm?: number;
  sectorAngleDeg?: number;
  innerChordMm?: number;
  radialEdgeMm?: number;
  trapezoidHeightMm?: number;
  armPitchYMm?: number;
  armRadiusMm?: number;
  armWrapStrips?: AwningArmWrapStripsSpec;
  coverCut?: AwningCoverCutSpec;
  eyeletsQty: number;
  reinforcementPatchesQty: number;
  hemmingInstructions: string;
  cuttingNotes: string;
}

export interface AwningBarPlan {
  barIndex: number;
  barLengthMm: number;
  usedMm: number;
  wasteMm: number;
  kerfMm: number;
  efficiencyPct: number;
  segments: AwningCutSegment[];
}

export interface AwningHardwareStats {
  enabled: boolean;
  type: AwningType;
  typeLabel: string;
  side: AwningSide;
  sideLabel: string;
  lengthMm: number;
  extensionMm: number;
  isOpen: boolean;
  totalProfilePieces: number;
  totalLinearMeters: number;
  profilesWeightKg: number;
  fittingsWeightKg: number;
  fabricWeightKg: number;
  totalAwningWeightKg: number;
  profileItems: AwningProfileItem[];
  fittings: AwningFittingItem[];
  fabricCut: AwningFabricCutPiece;
  plan6m: AwningBarPlan[];
  plan3m: AwningBarPlan[];
  recommendedBarOption: '6m' | '3m';
}

/**
 * Algoritmo Best-Fit Decreasing para Otimização de Corte Linear 1D de Barras Comerciais de Alumínio
 */
export function computeAwningLinearBarPlan(
  barLengthMm: number,
  pieces: Array<{ label: string; lengthMm: number; color: string }>,
  kerfMm: number = 3
): AwningBarPlan[] {
  interface WorkingBar {
    cuts: Array<{ label: string; lengthMm: number; color: string }>;
    usedMm: number;
  }

  const bars: WorkingBar[] = [];

  // Ordena decrescente pelo comprimento (Best-Fit Decreasing)
  const sorted = [...pieces].sort((a, b) => b.lengthMm - a.lengthMm);

  sorted.forEach((p) => {
    let bestBarIdx = -1;
    let minRemainingSpace = Infinity;

    // Procura a barra existente que melhor acomoda a peça com menor sobra
    for (let i = 0; i < bars.length; i++) {
      const b = bars[i];
      const addedKerf = b.cuts.length > 0 ? kerfMm : 0;
      const spaceNeeded = p.lengthMm + addedKerf;
      const spaceRemaining = barLengthMm - (b.usedMm + spaceNeeded);

      if (spaceRemaining >= 0 && spaceRemaining < minRemainingSpace) {
        minRemainingSpace = spaceRemaining;
        bestBarIdx = i;
      }
    }

    if (bestBarIdx !== -1) {
      const b = bars[bestBarIdx];
      const addedKerf = b.cuts.length > 0 ? kerfMm : 0;
      b.cuts.push(p);
      b.usedMm += p.lengthMm + addedKerf;
    } else {
      bars.push({
        cuts: [p],
        usedMm: p.lengthMm
      });
    }
  });

  return bars.map((b, idx) => {
    const wasteMm = Math.max(0, barLengthMm - b.usedMm);
    const cutsTotalMm = b.cuts.reduce((acc, c) => acc + c.lengthMm, 0);
    const kerfTotalMm = Math.max(0, b.usedMm - cutsTotalMm);
    const efficiencyPct = +(cutsTotalMm / barLengthMm * 100).toFixed(1);

    const segments: AwningCutSegment[] = b.cuts.map((c) => ({
      label: c.label,
      lengthMm: c.lengthMm,
      color: c.color,
      pct: +(c.lengthMm / barLengthMm * 100).toFixed(1)
    }));

    if (wasteMm > 0) {
      segments.push({
        label: 'Sobra Aproveitável',
        lengthMm: wasteMm,
        color: 'rgba(100, 116, 139, 0.35)',
        pct: +(wasteMm / barLengthMm * 100).toFixed(1),
        isWaste: true
      });
    }

    return {
      barIndex: idx + 1,
      barLengthMm,
      usedMm: cutsTotalMm,
      wasteMm,
      kerfMm: kerfTotalMm,
      efficiencyPct,
      segments
    };
  });
}

/**
 * Extrai todas as dimensões, lista de peças de alumínio, ferragens/acessórios e planos de corte lineares
 * exclusivos para o Toldo Overland (Asa de Morcego 270° ou Traseiro Reto).
 */
/**
 * Calcula a geometria real planificada (2D) de cada gomo do Toldo Asa de Morcego 270°,
 * refletindo exatamente a malha 3D borda-a-borda de AwningSystem.ts:
 * - 5 hastes horizontais (Ø 24mm, raio 12mm) a 0°, 67.5°, 135°, 202.5°, 270° -> 4 gomos
 * - Degrau vertical de armPitchYMm (26mm = 24mm tubo + 2mm arruela) entre hastes vizinhas
 * - Tecido conectando a borda externa de um cilindro diretamente à borda do cilindro vizinho
 */
export function computeBatwingSectorGeometry(
  extensionMm: number,
  armRadiusMm: number = 12,
  armPitchYMm: number = 26
) {
  const sectorCount = 4;
  const deltaTheta = (Math.PI * 3) / 8; // 67.5°
  const rStartMm = Math.min(extensionMm * 0.02, 15);
  const tStart = rStartMm / Math.max(100, extensionMm);
  const steps = 20;

  // Braço A em θ = 0 (eixo +Z, y = 0) e Braço B em θ = 67.5° (y = armPitchYMm)
  const axA = 0, azA = 1;
  const axB = Math.sin(deltaTheta), azB = Math.cos(deltaTheta);

  const edgePoint = (
    cxA: number, cyA: number, czA: number, uX: number, uZ: number,
    cxB: number, cyB: number, czB: number
  ) => {
    const dx = cxB - cxA;
    const dy = cyB - cyA;
    const dz = czB - czA;
    const proj = dx * uX + dz * uZ;
    let rx = dx - proj * uX;
    let ry = dy;
    let rz = dz - proj * uZ;
    const len = Math.hypot(rx, ry, rz) || 1;
    rx /= len; ry /= len; rz /= len;
    return { x: cxA + rx * armRadiusMm, y: cyA + ry * armRadiusMm, z: czA + rz * armRadiusMm };
  };

  let radialEdgeMm = 0;
  let innerChordMm = 0;
  let outerChordMm = 0;
  let sectorAreaMm2 = 0;
  let prevA: { x: number; y: number; z: number } | null = null;
  let prevB: { x: number; y: number; z: number } | null = null;

  const dist3 = (p: { x: number; y: number; z: number }, q: { x: number; y: number; z: number }) =>
    Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);

  const triArea = (
    p: { x: number; y: number; z: number },
    q: { x: number; y: number; z: number },
    r: { x: number; y: number; z: number }
  ) => {
    const ux = q.x - p.x, uy = q.y - p.y, uz = q.z - p.z;
    const vx = r.x - p.x, vy = r.y - p.y, vz = r.z - p.z;
    const cx = uy * vz - uz * vy;
    const cy = uz * vx - ux * vz;
    const cz = ux * vy - uy * vx;
    return 0.5 * Math.hypot(cx, cy, cz);
  };

  for (let s = 0; s <= steps; s++) {
    const u = s / steps;
    const t = tStart + (1 - tStart) * (u * u);
    const r = t * extensionMm;

    const cAx = 0, cAy = 0, cAz = r;
    const cBx = axB * r, cBy = armPitchYMm, cBz = azB * r;

    const eA = edgePoint(cAx, cAy, cAz, axA, azA, cBx, cBy, cBz);
    const eB = edgePoint(cBx, cBy, cBz, axB, azB, cAx, cAy, cAz);

    if (s === 0) innerChordMm = dist3(eA, eB);
    if (s === steps) outerChordMm = dist3(eA, eB);

    if (prevA && prevB) {
      radialEdgeMm += dist3(prevA, eA);
      sectorAreaMm2 += triArea(prevA, prevB, eB) + triArea(prevA, eB, eA);
    }
    prevA = eA;
    prevB = eB;
  }

  const halfDiff = (outerChordMm - innerChordMm) / 2;
  const trapezoidHeightMm = Math.sqrt(Math.max(1, radialEdgeMm * radialEdgeMm - halfDiff * halfDiff));
  const unfoldedAngleDeg = +(
    (2 * Math.asin(Math.min(1, halfDiff / Math.max(1, radialEdgeMm))) * 180) / Math.PI
  ).toFixed(1);
  const sectorNetAreaM2 = sectorAreaMm2 / 1_000_000;
  const totalNetAreaM2 = +(sectorNetAreaM2 * sectorCount).toFixed(2);

  return {
    sectorCount,
    armRadiusMm,
    armPitchYMm,
    innerChordMm: Math.round(innerChordMm),
    outerChordMm: Math.round(outerChordMm),
    radialEdgeMm: Math.round(radialEdgeMm),
    trapezoidHeightMm: Math.round(trapezoidHeightMm),
    unfoldedAngleDeg,
    sectorNetAreaM2: +sectorNetAreaM2.toFixed(3),
    totalNetAreaM2
  };
}

export function extractAwningHardwareStats(config?: Partial<AwningConfig>): AwningHardwareStats {
  const enabled = config?.enabled ?? true;
  const type: AwningType = config?.type === 'rear' ? 'rear' : 'batwing_270';
  const side: AwningSide = config?.side
    ? config.side
    : (type === 'rear' ? 'rear' : 'passenger');

  let rawLength = config?.lengthMm;
  // Se o tipo for batwing e o comprimento for de toldo traseiro (ex: <= 1600mm), adota 1750mm
  // Se o tipo for rear e o comprimento não for especificado, adota 1400mm (traseiro) ou 1800mm (lateral)
  if (type === 'batwing_270' && (!rawLength || rawLength <= 1600)) {
    rawLength = 1750;
  } else if (type === 'rear' && !rawLength) {
    rawLength = side === 'rear' ? 1400 : 1800;
  }
  const lengthMm = Math.max(1200, Math.min(2500, rawLength || (type === 'rear' ? (side === 'rear' ? 1400 : 1800) : 1750)));

  let rawExt = config?.extensionMm;
  if (type === 'batwing_270' && (!rawExt || rawExt === 2000)) {
    rawExt = 1700;
  } else if (type === 'rear' && !rawExt) {
    rawExt = 2000;
  }
  const extensionMm = Math.max(1200, Math.min(2600, rawExt || (type === 'rear' ? 2000 : 1700)));
  const isOpen = config?.isOpen ?? false;

  const sideLabel = side === 'rear'
    ? 'Traseira (Atrás)'
    : side === 'passenger'
      ? 'Lado Passageiro (Direita)'
      : 'Lado Motorista (Esquerda)';

  const typeLabel = type === 'batwing_270'
    ? 'Asa de Morcego 270° Overland'
    : (side === 'rear' ? 'Toldo Traseiro Reto Overland' : `Toldo Reto Lateral Overland (${sideLabel})`);

  const profileItems: AwningProfileItem[] = [];
  const fittings: AwningFittingItem[] = [];

  // Paleta de cores para identificação visual rápida de cada peça no plano de corte
  const COLORS = {
    backbone: '#38bdf8',  // Sky blue
    arms: '#f59e0b',      // Amber
    leadBar: '#06b6d4',   // Cyan
    tensionArms: '#eab308', // Yellow
    upperPoles: '#10b981', // Emerald
    lowerPoles: '#14b8a6', // Teal
  };

  let effectiveFabricCut!: AwningFabricCutPiece;
  if (type === 'batwing_270') {
    // ---------------------------------------------------------
    // 1. TOLDO ASA DE MORCEGO 270° (EXPEDIÇÃO OVERLAND)
    // ---------------------------------------------------------

    // 1.1 1ª Haste Fixa Estrutural 30×30mm (Backbone Longitudinal Fixo no Rack — envolvida por 2 tiras costuradas)
    const backboneLengthMm = lengthMm; // ex: 1750mm
    profileItems.push({
      key: 'awning_backbone',
      label: '1ª Haste Fixa Estrutural 30×30mm (Backbone)',
      spec: 'Barra Quadrada Alumínio/Ferro 30x30mm (Furo Pivô Ø11mm)',
      profileType: 'rectangular_tube',
      dimensionsMm: '30 × 30 mm (Parede 2.0mm)',
      lengthMm: backboneLengthMm,
      lengthM: +(backboneLengthMm / 1000).toFixed(3),
      qty: 1,
      totalLengthM: +(backboneLengthMm / 1000).toFixed(3),
      weightKgPerMeter: 0.72,
      totalWeightKg: +(0.72 * (backboneLengthMm / 1000)).toFixed(2),
      purpose: '1ª haste fixa longitudinal no rack com furo do pivô, envolvida por 2 tiras costuradas (superior e inferior) para vedação estanque do 1º gomo',
      color: COLORS.backbone
    });

    // 1.2 4 Braços Radiais Articulados em Tubo Redondo Ø24mm (2ª a 5ª hastes cobrindo 270°)
    const radialArmLengthMm = extensionMm; // ex: 1700mm
    const radialArmQty = 4;
    profileItems.push({
      key: 'awning_radial_arms',
      label: 'Braços Radiais Articulados (Leque 270°)',
      spec: 'Tubo Redondo Alumínio Estrutural Ø24mm (Parede 2.0mm)',
      profileType: 'round_tube',
      dimensionsMm: 'Ø 24 mm ext. (Parede 2.0mm)',
      lengthMm: radialArmLengthMm,
      lengthM: +(radialArmLengthMm / 1000).toFixed(3),
      qty: radialArmQty,
      totalLengthM: +((radialArmLengthMm * radialArmQty) / 1000).toFixed(3),
      weightKgPerMeter: 0.40,
      totalWeightKg: +(0.40 * (radialArmLengthMm * radialArmQty / 1000)).toFixed(2),
      purpose: '4 hastes radiais redondas articuladas no pivô central cobrindo a lateral e traseira completa da van',
      color: COLORS.arms
    });

    // 1.3 Poste Telescópico Central de Apoio ao Solo (Apenas no braço do meio #3)
    // Estágio Superior (Tubo redondo externo Ø28mm x 1.5mm)
    const upperPoleLengthMm = 1150;
    const polesQty = 1;
    profileItems.push({
      key: 'awning_poles_upper',
      label: 'Poste Central de Solo — Estágio Superior Externo',
      spec: 'Tubo Redondo Alumínio Ø28mm (Parede 1.5mm)',
      profileType: 'round_tube',
      dimensionsMm: 'Ø 28 mm ext. (Parede 1.5mm)',
      lengthMm: upperPoleLengthMm,
      lengthM: +(upperPoleLengthMm / 1000).toFixed(3),
      qty: polesQty,
      totalLengthM: +((upperPoleLengthMm * polesQty) / 1000).toFixed(3),
      weightKgPerMeter: 0.34,
      totalWeightKg: +(0.34 * (upperPoleLengthMm * polesQty / 1000)).toFixed(2),
      purpose: 'Corpo telescópico superior articulado na ponta do braço central (#3) com trava twist-lock',
      color: COLORS.upperPoles
    });

    // Estágio Inferior (Tubo redondo interno deslizante Ø22mm x 1.5mm)
    const lowerPoleLengthMm = 1100;
    profileItems.push({
      key: 'awning_poles_lower',
      label: 'Poste Central de Solo — Estágio Inferior Deslizante',
      spec: 'Tubo Redondo Alumínio Ø22mm (Parede 1.5mm)',
      profileType: 'round_tube',
      dimensionsMm: 'Ø 22 mm ext. (Parede 1.5mm)',
      lengthMm: lowerPoleLengthMm,
      lengthM: +(lowerPoleLengthMm / 1000).toFixed(3),
      qty: polesQty,
      totalLengthM: +((lowerPoleLengthMm * polesQty) / 1000).toFixed(3),
      weightKgPerMeter: 0.26,
      totalWeightKg: +(0.26 * (lowerPoleLengthMm * polesQty / 1000)).toFixed(2),
      purpose: 'Haste telescópica inferior ajustável de altura (1.20m a 2.15m) conectada à sapata de solo',
      color: COLORS.lowerPoles
    });

    // 1.4 Ferragens, Mancais, Parafusos e Acessórios
    fittings.push(
      {
        key: 'awning_batwing_pivot_hub',
        label: 'Mancal Central do Pivô 270° com Eixo em Inox',
        spec: 'Bloco de Alumínio Naval Usinado CNC + Eixo Aço Inox 304 Ø16mm',
        qty: 1,
        unit: 'cj',
        material: 'Alumínio 6061-T6 + Inox 304',
        group: 'pivot_assembly',
        notes: 'Pivô de alta resistência na quina traseira do rack com buchas de teflon antifricção para os 5 braços'
      },
      {
        key: 'awning_batwing_arm_brackets',
        label: 'Terminais Articulados dos Braços no Pivô',
        spec: 'Chapas Duplas Dobradas Alumínio 4.0mm com Buchas Autolubrificantes',
        qty: 5,
        unit: 'pç',
        material: 'Alumínio 5052-H34 + Teflon',
        group: 'pivot_assembly',
        notes: 'Articulação individual de cada braço radial com rotação suave independente'
      },
      {
        key: 'awning_mount_brackets_l',
        label: 'Suportes Reforçados em L para Fixação no Rack',
        spec: 'Cantoneira Pesada Aço Inox 304 60x60x4.0mm (Furação M8)',
        qty: 3,
        unit: 'pç',
        material: 'Aço Inoxidável 304',
        group: 'mounting_brackets',
        notes: 'Ancoragem da calha dorsal nas canaletas T-Slot / longarina do rack Doblò'
      },
      {
        key: 'awning_t_nuts_m8',
        label: 'Porcas Martelo T-Nut M8 + Parafusos Inox M8x25mm',
        spec: 'Porca T-Slot 40x40 M8 + Parafuso Sextavado Interno Inox A2 M8x25',
        qty: 6,
        unit: 'cj',
        material: 'Aço Inox 304 + Aço Galvanizado',
        group: 'hardware',
        notes: 'Fixação firme dos 3 suportes L na ranhura de 8mm do perfil de alumínio 40x40'
      },
      {
        key: 'awning_arm_pivot_bolts',
        label: 'Parafuso Central do Pivô M10×220mm com Porca Parlock',
        spec: 'Parafuso Sextavado Inox A2 M10×220mm + Porca Auto-travante M10',
        qty: 1,
        unit: 'cj',
        material: 'Aço Inoxidável 304',
        group: 'hardware',
        notes: 'Eixo vertical único que atravessa todas as 5 hastes radiais, rolimãs e arruelas no pivô'
      },
      {
        key: 'awning_pivot_washers',
        label: 'Arruelas Lisas Inox M10 (Base e Entre Hastes)',
        spec: 'Arruela Lisa Inox A2 M10 (Ø26mm × 2.0mm)',
        qty: 6,
        unit: 'pç',
        material: 'Aço Inoxidável 304',
        group: 'hardware',
        notes: '1 arruela na base (sobre a barra 30×60mm) + 4 nos vãos entre hastes + 1 no topo'
      },
      {
        key: 'awning_fabric_wrap_strips',
        label: 'Tiras Envolventes dos Tubos (Costura Superior + Inferior)',
        spec: '8× Tiras 80mm (Tubos Ø24mm) + 2× Tiras 100mm (Barra 30×30mm) • Costura Estanque sem Ilhoses',
        qty: 10,
        unit: 'pç',
        material: 'Tecido Acrílico Náutico Impermeável UV50+',
        group: 'anchoring',
        notes: '2 tiras por haste (1 superior + 1 inferior) envolvendo completamente cada tubo com abas laterais de 20mm para costura dupla junto aos gomos'
      },
      {
        key: 'awning_caps_round_24',
        label: 'CAP / Ponteira Plástica Redonda Ø24mm (Hastes Móveis)',
        spec: 'Ponteira Interna PEAD Preta Ø24mm c/ Flange de Acabamento',
        qty: 8,
        unit: 'pç',
        material: 'Polietileno de Alta Densidade (PEAD)',
        group: 'hardware',
        notes: '2 tampões por haste nas 4 hastes redondas Ø24mm (vedação contra água e acabamento)'
      },
      {
        key: 'awning_caps_square_30',
        label: 'CAP / Ponteira Plástica Quadrada 30×30mm (1ª Haste Fixa)',
        spec: 'Ponteira Interna PEAD Preta 30×30mm c/ Aletas de Retenção',
        qty: 2,
        unit: 'pç',
        material: 'Polietileno de Alta Densidade (PEAD)',
        group: 'hardware',
        notes: 'Vedação das 2 pontas da 1ª haste fixa 30×30mm'
      },
      {
        key: 'awning_caps_rect_30x60',
        label: 'CAP / Ponteira Plástica Retangular 30×60mm (Base do Pivô)',
        spec: 'Ponteira Interna PEAD Preta 30×60mm c/ Aletas de Retenção',
        qty: 1,
        unit: 'pç',
        material: 'Polietileno de Alta Densidade (PEAD)',
        group: 'hardware',
        notes: 'Acabamento da ponta externa da barra de ferro 30×60mm da base do pivô'
      },
      {
        key: 'awning_pole_twist_locks',
        label: 'Trava Rápida de Ajuste Telescópico Central (Twist-Lock)',
        spec: 'Anel Expansor de Poliacetal c/ Rosca ou Abraçadeira Rápida M6',
        qty: 1,
        unit: 'pç',
        material: 'Nylon Reforçado + Inox',
        group: 'telescopic_locks',
        notes: 'Bloqueio instantâneo da altura dos 3 postes telescópicos verticais'
      },
      {
        key: 'awning_ground_feet',
        label: 'Sapata Articulada de Apoio ao Solo com Furo para Estaca',
        spec: 'Base Circular Ø60mm Alumínio Fundido com Pino Articulado Ø8mm',
        qty: 1,
        unit: 'pç',
        material: 'Alumínio + Aço Galvanizado',
        group: 'anchoring',
        notes: 'Distribui a carga no solo e permite estaquear contra ventos fortes'
      },
      {
        key: 'awning_pegs_and_ropes',
        label: 'Kit de Ancoragem (Estacas de Solo + Cordas Paracord com Esticador)',
        spec: '2× Estacas de Aço Ø6x200mm + 2× Cordas Paracord 3.5m c/ Tensor Alumínio',
        qty: 1,
        unit: 'kit',
        material: 'Aço Galvanizado + Corda Náutica',
        group: 'anchoring',
        notes: 'Amarras anti-vento indispensáveis para estabilidade overland em acampamentos'
      }
    );

    const isContinuous = false;
    const sectorGeom = computeBatwingSectorGeometry(extensionMm, 12, 26);
    const hemmingMarginMm = 40;
    const seamAllowanceMm = 30;

    // Cálculo das 2 tiras envolventes por haste (superior + inferior) costuradas para envolver cada tubo sem ilhoses
    const seamFlangeMm = 20; // 20mm de aba de costura em cada lateral da tira
    const endHemMarginMm = 20; // 20mm de bainha em cada extremidade da tira
    const stripFinishedLengthMm = sectorGeom.radialEdgeMm;
    const stripCutLengthMm = stripFinishedLengthMm + endHemMarginMm * 2;
    const roundTubeDiameterMm = 24;
    const roundArcMm = Math.ceil(Math.PI * (roundTubeDiameterMm / 2 + 0.7)); // ~40mm (37.7mm meio perímetro + folga)
    const roundStripWidthMm = roundArcMm + seamFlangeMm * 2; // 80mm (40mm arco + 2×20mm abas)
    const roundArmCount = 4;
    const roundStripsQty = roundArmCount * 2; // 8 tiras

    const fixedTubeSizeMm = 30;
    const fixedArcMm = fixedTubeSizeMm * 2; // 60mm (meio perímetro 30+15+15)
    const fixedStripWidthMm = fixedArcMm + seamFlangeMm * 2; // 100mm (60mm + 2×20mm abas)
    const fixedArmCount = 1;
    const fixedStripsQty = fixedArmCount * 2; // 2 tiras

    const totalStripsQty = roundStripsQty + fixedStripsQty; // 10 tiras
    const totalStripsAreaM2 = +(
      ((roundStripsQty * roundStripWidthMm + fixedStripsQty * fixedStripWidthMm) * stripCutLengthMm) /
      1_000_000
    ).toFixed(2);

    const armWrapStrips: AwningArmWrapStripsSpec = {
      stripsPerArm: 2,
      seamFlangeMm,
      endHemMarginMm,
      finishedLengthMm: stripFinishedLengthMm,
      cutLengthMm: stripCutLengthMm,
      roundArmCount,
      roundTubeDiameterMm,
      roundArcMm,
      roundStripWidthMm,
      roundStripsQty,
      fixedArmCount,
      fixedTubeSizeMm,
      fixedArcMm,
      fixedStripWidthMm,
      fixedStripsQty,
      totalStripsQty,
      totalStripsAreaM2
    };

    // Cálculo do tecido da Capa / Bolsa Protetora do Toldo (Estojo 120×180×lengthMm com zíper frontal)
    const coverCaseW = 120;
    const coverCaseH = 180;
    const coverSeamMm = 20; // 20mm costura por borda (+40mm)
    const zipperFlapMm = 50; // aba cobre-zíper
    const coverBodyCutW = 2 * (coverCaseW + coverCaseH) + zipperFlapMm + coverSeamMm * 2; // 690mm
    const coverBodyCutL = lengthMm + coverSeamMm * 2; // ex: 1790mm
    const coverEndCapW = coverCaseW + coverSeamMm * 2; // 160mm
    const coverEndCapH = coverCaseH + coverSeamMm * 2; // 220mm
    const coverTotalAreaM2 = +(
      (coverBodyCutW * coverBodyCutL + 2 * coverEndCapW * coverEndCapH) /
      1_000_000
    ).toFixed(2);
    const coverCut: AwningCoverCutSpec = {
      material: 'Lona PVC 1000D Impermeável UV50+ (Preta)',
      color: 'Preto Fosco Overland',
      caseWidthMm: coverCaseW,
      caseHeightMm: coverCaseH,
      caseLengthMm: lengthMm,
      bodyCutWidthMm: coverBodyCutW,
      bodyCutLengthMm: coverBodyCutL,
      endCapCutWidthMm: coverEndCapW,
      endCapCutHeightMm: coverEndCapH,
      endCapsQty: 2,
      zipperLengthMm: lengthMm + 200,
      totalAreaM2: coverTotalAreaM2,
      notes: `Capa para estojo ${coverCaseW}×${coverCaseH}×${lengthMm}mm: 1 corpo envolvente (${coverBodyCutW}×${coverBodyCutL}mm c/ aba cobre-zíper 50mm) + 2 tampas laterais (${coverEndCapW}×${coverEndCapH}mm) + zíper nº 10 (${lengthMm + 200}mm).`
    };

    // Área bruta considera margem de bainha perimetral (+80mm nas dimensões de corte) + tiras envolventes
    const grossScale = ((extensionMm + hemmingMarginMm * 2) / Math.max(100, extensionMm)) ** 2;
    const continuousGrossAreaM2 = +(sectorGeom.totalNetAreaM2 * grossScale * 1.05 + totalStripsAreaM2).toFixed(2);
    const sectorsGrossAreaM2 = +(sectorGeom.totalNetAreaM2 * grossScale * 1.12 + totalStripsAreaM2).toFixed(2);

    const fabricCut: AwningFabricCutPiece = isContinuous
      ? {
        fabricType: 'Tecido Acrílico Náutico Impermeável UV50+',
        color: 'Coyote Sand / Areia Overland',
        patternType: 'continuous',
        cutWidthMm: (extensionMm + hemmingMarginMm * 2) * 2,
        cutLengthMm: extensionMm + hemmingMarginMm * 2,
        finishedWidthMm: extensionMm * 2,
        finishedLengthMm: extensionMm,
        hemmingMarginMm,
        seamAllowanceMm: 0,
        grossAreaM2: continuousGrossAreaM2,
        netAreaM2: sectorGeom.totalNetAreaM2,
        sectorCount: 1,
        sectorRadiusMm: extensionMm + hemmingMarginMm * 2,
        sectorAngleDeg: 270,
        innerChordMm: sectorGeom.innerChordMm,
        radialEdgeMm: sectorGeom.radialEdgeMm,
        trapezoidHeightMm: sectorGeom.trapezoidHeightMm,
        armPitchYMm: sectorGeom.armPitchYMm,
        armRadiusMm: sectorGeom.armRadiusMm,
        armWrapStrips,
        coverCut,
        eyeletsQty: 0,
        reinforcementPatchesQty: 6,
        hemmingInstructions: `Bainha perimetral dupla 20mm + 20mm pespontada c/ fio poliamida nº 40 em todo o perímetro 270°. Costura de ${totalStripsQty} tiras envolventes (2 por haste: superior + inferior) para abraçar os 5 braços sem furos ou vazamentos.`,
        cuttingNotes: `Corte contínuo inteiriço em leque de 270° (Monobloco sem emendas radiais). 4 setores entre 5 hastes (lado radial real borda-a-borda: ${sectorGeom.radialEdgeMm}mm, base externa ${sectorGeom.outerChordMm}mm, ângulo planificado ${sectorGeom.unfoldedAngleDeg}°).`
      }
      : {
        fabricType: 'Tecido Acrílico Náutico Impermeável UV50+',
        color: 'Coyote Sand / Areia Overland',
        patternType: 'batwing_sectors',
        cutWidthMm: sectorGeom.outerChordMm + hemmingMarginMm * 2,
        cutLengthMm: extensionMm + hemmingMarginMm * 2,
        finishedWidthMm: sectorGeom.outerChordMm,
        finishedLengthMm: extensionMm,
        hemmingMarginMm,
        seamAllowanceMm,
        grossAreaM2: sectorsGrossAreaM2,
        netAreaM2: sectorGeom.totalNetAreaM2,
        sectorCount: sectorGeom.sectorCount,
        sectorRadiusMm: extensionMm + hemmingMarginMm * 2,
        sectorAngleDeg: sectorGeom.unfoldedAngleDeg,
        innerChordMm: sectorGeom.innerChordMm,
        radialEdgeMm: sectorGeom.radialEdgeMm,
        trapezoidHeightMm: sectorGeom.trapezoidHeightMm,
        armPitchYMm: sectorGeom.armPitchYMm,
        armRadiusMm: sectorGeom.armRadiusMm,
        armWrapStrips,
        coverCut,
        eyeletsQty: 0,
        reinforcementPatchesQty: 6,
        hemmingInstructions: `Bainha perimetral dupla 20mm + 20mm pespontada c/ fio poliamida nº 40. Fixação estanque sem ilhoses: cada haste é envolvida por 2 tiras (1 superior + 1 inferior) costuradas nas abas laterais (${seamFlangeMm}mm cada lado) unindo os ${sectorGeom.sectorCount} gomos trapezoidais sem vazamentos.`,
        cuttingNotes: `Corte em ${sectorGeom.sectorCount} gomos trapezoidais idênticos + ${totalStripsQty} tiras envolventes (8× ${roundStripWidthMm}×${stripCutLengthMm}mm p/ tubos Ø24mm + 2× ${fixedStripWidthMm}×${stripCutLengthMm}mm p/ barra 30×30mm). Gomo: base externa ${sectorGeom.outerChordMm}mm, base pivô ${sectorGeom.innerChordMm}mm, lado radial ${sectorGeom.radialEdgeMm}mm (${sectorGeom.unfoldedAngleDeg}°).`
      };

    fittings.push({
      key: 'awning_cut_fabric_panel',
      label: isContinuous
        ? 'Lona Cortada Toldo 270° (Peça Única Contínua - Monobloco)'
        : `Lona Cortada Toldo 270° (${sectorGeom.sectorCount} Gomos Radiais + ${totalStripsQty} Tiras Envolventes)`,
      spec: isContinuous
        ? `${fabricCut.fabricType} • Corte Inteiro R=${fabricCut.cutLengthMm}mm (270° Contínuo)`
        : `${fabricCut.fabricType} • ${sectorGeom.sectorCount}× gomos ${fabricCut.finishedWidthMm}×${sectorGeom.radialEdgeMm}mm + ${totalStripsQty} tiras`,
      qty: 1,
      unit: 'cj',
      material: 'Tecido Acrílico Náutico Impermeável + Tiras Envolventes Costuradas',
      group: 'anchoring',
      notes: isContinuous
        ? `Área acabada real 3D: ${fabricCut.netAreaM2} m² (Corte inteiro contínuo de 270° sem emendas entre gomos). 100% impermeável e estanque, com ${totalStripsQty} tiras envolventes (2 por haste).`
        : `Área acabada real 3D: ${fabricCut.netAreaM2} m² (${sectorGeom.sectorCount} gomos trapezoidais cobrindo 270°). Inclui ${totalStripsQty} tiras envolventes (8× ${roundStripWidthMm}×${stripCutLengthMm}mm + 2× ${fixedStripWidthMm}×${stripCutLengthMm}mm), bainhas duplas e reforços em PVC.`
    },
    {
      key: 'awning_cover_bag_fabric',
      label: 'Tecido da Capa / Bolsa Protetora do Toldo (Estojo)',
      spec: `${coverCut.material} • Corpo ${coverBodyCutW}×${coverBodyCutL}mm + 2× Cabeceiras ${coverEndCapW}×${coverEndCapH}mm + Zíper ${coverCut.zipperLengthMm}mm`,
      qty: 1,
      unit: 'cj',
      material: coverCut.material,
      group: 'anchoring',
      notes: coverCut.notes
    });
    effectiveFabricCut = fabricCut;
  } else {
    // ---------------------------------------------------------
    // 2. TOLDO TRASEIRO RETO (OVERLAND REAR AWNING)
    // ---------------------------------------------------------

    // 2.1 Estojo / Tubo Carcaça Traseira de Fixação
    const rearCaseLengthMm = lengthMm; // 1400mm
    profileItems.push({
      key: 'awning_rear_case',
      label: 'Estojo Estrutural de Fixação Traseiro',
      spec: 'Perfil Tubular Alumínio Anodizado Preto Ø90mm / Parede 2.0mm',
      profileType: 'round_tube',
      dimensionsMm: 'Ø 90 mm ext. (Parede 2.0mm)',
      lengthMm: rearCaseLengthMm,
      lengthM: +(rearCaseLengthMm / 1000).toFixed(3),
      qty: 1,
      totalLengthM: +(rearCaseLengthMm / 1000).toFixed(3),
      weightKgPerMeter: 1.48,
      totalWeightKg: +(1.48 * (rearCaseLengthMm / 1000)).toFixed(2),
      purpose: 'Carcaça cilíndrica de montagem na travessa traseira do rack que abriga a lona e o rolete interno',
      color: COLORS.backbone
    });

    // 2.2 Barra Frontal Externa Móvel (Borda Frontal da Lona em Tubo Redondo)
    const leadBarLengthMm = Math.round(rearCaseLengthMm * 0.98); // 1370mm
    profileItems.push({
      key: 'awning_lead_bar',
      label: 'Barra Frontal Móvel (Borda Externa da Lona)',
      spec: 'Tubo Redondo Alumínio c/ Canaleta Keder Ø30mm',
      profileType: 'round_tube',
      dimensionsMm: 'Ø 30 mm (Parede 2.0mm)',
      lengthMm: leadBarLengthMm,
      lengthM: +(leadBarLengthMm / 1000).toFixed(3),
      qty: 1,
      totalLengthM: +(leadBarLengthMm / 1000).toFixed(3),
      weightKgPerMeter: 0.55,
      totalWeightKg: +(0.55 * (leadBarLengthMm / 1000)).toFixed(2),
      purpose: 'Perfil tubular frontal redondo onde a lona se engata e onde se recolhem os postes e braços telescópicos',
      color: COLORS.leadBar
    });

    // 2.3 Braços Articulados / Hastes Telescópicas Horizontais de Tensão (2 unidades em Tubo Redondo)
    const armLengthMm = Math.round(Math.hypot(extensionMm, 120)); // ~2004mm
    profileItems.push({
      key: 'awning_tension_arms',
      label: 'Hastes Laterais Articuladas de Tensão Horizontal',
      spec: 'Tubo Redondo Alumínio Ø25mm (Parede 1.8mm)',
      profileType: 'round_tube',
      dimensionsMm: 'Ø 25 mm ext. (Parede 1.8mm)',
      lengthMm: armLengthMm,
      lengthM: +(armLengthMm / 1000).toFixed(3),
      qty: 2,
      totalLengthM: +((armLengthMm * 2) / 1000).toFixed(3),
      weightKgPerMeter: 0.38,
      totalWeightKg: +(0.38 * (armLengthMm * 2 / 1000)).toFixed(2),
      purpose: 'Hastes redondas que mantêm a lona esticada horizontalmente conectando o estojo à barra frontal',
      color: COLORS.tensionArms
    });

    // 2.4 Postes Telescópicos Verticais de Sustentação ao Solo (2 unidades)
    const upperPoleLengthMm = 1100;
    const lowerPoleLengthMm = 1050;
    profileItems.push(
      {
        key: 'awning_poles_upper',
        label: 'Postes Verticais de Solo — Estágio Superior',
        spec: 'Tubo Redondo Alumínio Ø28mm (Parede 1.5mm)',
        profileType: 'round_tube',
        dimensionsMm: 'Ø 28 mm ext. (Parede 1.5mm)',
        lengthMm: upperPoleLengthMm,
        lengthM: +(upperPoleLengthMm / 1000).toFixed(3),
        qty: 2,
        totalLengthM: +((upperPoleLengthMm * 2) / 1000).toFixed(3),
        weightKgPerMeter: 0.34,
        totalWeightKg: +(0.34 * (upperPoleLengthMm * 2 / 1000)).toFixed(2),
        purpose: 'Postes verticais superiores embutidos na barra frontal',
        color: COLORS.upperPoles
      },
      {
        key: 'awning_poles_lower',
        label: 'Postes Verticais de Solo — Estágio Inferior',
        spec: 'Tubo Redondo Alumínio Ø22mm (Parede 1.5mm)',
        profileType: 'round_tube',
        dimensionsMm: 'Ø 22 mm ext. (Parede 1.5mm)',
        lengthMm: lowerPoleLengthMm,
        lengthM: +(lowerPoleLengthMm / 1000).toFixed(3),
        qty: 2,
        totalLengthM: +((lowerPoleLengthMm * 2) / 1000).toFixed(3),
        weightKgPerMeter: 0.26,
        totalWeightKg: +(0.26 * (lowerPoleLengthMm * 2 / 1000)).toFixed(2),
        purpose: 'Haste telescópica deslizante até o solo com sapata regulável',
        color: COLORS.lowerPoles
      }
    );

    // 2.5 Ferragens de Fixação e Acessórios do Toldo Traseiro
    fittings.push(
      {
        key: 'awning_rear_brackets_l',
        label: 'Suportes Reforçados em L para Travessa Traseira 40x40',
        spec: 'Chapa Aço Inox 304 50x50x4.0mm c/ furação M8',
        qty: 2,
        unit: 'pç',
        material: 'Aço Inoxidável 304',
        group: 'mounting_brackets',
        notes: 'Fixam o estojo traseiro na face posterior da última travessa 40x40 da Doblò'
      },
      {
        key: 'awning_rear_t_nuts_m8',
        label: 'Porcas Martelo T-Nut M8 + Parafusos Inox M8x25mm',
        spec: 'Porca T-Slot 40x40 M8 + Parafuso Inox A2 M8x25mm',
        qty: 4,
        unit: 'cj',
        material: 'Aço Inox 304',
        group: 'hardware',
        notes: 'Prendem os brackets em L nas canaletas do perfil 40x40'
      },
      {
        key: 'awning_knuckle_joints',
        label: 'Articulações Knuckle Giratórias para as Hastes e Postes',
        spec: 'Pivôs Duplos Fundidos em Alumínio c/ Parafusos M6 Inox',
        qty: 4,
        unit: 'cj',
        material: 'Alumínio Injetado + Inox',
        group: 'pivot_assembly',
        notes: 'Permitem dobrar os postes e braços para dentro da calha frontal ao recolher'
      },
      {
        key: 'awning_pole_twist_locks',
        label: 'Travas Rápidas de Ajuste Telescópico (Twist-Lock)',
        spec: 'Anel Expansor de Poliacetal c/ Rosca Rápida 1/4 volta',
        qty: 2,
        unit: 'pç',
        material: 'Poliacetal (POM) + Inox',
        group: 'telescopic_locks',
        notes: 'Bloqueio de altura dos 2 postes verticais'
      },
      {
        key: 'awning_ground_feet',
        label: 'Sapatas Articuladas de Solo c/ Furo para Estacas',
        spec: 'Base Oval Alumínio Estampado 50x30mm c/ Furo Ø8mm',
        qty: 2,
        unit: 'pç',
        material: 'Alumínio + Aço Galvanizado',
        group: 'anchoring',
        notes: 'Apoio no solo com fixação para estacas'
      },
      {
        key: 'awning_pegs_and_ropes',
        label: 'Kit de Ancoragem (Estacas + Cordas Paracord com Esticador)',
        spec: '4× Estacas de Aço Ø6x200mm + 4× Cordas Paracord 3.0m c/ Tensor Alumínio',
        qty: 1,
        unit: 'kit',
        material: 'Aço Galvanizado + Nylon',
        group: 'anchoring',
        notes: 'Ancoragem ao solo contra rajadas de vento traseiras'
      }
    );

    const rearDepthMm = lengthMm;
    const fabricCut: AwningFabricCutPiece = {
      fabricType: 'Oxford Ripstop 600D com Laminação PU 3000mm Impermeável',
      color: 'Cinza Grafite Overland / Verde Militar',
      patternType: 'single_rectangular',
      cutWidthMm: lengthMm + 80,
      cutLengthMm: rearDepthMm + 80,
      finishedWidthMm: lengthMm,
      finishedLengthMm: rearDepthMm,
      hemmingMarginMm: 40,
      grossAreaM2: +(((lengthMm + 80) * (rearDepthMm + 80)) / 1_000_000).toFixed(2),
      netAreaM2: +((lengthMm * rearDepthMm) / 1_000_000).toFixed(2),
      eyeletsQty: 4,
      reinforcementPatchesQty: 4,
      hemmingInstructions: 'Bainha perimetral dupla de 20mm + 20mm (40mm total por borda) com costura pespontada dupla e perfil keder Ø7mm na calha frontal.',
      cuttingNotes: 'Corte retangular único no esquadro 90°. Reforços triangulares em PVC náutico soldado nos 4 cantos dos postes e pivôs.'
    };

    fittings.push({
      key: 'awning_cut_fabric_panel',
      label: 'Lona Cortada Toldo Dobrável (Painel Retangular Único)',
      spec: `${fabricCut.fabricType} • Corte: ${fabricCut.cutWidthMm}×${fabricCut.cutLengthMm}mm`,
      qty: 1,
      unit: 'cj',
      material: 'Tecido Acrílico Náutico + Ilhoses Latão Ø12mm',
      group: 'anchoring',
      notes: `Área acabada: ${fabricCut.netAreaM2} m² (${fabricCut.finishedWidthMm}×${fabricCut.finishedLengthMm}mm). Inclui bainhas duplas, ${fabricCut.eyeletsQty} ilhoses e reforços triangulares em PVC.`
    });
    effectiveFabricCut = fabricCut;
  }

// effectiveFabricCut assigned directly from active fabricCut above

  // ---------------------------------------------------------
  // 3. GERAÇÃO DOS PLANOS DE CORTE LINEARES (6m e 3m)
  // ---------------------------------------------------------
  // Prepara as peças individuais para o algoritmo de corte 1D
  const individualCuts: Array<{ label: string; lengthMm: number; color: string }> = [];

  profileItems.forEach((item) => {
    for (let i = 0; i < item.qty; i++) {
      const suffix = item.qty > 1 ? ` #${i + 1}` : '';
      individualCuts.push({
        label: `${item.label}${suffix}`,
        lengthMm: item.lengthMm,
        color: item.color
      });
    }
  });

  const plan6m = computeAwningLinearBarPlan(6000, individualCuts, 3);
  const plan3m = computeAwningLinearBarPlan(3000, individualCuts, 3);

  // Totais consolidados
  const totalProfilePieces = profileItems.reduce((acc, it) => acc + it.qty, 0);
  const totalLinearMeters = +(profileItems.reduce((acc, it) => acc + it.totalLengthM, 0)).toFixed(2);
  const profilesWeightKg = +(profileItems.reduce((acc, it) => acc + it.totalWeightKg, 0)).toFixed(2);

  // Estimativa de peso dos acessórios e ferragens
  const fittingsWeightKg = type === 'batwing_270' ? 4.8 : 2.5;

  // Estimativa de peso da lona Oxford Ripstop 420D / 600D com capa PVC
  // Asa 270° cobre ~9m² a ~11m² (peso da lona ~5.5kg a 6.5kg)
  // Traseiro Reto cobre ~2.8m² (peso da lona ~2.2kg)
  const fabricWeightKg = type === 'batwing_270' ? 6.2 : 2.8;

  const totalAwningWeightKg = +(profilesWeightKg + fittingsWeightKg + fabricWeightKg).toFixed(1);

  // Opção recomendada de barra comercial
  // Se a maior peça for > 3000mm, obriga 6m; caso contrário, compara a perda total
  const maxPieceLen = Math.max(...individualCuts.map((c) => c.lengthMm));
  let recommendedBarOption: '6m' | '3m' = '6m';
  if (maxPieceLen <= 3000) {
    const waste6m = plan6m.reduce((acc, b) => acc + b.wasteMm, 0);
    const waste3m = plan3m.reduce((acc, b) => acc + b.wasteMm, 0);
    recommendedBarOption = waste6m <= waste3m ? '6m' : '3m';
  }

  return {
    enabled,
    type,
    typeLabel,
    side,
    sideLabel,
    lengthMm,
    extensionMm,
    isOpen,
    totalProfilePieces,
    totalLinearMeters,
    profilesWeightKg,
    fittingsWeightKg,
    fabricWeightKg,
    totalAwningWeightKg,
    profileItems,
    fittings,
    fabricCut: effectiveFabricCut,
    plan6m,
    plan3m,
    recommendedBarOption
  };
}
