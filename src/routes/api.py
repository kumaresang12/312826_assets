from fastapi import APIRouter, HTTPException, Query
from typing import Optional
from ..schemas import (
    WorklistTaskListResponse, TaskStatusUpdateRequest, TaskStatusUpdateResponse,
    RecentChatsResponse, ChatListResponse, CreateChatRequest, ChatResponse, ChatDetailResponse,
    ArchiveChatRequest, SendMessageRequest, ChatMessageResponse,
    ProjectListResponse, CreateProjectRequest, ProjectResponse, ProjectDetailResponse, UpdateProjectRequest,
    FavoriteResponse, FavoriteListResponse, ClientListResponse,
    DashboardStatsResponse, ActivityListResponse,
    MarketplaceItemListResponse, MarketplaceItemDetailResponse,
    ArchiveListResponse, RestoreArchiveResponse, UserProfileResponse,
    TaskStatus, ProjectStatus, ChatContext, MarketplaceCategory
)
from ..services.core import (
    CURRENT_USER_ID, CURRENT_TENANT_ID,
    get_worklist_tasks, update_task_status, export_worklist_tasks,
    get_recent_chats, get_chats, create_chat, get_chat, delete_chat, archive_chat, send_chat_message,
    get_projects, create_project, get_project, update_project, delete_project,
    add_project_to_favorites, remove_project_from_favorites,
    get_clients, get_dashboard_stats, get_dashboard_activity,
    get_favorites, get_marketplace_items, get_marketplace_item,
    get_archives, restore_archive, get_current_user
)

router = APIRouter()

@router.get("/health")
def health_check():
    return {"status": "healthy"}

# Worklist endpoints
@router.get("/worklist/tasks", response_model=WorklistTaskListResponse)
def api_get_worklist_tasks(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    search: Optional[str] = Query(None, max_length=255),
    sort_by: str = Query("assigned_at"),
    order: str = Query("desc"),
    status: Optional[TaskStatus] = None
):
    return get_worklist_tasks(CURRENT_USER_ID, search, status, sort_by, order, page, page_size)

@router.patch("/worklist/tasks/{task_id}/status", response_model=TaskStatusUpdateResponse)
def api_update_task_status(task_id: str, body: TaskStatusUpdateRequest):
    result = update_task_status(CURRENT_USER_ID, task_id, body.status)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result

@router.get("/worklist/tasks/export")
def api_export_worklist_tasks(
    search: Optional[str] = Query(None, max_length=255),
    status: Optional[TaskStatus] = None,
    format: str = Query("json")
):
    data = export_worklist_tasks(CURRENT_USER_ID, search, status, format)
    if format == "csv":
        import csv
        import io
        from fastapi.responses import StreamingResponse
        output = io.StringIO()
        if data:
            writer = csv.DictWriter(output, fieldnames=["id", "client", "project", "step", "task", "status"])
            writer.writeheader()
            for item in data:
                writer.writerow({
                    "id": item["id"],
                    "client": item["client"]["name"],
                    "project": item["project"]["name"],
                    "step": item["step"]["name"],
                    "task": item["task"]["name"],
                    "status": item["status"].value if hasattr(item["status"], "value") else item["status"]
                })
        output.seek(0)
        return StreamingResponse(iter([output.getvalue()]), media_type="text/csv", headers={"Content-Disposition": "attachment; filename=worklist.csv"})
    return data

# Navigation endpoints
@router.get("/navigation/recent-chats", response_model=RecentChatsResponse)
def api_get_recent_chats(limit: int = Query(5, ge=1, le=10)):
    return get_recent_chats(CURRENT_USER_ID, limit)

# Chat endpoints
@router.get("/chats", response_model=ChatListResponse)
def api_get_chats(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=50),
    project_id: Optional[str] = None,
    archived: bool = Query(False)
):
    return get_chats(CURRENT_USER_ID, project_id, archived, page, page_size)

@router.post("/chats", response_model=ChatResponse, status_code=201)
def api_create_chat(body: CreateChatRequest):
    return create_chat(CURRENT_USER_ID, body.project_id, body.context, body.title)

@router.get("/chats/{chat_id}", response_model=ChatDetailResponse)
def api_get_chat(chat_id: str):
    result = get_chat(CURRENT_USER_ID, chat_id)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result

@router.delete("/chats/{chat_id}", status_code=204)
def api_delete_chat(chat_id: str):
    if not delete_chat(CURRENT_USER_ID, chat_id):
        raise HTTPException(status_code=404, detail="Chat not found")
    return None

