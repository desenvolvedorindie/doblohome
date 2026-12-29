import {
  InternalBoxItem,
  InternalGridConfig,
  BatteryPreset,
  MpptPreset,
  B2bPreset,
  FridgePreset,
  PortaPottiPreset,
  StovePreset,
  SinkPreset,
  B2BChargerConfig,
  UsinaChargerConfig,
  WaterTankConfig,
  HumanFigureItem,
  CabinCargoItem,
  CabinCargoZone,
  estimateHumanFigureWeightKg,
} from '../types';
import { ELECTRONIC_COMPONENTS_CATALOG, ElectronicComponentId } from '../types/electronics';
import { DEFAULT_SINK_PRESETS } from '../data/sinkPresets';
import { DEFAULT_FRIDGE_PRESETS } from '../data/fridgePresets';
import { DEFAULT_PORTAPOTTI_PRESETS } from '../data/portaPottiPresets';
import { DEFAULT_STOVE_PRESETS } from '../data/stovePresets';
import { DEFAULT_BATTERY_PRESETS } from '../data/batteryPresets';
import { DEFAULT_MPPT_PRESETS } from '../data/mpptPresets';
import { loadWaterPumpPresets, loadActiveWaterPumpPresetId } from '../data/waterPumpPresets';
import { isPopMotorcycleItem, isQuadricicloItem } from '../three/CabinCargoVisualizer';
import { extractMotoTrailerCutStats } from './motoTrailerCuttingUtils';
import { loadInverterPresets, loadActiveInverterPresetId } from '../data/inverterPresets';
import { DEFAULT_B2B_PRESETS } from '../data/b2bPresets';
import { getWaterJugPresetById } from '../data/waterJugPresets';
import type { InstalledWeightItem } from './weightCalculator';
import type { ElectricalBomSummary } from './electrical/bomAndFuseSync';

const FLOOR_Y = 0.48;

export const CABIN_CARGO_ZONE_META: Record<
  CabinCargoZone,
  { label: string; shortLabel: string; coords: { x: number; y: number; z: number } }
> = {
  center_aisle: {
    label: 'Corredor Central (Entre Armários)',
    shortLabel: 'Corredor Central',
    coords: { x: 0.0, y: 0.78, z: -0.60 },
  },
  rear_floor: {
    label: 'Traseira / Porta-Malas',
    shortLabel: 'Traseira',
    coords: { x: 0.0, y: 0.68, z: -1.15 },
  },
  front_floor: {
    label: 'Dianteira (Atrás dos Bancos)',
    shortLabel: 'Dianteira',
    coords: { x: 0.0, y: 0.68, z: 0.05 },
  },
  left_side: {
    label: 'Lado Esquerdo (Motorista)',
    shortLabel: 'Lado Esquerdo',
    coords: { x: -0.42, y: 0.68, z: -0.60 },
  },
  right_side: {
    label: 'Lado Direito (Passageiro)',
    shortLabel: 'Lado Direito',
    coords: { x: 0.42, y: 0.68, z: -0.60 },
  },
};

export function resolveCabinCargoCoordsM(item: Pick<CabinCargoItem, 'zone' | 'posXMm' | 'posYMm' | 'posZMm'>): {
  x: number;
  y: number;
  z: number;
} {
  const zone: CabinCargoZone =
    item.zone && CABIN_CARGO_ZONE_META[item.zone] ? item.zone : 'center_aisle';
  const fallback = CABIN_CARGO_ZONE_META[zone].coords;
  const xM =
    typeof item.posXMm === 'number' && Number.isFinite(item.posXMm)
      ? Math.max(-0.65, Math.min(0.65, item.posXMm / 1000))
      : fallback.x;
  const yM =
    typeof item.posYMm === 'number' && Number.isFinite(item.posYMm)
      ? Math.max(0.48, Math.min(1.75, item.posYMm / 1000))
      : fallback.y;
  const zM =
    typeof item.posZMm === 'number' && Number.isFinite(item.posZMm)
      ? Math.max(-1.45, Math.min(0.45, item.posZMm / 1000))
      : fallback.z;
  return {
    x: +xM.toFixed(3),
    y: +yM.toFixed(3),
    z: +zM.toFixed(3),
  };
}

function getCabinCargoIcon(item: CabinCargoItem): string {
  const n = (item.name || '').toLowerCase();
  const c = (item.category || '').toLowerCase();
  if (n.includes('bike') || n.includes('bicicleta')) return '🚲';
  if (c.includes('moto') || n.includes('moto') || n.includes('pop') || n.includes('biz')) return '🛵';
  if (c.includes('ferramenta') || n.includes('rampa')) return '🧰';
  if (c.includes('camping')) return '⛺';
  if (c.includes('cozinha') || c.includes('alimento') || n.includes('cooler')) return '🧊';
  if (c.includes('combust') || n.includes('galão') || n.includes('galao')) return '⛽';
  if (c.includes('bagagem') || c.includes('vestu') || n.includes('mala')) return '🧳';
  return '📦';
}

