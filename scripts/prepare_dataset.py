"""Export an audited local copy of the pinned Indonesian Recipes JSONL."""
import argparse
from collections import Counter
from datetime import date
import hashlib
import json
import math
from pathlib import Path
import re
import unicodedata

SOURCE = "https://huggingface.co/datasets/LorthGyu/indonesian-recipes"
REVISION = "f173142517ea6dbe5dd13f2b64116047c6aa5ba9"
CATEGORIES = {
    "makanan_utama": "Masakan utama", "pembuka": "Pembuka", "makanan_pembuka": "Pembuka",
    "minuman": "Minuman", "kue_camilan": "Kue dan camilan",
}
ALIASES = {
    "cabai": ["cabe"], "cabai merah": ["cabe merah"],
    "cabai merah keriting": ["cabe merah keriting", "cabai keriting", "cabe keriting"],
    "cabai rawit": ["cabe rawit"], "cabai rawit merah": ["cabe rawit merah"],
    "serai": ["sereh"], "lengkuas": ["laos"], "ayam": ["daging ayam", "dada ayam", "paha ayam", "ayam kampung"],
    "telur": ["telur ayam"], "tahu": ["tahu putih"], "tempe": ["tempe kedelai"],
    "daging sapi": ["sapi"], "daun jeruk": ["daun jeruk purut"],
    "minyak goreng": ["minyak untuk menggoreng", "minyak untuk menumis"],
    "garam": ["garam halus"], "gula pasir": ["gula putih"], "santan": ["santan kelapa"],
}
STAPLES = {"garam", "air", "air panas", "air dingin", "minyak", "minyak goreng", "gula pasir", "es batu"}
EXCLUDED = {"tusuk sate", "lidi", "tusuk gigi", "arang", "tusuk gigi atau lidi",
            "lidi atau sematan untuk mengikat"}
ALIASED = {alias: name for name, aliases in ALIASES.items() for alias in aliases}
QUANTITY = re.compile(
    r"^((?:\d+(?:[.,/]\d+)?(?:\s*[-–]\s*\d+(?:[.,/]\d+)?)?)(?:\s+\d+/\d+)?)"
    r"(?:\s*(sendok makan|sendok teh|sendok sayur|miligram|kilogram|gram|liter|sdm|sdt|kg|ml|cm|cc|gr|g|l|"
    r"siung|butir|buah|batang|lembar|ruas|potong|ikat|papan|bungkus|sachet|gelas|cangkir|ekor|iris|tetes|jumput|genggam|keping|bonggol|meter)\b)?\s+"
)
TRAILING = re.compile(r"\s+(secukupnya|seperlunya|sesuai selera)$")
PREP = re.compile(r",\s*(?:potong|iris|cincang|kupas|cuci|geprek|memarkan|sangrai|sisir|serut|haluskan|"
                  r"parut|untuk|campur|belah|buang|rendam|goreng|rebus|kukus|tiriskan|keruk|bersihkan|"
                  r"seduh|kocok|larutkan|siangi|petiki|ikat|bakar|diperas|dihaluskan|dipotong|dicincang)\b.*$")
VARIANTS = {
    "bawang putih": ["halus", "cincang", "geprek"],
    "bawang merah": ["iris", "halus", "cincang"],
    "tempe": ["potong dadu"], "tahu": ["putih", "potong dadu"],
    "ayam": ["utuh", "potong"], "daging sapi": ["has dalam", "sandung lamur"],
    "telur": ["ayam", "kocok lepas"], "kelapa parut": ["setengah tua", "muda"],
    "ketumbar": ["bubuk"], "merica": ["bubuk"], "kunyit": ["bubuk"],
}
GROUP = re.compile(r"^(?:bumbu [^:]+|pelengkap|rempah utuh|saus|sambal):\s*", re.I)
MEASURED_SEPARATOR = re.compile(r"(?:,\s*|\s+dan\s+|\s+\+\s+)(?=\d)", re.I)

