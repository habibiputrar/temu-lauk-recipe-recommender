# Data Temu Lauk

Katalog memakai 160 resep dari berkas `train.jsonl` milik LorthGyu. Versi yang dipakai tercatat di manifest dan menghasilkan 369 bahan unik. [Dataset sumber](https://huggingface.co/datasets/LorthGyu/indonesian-recipes) | [Atribusi](../public/data/NOTICE.txt)

| Lokasi | Isi |
| --- | --- |
| `raw/` | Berkas sumber sebelum pemrosesan |
| `processed/` | Audit, percobaan ekspor, dan keluaran pengujian lokal |
| `../public/data/` | Manifest dan katalog yang dibaca aplikasi |

Git menyimpan katalog publik. Isi `raw/` dan `processed/` diabaikan agar salinan sumber dan keluaran lokal tidak ikut di repositori.

Gunakan **Run All** di notebook untuk mengunduh sumber yang diperlukan, membuat ulang katalog, dan membandingkannya dengan versi publik. Notebook menulis hasil uji ke `processed/notebook/`. [Notebook pengolahan data](../notebooks/pengolahan-dan-pengujian-data.ipynb)

Foto disimpan di `public/food/hidangan/` dan dipasangkan ke ID resep melalui daftar foto. [Sumber data dan cara ekspor](../docs/sumber-data.md) | [Daftar foto](../src/features/recipes/photos.ts)
