import type { Edge, Node } from '@xyflow/react';
import { getBusbarPreset } from '../../data/busbarPresets';
import {
  CONNECTOR_META,
  ElectricalConnectorType,
  ElectricalEdgeData,
  ElectricalNodeData,
  ElectricalPortPolarity,
  INLINE_FUSE_META,
  POLARITY_META,
  getFuseColorSpec,
  suggestBladeFuseAmps
} from '../../types/electricalPlanar';
import {
  computeSwitchOrBreakerCurrent,
  getConnectedFuseBoxLimitAmps,
  getConnectedOutletLimitAmps,
  isBatteryDisconnectNode,
  isBreakerNode,
  isInlineFuseNode,
  isSwitchNode,
  isTransferSwitchNode,
  suggestInlineFuseRating
} from './graphHelpers';
import {
  calculateWireSpecs,
  getWireMaxAmps,
  normalizeBreakerRating,
  suggestBreakerRating,
  suggestSwitchRating,
  suggestTransferSwitchRating
} from './wireSizing';

/**
 * Sincroniza os fusíveis automáticos das Caixas de Fusíveis de acordo com os itens conectados em cada via.
 * Vias sem conexão ficam vazias (`fuseAmps = undefined`), exceto quando configuradas manualmente.
 */
export function syncFuseBoxNodePorts(
  nodes: Node<ElectricalNodeData>[],
  edges: Edge<ElectricalEdgeData>[]
): Node<ElectricalNodeData>[] {
  let anyNodeChanged = false;

  const nextNodes = nodes.map((node) => {
    if (node.data.kind !== 'fuse_box') return node;

    let portsChanged = false;
    const nextPorts = node.data.ports.map((port) => {
      if (!port.id.startsWith('fuse_')) return port;

      if (port.isManualFuse && port.fuseAmps && port.fuseAmps > 0) {
        const expectedLabel = `F${port.wayIndex} (${port.fuseAmps}A)`;
        if (port.label === expectedLabel && port.maxAmps === port.fuseAmps) {
          return port;
        }
        portsChanged = true;
        return {
          ...port,
          maxAmps: port.fuseAmps,
          label: expectedLabel
        };
      }

      const connected = edges.filter(
        (e) =>
          (e.source === node.id && e.sourceHandle === port.id) ||
          (e.target === node.id && e.targetHandle === port.id)
      );

      if (connected.length > 0) {
        const wayAmps = connected.reduce((sum, e) => sum + (e.data?.currentAmps || 0), 0);
        const autoFuse = suggestBladeFuseAmps(wayAmps);
        const expectedLabel = `F${port.wayIndex} (${autoFuse}A)`;
        if (
          port.fuseAmps === autoFuse &&
          port.maxAmps === autoFuse &&
          port.label === expectedLabel &&
          port.isManualFuse === false
        ) {
          return port;
        }
        portsChanged = true;
        return {
          ...port,
          fuseAmps: autoFuse,
          isManualFuse: false,
          maxAmps: autoFuse,
          label: expectedLabel
        };
      }

      const expectedEmptyLabel = `F${port.wayIndex}`;
      if (
        port.fuseAmps === undefined &&
        port.maxAmps === 40 &&
        port.label === expectedEmptyLabel &&
        port.isManualFuse === false
      ) {
        return port;
      }
      portsChanged = true;
      return {
        ...port,
        fuseAmps: undefined,
        isManualFuse: false,
        maxAmps: 40,
        label: expectedEmptyLabel
      };
    });

    const connectedToBox = edges.filter((e) => e.source === node.id || e.target === node.id);
    const posLoadAmps = connectedToBox
      .filter((e) => {
        const portId = e.source === node.id ? e.sourceHandle : e.targetHandle;
        return portId?.startsWith('fuse_');
      })
      .reduce((s, e) => s + (e.data?.currentAmps || 0), 0);
    const negLoadAmps = connectedToBox
      .filter((e) => {
        const portId = e.source === node.id ? e.sourceHandle : e.targetHandle;
        return portId?.startsWith('neg_');
      })
      .reduce((s, e) => s + (e.data?.currentAmps || 0), 0);
    const totalLoadAmps = +Math.max(posLoadAmps, negLoadAmps).toFixed(1);
    const totalFuseAmps = +nextPorts
      .reduce((s, p) => s + (p.id.startsWith('fuse_') ? (p.fuseAmps || 0) : 0), 0)
      .toFixed(1);
    const inPosEdge = connectedToBox.find((e) => {
      const portId = e.source === node.id ? e.sourceHandle : e.targetHandle;
      return portId === 'in_pos';
    });
    const suggestedInputGaugeMm2 =
      totalLoadAmps > 0
        ? calculateWireSpecs({
            currentAmps: totalLoadAmps,
            voltage: node.data.voltage || 12.8,
            lengthMeters: inPosEdge?.data?.lengthMeters ?? 1.5,
            polarity: 'pos'
          }).suggestedGaugeMm2
        : undefined;

    if (
      !portsChanged &&
      node.data.measuredAmps === totalLoadAmps &&
      node.data.amps === totalLoadAmps &&
      node.data.fuseTotalAmps === totalFuseAmps &&
      node.data.suggestedInputGaugeMm2 === suggestedInputGaugeMm2
    ) {
      return node;
    }
    anyNodeChanged = true;
    return {
      ...node,
      data: {
        ...node.data,
        measuredAmps: totalLoadAmps,
        amps: totalLoadAmps,
        fuseTotalAmps: totalFuseAmps,
        suggestedInputGaugeMm2,
        ports: portsChanged ? nextPorts : node.data.ports
      }
    };
  });

  return anyNodeChanged ? nextNodes : nodes;
}

