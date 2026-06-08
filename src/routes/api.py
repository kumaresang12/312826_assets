from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from fastapi.responses import StreamingResponse
import io
import csv

from src.database import get_store
from src.services import core
from src.schemas import (
    TaskResponse, TaskListResponse, TaskStatusUpdate, GroupedTasksResponse,
    ClientResponse, ClientListResponse, ClientCreate, ClientUpdate,
    ProjectResponse, ProjectListResponse, ProjectCreate, ProjectUpdate,
    FavoriteToggle, ArchiveToggle,
    MarketplaceItemResponse, MarketplaceListResponse, MarketplaceItemCreate,
    MarketplaceItemUpdate, MarketplaceCategoriesResponse,
    FavoritesListResponse, DashboardStats, RecentActivityResponse,
    ArchivesListResponse
)

router = APIRouter()


# Health Check
@router.get("/health")
def health_check():
    return {"status": "healthy"}


# Tasks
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
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks(
        store,
        search=search,
        client_id=client_id,
        project_id=project_id,
        task_type=task_type,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/tasks/grouped", response_model=GroupedTasksResponse)
def get_tasks_grouped(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    task_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks_grouped(
        store,
        search=search,
        client_id=client_id,
        project_id=project_id,
        task_type=task_type,
        status=status,
        page=page,
        page_size=page_size,
    )


@router.get("/tasks/export")
def export_tasks(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    task_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    format: str = Query(default="csv"),
    store: dict[str, Any] = Depends(get_store),
):
    tasks = core.export_tasks(
        store,
        search=search,
        client_id=client_id,
        project_id=project_id,
        task_type=task_type,
        status=status,
    )
    
    if format == "json":
        return tasks
    
    # CSV export
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "id", "client_name", "project_name", "step_name", "task_type",
        "status", "assigned_at", "completed_at", "created_at", "updated_at"
    ])
    for task in tasks:
        writer.writerow([
            task["id"],
            task["client_name"],
            task["project_name"],
            task["step_name"],
            task["task_type"],
            task["status"],
            task["assigned_at"].isoformat() if task.get("assigned_at") else "",
            task["completed_at"].isoformat() if task.get("completed_at") else "",
            task["created_at"].isoformat() if task.get("created_at") else "",
            task["updated_at"].isoformat() if task.get("updated_at") else "",
        ])
    
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=tasks.csv"}
    )


@router.get("/tasks/{id}", response_model=TaskResponse)
def get_task(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    task = core.get_task(store, id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.patch("/tasks/{id}/status", response_model=TaskResponse)
def update_task_status(
    id: str,
    body: TaskStatusUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    task = core.update_task_status(store, id, body.status)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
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


@router.post("/clients", response_model=ClientResponse, status_code=201)
def create_client(
    body: ClientCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_client(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Client name already exists")
    return result


@router.get("/clients/{id}", response_model=ClientResponse)
def get_client(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    client = core.get_client(store, id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return client


@router.put("/clients/{id}", response_model=ClientResponse)
def update_client(
    id: str,
    body: ClientUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_client(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Client not found")
    if result == "duplicate":
        raise HTTPException(status_code=422, detail="Client name already exists")
    return result


@router.delete("/clients/{id}", status_code=204)
def delete_client(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_client(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Client not found")
    if result == "has_projects":
        raise HTTPException(status_code=422, detail="Cannot delete client with existing projects")
    return Response(status_code=204)


# Projects
@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    is_favorite: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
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
def create_project(
    body: ProjectCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_project(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.get("/projects/{id}", response_model=ProjectResponse)
def get_project(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    project = core.get_project(store, id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.put("/projects/{id}", response_model=ProjectResponse)
def update_project(
    id: str,
    body: ProjectUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_project(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.delete("/projects/{id}", status_code=204)
def delete_project(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_project(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return Response(status_code=204)


@router.patch("/projects/{id}/favorite", response_model=ProjectResponse)
def toggle_project_favorite(
    id: str,
    body: FavoriteToggle,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.toggle_project_favorite(store, id, body.is_favorite)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.patch("/projects/{id}/archive", response_model=ProjectResponse)
def toggle_project_archive(
    id: str,
    body: ArchiveToggle,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.toggle_project_archive(store, id, body.archived)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


# Marketplace
@router.get("/marketplace", response_model=MarketplaceListResponse)
def get_marketplace_items(
    search: Optional[str] = Query(default=None, max_length=255),
    category: Optional[str] = Query(default=None, max_length=100),
    is_favorite: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=100),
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


@router.get("/marketplace/categories", response_model=MarketplaceCategoriesResponse)
def get_marketplace_categories(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_marketplace_categories(store)


@router.post("/marketplace", response_model=MarketplaceItemResponse, status_code=201)
def create_marketplace_item(
    body: MarketplaceItemCreate,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_marketplace_item(store, body)


@router.get("/marketplace/{id}", response_model=MarketplaceItemResponse)
def get_marketplace_item(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    item = core.get_marketplace_item(store, id)
    if not item:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return item


@router.put("/marketplace/{id}", response_model=MarketplaceItemResponse)
def update_marketplace_item(
    id: str,
    body: MarketplaceItemUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_marketplace_item(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return result


@router.delete("/marketplace/{id}", status_code=204)
def delete_marketplace_item(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_marketplace_item(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return Response(status_code=204)


@router.patch("/marketplace/{id}/favorite", response_model=MarketplaceItemResponse)
def toggle_marketplace_favorite(
    id: str,
    body: FavoriteToggle,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.toggle_marketplace_favorite(store, id, body.is_favorite)
    if result is None:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return result


# Favorites
@router.get("/favorites", response_model=FavoritesListResponse)
def get_favorites(
    item_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_favorites(store, item_type=item_type, page=page, page_size=page_size)


# Dashboard
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/recent-activity", response_model=RecentActivityResponse)
def get_recent_activity(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_recent_activity(store, limit=limit)


# Archives
@router.get("/archives", response_model=ArchivesListResponse)
def get_archives(
    item_type: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=255),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_archives(store, item_type=item_type, search=search, page=page, page_size=page_size)