"""Codegen service entry point. Run with ``uvicorn construct_codegen.main:app``."""

from __future__ import annotations

import asyncio
import os
from contextlib import asynccontextmanager
from typing import AsyncIterator

from dotenv import load_dotenv

load_dotenv()  # must run before any other project imports so LOG_LEVEL etc. are set

from ._shared.logger import create_logger  # noqa: E402
from ._shared.session import reap_idle_sessions
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .routes import router

log = create_logger("server")


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    log.info("server starting up")
    task = asyncio.create_task(reap_idle_sessions())
    app.state.reaper_task = task
    yield
    log.info("server shutting down")
    task.cancel()
    try:
        await task
    except asyncio.CancelledError:
        pass


def create_app() -> FastAPI:
    app = FastAPI(title="Construct codegen", version="0.1.0", lifespan=lifespan)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "X-API-Key", "X-Session-Token"],
    )
    app.include_router(router)
    return app


app = create_app()


if __name__ == "__main__":
    import uvicorn

    port = int(os.environ.get("PORT", "8051"))
    host = os.environ.get("HOST", "0.0.0.0")
    uvicorn.run("construct_codegen.main:app", host=host, port=port, reload=False)
