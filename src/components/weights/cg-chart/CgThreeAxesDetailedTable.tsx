import React, { useMemo, useState } from 'react';
import { InstalledWeightItem, WeightBalanceSummary, WeightCategory } from '../../../utils/weightCalculator';
import { ALL_CATEGORIES, CATEGORY_STYLE, CgCoordsPoint, computeItemDeltaYMm } from './cgAxesChartTypes';

interface CgThreeAxesDetailedTableProps {
  combined: CgCoordsPoint;
  payload: CgCoordsPoint;
  cg: WeightBalanceSummary['cg'];
  roofSharePct: number;
  floorSharePct: number;
  allItems: InstalledWeightItem[];
  activeTotalKg: number;
}

export const CgThreeAxesDetailedTable: React.FC<CgThreeAxesDetailedTableProps> = ({
  combined,
  payload,
  cg,
  roofSharePct,
  floorSharePct,
  allItems,
  activeTotalKg,
}) => {
  const [sortBy, setSortBy] = useState<'weight' | 'y' | 'deltaY'>('weight');
  const [catFilter, setCatFilter] = useState<WeightCategory | 'all'>('all');

  const rows = useMemo(() => {
    return allItems
      .filter((it) => catFilter === 'all' || it.category === catFilter)
      .map((it) => {
        const c = it.coords || { x: 0, y: 0.7, z: -0.5 };
        return {
          item: it,
          xMm: Math.round(c.x * 1000),
          yMm: Math.round(c.y * 1000),
          zMm: Math.round(c.z * 1000),
          deltaYMm: computeItemDeltaYMm(it, activeTotalKg, combined.yM),
        };
      })
      .sort((a, b) => {
        if (sortBy === 'y') return b.yMm - a.yMm;
        if (sortBy === 'deltaY') return b.deltaYMm - a.deltaYMm;
        return b.item.totalWeightKg - a.item.totalWeightKg;
      });
  }, [allItems, catFilter, sortBy, activeTotalKg, combined.yM]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', padding: '6px' }}>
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
              <th style={{ padding: '8px 10px' }}>Distribuição &amp; Balanço</th>
              <th style={{ padding: '8px 10px' }}>Status</th>
            </tr>
          </thead>
          <tbody>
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
                  {combined.yMm <= 750 ? '● Baixo / Seguro' : '▲ Elevado'}
                </span>
              </td>
            </tr>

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

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '4px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <div style={{ fontSize: '12px', fontWeight: 700, color: '#e2e8f0', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span>📍</span> Centro de Gravidade Individual de Todos os Itens ({rows.length})
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value as WeightCategory | 'all')}
              style={{ padding: '3px 8px', borderRadius: '6px', border: '1px solid #334155', background: '#0f172a', color: '#e2e8f0', fontSize: '10.5px' }}
            >
              <option value="all">Todas as categorias ({allItems.length})</option>
              {ALL_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_STYLE[cat].icon} {CATEGORY_STYLE[cat].label}
                </option>
              ))}
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'weight' | 'y' | 'deltaY')}
              style={{ padding: '3px 8px', borderRadius: '6px', border: '1px solid #334155', background: '#0f172a', color: '#e2e8f0', fontSize: '10.5px' }}
            >
              <option value="weight">Ordenar: Maior Peso</option>
              <option value="deltaY">Ordenar: Maior Impacto no CG (ΔY)</option>
              <option value="y">Ordenar: Maior Altura (Y)</option>
            </select>
          </div>
        </div>

        <div style={{ overflowX: 'auto', maxHeight: '300px', overflowY: 'auto', border: '1px solid #1e293b', borderRadius: '8px' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10.5px', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: '#0f172a', borderBottom: '1px solid #1e293b', color: '#94a3b8', position: 'sticky', top: 0 }}>
                <th style={{ padding: '7px 10px' }}>Item / Elemento</th>
                <th style={{ padding: '7px 8px' }}>Categoria</th>
                <th style={{ padding: '7px 8px', textAlign: 'right' }}>Peso</th>
                <th style={{ padding: '7px 8px', textAlign: 'right' }}>X (Lateral)</th>
                <th style={{ padding: '7px 8px', textAlign: 'right' }}>Y (Altura)</th>
                <th style={{ padding: '7px 8px', textAlign: 'right' }}>Z (Eixos)</th>
                <th style={{ padding: '7px 10px', textAlign: 'right' }}>Impacto CG (ΔY)</th>
              </tr>
            </thead>
            <tbody>
              {catFilter === 'all' && (
                <tr style={{ borderBottom: '1px solid #1e293b', background: 'rgba(148, 163, 184, 0.06)' }}>
                  <td style={{ padding: '6px 10px', fontWeight: 700, color: '#cbd5e1' }}>🚗 Fiat Doblò Base (Tara de Fábrica)</td>
                  <td style={{ padding: '6px 8px', color: '#94a3b8' }}>Veículo Base</td>
                  <td style={{ padding: '6px 8px', textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#cbd5e1' }}>1250.0 kg</td>
                  <td style={{ padding: '6px 8px', textAlign: 'right', fontFamily: 'var(--font-mono)', color: '#94a3b8' }}>0 mm</td>
                  <td style={{ padding: '6px 8px', textAlign: 'right', fontFamily: 'var(--font-mono)', color: '#38bdf8' }}>620 mm</td>
                  <td style={{ padding: '6px 8px', textAlign: 'right', fontFamily: 'var(--font-mono)', color: '#94a3b8' }}>+120 mm</td>
                  <td style={{ padding: '6px 10px', textAlign: 'right', color: '#64748b' }}>Referência</td>
                </tr>
              )}
              {rows.map(({ item, xMm, yMm, zMm, deltaYMm }) => {
                const meta = CATEGORY_STYLE[item.category];
                return (
                  <tr key={item.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                    <td style={{ padding: '6px 10px', color: '#f1f5f9', fontWeight: 600 }}>
                      <span style={{ marginRight: '5px' }}>{item.icon || meta.icon}</span>
                      {item.name}
                    </td>
                    <td style={{ padding: '6px 8px' }}>
                      <span style={{ fontSize: '9.5px', fontWeight: 700, padding: '1px 6px', borderRadius: '4px', background: `${meta.color}22`, color: meta.color }}>
                        {meta.label}
                      </span>
                    </td>
                    <td style={{ padding: '6px 8px', textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#38bdf8' }}>
                      {item.totalWeightKg.toFixed(1)} kg
                    </td>
                    <td style={{ padding: '6px 8px', textAlign: 'right', fontFamily: 'var(--font-mono)', color: Math.abs(xMm) > 250 ? '#fbbf24' : '#cbd5e1' }}>
                      {xMm > 0 ? `+${xMm}` : xMm} mm
                    </td>
                    <td style={{ padding: '6px 8px', textAlign: 'right', fontFamily: 'var(--font-mono)', color: yMm > 1400 ? '#f59e0b' : '#cbd5e1' }}>
                      {yMm} mm
                    </td>
                    <td style={{ padding: '6px 8px', textAlign: 'right', fontFamily: 'var(--font-mono)', color: '#cbd5e1' }}>
                      {zMm > 0 ? `+${zMm}` : zMm} mm
                    </td>
                    <td style={{ padding: '6px 10px', textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 700, color: deltaYMm > 0 ? '#f87171' : deltaYMm < 0 ? '#34d399' : '#64748b' }}>
                      {deltaYMm > 0 ? `+${deltaYMm} mm ▲` : deltaYMm < 0 ? `${deltaYMm} mm ▼` : '0 mm'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10.5px', color: '#64748b', marginTop: '4px' }}>
        <span>* Base de cálculo: Tara Doblò 1.250 kg + Carga ativa modelada ({activeTotalKg} kg).</span>
        <span>Entre-eixos: 2.566 mm | Bitola: 1.514 mm</span>
      </div>
    </div>
  );
};
