from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from src.database import get_store
from src.services import core
from src.schemas import (
    HealthResponse,
    UserResponse, UserUpdate,
    AgentCreate, AgentUpdate, AgentResponse, AgentListResponse,
    PromptExampleCreate, PromptExampleUpdate, PromptExampleResponse,
    KnowledgeFileResponse,
    IntelligenceModelResponse,
    ProjectCreate, ProjectUpdate, ProjectResponse, ProjectListResponse,
    ChatCreate, ChatUpdate, ChatResponse, ChatListResponse,
    ChatMessageCreate, ChatMessageResponse, ChatMessageListResponse,
    FavoriteCreate, FavoriteResponse, FavoriteListResponse,
    WorklistItemCreate, WorklistItemUpdate, WorklistItemResponse, WorklistItemListResponse,
    NotificationResponse, NotificationListResponse, NotificationCountResponse,
    ConnectorCreate, ConnectorUpdate, ConnectorResponse, ConnectorListResponse,
    FileResponse as FileSchemaResponse,
    DashboardStatsResponse, RecentActivityResponse,
    GenerateInstructionsRequest, GenerateInstructionsResponse,
    ImproveInstructionsRequest, ImproveInstructionsResponse,
    ModelRecommendationResponse,
    ChatWithAgentRequest, ChatWithAgentResponse,
    CloneAgentRequest,
    MarketplaceAgentResponse, MarketplaceListResponse,
    GlobalSearchResponse,
)

router = APIRouter()


# Health Check
@router.get("/health", response_model=HealthResponse)
def health_check():
    return {"status": "healthy"}


