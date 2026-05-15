"""Builder service entry point. Run with ``uvicorn construct_builder.main:app``."""

from __future__ import annotations

import asyncio
import os

from dotenv import load_dotenv

load_dotenv()

# Expand any $HOME or ~ in DOCKER_HOST that dotenv won't resolve automatically
if docker_host := os.environ.get("DOCKER_HOST"):
    os.environ["DOCKER_HOST"] = os.path.expandvars(os.path.expanduser(docker_host))

from ._shared.session import reap_idle_sessions
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .routes import router


def create_app() -> FastAPI:
    app = FastAPI(title="Construct builder", version="0.1.0")
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "X-API-Key", "X-Session-Token"],
    )

    @app.on_event("startup")
    async def _start_reaper() -> None:
        app.state.reaper_task = asyncio.create_task(reap_idle_sessions())

    @app.on_event("shutdown")
    async def _stop_reaper() -> None:
        task = getattr(app.state, "reaper_task", None)
        if task:
            task.cancel()

    app.include_router(router)
    return app


app = create_app()


if __name__ == "__main__":
    import uvicorn

    port = int(os.environ.get("PORT", "8052"))
    host = os.environ.get("HOST", "0.0.0.0")
    uvicorn.run("construct_builder.main:app", host=host, port=port, reload=False)
