import {
  ApplianceItem,
  AirConditionerConfig,
  B2BChargerConfig,
  EnergyStats,
  UsinaChargerConfig,
  BatteryPreset,
  MpptPreset,
  B2bPreset,
  SolarPanelPreset,
  WaterPumpPreset,
  InverterPreset,
  FridgePreset,
  StarlinkMiniConfig,
  TvMonitorConfig,
  CabinFansConfig
} from '../types';
import { TV_MONITOR_PRESETS } from '../types/tvMonitor';
import {
  ElectricalCatalogTemplate,
  ElectricalNodeData,
  ElectricalPort,
  INFRASTRUCTURE_CATALOG
} from '../types/electricalPlanar';

export function buildSolarPanelPorts(
  panelCount: number,
  mode: 'combined' | 'individual' = 'individual',
  totalWatts: number = 800,
  panelVoltage: number = 20.1,
  totalAmps: number = 37.4,
  perPanelMaxAmps?: number
): ElectricalPort[] {
  const safeCount = Math.max(1, Math.round(panelCount || 1));
  const safeVoltage = +Math.max(1, panelVoltage || 18).toFixed(1);
  if (mode === 'individual' && safeCount > 1) {
    const perPanelWatts = Math.round(totalWatts / safeCount);
    const perPanelAmps = +(totalAmps / safeCount).toFixed(1);
    const portMax = perPanelMaxAmps ?? Math.max(15, Math.ceil(perPanelAmps * 1.35));
    const ports: ElectricalPort[] = [];
    for (let i = 1; i <= safeCount; i++) {
      ports.push({
        id: `pv_pos_${i}`,
        label: `+ Placa ${i}`,
        polarity: 'pos',
        side: 'top',
        direction: 'out',
        connectorType: 'mc4',
        voltage: safeVoltage,
        watts: perPanelWatts,
        amps: perPanelAmps,
        maxAmps: portMax,
        wayIndex: i
      });
    }
    for (let i = 1; i <= safeCount; i++) {
      ports.push({
        id: `pv_neg_${i}`,
        label: `- Placa ${i}`,
        polarity: 'neg',
        side: 'top',
        direction: 'out',
        connectorType: 'mc4',
        voltage: safeVoltage,
        watts: perPanelWatts,
        amps: perPanelAmps,
        maxAmps: portMax,
        wayIndex: i
      });
    }
    return ports;
  }
  const combinedMax = Math.max(20, Math.ceil(totalAmps * 1.35));
  return [
    {
      id: 'pv_pos',
      label: '+ FV Solar',
      polarity: 'pos',
      side: 'top',
      direction: 'out',
      connectorType: 'mc4',
      voltage: safeVoltage,
      watts: Math.round(totalWatts),
      amps: +totalAmps.toFixed(1),
      maxAmps: combinedMax
    },
    {
      id: 'pv_neg',
      label: '- FV Solar',
      polarity: 'neg',
      side: 'top',
      direction: 'out',
      connectorType: 'mc4',
      voltage: safeVoltage,
      watts: Math.round(totalWatts),
      amps: +totalAmps.toFixed(1),
      maxAmps: combinedMax
    }
  ];
}

