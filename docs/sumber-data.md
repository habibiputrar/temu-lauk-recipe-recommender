# Sumber data

Data resep diambil dari file `data/train.jsonl` milik LorthGyu pada 4 Desember 2026. Penerbit mencantumkan lisensi MIT. Revisi yang dipakai adalah `f173142517ea6dbe5dd13f2b64116047c6aa5ba9`. [Dataset](https://huggingface.co/datasets/LorthGyu/indonesian-recipes) · [Metadata](https://huggingface.co/api/datasets/LorthGyu/indonesian-recipes) · [Atribusi](../public/data/NOTICE.txt)

Repositori ricotandrio menunjuk ke dataset Kaggle canggih. Izin distribusi ulang teks resep dari sumber asal kedua kandidat belum dapat dikonfirmasi. [Repositori kandidat](https://github.com/ricotandrio/indonesian-food-recipes/blob/master/dataset/info.md) · [Dataset Kaggle](https://www.kaggle.com/datasets/canggih/indonesian-food-recipes)

## Isi file

Berkas JSONL UTF-8 berukuran 168.233 byte. Isinya 160 baris berbahasa Indonesia dengan kolom `id`, `name`, `category`, `ingredients`, `steps`, `difficulty`, `time_minutes`, dan `region`. Pembacaan hanya memakai berkas `train.jsonl`. Hitungan 320 baris pada halaman sumber mencakup berkas pembagian lain.

Semua 160 resep memiliki judul, bahan, langkah, dan ID unik. Ekspor memuat 96 masakan utama, 16 pembuka, 24 kue dan camilan, serta 24 minuman, dengan 369 identitas bahan. Lima baris alat dikeluarkan dari bahan. Durasi, tingkat kesulitan, dan daerah asal belum divalidasi dan tidak ditampilkan. Berkas tidak menyediakan foto atau URL resep per baris, sehingga detail menautkan ke revisi dataset. Foto hidangan dipasangkan lewat ID resep dan dikurasi terpisah dari data resep.

Saat ekspor, spasi dibersihkan dan isi langkah masak dipertahankan. Baris kelompok seperti bumbu halus dipecah berdasarkan struktur sumber, dan `sourceLine` menyimpan baris asal jika berubah. Audit menandai 33 nama untuk tinjauan lanjutan, terutama bahan alternatif dan frasa majemuk. Pemisah di dalam tanda kurung dipertahankan, misalnya takaran telur pada Perkedel Kentang. Nama tidak otomatis digabung ketika maknanya belum jelas. Resep dari penerbit belum diuji dengan memasak ulang.

Foto hero dibuat dengan ImageGen untuk dekorasi beranda. Seluruh 160 resep memiliki gambar. Sebanyak 83 foto dari Wikimedia Commons mencantumkan sumber dan lisensi di detail resep. Foto Avocado Coffee dan 76 gambar tambahan disediakan pengguna. Enam gambar tambahan diberi label Ilustrasi karena kecocokan hidangan atau variannya belum terverifikasi. Tautan sumber gambar tambahan tersedia di detail resep. Izin penggunaan ulang dari sumber tersebut belum diverifikasi. [Daftar sumber foto](../src/features/recipes/photos.ts) Berkas font Bricolage Grotesque dan Plus Jakarta Sans dihosting bersama aplikasi dengan dokumen OFL masing-masing.

## Ulangi ekspor

```sh
curl -fL https://huggingface.co/datasets/LorthGyu/indonesian-recipes/resolve/f173142517ea6dbe5dd13f2b64116047c6aa5ba9/data/train.jsonl -o data/raw/indonesian-recipes.jsonl
python scripts/prepare_dataset.py data/raw/indonesian-recipes.jsonl --out public/data --audit data/processed/audit.json --generated-at 2026-12-04
npm test
```

Manifest mencatat jumlah serta SHA-256 berkas sumber dan katalog. ID resep memakai ID numerik dari revisi sumber dengan awalan `idr-`. ID bahan berasal dari hash nama baku. Berkas mentah dan audit pengolahan tetap di luar Git.

## Rekomendasi

Baseline menghitung proporsi bahan unik yang cocok. TF-IDF memakai frekuensi biner, IDF `ln((1 + N) / (1 + df)) + 1`, normalisasi L2, dan cosine similarity. Katalog menyimpan resep, daftar term melalui baris bahan, IDF, dan norma resep. Browser membentuk vektor kueri dari kosakata yang sama.

Kandidat harus cocok dengan sedikitnya satu bahan yang bukan persediaan dasar seperti garam, air, minyak goreng, atau gula pasir. Resep dengan bahan yang dihindari dikeluarkan. Urutan awal mendahulukan jumlah bahan pilihan yang cocok dan penyebutan bahan itu di judul. Di antara resep yang sama-sama menyebut bahan pilihan di judul, resep dengan lebih sedikit kebutuhan tambahan naik lebih dulu. Cosine, kebutuhan tambahan, judul, dan ID memecahkan seri yang tersisa. Pilihan umum seperti santan dapat mencakup santan kental dan encer. Pilihan spesifik tetap sesuai jenisnya. Urutan alternatif mendahulukan jumlah tambahan. Hitungan yang ditampilkan memakai bahan unik termasuk persediaan dasar.

Skor Python dan JavaScript dibandingkan di tes. Contoh tiga hasil teratas ada di catatan uji. Precision@K belum dihitung karena belum ada penilaian relevansi independen. [Hasil pengujian](hasil-pengujian.md)
