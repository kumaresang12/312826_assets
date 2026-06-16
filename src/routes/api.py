from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
import io

from src.database import get_store
from src.schemas import (
    TaskResponse, TaskListResponse, TaskStatusUpdateRequest,
    GroupedTaskListResponse, ClientListResponse, ProjectListResponse,
    ProjectResponse, DashboardSummaryResponse, FavoriteResponse,
    FavoriteListResponse, FavoriteCreate, MarketplaceItemResponse,
    MarketplaceItemListResponse
)
from src.services import core

router = APIRouter()

# Default user ID for demo purposes
DEFAULT_USER_ID = "00000000-0000-0000-0000-000000000001"


@router.get("/tasks", response_model=TaskListResponse)
def get_tasks(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    task_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: Optional[str] = Query(default="assigned_at"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    view: Optional[str] = Query(default="flat"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_tasks(
        store=store,
        user_id=DEFAULT_USER_ID,
        search=search,
        client_id=client_id,
        project_id=project_id,
        task_type=task_type,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.get("/tasks/grouped", response_model=GroupedTaskListResponse)
def get_tasks_grouped(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    task_type: Optional[str] = Query(default=None),
    clients_per_page: int = Query(default=10, ge=1, le=50),
    page: int = Query(default=1, ge=1),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_tasks_grouped(
        store=store,
        user_id=DEFAULT_USER_ID,
        search=search,
        client_id=client_id,
        project_id=project_id,
        task_type=task_type,
        clients_per_page=clients_per_page,
        page=page
    )


@router.get("/tasks/export")
def export_tasks(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    task_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    format: Optional[str] = Query(default="csv"),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.export_tasks(
        store=store,
        user_id=DEFAULT_USER_ID,
        search=search,
        client_id=client_id,
        project_id=project_id,
        task_type=task_type,
        status=status,
        export_format=format
    )
    
    if format == "json":
        return result
    else:
        output = io.StringIO()
        output.write(result)
        output.seek(0)
        return StreamingResponse(
            iter([output.getvalue()]),
            media_type="text/csv",
            headers={"Content-Disposition": "attachment; filename=tasks.csv"}
        )


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    task = core.get_task(store=store, user_id=DEFAULT_USER_ID, task_id=task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.patch("/tasks/{task_id}", response_model=TaskResponse)
def update_task_status(
    task_id: str,
    body: TaskStatusUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    task = core.update_task_status(
        store=store,
        user_id=DEFAULT_USER_ID,
        task_id=task_id,
        status=body.status
    )
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.get("/clients", response_model=ClientListResponse)
def get_clients(
    search: Optional[str] = Query(default=None, max_length=255),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_clients(store=store, search=search)


@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_projects(store=store, search=search, client_id=client_id)


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    project = core.get_project(store=store, project_id=project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.get("/dashboard/summary", response_model=DashboardSummaryResponse)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_summary(store=store, user_id=DEFAULT_USER_ID)


@router.get("/favorites", response_model=FavoriteListResponse)
def get_favorites(
    item_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_favorites(
        store=store,
        user_id=DEFAULT_USER_ID,
        item_type=item_type,
        page=page,
        page_size=page_size
    )


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def create_favorite(
    body: FavoriteCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_favorite(
        store=store,
        user_id=DEFAULT_USER_ID,
        item_type=body.item_type,
        item_id=body.item_id
    )
    if result is None:
        raise HTTPException(status_code=404, detail="Item not found")
    if result.get("error") == "duplicate":
        raise HTTPException(status_code=422, detail="Item already in favorites")
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def delete_favorite(
    favorite_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    deleted = core.delete_favorite(
        store=store,
        user_id=DEFAULT_USER_ID,
        favorite_id=favorite_id
    )
    if not deleted:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


@router.get("/marketplace/items", response_model=MarketplaceItemListResponse)
def get_marketplace_items(
    search: Optional[str] = Query(default=None, max_length=255),
    category: Optional[str] = Query(default=None),
    sort_by: Optional[str] = Query(default="popularity"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_marketplace_items(
        store=store,
        search=search,
        category=category,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.get("/marketplace/items/{item_id}", response_model=MarketplaceItemResponse)
def get_marketplace_item(
    item_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    item = core.get_marketplace_item(store=store, item_id=item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return item