import type { InstalledElectronicItem, InstalledWireRoute } from './electronics';
import type { SinkShape, SinkFinish, FaucetType, FaucetPosition } from './sink';
import type { WaterJugPlacement } from './waterJug';
import type { CargoBoxItem } from './solar';

export type InternalBoxType = 'chest' | 'drawer' | 'slide_tray' | 'open' | 'slat_bed' | 'vertical_lift';
export type LiftMechanismType = 'pantograph' | 'telescopic';
export type LiftActuatorType = 'gas_strut' | 'linear_actuator';
export type BedMode = 'slat' | 'hinged'; // Modo da cama: 'slat' (retrátil com ripas) ou 'hinged' (articulada com dobradiça)
export type DrawerMode = 'drawer' | 'slide_tray'; // Gaveteiro fechado alto vs Bandeja corrediça rasa
export type InternalBoxMaterial = 'plywood' | 'dark_wood' | 'white_mdf' | 'aluminum_box';
export type RearShelfFinish = 'pine_block' | 'teak' | 'dark_wood' | 'plywood';
export type ChestHingeDirection = 'front' | 'rear' | 'left' | 'right';
export type SlatBedDirection = 'left' | 'right' | 'front' | 'rear';
export type BoxSlideDirection = 'rear' | 'front' | 'left' | 'right';
export type FloorMountType = 'corner_bracket' | 'clamps'; // Fixação do módulo no piso: 'corner_bracket' (Cantoneira L) ou 'clamps' (Grampos)
export type ToggleClampSideMode = 'inside' | 'outside' | 'both' | 'none'; // Posição do grampo em cada lado: por dentro, por fora, ambos ou sem grampo

export interface BoxSlideDirectionOption {
  direction: BoxSlideDirection;
  label: string;
  icon: string;
  isAvailable: boolean;
  blockedBy?: string;
}

export interface LedBaseboardConfig {
  enabled: boolean;          // Perfil de LED no rodapé do assoalho
  color: string;            // Cor da luz (ex: '#fef3c7' 3000K, '#ffffff' 4000K, '#38bdf8' azul, '#f59e0b' âmbar)
  brightness: number;       // Brilho / Intensidade luminosa (0 a 100%)
}

export type BoxLedEdge = 'rear' | 'front' | 'left' | 'right';

export interface BoxLedConfig {
  enabled: boolean;          // Perfil de quina com LED na parte de baixo do módulo
  color?: string;            // Cor da luz (ex: '#fef3c7' 3000K, '#ffffff' 4000K, '#38bdf8' azul, '#f59e0b' âmbar)
  brightness?: number;       // Brilho / Intensidade luminosa (0 a 100%)
  edges?: BoxLedEdge[];      // Quinas inferiores onde o perfil de cantoneira será instalado
}

export type FoldingBracketInches = 8 | 10 | 12 | 16 | 18 | 20;

export interface FoldingBracketSpec {
  inches: FoldingBracketInches;
  lengthMm: number;       // comprimento da haste horizontal (suporte da mesa)
  heightMm: number;       // altura da base vertical de fixação
  diagonalMm: number;     // comprimento da haste diagonal com trava
  minBoxHeightMm: number; // altura mínima recomendada do baú
  maxLoadKg: number;      // capacidade de carga recomendada do par (kg)
  label: string;          // ex: '20" (500 mm)'
}

export const FOLDING_BRACKET_SPECS: FoldingBracketSpec[] = [
  { inches: 8, lengthMm: 200, heightMm: 105, diagonalMm: 130, minBoxHeightMm: 220, maxLoadKg: 50, label: '8" (200 mm)' },
  { inches: 10, lengthMm: 250, heightMm: 120, diagonalMm: 160, minBoxHeightMm: 275, maxLoadKg: 60, label: '10" (250 mm)' },
  { inches: 12, lengthMm: 300, heightMm: 135, diagonalMm: 190, minBoxHeightMm: 325, maxLoadKg: 75, label: '12" (300 mm)' },
  { inches: 16, lengthMm: 400, heightMm: 165, diagonalMm: 225, minBoxHeightMm: 425, maxLoadKg: 100, label: '16" (400 mm)' },
  { inches: 18, lengthMm: 450, heightMm: 170, diagonalMm: 240, minBoxHeightMm: 475, maxLoadKg: 115, label: '18" (450 mm)' },
  { inches: 20, lengthMm: 500, heightMm: 170, diagonalMm: 250, minBoxHeightMm: 525, maxLoadKg: 130, label: '20" (500 mm)' }
];

/**
 * Calcula a mão francesa rebatível ideal com base na altura disponível do baú (em mm).
 * Suporta os tamanhos padronizados comerciais: 8", 10", 12", 16", 18" e 20".
 * Substitui pistões a gás por suporte mecânico de alta rigidez com trava rápida e gatilho.
 */
export function getFoldingBracketForHeight(boxHeightMm: number, manualInches?: number, shelfDepthMm?: number): FoldingBracketSpec {
  if (manualInches) {
    const found = FOLDING_BRACKET_SPECS.find((s) => s.inches === manualInches);
    if (found) return found;
  }
  // A prancha recolhida na vertical precisa caber na face do baú com folga de segurança de ~40mm (descontos de pivô e piso)
  // E o braço horizontal da mão francesa não deve exceder a profundidade/largura útil da prateleira
  const maxFromBox = Math.max(180, boxHeightMm - 40);
  const targetMaxL = shelfDepthMm ? Math.min(maxFromBox, shelfDepthMm + 10) : maxFromBox;
  const eligible = FOLDING_BRACKET_SPECS.filter((s) => s.lengthMm <= targetMaxL);
  if (eligible.length > 0) {
    return eligible[eligible.length - 1];
  }
  return FOLDING_BRACKET_SPECS[0];
}

export interface CentralTableConfig {
  enabled: boolean;          // Mesa dinette central instalada no vão
  lengthMm?: number;         // Comprimento do tampo da mesa (padrão ~650mm)
  widthMm?: number;          // Largura do tampo da mesa (padrão ~450mm)
  heightMm?: number;         // Altura em relação ao piso (400mm modo cama até 850mm modo trabalho)
  offsetX?: number;          // Deslocamento lateral em mm (-350mm a +350mm)
  offsetZ?: number;          // Deslocamento longitudinal em mm (-500mm a +500mm)
  rotationDeg?: number;      // Ângulo de rotação náutica do tampo (0° a 360°)
  finish?: RearShelfFinish;  // Acabamento da madeira do tampo
}

