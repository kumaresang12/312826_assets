from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.services import core
from src.schemas import (
    ClientCreateRequest, ClientUpdateRequest, ClientResponse, ClientListResponse,
    ProjectCreateRequest, ProjectUpdateRequest, ProjectResponse, ProjectDetailResponse,
    ProjectListResponse, ProjectFavoriteRequest, RecentProjectsResponse,
    StepCreateRequest, StepUpdateRequest, StepResponse, StepListResponse,
    TaskCreateRequest, TaskUpdateRequest, TaskResponse, TaskDetailResponse,
    TaskListResponse, TaskStatusUpdateRequest,
    WorklistResponse, WorklistSummaryResponse,
    DashboardStatsResponse, TasksByStatusResponse, TasksByClientResponse,
    MarketplaceItemResponse, MarketplaceItemListResponse,
    ChatCreateRequest, ChatResponse, ChatDetailResponse, ChatListResponse, RecentChatsResponse,
    FilterOptionsResponse, UserResponse,
    ProjectTypeEnum, TaskStatusEnum, MarketplaceCategoryEnum
)

router = APIRouter()


# Health Check
@router.get("/health")
def health_check():
    return {"status": "healthy"}


# User Endpoints
@router.get("/users/me", response_model=UserResponse)
def get_current_user(store: dict[str, Any] = Depends(get_store)):
    user = core.get_current_user(store)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    user = core.get_user(store, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


# Client Endpoints
@router.get("/clients", response_model=ClientListResponse)
def get_clients(
    search: Optional[str] = Query(default=None, max_length=255),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_clients(store, search=search, page=page, page_size=page_size)


@router.post("/clients", response_model=ClientResponse, status_code=201)
def create_client(body: ClientCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_client(store, body)


@router.get("/clients/{client_id}", response_model=ClientResponse)
def get_client(client_id: str, store: dict[str, Any] = Depends(get_store)):
    client = core.get_client(store, client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return client


@router.put("/clients/{client_id}", response_model=ClientResponse)
def update_client(client_id: str, body: ClientUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    client = core.update_client(store, client_id, body)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return client


@router.delete("/clients/{client_id}", status_code=204)
def delete_client(client_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_client(store, client_id):
        raise HTTPException(status_code=404, detail="Client not found")
    return None


# Project Endpoints
@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    project_type: Optional[ProjectTypeEnum] = Query(default=None),
    is_favorite: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_projects(
        store, search=search, client_id=client_id, project_type=project_type,
        is_favorite=is_favorite, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(body: ProjectCreateRequest, store: dict[str, Any] = Depends(get_store)):
    client = core.get_client(store, body.client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return core.create_project(store, body)


@router.get("/projects/recent", response_model=RecentProjectsResponse)
def get_recent_projects(
    limit: int = Query(default=5, ge=1, le=10),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_recent_projects(store, limit=limit)


@router.get("/projects/{project_id}", response_model=ProjectDetailResponse)
def get_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    project = core.get_project_detail(store, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(project_id: str, body: ProjectUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    project = core.update_project(store, project_id, body)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_project(store, project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    return None


@router.patch("/projects/{project_id}/favorite", response_model=ProjectResponse)
def toggle_project_favorite(
    project_id: str,
    body: ProjectFavoriteRequest,
    store: dict[str, Any] = Depends(get_store)
):
    project = core.toggle_project_favorite(store, project_id, body.is_favorite)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


# Step Endpoints
@router.get("/steps", response_model=StepListResponse)
def get_steps(
    project_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=255),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_steps(store, project_id=project_id, search=search, page=page, page_size=page_size)


@router.post("/steps", response_model=StepResponse, status_code=201)
def create_step(body: StepCreateRequest, store: dict[str, Any] = Depends(get_store)):
    project = core.get_project(store, body.project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return core.create_step(store, body)


@router.get("/steps/{step_id}", response_model=StepResponse)
def get_step(step_id: str, store: dict[str, Any] = Depends(get_store)):
    step = core.get_step(store, step_id)
    if not step:
        raise HTTPException(status_code=404, detail="Step not found")
    return step


@router.put("/steps/{step_id}", response_model=StepResponse)
def update_step(step_id: str, body: StepUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    step = core.update_step(store, step_id, body)
    if not step:
        raise HTTPException(status_code=404, detail="Step not found")
    return step


@router.delete("/steps/{step_id}", status_code=204)
def delete_step(step_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_step(store, step_id):
        raise HTTPException(status_code=404, detail="Step not found")
    return None


# Task Endpoints
@router.get("/tasks", response_model=TaskListResponse)
def get_tasks(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    status: List[TaskStatusEnum] = Query(default=[]),
    assigned_user_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_tasks(
        store, search=search,
        client_id=client_id or None,
        project_id=project_id or None,
        status=status or None,
        assigned_user_id=assigned_user_id,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(body: TaskCreateRequest, store: dict[str, Any] = Depends(get_store)):
    step = core.get_step(store, body.step_id)
    if not step:
        raise HTTPException(status_code=404, detail="Step not found")
    if body.assigned_user_id:
        user = core.get_user(store, body.assigned_user_id)
        if not user:
            raise HTTPException(status_code=404, detail="Assigned user not found")
    return core.create_task(store, body)


@router.get("/tasks/{task_id}", response_model=TaskDetailResponse)
def get_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    task = core.get_task_detail(store, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.put("/tasks/{task_id}", response_model=TaskResponse)
def update_task(task_id: str, body: TaskUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    if body.assigned_user_id:
        user = core.get_user(store, body.assigned_user_id)
        if not user:
            raise HTTPException(status_code=404, detail="Assigned user not found")
    task = core.update_task(store, task_id, body)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_task(store, task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    return None


@router.patch("/tasks/{task_id}/status", response_model=TaskResponse)
def update_task_status(
    task_id: str,
    body: TaskStatusUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    task = core.update_task_status(store, task_id, body.status)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


# Worklist Endpoints
@router.get("/worklist", response_model=WorklistResponse)
def get_worklist(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    status: List[TaskStatusEnum] = Query(default=[]),
    clients_per_page: int = Query(default=10, ge=1, le=50),
    page: int = Query(default=1, ge=1),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_worklist(
        store, search=search,
        client_id=client_id or None,
        project_id=project_id or None,
        status=status or None,
        clients_per_page=clients_per_page, page=page
    )


@router.get("/worklist/summary", response_model=WorklistSummaryResponse)
def get_worklist_summary(store: dict[str, Any] = Depends(get_store)):
    return core.get_worklist_summary(store)


# Dashboard Endpoints
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/tasks-by-status", response_model=TasksByStatusResponse)
def get_tasks_by_status(store: dict[str, Any] = Depends(get_store)):
    return core.get_tasks_by_status(store)


@router.get("/dashboard/tasks-by-client", response_model=TasksByClientResponse)
def get_tasks_by_client(store: dict[str, Any] = Depends(get_store)):
    return core.get_tasks_by_client(store)


# Marketplace Endpoints
@router.get("/marketplace/items", response_model=MarketplaceItemListResponse)
def get_marketplace_items(
    search: Optional[str] = Query(default=None, max_length=255),
    category: Optional[MarketplaceCategoryEnum] = Query(default=None),
    sort_by: str = Query(default="popularity"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_marketplace_items(
        store, search=search, category=category,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.get("/marketplace/items/{item_id}", response_model=MarketplaceItemResponse)
def get_marketplace_item(item_id: str, store: dict[str, Any] = Depends(get_store)):
    item = core.get_marketplace_item(store, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return item


# Chat Endpoints
@router.get("/chats", response_model=ChatListResponse)
def get_chats(
    project_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_chats(store, project_id=project_id, page=page, page_size=page_size)


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(body: ChatCreateRequest, store: dict[str, Any] = Depends(get_store)):
    if body.project_id:
        project = core.get_project(store, body.project_id)
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")
    return core.create_chat(store, body)


@router.get("/chats/recent", response_model=RecentChatsResponse)
def get_recent_chats(
    limit: int = Query(default=5, ge=1, le=10),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_recent_chats(store, limit=limit)


@router.get("/chats/archived", response_model=ChatListResponse)
def get_archived_chats(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_archived_chats(store, page=page, page_size=page_size)


@router.get("/chats/{chat_id}", response_model=ChatDetailResponse)
def get_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    chat = core.get_chat_detail(store, chat_id)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_chat(store, chat_id):
        raise HTTPException(status_code=404, detail="Chat not found")
    return None


@router.patch("/chats/{chat_id}/archive", response_model=ChatResponse)
def archive_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    chat = core.archive_chat(store, chat_id)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


# Filter Options
@router.get("/filter-options", response_model=FilterOptionsResponse)
def get_filter_options(store: dict[str, Any] = Depends(get_store)):
    return core.get_filter_options(store)