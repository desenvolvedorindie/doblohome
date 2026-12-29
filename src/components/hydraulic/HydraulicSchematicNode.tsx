import React, { useMemo } from 'react';
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import {
  FLUID_META,
  HydraulicNodeData,
  HydraulicPort
} from '../../types/hydraulicPlanar';
import {
  isNodeHighlightedByEdge,
  isPortHighlightedForNode,
  usePlanarEdgeHover
} from '../layout/PlanarEdgeHoverContext';
import { useIsLightTheme } from '../../hooks/useAppTheme';

type HydraulicSchematicNodeType = Node<HydraulicNodeData, 'hydraulicSchematic'>;

const CATEGORY_THEME: Record<
  HydraulicNodeData['category'],
  { border: string; headerBg: string; accent: string; badgeBg: string }
> = {
  system_fixed: {
    border: 'rgba(56, 189, 248, 0.55)',
    headerBg: 'rgba(2, 132, 199, 0.2)',
    accent: '#38bdf8',
    badgeBg: 'rgba(56, 189, 248, 0.16)'
  },
  water_points: {
    border: 'rgba(34, 197, 94, 0.55)',
    headerBg: 'rgba(16, 185, 129, 0.18)',
    accent: '#34d399',
    badgeBg: 'rgba(16, 185, 129, 0.16)'
  },
  valves_fittings: {
    border: 'rgba(249, 115, 22, 0.55)',
    headerBg: 'rgba(234, 88, 12, 0.18)',
    accent: '#fb923c',
    badgeBg: 'rgba(249, 115, 22, 0.16)'
  },
  custom: {
    border: 'rgba(192, 132, 252, 0.55)',
    headerBg: 'rgba(168, 85, 247, 0.18)',
    accent: '#c084fc',
    badgeBg: 'rgba(192, 132, 252, 0.16)'
  }
};

function renderPortDotStyle(
  port: HydraulicPort,
  highlightColor?: string | null,
  isLight = false
): React.CSSProperties {
  const meta = FLUID_META[port.fluidType] || FLUID_META.cold;
  if (highlightColor) {
    return {
      width: 14,
      height: 14,
      background: highlightColor,
      border: '2.5px solid #ffffff',
      borderRadius: '50%',
      boxShadow: `0 0 0 3px ${highlightColor}88, 0 0 12px 3px ${highlightColor}`,
      zIndex: 12,
      transition: 'all 0.14s ease'
    };
  }
  return {
    width: 11,
    height: 11,
    background: meta.color,
    border: `2px solid ${meta.handleBorder}`,
    borderRadius: '50%',
    boxShadow: isLight ? '0 0 0 2px #ffffff' : '0 0 0 2px rgba(15, 23, 42, 0.9)',
    transition: 'all 0.14s ease'
  };
}

function getPortLabelStyle(
  baseColor: string,
  highlightColor?: string | null,
  fontSize = '10px',
  baseFontWeight = 600
): React.CSSProperties {
  if (highlightColor) {
    return {
      fontSize,
      fontWeight: 800,
      color: '#ffffff',
      whiteSpace: 'nowrap',
      background: `${highlightColor}40`,
      boxShadow: `0 0 0 1px ${highlightColor}, 0 0 10px ${highlightColor}80`,
      borderRadius: '4px',
      padding: '0 4px',
      textShadow: `0 0 8px ${highlightColor}`,
      transition: 'all 0.14s ease'
    };
  }
  return {
    fontSize,
    fontWeight: baseFontWeight,
    color: baseColor,
    whiteSpace: 'nowrap',
    padding: '0 4px',
    borderRadius: '4px',
    transition: 'all 0.14s ease'
  };
}

