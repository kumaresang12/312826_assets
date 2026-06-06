from fastapi import APIRouter, Depends, HTTPException, Query, Response
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    TaskResponse, TaskStatusUpdate, TaskListResponse, GroupedTasksResponse, TaskFilterOptions,
    ClientResponse, ClientListResponse,
    ProjectCreate, ProjectUpdate, ProjectResponse, ProjectListResponse,
    DashboardSummary, ActivityListResponse,
    MarketplaceItemResponse, MarketplaceItemListResponse,
    FavoriteListResponse,
    ChatCreate, ChatResponse, ChatListResponse,
    UserProfile
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def health_check(store: dict[str, Any] = Depends(get_store)):
    return {"status": "healthy"}


# Task Endpoints
@router.get("/tasks", response_model=TaskListResponse)
def get_tasks(
    search: Optional[str] = Query(None, max_length=255),
    client_id: Optional[str] = None,
    project_id: Optional[str] = None,
    task_type: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: Optional[str] = Query("assigned_at", enum=["client_name", "project_name", "step_name", "task_type", "assigned_at"]),
    order: Optional[str] = Query("desc", enum=["asc", "desc"]),
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    view: Optional[str] = Query("flat", enum=["flat", "grouped"]),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_tasks(store, search, client_id, project_id, task_type, status, sort_by, order, page, page_size)


@router.get("/tasks/grouped", response_model=GroupedTasksResponse)
def get_tasks_grouped(
    search: Optional[str] = Query(None, max_length=255),
    client_id: Optional[str] = None,
    project_id: Optional[str] = None,
    task_type: Optional[str] = None,
    clients_page: int = Query(1, ge=1),
    clients_per_page: int = Query(10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_tasks_grouped(store, search, client_id, project_id, task_type, clients_page, clients_per_page)


@router.get("/tasks/filters", response_model=TaskFilterOptions)
def get_task_filter_options(store: dict[str, Any] = Depends(get_store)):
    return core.get_task_filter_options(store)


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    task = core.get_task(store, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.patch("/tasks/{task_id}", response_model=TaskResponse)
def update_task_status(task_id: str, body: TaskStatusUpdate, store: dict[str, Any] = Depends(get_store)):
    task = core.update_task_status(store, task_id, body)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


# Client Endpoints
@router.get("/clients", response_model=ClientListResponse)
def get_clients(
    search: Optional[str] = Query(None, max_length=255),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_clients(store, search, page, page_size)


@router.get("/clients/{client_id}", response_model=ClientResponse)
def get_client(client_id: str, store: dict[str, Any] = Depends(get_store)):
    client = core.get_client(store, client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return client


# Project Endpoints
@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    search: Optional[str] = Query(None, max_length=255),
    client_id: Optional[str] = None,
    is_favorite: Optional[bool] = None,
    sort_by: Optional[str] = Query("updated_at", enum=["name", "client_name", "created_at", "updated_at"]),
    order: Optional[str] = Query("desc", enum=["asc", "desc"]),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_projects(store, search, client_id, is_favorite, sort_by, order, page, page_size)


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(body: ProjectCreate, store: dict[str, Any] = Depends(get_store)):
    client = store["clients"].get(body.client_id)
    if not client:
        raise HTTPException(status_code=422, detail="Client not found")
    return core.create_project(store, body)


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    project = core.get_project(store, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(project_id: str, body: ProjectUpdate, store: dict[str, Any] = Depends(get_store)):
    project = core.update_project(store, project_id, body)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    deleted = core.delete_project(store, project_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Project not found")
    return Response(status_code=204)


@router.post("/projects/{project_id}/favorite", response_model=ProjectResponse)
def add_project_to_favorites(project_id: str, store: dict[str, Any] = Depends(get_store)):
    project = core.add_project_to_favorites(store, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.delete("/projects/{project_id}/favorite", response_model=ProjectResponse)
def remove_project_from_favorites(project_id: str, store: dict[str, Any] = Depends(get_store)):
    project = core.remove_project_from_favorites(store, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


# Dashboard Endpoints
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_summary(store)


@router.get("/dashboard/recent-activity", response_model=ActivityListResponse)
def get_recent_activity(
    limit: int = Query(10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_recent_activity(store, limit)


# Marketplace Endpoints
@router.get("/marketplace/items", response_model=MarketplaceItemListResponse)
def get_marketplace_items(
    search: Optional[str] = Query(None, max_length=255),
    category: Optional[str] = None,
    sort_by: Optional[str] = Query("popularity", enum=["name", "popularity", "created_at"]),
    order: Optional[str] = Query("desc", enum=["asc", "desc"]),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_marketplace_items(store, search, category, sort_by, order, page, page_size)


@router.get("/marketplace/items/{item_id}", response_model=MarketplaceItemResponse)
def get_marketplace_item(item_id: str, store: dict[str, Any] = Depends(get_store)):
    item = core.get_marketplace_item(store, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return item


# Favorites Endpoints
@router.get("/favorites", response_model=FavoriteListResponse)
def get_favorites(
    type: Optional[str] = Query("all", enum=["project", "marketplace_item", "all"]),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_favorites(store, type, page, page_size)


# Chat Endpoints
@router.get("/chats", response_model=ChatListResponse)
def get_chats(
    project_id: Optional[str] = None,
    is_archived: bool = Query(False),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_chats(store, project_id, is_archived, page, page_size)


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(body: ChatCreate, store: dict[str, Any] = Depends(get_store)):
    if body.project_id:
        project = store["projects"].get(body.project_id)
        if not project:
            raise HTTPException(status_code=422, detail="Project not found")
    return core.create_chat(store, body)


@router.get("/chats/{chat_id}", response_model=ChatResponse)
def get_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    chat = core.get_chat(store, chat_id)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    deleted = core.delete_chat(store, chat_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Chat not found")
    return Response(status_code=204)


@router.post("/chats/{chat_id}/archive", response_model=ChatResponse)
def archive_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    chat = core.archive_chat(store, chat_id)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


# User Endpoints
@router.get("/user/profile", response_model=UserProfile)
def get_user_profile(store: dict[str, Any] = Depends(get_store)):
    return core.get_user_profile(store)