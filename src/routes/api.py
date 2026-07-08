"""API route handlers."""
from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from fastapi.responses import StreamingResponse
import io
import csv

from src.database import get_store
from src.services import core
from src.schemas import (
    WorklistResponse,
    WorklistItem,
    TaskResponse,
    TaskStatusUpdateRequest,
    ClientListResponse,
    ClientResponse,
    ProjectListResponse,
    ProjectResponse,
    ProjectDetailResponse,
    ProjectCreateRequest,
    ProjectUpdateRequest,
    StepListResponse,
    ChatListResponse,
    ChatResponse,
    ChatDetailResponse,
    ChatCreateRequest,
    ChatUpdateRequest,
    ChatMessageRequest,
    ChatMessageResponse,
    ChatSummary,
    PromptListResponse,
    UserResponse,
    FavoriteListResponse,
    FavoriteResponse,
    FavoriteCreateRequest,
    DashboardStatsResponse,
    MarketplaceListResponse,
    MarketplaceItemResponse,
    NotificationListResponse,
    NotificationResponse,
    NotificationCountResponse,
)

router = APIRouter()


# Worklist endpoints
@router.get("/worklist", response_model=WorklistResponse)
def get_worklist(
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
    """Get user worklist with filtering, sorting, and pagination."""
    return core.get_worklist(
        store,
        search=search,
        client_id=client_id,
        project_id=project_id,
        step_id=step_id,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/worklist/export")
def export_worklist(
    format: str = Query(default="csv"),
    search: Optional[str] = Query(default=None, max_length=255),
    status: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    """Export worklist as CSV or JSON."""
    items = core.export_worklist(store, format=format, search=search, status=status)
    
    if format == "json":
        return items
    
    # CSV export
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "ID", "Task Name", "Status", "Client Name", "Project Name",
        "Step Name", "Phase Name", "Due Date", "Created At"
    ])
    for item in items:
        writer.writerow([
            item["id"],
            item["task_name"],
            item["status"],
            item["client_name"],
            item["project_name"],
            item["step_name"],
            item.get("phase_name", ""),
            item.get("due_date", ""),
            item["created_at"],
        ])
    
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=worklist.csv"}
    )


# Task endpoints
@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get task details."""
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
    """Update task status."""
    task = core.update_task_status(store, task_id, body.status)
    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.post("/tasks/{task_id}/complete", response_model=TaskResponse)
def mark_task_completed(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Mark task as completed."""
    result = core.mark_task_completed(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    if result == "already_completed":
        raise HTTPException(status_code=422, detail="Task is already completed")
    return result


# Client endpoints
@router.get("/clients", response_model=ClientListResponse)
def get_clients(
    search: Optional[str] = Query(default=None, max_length=255),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """Get clients list."""
    return core.get_clients(store, search=search, page=page, page_size=page_size)


@router.get("/clients/{client_id}", response_model=ClientResponse)
def get_client(
    client_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get client details."""
    client = core.get_client(store, client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return client


# Project endpoints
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
    """Get projects list."""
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
def create_project(
    body: ProjectCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new project."""
    result = core.create_project(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.get("/projects/{project_id}", response_model=ProjectDetailResponse)
def get_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get project details with steps and tasks."""
    project = core.get_project(store, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: str,
    body: ProjectUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Update project."""
    project = core.update_project(store, project_id, body)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete (archive) project."""
    if not core.delete_project(store, project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    return Response(status_code=204)


# Step endpoints
@router.get("/steps", response_model=StepListResponse)
def get_steps(
    project_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=255),
    store: dict[str, Any] = Depends(get_store),
):
    """Get steps list."""
    return core.get_steps(store, project_id=project_id, search=search)


# Chat endpoints
@router.get("/chats", response_model=ChatListResponse)
def get_chats(
    search: Optional[str] = Query(default=None, max_length=255),
    is_archived: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="last_activity_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """Get chats list."""
    return core.get_chats(
        store,
        search=search,
        is_archived=is_archived,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(
    body: ChatCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new chat."""
    return core.create_chat(store, body)


@router.get("/chats/recent", response_model=List[ChatSummary])
def get_recent_chats(
    limit: int = Query(default=5, ge=1, le=20),
    store: dict[str, Any] = Depends(get_store),
):
    """Get recent chats for sidebar."""
    return core.get_recent_chats(store, limit=limit)


@router.get("/chats/{chat_id}", response_model=ChatDetailResponse)
def get_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get chat details with messages."""
    chat = core.get_chat(store, chat_id)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


@router.patch("/chats/{chat_id}", response_model=ChatResponse)
def update_chat(
    chat_id: str,
    body: ChatUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Update chat properties."""
    chat = core.update_chat(store, chat_id, body)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete chat."""
    if not core.delete_chat(store, chat_id):
        raise HTTPException(status_code=404, detail="Chat not found")
    return Response(status_code=204)


@router.post("/chats/{chat_id}/messages", response_model=ChatMessageResponse, status_code=201)
def send_chat_message(
    chat_id: str,
    body: ChatMessageRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Send message and get AI response."""
    result = core.send_chat_message(store, chat_id, body.content)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.post("/chats/{chat_id}/archive", response_model=ChatResponse)
def archive_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Archive chat."""
    chat = core.archive_chat(store, chat_id)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


# Prompt endpoints
@router.get("/prompts", response_model=PromptListResponse)
def get_prompts(
    category: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=255),
    store: dict[str, Any] = Depends(get_store),
):
    """Get prompts from library."""
    return core.get_prompts(store, category=category, search=search)


# User endpoints
@router.get("/users/me", response_model=UserResponse)
def get_current_user(
    store: dict[str, Any] = Depends(get_store),
):
    """Get current user profile."""
    return core.get_current_user(store)


# Favorite endpoints
@router.get("/favorites", response_model=FavoriteListResponse)
def get_favorites(
    type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """Get user favorites."""
    return core.get_favorites(store, item_type=type, page=page, page_size=page_size)


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(
    body: FavoriteCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Add item to favorites."""
    result = core.add_favorite(store, body)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Item not found")
    if result == "duplicate":
        raise HTTPException(status_code=422, detail="Item already in favorites")
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(
    favorite_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Remove favorite."""
    if not core.remove_favorite(store, favorite_id):
        raise HTTPException(status_code=404, detail="Favorite not found")
    return Response(status_code=204)


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    """Get dashboard statistics."""
    return core.get_dashboard_stats(store)


# Marketplace endpoints
@router.get("/marketplace", response_model=MarketplaceListResponse)
def get_marketplace_items(
    search: Optional[str] = Query(default=None, max_length=255),
    category: Optional[str] = Query(default=None),
    sort_by: str = Query(default="popularity"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """Get marketplace items."""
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
def get_marketplace_item(
    item_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get marketplace item details."""
    item = core.get_marketplace_item(store, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return item


# Notification endpoints
@router.get("/notifications", response_model=NotificationListResponse)
def get_notifications(
    is_read: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """Get notifications."""
    return core.get_notifications(store, is_read=is_read, page=page, page_size=page_size)


@router.get("/notifications/count", response_model=NotificationCountResponse)
def get_notification_count(
    store: dict[str, Any] = Depends(get_store),
):
    """Get unread notification count."""
    return core.get_notification_count(store)


@router.patch("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(
    notification_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Mark notification as read."""
    notification = core.mark_notification_read(store, notification_id)
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
    return notification