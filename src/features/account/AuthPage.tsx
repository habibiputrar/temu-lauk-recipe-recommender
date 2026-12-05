import { useState, type FormEvent } from 'react';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import { errorMessage } from './AccountPage';
import type { useAccount } from './useAccount';
import './auth.css';

export const authPages = {
  '/masuk': { title: 'Masuk', description: 'Buka favorit, Isi Dapur, dan daftar belanjamu.', submit: 'Masuk' },
  '/daftar': { title: 'Daftar akun', description: 'Simpan catatan dapur dan resep pilihanmu di Temu Lauk.', submit: 'Buat akun' },
  '/lupa-kata-sandi': { title: 'Atur ulang kata sandi', description: 'Masukkan email akunmu untuk menerima tautan reset.', submit: 'Kirim tautan reset' },
} as const;

export type AuthPath = keyof typeof authPages;

export function AuthPage({ account, path, logo }: {
  account: ReturnType<typeof useAccount>; path: AuthPath; logo: string;
}) {
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const { client, user, ready, failed } = account;
  const page = authPages[path];
  const register = path === '/daftar';
  const reset = path === '/lupa-kata-sandi';

  if (user) return <Navigate to="/akun" replace />;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !client) return;
    const data = new FormData(event.currentTarget);
    const email = String(data.get('email')).trim();
    const password = String(data.get('password') ?? '');
    setBusy(true);
    setError('');
    setFeedback('');
    try {
      if (register) await client.register(email, password);
      else if (!reset) await client.login(email, password);
      else {
        try { await client.resetPassword(email); }
        catch (err) {
          if (!(err && typeof err === 'object' && 'code' in err && err.code === 'auth/user-not-found')) throw err;
        }
        setFeedback('Jika email terdaftar, tautan reset akan dikirim.');
      }
    } catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  }

  return <div className="auth-layout">
    <aside className="auth-brand" aria-label="Temu Lauk">
      <Link to="/" aria-label="Beranda Temu Lauk"><img className="auth-logo" src="/brand/logo-horizontal-dark.png" width="518" height="153" alt="" /></Link>
      <img className="auth-food" src="/brand/hero.jpg" width="760" height="760" alt="" />
    </aside>
    <div className="auth-content">
      <div className="auth-top">
        <Link className="auth-mobile-brand" to="/" aria-label="Beranda Temu Lauk"><img className="auth-logo" src={logo} width="518" height="153" alt="" /></Link>
        <Link className="auth-back" to={reset ? '/masuk' : '/'}><ArrowLeft size={17} aria-hidden="true" />{reset ? 'Kembali ke Masuk' : 'Cari resep'}</Link>
      </div>
      <section className="auth-panel" aria-labelledby="auth-heading">
        <h1 id="auth-heading">{page.title}</h1>
        <p className="auth-description">{page.description}</p>
        {!ready ? <p className="auth-feedback" role="status">Memeriksa sesi akun…</p>
          : !client ? <p className="auth-feedback" role="status">{failed ? 'Layanan akun belum bisa dimuat. Muat ulang halaman untuk mencoba lagi.' : 'Login belum tersedia. Kamu tetap bisa memakai Temu Lauk sebagai tamu.'}</p>
          : <>
            <form className="auth-form" onSubmit={submit} aria-busy={busy}>
              <label className="auth-field">Email<input type="email" name="email" autoComplete="username" placeholder="nama@contoh.com" required /></label>
              {!reset && <div className="auth-field">
                <label htmlFor="auth-password">Kata sandi</label>
                <div className="auth-password">
                  <input id="auth-password" type={showPassword ? 'text' : 'password'} name="password" required
                    minLength={register ? 6 : undefined} aria-describedby={register ? 'auth-password-hint' : undefined}
                    autoComplete={register ? 'new-password' : 'current-password'} />
                  <button className="auth-password-toggle" type="button"
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    onClick={() => setShowPassword(current => !current)}>
                    {showPassword ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
                  </button>
                </div>
                {register && <small id="auth-password-hint">Minimal 6 karakter.</small>}
                {!register && <Link className="auth-recovery" to="/lupa-kata-sandi">Lupa kata sandi?</Link>}
              </div>}
              {error && <p className="auth-feedback" role="alert">{error}</p>}
              {feedback && <p className="auth-feedback" role="status">{feedback}</p>}
              <button className="button primary auth-submit" disabled={busy} type="submit">{busy ? 'Memproses…' : page.submit}</button>
            </form>
            {!reset && <p className="auth-switch">
              {register ? 'Sudah punya akun? ' : 'Belum punya akun? '}
              <Link to={register ? '/masuk' : '/daftar'}>{register ? 'Masuk' : 'Daftar akun'}</Link>
            </p>}
          </>}
      </section>
    </div>
  </div>;
}