def mask_parentheses(line):
    depth = 0
    masked = []
    for char in line:
        if char == "(":
            depth += 1
        masked.append(" " if depth else char)
        if char == ")" and depth:
            depth -= 1
    return "".join(masked)

def parts_of(line):
    group = GROUP.match(line)
    if group:
        line = line[group.end():]
    masked = mask_parentheses(line)
    preparation = PREP.search(masked.lower())
    end = preparation.start() if preparation and not group else len(line)
    separators = re.compile(r",\s+(?:dan\s+)?") if group else MEASURED_SEPARATOR
    start = 0
    pieces = []
    for match in separators.finditer(masked, 0, end):
        pieces.append(line[start:match.start()].strip())
        start = match.end()
    pieces.append(line[start:].strip())
    return [part for part in pieces if part]

def clean(value):
    return " ".join("".join(" " if unicodedata.category(c).startswith("C") else c for c in value).split()) if isinstance(value, str) else ""

def ingredient(line):
    name = unicodedata.normalize("NFKC", line).casefold().replace("±", "")
    name = re.sub(r"(?<=\d)⁄(?=\d)", "/", name)
    parts = QUANTITY.match(name)
    original_quantity = QUANTITY.match(line.casefold())
    quantity = line[:original_quantity.end()].strip() if original_quantity else parts[0].strip() if parts else ""
    if parts:
        name = name[parts.end():]
    leading = re.match(r"^(secukupnya|sejumput|segenggam|sedikit)\s+", name)
    if leading:
        quantity = leading[1]
        name = name[leading.end():]
    name = re.sub(r"\s*\([^()]*\)", "", name)
    name = PREP.sub("", name).strip(" ,.;:")
    trailing = TRAILING.search(name)
    if trailing:
        quantity = quantity or trailing[1]
        name = name[:trailing.start()]
    name = re.sub(r"\bcabe\b", "cabai", name)
    name = re.sub(r"^(santan(?: kental| encer)?) dari .+$", r"\1", name)
    name = re.sub(r"\s+secukupnya untuk (?:menggoreng|menumis|membungkus|mengoles|alas).+$", "", name)
    name = re.sub(r"^(minyak goreng) untuk .+$", r"\1", name)
    name = re.sub(r"^(kemiri|jintan|ketumbar) sangrai$", r"\1", name)
    name = re.sub(r"^(kunyit|terasi) bakar$", r"\1", name)
    for canonical, variants in VARIANTS.items():
        if name in {canonical + " " + variant for variant in variants}:
            name = canonical
            break
    return ALIASED.get(name, name), quantity

