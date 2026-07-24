import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, Response

# Load .env from backend/ (one level above src/).
load_dotenv(Path(__file__).resolve().parent.parent / ".env")

BASE_PATH = os.getenv("APP_BASE_PATH", "").rstrip("/")

app = FastAPI(title="SRT API")

# CORS middleware for development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Import and include routers after app is created
from src.routes.api import router

app.include_router(router, prefix=BASE_PATH)

# Static files directory (one level above src/)
_STATIC_DIR = Path(__file__).resolve().parent.parent / "static"


@app.get(f"{BASE_PATH}/{{full_path:path}}")
async def spa_fallback(full_path: str) -> Response:
    """Serve static assets or fall back to index.html for SPA routing."""
    if _STATIC_DIR.exists():
        candidate = _STATIC_DIR / full_path
        if candidate.is_file():
            return FileResponse(str(candidate))
        index = _STATIC_DIR / "index.html"
        if index.exists():
            return FileResponse(str(index))
    return Response(status_code=404)
