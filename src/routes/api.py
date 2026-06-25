"""API routes for AI Marketplace."""
from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from src.database import get_store
from src.services import core
from src.schemas import (
    AgentCreateRequest, AgentUpdateRequest, AgentResponse, AgentListResponse,
    CategoryCreateRequest, CategoryUpdateRequest, CategoryResponse, CategoryListResponse,
    UserUpdateRequest, UserResponse,
    ProjectCreateRequest, ProjectUpdateRequest, ProjectResponse, ProjectListResponse,
    ChatCreateRequest, ChatResponse, ChatListResponse, ChatArchiveRequest,
    MessageCreateRequest, MessageResponse,
    FavoriteCreateRequest, FavoriteResponse, FavoriteListResponse,
    NotificationResponse, NotificationListResponse,
    ConnectorResponse, ConnectorListResponse,
    WorklistItemCreateRequest, WorklistItemUpdateRequest, WorklistItemResponse, WorklistItemListResponse,
    DashboardStatsResponse, FileUploadResponse,
    AgentDraftCreateRequest, AgentDraftResponse, AgentDraftListResponse,
    AgentIdentityUpdateRequest, AgentInstructionsUpdateRequest,
    GenerateInstructionsRequest, ImproveInstructionsRequest, GeneratedInstructionsResponse,
    KnowledgeFileResponse, KnowledgeFileListResponse,
    DraftProgressResponse, InstructionTemplateResponse, InstructionTemplateListResponse,
    AgentIconResponse, AgentIconListResponse,
)

router = APIRouter()

# Default user ID for single-user mode
DEFAULT_USER_ID = "00000000-0000-0000-0000-000000000001"


