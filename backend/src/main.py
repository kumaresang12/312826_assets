import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, Request
from fastapi.responses import FileResponse, Response
from starlette.middleware.base import BaseHTTPMiddleware

from src.routes.api import router

# Load .env from backend/ (one level above src/).
# Must happen before any os.getenv() call.
load_dotenv(Path(__file__).resolve().parent.parent / ".env")

# BASE_PATH is set by the deployment environment (ALB routing prefix).
# All API routes and static assets are served under this prefix.
# Strip trailing slash so prefix="" when APP_BASE_PATH is "/" or unset.
BASE_PATH = os.getenv("APP_BASE_PATH", "").rstrip("/")

app = FastAPI(title="Planify API", version="1.0.0")

# Static files are placed at backend/static/ by the build pipeline
# (one level above this file's directory).
_STATIC_DIR = Path(__file__).resolve().parent.parent / "static"


class SPAFallbackMiddleware(BaseHTTPMiddleware):
    """Middleware to serve SPA fallback for non-API routes."""

    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        
        # If the response is 404 and it's NOT an API route, serve index.html
        path = request.url.path
        if BASE_PATH:
            # Strip base path prefix for checking
            if path.startswith(BASE_PATH):
                path = path[len(BASE_PATH):]
        
        # Only serve SPA fallback for non-API GET requests that return 404
        if (
            response.status_code == 404
            and request.method == "GET"
            and not path.startswith("/api")
        ):
            index = _STATIC_DIR / "index.html"
            if index.exists():
                return FileResponse(str(index))
        
        return response


# Add SPA fallback middleware
app.add_middleware(SPAFallbackMiddleware)

# Routes in api.py already carry the /api/... prefix.
# Including with prefix=BASE_PATH makes every route live at
# {BASE_PATH}/api/... — matching the ALB-level routing and the
# frontend BASE constant.
app.include_router(router, prefix=BASE_PATH)


@app.get(f"{BASE_PATH}/{{full_path:path}}")
async def serve_static(full_path: str) -> Response:
    """Serve static assets from the static directory."""
    if _STATIC_DIR.exists():
        candidate = _STATIC_DIR / full_path
        if candidate.is_file():
            return FileResponse(str(candidate))
    return Response(status_code=404)
