import React, { useState } from 'react';
import { AwningHardwareStats } from '../../../utils/awningHardwareUtils';
import { AwningConfig } from '../../../types/awning';

interface BomAwningTabProps {
  awningStats: AwningHardwareStats;
  awning: AwningConfig;
}

export const BomAwningTab: React.FC<BomAwningTabProps> = ({
  awningStats,
  awning
}) => {
  const [barStandard, setBarStandard] = useState<'6m' | '3m'>('6m');
  const activePlan = barStandard === '6m' ? awningStats.plan6m : awningStats.plan3m;

  if (!awning.enabled) {
    return (
      <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
        <div
          style={{
            maxWidth: '480px',
            textAlign: 'center',
            padding: '24px',
            background: 'rgba(15, 23, 42, 0.85)',
            border: '1px solid rgba(245, 158, 11, 0.3)',
            borderRadius: '10px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '12px'
          }}
        >
          <span style={{ fontSize: '36px' }}>⛺</span>
          <h4 style={{ margin: 0, color: '#fbbf24', fontSize: '15px', fontWeight: 800 }}>
            Toldo Retrátil Desativado
          </h4>
          <p style={{ margin: 0, fontSize: '11.5px', color: '#94a3b8', lineHeight: 1.5 }}>
            O toldo retrátil está desativado no menu da Doblò (aba Acessórios). Ative-o no menu da Doblò para incluir a lista de ferragens, mancais, parafusos e o plano de corte de perfis de alumínio.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', paddingRight: '4px', marginTop: '10px' }}>
      {/* Header Resumo */}
      <div
        style={{
          marginBottom: '10px',
          padding: '10px 14px',
          background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.16), rgba(217, 119, 6, 0.24))',
          borderLeft: '4px solid #f59e0b',
          borderRadius: '6px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '8px'
        }}
      >
        <div>
          <div style={{ fontSize: '13px', fontWeight: 800, color: '#fbbf24', letterSpacing: '0.5px' }}>
            ⛺ FERRAGEM DO TOLDO OVERLAND — {awningStats.typeLabel.toUpperCase()}
          </div>
          <div style={{ fontSize: '11px', color: '#cbd5e1', marginTop: '2px' }}>
            Cálculo separado • {awningStats.sideLabel} • {awningStats.totalProfilePieces} cortes ({awningStats.totalLinearMeters} m de alumínio) • Peso Total: {awningStats.totalAwningWeightKg} kg
          </div>
        </div>

        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          <button
            className={`btn-compact ${barStandard === '6m' ? 'active' : ''}`}
            onClick={() => setBarStandard('6m')}
            style={{
              fontSize: '10px',
              padding: '4px 10px',
              fontWeight: 800,
              background: barStandard === '6m' ? 'rgba(245, 158, 11, 0.3)' : undefined,
              borderColor: barStandard === '6m' ? '#f59e0b' : undefined,
              color: barStandard === '6m' ? '#fbbf24' : undefined
            }}
          >
            📦 Barra 6 Metros (Padrão)
          </button>
          <button
            className={`btn-compact ${barStandard === '3m' ? 'active' : ''}`}
            onClick={() => setBarStandard('3m')}
            style={{
              fontSize: '10px',
              padding: '4px 10px',
              fontWeight: 800,
              background: barStandard === '3m' ? 'rgba(245, 158, 11, 0.3)' : undefined,
              borderColor: barStandard === '3m' ? '#f59e0b' : undefined,
              color: barStandard === '3m' ? '#fbbf24' : undefined
            }}
          >
            📦 Barras 3 Metros (Varejo)
          </button>
        </div>
      </div>

      {/* Diagrama Visual das Barras de Alumínio Fatiadas */}
      <div
        style={{
          background: 'rgba(15, 23, 42, 0.75)',
          border: '1px solid rgba(148, 163, 184, 0.25)',
          borderRadius: '8px',
          padding: '12px',
          marginBottom: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}
      >
        <strong style={{ fontSize: '12px', color: '#f8fafc' }}>
          📐 Plano de Corte Otimizado das Barras de Alumínio ({barStandard === '6m' ? 'Barras de 6m' : 'Barras de 3m'}):
        </strong>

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
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px' }}>
              <span style={{ fontWeight: 800, color: '#fbbf24' }}>
                Barra #{bar.barIndex} ({bar.barLengthMm / 1000} m)
              </span>
              <span style={{ color: '#cbd5e1', fontSize: '10.5px' }}>
                Cortes: <strong>{bar.usedMm} mm</strong> • Sobra: <strong style={{ color: '#94a3b8' }}>{bar.wasteMm} mm</strong> • Aproveitamento:{' '}
                <strong style={{ color: bar.efficiencyPct >= 80 ? '#4ade80' : '#fbbf24' }}>{bar.efficiencyPct}%</strong>
              </span>
            </div>

            <div
              style={{
                height: '34px',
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
                    position: 'relative'
                  }}
                  title={`${seg.label}: ${seg.lengthMm} mm (${seg.pct}%)`}
                >
                  <span
                    style={{
                      fontSize: '10px',
                      fontWeight: 800,
                      color: seg.isWaste ? '#94a3b8' : '#0f172a',
                      textShadow: seg.isWaste ? 'none' : '0 1px 2px rgba(255,255,255,0.4)'
                    }}
                  >
                    {seg.lengthMm} mm
                  </span>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', fontSize: '10px', color: '#cbd5e1' }}>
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

      {/* Tabela de Cortes de Perfis */}
      <div
        style={{
          background: 'rgba(15, 23, 42, 0.75)',
          border: '1px solid rgba(148, 163, 184, 0.25)',
          borderRadius: '8px',
          padding: '12px',
          marginBottom: '16px'
        }}
      >
        <div style={{ fontSize: '12px', fontWeight: 800, color: '#f8fafc', marginBottom: '8px' }}>
          📋 Detalhamento dos Cortes dos Perfis de Alumínio ({awningStats.totalProfilePieces} peças):
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(148, 163, 184, 0.25)', color: '#94a3b8' }}>
              <th style={{ padding: '6px 8px' }}>Peça / Aplicação</th>
              <th style={{ padding: '6px 8px' }}>Perfil Comercial</th>
              <th style={{ padding: '6px 8px', textAlign: 'center' }}>Qtd</th>
              <th style={{ padding: '6px 8px', textAlign: 'right' }}>Comprimento</th>
              <th style={{ padding: '6px 8px', textAlign: 'right' }}>Total Linear</th>
              <th style={{ padding: '6px 8px', textAlign: 'right' }}>Peso Estimado</th>
            </tr>
          </thead>
          <tbody>
            {awningStats.profileItems.map((p) => (
              <tr key={p.key} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                <td style={{ padding: '6px 8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span
                      style={{
                        width: '10px',
                        height: '10px',
                        borderRadius: '2px',
                        background: p.color,
                        display: 'inline-block',
                        flexShrink: 0
                      }}
                    />
                    <div>
                      <strong style={{ color: '#f8fafc' }}>{p.label}</strong>
                      <div style={{ fontSize: '9.5px', color: '#94a3b8' }}>{p.purpose}</div>
                    </div>
                  </div>
                </td>
                <td style={{ padding: '6px 8px', color: '#cbd5e1' }}>{p.spec}</td>
                <td style={{ padding: '6px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                  {p.qty} un
                </td>
                <td style={{ padding: '6px 8px', textAlign: 'right', fontWeight: 700, color: '#38bdf8' }}>
                  {p.lengthMm} mm
                </td>
                <td style={{ padding: '6px 8px', textAlign: 'right', color: '#cbd5e1' }}>{p.totalLengthM} m</td>
                <td style={{ padding: '6px 8px', textAlign: 'right', color: '#4ade80' }}>{p.totalWeightKg} kg</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Card do Plano de Corte do Tecido da Lona (Alfaiataria Técnica 2D) */}
      <div
        style={{
          marginBottom: '12px',
          background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.85), rgba(30, 41, 59, 0.75))',
          border: '1px solid rgba(245, 158, 11, 0.35)',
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
              <strong style={{ fontSize: '12px', color: '#fbbf24' }}>
                Corte do Tecido da Lona (Padrão de Alfaiataria 2D)
              </strong>
              <div style={{ fontSize: '10px', color: '#94a3b8' }}>
                {awningStats.fabricCut.patternType === 'continuous'
                  ? 'Peça Única Contínua (Monobloco 270°) • Sem Emendas Radiais'
                  : awningStats.fabricCut.patternType === 'batwing_sectors'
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
              background: 'rgba(245, 158, 11, 0.15)',
              border: '1px solid #f59e0b',
              color: '#fbbf24',
              fontWeight: 800
            }}
          >
            {awningStats.fabricCut.cutWidthMm} × {awningStats.fabricCut.cutLengthMm} mm (Bruto)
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
          <div style={{ background: 'rgba(2, 6, 23, 0.6)', padding: '8px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.05)' }}>
            <span style={{ color: '#94a3b8', display: 'block', fontSize: '9px' }}>MEDIDA BRUTA DE CORTE</span>
            <strong style={{ color: '#f8fafc', fontSize: '12px' }}>
              {awningStats.fabricCut.cutWidthMm} × {awningStats.fabricCut.cutLengthMm} mm
            </strong>
            <span style={{ color: '#f59e0b', fontSize: '9px', display: 'block', marginTop: '2px' }}>
              Margem bainha: +{awningStats.fabricCut.hemmingMarginMm * 2}mm (+{awningStats.fabricCut.hemmingMarginMm}mm/borda)
            </span>
          </div>

          <div style={{ background: 'rgba(2, 6, 23, 0.6)', padding: '8px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.05)' }}>
            <span style={{ color: '#94a3b8', display: 'block', fontSize: '9px' }}>MEDIDA NOMINAL ACABADA</span>
            <strong style={{ color: '#38bdf8', fontSize: '12px' }}>
              {awningStats.fabricCut.finishedWidthMm} × {awningStats.fabricCut.finishedLengthMm} mm
            </strong>
            <span style={{ color: '#94a3b8', fontSize: '9px', display: 'block', marginTop: '2px' }}>
              Área Sombreada: {awningStats.fabricCut.netAreaM2} m²
            </span>
          </div>

          <div style={{ background: 'rgba(2, 6, 23, 0.6)', padding: '8px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.05)' }}>
            <span style={{ color: '#94a3b8', display: 'block', fontSize: '9px' }}>
              {awningStats.fabricCut.armWrapStrips ? 'TIRAS ENVOLVENTES (2×/TUBO)' : 'ILHOSES & REFORÇOS'}
            </span>
            <strong style={{ color: '#a78bfa', fontSize: '12px' }}>
              {awningStats.fabricCut.armWrapStrips
                ? `${awningStats.fabricCut.armWrapStrips.totalStripsQty}× Tiras (${awningStats.fabricCut.armWrapStrips.roundStripsQty}× ${awningStats.fabricCut.armWrapStrips.roundStripWidthMm}mm + ${awningStats.fabricCut.armWrapStrips.fixedStripsQty}× ${awningStats.fabricCut.armWrapStrips.fixedStripWidthMm}mm)`
                : `${awningStats.fabricCut.eyeletsQty}× Latão Ø12mm • ${awningStats.fabricCut.reinforcementPatchesQty}× Reforços PVC`}
            </strong>
            <span style={{ color: '#94a3b8', fontSize: '9px', display: 'block', marginTop: '2px' }}>
              {awningStats.fabricCut.armWrapStrips
                ? `Superior + Inferior envolvem os tubos (abas ${awningStats.fabricCut.armWrapStrips.seamFlangeMm}mm)`
                : 'Reforços triangulares soldados/costurados nos cantos'}
            </span>
          </div>

          <div style={{ background: 'rgba(2, 6, 23, 0.6)', padding: '8px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.05)' }}>
            <span style={{ color: '#94a3b8', display: 'block', fontSize: '9px' }}>TECIDO & ACABAMENTO</span>
            <strong style={{ color: '#34d399', fontSize: '11px' }}>
              {awningStats.fabricCut.fabricType}
            </strong>
            <span style={{ color: '#94a3b8', fontSize: '9px', display: 'block', marginTop: '2px' }}>
              Cor: {awningStats.fabricCut.color} • PU 3000mm
            </span>
          </div>
        </div>

        <div
          style={{
            background: 'rgba(2, 6, 23, 0.5)',
            borderLeft: '3px solid #f59e0b',
            borderRadius: '4px',
            padding: '8px 10px',
            fontSize: '9.5px',
            color: '#cbd5e1'
          }}
        >
          <div>
            <strong style={{ color: '#fbbf24' }}>Instruções de Bainha e Costura: </strong>
            {awningStats.fabricCut.hemmingInstructions}
          </div>
          <div style={{ marginTop: '2px' }}>
            <strong style={{ color: '#38bdf8' }}>Guia de Corte: </strong>
            {awningStats.fabricCut.cuttingNotes}
          </div>
        </div>
      </div>

      {/* Tabela de Peças Cortadas da Lona (Alfaiataria Técnica) */}
        <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ fontSize: '11px', fontWeight: 800, color: '#38bdf8' }}>
            ✂️ Peças Cortadas do Tecido & Reforços ({awningStats.fabricCut.patternType === 'continuous' ? '1 Lona Contínua 270° + 5 Fitas Passadeiras + Reforços' : awningStats.fabricCut.patternType === 'batwing_sectors' ? '5 Gomos Radiais + Reforço' : '1 Painel Principal + 4 Reforços'}):
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10px', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(148, 163, 184, 0.25)', color: '#94a3b8' }}>
                <th style={{ padding: '4px 8px' }}>#</th>
                <th style={{ padding: '4px 8px' }}>Peça / Molde</th>
                <th style={{ padding: '4px 8px' }}>Medida de Corte Bruta</th>
                <th style={{ padding: '4px 8px' }}>Medida Acabada</th>
                <th style={{ padding: '4px 8px' }}>Margens de Costura</th>
                <th style={{ padding: '4px 8px', textAlign: 'center' }}>Qtd</th>
                <th style={{ padding: '4px 8px' }}>Material</th>
              </tr>
            </thead>
            <tbody>
              {awningStats.fabricCut.patternType === 'continuous' ? (
                <>
                  <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                    <td style={{ padding: '4px 8px', color: '#94a3b8' }}>1</td>
                    <td style={{ padding: '4px 8px', fontWeight: 700, color: '#f8fafc' }}>
                      Lona Principal 270° (Peça Única Contínua - Monobloco)
                    </td>
                    <td style={{ padding: '4px 8px', fontWeight: 800, color: '#fbbf24' }}>
                      Raio R = {awningStats.fabricCut.cutLengthMm} mm (Arco 270°)
                    </td>
                    <td style={{ padding: '4px 8px', color: '#38bdf8' }}>
                      Raio R = {awningStats.fabricCut.finishedLengthMm} mm ({awningStats.fabricCut.netAreaM2} m²)
                    </td>
                    <td style={{ padding: '4px 8px', color: '#cbd5e1' }}>
                      Bainha perimetral dupla 40mm (zero costuras no corpo da lona)
                    </td>
                    <td style={{ padding: '4px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                      1 un
                    </td>
                    <td style={{ padding: '4px 8px', color: '#34d399' }}>
                      Oxford Ripstop 600D
                    </td>
                  </tr>
                  {[1, 2, 3, 4, 5].map((idx) => (
                    <tr key={`passadeira-bom-${idx}`} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                      <td style={{ padding: '4px 8px', color: '#94a3b8' }}>{1 + idx}</td>
                      <td style={{ padding: '4px 8px', fontWeight: 700, color: '#38bdf8' }}>
                        Fita Passadeira / Túnel do Braço Radial #{idx}
                      </td>
                      <td style={{ padding: '4px 8px', fontWeight: 800, color: '#fbbf24' }}>
                        1650 × 40 mm
                      </td>
                      <td style={{ padding: '4px 8px', color: '#38bdf8' }}>
                        1650 × 40 mm
                      </td>
                      <td style={{ padding: '4px 8px', color: '#cbd5e1' }}>
                        Costurada sob a lona para encaixe do braço
                      </td>
                      <td style={{ padding: '4px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                        1 un
                      </td>
                      <td style={{ padding: '4px 8px', color: '#94a3b8' }}>
                        Fita Poliéster / Oxford 600D
                      </td>
                    </tr>
                  ))}
                  <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                    <td style={{ padding: '4px 8px', color: '#94a3b8' }}>7</td>
                    <td style={{ padding: '4px 8px', fontWeight: 700, color: '#f87171' }}>
                      Reforço do Pivô Central (Vértice 270°)
                    </td>
                    <td style={{ padding: '4px 8px', fontWeight: 800, color: '#fbbf24' }}>
                      Ø 300 mm (Raio 150 mm)
                    </td>
                    <td style={{ padding: '4px 8px', color: '#38bdf8' }}>
                      Setor 270° R = 150 mm
                    </td>
                    <td style={{ padding: '4px 8px', color: '#cbd5e1' }}>
                      Costura circular reforçada no pivô central
                    </td>
                    <td style={{ padding: '4px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                      1 un
                    </td>
                    <td style={{ padding: '4px 8px', color: '#f87171' }}>
                      PVC Náutico 650g/m²
                    </td>
                  </tr>
                  {awningStats.fabricCut.coverCut && (
                    <>
                      <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                        <td style={{ padding: '4px 8px', color: '#94a3b8' }}>8</td>
                        <td style={{ padding: '4px 8px', fontWeight: 700, color: '#cbd5e1' }}>
                          Capa do Toldo — Corpo Principal
                        </td>
                        <td style={{ padding: '4px 8px', fontWeight: 800, color: '#fbbf24' }}>
                          {awningStats.fabricCut.coverCut.bodyCutWidthMm} × {awningStats.fabricCut.coverCut.bodyCutLengthMm} mm
                        </td>
                        <td style={{ padding: '4px 8px', color: '#38bdf8' }}>
                          Estojo {awningStats.fabricCut.coverCut.caseWidthMm}×{awningStats.fabricCut.coverCut.caseHeightMm}mm
                        </td>
                        <td style={{ padding: '4px 8px', color: '#cbd5e1' }}>
                          Aba zíper 50mm + Zíper nº 10 ({awningStats.fabricCut.coverCut.zipperLengthMm}mm)
                        </td>
                        <td style={{ padding: '4px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                          1 un
                        </td>
                        <td style={{ padding: '4px 8px', color: '#94a3b8' }}>
                          Lona PVC 1000D Preta
                        </td>
                      </tr>
                      <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                        <td style={{ padding: '4px 8px', color: '#94a3b8' }}>9</td>
                        <td style={{ padding: '4px 8px', fontWeight: 700, color: '#cbd5e1' }}>
                          Capa do Toldo — Tampas Laterais
                        </td>
                        <td style={{ padding: '4px 8px', fontWeight: 800, color: '#fbbf24' }}>
                          {awningStats.fabricCut.coverCut.endCapCutWidthMm} × {awningStats.fabricCut.coverCut.endCapCutHeightMm} mm
                        </td>
                        <td style={{ padding: '4px 8px', color: '#38bdf8' }}>
                          {awningStats.fabricCut.coverCut.caseWidthMm} × {awningStats.fabricCut.coverCut.caseHeightMm} mm
                        </td>
                        <td style={{ padding: '4px 8px', color: '#cbd5e1' }}>
                          Costura 20mm nas 4 bordas
                        </td>
                        <td style={{ padding: '4px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                          {awningStats.fabricCut.coverCut.endCapsQty} un
                        </td>
                        <td style={{ padding: '4px 8px', color: '#94a3b8' }}>
                          Lona PVC 1000D Preta
                        </td>
                      </tr>
                    </>
                  )}
                  <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                    <td style={{ padding: '4px 8px', color: '#94a3b8' }}>8</td>
                    <td style={{ padding: '4px 8px', fontWeight: 700, color: '#f87171' }}>
                      Reforços das Ponteiras dos Braços (Ilhoses)
                    </td>
                    <td style={{ padding: '4px 8px', fontWeight: 800, color: '#fbbf24' }}>
                      100 × 100 mm (5 unidades)
                    </td>
                    <td style={{ padding: '4px 8px', color: '#38bdf8' }}>
                      100 × 100 mm
                    </td>
                    <td style={{ padding: '4px 8px', color: '#cbd5e1' }}>
                      Pesponto duplo nos 5 vértices de ancoragem
                    </td>
                    <td style={{ padding: '4px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                      5 un
                    </td>
                    <td style={{ padding: '4px 8px', color: '#f87171' }}>
                      PVC Náutico 650g/m²
                    </td>
                  </tr>
                  {awningStats.fabricCut.coverCut && (
                    <>
                      <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                        <td style={{ padding: '4px 8px', color: '#94a3b8' }}>8</td>
                        <td style={{ padding: '4px 8px', fontWeight: 700, color: '#cbd5e1' }}>
                          Capa do Toldo — Corpo Principal
                        </td>
                        <td style={{ padding: '4px 8px', fontWeight: 800, color: '#fbbf24' }}>
                          {awningStats.fabricCut.coverCut.bodyCutWidthMm} × {awningStats.fabricCut.coverCut.bodyCutLengthMm} mm
                        </td>
                        <td style={{ padding: '4px 8px', color: '#38bdf8' }}>
                          Estojo {awningStats.fabricCut.coverCut.caseWidthMm}×{awningStats.fabricCut.coverCut.caseHeightMm}mm
                        </td>
                        <td style={{ padding: '4px 8px', color: '#cbd5e1' }}>
                          Aba zíper 50mm + Zíper nº 10 ({awningStats.fabricCut.coverCut.zipperLengthMm}mm)
                        </td>
                        <td style={{ padding: '4px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                          1 un
                        </td>
                        <td style={{ padding: '4px 8px', color: '#94a3b8' }}>
                          Lona PVC 1000D Preta
                        </td>
                      </tr>
                      <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                        <td style={{ padding: '4px 8px', color: '#94a3b8' }}>9</td>
                        <td style={{ padding: '4px 8px', fontWeight: 700, color: '#cbd5e1' }}>
                          Capa do Toldo — Tampas Laterais
                        </td>
                        <td style={{ padding: '4px 8px', fontWeight: 800, color: '#fbbf24' }}>
                          {awningStats.fabricCut.coverCut.endCapCutWidthMm} × {awningStats.fabricCut.coverCut.endCapCutHeightMm} mm
                        </td>
                        <td style={{ padding: '4px 8px', color: '#38bdf8' }}>
                          {awningStats.fabricCut.coverCut.caseWidthMm} × {awningStats.fabricCut.coverCut.caseHeightMm} mm
                        </td>
                        <td style={{ padding: '4px 8px', color: '#cbd5e1' }}>
                          Costura 20mm nas 4 bordas
                        </td>
                        <td style={{ padding: '4px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                          {awningStats.fabricCut.coverCut.endCapsQty} un
                        </td>
                        <td style={{ padding: '4px 8px', color: '#94a3b8' }}>
                          Lona PVC 1000D Preta
                        </td>
                      </tr>
                    </>
                  )}
                </>
              ) : awningStats.fabricCut.patternType === 'batwing_sectors' ? (
                <>
                  {[1, 2, 3, 4].map((idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                      <td style={{ padding: '4px 8px', color: '#94a3b8' }}>{idx}</td>
                      <td style={{ padding: '4px 8px', fontWeight: 700, color: '#f8fafc' }}>
                        Gomo Radial #{idx} (Setor {awningStats.fabricCut.sectorAngleDeg ?? 67}°)
                      </td>
                      <td style={{ padding: '4px 8px', fontWeight: 800, color: '#fbbf24' }}>
                        {awningStats.fabricCut.cutWidthMm} × {awningStats.fabricCut.cutLengthMm} mm
                      </td>
                      <td style={{ padding: '4px 8px', color: '#38bdf8' }}>
                        Base {awningStats.fabricCut.finishedWidthMm}mm • Lado {awningStats.fabricCut.radialEdgeMm ?? awningStats.fabricCut.finishedLengthMm}mm
                      </td>
                      <td style={{ padding: '4px 8px', color: '#cbd5e1' }}>
                        Bainha 40mm + Costura nas tiras
                      </td>
                      <td style={{ padding: '4px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                        1 un
                      </td>
                      <td style={{ padding: '4px 8px', color: '#34d399' }}>
                        Tecido Acrílico Náutico
                      </td>
                    </tr>
                  ))}
                  {awningStats.fabricCut.armWrapStrips && (
                    <>
                      <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                        <td style={{ padding: '4px 8px', color: '#94a3b8' }}>5</td>
                        <td style={{ padding: '4px 8px', fontWeight: 700, color: '#fbbf24' }}>
                          Tiras Envolventes Tubos Ø24mm (Sup. + Inf.)
                        </td>
                        <td style={{ padding: '4px 8px', fontWeight: 800, color: '#fbbf24' }}>
                          {awningStats.fabricCut.armWrapStrips.roundStripWidthMm} × {awningStats.fabricCut.armWrapStrips.cutLengthMm} mm
                        </td>
                        <td style={{ padding: '4px 8px', color: '#38bdf8' }}>
                          {awningStats.fabricCut.armWrapStrips.roundArcMm}mm arco + 2×{awningStats.fabricCut.armWrapStrips.seamFlangeMm}mm abas
                        </td>
                        <td style={{ padding: '4px 8px', color: '#cbd5e1' }}>
                          Bainha {awningStats.fabricCut.armWrapStrips.endHemMarginMm}mm pontas + Costura dupla
                        </td>
                        <td style={{ padding: '4px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                          {awningStats.fabricCut.armWrapStrips.roundStripsQty} un
                        </td>
                        <td style={{ padding: '4px 8px', color: '#34d399' }}>
                          Tecido Acrílico Náutico
                        </td>
                      </tr>
                      <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                        <td style={{ padding: '4px 8px', color: '#94a3b8' }}>6</td>
                        <td style={{ padding: '4px 8px', fontWeight: 700, color: '#fbbf24' }}>
                          Tiras Envolventes Barra 30×30mm (Sup. + Inf.)
                        </td>
                        <td style={{ padding: '4px 8px', fontWeight: 800, color: '#fbbf24' }}>
                          {awningStats.fabricCut.armWrapStrips.fixedStripWidthMm} × {awningStats.fabricCut.armWrapStrips.cutLengthMm} mm
                        </td>
                        <td style={{ padding: '4px 8px', color: '#38bdf8' }}>
                          {awningStats.fabricCut.armWrapStrips.fixedArcMm}mm ½ perím. + 2×{awningStats.fabricCut.armWrapStrips.seamFlangeMm}mm abas
                        </td>
                        <td style={{ padding: '4px 8px', color: '#cbd5e1' }}>
                          Bainha {awningStats.fabricCut.armWrapStrips.endHemMarginMm}mm pontas + Costura dupla
                        </td>
                        <td style={{ padding: '4px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                          {awningStats.fabricCut.armWrapStrips.fixedStripsQty} un
                        </td>
                        <td style={{ padding: '4px 8px', color: '#34d399' }}>
                          Tecido Acrílico Náutico
                        </td>
                      </tr>
                    </>
                  )}
                  <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                    <td style={{ padding: '4px 8px', color: '#94a3b8' }}>7</td>
                    <td style={{ padding: '4px 8px', fontWeight: 700, color: '#f87171' }}>
                      Reforço do Pivô Central
                    </td>
                    <td style={{ padding: '4px 8px', fontWeight: 800, color: '#fbbf24' }}>
                      140 × 70 mm
                    </td>
                    <td style={{ padding: '4px 8px', color: '#38bdf8' }}>
                      Cunha 140 × 70 mm
                    </td>
                    <td style={{ padding: '4px 8px', color: '#cbd5e1' }}>
                      Sem bainha (Solda térmica)
                    </td>
                    <td style={{ padding: '4px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                      1 un
                    </td>
                    <td style={{ padding: '4px 8px', color: '#f87171' }}>
                      PVC Náutico 650g/m²
                    </td>
                  </tr>
                  {awningStats.fabricCut.coverCut && (
                    <>
                      <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                        <td style={{ padding: '4px 8px', color: '#94a3b8' }}>8</td>
                        <td style={{ padding: '4px 8px', fontWeight: 700, color: '#cbd5e1' }}>
                          Capa do Toldo — Corpo Principal
                        </td>
                        <td style={{ padding: '4px 8px', fontWeight: 800, color: '#fbbf24' }}>
                          {awningStats.fabricCut.coverCut.bodyCutWidthMm} × {awningStats.fabricCut.coverCut.bodyCutLengthMm} mm
                        </td>
                        <td style={{ padding: '4px 8px', color: '#38bdf8' }}>
                          Estojo {awningStats.fabricCut.coverCut.caseWidthMm}×{awningStats.fabricCut.coverCut.caseHeightMm}mm
                        </td>
                        <td style={{ padding: '4px 8px', color: '#cbd5e1' }}>
                          Aba zíper 50mm + Zíper nº 10 ({awningStats.fabricCut.coverCut.zipperLengthMm}mm)
                        </td>
                        <td style={{ padding: '4px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                          1 un
                        </td>
                        <td style={{ padding: '4px 8px', color: '#94a3b8' }}>
                          Lona PVC 1000D Preta
                        </td>
                      </tr>
                      <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                        <td style={{ padding: '4px 8px', color: '#94a3b8' }}>9</td>
                        <td style={{ padding: '4px 8px', fontWeight: 700, color: '#cbd5e1' }}>
                          Capa do Toldo — Tampas Laterais
                        </td>
                        <td style={{ padding: '4px 8px', fontWeight: 800, color: '#fbbf24' }}>
                          {awningStats.fabricCut.coverCut.endCapCutWidthMm} × {awningStats.fabricCut.coverCut.endCapCutHeightMm} mm
                        </td>
                        <td style={{ padding: '4px 8px', color: '#38bdf8' }}>
                          {awningStats.fabricCut.coverCut.caseWidthMm} × {awningStats.fabricCut.coverCut.caseHeightMm} mm
                        </td>
                        <td style={{ padding: '4px 8px', color: '#cbd5e1' }}>
                          Costura 20mm nas 4 bordas
                        </td>
                        <td style={{ padding: '4px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                          {awningStats.fabricCut.coverCut.endCapsQty} un
                        </td>
                        <td style={{ padding: '4px 8px', color: '#94a3b8' }}>
                          Lona PVC 1000D Preta
                        </td>
                      </tr>
                    </>
                  )}
                </>
              ) : (
                <>
                  <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                    <td style={{ padding: '4px 8px', color: '#94a3b8' }}>1</td>
                    <td style={{ padding: '4px 8px', fontWeight: 700, color: '#f8fafc' }}>
                      Painel Principal Retangular
                    </td>
                    <td style={{ padding: '4px 8px', fontWeight: 800, color: '#fbbf24' }}>
                      {awningStats.fabricCut.cutWidthMm} × {awningStats.fabricCut.cutLengthMm} mm
                    </td>
                    <td style={{ padding: '4px 8px', color: '#38bdf8' }}>
                      {awningStats.fabricCut.finishedWidthMm} × {awningStats.fabricCut.finishedLengthMm} mm
                    </td>
                    <td style={{ padding: '4px 8px', color: '#cbd5e1' }}>
                      Bainha dupla 40mm (+80mm total)
                    </td>
                    <td style={{ padding: '4px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                      1 un
                    </td>
                    <td style={{ padding: '4px 8px', color: '#34d399' }}>
                      Oxford Ripstop 600D
                    </td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                    <td style={{ padding: '4px 8px', color: '#94a3b8' }}>2</td>
                    <td style={{ padding: '4px 8px', fontWeight: 700, color: '#f87171' }}>
                      Reforços Triangulares de Canto
                    </td>
                    <td style={{ padding: '4px 8px', fontWeight: 800, color: '#fbbf24' }}>
                      100 × 100 mm
                    </td>
                    <td style={{ padding: '4px 8px', color: '#38bdf8' }}>
                      Triângulos 100 × 100 mm
                    </td>
                    <td style={{ padding: '4px 8px', color: '#cbd5e1' }}>
                      Reforço nos 4 vértices dos ilhoses
                    </td>
                    <td style={{ padding: '4px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                      4 un
                    </td>
                    <td style={{ padding: '4px 8px', color: '#f87171' }}>
                      PVC Náutico 650g/m²
                    </td>
                  </tr>
                  {awningStats.fabricCut.coverCut && (
                    <>
                      <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                        <td style={{ padding: '4px 8px', color: '#94a3b8' }}>8</td>
                        <td style={{ padding: '4px 8px', fontWeight: 700, color: '#cbd5e1' }}>
                          Capa do Toldo — Corpo Principal
                        </td>
                        <td style={{ padding: '4px 8px', fontWeight: 800, color: '#fbbf24' }}>
                          {awningStats.fabricCut.coverCut.bodyCutWidthMm} × {awningStats.fabricCut.coverCut.bodyCutLengthMm} mm
                        </td>
                        <td style={{ padding: '4px 8px', color: '#38bdf8' }}>
                          Estojo {awningStats.fabricCut.coverCut.caseWidthMm}×{awningStats.fabricCut.coverCut.caseHeightMm}mm
                        </td>
                        <td style={{ padding: '4px 8px', color: '#cbd5e1' }}>
                          Aba zíper 50mm + Zíper nº 10 ({awningStats.fabricCut.coverCut.zipperLengthMm}mm)
                        </td>
                        <td style={{ padding: '4px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                          1 un
                        </td>
                        <td style={{ padding: '4px 8px', color: '#94a3b8' }}>
                          Lona PVC 1000D Preta
                        </td>
                      </tr>
                      <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                        <td style={{ padding: '4px 8px', color: '#94a3b8' }}>9</td>
                        <td style={{ padding: '4px 8px', fontWeight: 700, color: '#cbd5e1' }}>
                          Capa do Toldo — Tampas Laterais
                        </td>
                        <td style={{ padding: '4px 8px', fontWeight: 800, color: '#fbbf24' }}>
                          {awningStats.fabricCut.coverCut.endCapCutWidthMm} × {awningStats.fabricCut.coverCut.endCapCutHeightMm} mm
                        </td>
                        <td style={{ padding: '4px 8px', color: '#38bdf8' }}>
                          {awningStats.fabricCut.coverCut.caseWidthMm} × {awningStats.fabricCut.coverCut.caseHeightMm} mm
                        </td>
                        <td style={{ padding: '4px 8px', color: '#cbd5e1' }}>
                          Costura 20mm nas 4 bordas
                        </td>
                        <td style={{ padding: '4px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                          {awningStats.fabricCut.coverCut.endCapsQty} un
                        </td>
                        <td style={{ padding: '4px 8px', color: '#94a3b8' }}>
                          Lona PVC 1000D Preta
                        </td>
                      </tr>
                    </>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>

      {/* Tabela de Ferragens e Acessórios */}
      <div
        style={{
          background: 'rgba(15, 23, 42, 0.75)',
          border: '1px solid rgba(148, 163, 184, 0.25)',
          borderRadius: '8px',
          padding: '12px'
        }}
      >
        <div style={{ fontSize: '12px', fontWeight: 800, color: '#a78bfa', marginBottom: '8px' }}>
          🔩 Lista de Ferragens, Mancais, Suportes e Parafusos (Separada):
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(148, 163, 184, 0.25)', color: '#94a3b8' }}>
              <th style={{ padding: '6px 8px' }}>Componente</th>
              <th style={{ padding: '6px 8px' }}>Especificação</th>
              <th style={{ padding: '6px 8px' }}>Material</th>
              <th style={{ padding: '6px 8px', textAlign: 'center' }}>Qtd</th>
              <th style={{ padding: '6px 8px' }}>Finalidade</th>
            </tr>
          </thead>
          <tbody>
            {awningStats.fittings.map((f) => (
              <tr key={f.key} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                <td style={{ padding: '6px 8px', fontWeight: 700, color: '#f8fafc' }}>{f.label}</td>
                <td style={{ padding: '6px 8px', color: '#cbd5e1' }}>{f.spec}</td>
                <td style={{ padding: '6px 8px', color: '#38bdf8' }}>{f.material}</td>
                <td style={{ padding: '6px 8px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>
                  {f.qty} {f.unit}
                </td>
                <td style={{ padding: '6px 8px', color: '#94a3b8', fontSize: '9.5px' }}>{f.notes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
