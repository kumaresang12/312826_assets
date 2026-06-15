"""API route handlers."""
from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.services import core
from src.schemas import (
    ClientResponse, ClientListResponse,
    UserResponse, TeamMemberListResponse,
    ProjectCreate, ProjectUpdate, ProjectResponse, ProjectListResponse,
    TaskCreate, TaskUpdate, TaskResponse, TaskListResponse,
    TaskAssignRequest, TaskAssignmentResponse, BulkAssignRequest, BulkAssignResponse,
    WorklistTaskResponse, WorklistTaskDetailResponse, WorklistResponse, WorklistGroupedResponse,
    TaskCompletionRequest,
    DashboardStats, ActivityItem,
    MarketplaceItemResponse, MarketplaceListResponse,
    FavoriteCreate, FavoriteResponse, FavoriteListResponse,
    ChatCreate, ChatResponse, ChatDetailResponse, ChatListResponse, ChatArchiveRequest,
    FilterOptions,
)

router = APIRouter()

# Simulated current user ID (in production, this would come from auth)
CURRENT_USER_ID = "user-001"


# Health Check
@router.get("/health")
def health_check():
    """Health check endpoint."""
    return {"status": "healthy"}


# Worklist Endpoints
@router.get("/worklist", response_model=WorklistResponse)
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
    store: dict[str, Any] = Depends(get_store),
):
    """Get worklist tasks for the current user."""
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
        page_size=page_size,
    )


