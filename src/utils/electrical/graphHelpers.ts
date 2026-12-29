import type { Edge, Node } from '@xyflow/react';
import {
  ElectricalConnectorType,
  ElectricalEdgeData,
  ElectricalNodeData,
  ElectricalPort,
  ElectricalPortPolarity,
  INLINE_FUSE_META,
  InlineFuseType,
  POLARITY_META
} from '../../types/electricalPlanar';

export interface ElectricalConnectionValidation {
  valid: boolean;
  reason?: string;
  resolvedPolarity?: ElectricalPortPolarity;
}

/**
 * Verifica se duas polaridades de terminais elétricos podem ser conectadas.
 * - Polaridades idênticas são sempre compatíveis (+ com +, - com -, Fase com Fase, etc.).
 * - Terminais de sinal (ex.: + Sensor V do Shunt, Sinal D+ do B2B) podem se conectar ao Positivo (+ DC).
 * - Qualquer outra combinação (ex.: + com -, DC com AC, Fase com Neutro/Terra) é proibida.
 */
export function arePolaritiesCompatible(
  sourcePolarity: ElectricalPortPolarity,
  targetPolarity: ElectricalPortPolarity
): boolean {
  if (sourcePolarity === targetPolarity) return true;
  if (
    (sourcePolarity === 'pos' && targetPolarity === 'signal') ||
    (sourcePolarity === 'signal' && targetPolarity === 'pos')
  ) {
    return true;
  }
  return false;
}

/**
 * Valida uma conexão entre dois terminais de nós no diagrama elétrico 2D.
 */
export function validateElectricalConnection(
  connection: {
    source?: string | null;
    target?: string | null;
    sourceHandle?: string | null;
    targetHandle?: string | null;
  },
  nodes: Node<ElectricalNodeData>[]
): ElectricalConnectionValidation {
  if (!connection.source || !connection.target) {
    return { valid: false, reason: 'Conexão incompleta.' };
  }

  if (connection.source === connection.target) {
    return { valid: false, reason: 'Não é possível conectar um componente a ele mesmo.' };
  }

  const sNode = nodes.find((n) => n.id === connection.source);
  const tNode = nodes.find((n) => n.id === connection.target);
  if (!sNode || !tNode) {
    return { valid: false, reason: 'Componente não encontrado.' };
  }

  const sPort = getPortOnNode(sNode, connection.sourceHandle);
  const tPort = getPortOnNode(tNode, connection.targetHandle);
  if (!sPort || !tPort) {
    return { valid: false, reason: 'Terminal de conexão inválido.' };
  }

  if (!arePolaritiesCompatible(sPort.polarity, tPort.polarity)) {
    const sLabel = POLARITY_META[sPort.polarity]?.label || sPort.polarity;
    const tLabel = POLARITY_META[tPort.polarity]?.label || tPort.polarity;
    return {
      valid: false,
      reason: `Conexão incompatível: ${sLabel} não pode ser ligado em ${tLabel}.`
    };
  }

  const resolvedPolarity: ElectricalPortPolarity =
    sPort.polarity === 'signal' || tPort.polarity === 'signal'
      ? 'signal'
      : sPort.polarity;

  return { valid: true, resolvedPolarity };
}

export function getPolarityGroup(
  polarity: ElectricalPortPolarity
): 'pos' | 'neg' | 'ac_p' | 'ac_n' | 'ac_g' | 'sig' {
  if (polarity === 'pos') return 'pos';
  if (polarity === 'neg') return 'neg';
  if (polarity === 'ac_phase') return 'ac_p';
  if (polarity === 'ac_neutral') return 'ac_n';
  if (polarity === 'ac_ground') return 'ac_g';
  return 'sig';
}

export function getNodeNominalCurrent(node: Node<ElectricalNodeData>): number {
  const d = node.data;
  if (d.isEnabled === false) return 0;
  if (d.amps > 0) return +d.amps.toFixed(1);
  if (d.watts > 0 && d.voltage > 0) return +(d.watts / d.voltage).toFixed(1);
  return 0;
}

export function isSwitchNode(data?: ElectricalNodeData): boolean {
  if (!data) return false;
  return (
    data.kind === 'switch' ||
    data.catalogId === 'switch_12v' ||
    data.catalogId === 'battery_switch_dc'
  );
}

