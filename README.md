# Temu Lauk

Temu Lauk membantu mencari inspirasi masakan berdasarkan bahan yang tersedia di rumah. Pengguna memilih bahan, melihat rekomendasi resep, dan menyimpan resep favorit.

Proyek sedang dalam tahap perancangan. Aplikasi, dataset, dan model rekomendasi belum tersedia.

## Dokumentasi

- [Struktur folder](docs/struktur-folder.md)
- [Rancangan aplikasi](docs/rancangan-aplikasi.md)
- [ERD](docs/diagrams/ERD.md)
- [Kamus data](docs/kamus-data.md)
- [Alur aplikasi](docs/diagrams/alur-aplikasi.md)

## Rencana implementasi

Web menggunakan React, TypeScript, dan Vite. Data resep disiapkan sebagai JSON sebelum deployment. Pencarian dan pemeringkatan resep berjalan di browser, sedangkan koleksi disimpan menggunakan localStorage.

Pemeringkatan awal memakai kecocokan bahan. TF-IDF dan cosine similarity disiapkan sebagai eksperimen pembanding setelah dataset tersedia. Hasil evaluasi akan dicatat berdasarkan eksperimen yang benar-benar dijalankan.
