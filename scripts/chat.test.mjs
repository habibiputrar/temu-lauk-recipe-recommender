import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { expandIngredients, recommend } from '../src/features/recommendations/rank.ts';
import { greeting, messageLimit, newConversation, outOfScope, parseIngredients, replyTo } from '../src/features/recipe-chat/conversation.ts';

const manifest = JSON.parse(readFileSync('public/data/manifest.json'));
const data = JSON.parse(readFileSync('public/data/' + manifest.catalog));
const ids = new Map(data.ingredients.map(ingredient => [ingredient.name, ingredient.id]));
const id = name => {
  assert.ok(ids.has(name), name);
  return ids.get(name);
};
const send = (message, state = newConversation(), pantry = []) => replyTo(message, state, data, pantry);

test('memilih nama majemuk terpanjang dan mencocokkan alias katalog', () => {
  const parsed = parseIngredients('Aku punya bawang putih, bawang merah, kaldu ayam, dan cabe rawit', data.ingredients);
  assert.deepEqual(parsed.mentions.map(item => item.id),
    ['bawang putih', 'bawang merah', 'kaldu ayam', 'cabai rawit'].map(id));
  assert.ok(!parsed.mentions.some(item => item.id === id('ayam')));
});

test('tidak punya menghapus stok tanpa membuat larangan', () => {
  let state = send('Aku punya santan dan ayam').state;
  assert.ok(state.availableIngredientIds.includes(id('santan')));
  state = send('Aku tidak punya santan', state).state;
  assert.deepEqual(state.availableIngredientIds, [id('ayam')]);
  assert.deepEqual(state.excludedIngredientIds, []);
  state = send('Tanpa santan', state).state;
  assert.deepEqual(state.excludedIngredientIds, [id('santan')]);
  assert.deepEqual(send('Boleh pakai santan', state).state.excludedIngredientIds, []);
});

test('konteks tidak hilang saat menambah, menghapus dan mengubah urutan', () => {
  let state = send('Aku punya ayam').state;
  state = send('Tambah tahu', state).state;
  assert.deepEqual(state.availableIngredientIds, [id('ayam'), id('tahu')]);
  const filtered = send('Mau yang pedas tapi tanpa santan', state);
  assert.match(filtered.text, /pedas belum bisa dipastikan/i);
  assert.deepEqual(filtered.state.availableIngredientIds, [id('ayam'), id('tahu')]);
  assert.deepEqual(filtered.state.excludedIngredientIds, [id('santan')]);
  const excluded = expandIngredients(data, [id('santan')]);
  assert.ok(filtered.results.length);
  assert.ok(filtered.results.every(row => row.recipe.ingredients.every(ingredient => !excluded.has(ingredient.ingredientId))));
  const removed = send('Hapus ayam dari pilihan', filtered.state);
  assert.deepEqual(removed.state.availableIngredientIds, [id('tahu')]);
  const sorted = send('Yang bahan tambahannya lebih sedikit.', filtered.state);
  assert.equal(sorted.state.sortMode, 'missing');
  assert.deepEqual(sorted.state.excludedIngredientIds, filtered.state.excludedIngredientIds);
  assert.ok(sorted.results.every((result, i, list) => i === 0 || result.missing.length >= list[i - 1].missing.length));
  assert.deepEqual(send('Hapus semua filter', sorted.state).state.excludedIngredientIds, []);
  assert.deepEqual(send('Ganti filter santan dengan cabai rawit', sorted.state).state.excludedIngredientIds, [id('cabai rawit')]);
});

test('hasil chatbot identik dengan mesin pencarian dan halaman berikutnya tidak berulang', () => {
  const first = send('Aku punya ayam dan tahu, tanpa santan');
  const expected = recommend(data, [id('ayam'), id('tahu')], [id('santan')]);
  assert.deepEqual(first.results, expected.slice(0, 3));
  const next = send('Ada pilihan lain?', first.state);
  assert.deepEqual(next.results, expected.slice(3, 6));
  const open = send('Tampilkan resep kedua.', next.state);
  assert.equal(open.openRecipe.id, expected[4].recipe.id);
  assert.equal(send('resep ke-2', next.state).openRecipe.id, expected[4].recipe.id);
  assert.deepEqual(send('Cara memasaknya?', open.state).steps, open.openRecipe.steps.map(step => step.instruction));
  assert.ok(!send('Tampilkan resep kesatu', newConversation()).openRecipe);
  assert.match(send('resep nomor 9', next.state).text, /belum ada di hasil terakhir/i);
});

test('isi dapur dipakai lewat perintah eksplisit; percakapan baru mereset semuanya', () => {
  const pantry = [id('ayam'), id('tahu')];
  const state = send('Cari resep tanpa santan', newConversation(), pantry).state;
  assert.deepEqual(state.availableIngredientIds, []);
  const result = send('Pakai bahan dari isi dapur', state, pantry);
  assert.deepEqual(result.state.availableIngredientIds, pantry);
  assert.deepEqual(result.state.excludedIngredientIds, [id('santan')]);
  const reset = send('Percakapan baru', result.state);
  assert.deepEqual(reset.state, newConversation());
  assert.equal(reset.text, greeting);
  assert.ok(reset.reset);
});

test('validasi pesan, klarifikasi dan batas preferensi tetap jujur', () => {
  const state = newConversation();
  assert.equal(send('  ', state).text, '');
  assert.equal(send('Siapa presiden Indonesia?', state).text, outOfScope);
  assert.match(send('Aku punya quorn', state).text, /Bahan apa/);
  assert.match(send('Aku punya ayam atau tahu', state).text, /ayam, tahu, atau keduanya/);
  assert.match(send('Mau ayam rendah kalori dan 15 menit', state).text, /gizi atau kesehatan belum bisa dipastikan/);
  assert.match(send('Alergi santan', state).text, /periksa bahan resep dan label produk/);
  assert.match(send('a'.repeat(messageLimit + 1), state).text, /terlalu panjang/);
  assert.deepEqual(send('Berapa kalori ayam?', state).state, state);
});
