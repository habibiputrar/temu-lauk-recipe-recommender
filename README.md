# Temu Lauk

Temu Lauk membantu mencari resep masakan Indonesia dari bahan yang tersedia di rumah. Pilih bahan, saring yang ingin dihindari, lalu buka resep dan ikuti langkah memasaknya.

Simpan resep favorit, catat isi dapur, dan susun daftar belanja dari resep atau bahan pilihanmu. Catatan tersimpan di browser ini dan bisa dicadangkan sebagai file JSON.

## Jalankan di komputer

Gunakan Node.js 22.12+ atau 24. Python diperlukan untuk ekspor dataset dan uji kesetaraan model.

```sh
npm ci
npm run dev
```

Jalankan `npm run build` untuk menghasilkan `dist/`. Periksa hasilnya dengan `npm run preview`. Di Windows PowerShell yang membatasi skrip, gunakan `npm.cmd`.

## Data dan dokumentasi

Resep bersumber dari dataset Resep Masakan Indonesia oleh LorthGyu, dengan lisensi MIT yang dinyatakan penerbit. [Dataset sumber](https://huggingface.co/datasets/LorthGyu/indonesian-recipes) · [Atribusi](public/data/NOTICE.txt)

- [Sumber data dan cara ekspor](docs/sumber-data.md)
- [Hasil pengujian](docs/hasil-pengujian.md)
- [Progres implementasi](docs/progres-implementasi.md)
- [Struktur folder](docs/struktur-folder.md) · [Kamus data](docs/kamus-data.md) · [ERD](docs/diagrams/ERD.md)
