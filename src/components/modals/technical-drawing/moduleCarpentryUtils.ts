import { InternalBoxItem, InternalGridConfig } from '../../../types';
import { ModulePiecesSummary } from '../../../utils/woodUtils';

export function computeModuleCarpentryLayout(
  activeModule: ModulePiecesSummary,
  box: InternalBoxItem | undefined,
  internalGrid: InternalGridConfig | undefined,
  sheetNum: number,
  totalSheetsCount: number
) {
  const dims = activeModule.dimensions || { widthMm: 500, lengthMm: 500, heightMm: 400 };
  const W = dims.widthMm;
  const L = dims.lengthMm;
  const H = dims.heightMm;

  const hasUpperCab = Boolean(box?.upperCabinet);
  const cabSide = box?.upperCabinetSides?.[0] || 'rear';
  const cabDepthMm = Math.max(100, Math.round(box?.upperCabinetDepthMm ?? 300));
  const cabBottomGapMm = Math.max(0, Math.round(box?.upperCabinetBottomGapMm ?? 0));
  const ceilingThickMm = internalGrid?.ceiling?.enabled ? internalGrid.ceiling.thicknessMm || 10 : 0;
  const cabHeightMm = Math.max(150, Math.round(1240 - ceilingThickMm - (H + cabBottomGapMm)));
  const cabTrimStart = Math.max(0, Math.round(box?.upperCabinetTrimStartMm || 0));
  const cabTrimEnd = Math.max(0, Math.round(box?.upperCabinetTrimEndMm || 0));
  const isCabLateral = cabSide === 'left' || cabSide === 'right';
  const cabW = isCabLateral
    ? cabDepthMm
    : Math.max(100, Math.round((box?.upperCabinetWidthMm ?? W) - cabTrimStart - cabTrimEnd));
  const cabL = isCabLateral
    ? Math.max(100, Math.round((box?.upperCabinetWidthMm ?? L) - cabTrimStart - cabTrimEnd))
    : cabDepthMm;
  const cabX0 = isCabLateral ? (cabSide === 'left' ? 0 : Math.max(0, W - cabW)) : cabTrimStart;
  const cabZ0 = isCabLateral ? cabTrimStart : cabSide === 'front' ? 0 : Math.max(0, L - cabL);
  const cabY0 = H + cabBottomGapMm;
  const totalH = hasUpperCab ? cabY0 + cabHeightMm : H;

  const maxDim = Math.max(W, L, totalH, 100);
  const isoScale = (hasUpperCab ? 145 : 115) / maxDim;
  const isoW = Math.max(8, W * isoScale);
  const isoL = Math.max(8, L * isoScale);
  const isoH = Math.max(8, H * isoScale);

  const ox = 250;
  const oy = 255;
  const iso = (x: number, y: number, z: number) => ({
    x: +(ox + (x - z) * 0.866).toFixed(1),
    y: +(oy - y - (x + z) * 0.5).toFixed(1),
  });

  const basePts = {
    p000: iso(0, 0, 0),
    pW00: iso(isoW, 0, 0),
    p00L: iso(0, 0, isoL),
    pW0L: iso(isoW, 0, isoL),
    p0H0: iso(0, isoH, 0),
    pWH0: iso(isoW, isoH, 0),
    p0HL: iso(0, isoH, isoL),
    pWHL: iso(isoW, isoH, isoL),
  };

  const cX0 = cabX0 * isoScale;
  const cX1 = (cabX0 + cabW) * isoScale;
  const cY0 = cabY0 * isoScale;
  const cY1 = (cabY0 + cabHeightMm) * isoScale;
  const cZ0 = cabZ0 * isoScale;
  const cZ1 = (cabZ0 + cabL) * isoScale;
  const cabPts = {
    c000: iso(cX0, cY0, cZ0),
    cW00: iso(cX1, cY0, cZ0),
    c00L: iso(cX0, cY0, cZ1),
    cW0L: iso(cX1, cY0, cZ1),
    c0H0: iso(cX0, cY1, cZ0),
    cWH0: iso(cX1, cY1, cZ0),
    c0HL: iso(cX0, cY1, cZ1),
    cWHL: iso(cX1, cY1, cZ1),
  };

  const typeLabels: Record<string, string> = {
    chest: 'Baú com Tampa Basculante',
    drawer: 'Gaveteiro com Corrediças Telescópicas',
    slide_tray: 'Bandeja Corrediça Rasa',
    slat_bed: box?.bedMode === 'hinged' ? 'Cama Articulada com Dobradiça' : 'Cama Retrátil com Ripas',
    open: 'Módulo Nicho / Caixote Aberto',
    vertical_lift: 'Módulo Elevatório Vertical',
  };

  const isVerticalLift = activeModule.moduleType === 'vertical_lift';
  const isDrawer = activeModule.moduleType === 'drawer' || activeModule.moduleType === 'slide_tray';
  const isBed = activeModule.moduleType === 'slat_bed';
  const isChest = activeModule.moduleType === 'chest';

  const assemblySteps = [
    {
      title: '1. CONFERÊNCIA DAS PEÇAS & PRÉ-FURAÇÃO:',
      line1: `Separar as ${activeModule.totalWoodPieces} peças de madeira (${activeModule.totalWoodAreaM2.toFixed(2)} m²) conforme tabela ao lado.`,
      line2: 'Marcar furos guia a 15 mm das bordas e pré-furar com broca Ø3 mm para evitar rachaduras.',
    },
    {
      title: isVerticalLift ? '2. MONTAGEM DA BASE & MECANISMO ELEVATÓRIO:' : '2. ESQUADRO 90° & CANTONEIRAS INOX:',
      line1: isVerticalLift
        ? 'Fixar base inferior e laterais no esquadro; NÃO usar cantoneiras internas nas quinas do elevador.'
        : `Unir piso, laterais e fundo com ${activeModule.totalConnectors}× Cantoneiras L Inox 90° e ${activeModule.totalScrews}× parafusos.`,
      line2: 'Conferir as diagonais da caixa para garantir esquadro perfeito (diferença máx. 1 mm).',
    },
    {
      title: isDrawer
        ? '3. CORREDIÇAS TELESCÓPICAS & TRAVAMENTO:'
        : isBed
          ? '3. RIPAS / DOBRADIÇAS & PÉS DE APOIO:'
          : isChest
            ? '3. TAMPA SUPERIOR, DOBRADIÇAS & FECHO:'
            : '3. ACABAMENTO & FERRAGENS DO MÓDULO:',
      line1: isDrawer
        ? `Instalar as corrediças niveladas nas laterais (abertura: ${box?.slideDirection || 'rear'}) e testar o curso completo.`
        : isBed
          ? 'Parafusar as ripas fixas/móveis (ou folha articulada) com folga de deslize e alinhar os pés de apoio.'
          : isChest
            ? 'Fixar dobradiças na tampa superior, instalar mão francesa / pistão a gás e alinhar o fecho Push-Lock.'
            : 'Instalar ferragens auxiliares, cantoneiras de acabamento e verificar folga livre de abertura.',
      line2: `Total de ferragens deste módulo: ${activeModule.totalHardware} un. Conferir aperto final sem folgas.`,
    },
    {
      title: '4. FIXAÇÃO NO ASSOALHO DA DOBLÒ:',
      line1: `Posicionar o módulo (${W}×${L}×${H} mm) na grade do assoalho respeitando caixas de roda e portas.`,
      line2:
        (box?.floorMountType || 'clamps') === 'clamps'
          ? 'Ancorar a base no piso naval usando os Grampos Toggle Clamp GH-4001 nas quinas inferiores.'
          : 'Ancorar a base no piso naval usando 4× Cantoneiras L Inox 90° (26×26×22 mm) com parafusos Inox.',
    },
  ];

  return {
    W,
    L,
    H,
    hasUpperCab,
    cabW,
    cabL,
    cabHeightMm,
    cabBottomGapMm,
    isoW,
    isoL,
    isoH,
    iso,
    basePts,
    cabPts,
    paddedSheet: String(sheetNum).padStart(2, '0'),
    paddedTotal: String(totalSheetsCount).padStart(2, '0'),
    typeLabel: typeLabels[activeModule.moduleType] || activeModule.moduleType,
    isVerticalLift,
    isDrawer,
    isBed,
    isChest,
    assemblySteps,
  };
}
