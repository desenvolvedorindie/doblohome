import { DEFAULT_SOLAR_PANEL_PRESETS } from '../../src/data/solarPanelPresets';
import {
  buildSolarPanelDataFromPreset,
  buildSolarPanelPorts,
  buildSystemFixedTemplates,
  INFRASTRUCTURE_CATALOG,
  templateToNodeData
} from '../../src/utils/electricalCatalog';
import {
  recalculateDiagramEdges,
  syncElectricalProtectionNodes
} from '../../src/utils/electricalCalculations';
import type { Edge, Node } from '@xyflow/react';
import type { ElectricalEdgeData, ElectricalNodeData } from '../../src/types/electricalPlanar';

const solarborn150 = DEFAULT_SOLAR_PANEL_PRESETS.find((p) => p.id === 'solarborn-150w-slb72m9')!;

const sysTemplates = buildSystemFixedTemplates(
  {
    nominalPowerW: 450,
    effectiveWatts: 450,
    dailyKWh: 2.34,
    panelCount: 3,
    efficiencyPercent: 100,
    systemVoltage: 24,
    mpptCurrentAmps: 33.1,
    voc: '47.80',
    vmp: '40.2',
    level1Panels: 3,
    level2Panels: 0,
    stackLevels: 1
  },
  {
    enabled: true,
    isEngineRunning: false,
    engineHoursPerDay: 1,
    chargingAmps: 30,
    voltageIn: 14.2,
    voltageOut: 14.4,
    watts: 390,
    bluetoothConnected: false
  },
  {
    enabled: true,
    isConnectedAC: false,
    modelRating: 120,
    chargingAmps: 120,
    voltageOut: 14.4,
    watts: 1728,
    acVoltage: 220,
    smartConnectActive: true
  },
  undefined,
  undefined,
  undefined,
  solarborn150
);

const solarTpl = sysTemplates.find((t) => t.catalogId === 'sys_solar_panels')!;
console.log('1) solarTpl:', {
  label: solarTpl.label,
  subtitle: solarTpl.subtitle,
  voltage: solarTpl.voltage,
  watts: solarTpl.watts,
  amps: solarTpl.amps,
  solarOutputMode: solarTpl.solarOutputMode,
  ports: solarTpl.ports.map((p) => ({ id: p.id, label: p.label, v: p.voltage, w: p.watts, a: p.amps, max: p.maxAmps }))
});

const solarNodeData = templateToNodeData(solarTpl);
console.log('2) templateToNodeData.solarOutputMode:', solarNodeData.solarOutputMode);

const mpptTpl = sysTemplates.find((t) => t.catalogId === 'sys_mppt')!;
const mc4Tpl = INFRASTRUCTURE_CATALOG.find((t) => t.catalogId === 'mc4_splitter')!;
const brkTpl = INFRASTRUCTURE_CATALOG.find((t) => t.catalogId === 'breaker_box_dc')!;
const busPosTpl = INFRASTRUCTURE_CATALOG.find((t) => t.catalogId === 'busbar_pos')!;
const busNegTpl = INFRASTRUCTURE_CATALOG.find((t) => t.catalogId === 'busbar_neg')!;
const batTpl = sysTemplates.find((t) => t.catalogId === 'sys_battery')!;

const makeEdge = (
  id: string,
  source: string,
  sourceHandle: string,
  target: string,
  targetHandle: string,
  polarity: 'pos' | 'neg'
): Edge<ElectricalEdgeData> => ({
  id,
  source,
  target,
  sourceHandle,
  targetHandle,
  type: 'wire',
  data: {
    polarity,
    color: polarity === 'pos' ? '#ef4444' : '#1e293b',
    lengthMeters: 1.5,
    currentAmps: 0,
    voltage: 12.8,
    suggestedGaugeMm2: 2.5,
    gaugeMm2: 2.5,
    suggestedProtectionAmps: 5,
    voltageDropVolts: 0,
    voltageDropPercent: 0,
    isOverloaded: false
  }
});

