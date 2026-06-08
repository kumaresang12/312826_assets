from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    TaskResponse,
    TaskListResponse,
    TaskCompleteRequest,
    TaskFilterOptions,
    ClientCreate,
    ClientUpdate,
    ClientResponse,
    ClientListResponse,
    ProjectCreate,
    ProjectUpdate,
    ProjectResponse,
    ProjectListResponse,
    MarketplaceItemResponse,
    MarketplaceItemListResponse,
    FavoriteToggleRequest,
    FavoriteResponse,
    FavoriteListResponse,
    DashboardStats,
    NotificationResponse,
    NotificationListResponse,
    MarkAllReadResponse,
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def health_check():
    return {"status": "healthy"}


# Task Endpoints
@router.get("/tasks", response_model=TaskListResponse)
def get_tasks(
    search: Optional[str] = Query(default=None, max_length=200),
    client_id: Optional[str] = None,
    project_id: Optional[str] = None,
    task_type: Optional[str] = None,
    is_completed: Optional[bool] = None,
    sort_by: Optional[str] = Query(default="assigned_at"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    group_by: Optional[str] = None,
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks(
        store,
        search=search,
        client_id=client_id,
        project_id=project_id,
        task_type=task_type,
        is_completed=is_completed,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
        group_by=group_by,
    )


@router.get("/tasks/filter-options", response_model=TaskFilterOptions)
def get_task_filter_options(store: dict[str, Any] = Depends(get_store)):
    return core.get_task_filter_options(store)


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    task = core.get_task(store, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.patch("/tasks/{task_id}/complete", response_model=TaskResponse)
def toggle_task_completion(
    task_id: str,
    body: TaskCompleteRequest,
    store: dict[str, Any] = Depends(get_store),
):
    task = core.toggle_task_completion(store, task_id, body.is_completed)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


# Client Endpoints
@router.get("/clients", response_model=ClientListResponse)
def get_clients(
    search: Optional[str] = Query(default=None, max_length=200),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_clients(store, search=search, page=page, page_size=page_size)


@router.post("/clients", response_model=ClientResponse, status_code=201)
def create_client(body: ClientCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_client(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Client with this name already exists")
    return result


@router.get("/clients/{client_id}", response_model=ClientResponse)
def get_client(client_id: str, store: dict[str, Any] = Depends(get_store)):
    client = core.get_client(store, client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return client


@router.put("/clients/{client_id}", response_model=ClientResponse)
def update_client(
    client_id: str,
    body: ClientUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    client = core.update_client(store, client_id, body)
    if client is None:
        raise HTTPException(status_code=404, detail="Client not found")
    if client == "duplicate":
        raise HTTPException(status_code=422, detail="Client with this name already exists")
    return client


@router.delete("/clients/{client_id}", status_code=204)
def delete_client(client_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_client(store, client_id):
        raise HTTPException(status_code=404, detail="Client not found")
    return None


# Project Endpoints
@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    search: Optional[str] = Query(default=None, max_length=200),
    client_id: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: Optional[str] = Query(default="created_at"),
    order: Optional[str] = Query(default="desc"),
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


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(body: ProjectCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_project(store, body)
    if result == "client_not_found":
        raise HTTPException(status_code=404, detail="Client not found")
    if result == "duplicate":
        raise HTTPException(status_code=422, detail="Project with this name already exists for this client")
    return result


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    project = core.get_project(store, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: str,
    body: ProjectUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    project = core.update_project(store, project_id, body)
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")
    if project == "duplicate":
        raise HTTPException(status_code=422, detail="Project with this name already exists for this client")
    return project


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_project(store, project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    return None


# Marketplace Endpoints
@router.get("/marketplace", response_model=MarketplaceItemListResponse)
def get_marketplace_items(
    search: Optional[str] = Query(default=None, max_length=200),
    category: Optional[str] = None,
    is_favorite: Optional[bool] = None,
    sort_by: Optional[str] = Query(default="name"),
    order: Optional[str] = Query(default="asc"),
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
    item = core.get_marketplace_item(store, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return item


@router.patch("/marketplace/{item_id}/favorite", response_model=MarketplaceItemResponse)
def toggle_marketplace_favorite(
    item_id: str,
    body: FavoriteToggleRequest,
    store: dict[str, Any] = Depends(get_store),
):
    item = core.toggle_marketplace_favorite(store, item_id, body.is_favorite)
    if not item:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return item


# Favorite Endpoints
@router.get("/favorites", response_model=FavoriteListResponse)
def get_favorites(
    item_type: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_favorites(store, item_type=item_type, page=page, page_size=page_size)


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(favorite_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.remove_favorite(store, favorite_id):
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


# Dashboard Endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)


# Notification Endpoints
@router.get("/notifications", response_model=NotificationListResponse)
def get_notifications(
    is_read: Optional[bool] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_notifications(store, is_read=is_read, page=page, page_size=page_size)


@router.patch("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(notification_id: str, store: dict[str, Any] = Depends(get_store)):
    notification = core.mark_notification_read(store, notification_id)
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
    return notification


@router.patch("/notifications/read-all", response_model=MarkAllReadResponse)
def mark_all_notifications_read(store: dict[str, Any] = Depends(get_store)):
    return core.mark_all_notifications_read(store)