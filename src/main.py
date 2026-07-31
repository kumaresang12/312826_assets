"""FastAPI application entry point."""
import os
from contextlib import asynccontextmanager
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from src.database import init_store
from src.models import ENTITY_KEYS
from src.routes import api
from src.services.core import seed_data

load_dotenv()

STATIC_DIR = Path(__file__).parent.parent / "static"
APP_BASE_PATH = os.environ.get("APP_BASE_PATH", "").rstrip("/") or ""


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize the store and seed data on startup."""
    init_store(ENTITY_KEYS)
    seed_data()
    yield


app = FastAPI(
    title="Migration Tracker API",
    description="API for tracking Angular-to-React migration progress, components, and phases",
    version="1.0.0",
    lifespan=lifespan,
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


@app.get(f"{APP_BASE_PATH}/api/v1/health")
async def health():
    """Health check endpoint."""
    return {"status": "healthy"}


# 2. Static assets mount AFTER API routes
if STATIC_DIR.exists():
    if (STATIC_DIR / "assets").exists():
        app.mount(
            f"{APP_BASE_PATH}/assets",
            StaticFiles(directory=str(STATIC_DIR / "assets")),
            name="assets",
        )
    if (STATIC_DIR / "icons").exists():
        app.mount(
            f"{APP_BASE_PATH}/icons",
            StaticFiles(directory=str(STATIC_DIR / "icons")),
            name="icons",
        )


# 3. SPA catch-all MUST be LAST — catches all non-API routes for React Router
@app.get("/{full_path:path}")
async def spa_fallback(full_path: str):
    """Serve the SPA index.html for all non-API routes."""
    index = STATIC_DIR / "index.html"
    return (
        FileResponse(str(index))
        if index.exists()
        else {"detail": "Frontend not built"}
    )