export function buildSystemFixedTemplates(
  energyStats: EnergyStats,
  b2bCharger: B2BChargerConfig,
  usinaCharger: UsinaChargerConfig,
  batteryPreset?: BatteryPreset,
  mpptPreset?: MpptPreset,
  b2bPreset?: B2bPreset,
  panelPreset?: SolarPanelPreset,
  airConditioner?: AirConditionerConfig,
  waterPumpPreset?: WaterPumpPreset,
  inverterPreset?: InverterPreset,
  fridgePreset?: FridgePreset,
  starlinkMini?: StarlinkMiniConfig,
  tvMonitor?: TvMonitorConfig,
  cabinFans?: CabinFansConfig
): ElectricalCatalogTemplate[] {
  const panelCount = Math.max(1, energyStats.panelCount || 1);

  let solarWatts: number;
  let solarVoltage: number;
  let solarVocDisplay: number;
  let solarAmps: number;
  let solarPerPanelMaxAmps: number | undefined;
  let solarSubtitle: string;

  if (panelPreset) {
    const unitVmp = panelPreset.vmp > 0 ? panelPreset.vmp : panelPreset.voc;
    const unitVoc = panelPreset.voc > 0 ? panelPreset.voc : unitVmp;
    const unitImp = panelPreset.imp > 0
      ? panelPreset.imp
      : +(panelPreset.powerWatts / Math.max(1, unitVmp)).toFixed(2);
    const unitIsc = panelPreset.isc > 0 ? panelPreset.isc : unitImp * 1.1;

    solarWatts = Math.round(panelPreset.powerWatts * panelCount);
    solarVoltage = +unitVmp.toFixed(1);
    solarVocDisplay = +unitVoc.toFixed(1);
    solarAmps = +(unitImp * panelCount).toFixed(1);
    solarPerPanelMaxAmps = Math.max(15, Math.ceil(unitIsc * 1.35));
    const modelTag = panelPreset.model || panelPreset.brand || panelPreset.name;
    solarSubtitle = `${modelTag} · ${solarWatts}W · Vmp ${solarVoltage}V · Voc ${solarVocDisplay}V`;
  } else {
    solarWatts = energyStats.nominalPowerW || 400;
    const parsedVmp = parseFloat(energyStats.vmp || '');
    const parsedVoc = parseFloat(energyStats.voc || '');
    // Fallback quando não há panelPreset explícito: evita dobrar a tensão se energyStats veio em par série
    const rawV = Number.isFinite(parsedVmp) && parsedVmp > 0
      ? parsedVmp
      : Number.isFinite(parsedVoc) && parsedVoc > 0
        ? parsedVoc
        : 18;
    solarVoltage = +rawV.toFixed(1);
    solarVocDisplay = Number.isFinite(parsedVoc) && parsedVoc > 0 ? +parsedVoc.toFixed(1) : solarVoltage;
    solarAmps = +(solarWatts / Math.max(12, solarVoltage)).toFixed(1);
    solarSubtitle = `Arranjo Teto ${solarWatts}W · Vmp ${solarVoltage}V · Voc ${solarVocDisplay}V`;
  }

  const mpptAmps = mpptPreset?.maxAmps || 60;
  const usinaAmps = usinaCharger.modelRating || 120;
  const usinaWatts = Math.round(usinaAmps * (usinaCharger.voltageOut || 14.4));
  const b2bAmps = b2bPreset?.chargingAmps || b2bCharger.chargingAmps || 30;
  const b2bWatts = b2bPreset ? Math.round(b2bPreset.chargingAmps * b2bPreset.voltageOut) : (b2bCharger.watts || 390);

  const batLabel = batteryPreset?.name || 'Bateria LiFePO4 560Ah';
  const batVoltage = batteryPreset?.voltageNominal || 12.8;
  const batAh = batteryPreset?.capacityAh || 560;
  const batBms = batteryPreset?.bmsAmps || 200;
  const batKwh = ((batAh * batVoltage) / 1000).toFixed(2);
  const batSubtitle = batteryPreset
    ? `${batteryPreset.brand} ${batVoltage}V · ${batKwh} kWh · BMS ${batBms}A`
    : 'Kingbo 12.8V · 7.168 kWh · BMS 200A';

  const mpptLabel = mpptPreset?.name || 'MPPT Kingbo 60A';
  const mpptPvMax = mpptPreset?.maxPvVoltage || 230;

  return [
    {
      catalogId: 'sys_solar_panels',
      label: `Placas Solares (${panelCount}x)`,
      subtitle: solarSubtitle,
      category: 'system_fixed',
      kind: 'generic',
      icon: '☀️',
      voltage: solarVoltage,
      watts: solarWatts,
      amps: solarAmps,
      solarOutputMode: panelCount > 1 ? 'individual' : 'combined',
      isSource: true,
      ports: buildSolarPanelPorts(
        panelCount,
        panelCount > 1 ? 'individual' : 'combined',
        solarWatts,
        solarVoltage,
        solarAmps,
        solarPerPanelMaxAmps
      )
    },
    {
      catalogId: 'sys_mppt',
      label: mpptLabel,
      subtitle: `Controlador Solar ${mpptPvMax}Vdc ➔ 12V`,
      category: 'system_fixed',
      kind: 'generic',
      icon: '⚡',
      voltage: 12.8,
      watts: Math.round(mpptAmps * 12.8),
      amps: mpptAmps,
      isSource: true,
      ports: [
        { id: 'pv_pos', label: '+ PV IN', polarity: 'pos', side: 'bottom', direction: 'in', maxAmps: Math.max(40, mpptAmps) },
        { id: 'pv_neg', label: '- PV IN', polarity: 'neg', side: 'bottom', direction: 'in', maxAmps: Math.max(40, mpptAmps) },
        { id: 'bat_pos', label: '+ BAT OUT', polarity: 'pos', side: 'top', direction: 'out', maxAmps: mpptAmps },
        { id: 'bat_neg', label: '- BAT OUT', polarity: 'neg', side: 'top', direction: 'out', maxAmps: mpptAmps }
      ]
    },
    {
      catalogId: 'sys_battery',
      label: batLabel,
      subtitle: batSubtitle,
      category: 'system_fixed',
      kind: 'generic',
      icon: '🔋',
      voltage: batVoltage,
      watts: Math.round(batAh * batVoltage),
      amps: batBms,
      isSource: true,
      ports: [
        { id: 'bat_pos', label: '+ Borne Positivo', polarity: 'pos', side: 'right', direction: 'bidirectional', maxAmps: batBms },
        { id: 'bat_neg', label: '- Borne Negativo', polarity: 'neg', side: 'right', direction: 'bidirectional', maxAmps: batBms }
      ]
    },
    {
      catalogId: 'sys_alternator',
      label: 'Alternador + Bateria Cofre',
      subtitle: 'Fiat Doblò 12V · Ignição D+',
      category: 'system_fixed',
      kind: 'generic',
      icon: '🚗',
      voltage: 14.2,
      watts: 1200,
      amps: 30,
      isSource: true,
      ports: [
        { id: 'alt_pos', label: '+ Bateria Partida', polarity: 'pos', side: 'right', direction: 'out', maxAmps: 80 },
        { id: 'alt_neg', label: '- Chassi / Terra', polarity: 'neg', side: 'right', direction: 'bidirectional', maxAmps: 80 },
        { id: 'ign_dplus', label: 'Sinal Ignição D+', polarity: 'signal', side: 'right', direction: 'out' }
      ]
    },
    {
      catalogId: 'sys_b2b',
      label: b2bPreset?.name || `Carregador DC-DC B2B ${b2bAmps}A`,
      subtitle: `Alternador ➔ LiFePO4 (${b2bWatts}W)`,
      category: 'system_fixed',
      kind: 'generic',
      icon: '🔄',
      voltage: 12.8,
      watts: b2bWatts,
      amps: b2bAmps,
      isSource: true,
      ports: [
        { id: 'in_pos', label: '+ START II', polarity: 'pos', side: 'left', direction: 'in', maxAmps: Math.max(45, b2bAmps + 15) },
        { id: 'in_neg', label: '- COM (GND)', polarity: 'neg', side: 'left', direction: 'bidirectional', maxAmps: Math.max(45, b2bAmps + 15) },
        { id: 'out_pos', label: '+ BOARD I', polarity: 'pos', side: 'right', direction: 'out', maxAmps: Math.max(45, b2bAmps + 15) },
        { id: 'out_neg', label: '- COM (Casa)', polarity: 'neg', side: 'right', direction: 'out', maxAmps: Math.max(45, b2bAmps + 15) },
        { id: 'temp_1', label: 'T', polarity: 'signal', side: 'bottom', direction: 'in' },
        { id: 'temp_2', label: 'T', polarity: 'signal', side: 'bottom', direction: 'in' },
        { id: 'ss_neg', label: 'Ss-', polarity: 'neg', side: 'bottom', direction: 'in' },
        { id: 'ss_pos', label: 'Ss+', polarity: 'pos', side: 'bottom', direction: 'in' },
        { id: 'tr_ok', label: 'TR', polarity: 'signal', side: 'bottom', direction: 'out' },
        { id: 'in_dplus', label: 'D+', polarity: 'signal', side: 'bottom', direction: 'in' }
      ]
    },
    {
      catalogId: 'sys_usina',
      label: `Fonte Usina ${usinaAmps}A`,
      subtitle: `Smart Connect Bivolt (${usinaWatts}W)`,
      category: 'system_fixed',
      kind: 'generic',
      icon: '🔌',
      voltage: 12.8,
      watts: usinaWatts,
      amps: usinaAmps,
      isSource: true,
      ports: [
        { id: 'ac_phase', label: 'AC Fase', polarity: 'ac_phase', side: 'top', direction: 'in', maxAmps: 20 },
        { id: 'ac_neutral', label: 'AC Neutro', polarity: 'ac_neutral', side: 'top', direction: 'in', maxAmps: 20 },
        { id: 'ac_ground', label: 'Terra (PE)', polarity: 'ac_ground', side: 'top', direction: 'in', maxAmps: 20 },
        { id: 'dc_pos', label: '+ DC OUT', polarity: 'pos', side: 'right', direction: 'out', maxAmps: usinaAmps + 30 },
        { id: 'dc_neg', label: '- DC OUT', polarity: 'neg', side: 'right', direction: 'out', maxAmps: usinaAmps + 30 }
      ]
    },
    ...(airConditioner?.enabled !== false
      ? [
        {
          catalogId: 'sys_air_conditioner',
          label: `Ar Condicionado ${airConditioner?.btu || 12000} BTU 12V`,
          subtitle: `${airConditioner?.brand || 'Aspligo'} Split · ${airConditioner?.powerWatts || 800}W · ${airConditioner?.currentMinA || 60}–${airConditioner?.currentMaxA || 80}A · Cabo ${airConditioner?.wireGaugeMm2 || 12}mm²`,
          category: 'system_fixed' as const,
          kind: 'generic' as const,
          icon: '❄️',
          voltage: airConditioner?.voltage || 12.8,
          watts: airConditioner?.powerWatts || 800,
          amps: +((airConditioner?.powerWatts || 800) / (airConditioner?.voltage || 12.8)).toFixed(1),
          isSource: false,
          ports: [
            {
              id: 'ac12_pos',
              label: '+ 12V DC (12mm²)',
              polarity: 'pos' as const,
              side: 'left' as const,
              direction: 'in' as const,
              connectorType: 'ring_m8' as const,
              maxAmps: airConditioner?.currentMaxA || 80
            },
            {
              id: 'ac12_neg',
              label: '- GND DC (12mm²)',
              polarity: 'neg' as const,
              side: 'left' as const,
              direction: 'in' as const,
              connectorType: 'ring_m8' as const,
              maxAmps: airConditioner?.currentMaxA || 80
            }
          ]
        }
      ]
      : []),
    ...(starlinkMini?.enabled
      ? [
          {
            catalogId: 'sys_starlink_mini',
            label: 'Starlink Mini (DC 12V)',
            subtitle: `Internet Satélite · ${starlinkMini.powerWatts || 25}W (Pico ${starlinkMini.maxPowerWatts || 40}W) · ${starlinkMini.dailyHours ?? 6}h/dia`,
            category: 'system_fixed' as const,
            kind: 'generic' as const,
            icon: '📡',
            voltage: starlinkMini.voltage || 12.8,
            watts: starlinkMini.powerWatts || 25,
            amps: +((starlinkMini.powerWatts || 25) / (starlinkMini.voltage || 12.8)).toFixed(1),
            isSource: false,
            ports: [
              { id: 'in_pos', label: '+ 12V DC', polarity: 'pos' as const, side: 'left' as const, direction: 'in' as const, connectorType: 'spade' as const, maxAmps: 10 },
              { id: 'in_neg', label: '- GND DC', polarity: 'neg' as const, side: 'left' as const, direction: 'in' as const, connectorType: 'spade' as const, maxAmps: 10 }
            ]
          }
        ]
      : []),
    ...(tvMonitor?.enabled
      ? [
          (() => {
            const tvPreset = TV_MONITOR_PRESETS.find((p) => p.id === tvMonitor.modelId) || TV_MONITOR_PRESETS[0];
            const tvWatts = tvMonitor.powerWatts || tvPreset.powerWatts;
            const tvVolts = tvPreset.voltage || tvMonitor.voltage || 19;
            return {
              catalogId: 'sys_tv_monitor',
              label: `${tvPreset.brand} ${tvPreset.model} (${tvPreset.inches}")`,
              subtitle: `TV / Monitor VESA · ${tvWatts}W · ${tvMonitor.dailyHours ?? 3}h/dia`,
              category: 'system_fixed' as const,
              kind: 'generic' as const,
              icon: '🖥️',
              voltage: tvVolts,
              watts: tvWatts,
              amps: +(tvWatts / tvVolts).toFixed(1),
              isSource: false,
              ports: [
                { id: 'in_pos', label: `+ ${tvVolts}V DC`, polarity: 'pos' as const, side: 'left' as const, direction: 'in' as const, connectorType: 'spade' as const, maxAmps: 10 },
                { id: 'in_neg', label: '- GND DC', polarity: 'neg' as const, side: 'left' as const, direction: 'in' as const, connectorType: 'spade' as const, maxAmps: 10 }
              ]
            };
          })()
        ]
      : []),
    ...(cabinFans?.enabled
      ? Array.from({ length: Math.max(1, cabinFans.quantity || 2) }, (_, idx) => {
          const fanNum = idx + 1;
          const fanWatts = cabinFans.powerWattsEach || 12;
          const fanVolts = cabinFans.voltage || 12.8;
          return {
            catalogId: `sys_cabin_fan_${fanNum}`,
            label: `Ventilador 12V #${fanNum} (Garra)`,
            subtitle: `Ø17 cm · ${fanWatts}W · ${cabinFans.dailyHours ?? 6}h/dia`,
            category: 'system_fixed' as const,
            kind: 'generic' as const,
            icon: '🌀',
            voltage: fanVolts,
            watts: fanWatts,
            amps: +(fanWatts / fanVolts).toFixed(1),
            isSource: false,
            ports: [
              { id: 'in_pos', label: '+ 12/24V DC', polarity: 'pos' as const, side: 'left' as const, direction: 'in' as const, connectorType: 'spade' as const, maxAmps: 10 },
              { id: 'in_neg', label: '- GND DC', polarity: 'neg' as const, side: 'left' as const, direction: 'in' as const, connectorType: 'spade' as const, maxAmps: 10 }
            ]
          };
        })
      : []),
    {
      catalogId: 'sys_seaflo_pump',
      label: waterPumpPreset?.name || 'Bomba Seaflo 3.0 GPM (12V)',
      subtitle: waterPumpPreset
        ? `${waterPumpPreset.model} · ${waterPumpPreset.watts}W (${waterPumpPreset.nominalAmps}A nom / ${waterPumpPreset.maxAmps}A máx) · ${waterPumpPreset.pressurePsi} PSI`
        : 'SFDP1-030-055-42 · 45W (3.5A nom / 7.5A máx) · 55 PSI',
      category: 'system_fixed',
      kind: 'generic',
      icon: '⚙️',
      voltage: waterPumpPreset?.voltage || 12.8,
      watts: waterPumpPreset?.watts || 45,
      amps: waterPumpPreset?.nominalAmps || 3.5,
      isSource: false,
      ports: [
        { id: 'in_pos', label: '+ 12V DC', polarity: 'pos', side: 'left', direction: 'in', connectorType: 'spade', maxAmps: Math.max(10, Math.ceil((waterPumpPreset?.maxAmps || 7.5) * 1.35)) },
        { id: 'in_neg', label: '- GND DC', polarity: 'neg', side: 'left', direction: 'in', connectorType: 'spade', maxAmps: Math.max(10, Math.ceil((waterPumpPreset?.maxAmps || 7.5) * 1.35)) }
      ]
    },
    {
      catalogId: 'sys_fridge',
      label: fridgePreset?.name || 'Geladeira Resfriar 45Lt Quadrivolt',
      subtitle: fridgePreset
        ? `${fridgePreset.volumeLiters}L · ${fridgePreset.ratedWatts}W (Pico ${fridgePreset.powerMaxWatts}W) · ${fridgePreset.current12V || '4,5A'}`
        : '45L Dual Zone · 50W (Pico 65W) · 4,5A @ 12V',
      category: 'system_fixed',
      kind: 'generic',
      icon: '🧊',
      voltage: 12.8,
      watts: fridgePreset?.ratedWatts || 50,
      amps: +((fridgePreset?.ratedWatts || 50) / 12.8).toFixed(1),
      isSource: false,
      ports: [
        { id: 'in_pos', label: '+ 12/24V DC', polarity: 'pos', side: 'left', direction: 'in', connectorType: 'spade', maxAmps: 15 },
        { id: 'in_neg', label: '- GND DC', polarity: 'neg', side: 'left', direction: 'in', connectorType: 'spade', maxAmps: 15 }
      ]
    },
    {
      catalogId: 'sys_inverter',
      label: inverterPreset?.name || 'Inversor Usina Connect 2000W (Padrão)',
      subtitle: inverterPreset
        ? `${inverterPreset.model} · ${inverterPreset.continuousWatts}W (Pico ${inverterPreset.peakWatts}W) · ${inverterPreset.dcVoltage}V → ${inverterPreset.acVoltage}V · ${inverterPreset.efficiencyPct}%`
        : 'Usina Connect 2000W 12V/220V Senoidal Pura · Pico 4000W · 92%',
      category: 'system_fixed',
      kind: 'generic',
      icon: '⚡',
      voltage: inverterPreset?.dcVoltage || 12.8,
      watts: inverterPreset?.continuousWatts || 2000,
      amps: inverterPreset
        ? Math.round(inverterPreset.continuousWatts / ((inverterPreset.dcVoltage || 12.8) * ((inverterPreset.efficiencyPct || 92) / 100)))
        : 170,
      isSource: true,
      ports: [
        {
          id: 'dc_pos',
          label: '+ ENTRADA',
          polarity: 'pos',
          side: 'left',
          direction: 'in',
          connectorType: 'ring_m8',
          maxAmps: inverterPreset?.maxInputAmps || 237
        },
        {
          id: 'dc_neg',
          label: '- ENTRADA',
          polarity: 'neg',
          side: 'left',
          direction: 'in',
          connectorType: 'ring_m8',
          maxAmps: inverterPreset?.maxInputAmps || 237
        },
        {
          id: 'ac_phase',
          label: `F (Fase ${inverterPreset?.acVoltage || 220}V)`,
          polarity: 'ac_phase',
          side: 'right',
          direction: 'out',
          connectorType: 'ferrule',
          voltage: inverterPreset?.acVoltage || 220,
          maxAmps: Math.max(16, Math.ceil(inverterPreset?.peakOutputAmps || 20))
        },
        {
          id: 'ac_neutral',
          label: `F / N (Saída ${inverterPreset?.acVoltage || 220}V)`,
          polarity: 'ac_neutral',
          side: 'right',
          direction: 'out',
          connectorType: 'ferrule',
          voltage: inverterPreset?.acVoltage || 220,
          maxAmps: Math.max(16, Math.ceil(inverterPreset?.peakOutputAmps || 20))
        },
        {
          id: 'ac_ground',
          label: 'Terra (PE)',
          polarity: 'ac_ground',
          side: 'bottom',
          direction: 'bidirectional',
          connectorType: 'ferrule'
        }
      ]
    }
  ];
}

