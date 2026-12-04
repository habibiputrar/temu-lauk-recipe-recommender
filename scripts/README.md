# Skrip

- `prepare_dataset.py` menyiapkan katalog, manifest, dan laporan audit dari berkas JSONL sumber.
- `npm test` memeriksa kontrak data, rekomendasi, dan cadangan, termasuk perbandingan dengan `reference_rank.py`.
- `node scripts/evaluate-recommendations.mjs` membandingkan tiga metode pada enam kueri dengan resep acuan.
- `node scripts/browser-check.mjs` menguji aplikasi yang sedang berjalan di `http://127.0.0.1:4173`. Gunakan `TEMULAUK_URL` untuk mengganti URL dan `TEMULAUK_BROWSER` untuk menunjuk ke instalasi Chrome lokal. Jika belum tersedia, instal Chromium milik Playwright dengan `npx playwright install chromium`.

[Sumber data](../docs/sumber-data.md) · [Hasil pengujian](../docs/hasil-pengujian.md)
