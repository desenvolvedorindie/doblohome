import React, { useState } from 'react';
import { useSolar } from '../../context/SolarContext';
import { CargoBoxItem } from '../../types';

interface QuickSuggestion {
  name: string;
  weightKg: number;
  category: string;
  icon: string;
}

const QUICK_SUGGESTIONS: QuickSuggestion[] = [
  { name: 'Barraca Iglu 3 Pessoas', weightKg: 4.2, category: 'Camping', icon: '⛺' },
  { name: 'Par de Cadeiras Dobráveis', weightKg: 5.0, category: 'Camping', icon: '🪑' },
  { name: 'Caixa de Ferramentas / Chaves', weightKg: 6.5, category: 'Ferramentas', icon: '🧰' },
  { name: 'Sacos de Dormir e Isolantes', weightKg: 3.0, category: 'Camping', icon: '🛏️' },
  { name: 'Kit Panelas e Fogareiro Compacto', weightKg: 3.5, category: 'Cozinha', icon: '🍳' },
  { name: 'Cinta de Reboque e Manilhas', weightKg: 4.0, category: 'Recuperação', icon: '🪢' },
  { name: 'Galão Reserva Combustível / Água', weightKg: 5.0, category: 'Combustível', icon: '⛽' },
  { name: 'Mochilas de Trilha e Roupas', weightKg: 6.0, category: 'Vestuário', icon: '🎒' },
  { name: 'Lampião / Farol Recarregável', weightKg: 1.5, category: 'Camping', icon: '💡' },
  { name: 'Pá / Machado Tático Dobrável', weightKg: 2.2, category: 'Ferramentas', icon: '🪓' },
];

