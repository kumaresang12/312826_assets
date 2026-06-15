from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.services import core
from src.schemas import (
    ClientCreateRequest, ClientUpdateRequest, ClientResponse, ClientListResponse,
    ProjectCreateRequest, ProjectUpdateRequest, ProjectResponse, ProjectListResponse, ProjectDetailResponse,
    StepCreateRequest, StepUpdateRequest, StepResponse, StepListResponse,
    TaskCreateRequest, TaskUpdateRequest, TaskResponse, TaskListResponse, TaskStatusUpdateRequest,
    WorklistTaskResponse, WorklistTaskListResponse, GroupedWorklistResponse, WorklistFiltersResponse,
    DashboardSummaryResponse, RecentActivityResponse,
    MarketplaceItemResponse, MarketplaceItemDetailResponse, MarketplaceItemListResponse,
    FavoriteCreateRequest, FavoriteResponse, FavoriteListResponse,
    ChatCreateRequest, ChatUpdateRequest, ChatArchiveRequest, ChatResponse, ChatDetailResponse, ChatListResponse,
    ChatMessageCreateRequest, ChatMessageResponse,
    UserProfileResponse, UserProfileUpdateRequest,
    NotificationResponse, NotificationListResponse,
)

router = APIRouter()

DEFAULT_USER_ID = "00000000-0000-0000-0000-000000000001"


