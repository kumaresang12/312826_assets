from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from src.database import get_store
from src.services import core
from src.schemas import (
    ProjectCreate, ProjectUpdate, ProjectResponse, ProjectListResponse,
    ChatCreate, ChatUpdate, ChatResponse, ChatDetailResponse, ChatListResponse,
    MessageCreate, MessagePairResponse, MessageFeedbackUpdate, MessageResponse,
    AgentCreate, AgentUpdate, AgentResponse, AgentListResponse,
    AgentPreviewRequest, AgentPreviewResponse,
    GenerateInstructionsRequest, ImproveInstructionsRequest, GenerateInstructionsResponse,
    InstructionTemplateResponse, AIModelResponse,
    ModelRecommendationRequest, ModelRecommendationResponse,
    KnowledgeFileResponse, KnowledgeFileListResponse,
    FavoriteCreate, FavoriteResponse, FavoriteListResponse,
    MarketplaceAgentResponse, MarketplaceAgentListResponse,
    WorklistItemCreate, WorklistItemUpdate, WorklistItemResponse, WorklistItemListResponse,
    WorklistItemStatusUpdate,
    NotificationResponse, NotificationListResponse,
    ConnectorResponse, ConnectorConnectRequest,
    DashboardStatsResponse, GlobalSearchResponse, UserResponse
)

router = APIRouter()


# Health
@router.get("/health")
def health_check():
    return {"status": "healthy"}


# Users
@router.get("/users/me", response_model=UserResponse)
def get_current_user(store: dict[str, Any] = Depends(get_store)):
    user = core.get_current_user(store)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


