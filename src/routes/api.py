from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from src.database import get_store
from src.services import core
from src.schemas import (
    UserResponse,
    NotificationResponse, NotificationListResponse, NotificationCountResponse,
    ProjectCreate, ProjectUpdate, ProjectResponse, ProjectListResponse,
    IntelligenceModelResponse, ModelRecommendationResponse,
    InstructionTemplateResponse,
    AgentCreate, AgentUpdate, AgentResponse, AgentListResponse, AgentTestRequest, AgentTestResponse,
    KnowledgeFileResponse,
    PromptExampleCreate, PromptExampleUpdate, PromptExampleResponse,
    ChatSessionCreate, ChatSessionResponse, ChatSessionListResponse, ChatMessageCreate, ChatMessageResponse,
    FavoriteCreate, FavoriteResponse, FavoriteListResponse,
    WorklistItemCreate, WorklistItemUpdate, WorklistItemStatusUpdate, WorklistItemResponse, WorklistItemListResponse,
    DashboardStatsResponse, ActivityLogResponse,
    ConnectorResponse, ConnectorListResponse,
    UploadedFileResponse,
    GlobalSearchResponse,
    IconOptionsResponse,
    GenerateInstructionsRequest, GenerateInstructionsResponse,
    ImproveInstructionsRequest, ImproveInstructionsResponse,
    MarketplaceAgentListResponse
)

router = APIRouter()


# Health check
@router.get("/health")
def health_check():
    return {"status": "healthy"}