export function buildApplianceTemplate(app: ApplianceItem): ElectricalCatalogTemplate {
  const isAcLoad =
    app.name.toLowerCase().includes('inversor') ||
    app.name.toLowerCase().includes('cafeteira') ||
    app.name.toLowerCase().includes('220v') ||
    app.name.toLowerCase().includes('110v');
  const voltage = isAcLoad ? 220 : 12.8;
  const totalWatts = Math.round(app.watts * (app.qty || 1));
  const amps = +(totalWatts / voltage).toFixed(1);

  return {
    catalogId: `load_${app.id}`,
    label: app.name,
    subtitle: `${totalWatts}W · ${app.hours}h/dia${app.qty > 1 ? ` (${app.qty}x)` : ''}`,
    category: 'consumption_load',
    kind: 'generic',
    icon: getApplianceIcon(app.name),
    voltage,
    watts: totalWatts,
    amps,
    isSource: false,
    ports: isAcLoad
      ? [
        { id: 'ac_phase', label: 'Fase AC', polarity: 'ac_phase', side: 'left', direction: 'in' },
        { id: 'ac_neutral', label: 'Neutro AC', polarity: 'ac_neutral', side: 'left', direction: 'in' }
      ]
      : [
        { id: 'in_pos', label: '+ 12V', polarity: 'pos', side: 'left', direction: 'in' },
        { id: 'in_neg', label: '- 12V', polarity: 'neg', side: 'left', direction: 'in' }
      ]
  };
}

