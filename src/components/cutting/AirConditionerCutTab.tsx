import React, { useState } from 'react';
import { AirConditionerCuttingStats } from '../../utils/airConditionerCuttingUtils';
import { useIsLightTheme } from '../../hooks/useAppTheme';

export interface AirConditionerCutTabProps {
  acStats: AirConditionerCuttingStats;
  setAirConditionerEnabled: (enabled: boolean) => void;
  flashToast?: (msg: string) => void;
  setPartsFilter: (filter: any) => void;
  setViewMode: (mode: any) => void;
  onOpen2DOptimizer?: () => void;
}

export const AirConditionerCutTab: React.FC<AirConditionerCutTabProps> = ({
  acStats,
  setAirConditionerEnabled,
  flashToast,
  setPartsFilter,
  setViewMode,
  onOpen2DOptimizer,
}) => {
  const isLight = useIsLightTheme();
  const [barStandard, setBarStandard] = useState<'6m' | '3m'>('6m');
  const cardBg = isLight ? '#ffffff' : 'rgba(15, 23, 42, 0.72)';
  const cardAltBg = isLight ? '#f8fafc' : 'rgba(30, 41, 59, 0.5)';
  const cardBorder = isLight ? '1px solid #cbd5e1' : '1px solid rgba(148, 163, 184, 0.2)';
  const textPrimary = isLight ? '#0f172a' : '#e2e8f0';
  const textSecondary = isLight ? '#334155' : '#cbd5e1';
  const textMuted = isLight ? '#475569' : '#94a3b8';
  const cyanAccent = isLight ? '#0284c7' : '#38bdf8';
  const emeraldAccent = isLight ? '#047857' : '#34d399';
  const amberAccent = isLight ? '#b45309' : '#fbbf24';
  const rowBorder = isLight ? '1px solid #e2e8f0' : '1px solid rgba(148, 163, 184, 0.1)';

  if (!acStats.enabled) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, minHeight: 0, overflowY: 'auto' }}>
        <div
          style={{
            padding: '16px',
            background: isLight ? '#ffffff' : 'rgba(15, 23, 42, 0.85)',
            border: isLight ? '1px solid #bae6fd' : '1px solid rgba(56, 189, 248, 0.3)',
            borderRadius: '8px',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <span style={{ fontSize: '28px' }}>❄️</span>
          <div style={{ fontSize: '13px', fontWeight: 800, color: cyanAccent }}>
            Ar Condicionado 12V Desativado
          </div>
          <div style={{ fontSize: '11px', color: textMuted, maxWidth: '420px', lineHeight: 1.5 }}>
            Ative o Ar Condicionado na porta direita traseira para gerar o plano de corte da caixa de Metalon Alumínio {acStats.profileSizeMm}×{acStats.profileSizeMm} mm e das chapas de ACM 6 mm.
          </div>
          <button
            className="btn-compact primary"
            onClick={() => setAirConditionerEnabled(true)}
            style={{ padding: '8px 16px', fontSize: '11px', fontWeight: 800, cursor: 'pointer' }}
          >
            ❄️ Ativar Ar Condicionado 12V
          </button>
        </div>
      </div>
    );
  }

  const activePlan = barStandard === '6m' ? acStats.plan6m : acStats.plan3m;

  const handleCopyPlan = () => {
    const lines = [
      `=== PLANO DE CORTE — ESTRUTURA AR CONDICIONADO (PORTA DIREITA DOBLÒ) ===`,
      `Caixa Metalon Alumínio ${acStats.profileSizeMm}×${acStats.profileSizeMm}×${acStats.wallThicknessMm} mm | Dimensões: ${acStats.frameWidthMm} × ${acStats.frameHeightMm} × ${acStats.boxDepthMm} mm`,
      `Total Metalon Alumínio: ${acStats.totalMetalonPieces} peças • ${acStats.totalMetalonLinearM.toFixed(2)} m • ${acStats.metalonWeightKg.toFixed(2)} kg (${acStats.metalonKgPerMeter} kg/m)`,
      `Barras Comerciais (${barStandard}): ${activePlan.length} barra(s)`,
      `Chapas ACM 6mm: ${acStats.totalAcmPieces} peça(s) • ${acStats.totalAcmAreaM2.toFixed(3)} m² • ${acStats.acmWeightKg.toFixed(2)} kg`,
      `Ferragens/Coxins: ${acStats.hardwareWeightKg.toFixed(2)} kg | Peso Total Estrutura: ${acStats.totalStructureWeightKg.toFixed(2)} kg`,
      ``,
      `--- APROVEITAMENTO DAS BARRAS (${barStandard}) ---`,
      ...activePlan.map((b) => {
        const cutsStr = b.segments
          .filter((s) => s.label !== 'Sobra Aproveitável')
          .map((s) => `${s.lengthMm}mm`)
          .join(' + ');
        return `Barra #${b.barIndex} (${b.barLengthMm / 1000}m): [ ${cutsStr} ] | Usado: ${b.usedMm}mm | Sobra: ${b.wasteMm}mm (${b.efficiencyPct}%)`;
      }),
      ``,
      `--- LISTA DE CORTES — METALON ALUMÍNIO ${acStats.profileSizeMm}×${acStats.profileSizeMm} MM ---`,
      ...acStats.metalonItems.map(
        (m, i) => `${i + 1}. ${m.label}: ${m.qty}× ${m.lengthMm} mm (Total: ${(m.totalLinearMm / 1000).toFixed(2)} m · ${m.weightKg.toFixed(2)} kg)`
      ),
      ``,
      `--- CHAPAS DE ACM 6 MM ---`,
      ...acStats.acmItems.map(
        (a, i) => `${i + 1}. ${a.label}: ${a.qty}× ${a.lengthMm} × ${a.widthMm} × ${a.thicknessMm} mm (${a.totalAreaM2.toFixed(3)} m² · ${a.weightKg.toFixed(2)} kg)`
      ),
      ``,
      `--- FERRAGENS E FIXAÇÃO ---`,
      ...acStats.hardwareItems.map((h) => `• ${h.label}: ${h.qty} ${h.unit} (${h.spec})`),
    ];
    navigator.clipboard.writeText(lines.join('\n'));
    flashToast?.('📋 Plano de corte da estrutura do Ar Condicionado copiado!');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, minHeight: 0, overflowY: 'auto' }}>
      {/* Resumo Geral */}
      <div
        style={{
          padding: '10px 12px',
          background: isLight ? '#f0f9ff' : 'linear-gradient(135deg, rgba(14, 165, 233, 0.16), rgba(2, 132, 199, 0.24))',
          borderRadius: '8px',
          border: isLight ? '1px solid #bae6fd' : '1px solid rgba(56, 189, 248, 0.4)',
          display: 'flex',
          flexDirection: 'column',
          gap: '7px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '20px' }}>❄️</span>
            <div>
              <strong style={{ fontSize: '12px', color: cyanAccent }}>
                CAIXA AR CONDICIONADO • METALON ALUMÍNIO {acStats.profileSizeMm}×{acStats.profileSizeMm} MM + ACM 6 MM
              </strong>
              <div style={{ fontSize: '10px', color: textSecondary }}>
                {acStats.frameWidthMm} × {acStats.frameHeightMm} × {acStats.boxDepthMm} mm • Alumínio 6063-T5 (parede {acStats.wallThicknessMm} mm)
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn-compact"
              onClick={handleCopyPlan}
              style={{ fontSize: '9.5px', padding: '3px 8px', fontWeight: 700 }}
              title="Copiar plano de corte completo"
            >
              📋 Copiar Plano
            </button>
            <button
              type="button"
              className="btn-compact primary"
              onClick={() => {
                setPartsFilter('air_conditioner');
                setViewMode('bars_lineup');
              }}
              style={{ fontSize: '9.5px', padding: '3px 8px', fontWeight: 700 }}
              title="Inspecionar todas as peças da caixa do Ar Condicionado na bancada 3D"
            >
              📏 Ver Bancada 3D
            </button>
          </div>
        </div>

        {/* KPIs Compactos */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
          <div style={{ background: cardBg, padding: '6px 8px', borderRadius: '6px', border: isLight ? '1px solid #bae6fd' : '1px solid rgba(56, 189, 248, 0.22)' }}>
            <div style={{ fontSize: '8.5px', color: textMuted }}>METALON {acStats.profileSizeMm}×{acStats.profileSizeMm}</div>
            <div style={{ fontSize: '12px', fontWeight: 800, color: cyanAccent, fontFamily: 'var(--font-mono)' }}>
              {acStats.totalMetalonLinearM.toFixed(2)} m
            </div>
            <div style={{ fontSize: '8.5px', color: textSecondary }}>
              {acStats.totalMetalonPieces} peças • {acStats.metalonWeightKg.toFixed(2)} kg
            </div>
          </div>
          <div style={{ background: cardBg, padding: '6px 8px', borderRadius: '6px', border: isLight ? '1px solid #a7f3d0' : '1px solid rgba(16, 185, 129, 0.25)' }}>
            <div style={{ fontSize: '8.5px', color: textMuted }}>BARRAS ({barStandard.toUpperCase()})</div>
            <div style={{ fontSize: '12px', fontWeight: 800, color: emeraldAccent, fontFamily: 'var(--font-mono)' }}>
              {activePlan.length} un
            </div>
            <div style={{ fontSize: '8.5px', color: textSecondary }}>
              {activePlan[0]?.efficiencyPct ?? 0}% aprox.
            </div>
          </div>
          <div style={{ background: cardBg, padding: '6px 8px', borderRadius: '6px', border: cardBorder }}>
            <div style={{ fontSize: '8.5px', color: textMuted }}>ACM 6 MM</div>
            <div style={{ fontSize: '12px', fontWeight: 800, color: textPrimary, fontFamily: 'var(--font-mono)' }}>
              {acStats.totalAcmAreaM2.toFixed(2)} m²
            </div>
            <div style={{ fontSize: '8.5px', color: textSecondary }}>
              {acStats.totalAcmPieces} peça(s) • {acStats.acmWeightKg.toFixed(2)} kg
            </div>
          </div>
          <div style={{ background: cardBg, padding: '6px 8px', borderRadius: '6px', border: isLight ? '1px solid #fde68a' : '1px solid rgba(245, 158, 11, 0.3)' }}>
            <div style={{ fontSize: '8.5px', color: textMuted }}>PESO ESTRUTURA</div>
            <div style={{ fontSize: '12px', fontWeight: 800, color: amberAccent, fontFamily: 'var(--font-mono)' }}>
              {acStats.totalStructureWeightKg.toFixed(2)} kg
            </div>
            <div style={{ fontSize: '8.5px', color: textSecondary }}>
              Alumínio + ACM + Fix.
            </div>
          </div>
        </div>
      </div>

      {/* Otimizador Linear 1D das Barras de Metalon Alumínio 10×10 */}
      <div
        style={{
          padding: '10px 12px',
          background: cardBg,
          borderRadius: '8px',
          border: cardBorder,
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
          <strong style={{ fontSize: '11px', color: cyanAccent }}>
            ✂️ Aproveitamento de Corte — Barras de Alumínio {acStats.profileSizeMm}×{acStats.profileSizeMm} mm
          </strong>
          <div style={{ display: 'flex', gap: '4px' }}>
            {(['6m', '3m'] as const).map((std) => (
              <button
                key={std}
                type="button"
                className={`btn-compact ${barStandard === std ? 'active primary' : ''}`}
                onClick={() => setBarStandard(std)}
                style={{ fontSize: '9.5px', padding: '2px 8px', fontWeight: 700 }}
              >
                Barra {std}
              </button>
            ))}
          </div>
        </div>

        {activePlan.map((bar) => (
          <div key={bar.barIndex} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9.5px', color: textSecondary }}>
              <span>
                <strong>Barra #{bar.barIndex}</strong> ({bar.barLengthMm / 1000} m)
              </span>
              <span style={{ fontFamily: 'var(--font-mono)', color: textMuted }}>
                Usado: <strong style={{ color: cyanAccent }}>{bar.usedMm} mm</strong> • Sobra: <strong>{bar.wasteMm} mm</strong> ({bar.efficiencyPct}%)
              </span>
            </div>
            <div
              style={{
                display: 'flex',
                width: '100%',
                height: '20px',
                borderRadius: '4px',
                overflow: 'hidden',
                border: '1px solid rgba(148, 163, 184, 0.3)',
                background: '#0f172a',
              }}
            >
              {bar.segments.map((seg, sIdx) => {
                const widthPct = (seg.lengthMm / bar.barLengthMm) * 100;
                const isWaste = seg.label === 'Sobra Aproveitável';
                return (
                  <div
                    key={sIdx}
                    style={{
                      width: `${widthPct}%`,
                      background: seg.color,
                      borderRight: sIdx < bar.segments.length - 1 ? '1px solid rgba(2, 6, 23, 0.75)' : 'none',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '8px',
                      fontWeight: 800,
                      fontFamily: 'var(--font-mono)',
                      color: isWaste ? '#94a3b8' : '#020617',
                      overflow: 'hidden',
                      whiteSpace: 'nowrap',
                    }}
                    title={`${seg.label}: ${seg.lengthMm} mm`}
                  >
                    {widthPct >= 7 ? `${seg.lengthMm}` : ''}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Tabela de Cortes — Metalon Alumínio 10×10 */}
      <div
        style={{
          padding: '10px 12px',
          background: cardBg,
          borderRadius: '8px',
          border: cardBorder,
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
        }}
      >
        <strong style={{ fontSize: '11px', color: textPrimary }}>
          🔩 Lista de Cortes — Metalon Alumínio {acStats.profileSizeMm}×{acStats.profileSizeMm} × {acStats.wallThicknessMm.toFixed(1).replace('.', ',')} mm ({acStats.totalMetalonPieces} peças)
        </strong>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10px' }}>
          <thead>
            <tr style={{ color: textMuted, borderBottom: cardBorder, textAlign: 'left' }}>
              <th style={{ padding: '4px 4px' }}>Peça</th>
              <th style={{ padding: '4px 4px', textAlign: 'right' }}>Medida</th>
              <th style={{ padding: '4px 4px', textAlign: 'center' }}>Qtd</th>
              <th style={{ padding: '4px 4px', textAlign: 'right' }}>Linear</th>
              <th style={{ padding: '4px 4px', textAlign: 'right' }}>Peso</th>
            </tr>
          </thead>
          <tbody>
            {acStats.metalonItems.map((item) => (
              <tr key={item.id} style={{ borderBottom: rowBorder, color: textPrimary }}>
                <td style={{ padding: '5px 4px' }}>
                  <div style={{ fontWeight: 700 }}>{item.label}</div>
                  <div style={{ fontSize: '8.5px', color: textMuted }}>{item.notes}</div>
                </td>
                <td style={{ padding: '5px 4px', textAlign: 'right', fontFamily: 'var(--font-mono)', color: cyanAccent, fontWeight: 800, whiteSpace: 'nowrap' }}>
                  {item.lengthMm} mm
                </td>
                <td style={{ padding: '5px 4px', textAlign: 'center', fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                  {item.qty}×
                </td>
                <td style={{ padding: '5px 4px', textAlign: 'right', fontFamily: 'var(--font-mono)', color: textSecondary, whiteSpace: 'nowrap' }}>
                  {(item.totalLinearMm / 1000).toFixed(2)} m
                </td>
                <td style={{ padding: '5px 4px', textAlign: 'right', fontFamily: 'var(--font-mono)', color: amberAccent, whiteSpace: 'nowrap' }}>
                  {item.weightKg.toFixed(2)} kg
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Chapas de ACM 6 mm */}
      <div
        style={{
          padding: '10px 12px',
          background: cardBg,
          borderRadius: '8px',
          border: cardBorder,
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
          <strong style={{ fontSize: '11px', color: textPrimary }}>
            🛡️ Chapas de ACM 6 mm ({acStats.totalAcmPieces} peça(s) • {acStats.totalAcmAreaM2.toFixed(3)} m²)
          </strong>
          {onOpen2DOptimizer && (
            <button
              type="button"
              className="btn-compact"
              onClick={onOpen2DOptimizer}
              style={{ fontSize: '9px', padding: '2px 7px', fontWeight: 700 }}
            >
              🧩 Ver no Otimizador 2D
            </button>
          )}
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10px' }}>
          <thead>
            <tr style={{ color: textMuted, borderBottom: cardBorder, textAlign: 'left' }}>
              <th style={{ padding: '4px 4px' }}>Peça</th>
              <th style={{ padding: '4px 4px', textAlign: 'right' }}>Dimensões</th>
              <th style={{ padding: '4px 4px', textAlign: 'center' }}>Qtd</th>
              <th style={{ padding: '4px 4px', textAlign: 'right' }}>Peso</th>
            </tr>
          </thead>
          <tbody>
            {acStats.acmItems.map((item) => (
              <tr key={item.id} style={{ borderBottom: rowBorder, color: textPrimary }}>
                <td style={{ padding: '5px 4px' }}>
                  <div style={{ fontWeight: 700 }}>{item.label}</div>
                  <div style={{ fontSize: '8.5px', color: textMuted }}>{item.notes}</div>
                </td>
                <td style={{ padding: '5px 4px', textAlign: 'right', fontFamily: 'var(--font-mono)', color: cyanAccent, fontWeight: 800, whiteSpace: 'nowrap' }}>
                  {item.lengthMm}×{item.widthMm}×{item.thicknessMm} mm
                </td>
                <td style={{ padding: '5px 4px', textAlign: 'center', fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                  {item.qty}×
                </td>
                <td style={{ padding: '5px 4px', textAlign: 'right', fontFamily: 'var(--font-mono)', color: amberAccent, whiteSpace: 'nowrap' }}>
                  {item.weightKg.toFixed(2)} kg
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Ferragens e Fixação */}
      <div
        style={{
          padding: '10px 12px',
          background: cardBg,
          borderRadius: '8px',
          border: cardBorder,
          display: 'flex',
          flexDirection: 'column',
          gap: '5px',
        }}
      >
        <strong style={{ fontSize: '11px', color: textSecondary }}>
          🔧 Ferragens, Coxins e Vedação ({acStats.hardwareWeightKg.toFixed(2)} kg)
        </strong>
        {acStats.hardwareItems.map((hw, idx) => (
          <div
            key={idx}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '9.5px',
              padding: '4px 6px',
              background: cardAltBg,
              border: cardBorder,
              borderRadius: '5px',
              gap: '8px',
            }}
          >
            <div>
              <span style={{ fontWeight: 700, color: textPrimary }}>{hw.label}</span>
              <span style={{ color: textMuted, marginLeft: '6px' }}>• {hw.spec}</span>
            </div>
            <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, color: cyanAccent, whiteSpace: 'nowrap' }}>
              {hw.qty} {hw.unit}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
