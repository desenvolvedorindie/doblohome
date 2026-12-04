import { ApplianceItem, InternalBoxItem, PortaPottiPreset, WaterTankConfig, UnderbodyWaterTankConfig } from '../types';
import { getWaterJugPresetById } from '../data/waterJugPresets';
import { calculateUnderbodyWaterTankStats } from './underbodyWaterTankUtils';
import {
  HydraulicCatalogTemplate,
  HydraulicNodeData,
  HydraulicPort
} from '../types/hydraulicPlanar';
import { extractPvcCutStats } from './pvcUtils';

export function buildHydraulicSystemTemplates(
  waterTank: WaterTankConfig,
  appliances: ApplianceItem[],
  activePortaPottiPreset?: PortaPottiPreset,
  internalBoxes?: InternalBoxItem[],
  underbodyWaterTank?: UnderbodyWaterTankConfig
): HydraulicCatalogTemplate[] {
  const pvcStats = extractPvcCutStats(waterTank);
  const pumpApp = appliances.find((a) => {
    const lower = a.name.toLowerCase();
    if (lower.includes('garraf')) return false;
    return lower.includes('bomba') || lower.includes('seaflo') || lower.includes('água');
  });
  const pumpWatts = pumpApp ? Math.round(pumpApp.watts * (pumpApp.qty || 1)) : 60;
  const jugPumpApp = appliances.find((a) => {
    const lower = a.name.toLowerCase();
    return lower.includes('garraf') || (lower.includes('bomba') && lower.includes('usb'));
  });
  const jugPumpWatts = jugPumpApp ? Math.round(jugPumpApp.watts * (jugPumpApp.qty || 1)) : 5;
  const ppModel = activePortaPottiPreset?.model || activePortaPottiPreset?.name || 'Porta Potti 20L';
  const ppFlushL = activePortaPottiPreset?.freshWaterCapacityLiters || 12;
  const ppWasteL = activePortaPottiPreset?.wasteCapacityLiters || 20;

  const jugBoxes = (internalBoxes || []).filter((b) => b.hasWaterJug);
  let waterJugLabel = 'Garrafão de Água Mineral (20L)';
  let waterJugSubtitle = 'Galão 10L / 20L · Boca Ø50mm p/ Bomba USB/12V';
  let waterJugCapacityL = 20;

  if (jugBoxes.length === 1) {
    const preset = getWaterJugPresetById(jugBoxes[0].waterJugPresetId);
    waterJugCapacityL = preset.capacityLiters;
    waterJugLabel = `Garrafão de Água (${preset.capacityLiters}L)`;
    waterJugSubtitle = `${preset.shortName} ativo no 3D (${jugBoxes[0].name || 'Módulo'}) · Boca Ø${preset.mouthDiameterMm}mm`;
  } else if (jugBoxes.length > 1) {
    const presets = jugBoxes.map((b) => getWaterJugPresetById(b.waterJugPresetId));
    waterJugCapacityL = presets.reduce((sum, p) => sum + p.capacityLiters, 0);
    const sizesSummary = presets.map((p) => `${p.capacityLiters}L`).join('+');
    waterJugLabel = `Garrafões de Água (${waterJugCapacityL}L)`;
    waterJugSubtitle = `${jugBoxes.length}× no 3D (${sizesSummary}) · Boca Ø50mm`;
  }

  return [
    {
      catalogId: 'sys_water_tank_u',
      label: `Caixa d'Água em U (${pvcStats.totalCapacityL}L)`,
      subtitle: waterTank.enabled
        ? `PVC Teto Ø${waterTank.diameterMm}mm · ${pvcStats.totalLinearMeters}m`
        : 'Caixa PVC em U desativada na aba 2',
      category: 'system_fixed',
      kind: 'tank',
      icon: '💧',
      flowLpm: 0,
      pressurePsi: 0,
      capacityLiters: pvcStats.totalCapacityL,
      defaultDiameterMm: 20,
      isSource: true,
      ports: [
        { id: 'in_fill', label: 'Entrada Abast.', fluidType: 'cold', side: 'top', direction: 'in', connectionSpec: '3/4"' },
        { id: 'out_supply', label: 'Saída Bomba', fluidType: 'cold', side: 'right', direction: 'out', connectionSpec: '1/2"' },
        { id: 'out_vent', label: 'Respiro / Ladrão', fluidType: 'vent', side: 'top', direction: 'out', connectionSpec: '10mm' },
        { id: 'out_drain', label: 'Dreno Fundo', fluidType: 'cold', side: 'bottom', direction: 'out', connectionSpec: '1/2"' }
      ]
    },
    ...(underbodyWaterTank ? [{
      catalogId: 'sys_water_tank_underbody',
      label: `Caixa d'Água do Step (${calculateUnderbodyWaterTankStats(underbodyWaterTank).usableLiters}L)`,
      subtitle: underbodyWaterTank.enabled
        ? `Sob assoalho traseiro · ${underbodyWaterTank.widthMm}×${underbodyWaterTank.lengthMm}×${underbodyWaterTank.heightMm}mm`
        : 'Caixa do Step desativada na aba Acessórios',
      category: 'system_fixed' as const,
      kind: 'tank' as const,
      icon: '🛢️',
      flowLpm: 0,
      pressurePsi: 0,
      capacityLiters: calculateUnderbodyWaterTankStats(underbodyWaterTank).usableLiters,
      defaultDiameterMm: 20,
      isSource: true,
      ports: [
        { id: 'in_fill', label: 'Bocal Abast.', fluidType: 'cold' as const, side: 'top' as const, direction: 'in' as const, connectionSpec: 'Ø38mm' },
        { id: 'out_supply', label: 'Saída Bomba', fluidType: 'cold' as const, side: 'right' as const, direction: 'out' as const, connectionSpec: '1/2"' },
        { id: 'out_vent', label: 'Respiro', fluidType: 'vent' as const, side: 'top' as const, direction: 'out' as const, connectionSpec: '10mm' },
        { id: 'out_drain', label: 'Dreno Fundo', fluidType: 'cold' as const, side: 'bottom' as const, direction: 'out' as const, connectionSpec: '1/2"' }
      ]
    }] : []),
    {
      catalogId: 'sys_internal_clean_tank',
      label: 'Reservatório Água Limpa Interno',
      subtitle: 'Tanque / Bombona 50L–80L c/ Ladrão',
      category: 'system_fixed',
      kind: 'tank',
      icon: '🛢️',
      flowLpm: 0,
      pressurePsi: 0,
      capacityLiters: 60,
      defaultDiameterMm: 12,
      isSource: true,
      ports: [
        { id: 'in_fill', label: 'Abastecimento', fluidType: 'cold', side: 'left', direction: 'in', connectionSpec: '1/2"' },
        { id: 'out_vent', label: 'Ladrão / Suspiro', fluidType: 'vent', side: 'top', direction: 'out', connectionSpec: '10mm' },
        { id: 'out_pump', label: 'Sucção Bomba', fluidType: 'cold', side: 'right', direction: 'out', connectionSpec: '1/2"' }
      ]
    },
    {
      catalogId: 'sys_water_jug',
      label: waterJugLabel,
      subtitle: waterJugSubtitle,
      category: 'system_fixed',
      kind: 'tank',
      icon: '🫙',
      flowLpm: 0,
      pressurePsi: 0,
      capacityLiters: waterJugCapacityL,
      defaultDiameterMm: 8,
      isSource: true,
      ports: [
        { id: 'out_jug_pump', label: 'Boca Ø50mm (Bomba)', fluidType: 'cold', side: 'top', direction: 'out', connectionSpec: 'Boca 50mm' },
        { id: 'out_suction', label: 'Sucção / Mangueira', fluidType: 'cold', side: 'right', direction: 'out', connectionSpec: '5/16" (8mm)' },
        { id: 'in_refill', label: 'Reabastecimento', fluidType: 'cold', side: 'left', direction: 'in', connectionSpec: 'Boca 50mm' }
      ]
    },
    {
      catalogId: 'sys_gray_tank',
      label: 'Caixa de Água Cinza (Esgoto)',
      subtitle: 'Reservatório Coletor 40L Sob Assoalho',
      category: 'system_fixed',
      kind: 'tank',
      icon: '🪣',
      flowLpm: 0,
      pressurePsi: 0,
      capacityLiters: 40,
      defaultDiameterMm: 25,
      isDrain: true,
      ports: [
        { id: 'in_gray', label: 'Entrada Esgoto', fluidType: 'gray_drain', side: 'top', direction: 'in', connectionSpec: '1"' },
        { id: 'out_vent', label: 'Respiro Cinza', fluidType: 'vent', side: 'top', direction: 'out', connectionSpec: '10mm' },
        { id: 'out_dump', label: 'Registro Descarte', fluidType: 'gray_drain', side: 'bottom', direction: 'out', connectionSpec: '1"' }
      ]
    },
    {
      catalogId: 'sys_seaflo_pump',
      label: 'Bomba Pressurizadora 12V',
      subtitle: `Seaflo Automática 11.3 L/min (${pumpWatts}W)`,
      category: 'system_fixed',
      kind: 'pump',
      icon: '⚙️',
      flowLpm: 11.3,
      pressurePsi: 45,
      capacityLiters: 0,
      defaultDiameterMm: 12,
      isSource: true,
      ports: [
        { id: 'in_suction', label: 'Sucção IN', fluidType: 'cold', side: 'left', direction: 'in', connectionSpec: '1/2"' },
        { id: 'out_press', label: 'Pressurizada OUT', fluidType: 'hot', side: 'right', direction: 'out', connectionSpec: '1/2"' },
        { id: 'ctrl_switch', label: 'Interruptor 12V', fluidType: 'control', side: 'bottom', direction: 'in' }
      ]
    },
    {
      catalogId: 'sys_water_jug_pump',
      label: 'Bomba de Garrafão (USB / 12V)',
      subtitle: `Bomba Elétrica Dispenser Boca Ø50mm · 1.8 L/min (${jugPumpWatts}W)`,
      category: 'system_fixed',
      kind: 'pump',
      icon: '🌀',
      flowLpm: 1.8,
      pressurePsi: 8,
      capacityLiters: 0,
      defaultDiameterMm: 8,
      isSource: true,
      ports: [
        { id: 'in_suction', label: 'Tubo Silicone (Garrafão)', fluidType: 'cold', side: 'bottom', direction: 'in', connectionSpec: '8mm Silicone' },
        { id: 'out_spout', label: 'Bica / Mangueira OUT', fluidType: 'cold', side: 'right', direction: 'out', connectionSpec: '5/16" (8mm)' },
        { id: 'ctrl_usb', label: 'Botão / Acionamento', fluidType: 'control', side: 'left', direction: 'in' }
      ]
    },
    {
      catalogId: 'sys_porta_potti',
      label: ppModel,
      subtitle: `Descarga ${ppFlushL}L · Detritos ${ppWasteL}L`,
      category: 'system_fixed',
      kind: 'tank',
      icon: '🚽',
      flowLpm: 0,
      pressurePsi: 0,
      capacityLiters: ppFlushL,
      defaultDiameterMm: 12,
      ports: [
        { id: 'in_fill', label: 'Reabastecer (opc)', fluidType: 'cold', side: 'left', direction: 'in' }
      ]
    }
  ];
}

