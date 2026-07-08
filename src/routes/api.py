from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
import csv
import io

from src.database import get_store
from src.services import core
from src.schemas import (
    TaskListResponse, TaskResponse, TaskStatusUpdateRequest,
    ClientListResponse, ClientResponse,
    ProjectListResponse, ProjectResponse, ProjectDetailResponse, ProjectCreateRequest, ProjectUpdateRequest,
    StepListResponse,
    ChatListResponse, ChatResponse, ChatDetailResponse, ChatCreateRequest, ChatUpdateRequest,
    ChatMessageResponse, ChatMessageCreateRequest,
    FavoriteListResponse, FavoriteResponse, FavoriteCreateRequest,
    UserResponse, UserPreferencesUpdateRequest,
    DashboardStatsResponse,
    MarketplaceItemListResponse, MarketplaceItemDetailResponse,
    ArchiveListResponse, ArchiveRestoreResponse,
)

router = APIRouter()


# Health check
@router.get("/health")
def health_check():
    return {"status": "healthy"}


# Tasks
@router.get("/tasks", response_model=TaskListResponse)
def get_tasks(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    step_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks(
        store, search=search, client_id=client_id, project_id=project_id,
        step_id=step_id, status=status, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )


@router.get("/tasks/export")
def export_tasks(
    search: Optional[str] = Query(default=None, max_length=255),
    status: Optional[str] = Query(default=None),
    format: str = Query(default="csv"),
    store: dict[str, Any] = Depends(get_store),
):
    tasks = core.export_tasks(store, search=search, status=status)
    
    if format == "json":
        return tasks
    
    # CSV export
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["id", "task_name", "status", "project_name", "step_name", "client_name", "due_date", "created_at"])
    for task in tasks:
        writer.writerow([
            task.get("id", ""),
            task.get("task_name", ""),
            task.get("status", ""),
            task.get("project_name", ""),
            task.get("step_name", ""),
            task.get("client_name", ""),
            task.get("due_date", ""),
            task.get("created_at", ""),
        ])
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=tasks.csv"}
    )


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    task = core.get_task(store, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.patch("/tasks/{task_id}", response_model=TaskResponse)
def update_task_status(
    task_id: str,
    body: TaskStatusUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    task = core.update_task_status(store, task_id, body.status)
    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")
    if task == "invalid_transition":
        raise HTTPException(status_code=422, detail="Invalid status transition")
    return task


# Clients
@router.get("/clients", response_model=ClientListResponse)
def get_clients(
    search: Optional[str] = Query(default=None, max_length=255),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_clients(store, search=search, page=page, page_size=page_size)


@router.get("/clients/{client_id}", response_model=ClientResponse)
def get_client(client_id: str, store: dict[str, Any] = Depends(get_store)):
    client = core.get_client(store, client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return client


# Projects
@router.get("/projects/recent", response_model=List[ProjectResponse])
def get_recent_projects(
    limit: int = Query(default=5, ge=1, le=20),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_recent_projects(store, limit=limit)


@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(
        store, search=search, client_id=client_id, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(body: ProjectCreateRequest, store: dict[str, Any] = Depends(get_store)):
    client = core.get_client(store, body.client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return core.create_project(store, body)


@router.get("/projects/{project_id}", response_model=ProjectDetailResponse)
def get_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    project = core.get_project_detail(store, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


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
def delete_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_project(store, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return None


# Steps
@router.get("/steps", response_model=StepListResponse)
def get_steps(
    project_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_steps(store, project_id=project_id, page=page, page_size=page_size)


# Chats
@router.get("/chats/recent", response_model=List[ChatResponse])
def get_recent_chats(
    limit: int = Query(default=5, ge=1, le=20),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_recent_chats(store, limit=limit)


@router.get("/chats", response_model=ChatListResponse)
def get_chats(
    search: Optional[str] = Query(default=None, max_length=255),
    is_archived: Optional[bool] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="last_activity_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_chats(
        store, search=search, is_archived=is_archived, project_id=project_id,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(body: ChatCreateRequest, store: dict[str, Any] = Depends(get_store)):
    if body.project_id:
        project = store["projects"].get(body.project_id)
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")
    return core.create_chat(store, body)


@router.get("/chats/{chat_id}", response_model=ChatDetailResponse)
def get_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    chat = core.get_chat_detail(store, chat_id)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


@router.patch("/chats/{chat_id}", response_model=ChatResponse)
def update_chat(
    chat_id: str,
    body: ChatUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    chat = core.update_chat(store, chat_id, body)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_chat(store, chat_id)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return None


@router.post("/chats/{chat_id}/messages", response_model=ChatMessageResponse, status_code=201)
def send_chat_message(
    chat_id: str,
    body: ChatMessageCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    chat = store["chats"].get(chat_id)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return core.send_chat_message(store, chat_id, body.content)


# Favorites
@router.get("/favorites", response_model=FavoriteListResponse)
def get_favorites(
    item_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_favorites(store, item_type=item_type, page=page, page_size=page_size)


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(body: FavoriteCreateRequest, store: dict[str, Any] = Depends(get_store)):
    # Validate item exists
    if body.item_type == "project":
        if body.item_id not in store["projects"]:
            raise HTTPException(status_code=404, detail="Project not found")
    elif body.item_type == "chat":
        if body.item_id not in store["chats"]:
            raise HTTPException(status_code=404, detail="Chat not found")
    
    # Check for duplicate
    for fav in store["favorites"].values():
        if fav["item_type"] == body.item_type and fav["item_id"] == body.item_id:
            raise HTTPException(status_code=422, detail="Item already favorited")
    
    return core.add_favorite(store, body)


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(favorite_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.remove_favorite(store, favorite_id)
    if not result:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


# Users
@router.get("/users/me", response_model=UserResponse)
def get_current_user(store: dict[str, Any] = Depends(get_store)):
    return core.get_current_user(store)


@router.patch("/users/me", response_model=UserResponse)
def update_current_user(
    body: UserPreferencesUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.update_current_user_preferences(store, body)


# Dashboard
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)


# Marketplace
@router.get("/marketplace/items", response_model=MarketplaceItemListResponse)
def get_marketplace_items(
    search: Optional[str] = Query(default=None, max_length=255),
    category: Optional[str] = Query(default=None),
    sort_by: str = Query(default="popularity"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_marketplace_items(
        store, search=search, category=category, sort_by=sort_by,
        order=order, page=page, page_size=page_size
    )


@router.get("/marketplace/items/{item_id}", response_model=MarketplaceItemDetailResponse)
def get_marketplace_item(item_id: str, store: dict[str, Any] = Depends(get_store)):
    item = core.get_marketplace_item(store, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return item


# Archives
@router.get("/archives", response_model=ArchiveListResponse)
def get_archives(
    search: Optional[str] = Query(default=None, max_length=255),
    item_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_archives(store, search=search, item_type=item_type, page=page, page_size=page_size)


@router.post("/archives/{archive_id}/restore", response_model=ArchiveRestoreResponse)
def restore_archive(archive_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.restore_archive(store, archive_id)
    if not result:
        raise HTTPException(status_code=404, detail="Archive not found")
    return result