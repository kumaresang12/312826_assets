import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from pathlib import Path
from src.routes import api
from src.database import init_store
from src.models import ENTITY_KEYS
from src.services.core import seed_data
from dotenv import load_dotenv

load_dotenv()  # Load environment variables from .env file if present

STATIC_DIR = Path(__file__).parent.parent / "static"
APP_BASE_PATH = os.environ.get("APP_BASE_PATH", "").rstrip("/") or ""
API_PREFIX = "api/v1"

@asynccontextmanager
async def lifespan(app: FastAPI):
    init_store(ENTITY_KEYS)
    seed_data()
    yield

app = FastAPI(
    title="Hospital Patient Management System API",
    version="1.0.0",
    description="Complete hospital management system with patient registration, appointments, admissions, billing, prescriptions, and diagnostics",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

# 1. API routes FIRST
app.include_router(api.router, prefix=f"{APP_BASE_PATH}/{API_PREFIX}")

@app.get(f"{APP_BASE_PATH}/{API_PREFIX}/health")
async def health():
    return {"status": "healthy"}

# 2. Static assets mount AFTER API routes
if STATIC_DIR.exists():
    if (STATIC_DIR / "assets").exists():
        app.mount(f"{APP_BASE_PATH}/assets", StaticFiles(directory=str(STATIC_DIR / "assets")), name="assets")
    if (STATIC_DIR / "icons").exists():
        app.mount(f"{APP_BASE_PATH}/icons", StaticFiles(directory=str(STATIC_DIR / "icons")), name="icons")

# 3. SPA catch-all MUST be LAST — catches all non-API routes for React Router
@app.get("/{full_path:path}")
async def spa_fallback(full_path: str):
    index = STATIC_DIR / "index.html"
    return FileResponse(str(index)) if index.exists() else {"detail": "Frontend not built"}