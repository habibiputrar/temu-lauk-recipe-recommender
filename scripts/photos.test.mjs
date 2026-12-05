import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { test } from 'node:test';
import { recipePhotos } from '../src/features/recipes/photos.ts';

test('foto resep lokal memiliki berkas JPEG dan atribusi sumber jika tersedia', async () => {
  const manifest = JSON.parse(await readFile('public/data/manifest.json', 'utf8'));
  const { recipes } = JSON.parse(await readFile('public/data/' + manifest.catalog, 'utf8'));
  const recipeIds = new Set(recipes.map(recipe => recipe.id));
  const files = await readdir('public/food/hidangan');
  const photoFiles = [];
  assert.equal(Object.keys(recipePhotos).length, recipeIds.size);
  for (const [id, photo] of Object.entries(recipePhotos)) {
    assert.ok(recipeIds.has(id));
    assert.equal(photo.file, '/food/hidangan/' + id + '.jpg');
    if (photo.source) assert.equal(new URL(photo.source).protocol, 'https:');
    if (photo.license || photo.licenseUrl || photo.author) {
      assert.match(photo.source, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
      assert.match(photo.licenseUrl, /^https?:\/\/creativecommons\.org\//);
      assert.ok(photo.author.trim() && photo.license.trim());
    }
    const binary = await readFile('public' + photo.file);
    assert.equal(binary.readUInt16BE(0), 0xffd8);
    assert.equal(binary.readUInt16BE(binary.length - 2), 0xffd9);
    photoFiles.push(id + '.jpg');
  }
  assert.deepEqual(photoFiles.sort(), files.filter(file => file.endsWith('.jpg')).sort());
});