export type UpperCabinetSide = 'rear' | 'front' | 'left' | 'right';

export type CeilingType = 'slatted' | 'sheet'; // Ripado vs Chapa
export type CeilingSheetMaterial = 'white_mdf' | 'gray_mdf' | 'wood_mdf' | 'black_mdf' | 'sand_mdf' | 'plywood';
export type CeilingSlattedWood = 'pinus' | 'freijo' | 'teak' | 'dark_wood' | 'cedro' | 'plywood' | 'white_mdf';
export type CeilingLedType = 'strip_center' | 'strip_double' | 'strip_triple' | 'spots';

export interface CeilingLedConfig {
  enabled: boolean;          // Iluminação LED no teto
  type: CeilingLedType;      // Perfil linear (centro, duplo, triplo) ou Spots embutidos
  color: string;             // Cor da luz (ex: '#fef3c7' 3000K, '#ffffff' 4000K, '#e0f2fe' 6000K, '#f59e0b' âmbar, '#38bdf8' azul)
  brightness: number;        // Intensidade luminosa (0 a 100%)
  spotsCount?: number;       // 2 | 4 | 6 | 8 spots circulares (quando type === 'spots')
}

export interface CeilingConfig {
  enabled: boolean;          // Teto instalado no projeto
  visibleIn3D?: boolean;     // Exibir / ocultar no 3D (para visualização livre do interior)
  opacity?: number;          // Opacidade no 3D (0.1 a 1.0, padrão 1.0)
  type: CeilingType;         // 'slatted' (ripado) | 'sheet' (chapa)

  // Opções para Teto de Chapa (MDF ou Compensado)
  sheetMaterial?: CeilingSheetMaterial; // 'white_mdf' | 'gray_mdf' | 'wood_mdf' | 'plywood'
  thicknessMm?: number;      // Espessura da chapa ou ripas em mm (ex: 6, 9, 12, 15mm)
  sheetPanels?: 'single' | 'split_longitudinal' | 'split_transverse'; // 1 chapa única, 2 longitudinais ou 3 transversais

  // Opções para Teto Ripado
  slattedWood?: CeilingSlattedWood; // Espécie / tom de madeira das ripas
  slatWidthMm?: number;      // Largura da ripa em mm (ex: 25, 30, 40, 50, 60mm; padrão 40mm)
  slatThicknessMm?: number;  // Espessura da ripa em mm (ex: 10, 12, 15, 18mm; padrão 12mm)
  slatGapMm?: number;        // Espaçamento / fenda entre ripas em mm (ex: 5, 8, 10, 15mm; padrão 10mm)
  slatDirection?: 'longitudinal' | 'transverse'; // Padrão longitudinal
  acousticFeltBacking?: boolean; // Fundo preto acústico / feltro automotivo atrás das ripas (padrão true)

  // Dimensões & Posição
  lengthMm?: number;         // Comprimento do forro de teto em mm (padrão: grid.lengthMm ou 1700mm)
  widthMm?: number;          // Largura do forro de teto em mm (padrão: grid.widthMm ou 1200mm)
  heightOffsetMm?: number;   // Ajuste fino na altura Y em mm (-100mm a +100mm)
  curvatureMm?: number;      // Curvatura / flecha do arco transversal do teto em mm (0 a 30mm máx, padrão ~25mm para acompanhar o teto da Doblò)

  // Iluminação LED
  led?: CeilingLedConfig;
}

export interface InternalBoxesPreviewOptions {
  openCabinets?: boolean;
  openBed?: boolean;
  openDrawers?: boolean;
  openChests?: boolean;
  showMattress?: boolean;
  hideCeiling?: boolean;
}

export type BoxPanelFaceKey = 'top' | 'bottom' | 'left' | 'right' | 'front' | 'rear';

export interface PanelEdgeTrimMm {
  topMm?: number;    // Tira pedaço de cima (+Y nas verticais | frente +Z nas horizontais)
  bottomMm?: number; // Tira pedaço de baixo (-Y nas verticais | traseira -Z nas horizontais)
  leftMm?: number;   // Tira pedaço da lateral 1 (frente +Z em left/right | esq +X nas demais)
  rightMm?: number;  // Tira pedaço da lateral 2 (traseira -Z em left/right | dir -X nas demais)
}

export type BoxPanelTrimsConfig = Partial<Record<BoxPanelFaceKey, PanelEdgeTrimMm>>;

export interface BoxPanelsConfig {
  front?: boolean;   // Parede frontal (voltada para os bancos dianteiros: +Z)
  rear?: boolean;    // Parede traseira/fundo (voltada para o porta-malas: -Z)
  left?: boolean;    // Parede lateral esquerda (+X olhando da traseira)
  right?: boolean;   // Parede lateral direita (-X olhando da traseira)
  top?: boolean;     // Tampo superior ou tampa basculante (+Y)
  bottom?: boolean;  // Chapa inferior de fundo própria (-Y)
}

export interface BoxPanelThicknessConfig {
  front?: number;    // Espessura da parede frontal em mm (ex: 6, 9, 12, 15, 18, 20, 25)
  rear?: number;     // Espessura da parede traseira/fundo em mm
  left?: number;     // Espessura da lateral esquerda em mm
  right?: number;    // Espessura da lateral direita em mm
  top?: number;      // Espessura do tampo superior / tampa basculante em mm
  bottom?: number;   // Espessura do piso / base do módulo em mm
  cabinet?: number;  // Espessura das chapas do armário aéreo em mm
  door?: number;     // Espessura da porta (armário aéreo, tampa/frente de gaveta) em mm
  tray?: number;     // Espessura da bandeja corrediça / caixa interna da gaveta em mm
  slat?: number;     // Espessura das ripas da cama retrátil em mm
  shelf?: number;    // Espessura da mesa/prateleira rebatível traseira em mm
}

export type BoxJointStyle =
  | 'sides_outside'   // Laterais externas passantes (tampo, base e fundo embutidos entre as laterais)
  | 'top_bottom_cap'  // Tampo e base maiores cobrindo por cima e por baixo das laterais
  | 'back_over_all';  // Fundo traseiro sobreposto total cobrindo todas as bordas traseiras (5 partes)

