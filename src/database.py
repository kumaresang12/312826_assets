from typing import Any

# Module-level singleton — persists for the lifetime of the process
_store: dict[str, dict[str, Any]] = {}

# Counter for student ID generation
_counters: dict[str, int] = {"student_sequence": 0}


def get_store() -> dict[str, dict[str, Any]]:
    return _store


def get_counters() -> dict[str, int]:
    return _counters


def init_store(entity_keys: list[str]) -> None:
    """Ensure each entity collection exists in the store (idempotent)."""
    for key in entity_keys:
        _store.setdefault(key, {})