/**
 * Sincroniza automaticamente a amperagem nominal e a corrente medida de
 * Interruptores 12V, Chaves Gerais DC, Chaves Comutadoras AC e Disjuntores DC/AC
 * conforme as cargas/fontes conectadas no diagrama.
 */
export function syncSwitchAndBreakerNodes(
  nodes: Node<ElectricalNodeData>[],
  edges: Edge<ElectricalEdgeData>[]
): Node<ElectricalNodeData>[] {
  const nodeMap = new Map<string, Node<ElectricalNodeData>>();
  nodes.forEach((n) => nodeMap.set(n.id, n));

  let anyNodeChanged = false;

  const nextNodes = nodes.map((node) => {
    const d = node.data;
    const isMc4Splitter =
      d.catalogId === 'mc4_splitter' ||
      d.catalogId === 'mc4_splitter_8' ||
      d.catalogId?.startsWith('mc4_splitter');
    if (isMc4Splitter) {
      const connected = edges.filter((e) => e.source === node.id || e.target === node.id);
      const connectedVoltages = connected
        .map((e) => e.data?.voltage)
        .filter((v): v is number => typeof v === 'number' && v > 0);
      const nextVoltage = connectedVoltages.length > 0 ? +connectedVoltages[0].toFixed(1) : 0;

      const outAmps = connected
        .filter(
          (e) =>
            (e.source === node.id && e.sourceHandle === 'out_main') ||
            (e.target === node.id && e.targetHandle === 'out_main')
        )
        .reduce((max, e) => Math.max(max, e.data?.currentAmps || 0), 0);
      const inSumAmps = connected
        .filter(
          (e) =>
            (e.source === node.id && e.sourceHandle !== 'out_main') ||
            (e.target === node.id && e.targetHandle !== 'out_main')
        )
        .reduce((sum, e) => sum + (e.data?.currentAmps || 0), 0);
      const nextMeasuredAmps = +Math.max(outAmps, inSumAmps).toFixed(1);
      const is8Way = d.catalogId === 'mc4_splitter_8';
      const nextAmps = !is8Way && d.amps === 35 ? 30 : d.amps;
      const needsPortFix = !is8Way && d.ports.some((p) => p.id === 'out_main' && p.maxAmps === 35);

      if (
        d.voltage === nextVoltage &&
        d.measuredAmps === nextMeasuredAmps &&
        d.amps === nextAmps &&
        !needsPortFix
      ) {
        return node;
      }
      anyNodeChanged = true;
      return {
        ...node,
        data: {
          ...d,
          voltage: nextVoltage,
          measuredAmps: nextMeasuredAmps,
          amps: nextAmps,
          ports: needsPortFix
            ? d.ports.map((p) => (p.id === 'out_main' && p.maxAmps === 35 ? { ...p, maxAmps: 30 } : p))
            : d.ports
        }
      };
    }

    const isSwitch = isSwitchNode(d);
    const isTransfer = isTransferSwitchNode(d);
    const isBreaker = isBreakerNode(d);
    const isInlineFuse = isInlineFuseNode(d);
    if (!isSwitch && !isTransfer && !isBreaker && !isInlineFuse) return node;

    const measuredAmps = computeSwitchOrBreakerCurrent(
      node,
      edges,
      (e) => e.data?.currentAmps || 0,
      nodeMap
    );

    // Sincroniza tensão propagada no circuito DC para disjuntores/chaves/fusíveis (inclui fallback para fios de sinal como D+)
    const connectedCircuitEdges = edges.filter((e) => {
      if (e.source !== node.id && e.target !== node.id) return false;
      return e.data?.polarity !== 'ac_ground';
    });
    const connectedPowerEdges = connectedCircuitEdges.filter((e) => e.data?.polarity !== 'signal');
    const circuitVoltage =
      connectedPowerEdges.find((e) => typeof e.data?.voltage === 'number' && e.data.voltage > 0)
        ?.data?.voltage ??
      connectedCircuitEdges.find((e) => typeof e.data?.voltage === 'number' && e.data.voltage > 0)
        ?.data?.voltage;

    if (isSwitch || isTransfer) {
      const isManual = Boolean(d.isManualSwitchAmps && d.switchAmps && d.switchAmps > 0);
      const targetAmps = isManual
        ? d.switchAmps
        : measuredAmps > 0
          ? isTransfer
            ? suggestTransferSwitchRating(measuredAmps)
            : suggestSwitchRating(measuredAmps, isBatteryDisconnectNode(d))
          : undefined;

      let portsChanged = false;
      const nextPorts = d.ports.map((p) => {
        if ((isSwitch && p.id === 'led_neg') || p.polarity === 'signal' || p.polarity === 'ac_ground') {
          return p;
        }
        if (p.maxAmps === targetAmps) return p;
        portsChanged = true;
        return { ...p, maxAmps: targetAmps };
      });

      const expectedKind = isSwitch ? 'switch' : d.kind;
      const expectedSubtitle =
        isSwitch && d.catalogId === 'switch_12v' && d.subtitle === 'Chave Gangorra c/ LED 20A'
          ? 'Chave Gangorra c/ LED · Auto'
          : d.subtitle;
      if (
        !portsChanged &&
        d.measuredAmps === measuredAmps &&
        d.switchAmps === targetAmps &&
        Boolean(d.isManualSwitchAmps) === isManual &&
        d.kind === expectedKind &&
        d.subtitle === expectedSubtitle
      ) {
        return node;
      }

      anyNodeChanged = true;
      return {
        ...node,
        data: {
          ...d,
          kind: expectedKind,
          subtitle: expectedSubtitle,
          measuredAmps,
          switchAmps: targetAmps,
          isManualSwitchAmps: isManual,
          ports: portsChanged ? nextPorts : d.ports
        }
      };
    }

    if (isInlineFuse) {
      const fuseType = d.inlineFuseType || 'midi';
      const fuseMeta = INLINE_FUSE_META[fuseType] || INLINE_FUSE_META.midi;
      const isManual = Boolean(d.isManualBreaker && d.breakerAmps && d.breakerAmps > 0);
      const wireAmpacities = connectedCircuitEdges
        .filter((e) => e.data?.isManualGauge)
        .map((e) => e.data?.gaugeMm2)
        .filter((g): g is number => typeof g === 'number' && g > 0)
        .map((g) => getWireMaxAmps(g));
      const maxWireAmpacity =
        wireAmpacities.length > 0 ? Math.min(...wireAmpacities) : undefined;
      const targetAmps = isManual
        ? d.breakerAmps
        : measuredAmps > 0
          ? suggestInlineFuseRating(measuredAmps, fuseType, maxWireAmpacity)
          : undefined;
      const targetVoltage =
        circuitVoltage && circuitVoltage > 0 ? +circuitVoltage.toFixed(1) : d.voltage;
      const expectedSubtitle = `${fuseMeta.label} (${fuseType === 'blade' ? 'ATO/ATC' : fuseType === 'anl' ? 'Alta Corrente' : 'Parafusado'}) · ${isManual ? 'Manual' : 'Auto'}`;

      let portsChanged = false;
      const nextPorts = d.ports.map((p) => {
        if (p.maxAmps === targetAmps) return p;
        portsChanged = true;
        return { ...p, maxAmps: targetAmps };
      });

      if (
        !portsChanged &&
        d.measuredAmps === measuredAmps &&
        d.breakerAmps === targetAmps &&
        Boolean(d.isManualBreaker) === isManual &&
        d.voltage === targetVoltage &&
        d.subtitle === expectedSubtitle
      ) {
        return node;
      }

      anyNodeChanged = true;
      return {
        ...node,
        data: {
          ...d,
          subtitle: expectedSubtitle,
          voltage: targetVoltage,
          measuredAmps,
          breakerAmps: targetAmps,
          isManualBreaker: isManual,
          ports: portsChanged ? nextPorts : d.ports
        }
      };
    }

    // Disjuntor (DC ou AC)
    const isAc =
      d.catalogId === 'breaker_ac' ||
      d.ports.some((p) => p.polarity === 'ac_phase' || p.polarity === 'ac_neutral');
    const isManual = Boolean(d.isManualBreaker && d.breakerAmps && d.breakerAmps > 0);
    const breakerWireAmpacities = connectedCircuitEdges
      .filter((e) => e.data?.isManualGauge)
      .map((e) => e.data?.gaugeMm2)
      .filter((g): g is number => typeof g === 'number' && g > 0)
      .map((g) => getWireMaxAmps(g));
    const maxBreakerWireAmpacity =
      breakerWireAmpacities.length > 0 ? Math.min(...breakerWireAmpacities) : undefined;
    const fuseBoxLimit = getConnectedFuseBoxLimitAmps(node.id, edges, nodeMap);
    const outletLimit = isAc ? getConnectedOutletLimitAmps(node.id, edges, nodeMap) : undefined;
    const targetAmps = isManual
      ? normalizeBreakerRating(d.breakerAmps!, isAc)
      : measuredAmps > 0
        ? (() => {
            let rated = suggestBreakerRating(measuredAmps, isAc, maxBreakerWireAmpacity);
            if (fuseBoxLimit !== undefined) rated = Math.min(rated, fuseBoxLimit);
            if (outletLimit !== undefined) rated = Math.min(rated, outletLimit);
            return rated;
          })()
        : undefined;
    const targetVoltage =
      !isAc && circuitVoltage && circuitVoltage > 0
        ? +circuitVoltage.toFixed(1)
        : isAc && circuitVoltage && circuitVoltage >= 100
          ? +circuitVoltage.toFixed(1)
          : d.voltage;

    const isFuseBoxLimited = Boolean(!isManual && fuseBoxLimit !== undefined);

    let portsChanged = false;
    const nextPorts = d.ports.map((p) => {
      if (p.maxAmps === targetAmps) return p;
      portsChanged = true;
      return { ...p, maxAmps: targetAmps };
    });

    if (
      !portsChanged &&
      d.measuredAmps === measuredAmps &&
      d.breakerAmps === targetAmps &&
      Boolean(d.isManualBreaker) === isManual &&
      Boolean(d.isFuseBoxLimited) === isFuseBoxLimited &&
      d.voltage === targetVoltage
    ) {
      return node;
    }

    anyNodeChanged = true;
    return {
      ...node,
      data: {
        ...d,
        voltage: targetVoltage,
        measuredAmps,
        breakerAmps: targetAmps,
        isManualBreaker: isManual,
        isFuseBoxLimited,
        ports: portsChanged ? nextPorts : d.ports
      }
    };
  });

  return anyNodeChanged ? nextNodes : nodes;
}