export type BackPanelCoverMode =
  | 'inset'           // Fundo interno embutido nas 4 partes em volta (entre laterais, tampo e base)
  | 'overlay_all';    // Fundo sobreposto maior fechando as 5 partes por trás (cobre topo, base e laterais)

export type UpperCabinetClosure = 'doors' | 'sliding_doors' | 'open' | 'drawer';

export function getUpperCabinetClosure(box: { upperCabinetClosure?: UpperCabinetClosure; upperCabinetDoors?: boolean }): UpperCabinetClosure {
  if (box.upperCabinetClosure) {
    if (box.upperCabinetClosure === 'drawer') return 'sliding_doors';
    return box.upperCabinetClosure;
  }
  if (box.upperCabinetDoors === false) return 'open';
  if (box.upperCabinetDoors === true) return 'doors';
  return 'sliding_doors';
}

/**
 * Retorna o desconto frontal (em mm) das prateleiras internas do armário aéreo para permitir o
 * fechamento livre das portas ou o deslize dos trilhos sem colisão.
 * Padrão marcenaria: 30mm para portas de correr (trilho duplo de alumínio + folga), 25mm para porta basculante (chapa + fecho push-lock), 15mm para friso anti-queda do nicho aberto.
 */
export function getUpperCabinetShelfDoorDiscountMm(box: {
  upperCabinetClosure?: UpperCabinetClosure;
  upperCabinetDoors?: boolean;
  upperCabinetShelfDoorDiscountMm?: number;
}): number {
  if (box.upperCabinetShelfDoorDiscountMm !== undefined && box.upperCabinetShelfDoorDiscountMm >= 0) {
    return box.upperCabinetShelfDoorDiscountMm;
  }
  const closure = getUpperCabinetClosure(box);
  if (closure === 'sliding_doors') return 30;
  if (closure === 'doors') return 25;
  return 15;
}

/**
 * Calcula o curso máximo de elevação vertical do módulo (em mm).
 * Segue estritamente a física e desenho técnico dos pistões a gás industriais (DIN 71805 / Stabilus):
 * A haste não pode estender mais do que o curso útil que cabe alojado dentro do cilindro fechado.
 */
export function calculateMaxVerticalLift(heightMm: number): number {
  const safeH = Math.max(100, Math.round(heightMm) || 400);
  const innerHMm = Math.max(50, safeH - 30); // Desconta tampo e fundo de 15mm
  const closedDistMm = Math.max(50, innerHMm - 50); // Desconta ancoragens/sapatas superior e inferior
  const cylLenMm = Math.max(40, closedDistMm - 52); // Desconta rótulas e retentor do cilindro
  const maxStrokeMm = Math.max(30, Math.round(cylLenMm - 20)); // Curso útil da haste dentro do cilindro
  return Math.min(safeH, maxStrokeMm);
}

/** Forças comerciais padronizadas de pistões a gás industriais (DIN 71805) em Newtons */
export const COMMERCIAL_GAS_STRUT_NEWTONS = [
  60, 80, 100, 120, 150, 200, 250, 300, 350, 400, 500, 600, 750, 800, 1000
];

/** Forças comerciais padronizadas de atuadores lineares elétricos 12V DC em Newtons */
export const COMMERCIAL_LINEAR_ACTUATOR_NEWTONS = [
  100, 150, 200, 300, 500, 750, 1000, 1500, 2000, 3000, 6000
];

export interface VerticalLiftForceSpec {
  lidWoodKg: number;
  movingHardwareKg: number;
  topAppliancesKg: number;
  payloadKg: number;
  totalMovingMassKg: number;
  gravityForceN: number;
  strokeMm: number;
  gasStrut: {
    qty: 1 | 2;
    safetyFactor: number;
    requiredN: number;
    recommendedN: number;
    recommendedKgf: number;
  };
  linearActuator: {
    qty: 1 | 2;
    safetyFactor: number;
    requiredN: number;
    recommendedN: number;
    recommendedKgf: number;
    estimatedAmps12V: number;
  };
}

function pickCommercialNewtons(requiredN: number, ratings: number[]): number {
  for (const r of ratings) {
    if (r >= requiredN) return r;
  }
  return ratings[ratings.length - 1];
}

/**
 * Calcula a força necessária em Newtons (N) para elevar o módulo extensível vertical
 * com 1× Pistão a Gás Central (+20% atrito/folga) e com 1× Atuador Linear Elétrico 12V (+50% segurança),
 * considerando tampo de madeira, ferragens móveis, fogareiro/pia instalados no tampo e carga útil.
 */
