import React, { useState } from 'react';
import { WeightBalanceSummary } from '../../utils/weightCalculator';
import { SsfRiskDetailModal } from './SsfRiskDetailModal';

interface CenterOfGravityAxesChartProps {
  summary: WeightBalanceSummary;
  onOpenSsfDetail?: () => void;
}

type ActiveView = 'side' | 'top' | 'front' | 'summary';

export const CenterOfGravityAxesChart: React.FC<CenterOfGravityAxesChartProps> = ({ summary, onOpenSsfDetail }) => {
  const [activeView, setActiveView] = useState<ActiveView>('side');
  const [localSsfModalOpen, setLocalSsfModalOpen] = useState(false);
  const handleOpenModal = onOpenSsfDetail || (() => setLocalSsfModalOpen(true));
  const { cg, floorSharePct, roofSharePct } = summary;

  const combined = cg.combinedCg;
  const payload = cg.payloadCg;

  // Cor do status de estabilidade
  const statusColor =
    cg.stabilityRating === 'excellent'
      ? '#34d399'
      : cg.stabilityRating === 'good'
      ? '#38bdf8'
      : cg.stabilityRating === 'warning'
      ? '#f59e0b'
      : '#f87171';

  return (
    <div
      style={{
        background: '#111827',
        border: '1px solid #1f2937',
        borderRadius: '12px',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
        boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
      }}
    >
      {/* ── Cabeçalho do Card com Seletor de Vistas ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '13px', fontWeight: 800, color: '#f1f5f9', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Centro de Gravidade &amp; Massa
          </span>
          <button
            type="button"
            onClick={handleOpenModal}
            style={{
              fontSize: '10.5px',
              fontWeight: 700,
              padding: '2px 8px',
              borderRadius: '999px',
              background: `${statusColor}22`,
              color: statusColor,
              border: `1px solid ${statusColor}55`,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px'
            }}
            title="Clique para ver o detalhamento completo do Fator de Estabilidade Estática (SSF)"
          >
            <span>
              {cg.stabilityRating === 'excellent'
                ? '● Excelente Estabilidade'
                : cg.stabilityRating === 'good'
                ? '● Boa Estabilidade'
                : cg.stabilityRating === 'warning'
                ? '▲ Atenção Vento Lateral'
                : '⚠️ Alto Risco Tombamento'}
            </span>
            <span style={{ fontSize: '9px', opacity: 0.85 }}>🔍</span>
          </button>
        </div>

        {/* Abas / Modos de visualização */}
        <div
          style={{
            display: 'flex',
            background: '#0f172a',
            padding: '3px',
            borderRadius: '8px',
            border: '1px solid #1e293b',
            gap: '2px',
          }}
        >
          <button
            type="button"
            onClick={() => setActiveView('side')}
            style={{
              border: 'none',
              background: activeView === 'side' ? '#2563eb' : 'transparent',
              color: activeView === 'side' ? '#fff' : '#94a3b8',
              padding: '4px 10px',
              fontSize: '11px',
              fontWeight: 600,
              borderRadius: '6px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              transition: 'all 0.15s ease',
            }}
            title="Vista Lateral: Eixo Z (Longitudinal) × Eixo Y (Vertical/Altura)"
          >
            <span>📐</span> Vista Lateral (Z × Y)
          </button>
          <button
            type="button"
            onClick={() => setActiveView('top')}
            style={{
              border: 'none',
              background: activeView === 'top' ? '#2563eb' : 'transparent',
              color: activeView === 'top' ? '#fff' : '#94a3b8',
              padding: '4px 10px',
              fontSize: '11px',
              fontWeight: 600,
              borderRadius: '6px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              transition: 'all 0.15s ease',
            }}
            title="Vista Superior: Eixo X (Lateral) × Eixo Z (Longitudinal)"
          >
            <span>🧭</span> Vista Superior (X × Z)
          </button>
          <button
            type="button"
            onClick={() => setActiveView('front')}
            style={{
              border: 'none',
              background: activeView === 'front' ? '#2563eb' : 'transparent',
              color: activeView === 'front' ? '#fff' : '#94a3b8',
              padding: '4px 10px',
              fontSize: '11px',
              fontWeight: 600,
              borderRadius: '6px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              transition: 'all 0.15s ease',
            }}
            title="Vista Frontal / Rolagem: Eixo X (Lateral) × Eixo Y (Altura)"
          >
            <span>🛞</span> Tombamento (X × Y)
          </button>
          <button
            type="button"
            onClick={() => setActiveView('summary')}
            style={{
              border: 'none',
              background: activeView === 'summary' ? '#2563eb' : 'transparent',
              color: activeView === 'summary' ? '#fff' : '#94a3b8',
              padding: '4px 10px',
              fontSize: '11px',
              fontWeight: 600,
              borderRadius: '6px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              transition: 'all 0.15s ease',
            }}
            title="Tabela de Cotas e Resumo dos 3 Eixos"
          >
            <span>📊</span> Cotas dos 3 Eixos
          </button>
        </div>
      </div>

      {/* ── Painel de Indicadores Rápidos (Resumo) ── */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
          gap: '8px',
          background: '#090d16',
          padding: '10px 14px',
          borderRadius: '8px',
          border: '1px solid #1e293b',
        }}
      >
        <div>
          <div style={{ fontSize: '10.5px', color: '#64748b' }}>Eixo Y (Altura Solo)</div>
          <div style={{ fontSize: '15px', fontWeight: 800, color: statusColor }}>
            {combined.yMm} mm <span style={{ fontSize: '11px', fontWeight: 500, color: '#94a3b8' }}>({combined.yM.toFixed(2)}m)</span>
          </div>
          <div style={{ fontSize: '10px', color: '#94a3b8', marginTop: '2px' }}>
            Piso: <strong style={{ color: '#38bdf8' }}>{floorSharePct}%</strong> | Teto: <strong style={{ color: roofSharePct > 30 ? '#f59e0b' : '#34d399' }}>{roofSharePct}%</strong>
          </div>
        </div>

        <div>
          <div style={{ fontSize: '10.5px', color: '#64748b' }}>Eixo X (Balanço Lateral)</div>
          <div style={{ fontSize: '15px', fontWeight: 800, color: Math.abs(combined.xMm) < 25 ? '#34d399' : '#f59e0b' }}>
            {combined.xMm === 0 ? '0 mm (Simétrico)' : `${Math.abs(combined.xMm)} mm ${combined.xMm > 0 ? 'Dir (Pass.)' : 'Esq (Mot.)'}`}
          </div>
          <div style={{ fontSize: '10px', color: '#94a3b8', marginTop: '2px' }}>
            Esq: <strong>{cg.leftSidePct}%</strong> | Dir: <strong>{cg.rightSidePct}%</strong>
          </div>
        </div>

        <div>
          <div style={{ fontSize: '10.5px', color: '#64748b' }}>Eixo Z (Entre-Eixos)</div>
          <div style={{ fontSize: '15px', fontWeight: 800, color: '#38bdf8' }}>
            {combined.zMm > 0 ? `+${combined.zMm} mm (Frente)` : `${combined.zMm} mm (Trás)`}
          </div>
          <div style={{ fontSize: '10px', color: '#94a3b8', marginTop: '2px' }}>
            Diant: <strong>{cg.frontAxlePct}%</strong> | Tras: <strong>{cg.rearAxlePct}%</strong>
          </div>
        </div>

        <div>
          <div style={{ fontSize: '10.5px', color: '#64748b' }}>Ângulo Tombamento (SSF)</div>
          <div style={{ fontSize: '15px', fontWeight: 800, color: cg.rolloverAngleDeg >= 45 ? '#34d399' : '#f59e0b' }}>
            {cg.rolloverAngleDeg}° <span style={{ fontSize: '11px', fontWeight: 500, color: '#94a3b8' }}>(SSF {cg.staticStabilityFactor})</span>
          </div>
          <div style={{ fontSize: '10px', color: '#94a3b8', marginTop: '2px' }}>
            Padrão SAE J670
          </div>
        </div>
      </div>

      {/* ── ÁREA PRINCIPAL DO GRÁFICO DE EIXOS (SVG) ── */}
      <div
        style={{
          background: '#070b12',
          border: '1px solid #1e293b',
          borderRadius: '10px',
          padding: '12px',
          position: 'relative',
          overflow: 'hidden',
          minHeight: '260px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
        }}
      >
        {activeView === 'side' && (
          <SideAxesChart combined={combined} payload={payload} cg={cg} roofSharePct={roofSharePct} />
        )}

        {activeView === 'top' && (
          <TopAxesChart combined={combined} payload={payload} cg={cg} />
        )}

        {activeView === 'front' && (
          <FrontRolloverChart combined={combined} cg={cg} />
        )}

        {activeView === 'summary' && (
          <ThreeAxesDetailedTable combined={combined} payload={payload} cg={cg} roofSharePct={roofSharePct} floorSharePct={floorSharePct} />
        )}
      </div>

      {/* ── Nota Técnica e Recomendações ── */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '8px',
          fontSize: '11px',
          color: '#94a3b8',
          background: '#0b1120',
          padding: '8px 12px',
          borderRadius: '6px',
          border: '1px solid #1e293b',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: '260px' }}>
          <span style={{ fontSize: '14px' }}>
            {cg.stabilityRating === 'excellent' ? '🛡️' : cg.stabilityRating === 'good' ? 'ℹ️' : '⚠️'}
          </span>
          <span style={{ lineHeight: '1.4' }}>
            {cg.stabilityMessage} {roofSharePct > 25 && 'Recomenda-se manter o peso do teto abaixo de 25% do total para maior estabilidade contra ventos cruzados.'}
          </span>
        </div>

        <button
          type="button"
          className="welcome-btn"
          onClick={handleOpenModal}
          style={{
            padding: '4px 10px',
            fontSize: '10.5px',
            fontWeight: 800,
            background: cg.stabilityRating === 'critical' ? 'rgba(239, 68, 68, 0.25)' : 'rgba(56, 189, 248, 0.15)',
            borderColor: cg.stabilityRating === 'critical' ? '#ef4444' : '#38bdf8',
            color: cg.stabilityRating === 'critical' ? '#fca5a5' : '#38bdf8',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            minWidth: 'auto',
            height: '28px'
          }}
          title="Ver detalhamento completo do Fator de Estabilidade Estática (SSF)"
        >
          <span>🔍</span>
          <span>Detalhamento SSF &amp; Risco</span>
        </button>
      </div>

      <SsfRiskDetailModal
        isOpen={localSsfModalOpen}
        onClose={() => setLocalSsfModalOpen(false)}
        summary={summary}
      />
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────
 * 1. VISTA LATERAL (EIXO Z × EIXO Y)
 * ───────────────────────────────────────────────────────────── */