export function isBatteryDisconnectNode(data?: ElectricalNodeData): boolean {
  return data?.catalogId === 'battery_switch_dc';
}

export function isTransferSwitchNode(data?: ElectricalNodeData): boolean {
  if (!data) return false;
  return data.kind === 'transfer_switch' || data.catalogId === 'transfer_switch_ac';
}

export function isBreakerNode(data?: ElectricalNodeData): boolean {
  return data?.kind === 'breaker';
}

export function isInlineFuseNode(data?: ElectricalNodeData): boolean {
  return data?.kind === 'inline_fuse' || data?.catalogId === 'inline_fuse_dc';
}

export function suggestInlineFuseRating(
  amps: number,
  fuseType: InlineFuseType = 'midi',
  maxWireAmpacity?: number
): number {
  const ratings = INLINE_FUSE_META[fuseType]?.ratings || INLINE_FUSE_META.midi.ratings;
  const target = Math.max(0, amps) * 1.25;
  let suggested = ratings[ratings.length - 1];
  for (const r of ratings) {
    if (r >= target) {
      suggested = r;
      break;
    }
  }
  // Um fusível nunca deve ser dimensionado acima da ampacidade do cabo que protege
  // quando existe valor comercial >= corrente do circuito e <= ampacidade do cabo.
  if (maxWireAmpacity && maxWireAmpacity > 0 && suggested > maxWireAmpacity) {
    const safeForWire = ratings.filter((r) => r >= amps && r <= maxWireAmpacity);
    if (safeForWire.length > 0) {
      return safeForWire[safeForWire.length - 1];
    }
  }
  return suggested;
}

export function isPassThroughNode(node: Node<ElectricalNodeData>): boolean {
  const { kind, catalogId } = node.data;
  if (
    kind === 'busbar' ||
    kind === 'fuse_box' ||
    kind === 'breaker' ||
    kind === 'inline_fuse' ||
    kind === 'switch' ||
    kind === 'transfer_switch' ||
    kind === 'connector'
  ) {
    return true;
  }
  return (
    catalogId === 'switch_12v' ||
    catalogId === 'battery_switch_dc' ||
    catalogId === 'mc4_splitter' ||
    catalogId === 'mc4_splitter_8' ||
    catalogId?.startsWith('mc4_splitter') ||
    catalogId === 'shunt_monitor' ||
    catalogId === 'outlet_12v_usb' ||
    catalogId === 'outlet_usb'
  );
}

/**
 * Retorna o limite máximo (A) da entrada principal (+ Geral / - Barra Neg) caso o nó
 * esteja ligado diretamente a uma Caixa de Fusíveis (ex: 100A).
 */
export function getConnectedFuseBoxLimitAmps(
  nodeId: string,
  edges: Edge<ElectricalEdgeData>[],
  nodeMap: Map<string, Node<ElectricalNodeData>>
): number | undefined {
  const limits: number[] = [];
  for (const e of edges) {
    if (e.source !== nodeId && e.target !== nodeId) continue;
    const otherId = e.source === nodeId ? e.target : e.source;
    const otherHandle = e.source === nodeId ? e.targetHandle : e.sourceHandle;
    const otherNode = nodeMap.get(otherId);
    if (!otherNode || otherNode.data.kind !== 'fuse_box') continue;
    if (otherHandle?.startsWith('fuse_')) continue;
    const port = getPortOnNode(otherNode, otherHandle);
    if (port?.maxAmps && port.maxAmps > 0) {
      limits.push(port.maxAmps);
    }
  }
  return limits.length > 0 ? Math.min(...limits) : undefined;
}

/**
 * Retorna o limite máximo (A) de uma tomada AC externa/interna conectada diretamente
 * ao disjuntor (ex: Tomada Shore Power 20A), impedindo que o disjuntor exceda a tomada.
 */
