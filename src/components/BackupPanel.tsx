import { useState } from 'react';
import { backupLimit, parseBackup, serialize, type Notes } from '../lib/storage';

export function BackupPanel({ notes, replace }: { notes: Notes; replace: (notes: Notes) => Promise<boolean> }) {
  const [candidate, setCandidate] = useState<Notes>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  function download() {
    const url = URL.createObjectURL(new Blob([serialize(notes)], { type: 'application/json' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'temu-lauk-cadangan.json';
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <details className="backup">
    <summary>Cadangan data</summary>
    <p>Pindahkan catatan ke browser lain lewat file JSON. File impor maksimal 1 MiB.</p>
    <div className="actions">
      <button className="button secondary" onClick={download}>Ekspor JSON</button>
      <label className="file-picker">Impor cadangan<input type="file" accept=".json,application/json"
        onChange={async event => {
          const input = event.currentTarget;
          const file = input.files?.[0];
          input.value = '';
          setCandidate(undefined);
          setMessage('');
          if (!file) return;
          if (file.size > backupLimit) { setMessage('Ukuran file melebihi 1 MiB.'); return; }
          try {
            setCandidate(parseBackup(await file.text()));
          } catch {
            setMessage('Cadangan tidak valid atau versinya tidak didukung.');
          }
        }} /></label>
    </div>
    {candidate && <div className="notice">
      <p>Ganti catatan dengan {candidate.favorites.length} favorit, {candidate.pantry.length} bahan dapur, dan {candidate.shoppingList.length} item belanja?</p>
      <button className="button primary" disabled={busy} onClick={async () => {
        setBusy(true);
        try {
          if (await replace(candidate)) {
            setCandidate(undefined);
            setMessage('Cadangan dimuat.');
          } else setMessage('Cadangan belum tersimpan. Coba lagi.');
        } finally { setBusy(false); }
      }}>Ganti catatan</button>
      <button className="text-button" onClick={() => setCandidate(undefined)}>Batalkan impor</button>
    </div>}
    {message && <p role="status">{message}</p>}
  </details>;
}