interface ViewProps {
  combined: { xMm: number; yMm: number; zMm: number; xM: number; yM: number; zM: number };
  payload: { xMm: number; yMm: number; zMm: number; xM: number; yM: number; zM: number };
  cg: WeightBalanceSummary['cg'];
  roofSharePct?: number;
}

const SideAxesChart: React.FC<ViewProps> = ({ combined, payload, cg, roofSharePct = 0 }) => {
  // Coordenadas SVG:
  // ViewBox: 0 0 680 280
  // Solo (Y=0): y = 230
  // Teto (Y=1.84m): y = 75
  // Rack (Y=2.05m): y = 55
  // Escala Y: (230 - 75) / 1.84 = 84.2 px/m => y_svg = 230 - (y_m * 84.2)
  // Eixo Dianteiro (Z=+1.283m): x = 460
  // Ponto Médio (Z=0): x = 320
  // Eixo Traseiro (Z=-1.283m): x = 180
  // Escala Z: (460 - 180) / 2.566 = 109.1 px/m => x_svg = 320 + (z_m * 109.1)

  const groundY = 230;
  const scaleY = 84.2;
  const midX = 320;
  const scaleZ = 109.1;

  // Posição SVG do CG Combinado (Veículo + Carga)
  const cgSvgX = midX + combined.zM * scaleZ;
  const cgSvgY = groundY - combined.yM * scaleY;

  // Posição SVG do CG da Carga Isolada
  const payloadSvgX = midX + payload.zM * scaleZ;
  const payloadSvgY = groundY - payload.yM * scaleY;

  return (
    <svg viewBox="0 0 680 270" style={{ width: '100%', height: 'auto', display: 'block' }}>
      <defs>
        {/* Grade de fundo milimetrada */}
        <pattern id="gridSide" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#172033" strokeWidth="0.8" />
        </pattern>
        {/* Gradiente da zona de estabilidade vertical */}
        <linearGradient id="safetyGradientSide" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#10b981" stopOpacity="0.12" />
          <stop offset="60%" stopColor="#38bdf8" stopOpacity="0.08" />
          <stop offset="85%" stopColor="#f59e0b" stopOpacity="0.10" />
          <stop offset="100%" stopColor="#f43f5e" stopOpacity="0.18" />
        </linearGradient>
      </defs>

      {/* Grade de fundo */}
      <rect x="0" y="0" width="680" height="270" fill="url(#gridSide)" />

      {/* ── Zona de Altura de Segurança (0 a 0.85m) ── */}
      <rect x="40" y={groundY - 0.72 * scaleY} width="600" height={0.72 * scaleY} fill="#10b981" fillOpacity="0.06" />
      <rect x="40" y={groundY - 0.85 * scaleY} width="600" height={0.13 * scaleY} fill="#f59e0b" fillOpacity="0.08" />
      <line x1="40" y1={groundY - 0.72 * scaleY} x2="640" y2={groundY - 0.72 * scaleY} stroke="#10b981" strokeWidth="1" strokeDasharray="3 3" />
      <text x="645" y={groundY - 0.72 * scaleY + 3} fill="#10b981" fontSize="9" fontWeight="600">Max Ideal (720mm)</text>

      {/* ── Linha do Solo (Y = 0) ── */}
      <line x1="30" y1={groundY} x2="650" y2={groundY} stroke="#334155" strokeWidth="2.5" />
      <text x="655" y={groundY + 4} fill="#64748b" fontSize="10" fontWeight="700">Y=0 (Solo)</text>
      {/* Hachuras do solo */}
      {Array.from({ length: 30 }).map((_, i) => (
        <line key={i} x1={40 + i * 20} y1={groundY} x2={30 + i * 20} y2={groundY + 8} stroke="#1e293b" strokeWidth="1.2" />
      ))}

      {/* ── Silhueta Técnica da Fiat Doblò (Perfil Lateral) ── */}
      {/* Carroceria principal */}
      <path
        d="M 100 215 
           L 100 120 
           Q 105 85 140 85 
           L 440 85 
           L 490 125 
           L 540 145 
           L 550 200 
           L 540 215 
           Z"
        fill="#1e293b"
        fillOpacity="0.45"
        stroke="#475569"
        strokeWidth="1.8"
      />

      {/* Linha do Assoalho da Doblò (Y = 0.55m = 550mm) */}
      <line x1="100" y1={groundY - 0.55 * scaleY} x2="450" y2={groundY - 0.55 * scaleY} stroke="#0284c7" strokeWidth="1.2" strokeDasharray="4 2" />
      <text x="50" y={groundY - 0.55 * scaleY + 3} fill="#38bdf8" fontSize="9.5" fontWeight="600">Assoalho (550mm)</text>

      {/* Linha do Teto Original (Y = 1.84m) */}
      <line x1="140" y1={groundY - 1.84 * scaleY} x2="440" y2={groundY - 1.84 * scaleY} stroke="#64748b" strokeWidth="1.2" strokeDasharray="3 3" />
      <text x="50" y={groundY - 1.84 * scaleY + 3} fill="#94a3b8" fontSize="9.5">Teto (1840mm)</text>

      {/* Rack de Teto & Painéis Solares (Y = 1.95m ~ 2.10m) */}
      <rect x="135" y={groundY - 2.05 * scaleY} width="310" height="12" rx="2" fill="#0369a1" fillOpacity="0.6" stroke="#38bdf8" strokeWidth="1.2" />
      <text x="455" y={groundY - 2.05 * scaleY + 9} fill="#38bdf8" fontSize="9.5" fontWeight="700">Rack & Solar ({roofSharePct}% peso)</text>

      {/* Rodas da Doblò (Pneus com aro) */}
      {/* Roda Traseira (Z = -1.283m => x = 180) */}
      <g transform="translate(180, 215)">
        <circle cx="0" cy="0" r="26" fill="#0f172a" stroke="#64748b" strokeWidth="3" />
        <circle cx="0" cy="0" r="14" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.5" />
        <circle cx="0" cy="0" r="4" fill="#38bdf8" />
        <line x1="0" y1="26" x2="0" y2="-26" stroke="#475569" strokeWidth="0.8" />
        <line x1="-26" y1="0" x2="26" y2="0" stroke="#475569" strokeWidth="0.8" />
      </g>
      {/* Roda Dianteira (Z = +1.283m => x = 460) */}
      <g transform="translate(460, 215)">
        <circle cx="0" cy="0" r="26" fill="#0f172a" stroke="#64748b" strokeWidth="3" />
        <circle cx="0" cy="0" r="14" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.5" />
        <circle cx="0" cy="0" r="4" fill="#38bdf8" />
        <line x1="0" y1="26" x2="0" y2="-26" stroke="#475569" strokeWidth="0.8" />
        <line x1="-26" y1="0" x2="26" y2="0" stroke="#475569" strokeWidth="0.8" />
      </g>

      {/* Linhas verticais dos eixos com cotas */}
      <line x1="180" y1="60" x2="180" y2="245" stroke="#475569" strokeWidth="1" strokeDasharray="4 4" />
      <text x="180" y="258" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontWeight="600">Eixo Tras ({cg.rearAxlePct}%)</text>

      <line x1="460" y1="60" x2="460" y2="245" stroke="#475569" strokeWidth="1" strokeDasharray="4 4" />
      <text x="460" y="258" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontWeight="600">Eixo Diant ({cg.frontAxlePct}%)</text>

      {/* Linha central do entre-eixos (Z = 0) */}
      <line x1={midX} y1="40" x2={midX} y2="245" stroke="#334155" strokeWidth="1" strokeDasharray="2 2" />
      <text x={midX} y="35" textAnchor="middle" fill="#64748b" fontSize="9">Z=0 (Centro)</text>

      {/* Cota do Entre-Eixos (2566 mm) */}
      <line x1="180" y1="238" x2="460" y2="238" stroke="#64748b" strokeWidth="1" />
      <polygon points="180,238 186,235 186,241" fill="#64748b" />
      <polygon points="460,238 454,235 454,241" fill="#64748b" />
      <text x={midX} y="247" textAnchor="middle" fill="#cbd5e1" fontSize="9" fontWeight="600">Entre-eixos L = 2.566 mm</text>

      {/* ── COTA DO CG COMBINADO AO SOLO (EIXO Y) ── */}
      <line x1={cgSvgX} y1={cgSvgY} x2={cgSvgX} y2={groundY} stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="3 2" />
      <line x1={cgSvgX - 8} y1={groundY} x2={cgSvgX + 8} y2={groundY} stroke="#38bdf8" strokeWidth="1.5" />

      {/* ── PONTO DO CG DA CARGA ISOLADA (PAYLOAD CG) ── */}
      <g transform={`translate(${payloadSvgX}, ${payloadSvgY})`}>
        <circle cx="0" cy="0" r="5" fill="#f59e0b" fillOpacity="0.4" stroke="#f59e0b" strokeWidth="1" />
        <circle cx="0" cy="0" r="1.5" fill="#f59e0b" />
        <text x="8" y="3" fill="#f59e0b" fontSize="8.5" fontWeight="600">CG Carga ({payload.yMm}mm)</text>
      </g>

      {/* ── PONTO DO CENTRO DE GRAVIDADE COMBINADO (TARGET) ── */}
      <g transform={`translate(${cgSvgX}, ${cgSvgY})`}>
        {/* Anel de radar pulsante */}
        <circle cx="0" cy="0" r="16" fill="none" stroke="#38bdf8" strokeWidth="1" strokeOpacity="0.35" />
        <circle cx="0" cy="0" r="10" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
        {/* Alvo padrão SAE (quadrantes alternados) */}
        <path d="M 0 0 L 10 0 A 10 10 0 0 1 0 10 Z" fill="#38bdf8" />
        <path d="M 0 0 L -10 0 A 10 10 0 0 1 0 -10 Z" fill="#38bdf8" />
        {/* Cruz de eixos */}
        <line x1="-14" y1="0" x2="14" y2="0" stroke="#f8fafc" strokeWidth="1.2" />
        <line x1="0" y1="-14" x2="0" y2="14" stroke="#f8fafc" strokeWidth="1.2" />
      </g>

      {/* Callout de texto para o CG Principal */}
      <g transform={`translate(${cgSvgX + 18}, ${cgSvgY - 14})`}>
        <rect x="0" y="-12" width="145" height="26" rx="4" fill="#0f172a" fillOpacity="0.9" stroke="#38bdf8" strokeWidth="1" />
        <text x="6" y="2" fill="#f8fafc" fontSize="10" fontWeight="700">
          CG Total: Y={combined.yMm} mm
        </text>
        <text x="6" y="11" fill="#94a3b8" fontSize="8.5">
          Z = {combined.zMm > 0 ? `+${combined.zMm}` : combined.zMm} mm (da linha central)
        </text>
      </g>

      {/* Indicador de convenção de eixos no canto */}
      <g transform="translate(620, 35)">
        <line x1="0" y1="0" x2="0" y2="-24" stroke="#38bdf8" strokeWidth="1.5" />
        <polygon points="0,-24 -3,-18 3,-18" fill="#38bdf8" />
        <text x="5" y="-14" fill="#38bdf8" fontSize="9" fontWeight="700">+Y (Altura)</text>

        <line x1="0" y1="0" x2="-24" y2="0" stroke="#f59e0b" strokeWidth="1.5" />
        <polygon points="-24,0 -18,-3 -18,3" fill="#f59e0b" />
        <text x="-26" y="11" textAnchor="end" fill="#f59e0b" fontSize="9" fontWeight="700">-Z (Traseira)</text>
      </g>
    </svg>
  );
};

