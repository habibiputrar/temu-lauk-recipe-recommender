import { useEffect, useState } from 'react';
import type { Favorite, PantryItem, ShoppingItem } from '../types/data';

export type Notes = { favorites: Favorite[]; pantry: PantryItem[]; shoppingList: ShoppingItem[] };
type Backup = Notes & { schemaVersion: 1; exportedAt: string };
const empty: Notes = { favorites: [], pantry: [], shoppingList: [] };
export const storageKey = 'temulauk:notes:v1';
export const backupLimit = 1024 * 1024;

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function text(value: unknown, limit = 180): value is string {
  return typeof value === 'string' && !!value.trim() && value.length <= limit;
}
function optionalText(value: unknown) {
  return value === undefined || text(value);
}
function date(value: unknown) {
  return typeof value === 'string' && value.length <= 30 && Number.isFinite(Date.parse(value));
}
function fields(row: Record<string, unknown>, names: string[]) {
  return Object.keys(row).every(key => names.includes(key));
}
function rows(value: unknown, id: string, validate: (row: Record<string, unknown>) => boolean) {
  return Array.isArray(value) && value.length <= 1000 &&
    value.every(row => record(row) && text(row[id], 120) && validate(row)) &&
    new Set(value.map(row => row[id])).size === value.length;
}

export function parseBackup(raw: string): Backup {
  const value: unknown = JSON.parse(raw);
  if (!record(value) || !fields(value, ['schemaVersion', 'exportedAt', 'favorites', 'pantry', 'shoppingList']) ||
      value.schemaVersion !== 1 || !date(value.exportedAt) ||
      !rows(value.favorites, 'recipeId', row => fields(row, ['recipeId', 'savedAt']) && date(row.savedAt)) ||
      !rows(value.pantry, 'ingredientId', row => fields(row, ['ingredientId', 'quantityText', 'updatedAt']) &&
        optionalText(row.quantityText) && date(row.updatedAt)) ||
      !rows(value.shoppingList, 'id', row => fields(row, ['id', 'ingredientId', 'label', 'quantityText', 'checked', 'createdAt']) &&
        optionalText(row.ingredientId) && text(row.label) && optionalText(row.quantityText) &&
        typeof row.checked === 'boolean' && date(row.createdAt))) {
    throw new Error('Struktur atau versi cadangan tidak sesuai.');
  }
  return value as Backup;
}

export function serialize(notes: Notes) {
  const { favorites, pantry, shoppingList } = notes;
  return JSON.stringify({ schemaVersion: 1, exportedAt: new Date().toISOString(), favorites, pantry, shoppingList });
}

function readNotes() {
  try {
    const raw = localStorage.getItem(storageKey);
    return { notes: raw ? parseBackup(raw) : empty, blocked: false, warning: '' };
  } catch {
    return {
      notes: empty, blocked: true,
      warning: 'Catatan lama tidak bisa dibaca. Perubahan hanya tersedia selama halaman ini terbuka.',
    };
  }
}

export function useNotes() {
  const [state, setState] = useState(readNotes);
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === storageKey || event.key === null) setState(readNotes());
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  function change(update: (notes: Notes) => Notes, replace = false) {
    const current = state.blocked || state.warning ? state : readNotes();
    const notes = update(current.notes);
    if (current.blocked && !replace) {
      setState({ ...current, notes });
      return;
    }
    try {
      const raw = serialize(notes);
      parseBackup(raw);
      localStorage.setItem(storageKey, raw);
      setState({ notes, blocked: false, warning: '' });
    } catch {
      setState({
        notes, blocked: current.blocked,
        warning: 'Perubahan belum bisa disimpan di browser. Ekspor cadangan sebelum menutup halaman ini.',
      });
    }
  }

  return { ...state, change };
}

export { empty as emptyNotes };
