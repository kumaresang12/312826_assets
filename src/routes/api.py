from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    UserResponse,
    TaskResponse,
    WorklistFlatResponse,
    WorklistFilterOptions,
)
from src.services import core

router = APIRouter()


@router.get("/health")
def health_check():
    """Health Check - Returns the health status of the API"""
    return {"status": "healthy"}


@router.get("/users/me", response_model=UserResponse)
def get_current_user(store: dict[str, Any] = Depends(get_store)):
    """Get Current User - Returns the currently authenticated user's profile information"""
    user = core.get_current_user(store)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.get("/worklist", response_model=WorklistFlatResponse)
def get_worklist_flat(
    search: Optional[str] = Query(default=None),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    task_type: List[str] = Query(default=[]),
    sort_by: str = Query(default="client_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """Get Worklist (Flat View) - Returns a flat list of tasks assigned to the current user"""
    return core.get_worklist_flat(
        store,
        search=search,
        client_ids=client_id or None,
        project_ids=project_id or None,
        task_types=task_type or None,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/worklist/filters", response_model=WorklistFilterOptions)
def get_worklist_filter_options(store: dict[str, Any] = Depends(get_store)):
    """Get Worklist Filter Options - Returns available filter options for the current user's worklist"""
    return core.get_worklist_filter_options(store)


@router.patch("/tasks/{task_id}/complete", response_model=TaskResponse)
def complete_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    """Mark Task as Completed - Marks a task as completed from the worklist"""
    result = core.complete_task(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    if result == "already_completed":
        raise HTTPException(status_code=422, detail="Task is already completed")
    return result