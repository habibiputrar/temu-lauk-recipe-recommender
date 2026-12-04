# ERD Temu Lauk

ERD ini menunjukkan hubungan logis data resep dan catatan pengguna. Ini bukan rancangan database server. Resep diekspor sebagai file statis, sedangkan favorit, isi dapur, dan daftar belanja disimpan di browser.

![ERD Temu Lauk](ERD.svg)

[Unduh PNG](ERD.png) · [Sumber Graphviz](ERD.dot)

```mermaid
erDiagram
    RECIPE ||--|{ RECIPE_INGREDIENT : memiliki
    INGREDIENT ||--o{ RECIPE_INGREDIENT : digunakan
    RECIPE ||--|{ RECIPE_STEP : memiliki
    RECIPE ||--o| FAVORITE : disimpan
    INGREDIENT ||--o| PANTRY_ITEM : dicatat
    INGREDIENT |o--o{ SHOPPING_ITEM : dirujuk

    RECIPE {
        string id PK
        string title
        string category
        string sourceUrl
        string imageUrl
    }
    INGREDIENT {
        string id PK
        string name
        string_array aliases
    }
    RECIPE_INGREDIENT {
        string recipeId PK,FK
        int position PK
        string ingredientId FK
        string quantityText
        string originalText
    }
    RECIPE_STEP {
        string recipeId PK,FK
        int position PK
        string instruction
    }
    FAVORITE {
        string recipeId PK,FK
        datetime savedAt
    }
    PANTRY_ITEM {
        string ingredientId PK,FK
        string quantityText
        datetime updatedAt
    }
    SHOPPING_ITEM {
        string id PK
        string ingredientId FK
        string label
        string quantityText
        boolean checked
        datetime createdAt
    }
```

Setiap resep valid memiliki sedikitnya satu baris bahan dan satu langkah. Pada satu perangkat, resep hanya dapat menjadi satu catatan favorit dan bahan hanya satu catatan isi dapur. Catatan belanja boleh tidak terhubung ke bahan baku jika pengguna mengetik kebutuhan bebas.

Keterangan atribut opsional dan bentuk file ekspor ada di [kamus data](../kamus-data.md). Tidak ada entitas akun karena sinkronisasi antarperangkat belum direncanakan untuk versi awal.