// Case A: 3 panels -> MC4 Y (+ and -) -> Disjuntor DC -> MPPT -> Bateria
{
  const mc4PosData = templateToNodeData(mc4Tpl);
  const mc4NegData = templateToNodeData(mc4Tpl, {
    ports: mc4Tpl.ports.map((p) => ({ ...p, polarity: 'neg' as const }))
  });
  const nodes: Node<ElectricalNodeData>[] = [
    { id: 'solar', type: 'schematic', position: { x: 0, y: 0 }, data: solarNodeData },
    { id: 'mc4p', type: 'schematic', position: { x: 0, y: 100 }, data: mc4PosData },
    { id: 'mc4n', type: 'schematic', position: { x: 200, y: 100 }, data: mc4NegData },
    { id: 'brk', type: 'schematic', position: { x: 100, y: 200 }, data: templateToNodeData(brkTpl) },
    { id: 'mppt', type: 'schematic', position: { x: 100, y: 300 }, data: templateToNodeData(mpptTpl) },
    { id: 'bat', type: 'schematic', position: { x: 100, y: 400 }, data: templateToNodeData(batTpl) }
  ];
  const edges: Edge<ElectricalEdgeData>[] = [
    makeEdge('ep1', 'solar', 'pv_pos_1', 'mc4p', 'in_1', 'pos'),
    makeEdge('ep2', 'solar', 'pv_pos_2', 'mc4p', 'in_2', 'pos'),
    makeEdge('ep3', 'solar', 'pv_pos_3', 'mc4p', 'in_3', 'pos'),
    makeEdge('en1', 'solar', 'pv_neg_1', 'mc4n', 'in_1', 'neg'),
    makeEdge('en2', 'solar', 'pv_neg_2', 'mc4n', 'in_2', 'neg'),
    makeEdge('en3', 'solar', 'pv_neg_3', 'mc4n', 'in_3', 'neg'),
    makeEdge('e_mc4_brk_p', 'mc4p', 'out_main', 'brk', 'in_pos', 'pos'),
    makeEdge('e_mc4_brk_n', 'mc4n', 'out_main', 'brk', 'in_neg', 'neg'),
    makeEdge('e_brk_mppt_p', 'brk', 'out_pos', 'mppt', 'pv_pos', 'pos'),
    makeEdge('e_brk_mppt_n', 'brk', 'out_neg', 'mppt', 'pv_neg', 'neg'),
    makeEdge('e_mppt_bat_p', 'mppt', 'bat_pos', 'bat', 'bat_pos', 'pos'),
    makeEdge('e_mppt_bat_n', 'mppt', 'bat_neg', 'bat', 'bat_neg', 'neg')
  ];
  const out = recalculateDiagramEdges(nodes, edges);
  console.log('3) Case A (Solar->MC4->Brk->MPPT->Bat):', out.map((e) => [e.id, e.data?.currentAmps, e.data?.voltage]));
}

// Case B: 3 panels WITHOUT port.amps / port.watts (legacy/custom ports)
{
  const legacySolarData: ElectricalNodeData = {
    ...solarNodeData,
    ports: solarNodeData.ports.map(({ amps, watts, ...rest }) => rest)
  };
  const mc4PosData = templateToNodeData(mc4Tpl);
  const nodes: Node<ElectricalNodeData>[] = [
    { id: 'solar', type: 'schematic', position: { x: 0, y: 0 }, data: legacySolarData },
    { id: 'mc4p', type: 'schematic', position: { x: 0, y: 100 }, data: mc4PosData }
  ];
  const edges: Edge<ElectricalEdgeData>[] = [
    makeEdge('ep1', 'solar', 'pv_pos_1', 'mc4p', 'in_1', 'pos'),
    makeEdge('ep2', 'solar', 'pv_pos_2', 'mc4p', 'in_2', 'pos'),
    makeEdge('ep3', 'solar', 'pv_pos_3', 'mc4p', 'in_3', 'pos')
  ];
  const out = recalculateDiagramEdges(nodes, edges);
  console.log('4) Case B (legacy ports without amps/watts):', out.map((e) => [e.id, e.data?.currentAmps, e.data?.voltage]));
}

