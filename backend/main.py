from pathlib import Path
from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from .recommender import recommend

app = FastAPI(title="VibeMatch API", version="1.0.0")
app.add_middleware(
    CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"]
)


@app.get("/api/health")
def health():
    return {"status": "ok", "model": "interpretable mood embedding v1"}


@app.get("/api/recommend")
def recommendations(q: str = Query(min_length=2, max_length=300)):
    return recommend(q)


DIST = Path(__file__).resolve().parents[1] / "frontend" / "dist"
if DIST.exists():
    app.mount("/assets", StaticFiles(directory=DIST / "assets"), name="assets")

    @app.get("/")
    def home():
        return FileResponse(DIST / "index.html")