export function hydraulicTemplateToNodeData(
  tpl: HydraulicCatalogTemplate,
  extra?: Partial<HydraulicNodeData>
): HydraulicNodeData {
  const systemKeyMap: Record<string, HydraulicNodeData['systemKey']> = {
    sys_water_tank_u: 'water_tank_u',
    sys_internal_clean_tank: 'internal_clean_tank',
    sys_water_jug: 'water_jug',
    sys_gray_tank: 'gray_tank',
    sys_seaflo_pump: 'seaflo_pump',
    sys_water_jug_pump: 'water_jug_pump',
    sys_porta_potti: 'porta_potti'
  };

  return {
    catalogId: tpl.catalogId,
    systemKey: systemKeyMap[tpl.catalogId],
    label: tpl.label,
    subtitle: tpl.subtitle,
    category: tpl.category,
    kind: tpl.kind,
    icon: tpl.icon,
    flowLpm: tpl.flowLpm,
    pressurePsi: tpl.pressurePsi,
    capacityLiters: tpl.capacityLiters,
    defaultDiameterMm: tpl.defaultDiameterMm,
    isSource: tpl.isSource ?? false,
    isDrain: tpl.isDrain ?? false,
    isEnabled: true,
    ports: tpl.ports.map((p) => ({ ...p })),
    ...extra
  };
}