export function getApplianceIcon(name: string): string {
  const lower = name.toLowerCase();
  if (lower.includes('ar condicionado') || lower.includes('ar-condicionado') || lower.includes('btu')) return '❄️';
  if (lower.includes('geladeira') || lower.includes('fridge')) return '❄️';
  if (lower.includes('led') || lower.includes('ilumina') || lower.includes('luz')) return '💡';
  if (lower.includes('bomba') || lower.includes('água') || lower.includes('agua')) return '🚿';
  if (lower.includes('notebook') || lower.includes('laptop')) return '💻';
  if (lower.includes('monitor') || lower.includes('tv')) return '🖥️';
  if (lower.includes('starlink') || lower.includes('roteador') || lower.includes('wifi')) return '📡';
  if (lower.includes('ventilador') || lower.includes('climatizador')) return '💨';
  if (lower.includes('cafeteira')) return '☕';
  if (lower.includes('smartphone') || lower.includes('tablet') || lower.includes('usb')) return '📱';
  return '🔌';
}

export function templateToNodeData(
  tpl: ElectricalCatalogTemplate,
  extra?: Partial<ElectricalNodeData>
): ElectricalNodeData {
  const systemKeyMap: Record<string, ElectricalNodeData['systemKey']> = {
    sys_solar_panels: 'solar_panels',
    sys_mppt: 'mppt',
    sys_battery: 'battery',
    sys_alternator: 'alternator',
    sys_b2b: 'b2b',
    sys_usina: 'usina',
    sys_air_conditioner: 'air_conditioner',
    sys_fridge: 'fridge',
    sys_starlink_mini: 'starlink_mini',
    sys_tv_monitor: 'tv_monitor',
    sys_cabin_fans: 'cabin_fans',
    sys_cabin_fan_1: 'cabin_fans',
    sys_cabin_fan_2: 'cabin_fans'
  };

  return {
    catalogId: tpl.catalogId,
    systemKey: systemKeyMap[tpl.catalogId],
    label: tpl.label,
    subtitle: tpl.subtitle,
    category: tpl.category,
    kind: tpl.kind,
    icon: tpl.icon,
    voltage: tpl.voltage,
    watts: tpl.watts,
    amps: tpl.amps,
    isSource: tpl.isSource ?? false,
    isEnabled: true,
    fuseWayCount: tpl.fuseWayCount,
    busbarPolarity: tpl.busbarPolarity,
    busbarTermCount: tpl.busbarTermCount,
    breakerAmps: tpl.breakerAmps,
    inlineFuseType: tpl.inlineFuseType,
    breakerPoles: tpl.breakerPoles,
    isManualBreaker: tpl.isManualBreaker,
    switchAmps: tpl.switchAmps,
    isManualSwitchAmps: tpl.isManualSwitchAmps,
    connectorType: tpl.connectorType,
    solarOutputMode: tpl.solarOutputMode,
    ports: tpl.ports.map((p) => ({ ...p })),
    ...extra
  };
}

