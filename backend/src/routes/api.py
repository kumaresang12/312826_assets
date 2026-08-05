"""API routes for AIRE Worklist."""

from datetime import datetime
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    ActionRequest,
    ActionResponse,
    ActionTaskResult,
    ActionType,
    ClientFilterOption,
    ClientRef,
    FiltersResponse,
    HealthResponse,
    Pagination,
    ProjectRef,
    StatusFilterOption,
    StepRef,
    TaskRef,
    TaskStatus,
    TaskType,
    TaskTypeFilterOption,
    UserProfile,
    WorklistItem,
    WorklistResponse,
)
from src.services.core import (
    count_tasks_by_client,
    count_tasks_by_status,
    get_actions_for_task,
    get_client_for_project,
    get_clients,
    get_current_user,
    get_project_for_step,
    get_step,
    get_task,
    get_tasks,
    update_task_status,
)

router = APIRouter()


@router.get("/api/health", response_model=HealthResponse)
async def health_check() -> HealthResponse:
    """Health check endpoint."""
    return HealthResponse(status="ok", version="1.0.0")


@router.get("/api/worklist", response_model=WorklistResponse)
async def get_worklist(
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(10, ge=1, le=50, alias="pageSize", description="Results per page"),
    search: Optional[str] = Query(None, description="Search term for client/project/step"),
    client_ids: Optional[str] = Query(None, alias="clientIds", description="Comma-separated client IDs"),
    statuses: Optional[str] = Query(None, description="Comma-separated status values"),
    sort_by: str = Query("priority", alias="sortBy", description="Sort field"),
    sort_order: str = Query("asc", alias="sortOrder", description="Sort direction (asc/desc)"),
) -> WorklistResponse:
    """Get paginated worklist items."""
    tasks = get_tasks()

    # Parse filter params
    client_id_list = client_ids.split(",") if client_ids else []
    status_list = [TaskStatus(s.strip()) for s in statuses.split(",")] if statuses else []

    # Build worklist items with full context
    items: list[WorklistItem] = []
    for task in tasks:
        step = get_step(task.step_id)
        if not step:
            continue

        project = get_project_for_step(task.step_id)
        if not project:
            continue

        client = get_client_for_project(project.id)
        if not client:
            continue

        # Apply client filter
        if client_id_list and client.id not in client_id_list:
            continue

        # Apply status filter
        if status_list and task.status not in status_list:
            continue

        # Apply search filter
        if search:
            search_lower = search.lower()
            searchable = f"{client.name} {project.name} {step.name} {step.phase}".lower()
            if search_lower not in searchable:
                continue

        actions = get_actions_for_task(task)

        item = WorklistItem(
            id=task.id,
            client=ClientRef(id=client.id, name=client.name),
            project=ProjectRef(id=project.id, name=project.name),
            step=StepRef(id=step.id, name=step.name, phase=step.phase),
            task=TaskRef(
                id=task.id,
                type=task.type,
                title=task.title,
                description=task.description,
            ),
            status=task.status,
            actions=actions,
            assigned_at=task.created_at,
            due_date=task.due_date,
        )
        items.append(item)

    # Sorting
    reverse = sort_order.lower() == "desc"
    if sort_by == "priority":
        items.sort(key=lambda x: (x.due_date or datetime.max), reverse=reverse)
    elif sort_by == "client":
        items.sort(key=lambda x: x.client.name.lower(), reverse=reverse)
    elif sort_by == "project":
        items.sort(key=lambda x: x.project.name.lower(), reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda x: x.status.value, reverse=reverse)

    # Pagination
    total_items = len(items)
    total_pages = (total_items + page_size - 1) // page_size if total_items > 0 else 1
    start_idx = (page - 1) * page_size
    end_idx = start_idx + page_size
    paginated_items = items[start_idx:end_idx]

    return WorklistResponse(
        data=paginated_items,
        pagination=Pagination(
            current_page=page,
            page_size=page_size,
            total_items=total_items,
            total_pages=total_pages,
        ),
    )


@router.post("/api/worklist/{task_id}/actions", response_model=ActionResponse)
async def execute_task_action(task_id: str, request: ActionRequest) -> ActionResponse:
    """Execute an action on a task."""
    task = get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    # Validate action is allowed
    allowed_actions = get_actions_for_task(task)
    if request.action not in allowed_actions:
        raise HTTPException(
            status_code=400,
            detail=f"Action {request.action.value} is not allowed for this task",
        )

    # Determine new status based on action
    new_status = task.status
    message = ""

    if request.action == ActionType.MARK_COMPLETE:
        new_status = TaskStatus.COMPLETED
        message = "Task marked as completed successfully"
    elif request.action == ActionType.APPROVE:
        new_status = TaskStatus.COMPLETED
        message = "Task approved successfully"
    elif request.action == ActionType.REJECT:
        new_status = TaskStatus.REJECTED
        message = "Task rejected"
    elif request.action == ActionType.REQUEST_INFO:
        new_status = TaskStatus.PENDING
        message = "Information request sent"

    # Update task
    updated_task = update_task_status(task_id, new_status)
    if not updated_task:
        raise HTTPException(status_code=500, detail="Failed to update task")

    current_user = get_current_user()
    user_id = current_user.id if current_user else "unknown"

    return ActionResponse(
        success=True,
        task=ActionTaskResult(
            id=updated_task.id,
            status=updated_task.status,
            updated_at=updated_task.updated_at,
            action_by=user_id,
        ),
        message=message,
    )


@router.get("/api/worklist/filters", response_model=FiltersResponse)
async def get_filters() -> FiltersResponse:
    """Get available filter options."""
    clients = get_clients()

    client_options = [
        ClientFilterOption(
            id=c.id,
            name=c.name,
            task_count=count_tasks_by_client(c.id),
        )
        for c in clients
    ]

    status_options = [
        StatusFilterOption(
            value=TaskStatus.PENDING,
            label="Input Required",
            count=count_tasks_by_status(TaskStatus.PENDING),
        ),
        StatusFilterOption(
            value=TaskStatus.IN_PROGRESS,
            label="In Progress",
            count=count_tasks_by_status(TaskStatus.IN_PROGRESS),
        ),
        StatusFilterOption(
            value=TaskStatus.COMPLETED,
            label="Completed",
            count=count_tasks_by_status(TaskStatus.COMPLETED),
        ),
    ]

    task_type_options = [
        TaskTypeFilterOption(value=TaskType.REVIEW, label="Review"),
        TaskTypeFilterOption(value=TaskType.APPROVAL, label="Approval"),
        TaskTypeFilterOption(value=TaskType.IMPLEMENTATION_REVIEW, label="Implementation Review"),
        TaskTypeFilterOption(value=TaskType.PERFORMANCE_TESTING, label="Performance Testing"),
        TaskTypeFilterOption(value=TaskType.SECURITY_PATCHING, label="Security Patching"),
    ]

    return FiltersResponse(
        clients=client_options,
        statuses=status_options,
        task_types=task_type_options,
    )


@router.get("/api/users/me", response_model=UserProfile)
async def get_me() -> UserProfile:
    """Get current user profile."""
    user = get_current_user()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user
