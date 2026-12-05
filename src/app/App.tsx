import { useEffect, useLayoutEffect, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { Heart, Moon, PackageOpen, Search, ShoppingBasket, Sun, UserRound } from 'lucide-react';
import { FavoritesPage } from '../features/favorites/FavoritesPage';
import { PantryPage } from '../features/pantry/PantryPage';
import { ChatPanel } from '../features/recipe-chat/ChatPanel';
import { ChatTrigger } from '../features/recipe-chat/ChatTrigger';
import { RecipePage } from '../features/recipes/RecipePage';
import { SearchPage } from '../features/recipes/SearchPage';
import { ShoppingPage } from '../features/shopping-list/ShoppingPage';
import { loadDataset } from '../lib/dataset';
import { AccountPage } from '../features/account/AccountPage';
import { AuthPage, authPages, type AuthPath } from '../features/account/AuthPage';
import { accountConfigured, useAccount, useAccountNotes } from '../features/account/useAccount';
import type { Notes } from '../lib/storage';
import type { Dataset, Recipe, ShoppingItem } from '../types/data';

const navigation = [
  { to: '/', label: 'Cari Resep', mobile: 'Cari', icon: Search },
  { to: '/isi-dapur', label: 'Isi Dapur', mobile: 'Isi Dapur', icon: PackageOpen },
  { to: '/favorit', label: 'Favorit', mobile: 'Favorit', icon: Heart },
  { to: '/belanja', label: 'Belanja', mobile: 'Belanja', icon: ShoppingBasket },
];

function NotFound({ recipe = false }: { recipe?: boolean }) {
  return <section className="wrap interior"><h1>{recipe ? 'Resep tidak ditemukan' : 'Halaman tidak ditemukan'}</h1>
    <Link className="button primary" to="/">Cari resep</Link></section>;
}

export function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try { return localStorage.getItem('temulauk:theme') === 'dark' ? 'dark' : 'light'; }
    catch { return 'light'; }
  });
  const [catalog, setCatalog] = useState<Dataset>();
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [chatOpen, setChatOpen] = useState(false);
  const [notice, setNotice] = useState({ text: '', revision: 0 });
  const [pending, setPending] = useState<ShoppingItem[]>([]);
  const account = useAccount();
  const noteStore = useAccountNotes(account);
  const { notes, change, warning } = noteStore;
  const accountId = account.user?.uid;
  useEffect(() => setPending([]), [accountId]);
  const location = useLocation();
  const path = location.pathname.replace(/\/+$/, '');
  const authPath = Object.hasOwn(authPages, path) ? path as AuthPath : undefined;
  const logo = theme === 'dark' ? '/brand/logo-horizontal-dark.png' : '/brand/logo-horizontal.png';

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#221016' : '#ffffff');
    try { localStorage.setItem('temulauk:theme', theme); } catch { /* Theme still applies in this tab. */ }
  }, [theme]);

  useEffect(() => {
    const controller = new AbortController();
    loadDataset(controller.signal).then(setCatalog).catch(() => {
      if (!controller.signal.aborted) setError(true);
    });
    return () => controller.abort();
  }, [attempt]);

  useLayoutEffect(() => {
    if (location.pathname !== '/') window.scrollTo(0, 0);
  }, [location.pathname]);
  useEffect(() => {
    const page = navigation.find(item => item.to === location.pathname);
    const recipe = catalog?.recipes.find(item => '/resep/' + item.id === location.pathname);
    const title = authPath ? authPages[authPath].title : recipe?.title ?? (location.pathname === '/akun' ? 'Akun' : page?.label);
    document.title = title && location.pathname !== '/' ? title + ' | Temu Lauk' : 'Temu Lauk';
  }, [location.pathname, catalog, authPath]);
  useEffect(() => {
    if (!notice.text) return;
    const timer = setTimeout(() => setNotice(current => ({ ...current, text: '' })), 2800);
    return () => clearTimeout(timer);
  }, [notice]);

  function announce(text: string) {
    setNotice(current => ({ text, revision: current.revision + 1 }));
  }
  function retryCatalog() {
    setError(false);
    setAttempt(current => current + 1);
  }
  function closeChat() {
    setChatOpen(false);
    requestAnimationFrame(() => document.getElementById('tanya-resep-button')?.focus({ preventScroll: true }));
  }
  async function toggle(id: string) {
    if (notesPending) { announce('Tunggu catatan selesai dimuat.'); return; }
    const saved = notes.favorites.some(item => item.recipeId === id);
    const updated = await change(current => ({ ...current, favorites: saved
      ? current.favorites.filter(item => item.recipeId !== id)
      : current.favorites.some(item => item.recipeId === id) ? current.favorites
        : [...current.favorites, { recipeId: id, savedAt: new Date().toISOString() }] }));
    if (updated) announce(saved ? 'Dihapus dari favorit.' : 'Disimpan ke favorit.');
  }
  function addShopping(rows: Recipe['ingredients']) {
    if (notesPending) { announce('Tunggu catatan selesai dimuat.'); return; }
    const names = new Map(catalog?.ingredients.map(item => [item.id, item.name]));
    const added = rows.map(row => ({
      id: crypto.randomUUID(), ingredientId: row.ingredientId, label: names.get(row.ingredientId) ?? row.originalText,
      quantityText: row.quantityText || undefined, checked: false, createdAt: new Date().toISOString(),
    }));
    if (added.some(item => notes.shoppingList.some(old => !old.checked && old.ingredientId === item.ingredientId))) {
      setPending(added);
      return;
    }
    saveShopping(added, true);
  }
  async function saveShopping(items: ShoppingItem[], merge: boolean) {
    const updated = await change(current => {
      const shoppingList = [...current.shoppingList];
      for (const item of items) {
        const index = merge ? shoppingList.findIndex(row => !row.checked && row.ingredientId === item.ingredientId) : -1;
        if (index === -1) shoppingList.push(item);
        else {
          const existing = shoppingList[index];
          const quantityText = [...new Set([existing.quantityText, item.quantityText].filter(Boolean))].join(' · ');
          if (quantityText.length > 180) shoppingList.push(item);
          else shoppingList[index] = { ...existing, quantityText: quantityText || undefined };
        }
      }
      return { ...current, shoppingList };
    });
    if (!updated) return;
    setPending([]);
    announce('Bahan ditambahkan ke belanja.');
  }

  const notesPending = !account.ready || (Boolean(accountId) && !noteStore.loaded);
  const notesFallback = <section className="wrap interior">
    <p role="status">Memuat catatan…</p>
    {accountId && <button className="button secondary" onClick={noteStore.retry}>Muat ulang catatan</button>}
  </section>;

  const fallback = <section className="wrap interior">
    {error ? <div className="empty" role="alert"><p>Resep belum bisa dimuat. Coba lagi.</p>
      <button className="button primary" onClick={retryCatalog}>Coba lagi</button></div>
      : <div role="status"><p>Memuat resep…</p><div className="skeleton" aria-hidden="true" /></div>}
    {location.pathname === '/' && <ChatTrigger open={chatOpen} onClick={() => setChatOpen(true)} />}
  </section>;
  function links(mobile: boolean) {
    return navigation.map(({ to, label, mobile: short, icon: Icon }) => <NavLink key={to} to={to} end
      className={({ isActive }) => isActive || (to === '/' && location.pathname.startsWith('/resep/')) ? 'active' : ''}>
      {(mobile || to === '/belanja') && <Icon size={20} aria-hidden="true" />}{mobile ? short : label}
    </NavLink>);
  }

  if (authPath) return <main id="konten">
    <AuthPage key={authPath} path={authPath} account={account} logo={logo} />
  </main>;

  return <>
    <a href="#konten" className="skip">Lewati ke konten</a>
    <header className="header"><div className="wrap header-inner">
      <Link to="/" className="logo"><img src={logo} width="518" height="153" alt="Temu Lauk" /></Link>
      <nav className="desktop-nav" aria-label="Navigasi utama">{links(false)}</nav>
      <NavLink to={accountConfigured && !account.user ? "/masuk" : "/akun"} className="account-link">
        <UserRound size={20} aria-hidden="true" />{accountConfigured && !account.user ? 'Masuk' : 'Akun'}
      </NavLink>
      <button type="button" className="icon-button theme-toggle" aria-label={theme === 'dark' ? 'Aktifkan tema terang' : 'Aktifkan tema gelap'}
        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
        {theme === 'dark' ? <Sun size={20} aria-hidden="true" /> : <Moon size={20} aria-hidden="true" />}
      </button>
    </div></header>
    <main id="konten" tabIndex={-1}>
      {warning && <div className="wrap notice" role="alert">{warning}</div>}
      {!!pending.length && <div className="wrap notice" role="region" aria-label="Bahan belanja yang sama">
        <p>Beberapa bahan sudah ada di daftar. Gabungkan catatan jumlah atau simpan sebagai baris terpisah.</p>
        <div className="actions">
          <button className="button primary" onClick={() => saveShopping(pending, true)}>Gabungkan</button>
          <button className="button secondary" onClick={() => saveShopping(pending, false)}>Simpan terpisah</button>
          <button className="text-button" onClick={() => setPending([])}>Batal</button>
        </div>
      </div>}
      <Routes>
        <Route path="/akun" element={<AccountPage account={account} sync={noteStore} />} />
        <Route path="/" element={catalog ? <SearchPage data={catalog} favorites={notes.favorites} pantry={notes.pantry} toggle={toggle}
          chatOpen={chatOpen} onOpenChat={() => setChatOpen(true)} /> : fallback} />
        <Route path="/resep/:id" element={catalog ? <RecipeRoute catalog={catalog} notes={notes} toggle={toggle} addShopping={addShopping} /> : fallback} />
        <Route path="/favorit" element={notesPending ? notesFallback : catalog ? <FavoritesPage recipes={catalog.recipes} favorites={notes.favorites} toggle={toggle} /> : fallback} />
        <Route path="/isi-dapur" element={notesPending ? notesFallback : catalog ? <PantryPage key={accountId ?? "guest"} ingredients={catalog.ingredients} notes={notes}
          replaceNotes={value => change(() => value, true)}
          change={update => change(current => ({ ...current, pantry: update(current.pantry) }))} /> : fallback} />
        <Route path="/belanja" element={notesPending ? notesFallback : <ShoppingPage key={accountId ?? "guest"} items={notes.shoppingList}
          change={update => change(current => ({ ...current, shoppingList: update(current.shoppingList) }))} />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </main>
    <footer className="footer">
      <div className="wrap footer-inner">
        <div className="footer-top">
          <div className="footer-brand">
            <img className="footer-logo" src="/brand/logo-horizontal-dark.png" width="518" height="153" alt="Temu Lauk" />
            <p>Cari resep dari bahan yang ada.</p>
          </div>
          <nav className="footer-nav" aria-label="Navigasi footer">
            {navigation.map(({ to, label }) => <Link key={to} to={to}>{label}</Link>)}
          </nav>
        </div>
        <p className="footer-copyright">© {new Date().getFullYear()} Temu Lauk. All Rights Reserved.</p>
      </div>
    </footer>
    <nav className="mobile-nav" aria-label="Navigasi utama">{links(true)}</nav>
    <ChatPanel open={chatOpen && location.pathname === '/'} onClose={closeChat}
      dataset={catalog} failed={error} retry={retryCatalog} pantry={notes.pantry} favorites={notes.favorites} toggleFavorite={toggle} />
    <div className="toast" role="status" aria-live="polite">{notice.text && <span key={notice.revision}>{notice.text}</span>}</div>
  </>;
}

function RecipeRoute({ catalog, notes, toggle, addShopping }: {
  catalog: Dataset; notes: Notes; toggle: (id: string) => void;
  addShopping: (items: Recipe['ingredients']) => void;
}) {
  const { id } = useParams();
  const recipe = catalog.recipes.find(item => item.id === id);
  return recipe ? <RecipePage key={recipe.id} catalog={catalog} recipe={recipe} pantry={notes.pantry}
    saved={notes.favorites.some(item => item.recipeId === recipe.id)} toggle={toggle} addShopping={addShopping} /> : <NotFound recipe />;
}
