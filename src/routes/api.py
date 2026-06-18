from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from src.database import get_store
from src.services import core
from src.schemas import (
    TaskListResponse, TaskResponse, TaskStatusUpdateRequest,
    ClientListResponse,
    ProjectListResponse, ProjectResponse, ProjectCreateRequest, ProjectUpdateRequest,
    AgentListResponse, AgentResponse, AgentCreateRequest, AgentUpdateRequest,
    AgentPreviewRequest, AgentPreviewResponse,
    KnowledgeFileResponse, KnowledgeFileListResponse,
    ChatListResponse, ChatResponse, ChatDetailResponse, ChatCreateRequest,
    ChatMessageRequest, ChatMessageResponse,
    MessageFeedbackRequest, MessageFeedbackResponse,
    FavoriteListResponse, FavoriteResponse, FavoriteCreateRequest,
    NotificationListResponse, NotificationResponse,
    ConnectorListResponse, AIModelListResponse, InstructionTemplateListResponse,
    GenerateInstructionsRequest, ImproveInstructionsRequest, GenerateInstructionsResponse,
    DashboardStatsResponse, GlobalSearchResponse,
)

router = APIRouter()

# Default user ID for demo purposes
DEFAULT_USER_ID = "550e8400-e29b-41d4-a716-446655440000"


# Health Check
@router.get("/health")
def health_check():
    return {"status": "healthy"}


# Tasks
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
def get_clients(store: dict[str, Any] = Depends(get_store)):
    return core.get_clients(store)


# Projects
@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    search: Optional[str] = Query(default=None),
    client_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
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
    client = store["clients"].get(body.client_id)
    if not client:
        raise HTTPException(status_code=400, detail="Client not found")
    return core.create_project(store, body)


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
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
def delete_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_project(store, project_id)
    if not success:
        raise HTTPException(status_code=404, detail="Project not found")
    return None


