import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Heart, Utensils } from 'lucide-react';
import type { Recipe } from '../types/data';
import type { Match } from '../features/recommendations/rank';
import { webUrl } from '../lib/dataset';

const categoryPhotos = new Map([
  ['Pembuka', 'pembuka'],
  ['Kue dan camilan', 'kue'],
  ['Minuman', 'minuman'],
]);

function illustrationFor(recipe: Recipe) {
  const category = categoryPhotos.get(recipe.category ?? '');
  if (category) return category;
  if (/\b(ikan|bandeng|gurame|tongkol|patin|kakap|lele|cakalang|nila|gurami)\b/i.test(recipe.title)) return 'ikan';
  if (/\b(soto|sup|sop)\b/i.test(recipe.title)) return 'soto';
  if (/\bayam\b/i.test(recipe.title)) return 'ayam';
  return 'utama';
}

export function RecipeImage({ recipe }: { recipe: Recipe }) {
  const [failed, setFailed] = useState<string[]>([]);
  const photo = webUrl(recipe.imageUrl);
  const illustration = '/food/' + illustrationFor(recipe) + '.jpg';
  const url = [photo, illustration].find(value => value && !failed.includes(value));
  if (!url) {
    return <div className="recipe-placeholder" aria-hidden="true"><Utensils size={32} strokeWidth={1.3} /></div>;
  }
  const illustrated = url === illustration;
  return <figure className="recipe-media">
    <img className="recipe-image" src={url} loading="lazy" alt={illustrated ? '' : recipe.title}
      onError={() => setFailed(previous => [...previous, url])} />
    {illustrated && <figcaption>Ilustrasi</figcaption>}
  </figure>;
}

export function FavoriteButton({ recipe, saved, toggle, compact = false }: {
  recipe: Recipe; saved: boolean; toggle: (id: string) => void; compact?: boolean;
}) {
  return <button type="button" className={compact ? 'icon-button favorite-button' : 'button secondary'}
    aria-pressed={saved} aria-label={saved ? 'Hapus favorit ' + recipe.title : 'Simpan favorit ' + recipe.title}
    onClick={() => toggle(recipe.id)}>
    <Heart size={20} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
    {!compact && (saved ? 'Tersimpan' : 'Simpan favorit')}
  </button>;
}

export function RecipeCard({ recipe, saved, toggle, match, names }: {
  recipe: Recipe; saved: boolean; toggle: (id: string) => void; match?: Match; names?: Map<string, string>;
}) {
  const location = useLocation();
  const ingredientIds = [...new Set(recipe.ingredients.map(row => row.ingredientId))];
  const preview = ingredientIds.slice(0, 3).flatMap(id => {
    const name = names?.get(id);
    return name ? [name] : [];
  });
  return <article className="recipe-card">
    <Link to={'/resep/' + recipe.id + (match ? location.search : '')} state={{ from: location.pathname + location.search }}
      className="card-link">
      <RecipeImage recipe={recipe} />
      <div className="card-copy">
        {recipe.category && <p className="card-category">{recipe.category}</p>}
        <h3>{recipe.title}</h3>
        {match ? <>
          <p className="match">Kamu punya {match.matched.length} dari {match.matched.length + match.missing.length} bahan</p>
          <p className="match-ingredients">Cocok: {match.matched.map(id => names?.get(id) ?? id).join(', ')}</p>
          <p>{match.missing.length ? 'Perlu tambahan: ' + match.missing.slice(0, 3).map(id => names?.get(id) ?? id).join(', ') +
            (match.missing.length > 3 ? ' dan ' + (match.missing.length - 3) + ' lainnya' : '') : 'Semua bahan tersedia.'}</p>
        </> : !!preview.length && <p>{preview.join(', ')}{ingredientIds.length > preview.length
          ? ' + ' + (ingredientIds.length - preview.length) + ' bahan' : ''}</p>}
      </div>
    </Link>
    <FavoriteButton recipe={recipe} saved={saved} toggle={toggle} compact />
  </article>;
}