export function getConnectedOutletLimitAmps(
  nodeId: string,
  edges: Edge<ElectricalEdgeData>[],
  nodeMap: Map<string, Node<ElectricalNodeData>>
): number | undefined {
  const limits: number[] = [];
  for (const e of edges) {
    if (e.source !== nodeId && e.target !== nodeId) continue;
    const otherId = e.source === nodeId ? e.target : e.source;
    const otherHandle = e.source === nodeId ? e.targetHandle : e.sourceHandle;
    const otherNode = nodeMap.get(otherId);
    if (!otherNode || !otherNode.data.catalogId?.startsWith('outlet_ac')) continue;
    const port = getPortOnNode(otherNode, otherHandle);
    const limit =
      port?.maxAmps && port.maxAmps > 0
        ? port.maxAmps
        : otherNode.data.amps > 0
          ? otherNode.data.amps
          : undefined;
    if (limit !== undefined) {
      limits.push(limit);
    }
  }
  return limits.length > 0 ? Math.min(...limits) : undefined;
}

/**
 * Calcula a corrente máxima por polo (A) que atravessa uma chave, interruptor,
 * chave comutadora ou disjuntor a partir das arestas conectadas.
 */
export function computeSwitchOrBreakerCurrent(
  node: Node<ElectricalNodeData>,
  edges: Edge<ElectricalEdgeData>[],
  getEdgeAmps: (edge: Edge<ElectricalEdgeData>) => number,
  nodeMap?: Map<string, Node<ElectricalNodeData>>
): number {
  const connected = edges.filter((e) => e.source === node.id || e.target === node.id);
  if (connected.length === 0) return 0;

  const isTransfer = isTransferSwitchNode(node.data);
  const isSwitch = isSwitchNode(node.data);

  const groups = new Map<string, Edge<ElectricalEdgeData>[]>();
  for (const e of connected) {
    const handleId = e.source === node.id ? e.sourceHandle : e.targetHandle;
    const port = getPortOnNode(node, handleId);
    // Ignora negativo auxiliar do LED indicador no interruptor 12V
    if (isSwitch && port?.id === 'led_neg') continue;
    const sNode = nodeMap?.get(e.source);
    const tNode = nodeMap?.get(e.target);
    const pol = getEdgePolarity(e, sNode, tNode);
    if (pol === 'ac_ground') continue;
    const grp = getPolarityGroup(pol);
    if (!groups.has(grp)) groups.set(grp, []);
    groups.get(grp)!.push(e);
  }

  let maxPoleAmps = 0;
  groups.forEach((grpEdges) => {
    const inEdges: Edge<ElectricalEdgeData>[] = [];
    const outEdges: Edge<ElectricalEdgeData>[] = [];
    const otherEdges: Edge<ElectricalEdgeData>[] = [];

    for (const e of grpEdges) {
      const handleId = e.source === node.id ? e.sourceHandle : e.targetHandle;
      const port = getPortOnNode(node, handleId);
      if (port?.direction === 'in' || port?.id.startsWith('bat_')) {
        inEdges.push(e);
      } else if (port?.direction === 'out' || port?.id.startsWith('load_')) {
        outEdges.push(e);
      } else {
        otherEdges.push(e);
      }
    }

    const inAmps = isTransfer
      ? Math.max(0, ...inEdges.map((e) => getEdgeAmps(e)))
      : inEdges.reduce((sum, e) => sum + getEdgeAmps(e), 0);
    const outAmps = outEdges.reduce((sum, e) => sum + getEdgeAmps(e), 0);
    const otherAmps = otherEdges.reduce((sum, e) => sum + getEdgeAmps(e), 0);

    const poleAmps = Math.max(inAmps, outAmps, otherAmps);
    if (poleAmps > maxPoleAmps) {
      maxPoleAmps = poleAmps;
    }
  });

  return +maxPoleAmps.toFixed(1);
}

/**
 * Sugere o tipo de conector/terminal elétrico ideal para a ponta do cabo conectada a um nó/porta.
 */
