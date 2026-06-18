"""API route handlers."""
from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from src.database import get_store
from src.services import core
from src.schemas import (
    TaskListResponse, TaskResponse, TaskStatusUpdateRequest,
    ClientListResponse,
    ProjectListResponse, ProjectResponse, ProjectCreate, ProjectUpdate,
    ChatListResponse, ChatResponse, ChatDetailResponse, ChatCreate, MessageResponse, MessageCreate,
    AgentListResponse, AgentResponse, AgentDetailResponse, AgentCreate, AgentUpdate,
    AgentInstructionsRequest, AgentIntelligenceRequest, AgentKnowledgeRequest,
    AgentPreviewRequest, AgentPreviewResponse, AgentPublishRequest,
    FavoriteListResponse, FavoriteResponse, FavoriteCreate,
    NotificationListResponse, NotificationResponse,
    DashboardStatsResponse, ConnectorListResponse, ModelListResponse, FileResponse, UserProfileResponse
)

router = APIRouter()


# ============== Health ==============
@router.get("/health")
def health_check():
    """Health check endpoint."""
    return {"status": "healthy"}


# ============== Tasks ==============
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
    """Get worklist tasks."""
    return core.get_tasks(
        store, search=search, client_id=client_id, project_id=project_id,
        task_type=task_type, status=status, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    """Get task by ID."""
    result = core.get_task(store, task_id)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.patch("/tasks/{task_id}", response_model=TaskResponse)
def update_task_status(task_id: str, body: TaskStatusUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    """Update task status."""
    result = core.update_task_status(store, task_id, body.status)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


# ============== Clients ==============
@router.get("/clients", response_model=ClientListResponse)
def get_clients(
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """Get all clients."""
    return core.get_clients(store, search=search, page=page, page_size=page_size)


# ============== Projects ==============
@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    search: Optional[str] = Query(default=None),
    client_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: Optional[str] = Query(default="created_at"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """Get all projects."""
    return core.get_projects(
        store, search=search, client_id=client_id, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(body: ProjectCreate, store: dict[str, Any] = Depends(get_store)):
    """Create a new project."""
    client = store["clients"].get(body.client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return core.create_project(store, body)


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    """Get project by ID."""
    result = core.get_project(store, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(project_id: str, body: ProjectUpdate, store: dict[str, Any] = Depends(get_store)):
    """Update project."""
    result = core.update_project(store, project_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    """Delete project."""
    success = core.delete_project(store, project_id)
    if not success:
        raise HTTPException(status_code=404, detail="Project not found")
    return None


@router.patch("/projects/{project_id}/archive", response_model=ProjectResponse)
def archive_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    """Archive project."""
    result = core.archive_project(store, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


# ============== Chats ==============
@router.get("/chats", response_model=ChatListResponse)
def get_chats(
    search: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    is_archived: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """Get chat history."""
    return core.get_chats(
        store, search=search, project_id=project_id, is_archived=is_archived,
        page=page, page_size=page_size
    )


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(body: ChatCreate, store: dict[str, Any] = Depends(get_store)):
    """Create new chat session."""
    if body.project_id:
        project = store["projects"].get(body.project_id)
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")
    return core.create_chat(store, body)


@router.get("/chats/{chat_id}", response_model=ChatDetailResponse)
def get_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    """Get chat by ID."""
    result = core.get_chat_detail(store, chat_id)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    """Delete chat."""
    success = core.delete_chat(store, chat_id)
    if not success:
        raise HTTPException(status_code=404, detail="Chat not found")
    return None


@router.patch("/chats/{chat_id}/archive", response_model=ChatResponse)
def archive_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    """Archive chat."""
    result = core.archive_chat(store, chat_id)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.post("/chats/{chat_id}/messages", response_model=MessageResponse, status_code=201)
def send_message(chat_id: str, body: MessageCreate, store: dict[str, Any] = Depends(get_store)):
    """Send chat message."""
    chat = store["chats"].get(chat_id)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    if body.attachment_ids:
        for file_id in body.attachment_ids:
            if file_id not in store["files"]:
                raise HTTPException(status_code=404, detail=f"File {file_id} not found")
    return core.send_message(store, chat_id, body)


# ============== Agents ==============
@router.get("/agents", response_model=AgentListResponse)
def get_agents(
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    created_by_me: Optional[bool] = Query(default=None),
    sort_by: Optional[str] = Query(default="created_at"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """Get marketplace agents."""
    return core.get_agents(
        store, search=search, category=category, status=status,
        created_by_me=created_by_me, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )


@router.post("/agents", response_model=AgentResponse, status_code=201)
def create_agent(body: AgentCreate, store: dict[str, Any] = Depends(get_store)):
    """Create new agent."""
    return core.create_agent(store, body)


@router.get("/agents/{agent_id}", response_model=AgentDetailResponse)
def get_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    """Get agent by ID."""
    result = core.get_agent_detail(store, agent_id)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.put("/agents/{agent_id}", response_model=AgentDetailResponse)
def update_agent(agent_id: str, body: AgentUpdate, store: dict[str, Any] = Depends(get_store)):
    """Update agent."""
    agent = store["agents"].get(agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    if agent.get("status") == "Published":
        raise HTTPException(status_code=422, detail="Cannot update published agent")
    result = core.update_agent(store, agent_id, body)
    return result


@router.delete("/agents/{agent_id}", status_code=204)
def delete_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    """Delete agent."""
    agent = store["agents"].get(agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    if agent.get("status") == "Published":
        raise HTTPException(status_code=422, detail="Cannot delete published agent")
    core.delete_agent(store, agent_id)
    return None


@router.put("/agents/{agent_id}/instructions", response_model=AgentDetailResponse)
def update_agent_instructions(agent_id: str, body: AgentInstructionsRequest, store: dict[str, Any] = Depends(get_store)):
    """Update agent instructions."""
    agent = store["agents"].get(agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    if agent.get("status") == "Published":
        raise HTTPException(status_code=422, detail="Cannot update published agent")
    return core.update_agent_instructions(store, agent_id, body)


@router.put("/agents/{agent_id}/intelligence", response_model=AgentDetailResponse)
def update_agent_intelligence(agent_id: str, body: AgentIntelligenceRequest, store: dict[str, Any] = Depends(get_store)):
    """Update agent intelligence settings."""
    agent = store["agents"].get(agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    if agent.get("status") == "Published":
        raise HTTPException(status_code=422, detail="Cannot update published agent")
    if body.model_id and body.model_id not in store["models"]:
        raise HTTPException(status_code=404, detail="Model not found")
    if body.connector_ids:
        for cid in body.connector_ids:
            if cid not in store["connectors"]:
                raise HTTPException(status_code=404, detail=f"Connector {cid} not found")
    return core.update_agent_intelligence(store, agent_id, body)


@router.put("/agents/{agent_id}/knowledge", response_model=AgentDetailResponse)
def update_agent_knowledge(agent_id: str, body: AgentKnowledgeRequest, store: dict[str, Any] = Depends(get_store)):
    """Update agent knowledge base."""
    agent = store["agents"].get(agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    if agent.get("status") == "Published":
        raise HTTPException(status_code=422, detail="Cannot update published agent")
    if body.knowledge_file_ids:
        for fid in body.knowledge_file_ids:
            if fid not in store["files"]:
                raise HTTPException(status_code=404, detail=f"File {fid} not found")
    return core.update_agent_knowledge(store, agent_id, body)


@router.post("/agents/{agent_id}/preview", response_model=AgentPreviewResponse)
def preview_agent(agent_id: str, body: AgentPreviewRequest, store: dict[str, Any] = Depends(get_store)):
    """Preview agent response."""
    agent = store["agents"].get(agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return core.preview_agent(store, agent_id, body)


@router.post("/agents/{agent_id}/publish", response_model=AgentDetailResponse)
def publish_agent(agent_id: str, body: AgentPublishRequest, store: dict[str, Any] = Depends(get_store)):
    """Publish agent to marketplace."""
    agent = store["agents"].get(agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    if agent.get("status") == "Published":
        raise HTTPException(status_code=422, detail="Agent already published")
    return core.publish_agent(store, agent_id, body)


@router.post("/agents/{agent_id}/clone", response_model=AgentResponse, status_code=201)
def clone_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    """Clone an agent."""
    agent = store["agents"].get(agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return core.clone_agent(store, agent_id)


# ============== Favorites ==============
@router.get("/favorites", response_model=FavoriteListResponse)
def get_favorites(
    item_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """Get user favorites."""
    return core.get_favorites(store, item_type=item_type, page=page, page_size=page_size)


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(body: FavoriteCreate, store: dict[str, Any] = Depends(get_store)):
    """Add item to favorites."""
    collection_map = {"agent": "agents", "project": "projects", "chat": "chats"}
    collection = collection_map.get(body.item_type)
    if collection and body.item_id not in store[collection]:
        raise HTTPException(status_code=404, detail=f"{body.item_type.capitalize()} not found")
    for fav in store["favorites"].values():
        if fav.get("item_type") == body.item_type and fav.get("item_id") == body.item_id:
            raise HTTPException(status_code=422, detail="Already favorited")
    return core.add_favorite(store, body)


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(favorite_id: str, store: dict[str, Any] = Depends(get_store)):
    """Remove from favorites."""
    success = core.remove_favorite(store, favorite_id)
    if not success:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


# ============== Notifications ==============
@router.get("/notifications", response_model=NotificationListResponse)
def get_notifications(
    is_read: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """Get user notifications."""
    return core.get_notifications(store, is_read=is_read, page=page, page_size=page_size)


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
    count = core.mark_all_notifications_read(store)
    return {"updated_count": count}


# ============== Dashboard ==============
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    """Get dashboard statistics."""
    return core.get_dashboard_stats(store)


# ============== Connectors ==============
@router.get("/connectors", response_model=ConnectorListResponse)
def get_connectors(
    category: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    """Get available connectors."""
    return core.get_connectors(store, category=category)


# ============== Models ==============
@router.get("/models", response_model=ModelListResponse)
def get_models(store: dict[str, Any] = Depends(get_store)):
    """Get available AI models."""
    return core.get_models(store)


# ============== Files ==============
@router.post("/files/upload", response_model=FileResponse, status_code=201)
async def upload_file(
    file: UploadFile = File(...),
    purpose: Optional[str] = Form(default="attachment"),
    store: dict[str, Any] = Depends(get_store),
):
    """Upload a file."""
    content = await file.read()
    return core.upload_file(store, file.filename or "unnamed", file.content_type or "application/octet-stream", len(content), purpose)


# ============== User ==============
@router.get("/user/profile", response_model=UserProfileResponse)
def get_user_profile(store: dict[str, Any] = Depends(get_store)):
    """Get current user profile."""
    return core.get_user_profile(store)