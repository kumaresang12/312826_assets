from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    TaskResponse, TaskStatusUpdate, ClientResponse, ProjectResponse,
    ProjectDetailResponse, StepResponse, WorklistResponse, WorklistSummary,
    FilterOptions, DashboardStats, MarketplaceItemsResponse, MarketplaceItemResponse,
    FavoritesResponse, FavoriteResponse, FavoriteCreate, UserProfile,
    ClientsListResponse, ProjectsListResponse, StepsListResponse, RecentTasksResponse
)
from src.services import core

router = APIRouter()


@router.get("/worklist", response_model=WorklistResponse)
def get_worklist(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    status: List[str] = Query(default=[]),
    view: str = Query(default="hierarchical"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist(
        store,
        search=search,
        client_ids=client_id or None,
        project_ids=project_id or None,
        statuses=status or None,
        view=view,
        page=page,
        page_size=page_size,
    )


@router.get("/worklist/summary", response_model=WorklistSummary)
def get_worklist_summary(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist_summary(store)


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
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


@router.get("/clients", response_model=ClientsListResponse)
def get_clients(
    search: Optional[str] = Query(default=None, max_length=255),
    store: dict[str, Any] = Depends(get_store),
):
    items = core.get_clients(store, search=search)
    return {"items": items}


@router.get("/clients/{client_id}", response_model=ClientResponse)
def get_client(
    client_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_client(store, client_id)
    if not result:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.get("/projects", response_model=ProjectsListResponse)
def get_projects(
    client_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=255),
    store: dict[str, Any] = Depends(get_store),
):
    items = core.get_projects(store, client_id=client_id, search=search)
    return {"items": items}


@router.get("/projects/{project_id}", response_model=ProjectDetailResponse)
def get_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_project(store, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.get("/steps", response_model=StepsListResponse)
def get_steps(
    project_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=255),
    store: dict[str, Any] = Depends(get_store),
):
    items = core.get_steps(store, project_id=project_id, search=search)
    return {"items": items}


@router.get("/filters", response_model=FilterOptions)
def get_filter_options(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_filter_options(store)


@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/recent-tasks", response_model=RecentTasksResponse)
def get_recent_tasks(
    limit: int = Query(default=5, ge=1, le=20),
    store: dict[str, Any] = Depends(get_store),
):
    items = core.get_recent_tasks(store, limit=limit)
    return {"items": items}


@router.get("/marketplace/items", response_model=MarketplaceItemsResponse)
def get_marketplace_items(
    search: Optional[str] = Query(default=None, max_length=255),
    category: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_marketplace_items(
        store,
        search=search,
        category=category,
        page=page,
        page_size=page_size,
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


@router.get("/favorites", response_model=FavoritesResponse)
def get_favorites(
    entity_type: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    items = core.get_favorites(store, entity_type=entity_type)
    return {"items": items}


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(
    body: FavoriteCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.add_favorite(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Entity not found")
    if result == "duplicate":
        raise HTTPException(status_code=400, detail="Favorite already exists")
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(
    favorite_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.remove_favorite(store, favorite_id)
    if not success:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


@router.get("/user/profile", response_model=UserProfile)
def get_user_profile(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_user_profile(store)