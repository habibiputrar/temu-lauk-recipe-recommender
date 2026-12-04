import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Heart, Utensils } from 'lucide-react';
import type { Recipe } from '../types/data';
import type { Match } from '../features/recommendations/rank';
import { webUrl } from '../lib/dataset';

export function RecipeImage({ recipe }: { recipe: Recipe }) {
  const [failed, setFailed] = useState<string>();
  const url = webUrl(recipe.imageUrl);
  return url && failed !== url
    ? <img className="recipe-image" src={url} loading="lazy" alt={recipe.title} onError={() => setFailed(url)} />
    : <div className="recipe-placeholder" aria-hidden="true"><Utensils size={32} strokeWidth={1.3} /></div>;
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
  return <article className="recipe-card">
    <Link to={'/resep/' + recipe.id + (match ? location.search : '')} state={{ from: location.pathname + location.search }}
      className="card-link">
      <RecipeImage recipe={recipe} />
      <div className="card-copy">
        <h3>{recipe.title}</h3>
        {match && <>
          <p className="match">Kamu punya {match.matched.length} dari {match.matched.length + match.missing.length} bahan</p>
          <p>{match.missing.length ? 'Perlu tambahan: ' + match.missing.slice(0, 3).map(id => names?.get(id) ?? id).join(', ') +
            (match.missing.length > 3 ? ' dan ' + (match.missing.length - 3) + ' lainnya' : '') : 'Semua bahan tersedia.'}</p>
        </>}
      </div>
    </Link>
    <FavoriteButton recipe={recipe} saved={saved} toggle={toggle} compact />
  </article>;
}
