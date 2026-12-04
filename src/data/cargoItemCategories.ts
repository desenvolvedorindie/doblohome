import { CargoItemCategory } from '../types';
import { dbGet, dbSet } from './db';

export const DEFAULT_CARGO_ITEM_CATEGORIES: CargoItemCategory[] = [
  { id: 'cat-camping', name: 'Camping', icon: '⛺', isDefault: true },
  { id: 'cat-ferramentas', name: 'Ferramentas', icon: '🧰', isDefault: true },
  { id: 'cat-cozinha', name: 'Cozinha', icon: '🍳', isDefault: true },
  { id: 'cat-vestuario', name: 'Vestuário', icon: '🎒', isDefault: true },
  { id: 'cat-recuperacao', name: 'Recuperação', icon: '🪢', isDefault: true },
  { id: 'cat-esporte', name: 'Esporte', icon: '⚽', isDefault: true },
  { id: 'cat-combustivel', name: 'Combustível', icon: '⛽', isDefault: true },
  { id: 'cat-moto-bike', name: 'Moto / Bike', icon: '🛵', isDefault: true },
  { id: 'cat-bagagem', name: 'Bagagem', icon: '🧳', isDefault: true },
];

const STORAGE_KEY = 'doblo_cargo_item_categories';

let memoryCategories: CargoItemCategory[] = [...DEFAULT_CARGO_ITEM_CATEGORIES];

/**
 * Reconcilia categorias salvas garantindo que:
 * 1) Todas as categorias padrão existam com isDefault: true (protegidas contra exclusão)
 * 2) A categoria genérica legada "Outros" seja removida
 * 3) Categorias personalizadas cadastradas pelo usuário sejam preservadas sem duplicatas
 */
export function reconcileCargoItemCategories(saved?: CargoItemCategory[] | null): CargoItemCategory[] {
  const defaultByLower = new Map(
    DEFAULT_CARGO_ITEM_CATEGORIES.map((c) => [c.name.trim().toLowerCase(), c])
  );

  const result: CargoItemCategory[] = DEFAULT_CARGO_ITEM_CATEGORIES.map((c) => ({ ...c }));
  const seen = new Set<string>(result.map((c) => c.name.trim().toLowerCase()));

  if (Array.isArray(saved)) {
    saved.forEach((cat) => {
      if (!cat || typeof cat.name !== 'string') return;
      const trimmed = cat.name.trim();
      const lower = trimmed.toLowerCase();
      if (!trimmed || lower === 'outros') return;
      if (defaultByLower.has(lower) || seen.has(lower)) return;
      seen.add(lower);
      result.push({
        id: cat.id || `cat_custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: trimmed,
        icon: cat.icon || '🏷️',
        isDefault: false,
      });
    });
  }

  return result;
}

export function loadCargoItemCategories(): CargoItemCategory[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        memoryCategories = reconcileCargoItemCategories(parsed);
        return memoryCategories;
      }
    }
  } catch {}

  dbGet<CargoItemCategory[]>(STORAGE_KEY)
    .then((fromDb) => {
      if (Array.isArray(fromDb) && fromDb.length > 0) {
        memoryCategories = reconcileCargoItemCategories(fromDb);
      }
    })
    .catch(() => {});

  return memoryCategories;
}

export function saveCargoItemCategories(categories: CargoItemCategory[]): CargoItemCategory[] {
  const reconciled = reconcileCargoItemCategories(categories);
  memoryCategories = reconciled;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reconciled));
  } catch {}
  dbSet(STORAGE_KEY, reconciled).catch(() => {});
  return reconciled;
}
