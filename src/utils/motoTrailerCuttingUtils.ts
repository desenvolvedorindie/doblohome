import { MOTO_TRAILER_SPECS } from '../three/MotoTrailerBuilder';

export interface TrailerSteelProfileItem {
  id: string;
  label: string;
  profileSpec: string;
  material: string;
  kind: 'steel_bar' | 'round_steel';
  lengthMm: number;
  widthMm: number;
  thicknessMm: number;
  qty: number;
  totalLinearM: number;
  weightKg: number;
  notes: string;
}

export interface TrailerPlateItem {
  id: string;
  label: string;
  profileSpec: string;
  material: string;
  lengthMm: number;
  widthMm: number;
  thicknessMm: number;
  qty: number;
  areaM2: number;
  weightKg: number;
  notes: string;
}

export interface TrailerHardwareItem {
  id: string;
  label: string;
  profileSpec: string;
  material: string;
  kind: 'wheel' | 'fender' | 'leaf_spring' | 'hitch' | 'ring' | 'light';
  lengthMm: number;
  widthMm: number;
  thicknessMm: number;
  qty: number;
  weightKg: number;
  notes: string;
}

export interface MotoTrailerCuttingStats {
  enabled: boolean;
  name: string;
  totalLengthMm: number;
  railLengthMm: number;
  railWidthMm: number;
  trackWidthMm: number;
  steelItems: TrailerSteelProfileItem[];
  plateItems: TrailerPlateItem[];
  hardwareItems: TrailerHardwareItem[];
  totalSteelPieces: number;
  totalPlatePieces: number;
  totalHardwarePieces: number;
  totalAllPieces: number;
  totalSteelLinearM: number;
  steelWeightKg: number;
  plateWeightKg: number;
  hardwareWeightKg: number;
  totalWeightKg: number;
}

/**
 * Extrai exatamente todas as peças estruturais, calha U galvanizada e componentes
 * do Reboque Simples 1 Moto (sincronizado 1:1 com MotoTrailerBuilder.ts).
 */
