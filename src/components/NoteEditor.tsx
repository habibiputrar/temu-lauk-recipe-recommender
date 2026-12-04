import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';

export function NoteEditor({ label, quantity, update, remove, editableLabel = false }: {
  label: string; quantity?: string; update: (label: string, quantity: string) => void;
  remove: () => void; editableLabel?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  return editing ? <form className="editor" onSubmit={event => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const name = String(fields.get('label') ?? label).trim();
    if (!name) return;
    update(name, String(fields.get('quantity') ?? '').trim());
    setEditing(false);
  }}>
    {editableLabel ? <label>Nama<input name="label" required maxLength={180} defaultValue={label} /></label> : <strong>{label}</strong>}
    <label>Jumlah<input name="quantity" maxLength={180} defaultValue={quantity} /></label>
    <div className="actions"><button className="button primary">Simpan</button>
      <button type="button" className="text-button" onClick={() => setEditing(false)}>Batal</button></div>
  </form> : <>
    <div className="note-label"><strong>{label}</strong>{quantity && <span>{quantity}</span>}</div>
    <button className="icon-button" aria-label={'Edit ' + label} onClick={() => setEditing(true)}><Pencil size={18} /></button>
    <button className="icon-button" aria-label={'Hapus ' + label} onClick={remove}><Trash2 size={18} /></button>
  </>;
}
