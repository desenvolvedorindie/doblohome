import { ShowerTentConfig } from '../types/showerTent';
import { AwningSide } from '../types/awning';

export interface ShowerTentProfileItem {
  key: string;
  label: string;
  spec: string;
  dimensionsMm: string;
  lengthMm: number;
  qty: number;
  totalLengthM: number;
  weightKgPerMeter: number;
  totalWeightKg: number;
  purpose: string;
}

export interface ShowerTentFittingItem {
  key: string;
  label: string;
  spec: string;
  qty: number;
  unit: string;
  material: string;
  notes: string;
}

export interface ShowerTentFabricItem {
  key: string;
  label: string;
  cutWidthMm: number;
  cutLengthMm: number;
  finishedSpec: string;
  qty: number;
  areaM2: number;
  material: string;
  notes: string;
}

export interface ShowerTentHardwareStats {
  enabled: boolean;
  mountSide: 'passenger' | 'driver';
  mountSideLabel: string;
  widthMm: number;
  extensionMm: number;
  bagLengthMm: number;
  bagWidthMm: number;
  bagHeightMm: number;
  curtainDropMm: number;
  totalProfilePieces: number;
  totalLinearMeters: number;
  profilesWeightKg: number;
  fittingsWeightKg: number;
  fabricWeightKg: number;
  totalWeightKg: number;
  profileItems: ShowerTentProfileItem[];
  fittings: ShowerTentFittingItem[];
  fabricItems: ShowerTentFabricItem[];
  totalFabricAreaM2: number;
}

