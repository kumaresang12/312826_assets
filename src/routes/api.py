from typing import Any, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Response

from src.database import get_store
from src.schemas import (
    ChatCreateRequest,
    ChatListResponse,
    ChatResponse,
    ChatUpdateRequest,
    ClientResponse,
    DashboardSummary,
    FavoriteCreateRequest,
    FavoriteListResponse,
    FavoriteResponse,
    MarketplaceItemResponse,
    MarketplaceListResponse,
    NotificationListResponse,
    NotificationReadRequest,
    NotificationResponse,
    ProjectCreateRequest,
    ProjectListResponse,
    ProjectResponse,
    ProjectUpdateRequest,
    StepResponse,
    WorklistTaskListResponse,
    WorklistTaskResponse,
    WorklistTaskStatusUpdateRequest,
)
from src.services import core

router = APIRouter()


# ---------------------------------------------------------------------------
# Clients
# ---------------------------------------------------------------------------
@router.get("/clients", response_model=List[ClientResponse])
def list_clients(
    search: Optional[str] = Query(default=None, max_length=200),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_clients(store, search=search)


# ---------------------------------------------------------------------------
# Projects
# ---------------------------------------------------------------------------
@router.get("/projects", response_model=ProjectListResponse)
def list_projects(
    search: Optional[str] = Query(default=None, max_length=200),
    client_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_projects(
        store, search=search, client_id=client_id, page=page, page_size=page_size
    )


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(
    body: ProjectCreateRequest, store: dict[str, Any] = Depends(get_store)
):
    record, error = core.create_project(store, body)
    if error:
        raise HTTPException(status_code=error[0], detail=error[1])
    return record


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    record = core.get_project(store, project_id)
    if not record:
        raise HTTPException(status_code=404, detail="Project not found")
    return record


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: str,
    body: ProjectUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    record = core.update_project(store, project_id, body)
    if not record:
        raise HTTPException(status_code=404, detail="Project not found")
    return record


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    ok = core.delete_project(store, project_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Project not found")
    return Response(status_code=204)


# ---------------------------------------------------------------------------
# Steps
# ---------------------------------------------------------------------------
@router.get("/steps", response_model=List[StepResponse])
def list_steps(
    project_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=200),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_steps(store, project_id=project_id, search=search)


# ---------------------------------------------------------------------------
# Worklist tasks
# ---------------------------------------------------------------------------
@router.get("/worklist/tasks", response_model=WorklistTaskListResponse)
def list_worklist_tasks(
    search: Optional[str] = Query(default=None, max_length=200),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    task_type: List[str] = Query(default=[]),
    status: List[str] = Query(default=[]),
    view: str = Query(default="list"),
    sort_by: str = Query(default="assigned_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    if sort_by not in {"assigned_at", "client_name", "project_name", "step_name", "task_type"}:
        raise HTTPException(status_code=422, detail="Invalid sort_by")
    if order not in {"asc", "desc"}:
        raise HTTPException(status_code=422, detail="Invalid order")
    if view not in {"list", "grouped"}:
        raise HTTPException(status_code=422, detail="Invalid view")
    return core.list_worklist_tasks(
        store,
        search=search,
        client_ids=client_id or None,
        project_ids=project_id or None,
        task_types=task_type or None,
        statuses=status or None,
        view=view,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/worklist/tasks/{task_id}", response_model=WorklistTaskResponse)
def get_worklist_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    record = core.get_worklist_task(store, task_id)
    if not record:
        raise HTTPException(status_code=404, detail="Task not found")
    return record


@router.patch("/worklist/tasks/{task_id}", response_model=WorklistTaskResponse)
def update_worklist_task_status(
    task_id: str,
    body: WorklistTaskStatusUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    record = core.update_worklist_task_status(store, task_id, body.status)
    if not record:
        raise HTTPException(status_code=404, detail="Task not found")
    return record


# ---------------------------------------------------------------------------
# Dashboard
# ---------------------------------------------------------------------------
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_summary(store)


# ---------------------------------------------------------------------------
# Marketplace
# ---------------------------------------------------------------------------
@router.get("/marketplace/items", response_model=MarketplaceListResponse)
def list_marketplace_items(
    search: Optional[str] = Query(default=None, max_length=200),
    category: List[str] = Query(default=[]),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_marketplace_items(
        store,
        search=search,
        categories=category or None,
        page=page,
        page_size=page_size,
    )


@router.get("/marketplace/items/{item_id}", response_model=MarketplaceItemResponse)
def get_marketplace_item(item_id: str, store: dict[str, Any] = Depends(get_store)):
    record = core.get_marketplace_item(store, item_id)
    if not record:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return record


# ---------------------------------------------------------------------------
# Favorites
# ---------------------------------------------------------------------------
@router.get("/favorites", response_model=FavoriteListResponse)
def list_favorites(
    search: Optional[str] = Query(default=None, max_length=200),
    entity_type: List[str] = Query(default=[]),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_favorites(
        store,
        search=search,
        entity_types=entity_type or None,
        page=page,
        page_size=page_size,
    )


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def create_favorite(
    body: FavoriteCreateRequest, store: dict[str, Any] = Depends(get_store)
):
    record, error = core.create_favorite(store, body)
    if error:
        raise HTTPException(status_code=error[0], detail=error[1])
    return record


@router.delete("/favorites/{favorite_id}", status_code=204)
def delete_favorite(favorite_id: str, store: dict[str, Any] = Depends(get_store)):
    ok = core.delete_favorite(store, favorite_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return Response(status_code=204)


# ---------------------------------------------------------------------------
# Chats
# ---------------------------------------------------------------------------
@router.get("/chats", response_model=ChatListResponse)
def list_chats(
    search: Optional[str] = Query(default=None, max_length=200),
    archived: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_chats(
        store, search=search, archived=archived, page=page, page_size=page_size
    )


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(body: ChatCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_chat(store, body)


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    ok = core.delete_chat(store, chat_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Chat not found")
    return Response(status_code=204)


@router.patch("/chats/{chat_id}", response_model=ChatResponse)
def update_chat(
    chat_id: str,
    body: ChatUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    record = core.update_chat(store, chat_id, body)
    if not record:
        raise HTTPException(status_code=404, detail="Chat not found")
    return record


# ---------------------------------------------------------------------------
# Notifications
# ---------------------------------------------------------------------------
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


@router.patch(
    "/notifications/{notification_id}/read", response_model=NotificationResponse
)
def mark_notification_read(
    notification_id: str,
    body: NotificationReadRequest,
    store: dict[str, Any] = Depends(get_store),
):
    record = core.mark_notification_read(store, notification_id, body.read)
    if not record:
        raise HTTPException(status_code=404, detail="Notification not found")
    return record