# ============== AGENTS ==============
@router.get("/agents", response_model=AgentListResponse)
def list_agents(
    search: Optional[str] = Query(default=None),
    category_id: Optional[str] = Query(default=None),
    is_featured: Optional[bool] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_agents(store, search, category_id, is_featured, status, sort_by, order, page, page_size)


@router.post("/agents", response_model=AgentResponse, status_code=201)
def create_agent(
    body: AgentCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    category = store["categories"].get(body.category_id)
    if not category:
        raise HTTPException(status_code=400, detail="Category not found")
    return core.create_agent(store, body, DEFAULT_USER_ID)


@router.get("/agents/{agent_id}", response_model=AgentResponse)
def get_agent(
    agent_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    agent = core.get_agent(store, agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent


@router.put("/agents/{agent_id}", response_model=AgentResponse)
def update_agent(
    agent_id: str,
    body: AgentUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    if body.category_id:
        category = store["categories"].get(body.category_id)
        if not category:
            raise HTTPException(status_code=400, detail="Category not found")
    agent = core.update_agent(store, agent_id, body)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent


@router.delete("/agents/{agent_id}", status_code=204)
def delete_agent(
    agent_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    if not core.delete_agent(store, agent_id):
        raise HTTPException(status_code=404, detail="Agent not found")
    return None


# ============== CATEGORIES ==============
@router.get("/categories", response_model=CategoryListResponse)
def list_categories(
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_categories(store)


@router.post("/categories", response_model=CategoryResponse, status_code=201)
def create_category(
    body: CategoryCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_category(store, body)


@router.get("/categories/{category_id}", response_model=CategoryResponse)
def get_category(
    category_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    category = core.get_category(store, category_id)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category


@router.put("/categories/{category_id}", response_model=CategoryResponse)
def update_category(
    category_id: str,
    body: CategoryUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    category = core.update_category(store, category_id, body)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category


@router.delete("/categories/{category_id}", status_code=204)
def delete_category(
    category_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    if not core.delete_category(store, category_id):
        raise HTTPException(status_code=404, detail="Category not found")
    return None


# ============== USERS ==============
@router.get("/users/me", response_model=UserResponse)
def get_current_user(
    store: dict[str, Any] = Depends(get_store),
):
    user = core.get_user(store, DEFAULT_USER_ID)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.put("/users/me", response_model=UserResponse)
def update_current_user(
    body: UserUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    user = core.update_user(store, DEFAULT_USER_ID, body)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


# ============== PROJECTS ==============
@router.get("/projects", response_model=ProjectListResponse)
def list_projects(
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_projects(store, DEFAULT_USER_ID, search, page, page_size)


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(
    body: ProjectCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_project(store, body, DEFAULT_USER_ID)


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    project = core.get_project(store, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: str,
    body: ProjectUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    project = core.update_project(store, project_id, body)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    if not core.delete_project(store, project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    return None


# ============== CHATS ==============
@router.get("/chats", response_model=ChatListResponse)
def list_chats(
    project_id: Optional[str] = Query(default=None),
    is_archived: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_chats(store, DEFAULT_USER_ID, project_id, is_archived, page, page_size)


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(
    body: ChatCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    if body.project_id and not store["projects"].get(body.project_id):
        raise HTTPException(status_code=400, detail="Project not found")
    return core.create_chat(store, body, DEFAULT_USER_ID)


@router.get("/chats/{chat_id}", response_model=ChatResponse)
def get_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    chat = core.get_chat(store, chat_id)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    if not core.delete_chat(store, chat_id):
        raise HTTPException(status_code=404, detail="Chat not found")
    return None


@router.patch("/chats/{chat_id}/archive", response_model=ChatResponse)
def archive_chat(
    chat_id: str,
    body: ChatArchiveRequest,
    store: dict[str, Any] = Depends(get_store),
):
    chat = core.archive_chat(store, chat_id, body.is_archived)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


@router.post("/chats/{chat_id}/messages", response_model=MessageResponse, status_code=201)
def send_message(
    chat_id: str,
    body: MessageCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    chat = store["chats"].get(chat_id)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return core.send_message(store, chat_id, body)


# ============== FAVORITES ==============
@router.get("/favorites", response_model=FavoriteListResponse)
def list_favorites(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_favorites(store, DEFAULT_USER_ID, page, page_size)


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(
    body: FavoriteCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    agent = store["agents"].get(body.agent_id)
    if not agent:
        raise HTTPException(status_code=400, detail="Agent not found")
    existing = [f for f in store["favorites"].values() 
                if f["user_id"] == DEFAULT_USER_ID and f["agent_id"] == body.agent_id]
    if existing:
        raise HTTPException(status_code=400, detail="Agent already in favorites")
    return core.add_favorite(store, body, DEFAULT_USER_ID)


@router.delete("/favorites/{agent_id}", status_code=204)
def remove_favorite(
    agent_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    if not core.remove_favorite(store, DEFAULT_USER_ID, agent_id):
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


# ============== NOTIFICATIONS ==============
@router.get("/notifications", response_model=NotificationListResponse)
def list_notifications(
    is_read: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_notifications(store, DEFAULT_USER_ID, is_read, page, page_size)


@router.patch("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(
    notification_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    notification = core.mark_notification_read(store, notification_id)
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
    return notification


@router.patch("/notifications/read-all")
def mark_all_notifications_read(
    store: dict[str, Any] = Depends(get_store),
):
    count = core.mark_all_notifications_read(store, DEFAULT_USER_ID)
    return {"updated_count": count}


# ============== CONNECTORS ==============
@router.get("/connectors", response_model=ConnectorListResponse)
def list_connectors(
    type: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_connectors(store, type)


@router.get("/connectors/{connector_id}", response_model=ConnectorResponse)
def get_connector(
    connector_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    connector = core.get_connector(store, connector_id)
    if not connector:
        raise HTTPException(status_code=404, detail="Connector not found")
    return connector


# ============== WORKLIST ==============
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
    return core.list_worklist_items(store, DEFAULT_USER_ID, status, priority, sort_by, order, page, page_size)


@router.post("/worklist", response_model=WorklistItemResponse, status_code=201)
def create_worklist_item(
    body: WorklistItemCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    if body.project_id and not store["projects"].get(body.project_id):
        raise HTTPException(status_code=400, detail="Project not found")
    return core.create_worklist_item(store, body, DEFAULT_USER_ID)


@router.get("/worklist/{item_id}", response_model=WorklistItemResponse)
def get_worklist_item(
    item_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    item = core.get_worklist_item(store, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Worklist item not found")
    return item


@router.put("/worklist/{item_id}", response_model=WorklistItemResponse)
def update_worklist_item(
    item_id: str,
    body: WorklistItemUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    if body.project_id and not store["projects"].get(body.project_id):
        raise HTTPException(status_code=400, detail="Project not found")
    item = core.update_worklist_item(store, item_id, body)
    if not item:
        raise HTTPException(status_code=404, detail="Worklist item not found")
    return item


@router.delete("/worklist/{item_id}", status_code=204)
def delete_worklist_item(
    item_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    if not core.delete_worklist_item(store, item_id):
        raise HTTPException(status_code=404, detail="Worklist item not found")
    return None


# ============== DASHBOARD ==============
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store, DEFAULT_USER_ID)


# ============== FILE UPLOAD ==============
@router.post("/files/upload", response_model=FileUploadResponse, status_code=201)
async def upload_file(
    file: UploadFile = File(...),
    chat_id: Optional[str] = Form(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    if chat_id and not store["chats"].get(chat_id):
        raise HTTPException(status_code=400, detail="Chat not found")
    return await core.upload_file(store, file, chat_id, DEFAULT_USER_ID)


# ============== AGENT DRAFTS ==============
@router.post("/agent-drafts", response_model=AgentDraftResponse, status_code=201)
def create_agent_draft(
    body: AgentDraftCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_agent_draft(store, DEFAULT_USER_ID, body)


@router.get("/agent-drafts", response_model=AgentDraftListResponse)
def list_agent_drafts(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    status: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_agent_drafts(store, DEFAULT_USER_ID, status, page, page_size)


@router.get("/agent-drafts/{draft_id}", response_model=AgentDraftResponse)
def get_agent_draft(
    draft_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    draft = core.get_agent_draft(store, draft_id, DEFAULT_USER_ID)
    if not draft:
        raise HTTPException(status_code=404, detail="Agent draft not found")
    return draft


@router.delete("/agent-drafts/{draft_id}", status_code=204)
def delete_agent_draft(
    draft_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    if not core.delete_agent_draft(store, draft_id, DEFAULT_USER_ID):
        raise HTTPException(status_code=404, detail="Agent draft not found")
    return None


@router.put("/agent-drafts/{draft_id}/identity", response_model=AgentDraftResponse)
def update_agent_identity(
    draft_id: str,
    body: AgentIdentityUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    if body.icon_id:
        icon = store["agent_icons"].get(body.icon_id)
        if not icon or not icon.get("is_active", True):
            raise HTTPException(status_code=422, detail="Invalid icon_id")
    draft = core.update_agent_identity(store, draft_id, DEFAULT_USER_ID, body)
    if not draft:
        raise HTTPException(status_code=404, detail="Agent draft not found")
    return draft


@router.put("/agent-drafts/{draft_id}/instructions", response_model=AgentDraftResponse)
def update_agent_instructions(
    draft_id: str,
    body: AgentInstructionsUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    if body.template_id:
        template = store["instruction_templates"].get(body.template_id)
        if not template or not template.get("is_active", True):
            raise HTTPException(status_code=422, detail="Invalid template_id")
    draft = core.update_agent_instructions(store, draft_id, DEFAULT_USER_ID, body)
    if not draft:
        raise HTTPException(status_code=404, detail="Agent draft not found")
    return draft


@router.post("/agent-drafts/{draft_id}/instructions/generate", response_model=GeneratedInstructionsResponse)
def generate_agent_instructions(
    draft_id: str,
    body: GenerateInstructionsRequest,
    store: dict[str, Any] = Depends(get_store),
):
    draft = store["agent_drafts"].get(draft_id)
    if not draft or draft["user_id"] != DEFAULT_USER_ID:
        raise HTTPException(status_code=404, detail="Agent draft not found")
    template = store["instruction_templates"].get(body.template_id)
    if not template or not template.get("is_active", True):
        raise HTTPException(status_code=422, detail="Invalid template_id")
    return core.generate_instructions(store, body.template_id, body.context)


@router.post("/agent-drafts/{draft_id}/instructions/improve", response_model=GeneratedInstructionsResponse)
def improve_agent_instructions(
    draft_id: str,
    body: ImproveInstructionsRequest,
    store: dict[str, Any] = Depends(get_store),
):
    draft = store["agent_drafts"].get(draft_id)
    if not draft or draft["user_id"] != DEFAULT_USER_ID:
        raise HTTPException(status_code=404, detail="Agent draft not found")
    return core.improve_instructions(body.current_instructions, body.improvement_focus)


@router.get("/agent-drafts/{draft_id}/knowledge", response_model=KnowledgeFileListResponse)
def get_agent_knowledge_files(
    draft_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    draft = store["agent_drafts"].get(draft_id)
    if not draft or draft["user_id"] != DEFAULT_USER_ID:
        raise HTTPException(status_code=404, detail="Agent draft not found")
    return core.get_knowledge_files(store, draft_id)


@router.post("/agent-drafts/{draft_id}/knowledge", response_model=KnowledgeFileResponse, status_code=201)
async def upload_knowledge_file(
    draft_id: str,
    file: UploadFile = File(...),
    store: dict[str, Any] = Depends(get_store),
):
    draft = store["agent_drafts"].get(draft_id)
    if not draft or draft["user_id"] != DEFAULT_USER_ID:
        raise HTTPException(status_code=404, detail="Agent draft not found")
    
    allowed_types = ["pdf", "docx", "csv", "txt"]
    ext = file.filename.split(".")[-1].lower() if file.filename else ""
    if ext not in allowed_types:
        raise HTTPException(status_code=422, detail=f"File type must be one of: {', '.join(allowed_types)}")
    
    content = await file.read()
    if len(content) > 50 * 1024 * 1024:
        raise HTTPException(status_code=422, detail="File size must be less than 50MB")
    
    return core.upload_knowledge_file(store, draft_id, file.filename, ext, len(content), DEFAULT_USER_ID)


@router.delete("/agent-drafts/{draft_id}/knowledge/{file_id}", status_code=204)
def delete_knowledge_file(
    draft_id: str,
    file_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    draft = store["agent_drafts"].get(draft_id)
    if not draft or draft["user_id"] != DEFAULT_USER_ID:
        raise HTTPException(status_code=404, detail="Agent draft not found")
    if not core.delete_knowledge_file(store, draft_id, file_id):
        raise HTTPException(status_code=404, detail="Knowledge file not found")
    return None


@router.get("/agent-drafts/{draft_id}/progress", response_model=DraftProgressResponse)
def get_draft_progress(
    draft_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    draft = store["agent_drafts"].get(draft_id)
    if not draft or draft["user_id"] != DEFAULT_USER_ID:
        raise HTTPException(status_code=404, detail="Agent draft not found")
    return core.get_draft_progress(store, draft_id)


# ============== INSTRUCTION TEMPLATES ==============
@router.get("/instruction-templates", response_model=InstructionTemplateListResponse)
def list_instruction_templates(
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_instruction_templates(store)


@router.get("/instruction-templates/{template_id}", response_model=InstructionTemplateResponse)
def get_instruction_template(
    template_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    template = core.get_instruction_template(store, template_id)
    if not template:
        raise HTTPException(status_code=404, detail="Instruction template not found")
    return template


# ============== AGENT ICONS ==============
@router.get("/agent-icons", response_model=AgentIconListResponse)
def list_agent_icons(
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_agent_icons(store)