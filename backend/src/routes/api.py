"""API routes for AIRE Worklist."""

from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    Chat,
    Client,
    FiltersResponse,
    Project,
    Task,
    TaskStatus,
    TaskUpdate,
    TaskWithDetails,
    User,
    WorklistResponse,
)
from src.services.core import (
    get_all_clients,
    get_all_projects,
    get_current_user,
    get_filter_options,
    get_projects_by_client,
    get_recent_chats,
    get_task,
    get_worklist,
    update_task,
    _get_task_with_details,
)

router = APIRouter()


@router.get("/api/health")
async def health_check() -> dict:
    """Health check endpoint."""
    return {"status": "healthy", "service": "aire-worklist"}


# ===== Worklist Endpoints =====
@router.get("/api/v1/worklist", response_model=WorklistResponse)
async def get_worklist_endpoint(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    search: Optional[str] = Query(None, max_length=100),
    client_ids: Optional[str] = Query(None, description="Comma-separated client IDs"),
    project_ids: Optional[str] = Query(None, description="Comma-separated project IDs"),
    statuses: Optional[str] = Query(None, description="Comma-separated status values"),
) -> WorklistResponse:
    """
    Fetch paginated worklist tasks for current user.
    
    Supports filtering by client, project, status, and free-text search.
    """
    current_user = get_current_user()
    if not current_user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    # Parse comma-separated filter values
    parsed_client_ids = client_ids.split(",") if client_ids else None
    parsed_project_ids = project_ids.split(",") if project_ids else None
    parsed_statuses = None
    if statuses:
        try:
            parsed_statuses = [TaskStatus(s.strip()) for s in statuses.split(",")]
        except ValueError as e:
            raise HTTPException(status_code=400, detail=f"Invalid status value: {e}")
    
    return get_worklist(
        user_id=current_user.id,
        page=page,
        limit=limit,
        search=search,
        client_ids=parsed_client_ids,
        project_ids=parsed_project_ids,
        statuses=parsed_statuses,
    )


@router.get("/api/v1/worklist/filters", response_model=FiltersResponse)
async def get_worklist_filters() -> FiltersResponse:
    """Fetch available filter options for current user's worklist."""
    current_user = get_current_user()
    if not current_user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    return get_filter_options(current_user.id)


# ===== Task Endpoints =====
@router.get("/api/v1/tasks/{task_id}", response_model=TaskWithDetails)
async def get_task_endpoint(task_id: str) -> TaskWithDetails:
    """Get task details by ID."""
    task = get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    detail = _get_task_with_details(task)
    if not detail:
        raise HTTPException(status_code=404, detail="Task details not found")
    
    return detail


@router.patch("/api/v1/tasks/{task_id}/status", response_model=Task)
async def update_task_status(task_id: str, data: TaskUpdate) -> Task:
    """Update task status."""
    task = update_task(task_id, data)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


# ===== Client Endpoints =====
@router.get("/api/v1/clients", response_model=list[Client])
async def get_clients() -> list[Client]:
    """Fetch all clients."""
    return get_all_clients()


# ===== Project Endpoints =====
@router.get("/api/v1/projects", response_model=list[Project])
async def get_projects(
    client_id: Optional[str] = Query(None, description="Filter by client ID"),
) -> list[Project]:
    """Fetch projects, optionally filtered by client."""
    if client_id:
        return get_projects_by_client(client_id)
    return get_all_projects()


# ===== User Endpoints =====
@router.get("/api/v1/user/profile", response_model=User)
async def get_user_profile() -> User:
    """Fetch current user profile."""
    user = get_current_user()
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user


# ===== Chat Endpoints =====
@router.get("/api/v1/chats/recent", response_model=list[Chat])
async def get_recent_chats_endpoint(
    limit: int = Query(5, ge=1, le=20),
) -> list[Chat]:
    """Fetch recent chat history."""
    return get_recent_chats(limit)
