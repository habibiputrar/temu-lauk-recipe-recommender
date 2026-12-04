# Temu Lauk

Temu Lauk membantu mencari resep masakan Indonesia dari bahan yang tersedia di rumah. Pilih bahan, lihat resep yang cocok, lalu ikuti langkah memasaknya.

Proyek ini masih dalam tahap perancangan. Repo berisi struktur folder, aset logo, dan rancangan aplikasi. Dataset dan aplikasi web belum ditambahkan.

## Isi repo

| Folder | Isi |
| --- | --- |
| `src/` | Tempat kode aplikasi web |
| `public/` | Logo, ikon, dan data yang akan dibaca aplikasi |
| `data/` | Dataset asli dan hasil pengolahan |
| `notebooks/` | Eksperimen rekomendasi dan evaluasi |
| `scripts/` | Pengolahan dan ekspor data |
| `docs/` | Rancangan fitur, ERD, alur, dan catatan desain |

## Rancangan

[Struktur folder](docs/struktur-folder.md) · [Fitur aplikasi](docs/rancangan-aplikasi.md) · [ERD](docs/diagrams/ERD.md) · [Kamus data](docs/kamus-data.md) · [Alur penggunaan](docs/diagrams/alur-aplikasi.md)

Web direncanakan memakai React, TypeScript, dan Vite. Resep disiapkan sebagai data statis. Favorit, isi dapur, dan daftar belanja disimpan di browser pengguna.

Rekomendasi akan membandingkan bahan pengguna dengan bahan resep. Kecocokan bahan menjadi baseline, kemudian dibandingkan dengan TF-IDF dan cosine similarity. Hasilnya belum diuji.
