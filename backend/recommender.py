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


LEXICON.update(
    dance=(0.86, 0.9, 0.57, 0.32, 0.76), running=(0.72, 0.94, 0.44, 0.26, 0.86)
)
LEXICON["bored"] = (0.48, 0.32, 0.57, 0.36, 0.25)
ALIASES = {
    "bored": "无聊 没意思 发呆 百无聊赖 boredom boring restless uninspired",
    "happy": "开心 快乐 高兴 happy cheerful",
    "joy": "兴奋 excited",
    "calm": "安静 平静 放松 舒缓 chill relaxing quiet relaxed",
    "sad": "伤心 难过 失落 悲伤 depressed empty melancholy",
    "lonely": "孤独 寂寞 alone missing",
    "nostalgic": "想家 怀旧 回忆 想念 怀念 nostalgia miss memories",
    "night": "夜晚 晚上 深夜 夜里 夜 雨夜 开车 midnight driving drive",
    "focused": "专注 学习 工作 focus study studying coding",
    "rain": "雨 rainy raining",
    "romantic": "浪漫 恋爱 love tender",
    "tired": "疲惫 累了 睡眠 sleep sleepy exhausted",
    "anxious": "焦虑 紧张 stressed nervous",
    "angry": "生气 愤怒 mad furious",
    "hopeful": "希望 治愈 healing optimistic",
    "running": "跑步 健身 workout energetic",
    "dance": "跳舞 派对 party dancing",
}


def analyze(text):
    lower = text.lower()
    words = set(re.findall(r"[a-z']+", lower))
    for signal, aliases in ALIASES.items():
        if any(a in words if a.isascii() else a in lower for a in aliases.split()):
            words.add(signal)
    hits = [(w, LEXICON[w]) for w in sorted(words) if w in LEXICON]
    vectors = [v for _, v in hits] or [(0.5, 0.45, 0.55, 0.45, 0.4)]
    values = [round(sum(v[i] for v in vectors) / len(vectors), 2) for i in range(5)]
    return dict(zip(DIMS, values)), [w for w, _ in hits]


def recommend(text, limit=6, profile=None):
    if profile:
        mood = {d: getattr(profile, d) for d in DIMS}
        signals = [profile.signal]
    else:
        mood, signals = analyze(text)
    query = [mood[d] for d in DIMS]
    candidates = []
    for track in TRACKS:
        vector = [track[d] for d in DIMS]
        distance = math.dist(query, vector) / math.sqrt(len(DIMS))
        score = (
            0.65 * (1 - distance)
            + 0.21 * cosine(query, vector)
            + 0.14 * len(set(signals) & set(track["tags"])) / max(len(signals), 1)
        )
        candidates.append((score, track, vector))
    selected = []
    similarities = {track["id"]: 0.0 for _, track, _ in candidates}
    genres = {}
    while candidates and len(selected) < limit:
        best = max(
            candidates,
            key=lambda row: (
                row[0]
                - 0.12 * similarities[row[1]["id"]]
                - 0.5 * any(row[1]["artist"] == x[1]["artist"] for x in selected[-5:])
                - 0.075 * genres.get(row[1]["genre"], 0)
            ),
        )
        candidates.remove(best)
        selected.append(best)
        genre = best[1]["genre"]
        genres[genre] = genres.get(genre, 0) + 1
        for _, other, vector in candidates:
            key = other["id"]
            similarities[key] = max(similarities[key], cosine(vector, best[2]))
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
        "recommendations": results[:6],
        "alternatives": results[6:],
        "method": "Local picks · mood similarity and genre diversity",
    }
