# Notebook Temu Lauk

[Pengolahan dan pengujian data](pengolahan-dan-pengujian-data.ipynb) memuat hasil dari lima sel kode. Notebook membuka data sumber, membuat ulang katalog, memeriksa checksum, menjalankan contoh rekomendasi, dan menjalankan tes proyek.

## Menjalankan ulang

1. Siapkan Python 3.10+ dan Node.js 22.12+ atau 24. Pastikan perintah `python` tersedia di PATH untuk tes pembanding.
2. Jalankan `npm ci` dari folder proyek.
3. Buka notebook di Jupyter atau VS Code, pilih kernel Python, lalu klik **Run All**.

Jika berkas sumber belum ada, notebook mengunduh revisi yang tercatat di manifest. Katalog hasil regenerasi dan audit disimpan di `data/processed/notebook/`.

Notebook membandingkan baseline dengan TF-IDF untuk contoh telur dan tahu. Contoh lain menguji filter santan, urutan bahan tambahan, dan pencarian dengan persediaan dasar saja. Hasil tersimpan mencakup 160 resep dan 369 bahan unik. Precision@K belum dihitung karena belum ada penilaian relevansi independen untuk kumpulan kueri yang lebih luas.

[Sumber dan versi data](../docs/sumber-data.md) | [Skrip pengujian](../scripts/README.md)
