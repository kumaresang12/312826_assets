"""API routes for the worklist application."""

from fastapi import APIRouter, Query
from typing import Optional
from ..schemas import (
    TasksResponse, GroupedTasksResponse, FilterOptions,
    MarkCompletedRequest, MarkCompletedResponse, HealthResponse
)
from ..services.core import (
    get_all_tasks_detailed, filter_tasks, paginate_tasks,
    group_tasks_by_client, mark_task_completed,
    get_all_clients, get_all_projects, get_unique_task_names,
    get_task_detail
)

router = APIRouter(prefix="/api")


@router.get("/health", response_model=HealthResponse)
def health_check():
    """Health check endpoint."""
    return HealthResponse(status="healthy", version="1.0.0")


@router.get("/tasks", response_model=TasksResponse)
def get_tasks(
    page: int = Query(1, ge=1),
    per_page: int = Query(10, ge=1, le=100),
    search: Optional[str] = Query(None),
    client_ids: Optional[str] = Query(None, description="Comma-separated client IDs"),
    project_ids: Optional[str] = Query(None, description="Comma-separated project IDs"),
    task_names: Optional[str] = Query(None, description="Comma-separated task names")
):
    """Get paginated list of tasks with optional filtering."""
    all_tasks = get_all_tasks_detailed()
    
    # Parse filter parameters
    client_id_list = client_ids.split(",") if client_ids else None
    project_id_list = project_ids.split(",") if project_ids else None
    task_name_list = task_names.split(",") if task_names else None
    
    # Apply filters
    filtered = filter_tasks(
        all_tasks,
        search=search,
        client_ids=client_id_list,
        project_ids=project_id_list,
        task_names=task_name_list
    )
    
    # Paginate
    paginated, total = paginate_tasks(filtered, page, per_page)
    total_pages = (total + per_page - 1) // per_page if total > 0 else 1
    
    return TasksResponse(
        tasks=paginated,
        total=total,
        page=page,
        per_page=per_page,
        total_pages=total_pages
    )


@router.get("/tasks/grouped", response_model=GroupedTasksResponse)
def get_grouped_tasks(
    search: Optional[str] = Query(None),
    client_ids: Optional[str] = Query(None, description="Comma-separated client IDs"),
    project_ids: Optional[str] = Query(None, description="Comma-separated project IDs"),
    task_names: Optional[str] = Query(None, description="Comma-separated task names")
):
    """Get tasks grouped by client and project."""
    all_tasks = get_all_tasks_detailed()
    
    # Parse filter parameters
    client_id_list = client_ids.split(",") if client_ids else None
    project_id_list = project_ids.split(",") if project_ids else None
    task_name_list = task_names.split(",") if task_names else None
    
    # Apply filters
    filtered = filter_tasks(
        all_tasks,
        search=search,
        client_ids=client_id_list,
        project_ids=project_id_list,
        task_names=task_name_list
    )
    
    # Group by client
    grouped = group_tasks_by_client(filtered)
    
    return GroupedTasksResponse(
        clients=grouped,
        total_tasks=len(filtered),
        total_clients=len(grouped)
    )


@router.post("/tasks/complete", response_model=MarkCompletedResponse)
def complete_task(request: MarkCompletedRequest):
    """Mark a task as completed."""
    task = mark_task_completed(request.task_id)
    if not task:
        return MarkCompletedResponse(
            success=False,
            task=None
        )
    return MarkCompletedResponse(
        success=True,
        task=task
    )


@router.get("/filters", response_model=FilterOptions)
def get_filter_options():
    """Get available filter options."""
    return FilterOptions(
        clients=get_all_clients(),
        projects=get_all_projects(),
        tasks=get_unique_task_names()
    )
