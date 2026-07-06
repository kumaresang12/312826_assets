from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.services import core
from src.schemas import (
    WorklistResponse,
    HierarchicalWorklistResponse,
    FilterOptions,
    TaskDetail,
    ClientListResponse,
    ClientDetail,
    ProjectListResponse,
    ProjectDetail,
    UserProfile,
    DashboardStats,
    RecentActivityResponse,
    FavoritesListResponse,
    Favorite,
    AddFavoriteRequest,
    MarketplaceItemsResponse,
    MarketplaceItemDetail,
)

router = APIRouter()

# Default user ID for demo purposes
DEFAULT_USER_ID = "00000000-0000-0000-0000-000000000001"


@router.get("/worklist", response_model=WorklistResponse)
def get_worklist(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    status: List[str] = Query(default=[]),
    sort_by: str = Query(default="client_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist(
        store=store,
        user_id=DEFAULT_USER_ID,
        search=search,
        client_ids=client_id or None,
        project_ids=project_id or None,
        statuses=status or None,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/worklist/hierarchical", response_model=HierarchicalWorklistResponse)
def get_worklist_hierarchical(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    status: List[str] = Query(default=[]),
    clients_per_page: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist_hierarchical(
        store=store,
        user_id=DEFAULT_USER_ID,
        search=search,
        client_ids=client_id or None,
        project_ids=project_id or None,
        statuses=status or None,
        clients_per_page=clients_per_page,
    )


@router.get("/worklist/filters", response_model=FilterOptions)
def get_worklist_filters(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist_filters(store=store, user_id=DEFAULT_USER_ID)


@router.get("/tasks/{task_id}", response_model=TaskDetail)
def get_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_task(store=store, task_id=task_id, user_id=DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.patch("/tasks/{task_id}/complete", response_model=TaskDetail)
def mark_task_completed(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.mark_task_completed(
        store=store, task_id=task_id, user_id=DEFAULT_USER_ID
    )
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    if result == "already_completed":
        raise HTTPException(status_code=422, detail="Task is already completed")
    return result


@router.get("/clients", response_model=ClientListResponse)
def get_clients(
    search: Optional[str] = Query(default=None, max_length=255),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_clients(
        store=store,
        user_id=DEFAULT_USER_ID,
        search=search,
        page=page,
        page_size=page_size,
    )


@router.get("/clients/{client_id}", response_model=ClientDetail)
def get_client(
    client_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_client(store=store, client_id=client_id, user_id=DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    client_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=255),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(
        store=store,
        user_id=DEFAULT_USER_ID,
        client_id=client_id,
        search=search,
        page=page,
        page_size=page_size,
    )


@router.get("/projects/{project_id}", response_model=ProjectDetail)
def get_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_project(
        store=store, project_id=project_id, user_id=DEFAULT_USER_ID
    )
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.get("/users/me", response_model=UserProfile)
def get_current_user(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_current_user(store=store, user_id=DEFAULT_USER_ID)


@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store=store, user_id=DEFAULT_USER_ID)


@router.get("/dashboard/recent-activity", response_model=RecentActivityResponse)
def get_recent_activity(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_recent_activity(store=store, user_id=DEFAULT_USER_ID, limit=limit)


@router.get("/favorites", response_model=FavoritesListResponse)
def get_favorites(
    type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_favorites(
        store=store,
        user_id=DEFAULT_USER_ID,
        item_type=type,
        page=page,
        page_size=page_size,
    )


@router.post("/favorites", response_model=Favorite, status_code=201)
def add_favorite(
    body: AddFavoriteRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.add_favorite(store=store, user_id=DEFAULT_USER_ID, data=body)
    if result == "item_not_found":
        raise HTTPException(status_code=400, detail="Item not found")
    if result == "already_favorited":
        raise HTTPException(status_code=422, detail="Item already favorited")
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(
    favorite_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.remove_favorite(
        store=store, favorite_id=favorite_id, user_id=DEFAULT_USER_ID
    )
    if not result:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


@router.get("/marketplace/items", response_model=MarketplaceItemsResponse)
def get_marketplace_items(
    category: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=255),
    sort_by: str = Query(default="popularity"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_marketplace_items(
        store=store,
        category=category,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/marketplace/items/{item_id}", response_model=MarketplaceItemDetail)
def get_marketplace_item(
    item_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_marketplace_item(store=store, item_id=item_id)
    if not result:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return result