import React from 'react';
import { Handle, Position } from '@xyflow/react';
import {
  ElectricalPort,
  POLARITY_META,
  getFuseColorSpec
} from '../../../types/electricalPlanar';
import { renderPortDotStyle } from './schematicTheme';
import { useIsLightTheme } from '../../../hooks/useAppTheme';

function getPortLabelColor(polarity: ElectricalPort['polarity'], fallbackColor: string, isLight: boolean): string {
  if (!isLight) return fallbackColor;
  if (polarity === 'pos') return '#b91c1c';
  if (polarity === 'neg') return '#334155';
  if (polarity === 'ac_phase' || polarity === 'ac_neutral' || polarity === 'ac_ground') return '#c2410c';
  return '#0369a1';
}

function getHighlightedLabelStyle(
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

function formatPortTitle(port: ElectricalPort): string {
  const specs = [
    port.voltage && port.voltage > 0 ? `${port.voltage}V` : null,
    port.watts && port.watts > 0 ? `${port.watts}W` : null,
    port.amps && port.amps > 0 ? `${port.amps}A` : null
  ].filter(Boolean);
  return specs.length > 0 ? `${port.label} (${specs.join(' · ')})` : port.label;
}

export const SchematicTopPorts: React.FC<{
  ports: ElectricalPort[];
  highlightedPortIds?: Set<string>;
  highlightColor?: string;
  onPortHover?: (portId: string | null) => void;
}> = ({ ports, highlightedPortIds, highlightColor, onPortHover }) => {
  const isLight = useIsLightTheme();
  if (ports.length === 0) return null;

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-around',
        alignItems: 'center',
        gap: '8px',
        padding: '5px 10px 3px 10px',
        borderBottom: isLight ? '1px dashed #cbd5e1' : '1px dashed rgba(148, 163, 184, 0.18)',
        background: isLight ? '#f8fafc' : 'rgba(2, 6, 23, 0.35)',
        borderTopLeftRadius: '9px',
        borderTopRightRadius: '9px'
      }}
    >
      {ports.map((port) => {
        const meta = POLARITY_META[port.polarity];
        const portHighlight = highlightedPortIds?.has(port.id) ? highlightColor : undefined;
        const portTitle = formatPortTitle(port);
        return (
          <div
            key={port.id}
            title={portTitle}
            onMouseEnter={() => onPortHover?.(port.id)}
            onMouseLeave={() => onPortHover?.(null)}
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
              title={portTitle}
              style={{
                ...renderPortDotStyle(port, portHighlight),
                top: portHighlight ? -11 : -10,
                left: '50%',
                transform: 'translateX(-50%)'
              }}
            />
            <span
              style={getHighlightedLabelStyle(
                getPortLabelColor(port.polarity, port.polarity === 'neg' ? '#cbd5e1' : meta.handleBorder, isLight),
                portHighlight,
                '9.5px',
                700
              )}
            >
              {port.label}
            </span>
          </div>
        );
      })}
    </div>
  );
};

