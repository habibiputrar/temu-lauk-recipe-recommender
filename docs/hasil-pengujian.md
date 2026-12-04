# Hasil pengujian

Uji dijalankan pada 4 Desember 2026 di Windows dengan Node.js 24.22.3, npm 11.19.1, Python 3.15.2, dan Chrome 158.0.8127.89.

| Pemeriksaan | Hasil |
| --- | --- |
| `npm test` | Lima tes lulus. Manifest, data, alias, deduplikasi, filter, ranking, skor Python/JS, dan validasi cadangan diperiksa. |
| `npm run build` | TypeScript dan build Vite lulus. Bundler memberi peringatan direktif `use client` dari dependensi. |
| `node scripts/browser-check.mjs` | Build lokal pada `vite preview` lulus. Tidak ada error JavaScript atau respons aset gagal pada alur normal. |
| PNG | Favicon 48×48, apple-touch-icon 180×180, serta ikon 192×192 dan 512×512 terdeteksi sebagai PNG dengan kanal alpha. |

Uji browser mencakup navigasi keyboard Enter dan Escape pada autocomplete, pencarian dua bahan, pengurutan, filter, kembali dari detail, URL detail langsung, favorit, mode memasak, penyimpanan setelah refresh, isi dapur, satu bahan belanja dari resep, checklist, penghapusan dengan urungkan, ekspor, impor valid, impor rusak, data lokal rusak, serta coba ulang ketika manifest gagal dimuat. Beranda dan detail tidak melebar keluar viewport pada 360, 390, 768, 1024, dan 1440 px.

Screenshot diperiksa untuk memastikan logo tidak terpotong. Kategori yang hilang saat pemecahan bahan diperbaiki dan kini diperiksa oleh tes data.

[Beranda desktop](screenshots/beranda-desktop.png) · [Beranda ponsel](screenshots/beranda-ponsel.png) · [Hasil](screenshots/hasil.png) · [Detail](screenshots/detail.png) · [Favorit kosong](screenshots/favorit-kosong.png)

## Kinerja

Beranda produksi lokal membuat 10 request awal. JavaScript sekitar 292,62 kB atau 92,71 kB gzip. CSS sekitar 10,56 kB atau 3,29 kB gzip. Katalog 458.448 byte atau 72.365 byte jika dikompresi dengan gzip Node. Angka gzip adalah ukuran hasil kompresi, sedangkan konfigurasi kompresi server produksi masih perlu diperiksa.

Rata-rata parsing 100 kali sekitar 2,18 ms di Node pada komputer ini. Rata-rata rekomendasi sekitar 0,12–0,23 ms per kueri yang menghasilkan kandidat, dari 100 pengulangan per kueri. Berdasarkan hasil ini, inferensi tetap di thread tampilan. Waktu dan memori pada perangkat fisik belum diukur.

## Pemeriksaan hasil rekomendasi

Rubrik pemeriksaan top-3 mendahulukan kecocokan kedua bahan yang diminta, kemudian kecocokan dengan salah satu bahan beserta kebutuhan tambahan. Pemeriksaan awal menemukan kueri ayam dan bawang putih menempatkan Ayam Taliwang, Sate Ayam Madura, dan Rendang Ayam di tiga posisi teratas. Tempe dan cabai rawit menempatkan Sambal Goreng Tempe di atas. Pada kueri telur dan tahu, Gulai Cumi Isi Tahu muncul pertama. Pengurutan berdasarkan kesamaan bahan masih bisa mendahulukan resep yang memakai bahan utama tambahan seperti cumi.

Kueri kangkung dan wortel mengembalikan enam kandidat. Kencur mengembalikan 13 kandidat. Garam dan minyak goreng, kueri kosong, serta filter yang mengecualikan semua bahan pilihan mengembalikan nol kandidat. Belum ada label relevansi independen untuk Precision@K.

## Belum diperiksa

Uji ini memakai satu engine browser. Audit dengan pembaca layar, pengukuran perangkat fisik, dan smoke test URL hosting publik masih belum dilakukan.