function getConnectionSpecStyle(
  highlightColor?: string | null,
  extra?: React.CSSProperties,
  isLight = false
): React.CSSProperties {
  if (highlightColor) {
    return {
      fontSize: '8px',
      fontFamily: 'var(--font-mono)',
      fontWeight: 700,
      color: '#ffffff',
      background: `${highlightColor}55`,
      border: `1px solid ${highlightColor}`,
      padding: '0 4px',
      borderRadius: '3px',
      whiteSpace: 'nowrap',
      transition: 'all 0.14s ease',
      ...extra
    };
  }
  return {
    fontSize: '8px',
    fontFamily: 'var(--font-mono)',
    color: isLight ? '#475569' : '#94a3b8',
    background: isLight ? 'rgba(148, 163, 184, 0.22)' : 'rgba(148, 163, 184, 0.12)',
    padding: '0 4px',
    borderRadius: '3px',
    whiteSpace: 'nowrap',
    transition: 'all 0.14s ease',
    ...extra
  };
}

export const HydraulicSchematicNode: React.FC<NodeProps<HydraulicSchematicNodeType>> = ({
  id,
  data,
  selected
}) => {
  const isLight = useIsLightTheme();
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

  const topPorts = ports.filter((p) => p.side === 'top');
  const bottomPorts = ports.filter((p) => p.side === 'bottom');
  const leftPorts = ports.filter((p) => p.side === 'left');
  const rightPorts = ports.filter((p) => p.side === 'right');

  const minWidth = Math.max(185, topPorts.length * 64, bottomPorts.length * 56);

  return (
    <div
      style={{
        minWidth,
        background: isLight ? '#ffffff' : 'rgba(15, 23, 42, 0.95)',
        border: selected
          ? (isLight ? '2px solid #0284c7' : '2px solid #f8fafc')
          : edgeAccent
            ? `1.5px solid ${edgeAccent}`
            : `1.5px solid ${theme.border}`,
        borderRadius: '10px',
        boxShadow: selected
          ? `0 0 0 3px ${theme.badgeBg}, 0 10px 28px ${isLight ? 'rgba(15, 23, 42, 0.16)' : 'rgba(0,0,0,0.65)'}`
          : edgeAccent
            ? `0 0 0 2px ${edgeAccent}44, 0 0 18px ${edgeAccent}55, 0 8px 20px ${isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(0, 0, 0, 0.5)'}`
            : (isLight ? '0 4px 14px rgba(15, 23, 42, 0.1)' : '0 8px 20px rgba(0, 0, 0, 0.5)'),
        color: isLight ? '#0f172a' : '#f1f5f9',
        fontFamily: 'var(--font-sans)',
        position: 'relative',
        overflow: 'visible',
        transition: 'border-color 0.14s ease, box-shadow 0.14s ease'
      }}
    >
      {/* Handles no TOPO */}
      {topPorts.length > 0 && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-around',
            alignItems: 'center',
            gap: '8px',
            padding: '5px 10px 3px 10px',
            borderBottom: '1px dashed rgba(148, 163, 184, 0.24)',
            background: isLight ? 'rgba(241, 245, 249, 0.92)' : 'rgba(2, 6, 23, 0.35)',
            borderTopLeftRadius: '9px',
            borderTopRightRadius: '9px'
          }}
        >
          {topPorts.map((port) => {
            const meta = FLUID_META[port.fluidType] || FLUID_META.cold;
            const portHighlight = highlightedPortIds?.has(port.id) ? edgeAccent : undefined;
            return (
              <div
                key={port.id}
                style={{
                  position: 'relative',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  paddingTop: '2px'
                }}
              >
                <Handle
                  id={port.id}
                  type={port.direction === 'in' ? 'target' : 'source'}
                  position={Position.Top}
                  style={{
                    ...renderPortDotStyle(port, portHighlight, isLight),
                    top: portHighlight ? -11 : -10,
                    left: '50%',
                    transform: 'translateX(-50%)'
                  }}
                />
                <span style={getPortLabelStyle(isLight ? '#1e293b' : meta.handleBorder, portHighlight, '9.5px', 700)}>
                  {port.label}
                </span>
                {port.connectionSpec && (
                  <span style={getConnectionSpecStyle(portHighlight, { marginTop: '1px' }, isLight)}>
                    {port.connectionSpec}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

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
          justifyContent: 'space-between',
          gap: '8px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '7px', minWidth: 0 }}>
          <span style={{ fontSize: '15px', lineHeight: 1 }}>{data.icon}</span>
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontSize: '11.5px',
                fontWeight: 800,
                color: isLight ? '#0f172a' : '#f8fafc',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}
            >
              {data.label}
            </div>
            {data.subtitle && (
              <div
                style={{
                  fontSize: '9.5px',
                  color: isLight ? '#475569' : '#94a3b8',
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
      </div>

      {/* Chips de Especificação Hidráulica */}
      {(data.capacityLiters > 0 || data.flowLpm > 0 || data.pressurePsi > 0 || data.defaultDiameterMm > 0) && (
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
            background: isLight ? '#f8fafc' : 'rgba(15, 23, 42, 0.6)'
          }}
        >
          {data.capacityLiters > 0 && (
            <span
              style={{
                fontSize: '9.5px',
                fontFamily: 'var(--font-mono)',
                fontWeight: 800,
                color: isLight ? '#0369a1' : '#38bdf8',
                background: 'rgba(14, 165, 233, 0.18)',
                padding: '1px 5px',
                borderRadius: '4px'
              }}
            >
              {data.capacityLiters} L
            </span>
          )}
          {data.flowLpm > 0 && (
            <span
              style={{
                fontSize: '9.5px',
                fontFamily: 'var(--font-mono)',
                fontWeight: 700,
                color: isLight ? '#047857' : '#34d399',
                background: 'rgba(16, 185, 129, 0.16)',
                padding: '1px 5px',
                borderRadius: '4px'
              }}
            >
              {data.flowLpm} L/min
            </span>
          )}
          {data.pressurePsi > 0 && (
            <span
              style={{
                fontSize: '9.5px',
                fontFamily: 'var(--font-mono)',
                fontWeight: 700,
                color: isLight ? '#b45309' : '#fbbf24',
                background: 'rgba(245, 158, 11, 0.16)',
                padding: '1px 5px',
                borderRadius: '4px'
              }}
            >
              {data.pressurePsi} PSI
            </span>
          )}
          {data.defaultDiameterMm > 0 && (
            <span
              style={{
                fontSize: '9.5px',
                fontFamily: 'var(--font-mono)',
                fontWeight: 700,
                color: isLight ? '#334155' : '#cbd5e1',
                background: 'rgba(148, 163, 184, 0.14)',
                padding: '1px 5px',
                borderRadius: '4px'
              }}
            >
              Ø{data.defaultDiameterMm}mm
            </span>
          )}
        </div>
      )}

      {/* Detalhe visual do Chiller (Trocador de Calor de Placas Brasadas) */}
      {data.kind === 'heat_exchanger' && (
        <div
          style={{
            margin: '5px 8px',
            padding: '6px 8px',
            borderRadius: '6px',
            background:
              'repeating-linear-gradient(90deg, rgba(180, 83, 9, 0.28) 0px, rgba(180, 83, 9, 0.28) 4px, rgba(148, 163, 184, 0.16) 4px, rgba(148, 163, 184, 0.16) 8px)',
            border: '1px solid rgba(217, 119, 6, 0.45)',
            display: 'flex',
            flexDirection: 'column',
            gap: '3px',
            fontSize: '9px'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
            <span style={{ color: '#fca5a5', fontWeight: 800 }}>Canal Inox: Wort In ➔ Out</span>
            <span style={{ color: '#fdba74', fontFamily: 'var(--font-mono)', fontSize: '8px' }}>Placas Brasadas</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
            <span style={{ color: '#93c5fd', fontWeight: 800 }}>Canal Latão: Water In ➔ Out</span>
            <span style={{ color: '#cbd5e1', fontFamily: 'var(--font-mono)', fontSize: '8px' }}>Contra-Fluxo</span>
          </div>
        </div>
      )}

      {/* Terminais ESQUERDA e DIREITA */}
      {(leftPorts.length > 0 || rightPorts.length > 0) && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '14px',
            padding: '6px 0'
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', flex: 1 }}>
            {leftPorts.map((port) => {
              const meta = FLUID_META[port.fluidType] || FLUID_META.cold;
              const portHighlight = highlightedPortIds?.has(port.id) ? edgeAccent : undefined;
              return (
                <div
                  key={port.id}
                  style={{
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    paddingLeft: '9px',
                    minHeight: '18px'
                  }}
                >
                  <Handle
                    id={port.id}
                    type={port.direction === 'out' ? 'source' : 'target'}
                    position={Position.Left}
                    style={{
                      ...renderPortDotStyle(port, portHighlight, isLight),
                      left: portHighlight ? -7 : -6,
                      top: '50%',
                      transform: 'translateY(-50%)'
                    }}
                  />
                  <span style={getPortLabelStyle(isLight ? '#1e293b' : meta.handleBorder, portHighlight, '10px', 600)}>
                    {port.label}
                  </span>
                  {port.connectionSpec && (
                    <span style={getConnectionSpecStyle(portHighlight, { fontSize: '8.5px', padding: '1px 4px' }, isLight)}>
                      {port.connectionSpec}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-end',
              gap: '5px',
              flex: 1
            }}
          >
            {rightPorts.map((port) => {
              const meta = FLUID_META[port.fluidType] || FLUID_META.cold;
              const portHighlight = highlightedPortIds?.has(port.id) ? edgeAccent : undefined;
              return (
                <div
                  key={port.id}
                  style={{
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'flex-end',
                    gap: '5px',
                    paddingRight: '9px',
                    minHeight: '18px',
                    width: '100%'
                  }}
                >
                  {port.connectionSpec && (
                    <span style={getConnectionSpecStyle(portHighlight, { fontSize: '8.5px', padding: '1px 4px' }, isLight)}>
                      {port.connectionSpec}
                    </span>
                  )}
                  <span style={getPortLabelStyle(isLight ? '#1e293b' : meta.handleBorder, portHighlight, '10px', 600)}>
                    {port.label}
                  </span>
                  <Handle
                    id={port.id}
                    type={port.direction === 'in' ? 'target' : 'source'}
                    position={Position.Right}
                    style={{
                      ...renderPortDotStyle(port, portHighlight, isLight),
                      right: portHighlight ? -7 : -6,
                      top: '50%',
                      transform: 'translateY(-50%)'
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Handles na BASE (Bottom) */}
      {bottomPorts.length > 0 && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-around',
            alignItems: 'center',
            gap: '6px',
            flexWrap: 'wrap',
            padding: '4px 10px 6px 10px',
            borderTop: '1px dashed rgba(148, 163, 184, 0.24)',
            background: isLight ? 'rgba(241, 245, 249, 0.92)' : 'rgba(2, 6, 23, 0.4)',
            borderBottomLeftRadius: '9px',
            borderBottomRightRadius: '9px'
          }}
        >
          {bottomPorts.map((port) => {
            const meta = FLUID_META[port.fluidType] || FLUID_META.cold;
            const portHighlight = highlightedPortIds?.has(port.id) ? edgeAccent : undefined;
            return (
              <div
                key={port.id}
                style={{
                  position: 'relative',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  paddingBottom: '2px'
                }}
              >
                {port.connectionSpec && (
                  <span style={getConnectionSpecStyle(portHighlight, { marginBottom: '1px' }, isLight)}>
                    {port.connectionSpec}
                  </span>
                )}
                <span style={getPortLabelStyle(isLight ? '#1e293b' : meta.handleBorder, portHighlight, '9px', 700)}>
                  {port.label}
                </span>
                <Handle
                  id={port.id}
                  type={port.direction === 'in' ? 'target' : 'source'}
                  position={Position.Bottom}
                  style={{
                    ...renderPortDotStyle(port, portHighlight, isLight),
                    bottom: portHighlight ? -11 : -10,
                    left: '50%',
                    transform: 'translateX(-50%)'
                  }}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
