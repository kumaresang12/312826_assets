from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.services import core
from src.schemas import (
    TaskStatusUpdateRequest,
    FavoriteCreateRequest,
    ChatCreateRequest,
)

router = APIRouter()

# Default user ID for demo purposes
DEFAULT_USER_ID = "user-001"


@router.get("/worklist")
def get_worklist(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    step_id: List[str] = Query(default=[]),
    status: List[str] = Query(default=[]),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist(
        store,
        user_id=DEFAULT_USER_ID,
        search=search,
        client_ids=client_id or None,
        project_ids=project_id or None,
        step_ids=step_id or None,
        statuses=status or None,
        page=page,
        page_size=page_size,
    )


@router.get("/worklist/flat")
def get_worklist_flat(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    step_id: List[str] = Query(default=[]),
    status: List[str] = Query(default=[]),
    sort_by: str = Query(default="client"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist_flat(
        store,
        user_id=DEFAULT_USER_ID,
        search=search,
        client_ids=client_id or None,
        project_ids=project_id or None,
        step_ids=step_id or None,
        statuses=status or None,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/worklist/filters")
def get_worklist_filters(store: dict[str, Any] = Depends(get_store)):
    return core.get_worklist_filters(store, user_id=DEFAULT_USER_ID)


@router.get("/tasks/{task_id}")
def get_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_task(store, task_id=task_id, user_id=DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.patch("/tasks/{task_id}")
def update_task_status(
    task_id: str,
    body: TaskStatusUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_task_status(
        store, task_id=task_id, user_id=DEFAULT_USER_ID, status=body.status
    )
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.get("/clients")
def get_clients(
    search: Optional[str] = Query(default=None, max_length=255),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_clients(store, search=search, page=page, page_size=page_size)


@router.get("/clients/{client_id}")
def get_client(client_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_client(store, client_id=client_id)
    if not result:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.get("/projects")
def get_projects(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(
        store, search=search, client_id=client_id, page=page, page_size=page_size
    )


@router.get("/projects/{project_id}")
def get_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_project(store, project_id=project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.get("/dashboard/stats")
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store, user_id=DEFAULT_USER_ID)


@router.get("/marketplace/items")
def get_marketplace_items(
    search: Optional[str] = Query(default=None, max_length=255),
    category: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_marketplace_items(
        store,
        search=search,
        category=category,
        page=page,
        page_size=page_size,
        user_id=DEFAULT_USER_ID,
    )


@router.get("/marketplace/items/{item_id}")
def get_marketplace_item(item_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_marketplace_item(store, item_id=item_id, user_id=DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return result


@router.get("/favorites")
def get_favorites(
    entity_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_favorites(
        store,
        user_id=DEFAULT_USER_ID,
        entity_type=entity_type,
        page=page,
        page_size=page_size,
    )


@router.post("/favorites", status_code=201)
def add_favorite(body: FavoriteCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.add_favorite(
        store,
        user_id=DEFAULT_USER_ID,
        entity_type=body.entity_type,
        entity_id=body.entity_id,
    )
    if result.get("error") == "already_exists":
        raise HTTPException(status_code=422, detail="Favorite already exists")
    if result.get("error") == "entity_not_found":
        raise HTTPException(status_code=400, detail="Entity not found")
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(favorite_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.remove_favorite(store, favorite_id=favorite_id, user_id=DEFAULT_USER_ID)
    if not success:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


@router.get("/users/me")
def get_current_user(store: dict[str, Any] = Depends(get_store)):
    result = core.get_current_user(store, user_id=DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.get("/chats")
def get_chats(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_chats(store, user_id=DEFAULT_USER_ID, page=page, page_size=page_size)


@router.post("/chats", status_code=201)
def create_chat(body: ChatCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_chat(
        store,
        user_id=DEFAULT_USER_ID,
        title=body.title,
        project_id=body.project_id,
    )
    if result.get("error") == "project_not_found":
        raise HTTPException(status_code=400, detail="Project not found")
    return result


@router.get("/chats/archived")
def get_archived_chats(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_archived_chats(
        store, user_id=DEFAULT_USER_ID, page=page, page_size=page_size
    )


@router.get("/chats/{chat_id}")
def get_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_chat(store, chat_id=chat_id, user_id=DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_chat(store, chat_id=chat_id, user_id=DEFAULT_USER_ID)
    if not success:
        raise HTTPException(status_code=404, detail="Chat not found")
    return None


@router.patch("/chats/{chat_id}/archive")
def archive_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.archive_chat(store, chat_id=chat_id, user_id=DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result