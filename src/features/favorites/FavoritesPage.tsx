import { Heart } from 'lucide-react';
import { Link } from 'react-router-dom';
import { RecipeCard } from '../../components/RecipeCard';
import type { Favorite, Recipe } from '../../types/data';

export function FavoritesPage({ recipes, favorites, toggle }: {
  recipes: Recipe[]; favorites: Favorite[]; toggle: (id: string) => void;
}) {
  const byId = new Map(recipes.map(recipe => [recipe.id, recipe]));
  const saved = favorites.flatMap(item => {
    const recipe = byId.get(item.recipeId);
    return recipe ? [recipe] : [];
  });
  return <section className="wrap interior">
    <h1>Resep favorit</h1>
    {!favorites.length && <div className="empty"><Heart size={32} /><p>Belum ada resep yang disimpan.</p>
      <Link className="button secondary" to="/">Jelajahi resep</Link></div>}
    <div className="recipe-grid">{saved.map(recipe => <RecipeCard key={recipe.id} recipe={recipe} saved toggle={toggle} />)}</div>
    {favorites.filter(item => !byId.has(item.recipeId)).map(item => <div className="notice" key={item.recipeId}>
      Resep ini sudah tidak ada di katalog.
      <button className="text-button" onClick={() => toggle(item.recipeId)}>Hapus dari favorit</button>
    </div>)}
  </section>;
}
