from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from typing import Any, List, Optional

from src.database import get_store
from src.schemas import (
    FAQCreate, FAQUpdate, FAQResponse, FAQListResponse,
    SupportGuideCreate, SupportGuideUpdate, SupportGuideResponse, SupportGuideListResponse,
    ClientListResponse,
    ProjectCreate, ProjectUpdate, ProjectResponse, ProjectListResponse,
    TaskStatusUpdateRequest, TaskResponse, TaskListResponse,
    AIModelListResponse,
    AgentCreate, AgentUpdate, AgentResponse, AgentListResponse,
    KnowledgeFileResponse, KnowledgeFileListResponse,
    AgentPreviewRequest, AgentPreviewResponse,
    ChatCreateRequest, ChatUpdateRequest, ChatResponse, ChatDetailResponse, ChatListResponse,
    ChatMessageRequest, ChatMessageResponse,
    MessageFeedbackRequest, MessageFeedbackResponse,
    FavoriteCreateRequest, FavoriteResponse, FavoriteListResponse,
    NotificationResponse, NotificationListResponse,
    DashboardStatsResponse,
    MarketplaceAgentListResponse,
    ConnectorListResponse,
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def health_check():
    return {"status": "healthy"}


# FAQ Routes
@router.get("/faqs", response_model=FAQListResponse)
def get_faqs(
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    is_published: Optional[bool] = Query(default=None),
    sort_by: Optional[str] = Query(default="created_at"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_faqs(store, search=search, category=category, is_published=is_published,
                         sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/faqs", response_model=FAQResponse, status_code=201)
def create_faq(body: FAQCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_faq(store, body)


@router.get("/faqs/{id}", response_model=FAQResponse)
def get_faq(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_faq(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="FAQ not found")
    return result


@router.put("/faqs/{id}", response_model=FAQResponse)
def update_faq(id: str, body: FAQUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_faq(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="FAQ not found")
    return result


@router.delete("/faqs/{id}", status_code=204)
def delete_faq(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_faq(store, id):
        raise HTTPException(status_code=404, detail="FAQ not found")
    return None


# Support Guide Routes
@router.get("/support-guides", response_model=SupportGuideListResponse)
def get_support_guides(
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    difficulty: Optional[str] = Query(default=None),
    is_published: Optional[bool] = Query(default=None),
    sort_by: Optional[str] = Query(default="created_at"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_support_guides(store, search=search, category=category, difficulty=difficulty,
                                   is_published=is_published, sort_by=sort_by, order=order,
                                   page=page, page_size=page_size)


@router.post("/support-guides", response_model=SupportGuideResponse, status_code=201)
def create_support_guide(body: SupportGuideCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_support_guide(store, body)


@router.get("/support-guides/{id}", response_model=SupportGuideResponse)
def get_support_guide(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_support_guide(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Support guide not found")
    return result


@router.put("/support-guides/{id}", response_model=SupportGuideResponse)
def update_support_guide(id: str, body: SupportGuideUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_support_guide(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Support guide not found")
    return result


@router.delete("/support-guides/{id}", status_code=204)
def delete_support_guide(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_support_guide(store, id):
        raise HTTPException(status_code=404, detail="Support guide not found")
    return None


# Client Routes
@router.get("/clients", response_model=ClientListResponse)
def get_clients(
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_clients(store, search=search, page=page, page_size=page_size)


# Project Routes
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
    return core.get_projects(store, search=search, client_id=client_id, status=status,
                             sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(body: ProjectCreate, store: dict[str, Any] = Depends(get_store)):
    client = store["clients"].get(body.client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return core.create_project(store, body)


@router.get("/projects/{id}", response_model=ProjectResponse)
def get_project(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_project(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.put("/projects/{id}", response_model=ProjectResponse)
def update_project(id: str, body: ProjectUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_project(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.delete("/projects/{id}", status_code=204)
def delete_project(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_project(store, id):
        raise HTTPException(status_code=404, detail="Project not found")
    return None


# Task Routes
@router.get("/tasks", response_model=TaskListResponse)
def get_tasks(
    search: Optional[str] = Query(default=None),
    client_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    task_type: List[str] = Query(default=[]),
    status: List[str] = Query(default=[]),
    sort_by: Optional[str] = Query(default="assigned_at"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks(store, search=search, client_id=client_id, project_id=project_id,
                          task_type=task_type or None, status=status or None,
                          sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.get("/tasks/{id}", response_model=TaskResponse)
def get_task(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_task(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.patch("/tasks/{id}", response_model=TaskResponse)
def update_task_status(id: str, body: TaskStatusUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_task_status(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


# AI Model Routes
@router.get("/models", response_model=AIModelListResponse)
def get_ai_models(store: dict[str, Any] = Depends(get_store)):
    return core.get_ai_models(store)


# Agent Routes
@router.get("/agents", response_model=AgentListResponse)
def get_agents(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: Optional[str] = Query(default="created_at"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_agents(store, search=search, status=status, sort_by=sort_by,
                           order=order, page=page, page_size=page_size)


@router.post("/agents", response_model=AgentResponse, status_code=201)
def create_agent(body: AgentCreate, store: dict[str, Any] = Depends(get_store)):
    if body.model_id and not store["ai_models"].get(body.model_id):
        raise HTTPException(status_code=404, detail="AI Model not found")
    return core.create_agent(store, body)


@router.get("/agents/{id}", response_model=AgentResponse)
def get_agent(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_agent(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.put("/agents/{id}", response_model=AgentResponse)
def update_agent(id: str, body: AgentUpdate, store: dict[str, Any] = Depends(get_store)):
    if body.model_id and not store["ai_models"].get(body.model_id):
        raise HTTPException(status_code=404, detail="AI Model not found")
    result = core.update_agent(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.delete("/agents/{id}", status_code=204)
def delete_agent(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_agent(store, id):
        raise HTTPException(status_code=404, detail="Agent not found")
    return None


@router.post("/agents/{id}/publish", response_model=AgentResponse)
def publish_agent(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.publish_agent(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    if result == "incomplete":
        raise HTTPException(status_code=422, detail="Agent requires name, instructions, and model_id to publish")
    return result


@router.post("/agents/{id}/knowledge", response_model=KnowledgeFileResponse, status_code=201)
async def upload_agent_knowledge(id: str, file: UploadFile = File(...), store: dict[str, Any] = Depends(get_store)):
    agent = store["agents"].get(id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    
    allowed_types = [".pdf", ".docx", ".csv", ".txt"]
    file_ext = "." + file.filename.split(".")[-1].lower() if "." in file.filename else ""
    if file_ext not in allowed_types:
        raise HTTPException(status_code=422, detail="File type not allowed. Allowed: PDF, DOCX, CSV, TXT")
    
    content = await file.read()
    return core.upload_agent_knowledge(store, id, file.filename, file_ext[1:], len(content))


@router.get("/agents/{id}/knowledge", response_model=KnowledgeFileListResponse)
def get_agent_knowledge_files(id: str, store: dict[str, Any] = Depends(get_store)):
    agent = store["agents"].get(id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return core.get_agent_knowledge_files(store, id)


@router.delete("/agents/{agent_id}/knowledge/{file_id}", status_code=204)
def delete_agent_knowledge_file(agent_id: str, file_id: str, store: dict[str, Any] = Depends(get_store)):
    agent = store["agents"].get(agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    if not core.delete_agent_knowledge_file(store, agent_id, file_id):
        raise HTTPException(status_code=404, detail="Knowledge file not found")
    return None


@router.post("/agents/{id}/preview", response_model=AgentPreviewResponse)
def preview_agent_chat(id: str, body: AgentPreviewRequest, store: dict[str, Any] = Depends(get_store)):
    agent = store["agents"].get(id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return core.preview_agent_chat(store, id, body.message)


# Chat Routes
@router.get("/chats", response_model=ChatListResponse)
def get_chats(
    search: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    is_archived: Optional[bool] = Query(default=None),
    sort_by: Optional[str] = Query(default="updated_at"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_chats(store, search=search, project_id=project_id, is_archived=is_archived,
                          sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(body: ChatCreateRequest, store: dict[str, Any] = Depends(get_store)):
    if body.project_id and not store["projects"].get(body.project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    if body.agent_id and not store["agents"].get(body.agent_id):
        raise HTTPException(status_code=404, detail="Agent not found")
    return core.create_chat(store, body)


@router.get("/chats/{id}", response_model=ChatDetailResponse)
def get_chat(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_chat_detail(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.patch("/chats/{id}", response_model=ChatResponse)
def update_chat(id: str, body: ChatUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_chat(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.delete("/chats/{id}", status_code=204)
def delete_chat(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_chat(store, id):
        raise HTTPException(status_code=404, detail="Chat not found")
    return None


@router.post("/chats/{id}/messages", response_model=ChatMessageResponse, status_code=201)
def send_chat_message(id: str, body: ChatMessageRequest, store: dict[str, Any] = Depends(get_store)):
    chat = store["chats"].get(id)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return core.send_chat_message(store, id, body.content)


@router.post("/chats/{chat_id}/messages/{message_id}/feedback", response_model=MessageFeedbackResponse)
def submit_message_feedback(chat_id: str, message_id: str, body: MessageFeedbackRequest, store: dict[str, Any] = Depends(get_store)):
    chat = store["chats"].get(chat_id)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    result = core.submit_message_feedback(store, chat_id, message_id, body.feedback)
    if not result:
        raise HTTPException(status_code=404, detail="Message not found")
    return result


# Favorite Routes
@router.get("/favorites", response_model=FavoriteListResponse)
def get_favorites(
    type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_favorites(store, item_type=type, page=page, page_size=page_size)


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(body: FavoriteCreateRequest, store: dict[str, Any] = Depends(get_store)):
    # Verify item exists
    type_to_collection = {"project": "projects", "chat": "chats", "agent": "agents"}
    collection = type_to_collection.get(body.item_type)
    if not collection or not store[collection].get(body.item_id):
        raise HTTPException(status_code=422, detail=f"{body.item_type.capitalize()} not found")
    
    result = core.add_favorite(store, body)
    if result == "duplicate":
        raise HTTPException(status_code=422, detail="Item already in favorites")
    return result


@router.delete("/favorites/{id}", status_code=204)
def remove_favorite(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.remove_favorite(store, id):
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


# Notification Routes
@router.get("/notifications", response_model=NotificationListResponse)
def get_notifications(
    is_read: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_notifications(store, is_read=is_read, page=page, page_size=page_size)


@router.patch("/notifications/{id}/read", response_model=NotificationResponse)
def mark_notification_read(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.mark_notification_read(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.patch("/notifications/read-all")
def mark_all_notifications_read(store: dict[str, Any] = Depends(get_store)):
    return core.mark_all_notifications_read(store)


# Dashboard Routes
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)


# Marketplace Routes
@router.get("/marketplace/agents", response_model=MarketplaceAgentListResponse)
def get_marketplace_agents(
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    sort_by: Optional[str] = Query(default="created_at"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_marketplace_agents(store, search=search, category=category,
                                       sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/marketplace/agents/{id}/install", response_model=AgentResponse, status_code=201)
def install_marketplace_agent(id: str, store: dict[str, Any] = Depends(get_store)):
    marketplace_agent = store["marketplace_agents"].get(id)
    if not marketplace_agent:
        raise HTTPException(status_code=404, detail="Marketplace agent not found")
    return core.install_marketplace_agent(store, id)


# Connector Routes
@router.get("/connectors", response_model=ConnectorListResponse)
def get_connectors(store: dict[str, Any] = Depends(get_store)):
    return core.get_connectors(store)