# Worklist endpoints
@router.get("/worklist/tasks", response_model=WorklistTaskListResponse)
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
    group_by: str = Query(default="flat"),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist_tasks(
        store, DEFAULT_USER_ID, search=search,
        client_ids=client_id or None, project_ids=project_id or None,
        task_types=task_type or None, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.get("/worklist/tasks/grouped", response_model=GroupedWorklistResponse)
def get_worklist_tasks_grouped(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    task_type: List[str] = Query(default=[]),
    clients_per_page: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist_tasks_grouped(
        store, DEFAULT_USER_ID, search=search,
        client_ids=client_id or None, project_ids=project_id or None,
        task_types=task_type or None, clients_per_page=clients_per_page
    )


@router.get("/worklist/tasks/{task_id}", response_model=WorklistTaskResponse)
def get_worklist_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_worklist_task(store, DEFAULT_USER_ID, task_id)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.patch("/worklist/tasks/{task_id}/status", response_model=WorklistTaskResponse)
def update_task_status(
    task_id: str,
    body: TaskStatusUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_worklist_task_status(store, DEFAULT_USER_ID, task_id, body.is_completed)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.get("/worklist/filters", response_model=WorklistFiltersResponse)
def get_worklist_filters(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist_filters(store, DEFAULT_USER_ID)


# Client endpoints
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
    body: ClientCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_client(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Client with this name already exists")
    return result


@router.get("/clients/{client_id}", response_model=ClientResponse)
def get_client(
    client_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_client(store, client_id)
    if not result:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.put("/clients/{client_id}", response_model=ClientResponse)
def update_client(
    client_id: str,
    body: ClientUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_client(store, client_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Client not found")
    if result == "duplicate":
        raise HTTPException(status_code=422, detail="Client with this name already exists")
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


# Project endpoints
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
        store, search=search, client_id=client_id, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(
    body: ProjectCreateRequest,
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
    result = core.get_project_detail(store, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: str,
    body: ProjectUpdateRequest,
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


# Step endpoints
@router.get("/projects/{project_id}/steps", response_model=StepListResponse)
def get_project_steps(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_project_steps(store, project_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.post("/projects/{project_id}/steps", response_model=StepResponse, status_code=201)
def create_project_step(
    project_id: str,
    body: StepCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_step(store, project_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.get("/steps/{step_id}", response_model=StepResponse)
def get_step(
    step_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_step(store, step_id)
    if not result:
        raise HTTPException(status_code=404, detail="Step not found")
    return result


@router.put("/steps/{step_id}", response_model=StepResponse)
def update_step(
    step_id: str,
    body: StepUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_step(store, step_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Step not found")
    return result


@router.delete("/steps/{step_id}", status_code=204)
def delete_step(
    step_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_step(store, step_id)
    if not result:
        raise HTTPException(status_code=404, detail="Step not found")
    return None


# Task endpoints
@router.get("/tasks", response_model=TaskListResponse)
def get_tasks(
    step_id: Optional[str] = Query(default=None),
    assignee_id: Optional[str] = Query(default=None),
    task_type: Optional[str] = Query(default=None),
    is_completed: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks(
        store, step_id=step_id, assignee_id=assignee_id,
        task_type=task_type, is_completed=is_completed,
        page=page, page_size=page_size
    )


@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(
    body: TaskCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_task(store, body)
    if result == "step_not_found":
        raise HTTPException(status_code=404, detail="Step not found")
    if result == "user_not_found":
        raise HTTPException(status_code=404, detail="Assignee not found")
    return result


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_task(store, task_id)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.put("/tasks/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: str,
    body: TaskUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_task(store, task_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_task(store, task_id)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return None


# Dashboard endpoints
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
    return core.get_recent_activity(store, DEFAULT_USER_ID, limit=limit)


# Marketplace endpoints
@router.get("/marketplace/items", response_model=MarketplaceItemListResponse)
def get_marketplace_items(
    search: Optional[str] = Query(default=None, max_length=255),
    category: Optional[str] = Query(default=None),
    is_featured: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="popularity"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_marketplace_items(
        store, search=search, category=category, is_featured=is_featured,
        sort_by=sort_by, page=page, page_size=page_size
    )


@router.get("/marketplace/items/{item_id}", response_model=MarketplaceItemDetailResponse)
def get_marketplace_item(
    item_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_marketplace_item(store, item_id)
    if not result:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return result


# Favorites endpoints
@router.get("/favorites", response_model=FavoriteListResponse)
def get_favorites(
    entity_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_favorites(store, DEFAULT_USER_ID, entity_type=entity_type, page=page, page_size=page_size)


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(
    body: FavoriteCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.add_favorite(store, DEFAULT_USER_ID, body)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Entity not found")
    if result == "duplicate":
        raise HTTPException(status_code=422, detail="Favorite already exists")
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(
    favorite_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.remove_favorite(store, DEFAULT_USER_ID, favorite_id)
    if not result:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


# Chat endpoints
@router.get("/chats", response_model=ChatListResponse)
def get_chats(
    search: Optional[str] = Query(default=None, max_length=255),
    is_archived: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_chats(store, DEFAULT_USER_ID, search=search, is_archived=is_archived, page=page, page_size=page_size)


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(
    body: ChatCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_chat(store, DEFAULT_USER_ID, body)


@router.get("/chats/{chat_id}", response_model=ChatDetailResponse)
def get_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_chat_detail(store, DEFAULT_USER_ID, chat_id)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.put("/chats/{chat_id}", response_model=ChatResponse)
def update_chat(
    chat_id: str,
    body: ChatUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_chat(store, DEFAULT_USER_ID, chat_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_chat(store, DEFAULT_USER_ID, chat_id)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return None


@router.post("/chats/{chat_id}/messages", response_model=ChatMessageResponse, status_code=201)
def send_chat_message(
    chat_id: str,
    body: ChatMessageCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.send_chat_message(store, DEFAULT_USER_ID, chat_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.patch("/chats/{chat_id}/archive", response_model=ChatResponse)
def archive_chat(
    chat_id: str,
    body: ChatArchiveRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.archive_chat(store, DEFAULT_USER_ID, chat_id, body.is_archived)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


# User endpoints
@router.get("/users/me", response_model=UserProfileResponse)
def get_current_user(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_current_user(store, DEFAULT_USER_ID)


@router.put("/users/me", response_model=UserProfileResponse)
def update_current_user(
    body: UserProfileUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.update_current_user(store, DEFAULT_USER_ID, body)


# Notification endpoints
@router.get("/notifications", response_model=NotificationListResponse)
def get_notifications(
    is_read: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_notifications(store, DEFAULT_USER_ID, is_read=is_read, page=page, page_size=page_size)


@router.patch("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(
    notification_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.mark_notification_read(store, DEFAULT_USER_ID, notification_id)
    if not result:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.patch("/notifications/read-all")
def mark_all_notifications_read(
    store: dict[str, Any] = Depends(get_store),
):
    return core.mark_all_notifications_read(store, DEFAULT_USER_ID)