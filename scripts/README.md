# Skrip proyek

Jalankan perintah di bawah dari folder utama repositori.

| Perintah | Tujuan |
| --- | --- |
| `npm test` | Menguji kontrak katalog, rekomendasi, Tanya Resep, foto, dan format cadangan |
| `npm run typecheck` | Memeriksa tipe TypeScript |
| `npm run build` | Memeriksa tipe dan menghasilkan build di `dist/` |
| `python scripts/prepare_dataset.py --help` | Melihat argumen untuk ekspor katalog, manifest, dan audit |
| `node scripts/evaluate-recommendations.mjs` | Membandingkan baseline, TF-IDF, dan metode aplikasi pada enam kueri acuan |

`reference_rank.py` dipanggil oleh tes untuk membandingkan hasil cosine dengan implementasi Python. Evaluasi enam kueri melaporkan Hit@3 dan MRR pada sampel regresi.

## Uji di browser

Setelah build, jalankan `npm run preview` di terminal pertama. Buka terminal kedua untuk menjalankan tes berikut.

```sh
npx playwright install chromium
node scripts/browser-check.mjs
node scripts/chat-browser-check.mjs
```

Kedua skrip memakai `http://127.0.0.1:4173` secara default. Atur `TEMULAUK_URL` untuk menguji URL lain atau `TEMULAUK_BROWSER` jika memakai Chrome yang sudah terpasang. Skrip uji antarmuka menyimpan screenshot di `data/processed/screenshots/`, kecuali `TEMULAUK_SCREENSHOTS` diatur ke lokasi lain.

[Notebook pengolahan data](../notebooks/pengolahan-dan-pengujian-data.ipynb) | [Catatan pengujian](../docs/hasil-pengujian.md)