export function buildCustomHydraulicTemplate(params: {
  name: string;
  subtitle?: string;
  icon: string;
  flowLpm: number;
  capacityLiters: number;
  diameterMm: number;
  isDrain?: boolean;
  ports?: HydraulicPort[];
}): HydraulicCatalogTemplate {
  const defaultPorts: HydraulicPort[] = params.isDrain
    ? [
        { id: 'in_drain', label: 'Entrada Esgoto', fluidType: 'gray_drain', side: 'left', direction: 'in' },
        { id: 'out_drain', label: 'Saída Esgoto', fluidType: 'gray_drain', side: 'right', direction: 'out' }
      ]
    : [
        { id: 'in_water', label: 'Entrada Água', fluidType: 'cold', side: 'left', direction: 'in' },
        { id: 'out_water', label: 'Saída Água', fluidType: 'cold', side: 'right', direction: 'out' }
      ];

  return {
    catalogId: `h_custom_${Date.now()}`,
    label: params.name.trim() || 'Componente Hidráulico',
    subtitle: params.subtitle?.trim() || `${params.flowLpm} L/min · Ø${params.diameterMm}mm`,
    category: 'custom',
    kind: 'generic',
    icon: params.icon || '💧',
    flowLpm: Math.max(0, params.flowLpm || 0),
    pressurePsi: 35,
    capacityLiters: Math.max(0, params.capacityLiters || 0),
    defaultDiameterMm: params.diameterMm || 12,
    isDrain: params.isDrain,
    ports: params.ports && params.ports.length > 0 ? params.ports : defaultPorts
  };
}
