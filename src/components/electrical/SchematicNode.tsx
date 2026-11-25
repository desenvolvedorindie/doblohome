import React, { useMemo } from 'react';
import { type NodeProps, type Node } from '@xyflow/react';
import { CONNECTOR_META, ElectricalNodeData } from '../../types/electricalPlanar';
import {
  CATEGORY_THEME,
  getSchematicComputedAmps,
  getSchematicNodeMinWidth
} from './schematic/schematicTheme';
import {
  SchematicBottomPorts,
  SchematicBusbarPorts,
  SchematicSidePorts,
  SchematicTopPorts
} from './schematic/SchematicPorts';
import { ConnectorIllustration } from './schematic/ConnectorIllustration';
import { useElectricalIconScale } from './planar/ElectricalIconScaleContext';
import {
  isNodeHighlightedByEdge,
  isPortHighlightedForNode,
  usePlanarEdgeHover
} from '../layout/PlanarEdgeHoverContext';

type SchematicNodeType = Node<ElectricalNodeData, 'schematic'>;

export const SchematicNode: React.FC<NodeProps<SchematicNodeType>> = ({
  id,
  data,
  selected
}) => {
  const iconScale = useElectricalIconScale();
  const { activeEdge } = usePlanarEdgeHover();
  const theme = CATEGORY_THEME[data.category] || CATEGORY_THEME.custom;
  const ports = data.ports || [];

  const isEdgeHighlighted = isNodeHighlightedByEdge(activeEdge, id);
  const edgeAccent = isEdgeHighlighted ? activeEdge?.accentColor : undefined;
  const highlightedPortIds = useMemo(() => {
    if (!isEdgeHighlighted || !activeEdge) return undefined;
    const matched = new Set<string>();
    for (const port of ports) {
      if (isPortHighlightedForNode(activeEdge, id, port.id, ports.length)) {
        matched.add(port.id);
      }
    }
    return matched.size > 0 ? matched : undefined;
  }, [isEdgeHighlighted, activeEdge, id, ports]);

  const isBusbar = data.kind === 'busbar';
  const topPorts = ports.filter((p) => p.side === 'top');
  const bottomPorts = ports.filter((p) => p.side === 'bottom');
  const leftPorts = isBusbar
    ? ports.filter((p) => p.side === 'left' || p.side === 'right')
    : ports.filter((p) => p.side === 'left');
  const rightPorts = isBusbar ? [] : ports.filter((p) => p.side === 'right');

  const computedAmps = getSchematicComputedAmps(data);
  const isDisabled = data.isEnabled === false;
  const minWidth = getSchematicNodeMinWidth(data, topPorts.length, bottomPorts.length);

  return (
    <div
      style={{
        minWidth,
        background: 'rgba(15, 23, 42, 0.95)',
        border: selected
          ? '2px solid #f8fafc'
          : edgeAccent
            ? `1.5px solid ${edgeAccent}`
            : `1.5px solid ${theme.border}`,
        borderRadius: '10px',
        boxShadow: selected
          ? `0 0 0 3px ${theme.badgeBg}, 0 10px 28px rgba(0,0,0,0.65)`
          : edgeAccent
            ? `0 0 0 2px ${edgeAccent}44, 0 0 18px ${edgeAccent}55, 0 8px 20px rgba(0, 0, 0, 0.5)`
            : '0 8px 20px rgba(0, 0, 0, 0.5)',
        color: '#f1f5f9',
        fontFamily: 'var(--font-sans)',
        opacity: isDisabled ? 0.55 : 1,
        position: 'relative',
        overflow: 'visible',
        transition: 'border-color 0.14s ease, box-shadow 0.14s ease'
      }}
    >
      {/* Handles no TOPO */}
      <SchematicTopPorts
        ports={topPorts}
        highlightedPortIds={highlightedPortIds}
        highlightColor={edgeAccent}
      />

      {/* Cabeçalho Esquemático */}
      <div
        style={{
          background: theme.headerBg,
          padding: '7px 10px',
          borderBottom: '1px solid rgba(148, 163, 184, 0.16)',
          borderTopLeftRadius: topPorts.length === 0 ? '9px' : 0,
          borderTopRightRadius: topPorts.length === 0 ? '9px' : 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: isBusbar ? 'center' : 'space-between',
          gap: '8px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '7px', minWidth: 0 }}>
          {data.kind === 'connector' && data.connectorType ? (
            <ConnectorIllustration type={data.connectorType} size={26} />
          ) : (
            <span style={{ fontSize: `${Math.round(15 * iconScale)}px`, lineHeight: 1 }}>
              {data.icon}
            </span>
          )}
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontSize: '11.5px',
                fontWeight: 800,
                color: '#f8fafc',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}
            >
              {data.label}
            </div>
            {data.subtitle && !isBusbar && (
              <div
                style={{
                  fontSize: '9.5px',
                  color: '#94a3b8',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}
              >
                {data.subtitle}
              </div>
            )}
          </div>
        </div>
        {data.kind === 'breaker' && data.breakerAmps && (
          <span
            style={{
              fontSize: '10px',
              fontWeight: 800,
              fontFamily: 'var(--font-mono)',
              background: 'rgba(239, 68, 68, 0.22)',
              border: '1px solid rgba(239, 68, 68, 0.5)',
              color: '#fca5a5',
              padding: '2px 6px',
              borderRadius: '5px',
              whiteSpace: 'nowrap'
            }}
          >
            {data.breakerAmps}A · {data.breakerPoles || 2}P
          </span>
        )}
        {data.kind === 'connector' && data.connectorType && (
          <span
            style={{
              fontSize: '9.5px',
              fontWeight: 800,
              fontFamily: 'var(--font-mono)',
              background: 'rgba(167, 139, 250, 0.2)',
              border: '1px solid rgba(167, 139, 250, 0.45)',
              color: '#ddd6fe',
              padding: '2px 6px',
              borderRadius: '5px',
              whiteSpace: 'nowrap'
            }}
          >
            {CONNECTOR_META[data.connectorType]?.shortLabel || data.connectorType}
          </span>
        )}
      </div>

      {/* Chips de Especificação Elétrica */}
      {(data.voltage > 0 || data.watts > 0 || computedAmps > 0) && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '4px',
            padding: '5px 10px',
            borderBottom:
              leftPorts.length > 0 || rightPorts.length > 0
                ? '1px solid rgba(148, 163, 184, 0.12)'
                : undefined,
            background: 'rgba(15, 23, 42, 0.6)'
          }}
        >
          {data.voltage > 0 && (
            <span
              style={{
                fontSize: '9.5px',
                fontFamily: 'var(--font-mono)',
                fontWeight: 700,
                color: '#cbd5e1',
                background: 'rgba(148, 163, 184, 0.14)',
                padding: '1px 5px',
                borderRadius: '4px'
              }}
            >
              {data.voltage}V
            </span>
          )}
          {(data.systemKey === 'usina' || data.catalogId === 'sys_usina') && (
            <span
              style={{
                fontSize: '9.5px',
                fontFamily: 'var(--font-mono)',
                fontWeight: 700,
                color: '#fed7aa',
                background: 'rgba(249, 115, 22, 0.2)',
                border: '1px solid rgba(249, 115, 22, 0.35)',
                padding: '1px 5px',
                borderRadius: '4px'
              }}
            >
              {data.acInputVoltage ? `AC ${data.acInputVoltage}V` : 'Bivolt 127/220V'}
            </span>
          )}
          {data.watts > 0 && (
            <span
              style={{
                fontSize: '9.5px',
                fontFamily: 'var(--font-mono)',
                fontWeight: 700,
                color: '#fbbf24',
                background: 'rgba(245, 158, 11, 0.15)',
                padding: '1px 5px',
                borderRadius: '4px'
              }}
            >
              {data.watts}W
            </span>
          )}
          {computedAmps > 0 && (
            <span
              style={{
                fontSize: '9.5px',
                fontFamily: 'var(--font-mono)',
                fontWeight: 700,
                color: theme.accent,
                background: theme.badgeBg,
                padding: '1px 5px',
                borderRadius: '4px'
              }}
            >
              {computedAmps}A
            </span>
          )}
          {isDisabled && (
            <span
              style={{
                fontSize: '9px',
                fontWeight: 700,
                color: '#f87171',
                background: 'rgba(239, 68, 68, 0.15)',
                padding: '1px 5px',
                borderRadius: '4px'
              }}
            >
              Desativado no Consumo
            </span>
          )}
        </div>
      )}

      {/* Terminais ESQUERDA e DIREITA */}
      {isBusbar ? (
        <>
          <SchematicBusbarPorts
            ports={leftPorts}
            highlightedPortIds={highlightedPortIds}
            highlightColor={edgeAccent}
          />
          {data.subtitle && (
            <div
              style={{
                textAlign: 'center',
                fontSize: '9.5px',
                color: '#94a3b8',
                padding: '0 10px 6px 10px',
                whiteSpace: 'nowrap'
              }}
            >
              {data.subtitle}
            </div>
          )}
        </>
      ) : (
        <SchematicSidePorts
          leftPorts={leftPorts}
          rightPorts={rightPorts}
          highlightedPortIds={highlightedPortIds}
          highlightColor={edgeAccent}
        />
      )}

      {/* Handles na BASE (Bottom) */}
      <SchematicBottomPorts
        ports={bottomPorts}
        highlightedPortIds={highlightedPortIds}
        highlightColor={edgeAccent}
      />
    </div>
  );
};