/**
 * Sincroniza todos os nós de proteção e manobra do diagrama
 * (Caixas de Fusíveis, Chaves/Interruptores, Comutadoras AC e Disjuntores).
 */
export function syncElectricalProtectionNodes(
  nodes: Node<ElectricalNodeData>[],
  edges: Edge<ElectricalEdgeData>[]
): Node<ElectricalNodeData>[] {
  const afterFuses = syncFuseBoxNodePorts(nodes, edges);
  const afterSwitches = syncSwitchAndBreakerNodes(afterFuses, edges);
  return syncBusbarNodes(afterSwitches, edges);
}

/**
 * Calcula a amperagem que passa pelo barramento: o cabo tronco carrega a soma
 * (com fator de simultaneidade) dos ramais, logo a maior corrente entre os cabos
 * conectados representa a corrente total que atravessa o barramento.
 */
export function syncBusbarNodes(
  nodes: Node<ElectricalNodeData>[],
  edges: Edge<ElectricalEdgeData>[]
): Node<ElectricalNodeData>[] {
  let anyChanged = false;
  const next = nodes.map((node) => {
    if (node.data.kind !== 'busbar') return node;
    const connected = edges.filter((e) => e.source === node.id || e.target === node.id);
    const through = +connected
      .reduce((max, e) => Math.max(max, e.data?.currentAmps || 0), 0)
      .toFixed(1);
    if (node.data.measuredAmps === through) return node;
    anyChanged = true;
    return { ...node, data: { ...node.data, measuredAmps: through } };
  });
  return anyChanged ? next : nodes;
}

