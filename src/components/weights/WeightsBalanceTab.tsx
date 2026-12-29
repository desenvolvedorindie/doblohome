import React, { useState } from 'react';
import { WeightBalanceSummary } from '../../utils/weightCalculator';
import { TirePressureCard } from './TirePressureCard';
import { getWeightStatusColor } from './weightsTheme';

interface WeightsBalanceTabProps {
  isLight: boolean;
  summary: WeightBalanceSummary;
  openModal: (modal: 'cargo-items') => void;
}

export const WeightsBalanceTab: React.FC<WeightsBalanceTabProps> = ({ isLight, summary, openModal }) => {
  const [showSpeedBreakdown, setShowSpeedBreakdown] = useState(false);

  return (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
      {/* Card 1: Capacidade da Fiat Doblò */}
      <div
        style={{
          background: '#111827',
          border: `1px solid ${summary.isVehicleOverloaded ? 'rgba(239, 68, 68, 0.5)' : '#1f2937'}`,
          borderRadius: '12px',
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '12px', fontWeight: 700, color: isLight ? '#475569' : '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Carga Útil da Doblò
          </span>
          <span
            style={{
              fontSize: '11px',
              fontWeight: 700,
              padding: '2px 8px',
              borderRadius: '4px',
              background: summary.isVehicleOverloaded ? 'rgba(239, 68, 68, 0.2)' : 'rgba(16, 185, 129, 0.2)',
              color: summary.isVehicleOverloaded ? '#f87171' : '#34d399',
              border: `1px solid ${summary.isVehicleOverloaded ? 'rgba(239, 68, 68, 0.4)' : 'rgba(16, 185, 129, 0.4)'}`,
            }}
          >
            {summary.isVehicleOverloaded ? 'Sobrecarga' : 'Dentro do Limite'}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
          <span style={{ fontSize: '28px', fontWeight: 800, color: isLight ? '#0f172a' : '#f8fafc' }}>{summary.activeTotalKg} kg</span>
          <span style={{ fontSize: '13px', color: isLight ? '#475569' : '#64748b' }}>/ {summary.dobloPayloadLimitKg} kg máx útil</span>
        </div>

        <div style={{ width: '100%', height: '8px', background: isLight ? '#e2e8f0' : '#1f2937', borderRadius: '4px', overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${Math.min(100, summary.payloadUsagePct)}%`, background: getWeightStatusColor(summary.payloadUsagePct), borderRadius: '4px', transition: 'width 0.3s ease' }} />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', color: isLight ? '#475569' : '#94a3b8' }}>
          <span>{summary.payloadUsagePct}% utilizado</span>
          <span>
            Sobra:{' '}
            <strong style={{ color: summary.remainingPayloadKg > 0 ? (isLight ? '#0284c7' : '#38bdf8') : '#ef4444' }}>
              {summary.remainingPayloadKg} kg
            </strong>
          </span>
        </div>
        <div style={{ fontSize: '11px', color: isLight ? '#334155' : '#cbd5e1', paddingTop: '6px', borderTop: `1px solid ${isLight ? '#e2e8f0' : '#1e293b'}`, display: 'flex', justifyContent: 'space-between' }}>
          <span>🚙 PBT c/ Doblò ({summary.dobloBaseMassKg} kg tara):</span>
          <strong style={{ color: summary.isVehicleOverloaded ? '#ef4444' : isLight ? '#0284c7' : '#38bdf8' }}>
            {summary.totalVehicleWeightKg} kg / {summary.dobloPbtLimitKg} kg
          </strong>
        </div>
      </div>

      {/* Card 2: Carga no Teto */}
      <div
        style={{
          background: isLight ? '#ffffff' : '#111827',
          border: `1px solid ${summary.isRoofOverloaded ? 'rgba(239, 68, 68, 0.5)' : isLight ? '#cbd5e1' : '#1f2937'}`,
          borderRadius: '12px',
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          boxShadow: isLight ? '0 4px 16px rgba(15, 23, 42, 0.08)' : '0 4px 16px rgba(0,0,0,0.3)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '12px', fontWeight: 700, color: isLight ? '#475569' : '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Carga no Teto da Van
          </span>
          <span
            style={{
              fontSize: '11px',
              fontWeight: 700,
              padding: '2px 8px',
              borderRadius: '4px',
              background: summary.isRoofOverloaded ? 'rgba(239, 68, 68, 0.2)' : 'rgba(56, 189, 248, 0.2)',
              color: summary.isRoofOverloaded ? '#f87171' : '#38bdf8',
              border: `1px solid ${summary.isRoofOverloaded ? 'rgba(239, 68, 68, 0.4)' : 'rgba(56, 189, 248, 0.4)'}`,
            }}
          >
            {summary.isRoofOverloaded ? 'Acima de 100 kg' : 'Gabarito Ok'}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
          <span style={{ fontSize: '28px', fontWeight: 800, color: summary.isRoofOverloaded ? '#ef4444' : isLight ? '#0f172a' : '#f8fafc' }}>
            {summary.roofTotalKg} kg
          </span>
          <span style={{ fontSize: '13px', color: isLight ? '#475569' : '#64748b' }}>(Limite Dinâmico: 100 kg)</span>
        </div>

        <div style={{ width: '100%', height: '8px', background: isLight ? '#e2e8f0' : '#1f2937', borderRadius: '4px', overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${Math.min(100, summary.roofDynamicUsagePct)}%`, background: getWeightStatusColor(summary.roofDynamicUsagePct), borderRadius: '4px', transition: 'width 0.3s ease' }} />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', color: isLight ? '#475569' : '#94a3b8' }}>
          <span>{summary.roofDynamicUsagePct}% do teto</span>
          <span>
            Estático no camping: <strong>{summary.roofStaticLimitKg} kg</strong>
          </span>
        </div>
      </div>

      {/* Card 3: Seco vs Cheio */}
      <div
        style={{
          background: isLight ? '#ffffff' : '#111827',
          border: isLight ? '1px solid #cbd5e1' : '1px solid #1f2937',
          borderRadius: '12px',
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          boxShadow: isLight ? '0 4px 16px rgba(15, 23, 42, 0.08)' : '0 4px 16px rgba(0,0,0,0.3)',
        }}
      >
        <div style={{ fontSize: '12px', fontWeight: 700, color: isLight ? '#475569' : '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          Comparativo Seco vs Cheio
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: '11px', color: isLight ? '#475569' : '#64748b' }}>Peso Seco (Sem Fluidos)</div>
            <div style={{ fontSize: '20px', fontWeight: 800, color: isLight ? '#334155' : '#94a3b8' }}>{summary.totalDryKg} kg</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '11px', color: isLight ? '#475569' : '#64748b' }}>Carga Cheia (Água + Potti)</div>
            <div style={{ fontSize: '20px', fontWeight: 800, color: isLight ? '#0284c7' : '#38bdf8' }}>{summary.totalFullKg} kg</div>
          </div>
        </div>
        <div style={{ fontSize: '11px', color: isLight ? '#475569' : '#94a3b8' }}>
          Diferença operacional: <strong>+{(summary.totalFullKg - summary.totalDryKg).toFixed(1)} kg</strong> em água e dejetos.
        </div>
      </div>

      {/* Card 4: Baú de Teto */}
      <div
        style={{
          background: isLight ? '#ffffff' : '#111827',
          border: `1px solid ${summary.isCargoBoxOverloaded ? 'rgba(239, 68, 68, 0.5)' : isLight ? '#cbd5e1' : '#1f2937'}`,
          borderRadius: '12px',
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          boxShadow: isLight ? '0 4px 16px rgba(15, 23, 42, 0.08)' : '0 4px 16px rgba(0,0,0,0.3)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '12px', fontWeight: 700, color: isLight ? '#475569' : '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Carga Útil do Baú de Teto
          </span>
          <span
            style={{
              fontSize: '11px',
              fontWeight: 700,
              padding: '2px 8px',
              borderRadius: '4px',
              background: summary.isCargoBoxOverloaded ? 'rgba(239, 68, 68, 0.2)' : 'rgba(16, 185, 129, 0.2)',
              color: summary.isCargoBoxOverloaded ? '#f87171' : '#34d399',
              border: `1px solid ${summary.isCargoBoxOverloaded ? 'rgba(239, 68, 68, 0.4)' : 'rgba(16, 185, 129, 0.4)'}`,
            }}
          >
            {summary.isCargoBoxOverloaded ? 'Sobrecarga' : 'Capacidade Ok'}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
          <span style={{ fontSize: '28px', fontWeight: 800, color: summary.isCargoBoxOverloaded ? '#ef4444' : isLight ? '#0f172a' : '#f8fafc' }}>
            {summary.cargoBoxItemsWeightKg} kg
          </span>
          <span style={{ fontSize: '13px', color: isLight ? '#475569' : '#64748b' }}>/ {summary.cargoBoxMaxLoadKg} kg máx útil</span>
        </div>

        <div style={{ width: '100%', height: '8px', background: isLight ? '#e2e8f0' : '#1f2937', borderRadius: '4px', overflow: 'hidden' }}>
          <div
            style={{
              height: '100%',
              width: `${Math.min(100, summary.cargoBoxPayloadUsagePct)}%`,
              background: summary.isCargoBoxOverloaded ? '#ef4444' : summary.cargoBoxPayloadUsagePct > 80 ? '#f59e0b' : '#10b981',
              borderRadius: '4px',
              transition: 'width 0.3s ease',
            }}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11.5px', color: '#94a3b8' }}>
          <span>{summary.cargoBoxPayloadUsagePct}% ocupado</span>
          <button type="button" className="btn-compact primary" onClick={() => openModal('cargo-items')} style={{ fontSize: '10.5px', padding: '3px 8px', fontWeight: 700 }}>
            🎒 Gerenciar Itens &rarr;
          </button>
        </div>
      </div>

      {/* Card 5: Velocidade Máxima */}
      <div
        style={{
          background: isLight ? '#ffffff' : '#111827',
          border: `1px solid ${summary.speedLimits.recommendedCruiseMaxKmh < 95 ? 'rgba(245, 158, 11, 0.5)' : isLight ? '#cbd5e1' : '#1f2937'}`,
          borderRadius: '12px',
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          boxShadow: isLight ? '0 4px 16px rgba(15, 23, 42, 0.08)' : '0 4px 16px rgba(0,0,0,0.3)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '12px', fontWeight: 700, color: isLight ? '#475569' : '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Velocidade Máxima Estimada
          </span>
          <span
            style={{
              fontSize: '11px',
              fontWeight: 700,
              padding: '2px 8px',
              borderRadius: '4px',
              background:
                summary.speedLimits.recommendedCruiseMaxKmh < 90
                  ? 'rgba(239, 68, 68, 0.2)'
                  : summary.speedLimits.recommendedCruiseMaxKmh < 105
                    ? 'rgba(245, 158, 11, 0.2)'
                    : 'rgba(16, 185, 129, 0.2)',
              color:
                summary.speedLimits.recommendedCruiseMaxKmh < 90
                  ? '#f87171'
                  : summary.speedLimits.recommendedCruiseMaxKmh < 105
                    ? '#fbbf24'
                    : '#34d399',
              border: `1px solid ${
                summary.speedLimits.recommendedCruiseMaxKmh < 90
                  ? 'rgba(239, 68, 68, 0.4)'
                  : summary.speedLimits.recommendedCruiseMaxKmh < 105
                    ? 'rgba(245, 158, 11, 0.4)'
                    : 'rgba(16, 185, 129, 0.4)'
              }`,
            }}
          >
            {summary.speedLimits.limitingFactor === 'legal_cruise'
              ? 'Cruzeiro Livre'
              : summary.speedLimits.limitingFactor === 'roof_load'
                ? 'Limite Teto/Vento'
                : summary.speedLimits.limitingFactor === 'payload_braking'
                  ? 'Limite Frenagem/PBT'
                  : 'Limite Estabilidade SSF'}
          </span>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <div>
            <div style={{ fontSize: '10.5px', color: isLight ? '#475569' : '#64748b' }}>Cruzeiro Seguro (Rodovia)</div>
            <span style={{ fontSize: '26px', fontWeight: 800, color: isLight ? '#0284c7' : '#38bdf8' }}>
              {summary.speedLimits.recommendedCruiseMaxKmh} km/h
            </span>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '10.5px', color: isLight ? '#475569' : '#64748b' }}>Máx. Teórica (Doblò 1.8)</div>
            <span style={{ fontSize: '18px', fontWeight: 800, color: isLight ? '#0f172a' : '#f8fafc' }}>
              {summary.speedLimits.theoreticalTopSpeedKmh} km/h
            </span>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '6px',
            fontSize: '10.5px',
            background: isLight ? '#f8fafc' : '#090d16',
            padding: '8px',
            borderRadius: '8px',
            border: isLight ? '1px solid #e2e8f0' : '1px solid #1e293b',
          }}
        >
          <div>
            <div style={{ color: isLight ? '#475569' : '#64748b', fontSize: '9.5px' }}>Subida 6% (Serra)</div>
            <strong style={{ color: isLight ? '#0f172a' : '#cbd5e1' }}>{summary.speedLimits.hillClimbSpeedKmh} km/h</strong>
          </div>
          <div>
            <div style={{ color: isLight ? '#475569' : '#64748b', fontSize: '9.5px' }}>Curva R=100m (SSF)</div>
            <strong style={{ color: isLight ? '#b45309' : '#fbbf24' }}>{summary.speedLimits.curveSafetySpeedR100Kmh} km/h</strong>
          </div>
          <div>
            <div style={{ color: isLight ? '#475569' : '#64748b', fontSize: '9.5px' }}>Arrasto / Freio</div>
            <strong style={{ color: isLight ? '#c2410c' : '#f97316' }}>
              +{summary.speedLimits.aeroDragPenaltyPct}% / +{summary.speedLimits.brakingDistanceIncreasePct}%
            </strong>
          </div>
        </div>

        <div style={{ fontSize: '11px', color: isLight ? '#475569' : '#94a3b8', lineHeight: 1.4 }}>{summary.speedLimits.limitingReason}</div>

        {summary.speedLimits.breakdown && (
          <div style={{ borderTop: isLight ? '1px solid #e2e8f0' : '1px solid #1e293b', paddingTop: '8px' }}>
            <button
              type="button"
              onClick={() => setShowSpeedBreakdown((v) => !v)}
              style={{
                background: 'transparent',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                color: isLight ? '#0284c7' : '#38bdf8',
                fontSize: '11px',
                fontWeight: 700,
              }}
            >
              {showSpeedBreakdown ? '▾ Ocultar detalhamento do cálculo' : '▸ Ver detalhamento do cálculo'}
            </button>

            {showSpeedBreakdown && (
              <div
                style={{
                  marginTop: '8px',
                  padding: '9px 11px',
                  borderRadius: '8px',
                  background: isLight ? '#f8fafc' : '#090d16',
                  border: isLight ? '1px solid #e2e8f0' : '1px solid #1e293b',
                  fontSize: '10.5px',
                  color: isLight ? '#475569' : '#94a3b8',
                  lineHeight: 1.5,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                }}
              >
                <div>
                  • <strong style={{ color: isLight ? '#0f172a' : '#f8fafc' }}>Cruzeiro Seguro ({summary.speedLimits.recommendedCruiseMaxKmh} km/h):</strong>{' '}
                  <code>min(110, SSF={summary.speedLimits.breakdown.ssfScaledKmh}, Freio={summary.speedLimits.breakdown.brakingScaledKmh}, Máx={summary.speedLimits.theoreticalTopSpeedKmh}) − Teto({summary.speedLimits.breakdown.roofPenaltyKmh})</code>
                </div>
                <div>
                  • <strong style={{ color: isLight ? '#0f172a' : '#f8fafc' }}>Estabilidade (SSF {summary.speedLimits.breakdown.governingSsf} vs ref. 1.15):</strong>{' '}
                  <code>110 × √(min(1, {summary.speedLimits.breakdown.governingSsf}/1.15))</code> = {summary.speedLimits.breakdown.ssfScaledKmh} km/h
                </div>
                <div>
                  • <strong style={{ color: isLight ? '#0f172a' : '#f8fafc' }}>Potência / Arrasto (70 kW na roda):</strong>{' '}
                  massa {summary.speedLimits.breakdown.totalVehicleMassKg} kg (PBT {summary.speedLimits.breakdown.pbtMassKg} kg) · Cd·A {summary.speedLimits.breakdown.totalCdAreaM2} m² (+{summary.speedLimits.aeroDragPenaltyPct}% arrasto) → Plano {summary.speedLimits.theoreticalTopSpeedKmh} km/h | Subida 6% {summary.speedLimits.hillClimbSpeedKmh} km/h
                </div>
                <div>
                  • <strong style={{ color: isLight ? '#0f172a' : '#f8fafc' }}>Curva R=100m:</strong>{' '}
                  <code>3,6 × √(0,35 × {summary.speedLimits.breakdown.governingSsf} × 9,81 × 100)</code> = {summary.speedLimits.curveSafetySpeedR100Kmh} km/h
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>

    <div
      style={{
        background: isLight ? '#ffffff' : '#111827',
        border: isLight ? '1px solid #cbd5e1' : '1px solid #1f2937',
        borderRadius: '12px',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      <div style={{ fontSize: '12px', fontWeight: 700, color: isLight ? '#475569' : '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
        Distribuição de Massa por Setor
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
        {[
          { label: 'Teto & Estrutura', kg: summary.roofTotalKg, color: '#f59e0b', icon: '🏗️' },
          { label: 'Marcenaria & Móveis', kg: summary.furnitureTotalKg, color: '#38bdf8', icon: '🗄️' },
          { label: 'Sistema Elétrico', kg: summary.electricalTotalKg, color: '#10b981', icon: '⚡' },
          { label: 'Eletrodomésticos', kg: summary.appliancesTotalKg, color: '#a78bfa', icon: '❄️' },
          { label: 'Água & Hidráulica', kg: summary.waterTotalKg, color: '#06b6d4', icon: '💧' },
          { label: 'Pessoas & Ocupantes', kg: summary.occupantsTotalKg, color: '#ec4899', icon: '👥' },
          { label: 'Carga no Interior', kg: summary.cabinCargoTotalKg, color: '#f97316', icon: '🚐' },
          { label: 'Engate & Reboque', kg: summary.hitchTotalKg, color: '#f59e0b', icon: '🪝' },
        ].map((sector) => {
          const pct = summary.activeTotalKg > 0 ? (sector.kg / summary.activeTotalKg) * 100 : 0;
          return (
            <div key={sector.label} style={{ background: isLight ? '#f8fafc' : '#090d16', padding: '12px', borderRadius: '8px', border: isLight ? '1px solid #e2e8f0' : '1px solid #1e293b' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: isLight ? '#0f172a' : '#cbd5e1', marginBottom: '4px' }}>
                <span>
                  {sector.icon} {sector.label}
                </span>
                <strong>{sector.kg} kg</strong>
              </div>
              <div style={{ height: '6px', background: isLight ? '#e2e8f0' : '#1e293b', borderRadius: '3px', overflow: 'hidden' }}>
                <div style={{ width: `${Math.min(100, pct)}%`, height: '100%', background: sector.color }} />
              </div>
              <div style={{ fontSize: '10.5px', color: isLight ? '#475569' : '#64748b', marginTop: '4px', textAlign: 'right' }}>{pct.toFixed(1)}% do total</div>
            </div>
          );
        })}
      </div>
    </div>

    <TirePressureCard isLight={isLight} summary={summary} />
  </div>
  );
};
