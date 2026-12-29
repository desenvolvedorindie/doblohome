import React, { useState, useMemo } from 'react';
import { AwningConfig } from '../../types/awning';
import { extractAwningHardwareStats, AwningHardwareStats } from '../../utils/awningHardwareUtils';
import { useIsLightTheme } from '../../hooks/useAppTheme';
import { AwningHeaderSummary } from './AwningHeaderSummary';
import { AwningFabricMoldSvg } from './AwningFabricMoldSvg';
import { AwningFabricCutTable } from './AwningFabricCutTable';
import { AwningFittingsTable } from './AwningFittingsTable';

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
    const effectiveAwning =
      awning.type === 'batwing_270'
        ? {
            ...awning,
            lengthMm: Math.min(awning.lengthMm || 1750, 1750),
            extensionMm: Math.min(awning.extensionMm || 1700, 1700)
          }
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
      <AwningHeaderSummary
        stats={stats}
        cardAltBg={cardAltBg}
        cardBorder={cardBorder}
        textPrimary={textPrimary}
        textMuted={textMuted}
        cyanAccent={cyanAccent}
        amberAccent={amberAccent}
        purpleAccent={purpleAccent}
        greenAccent={greenAccent}
        onCopyPlan={copyCuttingPlanToClipboard}
        onOpen3D={
          setViewMode && setPartsFilter
            ? () => {
                setPartsFilter('awning');
                setViewMode('bars_lineup');
              }
            : undefined
        }
      />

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
                    background: seg.isWaste
                      ? 'repeating-linear-gradient(45deg, rgba(71,85,105,0.4), rgba(71,85,105,0.4) 6px, rgba(51,65,85,0.5) 6px, rgba(51,65,85,0.5) 12px)'
                      : seg.color,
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

      {/* 4. Plano de Corte do Tecido da Lona */}
      <div
        style={{
          background: isLight
            ? '#ffffff'
            : 'linear-gradient(135deg, rgba(15, 23, 42, 0.85), rgba(30, 41, 59, 0.75))',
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
            <strong style={{ color: emeraldAccent, fontSize: '11px' }}>{stats.fabricCut.fabricType}</strong>
            <span style={{ color: textMuted, fontSize: '9px', display: 'block', marginTop: '2px' }}>
              Cor: {stats.fabricCut.color} • Impermeável PU 3000mm
            </span>
          </div>
        </div>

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

        <AwningFabricMoldSvg fabricCut={stats.fabricCut} />
      </div>

      <AwningFabricCutTable
        fabricCut={stats.fabricCut}
        onViewFabricIn3D={
          setViewMode && setPartsFilter
            ? () => {
                setPartsFilter('awning');
                setViewMode('bars_lineup');
              }
            : undefined
        }
      />

      <AwningFittingsTable
        fittings={stats.fittings}
        cardBg={cardBg}
        cardBorder={cardBorder}
        rowBorder={rowBorder}
        textPrimary={textPrimary}
        textSecondary={textSecondary}
        textMuted={textMuted}
        cyanAccent={cyanAccent}
        amberAccent={amberAccent}
        purpleAccent={purpleAccent}
      />
    </div>
  );
};
