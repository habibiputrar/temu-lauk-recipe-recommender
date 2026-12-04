import type { Dataset, Recipe } from '../../types/data';

export type Order = 'relevance' | 'missing';
export type Match = { recipe: Recipe; matched: string[]; missing: string[]; relevant: number; score: number; titleHits: number };
export type Method = 'baseline' | 'tfidf' | 'pantry';

const ingredientVariants = new Map([
  ['telur', ['telur rebus', 'telur rebus kupas', 'telur rebus untuk isian', 'telur ayam kampung']],
  ['santan', ['santan kental', 'santan encer', 'santan instan']],
  ['ayam', ['ayam fillet']],
  ['cabai rawit', ['cabai rawit merah', 'cabai rawit hijau']],
]);

export function normalizeSearch(text: string) {
  return text.normalize('NFKC').trim().toLocaleLowerCase('id').replace(/\s+/g, ' ');
}

function ingredientMatches(data: Dataset, input: string[]) {
  const idsByName = new Map(data.ingredients.map(item => [item.name, item.id]));
  const names = new Map(data.ingredients.map(item => [item.id, item.name]));
  const matches = new Map(input.map(id => [id, id]));
  for (const id of input) {
    for (const name of ingredientVariants.get(names.get(id) ?? '') ?? []) {
      const variantId = idsByName.get(name);
      if (variantId && !matches.has(variantId)) matches.set(variantId, id);
    }
  }
  return matches;
}

export function expandIngredients(data: Dataset, input: string[]) {
  return new Set(ingredientMatches(data, input).keys());
}

export function recommend(
  data: Dataset, input: string[], excluded: string[] = [],
  order: Order = 'relevance', method: Method = 'pantry',
): Match[] {
  const { staples, idf, norms } = data.index;
  const exact = [...new Set(input.filter(id => Object.hasOwn(idf, id)))];
  const query = method === 'pantry' ? ingredientMatches(data, exact) : new Map(exact.map(id => [id, id]));
  const avoid = method === 'pantry' ? expandIngredients(data, excluded) : new Set(excluded);
  const stapleSet = new Set(staples);
  const main = new Set(exact.filter(id => !stapleSet.has(id) && !avoid.has(id)));
  if (!main.size) return [];

  const queryNorm = Math.hypot(...[...query.keys()].map(id => idf[id]));
  const labels = new Map(data.ingredients.map(item => [item.id, item.name]));
  const matches: Match[] = [];
  for (const recipe of data.recipes) {
    const ingredients = [...new Set(recipe.ingredients.map(row => row.ingredientId))];
    if (ingredients.some(id => avoid.has(id))) continue;
    const matched = ingredients.filter(id => query.has(id));
    const relevantIds = new Set(matched.map(id => query.get(id)!).filter(id => main.has(id)));
    const relevant = relevantIds.size;
    if (!relevant) continue;
    const title = ' ' + normalizeSearch(recipe.title).replace(/[^\p{L}\p{N}]+/gu, ' ') + ' ';
    const titleHits = method === 'pantry'
      ? [...relevantIds].filter(id => title.includes(' ' + labels.get(id) + ' ')).length : 0;
    const missing = ingredients.filter(id => !query.has(id));
    const dot = matched.reduce((sum, id) => sum + idf[id] ** 2, 0);
    const score = method === 'baseline' ? matched.length / ingredients.length : dot / (queryNorm * norms[recipe.id]);
    matches.push({ recipe, matched, missing, relevant, score, titleHits });
  }
  return matches.sort((a, b) =>
    (order === 'missing' ? a.missing.length - b.missing.length : 0) ||
    b.relevant - a.relevant || b.titleHits - a.titleHits ||
    (method === 'pantry' && a.titleHits > 0 ? a.missing.length - b.missing.length : 0) ||
    b.score - a.score || a.missing.length - b.missing.length ||
    a.recipe.title.localeCompare(b.recipe.title, 'id') || a.recipe.id.localeCompare(b.recipe.id));
}