/**
 * Recalcula tensão, potência e corrente individuais de cada saída do nó de placas solares
 * com base nos totais do arranjo e no modo de saída (individual vs combinado).
 */
export function recomputeSolarPanelPorts(data: ElectricalNodeData): ElectricalPort[] {
  const ports = data.ports || [];
  if (ports.length === 0) return ports;

  const posCount = ports.filter((p) => p.polarity === 'pos').length;
  const negCount = ports.filter((p) => p.polarity === 'neg').length;
  const mode = data.solarOutputMode || (ports.length > 2 ? 'individual' : 'combined');
  const isSeries = data.solarPanelWiring === 'series';

  if (mode === 'individual' && (posCount > 1 || negCount > 1)) {
    return ports.map((p) => {
      const splitCount = p.polarity === 'neg' ? negCount : posCount;
      if (splitCount <= 1) return p;

      const unitV = +(
        isSeries && data.voltage > 0
          ? data.voltage / splitCount
          : data.voltage > 0
            ? data.voltage
            : p.voltage || 18
      ).toFixed(1);
      const perWatts = data.watts > 0 ? Math.round(data.watts / splitCount) : p.watts;
      const perAmps = isSeries
        ? data.amps > 0
          ? +data.amps.toFixed(1)
          : perWatts && unitV > 0
            ? +(perWatts / unitV).toFixed(1)
            : p.amps
        : data.amps > 0
          ? +(data.amps / splitCount).toFixed(1)
          : perWatts && unitV > 0
            ? +(perWatts / unitV).toFixed(1)
            : p.amps;
      const maxAmps =
        p.maxAmps && p.maxAmps > 0
          ? p.maxAmps
          : perAmps
            ? Math.max(15, Math.ceil(perAmps * 1.35))
            : undefined;

      return {
        ...p,
        voltage: unitV,
        watts: perWatts,
        amps: perAmps,
        maxAmps
      };
    });
  }

  const combinedV = +Math.max(1, data.voltage || 18).toFixed(1);
  const combinedWatts = data.watts > 0 ? Math.round(data.watts) : undefined;
  const combinedAmps =
    data.amps > 0
      ? +data.amps.toFixed(1)
      : combinedWatts && combinedV > 0
        ? +(combinedWatts / combinedV).toFixed(1)
        : undefined;

  return ports.map((p) => ({
    ...p,
    voltage: combinedV,
    watts: combinedWatts,
    amps: combinedAmps
  }));
}