export const CargoBoxItemsModal: React.FC = () => {
  const {
    activeModal,
    closeModal,
    cargoBox,
    activeCargoBoxPreset,
    addCargoBoxItem,
    updateCargoBoxItem,
    removeCargoBoxItem,
    clearCargoBoxItems,
    cargoItemCategories,
    addCargoItemCategory
  } = useSolar();

  const [name, setName] = useState('');
  const [weightKg, setWeightKg] = useState<string>('3.0');
  const [quantity, setQuantity] = useState<number>(1);
  const [category, setCategory] = useState('Camping');
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [showNewCategoryInput, setShowNewCategoryInput] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  if (activeModal !== 'cargo-items') return null;

  const items: CargoBoxItem[] = cargoBox.items || [];
  const activeItems = items.filter((it) => it.enabled !== false);
  const maxLoadKg = activeCargoBoxPreset?.maxLoadKg ?? 50;
  const totalItemsWeight = activeItems.reduce((sum, it) => sum + (it.weightKg * (it.quantity || 1)), 0);
  const remainingCapacityKg = +(maxLoadKg - totalItemsWeight).toFixed(1);
  const usagePct = maxLoadKg > 0 ? Math.round((totalItemsWeight / maxLoadKg) * 100) : 0;
  const isOverloaded = totalItemsWeight > maxLoadKg;

  const handleAddOrUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedWeight = parseFloat(weightKg);
    if (!name.trim() || isNaN(parsedWeight) || parsedWeight <= 0) return;

    if (editingItemId) {
      updateCargoBoxItem(editingItemId, {
        name: name.trim(),
        weightKg: parsedWeight,
        quantity: quantity > 0 ? quantity : 1,
        category
      });
      setEditingItemId(null);
    } else {
      addCargoBoxItem({
        name: name.trim(),
        weightKg: parsedWeight,
        quantity: quantity > 0 ? quantity : 1,
        category
      });
    }

    setName('');
    setWeightKg('3.0');
    setQuantity(1);
  };

  const handleStartEdit = (item: CargoBoxItem) => {
    setEditingItemId(item.id);
    setName(item.name);
    setWeightKg(item.weightKg.toString());
    setQuantity(item.quantity || 1);
    const validCat = cargoItemCategories.find((c) => c.name === item.category)?.name;
    setCategory(validCat || cargoItemCategories[0]?.name || 'Camping');
  };

  const handleQuickAddCategory = () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    if (addCargoItemCategory({ name: trimmed })) {
      setCategory(trimmed);
      setNewCategoryName('');
      setShowNewCategoryInput(false);
    }
  };

  const handleCancelEdit = () => {
    setEditingItemId(null);
    setName('');
    setWeightKg('3.0');
    setQuantity(1);
  };

  const handleAddSuggestion = (sug: QuickSuggestion) => {
    addCargoBoxItem({
      name: sug.name,
      weightKg: sug.weightKg,
      quantity: 1,
      category: sug.category
    });
  };

  return (
    <div className="modal-overlay open" onClick={closeModal}>
      <div
        className="modal-window"
        style={{ maxWidth: '820px', width: '95%', maxHeight: '90vh', overflowY: 'auto', borderRadius: '14px' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '22px' }}>🎒</span>
            <div>
              <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: '#f8fafc' }}>
                Itens & Carga no Baú de Teto
              </h2>
              <p style={{ margin: 0, fontSize: '11px', color: '#94a3b8' }}>
                Cadastre a bagagem e equipamentos guardados no bagageiro para calcular o peso exato e o centro de gravidade (CG).
              </p>
            </div>
          </div>
          <button className="btn-close" onClick={closeModal} title="Fechar modal">✕</button>
        </div>

        {/* Card de Resumo de Carga do Baú */}
        <div style={{
          padding: '14px 16px',
          background: isOverloaded ? 'rgba(239, 68, 68, 0.12)' : 'rgba(15, 23, 42, 0.75)',
          border: `1.5px solid ${isOverloaded ? 'rgba(239, 68, 68, 0.5)' : 'rgba(56, 189, 248, 0.35)'}`,
          borderRadius: '10px',
          margin: '14px 0',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <div>
              <strong style={{ fontSize: '13px', color: '#f8fafc' }}>
                {activeCargoBoxPreset?.name || 'Baú de Teto Motobul'}
              </strong>
              <span style={{ fontSize: '11px', color: '#94a3b8', marginLeft: '8px' }}>
                (Volume: {activeCargoBoxPreset?.volumeLiters || 550}L • Tara: {activeCargoBoxPreset?.weightKg || 18} kg)
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{
                fontSize: '11px',
                fontWeight: 800,
                padding: '3px 9px',
                borderRadius: '6px',
                background: isOverloaded ? 'rgba(239, 68, 68, 0.25)' : 'rgba(16, 185, 129, 0.25)',
                color: isOverloaded ? '#f87171' : '#34d399',
                border: `1px solid ${isOverloaded ? 'rgba(239, 68, 68, 0.5)' : 'rgba(16, 185, 129, 0.5)'}`
              }}>
                {isOverloaded ? '⚠️ SOBRECARGA' : '✅ CAPACIDADE OK'}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
              <span style={{ fontSize: '24px', fontWeight: 900, color: isOverloaded ? '#f87171' : '#38bdf8' }}>
                {totalItemsWeight.toFixed(1)} kg
              </span>
              <span style={{ fontSize: '12px', color: '#94a3b8' }}>
                / {maxLoadKg} kg máx útil ({usagePct}% utilizado)
              </span>
            </div>
            <div style={{ fontSize: '12px', color: isOverloaded ? '#f87171' : '#94a3b8' }}>
              {isOverloaded
                ? `Excesso de ${Math.abs(remainingCapacityKg)} kg!`
                : `Carga restante disponível: ${remainingCapacityKg} kg`}
            </div>
          </div>

          {/* Barra de Progresso */}
          <div style={{ width: '100%', height: '10px', background: 'rgba(30, 41, 59, 0.8)', borderRadius: '5px', overflow: 'hidden' }}>
            <div
              style={{
                height: '100%',
                width: `${Math.min(100, usagePct)}%`,
                background: isOverloaded ? '#ef4444' : usagePct > 80 ? '#f59e0b' : '#10b981',
                borderRadius: '5px',
                transition: 'width 0.3s ease'
              }}
            />
          </div>

          {isOverloaded && (
            <div style={{ fontSize: '11px', color: '#fca5a5', background: 'rgba(239, 68, 68, 0.2)', padding: '6px 10px', borderRadius: '6px' }}>
              ⚠️ <strong>Alerta de Estabilidade:</strong> A carga de itens cadastrados no baú de teto ultrapassa o limite de carga útil de {maxLoadKg} kg recomendado pelo fabricante do baú. O excesso de peso no teto eleva o Centro de Gravidade (CG) do veículo, aumentando o risco em curvas e rajadas de vento lateral.
            </div>
          )}
        </div>

        {/* Sugestões Rápidas */}
        <div style={{ marginBottom: '16px' }}>
          <div style={{ fontSize: '11px', fontWeight: 800, color: '#fbbf24', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            ⚡ Adicionar Sugestões Comuns de Camping & Viagem:
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: '6px' }}>
            {QUICK_SUGGESTIONS.map((sug) => (
              <button
                key={sug.name}
                type="button"
                className="btn-compact"
                onClick={() => handleAddSuggestion(sug)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '6px 8px',
                  background: 'rgba(30, 41, 59, 0.6)',
                  border: '1px solid rgba(148, 163, 184, 0.2)',
                  borderRadius: '6px',
                  textAlign: 'left',
                  cursor: 'pointer'
                }}
                title={`Adicionar ${sug.name} (${sug.weightKg} kg)`}
              >
                <span style={{ fontSize: '11px', color: '#e2e8f0', display: 'flex', alignItems: 'center', gap: '5px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  <span>{sug.icon}</span>
                  <span>{sug.name}</span>
                </span>
                <span style={{ fontSize: '10.5px', fontWeight: 700, color: '#38bdf8', fontFamily: 'var(--font-mono)' }}>
                  {sug.weightKg}kg
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Formulário de Cadastro / Edição */}
        <form onSubmit={handleAddOrUpdate} style={{
          background: 'rgba(15, 23, 42, 0.85)',
          border: '1px solid rgba(56, 189, 248, 0.3)',
          borderRadius: '8px',
          padding: '12px 14px',
          marginBottom: '16px'
        }}>
          <div style={{ fontSize: '12px', fontWeight: 800, color: '#38bdf8', marginBottom: '8px' }}>
            {editingItemId ? '✏️ Editar Item do Baú' : '➕ Cadastrar Novo Item no Baú'}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr auto', gap: '8px', alignItems: 'flex-end' }}>
            <div>
              <label style={{ fontSize: '10.5px', color: '#94a3b8', display: 'block', marginBottom: '3px' }}>
                Nome do Item:
              </label>
              <input
                type="text"
                placeholder="Ex: Mesa de Camping Dobrável"
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={{
                  width: '100%',
                  padding: '6px 10px',
                  borderRadius: '6px',
                  border: '1px solid rgba(148, 163, 184, 0.3)',
                  background: 'rgba(30, 41, 59, 0.9)',
                  color: '#ffffff',
                  fontSize: '12px'
                }}
                required
              />
            </div>

            <div>
              <label style={{ fontSize: '10.5px', color: '#94a3b8', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3px' }}>
                <span>Categoria:</span>
                <button
                  type="button"
                  onClick={() => setShowNewCategoryInput((v) => !v)}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: '#38bdf8',
                    fontSize: '10px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    padding: 0,
                  }}
                  title="Cadastrar nova categoria de item"
                >
                  {showNewCategoryInput ? '✕ Fechar' : '+ Nova'}
                </button>
              </label>
              {showNewCategoryInput ? (
                <div style={{ display: 'flex', gap: '4px' }}>
                  <input
                    type="text"
                    placeholder="Nova categoria..."
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleQuickAddCategory();
                      }
                    }}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      padding: '6px 6px',
                      borderRadius: '6px',
                      border: '1px solid rgba(56, 189, 248, 0.5)',
                      background: 'rgba(30, 41, 59, 0.95)',
                      color: '#ffffff',
                      fontSize: '11.5px',
                    }}
                    autoFocus
                  />
                  <button
                    type="button"
                    className="btn-compact primary"
                    onClick={handleQuickAddCategory}
                    style={{ padding: '4px 8px', fontSize: '11px', fontWeight: 700 }}
                    title="Salvar nova categoria"
                  >
                    ✓
                  </button>
                </div>
              ) : (
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '6px 8px',
                    borderRadius: '6px',
                    border: '1px solid rgba(148, 163, 184, 0.3)',
                    background: 'rgba(30, 41, 59, 0.9)',
                    color: '#ffffff',
                    fontSize: '11.5px'
                  }}
                >
                  {cargoItemCategories.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label style={{ fontSize: '10.5px', color: '#94a3b8', display: 'block', marginBottom: '3px' }}>
                Qtd:
              </label>
              <input
                type="number"
                min="1"
                max="99"
                value={quantity}
                onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                style={{
                  width: '100%',
                  padding: '6px 8px',
                  borderRadius: '6px',
                  border: '1px solid rgba(148, 163, 184, 0.3)',
                  background: 'rgba(30, 41, 59, 0.9)',
                  color: '#ffffff',
                  fontSize: '12px'
                }}
                required
              />
            </div>

            <div>
              <label style={{ fontSize: '10.5px', color: '#94a3b8', display: 'block', marginBottom: '3px' }}>
                Peso Unit. (kg):
              </label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                style={{
                  width: '100%',
                  padding: '6px 8px',
                  borderRadius: '6px',
                  border: '1px solid rgba(148, 163, 184, 0.3)',
                  background: 'rgba(30, 41, 59, 0.9)',
                  color: '#ffffff',
                  fontSize: '12px'
                }}
                required
              />
            </div>

            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                type="submit"
                className="btn-compact primary"
                style={{ padding: '7px 12px', fontSize: '11.5px', fontWeight: 800, whiteSpace: 'nowrap' }}
              >
                {editingItemId ? '💾 Salvar' : '➕ Adicionar'}
              </button>
              {editingItemId && (
                <button
                  type="button"
                  className="btn-compact"
                  onClick={handleCancelEdit}
                  style={{ padding: '7px 10px', fontSize: '11px' }}
                >
                  Cancelar
                </button>
              )}
            </div>
          </div>
        </form>

        {/* Tabela de Itens */}
        <div style={{ background: 'rgba(15, 23, 42, 0.65)', border: '1px solid rgba(56, 189, 248, 0.25)', borderRadius: '8px', overflow: 'hidden', flexShrink: 0 }}>
          <div style={{
            padding: '10px 14px',
            background: 'rgba(30, 41, 59, 0.8)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '1px solid rgba(56, 189, 248, 0.2)'
          }}>
            <strong style={{ fontSize: '12px', color: '#f8fafc' }}>
              🎒 Lista de Carga no Baú ({items.length} {items.length === 1 ? 'item' : 'itens'})
            </strong>
            {items.length > 0 && (
              <button
                type="button"
                className="btn-compact"
                onClick={clearCargoBoxItems}
                style={{ fontSize: '10px', color: '#f87171', borderColor: 'rgba(239, 68, 68, 0.3)' }}
              >
                🗑️ Limpar Todos
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <div style={{ padding: '32px 16px', textAlign: 'center', color: '#94a3b8' }}>
              <span style={{ fontSize: '32px', display: 'block', marginBottom: '8px' }}>📭</span>
              <p style={{ margin: 0, fontSize: '12px', fontWeight: 600, color: '#e2e8f0' }}>
                Nenhum item cadastrado no baú de teto.
              </p>
              <p style={{ margin: '4px 0 0', fontSize: '11px', color: '#64748b' }}>
                Clique nas sugestões rápidas acima ou preencha o formulário para adicionar bagagens e equipamentos.
              </p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto', maxHeight: '340px', overflowY: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11.5px', textAlign: 'left' }}>
                <thead>
                  <tr style={{ background: 'rgba(15, 23, 42, 0.9)', color: '#94a3b8', borderBottom: '1px solid rgba(148, 163, 184, 0.2)' }}>
                    <th style={{ padding: '8px 10px', textAlign: 'center', width: '54px' }}>Ativo</th>
                    <th style={{ padding: '8px 12px' }}>Item</th>
                    <th style={{ padding: '8px 12px' }}>Categoria</th>
                    <th style={{ padding: '8px 12px', textAlign: 'center' }}>Qtd</th>
                    <th style={{ padding: '8px 12px', textAlign: 'right' }}>Peso Unit.</th>
                    <th style={{ padding: '8px 12px', textAlign: 'right' }}>Peso Total</th>
                    <th style={{ padding: '8px 12px', textAlign: 'center' }}>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((it, idx) => {
                    const isEnabled = it.enabled !== false;
                    const itemTotal = +(it.weightKg * (it.quantity || 1)).toFixed(2);
                    return (
                      <tr
                        key={it.id}
                        style={{
                          background: idx % 2 === 0 ? 'transparent' : 'rgba(30, 41, 59, 0.3)',
                          borderBottom: '1px solid rgba(148, 163, 184, 0.1)',
                          opacity: isEnabled ? 1 : 0.48,
                          transition: 'opacity 0.15s ease',
                        }}
                      >
                        <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={isEnabled}
                            onClick={() => updateCargoBoxItem(it.id, { enabled: !isEnabled })}
                            title={isEnabled ? 'Desativar item do cálculo de peso e CG' : 'Ativar item no cálculo de peso e CG'}
                            style={{
                              width: '34px',
                              height: '18px',
                              borderRadius: '999px',
                              border: `1px solid ${isEnabled ? '#38bdf8' : '#475569'}`,
                              background: isEnabled ? '#0284c7' : '#1e293b',
                              position: 'relative',
                              cursor: 'pointer',
                              padding: 0,
                              transition: 'all 0.15s ease',
                            }}
                          >
                            <span
                              style={{
                                position: 'absolute',
                                top: '2px',
                                left: isEnabled ? '17px' : '2px',
                                width: '12px',
                                height: '12px',
                                borderRadius: '50%',
                                background: '#ffffff',
                                transition: 'left 0.15s ease',
                              }}
                            />
                          </button>
                        </td>
                        <td style={{ padding: '8px 12px', color: '#f8fafc', fontWeight: 600, textDecoration: isEnabled ? 'none' : 'line-through' }}>
                          {it.name}
                          {!isEnabled && (
                            <span style={{ fontSize: '9.5px', color: '#94a3b8', marginLeft: '6px', textDecoration: 'none', display: 'inline-block' }}>
                              (desativado)
                            </span>
                          )}
                        </td>
                        <td style={{ padding: '8px 12px', color: '#94a3b8' }}>
                          <span style={{
                            fontSize: '9.5px',
                            padding: '2px 6px',
                            borderRadius: '4px',
                            background: 'rgba(56, 189, 248, 0.12)',
                            color: '#38bdf8',
                            border: '1px solid rgba(56, 189, 248, 0.25)'
                          }}>
                            {it.category || 'Sem categoria'}
                          </span>
                        </td>
                        <td style={{ padding: '8px 12px', textAlign: 'center', color: '#cbd5e1' }}>
                          {it.quantity || 1}
                        </td>
                        <td style={{ padding: '8px 12px', textAlign: 'right', color: '#cbd5e1', fontFamily: 'var(--font-mono)' }}>
                          {it.weightKg} kg
                        </td>
                        <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 800, color: isEnabled ? '#38bdf8' : '#64748b', fontFamily: 'var(--font-mono)' }}>
                          {isEnabled ? `${itemTotal} kg` : '0 kg'}
                        </td>
                        <td style={{ padding: '8px 12px', textAlign: 'center' }}>
                          <div style={{ display: 'flex', gap: '4px', justifyContent: 'center' }}>
                            <button
                              type="button"
                              className="btn-compact"
                              onClick={() => handleStartEdit(it)}
                              style={{ fontSize: '10px', padding: '3px 6px' }}
                              title="Editar item"
                            >
                              ✏️
                            </button>
                            <button
                              type="button"
                              className="btn-compact"
                              onClick={() => removeCargoBoxItem(it.id)}
                              style={{ fontSize: '10px', padding: '3px 6px', color: '#f87171' }}
                              title="Remover item"
                            >
                              🗑️
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr style={{ background: 'rgba(15, 23, 42, 0.9)', borderTop: '2px solid rgba(56, 189, 248, 0.3)', fontWeight: 800 }}>
                    <td colSpan={5} style={{ padding: '10px 12px', textAlign: 'right', color: '#cbd5e1' }}>
                      Subtotal de Carga Ativa no Baú ({activeItems.length}/{items.length} {items.length === 1 ? 'item' : 'itens'}):
                    </td>
                    <td style={{ padding: '10px 12px', textAlign: 'right', color: isOverloaded ? '#f87171' : '#38bdf8', fontSize: '13px', fontFamily: 'var(--font-mono)' }}>
                      {totalItemsWeight.toFixed(1)} kg
                    </td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>

        {/* Rodapé do Modal */}
        <div style={{ marginTop: '16px', display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
          <button className="btn-compact primary" onClick={closeModal} style={{ padding: '8px 16px', fontWeight: 800 }}>
            Concluir & Aplicar ao Peso
          </button>
        </div>
      </div>
    </div>
  );
};
