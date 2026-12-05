/**
 * Utilitários para Cálculo e Otimização do Plano de Corte Linear dos Tubos de PVC
 * para o Reservatório de Água Potável em formato U (Teto da Fiat Doblò).
 */

export interface PvcCutItem {
  key: string;
  label: string;
  spec: string;
  diameterMm: number;
  lengthMm: number;
  lengthM: number;
  qty: number;
  totalLengthM: number;
  category: string;
  notes: string;
}

export interface PvcFittingItem {
  key: string;
  label: string;
  spec: string;
  qty: number;
  unit: string;
  group: string;
  notes: string;
}

export interface PvcCutSegment {
  label: string;
  lengthMm: number;
  color: string;
  pct: number;
}

export interface PvcBarPlan {
  barIndex: number;
  barLengthMm: number;
  usedMm: number;
  wasteMm: number;
  kerfMm: number;
  efficiencyPct: number;
  segments: PvcCutSegment[];
}

export interface PvcCuttingPlanResult {
  enabled: boolean;
  diameterMm: number;
  radiusMm: number;
  pipePlacement: 'inside' | 'outside';
  connectionPosition: 'front' | 'rear';
  inletLocation: 'transverse' | 'lateral';
  connectionSide: 'left' | 'center' | 'right';
  teeOffsetMm: number;
  lateralTeePosition: 'front' | 'middle' | 'rear';
  lateralTeeOffsetMm: number;
  outletFaucetSide: 'left' | 'right' | 'both' | 'none';
  lateralPipeLengthMm: number;
  frontPipeLengthMm: number;
  transversePieceLengthMm: number;
  transverseLeftPieceLengthMm: number;
  transverseRightPieceLengthMm: number;
  lateralSegFrontMm: number;
  lateralSegRearMm: number;
  verticalNippleLengthMm: number;
  totalEffectiveLengthM: number;
  totalCapacityL: number;
  singleLateralL: number;
  frontCircuitL: number;
  totalPieces: number;
  totalLinearMeters: number;
  cutItems: PvcCutItem[];
  fittings: PvcFittingItem[];
  plan6m: PvcBarPlan[];
  plan3m: PvcBarPlan[];
  recommendedBarOption: '6m' | '3m';
}

