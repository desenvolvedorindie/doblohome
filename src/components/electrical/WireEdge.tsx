import React, { useCallback, useEffect, useState } from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  Position,
  getBezierPath,
  getSmoothStepPath,
  getStraightPath,
  type Edge,
  type EdgeProps
} from '@xyflow/react';
import {
  CONNECTOR_META,
  ElectricalConnectorType,
  ElectricalEdgeData,
  ElectricalEdgeStyle,
  POLARITY_META
} from '../../types/electricalPlanar';
import { ConnectorIllustration } from './schematic/ConnectorIllustration';
import { isEdgeHighlightedByPort, usePlanarEdgeHover } from '../layout/PlanarEdgeHoverContext';

function getEndpointOffset(pos: Position, dist = 28): { dx: number; dy: number } {
  switch (pos) {
    case Position.Right:
      return { dx: dist, dy: 0 };
    case Position.Left:
      return { dx: -dist, dy: 0 };
    case Position.Top:
      return { dx: 0, dy: -dist };
    case Position.Bottom:
      return { dx: 0, dy: dist };
    default:
      return { dx: dist, dy: 0 };
  }
}

const EndpointConnectorBadge: React.FC<{
  x: number;
  y: number;
  position: Position;
  connectorType: ElectricalConnectorType;
  gaugeMm2: number;
  accentColor: string;
}> = ({ x, y, position, connectorType, gaugeMm2, accentColor }) => {
  const meta = CONNECTOR_META[connectorType];
  if (!meta) return null;
  const { dx, dy } = getEndpointOffset(position, 32);

  return (
    <div
      style={{
        position: 'absolute',
        transform: `translate(-50%, -50%) translate(${x + dx}px, ${y + dy}px)`,
        pointerEvents: 'none',
        zIndex: 60
      }}
      className="nodrag nopan"
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '5px',
          padding: '3px 6px 3px 4px',
          borderRadius: '7px',
          background: 'rgba(15, 23, 42, 0.96)',
          border: `1.5px solid ${accentColor}`,
          boxShadow: '0 4px 14px rgba(0, 0, 0, 0.65)',
          whiteSpace: 'nowrap'
        }}
      >
        <ConnectorIllustration type={connectorType} size={22} />
        <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.15 }}>
          <span
            style={{
              fontSize: '9.5px',
              fontWeight: 800,
              color: '#f8fafc',
              fontFamily: 'var(--font-sans)'
            }}
          >
            {meta.shortLabel}
          </span>
          {meta.usesGauge && (
            <span
              style={{
                fontSize: '8.5px',
                fontWeight: 700,
                color: '#94a3b8',
                fontFamily: 'var(--font-mono)'
              }}
            >
              {gaugeMm2} mm²
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

type WireEdgeType = Edge<
  ElectricalEdgeData & { edgeStyle?: ElectricalEdgeStyle },
  'wire'
>;

function getStrokeWidthFromGauge(gaugeMm2: number): number {
  if (gaugeMm2 >= 50) return 5.5;
  if (gaugeMm2 >= 25) return 4.5;
  if (gaugeMm2 >= 10) return 3.6;
  if (gaugeMm2 >= 6) return 3.0;
  if (gaugeMm2 >= 4) return 2.6;
  return 2.2;
}

export const WireEdge: React.FC<EdgeProps<WireEdgeType>> = ({
  id,
  source,
  target,
  sourceHandleId,
  targetHandleId,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  selected
}) => {
  const [hovered, setHovered] = useState(false);
  const { hoveredPort, setHoveredEdge, clearHoveredEdge } = usePlanarEdgeHover();
  const isPortHighlighted = isEdgeHighlightedByPort(hoveredPort, {
    source,
    sourceHandle: sourceHandleId,
    target,
    targetHandle: targetHandleId
  });
  const isWireHighlighted = hoveredPort
    ? isPortHighlighted
    : hovered || Boolean(selected);
  const isDimmedByPortHover = Boolean(hoveredPort) && !isWireHighlighted;
  const edgeStyle = data?.edgeStyle || 'smoothstep';

  const pathParams = {
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition
  };

  const [edgePath, labelX, labelY] =
    edgeStyle === 'straight'
      ? getStraightPath(pathParams)
      : edgeStyle === 'default'
        ? getBezierPath(pathParams)
        : getSmoothStepPath({ ...pathParams, borderRadius: 10 });

  const polarity = data?.polarity || 'pos';
  const rawColor = data?.color || POLARITY_META[polarity]?.color || '#ef4444';
  // Garante alto contraste para fios negativos (-) no fundo escuro do diagrama
  const displayStroke =
    polarity === 'neg' && (rawColor === '#1e293b' || rawColor === '#0f172a')
      ? '#94a3b8'
      : rawColor;

  const gaugeMm2 = data?.gaugeMm2 ?? 2.5;
  const currentAmps = data?.currentAmps ?? 0;
  const lengthMeters = data?.lengthMeters ?? 1.5;
  const voltage = data?.voltage ?? 12.8;
  const isOverloaded = Boolean(data?.isOverloaded);
  const hasVoltageMismatch = Boolean(data?.hasVoltageMismatch);

  const sourceConnLabel = data?.sourceConnector
    ? CONNECTOR_META[data.sourceConnector]?.shortLabel
    : undefined;
  const targetConnLabel = data?.targetConnector
    ? CONNECTOR_META[data.targetConnector]?.shortLabel
    : undefined;
  const connectorsSummary =
    sourceConnLabel || targetConnLabel
      ? ` • Conectores: ${sourceConnLabel || '?'} ➔ ${targetConnLabel || '?'}`
      : '';

  const showEndpointConnectors = isWireHighlighted;
  const sourceConn = data?.sourceConnector;
  const targetConn = data?.targetConnector;
  const strokeWidth = getStrokeWidthFromGauge(gaugeMm2);
  const highlightAccent = isOverloaded ? '#ef4444' : displayStroke;

  const handleMouseEnter = useCallback(() => {
    setHovered(true);
    setHoveredEdge({
      edgeId: id,
      sourceNodeId: source,
      sourceHandleId,
      targetNodeId: target,
      targetHandleId,
      accentColor: highlightAccent
    });
  }, [id, source, sourceHandleId, target, targetHandleId, highlightAccent, setHoveredEdge]);

  const handleMouseLeave = useCallback(() => {
    setHovered(false);
    clearHoveredEdge(id);
  }, [id, clearHoveredEdge]);

  useEffect(() => {
    return () => {
      clearHoveredEdge(id);
    };
  }, [id, clearHoveredEdge]);

  return (
    <>
      <g
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        {(selected || hovered || isPortHighlighted) && (
          <path
            d={edgePath}
            fill="none"
            stroke="#ffffff"
            strokeOpacity={selected || isPortHighlighted ? 0.35 : 0.2}
            strokeWidth={strokeWidth + 5}
            strokeLinecap="round"
            style={{ pointerEvents: 'none' }}
          />
        )}
        <BaseEdge
          id={id}
          path={edgePath}
          style={{
            stroke: isOverloaded ? '#ef4444' : displayStroke,
            strokeWidth: isWireHighlighted ? strokeWidth + 1.4 : strokeWidth,
            strokeOpacity: isDimmedByPortHover ? 0.25 : 1,
            strokeDasharray: polarity === 'signal' ? '5 4' : isOverloaded ? '7 4' : undefined,
            filter: isWireHighlighted ? `drop-shadow(0 0 6px ${displayStroke})` : undefined
          }}
        />
      </g>
      <EdgeLabelRenderer>
        {showEndpointConnectors && sourceConn && sourceConn !== 'none' && (
          <EndpointConnectorBadge
            x={sourceX}
            y={sourceY}
            position={sourcePosition}
            connectorType={sourceConn}
            gaugeMm2={data?.sourceConnectorGaugeMm2 ?? gaugeMm2}
            accentColor={displayStroke}
          />
        )}
        {showEndpointConnectors && targetConn && targetConn !== 'none' && (
          <EndpointConnectorBadge
            x={targetX}
            y={targetY}
            position={targetPosition}
            connectorType={targetConn}
            gaugeMm2={data?.targetConnectorGaugeMm2 ?? gaugeMm2}
            accentColor={displayStroke}
          />
        )}
        <div
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            pointerEvents: 'all',
            cursor: 'pointer'
          }}
          className="nodrag nopan"
        >
          <div
            title={
              isOverloaded
                ? data?.overloadWarning || 'Sobrecarga detectada! Clique para inspecionar.'
                : `Cabo ${POLARITY_META[polarity]?.label || polarity}${connectorsSummary} • Queda: ${data?.voltageDropPercent ?? 0}% • Clique para editar`
            }
            style={{
              background: isOverloaded
                ? 'rgba(127, 29, 29, 0.96)'
                : selected || isPortHighlighted
                  ? 'rgba(14, 165, 233, 0.95)'
                  : 'rgba(15, 23, 42, 0.92)',
              border: isOverloaded
                ? '1.5px solid #f87171'
                : selected || isPortHighlighted
                  ? '1.5px solid #ffffff'
                  : `1px solid ${displayStroke}`,
              opacity: isDimmedByPortHover ? 0.3 : 1,
              color: isOverloaded ? '#fecaca' : '#f8fafc',
              fontSize: '10px',
              fontWeight: 700,
              fontFamily: 'var(--font-mono)',
              padding: '2px 7px',
              borderRadius: '999px',
              whiteSpace: 'nowrap',
              boxShadow: '0 3px 10px rgba(0, 0, 0, 0.55)',
              display: 'flex',
              alignItems: 'center',
              gap: '4px'
            }}
          >
            <span
              style={{
                display: 'inline-block',
                width: '7px',
                height: '7px',
                borderRadius: '50%',
                background: displayStroke,
                border: '1px solid rgba(255,255,255,0.4)'
              }}
            />
            {isOverloaded && <span>⚠️</span>}
            {Boolean(data?.excludeFromBom) && (
              <span title="Cabo não contabilizado na lista de compras (BOM)">🚫</span>
            )}
            <span>
              {data?.customLabel
                ? data.customLabel
                : hasVoltageMismatch
                  ? `Tensão! · ${gaugeMm2}mm² - ${currentAmps}A`
                  : data?.excludeFromBom
                    ? `${gaugeMm2}mm² - ${currentAmps}A`
                    : `${gaugeMm2}mm² - ${currentAmps}A - ${lengthMeters}m`}
            </span>
            {!hasVoltageMismatch && (data?.isManualVoltage || voltage !== 12.8) && (
              <span style={{ color: '#fbbf24', fontSize: '9px' }}>
                {Math.round(voltage * 10) / 10}V
              </span>
            )}
          </div>
        </div>
      </EdgeLabelRenderer>
    </>
  );
};
