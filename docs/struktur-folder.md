# Struktur folder

Folder kosong memakai `.gitkeep` agar tercatat di Git.

| Lokasi | Kegunaan |
| --- | --- |
| `src/app/` | Susunan halaman dan navigasi |
| `src/components/` | Komponen bersama seperti tombol dan kartu resep |
| `src/features/recipes/` | Pencarian, filter, dan detail resep |
| `src/features/recommendations/` | Pemeringkatan kecocokan bahan |
| `src/features/favorites/` | Koleksi resep favorit |
| `src/features/pantry/` | Catatan bahan di rumah |
| `src/features/shopping-list/` | Daftar belanja |
| `src/lib/` | Pembaca data dan penyimpanan lokal |
| `src/types/` | Tipe data TypeScript |
| `src/workers/` | Perhitungan rekomendasi di luar thread tampilan |
| `src/styles/` | Warna, tipografi, dan gaya global |
| `public/brand/` | Logo lengkap, ikon transparan, dan ikon aplikasi |
| `public/data/` | Hasil ekspor data yang siap dibaca browser |
| `data/raw/` | Salinan dataset asli, tidak diubah |
| `data/processed/` | Dataset hasil pembersihan |
| `notebooks/` | Eksperimen dan evaluasi |
| `scripts/` | Pengolahan, validasi, dan ekspor data |
| `docs/diagrams/` | ERD, alur, dan sumber diagram |
| `docs/design/` | Identitas visual dan rancangan tampilan |

Dataset mentah dan hasil pengolahan diabaikan oleh Git. Hanya hasil ekspor yang sudah diperiksa sumber dan izin penggunaannya yang ditempatkan di `public/data/`.

Perintah instalasi dan menjalankan web tersedia di [README](../README.md).
