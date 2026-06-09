from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response

from src.database import get_store
from src.services import core
from src.schemas import (
    TaskResponse, TaskStatusUpdate, TaskListResponse, GroupedTasksResponse, TaskFilterOptions,
    ClientCreate, ClientUpdate, ClientResponse, ClientListResponse,
    ProjectCreate, ProjectUpdate, ProjectResponse, ProjectListResponse,
    MarketplaceItemResponse, MarketplaceListResponse,
    FavoriteCreate, FavoriteResponse, FavoriteListResponse,
    DashboardStats, ActivityListResponse,
    ChatCreate, ChatUpdate, ChatArchiveRequest, ChatResponse, ChatListResponse, ChatWithMessages,
    ChatMessageCreate, ChatMessageResponse,
    NotificationResponse, NotificationListResponse,
    UserProfile,
)

router = APIRouter()


# Health Check
@router.get("/health")
def health_check(store: dict[str, Any] = Depends(get_store)):
    return {"status": "healthy"}


# Task Endpoints
@router.get("/tasks", response_model=TaskListResponse)
def get_tasks(
    search: Optional[str] = Query(default=None, max_length=255),
    client_name: List[str] = Query(default=[]),
    project_name: List[str] = Query(default=[]),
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
        search=search,
        client_name=client_name or None,
        project_name=project_name or None,
        task_type=task_type or None,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/tasks/grouped", response_model=GroupedTasksResponse)
def get_tasks_grouped(
    search: Optional[str] = Query(default=None, max_length=255),
    client_name: List[str] = Query(default=[]),
    project_name: List[str] = Query(default=[]),
    task_type: List[str] = Query(default=[]),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks_grouped(
        store,
        search=search,
        client_name=client_name or None,
        project_name=project_name or None,
        task_type=task_type or None,
        page=page,
        page_size=page_size,
    )


@router.get("/tasks/filter-options", response_model=TaskFilterOptions)
def get_task_filter_options(store: dict[str, Any] = Depends(get_store)):
    return core.get_task_filter_options(store)


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_task(store, task_id)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.patch("/tasks/{task_id}", response_model=TaskResponse)
def update_task_status(
    task_id: str,
    body: TaskStatusUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_task_status(store, task_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


# Client Endpoints
@router.get("/clients", response_model=ClientListResponse)
def get_clients(
    search: Optional[str] = Query(default=None, max_length=255),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_clients(
        store,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/clients", response_model=ClientResponse, status_code=201)
def create_client(body: ClientCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_client(store, body)


@router.get("/clients/{client_id}", response_model=ClientResponse)
def get_client(client_id: str, store: dict[str, Any] = Depends(get_store)):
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
def delete_client(client_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_client(store, client_id)
    if not success:
        raise HTTPException(status_code=404, detail="Client not found")
    return Response(status_code=204)


# Project Endpoints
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
def create_project(body: ProjectCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_project(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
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
def delete_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_project(store, project_id)
    if not success:
        raise HTTPException(status_code=404, detail="Project not found")
    return Response(status_code=204)


# Marketplace Endpoints
@router.get("/marketplace", response_model=MarketplaceListResponse)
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
        search=search,
        category=category,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/marketplace/{item_id}", response_model=MarketplaceItemResponse)
def get_marketplace_item(item_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_marketplace_item(store, item_id)
    if not result:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return result


# Favorite Endpoints
@router.get("/favorites", response_model=FavoriteListResponse)
def get_favorites(
    item_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_favorites(
        store,
        item_type=item_type,
        page=page,
        page_size=page_size,
    )


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def create_favorite(body: FavoriteCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_favorite(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Referenced item not found")
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def delete_favorite(favorite_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_favorite(store, favorite_id)
    if not success:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return Response(status_code=204)


# Dashboard Endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/recent-activity", response_model=ActivityListResponse)
def get_recent_activity(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_recent_activity(store, limit=limit)


# Chat Endpoints
@router.get("/chats", response_model=ChatListResponse)
def get_chats(
    search: Optional[str] = Query(default=None, max_length=255),
    project_id: Optional[str] = Query(default=None),
    is_archived: bool = Query(default=False),
    sort_by: str = Query(default="updated_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_chats(
        store,
        search=search,
        project_id=project_id,
        is_archived=is_archived,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(body: ChatCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_chat(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.get("/chats/{chat_id}", response_model=ChatWithMessages)
def get_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_chat_with_messages(store, chat_id)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.put("/chats/{chat_id}", response_model=ChatResponse)
def update_chat(
    chat_id: str,
    body: ChatUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_chat(store, chat_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_chat(store, chat_id)
    if not success:
        raise HTTPException(status_code=404, detail="Chat not found")
    return Response(status_code=204)


@router.patch("/chats/{chat_id}/archive", response_model=ChatResponse)
def archive_chat(
    chat_id: str,
    body: ChatArchiveRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.archive_chat(store, chat_id, body.is_archived)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.post("/chats/{chat_id}/messages", response_model=ChatMessageResponse, status_code=201)
def create_chat_message(
    chat_id: str,
    body: ChatMessageCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_chat_message(store, chat_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


# Notification Endpoints
@router.get("/notifications", response_model=NotificationListResponse)
def get_notifications(
    is_read: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_notifications(
        store,
        is_read=is_read,
        page=page,
        page_size=page_size,
    )


@router.patch("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(
    notification_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.mark_notification_read(store, notification_id)
    if not result:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.patch("/notifications/read-all")
def mark_all_notifications_read(store: dict[str, Any] = Depends(get_store)):
    count = core.mark_all_notifications_read(store)
    return {"updated_count": count}


# User Profile Endpoint
@router.get("/user/profile", response_model=UserProfile)
def get_user_profile(store: dict[str, Any] = Depends(get_store)):
    return core.get_user_profile(store)