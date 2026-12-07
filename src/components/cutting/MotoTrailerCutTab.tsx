import React from 'react';
import { MotoTrailerCuttingStats } from '../../utils/motoTrailerCuttingUtils';

export interface MotoTrailerCutTabProps {
  trailerStats: MotoTrailerCuttingStats;
  flashToast?: (msg: string) => void;
  setPartsFilter: (filter: any) => void;
  setViewMode: (mode: any) => void;
}

export const MotoTrailerCutTab: React.FC<MotoTrailerCutTabProps> = ({
  trailerStats,
  flashToast,
  setPartsFilter,
  setViewMode,
}) => {
  const handleCopyPlan = () => {
    const lines = [
      `=== LISTA DE PEÇAS — ${trailerStats.name.toUpperCase()} ===`,
      `Comprimento total: ${trailerStats.totalLengthMm} mm | Calha útil: ${trailerStats.railLengthMm} × ${trailerStats.railWidthMm} mm | Bitola: ${trailerStats.trackWidthMm} mm`,
      `Perfis de Aço: ${trailerStats.totalSteelPieces} peças (${trailerStats.totalSteelLinearM} m · ${trailerStats.steelWeightKg} kg)`,
      `Calha Galvanizada: ${trailerStats.totalPlatePieces} peças (${trailerStats.plateWeightKg} kg)`,
      `Rodagem/Engate/Sinalização: ${trailerStats.totalHardwarePieces} peças (${trailerStats.hardwareWeightKg} kg)`,
      `Peso Total Estimado: ${trailerStats.totalWeightKg} kg`,
      ``,
      `--- PERFIS ESTRUTURAIS DE AÇO ---`,
      ...trailerStats.steelItems.map(
        (s, i) => `${i + 1}. ${s.label}: ${s.qty}× ${s.lengthMm} mm (${s.profileSpec}) — ${s.weightKg} kg`
      ),
      ``,
      `--- CALHA CENTRAL GALVANIZADA ---`,
      ...trailerStats.plateItems.map(
        (p, i) => `${i + 1}. ${p.label}: ${p.qty}× ${p.lengthMm} × ${p.widthMm} mm (${p.profileSpec}) — ${p.weightKg} kg`
      ),
      ``,
      `--- RODAGEM, ENGATE & SINALIZAÇÃO ---`,
      ...trailerStats.hardwareItems.map(
        (h, i) => `${i + 1}. ${h.label}: ${h.qty}× (${h.profileSpec}) — ${h.weightKg} kg`
      ),
    ];
    navigator.clipboard.writeText(lines.join('\n'));
    flashToast?.('📋 Lista de peças do Reboque 1 Moto copiada!');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, minHeight: 0, overflowY: 'auto' }}>
      <div
        style={{
          padding: '10px 12px',
          background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.16), rgba(5, 150, 105, 0.22))',
          borderRadius: '8px',
          border: '1px solid rgba(16, 185, 129, 0.4)',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '20px' }}>🏍️</span>
            <div>
              <strong style={{ fontSize: '12px', color: '#34d399' }}>
                REBOQUE SIMPLES 1 MOTO (CALHA {trailerStats.railLengthMm} MM)
              </strong>
              <div style={{ fontSize: '10px', color: '#cbd5e1' }}>
                Comporta Pop 110i (1,86m), Elite 125 (1,83m) e CG 160 (2,03m) • Total {trailerStats.totalLengthMm} mm
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              type="button"
              className="btn-compact"
              onClick={handleCopyPlan}
              style={{ fontSize: '9.5px', padding: '3px 8px', fontWeight: 700 }}
            >
              📋 Copiar Lista
            </button>
            <button
              type="button"
              className="btn-compact primary"
              onClick={() => {
                setPartsFilter('trailer');
                setViewMode('bars_lineup');
              }}
              style={{ fontSize: '9.5px', padding: '3px 8px', fontWeight: 700 }}
            >
              📏 Ver Peças 3D
            </button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
          <div style={{ background: 'rgba(15, 23, 42, 0.72)', padding: '6px 8px', borderRadius: '6px', border: '1px solid rgba(16, 185, 129, 0.25)' }}>
            <div style={{ fontSize: '8.5px', color: '#94a3b8' }}>PERFIS AÇO</div>
            <div style={{ fontSize: '12px', fontWeight: 800, color: '#34d399', fontFamily: 'var(--font-mono)' }}>
              {trailerStats.totalSteelLinearM} m
            </div>
            <div style={{ fontSize: '8.5px', color: '#cbd5e1' }}>
              {trailerStats.totalSteelPieces} peças • {trailerStats.steelWeightKg} kg
            </div>
          </div>

          <div style={{ background: 'rgba(15, 23, 42, 0.72)', padding: '6px 8px', borderRadius: '6px', border: '1px solid rgba(56, 189, 248, 0.25)' }}>
            <div style={{ fontSize: '8.5px', color: '#94a3b8' }}>CALHA U GALV.</div>
            <div style={{ fontSize: '12px', fontWeight: 800, color: '#38bdf8', fontFamily: 'var(--font-mono)' }}>
              {trailerStats.railLengthMm} mm
            </div>
            <div style={{ fontSize: '8.5px', color: '#cbd5e1' }}>
              {trailerStats.totalPlatePieces} chapas • {trailerStats.plateWeightKg} kg
            </div>
          </div>

          <div style={{ background: 'rgba(15, 23, 42, 0.72)', padding: '6px 8px', borderRadius: '6px', border: '1px solid rgba(16, 185, 129, 0.25)' }}>
            <div style={{ fontSize: '8.5px', color: '#94a3b8' }}>RODAGEM / KIT</div>
            <div style={{ fontSize: '12px', fontWeight: 800, color: '#fbbf24', fontFamily: 'var(--font-mono)' }}>
              {trailerStats.totalHardwarePieces} itens
            </div>
            <div style={{ fontSize: '8.5px', color: '#cbd5e1' }}>
              {trailerStats.hardwareWeightKg} kg
            </div>
          </div>

          <div style={{ background: 'rgba(15, 23, 42, 0.72)', padding: '6px 8px', borderRadius: '6px', border: '1px solid rgba(16, 185, 129, 0.25)' }}>
            <div style={{ fontSize: '8.5px', color: '#94a3b8' }}>TARA ESTIMADA</div>
            <div style={{ fontSize: '12px', fontWeight: 800, color: '#f8fafc', fontFamily: 'var(--font-mono)' }}>
              {trailerStats.totalWeightKg} kg
            </div>
            <div style={{ fontSize: '8.5px', color: '#cbd5e1' }}>
              {trailerStats.totalAllPieces} peças totais
            </div>
          </div>
        </div>
      </div>

      {/* Tabela Perfis Estruturais */}
      <div style={{ background: 'rgba(15, 23, 42, 0.9)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: '8px', overflow: 'hidden' }}>
        <div style={{ padding: '7px 10px', background: 'rgba(30, 41, 59, 0.85)', borderBottom: '1px solid rgba(148, 163, 184, 0.2)', display: 'flex', justifyContent: 'space-between' }}>
          <strong style={{ fontSize: '11px', color: '#34d399' }}>🔩 Perfis Estruturais de Aço Carbono ({trailerStats.totalSteelPieces} peças)</strong>
          <span style={{ fontSize: '10px', color: '#94a3b8' }}>{trailerStats.totalSteelLinearM} m • {trailerStats.steelWeightKg} kg</span>
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10px' }}>
          <thead>
            <tr style={{ background: 'rgba(15, 23, 42, 0.6)', color: '#94a3b8', borderBottom: '1px solid rgba(148, 163, 184, 0.15)' }}>
              <th style={{ padding: '5px 8px', textAlign: 'left' }}>Peça</th>
              <th style={{ padding: '5px 8px', textAlign: 'left' }}>Perfil</th>
              <th style={{ padding: '5px 8px', textAlign: 'center' }}>Comp.</th>
              <th style={{ padding: '5px 8px', textAlign: 'center' }}>Qtd</th>
              <th style={{ padding: '5px 8px', textAlign: 'right' }}>Peso</th>
            </tr>
          </thead>
          <tbody>
            {trailerStats.steelItems.map((item, idx) => (
              <tr key={item.id} style={{ borderBottom: idx < trailerStats.steelItems.length - 1 ? '1px solid rgba(148, 163, 184, 0.1)' : 'none' }}>
                <td style={{ padding: '5px 8px', color: '#f8fafc', fontWeight: 700 }}>{item.label}</td>
                <td style={{ padding: '5px 8px', color: '#cbd5e1', fontSize: '9.5px' }}>{item.profileSpec}</td>
                <td style={{ padding: '5px 8px', textAlign: 'center', color: '#38bdf8', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{item.lengthMm} mm</td>
                <td style={{ padding: '5px 8px', textAlign: 'center', color: '#34d399', fontWeight: 800 }}>{item.qty}×</td>
                <td style={{ padding: '5px 8px', textAlign: 'right', color: '#cbd5e1', fontFamily: 'var(--font-mono)' }}>{item.weightKg} kg</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Calha + Rodagem */}
      <div style={{ background: 'rgba(15, 23, 42, 0.9)', border: '1px solid rgba(56, 189, 248, 0.3)', borderRadius: '8px', overflow: 'hidden' }}>
        <div style={{ padding: '7px 10px', background: 'rgba(30, 41, 59, 0.85)', borderBottom: '1px solid rgba(148, 163, 184, 0.2)', display: 'flex', justifyContent: 'space-between' }}>
          <strong style={{ fontSize: '11px', color: '#38bdf8' }}>🛣️ Calha Central Galvanizada &amp; Rodagem / Engate</strong>
          <span style={{ fontSize: '10px', color: '#94a3b8' }}>{trailerStats.totalPlatePieces + trailerStats.totalHardwarePieces} itens</span>
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10px' }}>
          <tbody>
            {trailerStats.plateItems.map((p) => (
              <tr key={p.id} style={{ borderBottom: '1px solid rgba(148, 163, 184, 0.1)' }}>
                <td style={{ padding: '5px 8px', color: '#f8fafc', fontWeight: 700 }}>{p.label}</td>
                <td style={{ padding: '5px 8px', color: '#cbd5e1', fontSize: '9.5px' }}>{p.profileSpec}</td>
                <td style={{ padding: '5px 8px', textAlign: 'center', color: '#38bdf8', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{p.lengthMm}×{p.widthMm}mm</td>
                <td style={{ padding: '5px 8px', textAlign: 'center', color: '#34d399', fontWeight: 800 }}>{p.qty}×</td>
                <td style={{ padding: '5px 8px', textAlign: 'right', color: '#cbd5e1', fontFamily: 'var(--font-mono)' }}>{p.weightKg} kg</td>
              </tr>
            ))}
            {trailerStats.hardwareItems.map((h, idx) => (
              <tr key={h.id} style={{ borderBottom: idx < trailerStats.hardwareItems.length - 1 ? '1px solid rgba(148, 163, 184, 0.1)' : 'none' }}>
                <td style={{ padding: '5px 8px', color: '#f8fafc', fontWeight: 700 }}>{h.label}</td>
                <td style={{ padding: '5px 8px', color: '#cbd5e1', fontSize: '9.5px' }}>{h.profileSpec}</td>
                <td style={{ padding: '5px 8px', textAlign: 'center', color: '#94a3b8', fontSize: '9.5px' }}>{h.material}</td>
                <td style={{ padding: '5px 8px', textAlign: 'center', color: '#34d399', fontWeight: 800 }}>{h.qty}×</td>
                <td style={{ padding: '5px 8px', textAlign: 'right', color: '#cbd5e1', fontFamily: 'var(--font-mono)' }}>{h.weightKg} kg</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