# User endpoints
@router.get("/users/me", response_model=UserResponse)
def get_current_user(store: dict[str, Any] = Depends(get_store)):
    user = core.get_current_user(store)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    user = core.get_user(store, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


# Notification endpoints
@router.get("/notifications", response_model=NotificationListResponse)
def get_notifications(
    is_read: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    user = core.get_current_user(store)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return core.get_notifications(store, user["id"], is_read, page, page_size)


@router.patch("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(notification_id: str, store: dict[str, Any] = Depends(get_store)):
    notification = core.mark_notification_read(store, notification_id)
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
    return notification


@router.get("/notifications/count", response_model=NotificationCountResponse)
def get_notification_count(store: dict[str, Any] = Depends(get_store)):
    user = core.get_current_user(store)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return core.get_notification_count(store, user["id"])


# Project endpoints
@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(body: ProjectCreate, store: dict[str, Any] = Depends(get_store)):
    user = core.get_current_user(store)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return core.create_project(store, user["id"], body)


@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    search: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    user = core.get_current_user(store)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return core.get_projects(store, user["id"], search, sort_by, order, page, page_size)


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


# Intelligence Model endpoints
@router.get("/intelligence-models", response_model=List[IntelligenceModelResponse])
def get_intelligence_models(store: dict[str, Any] = Depends(get_store)):
    return core.get_intelligence_models(store)


@router.get("/intelligence-models/{model_id}", response_model=IntelligenceModelResponse)
def get_intelligence_model(model_id: str, store: dict[str, Any] = Depends(get_store)):
    model = core.get_intelligence_model(store, model_id)
    if not model:
        raise HTTPException(status_code=404, detail="Intelligence model not found")
    return model


@router.post("/intelligence-models/recommend", response_model=ModelRecommendationResponse)
def get_model_recommendation(
    instructions: str = Query(...),
    template_type: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_model_recommendation(store, instructions, template_type)


# Agent endpoints
@router.post("/agents", response_model=AgentResponse, status_code=201)
def create_agent(body: AgentCreate, store: dict[str, Any] = Depends(get_store)):
    user = core.get_current_user(store)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if body.model_id:
        model = core.get_intelligence_model(store, body.model_id)
        if not model:
            raise HTTPException(status_code=404, detail="Intelligence model not found")
    
    if body.project_id:
        project = core.get_project(store, body.project_id)
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")
    
    return core.create_agent(store, user["id"], body)


@router.get("/agents", response_model=AgentListResponse)
def get_agents(
    search: Optional[str] = Query(default=None),
    status: List[str] = Query(default=[]),
    model_id: Optional[str] = Query(default=None),
    created_by: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    user = core.get_current_user(store)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return core.get_agents(
        store, user["id"], search, status or None, model_id, created_by,
        sort_by, order, page, page_size
    )


@router.get("/agents/{agent_id}", response_model=AgentResponse)
def get_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    agent = core.get_agent(store, agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent


@router.patch("/agents/{agent_id}", response_model=AgentResponse)
def update_agent(agent_id: str, body: AgentUpdate, store: dict[str, Any] = Depends(get_store)):
    existing = core.get_agent(store, agent_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Agent not found")
    
    if body.model_id:
        model = core.get_intelligence_model(store, body.model_id)
        if not model:
            raise HTTPException(status_code=404, detail="Intelligence model not found")
    
    if body.project_id:
        project = core.get_project(store, body.project_id)
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")
    
    agent = core.update_agent(store, agent_id, body)
    return agent


@router.delete("/agents/{agent_id}", status_code=204)
def delete_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    agent = core.get_agent(store, agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    
    if agent.get("status") == "published":
        raise HTTPException(status_code=422, detail="Published agents cannot be deleted. Archive first.")
    
    core.delete_agent(store, agent_id)
    return None


@router.post("/agents/{agent_id}/publish", response_model=AgentResponse)
def publish_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    agent = core.get_agent(store, agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    
    result = core.publish_agent(store, agent_id)
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/agents/{agent_id}/archive", response_model=AgentResponse)
def archive_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    agent = core.get_agent(store, agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    
    if agent.get("status") == "archived":
        raise HTTPException(status_code=422, detail="Agent is already archived")
    
    return core.archive_agent(store, agent_id)


@router.post("/agents/{agent_id}/test", response_model=AgentTestResponse)
def test_agent(agent_id: str, body: AgentTestRequest, store: dict[str, Any] = Depends(get_store)):
    agent = core.get_agent(store, agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return core.test_agent(store, agent_id, body.message, body.conversation_history)


# Knowledge File endpoints
@router.post("/agents/{agent_id}/knowledge-files", response_model=KnowledgeFileResponse, status_code=201)
def upload_knowledge_file(
    agent_id: str,
    file: UploadFile = File(...),
    store: dict[str, Any] = Depends(get_store)
):
    agent = core.get_agent(store, agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    
    result = core.upload_knowledge_file(store, agent_id, file)
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/agents/{agent_id}/knowledge-files", response_model=List[KnowledgeFileResponse])
def get_agent_knowledge_files(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    agent = core.get_agent(store, agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return core.get_agent_knowledge_files(store, agent_id)


@router.delete("/agents/{agent_id}/knowledge-files/{file_id}", status_code=204)
def delete_knowledge_file(agent_id: str, file_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_knowledge_file(store, agent_id, file_id)
    if not success:
        raise HTTPException(status_code=404, detail="Knowledge file not found")
    return None


# Prompt Example endpoints
@router.post("/agents/{agent_id}/prompt-examples", response_model=PromptExampleResponse, status_code=201)
def create_prompt_example(agent_id: str, body: PromptExampleCreate, store: dict[str, Any] = Depends(get_store)):
    agent = core.get_agent(store, agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return core.create_prompt_example(store, agent_id, body)


@router.get("/agents/{agent_id}/prompt-examples", response_model=List[PromptExampleResponse])
def get_prompt_examples(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    agent = core.get_agent(store, agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return core.get_prompt_examples(store, agent_id)


@router.patch("/agents/{agent_id}/prompt-examples/{example_id}", response_model=PromptExampleResponse)
def update_prompt_example(
    agent_id: str,
    example_id: str,
    body: PromptExampleUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    example = core.update_prompt_example(store, agent_id, example_id, body)
    if not example:
        raise HTTPException(status_code=404, detail="Prompt example not found")
    return example


@router.delete("/agents/{agent_id}/prompt-examples/{example_id}", status_code=204)
def delete_prompt_example(agent_id: str, example_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_prompt_example(store, agent_id, example_id)
    if not success:
        raise HTTPException(status_code=404, detail="Prompt example not found")
    return None


# Chat Session endpoints
@router.post("/chat-sessions", response_model=ChatSessionResponse, status_code=201)
def create_chat_session(body: ChatSessionCreate, store: dict[str, Any] = Depends(get_store)):
    user = core.get_current_user(store)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if body.agent_id:
        agent = core.get_agent(store, body.agent_id)
        if not agent:
            raise HTTPException(status_code=404, detail="Agent not found")
        if agent.get("status") != "published":
            raise HTTPException(status_code=422, detail="Agent must be published to create chat session")
    
    return core.create_chat_session(store, user["id"], body)


@router.get("/chat-sessions", response_model=ChatSessionListResponse)
def get_chat_sessions(
    search: Optional[str] = Query(default=None),
    agent_id: Optional[str] = Query(default=None),
    is_archived: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    user = core.get_current_user(store)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return core.get_chat_sessions(
        store, user["id"], search, agent_id, is_archived,
        sort_by, order, page, page_size
    )


@router.get("/chat-sessions/{session_id}", response_model=ChatSessionResponse)
def get_chat_session(session_id: str, store: dict[str, Any] = Depends(get_store)):
    session = core.get_chat_session(store, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Chat session not found")
    return session


@router.delete("/chat-sessions/{session_id}", status_code=204)
def delete_chat_session(session_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_chat_session(store, session_id)
    if not success:
        raise HTTPException(status_code=404, detail="Chat session not found")
    return None


@router.post("/chat-sessions/{session_id}/archive", response_model=ChatSessionResponse)
def archive_chat_session(session_id: str, store: dict[str, Any] = Depends(get_store)):
    session = core.archive_chat_session(store, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Chat session not found")
    return session


@router.post("/chat-sessions/{session_id}/messages", response_model=ChatMessageResponse, status_code=201)
def send_chat_message(session_id: str, body: ChatMessageCreate, store: dict[str, Any] = Depends(get_store)):
    session = core.get_chat_session(store, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Chat session not found")
    return core.send_chat_message(store, session_id, body.content)


@router.delete("/chat-sessions/{session_id}/messages", status_code=204)
def clear_chat_session(session_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.clear_chat_session(store, session_id)
    if not success:
        raise HTTPException(status_code=404, detail="Chat session not found")
    return None


# Instruction Template endpoints
@router.get("/instruction-templates", response_model=List[InstructionTemplateResponse])
def get_instruction_templates(store: dict[str, Any] = Depends(get_store)):
    return core.get_instruction_templates(store)


@router.get("/instruction-templates/{template_id}", response_model=InstructionTemplateResponse)
def get_instruction_template(template_id: str, store: dict[str, Any] = Depends(get_store)):
    template = core.get_instruction_template(store, template_id)
    if not template:
        raise HTTPException(status_code=404, detail="Instruction template not found")
    return template


@router.post("/instructions/generate", response_model=GenerateInstructionsResponse)
def generate_agent_instructions(body: GenerateInstructionsRequest, store: dict[str, Any] = Depends(get_store)):
    return core.generate_agent_instructions(store, body.agent_name, body.agent_description, body.template_type)


@router.post("/instructions/improve", response_model=ImproveInstructionsResponse)
def improve_agent_instructions(body: ImproveInstructionsRequest, store: dict[str, Any] = Depends(get_store)):
    return core.improve_agent_instructions(store, body.current_instructions, body.agent_name, body.agent_description)


# Marketplace endpoints
@router.get("/marketplace/agents", response_model=MarketplaceAgentListResponse)
def get_marketplace_agents(
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_marketplace_agents(store, search, category, sort_by, order, page, page_size)


# Favorite endpoints
@router.get("/favorites", response_model=FavoriteListResponse)
def get_favorites(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    user = core.get_current_user(store)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return core.get_favorites(store, user["id"], page, page_size)


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(body: FavoriteCreate, store: dict[str, Any] = Depends(get_store)):
    user = core.get_current_user(store)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    agent = core.get_agent(store, body.agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    if agent.get("status") != "published":
        raise HTTPException(status_code=422, detail="Can only favorite published agents")
    
    result = core.add_favorite(store, user["id"], body.agent_id)
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/favorites/{agent_id}", status_code=204)
def remove_favorite(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    user = core.get_current_user(store)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    success = core.remove_favorite(store, user["id"], agent_id)
    if not success:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


# Worklist endpoints
@router.post("/worklist", response_model=WorklistItemResponse, status_code=201)
def create_worklist_item(body: WorklistItemCreate, store: dict[str, Any] = Depends(get_store)):
    user = core.get_current_user(store)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if body.agent_id:
        agent = core.get_agent(store, body.agent_id)
        if not agent:
            raise HTTPException(status_code=404, detail="Agent not found")
    
    return core.create_worklist_item(store, user["id"], body)


@router.get("/worklist", response_model=WorklistItemListResponse)
def get_worklist_items(
    status: List[str] = Query(default=[]),
    priority: List[str] = Query(default=[]),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    user = core.get_current_user(store)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return core.get_worklist_items(
        store, user["id"], status or None, priority or None,
        sort_by, order, page, page_size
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


@router.patch("/worklist/{item_id}/status", response_model=WorklistItemResponse)
def update_worklist_item_status(item_id: str, body: WorklistItemStatusUpdate, store: dict[str, Any] = Depends(get_store)):
    item = core.update_worklist_item_status(store, item_id, body.status)
    if not item:
        raise HTTPException(status_code=404, detail="Worklist item not found")
    return item


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    user = core.get_current_user(store)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return core.get_dashboard_stats(store, user["id"])


@router.get("/dashboard/activity", response_model=List[ActivityLogResponse])
def get_recent_activity(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    user = core.get_current_user(store)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return core.get_recent_activity(store, user["id"], limit)


# Connector endpoints
@router.get("/connectors", response_model=ConnectorListResponse)
def get_connectors(
    type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_connectors(store, type, page, page_size)


@router.get("/connectors/{connector_id}", response_model=ConnectorResponse)
def get_connector(connector_id: str, store: dict[str, Any] = Depends(get_store)):
    connector = core.get_connector(store, connector_id)
    if not connector:
        raise HTTPException(status_code=404, detail="Connector not found")
    return connector


# File upload endpoint
@router.post("/files/upload", response_model=UploadedFileResponse, status_code=201)
def upload_file(
    file: UploadFile = File(...),
    project_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    user = core.get_current_user(store)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if project_id:
        project = core.get_project(store, project_id)
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")
    
    return core.upload_file(store, user["id"], file, project_id)


# Search endpoint
@router.get("/search", response_model=GlobalSearchResponse)
def global_search(
    query: str = Query(...),
    type: Optional[str] = Query(default=None),
    limit: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    user = core.get_current_user(store)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return core.global_search(store, user["id"], query, type, limit)


# Icon options endpoint
@router.get("/icons", response_model=IconOptionsResponse)
def get_icon_options(store: dict[str, Any] = Depends(get_store)):
    return core.get_icon_options()