from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.services import core
from src.schemas import (
    WorklistResponse,
    WorklistFlatResponse,
    TaskDetailResponse,
    TaskResponse,
    ClientResponse,
    ProjectResponse,
    UserResponse,
    DashboardResponse,
    MarketplaceResponse,
    FavoritesResponse,
    FavoriteResponse,
    AddFavoriteRequest,
    ProjectsListResponse,
    ProjectDetailResponse,
    ChatsResponse,
    ChatResponse,
    CreateChatRequest,
    ArchivesResponse,
)

router = APIRouter()

# Current user ID (mock - in production would come from auth)
CURRENT_USER_ID = "user-001"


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
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist(
        store,
        user_id=CURRENT_USER_ID,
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
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist_flat(
        store,
        user_id=CURRENT_USER_ID,
        search=search,
        client_ids=client_id or None,
        project_ids=project_id or None,
        statuses=status or None,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/tasks/{task_id}", response_model=TaskDetailResponse)
def get_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_task(store, task_id)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.patch("/tasks/{task_id}/complete", response_model=TaskResponse)
def mark_task_completed(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.mark_task_completed(store, task_id, CURRENT_USER_ID)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    if result.get("error") == "already_completed":
        raise HTTPException(status_code=422, detail="Task is already completed")
    if result.get("error") == "not_assigned":
        raise HTTPException(status_code=400, detail="Task is not assigned to current user")
    return result


@router.get("/clients")
def get_clients(
    search: Optional[str] = Query(default=None, max_length=255),
    store: dict[str, Any] = Depends(get_store),
):
    clients = core.get_clients(store, CURRENT_USER_ID, search)
    return {"clients": clients}


@router.get("/projects")
def get_projects(
    client_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=255),
    store: dict[str, Any] = Depends(get_store),
):
    projects = core.get_projects(store, CURRENT_USER_ID, client_id, search)
    return {"projects": projects}


@router.get("/users/me", response_model=UserResponse)
def get_current_user(
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_current_user(store, CURRENT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.get("/dashboard", response_model=DashboardResponse)
def get_dashboard(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard(store, CURRENT_USER_ID)


@router.get("/marketplace", response_model=MarketplaceResponse)
def get_marketplace_items(
    search: Optional[str] = Query(default=None, max_length=255),
    category: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_marketplace_items(
        store,
        CURRENT_USER_ID,
        search=search,
        category=category,
        page=page,
        page_size=page_size,
    )


@router.get("/favorites", response_model=FavoritesResponse)
def get_favorites(
    type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_favorites(
        store,
        CURRENT_USER_ID,
        item_type=type,
        page=page,
        page_size=page_size,
    )


@router.post("/favorites/{item_id}", response_model=FavoriteResponse, status_code=201)
def add_favorite(
    item_id: str,
    body: AddFavoriteRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.add_favorite(store, CURRENT_USER_ID, item_id, body.item_type)
    if result is None:
        raise HTTPException(status_code=404, detail="Item not found")
    if result.get("error") == "already_favorited":
        raise HTTPException(status_code=422, detail="Item is already in favorites")
    return result


@router.delete("/favorites/{item_id}", status_code=204)
def remove_favorite(
    item_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.remove_favorite(store, CURRENT_USER_ID, item_id)
    if not success:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


@router.get("/projects/list", response_model=ProjectsListResponse)
def get_projects_list(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects_list(
        store,
        CURRENT_USER_ID,
        search=search,
        client_id=client_id,
        status=status,
        page=page,
        page_size=page_size,
    )


@router.get("/projects/{project_id}", response_model=ProjectDetailResponse)
def get_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_project(store, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.get("/chats", response_model=ChatsResponse)
def get_chats(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_chats(store, CURRENT_USER_ID, page=page, page_size=page_size)


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(
    body: CreateChatRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_chat(store, CURRENT_USER_ID, body.title, body.project_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    if result.get("error") == "invalid_project":
        raise HTTPException(status_code=400, detail="Invalid project ID")
    return result


@router.get("/archives", response_model=ArchivesResponse)
def get_archives(
    type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_archives(store, CURRENT_USER_ID, item_type=type, page=page, page_size=page_size)