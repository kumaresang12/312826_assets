from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import Response

from src.database import get_store
from src.services import core
from src.schemas import (
    ClientCreateRequest, ClientUpdateRequest, ClientResponse, ClientDetailResponse, ClientListResponse,
    ProjectCreateRequest, ProjectUpdateRequest, ProjectResponse, ProjectDetailResponse, ProjectListResponse,
    TaskStatusUpdateRequest, TaskResponse, TaskDetailResponse,
    WorklistResponse,
    UserResponse, UserListResponse,
    ChatCreateRequest, ChatResponse, ChatDetailResponse, ChatListResponse,
    ChatMessageCreateRequest, ChatMessageResponse,
    DashboardStatsResponse, ActivityListResponse,
    MarketplaceItemResponse, MarketplaceItemDetailResponse, MarketplaceItemListResponse,
    MarketplaceInstallRequest, MarketplaceInstallResponse,
    FavoriteCreateRequest, FavoriteResponse, FavoriteListResponse,
    ArchiveListResponse, ArchiveRestoreResponse,
)

router = APIRouter()

# Default user ID for demo purposes
DEFAULT_USER_ID = "00000000-0000-0000-0000-000000000001"


# Health endpoint
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# Worklist endpoints
@router.get("/worklist", response_model=WorklistResponse)
def get_worklist(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    status: List[str] = Query(default=[]),
    view: str = Query(default="hierarchical"),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist(
        store,
        user_id=DEFAULT_USER_ID,
        search=search,
        client_ids=client_id or None,
        project_ids=project_id or None,
        statuses=status or None,
        view=view,
        page=page,
        page_size=page_size,
    )


@router.get("/worklist/export")
def export_worklist(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    status: List[str] = Query(default=[]),
    store: dict[str, Any] = Depends(get_store),
):
    csv_content = core.export_worklist(
        store,
        user_id=DEFAULT_USER_ID,
        search=search,
        client_ids=client_id or None,
        project_ids=project_id or None,
        statuses=status or None,
    )
    return Response(
        content=csv_content,
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=worklist.csv"}
    )


# Task endpoints
@router.get("/tasks/{task_id}", response_model=TaskDetailResponse)
def get_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_task(store, task_id, DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.patch("/tasks/{task_id}/status", response_model=TaskResponse)
def update_task_status(
    task_id: str,
    body: TaskStatusUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_task_status(store, task_id, DEFAULT_USER_ID, body.status)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


# Client endpoints
@router.get("/clients", response_model=ClientListResponse)
def get_clients(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    search: Optional[str] = Query(default=None, max_length=255),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_clients(store, search=search, page=page, page_size=page_size)


@router.post("/clients", response_model=ClientResponse, status_code=201)
def create_client(body: ClientCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_client(store, body)


@router.get("/clients/{client_id}", response_model=ClientDetailResponse)
def get_client(client_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_client(store, client_id)
    if not result:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.put("/clients/{client_id}", response_model=ClientResponse)
def update_client(client_id: str, body: ClientUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_client(store, client_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.delete("/clients/{client_id}", status_code=204)
def delete_client(client_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_client(store, client_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Client not found")
    if result == "has_projects":
        raise HTTPException(status_code=422, detail="Cannot delete client with associated projects")
    return None


# Project endpoints
@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(
        store,
        search=search,
        client_ids=client_id or None,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(body: ProjectCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_project(store, body)
    if result == "client_not_found":
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.get("/projects/{project_id}", response_model=ProjectDetailResponse)
def get_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_project(store, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(project_id: str, body: ProjectUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_project(store, project_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_project(store, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return None


@router.patch("/projects/{project_id}/archive", response_model=ProjectResponse)
def archive_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.archive_project(store, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


# User endpoints
@router.get("/users/me", response_model=UserResponse)
def get_current_user(store: dict[str, Any] = Depends(get_store)):
    result = core.get_current_user(store, DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.get("/users", response_model=UserListResponse)
def get_users(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    search: Optional[str] = Query(default=None, max_length=255),
    role: Optional[str] = Query(default=None, max_length=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_users(store, search=search, role=role, page=page, page_size=page_size)


# Chat endpoints
@router.get("/chats", response_model=ChatListResponse)
def get_chats(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    project_id: Optional[str] = Query(default=None),
    archived: bool = Query(default=False),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_chats(
        store,
        user_id=DEFAULT_USER_ID,
        project_id=project_id,
        archived=archived,
        page=page,
        page_size=page_size,
    )


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(body: ChatCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_chat(store, DEFAULT_USER_ID, body)
    if result == "project_not_found":
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.get("/chats/{chat_id}", response_model=ChatDetailResponse)
def get_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_chat(store, chat_id, DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_chat(store, chat_id, DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return None


@router.patch("/chats/{chat_id}/archive", response_model=ChatResponse)
def archive_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.archive_chat(store, chat_id, DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.post("/chats/{chat_id}/messages", response_model=ChatMessageResponse, status_code=201)
def send_chat_message(
    chat_id: str,
    body: ChatMessageCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.send_chat_message(store, chat_id, DEFAULT_USER_ID, body.content)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store, DEFAULT_USER_ID)


@router.get("/dashboard/activity", response_model=ActivityListResponse)
def get_dashboard_activity(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_activity(store, DEFAULT_USER_ID, limit)


# Marketplace endpoints
@router.get("/marketplace/items", response_model=MarketplaceItemListResponse)
def get_marketplace_items(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    search: Optional[str] = Query(default=None, max_length=255),
    category: Optional[str] = Query(default=None),
    sort_by: str = Query(default="popularity"),
    order: str = Query(default="desc"),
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
def get_marketplace_item(item_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_marketplace_item(store, item_id)
    if not result:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return result


@router.post("/marketplace/items/{item_id}/install", response_model=MarketplaceInstallResponse, status_code=201)
def install_marketplace_item(
    item_id: str,
    body: MarketplaceInstallRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.install_marketplace_item(store, item_id, body.project_id, DEFAULT_USER_ID)
    if result == "item_not_found":
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    if result == "project_not_found":
        raise HTTPException(status_code=404, detail="Project not found")
    if result == "already_installed":
        raise HTTPException(status_code=422, detail="Item already installed in this project")
    return result


# Favorites endpoints
@router.get("/favorites", response_model=FavoriteListResponse)
def get_favorites(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    type: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_favorites(store, DEFAULT_USER_ID, entity_type=type, page=page, page_size=page_size)


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(body: FavoriteCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.add_favorite(store, DEFAULT_USER_ID, body.entity_type, body.entity_id)
    if result == "entity_not_found":
        raise HTTPException(status_code=404, detail="Entity not found")
    if result == "already_favorited":
        raise HTTPException(status_code=422, detail="Item already in favorites")
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(favorite_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.remove_favorite(store, favorite_id, DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


# Archives endpoints
@router.get("/archives", response_model=ArchiveListResponse)
def get_archives(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    type: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=255),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_archives(store, DEFAULT_USER_ID, archive_type=type, search=search, page=page, page_size=page_size)


@router.patch("/archives/{archive_id}/restore", response_model=ArchiveRestoreResponse)
def restore_archive(archive_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.restore_archive(store, archive_id, DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Archived item not found")
    return result