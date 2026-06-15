from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.services import core
from src.schemas import (
    Client,
    ClientCreateRequest,
    ClientUpdateRequest,
    ClientListResponse,
    Project,
    ProjectDetail,
    ProjectCreateRequest,
    ProjectUpdateRequest,
    ProjectListResponse,
    WorklistTask,
    WorklistTaskListResponse,
    WorklistGroupedResponse,
    TaskStatusUpdateRequest,
    WorklistFilterOptions,
    DashboardStats,
    RecentActivityResponse,
    Favorite,
    FavoriteCreateRequest,
    FavoriteListResponse,
    MarketplaceItem,
    MarketplaceItemDetail,
    MarketplaceItemListResponse,
    Chat,
    ChatDetail,
    ChatCreateRequest,
    ChatUpdateRequest,
    ChatListResponse,
    ChatMessageCreateRequest,
    ChatMessageResponse,
    UserProfile,
    UserProfileUpdateRequest,
    Notification,
    NotificationListResponse,
)

router = APIRouter()

# Default user ID for demo purposes
DEFAULT_USER_ID = "00000000-0000-0000-0000-000000000001"


# Health check
@router.get("/health")
def health_check():
    return {"status": "healthy"}


# ===================== WORKLIST TASKS =====================


@router.get("/worklist/tasks", response_model=WorklistTaskListResponse)
def get_worklist_tasks(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    task_type: List[str] = Query(default=[]),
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
        client_ids=client_id or None,
        project_ids=project_id or None,
        task_types=task_type or None,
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
    page: int = Query(default=1, ge=1),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist_tasks_grouped(
        store,
        user_id=DEFAULT_USER_ID,
        search=search,
        client_ids=client_id or None,
        project_ids=project_id or None,
        task_types=task_type or None,
        clients_per_page=clients_per_page,
        page=page,
    )


@router.get("/worklist/tasks/{task_id}", response_model=WorklistTask)
def get_worklist_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_worklist_task(store, task_id, DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.patch("/worklist/tasks/{task_id}", response_model=WorklistTask)
def update_worklist_task_status(
    task_id: str,
    body: TaskStatusUpdateRequest,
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


# ===================== CLIENTS =====================


@router.get("/clients", response_model=ClientListResponse)
def get_clients(
    search: Optional[str] = Query(default=None, max_length=255),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_clients(store, search=search, page=page, page_size=page_size)


@router.post("/clients", response_model=Client, status_code=201)
def create_client(
    body: ClientCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_client(store, body)


@router.get("/clients/{client_id}", response_model=Client)
def get_client(
    client_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_client(store, client_id)
    if not result:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.put("/clients/{client_id}", response_model=Client)
def update_client(
    client_id: str,
    body: ClientUpdateRequest,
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
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Client not found")
    if error == "has_projects":
        raise HTTPException(status_code=422, detail="Cannot delete client with associated projects")
    return None


# ===================== PROJECTS =====================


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


@router.post("/projects", response_model=Project, status_code=201)
def create_project(
    body: ProjectCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_project(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.get("/projects/{project_id}", response_model=ProjectDetail)
def get_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_project(store, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.put("/projects/{project_id}", response_model=Project)
def update_project(
    project_id: str,
    body: ProjectUpdateRequest,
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
    if not core.delete_project(store, project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    return None


@router.post("/projects/{project_id}/archive", response_model=Project)
def archive_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.archive_project(store, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


# ===================== DASHBOARD =====================


@router.get("/dashboard/stats", response_model=DashboardStats)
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


# ===================== FAVORITES =====================


@router.get("/favorites", response_model=FavoriteListResponse)
def get_favorites(
    item_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_favorites(store, DEFAULT_USER_ID, item_type=item_type, page=page, page_size=page_size)


@router.post("/favorites", response_model=Favorite, status_code=201)
def add_favorite(
    body: FavoriteCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result, error = core.add_favorite(store, DEFAULT_USER_ID, body)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Item not found")
    if error == "duplicate":
        raise HTTPException(status_code=422, detail="Already in favorites")
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(
    favorite_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    if not core.remove_favorite(store, favorite_id, DEFAULT_USER_ID):
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


# ===================== MARKETPLACE =====================


@router.get("/marketplace", response_model=MarketplaceItemListResponse)
def get_marketplace_items(
    search: Optional[str] = Query(default=None, max_length=255),
    category: Optional[str] = Query(default=None),
    sort_by: str = Query(default="popularity"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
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


@router.get("/marketplace/{item_id}", response_model=MarketplaceItemDetail)
def get_marketplace_item(
    item_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_marketplace_item(store, item_id)
    if not result:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return result


# ===================== CHATS =====================


@router.get("/chats", response_model=ChatListResponse)
def get_chats(
    search: Optional[str] = Query(default=None, max_length=255),
    project_id: Optional[str] = Query(default=None),
    is_archived: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_chats(
        store,
        DEFAULT_USER_ID,
        search=search,
        project_id=project_id,
        is_archived=is_archived,
        page=page,
        page_size=page_size,
    )


@router.post("/chats", response_model=Chat, status_code=201)
def create_chat(
    body: ChatCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_chat(store, DEFAULT_USER_ID, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.get("/chats/{chat_id}", response_model=ChatDetail)
def get_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_chat(store, chat_id, DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.put("/chats/{chat_id}", response_model=Chat)
def update_chat(
    chat_id: str,
    body: ChatUpdateRequest,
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
    if not core.delete_chat(store, chat_id, DEFAULT_USER_ID):
        raise HTTPException(status_code=404, detail="Chat not found")
    return None


@router.post("/chats/{chat_id}/archive", response_model=Chat)
def archive_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.archive_chat(store, chat_id, DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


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


# ===================== USER PROFILE =====================


@router.get("/user/profile", response_model=UserProfile)
def get_user_profile(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_user_profile(store, DEFAULT_USER_ID)


@router.put("/user/profile", response_model=UserProfile)
def update_user_profile(
    body: UserProfileUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.update_user_profile(store, DEFAULT_USER_ID, body)


# ===================== NOTIFICATIONS =====================


@router.get("/notifications", response_model=NotificationListResponse)
def get_notifications(
    is_read: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_notifications(store, DEFAULT_USER_ID, is_read=is_read, page=page, page_size=page_size)


@router.patch("/notifications/{notification_id}/read", response_model=Notification)
def mark_notification_read(
    notification_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.mark_notification_read(store, notification_id, DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.post("/notifications/read-all")
def mark_all_notifications_read(
    store: dict[str, Any] = Depends(get_store),
):
    count = core.mark_all_notifications_read(store, DEFAULT_USER_ID)
    return {"updated_count": count}