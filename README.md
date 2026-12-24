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

Try “nostalgic night drive” or “下雨天想安静学习”. English and Chinese keywords map to five mood dimensions. Local ranking blends distance, cosine similarity and tags with a penalty for repeated genres across 36 curated tracks. Scores reflect similarity, not listener approval.

**Connect & discover on Spotify** searches up to three mood-related genres, interleaves their results and defers repeated artists. The browser requests only track metadata. Live picks link to the exact recordings and keep their Spotify IDs through swaps and export. Hearts save tracks in this browser only. Local picks link to Spotify search and use initials until you switch to live discovery.

## Run locally

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cd frontend && npm install && npm run build && cd ..
uvicorn backend.main:app --reload
```

Open `http://127.0.0.1:8000`. API docs are available at `/docs`.

## Optional Gemini analysis

Set `GEMINI_API_KEY` in the server environment or a git-ignored `.env` in the repository root. Never expose this key through Vite. Refresh the page, opt into Gemini AI and submit a mood. Only the mood text and the fixed analysis instructions/schema go to Google. API usage may be billed. No Spotify data is included.

The POST endpoint validates structured responses from `gemini-3.1-flash-lite` before using the five mood scores for local ranking, three genres for Spotify search, and a title and hue for the Canvas artwork. Missing keys, invalid responses and timeouts fall back to local recommendations. Unknown inputs get a labeled discovery mix. Host locally or add authentication and request limits before exposing a paid endpoint.

## Cover artwork

The default **Cover Style** picker uses 48 pre-generated illustrations across six styles. Mood tags or the nearest five-dimensional mood profile select a scene. Switch styles to keep that scene, or use **Next artwork** to browse the eight scenes. The browser composites the title and exports a JPEG without calling an image API. A gradient is available if artwork fails to load.

For an optional custom image, expand **Custom AI cover**, choose a Gemini style and click **Generate AI cover**. This sends the mood, editable title and style to Gemini 3.1 Flash Image using the server key. Each request may incur charges. Access to the text model does not guarantee image quota. The mood analysis checkbox controls text analysis only. Generated images do not update when the title changes.

The browser converts the square artwork to a 640 × 640 JPEG under Spotify's Base64 payload limit. You can switch between the generated artwork and the original local design before export. Changing the style alone does not spend quota. The image endpoint is restricted to same-origin loopback requests.

## Spotify export

Generate a mix to preview a mood-based name and a 640 × 640 JPEG cover. Editing the title redraws the cover. Both the artwork and a text track list can be downloaded without an account.

1. Register a Web API app in the [Spotify Dashboard](https://developer.spotify.com/dashboard). For the local server, add `http://127.0.0.1:8000/` as a redirect URI, including the trailing slash. Use the same address to open VibeMatch.
2. Enter the public Client ID in **Spotify setup**. For a hosted build, set `VITE_SPOTIFY_CLIENT_ID` before building and register the exact HTTPS root URL. Never put a client secret in the frontend.
3. Choose **Connect to export this mix** to keep your local picks, or **Connect & discover on Spotify** to replace them with catalog results. Then click **Save private playlist to Spotify**. Local tracks are matched by title and artist. If an export is interrupted, check Spotify before trying again.

The client uses authorization code flow with PKCE and requests `playlist-modify-private` and `ugc-image-upload`. The draft and verifier live in session storage during sign-in. The access token stays in memory. Disable request URL logging to avoid recording mood queries or callback codes.

## Test

```bash
python -m pytest
node --test frontend/spotify.test.mjs
```

**Stack:** React · TypeScript · Vite · Recharts · FastAPI · Python · pytest

## Roadmap

- Audio-feature ingestion
- Sentence-transformer embeddings and FAISS retrieval
- Offline ranking evaluation with Precision@K, diversity, and coverage
- Preference learning from skips and saves
