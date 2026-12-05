import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Heart, Utensils } from 'lucide-react';
import type { Recipe } from '../types/data';
import type { Match } from '../features/recommendations/rank';
import { webUrl } from '../lib/dataset';
import { recipePhotos } from '../features/recipes/photos';

export function RecipeImage({ recipe }: { recipe: Recipe }) {
  const [failed, setFailed] = useState<string>();
  const photo = recipePhotos[recipe.id];
  const url = photo?.file ?? webUrl(recipe.imageUrl);
  if (!url || failed === url) {
    return <div className="recipe-placeholder">
      <Utensils size={26} strokeWidth={1.4} aria-hidden="true" />
      <span>Foto belum tersedia</span>
    </div>;
  }
  return <figure className="recipe-media">
    <img className="recipe-image" src={url} loading="lazy" alt={recipe.title} onError={() => setFailed(url)} />
    {photo?.illustration && <figcaption className="recipe-image-caption">Ilustrasi</figcaption>}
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