@router.get("/worklist/grouped", response_model=WorklistGroupedResponse)
def get_worklist_grouped(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    task_type: Optional[str] = Query(default=None),
    clients_per_page: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    """Get worklist tasks grouped by client."""
    return core.get_worklist_grouped(
        store,
        user_id=CURRENT_USER_ID,
        search=search,
        client_id=client_id,
        project_id=project_id,
        task_type=task_type,
        clients_per_page=clients_per_page,
    )


@router.get("/worklist/{task_id}", response_model=WorklistTaskDetailResponse)
def get_worklist_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get worklist task details."""
    result = core.get_worklist_task(store, user_id=CURRENT_USER_ID, task_id=task_id)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found or not assigned to user")
    return result


@router.patch("/worklist/{task_id}/complete", response_model=WorklistTaskResponse)
def toggle_task_completion(
    task_id: str,
    body: TaskCompletionRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Toggle task completion status."""
    result = core.toggle_task_completion(store, user_id=CURRENT_USER_ID, task_id=task_id, completed=body.completed)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found or not assigned to user")
    return result


# Task Endpoints
@router.get("/tasks", response_model=TaskListResponse)
def get_tasks(
    project_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """Get all tasks with filtering and pagination."""
    return core.get_tasks(
        store,
        project_id=project_id,
        status=status,
        priority=priority,
        page=page,
        page_size=page_size,
    )


@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(
    body: TaskCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new task."""
    result = core.create_task(store, data=body, created_by=CURRENT_USER_ID)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get task by ID."""
    result = core.get_task(store, task_id=task_id)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.put("/tasks/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: str,
    body: TaskUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a task."""
    result = core.update_task(store, task_id=task_id, data=body)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a task."""
    if not core.delete_task(store, task_id=task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    return None


@router.post("/tasks/assign", response_model=BulkAssignResponse)
def bulk_assign_tasks(
    body: BulkAssignRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Bulk assign tasks to users."""
    return core.bulk_assign_tasks(store, task_ids=body.task_ids, user_ids=body.user_ids)


@router.get("/tasks/{task_id}/assignments", response_model=List[TaskAssignmentResponse])
def get_task_assignments(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get task assignments."""
    task = store["tasks"].get(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return core.get_task_assignments(store, task_id=task_id)


@router.post("/tasks/{task_id}/assignments", response_model=TaskAssignmentResponse, status_code=201)
def assign_task(
    task_id: str,
    body: TaskAssignRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Assign task to user."""
    task = store["tasks"].get(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    user = store["users"].get(body.user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    result = core.assign_task(store, task_id=task_id, user_id=body.user_id)
    if result is None:
        raise HTTPException(status_code=422, detail="Assignment already exists")
    return result


@router.delete("/tasks/{task_id}/assignments/{user_id}", status_code=204)
def unassign_task(
    task_id: str,
    user_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Remove task assignment."""
    if not core.unassign_task(store, task_id=task_id, user_id=user_id):
        raise HTTPException(status_code=404, detail="Assignment not found")
    return None


# Project Endpoints
@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """Get user's projects."""
    return core.get_projects(
        store,
        user_id=CURRENT_USER_ID,
        search=search,
        client_id=client_id,
        page=page,
        page_size=page_size,
    )


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(
    body: ProjectCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new project."""
    result = core.create_project(store, data=body, owner_id=CURRENT_USER_ID)
    if result is None:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get project by ID."""
    result = core.get_project(store, project_id=project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: str,
    body: ProjectUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a project."""
    result = core.update_project(store, project_id=project_id, data=body)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a project."""
    if not core.delete_project(store, project_id=project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    return None


# Client Endpoints
@router.get("/clients", response_model=ClientListResponse)
def get_clients(
    search: Optional[str] = Query(default=None, max_length=255),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """Get all clients."""
    return core.get_clients(store, search=search, page=page, page_size=page_size)


@router.get("/clients/{client_id}", response_model=ClientResponse)
def get_client(
    client_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get client by ID."""
    result = core.get_client(store, client_id=client_id)
    if not result:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


# User Endpoints
@router.get("/users/team", response_model=TeamMemberListResponse)
def get_team_members(
    search: Optional[str] = Query(default=None, max_length=255),
    project_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """Get team members."""
    return core.get_team_members(
        store,
        search=search,
        project_id=project_id,
        page=page,
        page_size=page_size,
    )


@router.get("/users/me", response_model=UserResponse)
def get_current_user(
    store: dict[str, Any] = Depends(get_store),
):
    """Get current user profile."""
    result = core.get_current_user(store, user_id=CURRENT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


# Dashboard Endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    """Get dashboard statistics."""
    return core.get_dashboard_stats(store, user_id=CURRENT_USER_ID)


@router.get("/dashboard/recent-activity", response_model=List[ActivityItem])
def get_recent_activity(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    """Get recent activity."""
    return core.get_recent_activity(store, user_id=CURRENT_USER_ID, limit=limit)


# Marketplace Endpoints
@router.get("/marketplace", response_model=MarketplaceListResponse)
def get_marketplace_items(
    search: Optional[str] = Query(default=None, max_length=255),
    category: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    """Get marketplace items."""
    return core.get_marketplace_items(
        store,
        search=search,
        category=category,
        page=page,
        page_size=page_size,
    )


@router.get("/marketplace/{item_id}", response_model=MarketplaceItemResponse)
def get_marketplace_item(
    item_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get marketplace item details."""
    result = core.get_marketplace_item(store, item_id=item_id)
    if not result:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return result


# Favorites Endpoints
@router.get("/favorites", response_model=FavoriteListResponse)
def get_favorites(
    type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    """Get user favorites."""
    return core.get_favorites(
        store,
        user_id=CURRENT_USER_ID,
        item_type=type,
        page=page,
        page_size=page_size,
    )


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(
    body: FavoriteCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Add to favorites."""
    result = core.add_favorite(store, user_id=CURRENT_USER_ID, data=body)
    if result is None:
        raise HTTPException(status_code=422, detail="Item not found or already favorited")
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(
    favorite_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Remove from favorites."""
    if not core.remove_favorite(store, favorite_id=favorite_id, user_id=CURRENT_USER_ID):
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


# Chat Endpoints
@router.get("/chats", response_model=ChatListResponse)
def get_chats(
    project_id: Optional[str] = Query(default=None),
    archived: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    """Get user chats."""
    return core.get_chats(
        store,
        user_id=CURRENT_USER_ID,
        project_id=project_id,
        archived=archived,
        page=page,
        page_size=page_size,
    )


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(
    body: ChatCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create new chat."""
    result = core.create_chat(store, user_id=CURRENT_USER_ID, data=body)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.get("/chats/{chat_id}", response_model=ChatDetailResponse)
def get_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get chat details."""
    result = core.get_chat(store, chat_id=chat_id, user_id=CURRENT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete chat."""
    if not core.delete_chat(store, chat_id=chat_id, user_id=CURRENT_USER_ID):
        raise HTTPException(status_code=404, detail="Chat not found")
    return None


@router.patch("/chats/{chat_id}/archive", response_model=ChatResponse)
def toggle_chat_archive(
    chat_id: str,
    body: ChatArchiveRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Toggle chat archive status."""
    result = core.toggle_chat_archive(store, chat_id=chat_id, user_id=CURRENT_USER_ID, archived=body.archived)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


# Filter Options
@router.get("/filters/options", response_model=FilterOptions)
def get_filter_options(
    store: dict[str, Any] = Depends(get_store),
):
    """Get filter options."""
    return core.get_filter_options(store, user_id=CURRENT_USER_ID)