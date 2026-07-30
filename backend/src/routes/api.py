"""API routes for AIRE Worklist."""

import math
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    Chat,
    ChatCreate,
    ChatListResponse,
    ProjectListResponse,
    TaskStatusUpdate,
    UserProfile,
    WorklistResponse,
    WorklistTaskResponse,
)
from src.services.core import (
    create_chat,
    get_current_user,
    get_projects,
    get_recent_chats,
    get_task_by_id,
    get_worklist_tasks,
    update_task_status,
)

router = APIRouter()


@router.get("/api/health")
async def health_check() -> dict:
    """Health check endpoint."""
    return {"status": "healthy", "service": "aire-worklist"}


@router.get("/api/v1/worklist", response_model=WorklistResponse)
async def get_worklist(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    search: Optional[str] = Query(None),
) -> WorklistResponse:
    """Get paginated worklist tasks."""
    items, total = get_worklist_tasks(page=page, limit=limit, search=search)
    total_pages = math.ceil(total / limit) if total > 0 else 1
    
    return WorklistResponse(
        items=items,
        total=total,
        page=page,
        limit=limit,
        total_pages=total_pages,
    )


@router.patch("/api/v1/worklist/{task_id}/status", response_model=WorklistTaskResponse)
async def update_worklist_task_status(
    task_id: str,
    status_update: TaskStatusUpdate,
) -> WorklistTaskResponse:
    """Update task status."""
    task = get_task_by_id(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    updated_task = update_task_status(task_id, status_update.status)
    if not updated_task:
        raise HTTPException(status_code=500, detail="Failed to update task")
    
    return updated_task


@router.get("/api/v1/users/me", response_model=UserProfile)
async def get_current_user_profile() -> UserProfile:
    """Get current user profile."""
    user = get_current_user()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return UserProfile(
        id=user.id,
        name=user.name,
        role=user.role,
        email=user.email,
        avatar_url=None,
    )


@router.get("/api/v1/chats/recent", response_model=ChatListResponse)
async def get_recent_chat_list(
    limit: int = Query(5, ge=1, le=20),
) -> ChatListResponse:
    """Get recent chats."""
    chats = get_recent_chats(limit=limit)
    return ChatListResponse(items=chats, total=len(chats))


@router.post("/api/v1/chats", response_model=Chat, status_code=201)
async def create_new_chat(chat_create: ChatCreate) -> Chat:
    """Create a new chat."""
    user = get_current_user()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return create_chat(chat_create, user.id)


@router.get("/api/v1/projects", response_model=ProjectListResponse)
async def get_project_list(
    favorites: Optional[bool] = Query(None),
) -> ProjectListResponse:
    """Get projects."""
    projects = get_projects(favorites=favorites)
    return ProjectListResponse(items=projects, total=len(projects))
