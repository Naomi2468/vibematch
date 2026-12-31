from pathlib import Path
from fastapi import FastAPI, Query, HTTPException, Request
from pydantic import BaseModel, Field, ConfigDict
from .mood_ai import infer, get_key, MODEL
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from .recommender import recommend
from .data import TRACKS
from .cover import CoverRequest, create_cover, MODEL as IMAGE_MODEL

app = FastAPI(title="VibeMatch API", version="1.0.0")


class MoodRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    q: str = Field(min_length=1, max_length=300)
    use_ai: bool = False


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "model": "interpretable mood embedding v1",
        "ai_configured": bool(get_key()),
        "ai_model": MODEL,
        "image_model": IMAGE_MODEL,
    }


@app.post("/api/cover")
def cover(body: CoverRequest, request: Request):
    if (
        request.client is None
        or request.client.host not in ("127.0.0.1", "::1")
        or request.url.hostname not in ("127.0.0.1", "localhost", "::1")
        or request.headers.get("origin") != str(request.base_url).rstrip("/")
    ):
        raise HTTPException(403, "Use the local VibeMatch page to generate covers.")
    if request.headers.get("content-type", "").split(";")[0] != "application/json":
        raise HTTPException(415, "JSON required")
    return create_cover(body)


@app.post("/api/recommend")
def mix(body: MoodRequest, request: Request):
    if request.headers.get("content-type", "").split(";")[0] != "application/json":
        raise HTTPException(415, "JSON required")
    profile, status = infer(body.q) if body.use_ai else (None, "local")
    result = recommend(body.q, limit=len(TRACKS), profile=profile)
    result["analysis"] = status
    if profile:
        result.update(
            playlistName=profile.playlist_name,
            coverHue=profile.cover_hue,
            genres=profile.genres,
            label=profile.mood_label,
            model=MODEL,
        )
    elif not result["signals"]:
        result.update(
            playlistName="Open Horizons",
            genres=["indie pop", "soul", "electronic"],
            label="Discovery mix",
        )
    return result


@app.get("/api/recommend")
def recommendations(q: str = Query(min_length=2, max_length=300)):
    return recommend(q, limit=len(TRACKS))


DIST = Path(__file__).resolve().parents[1] / "frontend" / "dist"
if (DIST / "assets").is_dir():
    app.mount("/assets", StaticFiles(directory=DIST / "assets"), name="assets")

    @app.get("/")
    def home():
        return FileResponse(DIST / "index.html")
