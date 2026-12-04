# Temu Lauk

Temu Lauk membantu mencari resep masakan Indonesia dari bahan yang ada di rumah. Pilih bahan, lihat apa yang masih kurang, lalu buka resepnya. Resep favorit, isi dapur, dan daftar belanja disimpan di browser. Catatan bisa diekspor dan diimpor lewat file JSON.

[Buka Temu Lauk](https://temu-lauk.vercel.app)

## Menjalankan proyek

Pakai Node.js 22.12+ atau 24.

```sh
npm ci
npm run dev
```

Pakai `npm run build` untuk membuat folder `dist/` dan `npm run preview` untuk mencobanya. Kalau PowerShell memblokir skrip npm, pakai `npm.cmd`. Python diperlukan untuk mengolah data dan menjalankan tes pembanding.

## Dokumentasi

Aplikasi memakai 160 resep dari dataset LorthGyu yang berlisensi MIT. [Dataset](https://huggingface.co/datasets/LorthGyu/indonesian-recipes) · [Atribusi](public/data/NOTICE.txt)

- [Data resep dan cara ekspor](docs/sumber-data.md)
- [Pembagian kerja dua minggu](docs/progres-implementasi.md)
- [Catatan uji dan screenshot](docs/hasil-pengujian.md)
- [Struktur folder](docs/struktur-folder.md) · [Kamus data](docs/kamus-data.md) · [ERD](docs/diagrams/ERD.md)
