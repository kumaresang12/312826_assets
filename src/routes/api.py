from fastapi import APIRouter, Depends, HTTPException, Query, Response
from typing import Any, Optional

from src.database import get_store
from src.services import core
from src.schemas import (
    TaskResponse, TaskListResponse, TaskStatusUpdate, GroupedTasksResponse, TaskFilterOptions,
    ClientCreate, ClientUpdate, ClientResponse, ClientListResponse,
    ProjectCreate, ProjectUpdate, ProjectResponse, ProjectListResponse,
    DashboardStats, ActivityListResponse,
    MarketplaceItemResponse, MarketplaceItemListResponse,
    FavoriteCreate, FavoriteResponse, FavoriteListResponse,
    ChatCreate, ChatUpdate, ChatResponse, ChatListResponse, ChatWithMessagesResponse,
    ChatMessageCreate, ChatMessagePairResponse,
    NotificationResponse, NotificationListResponse, MarkAllReadResponse,
    UserProfile
)

router = APIRouter()


# Health Check
@router.get("/health")
def health_check(store: dict[str, Any] = Depends(get_store)):
    return {"status": "healthy"}


# Tasks
@router.get("/tasks", response_model=TaskListResponse)
def get_tasks(
    search: Optional[str] = Query(None, max_length=255),
    client_id: Optional[str] = None,
    project_id: Optional[str] = None,
    task_type: Optional[str] = None,
    sort_by: str = Query("assigned_at", enum=["client_name", "project_name", "step_name", "task_type", "assigned_at"]),
    order: str = Query("desc", enum=["asc", "desc"]),
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    view: str = Query("flat", enum=["flat", "grouped"]),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_tasks(store, search, client_id, project_id, task_type, sort_by, order, page, page_size)


@router.get("/tasks/grouped", response_model=GroupedTasksResponse)
def get_tasks_grouped(
    search: Optional[str] = Query(None, max_length=255),
    client_id: Optional[str] = None,
    project_id: Optional[str] = None,
    task_type: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_tasks_grouped(store, search, client_id, project_id, task_type, page, page_size)


@router.get("/tasks/filters", response_model=TaskFilterOptions)
def get_task_filter_options(store: dict[str, Any] = Depends(get_store)):
    return core.get_task_filter_options(store)


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    task = core.get_task(store, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.patch("/tasks/{task_id}", response_model=TaskResponse)
def update_task_status(task_id: str, body: TaskStatusUpdate, store: dict[str, Any] = Depends(get_store)):
    task = core.update_task_status(store, task_id, body)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


# Clients
@router.get("/clients", response_model=ClientListResponse)
def get_clients(
    search: Optional[str] = Query(None, max_length=255),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_clients(store, search, page, page_size)


@router.post("/clients", response_model=ClientResponse, status_code=201)
def create_client(body: ClientCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_client(store, body)


@router.get("/clients/{client_id}", response_model=ClientResponse)
def get_client(client_id: str, store: dict[str, Any] = Depends(get_store)):
    client = core.get_client(store, client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return client


@router.put("/clients/{client_id}", response_model=ClientResponse)
def update_client(client_id: str, body: ClientUpdate, store: dict[str, Any] = Depends(get_store)):
    client = core.update_client(store, client_id, body)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return client


@router.delete("/clients/{client_id}", status_code=204)
def delete_client(client_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_client(store, client_id)
    if not result:
        raise HTTPException(status_code=404, detail="Client not found")
    return Response(status_code=204)


# Projects
@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    search: Optional[str] = Query(None, max_length=255),
    client_id: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = Query("created_at", enum=["name", "client_name", "created_at", "status"]),
    order: str = Query("desc", enum=["asc", "desc"]),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_projects(store, search, client_id, status, sort_by, order, page, page_size)


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(body: ProjectCreate, store: dict[str, Any] = Depends(get_store)):
    client = store["clients"].get(body.client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return core.create_project(store, body)


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    project = core.get_project(store, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(project_id: str, body: ProjectUpdate, store: dict[str, Any] = Depends(get_store)):
    project = core.update_project(store, project_id, body)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_project(store, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return Response(status_code=204)


# Dashboard
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/recent-activity", response_model=ActivityListResponse)
def get_recent_activity(
    limit: int = Query(10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_recent_activity(store, limit)


# Marketplace
@router.get("/marketplace/items", response_model=MarketplaceItemListResponse)
def get_marketplace_items(
    search: Optional[str] = Query(None, max_length=255),
    category: Optional[str] = None,
    sort_by: str = Query("downloads", enum=["name", "rating", "downloads", "created_at"]),
    order: str = Query("desc", enum=["asc", "desc"]),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_marketplace_items(store, search, category, sort_by, order, page, page_size)


@router.get("/marketplace/items/{item_id}", response_model=MarketplaceItemResponse)
def get_marketplace_item(item_id: str, store: dict[str, Any] = Depends(get_store)):
    item = core.get_marketplace_item(store, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return item


# Favorites
@router.get("/favorites", response_model=FavoriteListResponse)
def get_favorites(
    entity_type: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_favorites(store, entity_type, page, page_size)


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(body: FavoriteCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.add_favorite(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Entity not found")
    if result == "duplicate":
        raise HTTPException(status_code=422, detail="Favorite already exists")
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(favorite_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.remove_favorite(store, favorite_id)
    if not result:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return Response(status_code=204)


# Chats
@router.get("/chats", response_model=ChatListResponse)
def get_chats(
    search: Optional[str] = Query(None, max_length=255),
    archived: bool = Query(False),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_chats(store, search, archived, page, page_size)


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(body: ChatCreate, store: dict[str, Any] = Depends(get_store)):
    if body.project_id and not store["projects"].get(body.project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    return core.create_chat(store, body)


@router.get("/chats/{chat_id}", response_model=ChatWithMessagesResponse)
def get_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    chat = core.get_chat(store, chat_id)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


@router.patch("/chats/{chat_id}", response_model=ChatResponse)
def update_chat(chat_id: str, body: ChatUpdate, store: dict[str, Any] = Depends(get_store)):
    chat = core.update_chat(store, chat_id, body)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_chat(store, chat_id)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return Response(status_code=204)


@router.post("/chats/{chat_id}/messages", response_model=ChatMessagePairResponse, status_code=201)
def send_chat_message(chat_id: str, body: ChatMessageCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.send_chat_message(store, chat_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


# Notifications
@router.get("/notifications", response_model=NotificationListResponse)
def get_notifications(
    unread_only: bool = Query(False),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_notifications(store, unread_only, page, page_size)


@router.patch("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(notification_id: str, store: dict[str, Any] = Depends(get_store)):
    notification = core.mark_notification_read(store, notification_id)
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
    return notification


@router.patch("/notifications/read-all", response_model=MarkAllReadResponse)
def mark_all_notifications_read(store: dict[str, Any] = Depends(get_store)):
    return core.mark_all_notifications_read(store)


# User
@router.get("/user/profile", response_model=UserProfile)
def get_user_profile(store: dict[str, Any] = Depends(get_store)):
    return core.get_user_profile(store)