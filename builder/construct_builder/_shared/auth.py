"""API key auth via the X-API-Key header. Disabled when SERVER_API_KEY is unset."""

from __future__ import annotations

import os

from fastapi import HTTPException, Request

from .logger import create_logger

log = create_logger("auth")

_API_KEY = os.environ.get("SERVER_API_KEY")
if not _API_KEY:
    log.warn("SERVER_API_KEY unset — all requests unauthenticated (dev mode)")


def require_api_key(request: Request) -> None:
    if not _API_KEY:
        return
    key = request.headers.get("x-api-key")
    if not key or key != _API_KEY:
        raise HTTPException(status_code=401, detail="Unauthorized: provide your API key in the X-API-Key header")
