"""In-memory database store for the Migration Tracker API."""
from typing import Any

# Module-level singleton — persists for the lifetime of the process
_store: dict[str, dict[str, Any]] = {}


def get_store() -> dict[str, dict[str, Any]]:
    """Return the in-memory store for dependency injection."""
    return _store


def init_store(entity_keys: list[str]) -> None:
    """Ensure each entity collection exists in the store (idempotent)."""
    for key in entity_keys:
        _store.setdefault(key, {})