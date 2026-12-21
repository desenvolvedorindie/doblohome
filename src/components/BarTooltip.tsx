import React from 'react';
import { useSolar } from '../context/SolarContext';
import { useIsLightTheme } from '../hooks/useAppTheme';

export const BarTooltip: React.FC = () => {
  const { hoveredBar, hoverPos, structureMaterial, steelProfileUnit } = useSolar();
  const isLight = useIsLightTheme();

  if (!hoveredBar) return null;

  const posX = Math.min(hoverPos.x + 14, window.innerWidth - 360);
  const posY = Math.min(hoverPos.y + 14, window.innerHeight - 300);

  const isElect = hoveredBar.isElectrical;
  const isAppliance = hoveredBar.isAppliance;
  const isCover = Boolean(
    hoveredBar.isCover ||
    hoveredBar.isMetalonCap ||
    hoveredBar.category?.includes('🛡️') ||
    hoveredBar.name?.toLowerCase().includes('cover') ||
    hoveredBar.name?.includes('CAP')
  );
  const isWeld = Boolean(
    hoveredBar.isWeldBead ||
    hoveredBar.category?.includes('Solda') ||
    hoveredBar.name?.includes('Solda')
  );
  const isCargoBox = Boolean(
    (hoveredBar as any).isCargoBox ||
    hoveredBar.category?.includes('Baú') ||
    hoveredBar.name?.toLowerCase().includes('baú')
  );
  const isCork = Boolean(
    (hoveredBar as any).isCorkGasket ||
    hoveredBar.category?.includes('Cortiça') ||
    hoveredBar.name?.toLowerCase().includes('cortiça')
  );

  // Cor temática baseada no componente
  let accentColor = '#38bdf8'; // Azul padrão
  let icon = '📐';
  if (isWeld) {
    accentColor = '#f59e0b';
    icon = '👨‍🏭';
  } else if (isElect) {
    if (hoveredBar.electricalType === 'battery') {
      accentColor = '#10b981';
      icon = '🔋';
    } else if (hoveredBar.electricalType === 'mppt') {
      accentColor = '#0ea5e9';
      icon = '⚡';
    } else if (hoveredBar.electricalType === 'b2b') {
      accentColor = '#38bdf8';
      icon = '🚗⚡';
    } else if (hoveredBar.electricalType === 'usina') {
      accentColor = '#ef4444';
      icon = '🔌⚡';
    } else if (hoveredBar.electricalType === 'water') {
      accentColor = '#0ea5e9';
      icon = '💧';
    } else if (hoveredBar.electricalType === 'panel') {
      accentColor = '#f59e0b';
      icon = '☀️';
    }
  } else if (isAppliance) {
    if (hoveredBar.applianceType === 'stove') {
      accentColor = '#f97316';
      icon = '🔥';
    } else if (hoveredBar.applianceType === 'fridge') {
      accentColor = '#38bdf8';
      icon = '❄️';
    } else if (hoveredBar.applianceType === 'water_jug') {
      accentColor = '#0ea5e9';
      icon = '💧';
    } else {
      accentColor = '#0284c7';
      icon = '🚽';
    }
  } else if (hoveredBar.isFabric || hoveredBar.category?.includes('🎪') || hoveredBar.category?.includes('Tecido')) {
    accentColor = '#06b6d4';
    icon = '🎪';
  } else if (hoveredBar.isAwningPart || hoveredBar.category?.includes('⛺')) {
    accentColor = '#f59e0b';
    icon = '⛺';
  } else if (isCover) {
    accentColor = '#38bdf8';
    icon = '🛡️';
  } else if (hoveredBar.category?.includes('🪵') || hoveredBar.name?.includes('Compensado')) {
    accentColor = '#f59e0b';
    icon = '🪵';
  } else if (isCargoBox) {
    accentColor = '#0284c7';
    icon = '🧰';
  } else if (isCork) {
    accentColor = '#b45309';
    icon = '🧱';
  } else if (hoveredBar.category?.includes('📦') || hoveredBar.category?.includes('🧰')) {
    accentColor = '#38bdf8';
    icon = hoveredBar.category.includes('📦') ? '📦' : '🧰';
  }

  const isWater = hoveredBar.electricalType === 'water';
  const isPanel = hoveredBar.electricalType === 'panel';

  const tt = isLight
    ? {
        bg: 'rgba(255, 255, 255, 0.98)',
        shadow: `0 10px 28px -5px rgba(15, 23, 42, 0.18), 0 0 12px ${accentColor}25`,
        title: '#0f172a',
        divider: '#e2e8f0',
        label: '#475569',
        value: '#1e293b',
        blue: '#0284c7',
        green: '#059669',
        amber: '#b45309',
        red: '#dc2626',
        mint: '#047857',
        orange: '#c2410c',
        purposeBg: '#f8fafc',
        purposeBorder: '#e2e8f0',
        chipBg: '#f1f5f9',
        chipBorder: '#cbd5e1',
        chipText: '#1e293b',
      }
    : {
        bg: 'rgba(15, 23, 42, 0.96)',
        shadow: `0 10px 28px -5px rgba(0, 0, 0, 0.75), 0 0 16px ${accentColor}40`,
        title: '#f8fafc',
        divider: 'rgba(255, 255, 255, 0.1)',
        label: '#94a3b8',
        value: '#cbd5e1',
        blue: '#38bdf8',
        green: '#4ade80',
        amber: '#fbbf24',
        red: '#f87171',
        mint: '#a7f3d0',
        orange: '#fb923c',
        purposeBg: 'rgba(255, 255, 255, 0.04)',
        purposeBorder: 'transparent',
        chipBg: 'rgba(255, 255, 255, 0.06)',
        chipBorder: 'rgba(255, 255, 255, 0.12)',
        chipText: '#e2e8f0',
      };

  return (
    <div
      style={{
        position: 'fixed',
        left: `${posX}px`,
        top: `${posY}px`,
        pointerEvents: 'none',
        zIndex: 9999,
        background: tt.bg,
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
        border: `1px solid ${accentColor}`,
        boxShadow: tt.shadow,
        borderRadius: '10px',
        padding: '12px 14px',
        color: tt.title,
        maxWidth: '340px',
        minWidth: '240px',
        fontFamily: 'Inter, system-ui, sans-serif'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '4px' }}>
        <div style={{ fontWeight: 800, fontSize: '13px', color: tt.title, display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span>{icon}</span>
          <span>{hoveredBar.name}</span>
        </div>
      </div>

      {hoveredBar.category && (
        <div style={{ fontSize: '9.5px', fontWeight: 700, color: accentColor, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '6px' }}>
          {hoveredBar.category}
        </div>
      )}

      <div style={{ height: '1px', background: tt.divider, margin: '6px 0 8px 0' }}></div>

      {isElect ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '11px' }}>
          {hoveredBar.voltage && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
              <span style={{ color: tt.label }}>{isWater ? 'Medidas:' : (isPanel ? 'Tensão (Voc / Vmp):' : 'Tensão:')}</span>
              <span style={{ fontWeight: 700, color: tt.blue, textAlign: 'right' }}>{hoveredBar.voltage}</span>
            </div>
          )}
          {hoveredBar.capacity && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
              <span style={{ color: tt.label }}>{isWater ? 'Volume Água:' : 'Capacidade:'}</span>
              <span style={{ fontWeight: 700, color: tt.green, textAlign: 'right' }}>{hoveredBar.capacity}</span>
            </div>
          )}
          {hoveredBar.current && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
              <span style={{ color: tt.label }}>{isWater ? 'Limite Base:' : (isPanel ? 'Corrente (Imp / Isc):' : 'Corrente:')}</span>
              <span style={{ fontWeight: 700, color: tt.amber, textAlign: 'right' }}>{hoveredBar.current}</span>
            </div>
          )}
          {hoveredBar.power && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
              <span style={{ color: tt.label }}>{isWater ? 'Peso Cheio:' : (isPanel ? 'Potência (Pmax):' : 'Potência:')}</span>
              <span style={{ fontWeight: 700, color: tt.red, textAlign: 'right' }}>{hoveredBar.power}</span>
            </div>
          )}
          {hoveredBar.efficiency && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
              <span style={{ color: tt.label }}>{isPanel ? 'Eficiência / Células:' : 'Eficiência / Ciclos:'}</span>
              <span style={{ fontWeight: 600, color: tt.mint, textAlign: 'right' }}>{hoveredBar.efficiency}</span>
            </div>
          )}
          {hoveredBar.material && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
              <span style={{ color: tt.label }}>{isPanel ? 'Laminado / Dimensões:' : 'Estrutura / Gabinete:'}</span>
              <span style={{ color: tt.value, textAlign: 'right' }}>{hoveredBar.material}</span>
            </div>
          )}
          {hoveredBar.purpose && (
            <div style={{ marginTop: '4px', fontSize: '10px', color: tt.value, lineHeight: 1.4, fontStyle: 'italic', background: tt.purposeBg, border: `1px solid ${tt.purposeBorder}`, padding: '5px 8px', borderRadius: '4px' }}>
              {hoveredBar.isFabric ? '🎪' : '💡'} {hoveredBar.purpose}
            </div>
          )}
          {hoveredBar.connections && hoveredBar.connections.length > 0 && (
            <div style={{ marginTop: '5px', display: 'flex', flexDirection: 'column', gap: '3px', background: tt.purposeBg, border: `1px solid ${tt.purposeBorder}`, padding: '6px 8px', borderRadius: '6px' }}>
              <div style={{ fontSize: '9.5px', fontWeight: 800, color: tt.blue, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                🔌 Ligações Conectadas ({hoveredBar.connections.length})
              </div>
              {hoveredBar.connections.map((conn, idx) => (
                <div key={idx} style={{ fontSize: '10px', color: tt.value, fontWeight: 600, lineHeight: 1.3 }}>
                  • {conn}
                </div>
              ))}
            </div>
          )}
          {hoveredBar.features && hoveredBar.features.length > 0 && (
            <div style={{ marginTop: '5px', display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
              {hoveredBar.features.map((feat, idx) => (
                <span
                  key={idx}
                  style={{
                    fontSize: '9.5px',
                    padding: '2px 6px',
                    borderRadius: '4px',
                    background: tt.chipBg,
                    border: `1px solid ${tt.chipBorder}`,
                    color: tt.chipText
                  }}
                >
                  ✓ {feat}
                </span>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '11px' }}>
          {isWeld && (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                alignSelf: 'flex-start',
                padding: '2px 8px',
                borderRadius: '4px',
                background: 'rgba(245, 158, 11, 0.16)',
                border: '1px solid rgba(245, 158, 11, 0.45)',
                color: tt.amber,
                fontSize: '10px',
                fontWeight: 700,
                letterSpacing: '0.04em',
                marginBottom: '2px'
              }}
            >
              <span>🔥</span>
              <span>JUNÇÃO POR SOLDA INDUSTRIAL (MIG)</span>
            </div>
          )}
          {isWeld && hoveredBar.statusText && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span style={{ color: tt.label }}>Processo:</span>
              <span style={{ fontWeight: 700, color: tt.amber }}>{hoveredBar.statusText}</span>
            </div>
          )}
          {isCover && (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                alignSelf: 'flex-start',
                padding: '2px 8px',
                borderRadius: '4px',
                background: 'rgba(56, 189, 248, 0.16)',
                border: '1px solid rgba(56, 189, 248, 0.45)',
                color: tt.blue,
                fontSize: '10px',
                fontWeight: 700,
                letterSpacing: '0.04em',
                marginBottom: '2px'
              }}
            >
              <span>🛡️</span>
              <span>COVER / ACABAMENTO & PROTEÇÃO</span>
            </div>
          )}
          {hoveredBar.barLength !== undefined && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span style={{ color: tt.label }}>Comprimento:</span>
              <span style={{ fontWeight: 800, color: tt.blue, fontFamily: 'monospace', fontSize: '13px' }}>
                {`${Math.round(hoveredBar.barLength * 1000)} mm`}
              </span>
            </div>
          )}
          {isCork && hoveredBar.barWidth !== undefined && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span style={{ color: tt.label }}>Largura:</span>
              <span style={{ fontWeight: 700, color: tt.amber, fontFamily: 'monospace', fontSize: '12px' }}>
                {Math.round(hoveredBar.barWidth * 1000)} mm
              </span>
            </div>
          )}
          {isCork && (hoveredBar.thicknessMm !== undefined || hoveredBar.barThickness !== undefined) && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span style={{ color: tt.label }}>Espessura:</span>
              <span style={{ fontWeight: 700, color: tt.green, fontFamily: 'monospace', fontSize: '12px' }}>
                {hoveredBar.thicknessMm ?? Math.max(1, Math.round((hoveredBar.barThickness || 0.001) * 1000))} mm
              </span>
            </div>
          )}
          {hoveredBar.barProfile && !(isCork && (hoveredBar.thicknessMm !== undefined || hoveredBar.barThickness !== undefined)) && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
              <span style={{ color: tt.label }}>
                {hoveredBar.isFabric
                  ? 'Molde / Corte:'
                  : isCover
                    ? 'Compatibilidade / Medida:'
                    : isAppliance
                      ? 'Dimensões:'
                      : isCargoBox
                        ? 'Dimensões (L×W×H):'
                        : isCork
                          ? 'Espessura / Bitola:'
                          : 'Perfil:'}
              </span>
              <span style={{ fontWeight: 600, color: tt.green }}>{hoveredBar.barProfile}</span>
            </div>
          )}
          {hoveredBar.power && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
              <span style={{ color: tt.label }}>{hoveredBar.applianceType === 'stove' ? 'Consumo / Queimador:' : 'Potência:'}</span>
              <span style={{ fontWeight: 600, color: tt.orange, textAlign: 'right' }}>{hoveredBar.power}</span>
            </div>
          )}
          {hoveredBar.weightText && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
              <span style={{ color: tt.label }}>Peso Líquido:</span>
              <span style={{ fontWeight: 600, color: tt.amber }}>{hoveredBar.weightText}</span>
            </div>
          )}
          {hoveredBar.cutAngle && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span style={{ color: tt.label }}>Corte nas Pontas:</span>
              <span style={{ color: tt.value }}>{hoveredBar.cutAngle}</span>
            </div>
          )}
          {hoveredBar.capacity && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span style={{ color: tt.label }}>Capacidade / Volume:</span>
              <span style={{ fontWeight: 700, color: tt.green }}>{hoveredBar.capacity}</span>
            </div>
          )}
          {hoveredBar.material && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span style={{ color: tt.label }}>Material:</span>
              <span style={{ color: tt.value }}>{hoveredBar.material}</span>
            </div>
          )}
          {hoveredBar.purpose && (
            <div style={{ marginTop: '4px', fontSize: '10px', color: tt.value, lineHeight: 1.4, fontStyle: 'italic', background: tt.purposeBg, border: `1px solid ${tt.purposeBorder}`, padding: '5px 8px', borderRadius: '4px' }}>
              💡 {hoveredBar.purpose}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

