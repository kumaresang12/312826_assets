from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from typing import Any, List, Optional
from src.database import get_store
from src.services import core
from src.schemas import (
    UserResponse, UserUpdateRequest,
    WorkspaceResponse, WorkspaceCreateRequest, WorkspaceUpdateRequest, WorkspaceListResponse,
    ProjectResponse, ProjectCreateRequest, ProjectUpdateRequest, ProjectListResponse,
    ProjectFileResponse, ProjectFileListResponse,
    AgentResponse, AgentCreateRequest, AgentUpdateRequest, AgentListResponse,
    InstructionTemplateResponse, InstructionTemplateListResponse,
    InstructionGenerateRequest, InstructionImproveRequest, InstructionGenerateResponse,
    IntelligenceModelResponse, IntelligenceModelListResponse,
    ModelRecommendRequest, ModelRecommendResponse,
    PromptExampleResponse, PromptExampleCreateRequest, PromptExampleUpdateRequest, PromptExampleListResponse,
    KnowledgeFileResponse, KnowledgeFileListResponse,
    ChatResponse, ChatDetailResponse, ChatCreateRequest, ChatUpdateRequest, ChatListResponse,
    MessageResponse, MessageCreateRequest, MessagePairResponse, MessageFeedbackRequest, MessageListResponse, MessageCopyResponse,
    ConnectorResponse, ConnectorCreateRequest, ConnectorUpdateRequest, ConnectorListResponse, ConnectorTestResponse,
    FavoriteResponse, FavoriteCreateRequest, FavoriteListResponse,
    NotificationResponse, NotificationListResponse, NotificationCountResponse, NotificationReadAllResponse,
    WorklistItemResponse, WorklistItemCreateRequest, WorklistItemUpdateRequest, WorklistItemListResponse,
    MarketplaceAgentResponse, MarketplaceAgentListResponse, MarketplaceInstallRequest,
    DashboardStatsResponse,
    ArchiveItemResponse, ArchiveListResponse,
)

router = APIRouter()

DEFAULT_USER_ID = "00000000-0000-0000-0000-000000000001"


# Health check
@router.get("/health")
def health_check():
    return {"status": "healthy"}


# User endpoints
@router.get("/users/me", response_model=UserResponse)
def get_current_user(store: dict[str, Any] = Depends(get_store)):
    user = core.get_user(store, DEFAULT_USER_ID)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.put("/users/me", response_model=UserResponse)