export function calculateVerticalLiftForce(
  box: Pick<
    InternalBoxItem,
    | 'heightMm'
    | 'material'
    | 'panels'
    | 'thicknessMm'
    | 'panelThickness'
    | 'liftHeightMm'
    | 'liftMechanism'
    | 'liftPayloadKg'
    | 'hasStove'
    | 'stovePlacement'
    | 'hasSink'
    | 'sinkPlacement'
    | 'hasCuttingBoard'
  >,
  widthMm: number,
  lengthMm: number
): VerticalLiftForceSpec {
  const safeW = Math.max(50, widthMm || 400);
  const safeL = Math.max(50, lengthMm || 425);
  const safeH = Math.max(100, box.heightMm || 400);
  const hasTop = box.panels?.top ?? true;
  const topThickMm = box.panelThickness?.top ?? box.thicknessMm ?? 15;

  const lidAreaM2 = (safeW / 1000) * (safeL / 1000);
  const densityKgM3 =
    box.material === 'white_mdf'
      ? 750
      : box.material === 'dark_wood'
        ? 700
        : 650; // Compensado naval
  const lidUnitKgM2 =
    box.material === 'aluminum_box' ? 5.0 : densityKgM3 * (topThickMm / 1000);
  const apronVolM3 = 2 * 0.015 * 0.025 * (safeL / 1000);
  const apronWoodKg = apronVolM3 * densityKgM3;
  const lidWoodKg = +((hasTop ? lidAreaM2 * lidUnitKgM2 + apronWoodKg : 0)).toFixed(2);

  // Peso efetivo da parte móvel do mecanismo metálico:
  // - 'telescopic' (2 pistões em diagonal + 2 barras telescópicas encaixadas na diagonal oposta)
  // - 'pantograph' (tesoura em X): metade dos 2 pares pantográficos 25x6mm
  const mechanism: LiftMechanismType =
    box.liftMechanism === 'telescopic' ? 'telescopic' : 'pantograph';
  const actuatorQty: 1 | 2 = mechanism === 'telescopic' ? 2 : 1;
  const sleeveH = Math.max(0.05, (safeH - topThickMm - 12) / 1000);
  const movingHardwareKg =
    mechanism === 'telescopic'
      ? +(2 * sleeveH * 1.12 + 0.5).toFixed(2) // 2 tubos 25x25mm em diagonal + flanges/sapatas
      : +(2 * Math.max(0.25, safeL / 1000) * 1.18 + 0.6).toFixed(2); // 2 pares pantográficos 25x6mm (CG em 0.5x curso)

  // Equipamentos instalados diretamente sobre o tampo móvel
  let topAppliancesKg = 0;
  if (box.hasStove && (box.stovePlacement === 'top' || !box.stovePlacement)) {
    topAppliancesKg += 2.5; // Fogareiro portátil (ex.: NTK Duo Ceramik ~2.5 kg)
  }
  if (box.hasSink && box.sinkPlacement !== 'inside') {
    topAppliancesKg += 3.5; // Cuba inox + torneira dobrável + válvula + água residual
    if (box.hasCuttingBoard) {
      topAppliancesKg += 1.2; // Tábua de corte em teca maciça
    }
  }
  topAppliancesKg = +topAppliancesKg.toFixed(2);

  const payloadKg = +(
    box.liftPayloadKg !== undefined && Number.isFinite(box.liftPayloadKg)
      ? Math.max(0, box.liftPayloadKg)
      : 5
  ).toFixed(2);

  const totalMovingMassKg = +(
    lidWoodKg +
    movingHardwareKg +
    topAppliancesKg +
    payloadKg
  ).toFixed(2);
  const gravityForceN = +(totalMovingMassKg * 9.81).toFixed(1);

  const maxLiftMm = calculateMaxVerticalLift(safeH);
  const strokeMm = Math.max(
    30,
    Math.min(maxLiftMm, Math.round(box.liftHeightMm ?? Math.min(250, maxLiftMm)))
  );

  // Pistão a Gás: fator 1.20 (+20% para vencer atrito e manter erguido), dividido pela qtd (2 em diagonal ou 1 central)
  const gasSafety = 1.2;
  const gasRequiredN = Math.max(40, Math.ceil((gravityForceN * gasSafety) / actuatorQty));
  const gasRecommendedN = pickCommercialNewtons(gasRequiredN, COMMERCIAL_GAS_STRUT_NEWTONS);

  // Atuador Linear Elétrico 12V: fator 1.50 (+50% para torque de partida e carga excêntrica), dividido pela qtd
  const actuatorSafety = 1.5;
  const actuatorRequiredN = Math.max(60, Math.ceil((gravityForceN * actuatorSafety) / actuatorQty));
  const actuatorRecommendedN = pickCommercialNewtons(
    actuatorRequiredN,
    COMMERCIAL_LINEAR_ACTUATOR_NEWTONS
  );
  // Corrente estimada de pico em 12V DC para atuadores lineares comerciais típicos (total do conjunto)
  const unitAmps12V =
    actuatorRecommendedN <= 300
      ? 2.5
      : actuatorRecommendedN <= 750
        ? 3.5
        : actuatorRecommendedN <= 1500
          ? 4.5
          : 6.0;
  const estimatedAmps12V = +(unitAmps12V * actuatorQty).toFixed(1);

  return {
    lidWoodKg,
    movingHardwareKg,
    topAppliancesKg,
    payloadKg,
    totalMovingMassKg,
    gravityForceN,
    strokeMm,
    gasStrut: {
      qty: actuatorQty,
      safetyFactor: gasSafety,
      requiredN: gasRequiredN,
      recommendedN: gasRecommendedN,
      recommendedKgf: +(gasRecommendedN / 9.81).toFixed(1)
    },
    linearActuator: {
      qty: actuatorQty,
      safetyFactor: actuatorSafety,
      requiredN: actuatorRequiredN,
      recommendedN: actuatorRecommendedN,
      recommendedKgf: +(actuatorRecommendedN / 9.81).toFixed(1),
      estimatedAmps12V
    }
  };
}

/**
 * Calcula quais direções estão desobstruídas (vazias) para o deslizamento de uma gaveta ou bandeja corrediça.
 * Se houver outro módulo adjacente na direção correspondente, a direção é marcada como bloqueada.
 */
export function getAvailableSlideDirections(
  box: InternalBoxItem,
  allBoxes: InternalBoxItem[]
): BoxSlideDirectionOption[] {
  const otherBoxes = allBoxes.filter((b) => b.id !== box.id);

  // 1. Traseira (rear): desce no grid (row > box.rowStart + box.rowSpan - 1)
  const rearBlocker = otherBoxes.find(
    (b) =>
      b.rowStart === box.rowStart + box.rowSpan &&
      Math.max(b.colStart, box.colStart) < Math.min(b.colStart + b.colSpan, box.colStart + box.colSpan)
  );

  // 2. Frente (front): sobe no grid (row < box.rowStart)
  const frontBlocker = otherBoxes.find(
    (b) =>
      b.rowStart + b.rowSpan === box.rowStart &&
      Math.max(b.colStart, box.colStart) < Math.min(b.colStart + b.colSpan, box.colStart + box.colSpan)
  );

  // 3. Lateral Esquerda (left): col < box.colStart
  const leftBlocker = otherBoxes.find(
    (b) =>
      b.colStart + b.colSpan === box.colStart &&
      Math.max(b.rowStart, box.rowStart) < Math.min(b.rowStart + b.rowSpan, box.rowStart + box.rowSpan)
  );

  // 4. Lateral Direita (right): col > box.colStart + box.colSpan - 1
  const rightBlocker = otherBoxes.find(
    (b) =>
      b.colStart === box.colStart + box.colSpan &&
      Math.max(b.rowStart, box.rowStart) < Math.min(b.rowStart + b.rowSpan, box.rowStart + box.rowSpan)
  );

  return [
    {
      direction: 'rear',
      label: 'Traseira (Porta-Malas)',
      icon: '▼',
      isAvailable: !rearBlocker,
      blockedBy: rearBlocker?.name
    },
    {
      direction: 'front',
      label: 'Frente (Cabine / Corredor)',
      icon: '▲',
      isAvailable: !frontBlocker,
      blockedBy: frontBlocker?.name
    },
    {
      direction: 'left',
      label: 'Lateral Esquerda (Motorista)',
      icon: '◀',
      isAvailable: !leftBlocker,
      blockedBy: leftBlocker?.name
    },
    {
      direction: 'right',
      label: 'Lateral Direita (Passageiro)',
      icon: '▶',
      isAvailable: !rightBlocker,
      blockedBy: rightBlocker?.name
    }
  ];
}

