"""Main FastAPI application entry point."""
import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from dotenv import load_dotenv

from src.database import init_store
from src.models import ENTITY_KEYS
from src.routes import api
from src.services.core import seed_data

load_dotenv()

STATIC_DIR = Path(__file__).parent.parent / "static"
APP_BASE_PATH = os.environ.get("APP_BASE_PATH", "").rstrip("/") or ""


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan handler for startup/shutdown."""
    init_store(ENTITY_KEYS)
    seed_data()
    yield


app = FastAPI(
    title="Health Claims Management System API",
    description="Cloud-native platform for health and medical claims processing with policyholder management, multi-stage claim workflows, and payment tracking.",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 1. API routes FIRST
app.include_router(api.router, prefix=f"{APP_BASE_PATH}/api/v1")


# 2. Static assets mount AFTER API routes
if STATIC_DIR.exists():
    if (STATIC_DIR / "assets").exists():
        app.mount(f"{APP_BASE_PATH}/assets", StaticFiles(directory=str(STATIC_DIR / "assets")), name="assets")
    if (STATIC_DIR / "icons").exists():
        app.mount(f"{APP_BASE_PATH}/icons", StaticFiles(directory=str(STATIC_DIR / "icons")), name="icons")


# 3. SPA catch-all MUST be LAST — catches all non-API routes for React Router
@app.get("/{full_path:path}")
async def spa_fallback(full_path: str):
    """Serve React SPA for all non-API routes."""
    index = STATIC_DIR / "index.html"
    return FileResponse(str(index)) if index.exists() else {"detail": "Frontend not built"}