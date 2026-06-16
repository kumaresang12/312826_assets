from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.services import core
from src.schemas import (
    TaskResponse, TaskListResponse, TaskStatusUpdateRequest,
    GroupedTasksResponse, ClientListResponse, ProjectListResponse,
    DashboardSummaryResponse, RecentActivityResponse,
    MarketplaceItemResponse, MarketplaceItemListResponse,
    UserProjectResponse, UserProjectListResponse,
    CreateProjectRequest, UpdateProjectRequest,
    FavoriteResponse, FavoriteListResponse, AddFavoriteRequest,
    ChatResponse, ChatListResponse, ChatDetailResponse,
    CreateChatRequest, UpdateChatRequest, UserProfileResponse
)

router = APIRouter()

# Simulated current user ID (in production, this would come from auth)
CURRENT_USER_ID = "user-001"


# Task Endpoints
@router.get("/tasks", response_model=TaskListResponse)
def get_tasks(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    task_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="assigned_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    view: str = Query(default="flat"),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks(
        store, CURRENT_USER_ID, search=search, client_id=client_id,
        project_id=project_id, task_type=task_type, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.get("/tasks/grouped", response_model=GroupedTasksResponse)
def get_tasks_grouped(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    task_type: Optional[str] = Query(default=None),
    clients_page: int = Query(default=1, ge=1),
    clients_per_page: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks_grouped(
        store, CURRENT_USER_ID, search=search, client_id=client_id,
        project_id=project_id, task_type=task_type,
        clients_page=clients_page, clients_per_page=clients_per_page
    )


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_task(store, task_id, CURRENT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.patch("/tasks/{task_id}", response_model=TaskResponse)
def update_task_status(
    task_id: str,
    body: TaskStatusUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_task_status(store, task_id, CURRENT_USER_ID, body.status)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


# Client Endpoints
@router.get("/clients", response_model=ClientListResponse)
def get_clients(
    search: Optional[str] = Query(default=None, max_length=255),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_clients(store, CURRENT_USER_ID, search=search)


# Project Endpoints
@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(store, CURRENT_USER_ID, search=search, client_id=client_id)


# Dashboard Endpoints
@router.get("/dashboard/summary", response_model=DashboardSummaryResponse)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_summary(store, CURRENT_USER_ID)


@router.get("/dashboard/recent-activity", response_model=RecentActivityResponse)
def get_recent_activity(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_recent_activity(store, CURRENT_USER_ID, limit=limit)


# Marketplace Endpoints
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
    result = core.get_marketplace_item(store, item_id)
    if not result:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return result


# User Project Endpoints
@router.get("/user-projects", response_model=UserProjectListResponse)
def get_user_projects(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="updated_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_user_projects(
        store, CURRENT_USER_ID, search=search, client_id=client_id,
        status=status, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/user-projects", response_model=UserProjectResponse, status_code=201)
def create_user_project(
    body: CreateProjectRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_user_project(store, CURRENT_USER_ID, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.get("/user-projects/{project_id}", response_model=UserProjectResponse)
def get_user_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_user_project(store, project_id, CURRENT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.put("/user-projects/{project_id}", response_model=UserProjectResponse)
def update_user_project(
    project_id: str,
    body: UpdateProjectRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_user_project(store, project_id, CURRENT_USER_ID, body)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.delete("/user-projects/{project_id}", status_code=204)
def delete_user_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_user_project(store, project_id, CURRENT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return None


# Favorites Endpoints
@router.get("/favorites", response_model=FavoriteListResponse)
def get_favorites(
    item_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_favorites(
        store, CURRENT_USER_ID, item_type=item_type, page=page, page_size=page_size
    )


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(
    body: AddFavoriteRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.add_favorite(store, CURRENT_USER_ID, body)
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
    result = core.remove_favorite(store, favorite_id, CURRENT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


# Chat Endpoints
@router.get("/chats", response_model=ChatListResponse)
def get_chats(
    search: Optional[str] = Query(default=None, max_length=255),
    archived: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_chats(
        store, CURRENT_USER_ID, search=search, archived=archived,
        page=page, page_size=page_size
    )


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(
    body: CreateChatRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_chat(store, CURRENT_USER_ID, body)


@router.get("/chats/{chat_id}", response_model=ChatDetailResponse)
def get_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_chat(store, chat_id, CURRENT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.patch("/chats/{chat_id}", response_model=ChatResponse)
def update_chat(
    chat_id: str,
    body: UpdateChatRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_chat(store, chat_id, CURRENT_USER_ID, body)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_chat(store, chat_id, CURRENT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return None


# User Profile Endpoint
@router.get("/user/profile", response_model=UserProfileResponse)
def get_user_profile(
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_user_profile(store, CURRENT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result