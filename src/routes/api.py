from typing import Any, List, Optional

from fastapi import APIRouter, Body, Depends, HTTPException, Query, Response

from src.database import get_store
from src.schemas import (
    Chat,
    ChatCreate,
    Client,
    Favorite,
    FavoriteCreate,
    MarketplaceItem,
    MarketplaceItemListResponse,
    Notification,
    NotificationReadUpdate,
    Project,
    ProjectCreate,
    ProjectListResponse,
    WorklistSummary,
    WorklistTask,
    WorklistTaskListResponse,
    WorklistTaskStatusUpdate,
)
from src.services import core

router = APIRouter()


# ---------- Health ----------
@router.get("/health")
def health_check():
    return {"status": "healthy"}


# ---------- Clients ----------
@router.get("/clients", response_model=List[Client])
def list_clients(store: dict[str, Any] = Depends(get_store)):
    return core.list_clients(store)


# ---------- Projects ----------
@router.get("/projects", response_model=ProjectListResponse)
def list_projects(
    client_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_projects(store, client_id=client_id, search=search, page=page, page_size=page_size)


@router.post("/projects", response_model=Project, status_code=201)
def create_project(body: ProjectCreate, store: dict[str, Any] = Depends(get_store)):
    record = core.create_project(store, body)
    if record is None:
        raise HTTPException(status_code=404, detail="Client not found")
    return record


@router.get("/projects/{project_id}", response_model=Project)
def get_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    record = core.get_project(store, project_id)
    if not record:
        raise HTTPException(status_code=404, detail="Not found")
    return record


@router.put("/projects/{project_id}", response_model=Project)
def update_project(project_id: str, body: ProjectCreate, store: dict[str, Any] = Depends(get_store)):
    record, err = core.update_project(store, project_id, body)
    if err == "client_not_found":
        raise HTTPException(status_code=404, detail="Client not found")
    if not record:
        raise HTTPException(status_code=404, detail="Not found")
    return record


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_project(store, project_id):
        raise HTTPException(status_code=404, detail="Not found")
    return Response(status_code=204)


# ---------- Worklist ----------
@router.get("/worklist/tasks", response_model=WorklistTaskListResponse)
def list_worklist_tasks(
    search: Optional[str] = Query(default=None),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    task_type: List[str] = Query(default=[]),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="assigned_at"),
    order: str = Query(default="desc"),
    view: str = Query(default="flat"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    if sort_by not in {"client_name", "project_name", "step_name", "task_type", "assigned_at"}:
        raise HTTPException(status_code=422, detail="Invalid sort_by")
    if order not in {"asc", "desc"}:
        raise HTTPException(status_code=422, detail="Invalid order")
    if view not in {"flat", "grouped"}:
        raise HTTPException(status_code=422, detail="Invalid view")
    return core.list_worklist_tasks(
        store,
        search=search,
        client_ids=client_id or None,
        project_ids=project_id or None,
        task_types=task_type or None,
        status=status,
        sort_by=sort_by,
        order=order,
        view=view,
        page=page,
        page_size=page_size,
    )


@router.get("/worklist/tasks/{task_id}", response_model=WorklistTask)
def get_worklist_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    record = core.get_worklist_task(store, task_id)
    if not record:
        raise HTTPException(status_code=404, detail="Not found")
    return record


@router.patch("/worklist/tasks/{task_id}/status", response_model=WorklistTask)
def update_worklist_task_status(
    task_id: str,
    body: WorklistTaskStatusUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    record = core.update_worklist_task_status(store, task_id, body.status)
    if not record:
        raise HTTPException(status_code=404, detail="Not found")
    return record


@router.get("/worklist/summary", response_model=WorklistSummary)
def get_worklist_summary(store: dict[str, Any] = Depends(get_store)):
    return core.get_worklist_summary(store)


# ---------- Marketplace ----------
@router.get("/marketplace/items", response_model=MarketplaceItemListResponse)
def list_marketplace_items(
    search: Optional[str] = Query(default=None),
    category: List[str] = Query(default=[]),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_marketplace_items(
        store, search=search, categories=category or None, page=page, page_size=page_size
    )


@router.get("/marketplace/items/{item_id}", response_model=MarketplaceItem)
def get_marketplace_item(item_id: str, store: dict[str, Any] = Depends(get_store)):
    record = core.get_marketplace_item(store, item_id)
    if not record:
        raise HTTPException(status_code=404, detail="Not found")
    return record


# ---------- Favorites ----------
@router.get("/favorites", response_model=List[Favorite])
def list_favorites(store: dict[str, Any] = Depends(get_store)):
    return core.list_favorites(store)


@router.post("/favorites", response_model=Favorite, status_code=201)
def create_favorite(body: FavoriteCreate, store: dict[str, Any] = Depends(get_store)):
    record, err = core.create_favorite(store, body)
    if err == "target_not_found":
        raise HTTPException(status_code=404, detail="Target not found")
    if err == "duplicate":
        raise HTTPException(status_code=422, detail="Favorite already exists")
    return record


@router.delete("/favorites/{favorite_id}", status_code=204)
def delete_favorite(favorite_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_favorite(store, favorite_id):
        raise HTTPException(status_code=404, detail="Not found")
    return Response(status_code=204)


# ---------- Notifications ----------
@router.get("/notifications", response_model=List[Notification])
def list_notifications(store: dict[str, Any] = Depends(get_store)):
    return core.list_notifications(store)


@router.patch("/notifications/{notification_id}/read", response_model=Notification)
def mark_notification_read(
    notification_id: str,
    body: Optional[NotificationReadUpdate] = Body(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    is_read = True if body is None or body.is_read is None else body.is_read
    record = core.mark_notification_read(store, notification_id, is_read)
    if not record:
        raise HTTPException(status_code=404, detail="Not found")
    return record


# ---------- Chats ----------
@router.get("/chats", response_model=List[Chat])
def list_chats(store: dict[str, Any] = Depends(get_store)):
    return core.list_chats(store)


@router.post("/chats", response_model=Chat, status_code=201)
def create_chat(body: ChatCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_chat(store, body)


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_chat(store, chat_id):
        raise HTTPException(status_code=404, detail="Not found")
    return Response(status_code=204)