@router.patch("/chats/{chat_id}/archive", response_model=ChatResponse)
def api_archive_chat(chat_id: str, body: ArchiveChatRequest):
    result = archive_chat(CURRENT_USER_ID, chat_id, body.is_archived)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result

@router.post("/chats/{chat_id}/messages", response_model=ChatMessageResponse, status_code=201)
def api_send_chat_message(chat_id: str, body: SendMessageRequest):
    result = send_chat_message(CURRENT_USER_ID, chat_id, body.content)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result

# Project endpoints
@router.get("/projects", response_model=ProjectListResponse)
def api_get_projects(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=50),
    search: Optional[str] = Query(None, max_length=255),
    client_id: Optional[str] = None,
    status: Optional[ProjectStatus] = None,
    sort_by: str = Query("updated_at"),
    order: str = Query("desc")
):
    return get_projects(CURRENT_USER_ID, search, client_id, status, sort_by, order, page, page_size)

@router.post("/projects", response_model=ProjectResponse, status_code=201)
def api_create_project(body: CreateProjectRequest):
    result = create_project(CURRENT_USER_ID, body.name, body.client_id, body.description)
    if not result:
        raise HTTPException(status_code=404, detail="Client not found")
    return result

@router.get("/projects/{project_id}", response_model=ProjectDetailResponse)
def api_get_project(project_id: str):
    result = get_project(CURRENT_USER_ID, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result

@router.put("/projects/{project_id}", response_model=ProjectResponse)
def api_update_project(project_id: str, body: UpdateProjectRequest):
    result = update_project(CURRENT_USER_ID, project_id, body.name, body.description, body.status)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result

@router.delete("/projects/{project_id}", status_code=204)
def api_delete_project(project_id: str):
    if not delete_project(project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    return None

@router.post("/projects/{project_id}/favorite", response_model=FavoriteResponse, status_code=201)
def api_add_favorite(project_id: str):
    result = add_project_to_favorites(CURRENT_USER_ID, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    if result.get("error") == "conflict":
        raise HTTPException(status_code=409, detail="Already favorited")
    return result

@router.delete("/projects/{project_id}/favorite", status_code=204)
def api_remove_favorite(project_id: str):
    if not remove_project_from_favorites(CURRENT_USER_ID, project_id):
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None

# Client endpoints
@router.get("/clients", response_model=ClientListResponse)
def api_get_clients(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=50),
    search: Optional[str] = Query(None, max_length=255)
):
    return get_clients(CURRENT_TENANT_ID, search, page, page_size)

# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def api_get_dashboard_stats():
    return get_dashboard_stats(CURRENT_USER_ID)

@router.get("/dashboard/activity", response_model=ActivityListResponse)
def api_get_dashboard_activity(limit: int = Query(10, ge=1, le=50)):
    return get_dashboard_activity(CURRENT_USER_ID, limit)

# Favorites endpoints
@router.get("/favorites", response_model=FavoriteListResponse)
def api_get_favorites(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=50)
):
    return get_favorites(CURRENT_USER_ID, page, page_size)

# Marketplace endpoints
@router.get("/marketplace/items", response_model=MarketplaceItemListResponse)
def api_get_marketplace_items(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=50),
    search: Optional[str] = Query(None, max_length=255),
    category: Optional[MarketplaceCategory] = None,
    sort_by: str = Query("popularity"),
    order: str = Query("desc")
):
    return get_marketplace_items(search, category, sort_by, order, page, page_size)

@router.get("/marketplace/items/{item_id}", response_model=MarketplaceItemDetailResponse)
def api_get_marketplace_item(item_id: str):
    result = get_marketplace_item(item_id)
    if not result:
        raise HTTPException(status_code=404, detail="Item not found")
    return result

# Archive endpoints
@router.get("/archives", response_model=ArchiveListResponse)
def api_get_archives(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=50),
    type: Optional[str] = Query(None, alias="type"),
    search: Optional[str] = Query(None, max_length=255)
):
    return get_archives(CURRENT_USER_ID, type, search, page, page_size)

@router.post("/archives/{archive_id}/restore", response_model=RestoreArchiveResponse)
def api_restore_archive(archive_id: str):
    result = restore_archive(CURRENT_USER_ID, archive_id)
    if not result:
        raise HTTPException(status_code=404, detail="Archive not found")
    return result

# User endpoints
@router.get("/users/me", response_model=UserProfileResponse)
def api_get_current_user():
    result = get_current_user(CURRENT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result
