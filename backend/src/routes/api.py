"""API routes for AIRE Worklist."""

from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    ClientSummary,
    ProjectSummary,
    RecentChat,
    StatusOption,
    StepSummary,
    Task,
    TaskStatus,
    TaskStatusUpdate,
    UserProfile,
    WorklistResponse,
    WorklistSummaryResponse,
)
from src.services.core import (
    get_clients,
    get_current_user,
    get_projects,
    get_recent_chats,
    get_statuses,
    get_steps,
    get_worklist,
    get_worklist_summary,
    update_task_status,
)

router = APIRouter()


@router.get("/api/health")
async def health_check() -> dict:
    """Health check endpoint."""
    return {"status": "healthy", "service": "aire-worklist"}


@router.get("/api/worklist", response_model=WorklistResponse)
async def read_worklist(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100, alias="pageSize"),
    search: Optional[str] = Query(default=None),
    client_ids: Optional[list[str]] = Query(default=None, alias="clientIds"),
    project_ids: Optional[list[str]] = Query(default=None, alias="projectIds"),
    step_ids: Optional[list[str]] = Query(default=None, alias="stepIds"),
    statuses: Optional[list[str]] = Query(default=None),
) -> WorklistResponse:
    """Get paginated worklist with optional filters."""
    return get_worklist(
        page=page,
        page_size=page_size,
        search=search,
        client_ids=client_ids,
        project_ids=project_ids,
        step_ids=step_ids,
        statuses=statuses,
    )


@router.get("/api/worklist/summary", response_model=WorklistSummaryResponse)
async def read_worklist_summary() -> WorklistSummaryResponse:
    """Get worklist summary counts."""
    return get_worklist_summary()


@router.patch("/api/tasks/{task_id}/status", response_model=Task)
async def patch_task_status(task_id: str, body: TaskStatusUpdate) -> Task:
    """Update task status."""
    task = update_task_status(task_id, body.status)
    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.get("/api/clients", response_model=list[ClientSummary])
async def read_clients() -> list[ClientSummary]:
    """Get list of clients for filtering."""
    return get_clients()


@router.get("/api/projects", response_model=list[ProjectSummary])
async def read_projects(
    client_id: Optional[str] = Query(default=None, alias="clientId"),
) -> list[ProjectSummary]:
    """Get list of projects for filtering."""
    return get_projects(client_id=client_id)


@router.get("/api/steps", response_model=list[StepSummary])
async def read_steps(
    project_id: Optional[str] = Query(default=None, alias="projectId"),
) -> list[StepSummary]:
    """Get list of steps for filtering."""
    return get_steps(project_id=project_id)


@router.get("/api/statuses", response_model=list[StatusOption])
async def read_statuses() -> list[StatusOption]:
    """Get available status values."""
    return get_statuses()


@router.get("/api/users/me", response_model=UserProfile)
async def read_current_user() -> UserProfile:
    """Get current user profile."""
    user = get_current_user()
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.get("/api/users/me/recent-chats", response_model=list[RecentChat])
async def read_recent_chats() -> list[RecentChat]:
    """Get current user's recent chats."""
    return get_recent_chats()
