from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from src.database import get_store
from src.services import core
from src.schemas import (
    NotificationListResponse, NotificationResponse,
    TaskListResponse, TaskResponse, TaskStatusUpdateRequest,
    ClientListResponse,
    ProjectListResponse, ProjectResponse, ProjectCreateRequest, ProjectUpdateRequest,
    ChatListResponse, ChatResponse, ChatCreateRequest, ChatDetailResponse,
    MessageResponse, MessageCreateRequest, MessageFeedbackRequest,
    AgentListResponse, AgentResponse, AgentCreateRequest, AgentUpdateRequest,
    AgentPreviewRequest, AgentPreviewResponse,
    KnowledgeFileListResponse, KnowledgeFileResponse,
    InstructionGenerateRequest, InstructionImproveRequest, InstructionGenerateResponse,
    ModelListResponse, ModelRecommendRequest, ModelRecommendResponse,
    FavoriteListResponse, FavoriteResponse, FavoriteCreateRequest,
    DashboardStatsResponse,
    ConnectorListResponse,
    UserProfileResponse,
    ArchiveListResponse, ArchiveResponse,
)

router = APIRouter()

# Default user ID for demo purposes
DEFAULT_USER_ID = "00000000-0000-0000-0000-000000000001"


# Notifications
@router.get("/notifications", response_model=NotificationListResponse)
def get_notifications(
    unread_only: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_notifications(store, DEFAULT_USER_ID, unread_only, page, page_size)


@router.patch("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(
    notification_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.mark_notification_read(store, notification_id)
    if not result:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.get("/notifications/count")
def get_notification_count(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_notification_count(store, DEFAULT_USER_ID)


# Tasks
@router.get("/tasks", response_model=TaskListResponse)
def get_tasks(
    search: Optional[str] = Query(default=None),
    client_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    task_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="assigned_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks(
        store, DEFAULT_USER_ID, search, client_id, project_id,
        task_type, status, sort_by, order, page, page_size
    )


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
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
    result = core.update_task_status(store, task_id, body.status)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


# Clients
@router.get("/clients", response_model=ClientListResponse)
def get_clients(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_clients(store)


# Projects
@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    search: Optional[str] = Query(default=None),
    client_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="updated_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(
        store, DEFAULT_USER_ID, search, client_id, status,
        sort_by, order, page, page_size
    )


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(
    body: ProjectCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_project(store, DEFAULT_USER_ID, body)


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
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
    result = core.update_project(store, project_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_project(store, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return None


@router.patch("/projects/{project_id}/archive", response_model=ProjectResponse)
def archive_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.archive_project(store, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


# Chats
@router.get("/chats", response_model=ChatListResponse)
def get_chats(
    project_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_chats(store, DEFAULT_USER_ID, project_id, page, page_size)


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(
    body: ChatCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_chat(store, DEFAULT_USER_ID, body)


@router.get("/chats/{chat_id}", response_model=ChatDetailResponse)
def get_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_chat(store, chat_id)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_chat(store, chat_id)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return None


@router.post("/chats/{chat_id}/messages", response_model=MessageResponse, status_code=201)
def send_message(
    chat_id: str,
    body: MessageCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.send_message(store, chat_id, body.content)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.post("/chats/{chat_id}/messages/{message_id}/feedback", response_model=MessageResponse)
def submit_message_feedback(
    chat_id: str,
    message_id: str,
    body: MessageFeedbackRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.submit_message_feedback(store, chat_id, message_id, body.feedback)
    if not result:
        raise HTTPException(status_code=404, detail="Message not found")
    return result


@router.post("/chats/{chat_id}/messages/{message_id}/copy")
def copy_message(
    chat_id: str,
    message_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.copy_message(store, chat_id, message_id)
    if not result:
        raise HTTPException(status_code=404, detail="Message not found")
    return {"success": True}


# Agents
@router.get("/agents", response_model=AgentListResponse)
def get_agents(
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    created_by_me: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_agents(
        store, DEFAULT_USER_ID, search, category, status,
        created_by_me, sort_by, order, page, page_size
    )


@router.post("/agents", response_model=AgentResponse, status_code=201)
def create_agent(
    body: AgentCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_agent(store, DEFAULT_USER_ID, body)


@router.get("/agents/{agent_id}", response_model=AgentResponse)
def get_agent(
    agent_id: str,
    store: dict[str, Any] = Depends(get_store),
):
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
    result = core.update_agent(store, agent_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.delete("/agents/{agent_id}", status_code=204)
def delete_agent(
    agent_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_agent(store, agent_id)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return None


@router.post("/agents/{agent_id}/publish", response_model=AgentResponse)
def publish_agent(
    agent_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.publish_agent(store, agent_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    if result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/agents/{agent_id}/preview", response_model=AgentPreviewResponse)
def preview_agent(
    agent_id: str,
    body: AgentPreviewRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.preview_agent(store, agent_id, body.message)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.post("/agents/{agent_id}/preview/clear")
def clear_agent_preview(
    agent_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.clear_agent_preview(store, agent_id)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return {"success": True}


# Agent Knowledge
@router.get("/agents/{agent_id}/knowledge", response_model=KnowledgeFileListResponse)
def get_agent_knowledge(
    agent_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_agent_knowledge(store, agent_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.post("/agents/{agent_id}/knowledge", response_model=KnowledgeFileResponse, status_code=201)
def upload_agent_knowledge(
    agent_id: str,
    file: UploadFile = File(...),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.upload_agent_knowledge(store, agent_id, file)
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    if result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/agents/{agent_id}/knowledge/{file_id}", status_code=204)
def delete_agent_knowledge(
    agent_id: str,
    file_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_agent_knowledge(store, agent_id, file_id)
    if not result:
        raise HTTPException(status_code=404, detail="Knowledge file not found")
    return None


# Instruction Generation
@router.post("/agents/instructions/generate", response_model=InstructionGenerateResponse)
def generate_agent_instructions(
    body: InstructionGenerateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.generate_agent_instructions(body)


@router.post("/agents/instructions/improve", response_model=InstructionGenerateResponse)
def improve_agent_instructions(
    body: InstructionImproveRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.improve_agent_instructions(body)


# Models
@router.get("/models", response_model=ModelListResponse)
def get_models(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_models(store)


@router.post("/models/recommend", response_model=ModelRecommendResponse)
def recommend_model(
    body: ModelRecommendRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.recommend_model(store, body.instructions)


# Favorites
@router.get("/favorites", response_model=FavoriteListResponse)
def get_favorites(
    type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_favorites(store, DEFAULT_USER_ID, type, page, page_size)


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(
    body: FavoriteCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.add_favorite(store, DEFAULT_USER_ID, body)
    if result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(
    favorite_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.remove_favorite(store, favorite_id)
    if not result:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


# Dashboard
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store, DEFAULT_USER_ID)


# Connectors
@router.get("/connectors", response_model=ConnectorListResponse)
def get_connectors(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_connectors(store)


# User Profile
@router.get("/user/profile", response_model=UserProfileResponse)
def get_user_profile(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_user_profile(store, DEFAULT_USER_ID)


# Archives
@router.get("/archives", response_model=ArchiveListResponse)
def get_archives(
    type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_archives(store, DEFAULT_USER_ID, type, page, page_size)


@router.post("/archives/{archive_id}/restore", response_model=ArchiveResponse)
def restore_archive(
    archive_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.restore_archive(store, archive_id)
    if not result:
        raise HTTPException(status_code=404, detail="Archive not found")
    return result