export function suggestConnectorForPort(
  node: Node<ElectricalNodeData> | undefined,
  port: ElectricalPort | undefined
): ElectricalConnectorType {
  if (port?.connectorType) return port.connectorType;
  if (!node) return 'ferrule';

  const { kind, catalogId, connectorType, voltage } = node.data;
  if (kind === 'connector' && connectorType) return connectorType;

  if (
    catalogId === 'sys_solar_panels' ||
    catalogId === 'mc4_splitter' ||
    catalogId === 'mc4_splitter_8' ||
    catalogId?.startsWith('mc4_splitter')
  ) {
    return 'mc4';
  }
  if (catalogId === 'sys_battery' || catalogId === 'shunt_monitor' || catalogId === 'battery_switch_dc') {
    return port?.polarity === 'signal' ? 'ring_m5' : 'ring_m8';
  }
  if (catalogId === 'inverter_2500' || catalogId === 'sys_inverter') {
    return port?.id.startsWith('dc_') ? 'ring_m8' : 'ferrule';
  }
  if (kind === 'busbar') {
    return voltage >= 110 ? 'ferrule' : 'ring_m6';
  }
  if (kind === 'fuse_box') {
    if (port?.id === 'in_pos' || port?.id === 'in_neg') return 'ring_m6';
    return 'spade';
  }
  if (catalogId === 'switch_12v' || catalogId === 'outlet_12v_usb' || catalogId === 'outlet_usb') {
    return 'faston';
  }
  if (catalogId === 'sys_alternator') {
    return port?.polarity === 'signal' ? 'faston' : 'ring_m8';
  }
  if (
    kind === 'breaker' ||
    kind === 'transfer_switch' ||
    catalogId === 'sys_mppt' ||
    catalogId === 'sys_b2b' ||
    catalogId === 'sys_usina' ||
    catalogId === 'inline_fuse_dc' ||
    catalogId === 'outlet_12v_usb' ||
    catalogId === 'outlet_usb' ||
    catalogId === 'outlet_ac_ext' ||
    catalogId === 'dcdc_step_12_19'
  ) {
    return 'ferrule';
  }
  if (port?.polarity === 'signal') return 'faston';
  return 'ferrule';
}

export function isConverterNode(node: Node<ElectricalNodeData>): boolean {
  return (
    node.data.catalogId === 'inverter_2500' ||
    node.data.catalogId === 'sys_inverter' ||
    node.data.systemKey === 'inverter' ||
    node.data.catalogId === 'dcdc_step_12_19'
  );
}

export function getPortOnNode(
  node: Node<ElectricalNodeData> | undefined,
  handleId: string | null | undefined
): ElectricalPort | undefined {
  if (!node || !handleId) return undefined;
  return node.data.ports?.find((p) => p.id === handleId);
}

export function getEdgePolarity(
  edge: Edge<ElectricalEdgeData>,
  sourceNode?: Node<ElectricalNodeData>,
  targetNode?: Node<ElectricalNodeData>
): ElectricalPortPolarity {
  if (edge.data?.polarity) return edge.data.polarity;
  const sPort = getPortOnNode(sourceNode, edge.sourceHandle);
  if (sPort) return sPort.polarity;
  const tPort = getPortOnNode(targetNode, edge.targetHandle);
  if (tPort) return tPort.polarity;
  return 'pos';
}

export function getNominalVoltageBand(v: number): number {
  if (v <= 6) return 5;
  if (v >= 10 && v <= 15.5) return 12;
  if (v >= 17 && v <= 21) return 19;
  if (v >= 22 && v <= 30) return 24;
  if (v >= 32 && v <= 42) return 36;
  if (v >= 44 && v <= 60) return 48;
  if (v >= 100 && v <= 135) return 127;
  if (v >= 200 && v <= 250) return 220;
  return Math.round(v);
}

