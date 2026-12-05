import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { accountConfigured, type useAccount, type useAccountNotes } from './useAccount';

type Mode = 'login' | 'register' | 'reset';

const labels: Record<Mode, string> = {
  login: 'Masuk',
  register: 'Daftar',
  reset: 'Kirim tautan reset',
};

function errorMessage(error: unknown) {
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
  const [mode, setMode] = useState<Mode>('login');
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

  function select(nextMode: Mode) {
    setMode(nextMode);
    setFeedback('');
    setError('');
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !client) return;
    const data = new FormData(event.currentTarget);
    const email = String(data.get('email')).trim();
    const password = String(data.get('password') ?? '');
    void perform(async () => {
      if (mode === 'register') await client.register(email, password);
      else if (mode === 'login') await client.login(email, password);
      else {
        try { await client.resetPassword(email); }
        catch (err) {
          if (!(err && typeof err === 'object' && 'code' in err && err.code === 'auth/user-not-found')) throw err;
        }
        setFeedback('Jika email terdaftar, tautan reset akan dikirim.');
      }
    });
  }

  return <section className="wrap interior">
    <h1>{!client ? 'Akun Temu Lauk' : user ? 'Akun saya' : mode === 'register' ? 'Daftar akun' : mode === 'reset' ? 'Atur ulang kata sandi' : 'Masuk ke Temu Lauk'}</h1>
    <div className="account-panel panel">
      {!ready ? <p role="status">Memeriksa sesi akun…</p>
        : !client ? <p>{failed ? 'Layanan akun belum bisa dimuat. Muat ulang halaman untuk mencoba lagi.' : 'Login belum tersedia. Kamu tetap bisa memakai Temu Lauk sebagai tamu.'}</p>
        : user ? <>
          <p className="account-email">{user.email}</p>
          <p role="status">{sync.loaded ? 'Favorit, Isi Dapur, dan Belanja tersimpan di akun.' : 'Menunggu catatan akun dimuat.'}</p>
          <div className="actions">
            {!sync.loaded && <button className="button secondary" onClick={sync.retry}>Muat ulang catatan</button>}
            {sync.hasGuestNotes && <button className="button secondary" disabled={!sync.loaded || busy} onClick={() => void perform(async () => {
              if (await sync.copyGuestNotes()) setFeedback('Catatan perangkat sudah disalin ke akun.');
            })}>Salin catatan dari perangkat</button>}
            <button className="button secondary" disabled={busy} onClick={() => void perform(client.logout)}>Keluar</button>
          </div>
        </> : <>
          <p>Simpan favorit, Isi Dapur, dan daftar Belanja untuk dibuka di perangkat lain.</p>
          <form className="editor account-form" onSubmit={submit}>
            <label>Email<input type="email" name="email" autoComplete="username" required /></label>
            {mode !== 'reset' && <label>Kata sandi<input key={mode} name="password" type="password" required
              minLength={mode === 'register' ? 6 : undefined} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} /></label>}
            <button className="button primary" disabled={busy} type="submit">{labels[mode]}</button>
          </form>
          <div className="actions account-actions">
            {mode !== 'login' && <button className="text-button" disabled={busy} onClick={() => select('login')}>Masuk</button>}
            {mode === 'login' && <button className="text-button" disabled={busy} onClick={() => select('register')}>Daftar akun</button>}
            {mode === 'login' && <button className="text-button" disabled={busy} onClick={() => select('reset')}>Lupa kata sandi?</button>}
          </div>
        </>}
      {error && <p role="alert">{error}</p>}
      {feedback && <p role="status">{feedback}</p>}
      {!user && accountConfigured && <Link to="/" className="text-button">Lanjut tanpa akun</Link>}
      {!accountConfigured && <Link to="/" className="button secondary">Kembali ke Cari Resep</Link>}
    </div>
  </section>;
}
