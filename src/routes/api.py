from typing import Any, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Response

from src.database import get_store
from src.schemas import (
    Chat,
    ChatCreate,
    ChatListResponse,
    Client,
    DashboardSummary,
    Favorite,
    FavoriteCreate,
    FavoriteListResponse,
    MarketplaceItem,
    MarketplaceListResponse,
    Notification,
    NotificationListResponse,
    NotificationReadUpdate,
    Project,
    ProjectCreate,
    ProjectListResponse,
    ProjectUpdate,
    WorklistGroupedResponse,
    WorklistTask,
    WorklistTaskListResponse,
    WorklistTaskStatusUpdate,
)
from src.services import core

router = APIRouter()


# ─────────────────────────────────────────────────────────────
# Health
# ─────────────────────────────────────────────────────────────
@router.get("/health")
def health_check(store: dict[str, Any] = Depends(get_store)):
    return {"status": "healthy"}


# ─────────────────────────────────────────────────────────────
# Clients
# ─────────────────────────────────────────────────────────────
@router.get("/clients", response_model=List[Client])
def list_clients(
    search: Optional[str] = Query(default=None, max_length=200),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_clients(store, search=search)


# ─────────────────────────────────────────────────────────────
# Projects
# ─────────────────────────────────────────────────────────────
@router.get("/projects", response_model=ProjectListResponse)
def list_projects(
    search: Optional[str] = Query(default=None, max_length=200),
    client_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_projects(
        store, search=search, client_id=client_id, page=page, page_size=page_size
    )


@router.post("/projects", response_model=Project, status_code=201)
def create_project(body: ProjectCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_project(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.get("/projects/{project_id}", response_model=Project)
def get_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    record = core.get_project(store, project_id)
    if not record:
        raise HTTPException(status_code=404, detail="Not found")
    return record


@router.put("/projects/{project_id}", response_model=Project)
def update_project(
    project_id: str,
    body: ProjectUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    record = core.update_project(store, project_id, body)
    if not record:
        raise HTTPException(status_code=404, detail="Not found")
    return record


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    ok = core.delete_project(store, project_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Not found")
    return Response(status_code=204)


# ─────────────────────────────────────────────────────────────
# Worklist
# ─────────────────────────────────────────────────────────────
@router.get("/worklist", response_model=WorklistTaskListResponse)
def list_worklist_tasks(
    search: Optional[str] = Query(default=None, max_length=200),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    task_type: List[str] = Query(default=[]),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="assigned_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_worklist_tasks(
        store,
        search=search,
        client_ids=client_id or None,
        project_ids=project_id or None,
        task_types=task_type or None,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/worklist/grouped", response_model=WorklistGroupedResponse)
def list_worklist_grouped_by_client(
    search: Optional[str] = Query(default=None, max_length=200),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    task_type: List[str] = Query(default=[]),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_worklist_grouped_by_client(
        store,
        search=search,
        client_ids=client_id or None,
        project_ids=project_id or None,
        task_types=task_type or None,
        page=page,
        page_size=page_size,
    )


@router.get("/worklist/{task_id}", response_model=WorklistTask)
def get_worklist_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    record = core.get_worklist_task(store, task_id)
    if not record:
        raise HTTPException(status_code=404, detail="Not found")
    return record


@router.patch("/worklist/{task_id}/status", response_model=WorklistTask)
def update_worklist_task_status(
    task_id: str,
    body: WorklistTaskStatusUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    record = core.update_worklist_task_status(store, task_id, body.status)
    if not record:
        raise HTTPException(status_code=404, detail="Not found")
    return record


# ─────────────────────────────────────────────────────────────
# Dashboard
# ─────────────────────────────────────────────────────────────
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_summary(store)


# ─────────────────────────────────────────────────────────────
# Marketplace
# ─────────────────────────────────────────────────────────────
@router.get("/marketplace", response_model=MarketplaceListResponse)
def list_marketplace_items(
    search: Optional[str] = Query(default=None, max_length=200),
    category: List[str] = Query(default=[]),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_marketplace_items(
        store,
        search=search,
        categories=category or None,
        page=page,
        page_size=page_size,
    )


@router.get("/marketplace/{item_id}", response_model=MarketplaceItem)
def get_marketplace_item(item_id: str, store: dict[str, Any] = Depends(get_store)):
    record = core.get_marketplace_item(store, item_id)
    if not record:
        raise HTTPException(status_code=404, detail="Not found")
    return record


# ─────────────────────────────────────────────────────────────
# Favorites
# ─────────────────────────────────────────────────────────────
@router.get("/favorites", response_model=FavoriteListResponse)
def list_favorites(
    search: Optional[str] = Query(default=None, max_length=200),
    entity_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_favorites(
        store,
        search=search,
        entity_type=entity_type,
        page=page,
        page_size=page_size,
    )


@router.post("/favorites", response_model=Favorite, status_code=201)
def create_favorite(body: FavoriteCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_favorite(store, body)


@router.delete("/favorites/{favorite_id}", status_code=204)
def delete_favorite(favorite_id: str, store: dict[str, Any] = Depends(get_store)):
    ok = core.delete_favorite(store, favorite_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Not found")
    return Response(status_code=204)


# ─────────────────────────────────────────────────────────────
# Notifications
# ─────────────────────────────────────────────────────────────
@router.get("/notifications", response_model=NotificationListResponse)
def list_notifications(
    unread_only: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_notifications(
        store, unread_only=unread_only, page=page, page_size=page_size
    )


@router.patch("/notifications/{notification_id}/read", response_model=Notification)
def mark_notification_read(
    notification_id: str,
    body: NotificationReadUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    record = core.mark_notification_read(store, notification_id, body.is_read)
    if not record:
        raise HTTPException(status_code=404, detail="Not found")
    return record


# ─────────────────────────────────────────────────────────────
# Chats
# ─────────────────────────────────────────────────────────────
@router.get("/chats", response_model=ChatListResponse)
def list_chats(
    search: Optional[str] = Query(default=None, max_length=200),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_chats(store, search=search, page=page, page_size=page_size)


@router.post("/chats", response_model=Chat, status_code=201)
def create_chat(body: ChatCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_chat(store, body)


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    ok = core.delete_chat(store, chat_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Not found")
    return Response(status_code=204)