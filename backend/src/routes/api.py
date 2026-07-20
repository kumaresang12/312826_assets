"""API routes for the worklist application."""

from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    Client,
    FilterOptions,
    GroupedClient,
    PaginatedTasks,
    Project,
    Task,
    TaskCreate,
    TaskStatus,
    TaskUpdate,
    TaskWithDetails,
)
from src.services.core import (
    create_task,
    delete_task,
    get_client,
    get_clients,
    get_grouped_tasks,
    get_project,
    get_projects,
    get_task,
    get_tasks,
    update_task,
)

router = APIRouter()


@router.get("/api/health")
def health_check() -> dict:
    """Health check endpoint."""
    return {"status": "healthy", "service": "worklist-api"}


@router.get("/api/clients", response_model=list[Client])
def list_clients() -> list[Client]:
    """Get all clients."""
    return get_clients()


@router.get("/api/clients/{client_id}", response_model=Client)
def get_client_by_id(client_id: str) -> Client:
    """Get a client by ID."""
    client = get_client(client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return client


@router.get("/api/projects", response_model=list[Project])
def list_projects(client_id: Optional[str] = None) -> list[Project]:
    """Get all projects, optionally filtered by client."""
    return get_projects(client_id)


@router.get("/api/projects/{project_id}", response_model=Project)
def get_project_by_id(project_id: str) -> Project:
    """Get a project by ID."""
    project = get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.get("/api/tasks", response_model=PaginatedTasks)
def list_tasks(
    client_id: Optional[str] = None,
    project_id: Optional[str] = None,
    status: Optional[TaskStatus] = None,
    search: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    per_page: int = Query(default=10, ge=1, le=100),
) -> PaginatedTasks:
    """Get all tasks with optional filters and pagination."""
    all_tasks = get_tasks(
        client_id=client_id,
        project_id=project_id,
        status=status,
        search=search,
    )

    # Sort by client name, then project name
    all_tasks.sort(key=lambda t: (t.client_name, t.project_name, t.step))

    total = len(all_tasks)
    total_pages = (total + per_page - 1) // per_page if total > 0 else 1

    # Paginate
    start = (page - 1) * per_page
    end = start + per_page
    items = all_tasks[start:end]

    return PaginatedTasks(
        items=items,
        total=total,
        page=page,
        per_page=per_page,
        total_pages=total_pages,
    )


@router.get("/api/tasks/grouped", response_model=list[GroupedClient])
def list_grouped_tasks(
    client_ids: Optional[str] = None,
    project_ids: Optional[str] = None,
    statuses: Optional[str] = None,
    search: Optional[str] = None,
) -> list[GroupedClient]:
    """Get tasks grouped by client and project."""
    # Parse comma-separated IDs
    client_id_list = client_ids.split(",") if client_ids else None
    project_id_list = project_ids.split(",") if project_ids else None
    status_list = (
        [TaskStatus(s) for s in statuses.split(",")]
        if statuses
        else None
    )

    return get_grouped_tasks(
        client_ids=client_id_list,
        project_ids=project_id_list,
        statuses=status_list,
        search=search,
    )


@router.get("/api/tasks/{task_id}", response_model=TaskWithDetails)
def get_task_by_id(task_id: str) -> TaskWithDetails:
    """Get a task by ID."""
    task = get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    client = get_client(task.client_id)
    project = get_project(task.project_id)

    return TaskWithDetails(
        **task.model_dump(),
        client_name=client.name if client else "Unknown",
        project_name=project.name if project else "Unknown",
    )


@router.post("/api/tasks", response_model=Task, status_code=201)
def create_new_task(data: TaskCreate) -> Task:
    """Create a new task."""
    # Validate client exists
    if not get_client(data.client_id):
        raise HTTPException(status_code=400, detail="Client not found")
    # Validate project exists
    if not get_project(data.project_id):
        raise HTTPException(status_code=400, detail="Project not found")

    return create_task(data)


@router.patch("/api/tasks/{task_id}", response_model=Task)
def update_existing_task(task_id: str, data: TaskUpdate) -> Task:
    """Update a task."""
    task = update_task(task_id, data)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.delete("/api/tasks/{task_id}", status_code=204)
def delete_existing_task(task_id: str) -> None:
    """Delete a task."""
    if not delete_task(task_id):
        raise HTTPException(status_code=404, detail="Task not found")


@router.get("/api/filters", response_model=FilterOptions)
def get_filter_options() -> FilterOptions:
    """Get available filter options."""
    return FilterOptions(
        clients=get_clients(),
        projects=get_projects(),
        statuses=[s.value for s in TaskStatus],
    )
