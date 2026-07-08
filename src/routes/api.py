from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from src.database import get_store
from src.services import core
from src.schemas import (
    ClientCreateRequest, ClientUpdateRequest, ClientResponse, ClientListResponse,
    ProjectCreateRequest, ProjectUpdateRequest, ProjectResponse, ProjectListResponse, ProjectDetailResponse,
    StepCreateRequest, StepUpdateRequest, StepResponse, StepListResponse,
    TaskCreateRequest, TaskStatusUpdateRequest, TaskResponse, TaskListResponse, TaskExportItem,
    UserResponse, UserListResponse,
    WorklistResponse, WorklistFilterOptions,
    DashboardStatsResponse, RecentActivityResponse,
    MarketplaceItemResponse, MarketplaceListResponse,
)

router = APIRouter()


# Health check
@router.get("/health")
def health_check():
    return {"status": "healthy"}


# Worklist endpoints
@router.get("/worklist", response_model=WorklistResponse)
def get_worklist(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    step_id: Optional[str] = Query(default=None),
    task_name: Optional[str] = Query(default=None, max_length=255),
    status: List[str] = Query(default=[]),
    view: str = Query(default="hierarchy"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist(
        store,
        search=search,
        client_id=client_id,
        project_id=project_id,
        step_id=step_id,
        task_name=task_name,
        status=status or None,
        view=view,
        page=page,
        page_size=page_size,
    )


@router.get("/worklist/filters", response_model=WorklistFilterOptions)
def get_worklist_filters(store: dict[str, Any] = Depends(get_store)):
    return core.get_worklist_filters(store)


@router.get("/worklist/export")
def export_worklist(
    client_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    format: str = Query(default="csv"),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.export_worklist(
        store,
        client_id=client_id,
        project_id=project_id,
        status=status,
        export_format=format,
    )
    if format == "csv":
        return Response(content=result, media_type="text/csv")
    return result


# Task endpoints
@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    task = core.get_task(store, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.patch("/tasks/{task_id}", response_model=TaskResponse)
def update_task_status(
    task_id: str,
    body: TaskStatusUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    task = core.update_task_status(store, task_id, body)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.get("/tasks", response_model=TaskListResponse)
def get_tasks(
    step_id: Optional[str] = Query(default=None),
    assigned_user_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks(
        store,
        step_id=step_id,
        assigned_user_id=assigned_user_id,
        status=status,
        page=page,
        page_size=page_size,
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


# Client endpoints
@router.get("/clients", response_model=ClientListResponse)
def get_clients(
    search: Optional[str] = Query(default=None, max_length=255),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_clients(store, search=search, page=page, page_size=page_size)


@router.post("/clients", response_model=ClientResponse, status_code=201)
def create_client(body: ClientCreateRequest, store: dict[str, Any] = Depends(get_store)):
    existing = [c for c in store["clients"].values() if c["name"].lower() == body.name.lower()]
    if existing:
        raise HTTPException(status_code=422, detail="Client name already exists")
    return core.create_client(store, body)


@router.get("/clients/{client_id}", response_model=ClientResponse)
def get_client(client_id: str, store: dict[str, Any] = Depends(get_store)):
    client = core.get_client(store, client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return client


@router.put("/clients/{client_id}", response_model=ClientResponse)
def update_client(
    client_id: str,
    body: ClientUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    if body.name:
        existing = [c for c in store["clients"].values() 
                   if c["name"].lower() == body.name.lower() and c["id"] != client_id]
        if existing:
            raise HTTPException(status_code=422, detail="Client name already exists")
    client = core.update_client(store, client_id, body)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return client


@router.delete("/clients/{client_id}", status_code=204)
def delete_client(client_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_client(store, client_id):
        raise HTTPException(status_code=404, detail="Client not found")
    return Response(status_code=204)


# Project endpoints
@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    is_favorite: Optional[bool] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(
        store,
        search=search,
        client_id=client_id,
        is_favorite=is_favorite,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(body: ProjectCreateRequest, store: dict[str, Any] = Depends(get_store)):
    client = core.get_client(store, body.client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return core.create_project(store, body)


@router.get("/projects/{project_id}", response_model=ProjectDetailResponse)
def get_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    project = core.get_project_detail(store, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: str,
    body: ProjectUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    project = core.update_project(store, project_id, body)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_project(store, project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    return Response(status_code=204)


@router.post("/projects/{project_id}/favorite", response_model=ProjectResponse)
def toggle_project_favorite(project_id: str, store: dict[str, Any] = Depends(get_store)):
    project = core.toggle_project_favorite(store, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


# Step endpoints
@router.get("/steps", response_model=StepListResponse)
def get_steps(
    project_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_steps(store, project_id=project_id, page=page, page_size=page_size)


@router.post("/steps", response_model=StepResponse, status_code=201)
def create_step(body: StepCreateRequest, store: dict[str, Any] = Depends(get_store)):
    project = store["projects"].get(body.project_id)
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
def update_step(
    step_id: str,
    body: StepUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    step = core.update_step(store, step_id, body)
    if not step:
        raise HTTPException(status_code=404, detail="Step not found")
    return step


@router.delete("/steps/{step_id}", status_code=204)
def delete_step(step_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_step(store, step_id):
        raise HTTPException(status_code=404, detail="Step not found")
    return Response(status_code=204)


# User endpoints
@router.get("/users", response_model=UserListResponse)
def get_users(
    search: Optional[str] = Query(default=None, max_length=255),
    role: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_users(store, search=search, role=role, page=page, page_size=page_size)


@router.get("/users/me", response_model=UserResponse)
def get_current_user(store: dict[str, Any] = Depends(get_store)):
    return core.get_current_user(store)


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    user = core.get_user(store, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/recent-activity", response_model=RecentActivityResponse)
def get_recent_activity(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_recent_activity(store, limit=limit)


# Favorites endpoint
@router.get("/favorites", response_model=ProjectListResponse)
def get_favorites(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_favorites(store, page=page, page_size=page_size)


# Marketplace endpoints
@router.get("/marketplace", response_model=MarketplaceListResponse)
def get_marketplace_items(
    search: Optional[str] = Query(default=None, max_length=255),
    category: Optional[str] = Query(default=None),
    sort_by: str = Query(default="popularity"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=100),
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


@router.get("/marketplace/{item_id}", response_model=MarketplaceItemResponse)
def get_marketplace_item(item_id: str, store: dict[str, Any] = Depends(get_store)):
    item = core.get_marketplace_item(store, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return item