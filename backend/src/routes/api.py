"""API routes for AIRE Worklist."""

from datetime import datetime
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    ClientResponse,
    FilterClient,
    FilterResponse,
    HealthResponse,
    Pagination,
    ProjectResponse,
    RecentChatsResponse,
    TaskResponse,
    TaskStatus,
    TaskStatusUpdate,
    TaskStatusUpdateResponse,
    UserProfile,
    WorklistData,
    WorklistResponse,
)
from src.services.core import (
    get_all_clients,
    get_client_by_id,
    get_project_by_id,
    get_recent_chats,
    get_task_by_id,
    get_tasks_by_project,
    get_user_profile,
    search_clients,
    update_task_status,
)

router = APIRouter()


# ============================================================
# Health Check
# ============================================================


@router.get("/api/health", response_model=HealthResponse)
async def health_check() -> HealthResponse:
    """Health check endpoint."""
    return HealthResponse(
        status="healthy",
        timestamp=datetime.utcnow().isoformat() + "Z",
    )


# ============================================================
# Worklist Endpoints
# ============================================================


@router.get("/api/worklist", response_model=WorklistResponse)
async def get_worklist(
    page: int = Query(1, ge=1),
    pageSize: int = Query(10, ge=1, le=100),
    search: Optional[str] = Query(None),
    clientIds: Optional[str] = Query(None),
) -> WorklistResponse:
    """Get paginated worklist for the authenticated user."""
    # Get all clients
    clients = get_all_clients()

    # Apply search filter
    if search:
        clients = search_clients(search)

    # Apply client ID filter
    if clientIds:
        filter_ids = [cid.strip() for cid in clientIds.split(",")]
        clients = [c for c in clients if c.id in filter_ids]

    # Calculate pagination
    total_clients = len(clients)
    total_pages = max(1, (total_clients + pageSize - 1) // pageSize)
    start_idx = (page - 1) * pageSize
    end_idx = start_idx + pageSize
    paginated_clients = clients[start_idx:end_idx]

    # Build response with nested data
    client_responses = []
    total_tasks = 0

    for client in paginated_clients:
        projects_data = []
        client_task_count = 0

        for project_id in client.project_ids:
            project = get_project_by_id(project_id)
            if not project:
                continue

            tasks = get_tasks_by_project(project_id)
            task_responses = [
                TaskResponse(
                    id=t.id,
                    stepName=t.step_name,
                    taskName=t.task_name,
                    status=t.status,
                    canComplete=t.can_complete,
                )
                for t in tasks
            ]

            projects_data.append(
                ProjectResponse(
                    id=project.id,
                    name=project.name,
                    stepCount=project.step_count,
                    taskCount=project.task_count,
                    tasks=task_responses,
                )
            )
            client_task_count += len(tasks)

        client_responses.append(
            ClientResponse(
                id=client.id,
                name=client.name,
                projectCount=client.project_count,
                taskCount=client_task_count,
                projects=projects_data,
            )
        )
        total_tasks += client_task_count

    # Calculate total tasks across ALL clients (not just paginated)
    all_total_tasks = sum(c.task_count for c in get_all_clients())

    return WorklistResponse(
        data=WorklistData(
            clients=client_responses,
            totalTasks=all_total_tasks,
            totalClients=total_clients,
        ),
        pagination=Pagination(
            page=page,
            pageSize=pageSize,
            totalPages=total_pages,
            totalResults=total_clients,
        ),
    )


@router.get("/api/worklist/filters", response_model=FilterResponse)
async def get_worklist_filters() -> FilterResponse:
    """Get available filter options."""
    clients = get_all_clients()
    filter_clients = [
        FilterClient(
            id=c.id,
            name=c.name,
            taskCount=c.task_count,
        )
        for c in clients
    ]
    return FilterResponse(clients=filter_clients)


# ============================================================
# Task Endpoints
# ============================================================


@router.patch("/api/tasks/{task_id}/status", response_model=TaskStatusUpdateResponse)
async def update_task_status_endpoint(
    task_id: str,
    body: TaskStatusUpdate,
) -> TaskStatusUpdateResponse:
    """Update task status."""
    task = get_task_by_id(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    updated_task = update_task_status(task_id, body.status)
    if not updated_task:
        raise HTTPException(status_code=500, detail="Failed to update task")

    return TaskStatusUpdateResponse(
        id=updated_task.id,
        status=updated_task.status,
        updatedAt=datetime.utcnow().isoformat() + "Z",
    )


# ============================================================
# User Endpoints
# ============================================================


@router.get("/api/user/profile", response_model=UserProfile)
async def get_user_profile_endpoint() -> UserProfile:
    """Get current user profile."""
    profile = get_user_profile()
    if not profile:
        raise HTTPException(status_code=404, detail="User profile not found")
    return profile


# ============================================================
# Chat Endpoints
# ============================================================


@router.get("/api/chats/recent", response_model=RecentChatsResponse)
async def get_recent_chats_endpoint() -> RecentChatsResponse:
    """Get recent chat sessions."""
    chats = get_recent_chats()
    return RecentChatsResponse(chats=chats)
