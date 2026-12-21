import React, { useMemo } from 'react';
import { ShowerTentConfig } from '../../types/showerTent';
import { AwningSide } from '../../types/awning';
import { extractShowerTentHardwareStats } from '../../utils/showerTentHardwareUtils';
import { useIsLightTheme } from '../../hooks/useAppTheme';

interface ShowerTentTabProps {
  showerTent: ShowerTentConfig;
  awningSide: AwningSide;
  setShowerTentEnabled?: (enabled: boolean) => void;
  setPartsFilter: (filter: any) => void;
  setViewMode: (mode: any) => void;
}

export const ShowerTentTab: React.FC<ShowerTentTabProps> = ({
  showerTent,
  awningSide,
  setShowerTentEnabled,
  setPartsFilter,
  setViewMode,
}) => {
  const isLight = useIsLightTheme();
  const cardBg = isLight ? '#ffffff' : 'rgba(15, 23, 42, 0.7)';
  const cardBorder = isLight ? '1px solid #cbd5e1' : '1px solid rgba(255,255,255,0.06)';
  const textPrimary = isLight ? '#0f172a' : '#f8fafc';
  const textSecondary = isLight ? '#334155' : '#cbd5e1';
  const textMuted = isLight ? '#475569' : '#94a3b8';
  const cyanAccent = isLight ? '#0284c7' : '#38bdf8';
  const amberAccent = isLight ? '#b45309' : '#fbbf24';
  const greenAccent = isLight ? '#059669' : '#4ade80';
  const emeraldAccent = isLight ? '#047857' : '#34d399';
  const purpleAccent = isLight ? '#7c3aed' : '#a78bfa';
  const rowBorder = isLight ? '1px solid #e2e8f0' : '1px solid rgba(255,255,255,0.05)';
  const stats = useMemo(
    () => extractShowerTentHardwareStats(showerTent, awningSide),
    [showerTent, awningSide]
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {/* Cabeçalho / Resumo */}
      <div
        style={{
          background: isLight ? '#f0f9ff' : 'rgba(14, 165, 233, 0.10)',
          border: isLight ? '1px solid #bae6fd' : '1px solid rgba(56, 189, 248, 0.35)',
          borderRadius: '8px',
          padding: '12px',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '10px',
        }}
      >
        <div>
          <div style={{ fontSize: '13.5px', fontWeight: 800, color: cyanAccent }}>
            🚿 Banheiro Dobrável Overland ({stats.mountSideLabel})
          </div>
          <div style={{ fontSize: '11px', color: textSecondary, marginTop: '2px' }}>
            Montagem no lado oposto ao toldo • Dobra os 2 braços para dentro da bolsa ({stats.bagLengthMm}×{stats.bagWidthMm}×{stats.bagHeightMm} mm)
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          {!showerTent.enabled && setShowerTentEnabled && (
            <button
              type="button"
              onClick={() => setShowerTentEnabled(true)}
              style={{
                padding: '6px 10px',
                borderRadius: '6px',
                border: '1px solid #10b981',
                background: isLight ? '#d1fae5' : 'rgba(16, 185, 129, 0.2)',
                color: emeraldAccent,
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              ✅ Ativar Banheiro
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setPartsFilter('shower_tent');
              setViewMode('bars_lineup');
            }}
            style={{
              padding: '6px 10px',
              borderRadius: '6px',
              border: isLight ? '1px solid #0284c7' : '1px solid #38bdf8',
              background: isLight ? '#e0f2fe' : 'rgba(56, 189, 248, 0.2)',
              color: isLight ? '#0369a1' : '#bae6fd',
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            🛠️ Ver Peças na Bancada 3D
          </button>
        </div>
      </div>

      {/* Cards de Peso e Dimensões */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '8px' }}>
        <div style={{ background: cardBg, padding: '8px 10px', borderRadius: '6px', border: cardBorder }}>
          <span style={{ fontSize: '9.5px', color: textMuted, display: 'block' }}>CABINE ABERTA</span>
          <strong style={{ fontSize: '12px', color: textPrimary }}>{stats.widthMm} × {stats.extensionMm} mm</strong>
        </div>
        <div style={{ background: cardBg, padding: '8px 10px', borderRadius: '6px', border: cardBorder }}>
          <span style={{ fontSize: '9.5px', color: textMuted, display: 'block' }}>PERFIS ALUMÍNIO</span>
          <strong style={{ fontSize: '12px', color: cyanAccent }}>{stats.totalProfilePieces} pç ({stats.totalLinearMeters} m)</strong>
        </div>
        <div style={{ background: cardBg, padding: '8px 10px', borderRadius: '6px', border: cardBorder }}>
          <span style={{ fontSize: '9.5px', color: textMuted, display: 'block' }}>ÁREA DE TECIDO</span>
          <strong style={{ fontSize: '12px', color: amberAccent }}>{stats.totalFabricAreaM2} m² (Cabine + Bolsa)</strong>
        </div>
        <div style={{ background: cardBg, padding: '8px 10px', borderRadius: '6px', border: cardBorder }}>
          <span style={{ fontSize: '9.5px', color: textMuted, display: 'block' }}>PESO TOTAL</span>
          <strong style={{ fontSize: '12px', color: greenAccent }}>{stats.totalWeightKg} kg</strong>
        </div>
      </div>

      {/* 1. Perfis de Alumínio */}
      <div style={{ background: cardBg, borderRadius: '8px', padding: '10px', border: cardBorder }}>
        <div style={{ fontSize: '11.5px', fontWeight: 800, color: cyanAccent, marginBottom: '8px' }}>
          🔩 1. Perfis Estruturais de Alumínio ({stats.profilesWeightKg} kg)
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px' }}>
          <thead>
            <tr style={{ borderBottom: isLight ? '1px solid #cbd5e1' : '1px solid rgba(255,255,255,0.1)', color: textMuted, textAlign: 'left' }}>
              <th style={{ padding: '5px 8px' }}>Peça</th>
              <th style={{ padding: '5px 8px' }}>Perfil</th>
              <th style={{ padding: '5px 8px' }}>Comprimento</th>
              <th style={{ padding: '5px 8px', textAlign: 'center' }}>Qtd</th>
              <th style={{ padding: '5px 8px' }}>Peso</th>
            </tr>
          </thead>
          <tbody>
            {stats.profileItems.map((p) => (
              <tr key={p.key} style={{ borderBottom: rowBorder }}>
                <td style={{ padding: '5px 8px', fontWeight: 700, color: textPrimary }}>{p.label}</td>
                <td style={{ padding: '5px 8px', color: textSecondary }}>{p.dimensionsMm}</td>
                <td style={{ padding: '5px 8px', color: amberAccent, fontWeight: 700 }}>{p.lengthMm} mm</td>
                <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: cyanAccent }}>{p.qty}×</td>
                <td style={{ padding: '5px 8px', color: greenAccent }}>{p.totalWeightKg} kg</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 2. Ferragens & Alças */}
      <div style={{ background: cardBg, borderRadius: '8px', padding: '10px', border: cardBorder }}>
        <div style={{ fontSize: '11.5px', fontWeight: 800, color: purpleAccent, marginBottom: '8px' }}>
          ⚙️ 2. Pivôs, Suportes L &amp; Alças de Suspensão ({stats.fittingsWeightKg} kg)
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px' }}>
          <thead>
            <tr style={{ borderBottom: isLight ? '1px solid #cbd5e1' : '1px solid rgba(255,255,255,0.1)', color: textMuted, textAlign: 'left' }}>
              <th style={{ padding: '5px 8px' }}>Item</th>
              <th style={{ padding: '5px 8px' }}>Especificação</th>
              <th style={{ padding: '5px 8px', textAlign: 'center' }}>Qtd</th>
              <th style={{ padding: '5px 8px' }}>Material</th>
            </tr>
          </thead>
          <tbody>
            {stats.fittings.map((f) => (
              <tr key={f.key} style={{ borderBottom: rowBorder }}>
                <td style={{ padding: '5px 8px', fontWeight: 700, color: textPrimary }}>{f.label}</td>
                <td style={{ padding: '5px 8px', color: textSecondary }}>{f.spec}</td>
                <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: amberAccent }}>{f.qty} {f.unit}</td>
                <td style={{ padding: '5px 8px', color: emeraldAccent }}>{f.material}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 3. Corte de Tecido da Cabine & Bolsa */}
      <div style={{ background: cardBg, borderRadius: '8px', padding: '10px', border: cardBorder }}>
        <div style={{ fontSize: '11.5px', fontWeight: 800, color: amberAccent, marginBottom: '8px' }}>
          ✂️ 3. Corte de Tecido da Cabine &amp; Bolsa Protetora ({stats.fabricWeightKg} kg • {stats.totalFabricAreaM2} m²)
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px' }}>
          <thead>
            <tr style={{ borderBottom: isLight ? '1px solid #cbd5e1' : '1px solid rgba(255,255,255,0.1)', color: textMuted, textAlign: 'left' }}>
              <th style={{ padding: '5px 8px' }}>Peça</th>
              <th style={{ padding: '5px 8px' }}>Corte Bruto (mm)</th>
              <th style={{ padding: '5px 8px' }}>Medida Acabada</th>
              <th style={{ padding: '5px 8px', textAlign: 'center' }}>Qtd</th>
              <th style={{ padding: '5px 8px' }}>Material</th>
            </tr>
          </thead>
          <tbody>
            {stats.fabricItems.map((fb) => (
              <tr key={fb.key} style={{ borderBottom: rowBorder }}>
                <td style={{ padding: '5px 8px', fontWeight: 700, color: textPrimary }}>{fb.label}</td>
                <td style={{ padding: '5px 8px', fontWeight: 800, color: amberAccent }}>{fb.cutWidthMm} × {fb.cutLengthMm} mm</td>
                <td style={{ padding: '5px 8px', color: cyanAccent }}>{fb.finishedSpec}</td>
                <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: amberAccent }}>{fb.qty}×</td>
                <td style={{ padding: '5px 8px', color: emeraldAccent }}>{fb.material}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
