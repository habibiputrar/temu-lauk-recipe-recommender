import { useState } from 'react';
import { ShoppingBasket } from 'lucide-react';
import { NoteEditor } from '../../components/NoteEditor';
import type { ShoppingItem } from '../../types/data';

export function ShoppingPage({ items, change }: {
  items: ShoppingItem[]; change: (update: (items: ShoppingItem[]) => ShoppingItem[]) => void;
}) {
  const [undo, setUndo] = useState<ShoppingItem[]>([]);
  return <section className="wrap interior">
    <h1>Daftar belanja</h1>
    <div className="panel narrow">
      <form className="editor shopping-form" onSubmit={event => {
        event.preventDefault();
        const form = event.currentTarget;
        const fields = new FormData(form);
        const label = String(fields.get('label') ?? '').trim();
        const quantityText = String(fields.get('quantity') ?? '').trim() || undefined;
        if (!label) return;
        change(rows => [...rows, { id: crypto.randomUUID(), label, quantityText, checked: false, createdAt: new Date().toISOString() }]);
        form.reset();
      }}>
        <label>Nama bahan<input name="label" maxLength={180} required /></label>
        <label>Jumlah (opsional)<input name="quantity" maxLength={180} /></label>
        <button className="button primary">Tambahkan</button>
      </form>
      {!items.length && <div className="empty"><ShoppingBasket size={32} /><p>Daftar belanjamu masih kosong.</p></div>}
      {[false, true].map(checked => {
        const group = items.filter(item => item.checked === checked);
        if (!group.length) return null;
        return <section key={String(checked)}>
          <div className="section-heading"><h2>{checked ? 'Sudah dibeli' : 'Belum dibeli'}</h2>
            {checked && <button className="text-button" onClick={() => {
              setUndo(group);
              change(rows => rows.filter(row => !row.checked));
            }}>Hapus yang selesai</button>}</div>
          <ul className={'notes' + (checked ? ' checked' : '')}>{group.map(item => <li key={item.id}>
            <input type="checkbox" aria-label={item.label + ' sudah dibeli'} checked={item.checked}
              onChange={event => {
                const nextChecked = event.currentTarget.checked;
                change(rows => rows.map(row => row.id === item.id ? { ...row, checked: nextChecked } : row));
              }} />
            <NoteEditor label={item.label} quantity={item.quantityText} editableLabel={!item.ingredientId}
              update={(label, quantity) => change(rows => rows.map(row => row.id === item.id ?
                { ...row, label, quantityText: quantity || undefined } : row))}
              remove={() => change(rows => rows.filter(row => row.id !== item.id))} />
          </li>)}</ul>
        </section>;
      })}
      {!!undo.length && <div className="notice" role="status">Item selesai dihapus.
        <button className="text-button" onClick={() => {
          change(rows => [...rows, ...undo.filter(item => !rows.some(row => row.id === item.id))]);
          setUndo([]);
        }}>Urungkan</button></div>}
    </div>
  </section>;
}
