# Temu Lauk

Temu Lauk mencari resep masakan Indonesia dari bahan yang tersedia di rumah. Masukkan bahan, lihat resep yang cocok, lalu cek apa yang masih perlu dibeli.

**Demo:** [Temu Lauk di Vercel](https://temu-lauk.vercel.app/)

## Fitur

- **Cari Resep.** Pilih bahan, cari nama hidangan, hindari bahan tertentu, atau urutkan hasil berdasarkan tambahan bahan paling sedikit.
- **Tanya Resep.** Cari lewat percakapan bahasa Indonesia, misalnya “Aku punya ayam dan tahu, tanpa santan”. Pencarian memakai katalog dan mesin rekomendasi yang sama dengan halaman utama. Percakapan dikenali lewat pola kalimat dan alias bahan.
- **Isi Dapur, Favorit, dan Belanja.** Simpan bahan dan resep, lalu tambahkan bahan yang kurang ke daftar belanja. Catatan tamu disimpan di browser. Pengguna yang masuk bisa menyinkronkan catatan melalui akun.
- **Detail dan mode memasak.** Lihat bahan yang diperlukan dan ikuti langkah memasak satu per satu. Aplikasi mendukung tema terang dan gelap.

## Menjalankan secara lokal

Siapkan Node.js 22.12+ atau 24. Python diperlukan jika ingin mengolah dataset dan menjalankan tes pembanding.

```sh
npm ci
npm run dev
```

Buka alamat yang ditampilkan oleh Vite. Jika PowerShell memblokir skrip npm, jalankan perintah dengan `npm.cmd`.

| Perintah | Fungsi |
| --- | --- |
| `npm run typecheck` | Memeriksa tipe TypeScript |
| `npm test` | Menjalankan tes data, rekomendasi, chat, dan foto |
| `npm run build` | Membuat build produksi di `dist/` |
| `npm run preview` | Membuka pratinjau build produksi |

## Data dan pemeringkatan

Katalog berisi **160 resep** dan **369 bahan unik**. Setiap resep punya gambar. Enam gambar diberi label **Ilustrasi** karena kecocokan hidangan atau variannya belum terverifikasi. Sumber gambar tersedia di halaman detail jika tercatat. [Sumber dan atribusi data](docs/sumber-data.md)

Hasil diperingkat dengan TF-IDF dan cosine similarity bersama jumlah bahan cocok, alias, dan kecocokan judul. Angka pada kartu menunjukkan jumlah bahan yang tersedia dan bahan yang masih kurang. [Notebook pengolahan dan pengujian](notebooks/pengolahan-dan-pengujian-data.ipynb)

## Mengaktifkan akun Firebase

1. Siapkan aplikasi web Firebase dengan metode masuk Email/Password dan database Cloud Firestore.
2. Terapkan aturan dari repositori dengan `firebase deploy --only firestore:rules --project ID_PROYEK`.
3. Salin konfigurasi aplikasi web sebagai JSON satu baris ke `VITE_FIREBASE_CONFIG` di `.env.local` atau di pengaturan environment Vercel. Biarkan `VITE_FIREBASE_EMULATORS` kosong atau bernilai `false` pada saat build produksi.
4. Tambahkan domain aplikasi ke daftar domain yang diizinkan di Firebase Authentication, lalu buat build baru.

Untuk uji lokal, jalankan emulator Auth dan Firestore dengan `firebase emulators:start --only auth,firestore --project demo-temu-lauk`. Jalankan Vite pada port 4177 dengan `VITE_FIREBASE_EMULATORS=true` dan konfigurasi web demo berikut.

```json
{"projectId":"demo-temu-lauk","apiKey":"demo-key","authDomain":"demo-temu-lauk.firebaseapp.com","appId":"1:123:web:abc"}
```

Jalankan `node scripts/account-browser-check.mjs` saat kedua proses aktif. Tes memakai dua konteks browser dan akun sementara di emulator.

## Dokumentasi proyek

- [Cara menjalankan notebook](notebooks/README.md)
- [Folder data dan hasil audit](data/README.md)
- [Katalog produksi](public/data/README.md)
- [Skrip dan perintah uji](scripts/README.md)
- [Struktur folder](docs/struktur-folder.md) | [Kamus data](docs/kamus-data.md) | [ERD](docs/diagrams/ERD.md)
- [Catatan pengujian](docs/hasil-pengujian.md) | [Progres implementasi](docs/progres-implementasi.md)