export function buildCustomTemplate(params: {
  name: string;
  subtitle?: string;
  icon: string;
  voltage: number;
  watts: number;
  isAc?: boolean;
  ports?: ElectricalPort[];
}): ElectricalCatalogTemplate {
  const voltage = Math.max(1, params.voltage || 12.8);
  const watts = Math.max(0, params.watts || 0);
  const amps = +(watts / voltage).toFixed(1);

  const defaultPorts: ElectricalPort[] = params.isAc
    ? [
      { id: 'ac_phase', label: 'Fase AC', polarity: 'ac_phase', side: 'left', direction: 'in' },
      { id: 'ac_neutral', label: 'Neutro AC', polarity: 'ac_neutral', side: 'left', direction: 'in' }
    ]
    : [
      { id: 'in_pos', label: '+ Positivo', polarity: 'pos', side: 'left', direction: 'in' },
      { id: 'in_neg', label: '- Negativo', polarity: 'neg', side: 'left', direction: 'in' }
    ];

  return {
    catalogId: `custom_${Date.now()}`,
    label: params.name.trim() || 'Componente Customizado',
    subtitle: params.subtitle?.trim() || `${watts}W @ ${voltage}V`,
    category: 'custom',
    kind: 'generic',
    icon: params.icon || '🧩',
    voltage,
    watts,
    amps,
    isSource: false,
    ports: params.ports && params.ports.length > 0 ? params.ports : defaultPorts
  };
}

