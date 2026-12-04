import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { expandIngredients, recommend, normalizeSearch } from '../src/features/recommendations/rank.ts';
import { parseBackup, serialize } from '../src/lib/storage.ts';

const manifest = JSON.parse(readFileSync('public/data/manifest.json'));
const raw = readFileSync('public/data/' + manifest.catalog);
const data = JSON.parse(raw);
const id = name => data.ingredients.find(item => item.name === name)?.id;

test('manifest, unique positions, references, and sparse index agree', () => {
  assert.equal(createHash('sha256').update(raw).digest('hex'), manifest.sha256);
  assert.equal(data.datasetVersion, manifest.datasetVersion);
  assert.equal(new Set(data.recipes.map(recipe => recipe.id)).size, manifest.recipeCount);
  assert.ok(data.recipes.some(recipe => recipe.category === 'Masakan utama'));
  for (const recipe of data.recipes) {
    assert.ok(recipe.title && recipe.ingredients.length && recipe.steps.length);
    recipe.ingredients.forEach((row, i) => {
      assert.equal(row.position, i + 1);
      assert.ok(data.index.idf[row.ingredientId] > 0);
    });
    recipe.steps.forEach((row, i) => {
      assert.equal(row.position, i + 1);
      assert.ok(row.instruction);
    });
  }
});

test('queries use aliases in the catalog and preserve compound identities', () => {
  assert.equal(normalizeSearch('  CABE  RAWIT  '), 'cabe rawit');
  assert.ok(data.ingredients.find(item => item.id === id('cabai rawit')).aliases.includes('cabe rawit'));
  assert.ok(id('bawang putih') && id('bawang merah') && id('kacang tanah') && id('kacang panjang'));
  assert.notEqual(id('bawang putih'), id('bawang merah'));
  assert.deepEqual(recommend(data, []), []);
  assert.deepEqual(recommend(data, ['tidak-ada']), []);
  assert.deepEqual(recommend(data, [id('garam'), id('minyak goreng')]), []);
});

test('ranking is deterministic, deduplicated, and filters conflicting recipes', () => {
  const query = [id('tahu'), id('telur')];
  const matches = recommend(data, query);
  assert.ok(matches.length);
  assert.deepEqual(matches, recommend(data, [...query, query[0]]));
  assert.deepEqual(recommend(data, query, query), []);
  for (const match of matches) {
    assert.ok(match.score >= 0 && match.score <= 1 + 1e-12);
    assert.equal(match.matched.length + match.missing.length,
      new Set(match.recipe.ingredients.map(row => row.ingredientId)).size);
  }
  const avoid = id('bawang putih');
  assert.ok(recommend(data, query, [avoid]).every(match => !match.recipe.ingredients.some(row => row.ingredientId === avoid)));
  assert.ok(recommend(data, query, [], 'relevance', 'baseline').length);
  const fewest = recommend(data, query, [], 'missing');
  assert.ok(fewest.every((item, i) => !i || item.missing.length >= fewest[i - 1].missing.length));
});

test('cosine and candidate ranking match independent Python scoring', () => {
  const queries = [['telur', 'tahu'], ['ayam', 'bawang putih'], ['tempe', 'cabai rawit'],
    ['kangkung', 'wortel'], ['garam', 'minyak goreng'], ['kencur'], []].map(query => query.map(id));
  const process = spawnSync('python', ['scripts/reference_rank.py', 'public/data/' + manifest.catalog],
    { encoding: 'utf8', input: JSON.stringify(queries) });
  assert.equal(process.status, 0, process.stderr);
  const expected = JSON.parse(process.stdout);
  for (const [i, query] of queries.entries()) {
    const actual = recommend(data, query, [], 'relevance', 'tfidf');
    assert.equal(actual.length, expected[i].length);
    for (const item of actual) {
      assert.ok(Math.abs(item.score - expected[i].find(row => row[0] === item.recipe.id)[1]) < 1e-12);
    }
    for (let j = 1; j < actual.length; j++) {
      if (actual[j].relevant === actual[j - 1].relevant) assert.ok(actual[j - 1].score >= actual[j].score - 1e-12);
    }
  }
});

test('pantry ranking handles preparation variants and guards avoided families', () => {
  const egg = id('telur');
  const potato = id('kentang');
  const coconut = id('santan');
  assert.ok(expandIngredients(data, [egg]).has(id('telur rebus')));
  assert.ok(expandIngredients(data, [coconut]).has(id('santan kental')));
  assert.ok(!expandIngredients(data, [coconut]).has(id('susu cair')));
  const perkedel = recommend(data, [potato, egg]).find(row => row.recipe.id === 'idr-88');
  assert.ok(perkedel.matched.includes(egg));
  assert.ok(!perkedel.recipe.ingredients.some(row => row.originalText.startsWith('dikocok untuk celupan')));
  const results = recommend(data, [id('ayam')], [coconut]);
  assert.ok(results.length);
  assert.ok(results.every(row => row.recipe.ingredients.every(ingredient =>
    !expandIngredients(data, [coconut]).has(ingredient.ingredientId))));
});

test('backup accepts valid notes and rejects malformed or unknown fields', () => {
  const empty = { favorites: [], pantry: [], shoppingList: [] };
  const valid = serialize(empty);
  assert.deepEqual(parseBackup(valid).shoppingList, []);
  assert.throws(() => parseBackup('{"a"'));
  assert.throws(() => parseBackup(valid.replace('"schemaVersion":1', '"schemaVersion":2')));
  assert.throws(() => parseBackup(serialize({ ...empty, shoppingList: [{ id: '1', label: 'x', checked: 'yes' }] })));
  assert.throws(() => parseBackup(JSON.stringify({ ...JSON.parse(valid), secret: true })));
});
