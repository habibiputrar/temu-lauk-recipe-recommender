import { useLayoutEffect, useRef, type FormEvent } from 'react';
import { useNavigationType, useSearchParams } from 'react-router-dom';
import { Check, CookingPot, Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import { IngredientPicker } from '../../components/IngredientPicker';
import { RecipeCard } from '../../components/RecipeCard';
import { ChatTrigger } from '../recipe-chat/ChatTrigger';
import { expandIngredients, normalizeSearch, recommend, type Order } from '../recommendations/rank';
import type { Dataset, Favorite, PantryItem } from '../../types/data';

const categories = ['Semua resep', 'Masakan utama', 'Pembuka', 'Kue dan camilan', 'Minuman'];
const suggestedIngredients = ['ayam', 'telur', 'tahu', 'tempe', 'wortel'];

export function SearchPage({ data, favorites, pantry, toggle, chatOpen, onOpenChat }: {
  data: Dataset; favorites: Favorite[]; pantry: PantryItem[]; toggle: (id: string) => void;
  chatOpen: boolean; onOpenChat: () => void;
}) {
  const [params, setParams] = useSearchParams();
  const navType = useNavigationType();
  const names = new Map(data.ingredients.map(item => [item.id, item.name]));
  const selected = [...new Set(params.getAll('bahan'))].filter(id => names.has(id));
  const excluded = [...new Set(params.getAll('hindari'))].filter(id => names.has(id));
  const queried = params.get('cari') === '1' && !!selected.length;
  const recipeName = (params.get('nama') ?? '').slice(0, 100);
  const titleWords = normalizeSearch(recipeName).split(' ').filter(Boolean);
  const budget = queried ? params.get('batas') : null;
  const maxMissing = budget === '0' || budget === '3' || budget === '5' ? Number(budget) : undefined;
  const order: Order = params.get('urut') === 'tambahan' ? 'missing' : 'relevance';
  const limit = Math.max(9, Math.min(data.recipes.length, Number(params.get('jumlah')) || 9));
  const result = useRef<HTMLHeadingElement>(null);
  const filterDialog = useRef<HTMLDialogElement>(null);
  const pageKey = params.toString();
  useLayoutEffect(() => {
    if (navType === 'POP') {
      try { window.scrollTo(0, Number(sessionStorage.getItem('temulauk:scroll:' + pageKey)) || 0); } catch { /* optional */ }
    }
    const remember = () => {
      try { sessionStorage.setItem('temulauk:scroll:' + pageKey, String(window.scrollY)); } catch { /* optional */ }
    };
    window.addEventListener('scroll', remember, { passive: true });
    return () => window.removeEventListener('scroll', remember);
  }, [navType, pageKey]);

  function update(key: string, values: string[], search?: boolean) {
    const next = new URLSearchParams(params);
    next.delete(key);
    values.forEach(value => next.append(key, value));
    if (key !== 'jumlah') next.delete('jumlah');
    if (search !== undefined) {
      if (search) next.set('cari', '1');
      else {
        next.delete('cari');
        next.delete('batas');
      }
    }
    setParams(next, { replace: true, preventScrollReset: true });
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!selected.length) return;
    update('bahan', selected, true);
    requestAnimationFrame(() => {
      result.current?.focus({ preventScroll: true });
      result.current?.scrollIntoView({ block: 'start' });
    });
  }

  const pantryIds = pantry.map(item => item.ingredientId).filter(id => names.has(id));
  const matches = queried ? recommend(data, selected, excluded, order) : [];
  const avoidedIngredients = expandIngredients(data, excluded);
  const stapleOnly = selected.every(id => data.index.staples.includes(id));
  const all = queried ? matches.map(match => ({ recipe: match.recipe, match })) :
    data.recipes.filter(recipe => !recipe.ingredients.some(row => avoidedIngredients.has(row.ingredientId)))
      .map(recipe => ({ recipe, match: undefined }));
  const category = categories.find(label => label === params.get('kategori')) ?? categories[0];
  const filtered = all.filter(({ recipe, match }) =>
    (category === categories[0] || recipe.category === category) &&
    (!titleWords.length || titleWords.every(word => normalizeSearch(recipe.title).includes(word))) &&
    (maxMissing === undefined || (match && match.missing.length <= maxMissing)));
  const shown = filtered.slice(0, limit);
  const count = filtered.length;
  const activeFilters = excluded.length + Number(maxMissing !== undefined);
  const ingredientSuggestions = suggestedIngredients.flatMap(name => {
    const ingredient = data.ingredients.find(item => item.name === name);
    return ingredient ? [ingredient] : [];
  });

  return <>
    <section className="hero">
      <div className="hero-inner">
        <div className="hero-visual"><img src="/brand/hero.jpg" width="760" height="760" alt="" /></div>
        <div className="hero-copy">
          <h1>Ada bahan apa hari ini?</h1>
          <p>Masukkan bahan yang tersedia di dapurmu.</p>
          <form className="hero-form" onSubmit={submit}>
            <div className="search-panel">
              <div className="search-row">
                <IngredientPicker ingredients={data.ingredients} omit={selected} label="Bahan yang tersedia"
                  onPick={id => update('bahan', [...selected, id], queried)} />
                <button className="button primary" disabled={!selected.length}><Search size={18} />Cari resep</button>
              </div>
              {!!selected.length && <div className="chips selected-ingredients">
                {selected.map(id => <button type="button" key={id} className="chip" aria-label={'Hapus ' + names.get(id)}
                  onClick={() => update('bahan', selected.filter(item => item !== id), queried && selected.length > 1)}>
                  {names.get(id)}<X size={15} /></button>)}
                <button type="button" className="text-button" onClick={() => update('bahan', [], false)}>Hapus semua</button>
              </div>}
            </div>
            {!!ingredientSuggestions.length && <div className="quick-ingredients" role="group" aria-label="Pilihan bahan cepat">
              <span>Saran bahan</span>
              {ingredientSuggestions.map(item => {
                const picked = selected.includes(item.id);
                const Icon = picked ? Check : Plus;
                const next = picked ? selected.filter(id => id !== item.id) : [...selected, item.id];
                return <button className="quick-ingredient" type="button" key={item.id}
                  aria-label={'Pilih cepat ' + item.name} aria-pressed={picked}
                  onClick={() => update('bahan', next, queried && !!next.length)}>
                  <Icon size={14} aria-hidden="true" />{item.name}
                </button>;
              })}
            </div>}
            {!!pantryIds.length && <button type="button" className="text-button" onClick={() =>
              update('bahan', [...new Set([...selected, ...pantryIds])], queried)}>Pakai bahan dari Isi Dapur</button>}
          </form>
          <ChatTrigger open={chatOpen} onClick={onOpenChat} />
        </div>
      </div>
    </section>
    <section className="wrap results" aria-labelledby="hasil">
      <div className="results-heading">
        <h2 id="hasil" tabIndex={-1} ref={result}>{queried ? 'Resep yang cocok' : 'Pilihan resep'}</h2>
        <p role="status">{count} resep{queried ? ' · ' + selected.map(id => names.get(id)).join(', ') : ''}</p>
      </div>
      <div className="recipe-categories" role="group" aria-label="Kategori resep">
        {categories.map((label, index) => <button type="button" className="recipe-category" key={label}
          aria-pressed={category === label} onClick={() => update('kategori', index ? [label] : [])}>
          {label}
        </button>)}
      </div>
      <div className="catalog-controls">
        <div className="picker catalog-search">
          <Search size={18} aria-hidden="true" />
          <label className="sr-only" htmlFor="nama-resep">Cari nama resep</label>
          <input id="nama-resep" type="text" value={recipeName} placeholder="Cari nama resep" maxLength={100}
            onChange={event => update('nama', event.target.value ? [event.target.value] : [])} />
          {recipeName && <button type="button" className="icon-button" aria-label="Hapus nama resep" onClick={() =>
            update('nama', [])}><X size={17} aria-hidden="true" /></button>}
        </div>
        {queried && <div className="sort catalog-sort"><label className="sr-only" htmlFor="urut-resep">Urutkan</label>
          <select id="urut-resep" value={order} onChange={event => update('urut', event.target.value === 'missing' ? ['tambahan'] : [])}>
            <option value="relevance">Paling cocok</option>
            <option value="missing">Tambahan bahan paling sedikit</option>
          </select>
        </div>}
        <button type="button" className="button secondary filter-trigger" aria-haspopup="dialog"
          onClick={() => filterDialog.current?.showModal()}>
          <SlidersHorizontal size={17} aria-hidden="true" />Filter{activeFilters > 0 && <span>{activeFilters}</span>}
        </button>
      </div>
      <dialog className="filter-dialog" ref={filterDialog} aria-labelledby="filter-title">
        <div className="filter-heading">
          <h2 id="filter-title">Filter resep</h2>
          <button type="button" className="icon-button" aria-label="Tutup filter" onClick={() => filterDialog.current?.close()}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        {queried &&
          <div className="sort"><label htmlFor="batas-bahan">Bahan tambahan</label>
            <select id="batas-bahan" value={maxMissing ?? ''} onChange={event => update('batas', event.target.value ? [event.target.value] : [])}>
              <option value="">Bebas</option>
              <option value="0">Semua bahan tersedia</option>
              <option value="3">Maksimal 3 bahan</option>
              <option value="5">Maksimal 5 bahan</option>
            </select>
          </div>}
        <section className="avoid-filter" aria-labelledby="avoid-title">
          <h3 id="avoid-title">Bahan yang dihindari</h3>
          <IngredientPicker ingredients={data.ingredients} omit={excluded} label="Bahan yang dihindari"
            onPick={id => update('hindari', [...excluded, id])} />
          {!!excluded.length && <div className="chips">{excluded.map(id => <button className="chip" key={id}
            aria-label={'Hapus filter ' + names.get(id)} onClick={() => update('hindari', excluded.filter(item => item !== id))}>
            {names.get(id)}<X size={15} /></button>)}</div>}
          <p>Filter mengikuti nama bahan dalam data dan tidak menjamin resep bebas alergen.</p>
        </section>
        <button type="button" className="button primary" onClick={() => filterDialog.current?.close()}>Lihat {count} resep</button>
      </dialog>
      {shown.length ? <div className="recipe-grid">{shown.map(({ recipe, match }) => <RecipeCard key={recipe.id} recipe={recipe}
        match={match} names={names} saved={favorites.some(item => item.recipeId === recipe.id)} toggle={toggle} />)}</div>
        : <div className="empty"><CookingPot size={34} /><p>{queried && stapleOnly
          ? 'Tambahkan bahan utama seperti telur, tempe, atau sayuran.'
          : titleWords.length ? 'Tidak ada resep dengan nama itu pada hasil ini.'
          : maxMissing !== undefined ? 'Belum ada resep yang memenuhi batas bahan tambahan.'
          : category === categories[0] ? 'Belum ada resep yang cocok. Coba ubah pilihan bahan.' : 'Tidak ada resep di kategori ini dengan filter yang dipilih.'}</p>
          <div className="actions">
            {titleWords.length > 0 && <button type="button" className="button secondary" onClick={() => update('nama', [])}>Hapus pencarian nama</button>}
            {maxMissing !== undefined && <button type="button" className="button secondary" onClick={() => update('batas', [])}>Tampilkan semua jumlah bahan</button>}
            {category !== categories[0] && <button type="button" className="button secondary" onClick={() =>
              update('kategori', [])}>Lihat semua kategori</button>}
          </div></div>}
      {limit < count && <div className="load-more"><button className="button secondary" onClick={() =>
        update('jumlah', [String(limit + 9)])}>Muat lagi</button></div>}
    </section>
  </>;
}
