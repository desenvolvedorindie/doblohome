import React from 'react';
import { WeightBalanceSummary } from '../../utils/weightCalculator';

export interface SsfRiskDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  summary: WeightBalanceSummary;
}

export const SsfRiskDetailModal: React.FC<SsfRiskDetailModalProps> = ({
  isOpen,
  onClose,
  summary
}) => {
  if (!isOpen) return null;

  const { cg, roofSharePct, floorSharePct, roofTotalKg, roofDynamicUsagePct, isRoofOverloaded, isVehicleOverloaded } = summary;
  const ssf = cg.staticStabilityFactor;
  const rolloverAngle = cg.rolloverAngleDeg;
  const combinedYMm = cg.combinedCg.yMm;
  const combinedYM = cg.combinedCg.yM;
  const trackWidthM = 1.514;
  const criticalAccelMs2 = +(ssf * 9.81).toFixed(2);

  const statusColor =
    cg.stabilityRating === 'excellent'
      ? '#34d399'
      : cg.stabilityRating === 'good'
      ? '#38bdf8'
      : cg.stabilityRating === 'warning'
      ? '#f59e0b'
      : '#f87171';

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 10000 }}>
      <div
        className="modal-container"
        style={{
          maxWidth: '780px',
          width: '95%',
          maxHeight: '90vh',
          overflowY: 'auto',
          background: '#0d131f',
          border: `1.5px solid ${statusColor}66`,
          boxShadow: `0 10px 40px rgba(0, 0, 0, 0.7), 0 0 25px ${statusColor}22`
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="modal-header" style={{ borderBottom: '1px solid #1e293b', paddingBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '26px' }}>🛡️</span>
            <div>
              <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 800, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>Detalhamento de Estabilidade Dinâmica &amp; Fator SSF</span>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '999px',
                    background: `${statusColor}25`,
                    color: statusColor,
                    border: `1px solid ${statusColor}55`,
                  }}
                >
                  {cg.stabilityRating === 'excellent'
                    ? '● Excelente'
                    : cg.stabilityRating === 'good'
                    ? '● Seguro'
                    : cg.stabilityRating === 'warning'
                    ? '▲ Atenção Vento'
                    : '⚠️ Alto Risco Tombamento'}
                </span>
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: '11.5px', color: '#94a3b8' }}>
                Análise cinemática de rollover (SAE J670 / NHTSA), aceleração lateral crítica e centro de gravidade da Fiat Doblò.
              </p>
            </div>
          </div>
          <button className="btn-close" onClick={onClose} title="Fechar modal">✕</button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', paddingTop: '14px' }}>
          {/* 1. Alerta de Diagnóstico Principal */}
          <div
            style={{
              background: `${statusColor}18`,
              border: `1px solid ${statusColor}55`,
              borderRadius: '8px',
              padding: '12px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: statusColor, fontWeight: 800, fontSize: '13px' }}>
              <span>{cg.stabilityRating === 'critical' ? '⚠️' : cg.stabilityRating === 'warning' ? '▲' : '✓'}</span>
              <span>
                {cg.stabilityRating === 'critical'
                  ? 'Alerta Crítico: Centro de Gravidade Elevado & Risco de Rollover'
                  : cg.stabilityRating === 'warning'
                  ? 'Atenção Operacional: Massa Elevada no Teto e Sensibilidade a Vento Lateral'
                  : 'Veículo em Condições Seguras de Estabilidade Dinâmica'}
              </span>
            </div>
            <p style={{ margin: 0, fontSize: '11.5px', color: '#e2e8f0', lineHeight: 1.5 }}>
              {cg.stabilityMessage}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginTop: '4px', fontSize: '11px', color: '#cbd5e1' }}>
              <span>
                • Distribuição: <strong>{floorSharePct}% no piso</strong> vs <strong style={{ color: roofSharePct > 25 ? '#f87171' : '#38bdf8' }}>{roofSharePct}% no teto</strong> (Recomendado &lt; 25%)
              </span>
              <span>
                • Carga no teto: <strong style={{ color: isRoofOverloaded ? '#f87171' : '#f59e0b' }}>{roofTotalKg} kg</strong> ({roofDynamicUsagePct}% do teto máx de 100 kg)
              </span>
              {isVehicleOverloaded && (
                <span style={{ color: '#f87171', fontWeight: 700 }}>
                  • ⚠️ Veículo ultrapassou o limite total de carga útil homologado!
                </span>
              )}
            </div>
          </div>

          {/* 2. O que é o SSF e Fórmula Matemática */}
          <div
            style={{
              background: '#0a101d',
              border: '1px solid #1e293b',
              borderRadius: '8px',
              padding: '14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: '12.5px', color: '#38bdf8' }}>
                📐 O que é o SSF (Static Stability Factor) e Como Ele é Calculado?
              </strong>
              <span style={{ fontSize: '10px', color: '#94a3b8' }}>Norma Oficial NHTSA / DOT USA</span>
            </div>

            <p style={{ margin: 0, fontSize: '11px', color: '#cbd5e1', lineHeight: 1.5 }}>
              O <strong>SSF</strong> é o indicador primário de segurança utilizado mundialmente por agências de trânsito (NHTSA/EUA e EuroNCAP) para prever a tendência física de um veículo <strong>capotar (rollover)</strong> em manobras evasivas bruscas ou rajadas de vento lateral.
            </p>

            {/* Fórmula em Destaque */}
            <div
              style={{
                background: 'rgba(2, 6, 23, 0.75)',
                border: '1px solid rgba(56, 189, 248, 0.35)',
                borderRadius: '6px',
                padding: '10px 14px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '15px', fontWeight: 800, color: '#f8fafc' }}>
                SSF = T ÷ (2 × H)
              </div>
              <div style={{ fontSize: '10.5px', color: '#94a3b8', textAlign: 'center' }}>
                Onde: <strong style={{ color: '#38bdf8' }}>T = Bitola da Doblò (1.514 m)</strong> e <strong style={{ color: '#f59e0b' }}>H = Altura do CG Combinado ({combinedYM.toFixed(3)} m)</strong>
              </div>
              <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#34d399', marginTop: '2px' }}>
                SSF Atual = 1.514 ÷ (2 × {combinedYM.toFixed(3)}) = {ssf}
              </div>
            </div>

            {/* Variáveis Calculadas do seu Veículo */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '8px' }}>
              <div style={{ background: '#111827', padding: '8px 10px', borderRadius: '6px', border: '1px solid #1f2937' }}>
                <span style={{ fontSize: '9.5px', color: '#94a3b8', display: 'block' }}>ALTURA DO CG (H = Y)</span>
                <strong style={{ fontSize: '14px', color: combinedYMm > 800 ? '#f87171' : combinedYMm > 740 ? '#f59e0b' : '#34d399' }}>
                  {combinedYMm} mm
                </strong>
                <span style={{ fontSize: '9px', color: '#64748b', display: 'block' }}>
                  Distância vertical do solo
                </span>
              </div>

              <div style={{ background: '#111827', padding: '8px 10px', borderRadius: '6px', border: '1px solid #1f2937' }}>
                <span style={{ fontSize: '9.5px', color: '#94a3b8', display: 'block' }}>FATOR SSF</span>
                <strong style={{ fontSize: '14px', color: statusColor }}>
                  {ssf}
                </strong>
                <span style={{ fontSize: '9px', color: '#64748b', display: 'block' }}>
                  Ideal veicular: &ge; 1.15
                </span>
              </div>

              <div style={{ background: '#111827', padding: '8px 10px', borderRadius: '6px', border: '1px solid #1f2937' }}>
                <span style={{ fontSize: '9.5px', color: '#94a3b8', display: 'block' }}>ÂNGULO DE TOMBAMENTO (θ)</span>
                <strong style={{ fontSize: '14px', color: rolloverAngle < 40 ? '#f87171' : rolloverAngle < 45 ? '#f59e0b' : '#34d399' }}>
                  {rolloverAngle}°
                </strong>
                <span style={{ fontSize: '9px', color: '#64748b', display: 'block' }}>
                  θ = arctan(SSF)
                </span>
              </div>

              <div style={{ background: '#111827', padding: '8px 10px', borderRadius: '6px', border: '1px solid #1f2937' }}>
                <span style={{ fontSize: '9.5px', color: '#94a3b8', display: 'block' }}>ACELERAÇÃO LATERAL LIMITE</span>
                <strong style={{ fontSize: '14px', color: '#cbd5e1' }}>
                  {criticalAccelMs2} m/s² ({ssf}g)
                </strong>
                <span style={{ fontSize: '9px', color: '#64748b', display: 'block' }}>
                  Descolamento de rodas em curvas
                </span>
              </div>
            </div>
          </div>

          {/* 3. Tabela Comparativa de Níveis de Risco NHTSA */}
          <div
            style={{
              background: '#0a101d',
              border: '1px solid #1e293b',
              borderRadius: '8px',
              padding: '12px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px'
            }}
          >
            <strong style={{ fontSize: '12px', color: '#f8fafc' }}>
              📊 Escala de Avaliação de Risco de Capotamento (NHTSA Star Rating)
            </strong>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10.5px', textAlign: 'left' }}>
                <thead>
                  <tr style={{ background: '#111827', borderBottom: '1px solid #1f2937', color: '#94a3b8' }}>
                    <th style={{ padding: '6px 8px' }}>Classificação</th>
                    <th style={{ padding: '6px 8px' }}>Faixa SSF</th>
                    <th style={{ padding: '6px 8px' }}>Risco de Capotamento</th>
                    <th style={{ padding: '6px 8px' }}>Comportamento Dinâmico</th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ borderBottom: '1px solid #1f2937', background: ssf >= 1.30 ? 'rgba(16, 185, 129, 0.15)' : 'transparent' }}>
                    <td style={{ padding: '6px 8px', fontWeight: 700, color: '#34d399' }}>
                      ★★★★★ Excelente
                    </td>
                    <td style={{ padding: '6px 8px', fontFamily: 'var(--font-mono)' }}>&ge; 1.30</td>
                    <td style={{ padding: '6px 8px', color: '#34d399' }}>&lt; 10%</td>
                    <td style={{ padding: '6px 8px', color: '#cbd5e1' }}>Sedans, hatchbacks e vans originais de fábrica sem carga no teto.</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid #1f2937', background: ssf >= 1.15 && ssf < 1.30 ? 'rgba(56, 189, 248, 0.15)' : 'transparent' }}>
                    <td style={{ padding: '6px 8px', fontWeight: 700, color: '#38bdf8' }}>
                      ★★★★☆ Seguro
                    </td>
                    <td style={{ padding: '6px 8px', fontFamily: 'var(--font-mono)' }}>1.15 a 1.29</td>
                    <td style={{ padding: '6px 8px', color: '#38bdf8' }}>10% a 20%</td>
                    <td style={{ padding: '6px 8px', color: '#cbd5e1' }}>SUVs e vans motorhome com equipamentos pesados montados sob o assoalho.</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid #1f2937', background: ssf >= 1.00 && ssf < 1.15 ? 'rgba(245, 158, 11, 0.15)' : 'transparent' }}>
                    <td style={{ padding: '6px 8px', fontWeight: 700, color: '#fbbf24' }}>
                      ★★★☆☆ Atenção
                    </td>
                    <td style={{ padding: '6px 8px', fontFamily: 'var(--font-mono)' }}>1.00 a 1.14</td>
                    <td style={{ padding: '6px 8px', color: '#fbbf24' }}>20% a 30%</td>
                    <td style={{ padding: '6px 8px', color: '#cbd5e1' }}>Vans com bagageiro de teto carregado. Exige redução de velocidade em serras e curvas.</td>
                  </tr>
                  <tr style={{ background: ssf < 1.00 ? 'rgba(239, 68, 68, 0.2)' : 'transparent' }}>
                    <td style={{ padding: '6px 8px', fontWeight: 800, color: '#f87171' }}>
                      ⚠️ Risco Crítico
                    </td>
                    <td style={{ padding: '6px 8px', fontFamily: 'var(--font-mono)', fontWeight: 800, color: '#f87171' }}>&lt; 1.00</td>
                    <td style={{ padding: '6px 8px', fontWeight: 800, color: '#f87171' }}>&gt; 30%</td>
                    <td style={{ padding: '6px 8px', color: '#fca5a5' }}>
                      <strong>Situação atual:</strong> Centro de gravidade muito alto (H &gt; 760mm). Risco de levantamento de rodas em manobras bruscas.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* 4. Como Melhorar o SSF e Reduzir o Risco (Recomendações Práticas) */}
          <div
            style={{
              background: '#0a101d',
              border: '1px solid rgba(16, 185, 129, 0.35)',
              borderRadius: '8px',
              padding: '12px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px'
            }}
          >
            <strong style={{ fontSize: '12px', color: '#34d399' }}>
              💡 Recomendações de Engenharia para Melhorar o SSF do seu Projeto:
            </strong>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '8px', fontSize: '10.5px' }}>
              <div style={{ background: '#111827', padding: '8px 10px', borderRadius: '6px', border: '1px solid #1f2937' }}>
                <strong style={{ color: '#f59e0b', display: 'block', marginBottom: '2px' }}>
                  1. Descer Equipamentos Pesados para o Piso
                </strong>
                <p style={{ margin: 0, color: '#cbd5e1', lineHeight: 1.4 }}>
                  Como a altura H está no denominador de T ÷ (2 × H), cada 10 cm que você desce itens densos (ex: baterias LiFePO4, ferramentas de aço e caixas de ferramentas), o CG rebaixa e o SSF aumenta diretamente.
                </p>
              </div>

              <div style={{ background: '#111827', padding: '8px 10px', borderRadius: '6px', border: '1px solid #1f2937' }}>
                <strong style={{ color: '#38bdf8', display: 'block', marginBottom: '2px' }}>
                  2. Aliviar Carga no Baú do Teto
                </strong>
                <p style={{ margin: 0, color: '#cbd5e1', lineHeight: 1.4 }}>
                  Guarde no baú de teto apenas bagagens volumosas de baixa densidade (sacos de dormir, roupas e isolantes). Deixe os galões de combustível e caixas metálicas no assoalho do porta-malas.
                </p>
              </div>

              <div style={{ background: '#111827', padding: '8px 10px', borderRadius: '6px', border: '1px solid #1f2937' }}>
                <strong style={{ color: '#a78bfa', display: 'block', marginBottom: '2px' }}>
                  3. Caixa D'Água no Assoalho
                </strong>
                <p style={{ margin: 0, color: '#cbd5e1', lineHeight: 1.4 }}>
                  A água possui densidade de 1 kg/litro. Mantendo o reservatório de água no piso da Doblò, ele atua como lastro estabilizador rebaixando o CG.
                </p>
              </div>

              <div style={{ background: '#111827', padding: '8px 10px', borderRadius: '6px', border: '1px solid #1f2937' }}>
                <strong style={{ color: '#34d399', display: 'block', marginBottom: '2px' }}>
                  4. Condução Preventiva na Estrada
                </strong>
                <p style={{ margin: 0, color: '#cbd5e1', lineHeight: 1.4 }}>
                  Em rodovias com rajadas de vento cruzado ou curvas fechadas em declive, reduza a velocidade cruzeiro para manter a aceleração centrífuga abaixo de 0.5g.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Rodapé com Botão Fechar */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px', borderTop: '1px solid #1e293b', paddingTop: '10px' }}>
          <button
            type="button"
            className="welcome-btn welcome-btn-primary"
            onClick={onClose}
            style={{ padding: '6px 20px', fontSize: '12px' }}
          >
            Entendido / Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