# Projects
@router.get("/projects", response_model=ProjectListResponse)
def list_projects(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_projects(store, search=search, status=status, sort_by=sort_by,
                             order=order, page=page, page_size=page_size)


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(body: ProjectCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_project(store, body)


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    project = core.get_project(store, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(project_id: str, body: ProjectUpdate, store: dict[str, Any] = Depends(get_store)):
    project = core.update_project(store, project_id, body)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_project(store, project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    return None


@router.patch("/projects/{project_id}/archive", response_model=ProjectResponse)
def archive_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    project = core.archive_project(store, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


# Chats
@router.get("/chats", response_model=ChatListResponse)
def list_chats(
    search: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    is_archived: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="updated_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_chats(store, search=search, project_id=project_id, is_archived=is_archived,
                          sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(body: ChatCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_chat(store, body)


@router.get("/chats/{chat_id}", response_model=ChatDetailResponse)
def get_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    chat = core.get_chat(store, chat_id)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


@router.put("/chats/{chat_id}", response_model=ChatResponse)
def update_chat(chat_id: str, body: ChatUpdate, store: dict[str, Any] = Depends(get_store)):
    chat = core.update_chat(store, chat_id, body)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_chat(store, chat_id):
        raise HTTPException(status_code=404, detail="Chat not found")
    return None


@router.patch("/chats/{chat_id}/archive", response_model=ChatResponse)
def archive_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    chat = core.archive_chat(store, chat_id)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


# Messages
@router.post("/chats/{chat_id}/messages", response_model=MessagePairResponse, status_code=201)
def send_message(chat_id: str, body: MessageCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.send_message(store, chat_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.patch("/chats/{chat_id}/messages/{message_id}/feedback", response_model=MessageResponse)
def update_message_feedback(chat_id: str, message_id: str, body: MessageFeedbackUpdate,
                            store: dict[str, Any] = Depends(get_store)):
    message = core.update_message_feedback(store, chat_id, message_id, body)
    if not message:
        raise HTTPException(status_code=404, detail="Message not found")
    return message


@router.post("/chats/{chat_id}/messages/{message_id}/copy")
def copy_message(chat_id: str, message_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.copy_message(store, chat_id, message_id)
    if not result:
        raise HTTPException(status_code=404, detail="Message not found")
    return result


# Agents
@router.get("/agents", response_model=AgentListResponse)
def list_agents(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_agents(store, search=search, status=status, sort_by=sort_by,
                           order=order, page=page, page_size=page_size)


@router.post("/agents", response_model=AgentResponse, status_code=201)
def create_agent(body: AgentCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_agent(store, body)


@router.get("/agents/{agent_id}", response_model=AgentResponse)
def get_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    agent = core.get_agent(store, agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent


@router.put("/agents/{agent_id}", response_model=AgentResponse)
def update_agent(agent_id: str, body: AgentUpdate, store: dict[str, Any] = Depends(get_store)):
    agent = core.update_agent(store, agent_id, body)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent


@router.delete("/agents/{agent_id}", status_code=204)
def delete_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_agent(store, agent_id):
        raise HTTPException(status_code=404, detail="Agent not found")
    return None


@router.patch("/agents/{agent_id}/publish", response_model=AgentResponse)
def publish_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.publish_agent(store, agent_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


@router.post("/agents/{agent_id}/preview", response_model=AgentPreviewResponse)
def preview_agent(agent_id: str, body: AgentPreviewRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.preview_agent(store, agent_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.delete("/agents/{agent_id}/preview/clear", status_code=204)
def clear_agent_preview(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.clear_agent_preview(store, agent_id):
        raise HTTPException(status_code=404, detail="Agent not found")
    return None


# Instructions
@router.post("/agents/instructions/generate", response_model=GenerateInstructionsResponse)
def generate_agent_instructions(body: GenerateInstructionsRequest, store: dict[str, Any] = Depends(get_store)):
    return core.generate_agent_instructions(store, body)


@router.post("/agents/instructions/improve", response_model=GenerateInstructionsResponse)
def improve_agent_instructions(body: ImproveInstructionsRequest, store: dict[str, Any] = Depends(get_store)):
    return core.improve_agent_instructions(store, body)


# Instruction Templates
@router.get("/instruction-templates", response_model=List[InstructionTemplateResponse])
def list_instruction_templates(store: dict[str, Any] = Depends(get_store)):
    return core.get_instruction_templates(store)


@router.get("/instruction-templates/{template_id}", response_model=InstructionTemplateResponse)
def get_instruction_template(template_id: str, store: dict[str, Any] = Depends(get_store)):
    template = core.get_instruction_template(store, template_id)
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    return template


# AI Models
@router.get("/ai-models", response_model=List[AIModelResponse])
def list_ai_models(store: dict[str, Any] = Depends(get_store)):
    return core.get_ai_models(store)


@router.post("/ai-models/{model_id}/recommend", response_model=ModelRecommendationResponse)
def get_model_recommendation(model_id: str, body: ModelRecommendationRequest,
                             store: dict[str, Any] = Depends(get_store)):
    result = core.get_model_recommendation(store, model_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Model not found")
    return result


# Knowledge Files
@router.get("/knowledge-files", response_model=KnowledgeFileListResponse)
def list_knowledge_files(
    agent_id: str = Query(...),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_knowledge_files(store, agent_id=agent_id, page=page, page_size=page_size)


@router.post("/knowledge-files", response_model=KnowledgeFileResponse, status_code=201)
def upload_knowledge_file(
    agent_id: str = Form(...),
    file: UploadFile = File(...),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.upload_knowledge_file(store, agent_id, file)
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


@router.delete("/knowledge-files/{file_id}", status_code=204)
def delete_knowledge_file(file_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_knowledge_file(store, file_id):
        raise HTTPException(status_code=404, detail="File not found")
    return None


# Favorites
@router.get("/favorites", response_model=FavoriteListResponse)
def list_favorites(
    entity_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_favorites(store, entity_type=entity_type, page=page, page_size=page_size)


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(body: FavoriteCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.add_favorite(store, body)
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(favorite_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.remove_favorite(store, favorite_id):
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


# Marketplace
@router.get("/marketplace/agents", response_model=MarketplaceAgentListResponse)
def list_marketplace_agents(
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    sort_by: str = Query(default="popularity"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_marketplace_agents(store, search=search, category=category,
                                        sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.get("/marketplace/agents/{agent_id}", response_model=MarketplaceAgentResponse)
def get_marketplace_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    agent = core.get_marketplace_agent(store, agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Marketplace agent not found")
    return agent


@router.post("/marketplace/agents/{agent_id}/install", response_model=AgentResponse, status_code=201)
def install_marketplace_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.install_marketplace_agent(store, agent_id)
    if not result:
        raise HTTPException(status_code=404, detail="Marketplace agent not found")
    return result


# Worklist
@router.get("/worklist", response_model=WorklistItemListResponse)
def list_worklist_items(
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    sort_by: str = Query(default="due_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_worklist_items(store, status=status, priority=priority,
                                    sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/worklist", response_model=WorklistItemResponse, status_code=201)
def create_worklist_item(body: WorklistItemCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_worklist_item(store, body)


@router.get("/worklist/{item_id}", response_model=WorklistItemResponse)
def get_worklist_item(item_id: str, store: dict[str, Any] = Depends(get_store)):
    item = core.get_worklist_item(store, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Worklist item not found")
    return item


@router.put("/worklist/{item_id}", response_model=WorklistItemResponse)
def update_worklist_item(item_id: str, body: WorklistItemUpdate, store: dict[str, Any] = Depends(get_store)):
    item = core.update_worklist_item(store, item_id, body)
    if not item:
        raise HTTPException(status_code=404, detail="Worklist item not found")
    return item


@router.delete("/worklist/{item_id}", status_code=204)
def delete_worklist_item(item_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_worklist_item(store, item_id):
        raise HTTPException(status_code=404, detail="Worklist item not found")
    return None


@router.patch("/worklist/{item_id}/status", response_model=WorklistItemResponse)
def update_worklist_item_status(item_id: str, body: WorklistItemStatusUpdate,
                                 store: dict[str, Any] = Depends(get_store)):
    item = core.update_worklist_item_status(store, item_id, body)
    if not item:
        raise HTTPException(status_code=404, detail="Worklist item not found")
    return item


# Notifications
@router.get("/notifications", response_model=NotificationListResponse)
def list_notifications(
    is_read: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_notifications(store, is_read=is_read, page=page, page_size=page_size)


@router.get("/notifications/count")
def get_notification_count(store: dict[str, Any] = Depends(get_store)):
    return core.get_notification_count(store)


@router.patch("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(notification_id: str, store: dict[str, Any] = Depends(get_store)):
    notification = core.mark_notification_read(store, notification_id)
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
    return notification


@router.patch("/notifications/read-all")
def mark_all_notifications_read(store: dict[str, Any] = Depends(get_store)):
    return core.mark_all_notifications_read(store)


# Connectors
@router.get("/connectors", response_model=List[ConnectorResponse])
def list_connectors(
    category: Optional[str] = Query(default=None),
    is_connected: Optional[bool] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_connectors(store, category=category, is_connected=is_connected)


@router.post("/connectors/{connector_id}/connect", response_model=ConnectorResponse)
def connect_connector(connector_id: str, body: ConnectorConnectRequest,
                      store: dict[str, Any] = Depends(get_store)):
    result = core.connect_connector(store, connector_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Connector not found")
    return result


# Dashboard
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)


# Search
@router.get("/search", response_model=GlobalSearchResponse)
def global_search(
    q: str = Query(..., min_length=1),
    entity_types: List[str] = Query(default=[]),
    store: dict[str, Any] = Depends(get_store)
):
    return core.global_search(store, q=q, entity_types=entity_types or None)