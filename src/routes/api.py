from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response

from src.database import get_store
from src.schemas import (
    ClientResponse,
    ProjectCreate,
    ProjectUpdate,
    ProjectResponse,
    PaginatedProjects,
    StepResponse,
    WorklistTaskResponse,
    PaginatedWorklistTasks,
    WorklistTaskStatusUpdate,
    GroupedWorklistResponse,
    WorklistFilterOptions,
    DashboardSummary,
    MarketplaceItemResponse,
    PaginatedMarketplaceItems,
    FavoriteCreate,
    FavoriteResponse,
    NotificationList,
    NotificationResponse,
    NotificationReadUpdate,
    GlobalSearchResults,
    UserPreferences,
    UserPreferencesUpdate,
    ChatCreate,
    ChatResponse,
)
from src.services import core

router = APIRouter()


# ────────────────────────────────────────────────────────────
# Clients
# ────────────────────────────────────────────────────────────
@router.get("/clients", response_model=List[ClientResponse])
def get_clients(
    search: Optional[str] = Query(default=None, max_length=200),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_clients(store, search=search)


# ────────────────────────────────────────────────────────────
# Projects
# ────────────────────────────────────────────────────────────
@router.get("/projects", response_model=PaginatedProjects)
def get_projects(
    search: Optional[str] = Query(default=None, max_length=200),
    client_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(
        store,
        search=search,
        client_id=client_id,
        page=page,
        page_size=page_size,
    )


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(
    body: ProjectCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result, error = core.create_project(store, body)
    if error == "client_not_found":
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    project = core.get_project(store, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: str,
    body: ProjectUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result, error = core.update_project(store, project_id, body)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Project not found")
    if error == "client_not_found":
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    ok = core.delete_project(store, project_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Project not found")
    return Response(status_code=204)


# ────────────────────────────────────────────────────────────
# Steps
# ────────────────────────────────────────────────────────────
@router.get("/steps", response_model=List[StepResponse])
def get_steps(
    project_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=200),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_steps(store, project_id=project_id, search=search)


# ────────────────────────────────────────────────────────────
# Worklist
# ────────────────────────────────────────────────────────────
@router.get("/worklist/tasks", response_model=PaginatedWorklistTasks)
def get_worklist_tasks(
    search: Optional[str] = Query(default=None, max_length=200),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    task_type: List[str] = Query(default=[]),
    status: Optional[str] = Query(default=None),
    view: Optional[str] = Query(default="flat"),
    sort_by: str = Query(default="assigned_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist_tasks(
        store,
        search=search,
        client_id=client_id or None,
        project_id=project_id or None,
        task_type=task_type or None,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/worklist/grouped", response_model=GroupedWorklistResponse)
def get_worklist_grouped(
    search: Optional[str] = Query(default=None, max_length=200),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    task_type: List[str] = Query(default=[]),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist_grouped(
        store,
        search=search,
        client_id=client_id or None,
        project_id=project_id or None,
        task_type=task_type or None,
        status=status,
        page=page,
        page_size=page_size,
    )


@router.get("/worklist/tasks/{task_id}", response_model=WorklistTaskResponse)
def get_worklist_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    task = core.get_worklist_task(store, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.patch("/worklist/tasks/{task_id}/status", response_model=WorklistTaskResponse)
def update_worklist_task_status(
    task_id: str,
    body: WorklistTaskStatusUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    task = core.update_worklist_task_status(store, task_id, body.status)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.get("/worklist/filters/options", response_model=WorklistFilterOptions)
def get_worklist_filter_options(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist_filter_options(store)


# ────────────────────────────────────────────────────────────
# Dashboard
# ────────────────────────────────────────────────────────────
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_summary(store)


# ────────────────────────────────────────────────────────────
# Marketplace
# ────────────────────────────────────────────────────────────
@router.get("/marketplace/items", response_model=PaginatedMarketplaceItems)
def get_marketplace_items(
    search: Optional[str] = Query(default=None, max_length=200),
    category: List[str] = Query(default=[]),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_marketplace_items(
        store,
        search=search,
        category=category or None,
        page=page,
        page_size=page_size,
    )


@router.get("/marketplace/items/{item_id}", response_model=MarketplaceItemResponse)
def get_marketplace_item(
    item_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    item = core.get_marketplace_item(store, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return item


# ────────────────────────────────────────────────────────────
# Favorites
# ────────────────────────────────────────────────────────────
@router.get("/favorites", response_model=List[FavoriteResponse])
def get_favorites(
    type: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_favorites(store, type_filter=type)


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def create_favorite(
    body: FavoriteCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result, error = core.create_favorite(store, body)
    if error == "duplicate_favorite":
        raise HTTPException(status_code=422, detail="Favorite already exists")
    if error == "target_not_found":
        raise HTTPException(status_code=422, detail="Target not found")
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def delete_favorite(
    favorite_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    ok = core.delete_favorite(store, favorite_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return Response(status_code=204)


# ────────────────────────────────────────────────────────────
# Notifications
# ────────────────────────────────────────────────────────────
@router.get("/notifications", response_model=NotificationList)
def get_notifications(
    unread_only: bool = Query(default=False),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_notifications(store, unread_only=unread_only)


@router.patch("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(
    notification_id: str,
    body: NotificationReadUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    notif = core.mark_notification_read(store, notification_id, body.read)
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")
    return notif


# ────────────────────────────────────────────────────────────
# Global Search
# ────────────────────────────────────────────────────────────
@router.get("/global/search", response_model=GlobalSearchResults)
def global_search(
    q: str = Query(..., min_length=1, max_length=200),
    store: dict[str, Any] = Depends(get_store),
):
    return core.global_search(store, q=q)


# ────────────────────────────────────────────────────────────
# User Preferences
# ────────────────────────────────────────────────────────────
@router.get("/user/preferences", response_model=UserPreferences)
def get_user_preferences(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_user_preferences(store)


@router.put("/user/preferences", response_model=UserPreferences)
def update_user_preferences(
    body: UserPreferencesUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    return core.update_user_preferences(store, body)


# ────────────────────────────────────────────────────────────
# Chats
# ────────────────────────────────────────────────────────────
@router.get("/chats", response_model=List[ChatResponse])
def get_chats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_chats(store)


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(
    body: ChatCreate,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_chat(store, body)


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    ok = core.delete_chat(store, chat_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Chat not found")
    return Response(status_code=204)