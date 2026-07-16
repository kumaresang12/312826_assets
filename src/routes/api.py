from fastapi import APIRouter, HTTPException, Query
from typing import Optional
from ..schemas import (
    WorklistPaginatedResponse, TaskResponse, CompleteTaskRequest,
    TaskPaginatedResponse, TaskCreateRequest, TaskUpdateRequest,
    ProjectPaginatedResponse, ProjectResponse, ProjectCreateRequest, ProjectUpdateRequest,
    ClientPaginatedResponse, ClientResponse, ClientCreateRequest, ClientUpdateRequest,
    ChatListResponse, ChatResponse, ChatDetailResponse, ChatCreateRequest, ArchiveChatRequest, ChatMessageRequest, ChatMessageResponse,
    UserProfileResponse, UserProfileUpdateRequest,
    DashboardStatsResponse, ActivityListResponse,
    FavoriteListResponse, FavoriteResponse,
    MarketplacePaginatedResponse, MarketplaceItemResponse, MarketplaceItemDetailResponse, InstallMarketplaceItemRequest, InstallationResponse,
    NotificationListResponse, NotificationResponse, MarkAllReadResponse
)
from ..services.core import (
    CURRENT_USER_ID, CURRENT_TENANT_ID,
    get_worklist, complete_task, export_worklist,
    get_tasks, create_task, get_task, update_task, delete_task
)
from ..services.extra import (
    get_projects, create_project, get_project, update_project, delete_project,
    add_to_favorites, remove_from_favorites,
    get_clients, create_client, get_client, update_client, delete_client,
    get_chats, create_chat, get_chat, delete_chat, archive_chat, send_message,
    get_user_profile, update_user_profile,
    get_dashboard_stats, get_recent_activity,
    get_favorites,
    get_marketplace_items, get_marketplace_item, install_marketplace_item,
    get_notifications, mark_notification_read, mark_all_notifications_read
)

router = APIRouter(prefix="/api/v1")

# Health
@router.get("/health")
def health_check():
    return {"status": "healthy"}

# Worklist
@router.get("/worklist", response_model=WorklistPaginatedResponse)
def api_get_worklist(
    search: Optional[str] = Query(None, max_length=255),
    status: Optional[str] = Query(None),
    client_id: Optional[str] = Query(None),
    project_id: Optional[str] = Query(None),
    sort_by: str = Query("created_at"),
    order: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100)
):
    return get_worklist(CURRENT_USER_ID, search, status, client_id, project_id, sort_by, order, page, page_size)

@router.put("/worklist/{task_id}/complete", response_model=TaskResponse)
def api_complete_task(task_id: str, body: CompleteTaskRequest = None):
    try:
        result = complete_task(task_id, CURRENT_USER_ID, body.completed_at if body else None)
        if not result:
            raise HTTPException(status_code=404, detail="Task not found")
        return result
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))

@router.get("/worklist/export")
def api_export_worklist(
    format: str = Query("json"),
    status: Optional[str] = Query(None)
):
    return export_worklist(CURRENT_USER_ID, format, status)

# Tasks
@router.get("/tasks", response_model=TaskPaginatedResponse)
def api_get_tasks(
    project_id: Optional[str] = Query(None),
    assignee_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100)
):
    return get_tasks(project_id, assignee_id, status, page, page_size)

@router.post("/tasks", response_model=TaskResponse, status_code=201)
def api_create_task(body: TaskCreateRequest):
    try:
        return create_task(body.model_dump())
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/tasks/{task_id}", response_model=TaskResponse)
def api_get_task(task_id: str):
    result = get_task(task_id)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result

@router.put("/tasks/{task_id}", response_model=TaskResponse)
def api_update_task(task_id: str, body: TaskUpdateRequest):
    try:
        result = update_task(task_id, body.model_dump(exclude_unset=True))
        if not result:
            raise HTTPException(status_code=404, detail="Task not found")
        return result
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))

@router.delete("/tasks/{task_id}", status_code=204)
def api_delete_task(task_id: str):
    if not delete_task(task_id):
        raise HTTPException(status_code=404, detail="Task not found")

# Projects
@router.get("/projects", response_model=ProjectPaginatedResponse)
def api_get_projects(
    client_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    search: Optional[str] = Query(None, max_length=255),
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100)
):
    return get_projects(CURRENT_USER_ID, client_id, status, search, page, page_size)

@router.post("/projects", response_model=ProjectResponse, status_code=201)
def api_create_project(body: ProjectCreateRequest):
    try:
        return create_project(body.model_dump())
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/projects/{project_id}", response_model=ProjectResponse)
def api_get_project(project_id: str):
    result = get_project(project_id, CURRENT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result

@router.put("/projects/{project_id}", response_model=ProjectResponse)
def api_update_project(project_id: str, body: ProjectUpdateRequest):
    result = update_project(project_id, CURRENT_USER_ID, body.model_dump(exclude_unset=True))
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result

@router.delete("/projects/{project_id}", status_code=204)
def api_delete_project(project_id: str):
    if not delete_project(project_id):
        raise HTTPException(status_code=404, detail="Project not found")

@router.post("/projects/{project_id}/favorite", response_model=FavoriteResponse)
def api_add_to_favorites(project_id: str):
    try:
        return add_to_favorites(CURRENT_USER_ID, project_id)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))

