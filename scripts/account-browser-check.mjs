import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const origin = 'http://127.0.0.1:4177';
const authUrl = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1';
const notesUrl = 'http://127.0.0.1:8080/v1/projects/demo-temu-lauk/databases/(default)/documents/accounts';
const email = 'uji-' + crypto.randomUUID() + '@example.test';
const password = crypto.randomUUID();
const browser = await chromium.launch({ executablePath: process.env.TEMULAUK_BROWSER });

async function addShopping(page, name) {
  await page.goto(origin + '/belanja');
  await page.getByLabel('Nama bahan').fill(name);
  await page.getByRole('button', { name: 'Tambahkan' }).click();
  await page.getByText(name, { exact: true }).waitFor();
}

async function localAuth(method, address) {
  const response = await fetch(authUrl + '/accounts:' + method + '?key=demo-key', {
    method: 'POST',
    body: JSON.stringify({ email: address, password, returnSecureToken: true }),
    headers: { 'Content-Type': 'application/json' },
  });
  assert.equal(response.status, 200);
  return response.json();
}

try {
  const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await addShopping(desktop, 'Catatan tamu');
  await desktop.getByRole('link', { name: 'Masuk', exact: true }).click();
  await desktop.getByRole('link', { name: 'Daftar akun' }).click();
  assert.equal(new URL(desktop.url()).pathname, '/daftar');
  await desktop.getByLabel('Email').fill(email);
  await desktop.getByLabel('Kata sandi', { exact: true }).fill(password);
  await desktop.getByRole('button', { name: 'Tampilkan kata sandi' }).click();
  assert.equal(await desktop.locator('#auth-password').getAttribute('type'), 'text');
  await desktop.getByRole('button', { name: 'Sembunyikan kata sandi' }).click();
  await desktop.getByRole('button', { name: 'Buat akun', exact: true }).click();
  await desktop.getByText('Favorit, Isi Dapur, dan Belanja tersimpan di akun.').waitFor();
  await desktop.getByRole('button', { name: 'Salin catatan dari perangkat' }).click();
  await desktop.getByText('Catatan perangkat sudah disalin ke akun.').waitFor();
  await addShopping(desktop, 'Catatan akun');
  await desktop.getByRole('checkbox', { name: 'Catatan akun sudah dibeli' }).click();
  await desktop.getByRole('heading', { name: 'Sudah dibeli', exact: true }).waitFor();
  await desktop.goto(origin + '/isi-dapur');
  await desktop.getByLabel('Tambah bahan ke isi dapur').fill('bawang putih');
  await desktop.getByRole('option', { name: 'bawang putih', exact: true }).click();
  await desktop.getByRole('button', { name: 'Tambahkan', exact: true }).click();
  await desktop.getByText('bawang putih', { exact: true }).waitFor();
  await desktop.locator('header').getByRole('link', { name: 'Temu Lauk', exact: true }).click();
  const favorite = desktop.getByRole('button', { name: /Simpan favorit/ }).first();
  const favoriteName = (await favorite.getAttribute('aria-label')).replace('Simpan favorit', 'Hapus favorit');
  await favorite.click();
  await desktop.getByRole('button', { name: favoriteName }).waitFor();

  const mobile = await browser.newPage({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
  await mobile.goto(origin + '/akun');
  await mobile.getByLabel('Email').fill(email);
  assert.equal(new URL(mobile.url()).pathname, '/masuk');
  await mobile.getByLabel('Kata sandi', { exact: true }).fill(password);
  await mobile.getByRole('button', { name: 'Masuk', exact: true }).click();
  await mobile.getByText('Favorit, Isi Dapur, dan Belanja tersimpan di akun.').waitFor();
  assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await mobile.goto(origin + '/favorit');
  await mobile.getByRole('button', { name: favoriteName }).waitFor();
  await mobile.goto(origin + '/isi-dapur');
  await mobile.getByText('bawang putih', { exact: true }).waitFor();
  await mobile.goto(origin + '/belanja');
  await mobile.getByText('Catatan tamu', { exact: true }).waitFor();
  await mobile.getByRole('heading', { name: 'Sudah dibeli', exact: true }).waitFor();
  await mobile.goto(origin + '/akun');
  await mobile.getByRole('button', { name: 'Keluar', exact: true }).click();
  await mobile.getByRole('heading', { name: 'Masuk', exact: true }).waitFor();
  await mobile.getByRole('link', { name: 'Lupa kata sandi?' }).click();
  assert.equal(new URL(mobile.url()).pathname, '/lupa-kata-sandi');
  await mobile.getByLabel('Email').fill(email);
  await mobile.getByRole('button', { name: 'Kirim tautan reset' }).click();
  await mobile.getByText('Jika email terdaftar, tautan reset akan dikirim.').waitFor();

  const owner = await localAuth('signInWithPassword', email);
  const other = await localAuth('signUp', 'lain-' + email);
  const path = notesUrl + '/' + owner.localId + '/notes/current';
  assert.equal((await fetch(path)).status, 403);
  assert.equal((await fetch(path, { headers: { Authorization: 'Bearer ' + owner.idToken } })).status, 200);
  const otherHeaders = { Authorization: 'Bearer ' + other.idToken };
  assert.equal((await fetch(path, { headers: otherHeaders })).status, 403);
  assert.equal((await fetch(path, {
    method: 'PATCH',
    headers: { ...otherHeaders, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: { schemaVersion: { integerValue: '1' }, payload: { stringValue: '{}' } } }),
  })).status, 403);

  await desktop.goto(origin + '/akun');
  await desktop.getByRole('button', { name: 'Keluar', exact: true }).click();
  await desktop.getByRole('heading', { name: 'Masuk', exact: true }).waitFor();
  await desktop.goto(origin + '/belanja');
  await desktop.getByText('Catatan tamu', { exact: true }).waitFor();
  assert.equal(await desktop.getByText('Catatan akun', { exact: true }).count(), 0);
  console.log('Lulus: daftar, login, reset, logout, sinkronisasi lintas perangkat, migrasi tamu, dan aturan akses antar akun.');
} finally {
  await browser.close();
}
