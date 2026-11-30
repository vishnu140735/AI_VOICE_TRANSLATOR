from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api.websocket import router as websocket_router
from app.core.config import ALLOWED_ORIGINS
from app.core.logging import logger

app = FastAPI(
    title="Real-Time Voice Translation API",
    version="1.0.0",
    description="WebSocket-based voice transcription, translation, and TTS platform.",
)

# ---------------------------------------------------------------------------
# CORS — configured via ALLOWED_ORIGINS env var (comma-separated, default "*")
# ---------------------------------------------------------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=ALLOWED_ORIGINS != ["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(websocket_router)


@app.get("/health", tags=["ops"])
def health_check() -> dict:
    """Liveness probe — returns 200 when the server is running."""
    return {"status": "healthy"}


@app.on_event("startup")
async def _startup() -> None:
    logger.info("Voice Translator API starting up.")


@app.on_event("shutdown")
async def _shutdown() -> None:
    logger.info("Voice Translator API shutting down.")


_STATIC_DIR = Path(__file__).resolve().parent.parent / "static"
if _STATIC_DIR.is_dir():
    app.mount("/", StaticFiles(directory=str(_STATIC_DIR), html=True), name="static")
