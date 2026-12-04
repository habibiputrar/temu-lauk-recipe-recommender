"""Independent full cosine reference for parity checks against the browser."""
from collections import Counter
import json
import math
from pathlib import Path
import sys

data = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
documents = {r["id"]: {row["ingredientId"] for row in r["ingredients"]} for r in data["recipes"]}
frequency = Counter(token for doc in documents.values() for token in doc)
weights = {token: 1 + math.log1p(len(documents)) - math.log1p(count) for token, count in frequency.items()}

def vector(tokens):
    unnormalized = {t: weights[t] for t in tokens}
    length = math.sqrt(sum(v * v for v in unnormalized.values()))
    return {t: v / length for t, v in unnormalized.items()}

def score(query):
    query = set(query) & weights.keys()
    main = query - set(data["index"]["staples"])
    q = vector(query)
    results = []
    for key, doc in documents.items():
        if main & doc:
            d = vector(doc)
            results.append((key, sum(q[token] * d[token] for token in q.keys() & d.keys())))
    return results

print(json.dumps([score(query) for query in json.load(sys.stdin)]))