/* ─────────────────────────────────────────────────────────────
 * 2. VISTA SUPERIOR / PLANTA (EIXO X × EIXO Z)
 * ───────────────────────────────────────────────────────────── */
const TopAxesChart: React.FC<ViewProps> = ({ combined, payload, cg }) => {
  // ViewBox: 0 0 680 270
  // Centro longitudinal (Z=0): x = 340
  // Centro transversal (X=0): y = 135
  // Escala X (Lateral): Bitola = 1514 mm. Se largura gráfica = 110 px => ~72.6 px/m
  // Escala Z (Longitudinal): Entre-eixos = 2566 mm. Distância rodas = 240 px => ~93.5 px/m

  const centerX = 340;
  const centerY = 135;
  const scaleZ = 93.5;
  const scaleX = 72.6;

  const cgSvgX = centerX + combined.zM * scaleZ;
  const cgSvgY = centerY + (combined.xM * scaleX * 2); // Exagera ligeiramente o desvio X para leitura visual clara

  const payloadSvgX = centerX + payload.zM * scaleZ;
  const payloadSvgY = centerY + (payload.xM * scaleX * 2);

  return (
    <svg viewBox="0 0 680 270" style={{ width: '100%', height: 'auto', display: 'block' }}>
      <defs>
        <pattern id="gridTop" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#172033" strokeWidth="0.8" />
        </pattern>
      </defs>

      <rect x="0" y="0" width="680" height="270" fill="url(#gridTop)" />

      {/* ── Eixo Longitudinal Central (X = 0) ── */}
      <line x1="60" y1={centerY} x2="620" y2={centerY} stroke="#0284c7" strokeWidth="1.2" strokeDasharray="4 2" />
      <text x="625" y={centerY + 3} fill="#38bdf8" fontSize="9.5" fontWeight="600">X = 0 (Centro)</text>

      {/* ── Eixo Transversal Médio (Z = 0) ── */}
      <line x1={centerX} y1="30" x2={centerX} y2="240" stroke="#334155" strokeWidth="1.2" strokeDasharray="3 3" />
      <text x={centerX} y="25" textAnchor="middle" fill="#64748b" fontSize="9.5">Z = 0 (Entre-Eixos)</text>

      {/* ── Contorno em Planta da Fiat Doblò ── */}
      {/* Dimensões: L ~ 4250mm, W ~ 1720mm */}
      <rect
        x="150"
        y={centerY - 65}
        width="380"
        height="130"
        rx="18"
        fill="#1e293b"
        fillOpacity="0.4"
        stroke="#475569"
        strokeWidth="1.8"
      />
      {/* Para-brisa dianteiro */}
      <path d="M 440 75 Q 460 135 440 195" fill="none" stroke="#334155" strokeWidth="1.5" />
      {/* Tampa traseira */}
      <line x1="160" y1="75" x2="160" y2="195" stroke="#334155" strokeWidth="1.5" />

      {/* ── 4 Rodas (Pneus) ── */}
      {/* Dianteira Esquerda (DE) */}
      <rect x="440" y={centerY - 75} width="40" height="16" rx="3" fill="#0f172a" stroke="#94a3b8" strokeWidth="1.5" />
      {/* Dianteira Direita (DD) */}
      <rect x="440" y={centerY + 59} width="40" height="16" rx="3" fill="#0f172a" stroke="#94a3b8" strokeWidth="1.5" />
      {/* Traseira Esquerda (TE) */}
      <rect x="200" y={centerY - 75} width="40" height="16" rx="3" fill="#0f172a" stroke="#94a3b8" strokeWidth="1.5" />
      {/* Traseira Direita (TD) */}
      <rect x="200" y={centerY + 59} width="40" height="16" rx="3" fill="#0f172a" stroke="#94a3b8" strokeWidth="1.5" />

      {/* Rótulos dos Lados */}
      <text x="130" y={centerY - 80} fill="#94a3b8" fontSize="10" fontWeight="600">← Motorista / Esq (-X) [{cg.leftSidePct}%]</text>
      <text x="130" y={centerY + 92} fill="#94a3b8" fontSize="10" fontWeight="600">← Passageiro / Dir (+X) [{cg.rightSidePct}%]</text>

      {/* Rótulos Frente / Ré */}
      <text x="545" y={centerY - 10} fill="#cbd5e1" fontSize="10" fontWeight="700">Frente (+Z)</text>
      <text x="110" y={centerY - 10} fill="#cbd5e1" fontSize="10" fontWeight="700">Traseira (-Z)</text>

      {/* ── Ponto do CG da Carga Isolada ── */}
      <g transform={`translate(${payloadSvgX}, ${payloadSvgY})`}>
        <circle cx="0" cy="0" r="5" fill="#f59e0b" fillOpacity="0.4" stroke="#f59e0b" strokeWidth="1" />
        <circle cx="0" cy="0" r="1.5" fill="#f59e0b" />
        <text x="8" y="-4" fill="#f59e0b" fontSize="8.5">CG Carga ({payload.xMm}mm)</text>
      </g>

      {/* ── PONTO DO CG COMBINADO ── */}
      {/* Linha de desvio lateral da linha de centro */}
      <line x1={cgSvgX} y1={centerY} x2={cgSvgX} y2={cgSvgY} stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="2 2" />
      <g transform={`translate(${cgSvgX}, ${cgSvgY})`}>
        <circle cx="0" cy="0" r="14" fill="none" stroke="#38bdf8" strokeWidth="1" strokeOpacity="0.35" />
        <circle cx="0" cy="0" r="9" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
        <path d="M 0 0 L 9 0 A 9 9 0 0 1 0 9 Z" fill="#38bdf8" />
        <path d="M 0 0 L -9 0 A 9 9 0 0 1 0 -9 Z" fill="#38bdf8" />
        <line x1="-12" y1="0" x2="12" y2="0" stroke="#f8fafc" strokeWidth="1.2" />
        <line x1="0" y1="-12" x2="0" y2="12" stroke="#f8fafc" strokeWidth="1.2" />
      </g>

      {/* Callout de leitura */}
      <g transform={`translate(${cgSvgX + 16}, ${cgSvgY - 14})`}>
        <rect x="0" y="-12" width="150" height="26" rx="4" fill="#0f172a" fillOpacity="0.9" stroke="#38bdf8" strokeWidth="1" />
        <text x="6" y="2" fill="#f8fafc" fontSize="10" fontWeight="700">
          CG: X = {combined.xMm} mm
        </text>
        <text x="6" y="11" fill="#94a3b8" fontSize="8.5">
          {Math.abs(combined.xMm) < 20 ? 'Equilíbrio Lateral Quase Perfeito' : `${Math.abs(combined.xMm)}mm deslocado`}
        </text>
      </g>

      {/* Rosa dos ventos / Convenção no canto */}
      <g transform="translate(620, 45)">
        <line x1="0" y1="0" x2="20" y2="0" stroke="#38bdf8" strokeWidth="1.5" />
        <polygon points="20,0 15,-3 15,3" fill="#38bdf8" />
        <text x="24" y="3" fill="#38bdf8" fontSize="9" fontWeight="700">+Z</text>

        <line x1="0" y1="0" x2="0" y2="20" stroke="#f59e0b" strokeWidth="1.5" />
        <polygon points="0,20 -3,15 3,15" fill="#f59e0b" />
        <text x="5" y="22" fill="#f59e0b" fontSize="9" fontWeight="700">+X (Dir)</text>
      </g>
    </svg>
  );
};

