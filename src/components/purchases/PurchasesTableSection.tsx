import React from 'react';
import { ExternalLink, Search, Trash2 } from 'lucide-react';
import { getEffectivePurchasedQty } from '../../data/purchasesData';
import { PURCHASE_CATEGORIES, PurchaseCategory, PurchaseCategoryMeta, PurchaseItem } from '../../types/purchases';
import {
  cellInputStyle,
  formatBRL,
  inlineInputStyle,
  isUrl,
  stepperBtnStyle,
  tdStyle,
  thStyle,
} from './purchasesStyles';
import type { PurchaseSortField } from './usePurchasesState';

interface GroupedCategory {
  meta: PurchaseCategoryMeta;
  items: PurchaseItem[];
  total: number;
  purchased: number;
}

interface PurchasesTableSectionProps {
  search: string;
  setSearch: (v: string) => void;
  categoryFilter: PurchaseCategory | 'all';
  setCategoryFilter: (v: PurchaseCategory | 'all') => void;
  typeFilter: 'all' | 'essential' | 'optional';
  setTypeFilter: (v: 'all' | 'essential' | 'optional') => void;
  statusFilter: 'all' | 'purchased' | 'pending';
  setStatusFilter: (v: 'all' | 'purchased' | 'pending') => void;
  sortField: PurchaseSortField;
  setSortField: (v: PurchaseSortField) => void;
  sortDir: 'asc' | 'desc';
  setSortDir: (v: 'asc' | 'desc') => void;
  handleToggleSort: (field: PurchaseSortField) => void;
  groupedCategories: GroupedCategory[];
  handleUpdateItem: (id: string, patch: Partial<PurchaseItem>) => void;
  handleDeleteItem: (item: PurchaseItem) => void;
}