export type MattressFoamDensity = 'D28' | 'D33' | 'D45' | 'AG80' | 'D33_SOFT';

export function getMattressFoamName(foam?: MattressFoamDensity): string {
  switch (foam) {
    case 'D28':
      return 'Espuma D28';
    case 'D45':
      return 'Espuma D45';
    case 'AG80':
      return 'Espuma AG80';
    case 'D33_SOFT':
      return 'Espuma D33 Soft';
    case 'D33':
    default:
      return 'Espuma D33';
  }
}

export interface InternalBoxItem {
  id: string;
  name: string;
  type: InternalBoxType;
  colStart: number;
  colSpan: number;
  rowStart: number;
  rowSpan: number;
  heightMm: number;
  extraWidthMm?: number;         // Acréscimo/redução fina de largura em mm além das colunas do grid (-250 a +400mm)
  extraLengthMm?: number;        // Acréscimo/redução fina de comprimento em mm além das linhas do grid (-250 a +400mm)
  offsetXMm?: number;            // Deslocamento fino lateral do módulo em mm (-250 a +250mm)
  offsetZMm?: number;            // Deslocamento fino longitudinal do módulo em mm (-250 a +250mm)
  color: string;
  material: InternalBoxMaterial;
  chestHingeDirection?: ChestHingeDirection;
  slatBedDirection?: SlatBedDirection;
  slideDirection?: BoxSlideDirection; // Direção de deslizamento da gaveta ou bandeja corrediça ('rear', 'front', 'left', 'right')
  slatExtensionPercent?: number; // Porcentagem de extensão ao abrir (50% a 100%, padrão 85%)
  slatWidthMm?: number;          // Largura nominal de cada ripa em mm (padrão ~70mm)
  mattressParts?: 1 | 2 | 3 | 4 | 5; // Divisão do colchão/estofado (1 = Inteiro, 2 = Bipartido, 3 = Tripartido, 5 = Total c/ Caixas de Roda)
  mattressMergedGroups?: number[][]; // Grupos de subpartes contíguas do colchão conectadas em uma peça inteira (ex: [[0,1], [3,4]])
  mattressFoam?: MattressFoamDensity; // Densidade/tipo da espuma do colchão ('D28', 'D33', 'D45', 'AG80', 'D33_SOFT')
  mattressThicknessMm?: number;       // Espessura da espuma em mm (50mm a 120mm, padrão 80mm)
  topPerforated?: boolean;       // Tampo/Tampa superior vazado para alívio de peso e aeração do colchão
  perforatedSides?: {            // Lados individuais com furação CNC passante (ventilação / alívio de peso)
    top?: boolean;
    bottom?: boolean;
    left?: boolean;
    right?: boolean;
    front?: boolean;
    rear?: boolean;
  };
  perforationHoleDiameterMm?: number; // Diâmetro dos furos passantes CNC em mm (ex: 15mm a 80mm, padrão ~40mm)
  perforationSpacingMm?: number;      // Espaçamento entre centros dos furos em mm (ex: 50mm a 150mm, padrão ~85mm)
  rearFoldShelf?: boolean;       // Decoração em madeira na face traseira que abre para cima como prateleira/mesa rebatível
  rearShelfFinish?: RearShelfFinish; // Acabamento da madeira da prateleira decorativa
  rearShelfBracketInches?: number;   // Medida comercial em polegadas da mão francesa (8", 10", 12", 14", 16", 18", 20", 24"). Se omitido, calcula automaticamente pela altura!
  isRearShelfOpen?: boolean;     // Estado aberto/fechado da prateleira traseira
  rearShelfOffsetYMm?: number;   // Deslocamento vertical da prateleira rebatível em mm (0 = topo padrão, valores positivos para descer ao longo da face traseira)
  rearShelfDepthMm?: number;     // Largura da prateleira ao abrir (profundidade da bancada) em mm. Limitada à altura do baú menos descontos de articulação e piso: max = heightMm - 40mm
  rearShelfWidthMm?: number;     // Extensão / comprimento transversal da prateleira em mm (ao longo da largura do móvel, máx = widthMm - 20mm)
  upperCabinet?: boolean;        // Armário aéreo de quina sobre a caixa até o teto da Doblò
  upperCabinetDepthMm?: number;  // Largura para trás / Profundidade longitudinal em mm (Z) ou transversal (X) se lateral
  upperCabinetWidthMm?: number;  // Largura transversal do armário em mm (X) ou comprimento (Z) se lateral
  upperCabinetTrimStartMm?: number; // Redução do armário a partir do início (Frente +Z ou Esquerda -X) em mm
  upperCabinetTrimEndMm?: number;   // Redução do armário a partir do fim (Trás -Z ou Direita +X) em mm
  upperCabinetBottomGapMm?: number; // Espaçamento inferior em mm entre a bancada/caixa e a base do armário aéreo (padrão 0mm)
  upperCabinetOffsetMm?: number;    // Deslocamento longitudinal sobre a caixa em mm (limitado entre o início e o fim da caixa)
  upperCabinetPositionMode?: 'on_box' | 'behind_box'; // Posicionamento longitudinal: 'on_box' (sobre a caixa) ou 'behind_box' (atrás do móvel)
  upperCabinetBehindOffsetMm?: number; // Recuo para trás do móvel em mm (quando posicionado atrás do móvel)
  upperCabinetTransverseMode?: 'on_box' | 'beside_box'; // Posicionamento transversal: 'on_box' (sobre a caixa) ou 'beside_box' (ao lado / fora do móvel no eixo transversal)
  upperCabinetBesideOffsetMm?: number; // Recuo / afastamento para fora do móvel no eixo transversal em mm
  upperCabinetBesideSide?: 'corridor' | 'outer'; // Direção para fora transversal ('corridor' = em direção ao centro/corredor, 'outer' = em direção à parede/lataria)
  upperCabinetDepthOffsetMm?: number; // Recuo em profundidade / afastamento da borda ou parede em mm
  upperCabinetAlign?: UpperCabinetSide | 'all'; // Alinhamento no eixo longitudinal/lateral ou todas as faces
  upperCabinetSides?: UpperCabinetSide[]; // Lista de lados com armário aéreo ativo ('rear' | 'front' | 'left' | 'right')
  upperCabinetDoors?: boolean;   // Porta fechada com puxador (padrão true) ou nicho aéreo aberto (legado)
  upperCabinetClosure?: UpperCabinetClosure; // Tipo de fechamento: 'sliding_doors' (portas de correr bipartidas 2 folhas), 'doors' (porta basculante), 'open' (nicho aberto)
  upperCabinetDoorThicknessMm?: number; // Espessura das portas (correr/basculante) e frisos anti-queda do armário aéreo (mm, padrão 6mm)
  isUpperCabinetOpen?: boolean;  // Estado aberto/fechado individual das portas do armário aéreo
  upperCabinetSlidingSide?: 'closed' | 'left' | 'right'; // Lado de abertura das portas de correr do armário aéreo
  upperCabinetShelves?: number;  // Quantidade de prateleiras internas (0 a 3, padrão 1)
  upperCabinetShelfHeightsMm?: number[]; // Altura personalizada em mm de cada prateleira (#1, #2, #3) a partir da base interna do armário aéreo
  upperCabinetShelfDoorDiscountMm?: number; // Desconto/recuo frontal da prateleira para as portas (em mm, padrão automático: 30mm p/ correr, 25mm p/ abrir, 15mm p/ nicho)
  upperCabinetHasBasePanel?: boolean; // Chapa de fundo inferior do armário: true = 5 faces (com base), false = 4 faces (sem base, encosta na caixa abaixo), undefined = automático
  upperCabinetJointStyle?: BoxJointStyle; // Tipo de montagem das chapas do armário aéreo: 'sides_outside' (laterais passantes), 'top_bottom_cap' (tampo e base maiores) ou 'back_over_all' (fundo cobrindo tudo)
  upperCabinetBackCoverMode?: BackPanelCoverMode; // Modo de fechamento do fundo do armário aéreo: 'inset' (embutido nas 4 partes) ou 'overlay_all' (tampo traseiro cobrindo as 5 partes)
  boxJointStyle?: BoxJointStyle; // Tipo de montagem das chapas do módulo/baú inferior: 'sides_outside', 'top_bottom_cap' ou 'back_over_all'
  boxBackCoverMode?: BackPanelCoverMode; // Modo de fechamento do fundo do módulo/baú inferior: 'inset' (embutido nas 4 partes em volta) ou 'overlay_all' (tampo fechando as 5 partes)
  openShelves?: number;          // Quantidade de prateleiras internas para nicho aberto inferior (0 a 3, padrão 0)
  liftHeightMm?: number;         // Altura de elevação vertical do módulo extensível em mm (limitada à altura heightMm do móvel)
  liftMechanism?: LiftMechanismType; // Tipo estrutural do mecanismo de ferro: 'pantograph' (Tesoura em X) ou 'telescopic' (4 Colunas Guia de Canto)
  liftActuatorType?: LiftActuatorType; // Acionamento central único: 'gas_strut' (1× Pistão a Gás) ou 'linear_actuator' (1× Atuador Linear Elétrico 12V)
  liftPayloadKg?: number;        // Carga útil extra sobre a bancada elevatória (kg) para cálculo de força em Newtons (padrão: 5 kg)
  drawerMode?: DrawerMode;       // Alternância entre 'drawer' (gaveteiro alto fechado) ou 'slide_tray' (bandeja corrediça rasa)
  slideTrayHeightMm?: number;    // Altura das abas laterais da bandeja rasa em mm (padrão: 45mm)
  slideTrayRunner?: 'telescopic' | 'wheels'; // Legado: sistema único de deslizamento
  slideTrayHasSlides?: boolean;  // Habilita par de corrediças telescópicas na bandeja rasa (padrão true)
  slideTrayHasWheels?: boolean;  // Habilita mini rodinhas de apoio/deslizamento (13mm) na bandeja rasa
  slideTrayWheelsPerSide?: number; // Quantidade de mini rodinhas por lado (2 a 4, padrão 2)
  slideTrayTopHinged?: boolean;  // Habilita dobradiça no tampo superior da bandeja rasa para abrir para cima
  slideTrayHingeDirection?: ChestHingeDirection; // Direção da dobradiça do tampo da bandeja rasa
  isSlideTrayLidOpen?: boolean;  // Estado aberto/fechado do tampo basculante da bandeja rasa
  drawerHandle?: boolean;     // Puxador/maçaneta metálica na gaveta ou bandeja corrediça (padrão true, pode ser desativado para abertura por toque/cava)
  bedHandle?: boolean;           // Puxador metálico na longarina móvel da cama para puxar (padrão true, pode ser desativado via checkbox na cama)
  chestItems?: CargoBoxItem[];   // Itens cadastrados guardados dentro do baú interno para cálculo de peso e inventário
  hasBed?: boolean;              // Componente Cama (Sofá-Cama) acoplado sobre o módulo (permite combinar com bandeja corrediça, gavetão, baú ou nicho)
  isBedOpen?: boolean;           // Estado aberto/estendido individual da cama acoplada (independente da gaveta/bandeja)
  isSlatLiftOpen?: boolean;      // Estado basculado/levantado do estrado de ripas nas dobradiças traseiras
  bedMode?: BedMode;             // Modo da cama: 'slat' (retrátil com ripas) ou 'hinged' (articulada com dobradiça)
  slatBedSupportMode?: 'hooks' | 'leg_panel'; // Apoio da ponta das ripas: 'hooks' (ganchinhos macho-fêmea inox) ou 'leg_panel' (painel frontal + pés)
  hingedBedSurface?: 'panel' | 'slatted'; // Superfície da cama dobradiça: 'panel' (tampo inteiriço) ou 'slatted' (estrado ripado ventilado)
  slatMaterial?: InternalBoxMaterial; // Madeira/material das ripas (ou tampo/folha da cama dobrável). Padrão: material do módulo
  bedLegMaterial?: InternalBoxMaterial; // Madeira/material dos pés da cama. Padrão: material do módulo
  hingedBedLeafSizeMm?: number;  // Tamanho (largura ou comprimento na direção de abertura) da folha dobrável em mm (limitado ao tamanho do módulo)
  hasCentralTable?: boolean;     // Mesa dinette central removível c/ pedestal náutico
  centralTable?: CentralTableConfig; // Configuração dimensional e de deslocamento da mesa central
  hasLedCorner?: boolean;        // Perfil cantoneira de quina com LED na parte de baixo do módulo
  ledCorner?: BoxLedConfig;      // Configuração de iluminação e quinas da base com perfil LED
  hasFridge?: boolean;           // Geladeira portátil 12V instalada no interior do módulo (gavetão ou baú)
  fridgePresetId?: string;       // ID do preset de geladeira selecionado (ex: 'resfriar-35l')
  fridgeRotation?: 0 | 90 | 180 | 270; // Rotação horizontal da geladeira no módulo (0°, 90°, 180°, 270°)
  fridgeAlignX?: 'center' | 'left' | 'right'; // Alinhamento lateral no interior do módulo
  fridgeAlignZ?: 'center' | 'front' | 'back'; // Alinhamento longitudinal no interior do módulo
  fridgeOffsetX?: number;        // Deslocamento fino lateral em mm (-150 a +150mm)
  fridgeOffsetZ?: number;        // Deslocamento fino longitudinal em mm (-150 a +150mm)
  hasPortaPotti?: boolean;       // Vaso sanitário químico portátil instalado no interior do módulo (gavetão, bandeja ou baú)
  portaPottiPresetId?: string;   // ID do preset de porta potti selecionado (ex: 'seaflo-20l')
  portaPottiRotation?: 0 | 90 | 180 | 270; // Rotação horizontal do vaso sanitário (0°, 90°, 180°, 270°)
  portaPottiAlignX?: 'center' | 'left' | 'right'; // Alinhamento lateral no interior do módulo
  portaPottiAlignZ?: 'center' | 'front' | 'back'; // Alinhamento longitudinal no interior do módulo
  portaPottiOffsetX?: number;    // Deslocamento fino lateral em mm (-150 a +150mm)
  portaPottiOffsetZ?: number;    // Deslocamento fino longitudinal em mm (-150 a +150mm)
  hasStove?: boolean;            // Fogareiro portátil instalado no módulo (interior, tampo ou mesa traseira)
  stovePresetId?: string;        // ID do preset de fogareiro selecionado (ex: 'ntk-duo-ceramik')
  stovePlacement?: 'inside' | 'top' | 'rear_shelf'; // Local de instalação do fogareiro no módulo
  stoveRotation?: 0 | 90 | 180 | 270; // Rotação horizontal do fogareiro (0°, 90°, 180°, 270°)
  stoveAlignX?: 'center' | 'left' | 'right'; // Alinhamento lateral no tampo / bancada / módulo
  stoveAlignZ?: 'center' | 'front' | 'back'; // Alinhamento longitudinal no tampo / bancada / módulo
  stoveOffsetX?: number;         // Deslocamento fino lateral em mm (-250 a +250mm)
  stoveOffsetZ?: number;         // Deslocamento fino longitudinal em mm (-250 a +250mm)
  hasBattery?: boolean;          // Bateria LiFePO4 instalada no interior do módulo
  batteryPresetId?: string;      // ID do preset de bateria selecionado
  hasSink?: boolean;             // Cuba / Pia de bancada instalada no módulo
  sinkPresetId?: string;         // ID do preset de cuba selecionado (ex: 'sink-round-300' ou 'sink-custom')
  sinkShape?: SinkShape;         // Formato da cuba: 'round' (redonda) ou 'rectangular' (retangular)
  sinkWidthMm?: number;          // Largura / Diâmetro externo em mm (200mm a 600mm)
  sinkLengthMm?: number;         // Comprimento externo em mm (se retangular, 200mm a 600mm)
  sinkDepthMm?: number;          // Profundidade da cuba em mm (80mm a 250mm)
  sinkFlangeMm?: number;         // Largura da aba de apoio sobre o tampo em mm (15mm a 25mm)
  sinkDrainMm?: number;          // Diâmetro da válvula/ralo em mm (70mm p/ 2" ou 90mm p/ 3 1/2")
  sinkFinish?: SinkFinish;       // Acabamento da cuba ('inox', 'black', 'gold')
  sinkPlacement?: 'top' | 'inside'; // Local de instalação: 'top' (bancada) ou 'inside'
  sinkRotation?: 0 | 90 | 180 | 270; // Rotação horizontal (0°, 90°, 180°, 270°)
  sinkAlignX?: 'center' | 'left' | 'right'; // Alinhamento lateral no tampo
  sinkAlignZ?: 'center' | 'front' | 'back'; // Alinhamento longitudinal no tampo
  sinkOffsetX?: number;          // Deslocamento fino lateral em mm (-250 a +250mm)
  sinkOffsetZ?: number;          // Deslocamento fino longitudinal em mm (-250 a +250mm)
  hasFaucet?: boolean;           // Torneira de camping acoplada na bancada/cuba
  faucetType?: FaucetType;       // Tipo da torneira: 'folding' (bica dobrável) ou 'fixed_gooseneck' (bica alta fixa)
  faucetPosition?: FaucetPosition; // Posição da torneira ('back', 'left', 'right', 'front')
  faucetOffsetX?: number;        // Deslocamento fino lateral da torneira em mm (-150 a +150mm)
  faucetOffsetZ?: number;        // Deslocamento fino longitudinal da torneira em mm (-150 a +150mm)
  hasCuttingBoard?: boolean;     // Tábua de corte opcional encaixável sobre a cuba no formato da pia (madeira nobre teca)
  cuttingBoardWood?: string;     // Acabamento / madeira da tábua de corte (ex: 'teak', 'bamboo')
  hasWaterJug?: boolean;         // Garrafão de água mineral (10L ou 20L) instalado no módulo
  waterJugPresetId?: string;     // ID do preset do garrafão ('water-jug-10l' | 'water-jug-20l')
  waterJugPlacement?: WaterJugPlacement; // Local de instalação: 'inside' (interior) ou 'top' (sobre o tampo)
  waterJugAlignX?: 'center' | 'left' | 'right'; // Alinhamento lateral no módulo
  waterJugAlignZ?: 'center' | 'front' | 'back'; // Alinhamento longitudinal no módulo
  waterJugOffsetX?: number;      // Deslocamento fino lateral em mm (-250 a +250mm)
  waterJugOffsetZ?: number;      // Deslocamento fino longitudinal em mm (-250 a +250mm)
  waterJugFillPercent?: number;  // Nível de água preenchido no garrafão (0 a 100%, padrão 100%)
  waterJugHasCap?: boolean;      // Exibe tampa/lacre azul na boca do garrafão (padrão true)
  isOpen?: boolean;
  floorMountType?: FloorMountType; // Forma de fixação do módulo no assoalho ('corner_bracket' | 'clamps')
  toggleClampSides?: {
    left?: ToggleClampSideMode;
    right?: ToggleClampSideMode;
    front?: ToggleClampSideMode;
    rear?: ToggleClampSideMode;
  };
  panels?: BoxPanelsConfig;
  thicknessMm?: number;          // Espessura padrão das chapas de madeira do módulo em mm (padrão: 15mm)
  panelThickness?: BoxPanelThicknessConfig; // Espessura individual por face/parte do módulo
  panelTrims?: BoxPanelTrimsConfig; // Recorte/redução linear (em mm) nas bordas (cima, baixo, laterais) de cada tampo/parede
  electronics?: InstalledElectronicItem[]; // Componentes elétricos instalados no interior deste módulo
  wireRoutes?: InstalledWireRoute[];      // Rotas de fios 3D conectando componentes, barramentos e saídas de fio neste módulo
  upperCabinetElectronics?: InstalledElectronicItem[]; // Componentes elétricos instalados no armário aéreo deste módulo
  upperCabinetWireRoutes?: InstalledWireRoute[];       // Rotas de fios 3D no armário aéreo deste módulo
  /** Sobrescrita manual por rota (`routeId` -> 'wall' | 'direct') mantendo os padrões quando ausente */
  wireRoutingOverrides?: Record<string, 'wall' | 'direct'>;
}