function getUsinaWeightByRating(rating?: number): number {
  switch (rating) {
    case 70:
      return 2.0;
    case 120:
      return 2.6;
    case 150:
      return 2.9;
    case 200:
      return 3.8;
    default:
      return ELECTRONIC_COMPONENTS_CATALOG.usina.weightKg; // 2.6 kg (120A)
  }
}

function getBoxCoords(box: InternalBoxItem, grid: InternalGridConfig) {
  const cols = Math.max(1, grid.colsX || 3);
  const rows = Math.max(1, grid.rowsZ || 4);
  const gridWM = (grid.widthMm || 1200) / 1000;
  const gridLM = (grid.lengthMm || 1700) / 1000;
  const colWidthM = gridWM / cols;
  const rowLengthM = gridLM / rows;

  const colStart = Math.min(cols - 1, Math.max(0, box.colStart ?? 0));
  const colSpan = Math.min(cols - colStart, Math.max(1, box.colSpan || 1));
  const rowStart = Math.min(rows - 1, Math.max(0, box.rowStart ?? 0));
  const rowSpan = Math.min(rows - rowStart, Math.max(1, box.rowSpan || 1));

  const w = Math.max(0.05, colSpan * colWidthM + (box.extraWidthMm || 0) / 1000);
  const l = Math.max(0.05, rowSpan * rowLengthM + (box.extraLengthMm || 0) / 1000);
  const h = Math.max(0.05, (box.heightMm ?? grid.heightMm ?? 400) / 1000);

  const centerX = -(gridWM / 2) + (colStart + colSpan / 2) * colWidthM - (box.offsetXMm || 0) / 1000;
  const centerZ = 0.20 - (rowStart + rowSpan / 2) * rowLengthM + (box.offsetZMm || 0) / 1000;
  const centerY = FLOOR_Y + h / 2;

  return { w, l, h, centerX, centerY, centerZ };
}

export interface InstalledItemsWeightParams {
  internalGrid: InternalGridConfig;
  internalBoxes: InternalBoxItem[];
  waterTank: WaterTankConfig;
  activeBatteryPreset?: BatteryPreset | null;
  activeMpptPreset?: MpptPreset | null;
  activeB2bPreset?: B2bPreset | null;
  activeFridgePreset?: FridgePreset | null;
  activePortaPottiPreset?: PortaPottiPreset | null;
  activeStovePreset?: StovePreset | null;
  activeSinkPreset?: SinkPreset | null;
  batteryPresets?: BatteryPreset[];
  mpptPresets?: MpptPreset[];
  b2bPresets?: B2bPreset[];
  fridgePresets?: FridgePreset[];
  portaPottiPresets?: PortaPottiPreset[];
  stovePresets?: StovePreset[];
  sinkPresets?: SinkPreset[];
  b2bCharger?: B2BChargerConfig | null;
  usinaCharger?: UsinaChargerConfig | null;
  isPortaPottiFull: boolean;
  humanFigures?: HumanFigureItem[];
  includeOccupants?: boolean;
  cabinCargoItems?: CabinCargoItem[];
  electricalBom?: ElectricalBomSummary | null;
}

export interface InstalledItemsWeightResult {
  items: InstalledWeightItem[];
  pottiDryTotalKg: number;
  pottiFullTotalKg: number;
}

/**
 * Calcula TODOS os itens instalados nos módulos internos + ocupantes (bonecos):
 * - Elétrica (Bateria, MPPT, B2B, Usina, Perfis LED de quina/rodapé e cabeamento) nas coordenadas reais dos módulos
 * - Eletrodomésticos & Hidráulica interna (Geladeira, Porta Potti, Fogareiro, Cuba/Pia, Torneira, Bomba 12V)
 *   usando os presets individuais configurados em cada módulo e suas coordenadas reais no CG
 * - Ocupantes / Pessoas (bonecos) sentados nos bancos da Fiat Doblò com peso editável ou estimado por IMC
 */
