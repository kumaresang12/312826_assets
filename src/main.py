from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from pathlib import Path
from contextlib import asynccontextmanager
from src.database import init_store
from src.models import ENTITY_KEYS
from src.services.core import seed_data
from src.routes import api

STATIC_DIR = Path(__file__).parent.parent / "static"

@asynccontextmanager
async def lifespan(app: FastAPI):
    init_store(ENTITY_KEYS)
    seed_data()
    yield

app = FastAPI(
    title="Worklist API",
    version="1.0.0",
    description="API for managing user worklist tasks across projects and journeys",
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
app.include_router(api.router, prefix="/api/v1")

@app.get("/api/v1/health")
async def health():
    return {"status": "healthy"}

# 2. Static assets mount AFTER API routes
if (STATIC_DIR / "assets").exists():
    app.mount("/assets", StaticFiles(directory=str(STATIC_DIR / "assets")), name="assets")

# 3. SPA catch-all MUST be LAST — catches all non-API routes for React Router
@app.get("/{full_path:path}")
async def spa_fallback(full_path: str):
    index = STATIC_DIR / "index.html"
    return FileResponse(str(index)) if index.exists() else {"detail": "Frontend not built"}