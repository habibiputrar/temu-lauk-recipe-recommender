# Katalog yang dibaca aplikasi

| Berkas | Isi |
| --- | --- |
| `manifest.json` | Versi data, nama berkas katalog, jumlah resep, revisi sumber, dan checksum SHA-256 |
| `catalog-854b3305eda43673.json` | 160 resep, 369 identitas bahan, alias, bobot IDF, serta norma vektor resep |
| `NOTICE.txt` | Atribusi dan lisensi dataset sumber |

Aplikasi mengambil nama katalog dari manifest. Saat memperbarui data, jalankan skrip ekspor agar manifest dan katalog dibuat bersama. [Cara ekspor](../../docs/sumber-data.md) | [Skrip ekspor](../../scripts/prepare_dataset.py)

Foto hidangan diambil dari aset di `public/food/hidangan/` menggunakan ID resep. [Daftar foto dan atribusi](../../src/features/recipes/photos.ts)
