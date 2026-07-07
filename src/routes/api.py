from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional

from src.database import get_store
from src.services import core
from src.schemas import (
    TaskResponse,
    TaskStatusUpdateRequest,
    WorklistResponse,
    WorklistSummaryResponse,
    ClientResponse,
    ClientListResponse,
    ProjectResponse,
    ProjectListResponse,
    FilterOptionsResponse,
    DashboardStatsResponse,
    RecentActivityResponse,
    MarketplaceItemResponse,
    MarketplaceItemListResponse,
    FavoriteResponse,
    FavoriteListResponse,
    FavoriteCreateRequest,
    UserProfileResponse,
)

router = APIRouter()

# Default user ID for this demo (simulating authenticated user)
DEFAULT_USER_ID = "00000000-0000-0000-0000-000000000001"


@router.get("/health")
def health_check():
    return {"status": "healthy"}


@router.get("/worklist", response_model=WorklistResponse)
def get_worklist(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    status: List[str] = Query(default=[]),
    view: str = Query(default="hierarchical"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    sort_by: str = Query(default="client_name"),
    order: str = Query(default="asc"),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist(
        store=store,
        user_id=DEFAULT_USER_ID,
        search=search,
        client_ids=client_id or None,
        project_ids=project_id or None,
        statuses=status or None,
        view=view,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/worklist/summary", response_model=WorklistSummaryResponse)
def get_worklist_summary(store: dict[str, Any] = Depends(get_store)):
    return core.get_worklist_summary(store=store, user_id=DEFAULT_USER_ID)


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    task = core.get_task(store=store, task_id=task_id, user_id=DEFAULT_USER_ID)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.patch("/tasks/{task_id}", response_model=TaskResponse)
def update_task_status(
    task_id: str,
    body: TaskStatusUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    task = core.update_task_status(
        store=store, task_id=task_id, user_id=DEFAULT_USER_ID, status=body.status
    )
    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.post("/tasks/{task_id}/complete", response_model=TaskResponse)
def mark_task_completed(task_id: str, store: dict[str, Any] = Depends(get_store)):
    task = core.mark_task_completed(
        store=store, task_id=task_id, user_id=DEFAULT_USER_ID
    )
    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.get("/clients", response_model=ClientListResponse)
def get_clients(
    search: Optional[str] = Query(default=None, max_length=255),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_clients(store=store, user_id=DEFAULT_USER_ID, search=search)


@router.get("/clients/{client_id}", response_model=ClientResponse)
def get_client(client_id: str, store: dict[str, Any] = Depends(get_store)):
    client = core.get_client(store=store, client_id=client_id, user_id=DEFAULT_USER_ID)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return client


@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    client_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=255),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(
        store=store, user_id=DEFAULT_USER_ID, client_id=client_id, search=search
    )


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    project = core.get_project(
        store=store, project_id=project_id, user_id=DEFAULT_USER_ID
    )
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.get("/filters", response_model=FilterOptionsResponse)
def get_filter_options(store: dict[str, Any] = Depends(get_store)):
    return core.get_filter_options(store=store, user_id=DEFAULT_USER_ID)


@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store=store, user_id=DEFAULT_USER_ID)


@router.get("/dashboard/recent-activity", response_model=RecentActivityResponse)
def get_recent_activity(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_recent_activity(store=store, user_id=DEFAULT_USER_ID, limit=limit)


@router.get("/marketplace/items", response_model=MarketplaceItemListResponse)
def get_marketplace_items(
    search: Optional[str] = Query(default=None, max_length=255),
    category: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_marketplace_items(
        store=store,
        user_id=DEFAULT_USER_ID,
        search=search,
        category=category,
        page=page,
        page_size=page_size,
    )


@router.get("/marketplace/items/{item_id}", response_model=MarketplaceItemResponse)
def get_marketplace_item(item_id: str, store: dict[str, Any] = Depends(get_store)):
    item = core.get_marketplace_item(
        store=store, item_id=item_id, user_id=DEFAULT_USER_ID
    )
    if not item:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return item


@router.get("/favorites", response_model=FavoriteListResponse)
def get_favorites(
    type: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_favorites(store=store, user_id=DEFAULT_USER_ID, favorite_type=type)


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(
    body: FavoriteCreateRequest, store: dict[str, Any] = Depends(get_store)
):
    result = core.add_favorite(
        store=store,
        user_id=DEFAULT_USER_ID,
        favorite_type=body.favorite_type,
        item_id=body.item_id,
    )
    if result is None:
        raise HTTPException(status_code=422, detail="Invalid item or duplicate favorite")
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(favorite_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.remove_favorite(
        store=store, favorite_id=favorite_id, user_id=DEFAULT_USER_ID
    )
    if not success:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


@router.get("/user/profile", response_model=UserProfileResponse)
def get_user_profile(store: dict[str, Any] = Depends(get_store)):
    return core.get_user_profile(store=store, user_id=DEFAULT_USER_ID)