from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
import os

from .routes.api import router

app = FastAPI(
    title="Tenant Management Portal API",
    description="API for the Tenant Management Portal Worklist Feature",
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

# API routes
app.include_router(router, prefix="/api/v1")

# Serve static files from frontend build
frontend_dist = os.path.join(os.path.dirname(__file__), "..", "..", "frontend", "dist")
frontend_assets = os.path.join(frontend_dist, "assets")
frontend_icons = os.path.join(os.path.dirname(__file__), "..", "..", "frontend", "public", "icons")

if os.path.exists(frontend_assets):
    app.mount("/assets", StaticFiles(directory=frontend_assets), name="assets")

if os.path.exists(frontend_icons):
    app.mount("/icons", StaticFiles(directory=frontend_icons), name="icons")

@app.get("/")
@app.get("/{path:path}")
async def serve_spa(path: str = ""):
    # API routes are handled by the router
    if path.startswith("api/"):
        return None
    
    index_path = os.path.join(frontend_dist, "index.html")
    if os.path.exists(index_path):
        return FileResponse(index_path)
    
    return {"message": "Frontend not built. Run 'npm run build' in frontend directory."}
