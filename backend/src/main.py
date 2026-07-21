import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from src.routes.api import router

# Load .env from backend/ (one level above src/).
# Must happen before any os.getenv() call.
load_dotenv(Path(__file__).resolve().parent.parent / ".env")

# BASE_PATH is set by the deployment environment (ALB routing prefix).
# All API routes and static assets are served under this prefix.
# Strip trailing slash so prefix="" when APP_BASE_PATH is "/" or unset.
BASE_PATH = os.getenv("APP_BASE_PATH", "").rstrip("/")

app = FastAPI(title="Planify API", version="1.0.0")

# CORS middleware for development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routes in api.py already carry the /api/... prefix.
# Including with prefix=BASE_PATH makes every route live at
# {BASE_PATH}/api/... — matching the ALB-level routing and the
# frontend BASE constant.
app.include_router(router, prefix=BASE_PATH)

# Static files are placed at backend/static/ by the build pipeline
# (one level above this file's directory).
# Use an absolute path derived from this file so the backend works
# regardless of the working directory it is launched from.
_STATIC_DIR = Path(__file__).resolve().parent.parent / "static"

if _STATIC_DIR.exists():
    app.mount(
        BASE_PATH or "/",
        StaticFiles(directory=str(_STATIC_DIR), html=True),
        name="static",
    )
