# Catatan uji

Uji terakhir pada 4 Desember 2026 di Windows, dengan Chrome 158.0.8127.89, Node.js 24.22.3, npm 11.19.1, dan Python 3.15.2.

- `npm test` meluluskan 12 tes, termasuk validasi katalog, alias, filter, urutan hasil, pembanding skor Python dan JavaScript, serta format cadangan.
- `npm run build` lulus. Vite mencatat peringatan `use client` dari dependensi.
- `node scripts/browser-check.mjs` lulus di build lokal. Tidak ada error JavaScript atau respons aset gagal pada alur normal.

## Yang dicoba di Chrome

1. Cari dua bahan memakai Enter dan Escape, ubah urutan hasil, aktifkan filter, lalu buka detail dan kembali ke hasil. Coba juga membuka URL detail langsung dan pindah langkah di mode memasak.
2. Simpan resep, isi dapur, dan daftar belanja. Muat ulang halaman. Coba tambah satu bahan dari resep, tandai item belanja, hapus, lalu urungkan.
3. Ekspor dan impor cadangan. Coba file impor rusak, catatan browser rusak, dan manifest yang gagal dimuat.

Beranda dan detail tidak melebar keluar layar pada 360, 390, 768, 1024, dan 1440 px. Logo navbar diperiksa pada ukuran HP dan desktop. Uji beranda juga mencakup tombol bahan cepat dan filter kategori yang tetap aktif setelah kembali dari detail. Tes Chrome juga memeriksa foto Sate Ayam Madura beserta atribusinya, serta kartu Avocado Coffee yang menampilkan status foto belum tersedia. Tes data juga memeriksa kategori yang sempat hilang setelah bahan satu baris dipecah. Favicon dan ikon 48, 180, 192, dan 512 px diperiksa sebagai PNG dengan alpha.

Tema gelap diuji setelah refresh dan saat pindah halaman di HP. Tab kategori bisa digeser tanpa membuat halaman melebar. Escape menutup saran bahan di panel filter, dan pilihan filter tetap berlaku setelah panel ditutup.

[Desktop terang](screenshots/beranda-desktop.png) · [HP terang](screenshots/beranda-ponsel.png) · [Desktop gelap](screenshots/beranda-gelap-desktop.png) · [HP gelap](screenshots/beranda-gelap-ponsel.png) · [Panel filter](screenshots/filter-resep.png) · [Hasil cari](screenshots/hasil.png) · [Detail](screenshots/detail.png) · [Favorit kosong](screenshots/favorit-kosong.png)

Uji fitur terbaru mencakup pencarian nama, batas bahan tambahan, dan lanjutan mode memasak setelah refresh pada tab yang sama.

## Tanya Resep

Tes membandingkan hasil chat dengan mesin rekomendasi yang sama. Percakapan mempertahankan bahan saat pengguna menambah tahu, menghindari santan, mengubah urutan, meminta pilihan berikutnya, dan membuka resep kedua. Pencarian baru memulai percakapan kosong. Aturan sederhana mengikuti nama bahan dan sinonim dari katalog. Tingkat pedas, gizi, dan durasi belum menjadi filter.

## Catatan hasil cari

Jalankan `node scripts/evaluate-recommendations.mjs` untuk membandingkan tiga metode di katalog yang sama. Enam kueri punya resep acuan yang dipilih dari judul dan daftar bahan. Hit@3 menghitung kueri yang punya resep acuan di tiga teratas. MRR memberi bobot lebih tinggi pada resep acuan yang muncul lebih awal.

| Metode | Hit@3 | MRR |
| --- | --- | --- |
| Proporsi bahan cocok | 4/6 | 0,616 |
| TF-IDF dengan kecocokan persis | 5/6 | 0,767 |
| TF-IDF dengan variasi bahan dan aturan judul | 6/6 | 1,000 |

Untuk ayam + santan, resep acuan pertama naik dari peringkat 10 ke 1 pada versi yang dipakai aplikasi. Telur + tahu menempatkan Tahu Campur Lamongan di peringkat 1. Perkedel Kentang tercatat memakai telur lagi setelah bagian dalam tanda kurung dipertahankan saat ekspor.

Enam kueri ini dipakai untuk mengecek regresi dan dipilih dari kasus yang diperiksa saat pengembangan. Angkanya belum mewakili akurasi pada pengguna atau kueri lain. [Skrip dan resep acuan](../scripts/evaluate-recommendations.mjs)

## Ukuran build lokal

Dalam pengukuran awal sebelum penambahan foto, beranda membuat 10 request. Build dengan foto berukuran 297,03 kB JS (94,20 kB gzip), 12,55 kB CSS (3,68 kB gzip), dan katalog 458.448 byte (72.365 byte gzip). Dari 100 kali pengulangan di Node.js, rata-rata parsing katalog 2,18 ms dan pencarian yang memberi hasil 0,12–0,23 ms. Mesin pencarian masih cukup dijalankan di thread utama pada ukuran data ini.

Tes browser yang sama juga lulus di [situs produksi](https://temu-lauk.vercel.app) pada 4 Desember 2026. Akses langsung ke detail berhasil dan Chrome tidak mencatat error JavaScript.

Browser lain, pembaca layar, waktu dan memori pada perangkat fisik, serta kompresi server belum diuji.
