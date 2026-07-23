import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, Response

from src.routes import auth, users, students, teachers, classes, sections
from src.routes import subjects, attendance, timetables, leaves, holidays
from src.routes import calendar, notifications, reports, settings, dashboard, search

# Load .env from backend/ (one level above src/).
# Must happen before any os.getenv() call.
load_dotenv(Path(__file__).resolve().parent.parent / ".env")

# BASE_PATH is set by the deployment environment (ALB routing prefix).
# All API routes and static assets are served under this prefix.
# Strip trailing slash so prefix="" when APP_BASE_PATH is "/" or unset.
BASE_PATH = os.getenv("APP_BASE_PATH", "").rstrip("/")

app = FastAPI(
    title="Student Attendance Tracking System",
    description="API for managing student attendance",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Health check endpoint - defined early to ensure it's matched
@app.get(f"{BASE_PATH}/api/v1/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "version": "1.0.0"}


# Mount API routers under /api/v1
# These must be included BEFORE any catch-all routes
app.include_router(auth.router, prefix=f"{BASE_PATH}/api/v1/auth", tags=["auth"])
app.include_router(users.router, prefix=f"{BASE_PATH}/api/v1/users", tags=["users"])
app.include_router(students.router, prefix=f"{BASE_PATH}/api/v1/students", tags=["students"])
app.include_router(teachers.router, prefix=f"{BASE_PATH}/api/v1/teachers", tags=["teachers"])
app.include_router(classes.router, prefix=f"{BASE_PATH}/api/v1/classes", tags=["classes"])
app.include_router(sections.router, prefix=f"{BASE_PATH}/api/v1/sections", tags=["sections"])
app.include_router(subjects.router, prefix=f"{BASE_PATH}/api/v1/subjects", tags=["subjects"])
app.include_router(attendance.router, prefix=f"{BASE_PATH}/api/v1/attendance", tags=["attendance"])
app.include_router(timetables.router, prefix=f"{BASE_PATH}/api/v1/timetables", tags=["timetables"])
app.include_router(leaves.router, prefix=f"{BASE_PATH}/api/v1/leaves", tags=["leaves"])
app.include_router(holidays.router, prefix=f"{BASE_PATH}/api/v1/holidays", tags=["holidays"])
app.include_router(calendar.router, prefix=f"{BASE_PATH}/api/v1/calendar", tags=["calendar"])
app.include_router(notifications.router, prefix=f"{BASE_PATH}/api/v1/notifications", tags=["notifications"])
app.include_router(reports.router, prefix=f"{BASE_PATH}/api/v1/reports", tags=["reports"])
app.include_router(settings.router, prefix=f"{BASE_PATH}/api/v1/settings", tags=["settings"])
app.include_router(dashboard.router, prefix=f"{BASE_PATH}/api/v1/dashboard", tags=["dashboard"])
app.include_router(search.router, prefix=f"{BASE_PATH}/api/v1/search", tags=["search"])


# Static files are placed at backend/static/ by the build pipeline
# (one level above this file's directory).
_STATIC_DIR = Path(__file__).resolve().parent.parent / "static"


# SPA fallback - MUST be defined AFTER all API routes
# Use a specific non-api path pattern to avoid catching API routes
@app.get(f"{BASE_PATH}/{{full_path:path}}")
async def spa_fallback(full_path: str) -> Response:
    """Serve static assets or fall back to index.html for SPA routing.

    StaticFiles(html=True) only serves index.html at the mount root —
    it does NOT fall back for sub-paths on browser refresh (e.g.
    /tasks/123 returns 404 instead of index.html). This catch-all fixes
    that: actual files are served as-is; everything else gets index.html
    so React Router can handle the path on the client side.
    """
    # Don't serve SPA for API routes - they should 404 if not matched
    if full_path.startswith("api/"):
        return Response(status_code=404)
    
    if _STATIC_DIR.exists():
        candidate = _STATIC_DIR / full_path
        if candidate.is_file():
            return FileResponse(str(candidate))
        index = _STATIC_DIR / "index.html"
        if index.exists():
            return FileResponse(str(index))
    return Response(status_code=404)