@router.delete("/projects/{project_id}/favorite", status_code=204)
def api_remove_from_favorites(project_id: str):
    if not remove_from_favorites(CURRENT_USER_ID, project_id):
        raise HTTPException(status_code=404, detail="Favorite not found")

# Clients
@router.get("/clients", response_model=ClientPaginatedResponse)
def api_get_clients(
    tenant_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    search: Optional[str] = Query(None, max_length=255),
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100)
):
    return get_clients(tenant_id, status, search, page, page_size)

@router.post("/clients", response_model=ClientResponse, status_code=201)
def api_create_client(body: ClientCreateRequest):
    return create_client(CURRENT_TENANT_ID, body.model_dump())

@router.get("/clients/{client_id}", response_model=ClientResponse)
def api_get_client(client_id: str):
    result = get_client(client_id)
    if not result:
        raise HTTPException(status_code=404, detail="Client not found")
    return result

@router.put("/clients/{client_id}", response_model=ClientResponse)
def api_update_client(client_id: str, body: ClientUpdateRequest):
    result = update_client(client_id, body.model_dump(exclude_unset=True))
    if not result:
        raise HTTPException(status_code=404, detail="Client not found")
    return result

@router.delete("/clients/{client_id}", status_code=204)
def api_delete_client(client_id: str):
    if not delete_client(client_id):
        raise HTTPException(status_code=404, detail="Client not found")

# Chats
@router.get("/chats", response_model=ChatListResponse)
def api_get_chats(
    limit: int = Query(10, ge=1, le=50),
    archived: bool = Query(False),
    project_id: Optional[str] = Query(None)
):
    return get_chats(CURRENT_USER_ID, limit, archived, project_id)

@router.post("/chats", response_model=ChatResponse, status_code=201)
def api_create_chat(body: ChatCreateRequest = None):
    data = body.model_dump() if body else {}
    return create_chat(CURRENT_USER_ID, data)

@router.get("/chats/{chat_id}", response_model=ChatDetailResponse)
def api_get_chat(chat_id: str):
    result = get_chat(chat_id, CURRENT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result

@router.delete("/chats/{chat_id}", status_code=204)
def api_delete_chat(chat_id: str):
    if not delete_chat(chat_id, CURRENT_USER_ID):
        raise HTTPException(status_code=404, detail="Chat not found")

@router.patch("/chats/{chat_id}/archive", response_model=ChatResponse)
def api_archive_chat(chat_id: str, body: ArchiveChatRequest):
    result = archive_chat(chat_id, CURRENT_USER_ID, body.archived)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result

@router.post("/chats/{chat_id}/messages", response_model=ChatMessageResponse, status_code=201)
def api_send_message(chat_id: str, body: ChatMessageRequest):
    result = send_message(chat_id, CURRENT_USER_ID, body.content)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result

# User Profile
@router.get("/users/profile", response_model=UserProfileResponse)
def api_get_user_profile():
    result = get_user_profile(CURRENT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result

@router.put("/users/profile", response_model=UserProfileResponse)
def api_update_user_profile(body: UserProfileUpdateRequest):
    result = update_user_profile(CURRENT_USER_ID, body.model_dump(exclude_unset=True))
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result

# Dashboard
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def api_get_dashboard_stats():
    return get_dashboard_stats(CURRENT_USER_ID)

@router.get("/dashboard/activity", response_model=ActivityListResponse)
def api_get_recent_activity(limit: int = Query(10, ge=1, le=50)):
    return get_recent_activity(CURRENT_USER_ID, limit)

# Favorites
@router.get("/favorites", response_model=FavoriteListResponse)
def api_get_favorites(type: str = Query("all")):
    return get_favorites(CURRENT_USER_ID, type)

# Marketplace
@router.get("/marketplace", response_model=MarketplacePaginatedResponse)
def api_get_marketplace_items(
    category: Optional[str] = Query(None),
    search: Optional[str] = Query(None, max_length=255),
    page: int = Query(1, ge=1),
    page_size: int = Query(12, ge=1, le=50)
):
    return get_marketplace_items(CURRENT_USER_ID, category, search, page, page_size)

@router.get("/marketplace/{item_id}", response_model=MarketplaceItemDetailResponse)
def api_get_marketplace_item(item_id: str):
    result = get_marketplace_item(item_id, CURRENT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Item not found")
    return result

@router.post("/marketplace/{item_id}/install", response_model=InstallationResponse, status_code=201)
def api_install_marketplace_item(item_id: str, body: InstallMarketplaceItemRequest = None):
    try:
        project_id = body.project_id if body else None
        return install_marketplace_item(item_id, CURRENT_USER_ID, project_id)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))

# Notifications
@router.get("/notifications", response_model=NotificationListResponse)
def api_get_notifications(
    unread_only: bool = Query(False),
    limit: int = Query(20, ge=1, le=50)
):
    return get_notifications(CURRENT_USER_ID, unread_only, limit)

@router.patch("/notifications/{notification_id}/read", response_model=NotificationResponse)
def api_mark_notification_read(notification_id: str):
    result = mark_notification_read(notification_id, CURRENT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result

@router.patch("/notifications/read-all", response_model=MarkAllReadResponse)
def api_mark_all_notifications_read():
    return mark_all_notifications_read(CURRENT_USER_ID)
