"""API route handlers."""
from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from src.database import get_store
from src.services import core
from src.schemas import (
    TaskListResponse, TaskResponse, TaskStatusUpdateRequest,
    ClientListResponse,
    ProjectListResponse, ProjectResponse, ProjectCreateRequest, ProjectUpdateRequest,
    AgentListResponse, AgentResponse, AgentCreateRequest, AgentUpdateRequest,
    KnowledgeFileListResponse, KnowledgeFileResponse,
    ChatMessageRequest, ChatMessageResponse,
    GenerateInstructionsRequest, GenerateInstructionsResponse,
    AIModelListResponse,
    ChatListResponse, ChatResponse, ChatDetailResponse, ChatCreateRequest,
    FavoriteListResponse, FavoriteResponse, FavoriteCreateRequest,
    NotificationListResponse, NotificationResponse,
    DashboardStatsResponse,
    ConnectorListResponse,
    UserProfileResponse,
)

router = APIRouter()

# Default user ID for simulating authenticated user
DEFAULT_USER_ID = "00000000-0000-0000-0000-000000000001"


# Task Routes
@router.get("/tasks", response_model=TaskListResponse)
def get_tasks(
    search: Optional[str] = Query(default=None),
    client_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    task_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: Optional[str] = Query(default="assigned_at"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List worklist tasks."""
    return core.get_tasks(
        store,
        user_id=DEFAULT_USER_ID,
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
def get_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    """Get task details."""
    result = core.get_task(store, task_id)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.patch("/tasks/{task_id}", response_model=TaskResponse)
def update_task_status(
    task_id: str,
    body: TaskStatusUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Update task status."""
    result = core.update_task_status(store, task_id, body.status)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


# Client Routes
@router.get("/clients", response_model=ClientListResponse)
def get_clients(
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List clients."""
    return core.get_clients(store, search=search, page=page, page_size=page_size)


# Project Routes
@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    search: Optional[str] = Query(default=None),
    client_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List projects."""
    return core.get_projects(
        store,
        search=search,
        client_id=client_id,
        status=status,
        page=page,
        page_size=page_size,
    )


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(body: ProjectCreateRequest, store: dict[str, Any] = Depends(get_store)):
    """Create a new project."""
    result = core.create_project(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    """Get project details."""
    result = core.get_project(store, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: str,
    body: ProjectUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Update project."""
    result = core.update_project(store, project_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    """Delete project."""
    if not core.delete_project(store, project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    return None


# Agent Routes
@router.get("/agents", response_model=AgentListResponse)
def get_agents(
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    model: Optional[str] = Query(default=None),
    sort_by: Optional[str] = Query(default="created_at"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List AI agents."""
    return core.get_agents(
        store,
        search=search,
        category=category,
        status=status,
        model=model,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/agents", response_model=AgentResponse, status_code=201)
def create_agent(body: AgentCreateRequest, store: dict[str, Any] = Depends(get_store)):
    """Create a new AI agent."""
    return core.create_agent(store, DEFAULT_USER_ID, body)


@router.get("/agents/{agent_id}", response_model=AgentResponse)
def get_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    """Get agent details."""
    result = core.get_agent(store, agent_id)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.put("/agents/{agent_id}", response_model=AgentResponse)
def update_agent(
    agent_id: str,
    body: AgentUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Update agent."""
    result = core.update_agent(store, agent_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.delete("/agents/{agent_id}", status_code=204)
def delete_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    """Delete agent."""
    if not core.delete_agent(store, agent_id):
        raise HTTPException(status_code=404, detail="Agent not found")
    return None


@router.post("/agents/{agent_id}/publish", response_model=AgentResponse)
def publish_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    """Publish agent to marketplace."""
    result = core.publish_agent(store, agent_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    if result == "invalid_status":
        raise HTTPException(status_code=422, detail="Agent cannot be published - already published or archived")
    return result


@router.post("/agents/{agent_id}/knowledge", response_model=KnowledgeFileResponse, status_code=201)
async def upload_agent_knowledge(
    agent_id: str,
    file: UploadFile = File(...),
    store: dict[str, Any] = Depends(get_store),
):
    """Upload knowledge file to agent."""
    result = await core.upload_agent_knowledge(store, agent_id, file)
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    if result == "invalid_type":
        raise HTTPException(status_code=422, detail="Invalid file type. Allowed: PDF, DOCX, CSV, TXT")
    return result


@router.get("/agents/{agent_id}/knowledge", response_model=KnowledgeFileListResponse)
def get_agent_knowledge_files(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    """List agent knowledge files."""
    result = core.get_agent_knowledge_files(store, agent_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.delete("/agents/{agent_id}/knowledge/{file_id}", status_code=204)
def delete_agent_knowledge_file(
    agent_id: str,
    file_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete knowledge file."""
    result = core.delete_agent_knowledge_file(store, agent_id, file_id)
    if not result:
        raise HTTPException(status_code=404, detail="Knowledge file not found")
    return None


@router.post("/agents/{agent_id}/chat", response_model=ChatMessageResponse)
def chat_with_agent(
    agent_id: str,
    body: ChatMessageRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Send message to agent."""
    result = core.chat_with_agent(store, agent_id, body.message, body.chat_id, DEFAULT_USER_ID)
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.post("/agents/{agent_id}/generate-instructions", response_model=GenerateInstructionsResponse)
def generate_agent_instructions(
    agent_id: str,
    body: GenerateInstructionsRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Generate instructions with AI."""
    result = core.generate_agent_instructions(
        store, agent_id, body.template, body.current_instructions, body.action
    )
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


# Models Routes
@router.get("/models", response_model=AIModelListResponse)
def get_ai_models(store: dict[str, Any] = Depends(get_store)):
    """List available AI models."""
    return core.get_ai_models()


# Chat Routes
@router.get("/chats", response_model=ChatListResponse)
def get_chats(
    project_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List chat sessions."""
    return core.get_chats(
        store,
        user_id=DEFAULT_USER_ID,
        project_id=project_id,
        page=page,
        page_size=page_size,
    )


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(body: ChatCreateRequest, store: dict[str, Any] = Depends(get_store)):
    """Create new chat session."""
    result = core.create_chat(store, DEFAULT_USER_ID, body)
    if result == "project_not_found":
        raise HTTPException(status_code=404, detail="Project not found")
    if result == "agent_not_found":
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.get("/chats/{chat_id}", response_model=ChatDetailResponse)
def get_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    """Get chat details with messages."""
    result = core.get_chat(store, chat_id)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    """Delete chat session."""
    if not core.delete_chat(store, chat_id):
        raise HTTPException(status_code=404, detail="Chat not found")
    return None


@router.post("/chats/{chat_id}/archive", response_model=ChatResponse)
def archive_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    """Archive chat session."""
    result = core.archive_chat(store, chat_id)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


# Favorite Routes
@router.get("/favorites", response_model=FavoriteListResponse)
def get_favorites(
    type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List favorite items."""
    return core.get_favorites(
        store,
        user_id=DEFAULT_USER_ID,
        item_type=type,
        page=page,
        page_size=page_size,
    )


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(body: FavoriteCreateRequest, store: dict[str, Any] = Depends(get_store)):
    """Add item to favorites."""
    result = core.add_favorite(store, DEFAULT_USER_ID, body.item_type, body.item_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Item not found")
    if result == "duplicate":
        raise HTTPException(status_code=422, detail="Item already in favorites")
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(favorite_id: str, store: dict[str, Any] = Depends(get_store)):
    """Remove item from favorites."""
    if not core.remove_favorite(store, favorite_id):
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


# Notification Routes
@router.get("/notifications", response_model=NotificationListResponse)
def get_notifications(
    unread_only: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List notifications."""
    return core.get_notifications(
        store,
        user_id=DEFAULT_USER_ID,
        unread_only=unread_only,
        page=page,
        page_size=page_size,
    )


@router.patch("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(notification_id: str, store: dict[str, Any] = Depends(get_store)):
    """Mark notification as read."""
    result = core.mark_notification_read(store, notification_id)
    if not result:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.patch("/notifications/read-all")
def mark_all_notifications_read(store: dict[str, Any] = Depends(get_store)):
    """Mark all notifications as read."""
    count = core.mark_all_notifications_read(store, DEFAULT_USER_ID)
    return {"updated_count": count}


# Dashboard Routes
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    """Get dashboard statistics."""
    return core.get_dashboard_stats(store, DEFAULT_USER_ID)


# Connector Routes
@router.get("/connectors", response_model=ConnectorListResponse)
def get_connectors(store: dict[str, Any] = Depends(get_store)):
    """List available connectors."""
    return core.get_connectors()


# User Profile Routes
@router.get("/user/profile", response_model=UserProfileResponse)
def get_user_profile(store: dict[str, Any] = Depends(get_store)):
    """Get current user profile."""
    return core.get_user_profile(store, DEFAULT_USER_ID)