export const SchematicSidePorts: React.FC<{
  leftPorts: ElectricalPort[];
  rightPorts: ElectricalPort[];
  highlightedPortIds?: Set<string>;
  highlightColor?: string;
  onPortHover?: (portId: string | null) => void;
}> = ({ leftPorts, rightPorts, highlightedPortIds, highlightColor, onPortHover }) => {
  if (leftPorts.length === 0 && rightPorts.length === 0) return null;

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        gap: '14px',
        padding: '6px 0'
      }}
    >
      {/* Coluna Esquerda */}
      {leftPorts.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', flex: 1 }}>
          {leftPorts.map((port) => {
            const meta = POLARITY_META[port.polarity];
            const portHighlight = highlightedPortIds?.has(port.id) ? highlightColor : undefined;
            return (
              <div
                key={port.id}
                onMouseEnter={() => onPortHover?.(port.id)}
                onMouseLeave={() => onPortHover?.(null)}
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
                    ...renderPortDotStyle(port, portHighlight),
                    left: portHighlight ? -7 : -6,
                    top: '50%',
                    transform: 'translateY(-50%)'
                  }}
                />
                <span
                  style={getHighlightedLabelStyle(
                    port.polarity === 'neg' ? '#cbd5e1' : meta.handleBorder,
                    portHighlight,
                    '10px',
                    600
                  )}
                >
                  {port.label}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Coluna Direita */}
      {rightPorts.length > 0 && (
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
            const meta = POLARITY_META[port.polarity];
            const fuseSpec = port.fuseAmps ? getFuseColorSpec(port.fuseAmps) : null;
            const portHighlight = highlightedPortIds?.has(port.id) ? highlightColor : undefined;
            return (
              <div
                key={port.id}
                onMouseEnter={() => onPortHover?.(port.id)}
                onMouseLeave={() => onPortHover?.(null)}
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
                {fuseSpec ? (
                  <span
                    title={`Fusível ${fuseSpec.amps}A (${fuseSpec.colorName})${port.isManualFuse ? ' · Manual' : ' · Auto'}`}
                    style={{
                      fontSize: '8.5px',
                      fontWeight: 800,
                      fontFamily: 'var(--font-mono)',
                      background: fuseSpec.hex,
                      color: fuseSpec.textColor,
                      padding: '1px 5px',
                      borderRadius: '3px',
                      border: portHighlight
                        ? '1px solid #ffffff'
                        : '1px solid rgba(255,255,255,0.25)',
                      boxShadow: portHighlight ? `0 0 8px ${portHighlight}` : undefined,
                      lineHeight: 1.2
                    }}
                  >
                    {fuseSpec.amps}A
                  </span>
                ) : port.id.startsWith('fuse_') ? (
                  <span
                    title="Via livre — conecte um item para calcular o fusível"
                    style={{
                      fontSize: '8.5px',
                      fontWeight: 700,
                      fontFamily: 'var(--font-mono)',
                      background: 'rgba(148, 163, 184, 0.12)',
                      color: '#64748b',
                      padding: '1px 5px',
                      borderRadius: '3px',
                      border: '1px dashed rgba(148, 163, 184, 0.3)',
                      lineHeight: 1.2
                    }}
                  >
                    --
                  </span>
                ) : null}
                <span
                  style={getHighlightedLabelStyle(
                    port.polarity === 'neg' ? '#cbd5e1' : meta.handleBorder,
                    portHighlight,
                    '10px',
                    600
                  )}
                >
                  {port.label}
                </span>
                <Handle
                  id={port.id}
                  type={port.direction === 'in' ? 'target' : 'source'}
                  position={Position.Right}
                  style={{
                    ...renderPortDotStyle(port, portHighlight),
                    right: portHighlight ? -7 : -6,
                    top: '50%',
                    transform: 'translateY(-50%)'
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

/**
 * Terminais do barramento: pontos centralizados horizontalmente no nó
 * (o barramento liga entrada e saída, então todos os pinos ficam no centro).
 */
export const SchematicBusbarPorts: React.FC<{
  ports: ElectricalPort[];
  highlightedPortIds?: Set<string>;
  highlightColor?: string;
  onPortHover?: (portId: string | null) => void;
}> = ({ ports, highlightedPortIds, highlightColor, onPortHover }) => {
  const isLight = useIsLightTheme();
  if (ports.length === 0) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '6px 10px' }}>
      {ports.map((port) => {
        const meta = POLARITY_META[port.polarity];
        const portHighlight = highlightedPortIds?.has(port.id) ? highlightColor : undefined;
        return (
          <div
            key={port.id}
            onMouseEnter={() => onPortHover?.(port.id)}
            onMouseLeave={() => onPortHover?.(null)}
            style={{
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '2px'
            }}
          >
            {/* Contêiner do pino central do barramento com handles duplos perfeitamente alinhados */}
            <div
              style={{
                position: 'relative',
                width: portHighlight ? '14px' : '11px',
                height: portHighlight ? '14px' : '11px',
                flexShrink: 0,
                transition: 'all 0.14s ease'
              }}
            >
              {/* Handle de ENTRADA (Target: recebe fios de fontes/bateria/usina/etc.) */}
              <Handle
                id={port.id}
                type="target"
                position={Position.Left}
                style={{
                  ...renderPortDotStyle(port, portHighlight),
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  transform: 'none',
                  cursor: 'crosshair',
                  margin: 0,
                  zIndex: portHighlight ? 12 : 2
                }}
                title={`${port.label} (Entrada / Target)`}
              />

              {/* Handle de SAÍDA (Source: envia fios para cargas/inversor/caixa de fusíveis/etc.) */}
              <Handle
                id={port.id}
                type="source"
                position={Position.Right}
                style={{
                  ...renderPortDotStyle(port, portHighlight),
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  transform: 'none',
                  cursor: 'crosshair',
                  margin: 0,
                  zIndex: portHighlight ? 13 : 3
                }}
                title={`${port.label} (Saída / Source)`}
              />
            </div>

            <span
              style={{
                ...getHighlightedLabelStyle(
                  getPortLabelColor(port.polarity, port.polarity === 'neg' ? '#cbd5e1' : meta.handleBorder, isLight),
                  portHighlight,
                  '9.5px',
                  600
                ),
                userSelect: 'none',
                lineHeight: 1.15
              }}
            >
              {port.label}
            </span>
          </div>
        );
      })}
    </div>
  );
};

export const SchematicBottomPorts: React.FC<{
  ports: ElectricalPort[];
  highlightedPortIds?: Set<string>;
  highlightColor?: string;
  onPortHover?: (portId: string | null) => void;
}> = ({ ports, highlightedPortIds, highlightColor, onPortHover }) => {
  const isLight = useIsLightTheme();
  if (ports.length === 0) return null;

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-around',
        alignItems: 'center',
        gap: '6px',
        flexWrap: 'wrap',
        padding: '4px 10px 6px 10px',
        borderTop: isLight ? '1px dashed #cbd5e1' : '1px dashed rgba(148, 163, 184, 0.18)',
        background: isLight ? '#f8fafc' : 'rgba(2, 6, 23, 0.4)',
        borderBottomLeftRadius: '9px',
        borderBottomRightRadius: '9px'
      }}
    >
      {ports.map((port) => {
        const meta = POLARITY_META[port.polarity];
        const portHighlight = highlightedPortIds?.has(port.id) ? highlightColor : undefined;
        return (
          <div
            key={port.id}
            onMouseEnter={() => onPortHover?.(port.id)}
            onMouseLeave={() => onPortHover?.(null)}
            style={{
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              paddingBottom: '2px'
            }}
          >
            <span
              style={getHighlightedLabelStyle(
                getPortLabelColor(port.polarity, port.polarity === 'neg' ? '#cbd5e1' : meta.handleBorder, isLight),
                portHighlight,
                '9px',
                700
              )}
            >
              {port.label}
            </span>
            <Handle
              id={port.id}
              type={port.direction === 'in' ? 'target' : 'source'}
              position={Position.Bottom}
              style={{
                ...renderPortDotStyle(port, portHighlight),
                bottom: portHighlight ? -11 : -10,
                left: '50%',
                transform: 'translateX(-50%)'
              }}
            />
          </div>
        );
      })}
    </div>
  );
};