export interface InternalGridConfig {
  lengthMm: number; // Comprimento total da área de carga (padrão 1700mm)
  widthMm: number;  // Largura total da área de carga (padrão 1200mm)
  heightMm: number; // Altura padrão do estrado/baús (padrão 400mm)
  interiorHeightMm?: number; // Altura interna total do assoalho ao teto da van em mm (padrão 1240mm Doblò)
  floorThicknessMm?: number; // Espessura da chapa do assoalho base em mm (padrão 15mm)
  hasFloor?: boolean;        // Se false: desativa e omite a chapa do assoalho base (tampo de baixo)
  floorVisibleIn3D?: boolean; // Se false: oculta a chapa do assoalho base no 3D
  wiresVisibleIn3D?: boolean; // Se false: oculta todos os fios/cabos dos módulos e armários aéreos no 3D
  ledVisibleIn3D?: boolean;  // Se false: oculta toda a iluminação LED (teto, módulos e rodapé) no 3D
  colsX: number;    // Divisórias na largura (X: 1 a 6)
  rowsZ: number;    // Divisórias no comprimento (Z: 1 a 8)
  offsetX?: number; // Deslocamento lateral em metros (padrão 0)
  offsetY?: number; // Deslocamento vertical de altura em metros (padrão 0)
  offsetZ?: number; // Deslocamento longitudinal frente/trás em metros (padrão 0)
  ledBaseboard?: LedBaseboardConfig; // Iluminação em perfil de LED no rodapé do assoalho
  centralTable?: CentralTableConfig; // Mesa dinette central fixada na chapa de compensado naval de 15mm (assoalho)
  ceiling?: CeilingConfig;           // Teto e forro do campervan (ripado ou chapa MDF/compensado com LED)
  mattressMergedGroups?: string[][]; // Grupos globais de subpartes de colchão conectadas entre quaisquer módulos adjacentes (IDs `${boxId}::${subpartIndex}`)
}

