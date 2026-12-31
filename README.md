# VibeMatch

**[Try the live demo ↗](https://vibematch-37y2.onrender.com/)** · No account or API key required · [Usage counters](#public-demo-analytics)

![VibeMatch — Your mood. Your music.](frontend/vibematch-brand.jpg)

## Overview

VibeMatch turns a mood description in **English or Chinese** into a six-track playlist with a title and cover. Explore why each local track fits, swap songs, and export the finished mix to Spotify.

## Live Demo

Open [VibeMatch](https://vibematch-37y2.onrender.com/) and choose a sample for an instant mix, or try your own mood.

1. Enter *a nostalgic night drive with a little energy* and select **Match my vibe**.
2. Compare the **Vibe Map** with each track's match explanation. Swap a track or save a favorite.
3. Rename the playlist, choose a **Cover Style**, and download the cover and track list. Choose **Another six** to refresh the selection or **Save mix card** to create a shareable JPEG.

4. Choose **Share on X** to open a draft with your mix title and a link to VibeMatch. The link preview uses the same brand image for every mix. To show your own cover, attach the saved JPEG.

The public demo ranks 120 curated tracks in your browser. Mood text stays on your device. Track links open Spotify search. [Run the full app locally](#getting-started) for Spotify catalog discovery, playlist export, and optional Gemini features.

![Eight scenes from the Cinematic cover collection, including a misty lake, a rainy city and a sunrise](frontend/src/art/0.png)

## Key Features

- **Explainable recommendations** — Each local pick shows a similarity score and its two closest mood dimensions.
- **Spotify discovery** — Search the live catalog, view album art, and open the exact recording. Export your selections as a playlist with a custom cover.
- **Cover design** — Choose from 48 illustrations across six styles. Change the style to keep the scene, or select **Next artwork** to explore another. The browser overlays the title and exports a 640 × 640 JPEG.
- **Optional Gemini integration** — Analyze free-form descriptions or generate a custom image. The two features work independently.

## Architecture

| Stage | How it works |
| --- | --- |
| Mood analysis | FastAPI maps keywords to valence, energy, warmth, nostalgia, and intensity. With Gemini enabled, the server validates a structured mood profile and falls back to local analysis on failure. |
| Local ranking | The ranker combines normalized distance (65%), cosine similarity (21%), and tag overlap (14%) across 120 curated tracks. |
| Diversity | An MMR-inspired reranker penalizes tracks similar to earlier picks and genres already represented in the mix. |
| Spotify discovery | A separate browser flow interleaves results from up to three genre searches and defers repeated artists. |
| Export | The browser uses Spotify OAuth with PKCE. It preserves Spotify track IDs for live picks and matches local picks by title and artist. |

## Tech Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, TypeScript, Vite, Recharts, Canvas API |
| Backend | Python, FastAPI, Pydantic |
| Integrations | Spotify Web API, Gemini API |
| Tests | pytest, Node.js test runner |

## Getting Started

Use Python 3.11+ and Node.js 24 with npm. Run these commands on macOS or Linux.

```bash
git clone https://github.com/Naomi2468/vibematch.git
cd vibematch
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
npm --prefix frontend ci
npm --prefix frontend run build
python -m uvicorn backend.main:app --reload --no-access-log
```

Open [the app](http://127.0.0.1:8000/) or explore the [API documentation](http://127.0.0.1:8000/docs).

<details>
<summary>Connect Spotify</summary>

1. Register an app in the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard) with the exact redirect URI `http://127.0.0.1:8000/`, including the trailing slash.
2. Enter the public Client ID in **Spotify setup**, or set `VITE_SPOTIFY_CLIENT_ID` before building. Keep client secrets out of the frontend.
3. Select **Connect to export this mix** to keep local picks or **Connect & discover on Spotify** to replace them with catalog results. Review the mix and select **Save playlist to Spotify**. VibeMatch creates an empty VibeMatch Draft, requests private visibility and reads it back. If still public, open the draft, choose Make private in Spotify, and return to Verify privacy & finish export. Keep the tab open until done. The same draft is reused during this flow. Reloading may leave an empty draft behind.

The app requests `playlist-modify-private` and `ugc-image-upload`. The draft and PKCE verifier stay in session storage during sign-in. The access token stays in memory. Favorites are local to the browser.

</details>

<details>
<summary>Enable Gemini</summary>

Set `GEMINI_API_KEY` in the server environment or the git-ignored `.env` file at the repository root. Restart the server and refresh the page. Never prefix this key with `VITE_`.

- **Gemini AI** sends the mood description to Google for analysis. Spotify data stays out of the request.
- **Generate AI cover** sends the mood, title, and style to Google. The image endpoint accepts only same-origin requests on the local machine.

API requests may incur charges. Image generation requires separate quota. Browsing the built-in covers uses no image API calls. Add authentication and rate limits before exposing paid endpoints publicly.

</details>

## Testing

From the repository root with the virtual environment active, run:

```bash
python -m pytest -q
node --test frontend/*.test.mjs
```

The tests cover local recommendations, Gemini response validation and fallbacks, cover handling, and Spotify discovery and export with mocked requests.

<details>
<summary>Build the public demo</summary>

The static build uses the Python ranker's public track catalog and bilingual vocabulary. The TypeScript ranker runs entirely in the browser. From the repository root, after installing dependencies, run the following commands and serve `frontend/dist` at the site root.

```bash
VITE_DEMO_DATA="$(python3 -m frontend.src.export_demo)" && \
  test -n "$VITE_DEMO_DATA" && export VITE_DEMO_DATA && \
  npm --prefix frontend run build
```

</details>

### Static Spotify beta
For an invited tester build, set both VITE_SPOTIFY_BETA=1 and VITE_SPOTIFY_CLIENT_ID in the build environment, in addition to VITE_DEMO_DATA. Serve the build at the root of the exact registered HTTPS origin or http://127.0.0.1:8000/. Never use a client secret in Vite. Leave the beta flag unset in public builds. Spotify discovery uses genre queries, not the raw mood text. The 120 curated entries are editorial metadata. Availability and title matching depend on market and release.

## Public demo analytics

[Page views](https://countapi.mileshilliard.com/api/v1/get/vibematch37y2_views) · [Mixes generated](https://countapi.mileshilliard.com/api/v1/get/vibematch37y2_mixes) · [Save card clicks](https://countapi.mileshilliard.com/api/v1/get/vibematch37y2_cards) · [X clicks](https://countapi.mileshilliard.com/api/v1/get/vibematch37y2_x)

These links read aggregate counters without incrementing them. A missing key means no events recorded yet. Page views include repeat visits and testing. The counters do not measure unique visitors. Clicks do not confirm that a file was saved or a post published. Counts are public, approximate and can be modified by third parties. Blocking or rate limits may reduce totals.

Only the public Render demo counts events. The browser contacts CountAPI without credentials or a referrer and sends only a fixed counter key. As with other network requests, the provider receives the IP address. No analytics cookies, mood text, playlist titles or Spotify details are used. Do Not Track and Global Privacy Control disable counting.
