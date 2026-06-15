"""API route handlers."""
from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.services import core
from src.schemas import (
    ClientCreate, ClientUpdate, ClientResponse, ClientListResponse,
    ProjectCreate, ProjectUpdate, ProjectResponse, ProjectListResponse,
    WorklistTaskResponse, WorklistTaskListResponse, WorklistTaskStatusUpdate,
    WorklistGroupedResponse, WorklistFilterOptions,
    DashboardStatsResponse, RecentActivityResponse,
    MarketplaceItem, MarketplaceItemResponse, MarketplaceItemListResponse,
    MarketplaceInstallRequest, MarketplaceInstallResponse,
    FavoriteCreate, FavoriteResponse, FavoriteListResponse,
    ChatCreate, ChatUpdate, ChatResponse, ChatDetailResponse, ChatListResponse,
    ChatMessageCreate, ChatMessageResponse,
    UserResponse, UserUpdate,
    NotificationResponse, NotificationListResponse, NotificationCountResponse,
    MarkAllReadResponse,
)

router = APIRouter()

# Default user ID for demo purposes
DEFAULT_USER_ID = "00000000-0000-0000-0000-000000000001"


# Health Check
@router.get("/health")
def health_check():
    return {"status": "healthy"}


# Worklist Tasks
@router.get("/worklist/tasks", response_model=WorklistTaskListResponse)
def get_worklist_tasks(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    task_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="assigned_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    view: str = Query(default="flat"),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist_tasks(
        store,
        user_id=DEFAULT_USER_ID,
        search=search,
        client_id=client_id,
        project_id=project_id,
        task_type=task_type,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/worklist/tasks/grouped", response_model=WorklistGroupedResponse)
def get_worklist_tasks_grouped(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    task_type: Optional[str] = Query(default=None),
    clients_page: int = Query(default=1, ge=1),
    clients_per_page: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist_tasks_grouped(
        store,
        user_id=DEFAULT_USER_ID,
        search=search,
        client_id=client_id,
        project_id=project_id,
        task_type=task_type,
        clients_page=clients_page,
        clients_per_page=clients_per_page,
    )


@router.get("/worklist/tasks/{task_id}", response_model=WorklistTaskResponse)
def get_worklist_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_worklist_task(store, task_id, DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.patch("/worklist/tasks/{task_id}", response_model=WorklistTaskResponse)
def update_worklist_task_status(
    task_id: str,
    body: WorklistTaskStatusUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_worklist_task_status(store, task_id, DEFAULT_USER_ID, body.status)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.get("/worklist/filters", response_model=WorklistFilterOptions)
def get_worklist_filter_options(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist_filter_options(store, DEFAULT_USER_ID)


# Clients
@router.get("/clients", response_model=ClientListResponse)
def get_clients(
    search: Optional[str] = Query(default=None, max_length=255),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_clients(store, search=search, page=page, page_size=page_size)


@router.post("/clients", response_model=ClientResponse, status_code=201)
def create_client(
    body: ClientCreate,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_client(store, body)


@router.get("/clients/{client_id}", response_model=ClientResponse)
def get_client(
    client_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_client(store, client_id)
    if not result:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.put("/clients/{client_id}", response_model=ClientResponse)
def update_client(
    client_id: str,
    body: ClientUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_client(store, client_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.delete("/clients/{client_id}", status_code=204)
def delete_client(
    client_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success, error = core.delete_client(store, client_id)
    if not success:
        if error == "not_found":
            raise HTTPException(status_code=404, detail="Client not found")
        raise HTTPException(status_code=422, detail=error)
    return None


# Projects
@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(
        store,
        search=search,
        client_id=client_id,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(
    body: ProjectCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_project(store, body)
    if not result:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_project(store, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: str,
    body: ProjectUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_project(store, project_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_project(store, project_id)
    if not success:
        raise HTTPException(status_code=404, detail="Project not found")
    return None


# Dashboard
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store, DEFAULT_USER_ID)


@router.get("/dashboard/recent-activity", response_model=RecentActivityResponse)
def get_recent_activity(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_recent_activity(store, DEFAULT_USER_ID, limit)


# Marketplace
@router.get("/marketplace/items", response_model=MarketplaceItemListResponse)
def get_marketplace_items(
    search: Optional[str] = Query(default=None, max_length=255),
    category: Optional[str] = Query(default=None),
    sort_by: str = Query(default="popularity"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_marketplace_items(
        store,
        user_id=DEFAULT_USER_ID,
        search=search,
        category=category,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/marketplace/items/{item_id}", response_model=MarketplaceItemResponse)
def get_marketplace_item(
    item_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_marketplace_item(store, item_id, DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return result


@router.post("/marketplace/items/{item_id}/install", response_model=MarketplaceInstallResponse, status_code=201)
def install_marketplace_item(
    item_id: str,
    body: MarketplaceInstallRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result, error = core.install_marketplace_item(store, item_id, DEFAULT_USER_ID, body.project_id)
    if not result:
        if error == "not_found":
            raise HTTPException(status_code=404, detail="Marketplace item not found")
        raise HTTPException(status_code=422, detail=error)
    return result


# Favorites
@router.get("/favorites", response_model=FavoriteListResponse)
def get_favorites(
    entity_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_favorites(store, DEFAULT_USER_ID, entity_type=entity_type, page=page, page_size=page_size)


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(
    body: FavoriteCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result, error = core.add_favorite(store, DEFAULT_USER_ID, body)
    if not result:
        if error == "not_found":
            raise HTTPException(status_code=404, detail="Entity not found")
        raise HTTPException(status_code=422, detail=error)
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(
    favorite_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.remove_favorite(store, favorite_id, DEFAULT_USER_ID)
    if not success:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


# Chats
@router.get("/chats", response_model=ChatListResponse)
def get_chats(
    search: Optional[str] = Query(default=None, max_length=255),
    is_archived: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_chats(store, DEFAULT_USER_ID, search=search, is_archived=is_archived, page=page, page_size=page_size)


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(
    body: ChatCreate,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_chat(store, DEFAULT_USER_ID, body)


@router.get("/chats/{chat_id}", response_model=ChatDetailResponse)
def get_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_chat(store, chat_id, DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.patch("/chats/{chat_id}", response_model=ChatResponse)
def update_chat(
    chat_id: str,
    body: ChatUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_chat(store, chat_id, DEFAULT_USER_ID, body)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_chat(store, chat_id, DEFAULT_USER_ID)
    if not success:
        raise HTTPException(status_code=404, detail="Chat not found")
    return None


@router.post("/chats/{chat_id}/messages", response_model=ChatMessageResponse, status_code=201)
def send_chat_message(
    chat_id: str,
    body: ChatMessageCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.send_chat_message(store, chat_id, DEFAULT_USER_ID, body.content)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


# Users
@router.get("/users/me", response_model=UserResponse)
def get_current_user(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_current_user(store, DEFAULT_USER_ID)


@router.patch("/users/me", response_model=UserResponse)
def update_current_user(
    body: UserUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    return core.update_current_user(store, DEFAULT_USER_ID, body)


# Notifications
@router.get("/notifications", response_model=NotificationListResponse)
def get_notifications(
    is_read: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_notifications(store, DEFAULT_USER_ID, is_read=is_read, page=page, page_size=page_size)


@router.get("/notifications/count", response_model=NotificationCountResponse)
def get_notification_count(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_notification_count(store, DEFAULT_USER_ID)


@router.patch("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(
    notification_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.mark_notification_read(store, notification_id, DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.patch("/notifications/read-all", response_model=MarkAllReadResponse)
def mark_all_notifications_read(
    store: dict[str, Any] = Depends(get_store),
):
    return core.mark_all_notifications_read(store, DEFAULT_USER_ID)