export interface CableBomItem {
  polarity: ElectricalPortPolarity;
  polarityLabel: string;
  color: string;
  gaugeMm2: number;
  totalMeters: number;
  wireCount: number;
}

export interface FuseBomItem {
  amps: number;
  colorName: string;
  hex: string;
  qty: number;
}

export interface EquipmentBomItem {
  key: string;
  label: string;
  icon: string;
  detail: string;
  qty: number;
}

export interface ConnectorBomItem {
  key: string;
  connectorType: ElectricalConnectorType;
  label: string;
  shortLabel: string;
  gaugeMm2?: number;
  qty: number;
}

export interface SwitchBreakerBomItem {
  key: string;
  kind: 'switch' | 'transfer_switch' | 'breaker';
  label: string;
  icon: string;
  ratedAmps?: number;
  measuredAmps: number;
  isManual: boolean;
  poles?: 1 | 2;
  voltage: number;
  isOverloaded: boolean;
  qty: number;
}

export interface ElectricalBomSummary {
  cables: CableBomItem[];
  totalCableMeters: number;
  connectors: ConnectorBomItem[];
  totalConnectors: number;
  fuses: FuseBomItem[];
  totalFuses: number;
  switchesAndBreakers: SwitchBreakerBomItem[];
  totalSwitchesAndBreakers: number;
  equipment: EquipmentBomItem[];
  overloadedEdgesCount: number;
}

