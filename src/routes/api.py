"""API route handlers."""
from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from fastapi.responses import StreamingResponse
import io

from src.database import get_store
from src.services import core
from src.schemas import (
    UserUpdateRequest, UserResponse,
    AgentCreateRequest, AgentUpdateRequest, AgentResponse, AgentListResponse,
    GenerateInstructionsRequest, ImproveInstructionsRequest, GenerateInstructionsResponse,
    ModelRecommendationRequest, ModelRecommendationResponse,
    AIModelResponse, InstructionTemplateResponse,
    ProjectCreateRequest, ProjectUpdateRequest, ProjectResponse, ProjectListResponse,
    ChatCreateRequest, ChatUpdateRequest, ChatResponse, ChatDetailResponse, ChatListResponse,
    MessageCreateRequest, MessageFeedbackRequest, MessageResponse, MessagePairResponse, MessageListResponse,
    FileResponse, FileListResponse,
    MarketplaceAgentResponse, MarketplaceAgentListResponse, MarketplaceAgentDetailResponse,
    FavoriteCreateRequest, FavoriteResponse, FavoriteListResponse,
    ConnectorCreateRequest, ConnectorUpdateRequest, ConnectorResponse, ConnectorListResponse, ConnectorTestResponse,
    NotificationResponse, NotificationListResponse,
    WorklistItemCreateRequest, WorklistItemUpdateRequest, WorklistItemResponse, WorklistItemListResponse,
    DashboardStatsResponse,
)

router = APIRouter()

DEFAULT_USER_ID = "00000000-0000-0000-0000-000000000001"


