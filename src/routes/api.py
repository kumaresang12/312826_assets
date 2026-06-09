from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from src.database import get_store
from src.services import core
from src.schemas import (
    TaskListResponse, TaskResponse, TaskStatusUpdate, GroupedTasksResponse,
    ClientCreate, ClientUpdate, ClientResponse, ClientListResponse,
    ProjectCreate, ProjectUpdate, ProjectResponse, ProjectListResponse,
    MarketplaceItemResponse, MarketplaceListResponse,
    FavoriteCreate, FavoriteResponse, FavoriteListResponse,
    DashboardStatsResponse, ActivityListResponse, FilterOptionsResponse
)

router = APIRouter()


# Health Check
@router.get("/health")
def health_check():
    return {"status": "healthy"}


# Tasks
@router.get("/tasks", response_model=TaskListResponse)
def get_tasks(
    search: Optional[str] = Query(default=None),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    task_type: List[str] = Query(default=[]),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="assigned_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    group_by: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks(
        store,
        search=search,
        client_id=client_id or None,
        project_id=project_id or None,
        task_type=task_type or None,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/tasks/grouped", response_model=GroupedTasksResponse)
def get_tasks_grouped(
    search: Optional[str] = Query(default=None),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    task_type: List[str] = Query(default=[]),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks_grouped(
        store,
        search=search,
        client_id=client_id or None,
        project_id=project_id or None,
        task_type=task_type or None,
    )


@router.get("/tasks/export")
def export_tasks(
    search: Optional[str] = Query(default=None),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    task_type: List[str] = Query(default=[]),
    status: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    csv_content = core.export_tasks(
        store,
        search=search,
        client_id=client_id or None,
        project_id=project_id or None,
        task_type=task_type or None,
        status=status,
    )
    return Response(
        content=csv_content,
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=tasks_export.csv"}
    )


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    task = core.get_task(store, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.patch("/tasks/{task_id}", response_model=TaskResponse)
def update_task_status(
    task_id: str,
    body: TaskStatusUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    task = core.update_task_status(store, task_id, body)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


# Clients
@router.get("/clients", response_model=ClientListResponse)
def get_clients(
    search: Optional[str] = Query(default=None),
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
    return core.create_client(store, body)


@router.get("/clients/{client_id}", response_model=ClientResponse)
def get_client(
    client_id: str,
    store: dict[str, Any] = Depends(get_store),
):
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
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return client


@router.delete("/clients/{client_id}", status_code=204)
def delete_client(
    client_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.delete_client(store, client_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Client not found")
    return Response(status_code=204)


# Projects
@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    search: Optional[str] = Query(default=None),
    client_id: List[str] = Query(default=[]),
    status: List[str] = Query(default=[]),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(
        store,
        search=search,
        client_id=client_id or None,
        status=status or None,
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
    client = store["clients"].get(body.client_id)
    if not client:
        raise HTTPException(status_code=422, detail="Client not found")
    return core.create_project(store, body)


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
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
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.delete_project(store, project_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Project not found")
    return Response(status_code=204)


@router.post("/projects/{project_id}/archive", response_model=ProjectResponse)
def archive_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    project = core.archive_project(store, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


# Marketplace
@router.get("/marketplace", response_model=MarketplaceListResponse)
def get_marketplace_items(
    search: Optional[str] = Query(default=None),
    category: List[str] = Query(default=[]),
    tag: Optional[str] = Query(default=None),
    sort_by: str = Query(default="popularity"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_marketplace_items(
        store,
        search=search,
        category=category or None,
        tag=tag,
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
    item = core.get_marketplace_item(store, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return item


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
def add_favorite(
    body: FavoriteCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.add_favorite(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Item not found or already favorited")
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(
    favorite_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.remove_favorite(store, favorite_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return Response(status_code=204)


# Dashboard
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/recent-activity", response_model=ActivityListResponse)
def get_recent_activity(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_recent_activity(store, limit=limit)


# Filter Options
@router.get("/filter-options", response_model=FilterOptionsResponse)
def get_filter_options(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_filter_options(store)