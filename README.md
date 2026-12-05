# Temu Lauk

Temu Lauk membantu mencari resep masakan Indonesia dari bahan yang ada di rumah. Pilih bahan, lihat apa yang masih kurang, lalu buka resepnya. Favorit, Isi Dapur, dan daftar Belanja tersimpan di browser untuk tamu. Pengguna yang masuk dapat menyinkronkan catatan ke akun.

[Buka Temu Lauk](https://temu-lauk.vercel.app)

## Menjalankan proyek

Pakai Node.js 22.12+ atau 24.

```sh
npm ci
npm run dev
```

Pakai `npm run build` untuk membuat folder `dist/` dan `npm run preview` untuk mencobanya. Kalau PowerShell memblokir skrip npm, pakai `npm.cmd`. Python diperlukan untuk mengolah data dan menjalankan tes pembanding.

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

## Dokumentasi

Aplikasi memakai 160 resep dari dataset LorthGyu yang berlisensi MIT. [Dataset](https://huggingface.co/datasets/LorthGyu/indonesian-recipes) · [Atribusi](public/data/NOTICE.txt)

- [Notebook pengolahan dan pengujian data](notebooks/pengolahan-dan-pengujian-data.ipynb)
- [Data resep dan cara ekspor](docs/sumber-data.md)
- [Pembagian kerja dua minggu](docs/progres-implementasi.md)
- [Catatan uji dan screenshot](docs/hasil-pengujian.md)
- [Struktur folder](docs/struktur-folder.md) · [Kamus data](docs/kamus-data.md) · [ERD](docs/diagrams/ERD.md)
