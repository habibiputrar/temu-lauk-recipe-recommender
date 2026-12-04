# Rancangan aplikasi

Temu Lauk mencari resep dari bahan yang dimasukkan pengguna. Fokus awalnya masakan sehari-hari, dengan informasi kecocokan bahan yang bisa diperiksa.

## Halaman

| Halaman | Fungsi |
| --- | --- |
| Cari resep | Memilih bahan, menghapus pilihan, dan melihat rekomendasi |
| Detail resep | Melihat bahan, sumber resep, dan urutan memasak |
| Favorit | Menyimpan dan membuka kembali resep |
| Isi dapur | Mencatat bahan yang tersedia |
| Daftar belanja | Mencatat kebutuhan dan menandai yang sudah dibeli |

## Perilaku pencarian

Nama bahan dinormalisasi agar ejaan yang setara dapat dicocokkan. Daftar sinonim harus diperiksa, bukan sekadar menghapus kata. Misalnya, bawang merah dan bawang putih tetap berbeda.

Hasil memperlihatkan bahan yang cocok dan bahan tambahan yang dibutuhkan. Bahan utama perlu dibedakan dari bumbu dasar agar hasil tidak didominasi resep yang hanya cocok pada garam atau minyak. Klasifikasi ini harus tersedia dari anotasi atau aturan yang ditinjau.

Jika tidak ada kecocokan yang memadai, tampilkan pemberitahuan dan minta pengguna menambah atau mengganti pilihan bahan. Jangan mengarang resep baru.

## Data dan penyimpanan

Resep dan indeks rekomendasi berupa file statis. Perhitungan berjalan di browser. Web Worker disiapkan jika diperlukan setelah kecepatan di ponsel diukur.

Favorit, isi dapur, dan daftar belanja disimpan secara lokal. Data tidak otomatis berpindah antarperangkat. Ekspor dan impor JSON tersedia untuk cadangan. Saat impor, struktur dan versi data harus divalidasi.

## Urutan pengerjaan

1. Periksa dataset, izin penggunaan, dan kelengkapan kolom.
2. Bersihkan data dan susun nama bahan baku.
3. Jalankan baseline kecocokan bahan dan eksperimen TF-IDF.
4. Buat pencarian serta detail resep dengan hasil pengolahan tersebut.
5. Tambahkan favorit, isi dapur, dan daftar belanja.
6. Uji tampilan serta kecepatan di ponsel, kemudian siapkan deployment.

Status implementasi dan verifikasi tersedia di [catatan progres](progres-implementasi.md).
