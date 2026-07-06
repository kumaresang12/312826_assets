from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.services import core
from src.schemas import (
    UserResponse, ClientResponse, ProjectResponse, ProjectDetailResponse,
    StepResponse, TaskResponse, TaskDetailResponse, TaskSummaryResponse,
    TaskStatusUpdateRequest, TaskStatusCountResponse,
    WorklistResponse, WorklistFlatResponse, WorklistFilterOptionsResponse,
    DashboardStatsResponse,
    MarketplaceItemListResponse, MarketplaceItemResponse,
    FavoriteResponse, FavoriteCreateRequest,
    ChatResponse, ChatDetailResponse, ChatCreateRequest, ChatUpdateRequest
)

router = APIRouter()

# Mock user ID for development
CURRENT_USER_ID = "00000000-0000-0000-0000-000000000001"


# Users
@router.get("/users/me", response_model=UserResponse)
def get_current_user(store: dict[str, Any] = Depends(get_store)):
    user = core.get_current_user(store, CURRENT_USER_ID)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


# Clients
@router.get("/clients", response_model=List[ClientResponse])
def list_clients(
    search: Optional[str] = Query(default=None, max_length=255),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_clients(store, CURRENT_USER_ID, search=search)


@router.get("/clients/{client_id}", response_model=ClientResponse)
def get_client(client_id: str, store: dict[str, Any] = Depends(get_store)):
    client = core.get_client(store, client_id, CURRENT_USER_ID)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return client


# Projects
@router.get("/projects", response_model=List[ProjectResponse])
def list_projects(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_projects(store, CURRENT_USER_ID, search=search, client_id=client_id)


@router.get("/projects/{project_id}", response_model=ProjectDetailResponse)
def get_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    project = core.get_project(store, project_id, CURRENT_USER_ID)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


# Steps
@router.get("/steps", response_model=List[StepResponse])
def list_steps(
    search: Optional[str] = Query(default=None, max_length=255),
    project_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_steps(store, CURRENT_USER_ID, search=search, project_id=project_id)


# Tasks
@router.get("/tasks/{task_id}", response_model=TaskDetailResponse)
def get_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    task = core.get_task(store, task_id, CURRENT_USER_ID)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.patch("/tasks/{task_id}", response_model=TaskResponse)
def update_task_status(
    task_id: str,
    body: TaskStatusUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_task_status(store, task_id, CURRENT_USER_ID, body.status)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/tasks/{task_id}/complete", response_model=TaskResponse)
def mark_task_complete(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.mark_task_complete(store, task_id, CURRENT_USER_ID)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Worklist
@router.get("/worklist", response_model=WorklistResponse)
def get_worklist(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    step_id: List[str] = Query(default=[]),
    status: List[str] = Query(default=[]),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_worklist(
        store, CURRENT_USER_ID,
        search=search,
        client_ids=client_id or None,
        project_ids=project_id or None,
        step_ids=step_id or None,
        statuses=status or None,
        page=page,
        page_size=page_size
    )


@router.get("/worklist/flat", response_model=WorklistFlatResponse)
def get_worklist_flat(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    step_id: List[str] = Query(default=[]),
    status: List[str] = Query(default=[]),
    sort_by: str = Query(default="client"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_worklist_flat(
        store, CURRENT_USER_ID,
        search=search,
        client_ids=client_id or None,
        project_ids=project_id or None,
        step_ids=step_id or None,
        statuses=status or None,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.get("/worklist/filters", response_model=WorklistFilterOptionsResponse)
def get_worklist_filters(store: dict[str, Any] = Depends(get_store)):
    return core.get_worklist_filters(store, CURRENT_USER_ID)


# Dashboard
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store, CURRENT_USER_ID)


@router.get("/dashboard/recent-tasks", response_model=List[TaskSummaryResponse])
def get_recent_tasks(
    limit: int = Query(default=5, ge=1, le=20),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_recent_tasks(store, CURRENT_USER_ID, limit=limit)


@router.get("/dashboard/tasks-by-status", response_model=List[TaskStatusCountResponse])
def get_tasks_by_status(store: dict[str, Any] = Depends(get_store)):
    return core.get_tasks_by_status(store, CURRENT_USER_ID)


# Marketplace
@router.get("/marketplace/items", response_model=MarketplaceItemListResponse)
def list_marketplace_items(
    search: Optional[str] = Query(default=None, max_length=255),
    category: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_marketplace_items(
        store, CURRENT_USER_ID,
        search=search,
        category=category,
        page=page,
        page_size=page_size
    )


@router.get("/marketplace/items/{item_id}", response_model=MarketplaceItemResponse)
def get_marketplace_item(item_id: str, store: dict[str, Any] = Depends(get_store)):
    item = core.get_marketplace_item(store, item_id, CURRENT_USER_ID)
    if not item:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return item


# Favorites
@router.get("/favorites", response_model=List[FavoriteResponse])
def list_favorites(
    type: Optional[str] = Query(default=None, alias="type"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_favorites(store, CURRENT_USER_ID, entity_type=type)


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(body: FavoriteCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.add_favorite(store, CURRENT_USER_ID, body.entity_type, body.entity_id)
    if result is None:
        raise HTTPException(status_code=422, detail="Entity not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(favorite_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.remove_favorite(store, favorite_id, CURRENT_USER_ID)
    if not success:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


# Chats
@router.get("/chats", response_model=List[ChatResponse])
def list_chats(
    archived: bool = Query(default=False),
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_chats(store, CURRENT_USER_ID, archived=archived, limit=limit)


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(body: ChatCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_chat(store, CURRENT_USER_ID, body.title, body.project_id)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/chats/{chat_id}", response_model=ChatDetailResponse)
def get_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    chat = core.get_chat(store, chat_id, CURRENT_USER_ID)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


@router.patch("/chats/{chat_id}", response_model=ChatResponse)
def update_chat(
    chat_id: str,
    body: ChatUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_chat(store, chat_id, CURRENT_USER_ID, body.title, body.is_archived)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_chat(store, chat_id, CURRENT_USER_ID)
    if not success:
        raise HTTPException(status_code=404, detail="Chat not found")
    return None


@router.post("/chats/{chat_id}/archive", response_model=ChatResponse)
def archive_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.archive_chat(store, chat_id, CURRENT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result