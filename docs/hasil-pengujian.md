# Catatan uji

Uji terakhir pada 4 Desember 2026 di Windows, dengan Chrome 158.0.8127.89, Node.js 24.22.3, npm 11.19.1, dan Python 3.15.2.

- `npm test` — 5 tes lulus, termasuk validasi katalog, alias, filter, urutan hasil, pembanding skor Python dan JavaScript, serta format cadangan.
- `npm run build` — lulus. Vite mencatat peringatan `use client` dari dependensi.
- `node scripts/browser-check.mjs` — lulus di build lokal. Tidak ada error JavaScript atau respons aset gagal pada alur normal.

## Yang dicoba di Chrome

1. Cari dua bahan memakai Enter dan Escape, ubah urutan hasil, aktifkan filter, lalu buka detail dan kembali ke hasil. Coba juga membuka URL detail langsung dan pindah langkah di mode memasak.
2. Simpan resep, isi dapur, dan daftar belanja. Muat ulang halaman. Coba tambah satu bahan dari resep, tandai item belanja, hapus, lalu urungkan.
3. Ekspor dan impor cadangan. Coba file impor rusak, catatan browser rusak, dan manifest yang gagal dimuat.

Beranda dan detail tidak melebar keluar layar pada 360, 390, 768, 1024, dan 1440 px. Logo navbar diperiksa pada ukuran HP dan desktop. Uji beranda juga mencakup tombol bahan cepat dan filter kategori yang tetap aktif setelah kembali dari detail. Tes Chrome juga memeriksa bahwa gambar ilustrasi tampil di kartu dan detail. Tes data juga memeriksa kategori yang sempat hilang setelah bahan satu baris dipecah. Favicon dan ikon 48, 180, 192, dan 512 px diperiksa sebagai PNG dengan alpha.

[Beranda desktop](screenshots/beranda-desktop.png) · [Beranda ponsel](screenshots/beranda-ponsel.png) · [Hasil cari](screenshots/hasil.png) · [Detail](screenshots/detail.png) · [Favorit kosong](screenshots/favorit-kosong.png)

## Catatan hasil cari

- Ayam + bawang putih menghasilkan Ayam Taliwang, Sate Ayam Madura, dan Rendang Ayam di tiga posisi pertama.
- Tempe + cabai rawit menempatkan Sambal Goreng Tempe di atas. Telur + tahu menempatkan Gulai Cumi Isi Tahu di atas, meski pengguna masih perlu cumi. Jumlah bahan tambahan bisa jadi alasan memilih urutan lain.
- Kangkung + wortel memberi 6 hasil dan kencur memberi 13. Garam + minyak goreng, kueri kosong, dan filter yang menolak semua bahan pilihan memberi 0 hasil.

Pemeriksaan ini melihat jumlah bahan yang cocok dan bahan tambahan di tiga hasil teratas. Precision@K belum dihitung karena belum ada label relevansi independen.

## Ukuran build lokal

Dalam pengukuran awal sebelum penambahan foto, beranda membuat 10 request. Build dengan foto berukuran 297,03 kB JS (94,20 kB gzip), 12,55 kB CSS (3,68 kB gzip), dan katalog 458.448 byte (72.365 byte gzip). Dari 100 kali pengulangan di Node.js, rata-rata parsing katalog 2,18 ms dan pencarian yang memberi hasil 0,12–0,23 ms. Mesin pencarian masih cukup dijalankan di thread utama pada ukuran data ini.

Tes browser yang sama juga lulus di [situs produksi](https://temu-lauk.vercel.app) pada 4 Desember 2026. Akses langsung ke detail berhasil dan Chrome tidak mencatat error JavaScript.

Browser lain, pembaca layar, waktu dan memori pada perangkat fisik, serta kompresi server belum diuji.
