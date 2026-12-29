import React from 'react';
import { PurchaseCategory } from '../../types/purchases';
import { formatBRL, summaryTdStyle, summaryThStyle } from './purchasesStyles';

interface ChartSlice {
  id: string;
  label: string;
  color: string;
  total: number;
  pct: number;
  dashLen: number;
  dashOffset: number;
  circumference: number;
  radius: number;
}

interface PurchasesSummaryAndChartsProps {
  totals: {
    totalAll: number;
    withoutCar: number;
    essentialPurchasedWithoutCar: number;
    essentialRemainingWithoutCar: number;
    nonEssentialTotal: number;
    nonEssentialPurchased: number;
    nonEssentialRemaining: number;
    purchasedCount: number;
    totalCount: number;
    totalWeightKg: number;
  };
  chartData: { slices: ChartSlice[]; grandTotal: number };
  purchasedChartData: { slices: ChartSlice[]; grandTotal: number };
  chartIncludeCar: boolean;
  setChartIncludeCar: React.Dispatch<React.SetStateAction<boolean>>;
  hoveredCatId: string | null;
  setHoveredCatId: (id: string | null) => void;
  categoryFilter: PurchaseCategory | 'all';
  setCategoryFilter: React.Dispatch<React.SetStateAction<PurchaseCategory | 'all'>>;
}

