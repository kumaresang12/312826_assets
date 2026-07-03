from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    WorklistTaskListResponse,
    WorklistFiltersResponse,
    TaskResponse,
    ErrorResponse,
)
from src.services import core

router = APIRouter()


@router.get("/worklist/tasks", response_model=WorklistTaskListResponse)
def get_worklist_tasks(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    task_type: List[str] = Query(default=[]),
    sort_by: str = Query(default="client_name", enum=["client_name", "project_name", "step_name", "task_name", "status"]),
    order: str = Query(default="asc", enum=["asc", "desc"]),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    try:
        result = core.get_worklist_tasks(
            store=store,
            search=search,
            client_ids=client_id if client_id else None,
            project_ids=project_id if project_id else None,
            task_types=task_type if task_type else None,
            sort_by=sort_by,
            order=order,
            page=page,
            page_size=page_size,
        )
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/worklist/filters", response_model=WorklistFiltersResponse)
def get_worklist_filters(
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_worklist_filters(store=store)
    return result


@router.post("/tasks/{task_id}/complete", response_model=TaskResponse)
def complete_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    task = core.get_task(store, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    if task.get("status") == "Completed":
        raise HTTPException(status_code=422, detail="Task is already completed")
    
    updated_task = core.complete_task(store, task_id)
    if not updated_task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    # Add assigned_user_name if assigned_user_id exists
    if updated_task.get("assigned_user_id"):
        user = core.get_user(store, updated_task["assigned_user_id"])
        if user:
            updated_task["assigned_user_name"] = user.get("user_name")
    
    return updated_task