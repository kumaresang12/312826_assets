from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.services import core
from src.schemas import (
    WorklistTaskListResponse,
    WorklistTaskResponse,
    WorklistTreeResponse,
    TaskStatusUpdateRequest,
    FilterOptionsResponse,
    ClientListResponse,
    ClientResponse,
    ProjectListResponse,
    ProjectResponse,
    ProjectCreateRequest,
    ProjectUpdateRequest,
    DashboardStatsResponse,
    MarketplaceItemListResponse,
    MarketplaceItemResponse,
    FavoriteListResponse,
    FavoriteResponse,
    FavoriteCreateRequest,
    ChatListResponse,
    ChatResponse,
    ChatDetailResponse,
    ChatCreateRequest,
    ChatUpdateRequest,
    ChatMessageCreateRequest,
    ChatMessageResponse,
    UserProfileResponse,
    NotificationListResponse,
    NotificationResponse,
    MarkAllReadResponse,
)

router = APIRouter()

# Default user ID for simulating current user context
DEFAULT_USER_ID = "00000000-0000-0000-0000-000000000001"


# Worklist endpoints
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
    view: str = Query(default="table"),
    store: dict[str, Any] = Depends(get_store),
):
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


@router.get("/worklist/tasks/tree", response_model=WorklistTreeResponse)
def get_worklist_tasks_tree(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    task_type: List[str] = Query(default=[]),
    status: Optional[str] = Query(default=None),
    clients_per_page: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist_tasks_tree(
        store,
        user_id=DEFAULT_USER_ID,
        search=search,
        client_ids=client_id or None,
        project_ids=project_id or None,
        task_types=task_type or None,
        status=status,
        clients_per_page=clients_per_page,
    )


@router.get("/worklist/tasks/{task_id}", response_model=WorklistTaskResponse)
def get_worklist_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    task = core.get_worklist_task(store, task_id, DEFAULT_USER_ID)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.patch("/worklist/tasks/{task_id}", response_model=WorklistTaskResponse)
def update_worklist_task_status(
    task_id: str,
    body: TaskStatusUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    task = core.update_worklist_task_status(store, task_id, DEFAULT_USER_ID, body.status)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.get("/worklist/filters", response_model=FilterOptionsResponse)
def get_worklist_filter_options(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist_filter_options(store, DEFAULT_USER_ID)


# Client endpoints
@router.get("/clients", response_model=ClientListResponse)
def get_clients(
    search: Optional[str] = Query(default=None, max_length=255),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_clients(store, search=search, page=page, page_size=page_size)


@router.get("/clients/{client_id}", response_model=ClientResponse)
def get_client(
    client_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    client = core.get_client(store, client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return client


# Project endpoints
@router.get("/projects", response_model=ProjectListResponse)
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


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    project = core.get_project(store, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(
    body: ProjectCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    client = core.get_client(store, body.client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return core.create_project(store, body)


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: str,
    body: ProjectUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    project = core.update_project(store, project_id, body)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    if not core.delete_project(store, project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    return None


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store, DEFAULT_USER_ID)


# Marketplace endpoints
@router.get("/marketplace/items", response_model=MarketplaceItemListResponse)
def get_marketplace_items(
    search: Optional[str] = Query(default=None, max_length=255),
    category: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_marketplace_items(
        store, search=search, category=category, page=page, page_size=page_size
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


# Favorite endpoints
@router.get("/favorites", response_model=FavoriteListResponse)
def get_favorites(
    item_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_favorites(
        store, user_id=DEFAULT_USER_ID, item_type=item_type, page=page, page_size=page_size
    )


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(
    body: FavoriteCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.add_favorite(store, DEFAULT_USER_ID, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Item not found")
    if result == "duplicate":
        raise HTTPException(status_code=422, detail="Item already favorited")
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(
    favorite_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    if not core.remove_favorite(store, favorite_id, DEFAULT_USER_ID):
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


# Chat endpoints
@router.get("/chats", response_model=ChatListResponse)
def get_chats(
    search: Optional[str] = Query(default=None, max_length=255),
    is_archived: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_chats(
        store,
        user_id=DEFAULT_USER_ID,
        search=search,
        is_archived=is_archived,
        page=page,
        page_size=page_size,
    )


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(
    body: ChatCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    if body.project_id:
        project = core.get_project(store, body.project_id)
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")
    return core.create_chat(store, DEFAULT_USER_ID, body)


@router.get("/chats/{chat_id}", response_model=ChatDetailResponse)
def get_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    chat = core.get_chat(store, chat_id, DEFAULT_USER_ID)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


@router.patch("/chats/{chat_id}", response_model=ChatResponse)
def update_chat(
    chat_id: str,
    body: ChatUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    chat = core.update_chat(store, chat_id, DEFAULT_USER_ID, body)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    if not core.delete_chat(store, chat_id, DEFAULT_USER_ID):
        raise HTTPException(status_code=404, detail="Chat not found")
    return None


@router.post("/chats/{chat_id}/messages", response_model=ChatMessageResponse, status_code=201)
def send_chat_message(
    chat_id: str,
    body: ChatMessageCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.send_chat_message(store, chat_id, DEFAULT_USER_ID, body.content)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


# User endpoints
@router.get("/user/profile", response_model=UserProfileResponse)
def get_user_profile(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_user_profile(store, DEFAULT_USER_ID)


# Notification endpoints
@router.get("/notifications", response_model=NotificationListResponse)
def get_notifications(
    is_read: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_notifications(
        store, user_id=DEFAULT_USER_ID, is_read=is_read, page=page, page_size=page_size
    )


@router.patch("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(
    notification_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    notification = core.mark_notification_read(store, notification_id, DEFAULT_USER_ID)
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
    return notification


@router.patch("/notifications/read-all", response_model=MarkAllReadResponse)
def mark_all_notifications_read(
    store: dict[str, Any] = Depends(get_store),
):
    return core.mark_all_notifications_read(store, DEFAULT_USER_ID)