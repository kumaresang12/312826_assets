"""API route handlers."""
from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.services import core
from src.schemas import (
    Client, ClientCreate, ClientUpdate, ClientListResponse,
    Project, ProjectCreate, ProjectUpdate, ProjectListResponse,
    WorklistTask, WorklistTaskListResponse, WorklistGroupedResponse,
    TaskStatusUpdateRequest, WorklistFilterOptions,
    DashboardStats, RecentActivityResponse,
    MarketplaceItem, MarketplaceItemListResponse,
    Favorite, FavoriteCreate, FavoriteListResponse,
    Chat, ChatCreate, ChatDetail, ChatListResponse,
    User, Notification, NotificationListResponse, MarkAllReadResponse
)

router = APIRouter()

# Default user ID for demo purposes
DEFAULT_USER_ID = "00000000-0000-0000-0000-000000000001"


# Worklist Tasks
@router.get("/worklist/tasks", response_model=WorklistTaskListResponse)
def get_worklist_tasks(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    task_type: List[str] = Query(default=[]),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="assigned_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    view: str = Query(default="flat"),
    store: dict[str, Any] = Depends(get_store),
):
    """Get worklist tasks for the current user."""
    return core.get_worklist_tasks(
        store,
        user_id=DEFAULT_USER_ID,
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


@router.get("/worklist/tasks/grouped", response_model=WorklistGroupedResponse)
def get_worklist_tasks_grouped(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    task_type: List[str] = Query(default=[]),
    clients_per_page: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    """Get worklist tasks grouped by client and project."""
    return core.get_worklist_tasks_grouped(
        store,
        user_id=DEFAULT_USER_ID,
        search=search,
        client_ids=client_id or None,
        project_ids=project_id or None,
        task_types=task_type or None,
        clients_per_page=clients_per_page,
    )


@router.get("/worklist/tasks/{task_id}", response_model=WorklistTask)
def get_worklist_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a single worklist task."""
    task = core.get_worklist_task(store, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.patch("/worklist/tasks/{task_id}/status", response_model=WorklistTask)
def update_task_status(
    task_id: str,
    body: TaskStatusUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Update task completion status."""
    task = core.update_task_status(store, task_id, body.status, DEFAULT_USER_ID)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.get("/worklist/filters", response_model=WorklistFilterOptions)
def get_worklist_filters(
    store: dict[str, Any] = Depends(get_store),
):
    """Get available filter options."""
    return core.get_worklist_filters(store, DEFAULT_USER_ID)


# Clients
@router.get("/clients", response_model=ClientListResponse)
def get_clients(
    search: Optional[str] = Query(default=None, max_length=255),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """Get all clients."""
    return core.get_clients(store, search=search, page=page, page_size=page_size)


@router.post("/clients", response_model=Client, status_code=201)
def create_client(
    body: ClientCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new client."""
    result = core.create_client(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Client name must be unique")
    return result


@router.get("/clients/{client_id}", response_model=Client)
def get_client(
    client_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a client by ID."""
    client = core.get_client(store, client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return client


@router.put("/clients/{client_id}", response_model=Client)
def update_client(
    client_id: str,
    body: ClientUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a client."""
    result = core.update_client(store, client_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Client not found")
    if result == "duplicate":
        raise HTTPException(status_code=422, detail="Client name must be unique")
    return result


@router.delete("/clients/{client_id}", status_code=204)
def delete_client(
    client_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a client."""
    result = core.delete_client(store, client_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Client not found")
    if result == "has_projects":
        raise HTTPException(status_code=422, detail="Cannot delete client with associated projects")
    return None


# Projects
@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """Get all projects."""
    return core.get_projects(
        store,
        search=search,
        client_id=client_id,
        status=status,
        page=page,
        page_size=page_size,
    )


@router.post("/projects", response_model=Project, status_code=201)
def create_project(
    body: ProjectCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new project."""
    result = core.create_project(store, body, DEFAULT_USER_ID)
    if result == "client_not_found":
        raise HTTPException(status_code=404, detail="Client not found")
    if result == "invalid_dates":
        raise HTTPException(status_code=422, detail="End date must be after start date")
    return result


@router.get("/projects/{project_id}", response_model=Project)
def get_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a project by ID."""
    project = core.get_project(store, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.put("/projects/{project_id}", response_model=Project)
def update_project(
    project_id: str,
    body: ProjectUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a project."""
    result = core.update_project(store, project_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    if result == "invalid_dates":
        raise HTTPException(status_code=422, detail="End date must be after start date")
    return result


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a project."""
    if not core.delete_project(store, project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    return None


# Dashboard
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    """Get dashboard statistics."""
    return core.get_dashboard_stats(store, DEFAULT_USER_ID)


@router.get("/dashboard/recent-activity", response_model=RecentActivityResponse)
def get_recent_activity(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    """Get recent activity."""
    return core.get_recent_activity(store, DEFAULT_USER_ID, limit)


# Marketplace
@router.get("/marketplace/items", response_model=MarketplaceItemListResponse)
def get_marketplace_items(
    search: Optional[str] = Query(default=None, max_length=255),
    category: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    """Get marketplace items."""
    return core.get_marketplace_items(
        store,
        search=search,
        category=category,
        page=page,
        page_size=page_size,
    )


@router.get("/marketplace/items/{item_id}", response_model=MarketplaceItem)
def get_marketplace_item(
    item_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get marketplace item details."""
    item = core.get_marketplace_item(store, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return item


# Favorites
@router.get("/favorites", response_model=FavoriteListResponse)
def get_favorites(
    entity_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    """Get user favorites."""
    return core.get_favorites(
        store,
        user_id=DEFAULT_USER_ID,
        entity_type=entity_type,
        page=page,
        page_size=page_size,
    )


@router.post("/favorites", response_model=Favorite, status_code=201)
def add_favorite(
    body: FavoriteCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Add item to favorites."""
    result = core.add_favorite(store, DEFAULT_USER_ID, body)
    if result == "entity_not_found":
        raise HTTPException(status_code=422, detail="Entity not found")
    if result == "duplicate":
        raise HTTPException(status_code=422, detail="Item already in favorites")
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(
    favorite_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Remove item from favorites."""
    if not core.remove_favorite(store, favorite_id):
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


# Chats
@router.get("/chats", response_model=ChatListResponse)
def get_chats(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    """Get user chats."""
    return core.get_chats(store, DEFAULT_USER_ID, page=page, page_size=page_size)


@router.post("/chats", response_model=Chat, status_code=201)
def create_chat(
    body: ChatCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new chat."""
    result = core.create_chat(store, DEFAULT_USER_ID, body)
    if result == "project_not_found":
        raise HTTPException(status_code=422, detail="Project not found")
    return result


@router.get("/chats/archived", response_model=ChatListResponse)
def get_archived_chats(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    """Get archived chats."""
    return core.get_archived_chats(store, DEFAULT_USER_ID, page=page, page_size=page_size)


@router.get("/chats/{chat_id}", response_model=ChatDetail)
def get_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get chat details."""
    chat = core.get_chat(store, chat_id)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a chat."""
    if not core.delete_chat(store, chat_id):
        raise HTTPException(status_code=404, detail="Chat not found")
    return None


@router.post("/chats/{chat_id}/archive", response_model=Chat)
def archive_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Archive a chat."""
    chat = core.archive_chat(store, chat_id)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


# Users
@router.get("/users/me", response_model=User)
def get_current_user(
    store: dict[str, Any] = Depends(get_store),
):
    """Get current user."""
    user = core.get_current_user(store, DEFAULT_USER_ID)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


# Notifications
@router.get("/notifications", response_model=NotificationListResponse)
def get_notifications(
    unread_only: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    """Get notifications."""
    return core.get_notifications(
        store,
        user_id=DEFAULT_USER_ID,
        unread_only=unread_only,
        page=page,
        page_size=page_size,
    )


@router.patch("/notifications/{notification_id}/read", response_model=Notification)
def mark_notification_read(
    notification_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Mark notification as read."""
    notification = core.mark_notification_read(store, notification_id)
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
    return notification


@router.post("/notifications/read-all", response_model=MarkAllReadResponse)
def mark_all_notifications_read(
    store: dict[str, Any] = Depends(get_store),
):
    """Mark all notifications as read."""
    count = core.mark_all_notifications_read(store, DEFAULT_USER_ID)
    return {"marked_count": count}