from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from fastapi.responses import PlainTextResponse

from src.database import get_store
from src.schemas import (
    ClientCreate,
    ClientUpdate,
    ClientResponse,
    ClientListResponse,
    ProjectCreate,
    ProjectUpdate,
    ProjectResponse,
    ProjectDetailResponse,
    ProjectListResponse,
    StepCreate,
    StepUpdate,
    StepResponse,
    StepListResponse,
    TaskCreate,
    TaskUpdate,
    TaskResponse,
    TaskListResponse,
    AssignmentHistoryListResponse,
    MarketplaceItemResponse,
    MarketplaceListResponse,
    FavoriteCreate,
    FavoriteResponse,
    FavoriteListResponse,
    ChatCreate,
    ChatUpdate,
    ChatResponse,
    ChatDetailResponse,
    ChatListResponse,
    MessageCreate,
    MessageResponse,
    DashboardStats,
    UserResponse,
    UserListResponse,
)
from src.services import core

router = APIRouter()


# Health check
@router.get("/health")
def health_check(store: dict[str, Any] = Depends(get_store)):
    return {"status": "healthy"}


# Tasks
@router.get("/tasks", response_model=TaskListResponse)
def get_tasks(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    task_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10),
    view: str = Query(default="flat"),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks(
        store,
        search=search,
        client_id=client_id,
        project_id=project_id,
        task_type=task_type,
        status=status,
        priority=priority,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
        view=view,
    )


@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(body: TaskCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_task(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Invalid project_id or step_id")
    return result


@router.get("/tasks/export")
def export_tasks(
    format: str = Query(default="csv"),
    store: dict[str, Any] = Depends(get_store),
):
    return core.export_tasks(store, format=format)


@router.get("/tasks/{id}", response_model=TaskResponse)
def get_task(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_task(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.put("/tasks/{id}", response_model=TaskResponse)
def update_task(id: str, body: TaskUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_task(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.delete("/tasks/{id}", status_code=204)
def delete_task(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_task(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Task not found")
    return Response(status_code=204)


@router.patch("/tasks/{id}/complete", response_model=TaskResponse)
def complete_task(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.complete_task(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    if result == "already_completed":
        raise HTTPException(status_code=422, detail="Task already completed or closed")
    return result


@router.get("/tasks/{id}/assignment-history", response_model=AssignmentHistoryListResponse)
def get_task_assignment_history(id: str, store: dict[str, Any] = Depends(get_store)):
    task = core.get_task(store, id)
    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return core.get_task_assignment_history(store, id)


# Clients
@router.get("/clients", response_model=ClientListResponse)
def get_clients(
    search: Optional[str] = Query(default=None, max_length=255),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_clients(store, search=search, page=page, page_size=page_size)


@router.post("/clients", response_model=ClientResponse, status_code=201)
def create_client(body: ClientCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_client(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Client name already exists")
    return result


@router.get("/clients/{id}", response_model=ClientResponse)
def get_client(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_client(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.put("/clients/{id}", response_model=ClientResponse)
def update_client(id: str, body: ClientUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_client(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Client not found")
    if result == "duplicate_name":
        raise HTTPException(status_code=422, detail="Client name already exists")
    return result


@router.delete("/clients/{id}", status_code=204)
def delete_client(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_client(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Client not found")
    return Response(status_code=204)


# Projects
@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(
        store,
        search=search,
        client_id=client_id,
        status=status,
        page=page,
        page_size=page_size,
    )


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(body: ProjectCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_project(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Invalid client_id")
    return result


@router.get("/projects/{id}", response_model=ProjectDetailResponse)
def get_project(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_project_detail(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.put("/projects/{id}", response_model=ProjectResponse)
def update_project(id: str, body: ProjectUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_project(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.delete("/projects/{id}", status_code=204)
def delete_project(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_project(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Project not found")
    return Response(status_code=204)


@router.patch("/projects/{id}/archive", response_model=ProjectResponse)
def archive_project(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.archive_project(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


# Steps
@router.get("/steps", response_model=StepListResponse)
def get_steps(
    project_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_steps(store, project_id=project_id, page=page, page_size=page_size)


@router.post("/steps", response_model=StepResponse, status_code=201)
def create_step(body: StepCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_step(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Invalid project_id")
    return result


@router.get("/steps/{id}", response_model=StepResponse)
def get_step(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_step(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Step not found")
    return result


@router.put("/steps/{id}", response_model=StepResponse)
def update_step(id: str, body: StepUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_step(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Step not found")
    return result


@router.delete("/steps/{id}", status_code=204)
def delete_step(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_step(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Step not found")
    return Response(status_code=204)


# Marketplace
@router.get("/marketplace", response_model=MarketplaceListResponse)
def get_marketplace_items(
    search: Optional[str] = Query(default=None, max_length=255),
    category: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_marketplace_items(
        store, search=search, category=category, page=page, page_size=page_size
    )


@router.get("/marketplace/{id}", response_model=MarketplaceItemResponse)
def get_marketplace_item(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_marketplace_item(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return result


# Favorites
@router.get("/favorites", response_model=FavoriteListResponse)
def get_favorites(
    item_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_favorites(store, item_type=item_type, page=page, page_size=page_size)


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(body: FavoriteCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.add_favorite(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Invalid item or duplicate favorite")
    return result


@router.delete("/favorites/{id}", status_code=204)
def remove_favorite(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.remove_favorite(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return Response(status_code=204)


# Chats
@router.get("/chats", response_model=ChatListResponse)
def get_chats(
    search: Optional[str] = Query(default=None, max_length=255),
    is_archived: bool = Query(default=False),
    project_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_chats(
        store,
        search=search,
        is_archived=is_archived,
        project_id=project_id,
        page=page,
        page_size=page_size,
    )


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(body: ChatCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_chat(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Invalid project_id")
    return result


@router.get("/chats/{id}", response_model=ChatDetailResponse)
def get_chat(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_chat_detail(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.put("/chats/{id}", response_model=ChatResponse)
def update_chat(id: str, body: ChatUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_chat(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.delete("/chats/{id}", status_code=204)
def delete_chat(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_chat(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Chat not found")
    return Response(status_code=204)


@router.patch("/chats/{id}/archive", response_model=ChatResponse)
def archive_chat(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.archive_chat(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.post("/chats/{id}/messages", response_model=MessageResponse, status_code=201)
def send_message(id: str, body: MessageCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.send_message(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


# Dashboard
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)


# Users
@router.get("/users/me", response_model=UserResponse)
def get_current_user(store: dict[str, Any] = Depends(get_store)):
    return core.get_current_user(store)


@router.get("/users", response_model=UserListResponse)
def get_users(
    search: Optional[str] = Query(default=None, max_length=255),
    role: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_users(store, search=search, role=role)