export function buildSolarPanelDataFromPreset(
  preset: SolarPanelPreset,
  qty = 1,
  wiring: 'parallel' | 'series' = 'parallel'
): Pick<ElectricalNodeData, 'label' | 'subtitle' | 'voltage' | 'watts' | 'amps' | 'solarPanelPresetId' | 'solarPanelQty' | 'solarPanelWiring'> & {
  suggestedMaxAmps: number;
} {
  const safeQty = Math.max(1, Math.min(24, Math.round(qty || 1)));
  const isSeries = safeQty > 1 && wiring === 'series';

  const vmp = +(preset.vmp * (isSeries ? safeQty : 1)).toFixed(1);
  const voc = +(preset.voc * (isSeries ? safeQty : 1)).toFixed(1);
  const imp = +(preset.imp * (isSeries ? 1 : safeQty)).toFixed(1);
  const isc = +(preset.isc * (isSeries ? 1 : safeQty)).toFixed(1);
  const watts = Math.round(preset.powerWatts * safeQty);

  const label = safeQty > 1 ? `${preset.name} (${safeQty}x)` : preset.name;
  const wiringTag = safeQty > 1 ? ` · ${isSeries ? 'Série' : 'Paralelo'}` : '';
  const subtitle = `${watts}W · Vmp ${vmp}V · Voc ${voc}V · Imp ${imp}A${wiringTag}`;

  return {
    label,
    subtitle,
    voltage: vmp > 0 ? vmp : voc,
    watts,
    amps: imp,
    solarPanelPresetId: preset.id,
    solarPanelQty: safeQty,
    solarPanelWiring: wiring,
    suggestedMaxAmps: Math.max(15, Math.ceil(isc * 1.35))
  };
}

