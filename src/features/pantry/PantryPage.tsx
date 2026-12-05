import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PackageOpen } from 'lucide-react';
import { BackupPanel } from '../../components/BackupPanel';
import { IngredientPicker } from '../../components/IngredientPicker';
import { NoteEditor } from '../../components/NoteEditor';
import type { Notes } from '../../lib/storage';
import type { Ingredient, PantryItem } from '../../types/data';

export function PantryPage({ ingredients, notes, replaceNotes, change }: {
  ingredients: Ingredient[];
  notes: Notes;
  replaceNotes: (notes: Notes) => Promise<boolean>;
  change: (update: (items: PantryItem[]) => PantryItem[]) => void;
}) {
  const items = notes.pantry;
  const [draft, setDraft] = useState('');
  const names = new Map(ingredients.map(item => [item.id, item.name]));
  const params = new URLSearchParams();
  items.filter(item => names.has(item.ingredientId)).forEach(item => params.append('bahan', item.ingredientId));
  if (params.has('bahan')) params.set('cari', '1');
  return <section className="wrap interior">
    <div className="section-heading"><h1>Isi dapur</h1>
      {params.has('bahan') && <Link className="button primary" to={'/?' + params}>Cari resep dari isi dapur</Link>}
    </div>
    <div className="panel narrow">
      {draft ? <form className="editor" onSubmit={event => {
        event.preventDefault();
        const quantityText = String(new FormData(event.currentTarget).get('quantity') ?? '').trim() || undefined;
        change(rows => rows.some(item => item.ingredientId === draft) ? rows :
          [...rows, { ingredientId: draft, quantityText, updatedAt: new Date().toISOString() }]);
        setDraft('');
      }}>
        <strong>{names.get(draft)}</strong><label>Jumlah (opsional)<input name="quantity" maxLength={180} /></label>
        <div className="actions"><button className="button primary">Tambahkan</button>
          <button type="button" className="text-button" onClick={() => setDraft('')}>Batal</button></div>
      </form> : <IngredientPicker ingredients={ingredients} omit={items.map(item => item.ingredientId)}
        label="Tambah bahan ke isi dapur" onPick={setDraft} />}
      {items.length ? <ul className="notes">{items.map(item => <li key={item.ingredientId}>
        <NoteEditor label={names.get(item.ingredientId) ?? 'Bahan tidak lagi tersedia di katalog'} quantity={item.quantityText}
          update={(_, quantity) => change(rows => rows.map(row => row.ingredientId === item.ingredientId
            ? { ...row, quantityText: quantity || undefined, updatedAt: new Date().toISOString() } : row))}
          remove={() => change(rows => rows.filter(row => row.ingredientId !== item.ingredientId))} />
      </li>)}</ul> : <div className="empty"><PackageOpen size={32} /><p>Belum ada bahan yang dicatat.</p></div>}
      <BackupPanel notes={notes} replace={replaceNotes} />
    </div>
  </section>;
}