// Case C: 3 panels directly into Busbar(+) -> Brk -> MPPT (NO Bat yet or WITH Bat)
{
  const nodes: Node<ElectricalNodeData>[] = [
    { id: 'solar', type: 'schematic', position: { x: 0, y: 0 }, data: solarNodeData },
    { id: 'busp', type: 'schematic', position: { x: 0, y: 100 }, data: templateToNodeData(busPosTpl) },
    { id: 'brk', type: 'schematic', position: { x: 0, y: 200 }, data: templateToNodeData(brkTpl) },
    { id: 'mppt', type: 'schematic', position: { x: 0, y: 300 }, data: templateToNodeData(mpptTpl) },
    { id: 'bat', type: 'schematic', position: { x: 0, y: 400 }, data: templateToNodeData(batTpl) }
  ];
  const edges: Edge<ElectricalEdgeData>[] = [
    makeEdge('ep1', 'solar', 'pv_pos_1', 'busp', 'term_1', 'pos'),
    makeEdge('ep2', 'solar', 'pv_pos_2', 'busp', 'term_2', 'pos'),
    makeEdge('ep3', 'solar', 'pv_pos_3', 'busp', 'term_3', 'pos'),
    makeEdge('e_bus_brk', 'busp', 'term_4', 'brk', 'in_pos', 'pos'),
    makeEdge('e_brk_mppt', 'brk', 'out_pos', 'mppt', 'pv_pos', 'pos'),
    makeEdge('e_mppt_bat', 'mppt', 'bat_pos', 'bat', 'bat_pos', 'pos')
  ];
  const out = recalculateDiagramEdges(nodes, edges);
  console.log('5) Case C (Solar->Busbar->Brk->MPPT->Bat):', out.map((e) => [e.id, e.data?.currentAmps, e.data?.voltage]));
}

// Case D: Reverse connection direction (ConnectionMode.Loose dragging FROM MC4 / Disjuntor / MPPT TO Solar)
{
  const mc4PosData = templateToNodeData(mc4Tpl);
  const nodes: Node<ElectricalNodeData>[] = [
    { id: 'solar', type: 'schematic', position: { x: 0, y: 0 }, data: solarNodeData },
    { id: 'mc4p', type: 'schematic', position: { x: 0, y: 100 }, data: mc4PosData },
    { id: 'brk', type: 'schematic', position: { x: 0, y: 200 }, data: templateToNodeData(brkTpl) },
    { id: 'mppt', type: 'schematic', position: { x: 0, y: 300 }, data: templateToNodeData(mpptTpl) }
  ];
  const edges: Edge<ElectricalEdgeData>[] = [
    makeEdge('ep1', 'mc4p', 'in_1', 'solar', 'pv_pos_1', 'pos'),
    makeEdge('ep2', 'mc4p', 'in_2', 'solar', 'pv_pos_2', 'pos'),
    makeEdge('ep3', 'mc4p', 'in_3', 'solar', 'pv_pos_3', 'pos'),
    makeEdge('e_mc4_brk', 'brk', 'in_pos', 'mc4p', 'out_main', 'pos'),
    makeEdge('e_brk_mppt', 'mppt', 'pv_pos', 'brk', 'out_pos', 'pos')
  ];
  const out = recalculateDiagramEdges(nodes, edges);
  console.log('6) Case D (reverse drag):', out.map((e) => [e.id, e.data?.currentAmps, e.data?.voltage]));
}

