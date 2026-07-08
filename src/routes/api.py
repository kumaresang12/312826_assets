from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    UserResponse,
    TaskResponse,
    TaskListResponse,
    ProjectCreate,
    ProjectResponse,
    ProjectListResponse,
    ChatCreate,
    ChatUpdate,
    ChatArchiveRequest,
    ChatResponse,
    ChatListResponse,
    ClientListResponse,
    DashboardStatsResponse,
    MarketplaceItemResponse,
    MarketplaceItemListResponse,
    FavoriteCreate,
    FavoriteResponse,
    FavoriteListResponse,
)
from src.services import core

router = APIRouter()

# Default user ID for simulation (in a real app, this would come from auth)
DEFAULT_USER_ID = "11111111-1111-1111-1111-111111111111"


@router.get("/users/me", response_model=UserResponse)
def get_current_user(store: dict[str, Any] = Depends(get_store)):
    user = core.get_current_user(store, DEFAULT_USER_ID)
    if not user:
        raise HTTPException(status_code=401, detail="User not authenticated")
    return user


@router.get("/worklist", response_model=TaskListResponse)
def get_worklist_tasks(
    search: Optional[str] = Query(default=None, max_length=255),
    status: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    client_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist_tasks(
        store,
        user_id=DEFAULT_USER_ID,
        search=search,
        status=status,
        project_id=project_id,
        client_id=client_id,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    task = core.get_task(store, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    search: Optional[str] = Query(default=None, max_length=255),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(
        store,
        user_id=DEFAULT_USER_ID,
        search=search,
        status=status,
        page=page,
        page_size=page_size,
    )


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(body: ProjectCreate, store: dict[str, Any] = Depends(get_store)):
    # Validate client exists
    client = store["clients"].get(body.client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return core.create_project(store, body)


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    project = core.get_project(store, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.get("/chats", response_model=ChatListResponse)
def get_chats(
    is_archived: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_chats(
        store,
        user_id=DEFAULT_USER_ID,
        is_archived=is_archived,
        page=page,
        page_size=page_size,
    )


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(body: ChatCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_chat(store, DEFAULT_USER_ID, body)


@router.get("/chats/{chat_id}", response_model=ChatResponse)
def get_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    chat = core.get_chat(store, chat_id)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


@router.patch("/chats/{chat_id}", response_model=ChatResponse)
def update_chat(
    chat_id: str, body: ChatUpdate, store: dict[str, Any] = Depends(get_store)
):
    chat = core.update_chat(store, chat_id, body)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    deleted = core.delete_chat(store, chat_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Chat not found")
    return None


@router.patch("/chats/{chat_id}/archive", response_model=ChatResponse)
def archive_chat(
    chat_id: str, body: ChatArchiveRequest, store: dict[str, Any] = Depends(get_store)
):
    chat = core.archive_chat(store, chat_id, body.is_archived)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


@router.get("/clients", response_model=ClientListResponse)
def get_clients(
    search: Optional[str] = Query(default=None, max_length=255),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_clients(store, search=search, page=page, page_size=page_size)


@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store, DEFAULT_USER_ID)


@router.get("/marketplace/items", response_model=MarketplaceItemListResponse)
def get_marketplace_items(
    search: Optional[str] = Query(default=None, max_length=255),
    category: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_marketplace_items(
        store, search=search, category=category, page=page, page_size=page_size
    )


@router.get("/marketplace/items/{item_id}", response_model=MarketplaceItemResponse)
def get_marketplace_item(item_id: str, store: dict[str, Any] = Depends(get_store)):
    item = core.get_marketplace_item(store, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return item


@router.get("/favorites", response_model=FavoriteListResponse)
def get_favorites(
    entity_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_favorites(
        store,
        user_id=DEFAULT_USER_ID,
        entity_type=entity_type,
        page=page,
        page_size=page_size,
    )


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(body: FavoriteCreate, store: dict[str, Any] = Depends(get_store)):
    # Validate entity exists
    entity_exists = core.validate_entity_exists(store, body.entity_type, body.entity_id)
    if not entity_exists:
        raise HTTPException(
            status_code=404, detail=f"{body.entity_type.replace('_', ' ').title()} not found"
        )

    # Check for duplicate
    duplicate = core.check_duplicate_favorite(
        store, DEFAULT_USER_ID, body.entity_type, body.entity_id
    )
    if duplicate:
        raise HTTPException(status_code=422, detail="Favorite already exists")

    return core.add_favorite(store, DEFAULT_USER_ID, body)


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(favorite_id: str, store: dict[str, Any] = Depends(get_store)):
    deleted = core.remove_favorite(store, favorite_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None