const NON_CONSUMER_CATALOG_IDS = new Set([
  'sys_solar_panels',
  'sys_mppt',
  'sys_battery',
  'sys_alternator',
  'sys_b2b',
  'sys_usina',
  'sys_inverter',
  'outlet_ac_ext',
  'inverter_2500',
  'dcdc_step_12_30',
  'starter_battery',
]);

export function isSchematicConsumerNode(data?: {
  catalogId?: string;
  isSource?: boolean;
  watts?: number;
  isEnabled?: boolean;
}): boolean {
  if (!data || data.isEnabled === false) return false;
  if (!(data.watts && data.watts > 0)) return false;
  if (data.isSource) return false;
  if (data.catalogId && NON_CONSUMER_CATALOG_IDS.has(data.catalogId)) return false;
  return true;
}

export function getDefaultHoursForCatalogId(catalogId?: string, fridgeDailyHours = 10): number {
  if (catalogId === 'sys_fridge') return fridgeDailyHours;
  if (catalogId === 'sys_seaflo_pump') return 0.75;
  if (catalogId === 'sys_air_conditioner') return 4;
  if (catalogId === 'outlet_usb') return 3.5;
  if (catalogId === 'outlet_12v_usb') return 2;
  return 2;
}

export function matchesApplianceForSchematicNode(
  applianceName: string,
  catalogId: string | undefined,
  nodeLabel: string
): boolean {
  const an = applianceName.trim().toLowerCase();
  const nl = nodeLabel.trim().toLowerCase();
  if (nl && an === nl) return true;
  if (catalogId === 'sys_fridge') return an.includes('geladeira') || an.includes('resfri') || an.includes('frigobar');
  if (catalogId === 'sys_seaflo_pump') return an.includes('bomba') || an.includes('seaflo');
  if (catalogId === 'sys_air_conditioner') return an.includes('ar condicionado') || an.includes('ar-condicionado') || an.includes('btu');
  if (catalogId === 'outlet_usb') return an.includes('usb') || an.includes('smartphone');
  if (catalogId === 'outlet_12v_usb') return an.includes('tomada 12v') || an.includes('tomadas 12v') || an.includes('painel tomada');
  if (catalogId === 'sys_starlink_mini') return an.includes('starlink');
  if (catalogId === 'sys_tv_monitor') return an.includes('24ms500') || an.includes('24g411b') || an.includes('27ms500') || an.includes('27g411b') || an.includes('ultragear') || an.includes('tv ') || an.includes('monitor lg');
  if (catalogId === 'sys_cabin_fans' || catalogId?.startsWith('sys_cabin_fan_')) return an.includes('ventilador');
  return false;
}

export { INFRASTRUCTURE_CATALOG };