def encode(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode("utf-8")

def export(path, output, audit_path, generated_at):
    raw = path.read_bytes()
    recipes, catalog = {}, {}
    counts, removed, review = Counter(), Counter(), Counter()
    seen = set()
    for line in raw.decode("utf-8-sig").splitlines():
        if not line.strip():
            continue
        counts["input"] += 1
        row = json.loads(line)
        title = clean(row.get("name"))
        source_id = row.get("id")
        source_ingredients = row.get("ingredients")
        source_steps = row.get("steps")
        if not title or type(source_id) is not int or source_id < 0:
            removed["identitas kosong atau tidak valid"] += 1
            continue
        if not isinstance(source_ingredients, list) or not all(clean(item) for item in source_ingredients):
            removed["bahan kosong atau format sumber tidak valid"] += 1
            continue
        if not isinstance(source_steps, list) or not all(clean(item) for item in source_steps):
            removed["langkah kosong atau format sumber tidak valid"] += 1
            continue
        steps = list(map(clean, source_steps))
        original = list(map(clean, source_ingredients))
        signature = (title.casefold(), tuple(original), tuple(steps))
        recipe_id = f"idr-{source_id}"
        if signature in seen or recipe_id in recipes:
            removed["duplikasi identitas atau isi"] += 1
            continue
        rows = []
        for text in original:
            for component in parts_of(text):
                name, quantity = ingredient(component)
                if name in EXCLUDED:
                    counts["alat diabaikan"] += 1
                    continue
                if not name or not any(c.isalpha() for c in name):
                    review[text] += 1
                    continue
                if len(name.split()) > 4 or re.search(r"\b(?:atau|opsional)\b|[/+]", name):
                    review[name] += 1
                key = "b-" + hashlib.sha256(name.encode()).hexdigest()[:14]
                catalog[key] = {"id": key, "name": name, "aliases": ALIASES.get(name, [])}
                entry = {"position": len(rows) + 1, "ingredientId": key,
                         "quantityText": quantity, "originalText": component}
                if text != component:
                    entry["sourceLine"] = text
                rows.append(entry)
        if not rows or not steps:
            removed["bahan atau langkah kosong setelah pembersihan"] += 1
            continue
        seen.add(signature)
        recipe = {"id": recipe_id, "title": title, "sourceUrl": f"{SOURCE}/tree/{REVISION}",
                  "ingredients": rows,
                  "steps": [{"position": i, "instruction": step} for i, step in enumerate(steps, 1)]}
        category = CATEGORIES.get(row.get("category"))
        if category:
            recipe["category"] = category
        recipes[recipe_id] = recipe

    if not recipes:
        raise ValueError("Tidak ada resep valid")
    documents = {key: {row["ingredientId"] for row in recipe["ingredients"]} for key, recipe in recipes.items()}
    frequencies = Counter(t for terms in documents.values() for t in terms)
    idf = {key: math.log((1 + len(recipes)) / (1 + df)) + 1 for key, df in sorted(frequencies.items())}
    norms = {key: math.sqrt(sum(idf[t] ** 2 for t in sorted(terms))) for key, terms in documents.items()}
    data = {"schemaVersion": 1,
            "ingredients": sorted((catalog[key] for key in idf), key=lambda item: item["name"]),
            "recipes": list(recipes.values()),
            "index": {"normalizationVersion": 2, "tf": "binary", "idf": idf, "norms": norms,
                      "staples": [key for key in idf if catalog[key]["name"] in STAPLES]}}
    version = hashlib.sha256(encode(data)).hexdigest()[:16]
    data["datasetVersion"] = version
    payload = encode(data)
    filename = f"catalog-{version}.json"
    assert len(documents) == len(data["recipes"]) and set(frequencies) == {row["id"] for row in data["ingredients"]}
    assert all(0 < norm and math.isfinite(norm) for norm in norms.values())
    assert all(recipe["ingredients"] and recipe["steps"] for recipe in data["recipes"])
    manifest = {"schemaVersion": 1, "datasetVersion": version, "generatedAt": generated_at,
                "source": {"url": SOURCE, "revision": REVISION, "author": "LorthGyu", "license": "MIT",
                           "sha256": hashlib.sha256(raw).hexdigest()},
                "recipeCount": len(recipes), "catalog": filename, "sha256": hashlib.sha256(payload).hexdigest()}
    output.mkdir(parents=True, exist_ok=True)
    (output / filename).write_bytes(payload)
    (output / "manifest.json").write_bytes(encode(manifest))
    audit = {"inputBytes": len(raw), "inputRows": counts["input"], "exported": len(recipes),
             "ingredients": len(idf), "removed": dict(removed), "excludedEquipment": counts["alat diabaikan"],
             "categories": dict(Counter(row.get("category", "Tanpa kategori") for row in recipes.values())),
             "needsReview": dict(review.most_common()), "catalogBytes": len(payload)}
    audit_path.parent.mkdir(parents=True, exist_ok=True)
    audit_path.write_text(json.dumps(audit, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({key: value for key, value in audit.items() if key != "needsReview"}, ensure_ascii=False))

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--audit", type=Path, required=True)
    parser.add_argument("--generated-at", type=date.fromisoformat, required=True)
    args = parser.parse_args()
    try:
        export(args.source, args.out, args.audit, args.generated_at.isoformat())
    except (OSError, ValueError, AttributeError) as error:
        parser.exit(1, f"Ekspor gagal: {error}\n")
