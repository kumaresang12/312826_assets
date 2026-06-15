from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from src.database import get_store
from src.services import core
from src.schemas import (
    TaskResponse, TaskStatusUpdate, TaskListResponse, GroupedTasksResponse, TaskFilterOptions,
    ClientCreate, ClientUpdate, ClientResponse, ClientListResponse,
    ProjectCreate, ProjectUpdate, ProjectResponse, ProjectListResponse,
    DashboardStats, ActivityListResponse,
    MarketplaceItemResponse, MarketplaceItemListResponse,
    FavoriteCreate, FavoriteResponse, FavoriteListResponse,
    ChatCreate, ChatUpdate, ChatResponse, ChatDetailResponse, ChatListResponse,
    ChatMessageCreate, ChatMessageResponsePair,
    UserProfileResponse,
    NotificationResponse, NotificationListResponse, MarkAllReadResponse,
)

router = APIRouter()

# Default user ID for demo purposes
DEFAULT_USER_ID = "user-001"


# Health Check
@router.get("/health")
def health_check(store: dict[str, Any] = Depends(get_store)):
    return {"status": "healthy"}


# Task Endpoints
@router.get("/tasks", response_model=TaskListResponse)
def get_tasks(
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
    return core.get_tasks(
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


@router.get("/tasks/grouped", response_model=GroupedTasksResponse)
def get_tasks_grouped(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    task_type: List[str] = Query(default=[]),
    clients_per_page: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks_grouped(
        store,
        user_id=DEFAULT_USER_ID,
        search=search,
        client_ids=client_id or None,
        project_ids=project_id or None,
        task_types=task_type or None,
        clients_per_page=clients_per_page,
    )


@router.get("/tasks/filter-options", response_model=TaskFilterOptions)
def get_task_filter_options(store: dict[str, Any] = Depends(get_store)):
    return core.get_task_filter_options(store, user_id=DEFAULT_USER_ID)


@router.get("/tasks/{id}", response_model=TaskResponse)
def get_task(id: str, store: dict[str, Any] = Depends(get_store)):
    task = core.get_task(store, id, user_id=DEFAULT_USER_ID)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.patch("/tasks/{id}", response_model=TaskResponse)
def update_task_status(id: str, body: TaskStatusUpdate, store: dict[str, Any] = Depends(get_store)):
    task = core.update_task_status(store, id, user_id=DEFAULT_USER_ID, status=body.status)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


# Client Endpoints
@router.get("/clients", response_model=ClientListResponse)
def get_clients(
    search: Optional[str] = Query(default=None, max_length=255),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_clients(store, search=search, page=page, page_size=page_size)


@router.post("/clients", response_model=ClientResponse, status_code=201)
def create_client(body: ClientCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_client(store, body)


@router.get("/clients/{id}", response_model=ClientResponse)
def get_client(id: str, store: dict[str, Any] = Depends(get_store)):
    client = core.get_client(store, id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return client


@router.put("/clients/{id}", response_model=ClientResponse)
def update_client(id: str, body: ClientUpdate, store: dict[str, Any] = Depends(get_store)):
    client = core.update_client(store, id, body)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return client


@router.delete("/clients/{id}", status_code=204)
def delete_client(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_client(store, id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Client not found")
    if result == "has_projects":
        raise HTTPException(status_code=422, detail="Cannot delete - has active projects")
    return Response(status_code=204)


# Project Endpoints
@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="updated_at"),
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
def create_project(body: ProjectCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_project(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.get("/projects/{id}", response_model=ProjectResponse)
def get_project(id: str, store: dict[str, Any] = Depends(get_store)):
    project = core.get_project(store, id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.put("/projects/{id}", response_model=ProjectResponse)
def update_project(id: str, body: ProjectUpdate, store: dict[str, Any] = Depends(get_store)):
    project = core.update_project(store, id, body)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.delete("/projects/{id}", status_code=204)
def delete_project(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_project(store, id):
        raise HTTPException(status_code=404, detail="Project not found")
    return Response(status_code=204)


# Dashboard Endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store, user_id=DEFAULT_USER_ID)


@router.get("/dashboard/recent-activity", response_model=ActivityListResponse)
def get_recent_activity(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_recent_activity(store, user_id=DEFAULT_USER_ID, limit=limit)


# Marketplace Endpoints
@router.get("/marketplace/items", response_model=MarketplaceItemListResponse)
def get_marketplace_items(
    search: Optional[str] = Query(default=None, max_length=255),
    category: Optional[str] = Query(default=None),
    tag: Optional[str] = Query(default=None, max_length=50),
    sort_by: str = Query(default="popularity"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_marketplace_items(
        store,
        user_id=DEFAULT_USER_ID,
        search=search,
        category=category,
        tag=tag,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/marketplace/items/{id}", response_model=MarketplaceItemResponse)
def get_marketplace_item(id: str, store: dict[str, Any] = Depends(get_store)):
    item = core.get_marketplace_item(store, id, user_id=DEFAULT_USER_ID)
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    return item


# Favorite Endpoints
@router.get("/favorites", response_model=FavoriteListResponse)
def get_favorites(
    item_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_favorites(store, user_id=DEFAULT_USER_ID, item_type=item_type, page=page, page_size=page_size)


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(body: FavoriteCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.add_favorite(store, user_id=DEFAULT_USER_ID, data=body)
    if result == "already_exists":
        raise HTTPException(status_code=422, detail="Already favorited")
    if result == "item_not_found":
        raise HTTPException(status_code=422, detail="Item not found")
    return result


@router.delete("/favorites/{id}", status_code=204)
def remove_favorite(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.remove_favorite(store, id, user_id=DEFAULT_USER_ID):
        raise HTTPException(status_code=404, detail="Favorite not found")
    return Response(status_code=204)


# Chat Endpoints
@router.get("/chats", response_model=ChatListResponse)
def get_chats(
    project_id: Optional[str] = Query(default=None),
    archived: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_chats(store, user_id=DEFAULT_USER_ID, project_id=project_id, archived=archived, page=page, page_size=page_size)


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(body: ChatCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_chat(store, user_id=DEFAULT_USER_ID, data=body)
    if result == "project_not_found":
        raise HTTPException(status_code=422, detail="Project not found")
    return result


@router.get("/chats/{id}", response_model=ChatDetailResponse)
def get_chat(id: str, store: dict[str, Any] = Depends(get_store)):
    chat = core.get_chat(store, id, user_id=DEFAULT_USER_ID)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


@router.patch("/chats/{id}", response_model=ChatResponse)
def update_chat(id: str, body: ChatUpdate, store: dict[str, Any] = Depends(get_store)):
    chat = core.update_chat(store, id, user_id=DEFAULT_USER_ID, data=body)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


@router.delete("/chats/{id}", status_code=204)
def delete_chat(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_chat(store, id, user_id=DEFAULT_USER_ID):
        raise HTTPException(status_code=404, detail="Chat not found")
    return Response(status_code=204)


@router.post("/chats/{id}/messages", response_model=ChatMessageResponsePair, status_code=201)
def send_chat_message(id: str, body: ChatMessageCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.send_chat_message(store, chat_id=id, user_id=DEFAULT_USER_ID, content=body.content, agent_type=body.agent_type)
    if result == "chat_not_found":
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


# User Endpoints
@router.get("/user/profile", response_model=UserProfileResponse)
def get_user_profile(store: dict[str, Any] = Depends(get_store)):
    return core.get_user_profile(store, user_id=DEFAULT_USER_ID)


# Notification Endpoints
@router.get("/notifications", response_model=NotificationListResponse)
def get_notifications(
    unread_only: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_notifications(store, user_id=DEFAULT_USER_ID, unread_only=unread_only, page=page, page_size=page_size)


@router.patch("/notifications/{id}/read", response_model=NotificationResponse)
def mark_notification_read(id: str, store: dict[str, Any] = Depends(get_store)):
    notification = core.mark_notification_read(store, id, user_id=DEFAULT_USER_ID)
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
    return notification


@router.patch("/notifications/read-all", response_model=MarkAllReadResponse)
def mark_all_notifications_read(store: dict[str, Any] = Depends(get_store)):
    return core.mark_all_notifications_read(store, user_id=DEFAULT_USER_ID)