# User Endpoints
@router.get("/users/me", response_model=UserResponse)
def get_current_user(store: dict[str, Any] = Depends(get_store)):
    return core.get_current_user(store)


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    user = core.get_user(store, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.patch("/users/{user_id}", response_model=UserResponse)
def update_user(user_id: str, body: UserUpdate, store: dict[str, Any] = Depends(get_store)):
    user = core.update_user(store, user_id, body)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


# Agent Endpoints
@router.post("/agents", response_model=AgentResponse, status_code=201)
def create_agent(body: AgentCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_agent(store, body)


@router.get("/agents", response_model=AgentListResponse)
def list_agents(
    search: Optional[str] = Query(default=None),
    status: List[str] = Query(default=[]),
    template_type: List[str] = Query(default=[]),
    intelligence_model_id: Optional[str] = Query(default=None),
    created_by: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_agents(
        store,
        search=search,
        status=status or None,
        template_type=template_type or None,
        intelligence_model_id=intelligence_model_id,
        created_by=created_by,
        project_id=project_id,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/agents/{agent_id}", response_model=AgentResponse)
def get_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    agent = core.get_agent(store, agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent


@router.patch("/agents/{agent_id}", response_model=AgentResponse)
def update_agent(agent_id: str, body: AgentUpdate, store: dict[str, Any] = Depends(get_store)):
    agent = core.update_agent(store, agent_id, body)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent


@router.delete("/agents/{agent_id}", status_code=204)
def delete_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_agent(store, agent_id)
    if not success:
        raise HTTPException(status_code=404, detail="Agent not found")
    return None


@router.post("/agents/{agent_id}/publish", response_model=AgentResponse)
def publish_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    agent = core.publish_agent(store, agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    if agent.get("error"):
        raise HTTPException(status_code=400, detail=agent["error"])
    return agent


@router.post("/agents/{agent_id}/unpublish", response_model=AgentResponse)
def unpublish_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    agent = core.unpublish_agent(store, agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent


@router.post("/agents/{agent_id}/clone", response_model=AgentResponse, status_code=201)
def clone_agent(agent_id: str, body: CloneAgentRequest, store: dict[str, Any] = Depends(get_store)):
    agent = core.clone_agent(store, agent_id, body.new_name)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent


@router.post("/agents/{agent_id}/chat", response_model=ChatWithAgentResponse)
def chat_with_agent(agent_id: str, body: ChatWithAgentRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.chat_with_agent(store, agent_id, body.message, body.session_id)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


# Agent AI Services
@router.post("/agents/{agent_id}/generate-instructions", response_model=GenerateInstructionsResponse)
def generate_agent_instructions(agent_id: str, body: GenerateInstructionsRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.generate_agent_instructions(store, agent_id, body.template_type, body.context)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.post("/agents/{agent_id}/improve-instructions", response_model=ImproveInstructionsResponse)
def improve_agent_instructions(agent_id: str, body: ImproveInstructionsRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.improve_agent_instructions(store, agent_id, body.current_instructions)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.get("/agents/{agent_id}/model-recommendation", response_model=ModelRecommendationResponse)
def get_model_recommendation(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_model_recommendation(store, agent_id)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


# Prompt Examples
@router.get("/agents/{agent_id}/prompt-examples", response_model=List[PromptExampleResponse])
def list_prompt_examples(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.list_prompt_examples(store, agent_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.post("/agents/{agent_id}/prompt-examples", response_model=PromptExampleResponse, status_code=201)
def create_prompt_example(agent_id: str, body: PromptExampleCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_prompt_example(store, agent_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.patch("/agents/{agent_id}/prompt-examples/{example_id}", response_model=PromptExampleResponse)
def update_prompt_example(agent_id: str, example_id: str, body: PromptExampleUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_prompt_example(store, agent_id, example_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Prompt example not found")
    return result


@router.delete("/agents/{agent_id}/prompt-examples/{example_id}", status_code=204)
def delete_prompt_example(agent_id: str, example_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_prompt_example(store, agent_id, example_id)
    if not success:
        raise HTTPException(status_code=404, detail="Prompt example not found")
    return None


# Knowledge Files
@router.get("/agents/{agent_id}/knowledge-files", response_model=List[KnowledgeFileResponse])
def list_knowledge_files(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.list_knowledge_files(store, agent_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.post("/agents/{agent_id}/knowledge-files", response_model=KnowledgeFileResponse, status_code=201)
async def upload_knowledge_file(agent_id: str, file: UploadFile = File(...), store: dict[str, Any] = Depends(get_store)):
    result = await core.upload_knowledge_file(store, agent_id, file)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    if result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/agents/{agent_id}/knowledge-files/{file_id}", status_code=204)
def delete_knowledge_file(agent_id: str, file_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_knowledge_file(store, agent_id, file_id)
    if not success:
        raise HTTPException(status_code=404, detail="Knowledge file not found")
    return None


# Intelligence Models
@router.get("/intelligence-models", response_model=List[IntelligenceModelResponse])
def list_intelligence_models(store: dict[str, Any] = Depends(get_store)):
    return core.list_intelligence_models(store)


@router.get("/intelligence-models/{model_id}", response_model=IntelligenceModelResponse)
def get_intelligence_model(model_id: str, store: dict[str, Any] = Depends(get_store)):
    model = core.get_intelligence_model(store, model_id)
    if not model:
        raise HTTPException(status_code=404, detail="Intelligence model not found")
    return model


# Projects
@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(body: ProjectCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_project(store, body)


@router.get("/projects", response_model=ProjectListResponse)
def list_projects(
    search: Optional[str] = Query(default=None),
    created_by: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_projects(store, search=search, created_by=created_by, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    project = core.get_project(store, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.patch("/projects/{project_id}", response_model=ProjectResponse)
def update_project(project_id: str, body: ProjectUpdate, store: dict[str, Any] = Depends(get_store)):
    project = core.update_project(store, project_id, body)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_project(store, project_id)
    if not success:
        raise HTTPException(status_code=404, detail="Project not found")
    return None


# Chats
@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(body: ChatCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_chat(store, body)


@router.get("/chats", response_model=ChatListResponse)
def list_chats(
    search: Optional[str] = Query(default=None),
    is_archived: Optional[bool] = Query(default=None),
    agent_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="updated_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_chats(store, search=search, is_archived=is_archived, agent_id=agent_id, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.get("/chats/{chat_id}", response_model=ChatResponse)
def get_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    chat = core.get_chat(store, chat_id)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


@router.patch("/chats/{chat_id}", response_model=ChatResponse)
def update_chat(chat_id: str, body: ChatUpdate, store: dict[str, Any] = Depends(get_store)):
    chat = core.update_chat(store, chat_id, body)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_chat(store, chat_id)
    if not success:
        raise HTTPException(status_code=404, detail="Chat not found")
    return None


@router.post("/chats/{chat_id}/archive", response_model=ChatResponse)
def archive_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    chat = core.archive_chat(store, chat_id)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


@router.post("/chats/{chat_id}/unarchive", response_model=ChatResponse)
def unarchive_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    chat = core.unarchive_chat(store, chat_id)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


@router.post("/chats/{chat_id}/clear", response_model=ChatResponse)
def clear_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    chat = core.clear_chat(store, chat_id)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


# Chat Messages
@router.get("/chats/{chat_id}/messages", response_model=ChatMessageListResponse)
def list_chat_messages(
    chat_id: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.list_chat_messages(store, chat_id, page=page, page_size=page_size)
    if result is None:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.post("/chats/{chat_id}/messages", response_model=List[ChatMessageResponse], status_code=201)
def send_chat_message(chat_id: str, body: ChatMessageCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.send_chat_message(store, chat_id, body.content)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


# Favorites
@router.get("/favorites", response_model=FavoriteListResponse)
def list_favorites(
    entity_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_favorites(store, entity_type=entity_type, page=page, page_size=page_size)


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(body: FavoriteCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.add_favorite(store, body)
    if not result:
        raise HTTPException(status_code=404, detail="Entity not found")
    if result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(favorite_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.remove_favorite(store, favorite_id)
    if not success:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


# Marketplace
@router.get("/marketplace/agents", response_model=MarketplaceListResponse)
def list_marketplace_agents(
    search: Optional[str] = Query(default=None),
    template_type: List[str] = Query(default=[]),
    intelligence_model_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="published_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_marketplace_agents(
        store,
        search=search,
        template_type=template_type or None,
        intelligence_model_id=intelligence_model_id,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/marketplace/agents/{agent_id}", response_model=MarketplaceAgentResponse)
def get_marketplace_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    agent = core.get_marketplace_agent(store, agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found or not published")
    return agent


# Worklist Items
@router.post("/worklist", response_model=WorklistItemResponse, status_code=201)
def create_worklist_item(body: WorklistItemCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_worklist_item(store, body)


@router.get("/worklist", response_model=WorklistItemListResponse)
def list_worklist_items(
    status: List[str] = Query(default=[]),
    priority: List[str] = Query(default=[]),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_worklist_items(
        store,
        status=status or None,
        priority=priority or None,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/worklist/{item_id}", response_model=WorklistItemResponse)
def get_worklist_item(item_id: str, store: dict[str, Any] = Depends(get_store)):
    item = core.get_worklist_item(store, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Worklist item not found")
    return item


@router.patch("/worklist/{item_id}", response_model=WorklistItemResponse)
def update_worklist_item(item_id: str, body: WorklistItemUpdate, store: dict[str, Any] = Depends(get_store)):
    item = core.update_worklist_item(store, item_id, body)
    if not item:
        raise HTTPException(status_code=404, detail="Worklist item not found")
    return item


@router.delete("/worklist/{item_id}", status_code=204)
def delete_worklist_item(item_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_worklist_item(store, item_id)
    if not success:
        raise HTTPException(status_code=404, detail="Worklist item not found")
    return None


# Dashboard
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/recent-activity", response_model=RecentActivityResponse)
def get_recent_activity(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_recent_activity(store, limit=limit)


# Notifications
@router.get("/notifications", response_model=NotificationListResponse)
def list_notifications(
    is_read: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_notifications(store, is_read=is_read, page=page, page_size=page_size)


@router.get("/notifications/count", response_model=NotificationCountResponse)
def get_notification_count(store: dict[str, Any] = Depends(get_store)):
    return core.get_notification_count(store)


@router.patch("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(notification_id: str, store: dict[str, Any] = Depends(get_store)):
    notification = core.mark_notification_read(store, notification_id)
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
    return notification


@router.post("/notifications/read-all", status_code=204)
def mark_all_notifications_read(store: dict[str, Any] = Depends(get_store)):
    core.mark_all_notifications_read(store)
    return None


# Connectors
@router.get("/connectors", response_model=ConnectorListResponse)
def list_connectors(
    category: Optional[str] = Query(default=None),
    is_enabled: Optional[bool] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_connectors(store, category=category, is_enabled=is_enabled)


@router.post("/connectors", response_model=ConnectorResponse, status_code=201)
def create_connector(body: ConnectorCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_connector(store, body)


@router.get("/connectors/{connector_id}", response_model=ConnectorResponse)
def get_connector(connector_id: str, store: dict[str, Any] = Depends(get_store)):
    connector = core.get_connector(store, connector_id)
    if not connector:
        raise HTTPException(status_code=404, detail="Connector not found")
    return connector


@router.patch("/connectors/{connector_id}", response_model=ConnectorResponse)
def update_connector(connector_id: str, body: ConnectorUpdate, store: dict[str, Any] = Depends(get_store)):
    connector = core.update_connector(store, connector_id, body)
    if not connector:
        raise HTTPException(status_code=404, detail="Connector not found")
    return connector


@router.delete("/connectors/{connector_id}", status_code=204)
def delete_connector(connector_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_connector(store, connector_id)
    if not success:
        raise HTTPException(status_code=404, detail="Connector not found")
    return None


# Files
@router.post("/files", response_model=FileSchemaResponse, status_code=201)
async def upload_file(
    file: UploadFile = File(...),
    project_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    result = await core.upload_file(store, file, project_id)
    if result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/files/{file_id}", response_model=FileSchemaResponse)
def get_file(file_id: str, store: dict[str, Any] = Depends(get_store)):
    file_record = core.get_file(store, file_id)
    if not file_record:
        raise HTTPException(status_code=404, detail="File not found")
    return file_record


@router.delete("/files/{file_id}", status_code=204)
def delete_file(file_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_file(store, file_id)
    if not success:
        raise HTTPException(status_code=404, detail="File not found")
    return None


# Global Search
@router.get("/search", response_model=GlobalSearchResponse)
def global_search(
    q: str = Query(..., min_length=1),
    entity_types: List[str] = Query(default=[]),
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.global_search(store, q=q, entity_types=entity_types or None, limit=limit)