export const PurchasesSummaryAndCharts: React.FC<PurchasesSummaryAndChartsProps> = ({
  totals,
  chartData,
  purchasedChartData,
  chartIncludeCar,
  setChartIncludeCar,
  hoveredCatId,
  setHoveredCatId,
  categoryFilter,
  setCategoryFilter,
}) => (
  <div
    style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
      gap: 14,
      alignItems: 'stretch',
    }}
  >
    {/* Tabela Resumo */}
    <div
      style={{
        background: 'var(--bg-surface)',
        border: '1px solid rgba(148, 163, 184, 0.22)',
        borderRadius: 10,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
        <thead>
          <tr
            style={{
              background: 'rgba(15, 23, 42, 0.72)',
              borderBottom: '1px solid rgba(148, 163, 184, 0.2)',
              color: 'var(--text-muted)',
              textAlign: 'left',
            }}
          >
            <th style={summaryThStyle}>Total</th>
            <th style={summaryThStyle}>Sem o carro</th>
            <th style={summaryThStyle}>Comprado</th>
            <th style={summaryThStyle}>Falta</th>
          </tr>
        </thead>
        <tbody>
          <tr
            style={{
              borderBottom: '1px solid rgba(148, 163, 184, 0.16)',
              fontFamily: 'var(--font-mono)',
              fontWeight: 700,
              fontSize: 15,
            }}
          >
            <td style={{ ...summaryTdStyle, color: 'var(--text-main)' }}>{formatBRL(totals.totalAll)}</td>
            <td style={{ ...summaryTdStyle, color: '#38bdf8' }}>{formatBRL(totals.withoutCar)}</td>
            <td style={{ ...summaryTdStyle, color: '#34d399' }}>{formatBRL(totals.essentialPurchasedWithoutCar)}</td>
            <td style={{ ...summaryTdStyle, color: '#fbbf24' }}>{formatBRL(totals.essentialRemainingWithoutCar)}</td>
          </tr>
          <tr
            style={{
              background: 'rgba(59, 130, 246, 0.24)',
              fontFamily: 'var(--font-mono)',
              fontWeight: 700,
              fontSize: 14,
              color: 'var(--text-main)',
            }}
          >
            <td style={{ ...summaryTdStyle, fontFamily: 'inherit' }}>Não Essencial</td>
            <td style={summaryTdStyle}>{formatBRL(totals.nonEssentialTotal)}</td>
            <td style={summaryTdStyle}>{formatBRL(totals.nonEssentialPurchased)}</td>
            <td style={summaryTdStyle}>{formatBRL(totals.nonEssentialRemaining)}</td>
          </tr>
        </tbody>
      </table>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '7px 14px',
          fontSize: 11.5,
          color: 'var(--text-muted)',
          background: 'rgba(15, 23, 42, 0.4)',
          borderTop: '1px solid rgba(148, 163, 184, 0.12)',
        }}
      >
        <span>
          {totals.purchasedCount} de {totals.totalCount} itens comprados
        </span>
        <span>Peso listado: {totals.totalWeightKg.toFixed(1)} kg</span>
      </div>
    </div>

    {[
      {
        key: 'budgeted',
        title: 'Orçado por Categoria',
        emptyMsg: 'Informe os preços dos itens para visualizar o gráfico.',
        data: chartData,
      },
      {
        key: 'purchased',
        title: 'Comprado por Categoria',
        emptyMsg: 'Marque itens comprados com preço para visualizar.',
        data: purchasedChartData,
      },
    ].map((chartCfg) => (
      <div
        key={chartCfg.key}
        style={{
          background: 'var(--bg-surface)',
          border: '1px solid rgba(148, 163, 184, 0.22)',
          borderRadius: 10,
          padding: '10px 14px',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
            {chartCfg.title}
          </span>
          <button
            type="button"
            onClick={() => setChartIncludeCar((v) => !v)}
            style={{
              fontSize: 11,
              fontWeight: 600,
              padding: '3px 9px',
              borderRadius: 999,
              border: `1px solid ${chartIncludeCar ? 'rgba(245, 158, 11, 0.45)' : 'rgba(56, 189, 248, 0.4)'}`,
              background: chartIncludeCar ? 'rgba(245, 158, 11, 0.14)' : 'rgba(56, 189, 248, 0.12)',
              color: chartIncludeCar ? '#fbbf24' : '#7dd3fc',
              cursor: 'pointer',
            }}
          >
            {chartIncludeCar ? 'Com o carro' : 'Sem o carro'}
          </button>
        </div>

        {chartCfg.data.grandTotal <= 0 ? (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: 12, minHeight: 110 }}>
            {chartCfg.emptyMsg}
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flex: 1 }}>
            <div style={{ position: 'relative', width: 132, height: 132, flexShrink: 0 }}>
              <svg viewBox="0 0 140 140" width={132} height={132}>
                <circle cx={70} cy={70} r={52} fill="none" stroke="rgba(148, 163, 184, 0.14)" strokeWidth={22} />
                <g transform="rotate(-90 70 70)">
                  {chartCfg.data.slices.map((s) => {
                    const isHovered = hoveredCatId === s.id;
                    return (
                      <circle
                        key={s.id}
                        cx={70}
                        cy={70}
                        r={s.radius}
                        fill="none"
                        stroke={s.color}
                        strokeWidth={isHovered ? 26 : 22}
                        strokeDasharray={`${s.dashLen} ${s.circumference}`}
                        strokeDashoffset={s.dashOffset}
                        style={{
                          cursor: 'pointer',
                          transition: 'stroke-width 0.15s ease, opacity 0.15s ease',
                          opacity: hoveredCatId && !isHovered ? 0.45 : 1,
                        }}
                        onMouseEnter={() => setHoveredCatId(s.id)}
                        onMouseLeave={() => setHoveredCatId(null)}
                        onClick={() => setCategoryFilter((prev) => (prev === s.id ? 'all' : (s.id as PurchaseCategory)))}
                      />
                    );
                  })}
                </g>
              </svg>
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  pointerEvents: 'none',
                  textAlign: 'center',
                  padding: 18,
                }}
              >
                {(() => {
                  const active = hoveredCatId ? chartCfg.data.slices.find((s) => s.id === hoveredCatId) : null;
                  return active ? (
                    <>
                      <span style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 600, lineHeight: 1.1 }}>{active.label}</span>
                      <span style={{ fontSize: 11.5, fontWeight: 700, color: active.color, marginTop: 2 }}>{active.pct.toFixed(1)}%</span>
                    </>
                  ) : (
                    <>
                      <span style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 600 }}>
                        {chartCfg.key === 'purchased' ? 'Comprado' : 'Total'}
                      </span>
                      <span style={{ fontSize: 11, fontWeight: 700, color: chartCfg.key === 'purchased' ? '#34d399' : 'var(--text-main)', marginTop: 2 }}>
                        {formatBRL(chartCfg.data.grandTotal)}
                      </span>
                    </>
                  );
                })()}
              </div>
            </div>

            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
              {chartCfg.data.slices.map((s) => {
                const isHovered = hoveredCatId === s.id;
                return (
                  <div
                    key={s.id}
                    onMouseEnter={() => setHoveredCatId(s.id)}
                    onMouseLeave={() => setHoveredCatId(null)}
                    onClick={() => setCategoryFilter((prev) => (prev === s.id ? 'all' : (s.id as PurchaseCategory)))}
                    title="Clique para filtrar por esta categoria"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      fontSize: 11.5,
                      padding: '2px 5px',
                      borderRadius: 5,
                      cursor: 'pointer',
                      background: isHovered ? 'rgba(148, 163, 184, 0.14)' : 'transparent',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                      <span style={{ width: 8, height: 8, borderRadius: '50%', background: s.color, flexShrink: 0 }} />
                      <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontWeight: categoryFilter === s.id ? 700 : 500 }}>
                        {s.label}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0, fontFamily: 'var(--font-mono)' }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: 10.5 }}>{s.pct.toFixed(0)}%</span>
                      <span style={{ fontWeight: 700, fontSize: 11 }}>{formatBRL(s.total)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    ))}
  </div>
);
