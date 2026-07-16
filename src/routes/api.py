from fastapi import APIRouter, HTTPException, Query
from typing import Optional, List
from datetime import datetime
import csv
import io
from fastapi.responses import StreamingResponse

from ..schemas import (
    HealthResponse, TaskListResponse, TaskResponse, TaskStatusUpdateRequest, TaskStatusUpdateResponse,
    FilterOptionsResponse, NavigationResponse, UserResponse, ClientListResponse, ClientResponse,
    ClientCreateRequest, ClientUpdateRequest, ProjectListResponse, ProjectResponse, ProjectDetailResponse,
    ProjectCreateRequest, ProjectUpdateRequest, ChatListResponse, ChatResponse, ChatDetailResponse,
    ChatCreateRequest, ChatArchiveRequest, ChatMessageRequest, ChatMessageResponse, FavoriteListResponse,
    FavoriteResponse, FavoriteCreateRequest, MarketplaceListResponse, MarketplaceItemResponse,
    DashboardStatsResponse, RecentActivityResponse, NotificationListResponse, NotificationResponse,
    MarkAllReadResponse, TaskExportItem
)
from ..services.core import (
    DEFAULT_USER_ID, DEFAULT_TENANT_ID, get_worklist_tasks, get_worklist_task, update_task_status,
    get_worklist_filters, export_worklist_tasks, get_navigation_data, get_current_user,
    get_clients, create_client, get_client, update_client, delete_client
)
from ..services.core2 import (
    get_projects, create_project, get_project, update_project, delete_project,
    get_chats, create_chat, get_chat, delete_chat, archive_chat, send_chat_message,
    get_favorites, add_favorite, remove_favorite, get_marketplace_items, get_marketplace_item,
    get_dashboard_stats, get_recent_activity, get_notifications, mark_notification_read, mark_all_notifications_read
)

router = APIRouter()

@router.get("/health", response_model=HealthResponse)
def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow()}

# Worklist endpoints
@router.get("/worklist/tasks", response_model=TaskListResponse)
def list_worklist_tasks(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    search: Optional[str] = Query(None, max_length=255),
    client_id: Optional[List[str]] = Query(None),
    project_id: Optional[List[str]] = Query(None),
    status: Optional[List[str]] = Query(None),
    task_type: Optional[List[str]] = Query(None),
    sort_by: str = Query("assigned_at"),
    sort_order: str = Query("desc")
):
    result = get_worklist_tasks(DEFAULT_USER_ID, search, client_id, project_id, status, task_type, sort_by, sort_order, page, page_size)
    return result

@router.get("/worklist/tasks/export")
def export_tasks(
    search: Optional[str] = Query(None),
    client_id: Optional[List[str]] = Query(None),
    status: Optional[List[str]] = Query(None),
    format: str = Query("csv")
):
    data = export_worklist_tasks(DEFAULT_USER_ID, search, client_id, status)
    if format == "json":
        return data
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Client", "Project", "Step", "Task", "Status", "Assigned At", "Due Date", "Completed At"])
    for t in data:
        writer.writerow([t["client_name"], t["project_name"], t["step_name"], t["task_name"], t["status"],
                        str(t["assigned_at"]) if t["assigned_at"] else "",
                        str(t["due_date"]) if t.get("due_date") else "",
                        str(t["completed_at"]) if t.get("completed_at") else ""])
    output.seek(0)
    return StreamingResponse(iter([output.getvalue()]), media_type="text/csv",
                            headers={"Content-Disposition": "attachment; filename=worklist.csv"})

@router.get("/worklist/tasks/{task_id}", response_model=TaskResponse)
def get_task(task_id: str):
    result = get_worklist_task(DEFAULT_USER_ID, task_id)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result

@router.patch("/worklist/tasks/{task_id}/status", response_model=TaskStatusUpdateResponse)
def update_status(task_id: str, req: TaskStatusUpdateRequest):
    result = update_task_status(DEFAULT_USER_ID, task_id, req.status.value)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result

@router.get("/worklist/filters", response_model=FilterOptionsResponse)
def get_filters():
    return get_worklist_filters(DEFAULT_USER_ID)

