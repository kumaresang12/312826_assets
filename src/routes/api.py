from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.services import core
from src.schemas import (
    ClientCreate, ClientUpdate, ClientResponse, ClientListResponse,
    ProjectCreate, ProjectUpdate, ProjectResponse, ProjectDetailResponse, ProjectListResponse,
    WorklistTaskResponse, WorklistTaskStatusUpdate, WorklistTaskListResponse,
    WorklistGroupedResponse, WorklistFilterOptions,
    DashboardStats, RecentTasksResponse,
    MarketplaceItemResponse, MarketplaceItemListResponse,
    FavoriteCreate, FavoriteResponse, FavoriteListResponse,
    ChatCreate, ChatUpdate, ChatResponse, ChatDetailResponse, ChatListResponse, RecentChatsResponse,
    UserResponse,
)

router = APIRouter()

# Current user ID (simulated - in real app would come from auth)
CURRENT_USER_ID = "user-001"


# ============ WORKLIST TASKS ============

@router.get("/worklist/tasks", response_model=WorklistTaskListResponse)
def get_worklist_tasks(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    task_type: List[str] = Query(default=[]),
    sort_by: str = Query(default="assigned_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    view: str = Query(default="flat"),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist_tasks(
        store,
        user_id=CURRENT_USER_ID,
        search=search,
        client_ids=client_id or None,
        project_ids=project_id or None,
        task_types=task_type or None,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/worklist/tasks/grouped", response_model=WorklistGroupedResponse)
def get_worklist_tasks_grouped(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    task_type: List[str] = Query(default=[]),
    clients_page: int = Query(default=1, ge=1),
    clients_per_page: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist_tasks_grouped(
        store,
        user_id=CURRENT_USER_ID,
        search=search,
        client_ids=client_id or None,
        project_ids=project_id or None,
        task_types=task_type or None,
        clients_page=clients_page,
        clients_per_page=clients_per_page,
    )


@router.get("/worklist/tasks/{task_id}", response_model=WorklistTaskResponse)
def get_worklist_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    task = core.get_worklist_task(store, task_id, CURRENT_USER_ID)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.patch("/worklist/tasks/{task_id}", response_model=WorklistTaskResponse)
def update_worklist_task_status(
    task_id: str,
    body: WorklistTaskStatusUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    task = core.update_worklist_task_status(store, task_id, CURRENT_USER_ID, body.status)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.get("/worklist/filters", response_model=WorklistFilterOptions)
def get_worklist_filter_options(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist_filter_options(store, CURRENT_USER_ID)


# ============ CLIENTS ============

@router.get("/clients", response_model=ClientListResponse)
def get_clients(
    search: Optional[str] = Query(default=None, max_length=255),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_clients(store, search=search, page=page, page_size=page_size)


@router.post("/clients", response_model=ClientResponse, status_code=201)
def create_client(
    body: ClientCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_client(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Client name must be unique")
    return result


@router.get("/clients/{client_id}", response_model=ClientResponse)
def get_client(
    client_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    client = core.get_client(store, client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return client


@router.put("/clients/{client_id}", response_model=ClientResponse)
def update_client(
    client_id: str,
    body: ClientUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_client(store, client_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Client not found")
    if result == "duplicate":
        raise HTTPException(status_code=422, detail="Client name must be unique")
    return result


@router.delete("/clients/{client_id}", status_code=204)
def delete_client(
    client_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_client(store, client_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Client not found")
    if result == "has_projects":
        raise HTTPException(status_code=422, detail="Cannot delete client with associated projects")
    return None


# ============ PROJECTS ============

@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(
        store,
        search=search,
        client_id=client_id,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(
    body: ProjectCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_project(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.get("/projects/{project_id}", response_model=ProjectDetailResponse)
def get_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    project = core.get_project(store, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: str,
    body: ProjectUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_project(store, project_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_project(store, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return None


# ============ DASHBOARD ============

@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store, CURRENT_USER_ID)


@router.get("/dashboard/recent-tasks", response_model=RecentTasksResponse)
def get_dashboard_recent_tasks(
    limit: int = Query(default=5, ge=1, le=10),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_recent_tasks(store, CURRENT_USER_ID, limit)


# ============ MARKETPLACE ============

@router.get("/marketplace/items", response_model=MarketplaceItemListResponse)
def get_marketplace_items(
    search: Optional[str] = Query(default=None, max_length=255),
    category: Optional[str] = Query(default=None),
    sort_by: str = Query(default="popularity"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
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


@router.get("/marketplace/items/{item_id}", response_model=MarketplaceItemResponse)
def get_marketplace_item(
    item_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    item = core.get_marketplace_item(store, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return item


# ============ FAVORITES ============

@router.get("/favorites", response_model=FavoriteListResponse)
def get_favorites(
    item_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_favorites(store, CURRENT_USER_ID, item_type=item_type, page=page, page_size=page_size)


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(
    body: FavoriteCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.add_favorite(store, CURRENT_USER_ID, body)
    if result == "item_not_found":
        raise HTTPException(status_code=422, detail="Referenced item not found")
    if result == "duplicate":
        raise HTTPException(status_code=422, detail="Item already in favorites")
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(
    favorite_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.remove_favorite(store, favorite_id, CURRENT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


# ============ CHATS ============

@router.get("/chats", response_model=ChatListResponse)
def get_chats(
    search: Optional[str] = Query(default=None, max_length=255),
    project_id: Optional[str] = Query(default=None),
    is_archived: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_chats(
        store,
        user_id=CURRENT_USER_ID,
        search=search,
        project_id=project_id,
        is_archived=is_archived,
        page=page,
        page_size=page_size,
    )


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(
    body: ChatCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_chat(store, CURRENT_USER_ID, body)
    if result == "project_not_found":
        raise HTTPException(status_code=422, detail="Referenced project not found")
    return result


@router.get("/chats/recent", response_model=RecentChatsResponse)
def get_recent_chats(
    limit: int = Query(default=5, ge=1, le=10),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_recent_chats(store, CURRENT_USER_ID, limit)


@router.get("/chats/{chat_id}", response_model=ChatDetailResponse)
def get_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    chat = core.get_chat(store, chat_id, CURRENT_USER_ID)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


@router.patch("/chats/{chat_id}", response_model=ChatResponse)
def update_chat(
    chat_id: str,
    body: ChatUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_chat(store, chat_id, CURRENT_USER_ID, body)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_chat(store, chat_id, CURRENT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return None


# ============ USERS ============

@router.get("/users/me", response_model=UserResponse)
def get_current_user(
    store: dict[str, Any] = Depends(get_store),
):
    user = core.get_current_user(store, CURRENT_USER_ID)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user