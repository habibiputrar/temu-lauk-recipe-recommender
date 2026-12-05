import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const origin = process.env.TEMULAUK_URL ?? 'http://127.0.0.1:4173';
const browser = await chromium.launch(process.env.TEMULAUK_BROWSER
  ? { executablePath: process.env.TEMULAUK_BROWSER } : {});
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const opener = page.getByRole('button', { name: 'Tanya Resep', exact: true });
  const panel = page.getByRole('dialog', { name: 'Tanya Resep', exact: true });
  const input = panel.getByRole('textbox', { name: 'Pesan Tanya Resep' });
  const send = async text => { await input.fill(text); await input.press('Enter'); };
  await page.goto(origin);
  await page.getByRole('heading', { name: 'Pilihan resep' }).waitFor();
  await opener.click();
  await panel.waitFor();
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'tanya-resep-title');
  const panelBox = await panel.boundingBox();
  assert.ok(panelBox.width <= 480 && panelBox.x > 900, 'panel di sisi kanan desktop');
  assert.equal(await panel.getByRole('button', { name: 'Kirim pesan' }).isDisabled(), true);
  await panel.getByRole('button', { name: 'Aku punya telur dan tahu' }).click();
  const results = panel.getByRole('list', { name: 'Pilihan resep' });
  await results.first().waitFor();
  assert.equal(await results.first().getByRole('listitem').count(), 3);

  await panel.getByRole('button', { name: 'Percakapan baru' }).click();
  assert.equal(await results.count(), 0);
  await send('Aku punya ayam dan tahu.');
  await results.first().waitFor();
  await send('Mau yang pedas tapi tanpa santan.');
  await panel.getByText(/Tingkat pedas belum bisa dipastikan/).waitFor();
  await send('Yang bahan tambahannya lebih sedikit.');
  await panel.getByText(/Urut dari tambahan bahan paling sedikit/).last().waitFor();
  const before = await results.last().getByRole('heading').allTextContents();
  await send('Ada pilihan lain?');
  await panel.getByText(/Ini pilihan berikutnya/).waitFor();
  const after = await results.last().getByRole('heading').allTextContents();
  assert.equal(after.length, 3);
  assert.ok(after.every(name => !before.some(old => old.slice(3) === name.slice(3))));
  const second = results.last().getByRole('listitem').nth(1);
  const title = (await second.getByRole('heading').innerText()).slice(3);
  const href = await second.getByRole('link', { name: 'Lihat resep ' + title }).getAttribute('href');
  await second.getByRole('button', { name: 'Simpan favorit ' + title }).click();
  await second.getByRole('button', { name: 'Hapus favorit ' + title }).waitFor();

  await page.keyboard.press('Escape');
  await panel.waitFor({ state: 'hidden' });
  await page.waitForFunction(() => document.activeElement?.id === 'tanya-resep-button');
  await opener.click();
  await panel.getByText(/Ini pilihan berikutnya/).waitFor();
  await send('Tampilkan resep kedua.');
  await page.waitForURL(url => url.pathname + url.search === href);
  await page.waitForFunction(expected => document.title === expected, title + ' | Temu Lauk');
  await page.getByRole('heading', { name: title, exact: true }).waitFor();
  await page.getByRole('button', { name: 'Kembali', exact: true }).click();
  await panel.getByText('Aku buka ' + title + '.', { exact: false }).waitFor();
  const card = results.last().getByRole('listitem').nth(1);
  await card.getByRole('link', { name: 'Lihat resep ' + title }).click();
  await page.getByRole('heading', { name: title, exact: true }).waitFor();
  await page.getByRole('navigation', { name: 'Navigasi utama' }).getByRole('link', { name: 'Favorit' }).click();
  await page.getByRole('heading', { name: title, exact: true }).waitFor();

  await page.setViewportSize({ width: 390, height: 850 });
  await page.getByRole('navigation', { name: 'Navigasi utama' }).getByRole('link', { name: 'Cari', exact: true }).click();
  await panel.waitFor();
  await input.fill('a'.repeat(321));
  await panel.getByText('Maksimal 320 karakter per pesan.').waitFor();
  assert.equal(await panel.getByRole('button', { name: 'Kirim pesan' }).isDisabled(), true);
  await page.setViewportSize({ width: 390, height: 480 });
  await input.focus();
  await input.evaluate(element => element.scrollIntoView({block:'nearest'}));
  await page.waitForFunction(() => {
    const bounds = document.querySelector('#chat-input')?.getBoundingClientRect();
    const viewport = window.visualViewport;
    const top = viewport?.offsetTop ?? 0;
    return bounds && bounds.top >= top && bounds.bottom <= top + (viewport?.height ?? innerHeight);
  });
  await panel.getByRole('button', { name: 'Percakapan baru' }).click();
  await panel.getByText('Ada bahan apa di rumah?', { exact: false }).waitFor();
  assert.equal(await results.count(), 0);
  await panel.getByRole('button', { name: 'Pakai bahan dari isi dapur' }).click();
  await panel.getByText(/Isi Dapur masih kosong/).waitFor();
  await panel.getByRole('button', { name: 'Tutup Tanya Resep' }).click();
  await panel.waitFor({ state: 'hidden' });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  assert.deepEqual(errors, []);

  const failure = await browser.newPage();
  await failure.route('**/data/manifest.json', route => route.fulfill({ status: 503 }));
  await failure.goto(origin);
  await failure.getByText('Resep belum bisa dimuat. Coba lagi.').waitFor();
  await failure.getByRole('button', { name: 'Tanya Resep' }).click();
  const failedPanel = failure.getByRole('dialog', { name: 'Tanya Resep' });
  await failedPanel.getByText('Data resep belum bisa dimuat.').waitFor();
  await failure.unroute('**/data/manifest.json');
  await failedPanel.getByRole('button', { name: 'Coba lagi' }).click();
  await failedPanel.getByRole('button', { name: 'Aku punya telur dan tahu' }).waitFor();
  console.log('Tanya Resep lulus uji desktop, 390 px, fokus, navigasi, favorit, reset, dan pemulihan katalog.');
} finally {
  await browser.close();
}
