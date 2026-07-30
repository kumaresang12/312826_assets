"""API routes for AIRE Worklist."""

from datetime import datetime
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import StatusUpdateRequest
from src.services.core import (
    get_current_user,
    get_work_item_by_id,
    get_work_items,
    update_work_item_status,
)

router = APIRouter()


@router.get("/api/health")
async def health_check() -> dict:
    """Health check endpoint."""
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat() + "Z"}


@router.get("/api/v1/worklist")
async def list_worklist(
    page: int = Query(1, ge=1, description="Page number"),
    limit: int = Query(10, ge=1, le=100, description="Results per page"),
    search: Optional[str] = Query(None, description="Search query"),
    status: Optional[str] = Query(None, description="Filter by status"),
    sortBy: Optional[str] = Query("created_at", description="Sort field"),
    sortOrder: Optional[str] = Query("desc", description="Sort order (asc/desc)"),
) -> dict:
    """Get paginated worklist for current user."""
    items, pagination = get_work_items(
        page=page,
        limit=limit,
        search=search,
        status=status,
        sort_by=sortBy or "created_at",
        sort_order=sortOrder or "desc",
    )

    return {
        "data": {
            "items": items,
            "pagination": pagination,
        },
        "meta": {
            "requestId": f"req-{datetime.utcnow().timestamp()}",
            "timestamp": datetime.utcnow().isoformat() + "Z",
        },
    }


@router.get("/api/v1/worklist/{item_id}")
async def get_worklist_item(item_id: str) -> dict:
    """Get detailed work item by ID."""
    item = get_work_item_by_id(item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Work item not found")

    return {
        "data": item,
        "meta": {
            "requestId": f"req-{datetime.utcnow().timestamp()}",
            "timestamp": datetime.utcnow().isoformat() + "Z",
        },
    }


@router.patch("/api/v1/worklist/{item_id}/status")
async def update_status(item_id: str, request: StatusUpdateRequest) -> dict:
    """Update work item status."""
    result = update_work_item_status(item_id, request.status, request.notes)
    if not result:
        raise HTTPException(status_code=404, detail="Work item not found")

    return {
        "data": result,
        "meta": {
            "requestId": f"req-{datetime.utcnow().timestamp()}",
            "timestamp": datetime.utcnow().isoformat() + "Z",
        },
    }


@router.get("/api/v1/user/me")
async def get_me() -> dict:
    """Get current user information."""
    user = get_current_user()
    return {
        "data": user,
        "meta": {
            "timestamp": datetime.utcnow().isoformat() + "Z",
        },
    }
