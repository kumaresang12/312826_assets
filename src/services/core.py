import uuid
from datetime import datetime, timedelta
from typing import Any, Optional, Union

from src.database import get_store
from src.schemas import (
    ProjectCreateRequest, ProjectUpdateRequest,
    UserPreferencesUpdateRequest, FavoriteCreateRequest, ChatCreateRequest
)


def _now() -> datetime:
    return datetime.utcnow()


def _get_client_for_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    return store["clients"].get(project["client_id"])


def _get_project_for_step(store: dict[str, Any], step_id: str) -> Optional[dict]:
    step = store["steps"].get(step_id)
    if not step:
        return None
    return