@router.patch("/projects/{project_id}/archive", response_model=ProjectResponse)
def archive_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.archive_project(store, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


# Agents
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
    return core.create_agent(store, DEFAULT_USER_ID, body)


@router.get("/agents/{agent_id}", response_model=AgentResponse)
def get_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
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
def delete_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_agent(store, agent_id)
    if not success:
        raise HTTPException(status_code=404, detail="Agent not found")
    return None


@router.patch("/agents/{agent_id}/publish", response_model=AgentResponse)
def publish_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.publish_agent(store, agent_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    if result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/agents/{agent_id}/clone", response_model=AgentResponse, status_code=201)
def clone_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.clone_agent(store, agent_id, DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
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


# Agent Knowledge
@router.post("/agents/{agent_id}/knowledge", response_model=KnowledgeFileResponse, status_code=201)
def upload_agent_knowledge(
    agent_id: str,
    file: UploadFile = File(...),
    store: dict[str, Any] = Depends(get_store),
):
    agent = store["agents"].get(agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    
    filename = file.filename or "unknown"
    ext = filename.split(".")[-1].upper() if "." in filename else ""
    if ext not in ["PDF", "DOCX", "CSV", "TXT"]:
        raise HTTPException(status_code=400, detail="Invalid file type. Allowed: PDF, DOCX, CSV, TXT")
    
    content = file.file.read()
    result = core.upload_agent_knowledge(store, agent_id, filename, ext, len(content))
    return result


@router.get("/agents/{agent_id}/knowledge", response_model=KnowledgeFileListResponse)
def get_agent_knowledge(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    agent = store["agents"].get(agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return core.get_agent_knowledge(store, agent_id)


@router.delete("/agents/{agent_id}/knowledge/{file_id}", status_code=204)
def delete_agent_knowledge(
    agent_id: str,
    file_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    agent = store["agents"].get(agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    success = core.delete_agent_knowledge(store, agent_id, file_id)
    if not success:
        raise HTTPException(status_code=404, detail="Knowledge file not found")
    return None


# Chats
@router.get("/chats", response_model=ChatListResponse)
def get_chats(
    project_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_chats(store, DEFAULT_USER_ID, project_id=project_id, page=page, page_size=page_size)


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(body: ChatCreateRequest, store: dict[str, Any] = Depends(get_store)):
    if body.agent_id and not store["agents"].get(body.agent_id):
        raise HTTPException(status_code=400, detail="Agent not found")
    if body.project_id and not store["projects"].get(body.project_id):
        raise HTTPException(status_code=400, detail="Project not found")
    return core.create_chat(store, DEFAULT_USER_ID, body)


@router.get("/chats/{chat_id}", response_model=ChatDetailResponse)
def get_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_chat(store, chat_id)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_chat(store, chat_id)
    if not success:
        raise HTTPException(status_code=404, detail="Chat not found")
    return None


@router.patch("/chats/{chat_id}/archive", response_model=ChatResponse)
def archive_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.archive_chat(store, chat_id)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.post("/chats/{chat_id}/messages", response_model=ChatMessageResponse, status_code=201)
def send_chat_message(
    chat_id: str,
    body: ChatMessageRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.send_chat_message(store, chat_id, body.content)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.post("/chats/{chat_id}/messages/{message_id}/feedback", response_model=MessageFeedbackResponse, status_code=201)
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


# Favorites
@router.get("/favorites", response_model=FavoriteListResponse)
def get_favorites(
    type: Optional[str] = Query(default="all"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_favorites(store, DEFAULT_USER_ID, item_type=type, page=page, page_size=page_size)


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(body: FavoriteCreateRequest, store: dict[str, Any] = Depends(get_store)):
    if body.item_type == "agent" and not store["agents"].get(body.item_id):
        raise HTTPException(status_code=400, detail="Agent not found")
    if body.item_type == "project" and not store["projects"].get(body.item_id):
        raise HTTPException(status_code=400, detail="Project not found")
    
    result = core.add_favorite(store, DEFAULT_USER_ID, body)
    if result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(favorite_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.remove_favorite(store, favorite_id)
    if not success:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


# Notifications
@router.get("/notifications", response_model=NotificationListResponse)
def get_notifications(
    unread_only: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_notifications(store, DEFAULT_USER_ID, unread_only=unread_only, page=page, page_size=page_size)


@router.patch("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(notification_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.mark_notification_read(store, notification_id)
    if not result:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.patch("/notifications/read-all")
def mark_all_notifications_read(store: dict[str, Any] = Depends(get_store)):
    count = core.mark_all_notifications_read(store, DEFAULT_USER_ID)
    return {"updated_count": count}


# Connectors
@router.get("/connectors", response_model=ConnectorListResponse)
def get_connectors(store: dict[str, Any] = Depends(get_store)):
    return core.get_connectors()


# AI Models
@router.get("/ai-models", response_model=AIModelListResponse)
def get_ai_models(store: dict[str, Any] = Depends(get_store)):
    return core.get_ai_models()


# Instruction Templates
@router.get("/instruction-templates", response_model=InstructionTemplateListResponse)
def get_instruction_templates(store: dict[str, Any] = Depends(get_store)):
    return core.get_instruction_templates()


@router.post("/instructions/generate", response_model=GenerateInstructionsResponse)
def generate_instructions(body: GenerateInstructionsRequest, store: dict[str, Any] = Depends(get_store)):
    return core.generate_instructions(body.agent_name, body.agent_description)


@router.post("/instructions/improve", response_model=GenerateInstructionsResponse)
def improve_instructions(body: ImproveInstructionsRequest, store: dict[str, Any] = Depends(get_store)):
    return core.improve_instructions(body.current_instructions)


# Dashboard
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store, DEFAULT_USER_ID)


# Global Search
@router.get("/global-search", response_model=GlobalSearchResponse)
def global_search(
    q: str = Query(..., min_length=2),
    store: dict[str, Any] = Depends(get_store),
):
    return core.global_search(store, DEFAULT_USER_ID, q)