export function extractMotoTrailerCutStats(enabled: boolean = true): MotoTrailerCuttingStats {
  const {
    railEndZ,
    railLengthM,
    railWidthM,
    trackWidthM,
    sideRailX,
    wheelRadiusM,
  } = MOTO_TRAILER_SPECS;

  const aFrameStartZ = -0.26;
  const aFrameKneeZ = -1.32;
  const parallelRailLenMm = Math.round(Math.abs(railEndZ - aFrameKneeZ) * 1000); // 1650 mm
  const aFrameLegLenMm = Math.round(Math.hypot(sideRailX - 0.025, Math.abs(aFrameKneeZ - aFrameStartZ)) * 1000); // 1135 mm
  const innerSpanMm = Math.round((sideRailX * 2 - 0.04) * 1000); // 820 mm
  const axleTubeLenMm = Math.round(trackWidthM * 1000); // 1160 mm
  const railLenMm = Math.round(railLengthM * 1000); // 2150 mm
  const railWidthMm = Math.round(railWidthM * 1000); // 200 mm

  const steelItems: TrailerSteelProfileItem[] = [
    {
      id: 'trailer_side_rails_parallel',
      label: 'Longarina Lateral Paralela (Apoio Para-lama / Lanterna)',
      profileSpec: 'Perfil U / Metalon Aço 55×40 × 2,25 mm',
      material: 'Aço Carbono SAE 1020 Pintado Preto',
      kind: 'steel_bar',
      lengthMm: parallelRailLenMm,
      widthMm: 55,
      thicknessMm: 40,
      qty: 2,
      totalLinearM: +((parallelRailLenMm * 2) / 1000).toFixed(2),
      weightKg: +(3.15 * ((parallelRailLenMm * 2) / 1000)).toFixed(2),
      notes: 'Longarinas paralelas laterais onde são soldados/parafusados os para-lamas trapezoidais e placas de lanterna',
    },
    {
      id: 'trailer_a_frame_legs',
      label: 'Braço Dianteiro do Chassi em "A"',
      profileSpec: 'Perfil U / Metalon Aço 55×40 × 2,25 mm',
      material: 'Aço Carbono SAE 1020 Pintado Preto',
      kind: 'steel_bar',
      lengthMm: aFrameLegLenMm,
      widthMm: 55,
      thicknessMm: 40,
      qty: 2,
      totalLinearM: +((aFrameLegLenMm * 2) / 1000).toFixed(2),
      weightKg: +(3.15 * ((aFrameLegLenMm * 2) / 1000)).toFixed(2),
      notes: 'Convergência frontal do chassi em "A" ligando o engate às longarinas laterais',
    },
    {
      id: 'trailer_cross_beams',
      label: 'Travessa Transversal Central / Traseira',
      profileSpec: 'Metalon Aço Carbono 45×45 × 2,0 mm',
      material: 'Aço Carbono SAE 1020 Pintado Preto',
      kind: 'steel_bar',
      lengthMm: innerSpanMm,
      widthMm: 45,
      thicknessMm: 45,
      qty: 2,
      totalLinearM: +((innerSpanMm * 2) / 1000).toFixed(2),
      weightKg: +(2.65 * ((innerSpanMm * 2) / 1000)).toFixed(2),
      notes: 'Travessas entre longarinas para apoio da calha central (boca traseira livre p/ embarque)',
    },
    {
      id: 'trailer_front_cross',
      label: 'Travessa Dianteira (Apoio Trava-Roda)',
      profileSpec: 'Metalon Aço Carbono 40×40 × 2,0 mm',
      material: 'Aço Carbono SAE 1020 Pintado Preto',
      kind: 'steel_bar',
      lengthMm: 420,
      widthMm: 40,
      thicknessMm: 40,
      qty: 1,
      totalLinearM: 0.42,
      weightKg: +(2.35 * 0.42).toFixed(2),
      notes: 'Apoio frontal da calha e do berço trava-roda dianteiro',
    },
    {
      id: 'trailer_nose_stub',
      label: 'Ponteira Frontal do Cambão',
      profileSpec: 'Metalon Aço Carbono 50×50 × 2,65 mm',
      material: 'Aço Carbono SAE 1020 Pintado Preto',
      kind: 'steel_bar',
      lengthMm: 240,
      widthMm: 50,
      thicknessMm: 50,
      qty: 1,
      totalLinearM: 0.24,
      weightKg: +(3.85 * 0.24).toFixed(2),
      notes: 'Trecho frontal reforçado que une o vértice do chassi em "A" à munheca',
    },
    {
      id: 'trailer_tow_bar',
      label: 'Barra Curta do Engate (Doblò)',
      profileSpec: 'Metalon Aço Carbono 50×50 × 3,0 mm',
      material: 'Aço Carbono SAE 1020 Pintado Preto',
      kind: 'steel_bar',
      lengthMm: 180,
      widthMm: 50,
      thicknessMm: 50,
      qty: 1,
      totalLinearM: 0.18,
      weightKg: +(4.2 * 0.18).toFixed(2),
      notes: 'Ponteira do engate traseiro que recebe a esfera Ø50mm',
    },
    {
      id: 'trailer_axle_tube',
      label: 'Tubo Redondo do Eixo Reto',
      profileSpec: 'Tubo Aço Mecânico Ø44 × 3,5 mm',
      material: 'Aço Carbono SAE 1020',
      kind: 'round_steel',
      lengthMm: axleTubeLenMm,
      widthMm: 44,
      thicknessMm: 44,
      qty: 1,
      totalLinearM: +(axleTubeLenMm / 1000).toFixed(2),
      weightKg: +(3.5 * (axleTubeLenMm / 1000)).toFixed(2),
      notes: 'Eixo rígido montado sob os feixes de molas com pontas de cubo aro 13"',
    },
  ];

  const plateItems: TrailerPlateItem[] = [
    {
      id: 'trailer_rail_floor',
      label: 'Calha Central — Piso Base + Xadrez Antiderrapante',
      profileSpec: `Chapa Aço Dobrada ${railLenMm}×${railWidthMm}×2,5 mm`,
      material: 'Chapa Aço Pintado + Tiras Alumínio Xadrez',
      lengthMm: railLenMm,
      widthMm: railWidthMm,
      thicknessMm: 8,
      qty: 1,
      areaM2: +((railLenMm * railWidthMm) / 1_000_000).toFixed(3),
      weightKg: +((railLenMm / 1000) * (railWidthMm / 1000) * 19.6).toFixed(2),
      notes: 'Base da calha para Pop 110i (1,86m), Elite 125 (1,83m) e CG 160 (2,03m)',
    },
    {
      id: 'trailer_rail_lips',
      label: 'Calha Central — Abas Laterais',
      profileSpec: `Chapa Aço Dobrada ${railLenMm}×52×2,5 mm`,
      material: 'Chapa Aço Pintado Preto 2,5 mm',
      lengthMm: railLenMm,
      widthMm: 52,
      thicknessMm: 6,
      qty: 2,
      areaM2: +(((railLenMm * 52) / 1_000_000) * 2).toFixed(3),
      weightKg: +(((railLenMm / 1000) * 0.052 * 19.6) * 2).toFixed(2),
      notes: 'Guias laterais de retenção dos pneus na calha em U',
    },
    {
      id: 'trailer_wheel_chock',
      label: 'Berço Trava-Roda Dianteiro (Chapa Dobrada)',
      profileSpec: 'Chapa Aço Dobrada 320×210×3,0 mm',
      material: 'Chapa Aço Carbono 3,0 mm Pintado Preto',
      lengthMm: 320,
      widthMm: 210,
      thicknessMm: 10,
      qty: 1,
      areaM2: 0.067,
      weightKg: 2.1,
      notes: 'Batente frontal dobrado em V que encaixa e trava o pneu dianteiro da moto',
    },
    {
      id: 'trailer_tail_plates',
      label: 'Chapa Traseira de Lanterna + Faixa Zebrada',
      profileSpec: 'Chapa Aço Dobrada 240×220×2,0 mm',
      material: 'Chapa Aço Pintado + Faixa Refletiva Amarelo/Preto',
      lengthMm: 240,
      widthMm: 220,
      thicknessMm: 6,
      qty: 2,
      areaM2: +(((240 * 220) / 1_000_000) * 2).toFixed(3),
      weightKg: 2.4,
      notes: 'Suportes traseiros independentes nas pontas das longarinas (esquerda e direita)',
    },
  ];

  const wheelDiamMm = Math.round(wheelRadiusM * 2 * 1000); // 500 mm
  const hardwareItems: TrailerHardwareItem[] = [
    {
      id: 'trailer_wheel',
      label: 'Roda Completa Aro 13" (Pneu + Aro Preto + Cubo)',
      profileSpec: `Pneu Ø${wheelDiamMm}mm (145mm larg.) + Aro 13" + Cubo 4 Furos`,
      material: 'Borracha + Aço Estampado',
      kind: 'wheel',
      lengthMm: wheelDiamMm,
      widthMm: 165,
      thicknessMm: wheelDiamMm,
      qty: 2,
      weightKg: 20.0,
      notes: 'Rodado completo aro 13" com cubo de rolamento para eixo reto',
    },
    {
      id: 'trailer_fender',
      label: 'Para-lama Trapezoidal Dobrado + Para-barro',
      profileSpec: 'Chapa Dobrada 620×220×355 mm + Fundo + Para-barro Borracha',
      material: 'Aço Carbono Chapa 14 Pintado + Borracha',
      kind: 'fender',
      lengthMm: 620,
      widthMm: 220,
      thicknessMm: 355,
      qty: 2,
      weightKg: 6.2,
      notes: 'Par de para-lamas trapezoidais soldados/parafusados diretamente nas longarinas laterais',
    },
    {
      id: 'trailer_leaf_springs',
      label: 'Feixe de Molas 3 Lâminas + Jumelos',
      profileSpec: 'Feixe 680×45 mm + Grampos U + Jumelos',
      material: 'Aço Mola SAE 5160',
      kind: 'leaf_spring',
      lengthMm: 680,
      widthMm: 45,
      thicknessMm: 35,
      qty: 2,
      weightKg: 11.0,
      notes: 'Suspensão com feixe de molas sob as duas longarinas conectadas ao eixo',
    },
    {
      id: 'trailer_coupler_ball',
      label: 'Munheca Automática c/ Gatilho Vermelho + Esfera Ø50mm',
      profileSpec: 'Engate Rápido 50mm (Cap. 750 kg)',
      material: 'Aço Fundido Pintado + Aço Galvanizado',
      kind: 'hitch',
      lengthMm: 160,
      widthMm: 64,
      thicknessMm: 56,
      qty: 1,
      weightKg: 2.8,
      notes: 'Acoplamento frontal na bola Ø50mm da Doblò',
    },
    {
      id: 'trailer_tie_rings',
      label: 'Argola Soldada de Amarração',
      profileSpec: 'Argola Aço Ø36mm (Fio 8mm)',
      material: 'Aço Carbono Soldado',
      kind: 'ring',
      lengthMm: 44,
      widthMm: 44,
      thicknessMm: 10,
      qty: 4,
      weightKg: 0.6,
      notes: '2 dianteiras + 2 traseiras soldadas nas longarinas para cintas catraca da moto',
    },
    {
      id: 'trailer_tail_lights',
      label: 'Lanterna Traseira LED Selada',
      profileSpec: 'Conjunto 140×55×30 mm (Freio/Seta/Posição)',
      material: 'Policarbonato + LED 12V',
      kind: 'light',
      lengthMm: 140,
      widthMm: 55,
      thicknessMm: 30,
      qty: 2,
      weightKg: 0.5,
      notes: 'Sinalização traseira montada nas chapas traseiras independentes',
    },
  ];

  const totalSteelPieces = steelItems.reduce((s, it) => s + it.qty, 0);
  const totalPlatePieces = plateItems.reduce((s, it) => s + it.qty, 0);
  const totalHardwarePieces = hardwareItems.reduce((s, it) => s + it.qty, 0);
  const totalSteelLinearM = +steelItems.reduce((s, it) => s + it.totalLinearM, 0).toFixed(2);
  const steelWeightKg = +steelItems.reduce((s, it) => s + it.weightKg, 0).toFixed(2);
  const plateWeightKg = +plateItems.reduce((s, it) => s + it.weightKg, 0).toFixed(2);
  const hardwareWeightKg = +hardwareItems.reduce((s, it) => s + it.weightKg, 0).toFixed(2);

  return {
    enabled,
    name: MOTO_TRAILER_SPECS.name,
    totalLengthMm: Math.round(Math.abs(railEndZ) * 1000),
    railLengthMm: railLenMm,
    railWidthMm,
    trackWidthMm: axleTubeLenMm,
    steelItems,
    plateItems,
    hardwareItems,
    totalSteelPieces,
    totalPlatePieces,
    totalHardwarePieces,
    totalAllPieces: totalSteelPieces + totalPlatePieces + totalHardwarePieces,
    totalSteelLinearM,
    steelWeightKg,
    plateWeightKg,
    hardwareWeightKg,
    totalWeightKg: +(steelWeightKg + plateWeightKg + hardwareWeightKg).toFixed(1),
  };
}
