from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.services import core
from src.schemas import (
    ClientCreate, ClientUpdate, ClientResponse, ClientsResponse,
    ProjectCreate, ProjectUpdate, ProjectResponse, ProjectDetailResponse, ProjectsResponse,
    WorklistTaskResponse, WorklistTasksResponse, UpdateTaskStatusRequest,
    WorklistGroupedResponse, WorklistFilterOptions,
    FavoriteResponse, FavoritesResponse,
    DashboardSummary, RecentTasksResponse,
    MarketplaceItemResponse, MarketplaceItemDetailResponse, MarketplaceItemsResponse,
    ChatCreate, ChatUpdate, ChatResponse, ChatDetailResponse, ChatsResponse,
    SendMessageRequest, ChatMessagePairResponse,
    UserResponse
)

router = APIRouter()

# Current user ID for demo purposes
CURRENT_USER_ID = "user-001"


# Worklist endpoints
@router.get("/worklist/tasks", response_model=WorklistTasksResponse)
def get_worklist_tasks(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    task_type: List[str] = Query(default=[]),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="assigned_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    view: str = Query(default="flat"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_worklist_tasks(
        store,
        user_id=CURRENT_USER_ID,
        search=search,
        client_ids=client_id or None,
        project_ids=project_id or None,
        task_types=task_type or None,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.get("/worklist/tasks/grouped", response_model=WorklistGroupedResponse)
def get_worklist_tasks_grouped(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    task_type: List[str] = Query(default=[]),
    clients_per_page: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_worklist_tasks_grouped(
        store,
        user_id=CURRENT_USER_ID,
        search=search,
        client_ids=client_id or None,
        project_ids=project_id or None,
        task_types=task_type or None,
        clients_per_page=clients_per_page
    )


@router.get("/worklist/tasks/{task_id}", response_model=WorklistTaskResponse)
def get_worklist_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    task = core.get_worklist_task(store, task_id, CURRENT_USER_ID)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.patch("/worklist/tasks/{task_id}", response_model=WorklistTaskResponse)
def update_worklist_task_status(
    task_id: str,
    body: UpdateTaskStatusRequest,
    store: dict[str, Any] = Depends(get_store)
):
    task = core.update_worklist_task_status(store, task_id, CURRENT_USER_ID, body.status)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.get("/worklist/filters", response_model=WorklistFilterOptions)
def get_worklist_filter_options(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_worklist_filter_options(store, CURRENT_USER_ID)


# Client endpoints
@router.get("/clients", response_model=ClientsResponse)
def get_clients(
    search: Optional[str] = Query(default=None, max_length=255),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_clients(store, search=search, page=page, page_size=page_size)


@router.post("/clients", response_model=ClientResponse, status_code=201)
def create_client(
    body: ClientCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_client(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Client name already exists")
    return result


@router.get("/clients/{client_id}", response_model=ClientResponse)
def get_client(
    client_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    client = core.get_client(store, client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return client


@router.put("/clients/{client_id}", response_model=ClientResponse)
def update_client(
    client_id: str,
    body: ClientUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_client(store, client_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Client not found")
    if result == "duplicate":
        raise HTTPException(status_code=422, detail="Client name already exists")
    return result


@router.delete("/clients/{client_id}", status_code=204)
def delete_client(
    client_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_client(store, client_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Client not found")
    if result == "has_projects":
        raise HTTPException(status_code=422, detail="Cannot delete client with existing projects")
    return None


# Project endpoints
@router.get("/projects", response_model=ProjectsResponse)
def get_projects(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_projects(
        store,
        user_id=CURRENT_USER_ID,
        search=search,
        client_id=client_id,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(
    body: ProjectCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_project(store, body, CURRENT_USER_ID)
    if result is None:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.get("/projects/{project_id}", response_model=ProjectDetailResponse)
def get_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    project = core.get_project(store, project_id, CURRENT_USER_ID)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: str,
    body: ProjectUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_project(store, project_id, body, CURRENT_USER_ID)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_project(store, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return None


# Favorites endpoints
@router.post("/projects/{project_id}/favorite", response_model=FavoriteResponse)
def add_project_to_favorites(
    project_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.add_favorite(store, CURRENT_USER_ID, project_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Project not found")
    if result == "already_favorited":
        raise HTTPException(status_code=422, detail="Project already in favorites")
    return result


@router.delete("/projects/{project_id}/favorite", status_code=204)
def remove_project_from_favorites(
    project_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.remove_favorite(store, CURRENT_USER_ID, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


@router.get("/favorites", response_model=FavoritesResponse)
def get_favorites(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_favorites(store, CURRENT_USER_ID, page=page, page_size=page_size)


# Dashboard endpoints
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_summary(store, CURRENT_USER_ID)


@router.get("/dashboard/recent-tasks", response_model=RecentTasksResponse)
def get_recent_tasks(
    limit: int = Query(default=5, ge=1, le=10),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_recent_tasks(store, CURRENT_USER_ID, limit=limit)


# Marketplace endpoints
@router.get("/marketplace/items", response_model=MarketplaceItemsResponse)
def get_marketplace_items(
    search: Optional[str] = Query(default=None, max_length=255),
    category: Optional[str] = Query(default=None),
    sort_by: str = Query(default="popularity"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_marketplace_items(
        store,
        search=search,
        category=category,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.get("/marketplace/items/{item_id}", response_model=MarketplaceItemDetailResponse)
def get_marketplace_item(
    item_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    item = core.get_marketplace_item(store, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return item


# Chat endpoints
@router.get("/chats", response_model=ChatsResponse)
def get_chats(
    project_id: Optional[str] = Query(default=None),
    archived: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_chats(
        store,
        user_id=CURRENT_USER_ID,
        project_id=project_id,
        archived=archived,
        page=page,
        page_size=page_size
    )


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(
    body: ChatCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_chat(store, CURRENT_USER_ID, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.get("/chats/{chat_id}", response_model=ChatDetailResponse)
def get_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    chat = core.get_chat(store, chat_id, CURRENT_USER_ID)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


@router.patch("/chats/{chat_id}", response_model=ChatResponse)
def update_chat(
    chat_id: str,
    body: ChatUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_chat(store, chat_id, CURRENT_USER_ID, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_chat(store, chat_id, CURRENT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return None


@router.post("/chats/{chat_id}/messages", response_model=ChatMessagePairResponse, status_code=201)
def send_chat_message(
    chat_id: str,
    body: SendMessageRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.send_message(store, chat_id, CURRENT_USER_ID, body.content)
    if result is None:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


# User endpoints
@router.get("/users/me", response_model=UserResponse)
def get_current_user(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_current_user(store, CURRENT_USER_ID)