export function getBoxEffectiveDimensionsMm(
  box: Pick<InternalBoxItem, 'colSpan' | 'rowSpan' | 'extraWidthMm' | 'extraLengthMm'>,
  grid: Pick<InternalGridConfig, 'widthMm' | 'lengthMm' | 'colsX' | 'rowsZ'>
): { widthMm: number; lengthMm: number; baseWidthMm: number; baseLengthMm: number } {
  const cols = Math.max(1, grid.colsX);
  const rows = Math.max(1, grid.rowsZ);
  const baseWidthMm = Math.round(box.colSpan * (grid.widthMm / cols));
  const baseLengthMm = Math.round(box.rowSpan * (grid.lengthMm / rows));
  const widthMm = Math.max(50, Math.round(baseWidthMm + (box.extraWidthMm || 0)));
  const lengthMm = Math.max(50, Math.round(baseLengthMm + (box.extraLengthMm || 0)));
  return { widthMm, lengthMm, baseWidthMm, baseLengthMm };
}

export interface InternalBoxesPreset {
  id: string;
  name: string;
  description: string;
  grid: InternalGridConfig;
  boxes: InternalBoxItem[];
}

export type RulerSnapType = 'vertex' | 'midpoint' | 'face_center' | 'edge' | 'face';
export type RulerAxisLock = 'x' | 'y' | 'z' | null;

export interface RulerSnapInfo {
  point: { x: number; y: number; z: number };
  snapType: RulerSnapType;
  snapLabel: string;
  partName: string;
}

export interface RulerMeasurement {
  id: string;
  start: { x: number; y: number; z: number };
  end: { x: number; y: number; z: number };
  distanceMm: number;
  deltaXMm: number;
  deltaYMm: number;
  deltaZMm: number;
  axis: RulerAxisLock;
  startLabel: string;
  endLabel: string;
}

export interface RulerLiveState {
  isActive: boolean;
  lockedAxis: RulerAxisLock;
  inferredAxis: RulerAxisLock;
  hasStartPoint: boolean;
  startSnap: RulerSnapInfo | null;
  currentSnap: RulerSnapInfo | null;
  previewDistanceMm: number | null;
  previewDeltaXMm: number | null;
  previewDeltaYMm: number | null;
  previewDeltaZMm: number | null;
  measurements: RulerMeasurement[];
}
