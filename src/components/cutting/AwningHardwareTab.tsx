import React, { useState, useMemo } from 'react';
import { AwningConfig } from '../../types/awning';
import { extractAwningHardwareStats, AwningHardwareStats } from '../../utils/awningHardwareUtils';
import { useIsLightTheme } from '../../hooks/useAppTheme';

export interface AwningHardwareTabProps {
  awning: AwningConfig;
  flashToast?: (msg: string) => void;
  setPartsFilter?: (filter: any) => void;
  setViewMode?: (mode: any) => void;
}

export const AwningHardwareTab: React.FC<AwningHardwareTabProps> = ({
  awning,
  flashToast,
  setPartsFilter,
  setViewMode
}) => {
  const isLight = useIsLightTheme();
  const [barStandard, setBarStandard] = useState<'6m' | '3m'>('6m');
  const cardBg = isLight ? '#ffffff' : 'rgba(15, 23, 42, 0.75)';
  const cardAltBg = isLight ? '#f8fafc' : 'rgba(15, 23, 42, 0.65)';
  const cardSubBg = isLight ? '#f8fafc' : 'rgba(2, 6, 23, 0.6)';
  const cardBorder = isLight ? '1px solid #cbd5e1' : '1px solid rgba(148, 163, 184, 0.25)';
  const textPrimary = isLight ? '#0f172a' : '#f8fafc';
  const textSecondary = isLight ? '#334155' : '#cbd5e1';
  const textMuted = isLight ? '#475569' : '#94a3b8';
  const cyanAccent = isLight ? '#0284c7' : '#38bdf8';
  const amberAccent = isLight ? '#b45309' : '#fbbf24';
  const amberBorder = isLight ? '1px solid #f59e0b' : '1px solid rgba(245, 158, 11, 0.35)';
  const greenAccent = isLight ? '#059669' : '#4ade80';
  const emeraldAccent = isLight ? '#047857' : '#34d399';
  const purpleAccent = isLight ? '#7c3aed' : '#a78bfa';
  const rowBorder = isLight ? '1px solid #e2e8f0' : '1px solid rgba(255, 255, 255, 0.05)';

  const stats: AwningHardwareStats = useMemo(() => {
    // Para o toldo asa de morcego, o estojo é 1750mm e as barras são 1700mm para folga adequada dentro da bag e na estrutura
    const effectiveAwning = awning.type === 'batwing_270'
      ? { ...awning, lengthMm: Math.min(awning.lengthMm || 1750, 1750), extensionMm: Math.min(awning.extensionMm || 1700, 1700) }
      : awning;
    return extractAwningHardwareStats(effectiveAwning);
  }, [awning]);

  const activePlan = barStandard === '6m' ? stats.plan6m : stats.plan3m;

  const copyCuttingPlanToClipboard = () => {
    const lines = [
      `=== PLANO DE CORTE SEPARADO — FERRAGEM DO TOLDO OVERLAND (FIAT DOBLÒ) ===`,
      `Modelo: ${stats.typeLabel} | Lado: ${stats.sideLabel}`,
      `Comprimento Estojo: ${stats.lengthMm} mm | Extensão: ${stats.extensionMm} mm`,
      `Peças de Perfil: ${stats.totalProfilePieces} unidades | Metragem Linear Total: ${stats.totalLinearMeters} m`,
      `Peso Perfis: ${stats.profilesWeightKg} kg | Ferragens: ${stats.fittingsWeightKg} kg | Lona: ${stats.fabricWeightKg} kg | Peso Total: ${stats.totalAwningWeightKg} kg`,
      `Padrão de Barra Selecionado: Barras Comerciais de ${barStandard}`,
      `Total de Barras Necessárias: ${activePlan.length} barra(s) de ${barStandard}`,
      ``,
      `--- APROVEITAMENTO & MAPA DAS BARRAS COMERCIAIS (${barStandard}) ---`,
      ...activePlan.map((b) => {
        const cutsStr = b.segments
          .filter((s) => !s.isWaste)
          .map((s) => `${s.label} (${s.lengthMm}mm)`)
          .join(' + ');
        return `Barra #${b.barIndex} (${b.barLengthMm / 1000}m): [ ${cutsStr} ] | Sobra: ${b.wasteMm}mm | Aproveitamento: ${b.efficiencyPct}%`;
      }),
      ``,
      `--- PLANO DE CORTE DO TECIDO DA LONA (ALFAIATARIA TÉCNICA 2D) ---`,
      `Padrão: ${stats.fabricCut.patternType === 'batwing_sectors' ? '5 Gomos Radiais Articulados 270°' : 'Painel Retangular Único'}`,
      `Material: ${stats.fabricCut.fabricType} (${stats.fabricCut.color})`,
      `Medida Bruta de Corte: ${stats.fabricCut.cutWidthMm} × ${stats.fabricCut.cutLengthMm} mm (Margem de bainha dupla: ${stats.fabricCut.hemmingMarginMm}mm/borda)`,
      `Medida Acabada Instalada: ${stats.fabricCut.finishedWidthMm} × ${stats.fabricCut.finishedLengthMm} mm (Área útil: ${stats.fabricCut.netAreaM2} m²)`,
      stats.fabricCut.armWrapStrips
        ? `Tiras Envolventes (Sem Ilhoses): ${stats.fabricCut.armWrapStrips.totalStripsQty} tiras (${stats.fabricCut.armWrapStrips.roundStripsQty}× ${stats.fabricCut.armWrapStrips.roundStripWidthMm}×${stats.fabricCut.armWrapStrips.cutLengthMm}mm p/ Ø24mm + ${stats.fabricCut.armWrapStrips.fixedStripsQty}× ${stats.fabricCut.armWrapStrips.fixedStripWidthMm}×${stats.fabricCut.armWrapStrips.cutLengthMm}mm p/ 30×30mm) • Área tiras: ${stats.fabricCut.armWrapStrips.totalStripsAreaM2} m²`
        : `Ilhoses e Reforços: ${stats.fabricCut.eyeletsQty} ilhoses latão Ø12mm + ${stats.fabricCut.reinforcementPatchesQty} reforços triangulares em PVC náutico 650g/m²`,
      `Instruções de Costura: ${stats.fabricCut.hemmingInstructions}`,
      `Notas de Corte: ${stats.fabricCut.cuttingNotes}`,
      ``,
      `--- LISTA DETALHADA DE CORTES DOS PERFIS DE ALUMÍNIO ---`,
      ...stats.profileItems.map(
        (p, i) =>
          `${i + 1}. ${p.label}: ${p.qty}× ${p.lengthMm} mm (Total: ${p.totalLengthM} m • ${p.spec}) - Peso: ${p.totalWeightKg} kg\n   Função: ${p.purpose}`
      ),
      ``,
      `--- LISTA SEPARADA DE FERRAGENS, MANCAIS E ACESSÓRIOS ---`,
      ...stats.fittings.map((f) => `• ${f.label}: ${f.qty} ${f.unit} (${f.spec}) [${f.material}] - ${f.notes}`)
    ];

    navigator.clipboard.writeText(lines.join('\n'));
    flashToast?.(`✅ Plano de corte da ferragem do toldo copiado!`);
  };

  if (!awning.enabled) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, minHeight: 0, overflowY: 'auto' }}>
        <div
          style={{
            padding: '28px 16px',
            background: 'rgba(15, 23, 42, 0.75)',
            border: '1px dashed rgba(245, 158, 11, 0.35)',
            borderRadius: '8px',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '10px'
          }}
        >
          <span style={{ fontSize: '32px' }}>⛺</span>
          <div style={{ fontSize: '13px', fontWeight: 800, color: '#f59e0b' }}>
            Toldo Retrátil Desativado
          </div>
          <p style={{ margin: 0, fontSize: '11px', color: '#94a3b8', maxWidth: '380px', lineHeight: 1.5 }}>
            O toldo retrátil está desativado no menu da Doblò (aba Acessórios). Ative-o no menu da Doblò para gerar o plano de corte dos perfis e ferragens.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, minHeight: 0, overflowY: 'auto' }}>
      {/* 1. Header do Plano de Corte e Ações */}
      <div
        style={{
          padding: '10px 12px',
          background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.15), rgba(217, 119, 6, 0.22))',
          borderRadius: '8px',
          border: '1px solid rgba(245, 158, 11, 0.4)',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '22px' }}>⛺</span>
            <div>
              <strong style={{ fontSize: '12px', color: '#fbbf24' }}>
                PLANO DE CORTE DA FERRAGEM — {stats.typeLabel.toUpperCase()}
              </strong>
              <div style={{ fontSize: '10px', color: '#cbd5e1' }}>
                Configuração da Doblò • {stats.sideLabel} • Comprimento: {stats.lengthMm} mm • Extensão: {stats.extensionMm} mm
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            <button
              className="btn-compact"
              onClick={copyCuttingPlanToClipboard}
              style={{ fontSize: '9.5px', padding: '3px 8px', fontWeight: 700 }}
              title="Copiar relatório e lista de corte da ferragem do toldo"
            >
              📋 Copiar Plano
            </button>
            {setViewMode && setPartsFilter && (
              <button
                className="btn-compact primary"
                onClick={() => {
                  setPartsFilter('awning');
                  setViewMode('bars_lineup');
                }}
                style={{
                  fontSize: '9.5px',
                  padding: '3px 8px',
                  fontWeight: 800,
                  background: 'rgba(245, 158, 11, 0.25)',
                  borderColor: '#f59e0b',
                  color: '#fbbf24'
                }}
                title="Ver os perfis de alumínio do toldo alinhados na bancada 3D no solo"
              >
                📏 Ver no 3D
              </button>
            )}
          </div>
        </div>

        {/* Chips de Resumo Numérico */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
            gap: '6px',
            marginTop: '2px'
          }}
        >
          <div style={{ background: cardAltBg, border: cardBorder, padding: '5px 8px', borderRadius: '5px', fontSize: '10px' }}>
            <span style={{ color: textMuted }}>Perfis Cortados:</span>{' '}
            <strong style={{ color: textPrimary }}>{stats.totalProfilePieces} peças</strong>
          </div>
          <div style={{ background: cardAltBg, border: cardBorder, padding: '5px 8px', borderRadius: '5px', fontSize: '10px' }}>
            <span style={{ color: textMuted }}>Metragem Linear:</span>{' '}
            <strong style={{ color: cyanAccent }}>{stats.totalLinearMeters} m</strong>
          </div>
          <div style={{ background: cardAltBg, border: cardBorder, padding: '5px 8px', borderRadius: '5px', fontSize: '10px' }}>
            <span style={{ color: textMuted }}>Peso Perfis Alum.:</span>{' '}
            <strong style={{ color: amberAccent }}>{stats.profilesWeightKg} kg</strong>
          </div>
          <div style={{ background: cardAltBg, border: cardBorder, padding: '5px 8px', borderRadius: '5px', fontSize: '10px' }}>
            <span style={{ color: textMuted }}>Ferragens & Mancais:</span>{' '}
            <strong style={{ color: purpleAccent }}>{stats.fittingsWeightKg} kg</strong>
          </div>
          <div style={{ background: cardAltBg, border: cardBorder, padding: '5px 8px', borderRadius: '5px', fontSize: '10px' }}>
            <span style={{ color: textMuted }}>Peso Total Toldo:</span>{' '}
            <strong style={{ color: greenAccent }}>{stats.totalAwningWeightKg} kg</strong>
          </div>
        </div>
      </div>

      {/* 2. Seletor de Padrão de Barra & Diagrama Visual das Barras Fatiadas */}
      <div
        style={{
          background: cardBg,
          border: cardBorder,
          borderRadius: '8px',
          padding: '10px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
          <strong style={{ fontSize: '11.5px', color: textPrimary }}>
            📐 Diagrama de Corte Linear das Barras de Alumínio:
          </strong>
          <div style={{ display: 'flex', gap: '4px' }}>
            <button
              className={`btn-compact ${barStandard === '6m' ? 'active' : ''}`}
              onClick={() => setBarStandard('6m')}
              style={{
                fontSize: '9.5px',
                padding: '3px 8px',
                fontWeight: 800,
                background: barStandard === '6m' ? 'rgba(245, 158, 11, 0.3)' : undefined,
                borderColor: barStandard === '6m' ? '#f59e0b' : undefined,
                color: barStandard === '6m' ? '#fbbf24' : undefined
              }}
            >
              📦 Barra 6 Metros (Padrão Indústria)
            </button>
            <button
              className={`btn-compact ${barStandard === '3m' ? 'active' : ''}`}
              onClick={() => setBarStandard('3m')}
              style={{
                fontSize: '9.5px',
                padding: '3px 8px',
                fontWeight: 800,
                background: barStandard === '3m' ? 'rgba(245, 158, 11, 0.3)' : undefined,
                borderColor: barStandard === '3m' ? '#f59e0b' : undefined,
                color: barStandard === '3m' ? '#fbbf24' : undefined
              }}
            >
              📦 Barra 3 Metros (Varejo / Fácil Transporte)
            </button>
          </div>
        </div>

        {/* Barras fatiadas no corte */}
        {activePlan.map((bar) => (
          <div
            key={bar.barIndex}
            style={{
              background: 'rgba(2, 6, 23, 0.75)',
              border: '1px solid rgba(245, 158, 11, 0.25)',
              borderRadius: '6px',
              padding: '8px 10px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10.5px' }}>
              <span style={{ fontWeight: 800, color: '#fbbf24' }}>
                Barra #{bar.barIndex} ({bar.barLengthMm / 1000} m)
              </span>
              <span style={{ color: '#cbd5e1', fontSize: '10px' }}>
                Cortes: <strong>{bar.usedMm} mm</strong> • Sobra: <strong style={{ color: '#94a3b8' }}>{bar.wasteMm} mm</strong> • Aproveitamento:{' '}
                <strong style={{ color: bar.efficiencyPct >= 80 ? '#4ade80' : '#fbbf24' }}>{bar.efficiencyPct}%</strong>
              </span>
            </div>

            {/* Barra Gráfica de Cortes */}
            <div
              style={{
                height: '32px',
                width: '100%',
                background: '#0b1120',
                borderRadius: '6px',
                overflow: 'hidden',
                display: 'flex',
                border: '1px solid rgba(148, 163, 184, 0.3)',
                boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.5)'
              }}
            >
              {bar.segments.map((seg, sIdx) => (
                <div
                  key={sIdx}
                  style={{
                    width: `${seg.pct}%`,
                    height: '100%',
                    background: seg.isWaste ? 'repeating-linear-gradient(45deg, rgba(71,85,105,0.4), rgba(71,85,105,0.4) 6px, rgba(51,65,85,0.5) 6px, rgba(51,65,85,0.5) 12px)' : seg.color,
                    borderRight: sIdx < bar.segments.length - 1 ? '1.5px solid #0f172a' : 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '0 4px',
                    overflow: 'hidden',
                    whiteSpace: 'nowrap',
                    textOverflow: 'ellipsis',
                    transition: 'all 0.2s ease',
                    position: 'relative'
                  }}
                  title={`${seg.label}: ${seg.lengthMm} mm (${seg.pct}%)`}
                >
                  <span
                    style={{
                      fontSize: '9.5px',
                      fontWeight: 800,
                      color: seg.isWaste ? '#94a3b8' : '#0f172a',
                      textShadow: seg.isWaste ? 'none' : '0 1px 2px rgba(255,255,255,0.4)',
                      letterSpacing: '-0.2px'
                    }}
                  >
                    {seg.lengthMm} mm
                  </span>
                </div>
              ))}
            </div>

            {/* Legenda dos cortes desta barra */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', fontSize: '9.5px', color: '#cbd5e1' }}>
              {bar.segments.map((seg, sIdx) => (
                <div key={sIdx} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span
                    style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '2px',
                      background: seg.color,
                      display: 'inline-block'
                    }}
                  />
                  <span>
                    {seg.label} (<strong>{seg.lengthMm} mm</strong>)
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* 3. Tabela Detalhada de Cortes dos Perfis de Alumínio */}
      <div
        style={{
          background: cardBg,
          border: cardBorder,
          borderRadius: '8px',
          padding: '10px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong style={{ fontSize: '11.5px', color: textPrimary }}>
            📋 Lista Executiva de Cortes dos Perfis de Alumínio:
          </strong>
          <span style={{ fontSize: '10px', color: textMuted }}>
            Total: {stats.profileItems.length} tipos de perfis • {stats.totalProfilePieces} cortes no total
          </span>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10px', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: cardBorder, color: textMuted }}>
                <th style={{ padding: '6px 8px' }}>Peça / Função</th>
                <th style={{ padding: '6px 8px' }}>Perfil / Bitola</th>
                <th style={{ padding: '6px 8px', textAlign: 'center' }}>Qtd</th>
                <th style={{ padding: '6px 8px', textAlign: 'right' }}>Comprimento</th>
                <th style={{ padding: '6px 8px', textAlign: 'right' }}>Total (m)</th>
                <th style={{ padding: '6px 8px', textAlign: 'right' }}>Peso Total</th>
              </tr>
            </thead>
            <tbody>
              {stats.profileItems.map((p) => (
                <tr key={p.key} style={{ borderBottom: rowBorder }}>
                  <td style={{ padding: '6px 8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span
                        style={{
                          width: '9px',
                          height: '9px',
                          borderRadius: '2px',
                          background: p.color,
                          display: 'inline-block',
                          flexShrink: 0
                        }}
                      />
                      <div>
                        <strong style={{ color: textPrimary }}>{p.label}</strong>
                        <div style={{ fontSize: '9px', color: textMuted }}>{p.purpose}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: '6px 8px', color: textSecondary }}>{p.spec}</td>
                  <td style={{ padding: '6px 8px', textAlign: 'center', fontWeight: 800, color: amberAccent }}>
                    {p.qty} un
                  </td>
                  <td style={{ padding: '6px 8px', textAlign: 'right', fontWeight: 700, color: cyanAccent }}>
                    {p.lengthMm} mm
                  </td>
                  <td style={{ padding: '6px 8px', textAlign: 'right', color: '#cbd5e1' }}>{p.totalLengthM} m</td>
                  <td style={{ padding: '6px 8px', textAlign: 'right', color: '#4ade80' }}>{p.totalWeightKg} kg</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. Plano de Corte do Tecido da Lona (Alfaiataria Técnica 2D) */}
      <div
        style={{
          background: isLight ? '#ffffff' : 'linear-gradient(135deg, rgba(15, 23, 42, 0.85), rgba(30, 41, 59, 0.75))',
          border: amberBorder,
          borderRadius: '8px',
          padding: '12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '18px' }}>✂️</span>
            <div>
              <strong style={{ fontSize: '12px', color: amberAccent }}>
                Plano de Corte do Tecido da Lona (Padrão de Alfaiataria 2D)
              </strong>
              <div style={{ fontSize: '10px', color: textMuted }}>
                {stats.fabricCut.patternType === 'continuous'
                  ? 'Peça Única Contínua (Monobloco 270°) • Sem Emendas Radiais'
                  : stats.fabricCut.patternType === 'batwing_sectors'
                  ? '5 Gomos Radiais Articulados • Leque 270°'
                  : 'Painel Retangular Único • Toldo Dobrável 2 Pivôs'}
              </div>
            </div>
          </div>
          <span
            style={{
              fontSize: '10px',
              padding: '2px 8px',
              borderRadius: '999px',
              background: isLight ? '#fef3c7' : 'rgba(245, 158, 11, 0.15)',
              border: '1px solid #f59e0b',
              color: amberAccent,
              fontWeight: 800
            }}
          >
            {stats.fabricCut.cutWidthMm} × {stats.fabricCut.cutLengthMm} mm (Corte Bruto)
          </span>
        </div>

        {/* Grade de Especificações do Corte */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '8px',
            fontSize: '10px'
          }}
        >
          <div style={{ background: cardSubBg, padding: '8px', borderRadius: '6px', border: cardBorder }}>
            <span style={{ color: textMuted, display: 'block', fontSize: '9px' }}>MEDIDA BRUTA DE CORTE</span>
            <strong style={{ color: textPrimary, fontSize: '12px' }}>
              {stats.fabricCut.cutWidthMm} × {stats.fabricCut.cutLengthMm} mm
            </strong>
            <span style={{ color: amberAccent, fontSize: '9px', display: 'block', marginTop: '2px' }}>
              Margem de bainha: +{stats.fabricCut.hemmingMarginMm * 2}mm (+{stats.fabricCut.hemmingMarginMm}mm/borda)
            </span>
          </div>

          <div style={{ background: cardSubBg, padding: '8px', borderRadius: '6px', border: cardBorder }}>
            <span style={{ color: textMuted, display: 'block', fontSize: '9px' }}>MEDIDA NOMINAL ACABADA</span>
            <strong style={{ color: cyanAccent, fontSize: '12px' }}>
              {stats.fabricCut.finishedWidthMm} × {stats.fabricCut.finishedLengthMm} mm
            </strong>
            <span style={{ color: textMuted, fontSize: '9px', display: 'block', marginTop: '2px' }}>
              Área Sombreada: {stats.fabricCut.netAreaM2} m² (Bruta: {stats.fabricCut.grossAreaM2} m²)
            </span>
          </div>

          <div style={{ background: cardSubBg, padding: '8px', borderRadius: '6px', border: cardBorder }}>
            <span style={{ color: textMuted, display: 'block', fontSize: '9px' }}>
              {stats.fabricCut.armWrapStrips ? 'TIRAS ENVOLVENTES (2×/TUBO)' : 'ILHOSES E REFORÇOS'}
            </span>
            <strong style={{ color: purpleAccent, fontSize: '12px' }}>
              {stats.fabricCut.armWrapStrips
                ? `${stats.fabricCut.armWrapStrips.totalStripsQty}× Tiras (${stats.fabricCut.armWrapStrips.roundStripsQty}× ${stats.fabricCut.armWrapStrips.roundStripWidthMm}mm + ${stats.fabricCut.armWrapStrips.fixedStripsQty}× ${stats.fabricCut.armWrapStrips.fixedStripWidthMm}mm)`
                : `${stats.fabricCut.eyeletsQty}× Latão Ø12mm • ${stats.fabricCut.reinforcementPatchesQty}× Reforços PVC`}
            </strong>
            <span style={{ color: textMuted, fontSize: '9px', display: 'block', marginTop: '2px' }}>
              {stats.fabricCut.armWrapStrips
                ? `Superior + Inferior envolvem os tubos (abas ${stats.fabricCut.armWrapStrips.seamFlangeMm}mm, ${stats.fabricCut.armWrapStrips.totalStripsAreaM2} m²)`
                : 'Reforços triangulares soldados/costurados nos cantos'}
            </span>
          </div>

          <div style={{ background: cardSubBg, padding: '8px', borderRadius: '6px', border: cardBorder }}>
            <span style={{ color: textMuted, display: 'block', fontSize: '9px' }}>TECIDO & GRAMATURA</span>
            <strong style={{ color: emeraldAccent, fontSize: '11px' }}>
              {stats.fabricCut.fabricType}
            </strong>
            <span style={{ color: textMuted, fontSize: '9px', display: 'block', marginTop: '2px' }}>
              Cor: {stats.fabricCut.color} • Impermeável PU 3000mm
            </span>
          </div>
        </div>

        {/* Instruções de Costura e Alfaiataria */}
        <div
          style={{
            background: cardSubBg,
            borderLeft: '3px solid #f59e0b',
            borderRadius: '4px',
            padding: '8px 10px',
            fontSize: '9.5px',
            color: textSecondary,
            display: 'flex',
            flexDirection: 'column',
            gap: '4px'
          }}
        >
          <div>
            <strong style={{ color: amberAccent }}>Instruções de Bainha e Costura: </strong>
            {stats.fabricCut.hemmingInstructions}
          </div>
          <div>
            <strong style={{ color: cyanAccent }}>Guia de Corte: </strong>
            {stats.fabricCut.cuttingNotes}
          </div>
        </div>

        {/* ─── 4.0 DESENHO TÉCNICO VISUAL DO MOLDE / CORTE DA LONA 2D ─── */}
        <div
          style={{
            background: 'radial-gradient(ellipse at center, rgba(30, 41, 59, 0.95) 0%, rgba(15, 23, 42, 0.98) 100%)',
            border: '1px solid rgba(245, 158, 11, 0.4)',
            borderRadius: '8px',
            padding: '10px 12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            marginTop: '4px'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '4px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '16px' }}>📐</span>
              <strong style={{ fontSize: '11px', color: '#fbbf24' }}>
                Desenho Técnico do Padrão de Corte da Lona ({stats.fabricCut.patternType === 'continuous' ? 'Monobloco 270° em Peça Única' : stats.fabricCut.patternType === 'batwing_sectors' ? `Gomo Trapezoidal ${stats.fabricCut.sectorAngleDeg ?? 67}°` : 'Painel Retangular Reto'})
              </strong>
            </div>
            <span style={{ fontSize: '9.5px', color: '#94a3b8' }}>
              {stats.fabricCut.patternType === 'continuous'
                ? '5 Braços Radiais • 4 Setores Unidos • Zero Emendas no Corpo'
                : stats.fabricCut.patternType === 'batwing_sectors'
                  ? `${stats.fabricCut.sectorCount ?? 4} Gomos Avulsos Borda-a-Borda c/ Costura ${stats.fabricCut.seamAllowanceMm ?? 30}mm`
                  : 'Corte Retilíneo c/ Bainha 40mm'}
            </span>
          </div>

          <div
            style={{
              width: '100%',
              minHeight: '220px',
              background: '#090d16',
              borderRadius: '6px',
              border: '1px solid rgba(148, 163, 184, 0.2)',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '8px',
              position: 'relative'
            }}
          >
            {stats.fabricCut.patternType === 'continuous' ? (
              <svg viewBox="0 0 540 260" style={{ width: '100%', height: 'auto', maxHeight: '250px' }}>
                {/* Linhas de Grade de Apoio */}
                <defs>
                  <pattern id="awningGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                    <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(255, 255, 255, 0.03)" strokeWidth="0.8" />
                  </pattern>
                </defs>
                <rect width="540" height="260" fill="url(#awningGrid)" />

                {/* Bounding box de corte bruto no rolo de tecido */}
                <rect x="70" y="15" width="400" height="230" fill="none" stroke="rgba(245, 158, 11, 0.25)" strokeWidth="1" strokeDasharray="5,4" rx="4" />
                <text x="75" y="28" fill="#64748b" fontSize="8" fontWeight="700">
                  Área Bruta de Enfestamento: {stats.fabricCut.cutWidthMm} × {stats.fabricCut.cutLengthMm} mm
                </text>

                {/* Lona Monobloco 270° — Peça Única Inteiriça */}
                {/* Centro / Apex do Mancal em (285, 130), Raio R = 100 */}
                <polygon
                  points="285,130 285,30 192,68 185,168 250,225 385,130"
                  fill="rgba(245, 158, 11, 0.18)"
                  stroke="#f59e0b"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />

                {/* Bainha Dupla Perimetral 40mm (Linha Tracejada Laranja) */}
                <polygon
                  points="285,130 285,34 195,71 189,165 249,220 380,130"
                  fill="none"
                  stroke="#ea580c"
                  strokeWidth="1.2"
                  strokeDasharray="4,2.5"
                />

                {/* 5 Fitas Passadeiras Radiais Costuradas na Face Inferior */}
                <line x1="285" y1="130" x2="285" y2="30" stroke="#fbbf24" strokeWidth="2" strokeDasharray="5,3" />
                <line x1="285" y1="130" x2="192" y2="68" stroke="#fbbf24" strokeWidth="2" strokeDasharray="5,3" />
                <line x1="285" y1="130" x2="185" y2="168" stroke="#fbbf24" strokeWidth="2" strokeDasharray="5,3" />
                <line x1="285" y1="130" x2="250" y2="225" stroke="#fbbf24" strokeWidth="2" strokeDasharray="5,3" />
                <line x1="285" y1="130" x2="385" y2="130" stroke="#fbbf24" strokeWidth="2" strokeDasharray="5,3" />

                {/* Ilhoses de Latão nos Terminais dos 5 Braços Radiais */}
                <circle cx="285" cy="30" r="4" fill="#fbbf24" stroke="#0f172a" strokeWidth="1.2" />
                <circle cx="192" cy="68" r="4" fill="#fbbf24" stroke="#0f172a" strokeWidth="1.2" />
                <circle cx="185" cy="168" r="4" fill="#fbbf24" stroke="#0f172a" strokeWidth="1.2" />
                <circle cx="250" cy="225" r="4" fill="#fbbf24" stroke="#0f172a" strokeWidth="1.2" />
                <circle cx="385" cy="130" r="4" fill="#fbbf24" stroke="#0f172a" strokeWidth="1.2" />

                {/* Reforço de Vértice / Mancal em PVC Náutico Vermelho */}
                <circle cx="285" cy="130" r="14" fill="rgba(239, 68, 68, 0.45)" stroke="#ef4444" strokeWidth="1.5" />
                <circle cx="285" cy="130" r="3" fill="#ffffff" />
                <text x="295" y="118" fill="#ef4444" fontSize="7.5" fontWeight="800">
                  Pivô Central Ø300mm
                </text>

                {/* Rótulos dos 4 Gomos Interligados na Peça Única */}
                <text x="235" y="65" fill="#fef08a" fontSize="8.5" fontWeight="800" textAnchor="middle">
                  Gomo #1 (67.5°)
                </text>
                <text x="180" y="115" fill="#fef08a" fontSize="8.5" fontWeight="800" textAnchor="middle">
                  Gomo #2 (67.5°)
                </text>
                <text x="208" y="188" fill="#fef08a" fontSize="8.5" fontWeight="800" textAnchor="middle">
                  Gomo #3 (67.5°)
                </text>
                <text x="315" y="195" fill="#fef08a" fontSize="8.5" fontWeight="800" textAnchor="middle">
                  Gomo #4 (67.5°)
                </text>

                {/* Nomes das Passadeiras dos Braços */}
                <text x="290" y="45" fill="#fbbf24" fontSize="7.5" fontWeight="700">Passadeira #1 (Longitudinal)</text>
                <text x="140" y="65" fill="#fbbf24" fontSize="7.5" fontWeight="700" textAnchor="end">Passadeira #2</text>
                <text x="135" y="172" fill="#fbbf24" fontSize="7.5" fontWeight="700" textAnchor="end">Passadeira #3 (Central Solo)</text>
                <text x="250" y="240" fill="#fbbf24" fontSize="7.5" fontWeight="700" textAnchor="middle">Passadeira #4</text>
                <text x="395" y="133" fill="#fbbf24" fontSize="7.5" fontWeight="700">Passadeira #5 (Traseira)</text>

                {/* Arco de 270° e Cota do Raio */}
                <path d="M 320 130 A 35 35 0 1 1 285 95" fill="none" stroke="#10b981" strokeWidth="1.5" strokeDasharray="3,2" />
                <text x="330" y="98" fill="#10b981" fontSize="8.5" fontWeight="800">
                  Arco 270° Inteiriço
                </text>

                {/* Badge Inferior */}
                <rect x="180" y="2" width="220" height="18" rx="4" fill="rgba(2, 132, 199, 0.35)" stroke="#38bdf8" strokeWidth="1" />
                <text x="290" y="14" fill="#ffffff" fontSize="8.5" fontWeight="800" textAnchor="middle">
                  TOLDO INTEIRO 270° MONOBLOCO (1 PEÇA CONTÍNUA)
                </text>
              </svg>
            ) : stats.fabricCut.patternType === 'batwing_sectors' ? (
              <svg viewBox="0 0 540 240" style={{ width: '100%', height: 'auto', maxHeight: '230px' }}>
                <rect width="540" height="240" fill="#090d16" />
                <polygon points="270,30 170,210 370,210" fill="rgba(245, 158, 11, 0.2)" stroke="#f59e0b" strokeWidth="2" />
                <line x1="270" y1="45" x2="185" y2="202" stroke="#ea580c" strokeWidth="1.2" strokeDasharray="4,2.5" />
                <line x1="270" y1="45" x2="355" y2="202" stroke="#ea580c" strokeWidth="1.2" strokeDasharray="4,2.5" />
                <line x1="185" y1="202" x2="355" y2="202" stroke="#ea580c" strokeWidth="1.2" strokeDasharray="4,2.5" />
                <circle cx="270" cy="30" r="10" fill="rgba(239, 68, 68, 0.45)" stroke="#ef4444" strokeWidth="1.2" />
                <text x="270" y="125" fill="#fef08a" fontSize="10" fontWeight="800" textAnchor="middle">
                  Molde de 1 Gomo Radial ({stats.fabricCut.sectorAngleDeg ?? 67}°) • Cortar {stats.fabricCut.sectorCount ?? 4} peças
                </text>
                <text x="270" y="145" fill="#38bdf8" fontSize="8.5" textAnchor="middle">
                  Base: {stats.fabricCut.finishedWidthMm}mm • Pivô: {stats.fabricCut.innerChordMm ?? 9}mm • Lado: {stats.fabricCut.radialEdgeMm ?? stats.fabricCut.finishedLengthMm}mm
                </text>
                <text x="270" y="162" fill="#94a3b8" fontSize="8" textAnchor="middle">
                  Fixação borda-a-borda em tubos Ø{((stats.fabricCut.armRadiusMm ?? 12) * 2)}mm (degrau {stats.fabricCut.armPitchYMm ?? 26}mm no pivô)
                </text>
              </svg>
            ) : (
              <svg viewBox="0 0 540 240" style={{ width: '100%', height: 'auto', maxHeight: '230px' }}>
                <rect width="540" height="240" fill="#090d16" />
                <rect x="80" y="40" width="380" height="160" fill="rgba(56, 189, 248, 0.2)" stroke="#38bdf8" strokeWidth="2" rx="4" />
                <rect x="90" y="50" width="360" height="140" fill="none" stroke="#f59e0b" strokeWidth="1.2" strokeDasharray="4,2.5" rx="3" />
                <text x="270" y="115" fill="#f8fafc" fontSize="11" fontWeight="800" textAnchor="middle">
                  Painel Retangular Único ({stats.fabricCut.cutWidthMm} × {stats.fabricCut.cutLengthMm} mm)
                </text>
                <text x="270" y="135" fill="#f59e0b" fontSize="9" textAnchor="middle">
                  Bainha Perimetral Dupla 40mm
                </text>
              </svg>
            )}
          </div>
        </div>
      </div>

      {/* 4.1 Tabela Executiva de Peças e Moldes de Corte do Tecido */}
        <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: '11px', color: '#38bdf8' }}>
              ✂️ Lista Executiva de Peças e Moldes do Tecido ({stats.fabricCut.patternType === 'continuous' ? '1 Lona Contínua 270° + 5 Fitas Passadeiras + Reforços' : stats.fabricCut.patternType === 'batwing_sectors' ? `${stats.fabricCut.sectorCount ?? 4} Gomos Radiais + Reforço` : '1 Painel Principal + 4 Reforços'}):
            </strong>
            {setViewMode && setPartsFilter && (
              <button
                className="btn-compact primary"
                onClick={() => {
                  setPartsFilter('awning');
                  setViewMode('bars_lineup');
                }}
                style={{ fontSize: '9px', padding: '2px 8px', fontWeight: 700 }}
                title="Visualizar as peças de tecido lado a lado na bancada 3D no solo"
              >
                🛠️ Ver Tecido na Bancada 3D
              </button>
            )}
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '9.5px', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(148, 163, 184, 0.25)', color: '#94a3b8' }}>
                  <th style={{ padding: '5px 8px' }}>#</th>
                  <th style={{ padding: '5px 8px' }}>Peça / Molde</th>
                  <th style={{ padding: '5px 8px' }}>Corte Bruto (Tesoura)</th>
                  <th style={{ padding: '5px 8px' }}>Medida Acabada</th>
                  <th style={{ padding: '5px 8px' }}>Margens de Costura</th>
                  <th style={{ padding: '5px 8px', textAlign: 'center' }}>Qtd</th>
                  <th style={{ padding: '5px 8px' }}>Material</th>
                </tr>
              </thead>
              <tbody>
                {stats.fabricCut.patternType === 'continuous' ? (
                  <>
                    <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                      <td style={{ padding: '5px 8px', color: '#94a3b8' }}>1</td>
                      <td style={{ padding: '5px 8px', fontWeight: 700, color: '#f8fafc' }}>
                        Lona Principal 270° (Peça Única Contínua - Monobloco)
                      </td>
                      <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>
                        Raio R = {stats.fabricCut.cutLengthMm} mm (Arco 270°)
                      </td>
                      <td style={{ padding: '5px 8px', color: '#38bdf8' }}>
                        Raio R = {stats.fabricCut.finishedLengthMm} mm ({stats.fabricCut.netAreaM2} m²)
                      </td>
                      <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>
                        Bainha perimetral dupla 40mm (zero costuras no corpo da lona)
                      </td>
                      <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                        1 un
                      </td>
                      <td style={{ padding: '5px 8px', color: '#34d399' }}>
                        Tecido Acrílico Náutico
                      </td>
                    </tr>
                    {[1, 2, 3, 4, 5].map((idx) => (
                      <tr key={`passadeira-${idx}`} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                        <td style={{ padding: '5px 8px', color: '#94a3b8' }}>{1 + idx}</td>
                        <td style={{ padding: '5px 8px', fontWeight: 700, color: '#38bdf8' }}>
                          Fita Passadeira / Túnel do Braço Radial #{idx}
                        </td>
                        <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>
                          1650 × 40 mm
                        </td>
                        <td style={{ padding: '5px 8px', color: '#38bdf8' }}>
                          1650 × 40 mm
                        </td>
                        <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>
                          Costurada na face inferior da lona para encaixe do braço
                        </td>
                        <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                          1 un
                        </td>
                        <td style={{ padding: '5px 8px', color: '#94a3b8' }}>
                          Fita Poliéster / Tecido Acrílico
                        </td>
                      </tr>
                    ))}
                    <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                      <td style={{ padding: '5px 8px', color: '#94a3b8' }}>7</td>
                      <td style={{ padding: '5px 8px', fontWeight: 700, color: '#f87171' }}>
                        Reforço do Pivô Central (Vértice 270°)
                      </td>
                      <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>
                        Ø 300 mm (Raio 150 mm)
                      </td>
                      <td style={{ padding: '5px 8px', color: '#38bdf8' }}>
                        Setor 270° R = 150 mm
                      </td>
                      <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>
                        Costura circular reforçada no ponto de maior tensão mecânica
                      </td>
                      <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                        1 un
                      </td>
                      <td style={{ padding: '5px 8px', color: '#f87171' }}>
                        PVC Náutico 650g/m²
                      </td>
                    </tr>
                    {stats.fabricCut.coverCut && (
                      <>
                        <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                          <td style={{ padding: '5px 8px', color: '#94a3b8' }}>8</td>
                          <td style={{ padding: '5px 8px', fontWeight: 700, color: '#cbd5e1' }}>
                            Capa do Toldo — Corpo Principal
                          </td>
                          <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>
                            {stats.fabricCut.coverCut.bodyCutWidthMm} × {stats.fabricCut.coverCut.bodyCutLengthMm} mm
                          </td>
                          <td style={{ padding: '5px 8px', color: '#38bdf8' }}>
                            Estojo {stats.fabricCut.coverCut.caseWidthMm}×{stats.fabricCut.coverCut.caseHeightMm}×{stats.fabricCut.coverCut.caseLengthMm}mm
                          </td>
                          <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>
                            Aba cobre-zíper 50mm + Zíper nº 10 ({stats.fabricCut.coverCut.zipperLengthMm}mm)
                          </td>
                          <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                            1 un
                          </td>
                          <td style={{ padding: '5px 8px', color: '#94a3b8' }}>
                            Lona PVC 1000D Preta
                          </td>
                        </tr>
                        <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                          <td style={{ padding: '5px 8px', color: '#94a3b8' }}>9</td>
                          <td style={{ padding: '5px 8px', fontWeight: 700, color: '#cbd5e1' }}>
                            Capa do Toldo — Tampas Laterais
                          </td>
                          <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>
                            {stats.fabricCut.coverCut.endCapCutWidthMm} × {stats.fabricCut.coverCut.endCapCutHeightMm} mm
                          </td>
                          <td style={{ padding: '5px 8px', color: '#38bdf8' }}>
                            {stats.fabricCut.coverCut.caseWidthMm} × {stats.fabricCut.coverCut.caseHeightMm} mm
                          </td>
                          <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>
                            Costura 20mm nas 4 bordas
                          </td>
                          <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                            {stats.fabricCut.coverCut.endCapsQty} un
                          </td>
                          <td style={{ padding: '5px 8px', color: '#94a3b8' }}>
                            Lona PVC 1000D Preta
                          </td>
                        </tr>
                      </>
                    )}
                    <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                      <td style={{ padding: '5px 8px', color: '#94a3b8' }}>8</td>
                      <td style={{ padding: '5px 8px', fontWeight: 700, color: '#f87171' }}>
                        Reforços das Ponteiras dos Braços (Ilhoses)
                      </td>
                      <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>
                        100 × 100 mm (5 unidades)
                      </td>
                      <td style={{ padding: '5px 8px', color: '#38bdf8' }}>
                        100 × 100 mm
                      </td>
                      <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>
                        Pesponto duplo nos 5 vértices de ancoragem das estacas
                      </td>
                      <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                        5 un
                      </td>
                      <td style={{ padding: '5px 8px', color: '#f87171' }}>
                        PVC Náutico 650g/m²
                      </td>
                    </tr>
                    {stats.fabricCut.coverCut && (
                      <>
                        <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                          <td style={{ padding: '5px 8px', color: '#94a3b8' }}>8</td>
                          <td style={{ padding: '5px 8px', fontWeight: 700, color: '#cbd5e1' }}>
                            Capa do Toldo — Corpo Principal
                          </td>
                          <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>
                            {stats.fabricCut.coverCut.bodyCutWidthMm} × {stats.fabricCut.coverCut.bodyCutLengthMm} mm
                          </td>
                          <td style={{ padding: '5px 8px', color: '#38bdf8' }}>
                            Estojo {stats.fabricCut.coverCut.caseWidthMm}×{stats.fabricCut.coverCut.caseHeightMm}×{stats.fabricCut.coverCut.caseLengthMm}mm
                          </td>
                          <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>
                            Aba cobre-zíper 50mm + Zíper nº 10 ({stats.fabricCut.coverCut.zipperLengthMm}mm)
                          </td>
                          <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                            1 un
                          </td>
                          <td style={{ padding: '5px 8px', color: '#94a3b8' }}>
                            Lona PVC 1000D Preta
                          </td>
                        </tr>
                        <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                          <td style={{ padding: '5px 8px', color: '#94a3b8' }}>9</td>
                          <td style={{ padding: '5px 8px', fontWeight: 700, color: '#cbd5e1' }}>
                            Capa do Toldo — Tampas Laterais
                          </td>
                          <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>
                            {stats.fabricCut.coverCut.endCapCutWidthMm} × {stats.fabricCut.coverCut.endCapCutHeightMm} mm
                          </td>
                          <td style={{ padding: '5px 8px', color: '#38bdf8' }}>
                            {stats.fabricCut.coverCut.caseWidthMm} × {stats.fabricCut.coverCut.caseHeightMm} mm
                          </td>
                          <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>
                            Costura 20mm nas 4 bordas
                          </td>
                          <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                            {stats.fabricCut.coverCut.endCapsQty} un
                          </td>
                          <td style={{ padding: '5px 8px', color: '#94a3b8' }}>
                            Lona PVC 1000D Preta
                          </td>
                        </tr>
                      </>
                    )}
                  </>
                ) : stats.fabricCut.patternType === 'batwing_sectors' ? (
                  <>
                    {[1, 2, 3, 4].map((idx) => (
                      <tr key={idx} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                        <td style={{ padding: '5px 8px', color: '#94a3b8' }}>{idx}</td>
                        <td style={{ padding: '5px 8px', fontWeight: 700, color: '#f8fafc' }}>
                          Gomo Radial #{idx} (Setor {stats.fabricCut.sectorAngleDeg ?? 67}°)
                        </td>
                        <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>
                          {stats.fabricCut.cutWidthMm} × {stats.fabricCut.cutLengthMm} mm
                        </td>
                        <td style={{ padding: '5px 8px', color: '#38bdf8' }}>
                          Base {stats.fabricCut.finishedWidthMm}mm • Lado {stats.fabricCut.radialEdgeMm ?? stats.fabricCut.finishedLengthMm}mm
                        </td>
                        <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>
                          Bainha 40mm + Costura nas tiras
                        </td>
                        <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                          1 un
                        </td>
                        <td style={{ padding: '5px 8px', color: '#34d399' }}>
                          Tecido Acrílico Náutico
                        </td>
                      </tr>
                    ))}
                    {stats.fabricCut.armWrapStrips && (
                      <>
                        <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                          <td style={{ padding: '5px 8px', color: '#94a3b8' }}>5</td>
                          <td style={{ padding: '5px 8px', fontWeight: 700, color: '#fbbf24' }}>
                            Tiras Envolventes Tubos Ø24mm (Superior + Inferior)
                          </td>
                          <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>
                            {stats.fabricCut.armWrapStrips.roundStripWidthMm} × {stats.fabricCut.armWrapStrips.cutLengthMm} mm
                          </td>
                          <td style={{ padding: '5px 8px', color: '#38bdf8' }}>
                            {stats.fabricCut.armWrapStrips.roundArcMm}mm arco + 2×{stats.fabricCut.armWrapStrips.seamFlangeMm}mm abas • {stats.fabricCut.armWrapStrips.finishedLengthMm}mm
                          </td>
                          <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>
                            Bainha {stats.fabricCut.armWrapStrips.endHemMarginMm}mm pontas + Costura dupla abas
                          </td>
                          <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                            {stats.fabricCut.armWrapStrips.roundStripsQty} un
                          </td>
                          <td style={{ padding: '5px 8px', color: '#34d399' }}>
                            Tecido Acrílico Náutico
                          </td>
                        </tr>
                        <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                          <td style={{ padding: '5px 8px', color: '#94a3b8' }}>6</td>
                          <td style={{ padding: '5px 8px', fontWeight: 700, color: '#fbbf24' }}>
                            Tiras Envolventes Barra 30×30mm (Superior + Inferior)
                          </td>
                          <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>
                            {stats.fabricCut.armWrapStrips.fixedStripWidthMm} × {stats.fabricCut.armWrapStrips.cutLengthMm} mm
                          </td>
                          <td style={{ padding: '5px 8px', color: '#38bdf8' }}>
                            {stats.fabricCut.armWrapStrips.fixedArcMm}mm ½ perím. + 2×{stats.fabricCut.armWrapStrips.seamFlangeMm}mm abas • {stats.fabricCut.armWrapStrips.finishedLengthMm}mm
                          </td>
                          <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>
                            Bainha {stats.fabricCut.armWrapStrips.endHemMarginMm}mm pontas + Costura dupla abas
                          </td>
                          <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                            {stats.fabricCut.armWrapStrips.fixedStripsQty} un
                          </td>
                          <td style={{ padding: '5px 8px', color: '#34d399' }}>
                            Tecido Acrílico Náutico
                          </td>
                        </tr>
                      </>
                    )}
                    <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                      <td style={{ padding: '5px 8px', color: '#94a3b8' }}>7</td>
                      <td style={{ padding: '5px 8px', fontWeight: 700, color: '#f87171' }}>
                        Reforço do Pivô Central
                      </td>
                      <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>
                        140 × 70 mm
                      </td>
                      <td style={{ padding: '5px 8px', color: '#38bdf8' }}>
                        Cunha 140 × 70 mm
                      </td>
                      <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>
                        Sem bainha (Solda / Pesponto)
                      </td>
                      <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                        1 un
                      </td>
                      <td style={{ padding: '5px 8px', color: '#f87171' }}>
                        PVC Náutico 650g/m²
                      </td>
                    </tr>
                    {stats.fabricCut.coverCut && (
                      <>
                        <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                          <td style={{ padding: '5px 8px', color: '#94a3b8' }}>8</td>
                          <td style={{ padding: '5px 8px', fontWeight: 700, color: '#cbd5e1' }}>
                            Capa do Toldo — Corpo Principal
                          </td>
                          <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>
                            {stats.fabricCut.coverCut.bodyCutWidthMm} × {stats.fabricCut.coverCut.bodyCutLengthMm} mm
                          </td>
                          <td style={{ padding: '5px 8px', color: '#38bdf8' }}>
                            Estojo {stats.fabricCut.coverCut.caseWidthMm}×{stats.fabricCut.coverCut.caseHeightMm}×{stats.fabricCut.coverCut.caseLengthMm}mm
                          </td>
                          <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>
                            Aba cobre-zíper 50mm + Zíper nº 10 ({stats.fabricCut.coverCut.zipperLengthMm}mm)
                          </td>
                          <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                            1 un
                          </td>
                          <td style={{ padding: '5px 8px', color: '#94a3b8' }}>
                            Lona PVC 1000D Preta
                          </td>
                        </tr>
                        <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                          <td style={{ padding: '5px 8px', color: '#94a3b8' }}>9</td>
                          <td style={{ padding: '5px 8px', fontWeight: 700, color: '#cbd5e1' }}>
                            Capa do Toldo — Tampas Laterais
                          </td>
                          <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>
                            {stats.fabricCut.coverCut.endCapCutWidthMm} × {stats.fabricCut.coverCut.endCapCutHeightMm} mm
                          </td>
                          <td style={{ padding: '5px 8px', color: '#38bdf8' }}>
                            {stats.fabricCut.coverCut.caseWidthMm} × {stats.fabricCut.coverCut.caseHeightMm} mm
                          </td>
                          <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>
                            Costura 20mm nas 4 bordas
                          </td>
                          <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                            {stats.fabricCut.coverCut.endCapsQty} un
                          </td>
                          <td style={{ padding: '5px 8px', color: '#94a3b8' }}>
                            Lona PVC 1000D Preta
                          </td>
                        </tr>
                      </>
                    )}
                  </>
                ) : (
                  <>
                    <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                      <td style={{ padding: '5px 8px', color: '#94a3b8' }}>1</td>
                      <td style={{ padding: '5px 8px', fontWeight: 700, color: '#f8fafc' }}>
                        Painel Principal Retangular
                      </td>
                      <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>
                        {stats.fabricCut.cutWidthMm} × {stats.fabricCut.cutLengthMm} mm
                      </td>
                      <td style={{ padding: '5px 8px', color: '#38bdf8' }}>
                        {stats.fabricCut.finishedWidthMm} × {stats.fabricCut.finishedLengthMm} mm
                      </td>
                      <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>
                        Bainha dupla 40mm perimetral (+80mm)
                      </td>
                      <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                        1 un
                      </td>
                      <td style={{ padding: '5px 8px', color: '#34d399' }}>
                        Tecido Acrílico Náutico
                      </td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                      <td style={{ padding: '5px 8px', color: '#94a3b8' }}>2</td>
                      <td style={{ padding: '5px 8px', fontWeight: 700, color: '#f87171' }}>
                        Reforços Triangulares de Canto
                      </td>
                      <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>
                        100 × 100 mm (45°)
                      </td>
                      <td style={{ padding: '5px 8px', color: '#38bdf8' }}>
                        Triângulos 100 × 100 mm
                      </td>
                      <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>
                        Reforço dos ilhoses Ø12mm
                      </td>
                      <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                        4 un
                      </td>
                      <td style={{ padding: '5px 8px', color: '#f87171' }}>
                        PVC Náutico 650g/m²
                      </td>
                    </tr>
                    {stats.fabricCut.coverCut && (
                      <>
                        <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                          <td style={{ padding: '5px 8px', color: '#94a3b8' }}>8</td>
                          <td style={{ padding: '5px 8px', fontWeight: 700, color: '#cbd5e1' }}>
                            Capa do Toldo — Corpo Principal
                          </td>
                          <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>
                            {stats.fabricCut.coverCut.bodyCutWidthMm} × {stats.fabricCut.coverCut.bodyCutLengthMm} mm
                          </td>
                          <td style={{ padding: '5px 8px', color: '#38bdf8' }}>
                            Estojo {stats.fabricCut.coverCut.caseWidthMm}×{stats.fabricCut.coverCut.caseHeightMm}×{stats.fabricCut.coverCut.caseLengthMm}mm
                          </td>
                          <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>
                            Aba cobre-zíper 50mm + Zíper nº 10 ({stats.fabricCut.coverCut.zipperLengthMm}mm)
                          </td>
                          <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                            1 un
                          </td>
                          <td style={{ padding: '5px 8px', color: '#94a3b8' }}>
                            Lona PVC 1000D Preta
                          </td>
                        </tr>
                        <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                          <td style={{ padding: '5px 8px', color: '#94a3b8' }}>9</td>
                          <td style={{ padding: '5px 8px', fontWeight: 700, color: '#cbd5e1' }}>
                            Capa do Toldo — Tampas Laterais
                          </td>
                          <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>
                            {stats.fabricCut.coverCut.endCapCutWidthMm} × {stats.fabricCut.coverCut.endCapCutHeightMm} mm
                          </td>
                          <td style={{ padding: '5px 8px', color: '#38bdf8' }}>
                            {stats.fabricCut.coverCut.caseWidthMm} × {stats.fabricCut.coverCut.caseHeightMm} mm
                          </td>
                          <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>
                            Costura 20mm nas 4 bordas
                          </td>
                          <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                            {stats.fabricCut.coverCut.endCapsQty} un
                          </td>
                          <td style={{ padding: '5px 8px', color: '#94a3b8' }}>
                            Lona PVC 1000D Preta
                          </td>
                        </tr>
                      </>
                    )}
                    <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                      <td style={{ padding: '5px 8px', color: '#94a3b8' }}>3</td>
                      <td style={{ padding: '5px 8px', fontWeight: 700, color: '#38bdf8' }}>
                        Guia Keder Frontal Ø7mm
                      </td>
                      <td style={{ padding: '5px 8px', fontWeight: 800, color: '#fbbf24' }}>
                        {stats.fabricCut.finishedWidthMm} mm
                      </td>
                      <td style={{ padding: '5px 8px', color: '#38bdf8' }}>
                        {stats.fabricCut.finishedWidthMm} mm
                      </td>
                      <td style={{ padding: '5px 8px', color: '#cbd5e1' }}>
                        Inserção na bainha da barra frontal
                      </td>
                      <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                        1 un
                      </td>
                      <td style={{ padding: '5px 8px', color: '#38bdf8' }}>
                        Fita Keder Ø7mm
                      </td>
                    </tr>
                  </>
                )}
              </tbody>
            </table>
          </div>
        </div>

      {/* 5. Tabela de Ferragens, Mancais, Buchas e Parafusos (Separada) */}
      <div
        style={{
          background: cardBg,
          border: cardBorder,
          borderRadius: '8px',
          padding: '10px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong style={{ fontSize: '11.5px', color: purpleAccent }}>
            🔩 Ferragens, Mancais, Suportes L e Parafusos (Lista Separada):
          </strong>
          <span style={{ fontSize: '10px', color: textMuted }}>
            {stats.fittings.length} itens de fixação e articulação
          </span>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10px', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: cardBorder, color: textMuted }}>
                <th style={{ padding: '6px 8px' }}>Componente</th>
                <th style={{ padding: '6px 8px' }}>Especificação Técnica</th>
                <th style={{ padding: '6px 8px' }}>Material</th>
                <th style={{ padding: '6px 8px', textAlign: 'center' }}>Qtd</th>
                <th style={{ padding: '6px 8px' }}>Finalidade / Aplicação</th>
              </tr>
            </thead>
            <tbody>
              {stats.fittings.map((f) => (
                <tr key={f.key} style={{ borderBottom: rowBorder }}>
                  <td style={{ padding: '6px 8px', fontWeight: 700, color: textPrimary }}>{f.label}</td>
                  <td style={{ padding: '6px 8px', color: textSecondary }}>{f.spec}</td>
                  <td style={{ padding: '6px 8px', color: cyanAccent }}>{f.material}</td>
                  <td style={{ padding: '6px 8px', textAlign: 'center', fontWeight: 800, color: amberAccent }}>
                    {f.qty} {f.unit}
                  </td>
                  <td style={{ padding: '6px 8px', color: textMuted, fontSize: '9px' }}>{f.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
