import React from 'react';
import { MotoTrailerCuttingStats } from '../../utils/motoTrailerCuttingUtils';
import { useIsLightTheme } from '../../hooks/useAppTheme';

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
  const isLight = useIsLightTheme();
  const cardBg = isLight ? '#ffffff' : 'rgba(15, 23, 42, 0.9)';
  const cardAltBg = isLight ? '#f8fafc' : 'rgba(15, 23, 42, 0.72)';
  const theadBg = isLight ? '#f1f5f9' : 'rgba(30, 41, 59, 0.85)';
  const textPrimary = isLight ? '#0f172a' : '#f8fafc';
  const textSecondary = isLight ? '#334155' : '#cbd5e1';
  const textMuted = isLight ? '#475569' : '#94a3b8';
  const greenAccent = isLight ? '#047857' : '#34d399';
  const cyanAccent = isLight ? '#0284c7' : '#38bdf8';
  const amberAccent = isLight ? '#b45309' : '#fbbf24';
  const rowBorder = isLight ? '1px solid #e2e8f0' : '1px solid rgba(148, 163, 184, 0.1)';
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
          background: isLight ? '#ecfdf5' : 'linear-gradient(135deg, rgba(16, 185, 129, 0.16), rgba(5, 150, 105, 0.22))',
          borderRadius: '8px',
          border: isLight ? '1px solid #6ee7b7' : '1px solid rgba(16, 185, 129, 0.4)',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '20px' }}>🏍️</span>
            <div>
              <strong style={{ fontSize: '12px', color: greenAccent }}>
                REBOQUE SIMPLES 1 MOTO (CALHA {trailerStats.railLengthMm} MM)
              </strong>
              <div style={{ fontSize: '10px', color: textSecondary }}>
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
          <div style={{ background: cardAltBg, padding: '6px 8px', borderRadius: '6px', border: isLight ? '1px solid #a7f3d0' : '1px solid rgba(16, 185, 129, 0.25)' }}>
            <div style={{ fontSize: '8.5px', color: textMuted }}>PERFIS AÇO</div>
            <div style={{ fontSize: '12px', fontWeight: 800, color: greenAccent, fontFamily: 'var(--font-mono)' }}>
              {trailerStats.totalSteelLinearM} m
            </div>
            <div style={{ fontSize: '8.5px', color: textSecondary }}>
              {trailerStats.totalSteelPieces} peças • {trailerStats.steelWeightKg} kg
            </div>
          </div>

          <div style={{ background: cardAltBg, padding: '6px 8px', borderRadius: '6px', border: isLight ? '1px solid #bae6fd' : '1px solid rgba(56, 189, 248, 0.25)' }}>
            <div style={{ fontSize: '8.5px', color: textMuted }}>CALHA U GALV.</div>
            <div style={{ fontSize: '12px', fontWeight: 800, color: cyanAccent, fontFamily: 'var(--font-mono)' }}>
              {trailerStats.railLengthMm} mm
            </div>
            <div style={{ fontSize: '8.5px', color: textSecondary }}>
              {trailerStats.totalPlatePieces} chapas • {trailerStats.plateWeightKg} kg
            </div>
          </div>

          <div style={{ background: cardAltBg, padding: '6px 8px', borderRadius: '6px', border: isLight ? '1px solid #a7f3d0' : '1px solid rgba(16, 185, 129, 0.25)' }}>
            <div style={{ fontSize: '8.5px', color: textMuted }}>RODAGEM / KIT</div>
            <div style={{ fontSize: '12px', fontWeight: 800, color: amberAccent, fontFamily: 'var(--font-mono)' }}>
              {trailerStats.totalHardwarePieces} itens
            </div>
            <div style={{ fontSize: '8.5px', color: textSecondary }}>
              {trailerStats.hardwareWeightKg} kg
            </div>
          </div>

          <div style={{ background: cardAltBg, padding: '6px 8px', borderRadius: '6px', border: isLight ? '1px solid #a7f3d0' : '1px solid rgba(16, 185, 129, 0.25)' }}>
            <div style={{ fontSize: '8.5px', color: textMuted }}>TARA ESTIMADA</div>
            <div style={{ fontSize: '12px', fontWeight: 800, color: textPrimary, fontFamily: 'var(--font-mono)' }}>
              {trailerStats.totalWeightKg} kg
            </div>
            <div style={{ fontSize: '8.5px', color: textSecondary }}>
              {trailerStats.totalAllPieces} peças totais
            </div>
          </div>
        </div>
      </div>

      {/* Tabela Perfis Estruturais */}
      <div style={{ background: cardBg, border: isLight ? '1px solid #cbd5e1' : '1px solid rgba(16, 185, 129, 0.3)', borderRadius: '8px', overflow: 'hidden' }}>
        <div style={{ padding: '7px 10px', background: theadBg, borderBottom: isLight ? '1px solid #cbd5e1' : '1px solid rgba(148, 163, 184, 0.2)', display: 'flex', justifyContent: 'space-between' }}>
          <strong style={{ fontSize: '11px', color: greenAccent }}>🔩 Perfis Estruturais de Aço Carbono ({trailerStats.totalSteelPieces} peças)</strong>
          <span style={{ fontSize: '10px', color: textMuted }}>{trailerStats.totalSteelLinearM} m • {trailerStats.steelWeightKg} kg</span>
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10px' }}>
          <thead>
            <tr style={{ background: cardAltBg, color: textMuted, borderBottom: rowBorder }}>
              <th style={{ padding: '5px 8px', textAlign: 'left' }}>Peça</th>
              <th style={{ padding: '5px 8px', textAlign: 'left' }}>Perfil</th>
              <th style={{ padding: '5px 8px', textAlign: 'center' }}>Comp.</th>
              <th style={{ padding: '5px 8px', textAlign: 'center' }}>Qtd</th>
              <th style={{ padding: '5px 8px', textAlign: 'right' }}>Peso</th>
            </tr>
          </thead>
          <tbody>
            {trailerStats.steelItems.map((item, idx) => (
              <tr key={item.id} style={{ borderBottom: idx < trailerStats.steelItems.length - 1 ? rowBorder : 'none' }}>
                <td style={{ padding: '5px 8px', color: textPrimary, fontWeight: 700 }}>{item.label}</td>
                <td style={{ padding: '5px 8px', color: textSecondary, fontSize: '9.5px' }}>{item.profileSpec}</td>
                <td style={{ padding: '5px 8px', textAlign: 'center', color: cyanAccent, fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{item.lengthMm} mm</td>
                <td style={{ padding: '5px 8px', textAlign: 'center', color: greenAccent, fontWeight: 800 }}>{item.qty}×</td>
                <td style={{ padding: '5px 8px', textAlign: 'right', color: textSecondary, fontFamily: 'var(--font-mono)' }}>{item.weightKg} kg</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Calha + Rodagem */}
      <div style={{ background: cardBg, border: isLight ? '1px solid #cbd5e1' : '1px solid rgba(56, 189, 248, 0.3)', borderRadius: '8px', overflow: 'hidden' }}>
        <div style={{ padding: '7px 10px', background: theadBg, borderBottom: isLight ? '1px solid #cbd5e1' : '1px solid rgba(148, 163, 184, 0.2)', display: 'flex', justifyContent: 'space-between' }}>
          <strong style={{ fontSize: '11px', color: cyanAccent }}>🛣️ Calha Central Galvanizada &amp; Rodagem / Engate</strong>
          <span style={{ fontSize: '10px', color: textMuted }}>{trailerStats.totalPlatePieces + trailerStats.totalHardwarePieces} itens</span>
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10px' }}>
          <tbody>
            {trailerStats.plateItems.map((p) => (
              <tr key={p.id} style={{ borderBottom: rowBorder }}>
                <td style={{ padding: '5px 8px', color: textPrimary, fontWeight: 700 }}>{p.label}</td>
                <td style={{ padding: '5px 8px', color: textSecondary, fontSize: '9.5px' }}>{p.profileSpec}</td>
                <td style={{ padding: '5px 8px', textAlign: 'center', color: cyanAccent, fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{p.lengthMm}×{p.widthMm}mm</td>
                <td style={{ padding: '5px 8px', textAlign: 'center', color: greenAccent, fontWeight: 800 }}>{p.qty}×</td>
                <td style={{ padding: '5px 8px', textAlign: 'right', color: textSecondary, fontFamily: 'var(--font-mono)' }}>{p.weightKg} kg</td>
              </tr>
            ))}
            {trailerStats.hardwareItems.map((h, idx) => (
              <tr key={h.id} style={{ borderBottom: idx < trailerStats.hardwareItems.length - 1 ? rowBorder : 'none' }}>
                <td style={{ padding: '5px 8px', color: textPrimary, fontWeight: 700 }}>{h.label}</td>
                <td style={{ padding: '5px 8px', color: textSecondary, fontSize: '9.5px' }}>{h.profileSpec}</td>
                <td style={{ padding: '5px 8px', textAlign: 'center', color: textMuted, fontSize: '9.5px' }}>{h.material}</td>
                <td style={{ padding: '5px 8px', textAlign: 'center', color: greenAccent, fontWeight: 800 }}>{h.qty}×</td>
                <td style={{ padding: '5px 8px', textAlign: 'right', color: textSecondary, fontFamily: 'var(--font-mono)' }}>{h.weightKg} kg</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
