import React, { useState } from 'react';
import {
  CargoBoxItem,
  ChestHingeDirection,
  InternalBoxItem,
  InternalBoxMaterial,
} from '../../types';

interface PlannerBoxChestSectionProps {
  selectedBox: InternalBoxItem;
  updateInternalBox: (id: string, patch: Partial<InternalBoxItem>) => void;
}

export const PlannerBoxChestSection: React.FC<PlannerBoxChestSectionProps> = ({
  selectedBox,
  updateInternalBox,
}) => {
  const [chestItemName, setChestItemName] = useState('');
  const [chestItemWeight, setChestItemWeight] = useState('2.5');

  return (
    <>
      {selectedBox.type === 'chest' && (
        <div
          style={{
            gridColumn: '1 / -1',
            background: 'rgba(15, 23, 42, 0.45)',
            padding: '10px',
            borderRadius: '8px',
            border: '1px solid rgba(245, 158, 11, 0.25)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
            <label style={{ fontSize: '10.5px', color: '#f59e0b', fontWeight: 700, margin: 0 }}>
              🧰 Direção de Abertura do Baú:
            </label>
            <button
              type="button"
              className="btn-compact"
              onClick={() => updateInternalBox(selectedBox.id, { isOpen: !selectedBox.isOpen })}
              style={{
                fontSize: '10.5px',
                padding: '4px 10px',
                fontWeight: 700,
                background: selectedBox.isOpen
                  ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
                  : 'linear-gradient(135deg, #d97706 0%, #b45309 100%)',
                borderColor: selectedBox.isOpen ? '#34d399' : '#fbbf24',
                color: '#ffffff',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
              }}
              title="Abrir ou fechar apenas a tampa deste baú no modelo 3D"
            >
              <span>{selectedBox.isOpen ? '🔓' : '🧰'}</span>
              <span>{selectedBox.isOpen ? 'Tampa Aberta (Fechar)' : 'Abrir Tampa do Baú'}</span>
            </button>
          </div>

          <select
            value={selectedBox.chestHingeDirection || 'front'}
            onChange={(e) => updateInternalBox(selectedBox.id, { chestHingeDirection: e.target.value as ChestHingeDirection, isOpen: true })}
            style={{
              width: '100%',
              background: 'rgba(30, 41, 59, 0.9)',
              border: '1px solid rgba(245, 158, 11, 0.5)',
              color: '#ffffff',
              padding: '6px 10px',
              borderRadius: '6px',
              fontSize: '12px',
              fontWeight: 600,
            }}
          >
            <option value="front">▲ Frente (Dobradiça na Frente / Bancos)</option>
            <option value="rear">▼ Trás (Dobradiça no Porta-Malas)</option>
            <option value="left">◀ Esquerda (Dobradiça Lado Motorista)</option>
            <option value="right">▶ Direita (Dobradiça Lado Passageiro)</option>
          </select>

          <div style={{ marginTop: '10px', paddingTop: '8px', borderTop: '1px dashed rgba(245, 158, 11, 0.3)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <span style={{ fontSize: '10.5px', color: '#fbbf24', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                <span>📦</span>
                <span>Itens Guardados no Baú:</span>
              </span>
              <span style={{ fontSize: '10.5px', fontWeight: 800, color: '#38bdf8', fontFamily: 'var(--font-mono)' }}>
                Total:{' '}
                {(selectedBox.chestItems || [])
                  .filter((it) => it.enabled !== false)
                  .reduce((s, it) => s + it.weightKg * (it.quantity || 1), 0)
                  .toFixed(1)}{' '}
                kg
              </span>
            </div>

            <div style={{ display: 'flex', gap: '4px', marginBottom: '6px' }}>
              <input
                type="text"
                placeholder="Nome do item (ex: Cobertores)"
                value={chestItemName}
                onChange={(e) => setChestItemName(e.target.value)}
                style={{
                  flex: 2,
                  padding: '4px 8px',
                  borderRadius: '4px',
                  background: 'rgba(30, 41, 59, 0.9)',
                  border: '1px solid rgba(148, 163, 184, 0.3)',
                  color: '#ffffff',
                  fontSize: '11px',
                }}
              />
              <input
                type="number"
                step="0.1"
                min="0.1"
                placeholder="kg"
                value={chestItemWeight}
                onChange={(e) => setChestItemWeight(e.target.value)}
                style={{
                  width: '65px',
                  padding: '4px 6px',
                  borderRadius: '4px',
                  background: 'rgba(30, 41, 59, 0.9)',
                  border: '1px solid rgba(148, 163, 184, 0.3)',
                  color: '#ffffff',
                  fontSize: '11px',
                }}
              />
              <button
                type="button"
                className="btn-compact primary"
                onClick={() => {
                  if (!chestItemName.trim()) return;
                  const newItem: CargoBoxItem = {
                    id: `citem_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
                    name: chestItemName.trim(),
                    weightKg: parseFloat(chestItemWeight) || 1.0,
                    quantity: 1,
                    category: 'Interior',
                  };
                  updateInternalBox(selectedBox.id, { chestItems: [...(selectedBox.chestItems || []), newItem] });
                  setChestItemName('');
                  setChestItemWeight('2.5');
                }}
                style={{ padding: '4px 8px', fontSize: '10.5px', fontWeight: 700 }}
                title="Adicionar item guardado neste baú"
              >
                ➕
              </button>
            </div>

            {(selectedBox.chestItems || []).length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', maxHeight: '110px', overflowY: 'auto' }}>
                {(selectedBox.chestItems || []).map((it) => {
                  const isEnabled = it.enabled !== false;
                  return (
                    <div
                      key={it.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '3px 6px',
                        borderRadius: '4px',
                        background: 'rgba(30, 41, 59, 0.7)',
                        fontSize: '10px',
                        opacity: isEnabled ? 1 : 0.48,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                        <input
                          type="checkbox"
                          checked={isEnabled}
                          onChange={() => {
                            const nextItems = (selectedBox.chestItems || []).map((x) =>
                              x.id === it.id ? { ...x, enabled: !isEnabled } : x
                            );
                            updateInternalBox(selectedBox.id, { chestItems: nextItems });
                          }}
                          title={isEnabled ? 'Desativar item do cálculo de peso' : 'Ativar item no cálculo de peso'}
                          style={{ margin: 0, cursor: 'pointer', accentColor: '#f59e0b' }}
                        />
                        <span style={{ color: '#f1f5f9', textDecoration: isEnabled ? 'none' : 'line-through', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {it.name}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                        <span style={{ color: isEnabled ? '#38bdf8' : '#64748b', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>
                          {isEnabled ? `${(it.weightKg * (it.quantity || 1)).toFixed(1)} kg` : '0.0 kg'}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateInternalBox(selectedBox.id, { chestItems: (selectedBox.chestItems || []).filter((x) => x.id !== it.id) })}
                          style={{ background: 'none', border: 'none', color: '#f87171', cursor: 'pointer', padding: '0 2px', fontSize: '10px' }}
                          title="Remover item"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      <div>
        <label style={{ fontSize: '10px', color: '#94a3b8', display: 'block', marginBottom: '4px' }}>Material / Textura 3D:</label>
        <select
          value={selectedBox.material}
          onChange={(e) => updateInternalBox(selectedBox.id, { material: e.target.value as InternalBoxMaterial })}
          style={{
            width: '100%',
            background: 'rgba(30, 41, 59, 0.9)',
            border: '1px solid rgba(148, 163, 184, 0.3)',
            color: '#ffffff',
            padding: '6px 10px',
            borderRadius: '6px',
            fontSize: '12px',
          }}
        >
          <option value="plywood">🪵 Compensado Naval Claro (Padrão Camper)</option>
          <option value="dark_wood">🪵 Madeira Nobre / Escura</option>
          <option value="white_mdf">⚪ MDF Branco Acetinado</option>
          <option value="aluminum_box">⚙️ Gabinete Alumínio Estrutural</option>
        </select>
      </div>
    </>
  );
};
