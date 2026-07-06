from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.services import core
from src.schemas import (
    TaskResponse, TaskUpdateRequest,
    WorklistResponse, WorklistFlatResponse,
    ClientListResponse, ClientResponse,
    ProjectListResponse, ProjectDetailResponse,
    FilterOptionsResponse, DashboardStatsResponse,
    ActivityListResponse, MarketplaceListResponse,
    MarketplaceItemResponse, FavoriteListResponse,
    FavoriteResponse, FavoriteCreateRequest,
    UserProfileResponse
)

router = APIRouter()

# Default user ID for this demo (simulating authenticated user)
DEFAULT_USER_ID = "00000000-0000-0000-0000-000000000001"


@router.get("/worklist", response_model=WorklistResponse)
def get_worklist(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    status: List[str] = Query(default=[]),
    view: str = Query(default="hierarchical"),
    sort_by: str = Query(default="client_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_worklist(
        store,
        user_id=DEFAULT_USER_ID,
        search=search,
        client_ids=client_id or None,
        project_ids=project_id or None,
        statuses=status or None,
        view=view,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.get("/worklist/flat", response_model=WorklistFlatResponse)
def get_worklist_flat(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    status: List[str] = Query(default=[]),
    sort_by: str = Query(default="client_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_worklist_flat(
        store,
        user_id=DEFAULT_USER_ID,
        search=search,
        client_ids=client_id or None,
        project_ids=project_id or None,
        statuses=status or None,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    task = core.get_task(store, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.patch("/tasks/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: str,
    body: TaskUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    task = core.update_task(store, task_id, body, user_id=DEFAULT_USER_ID)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.post("/tasks/{task_id}/complete", response_model=TaskResponse)
def complete_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.complete_task(store, task_id, user_id=DEFAULT_USER_ID)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    if result.get("error") == "already_completed":
        raise HTTPException(status_code=422, detail="Task is already completed")
    return result


@router.get("/clients", response_model=ClientListResponse)
def get_clients(
    search: Optional[str] = Query(default=None, max_length=255),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_clients(store, user_id=DEFAULT_USER_ID, search=search)


@router.get("/clients/{client_id}", response_model=ClientResponse)
def get_client(
    client_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    client = core.get_client(store, client_id, user_id=DEFAULT_USER_ID)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return client


@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    client_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=255),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_projects(
        store,
        user_id=DEFAULT_USER_ID,
        client_id=client_id,
        search=search,
        page=page,
        page_size=page_size
    )


@router.get("/projects/{project_id}", response_model=ProjectDetailResponse)
def get_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    project = core.get_project(store, project_id, user_id=DEFAULT_USER_ID)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.get("/filters", response_model=FilterOptionsResponse)
def get_filter_options(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_filter_options(store, user_id=DEFAULT_USER_ID)


@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store, user_id=DEFAULT_USER_ID)


@router.get("/dashboard/activity", response_model=ActivityListResponse)
def get_recent_activity(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_recent_activity(store, user_id=DEFAULT_USER_ID, limit=limit)


@router.get("/marketplace/items", response_model=MarketplaceListResponse)
def get_marketplace_items(
    search: Optional[str] = Query(default=None, max_length=255),
    category: Optional[str] = Query(default=None),
    sort_by: str = Query(default="downloads"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_marketplace_items(
        store,
        user_id=DEFAULT_USER_ID,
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
    item = core.get_marketplace_item(store, item_id, user_id=DEFAULT_USER_ID)
    if not item:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return item


@router.get("/favorites", response_model=FavoriteListResponse)
def get_favorites(
    entity_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_favorites(
        store,
        user_id=DEFAULT_USER_ID,
        entity_type=entity_type,
        page=page,
        page_size=page_size
    )


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(
    body: FavoriteCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.add_favorite(store, user_id=DEFAULT_USER_ID, data=body)
    if result is None:
        raise HTTPException(status_code=404, detail="Entity not found")
    if result.get("error") == "already_favorited":
        raise HTTPException(status_code=422, detail="Already favorited")
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(
    favorite_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.remove_favorite(store, favorite_id, user_id=DEFAULT_USER_ID)
    if not success:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


@router.get("/user/profile", response_model=UserProfileResponse)
def get_user_profile(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_user_profile(store, user_id=DEFAULT_USER_ID)