/* ─────────────────────────────────────────────────────────────
 * 3. VISTA FRONTAL / ESTABILIDADE DE TOMBAMENTO (EIXO X × EIXO Y)
 * ───────────────────────────────────────────────────────────── */
interface FrontProps {
  combined: { xMm: number; yMm: number; zMm: number; xM: number; yM: number; zM: number };
  cg: WeightBalanceSummary['cg'];
}

const FrontRolloverChart: React.FC<FrontProps> = ({ combined, cg }) => {
  // ViewBox: 0 0 680 270
  // Solo: y = 220
  // Centro transversal: x = 340
  // Bitola Doblò: 1514 mm. No gráfico: 220 px => x_roda_esq = 340 - 110 = 230, x_roda_dir = 340 + 110 = 450
  // Altura: 1.84m ~ 140 px => Teto em y = 220 - 140 = 80

  const groundY = 220;
  const centerX = 340;
  const halfTrackPx = 110;
  const leftWheelX = centerX - halfTrackPx;
  const rightWheelX = centerX + halfTrackPx;
  const scaleY = 76.0;

  const cgSvgX = centerX + combined.xM * 80;
  const cgSvgY = groundY - combined.yM * scaleY;

  return (
    <svg viewBox="0 0 680 270" style={{ width: '100%', height: 'auto', display: 'block' }}>
      <defs>
        <pattern id="gridFront" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#172033" strokeWidth="0.8" />
        </pattern>
      </defs>

      <rect x="0" y="0" width="680" height="270" fill="url(#gridFront)" />

      {/* Linha do Solo */}
      <line x1="40" y1={groundY} x2="640" y2={groundY} stroke="#334155" strokeWidth="2.5" />
      <text x="645" y={groundY + 4} fill="#64748b" fontSize="10">Solo (Y=0)</text>

      {/* Triângulo de Estabilidade Estática (Linhas do ponto de contato dos pneus até o CG) */}
      <polygon
        points={`${leftWheelX},${groundY} ${cgSvgX},${cgSvgY} ${rightWheelX},${groundY}`}
        fill="#38bdf8"
        fillOpacity="0.08"
        stroke="#0284c7"
        strokeWidth="1.2"
        strokeDasharray="4 2"
      />

      {/* Silhueta Frontal da Doblò */}
      <path
        d={`M ${centerX - 125} ${groundY - 15}
            L ${centerX - 125} 125
            Q ${centerX - 120} 80 ${centerX - 80} 80
            L ${centerX + 80} 80
            Q ${centerX + 120} 80 ${centerX + 125} 125
            L ${centerX + 125} ${groundY - 15}
            Z`}
        fill="#1e293b"
        fillOpacity="0.45"
        stroke="#475569"
        strokeWidth="1.8"
      />

      {/* Rack de Teto com Bagageiro / Painéis */}
      <rect x={centerX - 90} y={groundY - 2.05 * scaleY} width="180" height="12" rx="2" fill="#0369a1" fillOpacity="0.6" stroke="#38bdf8" strokeWidth="1.2" />

      {/* Para-brisa frontal */}
      <path
        d={`M ${centerX - 70} 88 L ${centerX + 70} 88 L ${centerX + 90} 130 L ${centerX - 90} 130 Z`}
        fill="#0f172a"
        fillOpacity="0.6"
        stroke="#334155"
        strokeWidth="1"
      />

      {/* Rodas Frontais */}
      {/* Roda Esquerda */}
      <rect x={leftWheelX - 16} y={groundY - 26} width="32" height="26" rx="4" fill="#0f172a" stroke="#64748b" strokeWidth="2" />
      {/* Roda Direita */}
      <rect x={rightWheelX - 16} y={groundY - 26} width="32" height="26" rx="4" fill="#0f172a" stroke="#64748b" strokeWidth="2" />

      {/* Bitola / Cota Track Width (1514 mm) */}
      <line x1={leftWheelX} y1={groundY + 14} x2={rightWheelX} y2={groundY + 14} stroke="#64748b" strokeWidth="1" />
      <polygon points={`${leftWheelX},${groundY + 14} ${leftWheelX + 6},${groundY + 11} ${leftWheelX + 6},${groundY + 17}`} fill="#64748b" />
      <polygon points={`${rightWheelX},${groundY + 14} ${rightWheelX - 6},${groundY + 11} ${rightWheelX - 6},${groundY + 17}`} fill="#64748b" />
      <text x={centerX} y={groundY + 26} textAnchor="middle" fill="#cbd5e1" fontSize="9.5" fontWeight="600">
        Bitola Média T = 1.514 mm
      </text>

      {/* Linha Central Vertical (X = 0) */}
      <line x1={centerX} y1="40" x2={centerX} y2={groundY} stroke="#334155" strokeWidth="1" strokeDasharray="3 3" />

      {/* Arco do Ângulo Estático de Tombamento (Rollover Angle) */}
      <g transform={`translate(${leftWheelX}, ${groundY})`}>
        <text x="25" y="-10" fill="#34d399" fontSize="10" fontWeight="700">
          θ = {cg.rolloverAngleDeg}°
        </text>
      </g>

      {/* ── PONTO DO CG ── */}
      <line x1={cgSvgX} y1={cgSvgY} x2={cgSvgX} y2={groundY} stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="3 2" />
      <g transform={`translate(${cgSvgX}, ${cgSvgY})`}>
        <circle cx="0" cy="0" r="14" fill="none" stroke="#38bdf8" strokeWidth="1" strokeOpacity="0.35" />
        <circle cx="0" cy="0" r="9" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
        <path d="M 0 0 L 9 0 A 9 9 0 0 1 0 9 Z" fill="#38bdf8" />
        <path d="M 0 0 L -9 0 A 9 9 0 0 1 0 -9 Z" fill="#38bdf8" />
        <line x1="-12" y1="0" x2="12" y2="0" stroke="#f8fafc" strokeWidth="1.2" />
        <line x1="0" y1="-12" x2="0" y2="12" stroke="#f8fafc" strokeWidth="1.2" />
      </g>

      {/* Callout de Métricas */}
      <g transform={`translate(${cgSvgX + 18}, ${cgSvgY - 14})`}>
        <rect x="0" y="-14" width="160" height="30" rx="4" fill="#0f172a" fillOpacity="0.9" stroke="#38bdf8" strokeWidth="1" />
        <text x="6" y="0" fill="#f8fafc" fontSize="10" fontWeight="700">
          Altura CG: {combined.yMm} mm
        </text>
        <text x="6" y="11" fill="#34d399" fontSize="8.5" fontWeight="600">
          SSF: {cg.staticStabilityFactor} (Ângulo: {cg.rolloverAngleDeg}°)
        </text>
      </g>

      {/* Bloco explicativo à esquerda */}
      <g transform="translate(50, 60)">
        <rect x="0" y="0" width="130" height="85" rx="6" fill="#0f172a" stroke="#1e293b" strokeWidth="1" />
        <text x="10" y="18" fill="#38bdf8" fontSize="10" fontWeight="700">Fórmula de Tombamento</text>
        <text x="10" y="34" fill="#94a3b8" fontSize="8.5">SSF = Bitola / (2 × Altura)</text>
        <text x="10" y="48" fill="#94a3b8" fontSize="8.5">θ = arctan(SSF)</text>
        <text x="10" y="66" fill="#cbd5e1" fontSize="9" fontWeight="600">Limite Seguro: &gt; 42°</text>
        <text
          x="10"
          y="78"
          fill={cg.stabilityRating === 'critical' ? '#f87171' : cg.stabilityRating === 'warning' ? '#f59e0b' : '#34d399'}
          fontSize="9"
          fontWeight="700"
        >
          Atual: {cg.rolloverAngleDeg}° ({cg.stabilityRating === 'critical' ? 'Risco' : cg.stabilityRating === 'warning' ? 'Atenção' : 'Seguro'})
        </text>
      </g>
    </svg>
  );
};

