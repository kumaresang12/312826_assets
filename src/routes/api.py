from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    TaskResponse,
    TaskListResponse,
    TaskStatusUpdateRequest,
    ClientListResponse,
    ProjectListResponse,
    ErrorResponse,
)
from src.services import core

router = APIRouter()


@router.get("/tasks", response_model=TaskListResponse)
def get_tasks(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    task_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="assigned_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    # Validate sort_by
    valid_sort_fields = ["project_name", "client_name", "step_name", "task_type", "assigned_at"]
    if sort_by not in valid_sort_fields:
        raise HTTPException(
            status_code=400,
            detail={
                "status_code": 400,
                "error_type": "validation_error",
                "message": f"Invalid sort_by field. Must be one of: {valid_sort_fields}"
            }
        )
    
    # Validate order
    if order not in ["asc", "desc"]:
        raise HTTPException(
            status_code=400,
            detail={
                "status_code": 400,
                "error_type": "validation_error",
                "message": "Invalid order. Must be 'asc' or 'desc'"
            }
        )
    
    # Validate task_type if provided
    valid_task_types = ["Review", "Approve", "Provide Input"]
    if task_type and task_type not in valid_task_types:
        raise HTTPException(
            status_code=400,
            detail={
                "status_code": 400,
                "error_type": "validation_error",
                "message": f"Invalid task_type. Must be one of: {valid_task_types}"
            }
        )
    
    # Validate status if provided
    valid_statuses = ["Mark as completed", "Completed"]
    if status and status not in valid_statuses:
        raise HTTPException(
            status_code=400,
            detail={
                "status_code": 400,
                "error_type": "validation_error",
                "message": f"Invalid status. Must be one of: {valid_statuses}"
            }
        )
    
    return core.get_tasks(
        store,
        search=search,
        client_id=client_id,
        project_id=project_id,
        task_type=task_type,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    task = core.get_task(store, task_id)
    if not task:
        raise HTTPException(
            status_code=404,
            detail={
                "status_code": 404,
                "error_type": "not_found",
                "message": "Task not found"
            }
        )
    return task


@router.patch("/tasks/{task_id}", response_model=TaskResponse)
def update_task_status(
    task_id: str,
    body: TaskStatusUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    task = core.update_task_status(store, task_id, body)
    if not task:
        raise HTTPException(
            status_code=404,
            detail={
                "status_code": 404,
                "error_type": "not_found",
                "message": "Task not found"
            }
        )
    return task


@router.get("/clients", response_model=ClientListResponse)
def get_clients(
    search: Optional[str] = Query(default=None, max_length=255),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_clients(store, search=search)


@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(store, search=search, client_id=client_id)