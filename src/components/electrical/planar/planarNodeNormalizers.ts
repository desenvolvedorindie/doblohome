import type { Edge, Node } from '@xyflow/react';
import {
  ElectricalEdgeData,
  ElectricalEdgeStyle,
  ElectricalNodeData,
  INFRASTRUCTURE_CATALOG,
  buildBusbarPorts
} from '../../../types/electricalPlanar';
import { recomputeSolarPanelPorts } from '../../../utils/electricalCatalog';

export const STORAGE_KEY_DIAGRAM = 'doblo_electrical_planar_v1';
export const STORAGE_KEY_CUSTOM_TPL = 'doblo_electrical_custom_templates_v1';

export interface SavedDiagramState {
  nodes: Node<ElectricalNodeData>[];
  edges: Edge<ElectricalEdgeData>[];
  edgeStyle?: ElectricalEdgeStyle;
  iconScale?: number;
}

export function normalizeBusbarNode(
  node: Node<ElectricalNodeData>,
  edges: Edge<ElectricalEdgeData>[]
): Node<ElectricalNodeData> {
  if (node.data.kind !== 'busbar') return node;

  const existingPorts = node.data.ports || [];
  const hasLegacyInOut = existingPorts.some(
    (p) => p.id.startsWith('in_') || p.id.startsWith('out_')
  );
  const hasConnections = edges.some((e) => e.source === node.id || e.target === node.id);

  if (hasLegacyInOut && !hasConnections) {
    const catalogTpl = INFRASTRUCTURE_CATALOG.find(
      (t) => t.catalogId === node.data.catalogId
    );
    const nextPorts = catalogTpl
      ? catalogTpl.ports.map((p) => ({ ...p }))
      : buildBusbarPorts(
          node.data.busbarPolarity || 'pos',
          node.data.busbarTermCount || existingPorts.length || 8
        );
    return {
      ...node,
      data: {
        ...node.data,
        busbarTermCount: catalogTpl?.busbarTermCount ?? node.data.busbarTermCount,
        ports: nextPorts
      }
    };
  }

  return {
    ...node,
    data: {
      ...node.data,
      ports: existingPorts.map((p) => ({
        ...p,
        label: hasLegacyInOut ? p.label.replace(/\s+(IN|OUT)$/i, '') : p.label,
        side: 'left',
        direction: 'bidirectional'
      }))
    }
  };
}

export function normalizeUsinaNode(
  node: Node<ElectricalNodeData>
): Node<ElectricalNodeData> {
  if (node.data.catalogId === 'outlet_ac_ext') {
    if (node.data.label === 'Tomada Externa / Interna AC') {
      return {
        ...node,
        data: {
          ...node.data,
          label: 'Tomada Externa'
        }
      };
    }
    return node;
  }

  if (node.data.catalogId !== 'sys_usina' && node.data.systemKey !== 'usina') {
    return node;
  }
  let ports = node.data.ports || [];
  let changed = false;

  // Garante que o pino de Terra AC existe na entrada (lado top)
  if (!ports.some((p) => p.id === 'ac_ground')) {
    ports = [
      ...ports,
      { id: 'ac_ground', label: 'Terra (PE)', polarity: 'ac_ground', side: 'top', direction: 'in', maxAmps: 20 }
    ];
    changed = true;
  }

  // Garante que saídas DC estejam no lado direito
  if (ports.some((p) => (p.id === 'dc_pos' || p.id === 'dc_neg') && p.side !== 'right')) {
    ports = ports.map((p) =>
      p.id === 'dc_pos' || p.id === 'dc_neg' ? { ...p, side: 'right' } : p
    );
    changed = true;
  }

  if (!changed) return node;

  return {
    ...node,
    data: {
      ...node.data,
      ports
    }
  };
}

/**
 * Normaliza nós legados de Interruptor 12V e Chave Comutadora AC salvos antes do cálculo automático de amperagem.
 */
export function normalizeSwitchNode(
  node: Node<ElectricalNodeData>
): Node<ElectricalNodeData> {
  const d = node.data;

  if (d.catalogId === 'switch_12v') {
    const needsKind = d.kind !== 'switch';
    const needsSubtitle = d.subtitle === 'Chave Gangorra c/ LED 20A';
    if (!needsKind && !needsSubtitle) return node;
    return {
      ...node,
      data: {
        ...d,
        kind: 'switch',
        subtitle: needsSubtitle ? 'Chave Gangorra c/ LED · Auto' : d.subtitle
      }
    };
  }

  if (d.catalogId === 'transfer_switch_ac' || d.kind === 'transfer_switch') {
    if (d.amps === 40 && d.watts === 0 && d.switchAmps === undefined && !d.isManualSwitchAmps) {
      return {
        ...node,
        data: {
          ...d,
          amps: 0
        }
      };
    }
  }

  if (
    d.catalogId === 'mc4_splitter' ||
    d.catalogId === 'mc4_splitter_8' ||
    d.catalogId?.startsWith('mc4_splitter')
  ) {
    if (d.voltage === 44.5) {
      return {
        ...node,
        data: {
          ...d,
          voltage: 0
        }
      };
    }
  }

  return node;
}

/**
 * Normaliza nós salvos de Placas Solares garantindo que cada saída individual carregue
 * tensão/potência/corrente por placa (e nunca o total consolidado do arranjo).
 */
export function normalizeSolarPanelNode(
  node: Node<ElectricalNodeData>
): Node<ElectricalNodeData> {
  const d = node.data;
  if (d.catalogId !== 'sys_solar_panels' && d.systemKey !== 'solar_panels') {
    return node;
  }
  const ports = d.ports || [];
  if (ports.length === 0) return node;

  const inferredMode = d.solarOutputMode || (ports.length > 2 ? 'individual' : 'combined');
  const posCount = ports.filter((p) => p.polarity === 'pos').length;
  const negCount = ports.filter((p) => p.polarity === 'neg').length;
  const recomputedPorts = recomputeSolarPanelPorts({ ...d, solarOutputMode: inferredMode });

  const needsRepair =
    d.solarOutputMode !== inferredMode ||
    ports.some((p, idx) => {
      const target = recomputedPorts[idx];
      if (!target) return false;
      const splitCount = p.polarity === 'neg' ? negCount : posCount;
      const missingMetrics = !p.amps || p.amps <= 0 || !p.watts || p.watts <= 0;
      const looksLikeTotalAmps =
        inferredMode === 'individual' &&
        splitCount > 1 &&
        d.solarPanelWiring !== 'series' &&
        d.amps > 0 &&
        p.amps !== undefined &&
        p.amps >= d.amps * 0.95;
      const looksLikeTotalWatts =
        inferredMode === 'individual' &&
        splitCount > 1 &&
        d.watts > 0 &&
        p.watts !== undefined &&
        p.watts >= d.watts * 0.95;
      return missingMetrics || looksLikeTotalAmps || looksLikeTotalWatts;
    });

  if (!needsRepair) return node;

  return {
    ...node,
    data: {
      ...d,
      solarOutputMode: inferredMode,
      ports: recomputedPorts
    }
  };
}
