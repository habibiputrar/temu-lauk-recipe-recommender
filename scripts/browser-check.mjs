import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const origin = process.env.TEMULAUK_URL ?? 'http://127.0.0.1:4173';
const screenshots = process.env.TEMULAUK_SCREENSHOTS ?? 'data/processed/screenshots';
await mkdir(screenshots, { recursive: true });
const browser = await chromium.launch(process.env.TEMULAUK_BROWSER
  ? { executablePath: process.env.TEMULAUK_BROWSER }
  : {});
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 950 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  const primaryNav = page.getByRole('navigation', { name: 'Navigasi utama', exact: true });
  const errors = [];
  const responses = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.url().startsWith(origin)) responses.push({ url: response.url(), status: response.status() });
  });
  await page.goto(origin);
  await page.getByRole('heading', { name: 'Pilihan resep' }).waitFor();
  await page.locator('.recipe-card').first().waitFor();
  await page.waitForFunction(() => {
    const logo = document.querySelector('.logo img');
    const photo = document.querySelector('.recipe-card .recipe-image');
    return logo?.naturalWidth >= 500 && logo.naturalWidth / logo.naturalHeight > 3 && photo?.naturalWidth >= 600;
  });
  assert.ok(await page.locator('.recipe-card .recipe-image').evaluateAll(images =>
    new Set(images.map(image => image.getAttribute('src'))).size >= 3));
  const sateCard = page.locator('.recipe-card').filter({ has: page.getByRole('heading', { name: 'Sate Ayam Madura', exact: true }) });
  assert.equal(await sateCard.getByRole('img').getAttribute('src'), '/food/hidangan/idr-90.jpg');
  const avocadoCard = page.locator('.recipe-card').filter({ has: page.getByRole('heading', { name: 'Avocado Coffee', exact: true }) });
  const avocadoPhoto = avocadoCard.getByRole('img', { name: 'Avocado Coffee' });
  assert.equal(await avocadoPhoto.getAttribute('src'), '/food/hidangan/idr-105.jpg');
  await avocadoPhoto.scrollIntoViewIfNeeded();
  assert.equal(await avocadoPhoto.evaluate(async image => {
    await image.decode();
    return image.naturalWidth;
  }), 800);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.evaluate(() => document.fonts.ready);
  const initialRequests = responses.length;
  await page.screenshot({ path: screenshots + '/beranda-desktop.png', animations: 'disabled' });
  for (const width of [360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'beranda ' + width);
    if (width === 390) await page.screenshot({ path: screenshots + '/beranda-ponsel.png', animations: 'disabled' });
  }

  await page.getByRole('button', { name: 'Aktifkan tema gelap' }).click();
  await page.reload();
  await page.getByRole('heading', { name: 'Pilihan resep' }).waitFor();
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
  await page.locator('.logo img').evaluate(image => image.decode());
  await page.setViewportSize({ width: 1440, height: 950 });
  await page.screenshot({ path: screenshots + '/beranda-gelap-desktop.png', animations: 'disabled' });
  await page.setViewportSize({ width: 390, height: 850 });
  await page.screenshot({ path: screenshots + '/beranda-gelap-ponsel.png', animations: 'disabled' });
  await primaryNav.getByRole('link', { name: 'Favorit', exact: true }).click();
  await page.getByRole('heading', { name: 'Resep favorit', exact: true }).waitFor();
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
  await primaryNav.getByRole('link', { name: 'Cari', exact: true }).click();
  await page.getByRole('group', { name: 'Kategori resep' }).getByRole('button', { name: 'Minuman', exact: true }).click();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'tab ponsel');
  await page.getByRole('button', { name: 'Semua resep', exact: true }).click();
  await page.getByRole('button', { name: 'Aktifkan tema terang' }).click();
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
  await page.setViewportSize({ width: 1440, height: 850 });

  const categoryBar = page.getByRole('group', { name: 'Kategori resep' });
  await categoryBar.getByRole('button', { name: 'Minuman', exact: true }).click();
  assert.equal(new URL(page.url()).searchParams.get('kategori'), 'Minuman');
  await page.waitForFunction(() => {
    const labels = [...document.querySelectorAll('.card-category')];
    return labels.length > 0 && labels.every(label => label.textContent === 'Minuman');
  });
  await page.locator('.recipe-card').first().getByRole('link').click();
  await page.getByRole('button', { name: 'Kembali' }).click();
  assert.equal(await categoryBar.getByRole('button', { name: 'Minuman', exact: true }).getAttribute('aria-pressed'), 'true');
  await categoryBar.getByRole('button', { name: 'Semua resep', exact: true }).click();
  await categoryBar.getByRole('button', { name: 'Semua resep', exact: true, pressed: true }).waitFor();
  const nameSearch = page.getByRole('textbox', { name: 'Cari nama resep' });
  await nameSearch.fill('madura sate');
  await page.getByRole('heading', { name: 'Sate Ayam Madura', exact: true }).waitFor();
  assert.deepEqual(await page.locator('.recipe-card h3').allTextContents(), ['Sate Ayam Madura']);
  await page.locator('.recipe-card').first().getByRole('link').click();
  await page.getByRole('heading', { name: 'Sate Ayam Madura', exact: true }).waitFor();
  await page.waitForFunction(() => document.querySelector('.detail-media .recipe-image')?.naturalWidth >= 600);
  await page.getByRole('link', { name: 'Icfam90', exact: true }).waitFor();
  await page.getByRole('link', { name: 'CC BY-SA 4.0', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Kembali' }).click();
  assert.equal(await nameSearch.inputValue(), 'madura sate');
  await page.getByRole('button', { name: 'Hapus nama resep', exact: true }).click();
  const quick = page.getByRole('button', { name: 'Pilih cepat tahu', exact: true });
  await quick.click();
  await page.getByRole('button', { name: 'Hapus tahu', exact: true }).waitFor();
  await quick.click();
  await page.getByRole('button', { name: 'Hapus tahu', exact: true }).waitFor({ state: 'hidden' });

  const input = page.getByRole('combobox', { name: 'Bahan yang tersedia' });
  await input.fill('tahu');
  await input.press('Escape');
  assert.equal(await input.getAttribute('aria-expanded'), 'false');
  await input.press('ArrowDown');
  await input.press('Enter');
  await page.getByRole('button', { name: 'Hapus tahu', exact: true }).waitFor();
  await input.fill('telur');
  await page.getByRole('option', { name: 'telur', exact: true }).click();
  await page.getByRole('button', { name: 'Cari resep', exact: true }).click();
  await page.getByRole('heading', { name: 'Resep yang cocok' }).waitFor();
  assert.ok(await page.locator('.match').first().isVisible());
  const filter = page.getByRole('button', { name: /^Filter/ });
  const filterPanel = page.getByRole('dialog', { name: 'Filter resep' });
  await filter.click();
  await filterPanel.getByLabel('Bahan tambahan', { exact: true }).selectOption('0');
  await filterPanel.getByRole('button', { name: 'Lihat 0 resep' }).click();
  await page.getByText('Belum ada resep yang memenuhi batas bahan tambahan.').waitFor();
  await page.getByRole('button', { name: 'Tampilkan semua jumlah bahan' }).click();
  await page.locator('.match').first().waitFor();
  assert.match(await page.locator('.match-ingredients').first().innerText(), /^Cocok: .+/);
  await page.getByLabel('Urutkan').selectOption('missing');
  await filter.click();
  await filterPanel.getByRole('combobox', { name: 'Bahan yang dihindari' }).fill('terasi');
  await filterPanel.getByRole('option', { name: 'terasi', exact: true }).waitFor();
  await page.keyboard.press('Escape');
  assert.ok(await filterPanel.isVisible());
  await page.keyboard.press('ArrowDown');
  await filterPanel.getByRole('option', { name: 'terasi', exact: true }).click();
  await filterPanel.getByRole('button', { name: 'Hapus filter terasi' }).waitFor();
  await page.screenshot({ path: screenshots + '/filter-resep.png', animations: 'disabled' });
  await filterPanel.getByRole('button', { name: /^Lihat \d+ resep/ }).click();
  assert.match(await filter.innerText(), /1/);
  const searchUrl = page.url();
  await page.screenshot({ path: screenshots + '/hasil.png', animations: 'disabled' });
  const firstCard = page.locator('.recipe-card').first();
  const title = await firstCard.getByRole('heading').innerText();
  await firstCard.getByRole('button', { name: /Simpan favorit/ }).click();
  assert.equal(page.url(), searchUrl);
  await firstCard.getByRole('link').click();
  await page.getByRole('heading', { name: title, exact: true }).waitFor();
  const detailUrl = page.url();
  await page.screenshot({ path: screenshots + '/detail.png', animations: 'disabled' });
  for (const width of [360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'detail ' + width);
  }
  await page.getByRole('button', { name: 'Mode memasak' }).click();
  await page.getByRole('heading', { name: /Langkah 1 dari/ }).waitFor();
  await page.getByRole('button', { name: 'Berikutnya' }).click();
  await page.getByRole('heading', { name: /Langkah 2 dari/ }).waitFor();
  assert.equal(await page.getByRole('progressbar', { name: 'Progres langkah memasak' }).getAttribute('value'), '2');
  await page.keyboard.press('Escape');
  await page.getByRole('dialog').waitFor({ state: 'hidden' });
  await page.reload();
  await page.getByRole('button', { name: 'Lanjut memasak' }).click();
  await page.getByRole('heading', { name: /Langkah 2 dari/ }).waitFor();
  const nextStep = page.getByRole('button', { name: 'Berikutnya', exact: true });
  while (await nextStep.isVisible()) await nextStep.click();
  await page.getByRole('button', { name: 'Selesai', exact: true }).click();
  await page.getByText('Semua langkah selesai.').waitFor();
  const pickShopping = page.getByRole('button', { name: 'Pilih bahan untuk belanja' });
  await pickShopping.click();
  const boxes = page.getByRole('group', { name: 'Bahan yang belum ada' }).getByRole('checkbox');
  for (let i = 1; i < await boxes.count(); i++) await boxes.nth(i).uncheck();
  await page.getByRole('button', { name: 'Tambahkan ke belanja' }).click();
  await page.getByRole('button', { name: 'Kembali' }).click();
  await page.waitForURL(searchUrl);
  await page.getByRole('heading', { name: 'Resep yang cocok' }).waitFor();
  await page.goto(detailUrl);
  await page.getByRole('heading', { name: title, exact: true }).waitFor();
  await page.getByRole('button', { name: 'Hapus favorit ' + title }).waitFor();

  await primaryNav.getByRole('link', { name: 'Favorit', exact: true }).click();
  await page.getByRole('heading', { name: title, exact: true }).waitFor();
  await page.getByRole('button', { name: 'Hapus favorit ' + title }).click();
  await page.getByText('Belum ada resep yang disimpan.').waitFor();
  await page.screenshot({ path: screenshots + '/favorit-kosong.png', animations: 'disabled' });

  await primaryNav.getByRole('link', { name: 'Isi Dapur', exact: true }).click();
  await page.getByRole('combobox', { name: 'Tambah bahan ke isi dapur' }).fill('tempe');
  await page.getByRole('option', { name: 'tempe', exact: true }).click();
  await page.getByLabel('Jumlah (opsional)').fill('1 papan');
  await page.getByRole('button', { name: 'Tambahkan', exact: true }).click();
  await page.reload();
  await page.getByText('1 papan', { exact: true }).waitFor();
  await page.getByRole('link', { name: 'Cari resep dari isi dapur' }).click();
  await page.getByRole('heading', { name: 'Resep yang cocok' }).waitFor();
  await page.getByRole('button', { name: 'Hapus tempe', exact: true }).waitFor();

  await primaryNav.getByRole('link', { name: 'Belanja', exact: true }).click();
  await page.getByRole('heading', { name: 'Daftar belanja', exact: true }).waitFor();
  assert.equal(await page.getByRole('checkbox').count(), 1);
  await page.getByLabel('Nama bahan').fill('Jeruk untuk sarapan');
  await page.getByLabel('Jumlah (opsional)').fill('3 buah');
  await page.getByRole('button', { name: 'Tambahkan', exact: true }).click();
  await page.getByRole('checkbox', { name: 'Jeruk untuk sarapan sudah dibeli' }).check();
  await page.reload();
  await page.getByRole('heading', { name: 'Sudah dibeli' }).waitFor();
  await page.getByRole('button', { name: 'Hapus yang selesai' }).click();
  await page.getByRole('button', { name: 'Urungkan' }).click();
  await page.getByRole('heading', { name: 'Sudah dibeli' }).waitFor();

  assert.equal(await page.getByRole('contentinfo').getByText('Cadangan data', { exact: true }).count(), 0);
  await primaryNav.getByRole('link', { name: 'Isi Dapur', exact: true }).click();
  await page.getByText('Cadangan data', { exact: true }).click();
  const exported = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Ekspor JSON' }).click();
  const download = await exported;
  const buffer = await readFile(await download.path());
  assert.equal(JSON.parse(buffer).shoppingList.length, 2);
  await primaryNav.getByRole('link', { name: 'Belanja', exact: true }).click();
  await page.getByRole('button', { name: 'Hapus Jeruk untuk sarapan' }).click();
  await primaryNav.getByRole('link', { name: 'Isi Dapur', exact: true }).click();
  await page.getByText('Cadangan data', { exact: true }).click();
  await page.getByLabel('Impor cadangan').setInputFiles({ name: 'rusak.json', mimeType: 'application/json', buffer: Buffer.from('{') });
  await page.getByText('Cadangan tidak valid atau versinya tidak didukung.').waitFor();
  await page.getByLabel('Impor cadangan').setInputFiles({ name: 'data.json', mimeType: 'application/json', buffer });
  await page.getByRole('button', { name: 'Ganti catatan' }).click();
  await primaryNav.getByRole('link', { name: 'Belanja', exact: true }).click();
  await page.getByRole('checkbox', { name: 'Jeruk untuk sarapan sudah dibeli' }).waitFor();

  const storagePage = await context.newPage();
  await storagePage.addInitScript(() => localStorage.setItem('temulauk:notes:v1', '{'));
  await storagePage.goto(origin + '/belanja');
  await storagePage.getByRole('alert').filter({ hasText: 'Catatan lama tidak bisa dibaca' }).waitFor();
  await storagePage.getByLabel('Nama bahan').fill('Beras');
  await storagePage.getByRole('button', { name: 'Tambahkan', exact: true }).click();
  await storagePage.getByRole('checkbox', { name: 'Beras sudah dibeli' }).waitFor();
  assert.equal(await storagePage.evaluate(() => localStorage.getItem('temulauk:notes:v1')), '{');

  const failed = await browser.newPage();
  await failed.route('**/data/manifest.json', route => route.fulfill({ status: 503 }));
  await failed.goto(origin);
  await failed.getByText('Resep belum bisa dimuat. Coba lagi.').waitFor();
  await failed.unroute('**/data/manifest.json');
  await failed.getByRole('button', { name: 'Coba lagi' }).click();
  await failed.getByRole('heading', { name: 'Pilihan resep' }).waitFor();

  const footer = page.getByRole('contentinfo');
  const footerNav = footer.getByRole('navigation', { name: 'Navigasi footer' });
  const routes = [
    ['Isi Dapur', '/isi-dapur', 'Isi dapur'],
    ['Favorit', '/favorit', 'Resep favorit'],
    ['Belanja', '/belanja', 'Daftar belanja'],
    ['Cari Resep', '/', 'Pilihan resep'],
  ];
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 850 });
    for (const [label, path, heading] of routes) {
      await footerNav.getByRole('link', { name: label, exact: true }).click();
      await page.waitForURL(url => url.pathname === path);
      await page.getByRole('heading', { name: heading, exact: true }).waitFor();
    }
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    assert.equal(await footer.getByText('© ' + new Date().getFullYear() + ' Temu Lauk. All Rights Reserved.', { exact: true }).count(), 1);
    assert.equal(await footerNav.getByRole('link').count(), 4);
    if (width === 390) {
      const copyright = await footer.locator('.footer-copyright').boundingBox();
      const mobileNav = await primaryNav.boundingBox();
      assert.ok(copyright.y + copyright.height <= mobileNav.y, 'footer clear of fixed mobile nav');
    }
  }

  assert.deepEqual(errors, []);
  assert.deepEqual(responses.filter(response => response.status >= 400), []);
  console.log(JSON.stringify({ initialRequests, testedWidths: [360, 390, 768, 1024, 1440],
    browser: browser.version(), pageErrors: errors.length, screenshots }));
} finally {
  await browser.close();
}
