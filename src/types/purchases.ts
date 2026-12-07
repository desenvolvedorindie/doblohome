export type PurchaseCategory =
  | 'veiculo'
  | 'cozinha'
  | 'hidraulica'
  | 'eletrica'
  | 'eletrodomestico'
  | 'quarto'
  | 'marcenaria'
  | 'estrutura_rack'
  | 'estrutura_ac'
  | 'estrutura_toldo'
  | 'diversos';

export interface PurchaseCategoryMeta {
  id: PurchaseCategory;
  label: string;
  color: string;
  order: number;
}

export const PURCHASE_CATEGORIES: PurchaseCategoryMeta[] = [
  { id: 'veiculo', label: 'Veículo', color: '#f59e0b', order: 0 },
  { id: 'cozinha', label: 'Cozinha', color: '#fb923c', order: 1 },
  { id: 'hidraulica', label: 'Hidráulica', color: '#38bdf8', order: 2 },
  { id: 'eletrica', label: 'Elétrica', color: '#facc15', order: 3 },
  { id: 'eletrodomestico', label: 'Eletrodoméstico', color: '#a78bfa', order: 4 },
  { id: 'quarto', label: 'Quarto', color: '#f472b6', order: 5 },
  { id: 'marcenaria', label: 'Marcenaria', color: '#d97706', order: 6 },
  { id: 'estrutura_rack', label: 'Estrutura do Rack', color: '#94a3b8', order: 7 },
  { id: 'estrutura_ac', label: 'Estrutura do Ar Condicionado', color: '#22d3ee', order: 8 },
  { id: 'estrutura_toldo', label: 'Toldo & Estrutura', color: '#818cf8', order: 9 },
  { id: 'diversos', label: 'Diversos', color: '#34d399', order: 10 },
];

export interface PurchaseItem {
  id: string;
  /** ID de origem quando sincronizado automaticamente com o projeto 3D / Configuração */
  sourceId?: string;
  isAutoSynced?: boolean;
  name: string;
  category: PurchaseCategory;
  essential: boolean;
  weightKg?: number;
  purchased: boolean;
  /** Quantidade comprada (para compra parcial, de 0 até quantity) */
  purchasedQty?: number;
  quantity: number;
  unit?: string;
  unitPrice: number;
  notes?: string;
}

export interface PurchasesSavedState {
  items: PurchaseItem[];
  hiddenSourceIds: string[];
  updatedAt: string;
}
