"""API routes for AIRE Worklist."""

from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    WorklistResponse, FlatWorklistResponse, ClientsFilterResponse,
    TaskStatusUpdateRequest, TaskStatusUpdateResponse, TaskStatus
)
from src.services.core import (
    get_worklist, get_flat_worklist, get_clients_for_filter,
    get_projects_for_filter, update_task_status, get_task
)

router = APIRouter()


@router.get("/api/health")
async def health_check() -> dict:
    """Health check endpoint."""
    return {"status": "healthy"}


@router.get("/api/v1/worklist", response_model=WorklistResponse)
async def get_worklist_endpoint(
    page: int = Query(1, ge=1, description="Page number"),
    pageSize: int = Query(10, ge=1, le=100, description="Results per page"),
    search: Optional[str] = Query(None, description="Search query"),
    clientIds: Optional[str] = Query(None, description="Comma-separated client IDs")
) -> WorklistResponse:
    """Get hierarchical worklist for the current user.
    
    Returns tasks grouped by Client → Project → Step → Task.
    Pagination applies to clients (not individual tasks).
    """
    client_ids_list = clientIds.split(",") if clientIds else None
    return get_worklist(
        page=page,
        page_size=pageSize,
        search=search,
        client_ids=client_ids_list
    )


@router.get("/api/v1/worklist/flat", response_model=FlatWorklistResponse)
async def get_flat_worklist_endpoint(
    page: int = Query(1, ge=1, description="Page number"),
    pageSize: int = Query(10, ge=1, le=100, description="Results per page"),
    search: Optional[str] = Query(None, description="Search query"),
    clientIds: Optional[str] = Query(None, description="Comma-separated client IDs"),
    projectIds: Optional[str] = Query(None, description="Comma-separated project IDs"),
    statuses: Optional[str] = Query(None, description="Comma-separated statuses")
) -> FlatWorklistResponse:
    """Get flat worklist for table view.
    
    Returns tasks in a flat list with client/project info on each row.
    Pagination applies to individual tasks.
    """
    client_ids_list = clientIds.split(",") if clientIds else None
    project_ids_list = projectIds.split(",") if projectIds else None
    statuses_list = None
    if statuses:
        statuses_list = [TaskStatus(s) for s in statuses.split(",")]
    
    return get_flat_worklist(
        page=page,
        page_size=pageSize,
        search=search,
        client_ids=client_ids_list,
        project_ids=project_ids_list,
        statuses=statuses_list
    )


@router.get("/api/v1/worklist/clients", response_model=ClientsFilterResponse)
async def get_clients_endpoint() -> ClientsFilterResponse:
    """Get list of clients for filter dropdown."""
    return get_clients_for_filter()


@router.get("/api/v1/worklist/projects")
async def get_projects_endpoint(
    clientIds: Optional[str] = Query(None, description="Comma-separated client IDs")
) -> dict:
    """Get list of projects for filter dropdown.
    
    Optionally filter by client IDs.
    """
    client_ids_list = clientIds.split(",") if clientIds else None
    projects = get_projects_for_filter(client_ids=client_ids_list)
    return {"projects": projects}


@router.patch("/api/v1/tasks/{task_id}/status", response_model=TaskStatusUpdateResponse)
async def update_task_status_endpoint(
    task_id: str,
    request: TaskStatusUpdateRequest
) -> TaskStatusUpdateResponse:
    """Update task status.
    
    Typically used to mark a task as completed.
    """
    # Check task exists
    task = get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    result = update_task_status(task_id, request.status)
    if not result:
        raise HTTPException(status_code=500, detail="Failed to update task")
    
    return result
