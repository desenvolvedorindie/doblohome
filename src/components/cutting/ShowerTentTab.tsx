import React, { useMemo } from 'react';
import { ShowerTentConfig } from '../../types/showerTent';
import { AwningSide } from '../../types/awning';
import { extractShowerTentHardwareStats } from '../../utils/showerTentHardwareUtils';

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
  const stats = useMemo(
    () => extractShowerTentHardwareStats(showerTent, awningSide),
    [showerTent, awningSide]
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {/* Cabeçalho / Resumo */}
      <div
        style={{
          background: 'rgba(14, 165, 233, 0.10)',
          border: '1px solid rgba(56, 189, 248, 0.35)',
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
          <div style={{ fontSize: '13.5px', fontWeight: 800, color: '#38bdf8' }}>
            🚿 Banheiro Dobrável Overland ({stats.mountSideLabel})
          </div>
          <div style={{ fontSize: '11px', color: '#cbd5e1', marginTop: '2px' }}>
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
                background: 'rgba(16, 185, 129, 0.2)',
                color: '#34d399',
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
              border: '1px solid #38bdf8',
              background: 'rgba(56, 189, 248, 0.2)',
              color: '#bae6fd',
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
        <div style={{ background: 'rgba(15, 23, 42, 0.7)', padding: '8px 10px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.06)' }}>
          <span style={{ fontSize: '9.5px', color: '#94a3b8', display: 'block' }}>CABINE ABERTA</span>
          <strong style={{ fontSize: '12px', color: '#f8fafc' }}>{stats.widthMm} × {stats.extensionMm} mm</strong>
        </div>
        <div style={{ background: 'rgba(15, 23, 42, 0.7)', padding: '8px 10px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.06)' }}>
          <span style={{ fontSize: '9.5px', color: '#94a3b8', display: 'block' }}>PERFIS ALUMÍNIO</span>
          <strong style={{ fontSize: '12px', color: '#38bdf8' }}>{stats.totalProfilePieces} pç ({stats.totalLinearMeters} m)</strong>
        </div>
        <div style={{ background: 'rgba(15, 23, 42, 0.7)', padding: '8px 10px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.06)' }}>
          <span style={{ fontSize: '9.5px', color: '#94a3b8', display: 'block' }}>ÁREA DE TECIDO</span>
          <strong style={{ fontSize: '12px', color: '#fbbf24' }}>{stats.totalFabricAreaM2} m² (Cabine + Bolsa)</strong>
        </div>
        <div style={{ background: 'rgba(15, 23, 42, 0.7)', padding: '8px 10px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.06)' }}>
          <span style={{ fontSize: '9.5px', color: '#94a3b8', display: 'block' }}>PESO TOTAL</span>
          <strong style={{ fontSize: '12px', color: '#4ade80' }}>{stats.totalWeightKg} kg</strong>
        </div>
      </div>

      {/* 1. Perfis de Alumínio */}
      <div style={{ background: 'rgba(15, 23, 42, 0.65)', borderRadius: '8px', padding: '10px', border: '1px solid rgba(255,255,255,0.06)' }}>
        <div style={{ fontSize: '11.5px', fontWeight: 800, color: '#38bdf8', marginBottom: '8px' }}>
          🔩 1. Perfis Estruturais de Alumínio ({stats.profilesWeightKg} kg)
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', color: '#94a3b8', textAlign: 'left' }}>
              <th style={{ padding: '5px 8px' }}>Peça</th>
              <th style={{ padding: '5px 8px' }}>Perfil</th>
              <th style={{ padding: '5px 8px' }}>Comprimento</th>
              <th style={{ padding: '5px 8px', textAlign: 'center' }}>Qtd</th>
              <th style={{ padding: '5px 8px' }}>Peso</th>
            </tr>
          </thead>
          <tbody>
            {stats.profileItems.map((p) => (
              <tr key={p.key} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <td style={{ padding: '5px 8px', fontWeight: 700, color: '#f8fafc' }}>{p.label}</td>
                <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>{p.dimensionsMm}</td>
                <td style={{ padding: '5px 8px', color: '#fbbf24', fontWeight: 700 }}>{p.lengthMm} mm</td>
                <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#38bdf8' }}>{p.qty}×</td>
                <td style={{ padding: '5px 8px', color: '#4ade80' }}>{p.totalWeightKg} kg</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 2. Ferragens & Alças */}
      <div style={{ background: 'rgba(15, 23, 42, 0.65)', borderRadius: '8px', padding: '10px', border: '1px solid rgba(255,255,255,0.06)' }}>
        <div style={{ fontSize: '11.5px', fontWeight: 800, color: '#a78bfa', marginBottom: '8px' }}>
          ⚙️ 2. Pivôs, Suportes L &amp; Alças de Suspensão ({stats.fittingsWeightKg} kg)
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', color: '#94a3b8', textAlign: 'left' }}>
              <th style={{ padding: '5px 8px' }}>Item</th>
              <th style={{ padding: '5px 8px' }}>Especificação</th>
              <th style={{ padding: '5px 8px', textAlign: 'center' }}>Qtd</th>
              <th style={{ padding: '5px 8px' }}>Material</th>
            </tr>
          </thead>
          <tbody>
            {stats.fittings.map((f) => (
              <tr key={f.key} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <td style={{ padding: '5px 8px', fontWeight: 700, color: '#f8fafc' }}>{f.label}</td>
                <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>{f.spec}</td>
                <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>{f.qty} {f.unit}</td>
                <td style={{ padding: '5px 8px', color: '#34d399' }}>{f.material}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 3. Corte de Tecido da Cabine & Bolsa */}
      <div style={{ background: 'rgba(15, 23, 42, 0.65)', borderRadius: '8px', padding: '10px', border: '1px solid rgba(255,255,255,0.06)' }}>
        <div style={{ fontSize: '11.5px', fontWeight: 800, color: '#fbbf24', marginBottom: '8px' }}>
          ✂️ 3. Corte de Tecido da Cabine &amp; Bolsa Protetora ({stats.fabricWeightKg} kg • {stats.totalFabricAreaM2} m²)
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', color: '#94a3b8', textAlign: 'left' }}>
              <th style={{ padding: '5px 8px' }}>Peça</th>
              <th style={{ padding: '5px 8px' }}>Corte Bruto (mm)</th>
              <th style={{ padding: '5px 8px' }}>Medida Acabada</th>
              <th style={{ padding: '5px 8px', textAlign: 'center' }}>Qtd</th>
              <th style={{ padding: '5px 8px' }}>Material</th>
            </tr>
          </thead>
          <tbody>
            {stats.fabricItems.map((fb) => (
              <tr key={fb.key} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <td style={{ padding: '5px 8px', fontWeight: 700, color: '#f8fafc' }}>{fb.label}</td>
                <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>{fb.cutWidthMm} × {fb.cutLengthMm} mm</td>
                <td style={{ padding: '5px 8px', color: '#38bdf8' }}>{fb.finishedSpec}</td>
                <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>{fb.qty}×</td>
                <td style={{ padding: '5px 8px', color: '#34d399' }}>{fb.material}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
