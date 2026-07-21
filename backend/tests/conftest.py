"""Pytest configuration for Planify backend tests."""

import pytest


@pytest.fixture
def anyio_backend():
    """Use only asyncio backend for tests."""
    return "asyncio"
