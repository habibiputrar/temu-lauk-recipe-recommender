import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { accountConfigured, type useAccount, type useAccountNotes } from './useAccount';

export function errorMessage(error: unknown) {
  const code = error && typeof error === 'object' && 'code' in error ? error.code : '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found': return 'Periksa kembali email dan kata sandi.';
    case 'auth/email-already-in-use': return 'Email ini sudah terdaftar. Coba masuk atau atur ulang kata sandi.';
    case 'auth/weak-password': return 'Pilih kata sandi yang lebih kuat.';
    case 'auth/network-request-failed': return 'Periksa koneksi internet, lalu coba lagi.';
    case 'auth/too-many-requests': return 'Terlalu banyak percobaan. Coba lagi nanti.';
    default: return 'Permintaan belum berhasil. Coba lagi.';
  }
}

export function AccountPage({ account, sync }: {
  account: ReturnType<typeof useAccount>; sync: ReturnType<typeof useAccountNotes>;
}) {
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const { client, user, ready, failed } = account;

  async function perform(action: () => Promise<unknown>) {
    setBusy(true);
    setError('');
    setFeedback('');
    try { await action(); }
    catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  }

  if (ready && client && !user) return <Navigate to="/masuk" replace />;

  return <section className="wrap interior">
    <h1>{user ? 'Akun saya' : 'Akun Temu Lauk'}</h1>
    <div className="account-panel panel">
      {!ready ? <p role="status">Memeriksa sesi akun…</p>
        : client && user ? <>
          <p className="account-email">{user.email}</p>
          <p role="status">{sync.loaded ? 'Favorit, Isi Dapur, dan Belanja tersimpan di akun.' : 'Menunggu catatan akun dimuat.'}</p>
          <div className="actions">
            {!sync.loaded && <button className="button secondary" onClick={sync.retry}>Muat ulang catatan</button>}
            {sync.hasGuestNotes && <button className="button secondary" disabled={!sync.loaded || busy} onClick={() => void perform(async () => {
              if (await sync.copyGuestNotes()) setFeedback('Catatan perangkat sudah disalin ke akun.');
            })}>Salin catatan dari perangkat</button>}
            <button className="button secondary" disabled={busy} onClick={() => void perform(client.logout)}>Keluar</button>
          </div>
        </> : <p>{failed ? 'Layanan akun belum bisa dimuat. Muat ulang halaman untuk mencoba lagi.' : 'Login belum tersedia. Kamu tetap bisa memakai Temu Lauk sebagai tamu.'}</p>}
      {error && <p role="alert">{error}</p>}
      {feedback && <p role="status">{feedback}</p>}
      {!accountConfigured && <Link to="/" className="button secondary">Kembali ke Cari Resep</Link>}
    </div>
  </section>;
}
