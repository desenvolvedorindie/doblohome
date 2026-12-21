import React from 'react';
import { extractBarStats } from '../../utils/woodUtils';
import { CargoBoxConfig } from '../../types';
import { useIsLightTheme } from '../../hooks/useAppTheme';

export interface MetalBarsTabProps {
  barStats: ReturnType<typeof extractBarStats>;
  weldedJointsReport: {
    rackJointType?: string;
    cornerBrackets?: any;
    totalJoints: number;
    miterCorners45: number;
    teeJoints: number;
    mountBracketsJoints: number;
    consumables: {
      cuttingDiscs4Half: number;
      flapDiscsGrinding: number;
      flapDiscsFinishing: number;
    };
  };
  cargoBox?: CargoBoxConfig;
}

export const MetalBarsTab: React.FC<MetalBarsTabProps> = ({
  barStats,
  weldedJointsReport,
  cargoBox
}) => {
  const isLight = useIsLightTheme();
  const cardBg = isLight ? '#ffffff' : 'rgba(15, 23, 42, 0.75)';
  const cardAltBg = isLight ? '#f8fafc' : 'rgba(30, 41, 59, 0.55)';
  const cardSubBg = isLight ? '#f1f5f9' : 'rgba(15, 23, 42, 0.6)';
  const cardBorder = isLight ? '1px solid #cbd5e1' : '1px solid rgba(148, 163, 184, 0.25)';
  const cyanBorder = isLight ? '1px solid #bae6fd' : '1px solid rgba(56, 189, 248, 0.3)';
  const textPrimary = isLight ? '#0f172a' : '#f8fafc';
  const textSecondary = isLight ? '#334155' : '#cbd5e1';
  const textMuted = isLight ? '#475569' : '#94a3b8';
  const cyanAccent = isLight ? '#0284c7' : '#38bdf8';
  const amberAccent = isLight ? '#b45309' : '#fbbf24';
  const greenAccent = isLight ? '#059669' : '#4ade80';
  const emeraldAccent = isLight ? '#047857' : '#34d399';
  const theadBg = isLight ? '#f1f5f9' : 'rgba(30, 41, 59, 0.6)';
  const rowBorder = isLight ? '1px solid #e2e8f0' : '1px solid rgba(148, 163, 184, 0.15)';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, minHeight: 0, overflowY: 'auto' }}>
      <div
        style={{
          padding: '8px 10px',
          background: isLight ? '#f0f9ff' : 'rgba(56, 189, 248, 0.12)',
          borderRadius: '6px',
          border: isLight ? '1px solid #bae6fd' : '1px solid rgba(56, 189, 248, 0.3)',
          fontSize: '11px',
          color: cyanAccent,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}
      >
        <span>🔩 Total: {barStats.totalPieces} peças do Rack ({barStats.totalMeters.toFixed(1)} m lineares)</span>
        <span style={{ fontSize: '10px', color: textSecondary }}>~{barStats.totalBars6m} barras de 6 metros (+5% refilo)</span>
      </div>

      {/* Card da Métrica das Quinas */}
      <div
        style={{
          background: isLight ? '#ffffff' : 'linear-gradient(135deg, rgba(15, 23, 42, 0.95), rgba(30, 41, 59, 0.85))',
          border: cyanBorder,
          borderRadius: '8px',
          padding: '10px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '15px' }}>{weldedJointsReport?.rackJointType === 'aluminum_corner_bracket' ? '📐' : '👨‍🏭'}</span>
            <strong style={{ fontSize: '11px', color: cyanAccent }}>
              {weldedJointsReport?.rackJointType === 'aluminum_corner_bracket'
                ? 'Junção por Cantoneiras de Alumínio (Fixação Parafusada a Frio)'
                : 'Métrica das "Quinas" (Juntas e Nós Estruturais Soldados)'}
            </strong>
          </div>
          <div style={{ fontSize: '11px', fontWeight: 800, color: cyanAccent, fontFamily: 'var(--font-mono)' }}>
            {weldedJointsReport?.rackJointType === 'aluminum_corner_bracket' && weldedJointsReport.cornerBrackets
              ? `${weldedJointsReport.cornerBrackets.totalBrackets} Cantoneiras Totais`
              : `${weldedJointsReport.totalJoints} Quinas Totais`}
          </div>
        </div>

        {weldedJointsReport?.rackJointType === 'aluminum_corner_bracket' && weldedJointsReport.cornerBrackets ? (
          <>
            <p style={{ margin: 0, fontSize: '10px', color: textSecondary, lineHeight: 1.45, background: cardSubBg, padding: '6px 8px', borderRadius: '5px', borderLeft: `2px solid ${cyanAccent}` }}>
              Montagem a frio com <strong>cantoneiras estruturais de alumínio injetado</strong> e parafusos autobrocantes inox M5/M6. Todos os cortes de perfil são <strong>retos a 90° (topo reto)</strong>, dispensando cortes 45°, solda e disco flap.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '4px' }}>
              <div style={{ background: cardAltBg, border: cardBorder, padding: '4px 6px', borderRadius: '4px', fontSize: '9.5px' }}>
                <span style={{ color: textMuted }}>Cantoneiras 40×40:</span> <strong style={{ color: cyanAccent }}>{weldedJointsReport.cornerBrackets.brackets40x40.total} un</strong>
              </div>
              <div style={{ background: cardAltBg, border: cardBorder, padding: '4px 6px', borderRadius: '4px', fontSize: '9.5px' }}>
                <span style={{ color: textMuted }}>Cantoneiras 30×30:</span> <strong style={{ color: amberAccent }}>{weldedJointsReport.cornerBrackets.brackets30x30.total} un</strong>
              </div>
              <div style={{ background: cardAltBg, border: cardBorder, padding: '4px 6px', borderRadius: '4px', fontSize: '9.5px' }}>
                <span style={{ color: textMuted }}>Parafusos Inox:</span> <strong style={{ color: emeraldAccent }}>{weldedJointsReport.cornerBrackets.totalScrews} un</strong>
              </div>
              <div style={{ background: cardAltBg, border: cardBorder, padding: '4px 6px', borderRadius: '4px', fontSize: '9.5px' }}>
                <span style={{ color: textMuted }}>Tipo de Corte:</span> <strong style={{ color: cyanAccent }}>100% Reto (90°)</strong>
              </div>
            </div>
          </>
        ) : (
          <>
            <p style={{ margin: 0, fontSize: '10px', color: textSecondary, lineHeight: 1.45, background: cardSubBg, padding: '6px 8px', borderRadius: '5px', borderLeft: `2px solid ${cyanAccent}` }}>
              Cada "quina" (encontro de tubos) exige ciclo completo: <strong>corte em esquadria (45º/boca de lobo)</strong>, <strong>esquadro magnético</strong>, <strong>ponteamento 4 faces</strong>, <strong>solda definitiva</strong> e <strong>lixamento com disco flap</strong>.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '4px' }}>
              <div style={{ background: cardAltBg, border: cardBorder, padding: '4px 6px', borderRadius: '4px', fontSize: '9.5px' }}>
                <span style={{ color: textMuted }}>Quinas 45°:</span> <strong style={{ color: cyanAccent }}>{weldedJointsReport.miterCorners45}</strong>
              </div>
              <div style={{ background: cardAltBg, border: cardBorder, padding: '4px 6px', borderRadius: '4px', fontSize: '9.5px' }}>
                <span style={{ color: textMuted }}>Juntas em T:</span> <strong style={{ color: cyanAccent }}>{weldedJointsReport.teeJoints}</strong>
              </div>
              <div style={{ background: cardAltBg, border: cardBorder, padding: '4px 6px', borderRadius: '4px', fontSize: '9.5px' }}>
                <span style={{ color: textMuted }}>Sapatas/Torres:</span> <strong style={{ color: cyanAccent }}>{weldedJointsReport.mountBracketsJoints}</strong>
              </div>
              <div style={{ background: cardAltBg, border: cardBorder, padding: '4px 6px', borderRadius: '4px', fontSize: '9.5px' }}>
                <span style={{ color: textMuted }}>Consumíveis:</span> <strong style={{ color: amberAccent }}>~{weldedJointsReport.consumables.cuttingDiscs4Half} cortes / ~{weldedJointsReport.consumables.flapDiscsGrinding + weldedJointsReport.consumables.flapDiscsFinishing} flaps</strong>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Resumo por Tipo de Perfil Agrupado por Espessura */}
      <div
        style={{
          background: cardBg,
          border: cardBorder,
          borderRadius: '8px',
          padding: '10px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong style={{ fontSize: '11.5px', color: textPrimary }}>Resumo de Barras Comerciais de 6m do Rack (por Espessura):</strong>
          <span style={{ fontSize: '10px', color: textMuted }}>Total: {barStats.totalBars6m} barras de 6m</span>
        </div>

        {barStats.thicknessGroups.map((grp) => (
          <div
            key={grp.groupTitle}
            style={{
              background: cardAltBg,
              border: cyanBorder,
              borderRadius: '6px',
              padding: '8px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '4px' }}>
              <strong style={{ fontSize: '10.5px', color: cyanAccent }}>{grp.groupTitle}</strong>
              <span style={{ fontSize: '10px', color: greenAccent, fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                Subtotal: {grp.totalBars6m} barra{grp.totalBars6m > 1 ? 's' : ''} 6m ({grp.totalMeters.toFixed(1)} m)
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '6px' }}>
              {grp.profiles.map((prof, i) => (
                <div
                  key={i}
                  style={{
                    padding: '6px 8px',
                    borderRadius: '5px',
                    background: cardBg,
                    border: cardBorder
                  }}
                >
                  <div style={{ fontSize: '10px', fontWeight: 700, color: textPrimary }}>{prof.profileSpec}</div>
                  <div style={{ fontSize: '9.5px', color: textSecondary }}>
                    {prof.pieces} cortes • {prof.totalMeters.toFixed(2)} m
                  </div>
                  <div style={{ fontSize: '10.5px', fontWeight: 800, color: greenAccent, marginTop: '2px' }}>
                    📦 {prof.bars6m} barra{prof.bars6m > 1 ? 's' : ''} de 6m
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Resumo de CAPs / Ponteiras Plásticas */}
      {barStats.metalonCaps && barStats.metalonCaps.length > 0 && (
        <div
          style={{
            background: cardBg,
            border: cyanBorder,
            borderRadius: '8px',
            padding: '10px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: '11.5px', color: cyanAccent }}>
              🛡️ CAPs / Ponteiras Plásticas dos Perfis (Alumínio / Ferro)
            </strong>
            <span style={{ fontSize: '10px', color: greenAccent, fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
              Total: {barStats.totalCaps} un
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '6px' }}>
            {barStats.metalonCaps.map((cap) => (
              <div
                key={cap.sizeSpec}
                style={{
                  padding: '6px 8px',
                  borderRadius: '5px',
                  background: cardAltBg,
                  border: cardBorder
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                  <span style={{ fontSize: '10px', fontWeight: 700, color: textPrimary }}>
                    CAP {cap.sizeSpec.replace('x', '×')} mm
                  </span>
                  <span style={{ fontSize: '11px', fontWeight: 800, color: amberAccent, fontFamily: 'var(--font-mono)' }}>
                    {cap.qty} un
                  </span>
                </div>
                <div style={{ fontSize: '9px', color: textMuted, marginTop: '2px', lineHeight: 1.35 }}>
                  {cap.purpose}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Roldanas de Janela & Ferragens do Sistema Deslizante */}
      {barStats.rackHardware && barStats.rackHardware.length > 0 && (() => {
        const hasHeavyDuty = barStats.rackHardware.some(h => h.name.includes('Heavy Duty'));
        const hasThreeBolts = barStats.rackHardware.some(h => h.name.includes('3 Parafusos'));
        return (
          <div
            style={{
              background: cardBg,
              border: cyanBorder,
              borderRadius: '8px',
              padding: '10px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: '11.5px', color: cyanAccent }}>
                {hasHeavyDuty
                  ? '🗄️ Corrediças Telescópicas Heavy Duty & Ferragens'
                  : hasThreeBolts
                    ? '🔩 Sistema Deslizante de 3 Parafusos & Ferragens'
                    : '🪟 Roldanas de Janela & Ferragens do Sistema Deslizante'}
              </strong>
              <span style={{ fontSize: '10px', color: greenAccent, fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                {barStats.rackHardware.reduce((sum, h) => sum + h.qty, 0)} {hasHeavyDuty ? 'itens de corrediça' : hasThreeBolts ? 'itens de guia' : 'itens de esquadria'}
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '6px' }}>
              {barStats.rackHardware.map((hw) => (
                <div
                  key={hw.name}
                  style={{
                    padding: '6px 8px',
                    borderRadius: '5px',
                    background: cardAltBg,
                    border: cardBorder,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '3px'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '10.5px', fontWeight: 700, color: textPrimary, display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <span>{hw.icon || '🔩'}</span>
                      <span>{hw.name}</span>
                    </span>
                    <span style={{ fontSize: '11px', fontWeight: 800, color: cyanAccent, fontFamily: 'var(--font-mono)' }}>
                      {hw.qty} un
                    </span>
                  </div>
                  <div style={{ fontSize: '9.5px', color: textMuted }}>
                    {hw.spec}
                  </div>
                  <div style={{ fontSize: '9px', color: '#64748b', fontStyle: 'italic' }}>
                    {hw.purpose}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* Tabela de Ferragens, Dobradiças & Acessórios Mecânicos do Rack e Baú */}
      {cargoBox?.enabled && (
        <div
          style={{
            background: cardBg,
            border: cyanBorder,
            borderRadius: '8px',
            padding: '10px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: '11.5px', color: cyanAccent }}>
              🔩 Ferragens & Articulações do Baú / Rack Basculante
            </strong>
            <span style={{ fontSize: '10px', color: textSecondary }}>
              Mecanismo de Basculamento Inox
            </span>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10.5px' }}>
              <thead>
                <tr style={{ background: theadBg, color: textMuted, textAlign: 'left' }}>
                  <th style={{ padding: '5px 7px' }}>Componente</th>
                  <th style={{ padding: '5px 7px' }}>Especificação Técnica</th>
                  <th style={{ padding: '5px 7px' }}>Qtd</th>
                  <th style={{ padding: '5px 7px' }}>Aplicação / Função</th>
                </tr>
              </thead>
              <tbody>
                <tr style={{ borderBottom: rowBorder }}>
                  <td style={{ padding: '5px 7px', fontWeight: 600, color: textPrimary }}>
                    Dobradiça Industrial Reforçada Inox 304
                  </td>
                  <td style={{ padding: '5px 7px', color: cyanAccent }}>
                    Aço Inox 304 escovado · chapa 2,0 mm · pino central Ø3,8 mm · 3 gomos · 32 mm
                  </td>
                  <td style={{ padding: '5px 7px', fontWeight: 700, color: amberAccent, fontFamily: 'var(--font-mono)' }}>
                    2 un (par)
                  </td>
                  <td style={{ padding: '5px 7px', color: textMuted, fontSize: '9.5px' }}>
                    Articulação lateral para basculamento do rack solar sobre o baú (lado {cargoBox.hingeSide === 'driver' ? 'motorista' : 'passageiro'})
                  </td>
                </tr>
                <tr style={{ borderBottom: rowBorder }}>
                  <td style={{ padding: '5px 7px', fontWeight: 600, color: textPrimary }}>
                    Parafusos Allen M5 Inox c/ Porca Parlock
                  </td>
                  <td style={{ padding: '5px 7px', color: cyanAccent }}>
                    M5 × 25 mm Aço Inox A2 · cabeça abaulada sextavada interna · porcas autofreio
                  </td>
                  <td style={{ padding: '5px 7px', fontWeight: 700, color: amberAccent, fontFamily: 'var(--font-mono)' }}>
                    8 un
                  </td>
                  <td style={{ padding: '5px 7px', color: textMuted, fontSize: '9.5px' }}>
                    Fixação das abas das 2 dobradiças nas torres verticais e longarinas móveis do rack
                  </td>
                </tr>
                <tr style={{ borderBottom: rowBorder }}>
                  <td style={{ padding: '5px 7px', fontWeight: 600, color: textPrimary }}>
                    Pistão a Gás / Amortecedor Pneumático
                  </td>
                  <td style={{ padding: '5px 7px', color: cyanAccent }}>
                    Curso ~280 mm · terminais olhal esférico rotativo · haste cromada
                  </td>
                  <td style={{ padding: '5px 7px', fontWeight: 700, color: amberAccent, fontFamily: 'var(--font-mono)' }}>
                    2 un (par)
                  </td>
                  <td style={{ padding: '5px 7px', color: textMuted, fontSize: '9.5px' }}>
                    Alívio de peso e sustentação aberta do rack solar inclinado para acesso ao baú
                  </td>
                </tr>
                <tr style={{ borderBottom: rowBorder }}>
                  <td style={{ padding: '5px 7px', fontWeight: 600, color: textPrimary }}>
                    Fecho Rápido de Pressão c/ Trava Inox 304 (Toggle Clamp)
                  </td>
                  <td style={{ padding: '5px 7px', color: cyanAccent }}>
                    Aço zincado / inox · manopla emborrachada vermelha · suporte p/ cadeado
                  </td>
                  <td style={{ padding: '5px 7px', fontWeight: 700, color: amberAccent, fontFamily: 'var(--font-mono)' }}>
                    2 un
                  </td>
                  <td style={{ padding: '5px 7px', color: textMuted, fontSize: '9.5px' }}>
                    Travamento seguro anti-vibração do rack contra as torres de apoio no lado oposto à dobradiça
                  </td>
                </tr>
                {cargoBox.isTelescopic !== false && (
                  <tr style={{ borderBottom: rowBorder }}>
                    <td style={{ padding: '5px 7px', fontWeight: 600, color: textPrimary }}>
                      Pinos de Engate Rápido / Travamento CNC
                    </td>
                    <td style={{ padding: '5px 7px', color: cyanAccent }}>
                      Pino de aço temperado Ø6 mm c/ mola interna e anel puxador
                    </td>
                    <td style={{ padding: '5px 7px', fontWeight: 700, color: amberAccent, fontFamily: 'var(--font-mono)' }}>
                      4 un
                    </td>
                    <td style={{ padding: '5px 7px', color: textMuted, fontSize: '9.5px' }}>
                      Regulagem e travamento de altura das 4 colunas telescópicas da torre
                    </td>
                  </tr>
                )}
                <tr>
                  <td style={{ padding: '5px 7px', fontWeight: 600, color: textPrimary }}>
                    Grampos U-Clamp de Fixação da Cuba
                  </td>
                  <td style={{ padding: '5px 7px', color: cyanAccent }}>
                    Aço inox c/ sapatas de apoio e porcas borboleta/travantes
                  </td>
                  <td style={{ padding: '5px 7px', fontWeight: 700, color: amberAccent, fontFamily: 'var(--font-mono)' }}>
                    4 un
                  </td>
                  <td style={{ padding: '5px 7px', color: textMuted, fontSize: '9.5px' }}>
                    Ancoragem rígida e segura da cuba inferior do baú no subchassi de ferro
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tabela de Cortes de Perfis Agrupada por Espessura */}
      <div
        style={{
          background: cardBg,
          border: cardBorder,
          borderRadius: '8px',
          padding: '10px'
        }}
      >
        <strong style={{ fontSize: '11.5px', color: textPrimary, display: 'block', marginBottom: '6px' }}>
          Lista de Cortes do Rack por Espessura ({barStats.totalPieces} peças):
        </strong>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10.5px' }}>
            <thead>
              <tr style={{ background: theadBg, color: textMuted, textAlign: 'left' }}>
                <th style={{ padding: '4px 6px' }}>Descrição</th>
                <th style={{ padding: '4px 6px' }}>Perfil</th>
                <th style={{ padding: '4px 6px' }}>Comprimento</th>
                <th style={{ padding: '4px 6px' }}>Qtd</th>
                <th style={{ padding: '4px 6px' }}>Metros</th>
              </tr>
            </thead>
            <tbody>
              {barStats.cutThicknessGroups.map((section) => (
                <React.Fragment key={section.groupTitle}>
                  <tr style={{ background: isLight ? '#e0f2fe' : 'rgba(30, 41, 59, 0.90)', borderTop: cyanBorder }}>
                    <td colSpan={5} style={{ padding: '4px 6px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <strong style={{ color: cyanAccent, fontSize: '10px' }}>{section.groupTitle}</strong>
                        <span style={{ fontSize: '9.5px', color: textSecondary, fontFamily: 'var(--font-mono)' }}>
                          {section.totalPieces} peças · {section.totalMeters.toFixed(2)} m
                        </span>
                      </div>
                    </td>
                  </tr>
                  {section.items.map((b) => (
                    <tr key={b.key} style={{ borderBottom: rowBorder }}>
                      <td style={{ padding: '4px 6px', fontWeight: 600, color: textPrimary }}>{b.label}</td>
                      <td style={{ padding: '4px 6px', color: cyanAccent }}>{b.profileSpec}</td>
                      <td style={{ padding: '4px 6px', fontFamily: 'var(--font-mono)', color: textPrimary }}>{b.lengthMm} mm</td>
                      <td style={{ padding: '4px 6px', fontWeight: 700, color: amberAccent }}>{b.qty}</td>
                      <td style={{ padding: '4px 6px', fontFamily: 'var(--font-mono)', color: textPrimary }}>{b.totalLengthM.toFixed(2)} m</td>
                    </tr>
                  ))}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
