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
from src.routes import api
from src.services.core import seed_data

load_dotenv()

STATIC_DIR = Path(__file__).parent.parent / "static"
APP_BASE_PATH = os.environ.get("APP_BASE_PATH", "").rstrip("/") or ""


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_store(ENTITY_KEYS)
    seed_data()
    yield


app = FastAPI(
    title="Student Attendance Management System API",
    description="RESTful API for automated attendance tracking, digital record management, and real-time reporting",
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

# API routes
app.include_router(api.router, prefix=f"{APP_BASE_PATH}/api/v1")


# Health check at API level
@app.get(f"{APP_BASE_PATH}/api/v1/health")
async def health_check():
    from datetime import datetime
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat() + "Z"}


# Static assets mount AFTER API routes
if STATIC_DIR.exists():
    if (STATIC_DIR / "assets").exists():
        app.mount(f"{APP_BASE_PATH}/assets", StaticFiles(directory=str(STATIC_DIR / "assets")), name="assets")
    if (STATIC_DIR / "icons").exists():
        app.mount(f"{APP_BASE_PATH}/icons", StaticFiles(directory=str(STATIC_DIR / "icons")), name="icons")


# SPA catch-all MUST be LAST
@app.get("/{full_path:path}")
async def spa_fallback(full_path: str):
    index = STATIC_DIR / "index.html"
    return FileResponse(str(index)) if index.exists() else {"detail": "Frontend not built"}