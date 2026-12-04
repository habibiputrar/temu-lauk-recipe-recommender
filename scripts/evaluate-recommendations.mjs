import { readFileSync } from 'node:fs';
import { recommend } from '../src/features/recommendations/rank.ts';

const manifest = JSON.parse(readFileSync('public/data/manifest.json'));
const data = JSON.parse(readFileSync('public/data/' + manifest.catalog));
const ids = new Map(data.ingredients.map(item => [item.name, item.id]));

// Set kecil yang ditinjau dari judul dan bahan. Gunakan untuk regresi, bukan estimasi akurasi umum.
const cases = [
  { inputs: ['telur', 'tahu'], targets: ['idr-52'], note: 'Tahu Campur memakai tahu dan telur rebus tanpa cumi.' },
  { inputs: ['ayam', 'bawang putih'], targets: ['idr-98', 'idr-90'], note: 'Ayam menjadi lauk utama dan bawang putih masuk bumbu.' },
  { inputs: ['tempe', 'cabai rawit'], targets: ['idr-125'], note: 'Sambal Goreng Tempe memakai keduanya langsung.' },
  { inputs: ['kangkung', 'wortel'], targets: ['idr-23', 'idr-81'], note: 'Masing-masing contoh menonjolkan salah satu sayuran.' },
  { inputs: ['kentang', 'telur'], targets: ['idr-88'], note: 'Perkedel memakai kentang dan telur sebagai bagian adonan dan pelapis.' },
  { inputs: ['ayam', 'santan'], targets: ['idr-148', 'idr-13', 'idr-140'], note: 'Ketiga lauk ayam memakai santan kental.' },
];
const recipes = new Set(data.recipes.map(recipe => recipe.id));
for (const item of cases) {
  if (item.inputs.some(name => !ids.has(name)) || item.targets.some(id => !recipes.has(id))) {
    throw new Error('Bahan atau resep acuan hilang dari katalog: ' + item.inputs.join(', '));
  }
}

for (const method of ['baseline', 'tfidf', 'pantry']) {
  const rows = cases.map(item => {
    const ranked = recommend(data, item.inputs.map(name => ids.get(name)), [], 'relevance', method);
    const rank = ranked.findIndex(result => item.targets.includes(result.recipe.id)) + 1;
    return {
      query: item.inputs.join(' + '),
      rank: rank || null,
      first: ranked[0]?.recipe.title ?? '–',
      note: item.note,
    };
  });
  const hit3 = rows.filter(item => item.rank && item.rank <= 3).length;
  const mrr = rows.reduce((sum, item) => sum + (item.rank ? 1 / item.rank : 0), 0) / rows.length;
  console.log(method + ' · Hit@3 ' + hit3 + '/' + rows.length + ' · MRR ' + mrr.toFixed(3));
  console.table(rows.map(({ query, rank, first }) => ({ query, rank, first })));
}
