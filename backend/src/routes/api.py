"""API routes for AIRE Worklist."""

from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    FilterOptions,
    Task,
    TaskCreate,
    TaskStatusUpdate,
    TaskWithDetails,
    UserProfileResponse,
    WorklistResponse,
)
from src.services.core import (
    create_task,
    get_filter_options,
    get_task,
    get_user_profile,
    get_worklist,
    update_task_status,
)

router = APIRouter()


@router.get("/api/health")
async def health_check() -> dict:
    """Health check endpoint."""
    return {"status": "healthy", "service": "aire-worklist"}


@router.get("/api/v1/worklist", response_model=WorklistResponse)
async def get_worklist_endpoint(
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(10, ge=1, le=100, alias="pageSize", description="Results per page"),
    search: Optional[str] = Query(None, description="Search term"),
    client_ids: Optional[str] = Query(None, alias="clientIds", description="Comma-separated client IDs"),
    sort_by: Optional[str] = Query(None, alias="sortBy", description="Column to sort by"),
    sort_order: str = Query("asc", alias="sortOrder", description="Sort order (asc/desc)"),
) -> WorklistResponse:
    """Get paginated worklist with filtering and sorting."""
    client_id_list = None
    if client_ids:
        client_id_list = [cid.strip() for cid in client_ids.split(",") if cid.strip()]
    
    return get_worklist(
        page=page,
        page_size=page_size,
        search=search,
        client_ids=client_id_list,
        sort_by=sort_by,
        sort_order=sort_order,
    )


@router.get("/api/v1/worklist/filters", response_model=FilterOptions)
async def get_filters_endpoint() -> FilterOptions:
    """Get available filter options."""
    return get_filter_options()


@router.patch("/api/v1/tasks/{task_id}/status", response_model=Task)
async def update_task_status_endpoint(
    task_id: str,
    data: TaskStatusUpdate,
) -> Task:
    """Update task status."""
    task = update_task_status(task_id, data)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.get("/api/v1/tasks/{task_id}", response_model=Task)
async def get_task_endpoint(task_id: str) -> Task:
    """Get a single task by ID."""
    task = get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.post("/api/v1/tasks", response_model=Task, status_code=201)
async def create_task_endpoint(data: TaskCreate) -> Task:
    """Create a new task."""
    return create_task(data)


@router.get("/api/v1/user/profile", response_model=UserProfileResponse)
async def get_user_profile_endpoint() -> UserProfileResponse:
    """Get current user profile."""
    profile = get_user_profile()
    if not profile:
        raise HTTPException(status_code=404, detail="User profile not found")
    return profile
