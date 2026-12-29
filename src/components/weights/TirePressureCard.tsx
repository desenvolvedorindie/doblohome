import React, { useEffect, useState } from 'react';
import { dbGet, dbSet } from '../../data/db';
import {
  calculateTirePressureByWeight,
  TIRE_TYPE_SPECS,
  TireTypeId,
} from '../../utils/tirePressureCalculator';
import { WeightBalanceSummary } from '../../utils/weightCalculator';

interface TirePressureCardProps {
  isLight: boolean;
  summary: WeightBalanceSummary;
}

const STORAGE_KEY = 'doblo_tire_type';

export const TirePressureCard: React.FC<TirePressureCardProps> = ({ isLight, summary }) => {
  const [tireType, setTireType] = useState<TireTypeId>('xl');
  const [showBreakdown, setShowBreakdown] = useState(false);

  useEffect(() => {
    dbGet<TireTypeId>(STORAGE_KEY).then((saved) => {
      if (saved && TIRE_TYPE_SPECS[saved]) {
        setTireType(saved);
      }
    });
  }, []);

  const handleSelectTireType = (next: TireTypeId) => {
    setTireType(next);
    void dbSet(STORAGE_KEY, next);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('doblo-tire-type-change', { detail: next }));
    }
  };

  const result = calculateTirePressureByWeight({
    frontAxleKg: summary.cg.frontAxleKg,
    rearAxleKg: summary.cg.rearAxleKg,
    tireType,
  });

  const cardBg = isLight ? '#ffffff' : '#111827';
  const cardBorder = isLight ? '1px solid #cbd5e1' : '1px solid #1f2937';
  const innerBg = isLight ? '#f8fafc' : '#090d16';
  const innerBorder = isLight ? '1px solid #e2e8f0' : '1px solid #1e293b';
  const mutedColor = isLight ? '#475569' : '#94a3b8';
  const titleColor = isLight ? '#0f172a' : '#f8fafc';

  return (
    <div
      style={{
        background: cardBg,
        border: cardBorder,
        borderRadius: '12px',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
        <div>
          <div style={{ fontSize: '12px', fontWeight: 700, color: mutedColor, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            🛞 Calibragem Recomendada dos Pneus (A Frio · Pelo Peso nos Eixos)
          </div>
          <div style={{ fontSize: '11px', color: mutedColor, marginTop: '2px' }}>
            {result.tireSpec.spec}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {(Object.keys(TIRE_TYPE_SPECS) as TireTypeId[]).map((id) => {
            const spec = TIRE_TYPE_SPECS[id];
            const active = tireType === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelectTireType(id)}
                style={{
                  padding: '5px 10px',
                  borderRadius: '6px',
                  fontSize: '11px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  border: active ? '1.5px solid #38bdf8' : innerBorder,
                  background: active ? 'rgba(56, 189, 248, 0.16)' : innerBg,
                  color: active ? (isLight ? '#0284c7' : '#7dd3fc') : mutedColor,
                }}
              >
                {spec.label}
              </button>
            );
          })}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
        {[
          {
            title: 'Eixo Dianteiro (2 Pneus)',
            icon: '⬆️',
            data: result.front,
            accent: '#38bdf8',
          },
          {
            title: 'Eixo Traseiro (2 Pneus)',
            icon: '⬇️',
            data: result.rear,
            accent: '#10b981',
          },
        ].map((axle) => (
          <div
            key={axle.title}
            style={{
              background: innerBg,
              border: innerBorder,
              borderRadius: '8px',
              padding: '12px 14px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <div>
              <div style={{ fontSize: '12px', fontWeight: 700, color: titleColor }}>
                {axle.icon} {axle.title}
              </div>
              <div style={{ fontSize: '11px', color: mutedColor, marginTop: '3px' }}>
                {axle.data.axleKg} kg no eixo ({axle.data.perTireKg} kg/pneu)
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '24px', fontWeight: 800, color: axle.accent, lineHeight: 1.1 }}>
                {axle.data.recommendedPsi} PSI
              </div>
              <div style={{ fontSize: '10.5px', color: mutedColor }}>
                {axle.data.recommendedBar.toFixed(2)} bar
              </div>
            </div>
          </div>
        ))}
      </div>

      {result.warning && (
        <div
          style={{
            padding: '8px 10px',
            borderRadius: '6px',
            background: 'rgba(245, 158, 11, 0.14)',
            border: '1px solid rgba(245, 158, 11, 0.45)',
            color: isLight ? '#b45309' : '#fcd34d',
            fontSize: '11.5px',
          }}
        >
          ⚠️ {result.warning}
        </div>
      )}

      <div style={{ borderTop: innerBorder, paddingTop: '8px' }}>
        <button
          type="button"
          onClick={() => setShowBreakdown((v) => !v)}
          style={{
            background: 'transparent',
            border: 'none',
            padding: 0,
            cursor: 'pointer',
            color: isLight ? '#0284c7' : '#38bdf8',
            fontSize: '11.5px',
            fontWeight: 700,
          }}
        >
          {showBreakdown ? '▾ Ocultar detalhamento do cálculo' : '▸ Ver detalhamento do cálculo (fórmula e carga por eixo)'}
        </button>

        {showBreakdown && (
          <div
            style={{
              marginTop: '8px',
              padding: '10px 12px',
              borderRadius: '8px',
              background: innerBg,
              border: innerBorder,
              fontSize: '11px',
              color: mutedColor,
              lineHeight: 1.5,
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
            }}
          >
            <div>
              <strong style={{ color: titleColor }}>Fórmula (interpolação linear a frio):</strong>{' '}
              <code>PSI = PSI_base + ((Peso_eixo − Peso_vazio) / (Peso_cheio − Peso_vazio)) × (PSI_máx − PSI_base)</code>
            </div>
            {[
              { name: 'Dianteiro', d: result.front },
              { name: 'Traseiro', d: result.rear },
            ].map((row) => (
              <div key={row.name}>
                • <strong style={{ color: titleColor }}>{row.name}:</strong>{' '}
                {row.d.axleKg} kg ({row.d.perTireKg} kg/pneu · faixa {row.d.emptyRefKg}→{row.d.fullRefKg} kg, fator{' '}
                <strong>{Math.round(row.d.interpolationFactor * 100)}%</strong>) →{' '}
                <code>
                  {row.d.basePsi} + {row.d.interpolationFactor} × ({row.d.maxPsi} − {row.d.basePsi})
                </code>{' '}
                = <strong style={{ color: titleColor }}>{row.d.recommendedPsi} PSI</strong> ({row.d.recommendedBar.toFixed(2)} bar ·{' '}
                {row.d.loadRatioPct}% do limite {result.tireSpec.maxAxleLoadKg} kg/eixo)
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
