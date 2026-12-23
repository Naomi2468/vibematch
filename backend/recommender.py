import math, re
from .data import TRACKS

DIMS = ("valence", "energy", "warmth", "nostalgia", "intensity")
LEXICON = {
    "happy": (0.9, 0.7, 0.7, 0.2, 0.5),
    "joy": (0.95, 0.8, 0.75, 0.2, 0.65),
    "sad": (0.15, 0.25, 0.5, 0.7, 0.55),
    "lonely": (0.12, 0.18, 0.45, 0.72, 0.6),
    "calm": (0.62, 0.18, 0.75, 0.4, 0.15),
    "peaceful": (0.7, 0.15, 0.8, 0.35, 0.12),
    "anxious": (0.25, 0.75, 0.25, 0.35, 0.9),
    "angry": (0.12, 0.9, 0.15, 0.2, 0.95),
    "nostalgic": (0.45, 0.35, 0.65, 0.95, 0.45),
    "bittersweet": (0.42, 0.4, 0.68, 0.82, 0.5),
    "hopeful": (0.82, 0.5, 0.8, 0.35, 0.4),
    "focused": (0.55, 0.42, 0.35, 0.2, 0.38),
    "tired": (0.3, 0.12, 0.55, 0.35, 0.2),
    "romantic": (0.72, 0.35, 0.95, 0.6, 0.4),
    "night": (0.4, 0.45, 0.45, 0.7, 0.5),
    "rain": (0.3, 0.25, 0.6, 0.72, 0.4),
}


def cosine(a, b):
    return sum(x * y for x, y in zip(a, b)) / (
        (math.sqrt(sum(x * x for x in a)) * math.sqrt(sum(y * y for y in b))) or 1
    )


def analyze(text):
    words = set(re.findall(r"[a-z']+", text.lower()))
    hits = [(w, LEXICON[w]) for w in words if w in LEXICON]
    vectors = [v for _, v in hits] or [(0.5, 0.45, 0.55, 0.45, 0.4)]
    values = [round(sum(v[i] for v in vectors) / len(vectors), 2) for i in range(5)]
    return dict(zip(DIMS, values)), [w for w, _ in hits]


def recommend(text, limit=6):
    mood, signals = analyze(text)
    query = [mood[d] for d in DIMS]
    candidates = []
    for track in TRACKS:
        vector = [track[d] for d in DIMS]
        score = 0.86 * cosine(query, vector) + 0.14 * len(
            set(signals) & set(track["tags"])
        ) / max(len(signals), 1)
        candidates.append((score, track, vector))
    selected = []
    while candidates and len(selected) < limit:
        best = max(
            candidates,
            key=lambda row: (
                row[0] - 0.12 * max((cosine(row[2], x[2]) for x in selected), default=0)
            ),
        )
        candidates.remove(best)
        selected.append(best)
    results = []
    for score, track, _ in selected:
        item = dict(track)
        item["match"] = round(score * 100)
        strongest = sorted(
            DIMS, key=lambda d: 1 - abs(mood[d] - track[d]), reverse=True
        )[:2]
        item["reason"] = "Aligned on " + " and ".join(strongest)
        results.append(item)
    return {
        "query": text,
        "mood": mood,
        "signals": signals,
        "recommendations": results,
        "method": "hybrid mood-vector retrieval + MMR diversity reranking",
    }
