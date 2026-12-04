import { useLayoutEffect, useRef, type FormEvent } from 'react';
import { useNavigationType, useSearchParams } from 'react-router-dom';
import { CookingPot, Search, SlidersHorizontal, X } from 'lucide-react';
import { IngredientPicker } from '../../components/IngredientPicker';
import { RecipeCard } from '../../components/RecipeCard';
import { recommend, type Order } from '../recommendations/rank';
import type { Dataset, Favorite, PantryItem } from '../../types/data';

export function SearchPage({ data, favorites, pantry, toggle }: {
  data: Dataset; favorites: Favorite[]; pantry: PantryItem[]; toggle: (id: string) => void;
}) {
  const [params, setParams] = useSearchParams();
  const navType = useNavigationType();
  const names = new Map(data.ingredients.map(item => [item.id, item.name]));
  const selected = [...new Set(params.getAll('bahan'))].filter(id => names.has(id));
  const excluded = [...new Set(params.getAll('hindari'))].filter(id => names.has(id));
  const queried = params.get('cari') === '1' && !!selected.length;
  const order: Order = params.get('urut') === 'tambahan' ? 'missing' : 'relevance';
  const limit = Math.max(9, Math.min(data.recipes.length, Number(params.get('jumlah')) || 9));
  const result = useRef<HTMLHeadingElement>(null);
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
      else next.delete('cari');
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
  const stapleOnly = selected.every(id => data.index.staples.includes(id));
  const hasMainDishes = data.recipes.some(recipe => recipe.category === 'Masakan utama');
  const initial = data.recipes.filter(recipe => (!hasMainDishes || recipe.category === 'Masakan utama') &&
    !recipe.ingredients.some(row => excluded.includes(row.ingredientId)));
  const shown = queried ? matches.slice(0, limit) : initial.slice(0, limit).map(recipe => ({ recipe, matched: [], missing: [], relevant: 0, score: 0 }));
  const count = queried ? matches.length : initial.length;

  return <>
    <section className="hero">
      <div className="hero-inner wrap">
        <div className="hero-visual"><img src="/brand/hero.jpg" width="760" height="760" alt="" /></div>
        <div className="hero-copy">
          <h1>Ada bahan apa hari ini?</h1>
          <p>Masukkan bahan yang tersedia di dapurmu.</p>
          <form className="hero-form" onSubmit={submit}>
            <div className="search-row">
              <IngredientPicker ingredients={data.ingredients} omit={selected} label="Bahan yang tersedia"
                onPick={id => update('bahan', [...selected, id], queried)} />
              <button className="button primary" disabled={!selected.length}><Search size={18} />Cari resep</button>
            </div>
            {!!selected.length && <div className="chips">
              {selected.map(id => <button type="button" key={id} className="chip" aria-label={'Hapus ' + names.get(id)}
                onClick={() => update('bahan', selected.filter(item => item !== id), queried && selected.length > 1)}>
                {names.get(id)}<X size={15} /></button>)}
              <button type="button" className="text-button" onClick={() => update('bahan', [], false)}>Hapus semua</button>
            </div>}
            {!!pantryIds.length && <button type="button" className="text-button" onClick={() =>
              update('bahan', [...new Set([...selected, ...pantryIds])], queried)}>Pakai bahan dari Isi Dapur</button>}
          </form>
        </div>
      </div>
    </section>
    <section className="wrap results" aria-labelledby="hasil">
      <div className="section-heading">
        <div><h2 id="hasil" tabIndex={-1} ref={result}>{queried ? 'Resep yang cocok' : 'Pilihan resep'}</h2>
          {queried && <p role="status">{count} resep · {selected.map(id => names.get(id)).join(', ')}</p>}</div>
        {queried && <label className="sort">Urutkan
          <select value={order} onChange={event => update('urut', event.target.value === 'missing' ? ['tambahan'] : [])}>
            <option value="relevance">Paling cocok</option>
            <option value="missing">Tambahan bahan paling sedikit</option>
          </select>
        </label>}
      </div>
      <details className="filter" open={excluded.length ? true : undefined}>
        <summary><SlidersHorizontal size={17} /> Bahan yang dihindari{excluded.length ? ' (' + excluded.length + ')' : ''}</summary>
        <p>Filter mengikuti nama bahan dalam data dan tidak menjamin resep bebas alergen.</p>
        <IngredientPicker ingredients={data.ingredients} omit={excluded} label="Bahan yang dihindari"
          onPick={id => update('hindari', [...excluded, id])} />
        <div className="chips">{excluded.map(id => <button className="chip" key={id}
          aria-label={'Hapus filter ' + names.get(id)} onClick={() => update('hindari', excluded.filter(item => item !== id))}>
          {names.get(id)}<X size={15} /></button>)}</div>
      </details>
      {shown.length ? <div className="recipe-grid">{shown.map(match => <RecipeCard key={match.recipe.id} recipe={match.recipe}
        match={queried ? match : undefined} names={names} saved={favorites.some(item => item.recipeId === match.recipe.id)} toggle={toggle} />)}</div>
        : <div className="empty"><CookingPot size={34} /><p>{queried && stapleOnly
          ? 'Tambahkan bahan utama seperti telur, tempe, atau sayuran.'
          : 'Belum ada resep yang cocok. Coba ubah pilihan bahan.'}</p></div>}
      {limit < count && <div className="load-more"><button className="button secondary" onClick={() =>
        update('jumlah', [String(limit + 9)])}>Muat lagi</button></div>}
    </section>
  </>;
}
