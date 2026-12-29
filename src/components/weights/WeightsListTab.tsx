import React from 'react';
import { CabinCargoItem, CargoBoxConfig } from '../../types';
import { InstalledWeightItem, WeightBalanceSummary, WeightCategory } from '../../utils/weightCalculator';
import { SearchIcon } from '../layout/IdeIcons';
import { WeightsTheme } from './weightsTheme';

interface WeightsListTabProps {
  isLight: boolean;
  wt: WeightsTheme;
  summary: WeightBalanceSummary;
  cargoBox: CargoBoxConfig;
  cabinCargoItems: CabinCargoItem[];
  selectedCategory: WeightCategory | 'all';
  setSelectedCategory: (cat: WeightCategory | 'all') => void;
  search: string;
  setSearch: (v: string) => void;
  filteredItems: InstalledWeightItem[];
  openModal: (modal: 'cargo-items' | 'cabin-items') => void;
}

export const WeightsListTab: React.FC<WeightsListTabProps> = ({
  isLight,
  wt,
  summary,
  cargoBox,
  cabinCargoItems,
  selectedCategory,
  setSelectedCategory,
  search,
  setSearch,
  filteredItems,
  openModal,
}) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '12px' }}>
      <div
        style={{
          padding: '12px 16px',
          background: summary.isCargoBoxOverloaded ? 'rgba(239, 68, 68, 0.12)' : wt.cardBg,
          border: `1px solid ${summary.isCargoBoxOverloaded ? 'rgba(239, 68, 68, 0.45)' : wt.border}`,
          borderRadius: '10px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          boxShadow: wt.shadow,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span
            style={{
              fontSize: '12px',
              fontWeight: 800,
              color: summary.isCargoBoxOverloaded ? wt.red : wt.accent,
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              letterSpacing: '0.3px',
            }}
          >
            <span>🎒</span>
            <span>Carga Cadastrada no Baú:</span>
          </span>
          <span
            style={{
              fontSize: '13px',
              fontWeight: 900,
              color: summary.isCargoBoxOverloaded ? wt.red : wt.text,
              fontFamily: 'var(--font-mono)',
            }}
          >
            {summary.cargoBoxItemsWeightKg} kg{' '}
            <small style={{ color: wt.textMuted, fontSize: '10px', fontWeight: 600 }}>/ {summary.cargoBoxMaxLoadKg} kg</small>
          </span>
        </div>

        <div style={{ width: '100%', height: '7px', background: wt.trackBg, borderRadius: '4px', overflow: 'hidden' }}>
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

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '11px', color: wt.textMuted }}>
            {cargoBox.items?.length || 0} {(cargoBox.items?.length || 0) === 1 ? 'item cadastrado' : 'itens cadastrados'}
            {summary.cargoBoxPayloadUsagePct > 0 && ` (${summary.cargoBoxPayloadUsagePct}% ocupado)`}
            {!cargoBox.enabled && ' • (Baú atualmente desativado no rack)'}
          </span>
          <button
            type="button"
            className="btn-compact primary"
            onClick={() => openModal('cargo-items')}
            style={{ fontSize: '11px', padding: '4px 12px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}
          >
            <span>🎒</span>
            <span>Gerenciar Itens &rarr;</span>
          </button>
        </div>
      </div>

      <div
        style={{
          padding: '12px 16px',
          background: wt.cardBg,
          border: `1px solid ${isLight ? 'rgba(234, 88, 12, 0.35)' : 'rgba(249, 115, 22, 0.35)'}`,
          borderRadius: '10px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: '8px',
          boxShadow: wt.shadow,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '12px', fontWeight: 800, color: wt.orange, display: 'flex', alignItems: 'center', gap: '6px', letterSpacing: '0.3px' }}>
            <span>🚐</span>
            <span>Carga no Interior da Doblò (Corredor / Piso):</span>
          </span>
          <span style={{ fontSize: '13px', fontWeight: 900, color: wt.text, fontFamily: 'var(--font-mono)' }}>
            {summary.cabinCargoTotalKg} kg
          </span>
        </div>

        <div style={{ fontSize: '11px', color: wt.textMuted, lineHeight: 1.4 }}>
          {(() => {
            const activeCabin = cabinCargoItems.filter((it) => it.enabled !== false);
            if (cabinCargoItems.length === 0) {
              return 'Ideal para cadastrar Moto (ex: Pop 100 entre os armários), bicicleta, malas e cargas no assoalho.';
            }
            if (activeCabin.length === 0) {
              return `Todos os ${cabinCargoItems.length} itens cadastrados estão desativados no cálculo.`;
            }
            return (
              activeCabin
                .slice(0, 3)
                .map((it) => `${it.name} (${+(it.weightKg * Math.max(1, it.quantity || 1)).toFixed(1)}kg)`)
                .join(' • ') + (activeCabin.length > 3 ? ` +${activeCabin.length - 3}` : '')
            );
          })()}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '11px', color: wt.textMuted }}>
            {cabinCargoItems.filter((it) => it.enabled !== false).length}/{cabinCargoItems.length}{' '}
            {cabinCargoItems.length === 1 ? 'item ativo' : 'itens ativos'} no interior
          </span>
          <button
            type="button"
            className="btn-compact primary"
            onClick={() => openModal('cabin-items')}
            style={{
              fontSize: '11px',
              padding: '4px 12px',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              cursor: 'pointer',
              background: isLight ? 'rgba(234, 88, 12, 0.12)' : 'rgba(249, 115, 22, 0.22)',
              borderColor: isLight ? 'rgba(234, 88, 12, 0.45)' : 'rgba(249, 115, 22, 0.55)',
              color: isLight ? '#c2410c' : '#fed7aa',
            }}
          >
            <span>🛵</span>
            <span>Gerenciar Interior &rarr;</span>
          </button>
        </div>
      </div>
    </div>

    {/* Filtros por Categoria & Busca */}
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
        {(
          [
            { id: 'all', label: 'Todos os Itens', count: summary.items.length },
            { id: 'roof', label: 'Teto & Estrutura', count: summary.items.filter((i) => i.category === 'roof').length },
            { id: 'furniture', label: 'Móveis & Módulos', count: summary.items.filter((i) => i.category === 'furniture').length },
            { id: 'electrical', label: 'Sistema Elétrico', count: summary.items.filter((i) => i.category === 'electrical').length },
            { id: 'appliances', label: 'Eletrodomésticos', count: summary.items.filter((i) => i.category === 'appliances').length },
            { id: 'water', label: 'Água & Hidráulica', count: summary.items.filter((i) => i.category === 'water').length },
            { id: 'occupants', label: 'Pessoas & Ocupantes', count: summary.items.filter((i) => i.category === 'occupants').length },
            { id: 'cabin_cargo', label: 'Carga no Interior', count: summary.items.filter((i) => i.category === 'cabin_cargo').length },
            { id: 'hitch', label: 'Engate & Reboque', count: summary.items.filter((i) => i.category === 'hitch').length },
          ] as Array<{ id: WeightCategory | 'all'; label: string; count: number }>
        ).map((cat) => {
          const isActive = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              className={`welcome-btn ${isActive ? 'welcome-btn-primary' : 'welcome-btn-secondary'}`}
              style={{ height: '32px', padding: '0 12px', fontSize: '12px', minWidth: 'auto', borderRadius: '6px' }}
              onClick={() => setSelectedCategory(cat.id)}
            >
              <span>{cat.label}</span>
              <span style={{ padding: '1px 5px', borderRadius: '10px', background: isActive ? 'rgba(255,255,255,0.25)' : '#334155', fontSize: '10.5px' }}>
                {cat.count}
              </span>
            </button>
          );
        })}
      </div>

      <div style={{ position: 'relative', minWidth: '240px' }}>
        <input
          type="text"
          className="welcome-search-input"
          style={{ width: '100%', paddingLeft: '28px', height: '32px' }}
          placeholder="Filtrar por nome ou local..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div style={{ position: 'absolute', left: '8px', top: '8px', color: '#64748b' }}>
          <SearchIcon size={14} />
        </div>
      </div>
    </div>

    <div className="weights-table-card">
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid #1f2937', color: '#94a3b8', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.6px' }}>
              <th style={{ padding: '12px 16px' }}>Elemento / Equipamento</th>
              <th style={{ padding: '12px 16px' }}>Categoria</th>
              <th style={{ padding: '12px 16px' }}>Localização</th>
              <th style={{ padding: '12px 16px', textAlign: 'center' }}>Qtd</th>
              <th style={{ padding: '12px 16px', textAlign: 'right' }}>Peso Unit.</th>
              <th style={{ padding: '12px 16px', textAlign: 'right' }}>Peso Total</th>
              <th style={{ padding: '12px 16px', width: '120px' }}>% Impacto</th>
            </tr>
          </thead>
          <tbody>
            {filteredItems.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ padding: '32px', textAlign: 'center', color: '#64748b' }}>
                  Nenhum elemento encontrado com os filtros atuais.
                </td>
              </tr>
            ) : (
              filteredItems.map((item, idx) => {
                const sharePct = summary.activeTotalKg > 0 ? (item.totalWeightKg / summary.activeTotalKg) * 100 : 0;
                return (
                  <tr
                    key={item.id}
                    className="weights-table-row"
                    style={{ borderBottom: `1px solid ${wt.borderSubtle}`, backgroundColor: idx % 2 === 0 ? 'transparent' : wt.rowStripe, transition: 'background-color 0.15s ease' }}
                  >
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '16px' }}>{item.icon || '📦'}</span>
                        <div>
                          <div style={{ fontWeight: 600, color: wt.text }}>{item.name}</div>
                          <div style={{ fontSize: '11px', color: wt.textMuted }}>{item.specification}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{ fontSize: '11px', fontWeight: 600, padding: '2px 8px', borderRadius: '4px', background: wt.chipBg, color: wt.textSecondary, border: `1px solid ${wt.chipBorder}` }}>
                        {item.categoryLabel}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px', color: wt.textSecondary }}>{item.location}</td>
                    <td style={{ padding: '12px 16px', textAlign: 'center', color: wt.textMuted }}>{item.quantity}</td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', color: wt.textMuted }}>{item.unitWeightKg} kg</td>
                    <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 700, color: wt.accent }}>{item.totalWeightKg} kg</td>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <div style={{ flex: 1, height: '6px', background: wt.trackBg, borderRadius: '3px', overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${Math.min(100, sharePct * 2)}%`, background: sharePct > 15 ? '#f59e0b' : wt.accent }} />
                        </div>
                        <span style={{ fontSize: '10.5px', color: wt.textMuted, width: '32px', textAlign: 'right' }}>{sharePct.toFixed(1)}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
          <tfoot>
            <tr style={{ borderTop: `2px solid ${wt.border}`, fontWeight: 700 }}>
              <td colSpan={5} style={{ padding: '14px 16px', textAlign: 'right', color: wt.textSecondary }}>
                Subtotal dos Itens Listados ({filteredItems.length} itens):
              </td>
              <td style={{ padding: '14px 16px', textAlign: 'right', fontSize: '15px', color: wt.accent }}>
                {filteredItems.reduce((acc, curr) => acc + curr.totalWeightKg, 0).toFixed(1)} kg
              </td>
              <td style={{ padding: '14px 16px' }} />
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  </div>
);
