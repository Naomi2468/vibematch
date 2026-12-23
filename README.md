# VibeMatch

**A music recommendation demo built with React and FastAPI.**

VibeMatch translates free-form emotional language into a five-dimensional mood embedding, retrieves aligned tracks, and applies diversity-aware reranking to create recommendations that feel coherent without becoming repetitive.

## Highlights

- Nuanced modeling across valence, energy, warmth, nostalgia, and intensity
- Hybrid retrieval combining vector cosine similarity and semantic tag overlap
- Maximal Marginal Relevance-inspired diversity reranking
- Explainable match scores and aligned emotional dimensions
- Interactive Vibe Map built in React

## Architecture

`React + TypeScript → FastAPI → Mood encoder → Hybrid ranker → MMR reranker`

Try “nostalgic night drive”. A small English keyword dictionary maps recognized words to five mood dimensions. The ranker compares them with 12 hand-tagged tracks and selects six. Scores reflect similarity, not listener approval. No trained model, API key or audio files are required.

## Run locally

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cd frontend && npm install && npm run build && cd ..
uvicorn backend.main:app --reload
```

Open `http://127.0.0.1:8000`. API docs are available at `/docs`.

## Test

```bash
python -m pytest
```

**Stack:** React · TypeScript · Vite · Recharts · FastAPI · Python · pytest

## Roadmap

- Spotify audio-feature ingestion and playlist export
- Sentence-transformer embeddings and FAISS retrieval
- Offline ranking evaluation with Precision@K, diversity, and coverage
- Preference learning from skips and saves
