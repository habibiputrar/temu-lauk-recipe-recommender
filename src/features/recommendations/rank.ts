import type { Dataset, Recipe } from '../../types/data';

export type Order = 'relevance' | 'missing';
export type Match = { recipe: Recipe; matched: string[]; missing: string[]; relevant: number; score: number };

export function normalizeSearch(text: string) {
  return text.normalize('NFKC').trim().toLocaleLowerCase('id').replace(/\s+/g, ' ');
}

export function recommend(
  data: Dataset, input: string[], excluded: string[] = [],
  order: Order = 'relevance', method: 'baseline' | 'tfidf' = 'tfidf',
): Match[] {
  const { staples, idf, norms } = data.index;
  const query = new Set(input.filter(id => Object.hasOwn(idf, id)));
  const avoid = new Set(excluded);
  const stapleSet = new Set(staples);
  const main = new Set([...query].filter(id => !stapleSet.has(id) && !avoid.has(id)));
  if (!main.size) return [];

  const queryNorm = Math.hypot(...[...query].map(id => idf[id]));
  const matches: Match[] = [];
  for (const recipe of data.recipes) {
    const ingredients = [...new Set(recipe.ingredients.map(row => row.ingredientId))];
    if (ingredients.some(id => avoid.has(id))) continue;
    const matched = ingredients.filter(id => query.has(id));
    const relevant = matched.filter(id => main.has(id)).length;
    if (!relevant) continue;
    const missing = ingredients.filter(id => !query.has(id));
    const dot = matched.reduce((sum, id) => sum + idf[id] ** 2, 0);
    const score = method === 'baseline' ? matched.length / ingredients.length : dot / (queryNorm * norms[recipe.id]);
    matches.push({ recipe, matched, missing, relevant, score });
  }
  return matches.sort((a, b) =>
    (order === 'missing' ? a.missing.length - b.missing.length : 0) ||
    b.relevant - a.relevant || b.score - a.score || a.missing.length - b.missing.length ||
    a.recipe.title.localeCompare(b.recipe.title, 'id') || a.recipe.id.localeCompare(b.recipe.id));
}
