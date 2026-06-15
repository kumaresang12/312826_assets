import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from pathlib import Path
from dotenv import load_dotenv

from src.database import init_store
from src.models import ENTITY_KEYS
from src.services.core import seed_data
from src.routes import api

load_dotenv()

STATIC_DIR = Path(__file__).parent.parent / "static"
APP_BASE_PATH = os.environ.get("APP_BASE_PATH", "").rstrip("/") or ""


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_store(ENTITY_KEYS)
    seed_data()
    yield


app = FastAPI(
    title="Worklist Platform API",
    description="API for managing worklist tasks, projects, clients, and related platform features",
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
api_prefix = "api/v1"
app.include_router(api.router, prefix=f"{APP_BASE_PATH}/{api_prefix}" if APP_BASE_PATH else f"/{api_prefix}")

# 2. Static assets mount AFTER API routes
if STATIC_DIR.exists():
    if (STATIC_DIR / "assets").exists():
        app.mount(
            f"{APP_BASE_PATH}/assets" if APP_BASE_PATH else "/assets",
            StaticFiles(directory=str(STATIC_DIR / "assets")),
            name="assets",
        )
    if (STATIC_DIR / "icons").exists():
        app.mount(
            f"{APP_BASE_PATH}/icons" if APP_BASE_PATH else "/icons",
            StaticFiles(directory=str(STATIC_DIR / "icons")),
            name="icons",
        )


# 3. SPA catch-all MUST be LAST
@app.get("/{full_path:path}")
async def spa_fallback(full_path: str):
    index = STATIC_DIR / "index.html"
    return FileResponse(str(index)) if index.exists() else {"detail": "Frontend not built"}