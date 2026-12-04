import React, { useState } from 'react';
import { useSolar } from '../../context/SolarContext';
import { CargoItemCategory } from '../../types';

const QUICK_ICONS = ['🏷️', '⛺', '🧰', '🍳', '🎒', '🪢', '⚽', '⛽', '🛵', '🚲', '🧳', '🧊', '💡', '🩺', '📸', '🎸', '🐕', '🏄', '🎣', '🔧'];

export const CargoCategoriesModal: React.FC = () => {
  const {
    activeModal,
    closeModal,
    cargoItemCategories,
    addCargoItemCategory,
    updateCargoItemCategory,
    removeCargoItemCategory,
  } = useSolar();

  const [name, setName] = useState('');
  const [icon, setIcon] = useState('🏷️');
  const [editingId, setEditingId] = useState<string | null>(null);

  if (activeModal !== 'cargo-categories') return null;

  const defaultCats = cargoItemCategories.filter((c) => c.isDefault);
  const customCats = cargoItemCategories.filter((c) => !c.isDefault);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    const ok = editingId
      ? updateCargoItemCategory(editingId, { name: trimmed, icon })
      : addCargoItemCategory({ name: trimmed, icon });

    if (ok) {
      setName('');
      setIcon('🏷️');
      setEditingId(null);
    }
  };

  const handleStartEdit = (cat: CargoItemCategory) => {
    if (cat.isDefault) return;
    setEditingId(cat.id);
    setName(cat.name);
    setIcon(cat.icon || '🏷️');
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setName('');
    setIcon('🏷️');
  };

  return (
    <div className="modal-overlay open" onClick={closeModal}>
      <div
        className="modal-window"
        style={{ maxWidth: '660px', width: '95%', maxHeight: '88vh', overflowY: 'auto', borderRadius: '14px' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '22px' }}>🏷️</span>
            <div>
              <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: '#f8fafc' }}>
                Categorias de Carga &amp; Itens
              </h2>
              <p style={{ margin: 0, fontSize: '11px', color: '#94a3b8' }}>
                Cadastre categorias personalizadas usadas no Baú de Teto, Interior da Doblò e Baús Internos. As categorias padrão do sistema são protegidas.
              </p>
            </div>
          </div>
          <button className="btn-close" onClick={closeModal} title="Fechar modal">✕</button>
        </div>

        {/* Formulário de Cadastro / Edição */}
        <form
          onSubmit={handleSubmit}
          style={{
            background: 'rgba(15, 23, 42, 0.85)',
            border: '1px solid rgba(56, 189, 248, 0.35)',
            borderRadius: '8px',
            padding: '12px 14px',
            margin: '14px 0',
          }}
        >
          <div style={{ fontSize: '12px', fontWeight: 800, color: '#38bdf8', marginBottom: '8px' }}>
            {editingId ? '✏️ Editar Categoria Personalizada' : '➕ Cadastrar Nova Categoria'}
          </div>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: '200px' }}>
              <label style={{ fontSize: '10.5px', color: '#94a3b8', display: 'block', marginBottom: '3px' }}>
                Nome da Categoria:
              </label>
              <input
                type="text"
                placeholder="Ex: Pesca, Fotografia, Pet, Eletrônicos..."
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={{
                  width: '100%',
                  padding: '6px 10px',
                  borderRadius: '6px',
                  border: '1px solid rgba(148, 163, 184, 0.3)',
                  background: 'rgba(30, 41, 59, 0.9)',
                  color: '#ffffff',
                  fontSize: '12px',
                  boxSizing: 'border-box',
                }}
                required
              />
            </div>

            <div style={{ display: 'flex', gap: '6px' }}>
              {editingId && (
                <button
                  type="button"
                  className="btn-compact"
                  onClick={handleCancelEdit}
                  style={{ padding: '6px 12px', fontSize: '11.5px' }}
                >
                  Cancelar
                </button>
              )}
              <button
                type="submit"
                className="btn-compact primary"
                style={{ padding: '6px 14px', fontSize: '12px', fontWeight: 700 }}
              >
                {editingId ? '💾 Salvar' : '➕ Cadastrar'}
              </button>
            </div>
          </div>

          {/* Seletor rápido de ícone */}
          <div style={{ marginTop: '8px' }}>
            <span style={{ fontSize: '10px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
              Ícone ({icon}):
            </span>
            <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
              {QUICK_ICONS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setIcon(emoji)}
                  style={{
                    width: '26px',
                    height: '26px',
                    borderRadius: '5px',
                    border: `1px solid ${icon === emoji ? '#38bdf8' : 'rgba(148,163,184,0.2)'}`,
                    background: icon === emoji ? 'rgba(56, 189, 248, 0.25)' : 'rgba(30, 41, 59, 0.6)',
                    cursor: 'pointer',
                    fontSize: '13px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        </form>

        {/* Categorias Personalizadas */}
        <div style={{ marginBottom: '14px' }}>
          <div style={{ fontSize: '11px', fontWeight: 800, color: '#34d399', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
            ✨ Categorias Personalizadas ({customCats.length})
          </div>
          {customCats.length === 0 ? (
            <div
              style={{
                padding: '14px',
                borderRadius: '8px',
                border: '1px dashed #334155',
                color: '#64748b',
                fontSize: '11.5px',
                textAlign: 'center',
              }}
            >
              Nenhuma categoria personalizada cadastrada ainda. Use o formulário acima para criar novas categorias.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {customCats.map((cat) => (
                <div
                  key={cat.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    background: 'rgba(15, 23, 42, 0.75)',
                    border: '1px solid rgba(52, 211, 153, 0.3)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '16px' }}>{cat.icon || '🏷️'}</span>
                    <strong style={{ fontSize: '12.5px', color: '#f1f5f9' }}>{cat.name}</strong>
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      type="button"
                      className="btn-compact"
                      onClick={() => handleStartEdit(cat)}
                      style={{ fontSize: '11px', padding: '3px 8px' }}
                      title="Editar categoria"
                    >
                      ✏️ Editar
                    </button>
                    <button
                      type="button"
                      className="btn-compact"
                      onClick={() => removeCargoItemCategory(cat.id)}
                      style={{
                        fontSize: '11px',
                        padding: '3px 8px',
                        color: '#f87171',
                        borderColor: 'rgba(239, 68, 68, 0.35)',
                      }}
                      title="Excluir categoria personalizada"
                    >
                      🗑️ Excluir
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Categorias Padrão do Sistema (Protegidas) */}
        <div>
          <div style={{ fontSize: '11px', fontWeight: 800, color: '#94a3b8', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
            🔒 Categorias Padrão do Sistema ({defaultCats.length} — não podem ser excluídas)
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(185px, 1fr))', gap: '6px' }}>
            {defaultCats.map((cat) => (
              <div
                key={cat.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '7px 10px',
                  borderRadius: '7px',
                  background: 'rgba(15, 23, 42, 0.6)',
                  border: '1px solid #1e293b',
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#e2e8f0', fontWeight: 600 }}>
                  <span>{cat.icon || '🏷️'}</span>
                  <span>{cat.name}</span>
                </span>
                <span
                  style={{
                    fontSize: '9.5px',
                    color: '#64748b',
                    padding: '1px 6px',
                    borderRadius: '4px',
                    background: 'rgba(30, 41, 59, 0.9)',
                    border: '1px solid #334155',
                  }}
                >
                  🔒 Padrão
                </span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '14px' }}>
          <button
            type="button"
            className="btn-compact primary"
            onClick={closeModal}
            style={{ padding: '7px 18px', fontSize: '12.5px', fontWeight: 700 }}
          >
            Concluir
          </button>
        </div>
      </div>
    </div>
  );
};