export function formatVoltageLabel(v: number): string {
  const rounded = Math.round(v * 10) / 10;
  return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)}V`;
}

export function isAcPolarity(polarity?: ElectricalPortPolarity): boolean {
  return (
    polarity === 'ac_phase' ||
    polarity === 'ac_neutral' ||
    polarity === 'ac_ground'
  );
}

/**
 * Indica se a porta AC aceita entrada/passagem bivolt (110V/127V/220V) sem incompatibilidade fixa.
 * Ex.: Fonte Usina (bivolt automático 100V-250V), Disjuntores AC, Barramentos AC, Chave Comutadora e Conectores.
 */
export function isBivoltAcPort(
  node?: Node<ElectricalNodeData>,
  port?: ElectricalPort
): boolean {
  if (!isAcPolarity(port?.polarity)) return false;
  if (port?.voltage && port.voltage > 0) return false;
  if (!node) return false;
  if (node.data.systemKey === 'usina' || node.data.catalogId === 'sys_usina') {
    return true;
  }
  if (isPassThroughNode(node)) {
    return true;
  }
  return false;
}

/**
 * Resolve a tensão nominal efetiva de um terminal (pino) de um componente.
 * Prioriza a tensão explícita configurada no pino; caso omitida, infere pelo componente/porta.
 */
export function resolvePortVoltage(
  node?: Node<ElectricalNodeData>,
  port?: ElectricalPort
): number | undefined {
  if (port?.voltage && port.voltage > 0) {
    return port.voltage;
  }
  if (port?.polarity === 'signal') {
    return undefined;
  }
  if (isBivoltAcPort(node, port)) {
    return undefined;
  }
  if (isAcPolarity(port?.polarity)) {
    return node?.data.voltage && node.data.voltage >= 100 ? node.data.voltage : 220;
  }
  if (
    node?.data.catalogId === 'inverter_2500' ||
    node?.data.catalogId === 'sys_inverter' ||
    node?.data.systemKey === 'inverter'
  ) {
    return port?.id.startsWith('dc_') ? (node.data.voltage || 12.8) : 220;
  }
  if (node?.data.catalogId === 'dcdc_step_12_19') {
    return port?.id.startsWith('in_') ? 12.8 : (node.data.voltage || 19);
  }
  if (node?.data.systemKey === 'usina' || node?.data.catalogId === 'sys_usina') {
    return 12.8;
  }
  if (node?.data.systemKey === 'mppt') {
    // Entrada PV do MPPT aceita faixa ampla de tensão solar (ex.: 18V-100V)
    return port?.id.startsWith('pv_') ? undefined : 12.8;
  }
  if (
    node?.data.catalogId === 'mc4_splitter' ||
    node?.data.catalogId === 'mc4_splitter_8' ||
    node?.data.catalogId?.startsWith('mc4_splitter') ||
    node?.data.kind === 'connector' ||
    node?.data.kind === 'busbar' ||
    isInlineFuseNode(node?.data) ||
    isSwitchNode(node?.data) ||
    (isBreakerNode(node?.data) && !isAcPolarity(port?.polarity))
  ) {
    // Conectores, barramentos, fusíveis em linha, chaves e disjuntores DC passivos conduzem a tensão do circuito conectado (12V/19V/24V/PV)
    return undefined;
  }
  if (node?.data.voltage && node.data.voltage > 0) {
    return node.data.voltage;
  }
  return undefined;
}

export interface EdgeVoltageMismatchResult {
  hasVoltageMismatch: boolean;
  voltageWarning?: string;
  sourceVoltage?: number;
  targetVoltage?: number;
}

/**
 * Verifica se há incompatibilidade de tensão entre os terminais ligados pelo cabo
 * ou entre a tensão configurada no cabo e a tensão de um dos terminais.
 */
export function detectEdgeVoltageMismatch(params: {
  polarity: ElectricalPortPolarity;
  wireVoltage: number;
  isManualVoltage?: boolean;
  sourceNode?: Node<ElectricalNodeData>;
  targetNode?: Node<ElectricalNodeData>;
  sourcePort?: ElectricalPort;
  targetPort?: ElectricalPort;
}): EdgeVoltageMismatchResult {
  const {
    polarity,
    wireVoltage,
    isManualVoltage,
    sourceNode,
    targetNode,
    sourcePort,
    targetPort
  } = params;

  if (polarity === 'signal') {
    return { hasVoltageMismatch: false };
  }

  const sV = resolvePortVoltage(sourceNode, sourcePort);
  const tV = resolvePortVoltage(targetNode, targetPort);

  const sName = sourcePort?.label
    ? `${sourceNode?.data.label || 'Origem'} (${sourcePort.label})`
    : sourceNode?.data.label || 'Origem';
  const tName = targetPort?.label
    ? `${targetNode?.data.label || 'Destino'} (${targetPort.label})`
    : targetNode?.data.label || 'Destino';

  const warnings: string[] = [];

  if (sV && tV && getNominalVoltageBand(sV) !== getNominalVoltageBand(tV)) {
    warnings.push(
      `Tensão incompatível: ${sName} (${formatVoltageLabel(sV)}) ligado em ${tName} (${formatVoltageLabel(tV)})`
    );
  }

  if (isManualVoltage && wireVoltage > 0) {
    const wireBand = getNominalVoltageBand(wireVoltage);
    if (sV && getNominalVoltageBand(sV) !== wireBand) {
      warnings.push(
        `Fio em ${formatVoltageLabel(wireVoltage)} ligado em ${sName} (${formatVoltageLabel(sV)})`
      );
    }
    if (tV && getNominalVoltageBand(tV) !== wireBand) {
      warnings.push(
        `Fio em ${formatVoltageLabel(wireVoltage)} ligado em ${tName} (${formatVoltageLabel(tV)})`
      );
    }
  }

  return {
    hasVoltageMismatch: warnings.length > 0,
    voltageWarning: warnings.length > 0 ? warnings.join(' • ') : undefined,
    sourceVoltage: sV,
    targetVoltage: tV
  };
}

export function getEdgeVoltage(
  polarity: ElectricalPortPolarity,
  sourceNode?: Node<ElectricalNodeData>,
  targetNode?: Node<ElectricalNodeData>,
  sourcePort?: ElectricalPort,
  targetPort?: ElectricalPort
): number {
  if (sourcePort?.voltage && sourcePort.voltage > 0) {
    return sourcePort.voltage;
  }
  if (targetPort?.voltage && targetPort.voltage > 0) {
    return targetPort.voltage;
  }
  if (isAcPolarity(polarity)) {
    if (sourceNode && !isPassThroughNode(sourceNode) && sourceNode.data.voltage >= 100) {
      return sourceNode.data.voltage;
    }
    if (targetNode && !isPassThroughNode(targetNode) && targetNode.data.voltage >= 100) {
      return targetNode.data.voltage;
    }
    if (
      (sourceNode?.data.systemKey === 'usina' || sourceNode?.data.catalogId === 'sys_usina') &&
      sourceNode.data.acInputVoltage
    ) {
      return sourceNode.data.acInputVoltage;
    }
    if (
      (targetNode?.data.systemKey === 'usina' || targetNode?.data.catalogId === 'sys_usina') &&
      targetNode.data.acInputVoltage
    ) {
      return targetNode.data.acInputVoltage;
    }
    return 220;
  }
  if (sourceNode?.data.systemKey === 'solar_panels') {
    return sourceNode.data.voltage || 18;
  }
  if (targetNode?.data.systemKey === 'solar_panels') {
    return targetNode.data.voltage || 18;
  }
  if (
    sourceNode?.data.catalogId === 'dcdc_step_12_19' &&
    sourcePort?.id.startsWith('out_')
  ) {
    return sourceNode.data.voltage || 19;
  }
  if (
    targetNode?.data.catalogId === 'dcdc_step_12_19' &&
    targetPort?.id.startsWith('out_')
  ) {
    return targetNode.data.voltage || 19;
  }
  if (
    sourceNode?.data.catalogId === 'dcdc_step_12_19' &&
    sourcePort?.id.startsWith('in_')
  ) {
    return 12.8;
  }
  if (
    targetNode?.data.catalogId === 'dcdc_step_12_19' &&
    targetPort?.id.startsWith('in_')
  ) {
    return 12.8;
  }
  if (
    (sourceNode?.data.catalogId === 'inverter_2500' ||
      sourceNode?.data.catalogId === 'sys_inverter' ||
      sourceNode?.data.systemKey === 'inverter') &&
    sourcePort?.id.startsWith('dc_')
  ) {
    return sourceNode.data.voltage || 12.8;
  }
  if (
    (targetNode?.data.catalogId === 'inverter_2500' ||
      targetNode?.data.catalogId === 'sys_inverter' ||
      targetNode?.data.systemKey === 'inverter') &&
    targetPort?.id.startsWith('dc_')
  ) {
    return targetNode.data.voltage || 12.8;
  }
  if (sourceNode?.data.voltage && sourceNode.data.voltage !== 12.8 && !isPassThroughNode(sourceNode)) {
    return sourceNode.data.voltage;
  }
  if (targetNode?.data.voltage && targetNode.data.voltage !== 12.8 && !isPassThroughNode(targetNode)) {
    return targetNode.data.voltage;
  }
  return sourceNode?.data.voltage || targetNode?.data.voltage || 12.8;
}