/* ─────────────────────────────────────────────────────────────
 * 4. TABELA DE COTAS E DETALHAMENTO DOS 3 EIXOS (CAD RESUMO)
 * ───────────────────────────────────────────────────────────── */
interface TableProps {
  combined: { xMm: number; yMm: number; zMm: number; xM: number; yM: number; zM: number };
  payload: { xMm: number; yMm: number; zMm: number; xM: number; yM: number; zM: number };
  cg: WeightBalanceSummary['cg'];
  roofSharePct: number;
  floorSharePct: number;
}

const ThreeAxesDetailedTable: React.FC<TableProps> = ({
  combined,
  payload,
  cg,
  roofSharePct,
  floorSharePct,
}) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '6px' }}>
      <div style={{ fontSize: '12px', fontWeight: 700, color: '#e2e8f0', display: 'flex', alignItems: 'center', gap: '6px' }}>
        <span>📐</span> Matriz de Coordenadas de Engenharia (SAE J670)
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', textAlign: 'left' }}>
          <thead>
            <tr style={{ background: '#0f172a', borderBottom: '1px solid #1e293b', color: '#94a3b8' }}>
              <th style={{ padding: '8px 10px' }}>Eixo Cartesiano</th>
              <th style={{ padding: '8px 10px' }}>Sentido Físico</th>
              <th style={{ padding: '8px 10px' }}>CG Carga (Overland)</th>
              <th style={{ padding: '8px 10px' }}>CG Total Combinado</th>
              <th style={{ padding: '8px 10px' }}>Distribuição & Balanço</th>
              <th style={{ padding: '8px 10px' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {/* Eixo Y */}
            <tr style={{ borderBottom: '1px solid #1e293b' }}>
              <td style={{ padding: '8px 10px', fontWeight: 700, color: '#38bdf8' }}>Eixo Y (Vertical)</td>
              <td style={{ padding: '8px 10px', color: '#cbd5e1' }}>Solo (0mm) → Teto (1840mm) → Rack (2050mm)</td>
              <td style={{ padding: '8px 10px', color: '#f59e0b', fontWeight: 600 }}>{payload.yMm} mm</td>
              <td style={{ padding: '8px 10px', color: '#34d399', fontWeight: 700 }}>{combined.yMm} mm ({combined.yM.toFixed(2)}m)</td>
              <td style={{ padding: '8px 10px', color: '#e2e8f0' }}>
                Assoalho: <strong>{floorSharePct}%</strong> | Teto: <strong>{roofSharePct}%</strong>
              </td>
              <td style={{ padding: '8px 10px' }}>
                <span style={{ color: combined.yMm <= 750 ? '#34d399' : '#f59e0b', fontWeight: 600 }}>
                  {combined.yMm <= 750 ? '● Baixo / Seguro' : '▲ Moderado'}
                </span>
              </td>
            </tr>

            {/* Eixo X */}
            <tr style={{ borderBottom: '1px solid #1e293b' }}>
              <td style={{ padding: '8px 10px', fontWeight: 700, color: '#a78bfa' }}>Eixo X (Transversal)</td>
              <td style={{ padding: '8px 10px', color: '#cbd5e1' }}>Motorista (-X) ↔ Linha Centro (0) ↔ Passageiro (+X)</td>
              <td style={{ padding: '8px 10px', color: '#f59e0b', fontWeight: 600 }}>{payload.xMm} mm</td>
              <td style={{ padding: '8px 10px', color: '#34d399', fontWeight: 700 }}>{combined.xMm} mm</td>
              <td style={{ padding: '8px 10px', color: '#e2e8f0' }}>
                Esq: <strong>{cg.leftSidePct}%</strong> ({cg.leftSideKg}kg) | Dir: <strong>{cg.rightSidePct}%</strong> ({cg.rightSideKg}kg)
              </td>
              <td style={{ padding: '8px 10px' }}>
                <span style={{ color: Math.abs(combined.xMm) < 25 ? '#34d399' : '#f59e0b', fontWeight: 600 }}>
                  {Math.abs(combined.xMm) < 25 ? '● Simétrico' : '▲ Desvio Lateral'}
                </span>
              </td>
            </tr>

            {/* Eixo Z */}
            <tr style={{ borderBottom: '1px solid #1e293b' }}>
              <td style={{ padding: '8px 10px', fontWeight: 700, color: '#f43f5e' }}>Eixo Z (Longitudinal)</td>
              <td style={{ padding: '8px 10px', color: '#cbd5e1' }}>Traseira (-1283mm) ↔ Centro (0) ↔ Dianteira (+1283mm)</td>
              <td style={{ padding: '8px 10px', color: '#f59e0b', fontWeight: 600 }}>{payload.zMm} mm</td>
              <td style={{ padding: '8px 10px', color: '#34d399', fontWeight: 700 }}>{combined.zMm} mm</td>
              <td style={{ padding: '8px 10px', color: '#e2e8f0' }}>
                Diant: <strong>{cg.frontAxlePct}%</strong> ({cg.frontAxleKg}kg) | Tras: <strong>{cg.rearAxlePct}%</strong> ({cg.rearAxleKg}kg)
              </td>
              <td style={{ padding: '8px 10px' }}>
                <span style={{ color: '#34d399', fontWeight: 600 }}>● Tração FWD Ideal</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10.5px', color: '#64748b', marginTop: '4px' }}>
        <span>* Base de cálculo: Tara Doblò 1.250 kg + Carga ativa modelada ({cg.payloadCg.yMm > 0 ? 'dinâmica' : 'estática'}).</span>
        <span>Entre-eixos: 2.566 mm | Bitola: 1.514 mm</span>
      </div>
    </div>
  );
};