function computeLinearBarPlan(
  barLengthMm: number,
  pieces: Array<{ label: string; lengthMm: number; color: string }>,
  kerfMm: number
): PvcBarPlan[] {
  interface WorkingBar {
    cuts: Array<{ label: string; lengthMm: number; color: string }>;
    usedMm: number;
  }

  const bars: WorkingBar[] = [];

  // Ordena decrescente pelo comprimento (Best-Fit Decreasing)
  const sorted = [...pieces].sort((a, b) => b.lengthMm - a.lengthMm);

  sorted.forEach((p) => {
    let placed = false;
    for (const b of bars) {
      const addedKerf = b.cuts.length > 0 ? kerfMm : 0;
      if (b.usedMm + p.lengthMm + addedKerf <= barLengthMm) {
        b.cuts.push(p);
        b.usedMm += p.lengthMm + addedKerf;
        placed = true;
        break;
      }
    }

    if (!placed) {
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

    const segments: PvcCutSegment[] = b.cuts.map((c) => ({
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
        pct: +(wasteMm / barLengthMm * 100).toFixed(1)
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
 * Extrai todas as dimensões, lista de peças, conexões e plano de corte linear
 * dos canos de PVC do reservatório d'água contínuo em U.
 */
export function extractPvcCutStats(
  waterTankConfig?: {
    enabled?: boolean;
    lengthMm?: number;
    diameterMm?: number;
    pipePlacement?: 'inside' | 'outside';
    subchassisWidthMm?: number;
    connectionPosition?: 'front' | 'rear';
    inletLocation?: 'transverse' | 'lateral';
    connectionSide?: 'left' | 'center' | 'right';
    teeOffsetMm?: number;
    lateralTeePosition?: 'front' | 'middle' | 'rear';
    lateralTeeOffsetMm?: number;
    outletFaucetSide?: 'left' | 'right' | 'both' | 'none';
  }
): PvcCuttingPlanResult {
  const enabled = waterTankConfig?.enabled ?? true;
  const pipePlacement: 'inside' | 'outside' = waterTankConfig?.pipePlacement === 'outside' ? 'outside' : 'inside';
  const isOutside = pipePlacement === 'outside';
  const connectionPosition: 'front' | 'rear' = waterTankConfig?.connectionPosition === 'rear' ? 'rear' : 'front';
  const inletLocation: 'transverse' | 'lateral' = waterTankConfig?.inletLocation === 'lateral' ? 'lateral' : 'transverse';
  const connectionSide: 'left' | 'center' | 'right' = waterTankConfig?.connectionSide || 'center';
  const teeOffsetMm = waterTankConfig?.teeOffsetMm ?? 0;
  const lateralTeePosition: 'front' | 'middle' | 'rear' = waterTankConfig?.lateralTeePosition || 'middle';
  const lateralTeeOffsetMm = waterTankConfig?.lateralTeeOffsetMm ?? 0;
  const outletFaucetSide: 'left' | 'right' | 'both' | 'none' = waterTankConfig?.outletFaucetSide || 'right';
  const isRear = connectionPosition === 'rear';
  const isLateralInlet = inletLocation === 'lateral';
  const BASE_MAX_MM = 2200;
  const lengthMm = Math.max(400, Math.min(BASE_MAX_MM, Math.round(waterTankConfig?.lengthMm || BASE_MAX_MM)));
  const diameterMm = Math.max(80, Math.min(350, Math.round(waterTankConfig?.diameterMm || 200)));
  const radiusMm = +(diameterMm / 2).toFixed(1);
  const lateralLengthM = lengthMm / 1000;
  const radiusM = radiusMm / 1000;
  const radiusDm = radiusMm / 100;

  const baseHalfWidth = isOutside
    ? ((waterTankConfig?.subchassisWidthMm ? waterTankConfig.subchassisWidthMm / 1000 : 1.14) / 2)
    : 0.70;
  const pipeOffsetX = isOutside
    ? (baseHalfWidth + 0.008 + radiusM)
    : (baseHalfWidth - radiusM);

  const bendR = Math.max(0.06, radiusM * 1.35);
  const frontPipeSpan = (pipeOffsetX - bendR) * 2;
  const frontPipeLengthM = Math.max(0.20, frontPipeSpan);

  const zCenter = 0;
  const zFrontFrame = zCenter + (BASE_MAX_MM / 2) / 1000;
  const zRearFrame = zCenter - (BASE_MAX_MM / 2) / 1000;
  const zInnerFront = zFrontFrame - 0.04;
  const zInnerRear = zRearFrame + 0.04;
  const zFrontPipe = zInnerFront - radiusM;
  const zPipeStart = zFrontPipe - bendR;
  const maxAvailableLateral = zPipeStart - zInnerRear;
  const lateralPipeLengthM = isOutside
    ? Math.max(0.20, lateralLengthM - bendR)
    : Math.max(0.20, Math.min(lateralLengthM - bendR, maxAvailableLateral));

  const lateralPipeLengthMm = Math.round(lateralPipeLengthM * 1000);
  const frontPipeLengthMm = Math.round(frontPipeLengthM * 1000);

  // Divisões do Cano Transversal pelo Tê 90° e Niple Vertical entre Tê e Cap
  const teeRunLengthM = Math.min(0.24, radiusM * 2.2);
  const teeSocketDepthM = Math.max(0.035, radiusM * 0.35);
  const teeHalfEffectiveM = teeRunLengthM / 2 - teeSocketDepthM;
  const minStubM = 0.04;
  const maxOffsetM = Math.max(0, (pipeOffsetX - bendR) - teeHalfEffectiveM - minStubM);

  const xElbowLeft = -pipeOffsetX + bendR;
  const xElbowRight = pipeOffsetX - bendR;

  let teeXM = 0;
  if (teeOffsetMm !== 0) {
    teeXM = Math.max(-maxOffsetM, Math.min(maxOffsetM, teeOffsetMm / 1000));
  } else if (connectionSide === 'left') {
    teeXM = -maxOffsetM;
  } else if (connectionSide === 'right') {
    teeXM = maxOffsetM;
  } else {
    teeXM = 0;
  }

  const transverseLeftPieceLengthM = isLateralInlet
    ? frontPipeLengthM
    : Math.max(0.04, +((teeXM - teeHalfEffectiveM) - xElbowLeft).toFixed(3));
  const transverseRightPieceLengthM = isLateralInlet
    ? 0
    : Math.max(0.04, +(xElbowRight - (teeXM + teeHalfEffectiveM)).toFixed(3));
  const transverseLeftPieceLengthMm = Math.round(transverseLeftPieceLengthM * 1000);
  const transverseRightPieceLengthMm = Math.round(transverseRightPieceLengthM * 1000);
  const transversePieceLengthMm = Math.round((transverseLeftPieceLengthMm + transverseRightPieceLengthMm) / 2);

  // 2) Caso Lateral
  const zEndCaps = isRear ? (zPipeStart + lateralPipeLengthM) : (zPipeStart - lateralPipeLengthM);
  const zFrontLateral = Math.max(zPipeStart, zEndCaps);
  const zRearLateral = Math.min(zPipeStart, zEndCaps);
  const zMaxLateralTee = zFrontLateral - teeHalfEffectiveM - minStubM;
  const zMinLateralTee = zRearLateral + teeHalfEffectiveM + minStubM;

  let lateralTeeZ = (zFrontLateral + zRearLateral) / 2;
  if (lateralTeeOffsetMm !== 0) {
    lateralTeeZ = Math.max(zMinLateralTee, Math.min(zMaxLateralTee, ((zFrontLateral + zRearLateral) / 2) + lateralTeeOffsetMm / 1000));
  } else if (lateralTeePosition === 'front') {
    lateralTeeZ = zMaxLateralTee;
  } else if (lateralTeePosition === 'rear') {
    lateralTeeZ = zMinLateralTee;
  } else {
    lateralTeeZ = (zFrontLateral + zRearLateral) / 2;
  }

  const lateralSegFrontM = Math.max(0.04, +(zFrontLateral - (lateralTeeZ + teeHalfEffectiveM)).toFixed(3));
  const lateralSegRearM = Math.max(0.04, +((lateralTeeZ - teeHalfEffectiveM) - zRearLateral).toFixed(3));
  const lateralSegFrontMm = Math.round(lateralSegFrontM * 1000);
  const lateralSegRearMm = Math.round(lateralSegRearM * 1000);

  // Pedacinho de cano entre o Tê e o Cap superior
  const verticalNippleLengthM = Math.max(0.08, Math.min(0.14, +(radiusM * 1.0).toFixed(3)));
  const verticalNippleLengthMm = Math.round(verticalNippleLengthM * 1000);

  const totalEffectiveLengthM = +(2 * lateralLengthM + (transverseLeftPieceLengthM + transverseRightPieceLengthM) + Math.PI * bendR).toFixed(2);
  const singleLateralL = +(Math.PI * radiusDm * radiusDm * (lateralLengthM * 10)).toFixed(1);
  const frontCircuitL = +(Math.PI * radiusDm * radiusDm * ((frontPipeLengthM + Math.PI * bendR) * 10)).toFixed(1);
  const totalCapacityL = +(Math.PI * radiusDm * radiusDm * (totalEffectiveLengthM * 10)).toFixed(1);

  const posLabel = isRear ? 'Traseiro' : 'Dianteiro';
  const posNote = isRear ? 'traseira da van (acesso fácil pelo porta-malas)' : 'dianteira da van (frente do rack)';
  const chosenSide = connectionSide === 'left' ? 'left' : 'right';
  const chosenSideLabel = chosenSide === 'left' ? 'Esquerdo (Motorista)' : 'Direito (Passageiro)';
  const otherSideLabel = chosenSide === 'left' ? 'Direito (Passageiro)' : 'Esquerdo (Motorista)';

  const sideLabel = isLateralInlet
    ? `Cano Lateral ${chosenSideLabel} (${lateralTeePosition === 'front' ? 'Dianteira' : lateralTeePosition === 'rear' ? 'Traseira' : 'Meio'})`
    : ((Math.abs(teeXM) < 0.02 && connectionSide === 'center')
        ? 'Centro'
        : (teeXM < 0 ? 'Lado Esquerdo (Motorista)' : 'Lado Direito (Passageiro)'));

  let cutItems: PvcCutItem[];
  let piecesToCut: Array<{ label: string; lengthMm: number; color: string }>;

  if (isLateralInlet) {
    cutItems = [
      {
        key: 'pvc_transverse',
        label: `Cano Transversal Contínuo (${posLabel})`,
        spec: `Tubo PVC Esgoto/Série R Ø${diameterMm} mm`,
        diameterMm,
        lengthMm: frontPipeLengthMm,
        lengthM: frontPipeLengthM,
        qty: 1,
        totalLengthM: frontPipeLengthM,
        category: 'Tubulação Transversal',
        notes: `Une os 2 joelhos 90° na ${posNote} em peça única sem corte de Tê`
      },
      {
        key: 'pvc_lateral_opposite',
        label: `Cano Lateral Contínuo (${otherSideLabel})`,
        spec: `Tubo PVC Esgoto/Série R Ø${diameterMm} mm`,
        diameterMm,
        lengthMm: lateralPipeLengthMm,
        lengthM: lateralPipeLengthM,
        qty: 1,
        totalLengthM: lateralPipeLengthM,
        category: 'Tubulação Longitudinal',
        notes: `Cano lateral contínuo na longarina interna oposta da Doblò`
      },
      {
        key: 'pvc_lateral_seg_front',
        label: `Cano Lateral ${chosenSideLabel} — Trecho Dianteiro`,
        spec: `Tubo PVC Esgoto/Série R Ø${diameterMm} mm`,
        diameterMm,
        lengthMm: lateralSegFrontMm,
        lengthM: lateralSegFrontM,
        qty: 1,
        totalLengthM: lateralSegFrontM,
        category: 'Tubulação Longitudinal',
        notes: `Trecho dianteiro da lateral até a bolsa dianteira do Tê 90°`
      },
      {
        key: 'pvc_lateral_seg_rear',
        label: `Cano Lateral ${chosenSideLabel} — Trecho Traseiro`,
        spec: `Tubo PVC Esgoto/Série R Ø${diameterMm} mm`,
        diameterMm,
        lengthMm: lateralSegRearMm,
        lengthM: lateralSegRearM,
        qty: 1,
        totalLengthM: lateralSegRearM,
        category: 'Tubulação Longitudinal',
        notes: `Trecho traseiro da lateral a partir da bolsa traseira do Tê 90°`
      },
      {
        key: 'pvc_vertical_nipple',
        label: 'Extensão Vertical / Niple (Tê ao Cap)',
        spec: `Tubo PVC Esgoto/Série R Ø${diameterMm} mm`,
        diameterMm,
        lengthMm: verticalNippleLengthMm,
        lengthM: verticalNippleLengthM,
        qty: 1,
        totalLengthM: verticalNippleLengthM,
        category: 'Extensão do Bocal',
        notes: 'Pedacinho de cano que une a bolsa vertical do Tê 90° ao CAP superior onde assenta a tampinha'
      }
    ];

    piecesToCut = [
      { label: `Lat. ${chosenSide === 'left' ? 'Esq.' : 'Dir.'} Diant.`, lengthMm: lateralSegFrontMm, color: '#0284c7' },
      { label: `Lat. ${chosenSide === 'left' ? 'Esq.' : 'Dir.'} Tras.`, lengthMm: lateralSegRearMm, color: '#0ea5e9' },
      { label: `Lat. Oposta (${chosenSide === 'left' ? 'Dir.' : 'Esq.'})`, lengthMm: lateralPipeLengthMm, color: '#06b6d4' },
      { label: `Transv. ${posLabel}`, lengthMm: frontPipeLengthMm, color: '#38bdf8' },
      { label: 'Extensão Tê-Cap', lengthMm: verticalNippleLengthMm, color: '#a5f3fc' }
    ];
  } else {
    cutItems = [
      {
        key: 'pvc_lateral_left',
        label: 'Cano Lateral Esquerdo (Motorista)',
        spec: `Tubo PVC Esgoto/Série R Ø${diameterMm} mm`,
        diameterMm,
        lengthMm: lateralPipeLengthMm,
        lengthM: lateralPipeLengthM,
        qty: 1,
        totalLengthM: lateralPipeLengthM,
        category: 'Tubulação Longitudinal',
        notes: 'Fixado com abraçadeiras inox na longarina interna esquerda da Doblò'
      },
      {
        key: 'pvc_lateral_right',
        label: 'Cano Lateral Direito (Passageiro)',
        spec: `Tubo PVC Esgoto/Série R Ø${diameterMm} mm`,
        diameterMm,
        lengthMm: lateralPipeLengthMm,
        lengthM: lateralPipeLengthM,
        qty: 1,
        totalLengthM: lateralPipeLengthM,
        category: 'Tubulação Longitudinal',
        notes: 'Fixado com abraçadeiras inox na longarina interna direita da Doblò'
      },
      {
        key: 'pvc_transverse_left',
        label: `Cano Transversal Esquerdo (${posLabel})`,
        spec: `Tubo PVC Esgoto/Série R Ø${diameterMm} mm`,
        diameterMm,
        lengthMm: transverseLeftPieceLengthMm,
        lengthM: transverseLeftPieceLengthM,
        qty: 1,
        totalLengthM: transverseLeftPieceLengthM,
        category: 'Tubulação Transversal',
        notes: `Conecta o joelho 90° esquerdo ao Tê na posição ${sideLabel} (${posNote})`
      },
      {
        key: 'pvc_transverse_right',
        label: `Cano Transversal Direito (${posLabel})`,
        spec: `Tubo PVC Esgoto/Série R Ø${diameterMm} mm`,
        diameterMm,
        lengthMm: transverseRightPieceLengthMm,
        lengthM: transverseRightPieceLengthM,
        qty: 1,
        totalLengthM: transverseRightPieceLengthM,
        category: 'Tubulação Transversal',
        notes: `Conecta o joelho 90° direito ao Tê na posição ${sideLabel} (${posNote})`
      },
      {
        key: 'pvc_vertical_nipple',
        label: 'Extensão Vertical / Niple (Tê ao Cap)',
        spec: `Tubo PVC Esgoto/Série R Ø${diameterMm} mm`,
        diameterMm,
        lengthMm: verticalNippleLengthMm,
        lengthM: verticalNippleLengthM,
        qty: 1,
        totalLengthM: verticalNippleLengthM,
        category: 'Extensão do Bocal',
        notes: 'Pedacinho de cano que une a bolsa vertical do Tê 90° ao CAP superior onde assenta a tampinha'
      }
    ];

    piecesToCut = [
      { label: 'Lateral Esq.', lengthMm: lateralPipeLengthMm, color: '#0284c7' },
      { label: 'Lateral Dir.', lengthMm: lateralPipeLengthMm, color: '#0ea5e9' },
      { label: 'Transv. Esq.', lengthMm: transverseLeftPieceLengthMm, color: '#38bdf8' },
      { label: 'Transv. Dir.', lengthMm: transverseRightPieceLengthMm, color: '#67e8f9' },
      { label: 'Extensão Tê-Cap', lengthMm: verticalNippleLengthMm, color: '#a5f3fc' }
    ];
  }

  const totalPieces = 5;
  const totalLinearMeters = isLateralInlet
    ? +(frontPipeLengthM + lateralPipeLengthM + lateralSegFrontM + lateralSegRearM + verticalNippleLengthM).toFixed(2)
    : +(2 * lateralPipeLengthM + transverseLeftPieceLengthM + transverseRightPieceLengthM + verticalNippleLengthM).toFixed(2);

  const fittings: PvcFittingItem[] = [
    {
      key: 'fit_elbow_90',
      label: 'Joelhos (Curvas) 90° PVC c/ Bolsa para Junta Elástica',
      spec: `90° Junta Elástica Ø${diameterMm} mm`,
      qty: 2,
      unit: 'un',
      group: '↪️ Joelhos 90° PVC',
      notes: `Interligam os canos laterais aos canos transversais na ${posNote} (2 bolsas cada = 4 anéis de borracha)`
    },
    {
      key: 'fit_tee_90',
      label: `Tê 90° PVC c/ 3 Bolsas para Junta Elástica (${sideLabel})`,
      spec: `Tê 90° Junta Elástica Ø${diameterMm} mm`,
      qty: 1,
      unit: 'un',
      group: '🔀 Tê 90° PVC',
      notes: `Instalado na posição ${sideLabel} do cano transversal ${posLabel.toLowerCase()} (3 bolsas = 3 anéis de borracha)`
    },
    {
      key: 'fit_cap',
      label: 'CAPs (Tampões) de Vedação PVC c/ Junta Elástica',
      spec: `CAP Junta Elástica Ø${diameterMm} mm`,
      qty: 3,
      unit: 'un',
      group: '🛑 CAPs (Tampões) de Vedação',
      notes: `3 unidades: 2× de extremidade (${isRear ? 'dianteiras' : 'traseiras'}) + 1× superior no Tê (1 bolsa cada = 3 anéis de borracha)`
    },
    {
      key: 'fit_filler',
      label: 'Bocal / Tampinha Hermética de Abastecimento e Inspeção',
      spec: 'Rosqueável 2" ou 3" com vedação hermética',
      qty: 1,
      unit: 'un',
      group: '🚰 Válvulas, Bocal & Registros',
      notes: 'Montada no topo do CAP superior do Tê para abastecimento rápido de água potável'
    },
    ...(outletFaucetSide !== 'none'
      ? [
          {
            key: 'fit_valve',
            label:
              outletFaucetSide === 'both'
                ? 'Torneiras de Saída d\'Água no CAP (Esquerdo + Direito)'
                : `Torneira de Saída d'Água no CAP (${outletFaucetSide === 'left' ? 'Esquerdo / Motorista' : 'Direito / Passageiro'})`,
            spec: 'Torneira Esfera 1/2" Latão/Inox + Flange & Anel EPDM',
            qty: outletFaucetSide === 'both' ? 2 : 1,
            unit: 'un',
            group: '🚰 Válvulas, Bocal & Registros',
            notes: `Instalada diretamente na ponta do CAP ${isRear ? 'dianteiro' : 'traseiro'} para saída de água por gravidade e engate rápido de mangueira`
          }
        ]
      : []),
    {
      key: 'fit_breather',
      label: 'Válvula de Respiro / Alívio de Ar (Anti-vácuo)',
      spec: '1/2" automática c/ membrana',
      qty: 1,
      unit: 'un',
      group: '🚰 Válvulas, Bocal & Registros',
      notes: 'Instalada junto ao CAP/Tê para garantir fluxo contínuo sem vácuo ou refluxo'
    },
    {
      key: 'fit_clamp',
      label: 'Cintas / Abraçadeiras Inox Tipo D para Tubos',
      spec: `Inox 304 para Ø${diameterMm} mm`,
      qty: lateralPipeLengthM >= 1.4 ? 6 : 4,
      unit: 'un',
      group: '🔩 Fixação & Vedação',
      notes: 'Ancoragem firme na face interna/externa dos perfis de metalon 40×40'
    },
    {
      key: 'fit_rubber_rings',
      label: 'Anéis de Vedação de Borracha (Junta Elástica)',
      spec: `Anel de Borracha Nitrílica/EPDM Ø${diameterMm} mm`,
      qty: 10,
      unit: 'un',
      group: '🔩 Fixação & Vedação',
      notes: '10 unidades para encaixe sem cola em todas as bolsas: 4× nos 2 Joelhos 90° + 3× no Tê 90° + 3× nos 3 CAPs'
    },
    {
      key: 'fit_lubricant',
      label: 'Pasta Lubrificante para Encaixe em Anéis de Borracha',
      spec: 'Bisnaga 175g (Sem Cola / Junta Elástica)',
      qty: 1,
      unit: 'un',
      group: '🔩 Fixação & Vedação',
      notes: 'Facilita o encaixe das pontas chanfradas nos 10 anéis de borracha (montagem 100% desmontável, sem cola)'
    }
  ];

  const KERF = 4; // 4 mm de corte de serra

  // Plano para Barras Comerciais de 6.000 mm (6m):
  const plan6m = computeLinearBarPlan(6000, piecesToCut, KERF);

  // Plano para Barras Comerciais de 3.000 mm (3m):
  const plan3m = computeLinearBarPlan(3000, piecesToCut, KERF);

  return {
    enabled,
    diameterMm,
    radiusMm,
    pipePlacement,
    connectionPosition,
    inletLocation,
    connectionSide,
    teeOffsetMm,
    lateralTeePosition,
    lateralTeeOffsetMm,
    outletFaucetSide,
    lateralPipeLengthMm,
    frontPipeLengthMm,
    transversePieceLengthMm,
    transverseLeftPieceLengthMm,
    transverseRightPieceLengthMm,
    lateralSegFrontMm,
    lateralSegRearMm,
    verticalNippleLengthMm,
    totalEffectiveLengthM,
    totalCapacityL,
    singleLateralL,
    frontCircuitL,
    totalPieces,
    totalLinearMeters,
    cutItems,
    fittings,
    plan6m,
    plan3m,
    recommendedBarOption: plan6m.length === 1 ? '6m' : '3m'
  };
}
