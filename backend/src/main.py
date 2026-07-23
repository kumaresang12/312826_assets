import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, Response

from src.routes.api import router

# Load .env from backend/ (one level above src/).
# Must happen before any os.getenv() call.
load_dotenv(Path(__file__).resolve().parent.parent / ".env")

# BASE_PATH is set by the deployment environment (ALB routing prefix).
# All API routes and static assets are served under this prefix.
# Strip trailing slash so prefix="" when APP_BASE_PATH is "/" or unset.
BASE_PATH = os.getenv("APP_BASE_PATH", "").rstrip("/")

app = FastAPI(
    title="Student Attendance Tracking System",
    description="Role-based attendance management for educational institutions",
    version="1.0.0"
)

# CORS configuration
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
_STATIC_DIR = Path(__file__).resolve().parent.parent / "static"


@app.get(f"{BASE_PATH}/{{full_path:path}}")
async def spa_fallback(full_path: str) -> Response:
    """Serve static assets or fall back to index.html for SPA routing.

    StaticFiles(html=True) only serves index.html at the mount root —
    it does NOT fall back for sub-paths on browser refresh (e.g.
    /tasks/123 returns 404 instead of index.html). This catch-all fixes
    that: actual files are served as-is; everything else gets index.html
    so React Router can handle the path on the client side.
    """
    if _STATIC_DIR.exists():
        candidate = _STATIC_DIR / full_path
        if candidate.is_file():
            return FileResponse(str(candidate))
        index = _STATIC_DIR / "index.html"
        if index.exists():
            return FileResponse(str(index))
    return Response(status_code=404)