export function extractShowerTentHardwareStats(
  config?: Partial<ShowerTentConfig>,
  awningSide: AwningSide = 'passenger'
): ShowerTentHardwareStats {
  const enabled = config?.enabled ?? false;
  const mountSide: 'passenger' | 'driver' =
    config?.side === 'passenger' || config?.side === 'driver'
      ? config.side
      : (awningSide === 'driver' ? 'passenger' : 'driver');
  const mountSideLabel = mountSide === 'passenger' ? 'Lado Passageiro (Direita)' : 'Lado Motorista (Esquerda)';

  const widthMm = Math.max(800, Math.min(1400, config?.widthMm || 1000));
  const extensionMm = widthMm; // Cabine quadrada: braços dobram exatamente na largura da bolsa
  const bagLengthMm = widthMm + 50; // +50mm para ponteiras e zíper na bolsa
  const bagWidthMm = 110;
  const bagHeightMm = 110;
  const curtainDropMm = 1900; // Queda da cortina (150mm abaixo dos braços até próximo ao solo)

  // 1. Perfis Estruturais de Alumínio
  const backboneWeightPerM = 0.72; // 30x30x2.0mm
  const armWeightPerM = 0.35;      // Ø22x1.5mm

  const profileItems: ShowerTentProfileItem[] = [
    {
      key: 'shower_backbone',
      label: 'Barra Base Fixa Longitudinal (30×30mm)',
      spec: 'Perfil Quadrado Alumínio 30×30mm (Parede 2.0mm) c/ 2 furos de pivô',
      dimensionsMm: '30 × 30 mm',
      lengthMm: widthMm,
      qty: 1,
      totalLengthM: +(widthMm / 1000).toFixed(3),
      weightKgPerMeter: backboneWeightPerM,
      totalWeightKg: +(backboneWeightPerM * (widthMm / 1000)).toFixed(2),
      purpose: 'Base fixa nos 2 suportes L do rack com pivôs nas duas extremidades'
    },
    {
      key: 'shower_folding_arms',
      label: 'Braços Dobráveis Bilaterais (Tubo Ø22mm)',
      spec: 'Tubo Redondo Alumínio Anodizado Preto Ø22mm (Parede 1.5mm)',
      dimensionsMm: 'Ø 22 mm ext.',
      lengthMm: extensionMm,
      qty: 2,
      totalLengthM: +((extensionMm * 2) / 1000).toFixed(3),
      weightKgPerMeter: armWeightPerM,
      totalWeightKg: +(armWeightPerM * ((extensionMm * 2) / 1000)).toFixed(2),
      purpose: '2 braços articulados (dianteiro e traseiro) que dobram juntos para dentro da bolsa e abrem a 90°'
    }
  ];

  // 2. Ferragens & Acessórios
  const fittings: ShowerTentFittingItem[] = [
    {
      key: 'shower_pivots',
      label: 'Conjunto de Pivôs Dobráveis (Dianteiro + Traseiro)',
      spec: '2× Eixos Inox Ø12mm + Buchas Autolubrificantes + Arruelas Espaçadoras 24mm',
      qty: 2,
      unit: 'cj',
      material: 'Aço Inox 304 + Teflon',
      notes: 'Empilhamento de 24mm entre os 2 braços para dobrarem paralelos dentro da bolsa'
    },
    {
      key: 'shower_mount_brackets_l',
      label: 'Suportes em "L" Reforçados para Fixação no Rack',
      spec: 'Cantoneira Aço Inox 304 60×60×4.0mm + 4× Porcas T-Nut M8',
      qty: 2,
      unit: 'cj',
      material: 'Aço Inox 304',
      notes: `Ancoragem na longarina do rack (${mountSideLabel})`
    },
    {
      key: 'shower_hanging_straps',
      label: 'Alças Reguláveis de Suspensão da Cortina c/ Fivelas',
      spec: 'Fita Poliéster 22mm × 150mm + Fivela Engate Rápido Nylon',
      qty: 4,
      unit: 'pç',
      material: 'Poliéster Náutico + Poliacetal',
      notes: 'Mantém a cortina suspensa 150mm abaixo dos braços para ventilação'
    },
    {
      key: 'shower_caps_and_pegs',
      label: 'Ponteiras PEAD Ø22mm + Estacas de Solo',
      spec: '2× Ponteiras Ø22mm + 4× Estacas Aço Galvanizado Ø6×200mm',
      qty: 1,
      unit: 'kit',
      material: 'PEAD + Aço Galvanizado',
      notes: 'Acabamento dos tubos e ancoragem inferior da cabine contra vento'
    }
  ];

  // 3. Tecido da Cabine + Bolsa Protetora (Lona Opaca + PVC 1000D)
  const hemMm = 40; // bainha dupla
  const innerSpanMm = Math.max(600, extensionMm - 120); // recuo 120mm da carroceria
  const wallCutH = curtainDropMm + hemMm;
  const sideWallCutW = innerSpanMm + hemMm;
  const frontBackCutW = widthMm + hemMm;

  // Bolsa Protetora: seção 110x110mm -> perímetro 440mm + aba zíper 40mm + costura 40mm = 520mm
  const bagBodyCutW = 2 * (bagWidthMm + bagHeightMm) + 40 + 40; // 520mm
  const bagBodyCutL = bagLengthMm + 40; // +40mm costura pontas
  const bagEndCapCutW = bagWidthMm + 40; // 150mm
  const bagEndCapCutH = bagHeightMm + 40; // 150mm

  const fabricItems: ShowerTentFabricItem[] = [
    {
      key: 'shower_walls_side',
      label: 'Paredes Laterais da Cabine (Dianteira + Traseira)',
      cutWidthMm: sideWallCutW,
      cutLengthMm: wallCutH,
      finishedSpec: `${innerSpanMm} × ${curtainDropMm} mm`,
      qty: 2,
      areaM2: +((2 * sideWallCutW * wallCutH) / 1_000_000).toFixed(2),
      material: 'Oxford Ripstop 600D Blackout PU 3000mm',
      notes: 'Suspensas nas alças dos braços dianteiro e traseiro'
    },
    {
      key: 'shower_wall_outer',
      label: 'Parede Externa Frontal c/ Porta de Zíper Vertical',
      cutWidthMm: frontBackCutW,
      cutLengthMm: wallCutH,
      finishedSpec: `${widthMm} × ${curtainDropMm} mm`,
      qty: 1,
      areaM2: +((frontBackCutW * wallCutH) / 1_000_000).toFixed(2),
      material: 'Oxford Ripstop 600D Blackout + Zíper Duplo 1700mm',
      notes: 'Entrada principal com zíper duplo face interna/externa'
    },
    {
      key: 'shower_wall_inner',
      label: 'Parede Interna (Face Junto ao Veículo)',
      cutWidthMm: frontBackCutW,
      cutLengthMm: wallCutH,
      finishedSpec: `${widthMm} × ${curtainDropMm} mm`,
      qty: 1,
      areaM2: +((frontBackCutW * wallCutH) / 1_000_000).toFixed(2),
      material: 'Oxford Ripstop 600D Blackout PU 3000mm',
      notes: 'Isolamento total de privacidade junto à lateral da Doblò'
    },
    {
      key: 'shower_bag_body',
      label: 'Bolsa do Banheiro — Corpo Envolvente',
      cutWidthMm: bagBodyCutW,
      cutLengthMm: bagBodyCutL,
      finishedSpec: `Estojo ${bagWidthMm}×${bagHeightMm}×${bagLengthMm} mm`,
      qty: 1,
      areaM2: +((bagBodyCutW * bagBodyCutL) / 1_000_000).toFixed(2),
      material: 'Lona PVC 1000D Preta + Zíper nº 10',
      notes: 'Aba cobre-zíper 40mm + zíper pesado para fechamento dos 2 braços dobrados'
    },
    {
      key: 'shower_bag_caps',
      label: 'Bolsa do Banheiro — Cabeceiras Laterais',
      cutWidthMm: bagEndCapCutW,
      cutLengthMm: bagEndCapCutH,
      finishedSpec: `${bagWidthMm} × ${bagHeightMm} mm`,
      qty: 2,
      areaM2: +((2 * bagEndCapCutW * bagEndCapCutH) / 1_000_000).toFixed(2),
      material: 'Lona PVC 1000D Preta',
      notes: 'Fechamento das 2 extremidades da bolsa com margem de 20mm'
    }
  ];

  const totalProfilePieces = profileItems.reduce((acc, p) => acc + p.qty, 0);
  const totalLinearMeters = +profileItems.reduce((acc, p) => acc + p.totalLengthM, 0).toFixed(2);
  const profilesWeightKg = +profileItems.reduce((acc, p) => acc + p.totalWeightKg, 0).toFixed(2);
  const fittingsWeightKg = 1.25;
  const totalFabricAreaM2 = +fabricItems.reduce((acc, f) => acc + f.areaM2, 0).toFixed(2);
  const fabricWeightKg = +(totalFabricAreaM2 * 0.28).toFixed(2); // ~280g/m² média lona + bolsa PVC
  const totalWeightKg = +(profilesWeightKg + fittingsWeightKg + fabricWeightKg).toFixed(1);

  return {
    enabled,
    mountSide,
    mountSideLabel,
    widthMm,
    extensionMm,
    bagLengthMm,
    bagWidthMm,
    bagHeightMm,
    curtainDropMm,
    totalProfilePieces,
    totalLinearMeters,
    profilesWeightKg,
    fittingsWeightKg,
    fabricWeightKg,
    totalWeightKg,
    profileItems,
    fittings,
    fabricItems,
    totalFabricAreaM2
  };
}