export function calculateInstalledItemsAndOccupants(
  params: InstalledItemsWeightParams
): InstalledItemsWeightResult {
  const {
    internalGrid,
    internalBoxes,
    activeBatteryPreset,
    activeMpptPreset,
    activeB2bPreset,
    activeFridgePreset,
    activePortaPottiPreset,
    activeStovePreset,
    activeSinkPreset,
    batteryPresets,
    mpptPresets,
    b2bPresets,
    fridgePresets,
    portaPottiPresets,
    stovePresets,
    sinkPresets,
    b2bCharger,
    usinaCharger,
    isPortaPottiFull,
    humanFigures,
    includeOccupants = true,
    cabinCargoItems,
    electricalBom,
  } = params;

  const items: InstalledWeightItem[] = [];
  let pottiDryTotalKg = 0;
  let pottiFullTotalKg = 0;

  const allBatteryPresets = batteryPresets && batteryPresets.length > 0 ? batteryPresets : DEFAULT_BATTERY_PRESETS;
  const allMpptPresets = mpptPresets && mpptPresets.length > 0 ? mpptPresets : DEFAULT_MPPT_PRESETS;
  const allB2bPresets = b2bPresets && b2bPresets.length > 0 ? b2bPresets : DEFAULT_B2B_PRESETS;
  const allFridgePresets = fridgePresets && fridgePresets.length > 0 ? fridgePresets : DEFAULT_FRIDGE_PRESETS;
  const allPortaPottiPresets =
    portaPottiPresets && portaPottiPresets.length > 0 ? portaPottiPresets : DEFAULT_PORTAPOTTI_PRESETS;
  const allStovePresets = stovePresets && stovePresets.length > 0 ? stovePresets : DEFAULT_STOVE_PRESETS;
  const allSinkPresets = sinkPresets && sinkPresets.length > 0 ? sinkPresets : DEFAULT_SINK_PRESETS;

  // ==========================================
  // 3. SISTEMA ELÉTRICO INSTALADO NOS MÓDULOS
  // ==========================================
  const installedElecCounts: Record<ElectronicComponentId, number> = {
    battery: 0,
    mppt: 0,
    b2b: 0,
    usina: 0,
    seaflo_pump: 0,
    inverter: 0,
    busbar_pos: 0,
    busbar_neg: 0,
    fuse_box: 0,
    breaker_enclosure: 0,
    breaker: 0,
    inline_fuse: 0,
    battery_switch: 0,
    shunt_monitor: 0,
    wire_exit: 0,
    fridge: 0,
    water_jug: 0,
    sink: 0,
    stove: 0,
    dcdc_converter: 0,
    switch_12v: 0,
    outlet_usb: 0,
    outlet_12v: 0,
  };
  let primaryElecCoords: { x: number; y: number; z: number } | null = null;
  let totalLedMeters = 0;
  let ledModulesCount = 0;

  internalBoxes.forEach((box) => {
    const g = getBoxCoords(box, internalGrid);

    // Normaliza lista de eletrônicos do módulo (inclui flag legada box.hasBattery)
    const boxElecs = [...(box.electronics || [])];
    if (box.hasBattery && !boxElecs.some((e) => e.id === 'battery')) {
      boxElecs.push({
        id: 'battery',
        mountFace: 'bottom',
        position: 'rear_center',
        rotationDeg: 0,
        presetId: box.batteryPresetId,
      });
    }

    boxElecs.forEach((el, idx) => {
      const countIdx = ++installedElecCounts[el.id];
      const itemCoords = {
        x: +g.centerX.toFixed(2),
        y: +(el.mountFace === 'bottom' || el.id === 'battery' ? FLOOR_Y + 0.14 : g.centerY).toFixed(2),
        z: +g.centerZ.toFixed(2),
      };
      if (!primaryElecCoords) primaryElecCoords = itemCoords;

      if (el.id === 'battery') {
        const presetId = el.presetId || box.batteryPresetId;
        const preset =
          (presetId ? allBatteryPresets.find((p) => p.id === presetId) : undefined) || activeBatteryPreset;
        const kg = preset?.weightKg ?? 26.5;
        items.push({
          id: countIdx === 1 ? 'battery_lifepo4' : `battery_lifepo4_${box.id}_${idx}`,
          name: 'Banco de Bateria LiFePO4',
          specification: preset
            ? `${preset.name} (${preset.capacityAh}Ah / 12.8V)`
            : 'LiFePO4 200Ah Smart BMS',
          category: 'electrical',
          categoryLabel: 'Sistema Elétrico',
          location: `Módulo: ${box.name}`,
          quantity: 1,
          unitWeightKg: kg,
          totalWeightKg: kg,
          icon: '🔋',
          coords: itemCoords,
        });
      } else if (el.id === 'mppt') {
        const preset =
          (el.presetId ? allMpptPresets.find((p) => p.id === el.presetId) : undefined) || activeMpptPreset;
        const kg = preset?.weightKg ?? ELECTRONIC_COMPONENTS_CATALOG.mppt.weightKg;
        items.push({
          id: countIdx === 1 ? 'mppt_controller' : `mppt_controller_${box.id}_${idx}`,
          name: 'Controlador Solar MPPT',
          specification: preset ? `${preset.name}` : 'MPPT 60A c/ Display LCD',
          category: 'electrical',
          categoryLabel: 'Sistema Elétrico',
          location: `Módulo: ${box.name}`,
          quantity: 1,
          unitWeightKg: kg,
          totalWeightKg: kg,
          icon: '⚡',
          coords: itemCoords,
        });
      } else if (el.id === 'b2b') {
        const preset =
          (el.presetId ? allB2bPresets.find((p) => p.id === el.presetId) : undefined) || activeB2bPreset;
        const kg = preset?.weightKg ?? ELECTRONIC_COMPONENTS_CATALOG.b2b.weightKg;
        items.push({
          id: countIdx === 1 ? 'b2b_charger' : `b2b_charger_${box.id}_${idx}`,
          name: 'Carregador DC-DC Alternador (B2B)',
          specification: preset ? `${preset.name}` : 'B2B 30A Smart Charger',
          category: 'electrical',
          categoryLabel: 'Sistema Elétrico',
          location: `Módulo: ${box.name}`,
          quantity: 1,
          unitWeightKg: kg,
          totalWeightKg: kg,
          icon: '🔄',
          coords: itemCoords,
        });
      } else if (el.id === 'seaflo_pump') {
        const allPumpPresets = loadWaterPumpPresets();
        const activePumpId = loadActiveWaterPumpPresetId();
        const preset =
          (el.presetId ? allPumpPresets.find((p) => p.id === el.presetId) : undefined) ||
          allPumpPresets.find((p) => p.id === activePumpId) ||
          allPumpPresets[0];
        const kg = preset?.weightKg ?? ELECTRONIC_COMPONENTS_CATALOG.seaflo_pump.weightKg;
        items.push({
          id: countIdx === 1 ? 'seaflo_pump' : `seaflo_pump_${box.id}_${idx}`,
          name: preset ? preset.name : 'Bomba Seaflo 3.0 GPM',
          specification: preset
            ? `${preset.model} · ${preset.flowLpm} L/min · ${preset.pressurePsi} PSI · ${preset.nominalAmps}A`
            : 'SFDP1-030-055-42 · 11.3 L/min · 55 PSI',
          category: 'water',
          categoryLabel: 'Hidráulica & Água',
          location: `Módulo: ${box.name}`,
          quantity: 1,
          unitWeightKg: kg,
          totalWeightKg: kg,
          icon: '⚙️',
          coords: itemCoords,
        });
      } else if (el.id === 'usina') {
        const rating = usinaCharger?.modelRating ?? 120;
        const kg = getUsinaWeightByRating(rating);
        items.push({
          id: countIdx === 1 ? 'usina_charger' : `usina_charger_${box.id}_${idx}`,
          name: 'Fonte Carregador Usina Smart Connect',
          specification: `Usina ${rating}A Bivolt c/ Voltímetro/Amperímetro integrado`,
          category: 'electrical',
          categoryLabel: 'Sistema Elétrico',
          location: `Módulo: ${box.name}`,
          quantity: 1,
          unitWeightKg: kg,
          totalWeightKg: kg,
          icon: '🔌',
          coords: itemCoords,
        });
      } else if (el.id === 'inverter') {
        const allInverterPresets = loadInverterPresets();
        const activeInvId = loadActiveInverterPresetId();
        const preset =
          (el.presetId ? allInverterPresets.find((p) => p.id === el.presetId) : undefined) ||
          allInverterPresets.find((p) => p.id === activeInvId) ||
          allInverterPresets[0];
        const kg = preset?.weightKg ?? ELECTRONIC_COMPONENTS_CATALOG.inverter.weightKg;
        items.push({
          id: countIdx === 1 ? 'inverter' : `inverter_${box.id}_${idx}`,
          name: preset ? preset.name : 'Inversor Usina Connect 2000W',
          specification: preset
            ? `${preset.model} · ${preset.continuousWatts}W (Pico ${preset.peakWatts}W) · ${preset.dcVoltage}V → ${preset.acVoltage}V`
            : 'Usina Connect 2000W 12V/220V Senoidal Pura',
          category: 'electrical',
          categoryLabel: 'Sistema Elétrico',
          location: `Módulo: ${box.name}`,
          quantity: 1,
          unitWeightKg: kg,
          totalWeightKg: kg,
          icon: '⚡',
          coords: itemCoords,
        });
      }
    });

    // Perfis de Quina LED instalados no módulo
    if (box.hasLedCorner || box.ledCorner?.enabled) {
      const edges = box.ledCorner?.edges && box.ledCorner.edges.length > 0 ? box.ledCorner.edges : ['rear'];
      edges.forEach((edge) => {
        totalLedMeters += edge === 'left' || edge === 'right' ? g.l : g.w;
      });
      ledModulesCount++;
    }
  });

  // Fallback para componentes elétricos ativos do sistema que ainda não foram posicionados dentro de um módulo
  // (mantém compatibilidade com o 3D PowerStorageBuilder quando assignedElectronics não contém o item)
  if (installedElecCounts.battery === 0) {
    const batteryKg = activeBatteryPreset?.weightKg ?? 26.5;
    items.push({
      id: 'battery_lifepo4',
      name: 'Banco de Bateria LiFePO4',
      specification: activeBatteryPreset
        ? `${activeBatteryPreset.name} (${activeBatteryPreset.capacityAh}Ah / 12.8V)`
        : 'LiFePO4 200Ah Smart BMS',
      category: 'electrical',
      categoryLabel: 'Sistema Elétrico',
      location: 'Baú Elétrico (Assoalho)',
      quantity: 1,
      unitWeightKg: batteryKg,
      totalWeightKg: batteryKg,
      icon: '🔋',
      coords: { x: -0.38, y: 0.62, z: -0.50 },
    });
  }

  if (installedElecCounts.mppt === 0) {
    const mpptKg = activeMpptPreset?.weightKg ?? 2.8;
    items.push({
      id: 'mppt_controller',
      name: 'Controlador Solar MPPT',
      specification: activeMpptPreset ? `${activeMpptPreset.name}` : 'MPPT 40A c/ Display LCD',
      category: 'electrical',
      categoryLabel: 'Sistema Elétrico',
      location: 'Painel Elétrico',
      quantity: 1,
      unitWeightKg: mpptKg,
      totalWeightKg: mpptKg,
      icon: '⚡',
      coords: { x: -0.45, y: 0.80, z: -0.45 },
    });
  }

  if (installedElecCounts.b2b === 0 && b2bCharger?.enabled !== false) {
    const b2bKg = activeB2bPreset?.weightKg ?? 1.8;
    items.push({
      id: 'b2b_charger',
      name: 'Carregador DC-DC Alternador (B2B)',
      specification: activeB2bPreset ? `${activeB2bPreset.name}` : 'B2B 30A Smart Charger',
      category: 'electrical',
      categoryLabel: 'Sistema Elétrico',
      location: 'Painel Elétrico',
      quantity: 1,
      unitWeightKg: b2bKg,
      totalWeightKg: b2bKg,
      icon: '🔄',
      coords: { x: -0.45, y: 0.80, z: -0.40 },
    });
  }

  if (installedElecCounts.usina === 0 && usinaCharger?.enabled !== false) {
    const rating = usinaCharger?.modelRating ?? 120;
    const usinaKg = getUsinaWeightByRating(rating);
    items.push({
      id: 'usina_charger',
      name: 'Fonte Carregador Usina Smart Connect',
      specification: `Usina ${rating}A Bivolt c/ Voltímetro/Amperímetro integrado`,
      category: 'electrical',
      categoryLabel: 'Sistema Elétrico',
      location: 'Painel Elétrico',
      quantity: 1,
      unitWeightKg: usinaKg,
      totalWeightKg: usinaKg,
      icon: '🔌',
      coords: { x: -0.45, y: 0.85, z: -0.35 },
    });
  }

  // Rodapé LED no assoalho
  if (internalGrid.ledBaseboard?.enabled) {
    const gw = (internalGrid.widthMm || 1200) / 1000;
    const gl = (internalGrid.lengthMm || 1700) / 1000;
    totalLedMeters += 2 * (gw + gl);
  }

  if (totalLedMeters > 0) {
    const ledKg = +Math.max(0.2, totalLedMeters * 0.18).toFixed(1);
    items.push({
      id: 'led_profiles_modules',
      name: 'Perfis de Alumínio LED 45° & Fitas 12V',
      specification: `${totalLedMeters.toFixed(1)}m lineares (${ledModulesCount} módulo(s)${internalGrid.ledBaseboard?.enabled ? ' + rodapé' : ''}) c/ difusor leitoso`,
      category: 'electrical',
      categoryLabel: 'Sistema Elétrico',
      location: 'Quinas dos Módulos / Rodapé',
      quantity: 1,
      unitWeightKg: ledKg,
      totalWeightKg: ledKg,
      icon: '💡',
      coords: { x: 0, y: 0.55, z: -0.60 },
    });
  }

  // Chicotes Elétricos, Disjuntores & Barramentos (calculados a partir da Elétrica 2D)
  if (electricalBom) {
    if (electricalBom.cables.length > 0) {
      const totalMeters = +electricalBom.cables
        .reduce((sum, c) => sum + (c.totalMeters || 0), 0)
        .toFixed(1);
      // Peso aproximado do cabo automotivo flexível de cobre + isolação PVC (~0.012 kg/m por mm²)
      const cablesKg = Math.max(
        0.1,
        +electricalBom.cables
          .reduce((sum, c) => sum + (c.totalMeters || 0) * Math.max(0.5, c.gaugeMm2 || 2.5) * 0.012, 0)
          .toFixed(2)
      );
      const uniqueGauges = Array.from(new Set(electricalBom.cables.map((c) => `${c.gaugeMm2}mm²`))).join(', ');

      items.push({
        id: 'electrical_2d_cables',
        name: 'Cabeamento Elétrico (Elétrica 2D)',
        specification: `${totalMeters} m totais (${uniqueGauges}) · Cobre flexível + isolação`,
        category: 'electrical',
        categoryLabel: 'Sistema Elétrico',
        location: 'Passagens e Dutos',
        quantity: 1,
        unitWeightKg: cablesKg,
        totalWeightKg: cablesKg,
        icon: '🧵',
        coords: primaryElecCoords || { x: -0.20, y: 0.68, z: -0.45 },
      });
    }

    const equipCount = electricalBom.equipment.reduce((s, e) => s + e.qty, 0);
    const sbCount = electricalBom.switchesAndBreakers.reduce((s, sb) => s + sb.qty, 0);
    const fuseCount = electricalBom.fuses.reduce((s, f) => s + f.qty, 0);
    const connCount = electricalBom.connectors.reduce((s, c) => s + c.qty, 0);

    if (equipCount + sbCount + fuseCount + connCount > 0) {
      const equipKg = electricalBom.equipment.reduce((s, e) => {
        const low = `${e.key} ${e.label} ${e.detail || ''}`.toLowerCase();
        const unit =
          low.includes('busbar') || low.includes('barramento') || low.includes('borne 1× m8')
            ? low.includes('1× m8') || low.includes('single')
              ? 0.09
              : low.includes('2×m6') || low.includes('150a') || low.includes('combo')
                ? 0.18
                : low.includes('4× m8') || low.includes('4 terminais')
                  ? 0.26
                  : 0.34
            : low.includes('fuse_box') || low.includes('fusíveis')
              ? (low.includes('6 vias') || low.includes('fuse_box_6') || low.includes('6way') ? 0.16 : 0.31)
              : 0.2;
        return s + e.qty * unit;
      }, 0);
      const sbKg = sbCount * 0.15;
      const fuseKg = fuseCount * 0.01;
      const connKg = connCount * 0.015;
      const totalProtKg = Math.max(0.1, +(equipKg + sbKg + fuseKg + connKg).toFixed(2));

      const parts: string[] = [];
      if (equipCount > 0) parts.push(`${equipCount} barramentos/distrib.`);
      if (sbCount > 0) parts.push(`${sbCount} disjuntores/chaves`);
      if (fuseCount > 0) parts.push(`${fuseCount} fusíveis`);
      if (connCount > 0) parts.push(`${connCount} terminais`);

      items.push({
        id: 'electrical_2d_protection',
        name: 'Barramentos, Disjuntores & Conectores (Elétrica 2D)',
        specification: parts.join(' · '),
        category: 'electrical',
        categoryLabel: 'Sistema Elétrico',
        location: 'Quadro Elétrico',
        quantity: 1,
        unitWeightKg: totalProtKg,
        totalWeightKg: totalProtKg,
        icon: '🛡️',
        coords: primaryElecCoords || { x: -0.20, y: 0.68, z: -0.45 },
      });
    }
  }

  // ==========================================
  // 4. ELETRODOMÉSTICOS & EQUIPAMENTOS NOS MÓDULOS
  // ==========================================
  let fridgeCount = 0;
  let pottiCount = 0;
  let stoveCount = 0;
  let sinkCount = 0;
  let faucetCount = 0;
  let waterJugCount = 0;

  internalBoxes.forEach((box) => {
    const g = getBoxCoords(box, internalGrid);

    // 4.1 Geladeira 12V instalada no módulo
    if (box.hasFridge) {
      fridgeCount++;
      const preset =
        (box.fridgePresetId ? allFridgePresets.find((p) => p.id === box.fridgePresetId) : undefined) ||
        activeFridgePreset;
      const kg = preset?.weightKg ?? 13.5;
      items.push({
        id: fridgeCount === 1 ? 'fridge_12v' : `fridge_12v_${box.id}`,
        name: 'Geladeira Automotiva 12V / 24V',
        specification: preset ? `${preset.name} (Compressor Hermético)` : 'Geladeira 31 Litros',
        category: 'appliances',
        categoryLabel: 'Eletrodomésticos',
        location: `Módulo: ${box.name}`,
        quantity: 1,
        unitWeightKg: kg,
        totalWeightKg: kg,
        icon: '❄️',
        coords: {
          x: +g.centerX.toFixed(2),
          y: +g.centerY.toFixed(2),
          z: +g.centerZ.toFixed(2),
        },
      });
    }

    // 4.2 Vaso Sanitário Químico (Porta Potti) instalado no módulo
    if (box.hasPortaPotti) {
      pottiCount++;
      const preset =
        (box.portaPottiPresetId
          ? allPortaPottiPresets.find((p) => p.id === box.portaPottiPresetId)
          : undefined) || activePortaPottiPreset;
      const dryKg = preset?.weightEmptyKg ?? 5.4;
      const fullKg = preset?.weightFullKg ?? 15.4;
      const activeKg = isPortaPottiFull ? fullKg : dryKg;
      pottiDryTotalKg += dryKg;
      pottiFullTotalKg += fullKg;

      items.push({
        id: pottiCount === 1 ? 'porta_potti' : `porta_potti_${box.id}`,
        name: 'Vaso Sanitário Químico (Porta Potti)',
        specification: preset
          ? `${preset.name} (${isPortaPottiFull ? 'Cheio operacional' : 'Vazio seco'})`
          : `Porta Potti 20L (${isPortaPottiFull ? 'Cheio operacional' : 'Vazio seco'})`,
        category: 'appliances',
        categoryLabel: 'Eletrodomésticos',
        location: `Módulo: ${box.name}`,
        quantity: 1,
        unitWeightKg: activeKg,
        totalWeightKg: activeKg,
        isOptionalOrVariable: true,
        icon: '🚽',
        coords: {
          x: +g.centerX.toFixed(2),
          y: +g.centerY.toFixed(2),
          z: +g.centerZ.toFixed(2),
        },
      });
    }

    // 4.3 Fogareiro / Fogão Cooktop instalado no módulo
    if (box.hasStove) {
      stoveCount++;
      const preset =
        (box.stovePresetId ? allStovePresets.find((p) => p.id === box.stovePresetId) : undefined) ||
        activeStovePreset;
      const stoveKg = preset?.weightKg ?? 2.2;
      const totalStoveKg = +(stoveKg + 1.5).toFixed(1); // + cartuchos / botijão
      const placement = box.stovePlacement || 'inside';
      const stoveY = placement === 'top' ? FLOOR_Y + g.h + 0.06 : g.centerY;
      const stoveZ = placement === 'rear_shelf' ? g.centerZ - g.l / 2 : g.centerZ;
      const placementLabel =
        placement === 'top' ? 'Bancada' : placement === 'rear_shelf' ? 'Prateleira Traseira' : 'Interior';

      items.push({
        id: stoveCount === 1 ? 'gas_stove' : `gas_stove_${box.id}`,
        name: 'Fogareiro / Fogão Cooktop a Gás',
        specification: preset ? `${preset.name} + Cartuchos/Botijão` : 'Fogão portátil + Cartuchos',
        category: 'appliances',
        categoryLabel: 'Eletrodomésticos',
        location: `${placementLabel}: ${box.name}`,
        quantity: 1,
        unitWeightKg: totalStoveKg,
        totalWeightKg: totalStoveKg,
        icon: '🍳',
        coords: {
          x: +g.centerX.toFixed(2),
          y: +stoveY.toFixed(2),
          z: +stoveZ.toFixed(2),
        },
      });
    }

    // 4.4 Cuba / Pia de Bancada instalada no módulo
    if (box.hasSink) {
      sinkCount++;
      const preset =
        (box.sinkPresetId ? allSinkPresets.find((p) => p.id === box.sinkPresetId) : undefined) ||
        activeSinkPreset;
      const sinkBodyKg = preset?.weightKg ?? 1.15;
      const sinkTotalKg = +(sinkBodyKg + 0.35).toFixed(2); // + válvula inox e sifão
      const sinkY = (box.sinkPlacement || 'top') === 'top' ? FLOOR_Y + g.h - 0.05 : g.centerY;
      const sinkCoords = {
        x: +g.centerX.toFixed(2),
        y: +sinkY.toFixed(2),
        z: +g.centerZ.toFixed(2),
      };

      items.push({
        id: sinkCount === 1 ? 'sink_basin' : `sink_basin_${box.id}`,
        name: `Cuba / Pia Inox: ${box.name}`,
        specification: preset
          ? `${preset.name} (${preset.width}×${preset.length}mm) + Válvula e Sifão`
          : 'Cuba Inox 304 + Válvula e Sifão',
        category: 'appliances',
        categoryLabel: 'Eletrodomésticos',
        location: `Bancada: ${box.name}`,
        quantity: 1,
        unitWeightKg: sinkTotalKg,
        totalWeightKg: sinkTotalKg,
        icon: '🚰',
        coords: sinkCoords,
      });
    }

    // 4.5 Torneira de Camping acoplada no módulo
    if (box.hasFaucet) {
      faucetCount++;
      const isGooseneck = box.faucetType === 'fixed_gooseneck';
      const faucetKg = isGooseneck ? 0.75 : 0.55; // torneira metálica + flexíveis
      items.push({
        id: faucetCount === 1 ? 'sink_faucet' : `sink_faucet_${box.id}`,
        name: `Torneira de Camping: ${box.name}`,
        specification: isGooseneck
          ? 'Torneira Bica Alta Fixa Inox + Flexíveis'
          : 'Torneira Bica Dobrável 360° + Flexíveis',
        category: 'appliances',
        categoryLabel: 'Eletrodomésticos',
        location: `Bancada: ${box.name}`,
        quantity: 1,
        unitWeightKg: faucetKg,
        totalWeightKg: faucetKg,
        icon: '🚿',
        coords: {
          x: +g.centerX.toFixed(2),
          y: +(FLOOR_Y + g.h + 0.12).toFixed(2),
          z: +g.centerZ.toFixed(2),
        },
      });
    }

    // 4.6 Garrafão de Água Mineral (10L / 20L) instalado no módulo
    if (box.hasWaterJug) {
      waterJugCount++;
      const preset = getWaterJugPresetById(box.waterJugPresetId);
      const fillPct = Math.max(0, Math.min(100, box.waterJugFillPercent ?? 100));
      const waterLiters = +((preset.capacityLiters * fillPct) / 100).toFixed(1);
      const totalJugKg = +(preset.weightEmptyKg + waterLiters).toFixed(2);
      const placement = box.waterJugPlacement === 'top' ? 'top' : 'inside';
      const jugH = preset.heightMm / 1000;
      const jugY = placement === 'top' ? FLOOR_Y + g.h + jugH / 2 : FLOOR_Y + jugH / 2;

      items.push({
        id: waterJugCount === 1 ? 'water_jug' : `water_jug_${box.id}`,
        name: `${preset.shortName}: ${box.name}`,
        specification: `${preset.capacityLiters}L (${preset.heightMm}×Ø${preset.diameterMm}mm · ${fillPct}% cheio · ${waterLiters}L água)`,
        category: 'appliances',
        categoryLabel: 'Eletrodomésticos',
        location: `${placement === 'top' ? 'Bancada' : 'Interior'}: ${box.name}`,
        quantity: 1,
        unitWeightKg: totalJugKg,
        totalWeightKg: totalJugKg,
        isOptionalOrVariable: true,
        icon: '💧',
        coords: {
          x: +g.centerX.toFixed(2),
          y: +jugY.toFixed(2),
          z: +g.centerZ.toFixed(2),
        },
      });
    }
  });

  // ==========================================
  // 5. OCUPANTES / PESSOAS (BONECOS DE REFERÊNCIA)
  // ==========================================
  if (includeOccupants && humanFigures && humanFigures.length > 0) {
    // Posições realistas dos assentos na Fiat Doblò:
    // #1 Motorista (dianteiro esq.), #2 Passageiro (dianteiro dir.), #3 Ocupante traseiro/central
    const seatLayout = [
      { role: 'Motorista (Banco Dianteiro Esq.)', coords: { x: -0.36, y: 0.92, z: 0.55 } },
      { role: 'Passageiro (Banco Dianteiro Dir.)', coords: { x: 0.36, y: 0.92, z: 0.55 } },
      { role: 'Ocupante 3 (Assento Traseiro)', coords: { x: 0.0, y: 0.90, z: -0.15 } },
    ];

    humanFigures.slice(0, 3).forEach((fig, idx) => {
      if (fig.includeInWeight === false) return;
      const seat = seatLayout[idx] || seatLayout[2];
      const weightKg = estimateHumanFigureWeightKg(fig);
      const isCustom = typeof fig.weightKg === 'number' && fig.weightKg > 0;
      const typeLabel =
        fig.type === 'woman' ? 'Mulher' : fig.type === 'child' ? 'Criança' : 'Homem';
      const icon = fig.type === 'woman' ? '👩' : fig.type === 'child' ? '🧒' : '👨';
      const label = fig.label || typeLabel;

      items.push({
        id: `occupant_${fig.id}`,
        name: `Ocupante #${idx + 1}: ${label}`,
        specification: `${typeLabel} • ${(fig.heightM || 1.75).toFixed(2)} m • ${weightKg} kg (${isCustom ? 'peso informado' : 'estimado por altura'})`,
        category: 'occupants',
        categoryLabel: 'Pessoas & Ocupantes',
        location: seat.role,
        quantity: 1,
        unitWeightKg: weightKg,
        totalWeightKg: weightKg,
        isOptionalOrVariable: true,
        icon,
        coords: seat.coords,
      });
    });
  }

  // ==========================================
  // 6. CARGA & ITENS NO INTERIOR DA DOBLÒ (CORREDOR, ASSOALHO, PORTA-MALAS)
  // ==========================================
  if (cabinCargoItems && cabinCargoItems.length > 0) {
    cabinCargoItems.forEach((item) => {
      if (item.enabled === false) return;
      const qty = Math.max(1, item.quantity || 1);
      const unitKg = Math.max(0, Number(item.weightKg) || 0);
      const totalKg = +(unitKg * qty).toFixed(1);
      if (totalKg <= 0) return;

      if (isPopMotorcycleItem(item) || isQuadricicloItem(item)) {
        const trailerStats = extractMotoTrailerCutStats(true);
        const combinedTowedKg = +(totalKg + trailerStats.totalWeightKg).toFixed(1);
        const tonguePct = 0.12; // 12% do conjunto rebocado (moto/quadriciclo + reboque) descarregado no engate/guincho traseiro
        const hitchLoadKg = +(combinedTowedKg * tonguePct).toFixed(1);
        const vehicleLabel = isQuadricicloItem(item) ? 'Quadriciclo' : 'Moto';

        items.push({
          id: `cabin_item_${item.id}`,
          name: `Engate / Guincho — ${item.name} + Reboque (12%)`,
          specification: `Não entra no balanço interno • Rebocado: ${vehicleLabel} ${totalKg} kg + Reboque ${trailerStats.totalWeightKg} kg = ${combinedTowedKg} kg (12% = ${hitchLoadKg} kg no engate)`,
          category: 'hitch',
          categoryLabel: 'Engate & Reboque',
          location: 'Engate / Guincho Traseiro (Z:-2060mm, X:0mm)',
          quantity: qty,
          unitWeightKg: hitchLoadKg,
          totalWeightKg: hitchLoadKg,
          isOptionalOrVariable: true,
          icon: '🪝',
          notes: 'Moto e reboque não entram como item do interior; apenas 12% do conjunto rebocado atua verticalmente no engate/guincho traseiro.',
          coords: { x: 0, y: 0.42, z: -2.06 },
        });
        return;
      }

      const zone: CabinCargoZone =
        item.zone && CABIN_CARGO_ZONE_META[item.zone] ? item.zone : 'center_aisle';
      const zoneMeta = CABIN_CARGO_ZONE_META[zone];
      const coords = resolveCabinCargoCoordsM(item);
      const xMm = Math.round(coords.x * 1000);
      const yMm = Math.round(coords.y * 1000);
      const zMm = Math.round(coords.z * 1000);

      items.push({
        id: `cabin_item_${item.id}`,
        name: item.name,
        specification: `${item.category || 'Carga Interna'}${item.notes ? ` • ${item.notes}` : ''} (${qty}x ${unitKg} kg • X:${xMm >= 0 ? `+${xMm}` : xMm} Z:${zMm >= 0 ? `+${zMm}` : zMm} Y:${yMm}mm)`,
        category: 'cabin_cargo',
        categoryLabel: 'Carga no Interior',
        location: `${zoneMeta.shortLabel} (Z:${zMm}mm, X:${xMm}mm)`,
        quantity: qty,
        unitWeightKg: unitKg,
        totalWeightKg: totalKg,
        isOptionalOrVariable: true,
        icon: getCabinCargoIcon(item),
        coords,
      });
    });
  }

  return {
    items,
    pottiDryTotalKg,
    pottiFullTotalKg,
  };
}