# User endpoints
@router.get("/users/me", response_model=UserResponse)
def get_current_user(store: dict[str, Any] = Depends(get_store)):
    result = core.get_current_user(store, DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.put("/users/me", response_model=UserResponse)
def update_current_user(body: UserUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_current_user(store, DEFAULT_USER_ID, body)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


# Agent endpoints
@router.get("/agents", response_model=AgentListResponse)
def list_agents(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    model_id: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    created_by: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_agents(
        store, search=search, status=status, model_id=model_id,
        category=category, created_by=created_by, sort_by=sort_by,
        order=order, page=page, page_size=page_size
    )


@router.post("/agents", response_model=AgentResponse, status_code=201)
def create_agent(body: AgentCreateRequest, store: dict[str, Any] = Depends(get_store)):
    if body.model_id:
        model = store["ai_models"].get(body.model_id)
        if not model:
            raise HTTPException(status_code=404, detail="AI Model not found")
    return core.create_agent(store, DEFAULT_USER_ID, body)


@router.get("/agents/{agent_id}", response_model=AgentResponse)
def get_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_agent(store, agent_id)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.put("/agents/{agent_id}", response_model=AgentResponse)
def update_agent(agent_id: str, body: AgentUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    if body.model_id:
        model = store["ai_models"].get(body.model_id)
        if not model:
            raise HTTPException(status_code=404, detail="AI Model not found")
    result = core.update_agent(store, agent_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.delete("/agents/{agent_id}", status_code=204)
def delete_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_agent(store, agent_id):
        raise HTTPException(status_code=404, detail="Agent not found")
    return None


@router.post("/agents/{agent_id}/publish", response_model=AgentResponse)
def publish_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    agent = store["agents"].get(agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    if not agent.get("name") or not agent.get("instructions") or not agent.get("model_id"):
        raise HTTPException(status_code=422, detail="Agent must have name, instructions, and model_id to publish")
    result = core.publish_agent(store, agent_id)
    return result


@router.post("/agents/{agent_id}/clone", response_model=AgentResponse, status_code=201)
def clone_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    agent = store["agents"].get(agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return core.clone_agent(store, agent_id, DEFAULT_USER_ID)


@router.post("/agents/{agent_id}/archive", response_model=AgentResponse)
def archive_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    agent = store["agents"].get(agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return core.archive_agent(store, agent_id)


@router.post("/agents/instructions/generate", response_model=GenerateInstructionsResponse)
def generate_agent_instructions(body: GenerateInstructionsRequest, store: dict[str, Any] = Depends(get_store)):
    return core.generate_instructions(store, body)


@router.post("/agents/instructions/improve", response_model=GenerateInstructionsResponse)
def improve_agent_instructions(body: ImproveInstructionsRequest, store: dict[str, Any] = Depends(get_store)):
    return core.improve_instructions(store, body)


@router.post("/agents/model-recommendation", response_model=ModelRecommendationResponse)
def get_model_recommendation(body: ModelRecommendationRequest, store: dict[str, Any] = Depends(get_store)):
    return core.get_model_recommendation(store, body)


# AI Models endpoints
@router.get("/ai-models", response_model=List[AIModelResponse])
def list_ai_models(store: dict[str, Any] = Depends(get_store)):
    return core.list_ai_models(store)


# Instruction Templates endpoints
@router.get("/instruction-templates", response_model=List[InstructionTemplateResponse])
def list_instruction_templates(store: dict[str, Any] = Depends(get_store)):
    return core.list_instruction_templates(store)


# Project endpoints
@router.get("/projects", response_model=ProjectListResponse)
def list_projects(
    search: Optional[str] = Query(default=None),
    sort_by: str = Query(default="updated_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(store, DEFAULT_USER_ID, search=search, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(body: ProjectCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_project(store, DEFAULT_USER_ID, body)


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_project(store, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(project_id: str, body: ProjectUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_project(store, project_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_project(store, project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    return None


# Chat endpoints
@router.get("/chats", response_model=ChatListResponse)
def list_chats(
    search: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    agent_id: Optional[str] = Query(default=None),
    is_archived: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="updated_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_chats(
        store, DEFAULT_USER_ID, search=search, project_id=project_id,
        agent_id=agent_id, is_archived=is_archived, sort_by=sort_by,
        order=order, page=page, page_size=page_size
    )


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(body: ChatCreateRequest, store: dict[str, Any] = Depends(get_store)):
    if body.agent_id and body.agent_id not in store["agents"]:
        raise HTTPException(status_code=404, detail="Agent not found")
    if body.project_id and body.project_id not in store["projects"]:
        raise HTTPException(status_code=404, detail="Project not found")
    return core.create_chat(store, DEFAULT_USER_ID, body)


@router.get("/chats/{chat_id}", response_model=ChatDetailResponse)
def get_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_chat_detail(store, chat_id)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.put("/chats/{chat_id}", response_model=ChatResponse)
def update_chat(chat_id: str, body: ChatUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    if body.project_id and body.project_id not in store["projects"]:
        raise HTTPException(status_code=404, detail="Project not found")
    result = core.update_chat(store, chat_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_chat(store, chat_id):
        raise HTTPException(status_code=404, detail="Chat not found")
    return None


@router.post("/chats/{chat_id}/archive", response_model=ChatResponse)
def archive_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.archive_chat(store, chat_id)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


# Message endpoints
@router.get("/chats/{chat_id}/messages", response_model=MessageListResponse)
def list_chat_messages(
    chat_id: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    if chat_id not in store["chats"]:
        raise HTTPException(status_code=404, detail="Chat not found")
    return core.list_chat_messages(store, chat_id, page=page, page_size=page_size)


@router.post("/chats/{chat_id}/messages", response_model=MessagePairResponse, status_code=201)
def send_message(chat_id: str, body: MessageCreateRequest, store: dict[str, Any] = Depends(get_store)):
    if chat_id not in store["chats"]:
        raise HTTPException(status_code=404, detail="Chat not found")
    return core.send_message(store, chat_id, body)


@router.post("/chats/{chat_id}/messages/{message_id}/feedback", response_model=MessageResponse)
def submit_message_feedback(
    chat_id: str, message_id: str, body: MessageFeedbackRequest, store: dict[str, Any] = Depends(get_store)
):
    if chat_id not in store["chats"]:
        raise HTTPException(status_code=404, detail="Chat not found")
    result = core.submit_message_feedback(store, chat_id, message_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Message not found")
    return result


@router.post("/chats/{chat_id}/messages/{message_id}/copy")
def copy_message_content(chat_id: str, message_id: str, store: dict[str, Any] = Depends(get_store)):
    if chat_id not in store["chats"]:
        raise HTTPException(status_code=404, detail="Chat not found")
    result = core.copy_message_content(store, chat_id, message_id)
    if not result:
        raise HTTPException(status_code=404, detail="Message not found")
    return result


# File endpoints
@router.get("/files", response_model=FileListResponse)
def list_files(
    search: Optional[str] = Query(default=None),
    file_type: Optional[str] = Query(default=None),
    agent_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_files(
        store, DEFAULT_USER_ID, search=search, file_type=file_type,
        agent_id=agent_id, project_id=project_id, sort_by=sort_by,
        order=order, page=page, page_size=page_size
    )


@router.post("/files", response_model=FileResponse, status_code=201)
def upload_file(
    file: UploadFile = File(...),
    agent_id: Optional[str] = Form(default=None),
    project_id: Optional[str] = Form(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    if agent_id and agent_id not in store["agents"]:
        raise HTTPException(status_code=404, detail="Agent not found")
    if project_id and project_id not in store["projects"]:
        raise HTTPException(status_code=404, detail="Project not found")
    return core.upload_file(store, DEFAULT_USER_ID, file, agent_id, project_id)


@router.get("/files/{file_id}", response_model=FileResponse)
def get_file(file_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_file(store, file_id)
    if not result:
        raise HTTPException(status_code=404, detail="File not found")
    return result


@router.delete("/files/{file_id}", status_code=204)
def delete_file(file_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_file(store, file_id):
        raise HTTPException(status_code=404, detail="File not found")
    return None


@router.get("/files/{file_id}/download")
def download_file(file_id: str, store: dict[str, Any] = Depends(get_store)):
    file_record = store["files"].get(file_id)
    if not file_record:
        raise HTTPException(status_code=404, detail="File not found")
    content = file_record.get("content", b"")
    return StreamingResponse(
        io.BytesIO(content),
        media_type=file_record.get("mime_type", "application/octet-stream"),
        headers={"Content-Disposition": f"attachment; filename={file_record['original_filename']}"}
    )


# Marketplace endpoints
@router.get("/marketplace/agents", response_model=MarketplaceAgentListResponse)
def list_marketplace_agents(
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    model_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="usage_count"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_marketplace_agents(
        store, DEFAULT_USER_ID, search=search, category=category,
        model_id=model_id, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.get("/marketplace/agents/{agent_id}", response_model=MarketplaceAgentDetailResponse)
def get_marketplace_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_marketplace_agent(store, agent_id, DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found or not published")
    return result


# Favorite endpoints
@router.get("/favorites", response_model=FavoriteListResponse)
def list_favorites(
    type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_favorites(store, DEFAULT_USER_ID, item_type=type, page=page, page_size=page_size)


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(body: FavoriteCreateRequest, store: dict[str, Any] = Depends(get_store)):
    if body.item_type == "agent" and body.item_id not in store["agents"]:
        raise HTTPException(status_code=404, detail="Agent not found")
    if body.item_type == "project" and body.item_id not in store["projects"]:
        raise HTTPException(status_code=404, detail="Project not found")
    
    for fav in store["favorites"].values():
        if fav["user_id"] == DEFAULT_USER_ID and fav["item_type"] == body.item_type and fav["item_id"] == body.item_id:
            raise HTTPException(status_code=422, detail="Already favorited")
    
    return core.add_favorite(store, DEFAULT_USER_ID, body)


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(favorite_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.remove_favorite(store, favorite_id):
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


# Connector endpoints
@router.get("/connectors", response_model=ConnectorListResponse)
def list_connectors(
    status: Optional[str] = Query(default=None),
    type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_connectors(store, DEFAULT_USER_ID, status=status, connector_type=type, page=page, page_size=page_size)


@router.post("/connectors", response_model=ConnectorResponse, status_code=201)
def create_connector(body: ConnectorCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_connector(store, DEFAULT_USER_ID, body)


@router.get("/connectors/{connector_id}", response_model=ConnectorResponse)
def get_connector(connector_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_connector(store, connector_id)
    if not result:
        raise HTTPException(status_code=404, detail="Connector not found")
    return result


@router.put("/connectors/{connector_id}", response_model=ConnectorResponse)
def update_connector(connector_id: str, body: ConnectorUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_connector(store, connector_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Connector not found")
    return result


@router.delete("/connectors/{connector_id}", status_code=204)
def delete_connector(connector_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_connector(store, connector_id):
        raise HTTPException(status_code=404, detail="Connector not found")
    return None


@router.post("/connectors/{connector_id}/test", response_model=ConnectorTestResponse)
def test_connector(connector_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.test_connector(store, connector_id)
    if not result:
        raise HTTPException(status_code=404, detail="Connector not found")
    return result


# Notification endpoints
@router.get("/notifications", response_model=NotificationListResponse)
def list_notifications(
    is_read: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_notifications(store, DEFAULT_USER_ID, is_read=is_read, page=page, page_size=page_size)


@router.get("/notifications/unread-count")
def get_unread_notification_count(store: dict[str, Any] = Depends(get_store)):
    return core.get_unread_notification_count(store, DEFAULT_USER_ID)


@router.patch("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(notification_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.mark_notification_read(store, notification_id)
    if not result:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.post("/notifications/mark-all-read")
def mark_all_notifications_read(store: dict[str, Any] = Depends(get_store)):
    return core.mark_all_notifications_read(store, DEFAULT_USER_ID)


# Worklist endpoints
@router.get("/worklist", response_model=WorklistItemListResponse)
def list_worklist_items(
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    sort_by: str = Query(default="due_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist_items(
        store, DEFAULT_USER_ID, status=status, priority=priority,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/worklist", response_model=WorklistItemResponse, status_code=201)
def create_worklist_item(body: WorklistItemCreateRequest, store: dict[str, Any] = Depends(get_store)):
    if body.agent_id and body.agent_id not in store["agents"]:
        raise HTTPException(status_code=404, detail="Agent not found")
    if body.project_id and body.project_id not in store["projects"]:
        raise HTTPException(status_code=404, detail="Project not found")
    return core.create_worklist_item(store, DEFAULT_USER_ID, body)


@router.get("/worklist/{item_id}", response_model=WorklistItemResponse)
def get_worklist_item(item_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_worklist_item(store, item_id)
    if not result:
        raise HTTPException(status_code=404, detail="Worklist item not found")
    return result


@router.put("/worklist/{item_id}", response_model=WorklistItemResponse)
def update_worklist_item(item_id: str, body: WorklistItemUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_worklist_item(store, item_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Worklist item not found")
    return result


@router.delete("/worklist/{item_id}", status_code=204)
def delete_worklist_item(item_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_worklist_item(store, item_id):
        raise HTTPException(status_code=404, detail="Worklist item not found")
    return None


# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store, DEFAULT_USER_ID)