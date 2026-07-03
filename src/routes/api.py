from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from src.database import get_store
from src.services import core
from src.schemas import (
    ProjectCreate, ProjectUpdate, ProjectResponse, ProjectDetail, ProjectListResponse,
    TaskDetail, TaskStatusUpdate,
    ClientListResponse,
    WorklistResponse, WorklistSummary,
    DashboardStats, RecentTasksResponse,
    MarketplaceListResponse, MarketplaceItemDetail,
    FavoriteCreate, FavoriteResponse, FavoriteListResponse,
    ChatCreate, ChatResponse, ChatsResponse, ChatListResponse,
    UserResponse
)

router = APIRouter()

# Default user ID for demo purposes
DEFAULT_USER_ID = "00000000-0000-0000-0000-000000000001"


# Worklist endpoints
@router.get("/worklist", response_model=WorklistResponse)
def get_worklist(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    status: List[str] = Query(default=[]),
    view: str = Query(default="hierarchical"),
    sort_by: str = Query(default="client_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_worklist(
        store,
        user_id=DEFAULT_USER_ID,
        search=search,
        client_ids=client_id or None,
        project_ids=project_id or None,
        statuses=status or None,
        view=view,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.get("/worklist/summary", response_model=WorklistSummary)
def get_worklist_summary(store: dict[str, Any] = Depends(get_store)):
    return core.get_worklist_summary(store, user_id=DEFAULT_USER_ID)


@router.get("/worklist/export")
def export_worklist(
    format: str = Query(default="csv"),
    client_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.export_worklist(
        store,
        user_id=DEFAULT_USER_ID,
        format=format,
        client_id=client_id,
        status=status
    )
    if format == "csv":
        return Response(content=result, media_type="text/csv")
    return result


# Task endpoints
@router.get("/tasks/{task_id}", response_model=TaskDetail)
def get_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    task = core.get_task(store, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.patch("/tasks/{task_id}", response_model=TaskDetail)
def update_task_status(
    task_id: str,
    body: TaskStatusUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    task = core.update_task_status(store, task_id, body.status)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


# Client endpoints
@router.get("/clients", response_model=ClientListResponse)
def get_clients(
    search: Optional[str] = Query(default=None, max_length=255),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_clients(store, search=search)


# Project endpoints
@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    client_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=255),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_projects(
        store,
        client_id=client_id,
        search=search,
        page=page,
        page_size=page_size
    )


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(body: ProjectCreate, store: dict[str, Any] = Depends(get_store)):
    client = store["clients"].get(body.client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return core.create_project(store, body)


@router.get("/projects/{project_id}", response_model=ProjectDetail)
def get_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    project = core.get_project(store, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: str,
    body: ProjectUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    project = core.update_project(store, project_id, body)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    deleted = core.delete_project(store, project_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Project not found")
    return None


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store, user_id=DEFAULT_USER_ID)


@router.get("/dashboard/recent-tasks", response_model=RecentTasksResponse)
def get_recent_tasks(
    limit: int = Query(default=5, ge=1, le=20),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_recent_tasks(store, user_id=DEFAULT_USER_ID, limit=limit)


# Marketplace endpoints
@router.get("/marketplace", response_model=MarketplaceListResponse)
def get_marketplace_items(
    search: Optional[str] = Query(default=None, max_length=255),
    category: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_marketplace_items(
        store,
        user_id=DEFAULT_USER_ID,
        search=search,
        category=category,
        page=page,
        page_size=page_size
    )


@router.get("/marketplace/{item_id}", response_model=MarketplaceItemDetail)
def get_marketplace_item(item_id: str, store: dict[str, Any] = Depends(get_store)):
    item = core.get_marketplace_item(store, item_id, user_id=DEFAULT_USER_ID)
    if not item:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return item


# Favorites endpoints
@router.get("/favorites", response_model=FavoriteListResponse)
def get_favorites(
    type: str = Query(default="all"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_favorites(
        store,
        user_id=DEFAULT_USER_ID,
        item_type=type,
        page=page,
        page_size=page_size
    )


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(body: FavoriteCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.add_favorite(store, user_id=DEFAULT_USER_ID, data=body)
    if result is None:
        raise HTTPException(status_code=404, detail="Item not found")
    if result == "duplicate":
        raise HTTPException(status_code=422, detail="Item already favorited")
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(favorite_id: str, store: dict[str, Any] = Depends(get_store)):
    deleted = core.remove_favorite(store, favorite_id, user_id=DEFAULT_USER_ID)
    if not deleted:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


# Chat endpoints
@router.get("/chats", response_model=ChatsResponse)
def get_chats(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_chats(store, user_id=DEFAULT_USER_ID, limit=limit)


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(body: ChatCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_chat(store, user_id=DEFAULT_USER_ID, title=body.title)


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    deleted = core.delete_chat(store, chat_id, user_id=DEFAULT_USER_ID)
    if not deleted:
        raise HTTPException(status_code=404, detail="Chat not found")
    return None


@router.get("/chats/archive", response_model=ChatListResponse)
def get_archived_chats(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_archived_chats(
        store,
        user_id=DEFAULT_USER_ID,
        page=page,
        page_size=page_size
    )


@router.post("/chats/{chat_id}/archive", response_model=ChatResponse)
def archive_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    chat = core.archive_chat(store, chat_id, user_id=DEFAULT_USER_ID)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


# User endpoints
@router.get("/users/me", response_model=UserResponse)
def get_current_user(store: dict[str, Any] = Depends(get_store)):
    user = core.get_current_user(store, user_id=DEFAULT_USER_ID)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user