// Case E: Placas Solares directly to 2P Disjuntor DC (all 3 + on in_pos, all 3 - on in_neg) -> MPPT
{
  const nodes: Node<ElectricalNodeData>[] = [
    { id: 'solar', type: 'schematic', position: { x: 0, y: 0 }, data: solarNodeData },
    { id: 'brk', type: 'schematic', position: { x: 0, y: 200 }, data: templateToNodeData(brkTpl) },
    { id: 'mppt', type: 'schematic', position: { x: 0, y: 300 }, data: templateToNodeData(mpptTpl) }
  ];
  const edges: Edge<ElectricalEdgeData>[] = [
    makeEdge('ep1', 'solar', 'pv_pos_1', 'brk', 'in_pos', 'pos'),
    makeEdge('ep2', 'solar', 'pv_pos_2', 'brk', 'in_pos', 'pos'),
    makeEdge('ep3', 'solar', 'pv_pos_3', 'brk', 'in_pos', 'pos'),
    makeEdge('en1', 'solar', 'pv_neg_1', 'brk', 'in_neg', 'neg'),
    makeEdge('en2', 'solar', 'pv_neg_2', 'brk', 'in_neg', 'neg'),
    makeEdge('en3', 'solar', 'pv_neg_3', 'brk', 'in_neg', 'neg'),
    makeEdge('e_brk_mppt_p', 'brk', 'out_pos', 'mppt', 'pv_pos', 'pos'),
    makeEdge('e_brk_mppt_n', 'brk', 'out_neg', 'mppt', 'pv_neg', 'neg')
  ];
  const out = recalculateDiagramEdges(nodes, edges);
  console.log('7) Case E (Solar->Brk->MPPT direct):', out.map((e) => [e.id, e.data?.currentAmps, e.data?.voltage]));
}

// Case F: 1 panel via Disjuntor 1 -> out_pos -> MPPT, AND panels 2+3 directly into SAME Disjuntor out_pos?! (unlikely, let's check normal 3 separate breakers -> MC4 -> MPPT)
{
  const mc4PosData = templateToNodeData(mc4Tpl);
  const nodes: Node<ElectricalNodeData>[] = [
    { id: 'solar', type: 'schematic', position: { x: 0, y: 0 }, data: solarNodeData },
    { id: 'brk1', type: 'schematic', position: { x: 0, y: 100 }, data: templateToNodeData(brkTpl) },
    { id: 'brk2', type: 'schematic', position: { x: 100, y: 100 }, data: templateToNodeData(brkTpl) },
    { id: 'brk3', type: 'schematic', position: { x: 200, y: 100 }, data: templateToNodeData(brkTpl) },
    { id: 'mc4p', type: 'schematic', position: { x: 100, y: 200 }, data: mc4PosData },
    { id: 'mppt', type: 'schematic', position: { x: 100, y: 300 }, data: templateToNodeData(mpptTpl) }
  ];
  const edges: Edge<ElectricalEdgeData>[] = [
    makeEdge('ep1', 'solar', 'pv_pos_1', 'brk1', 'in_pos', 'pos'),
    makeEdge('ep2', 'solar', 'pv_pos_2', 'brk2', 'in_pos', 'pos'),
    makeEdge('ep3', 'solar', 'pv_pos_3', 'brk3', 'in_pos', 'pos'),
    makeEdge('eb1', 'brk1', 'out_pos', 'mc4p', 'in_1', 'pos'),
    makeEdge('eb2', 'brk2', 'out_pos', 'mc4p', 'in_2', 'pos'),
    makeEdge('eb3', 'brk3', 'out_pos', 'mc4p', 'in_3', 'pos'),
    makeEdge('em', 'mc4p', 'out_main', 'mppt', 'pv_pos', 'pos')
  ];
  const out = recalculateDiagramEdges(nodes, edges);
  console.log('8) Case F (Solar->3 Brk->MC4->MPPT):', out.map((e) => [e.id, e.data?.currentAmps, e.data?.voltage]));
}
