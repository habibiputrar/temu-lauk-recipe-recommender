# Kamus data

Model ini menjelaskan kontrak data yang dipakai aplikasi. Tanda `?` berarti boleh kosong. Semua ID berupa string stabil, bukan posisi baris yang berubah setelah pengurutan.

| Entitas | Atribut | Keterangan |
| --- | --- | --- |
| Recipe | id | Kunci resep |
| Recipe | title | Nama masakan |
| Recipe | category? | Kategori dari sumber yang sudah diperiksa |
| Recipe | sourceUrl? | Tautan resep asal |
| Recipe | imageUrl? | Gambar dengan izin penggunaan yang jelas |
| Ingredient | id | Kunci bahan baku |
| Ingredient | name | Nama bahan yang dinormalisasi |
| Ingredient | aliases | Daftar sinonim yang sudah ditinjau |
| RecipeIngredient | recipeId, position | Kunci gabungan; satu baris bahan pada resep |
| RecipeIngredient | ingredientId | Rujukan bahan baku |
| RecipeIngredient | quantityText | Takaran asli, misalnya “secukupnya” |
| RecipeIngredient | originalText | Teks bahan setelah pembersihan spasi |
| RecipeIngredient | sourceLine? | Baris sumber jika teks bahan dipisah dari satu kelompok |
| RecipeStep | recipeId, position | Kunci gabungan; posisi dimulai dari 1 |
| RecipeStep | instruction | Isi langkah memasak |
| Favorite | recipeId | Kunci sekaligus rujukan resep |
| Favorite | savedAt | Waktu penyimpanan berformat ISO 8601 |
| PantryItem | ingredientId | Kunci sekaligus rujukan bahan |
| PantryItem | quantityText? | Catatan jumlah, bukan dasar hitung otomatis |
| PantryItem | updatedAt | Waktu perubahan |
| ShoppingItem | id | Kunci catatan belanja |
| ShoppingItem | ingredientId? | Rujukan bahan jika dikenali |
| ShoppingItem | label | Nama yang tetap ditampilkan untuk catatan bebas |
| ShoppingItem | quantityText? | Catatan jumlah |
| ShoppingItem | checked | Penanda sudah dibeli |
| ShoppingItem | createdAt | Waktu pembuatan |

`RecipeIngredient` memakai posisi agar satu bahan tetap dapat muncul beberapa kali, misalnya pada adonan dan saus. Takaran belum dijumlahkan otomatis karena satuan dan teks bebas belum tentu sebanding.

## Bentuk ekspor

Manifest menunjuk ke katalog berversi. Bahan dan langkah ditanam sebagai array pada tiap resep. Indeks menyimpan IDF dan norma, sedangkan bahan resep menyediakan representasi jarang.

Indeks rekomendasi memuat `schemaVersion`, versi dataset, kosakata, IDF, dan vektor jarang yang merujuk ID resep. Tokenisasi serta normalisasi harus sama antara proses Python dan perhitungan di browser.

## Penyimpanan pengguna

| Kunci | Isi |
| --- | --- |
| `temulauk:notes:v1` | Envelope versi 1 dengan favorites, pantry, dan shoppingList |

Tidak ada tabel akun. Data pengguna berada di perangkatnya. Jika resep atau bahan dihapus pada pembaruan dataset, referensi lokal yang tidak ditemukan harus ditangani tanpa membuat halaman gagal.