# Navigation
@router.get("/navigation", response_model=NavigationResponse)
def get_nav():
    result = get_navigation_data(DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result

# Users
@router.get("/users/me", response_model=UserResponse)
def get_me():
    result = get_current_user(DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result

# Clients
@router.get("/clients", response_model=ClientListResponse)
def list_clients(
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
    search: Optional[str] = Query(None),
    is_active: Optional[bool] = Query(None)
):
    return get_clients(DEFAULT_TENANT_ID, search, is_active, page, page_size)

@router.post("/clients", response_model=ClientResponse, status_code=201)
def create_new_client(req: ClientCreateRequest):
    return create_client(DEFAULT_TENANT_ID, req.name)

@router.get("/clients/{client_id}", response_model=ClientResponse)
def get_single_client(client_id: str):
    result = get_client(DEFAULT_TENANT_ID, client_id)
    if not result:
        raise HTTPException(status_code=404, detail="Client not found")
    return result

@router.put("/clients/{client_id}", response_model=ClientResponse)
def update_single_client(client_id: str, req: ClientUpdateRequest):
    result = update_client(DEFAULT_TENANT_ID, client_id, req.name, req.is_active)
    if not result:
        raise HTTPException(status_code=404, detail="Client not found")
    return result

@router.delete("/clients/{client_id}", status_code=204)
def delete_single_client(client_id: str):
    if not delete_client(DEFAULT_TENANT_ID, client_id):
        raise HTTPException(status_code=404, detail="Client not found")

# Projects
@router.get("/projects", response_model=ProjectListResponse)
def list_projects(
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
    search: Optional[str] = Query(None),
    client_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    sort_by: str = Query("created_at"),
    sort_order: str = Query("desc")
):
    return get_projects(DEFAULT_TENANT_ID, search, client_id, status, sort_by, sort_order, page, page_size)

@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_new_project(req: ProjectCreateRequest):
    result = create_project(DEFAULT_TENANT_ID, req.name, req.client_id, req.description)
    if not result:
        raise HTTPException(status_code=404, detail="Client not found or inactive")
    return result

@router.get("/projects/{project_id}", response_model=ProjectDetailResponse)
def get_single_project(project_id: str):
    result = get_project(DEFAULT_TENANT_ID, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result

@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_single_project(project_id: str, req: ProjectUpdateRequest):
    result = update_project(DEFAULT_TENANT_ID, project_id, req.name, req.description, req.status.value if req.status else None)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result

@router.delete("/projects/{project_id}", status_code=204)
def delete_single_project(project_id: str):
    if not delete_project(DEFAULT_TENANT_ID, project_id):
        raise HTTPException(status_code=404, detail="Project not found")

# Chats
@router.get("/chats", response_model=ChatListResponse)
def list_chats(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=50),
    is_archived: bool = Query(False),
    project_id: Optional[str] = Query(None)
):
    return get_chats(DEFAULT_USER_ID, is_archived, project_id, page, page_size)

@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_new_chat(req: ChatCreateRequest):
    return create_chat(DEFAULT_USER_ID, req.title, req.project_id, req.initial_message)

@router.get("/chats/{chat_id}", response_model=ChatDetailResponse)
def get_single_chat(chat_id: str):
    result = get_chat(DEFAULT_USER_ID, chat_id)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result

@router.delete("/chats/{chat_id}", status_code=204)
def delete_single_chat(chat_id: str):
    if not delete_chat(DEFAULT_USER_ID, chat_id):
        raise HTTPException(status_code=404, detail="Chat not found")

@router.patch("/chats/{chat_id}/archive", response_model=ChatResponse)
def archive_single_chat(chat_id: str, req: ChatArchiveRequest):
    result = archive_chat(DEFAULT_USER_ID, chat_id, req.is_archived)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result

@router.post("/chats/{chat_id}/messages", response_model=ChatMessageResponse, status_code=201)
def send_message(chat_id: str, req: ChatMessageRequest):
    result = send_chat_message(DEFAULT_USER_ID, chat_id, req.content)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result

# Favorites
@router.get("/favorites", response_model=FavoriteListResponse)
def list_favorites(type: Optional[str] = Query(None)):
    return get_favorites(DEFAULT_USER_ID, type)

@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_new_favorite(req: FavoriteCreateRequest):
    result = add_favorite(DEFAULT_USER_ID, req.item_type.value, req.item_id)
    if not result:
        raise HTTPException(status_code=422, detail="Favorite already exists or item not found")
    return result

@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_single_favorite(favorite_id: str):
    if not remove_favorite(DEFAULT_USER_ID, favorite_id):
        raise HTTPException(status_code=404, detail="Favorite not found")

# Marketplace
@router.get("/marketplace", response_model=MarketplaceListResponse)
def list_marketplace(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=50),
    search: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    is_featured: Optional[bool] = Query(None)
):
    return get_marketplace_items(search, category, is_featured, page, page_size)

@router.get("/marketplace/{item_id}", response_model=MarketplaceItemResponse)
def get_marketplace_single(item_id: str):
    result = get_marketplace_item(item_id)
    if not result:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return result

# Dashboard
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_stats():
    return get_dashboard_stats(DEFAULT_USER_ID)

@router.get("/dashboard/recent-activity", response_model=RecentActivityResponse)
def get_activity(limit: int = Query(10, ge=1, le=50)):
    return get_recent_activity(DEFAULT_USER_ID, limit)

# Notifications
@router.get("/notifications", response_model=NotificationListResponse)
def list_notifications(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=50),
    is_read: Optional[bool] = Query(None)
):
    return get_notifications(DEFAULT_USER_ID, is_read, page, page_size)

@router.patch("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_read(notification_id: str):
    result = mark_notification_read(DEFAULT_USER_ID, notification_id)
    if not result:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result

@router.patch("/notifications/mark-all-read", response_model=MarkAllReadResponse)
def mark_all_read():
    return mark_all_notifications_read(DEFAULT_USER_ID)
