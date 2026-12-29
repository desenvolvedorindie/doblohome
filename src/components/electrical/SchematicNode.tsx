import React, { useCallback, useEffect, useMemo } from 'react';
import { type NodeProps, type Node } from '@xyflow/react';
import { CONNECTOR_META, ElectricalNodeData, INLINE_FUSE_META, POLARITY_META } from '../../types/electricalPlanar';
import {
  isBreakerNode,
  isInlineFuseNode,
  isSwitchNode,
  isTransferSwitchNode
} from '../../utils/electricalCalculations';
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
import { useIsLightTheme } from '../../hooks/useAppTheme';

type SchematicNodeType = Node<ElectricalNodeData, 'schematic'>;

export const SchematicNode: React.FC<NodeProps<SchematicNodeType>> = ({
  id,
  data,
  selected
}) => {
  const isLight = useIsLightTheme();
  const iconScale = useElectricalIconScale();
  const { activeEdge, hoveredPort, setHoveredPort, clearHoveredPort } = usePlanarEdgeHover();
  const theme = CATEGORY_THEME[data.category] || CATEGORY_THEME.custom;
  const ports = data.ports || [];

  const isEdgeHighlighted = isNodeHighlightedByEdge(activeEdge, id);
  const localHoveredPort = hoveredPort?.nodeId === id ? ports.find((p) => p.id === hoveredPort.portId) : undefined;
  const edgeAccent = isEdgeHighlighted
    ? activeEdge?.accentColor
    : localHoveredPort
      ? POLARITY_META[localHoveredPort.polarity]?.handleBorder || '#38bdf8'
      : undefined;
  const highlightedPortIds = useMemo(() => {
    const matched = new Set<string>();
    if (isEdgeHighlighted && activeEdge) {
      for (const port of ports) {
        if (isPortHighlightedForNode(activeEdge, id, port.id, ports.length)) {
          matched.add(port.id);
        }
      }
    }
    if (hoveredPort?.nodeId === id) {
      matched.add(hoveredPort.portId);
    }
    return matched.size > 0 ? matched : undefined;
  }, [isEdgeHighlighted, activeEdge, hoveredPort, id, ports]);

  const handlePortHover = useCallback(
    (portId: string | null) => {
      if (portId) {
        setHoveredPort({ nodeId: id, portId, totalPorts: ports.length });
      } else {
        clearHoveredPort(id);
      }
    },
    [id, ports.length, setHoveredPort, clearHoveredPort]
  );

  useEffect(() => {
    return () => {
      clearHoveredPort(id);
    };
  }, [id, clearHoveredPort]);

  const isBusbar = data.kind === 'busbar';
  const topPorts = ports.filter((p) => p.side === 'top');
  const bottomPorts = ports.filter((p) => p.side === 'bottom');
  const leftPorts = isBusbar
    ? ports.filter((p) => p.side === 'left' || p.side === 'right')
    : ports.filter((p) => p.side === 'left');
  const rightPorts = isBusbar ? [] : ports.filter((p) => p.side === 'right');

  const computedAmps = getSchematicComputedAmps(data);
  const isSwitch = isSwitchNode(data);
  const isTransfer = isTransferSwitchNode(data);
  const isBreaker = isBreakerNode(data);
  const isInlineFuse = isInlineFuseNode(data);
  const isMc4Splitter = Boolean(data.catalogId?.startsWith('mc4_splitter'));
  const measuredAmps = data.measuredAmps ?? 0;
  const ratedAmps = isBreaker || isInlineFuse ? data.breakerAmps : isSwitch || isTransfer ? data.switchAmps : undefined;
  const isManualRating = isBreaker || isInlineFuse ? Boolean(data.isManualBreaker) : Boolean(data.isManualSwitchAmps);
  const isRatingOverloaded = Boolean(
    (ratedAmps && ratedAmps > 0 && measuredAmps > ratedAmps && !data.isFuseBoxLimited) ||
      (isMc4Splitter && computedAmps > 0 && measuredAmps > computedAmps)
  );
  const isDisabled = data.isEnabled === false;
  const minWidth = getSchematicNodeMinWidth(data, topPorts.length, bottomPorts.length);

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
        onPortHover={handlePortHover}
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
                color: isLight ? '#0f172a' : '#f8fafc',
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
        {data.kind === 'fuse_box' && (
          <span
            style={{
              fontSize: '10px',
              fontWeight: 800,
              fontFamily: 'var(--font-mono)',
              background: measuredAmps > 100
                ? 'rgba(239, 68, 68, 0.35)'
                : measuredAmps > 0
                  ? 'rgba(16, 185, 129, 0.22)'
                  : 'rgba(148, 163, 184, 0.16)',
              border: measuredAmps > 100
                ? '1.5px solid #ef4444'
                : measuredAmps > 0
                  ? '1px solid rgba(52, 211, 153, 0.55)'
                  : '1px solid rgba(148, 163, 184, 0.3)',
              color: measuredAmps > 100
                ? (isLight ? '#b91c1c' : '#fecaca')
                : measuredAmps > 0
                  ? (isLight ? '#047857' : '#6ee7b7')
                  : (isLight ? '#475569' : '#94a3b8'),
              padding: '2px 6px',
              borderRadius: '5px',
              whiteSpace: 'nowrap'
            }}
            title={
              measuredAmps > 100
                ? `Sobrecarga: soma das cargas (${measuredAmps}A) excede o limite de 100A da caixa`
                : `Amperagem total das cargas conectadas: ${measuredAmps}A (fio de entrada + Geral / - Barra Neg)`
            }
          >
            {measuredAmps > 100 ? '⚠️ ' : '⚡ '}
            {measuredAmps}A Total
          </span>
        )}
        {isBreaker && (
          <span
            style={{
              fontSize: '10px',
              fontWeight: 800,
              fontFamily: 'var(--font-mono)',
              background: isRatingOverloaded
                ? 'rgba(239, 68, 68, 0.35)'
                : isManualRating
                  ? 'rgba(239, 68, 68, 0.22)'
                  : 'rgba(16, 185, 129, 0.22)',
              border: isRatingOverloaded
                ? '1.5px solid #ef4444'
                : isManualRating
                  ? '1px solid rgba(239, 68, 68, 0.5)'
                  : '1px solid rgba(52, 211, 153, 0.55)',
              color: isRatingOverloaded
                ? (isLight ? '#b91c1c' : '#fecaca')
                : isManualRating
                  ? (isLight ? '#dc2626' : '#fca5a5')
                  : (isLight ? '#047857' : '#6ee7b7'),
              padding: '2px 6px',
              borderRadius: '5px',
              whiteSpace: 'nowrap'
            }}
            title={
              isRatingOverloaded
                ? `Sobrecarga: circuito de ${measuredAmps}A excede disjuntor de ${ratedAmps}A`
                : isManualRating
                  ? `Disjuntor manual: ${ratedAmps}A`
                  : ratedAmps
                    ? `Disjuntor calculado automaticamente (+25% sobre ${measuredAmps}A)`
                    : 'Amperagem calculada automaticamente ao conectar cargas'
            }
          >
            {isRatingOverloaded ? '⚠️ ' : !isManualRating ? '⚡ ' : ''}
            {ratedAmps ? `${ratedAmps}A` : 'Auto'} · {data.breakerPoles || 2}P
          </span>
        )}
        {isInlineFuse && (
          <span
            style={{
              fontSize: '10px',
              fontWeight: 800,
              fontFamily: 'var(--font-mono)',
              background: isRatingOverloaded
                ? 'rgba(239, 68, 68, 0.35)'
                : isManualRating
                  ? 'rgba(245, 158, 11, 0.22)'
                  : 'rgba(16, 185, 129, 0.22)',
              border: isRatingOverloaded
                ? '1.5px solid #ef4444'
                : isManualRating
                  ? '1px solid rgba(245, 158, 11, 0.5)'
                  : '1px solid rgba(52, 211, 153, 0.55)',
              color: isRatingOverloaded
                ? (isLight ? '#b91c1c' : '#fecaca')
                : isManualRating
                  ? (isLight ? '#b45309' : '#fde68a')
                  : (isLight ? '#047857' : '#6ee7b7'),
              padding: '2px 6px',
              borderRadius: '5px',
              whiteSpace: 'nowrap'
            }}
            title={
              isRatingOverloaded
                ? `Sobrecarga: circuito de ${measuredAmps}A excede fusível de ${ratedAmps}A`
                : `Fusível ${INLINE_FUSE_META[data.inlineFuseType || 'midi']?.label || 'MIDI'} ${ratedAmps ? `${ratedAmps}A` : 'Auto'}`
            }
          >
            {isRatingOverloaded ? '⚠️ ' : !isManualRating ? '⚡ ' : ''}
            {ratedAmps ? `${ratedAmps}A` : 'Auto'} · {INLINE_FUSE_META[data.inlineFuseType || 'midi']?.label || 'MIDI'}
          </span>
        )}
        {(isSwitch || isTransfer) && (
          <span
            style={{
              fontSize: '10px',
              fontWeight: 800,
              fontFamily: 'var(--font-mono)',
              background: isRatingOverloaded
                ? 'rgba(239, 68, 68, 0.35)'
                : isManualRating
                  ? 'rgba(245, 158, 11, 0.22)'
                  : 'rgba(56, 189, 248, 0.2)',
              border: isRatingOverloaded
                ? '1.5px solid #ef4444'
                : isManualRating
                  ? '1px solid rgba(245, 158, 11, 0.55)'
                  : '1px solid rgba(56, 189, 248, 0.5)',
              color: isRatingOverloaded
                ? (isLight ? '#b91c1c' : '#fecaca')
                : isManualRating
                  ? (isLight ? '#b45309' : '#fde68a')
                  : (isLight ? '#0369a1' : '#7dd3fc'),
              padding: '2px 6px',
              borderRadius: '5px',
              whiteSpace: 'nowrap'
            }}
            title={
              isRatingOverloaded
                ? `Sobrecarga: circuito de ${measuredAmps}A excede capacidade da chave (${ratedAmps}A)`
                : isManualRating
                  ? `Chave configurada manualmente: ${ratedAmps}A`
                  : ratedAmps
                    ? `Amperagem sugerida automaticamente (+25% sobre ${measuredAmps}A)`
                    : 'Conecte uma carga para calcular a amperagem da chave'
            }
          >
            {isRatingOverloaded ? '⚠️ ' : !isManualRating ? '⚡ ' : ''}
            {ratedAmps ? `${ratedAmps}A` : 'Auto'}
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
              color: isLight ? '#6d28d9' : '#ddd6fe',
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
      {(data.voltage > 0 || data.watts > 0 || computedAmps > 0 || measuredAmps > 0) && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '4px',
            padding: '5px 10px',
            borderBottom:
              leftPorts.length > 0 || rightPorts.length > 0
                ? (isLight ? '1px solid #e2e8f0' : '1px solid rgba(148, 163, 184, 0.12)')
                : undefined,
            background: isLight ? '#f8fafc' : 'rgba(15, 23, 42, 0.6)'
          }}
        >
          {data.voltage > 0 && (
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
              {data.voltage}V
            </span>
          )}
          {(data.systemKey === 'usina' || data.catalogId === 'sys_usina') && (
            <span
              style={{
                fontSize: '9.5px',
                fontFamily: 'var(--font-mono)',
                fontWeight: 700,
                color: isLight ? '#c2410c' : '#fed7aa',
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
                color: isLight ? '#b45309' : '#fbbf24',
                background: 'rgba(245, 158, 11, 0.15)',
                padding: '1px 5px',
                borderRadius: '4px'
              }}
            >
              {data.watts}W
            </span>
          )}
          {computedAmps > 0 && !isSwitch && !isTransfer && !isBreaker && (
            <span
              style={{
                fontSize: '9.5px',
                fontFamily: 'var(--font-mono)',
                fontWeight: 700,
                color: isLight ? '#0369a1' : theme.accent,
                background: theme.badgeBg,
                padding: '1px 5px',
                borderRadius: '4px'
              }}
            >
              {computedAmps}A
            </span>
          )}
          {(isSwitch || isTransfer || isBreaker || isMc4Splitter) && measuredAmps > 0 && (
            <span
              style={{
                fontSize: '9.5px',
                fontFamily: 'var(--font-mono)',
                fontWeight: 700,
                color: isRatingOverloaded ? '#fecaca' : '#38bdf8',
                background: isRatingOverloaded
                  ? 'rgba(239, 68, 68, 0.28)'
                  : 'rgba(56, 189, 248, 0.16)',
                border: isRatingOverloaded
                  ? '1px solid rgba(239, 68, 68, 0.55)'
                  : undefined,
                padding: '1px 5px',
                borderRadius: '4px'
              }}
              title={
                isMc4Splitter
                  ? isRatingOverloaded
                    ? `Sobrecarga: corrente real (${measuredAmps}A) excede limite nominal do conector MC4 (${computedAmps}A)`
                    : `Corrente real que passa por este conector MC4 (${measuredAmps}A de ${computedAmps}A máx)`
                  : undefined
              }
            >
              Carga: {measuredAmps}A
            </span>
          )}
          {data.kind === 'fuse_box' && typeof data.fuseTotalAmps === 'number' && data.fuseTotalAmps > 0 && (
            <span
              style={{
                fontSize: '9.5px',
                fontFamily: 'var(--font-mono)',
                fontWeight: 700,
                color: '#fde68a',
                background: 'rgba(245, 158, 11, 0.16)',
                padding: '1px 5px',
                borderRadius: '4px'
              }}
              title="Soma dos fusíveis instalados nas vias F1..FN"
            >
              Fusíveis: {data.fuseTotalAmps}A
            </span>
          )}
          {data.kind === 'fuse_box' && typeof data.suggestedInputGaugeMm2 === 'number' && data.suggestedInputGaugeMm2 > 0 && (
            <span
              style={{
                fontSize: '9.5px',
                fontFamily: 'var(--font-mono)',
                fontWeight: 700,
                color: '#7dd3fc',
                background: 'rgba(56, 189, 248, 0.16)',
                padding: '1px 5px',
                borderRadius: '4px'
              }}
              title={`Bitola mínima sugerida para o fio de entrada (+ Geral / - Barra Neg) para ${measuredAmps}A`}
            >
              Entrada: {data.suggestedInputGaugeMm2}mm²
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
            onPortHover={handlePortHover}
          />
          {data.subtitle && (
            <div
              style={{
                textAlign: 'center',
                fontSize: '9.5px',
                color: isLight ? '#475569' : '#94a3b8',
                padding: '0 10px 6px 10px',
                whiteSpace: 'nowrap'
              }}
            >
              {data.subtitle}
            </div>
          )}
          {measuredAmps > 0 && (
            <div
              title={`Corrente total que passa pelo barramento (cabo tronco, simultaneidade ${data.busbarSimultaneityPct ?? 75}%)`}
              style={{
                textAlign: 'center',
                fontSize: '10px',
                fontWeight: 800,
                fontFamily: 'var(--font-mono)',
                color: '#6ee7b7',
                padding: '0 10px 6px 10px',
                whiteSpace: 'nowrap'
              }}
            >
              ⚡ {measuredAmps}A
            </div>
          )}
        </>
      ) : (
        <SchematicSidePorts
          leftPorts={leftPorts}
          rightPorts={rightPorts}
          highlightedPortIds={highlightedPortIds}
          highlightColor={edgeAccent}
          onPortHover={handlePortHover}
        />
      )}

      {/* Handles na BASE (Bottom) */}
      <SchematicBottomPorts
        ports={bottomPorts}
        highlightedPortIds={highlightedPortIds}
        highlightColor={edgeAccent}
        onPortHover={handlePortHover}
      />
    </div>
  );
};
