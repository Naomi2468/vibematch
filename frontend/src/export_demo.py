"""Run from repository root with python -m frontend.src.export_demo."""
import json
from backend.recommender import ALIASES, DIMS, LEXICON, TRACKS

if __name__ == "__main__":
    print(json.dumps(dict(aliases=ALIASES, dims=DIMS, lexicon=LEXICON, tracks=TRACKS),
                     ensure_ascii=False, separators=(",", ":")))
