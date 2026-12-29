import React from 'react';
import { PURCHASE_CATEGORIES, PurchaseCategory } from '../../types/purchases';
import { cellInputStyle, formLabelStyle } from './purchasesStyles';

interface PurchasesAddFormProps {
  newName: string;
  setNewName: (v: string) => void;
  newCategory: PurchaseCategory;
  setNewCategory: (v: PurchaseCategory) => void;
  newEssential: boolean;
  setNewEssential: (v: boolean) => void;
  newWeight: string;
  setNewWeight: (v: string) => void;
  newQty: string;
  setNewQty: (v: string) => void;
  newPrice: string;
  setNewPrice: (v: string) => void;
  newNotes: string;
  setNewNotes: (v: string) => void;
  handleAddItem: (e: React.FormEvent) => void;
}

export const PurchasesAddForm: React.FC<PurchasesAddFormProps> = ({
  newName,
  setNewName,
  newCategory,
  setNewCategory,
  newEssential,
  setNewEssential,
  newWeight,
  setNewWeight,
  newQty,
  setNewQty,
  newPrice,
  setNewPrice,
  newNotes,
  setNewNotes,
  handleAddItem,
}) => (
  <form
    onSubmit={handleAddItem}
    style={{
      background: 'var(--bg-surface)',
      border: '1px solid rgba(16, 185, 129, 0.35)',
      borderRadius: 10,
      padding: 16,
      display: 'grid',
      gridTemplateColumns: '2fr 1.2fr 1fr 0.7fr 0.6fr 0.9fr 1.5fr auto',
      gap: 10,
      alignItems: 'end',
    }}
  >
    <div>
      <label style={formLabelStyle}>Descrição *</label>
      <input
        type="text"
        value={newName}
        onChange={(e) => setNewName(e.target.value)}
        placeholder="Ex: Fita LED 12V 5m"
        style={cellInputStyle}
        autoFocus
      />
    </div>

    <div>
      <label style={formLabelStyle}>Categoria</label>
      <select value={newCategory} onChange={(e) => setNewCategory(e.target.value as PurchaseCategory)} style={cellInputStyle}>
        {PURCHASE_CATEGORIES.map((c) => (
          <option key={c.id} value={c.id}>
            {c.label}
          </option>
        ))}
      </select>
    </div>

    <div>
      <label style={formLabelStyle}>Tipo</label>
      <select value={newEssential ? 'essential' : 'optional'} onChange={(e) => setNewEssential(e.target.value === 'essential')} style={cellInputStyle}>
        <option value="essential">Essencial</option>
        <option value="optional">Não Essencial</option>
      </select>
    </div>

    <div>
      <label style={formLabelStyle}>Peso (kg)</label>
      <input type="number" step="0.1" min="0" value={newWeight} onChange={(e) => setNewWeight(e.target.value)} placeholder="0.0" style={cellInputStyle} />
    </div>

    <div>
      <label style={formLabelStyle}>Q.</label>
      <input type="number" step="1" min="1" value={newQty} onChange={(e) => setNewQty(e.target.value)} style={cellInputStyle} />
    </div>

    <div>
      <label style={formLabelStyle}>Preço (R$)</label>
      <input type="number" step="0.01" min="0" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} placeholder="0.00" style={cellInputStyle} />
    </div>

    <div>
      <label style={formLabelStyle}>Obs / Link</label>
      <input type="text" value={newNotes} onChange={(e) => setNewNotes(e.target.value)} placeholder="https://... ou nota" style={cellInputStyle} />
    </div>

    <button
      type="submit"
      style={{
        padding: '7px 14px',
        borderRadius: 7,
        border: '1px solid rgba(16, 185, 129, 0.5)',
        background: '#10b981',
        color: '#06281e',
        fontWeight: 700,
        fontSize: 13,
        cursor: 'pointer',
        height: 33,
      }}
    >
      Salvar
    </button>
  </form>
);
