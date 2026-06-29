from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from src.database import get_store
from src.services import core
from src.schemas import (
    UserResponse, UserUpdateRequest,
    WorkspaceResponse, WorkspaceCreateRequest, WorkspaceUpdateRequest, WorkspaceListResponse,
    ProjectResponse, ProjectCreateRequest, ProjectUpdateRequest, ProjectListResponse,
    ChatResponse, ChatDetailResponse, ChatCreateRequest, ChatUpdateRequest, ChatListResponse,
    ChatMessageResponse, ChatMessageCreateRequest, MessageFeedbackRequest,
    AgentResponse, AgentDetailResponse, AgentCreateRequest, AgentUpdateRequest, AgentListResponse,
    AgentPreviewRequest, AgentPreviewResponse,
    KnowledgeFileResponse, KnowledgeFileListResponse,
    ExamplePromptResponse, ExamplePromptCreateRequest, ExamplePromptUpdateRequest, ExamplePromptListResponse,
    IntelligenceModelResponse, IntelligenceModelListResponse,
    InstructionTemplateListResponse, InstructionGenerateRequest, InstructionImproveRequest, InstructionGenerateResponse,
    ConnectorResponse, ConnectorListResponse, ConnectorConnectRequest,
    DashboardStatsResponse,
    WorklistItemResponse, WorklistItemCreateRequest, WorklistItemUpdateRequest, WorklistItemListResponse, WorklistItemStatusUpdate,
    MarketplaceAgentResponse, MarketplaceAgentListResponse,
    FavoriteListResponse,
    NotificationResponse, NotificationListResponse,
    FileUploadResponse,
    SearchResultsResponse,
)

router = APIRouter()


# ============== USERS ==============
@router.get("/users/me", response_model=UserResponse)
def get_current_user(store: dict[str, Any] = Depends(get_store)):
    user = core.get_current_user(store)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.put("/users/me", response_model=UserResponse)
