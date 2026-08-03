"""API routes for AIRE Worklist."""

from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    FilterOptions,
    StatusUpdateRequest,
    StatusUpdateResponse,
    WorklistResponse,
)
from src.services.core import (
    get_filter_options,
    get_task_by_id,
    get_worklist,
    update_task_status,
)

router = APIRouter()


@router.get("/api/health")
async def health_check() -> dict:
    """Health check endpoint."""
    return {"status": "healthy", "service": "aire-worklist"}


@router.get("/api/v1/worklist", response_model=WorklistResponse)
async def get_worklist_items(
    page: int = Query(1, ge=1, description="Page number"),
    limit: int = Query(10, ge=1, le=50, description="Results per page"),
    search: Optional[str] = Query(None, description="Search query for client/project/step"),
    status: Optional[list[str]] = Query(None, description="Filter by status values"),
    sortBy: str = Query("createdAt", description="Sort field"),
    sortOrder: str = Query("desc", description="Sort order (asc or desc)"),
) -> WorklistResponse:
    """Get paginated worklist items for the authenticated user."""
    return get_worklist(
        page=page,
        limit=limit,
        search=search,
        status=status,
        sort_by=sortBy,
        sort_order=sortOrder,
    )


@router.patch("/api/v1/worklist/{task_id}/status", response_model=StatusUpdateResponse)
async def update_worklist_item_status(
    task_id: str,
    body: StatusUpdateRequest,
) -> StatusUpdateResponse:
    """Update the status of a specific task."""
    # Check if task exists
    task = get_task_by_id(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    result = update_task_status(task_id, body.status)
    if not result:
        raise HTTPException(status_code=500, detail="Failed to update task status")

    return result


@router.get("/api/v1/worklist/filters", response_model=FilterOptions)
async def get_worklist_filters() -> FilterOptions:
    """Get available filter options for the worklist."""
    return get_filter_options()
