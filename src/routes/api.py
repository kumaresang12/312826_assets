from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import Response
import csv
import io
import json

from src.database import get_store
from src.services import core
from src.schemas import (
    WorklistResponse,
    WorklistFlatResponse,
    TaskFlatRow,
    TaskStatusUpdateRequest,
    TaskResponse,
    TaskDetailResponse,
    ClientsListResponse,
    ClientDetailResponse,
    ProjectsListResponse,
    ProjectCreateRequest,
    ProjectUpdateRequest,
    ProjectResponse,
    ProjectDetailResponse,
    StepsListResponse,
    UserProfileResponse,
    UserPreferencesResponse,
    UserPreferencesUpdateRequest,
    FavoritesListResponse,
    FavoriteCreateRequest,
    FavoriteResponse,
    DashboardSummaryResponse,
    RecentActivityResponse,
    MarketplaceItemsResponse,
    MarketplaceItemDetailResponse,
    ChatsListResponse,
    ChatCreateRequest,
    ChatResponse,
    ChatDetailResponse,
    ChatArchiveRequest,
    FilterOptionsResponse,
)

router = APIRouter()

# Default user ID for demo purposes
DEFAULT_USER_ID = "550e8400-e29b-41d4-a716-446655440001"


@router.get("/worklist", response_model=WorklistResponse)
def get_worklist(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    step_id: Optional[str] = Query(default=None),
    status: List[str] = Query(default=[]),
    task_type: List[str] = Query(default=[]),
    sort_by: str = Query(default="client_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist(
        store,
        user_id=DEFAULT_USER_ID,
        search=search,
        client_ids=client_id or None,
        project_ids=project_id or None,
        step_id=step_id,
        statuses=status or None,
        task_types=task_type or None,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/worklist/flat", response_model=WorklistFlatResponse)
def get_worklist_flat(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    step_id: Optional[str] = Query(default=None),
    status: List[str] = Query(default=[]),
    task_type: List[str] = Query(default=[]),
    sort_by: str = Query(default="client_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist_flat(
        store,
        user_id=DEFAULT_USER_ID,
        search=search,
        client_ids=client_id or None,
        project_ids=project_id or None,
        step_id=step_id,
        statuses=status or None,
        task_types=task_type or None,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/worklist/export")
def export_worklist(
    format: str = Query(default="csv"),
    client_id: List[str] = Query(default=[]),
    status: List[str] = Query(default=[]),
    store: dict[str, Any] = Depends(get_store),
):
    data = core.export_worklist(
        store,
        user_id=DEFAULT_USER_ID,
        export_format=format,
        client_ids=client_id or None,
        statuses=status or None,
    )
    
    if format == "json":
        return data
    else:
        output = io.StringIO()
        if data:
            writer = csv.DictWriter(output, fieldnames=data[0].keys())
            writer.writeheader()
            writer.writerows(data)
        return Response(
            content=output.getvalue(),
            media_type="text/csv",
            headers={"Content-Disposition": "attachment; filename=worklist.csv"},
        )


@router.patch("/tasks/{task_id}/status", response_model=TaskResponse)
def update_task_status(
    task_id: str,
    body: TaskStatusUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_task_status(store, task_id, body.status, DEFAULT_USER_ID)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.get("/tasks/{task_id}", response_model=TaskDetailResponse)
def get_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_task(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.get("/clients", response_model=ClientsListResponse)
def get_clients(
    search: Optional[str] = Query(default=None, max_length=255),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_clients(
        store,
        user_id=DEFAULT_USER_ID,
        search=search,
        page=page,
        page_size=page_size,
    )


@router.get("/clients/{client_id}", response_model=ClientDetailResponse)
def get_client(
    client_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_client(store, client_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.get("/projects", response_model=ProjectsListResponse)
def get_projects(
    client_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=255),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(
        store,
        client_id=client_id,
        search=search,
        page=page,
        page_size=page_size,
    )


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(
    body: ProjectCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    client = store["clients"].get(body.client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return core.create_project(store, body, DEFAULT_USER_ID)


@router.get("/projects/{project_id}", response_model=ProjectDetailResponse)
def get_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_project(store, project_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: str,
    body: ProjectUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_project(store, project_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_project(store, project_id)
    if not success:
        raise HTTPException(status_code=404, detail="Project not found")
    return None


@router.get("/steps", response_model=StepsListResponse)
def get_steps(
    project_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=255),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_steps(store, project_id=project_id, search=search)


@router.get("/user/profile", response_model=UserProfileResponse)
def get_user_profile(
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_user_profile(store, DEFAULT_USER_ID)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.get("/user/preferences", response_model=UserPreferencesResponse)
def get_user_preferences(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_user_preferences(store, DEFAULT_USER_ID)


@router.patch("/user/preferences", response_model=UserPreferencesResponse)
def update_user_preferences(
    body: UserPreferencesUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.update_user_preferences(store, DEFAULT_USER_ID, body)


@router.get("/favorites", response_model=FavoritesListResponse)
def get_favorites(
    type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_favorites(
        store,
        user_id=DEFAULT_USER_ID,
        favorite_type=type,
        page=page,
        page_size=page_size,
    )


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(
    body: FavoriteCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    if body.type == "project":
        if body.reference_id not in store["projects"]:
            raise HTTPException(status_code=404, detail="Project not found")
    elif body.type == "client":
        if body.reference_id not in store["clients"]:
            raise HTTPException(status_code=404, detail="Client not found")
    
    existing = [
        f for f in store["favorites"].values()
        if f["user_id"] == DEFAULT_USER_ID
        and f["type"] == body.type
        and f["reference_id"] == body.reference_id
    ]
    if existing:
        raise HTTPException(status_code=422, detail="Favorite already exists")
    
    return core.add_favorite(store, DEFAULT_USER_ID, body)


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(
    favorite_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.remove_favorite(store, favorite_id, DEFAULT_USER_ID)
    if not success:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


@router.get("/dashboard/summary", response_model=DashboardSummaryResponse)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_summary(store, DEFAULT_USER_ID)


@router.get("/dashboard/recent-activity", response_model=RecentActivityResponse)
def get_recent_activity(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_recent_activity(store, DEFAULT_USER_ID, limit)


@router.get("/marketplace/items", response_model=MarketplaceItemsResponse)
def get_marketplace_items(
    search: Optional[str] = Query(default=None, max_length=255),
    category: Optional[str] = Query(default=None),
    sort_by: str = Query(default="popularity"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_marketplace_items(
        store,
        search=search,
        category=category,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/marketplace/items/{item_id}", response_model=MarketplaceItemDetailResponse)
def get_marketplace_item(
    item_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_marketplace_item(store, item_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return result


@router.get("/chats", response_model=ChatsListResponse)
def get_chats(
    archived: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_chats(
        store,
        user_id=DEFAULT_USER_ID,
        archived=archived,
        page=page,
        page_size=page_size,
    )


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(
    body: ChatCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    if body.project_id and body.project_id not in store["projects"]:
        raise HTTPException(status_code=404, detail="Project not found")
    return core.create_chat(store, DEFAULT_USER_ID, body)


@router.get("/chats/{chat_id}", response_model=ChatDetailResponse)
def get_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_chat(store, chat_id, DEFAULT_USER_ID)
    if result is None:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_chat(store, chat_id, DEFAULT_USER_ID)
    if not success:
        raise HTTPException(status_code=404, detail="Chat not found")
    return None


@router.patch("/chats/{chat_id}/archive", response_model=ChatResponse)
def archive_chat(
    chat_id: str,
    body: ChatArchiveRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.archive_chat(store, chat_id, DEFAULT_USER_ID, body.is_archived)
    if result is None:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.get("/filter-options", response_model=FilterOptionsResponse)
def get_filter_options(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_filter_options(store, DEFAULT_USER_ID)