export const PurchasesTableSection: React.FC<PurchasesTableSectionProps> = ({
  search,
  setSearch,
  categoryFilter,
  setCategoryFilter,
  typeFilter,
  setTypeFilter,
  statusFilter,
  setStatusFilter,
  sortField,
  setSortField,
  sortDir,
  setSortDir,
  handleToggleSort,
  groupedCategories,
  handleUpdateItem,
  handleDeleteItem,
}) => {
  const sortSelectValue = `${sortField}:${sortDir}`;
  const renderSortableTh = (
    field: PurchaseSortField,
    label: string,
    extraStyle?: React.CSSProperties
  ) => {
    const active = sortField === field;
    const arrow = active ? (sortDir === 'asc' ? ' ▲' : ' ▼') : '';
    return (
      <th
        onClick={() => handleToggleSort(field)}
        style={{
          ...thStyle,
          ...extraStyle,
          cursor: 'pointer',
          userSelect: 'none',
          color: active ? '#38bdf8' : undefined,
        }}
        title={`Ordenar por ${label}`}
      >
        {label}
        {arrow}
      </th>
    );
  };

  return (
  <>
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 10,
        alignItems: 'center',
        background: 'var(--bg-surface)',
        border: '1px solid rgba(148, 163, 184, 0.16)',
        borderRadius: 10,
        padding: '10px 14px',
      }}
    >
      <div style={{ position: 'relative', flex: '1 1 240px' }}>
        <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar item ou observação..."
          style={{ ...cellInputStyle, paddingLeft: 30 }}
        />
      </div>

      <select
        value={categoryFilter}
        onChange={(e) => setCategoryFilter(e.target.value as PurchaseCategory | 'all')}
        style={{ ...cellInputStyle, width: 'auto', minWidth: 170 }}
      >
        <option value="all">Todas as Categorias</option>
        {PURCHASE_CATEGORIES.map((c) => (
          <option key={c.id} value={c.id}>
            {c.label}
          </option>
        ))}
      </select>

      <select
        value={typeFilter}
        onChange={(e) => setTypeFilter(e.target.value as 'all' | 'essential' | 'optional')}
        style={{ ...cellInputStyle, width: 'auto', minWidth: 150 }}
      >
        <option value="all">Todos os Tipos</option>
        <option value="essential">Essencial</option>
        <option value="optional">Não Essencial</option>
      </select>

      <select
        value={statusFilter}
        onChange={(e) => setStatusFilter(e.target.value as 'all' | 'purchased' | 'pending')}
        style={{ ...cellInputStyle, width: 'auto', minWidth: 140 }}
      >
        <option value="all">Todos Status</option>
        <option value="pending">Pendentes</option>
        <option value="purchased">Comprados</option>
      </select>

      <select
        value={sortSelectValue}
        onChange={(e) => {
          const [f, d] = e.target.value.split(':') as [PurchaseSortField, 'asc' | 'desc'];
          setSortField(f);
          setSortDir(d);
        }}
        style={{ ...cellInputStyle, width: 'auto', minWidth: 175 }}
        title="Ordenação dos itens dentro de cada subgrupo"
      >
        <option value="name:asc">Ordem: Alfabética (A–Z)</option>
        <option value="name:desc">Ordem: Alfabética (Z–A)</option>
        <option value="total:desc">Ordem: Maior Total</option>
        <option value="total:asc">Ordem: Menor Total</option>
        <option value="unitPrice:desc">Ordem: Maior Preço</option>
        <option value="purchased:asc">Ordem: Pendentes 1º</option>
        <option value="purchased:desc">Ordem: Comprados 1º</option>
        <option value="weight:desc">Ordem: Maior Peso</option>
        <option value="quantity:desc">Ordem: Maior Qtd.</option>
      </select>
    </div>

    {groupedCategories.length === 0 ? (
      <div
        style={{
          background: 'var(--bg-surface)',
          border: '1px dashed rgba(148, 163, 184, 0.25)',
          borderRadius: 10,
          padding: 36,
          textAlign: 'center',
          color: 'var(--text-muted)',
          fontSize: 13.5,
        }}
      >
        Nenhum item encontrado com os filtros atuais.
      </div>
    ) : (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {groupedCategories.map((group) => (
          <div
            key={group.meta.id}
            style={{
              background: 'var(--bg-surface)',
              border: '1px solid rgba(148, 163, 184, 0.18)',
              borderRadius: 10,
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 14px',
                background: 'rgba(15, 23, 42, 0.72)',
                borderBottom: '1px solid rgba(148, 163, 184, 0.16)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: group.meta.color }} />
                <span style={{ fontWeight: 700, fontSize: 14 }}>{group.meta.label}</span>
                <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                  ({group.items.length} {group.items.length === 1 ? 'item' : 'itens'})
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 12.5 }}>
                <span style={{ color: '#34d399', fontWeight: 600 }}>Comprado: {formatBRL(group.purchased)}</span>
                <span style={{ color: 'var(--text-main)', fontWeight: 700 }}>Subtotal: {formatBRL(group.total)}</span>
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                <thead>
                  <tr
                    style={{
                      textAlign: 'left',
                      color: 'var(--text-muted)',
                      borderBottom: '1px solid rgba(148, 163, 184, 0.14)',
                      background: 'rgba(15, 23, 42, 0.35)',
                    }}
                  >
                    {renderSortableTh('purchased', 'Comp.', { width: 112, textAlign: 'center' })}
                    {renderSortableTh('name', 'Descrição', { minWidth: 220 })}
                    {renderSortableTh('essential', 'Tipo', { width: 130 })}
                    {renderSortableTh('weight', 'Peso (kg)', { width: 85 })}
                    {renderSortableTh('quantity', 'Q.', { width: 82 })}
                    {renderSortableTh('unitPrice', 'Preço (R$)', { width: 115 })}
                    {renderSortableTh('total', 'Total', { width: 120, textAlign: 'right' })}
                    <th style={{ ...thStyle, minWidth: 180 }}>Obs / Link</th>
                    <th style={{ ...thStyle, width: 135 }}>Categoria</th>
                    <th style={{ ...thStyle, width: 42 }}></th>
                  </tr>
                </thead>
                <tbody>
                  {group.items.map((item) => {
                    const lineTotal = (item.quantity || 0) * (item.unitPrice || 0);
                    const boughtQty = getEffectivePurchasedQty(item);
                    const isPartial = !item.purchased && boughtQty > 0;
                    const isVehicle = item.sourceId === 'project_vehicle';
                    return (
                      <tr key={item.id} className={`purchases-row ${item.purchased ? 'purchased' : ''}`} style={{ borderBottom: '1px solid rgba(148, 163, 184, 0.1)' }}>
                        <td style={{ ...tdStyle, textAlign: 'center' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                            <input
                              type="checkbox"
                              checked={item.purchased}
                              ref={(el) => {
                                if (el) el.indeterminate = isPartial;
                              }}
                              onChange={(e) => handleUpdateItem(item.id, { purchased: e.target.checked })}
                              style={{ width: 15, height: 15, cursor: 'pointer', accentColor: '#10b981' }}
                              title={isPartial ? `Parcial (${boughtQty}/${item.quantity}) — clique para marcar tudo` : 'Marcar como comprado'}
                            />
                            {item.quantity > 1 && (
                              <div
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 2,
                                  background: isPartial ? 'rgba(245, 158, 11, 0.16)' : item.purchased ? 'rgba(16, 185, 129, 0.16)' : 'rgba(15, 23, 42, 0.6)',
                                  border: `1px solid ${isPartial ? 'rgba(245, 158, 11, 0.45)' : item.purchased ? 'rgba(16, 185, 129, 0.4)' : 'rgba(148, 163, 184, 0.25)'}`,
                                  borderRadius: 5,
                                  padding: '1px 3px',
                                }}
                              >
                                <button
                                  type="button"
                                  disabled={boughtQty <= 0}
                                  onClick={() => handleUpdateItem(item.id, { purchasedQty: Math.max(0, +(boughtQty - 1).toFixed(2)) })}
                                  title="Diminuir comprado"
                                  style={stepperBtnStyle(boughtQty <= 0)}
                                >
                                  −
                                </button>
                                <span style={{ fontSize: 10.5, fontFamily: 'var(--font-mono)', fontWeight: 700, minWidth: 32, textAlign: 'center', color: isPartial ? '#fbbf24' : item.purchased ? '#34d399' : 'var(--text-muted)' }}>
                                  {boughtQty}/{item.quantity}
                                </span>
                                <button
                                  type="button"
                                  disabled={boughtQty >= item.quantity}
                                  onClick={() => handleUpdateItem(item.id, { purchasedQty: Math.min(item.quantity, +(boughtQty + 1).toFixed(2)) })}
                                  title="Incrementar comprado"
                                  style={stepperBtnStyle(boughtQty >= item.quantity)}
                                >
                                  +
                                </button>
                              </div>
                            )}
                          </div>
                        </td>

                        <td style={tdStyle}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <input
                              type="text"
                              value={item.name}
                              onChange={(e) => handleUpdateItem(item.id, { name: e.target.value })}
                              style={{ ...inlineInputStyle, fontWeight: 600, textDecoration: item.purchased ? 'line-through' : 'none', color: item.purchased ? 'var(--text-muted)' : 'var(--text-main)' }}
                            />
                            {item.isAutoSynced && (
                              <span
                                title="Sincronizado automaticamente com o projeto"
                                style={{ fontSize: 9.5, padding: '1px 5px', borderRadius: 4, background: 'rgba(56, 189, 248, 0.14)', color: '#7dd3fc', border: '1px solid rgba(56, 189, 248, 0.3)', flexShrink: 0 }}
                              >
                                Projeto
                              </span>
                            )}
                          </div>
                        </td>

                        <td style={tdStyle}>
                          <select
                            value={item.essential ? 'essential' : 'optional'}
                            disabled={isVehicle}
                            onChange={(e) => handleUpdateItem(item.id, { essential: e.target.value === 'essential' })}
                            style={{
                              padding: '3px 7px',
                              borderRadius: 999,
                              fontSize: 11,
                              fontWeight: 700,
                              border: item.essential ? '1px solid rgba(239, 68, 68, 0.45)' : '1px solid rgba(56, 189, 248, 0.45)',
                              background: item.essential ? 'rgba(239, 68, 68, 0.18)' : 'rgba(56, 189, 248, 0.16)',
                              color: item.essential ? '#fca5a5' : '#7dd3fc',
                              cursor: isVehicle ? 'not-allowed' : 'pointer',
                              opacity: isVehicle ? 0.75 : 1,
                              width: '100%',
                            }}
                          >
                            <option value="essential" style={{ background: '#0f172a' }}>Essencial</option>
                            <option value="optional" style={{ background: '#0f172a' }}>Não Essencial</option>
                          </select>
                        </td>

                        <td style={tdStyle}>
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            disabled={isVehicle || Boolean(item.isAutoSynced)}
                            title={isVehicle || item.isAutoSynced ? 'Peso sincronizado automaticamente com o projeto' : 'Peso (kg)'}
                            value={item.weightKg ?? ''}
                            placeholder="—"
                            onChange={(e) => {
                              const raw = e.target.value.trim();
                              handleUpdateItem(item.id, { weightKg: raw === '' ? undefined : Math.max(0, parseFloat(raw) || 0) });
                            }}
                            style={{ ...inlineInputStyle, textAlign: 'right', opacity: isVehicle || item.isAutoSynced ? 0.65 : 1, cursor: isVehicle || item.isAutoSynced ? 'not-allowed' : 'text' }}
                          />
                        </td>

                        <td style={tdStyle}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <input
                              type="number"
                              step={item.unit === 'm' ? '0.1' : '1'}
                              min={item.unit === 'm' ? '0.1' : '1'}
                              disabled={isVehicle || Boolean(item.isAutoSynced)}
                              title={isVehicle || item.isAutoSynced ? 'Quantidade sincronizada automaticamente com o projeto' : 'Quantidade'}
                              value={item.quantity}
                              onChange={(e) => handleUpdateItem(item.id, { quantity: Math.max(1, parseInt(e.target.value, 10) || 1) })}
                              style={{ ...inlineInputStyle, textAlign: 'center', opacity: isVehicle || item.isAutoSynced ? 0.65 : 1, cursor: isVehicle || item.isAutoSynced ? 'not-allowed' : 'text' }}
                            />
                            {item.unit && <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, flexShrink: 0 }}>{item.unit}</span>}
                          </div>
                        </td>

                        <td style={tdStyle}>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={item.unitPrice}
                            onChange={(e) => handleUpdateItem(item.id, { unitPrice: Math.max(0, parseFloat(e.target.value) || 0) })}
                            style={{ ...inlineInputStyle, textAlign: 'right' }}
                          />
                        </td>

                        <td
                          style={{
                            ...tdStyle,
                            textAlign: 'right',
                            fontWeight: 700,
                            fontFamily: 'var(--font-mono)',
                            color: item.purchased && lineTotal > 0 ? '#34d399' : lineTotal > 0 ? 'var(--text-main)' : 'var(--text-muted)',
                          }}
                        >
                          {formatBRL(lineTotal)}
                        </td>

                        <td style={tdStyle}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <input
                              type="text"
                              value={item.notes || ''}
                              placeholder="Observação ou link..."
                              onChange={(e) => handleUpdateItem(item.id, { notes: e.target.value })}
                              style={inlineInputStyle}
                            />
                            {isUrl(item.notes) && (
                              <a href={item.notes!.trim()} target="_blank" rel="noopener noreferrer" title="Abrir link" style={{ color: '#38bdf8', display: 'inline-flex', padding: 3, flexShrink: 0 }}>
                                <ExternalLink size={13} />
                              </a>
                            )}
                          </div>
                        </td>

                        <td style={tdStyle}>
                          <select
                            value={item.category}
                            disabled={isVehicle || Boolean(item.isAutoSynced)}
                            title={isVehicle || item.isAutoSynced ? 'Categoria definida automaticamente pelo projeto' : 'Categoria'}
                            onChange={(e) => handleUpdateItem(item.id, { category: e.target.value as PurchaseCategory })}
                            style={{ ...inlineInputStyle, fontSize: 11.5, opacity: isVehicle || item.isAutoSynced ? 0.65 : 1, cursor: isVehicle || item.isAutoSynced ? 'not-allowed' : 'pointer' }}
                          >
                            {PURCHASE_CATEGORIES.map((c) => (
                              <option key={c.id} value={c.id} style={{ background: '#0f172a' }}>
                                {c.label}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td style={{ ...tdStyle, textAlign: 'center' }}>
                          {!item.isAutoSynced && !item.sourceId && (
                            <button
                              type="button"
                              onClick={() => handleDeleteItem(item)}
                              title="Remover da lista"
                              style={{ background: 'transparent', border: 'none', color: '#f87171', cursor: 'pointer', padding: 4, opacity: 0.75 }}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    )}
  </>
  );
};
