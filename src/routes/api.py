from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response

from src.database import get_store
from src.schemas import (
    ClientCreate, ClientUpdate, ClientResponse, ClientListResponse,
    ProjectCreate, ProjectUpdate, ProjectResponse, ProjectListResponse,
    TaskResponse, TaskListResponse, TaskStatusUpdate, GroupedTasksResponse, TaskFilterOptions,
    MarketplaceItemResponse, MarketplaceListResponse,
    FavoritesListResponse,
    DashboardStats, RecentActivityResponse,
    ChatCreate, ChatResponse, ChatListResponse, ChatDetailResponse,
    ChatMessageCreate, ChatMessageResponse,
)
from src.services import core

router = APIRouter()


# Health check
@router.get("/health")
def health_check(store: dict[str, Any] = Depends(get_store)):
    return {"status": "healthy"}


# Task endpoints
@router.get("/tasks", response_model=TaskListResponse)
def get_tasks(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    task_type: List[str] = Query(default=[]),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="assigned_at"),
    order: str = Query(default="desc"),
    view: str = Query(default="flat"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks(
        store,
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


@router.get("/tasks/filter-options", response_model=TaskFilterOptions)
def get_task_filter_options(store: dict[str, Any] = Depends(get_store)):
    return core.get_task_filter_options(store)


@router.get("/tasks/grouped", response_model=GroupedTasksResponse)
def get_tasks_grouped(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    task_type: List[str] = Query(default=[]),
    status: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks_grouped(
        store,
        search=search,
        client_ids=client_id or None,
        project_ids=project_id or None,
        task_types=task_type or None,
        status=status,
    )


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


# Client endpoints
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


# Project endpoints
@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    is_favorite: Optional[bool] = Query(default=None),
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
        is_favorite=is_favorite,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(body: ProjectCreate, store: dict[str, Any] = Depends(get_store)):
    client = store["clients"].get(body.client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return core.create_project(store, body)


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


@router.post("/projects/{project_id}/favorite", response_model=ProjectResponse)
def toggle_project_favorite(project_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.toggle_project_favorite(store, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.post("/projects/{project_id}/archive", response_model=ProjectResponse)
def archive_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.archive_project(store, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


# Marketplace endpoints
@router.get("/marketplace", response_model=MarketplaceListResponse)
def get_marketplace_items(
    search: Optional[str] = Query(default=None, max_length=255),
    category: Optional[str] = Query(default=None),
    is_favorite: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_marketplace_items(
        store,
        search=search,
        category=category,
        is_favorite=is_favorite,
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


@router.post("/marketplace/{item_id}/favorite", response_model=MarketplaceItemResponse)
def toggle_marketplace_favorite(item_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.toggle_marketplace_favorite(store, item_id)
    if not result:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return result


# Favorites endpoint
@router.get("/favorites", response_model=FavoritesListResponse)
def get_favorites(
    item_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_favorites(store, item_type=item_type, page=page, page_size=page_size)


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/recent-activity", response_model=RecentActivityResponse)
def get_recent_activity(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_recent_activity(store, limit=limit)


# Chat endpoints
@router.get("/chats", response_model=ChatListResponse)
def get_chats(
    is_archived: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_chats(store, is_archived=is_archived, page=page, page_size=page_size)


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(body: ChatCreate, store: dict[str, Any] = Depends(get_store)):
    if body.project_id:
        project = store["projects"].get(body.project_id)
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")
    return core.create_chat(store, body)


@router.get("/chats/{chat_id}", response_model=ChatDetailResponse)
def get_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_chat(store, chat_id)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_chat(store, chat_id)
    if not success:
        raise HTTPException(status_code=404, detail="Chat not found")
    return Response(status_code=204)


@router.post("/chats/{chat_id}/archive", response_model=ChatResponse)
def archive_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.archive_chat(store, chat_id)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.post("/chats/{chat_id}/messages", response_model=ChatMessageResponse, status_code=201)
def send_chat_message(
    chat_id: str,
    body: ChatMessageCreate,
    store: dict[str, Any] = Depends(get_store),
):
    chat = store["chats"].get(chat_id)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return core.send_chat_message(store, chat_id, body)