def update_current_user(body: UserUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    user = core.update_user(store, DEFAULT_USER_ID, body)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


# Workspace endpoints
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
    return core.create_workspace(store, body, DEFAULT_USER_ID)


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


# Project endpoints
@router.get("/projects", response_model=ProjectListResponse)
def list_projects(
    search: Optional[str] = Query(default=None),
    workspace_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(store, search=search, workspace_id=workspace_id, status=status, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(body: ProjectCreateRequest, store: dict[str, Any] = Depends(get_store)):
    if not core.get_workspace(store, body.workspace_id):
        raise HTTPException(status_code=422, detail="Workspace not found")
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


@router.post("/projects/{project_id}/archive", response_model=ProjectResponse)
def archive_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    project = core.archive_project(store, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


# Project File endpoints
@router.get("/project-files", response_model=ProjectFileListResponse)
def list_project_files(
    project_id: str = Query(...),
    file_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_project_files(store, project_id=project_id, file_type=file_type, page=page, page_size=page_size)


@router.post("/project-files", response_model=ProjectFileResponse, status_code=201)
def upload_project_file(
    project_id: str = Form(...),
    file: UploadFile = File(...),
    description: Optional[str] = Form(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    if not core.get_project(store, project_id):
        raise HTTPException(status_code=422, detail="Project not found")
    return core.create_project_file(store, project_id, file, description)


@router.get("/project-files/{file_id}", response_model=ProjectFileResponse)
def get_project_file(file_id: str, store: dict[str, Any] = Depends(get_store)):
    file = core.get_project_file(store, file_id)
    if not file:
        raise HTTPException(status_code=404, detail="File not found")
    return file


@router.delete("/project-files/{file_id}", status_code=204)
def delete_project_file(file_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_project_file(store, file_id):
        raise HTTPException(status_code=404, detail="File not found")
    return None


# Agent endpoints
@router.get("/agents", response_model=AgentListResponse)
def list_agents(
    search: Optional[str] = Query(default=None),
    workspace_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    model_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_agents(store, search=search, workspace_id=workspace_id, status=status, model_id=model_id, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/agents", response_model=AgentResponse, status_code=201)
def create_agent(body: AgentCreateRequest, store: dict[str, Any] = Depends(get_store)):
    if not core.get_workspace(store, body.workspace_id):
        raise HTTPException(status_code=422, detail="Workspace not found")
    return core.create_agent(store, body)


@router.get("/agents/{agent_id}", response_model=AgentResponse)
def get_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    agent = core.get_agent(store, agent_id)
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
    agent = core.publish_agent(store, agent_id)
    if agent is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    if isinstance(agent, str):
        raise HTTPException(status_code=422, detail=agent)
    return agent


@router.post("/agents/{agent_id}/clone", response_model=AgentResponse, status_code=201)
def clone_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    agent = core.clone_agent(store, agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent


# Instruction Template endpoints
@router.get("/instruction-templates", response_model=InstructionTemplateListResponse)
def list_instruction_templates(
    category: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_instruction_templates(store, category=category, page=page, page_size=page_size)


@router.get("/instruction-templates/{template_id}", response_model=InstructionTemplateResponse)
def get_instruction_template(template_id: str, store: dict[str, Any] = Depends(get_store)):
    template = core.get_instruction_template(store, template_id)
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    return template


@router.post("/instructions/generate", response_model=InstructionGenerateResponse)
def generate_instructions(body: InstructionGenerateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.generate_instructions(store, body)


@router.post("/instructions/improve", response_model=InstructionGenerateResponse)
def improve_instructions(body: InstructionImproveRequest, store: dict[str, Any] = Depends(get_store)):
    return core.improve_instructions(store, body)


# Intelligence Model endpoints
@router.get("/intelligence-models", response_model=IntelligenceModelListResponse)
def list_intelligence_models(
    capability: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_intelligence_models(store, capability=capability, page=page, page_size=page_size)


@router.get("/intelligence-models/{model_id}", response_model=IntelligenceModelResponse)
def get_intelligence_model(model_id: str, store: dict[str, Any] = Depends(get_store)):
    model = core.get_intelligence_model(store, model_id)
    if not model:
        raise HTTPException(status_code=404, detail="Model not found")
    return model


@router.post("/intelligence-models/recommend", response_model=ModelRecommendResponse)
def recommend_intelligence_model(body: ModelRecommendRequest, store: dict[str, Any] = Depends(get_store)):
    return core.recommend_intelligence_model(store, body)


# Prompt Example endpoints
@router.get("/prompt-examples", response_model=PromptExampleListResponse)
def list_prompt_examples(
    agent_id: str = Query(...),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_prompt_examples(store, agent_id=agent_id, page=page, page_size=page_size)


@router.post("/prompt-examples", response_model=PromptExampleResponse, status_code=201)
def create_prompt_example(body: PromptExampleCreateRequest, store: dict[str, Any] = Depends(get_store)):
    if not core.get_agent(store, body.agent_id):
        raise HTTPException(status_code=422, detail="Agent not found")
    return core.create_prompt_example(store, body)


@router.get("/prompt-examples/{example_id}", response_model=PromptExampleResponse)
def get_prompt_example(example_id: str, store: dict[str, Any] = Depends(get_store)):
    example = core.get_prompt_example(store, example_id)
    if not example:
        raise HTTPException(status_code=404, detail="Prompt example not found")
    return example


@router.put("/prompt-examples/{example_id}", response_model=PromptExampleResponse)
def update_prompt_example(example_id: str, body: PromptExampleUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    example = core.update_prompt_example(store, example_id, body)
    if not example:
        raise HTTPException(status_code=404, detail="Prompt example not found")
    return example


@router.delete("/prompt-examples/{example_id}", status_code=204)
def delete_prompt_example(example_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_prompt_example(store, example_id):
        raise HTTPException(status_code=404, detail="Prompt example not found")
    return None


@router.post("/prompt-examples/{example_id}/toggle-visibility", response_model=PromptExampleResponse)
def toggle_prompt_example_visibility(example_id: str, store: dict[str, Any] = Depends(get_store)):
    example = core.toggle_prompt_example_visibility(store, example_id)
    if not example:
        raise HTTPException(status_code=404, detail="Prompt example not found")
    return example


# Knowledge File endpoints
@router.get("/knowledge-files", response_model=KnowledgeFileListResponse)
def list_knowledge_files(
    agent_id: str = Query(...),
    file_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_knowledge_files(store, agent_id=agent_id, file_type=file_type, status=status, page=page, page_size=page_size)


@router.post("/knowledge-files", response_model=KnowledgeFileResponse, status_code=201)
def upload_knowledge_file(
    agent_id: str = Form(...),
    file: UploadFile = File(...),
    store: dict[str, Any] = Depends(get_store),
):
    if not core.get_agent(store, agent_id):
        raise HTTPException(status_code=422, detail="Agent not found")
    return core.create_knowledge_file(store, agent_id, file)


@router.get("/knowledge-files/{file_id}", response_model=KnowledgeFileResponse)
def get_knowledge_file(file_id: str, store: dict[str, Any] = Depends(get_store)):
    file = core.get_knowledge_file(store, file_id)
    if not file:
        raise HTTPException(status_code=404, detail="File not found")
    return file


@router.delete("/knowledge-files/{file_id}", status_code=204)
def delete_knowledge_file(file_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_knowledge_file(store, file_id):
        raise HTTPException(status_code=404, detail="File not found")
    return None


# Chat endpoints
@router.get("/chats", response_model=ChatListResponse)
def list_chats(
    search: Optional[str] = Query(default=None),
    agent_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="updated_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_chats(store, search=search, agent_id=agent_id, project_id=project_id, status=status, sort_by=sort_by, order=order, page=page, page_size=page_size, user_id=DEFAULT_USER_ID)


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(body: ChatCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_chat(store, body, DEFAULT_USER_ID)


@router.get("/chats/{chat_id}", response_model=ChatDetailResponse)
def get_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    chat = core.get_chat_detail(store, chat_id)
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
def archive_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    chat = core.archive_chat(store, chat_id)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


@router.post("/chats/{chat_id}/clear", response_model=ChatResponse)
def clear_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    chat = core.clear_chat(store, chat_id)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


# Message endpoints
@router.get("/messages", response_model=MessageListResponse)
def list_messages(
    chat_id: str = Query(...),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_messages(store, chat_id=chat_id, page=page, page_size=page_size)


@router.post("/messages", response_model=MessagePairResponse, status_code=201)
def send_message(body: MessageCreateRequest, store: dict[str, Any] = Depends(get_store)):
    if not core.get_chat(store, body.chat_id):
        raise HTTPException(status_code=422, detail="Chat not found")
    return core.send_message(store, body)


@router.get("/messages/{message_id}", response_model=MessageResponse)
def get_message(message_id: str, store: dict[str, Any] = Depends(get_store)):
    message = core.get_message(store, message_id)
    if not message:
        raise HTTPException(status_code=404, detail="Message not found")
    return message


@router.post("/messages/{message_id}/copy", response_model=MessageCopyResponse)
def copy_message(message_id: str, store: dict[str, Any] = Depends(get_store)):
    message = core.get_message(store, message_id)
    if not message:
        raise HTTPException(status_code=404, detail="Message not found")
    return {"content": message["content"]}


@router.post("/messages/{message_id}/feedback", response_model=MessageResponse)
def submit_message_feedback(message_id: str, body: MessageFeedbackRequest, store: dict[str, Any] = Depends(get_store)):
    message = core.submit_message_feedback(store, message_id, body)
    if not message:
        raise HTTPException(status_code=404, detail="Message not found")
    return message


# Connector endpoints
@router.get("/connectors", response_model=ConnectorListResponse)
def list_connectors(
    search: Optional[str] = Query(default=None),
    type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_connectors(store, search=search, connector_type=type, status=status, page=page, page_size=page_size)


@router.post("/connectors", response_model=ConnectorResponse, status_code=201)
def create_connector(body: ConnectorCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_connector(store, body, DEFAULT_USER_ID)


@router.get("/connectors/{connector_id}", response_model=ConnectorResponse)
def get_connector(connector_id: str, store: dict[str, Any] = Depends(get_store)):
    connector = core.get_connector(store, connector_id)
    if not connector:
        raise HTTPException(status_code=404, detail="Connector not found")
    return connector


@router.put("/connectors/{connector_id}", response_model=ConnectorResponse)
def update_connector(connector_id: str, body: ConnectorUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    connector = core.update_connector(store, connector_id, body)
    if not connector:
        raise HTTPException(status_code=404, detail="Connector not found")
    return connector


@router.delete("/connectors/{connector_id}", status_code=204)
def delete_connector(connector_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_connector(store, connector_id):
        raise HTTPException(status_code=404, detail="Connector not found")
    return None


@router.post("/connectors/{connector_id}/test", response_model=ConnectorTestResponse)
def test_connector(connector_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.test_connector(store, connector_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Connector not found")
    return result


# Favorite endpoints
@router.get("/favorites", response_model=FavoriteListResponse)
def list_favorites(
    entity_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_favorites(store, user_id=DEFAULT_USER_ID, entity_type=entity_type, page=page, page_size=page_size)


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(body: FavoriteCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_favorite(store, body, DEFAULT_USER_ID)
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(favorite_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_favorite(store, favorite_id):
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


# Notification endpoints
@router.get("/notifications", response_model=NotificationListResponse)
def list_notifications(
    is_read: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_notifications(store, user_id=DEFAULT_USER_ID, is_read=is_read, page=page, page_size=page_size)


@router.get("/notifications/count", response_model=NotificationCountResponse)
def get_notification_count(store: dict[str, Any] = Depends(get_store)):
    return core.get_notification_count(store, DEFAULT_USER_ID)


@router.post("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(notification_id: str, store: dict[str, Any] = Depends(get_store)):
    notification = core.mark_notification_read(store, notification_id)
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
    return notification


@router.post("/notifications/read-all", response_model=NotificationReadAllResponse)
def mark_all_notifications_read(store: dict[str, Any] = Depends(get_store)):
    return core.mark_all_notifications_read(store, DEFAULT_USER_ID)


# Worklist endpoints
@router.get("/worklist", response_model=WorklistItemListResponse)
def list_worklist_items(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    sort_by: str = Query(default="due_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist_items(store, user_id=DEFAULT_USER_ID, search=search, status=status, priority=priority, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/worklist", response_model=WorklistItemResponse, status_code=201)
def create_worklist_item(body: WorklistItemCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_worklist_item(store, body, DEFAULT_USER_ID)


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


# Marketplace endpoints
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
    return core.get_marketplace_agents(store, search=search, category=category, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.get("/marketplace/{agent_id}", response_model=MarketplaceAgentResponse)
def get_marketplace_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    agent = core.get_marketplace_agent(store, agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Marketplace agent not found")
    return agent


@router.post("/marketplace/{agent_id}/install", response_model=AgentResponse, status_code=201)
def install_marketplace_agent(agent_id: str, body: MarketplaceInstallRequest, store: dict[str, Any] = Depends(get_store)):
    if not core.get_workspace(store, body.workspace_id):
        raise HTTPException(status_code=422, detail="Workspace not found")
    agent = core.install_marketplace_agent(store, agent_id, body.workspace_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Marketplace agent not found")
    return agent


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store, DEFAULT_USER_ID)


# Archive endpoints
@router.get("/archives", response_model=ArchiveListResponse)
def list_archives(
    entity_type: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_archives(store, entity_type=entity_type, search=search, page=page, page_size=page_size)


@router.post("/archives/{archive_id}/restore", response_model=ArchiveItemResponse)
def restore_archive(archive_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.restore_archive(store, archive_id)
    if not result:
        raise HTTPException(status_code=404, detail="Archive not found")
    return result