def update_current_user(body: UserUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    user = core.update_current_user(store, body)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


# ============== WORKSPACES ==============
@router.get("/workspaces", response_model=WorkspaceListResponse)
def list_workspaces(
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_workspaces(store, search=search, page=page, page_size=page_size)


@router.post("/workspaces", response_model=WorkspaceResponse, status_code=201)
def create_workspace(body: WorkspaceCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_workspace(store, body)


@router.get("/workspaces/{workspace_id}", response_model=WorkspaceResponse)
def get_workspace(workspace_id: str, store: dict[str, Any] = Depends(get_store)):
    workspace = core.get_workspace(store, workspace_id)
    if not workspace:
        raise HTTPException(status_code=404, detail="Workspace not found")
    return workspace


@router.put("/workspaces/{workspace_id}", response_model=WorkspaceResponse)
def update_workspace(workspace_id: str, body: WorkspaceUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    workspace = core.update_workspace(store, workspace_id, body)
    if not workspace:
        raise HTTPException(status_code=404, detail="Workspace not found")
    return workspace


@router.delete("/workspaces/{workspace_id}", status_code=204)
def delete_workspace(workspace_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_workspace(store, workspace_id):
        raise HTTPException(status_code=404, detail="Workspace not found")
    return None


# ============== PROJECTS ==============
@router.get("/projects", response_model=ProjectListResponse)
def list_projects(
    search: Optional[str] = Query(default=None),
    workspace_id: Optional[str] = Query(default=None),
    is_favorite: Optional[bool] = Query(default=None),
    is_archived: Optional[bool] = Query(default=False),
    sort_by: str = Query(default="updated_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(store, search=search, workspace_id=workspace_id, is_favorite=is_favorite,
                             is_archived=is_archived, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(body: ProjectCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_project(store, body)


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    project = core.get_project(store, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(project_id: str, body: ProjectUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    project = core.update_project(store, project_id, body)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_project(store, project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    return None


@router.post("/projects/{project_id}/favorite", response_model=ProjectResponse)
def toggle_project_favorite(project_id: str, store: dict[str, Any] = Depends(get_store)):
    project = core.toggle_project_favorite(store, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.post("/projects/{project_id}/archive", response_model=ProjectResponse)
def toggle_project_archive(project_id: str, store: dict[str, Any] = Depends(get_store)):
    project = core.toggle_project_archive(store, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


# ============== CHATS ==============
@router.get("/chats", response_model=ChatListResponse)
def list_chats(
    search: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    agent_id: Optional[str] = Query(default=None),
    is_archived: Optional[bool] = Query(default=False),
    sort_by: str = Query(default="updated_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_chats(store, search=search, project_id=project_id, agent_id=agent_id,
                          is_archived=is_archived, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(body: ChatCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_chat(store, body)


@router.get("/chats/{chat_id}", response_model=ChatDetailResponse)
def get_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    chat = core.get_chat(store, chat_id)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


@router.put("/chats/{chat_id}", response_model=ChatResponse)
def update_chat(chat_id: str, body: ChatUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    chat = core.update_chat(store, chat_id, body)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_chat(store, chat_id):
        raise HTTPException(status_code=404, detail="Chat not found")
    return None


@router.post("/chats/{chat_id}/archive", response_model=ChatResponse)
def toggle_chat_archive(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    chat = core.toggle_chat_archive(store, chat_id)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


@router.post("/chats/{chat_id}/messages", response_model=ChatMessageResponse, status_code=201)
def send_chat_message(chat_id: str, body: ChatMessageCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.send_chat_message(store, chat_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.post("/chats/{chat_id}/messages/{message_id}/feedback", response_model=ChatMessageResponse)
def submit_message_feedback(chat_id: str, message_id: str, body: MessageFeedbackRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.submit_message_feedback(store, chat_id, message_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Message not found")
    return result


@router.post("/chats/{chat_id}/messages/{message_id}/copy")
def copy_message_content(chat_id: str, message_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.copy_message_content(store, chat_id, message_id)
    if not result:
        raise HTTPException(status_code=404, detail="Message not found")
    return result


# ============== AGENTS ==============
@router.get("/agents", response_model=AgentListResponse)
def list_agents(
    search: Optional[str] = Query(default=None),
    workspace_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    is_favorite: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="updated_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_agents(store, search=search, workspace_id=workspace_id, status=status,
                           is_favorite=is_favorite, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/agents", response_model=AgentResponse, status_code=201)
def create_agent(body: AgentCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_agent(store, body)


@router.get("/agents/{agent_id}", response_model=AgentDetailResponse)
def get_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    agent = core.get_agent_detail(store, agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent


@router.put("/agents/{agent_id}", response_model=AgentResponse)
def update_agent(agent_id: str, body: AgentUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    agent = core.update_agent(store, agent_id, body)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent


@router.delete("/agents/{agent_id}", status_code=204)
def delete_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_agent(store, agent_id):
        raise HTTPException(status_code=404, detail="Agent not found")
    return None


@router.post("/agents/{agent_id}/publish", response_model=AgentResponse)
def publish_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.publish_agent(store, agent_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


@router.post("/agents/{agent_id}/preview", response_model=AgentPreviewResponse)
def preview_agent_chat(agent_id: str, body: AgentPreviewRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.preview_agent_chat(store, agent_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.post("/agents/{agent_id}/preview/clear")
def clear_agent_preview(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.clear_agent_preview(store, agent_id)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return {"success": True}


@router.post("/agents/{agent_id}/favorite", response_model=AgentResponse)
def toggle_agent_favorite(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    agent = core.toggle_agent_favorite(store, agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent


@router.post("/agents/{agent_id}/clone", response_model=AgentResponse, status_code=201)
def clone_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    agent = core.clone_agent(store, agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent


# ============== KNOWLEDGE FILES ==============
@router.get("/agents/{agent_id}/knowledge-files", response_model=KnowledgeFileListResponse)
def list_agent_knowledge_files(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.list_agent_knowledge_files(store, agent_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.post("/agents/{agent_id}/knowledge-files", response_model=KnowledgeFileResponse, status_code=201)
def upload_knowledge_file(agent_id: str, file: UploadFile = File(...), store: dict[str, Any] = Depends(get_store)):
    result = core.upload_knowledge_file(store, agent_id, file)
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


@router.delete("/agents/{agent_id}/knowledge-files/{file_id}", status_code=204)
def delete_knowledge_file(agent_id: str, file_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_knowledge_file(store, agent_id, file_id):
        raise HTTPException(status_code=404, detail="Knowledge file not found")
    return None


# ============== EXAMPLE PROMPTS ==============
@router.get("/agents/{agent_id}/example-prompts", response_model=ExamplePromptListResponse)
def list_example_prompts(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.list_example_prompts(store, agent_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.post("/agents/{agent_id}/example-prompts", response_model=ExamplePromptResponse, status_code=201)
def create_example_prompt(agent_id: str, body: ExamplePromptCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_example_prompt(store, agent_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.put("/agents/{agent_id}/example-prompts/{prompt_id}", response_model=ExamplePromptResponse)
def update_example_prompt(agent_id: str, prompt_id: str, body: ExamplePromptUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_example_prompt(store, agent_id, prompt_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Example prompt not found")
    return result


@router.delete("/agents/{agent_id}/example-prompts/{prompt_id}", status_code=204)
def delete_example_prompt(agent_id: str, prompt_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_example_prompt(store, agent_id, prompt_id):
        raise HTTPException(status_code=404, detail="Example prompt not found")
    return None


@router.patch("/agents/{agent_id}/example-prompts/{prompt_id}/visibility", response_model=ExamplePromptResponse)
def toggle_prompt_visibility(agent_id: str, prompt_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.toggle_prompt_visibility(store, agent_id, prompt_id)
    if not result:
        raise HTTPException(status_code=404, detail="Example prompt not found")
    return result


# ============== INTELLIGENCE MODELS ==============
@router.get("/intelligence-models", response_model=IntelligenceModelListResponse)
def list_intelligence_models(store: dict[str, Any] = Depends(get_store)):
    return core.list_intelligence_models(store)


@router.get("/intelligence-models/{model_id}", response_model=IntelligenceModelResponse)
def get_intelligence_model(model_id: str, store: dict[str, Any] = Depends(get_store)):
    model = core.get_intelligence_model(store, model_id)
    if not model:
        raise HTTPException(status_code=404, detail="Intelligence model not found")
    return model


# ============== INSTRUCTION TEMPLATES ==============
@router.get("/instruction-templates", response_model=InstructionTemplateListResponse)
def list_instruction_templates(store: dict[str, Any] = Depends(get_store)):
    return core.list_instruction_templates(store)


@router.post("/instructions/generate", response_model=InstructionGenerateResponse)
def generate_instructions_ai(body: InstructionGenerateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.generate_instructions_ai(store, body)


@router.post("/instructions/improve", response_model=InstructionGenerateResponse)
def improve_instructions_ai(body: InstructionImproveRequest, store: dict[str, Any] = Depends(get_store)):
    return core.improve_instructions_ai(store, body)


# ============== CONNECTORS ==============
@router.get("/connectors", response_model=ConnectorListResponse)
def list_connectors(
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    is_connected: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_connectors(store, search=search, category=category, is_connected=is_connected,
                               page=page, page_size=page_size)


@router.get("/connectors/{connector_id}", response_model=ConnectorResponse)
def get_connector(connector_id: str, store: dict[str, Any] = Depends(get_store)):
    connector = core.get_connector(store, connector_id)
    if not connector:
        raise HTTPException(status_code=404, detail="Connector not found")
    return connector


@router.post("/connectors/{connector_id}/connect", response_model=ConnectorResponse)
def connect_connector(connector_id: str, body: ConnectorConnectRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.connect_connector(store, connector_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Connector not found")
    return result


@router.post("/connectors/{connector_id}/disconnect", response_model=ConnectorResponse)
def disconnect_connector(connector_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.disconnect_connector(store, connector_id)
    if not result:
        raise HTTPException(status_code=404, detail="Connector not found")
    return result


# ============== DASHBOARD ==============
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)


# ============== WORKLIST ==============
@router.get("/worklist", response_model=WorklistItemListResponse)
def list_worklist_items(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    due_date_from: Optional[str] = Query(default=None),
    due_date_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="due_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist_items(store, search=search, status=status, priority=priority,
                                   due_date_from=due_date_from, due_date_to=due_date_to,
                                   sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/worklist", response_model=WorklistItemResponse, status_code=201)
def create_worklist_item(body: WorklistItemCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_worklist_item(store, body)


@router.get("/worklist/{item_id}", response_model=WorklistItemResponse)
def get_worklist_item(item_id: str, store: dict[str, Any] = Depends(get_store)):
    item = core.get_worklist_item(store, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Worklist item not found")
    return item


@router.put("/worklist/{item_id}", response_model=WorklistItemResponse)
def update_worklist_item(item_id: str, body: WorklistItemUpdateRequest, store: dict[str, Any] = Depends(get_store)):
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
def update_worklist_item_status(item_id: str, body: WorklistItemStatusUpdate, store: dict[str, Any] = Depends(get_store)):
    item = core.update_worklist_item_status(store, item_id, body)
    if not item:
        raise HTTPException(status_code=404, detail="Worklist item not found")
    return item


# ============== MARKETPLACE ==============
@router.get("/marketplace", response_model=MarketplaceAgentListResponse)
def list_marketplace_agents(
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    sort_by: str = Query(default="rating"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_marketplace_agents(store, search=search, category=category,
                                       sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.get("/marketplace/{agent_id}", response_model=MarketplaceAgentResponse)
def get_marketplace_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    agent = core.get_marketplace_agent(store, agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Marketplace agent not found")
    return agent


@router.post("/marketplace/{agent_id}/install", response_model=AgentResponse, status_code=201)
def install_marketplace_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.install_marketplace_agent(store, agent_id)
    if not result:
        raise HTTPException(status_code=404, detail="Marketplace agent not found")
    return result


# ============== FAVORITES ==============
@router.get("/favorites", response_model=FavoriteListResponse)
def list_favorites(
    type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_favorites(store, type_filter=type, page=page, page_size=page_size)


# ============== NOTIFICATIONS ==============
@router.get("/notifications", response_model=NotificationListResponse)
def list_notifications(
    is_read: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_notifications(store, is_read=is_read, page=page, page_size=page_size)


@router.get("/notifications/count")
def get_unread_notification_count(store: dict[str, Any] = Depends(get_store)):
    return core.get_unread_notification_count(store)


@router.patch("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(notification_id: str, store: dict[str, Any] = Depends(get_store)):
    notification = core.mark_notification_read(store, notification_id)
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
    return notification


@router.post("/notifications/read-all")
def mark_all_notifications_read(store: dict[str, Any] = Depends(get_store)):
    return core.mark_all_notifications_read(store)


# ============== FILE UPLOAD ==============
@router.post("/files/upload", response_model=FileUploadResponse, status_code=201)
def upload_file(
    file: UploadFile = File(...),
    project_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.upload_file(store, file, project_id)


# ============== SEARCH ==============
@router.get("/search", response_model=SearchResultsResponse)
def global_search(
    q: str = Query(..., min_length=1),
    type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.global_search(store, q=q, type_filter=type, page=page, page_size=page_size)