/**
 * Consolida a Lista de Compras Elétrica (metragem de cabos por cor/bitola, conectores, fusíveis e componentes).
 */
export function calculateElectricalBom(
  nodes: Node<ElectricalNodeData>[],
  edges: Edge<ElectricalEdgeData>[]
): ElectricalBomSummary {
  const cableMap = new Map<string, CableBomItem>();
  const connectorMap = new Map<string, ConnectorBomItem>();
  let totalCableMeters = 0;
  let totalConnectors = 0;
  let overloadedEdgesCount = 0;

  const registerConnector = (
    connType: ElectricalConnectorType | undefined,
    gaugeMm2: number
  ) => {
    if (!connType || connType === 'none' || connType === 'bare') return;
    const meta = CONNECTOR_META[connType];
    if (!meta) return;
    const key = meta.usesGauge ? `${connType}_${gaugeMm2}` : connType;
    totalConnectors += 1;
    const existing = connectorMap.get(key);
    if (existing) {
      existing.qty += 1;
    } else {
      connectorMap.set(key, {
        key,
        connectorType: connType,
        label: meta.label,
        shortLabel: meta.shortLabel,
        gaugeMm2: meta.usesGauge ? gaugeMm2 : undefined,
        qty: 1
      });
    }
  };

  const nodeMap = new Map<string, Node<ElectricalNodeData>>();
  nodes.forEach((n) => nodeMap.set(n.id, n));

  const twinPortGroups = new Map<string, { count: number; maxGauge: number }>();

  for (const edge of edges) {
    const d = edge.data;
    if (!d) continue;
    if (d.isOverloaded) overloadedEdgesCount++;
    if (d.excludeFromBom) continue;

    const length = d.lengthMeters || 1.5;
    totalCableMeters += length;
    const key = `${d.polarity}_${d.gaugeMm2}`;
    const existing = cableMap.get(key);
    if (existing) {
      existing.totalMeters = +(existing.totalMeters + length).toFixed(2);
      existing.wireCount += 1;
    } else {
      cableMap.set(key, {
        polarity: d.polarity,
        polarityLabel: POLARITY_META[d.polarity]?.label || d.polarity,
        color: d.color || POLARITY_META[d.polarity]?.color || '#94a3b8',
        gaugeMm2: d.gaugeMm2,
        totalMeters: +length.toFixed(2),
        wireCount: 1
      });
    }

    const isMc4SplitterEndpoint = (nodeId: string) =>
      Boolean(nodeMap.get(nodeId)?.data.catalogId?.startsWith('mc4_splitter'));

    if (d.sourceConnector === 'ferrule_twin' && edge.sourceHandle) {
      const pk = `${edge.source}::${edge.sourceHandle}`;
      const prev = twinPortGroups.get(pk);
      twinPortGroups.set(pk, {
        count: (prev?.count || 0) + 1,
        maxGauge: Math.max(prev?.maxGauge || 0, d.gaugeMm2)
      });
    } else if (
      !(d.sourceConnector === 'mc4' && !d.isManualSourceConnector && isMc4SplitterEndpoint(edge.source))
    ) {
      registerConnector(d.sourceConnector, d.gaugeMm2);
    }

    if (d.targetConnector === 'ferrule_twin' && edge.targetHandle) {
      const pk = `${edge.target}::${edge.targetHandle}`;
      const prev = twinPortGroups.get(pk);
      twinPortGroups.set(pk, {
        count: (prev?.count || 0) + 1,
        maxGauge: Math.max(prev?.maxGauge || 0, d.gaugeMm2)
      });
    } else if (
      !(d.targetConnector === 'mc4' && !d.isManualTargetConnector && isMc4SplitterEndpoint(edge.target))
    ) {
      registerConnector(d.targetConnector, d.gaugeMm2);
    }
  }

  twinPortGroups.forEach(({ count, maxGauge }) => {
    const qty = Math.max(1, Math.ceil(count / 2));
    for (let i = 0; i < qty; i++) {
      registerConnector('ferrule_twin', maxGauge);
    }
  });

  // Fusíveis usados nas caixas de fusíveis
  const fuseMap = new Map<number, FuseBomItem>();
  let totalFuses = 0;

  // Chaves, interruptores, comutadoras e disjuntores
  const switchBreakerMap = new Map<string, SwitchBreakerBomItem>();
  let totalSwitchesAndBreakers = 0;

  // Equipamentos instanciados (especialmente proteção e distribuição)
  const equipMap = new Map<string, EquipmentBomItem>();

  for (const node of nodes) {
    const d = node.data;

    if (d.kind === 'fuse_box') {
      const fusePorts = d.ports.filter((p) => p.id.startsWith('fuse_'));
      for (const fp of fusePorts) {
        let amps: number | undefined;
        if (fp.isManualFuse && fp.fuseAmps && fp.fuseAmps > 0) {
          amps = fp.fuseAmps;
        } else {
          const connected = edges.filter(
            (e) =>
              (e.source === node.id && e.sourceHandle === fp.id) ||
              (e.target === node.id && e.targetHandle === fp.id)
          );
          if (connected.length > 0) {
            const wayAmps = connected.reduce((sum, e) => sum + (e.data?.currentAmps || 0), 0);
            amps = suggestBladeFuseAmps(wayAmps);
          }
        }
        if (!amps || amps <= 0) continue;
        totalFuses++;
        const existing = fuseMap.get(amps);
        if (existing) {
          existing.qty += 1;
        } else {
          const spec = getFuseColorSpec(amps);
          fuseMap.set(amps, {
            amps,
            colorName: spec.colorName,
            hex: spec.hex,
            qty: 1
          });
        }
      }
    }

    const isSwitch = isSwitchNode(d);
    const isTransfer = isTransferSwitchNode(d);
    const isBreaker = isBreakerNode(d);
    const isInlineFuse = isInlineFuseNode(d);

    let resolvedRatedAmps: number | undefined;
    if (isSwitch || isTransfer || isBreaker || isInlineFuse) {
      const measuredAmps = computeSwitchOrBreakerCurrent(
        node,
        edges,
        (e) => e.data?.currentAmps || 0,
        nodeMap
      );
      const nodeWireAmpacities = edges
        .filter((e) => (e.source === node.id || e.target === node.id) && e.data?.polarity !== 'ac_ground')
        .map((e) => e.data?.gaugeMm2)
        .filter((g): g is number => typeof g === 'number' && g > 0)
        .map((g) => getWireMaxAmps(g));
      const maxNodeWireAmpacity =
        nodeWireAmpacities.length > 0 ? Math.min(...nodeWireAmpacities) : undefined;
      let isManual = false;
      let poles: 1 | 2 | undefined;
      if (isInlineFuse) {
        const fuseType = d.inlineFuseType || 'midi';
        isManual = Boolean(d.isManualBreaker && d.breakerAmps && d.breakerAmps > 0);
        resolvedRatedAmps = isManual
          ? d.breakerAmps
          : measuredAmps > 0
            ? suggestInlineFuseRating(measuredAmps, fuseType, maxNodeWireAmpacity)
            : undefined;
      } else if (isBreaker) {
        const isAc =
          d.catalogId === 'breaker_ac' ||
          d.ports.some((p) => p.polarity === 'ac_phase' || p.polarity === 'ac_neutral');
        isManual = Boolean(d.isManualBreaker && d.breakerAmps && d.breakerAmps > 0);
        const fuseBoxLimit = getConnectedFuseBoxLimitAmps(node.id, edges, nodeMap);
        const outletLimit = isAc ? getConnectedOutletLimitAmps(node.id, edges, nodeMap) : undefined;
        resolvedRatedAmps = isManual
          ? normalizeBreakerRating(d.breakerAmps!, isAc)
          : measuredAmps > 0
            ? (() => {
                let rated = suggestBreakerRating(measuredAmps, isAc, maxNodeWireAmpacity);
                if (fuseBoxLimit !== undefined) rated = Math.min(rated, fuseBoxLimit);
                if (outletLimit !== undefined) rated = Math.min(rated, outletLimit);
                return rated;
              })()
            : undefined;
        poles = d.breakerPoles || 2;
      } else {
        isManual = Boolean(d.isManualSwitchAmps && d.switchAmps && d.switchAmps > 0);
        resolvedRatedAmps = isManual
          ? d.switchAmps
          : measuredAmps > 0
            ? isTransfer
              ? suggestTransferSwitchRating(measuredAmps)
              : suggestSwitchRating(measuredAmps, isBatteryDisconnectNode(d))
            : undefined;
      }

      const isOverloaded = Boolean(
        resolvedRatedAmps && resolvedRatedAmps > 0 && measuredAmps > resolvedRatedAmps
      );
      const sbKind: SwitchBreakerBomItem['kind'] = isBreaker
        ? 'breaker'
        : isTransfer
          ? 'transfer_switch'
          : 'switch';
      const fuseMeta = isInlineFuse ? INLINE_FUSE_META[d.inlineFuseType || 'midi'] : undefined;
      const sbLabel = isInlineFuse
        ? `Fusível ${fuseMeta?.label || 'MIDI'} + Porta-Fusível`
        : d.label;
      const sbKey = `${d.catalogId}_${sbLabel}_${resolvedRatedAmps ?? 'auto'}_${poles ?? ''}_${isManual ? 'm' : 'a'}`;
      totalSwitchesAndBreakers++;
      const existingSb = switchBreakerMap.get(sbKey);
      if (existingSb) {
        existingSb.qty += 1;
        existingSb.measuredAmps = Math.max(existingSb.measuredAmps, measuredAmps);
        existingSb.isOverloaded = existingSb.isOverloaded || isOverloaded;
      } else {
        switchBreakerMap.set(sbKey, {
          key: sbKey,
          kind: sbKind,
          label: sbLabel,
          icon: d.icon,
          ratedAmps: resolvedRatedAmps,
          measuredAmps,
          isManual,
          poles,
          voltage: d.voltage,
          isOverloaded,
          qty: 1
        });
      }
    }

    const isMc4Node =
      d.catalogId === 'mc4_splitter' ||
      d.catalogId === 'mc4_splitter_8' ||
      Boolean(d.catalogId?.startsWith('mc4_splitter'));
    const mc4Ways = isMc4Node
      ? Math.max(2, d.ports.filter((p) => p.id !== 'out_main' && p.direction !== 'out').length)
      : 0;
    const mc4IsNeg =
      isMc4Node &&
      (/negativ/i.test(d.subtitle || '') ||
        /negativ/i.test(d.label || '') ||
        d.ports.some((p) => p.polarity === 'neg'));
    const mc4PolText = mc4IsNeg ? 'Negativo -' : 'Positivo +';

    const eqLabel = isMc4Node
      ? `Conector MC4 Ramo Y (${mc4Ways} Vias · ${mc4PolText})`
      : d.label;

    const detail = isMc4Node
      ? `${mc4Ways} Vias · ${mc4PolText}`
      : d.kind === 'fuse_box'
        ? `${d.fuseWayCount || 12} Vias`
        : d.kind === 'busbar'
          ? d.busbarPresetId
            ? `${getBusbarPreset(d.busbarPresetId).shortName} · ${d.busbarTermCount || getBusbarPreset(d.busbarPresetId).defaultTermCount}T`
            : `${d.busbarTermCount || 8} Terminais`
          : isInlineFuse
            ? `${INLINE_FUSE_META[d.inlineFuseType || 'midi'].label} · ${resolvedRatedAmps ? `${resolvedRatedAmps}A` : 'Auto'}`
            : isBreaker
            ? resolvedRatedAmps
              ? `${resolvedRatedAmps}A (${d.breakerPoles || 2}P)`
              : `Auto (${d.breakerPoles || 2}P)`
            : isSwitch || isTransfer
              ? resolvedRatedAmps
                ? `${resolvedRatedAmps}A @ ${d.voltage}V`
                : `${d.voltage}V · Auto`
              : d.kind === 'connector'
                ? CONNECTOR_META[d.connectorType || 'anderson']?.shortLabel || 'Conector'
                : d.watts > 0
                  ? `${d.watts}W @ ${d.voltage}V`
                  : `${d.voltage}V`;

    const eqKey = `${d.catalogId}_${eqLabel}_${detail}`;
    const existingEq = equipMap.get(eqKey);
    if (existingEq) {
      existingEq.qty += 1;
    } else {
      equipMap.set(eqKey, {
        key: eqKey,
        label: eqLabel,
        icon: d.icon,
        detail,
        qty: 1
      });
    }
  }

  return {
    cables: Array.from(cableMap.values()).sort((a, b) => b.gaugeMm2 - a.gaugeMm2),
    totalCableMeters: +totalCableMeters.toFixed(1),
    connectors: Array.from(connectorMap.values()).sort(
      (a, b) => a.label.localeCompare(b.label) || (b.gaugeMm2 || 0) - (a.gaugeMm2 || 0)
    ),
    totalConnectors,
    fuses: Array.from(fuseMap.values()).sort((a, b) => a.amps - b.amps),
    totalFuses,
    switchesAndBreakers: Array.from(switchBreakerMap.values()).sort(
      (a, b) => (b.ratedAmps || 0) - (a.ratedAmps || 0) || a.label.localeCompare(b.label)
    ),
    totalSwitchesAndBreakers,
    equipment: Array.from(equipMap.values()),
    overloadedEdgesCount
  };
}
