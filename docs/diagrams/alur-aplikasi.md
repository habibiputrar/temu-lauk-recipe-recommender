# Alur penggunaan

Rancangan alur pencarian resep:

```mermaid
flowchart TD
    A["Pilih bahan"] --> B["Normalisasi pilihan"]
    B --> C["Hitung dan urutkan kecocokan"]
    C --> D{"Ada hasil yang sesuai?"}
    D -->|Ya| E["Tampilkan resep dan kecocokan bahan"]
    D -->|Tidak| F["Tampilkan pesan tanpa hasil"]
    F --> A
    E --> G["Buka detail resep"]
    G --> H["Baca bahan dan langkah memasak"]
    H --> I["Simpan favorit atau catat belanja"]
```

Rekomendasi mengambil resep yang tersedia pada data. Catatan pengguna disimpan di browser, sedangkan resep tidak diubah oleh tindakan menyimpan favorit.
