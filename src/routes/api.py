from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from src.database import get_store
from src.services import core
from src.schemas import (
    AgentCreateRequest, AgentUpdateRequest, AgentResponse, AgentListResponse,
    CategoryCreateRequest, CategoryUpdateRequest, CategoryResponse, CategoryListResponse,
    UserUpdateRequest, UserResponse,
    ProjectCreateRequest, ProjectUpdateRequest, ProjectResponse, ProjectListResponse,
    ChatCreateRequest, ChatResponse, ChatListResponse, ArchiveChatRequest,
    MessageCreateRequest, MessageResponse,
    FavoriteCreateRequest, FavoriteResponse, FavoriteListResponse,
    NotificationResponse, NotificationListResponse, MarkAllReadResponse,
    ConnectorResponse, ConnectorListResponse,
    WorklistItemCreateRequest, WorklistItemUpdateRequest, WorklistItemResponse, WorklistItemListResponse,
    DashboardStatsResponse,
    FileUploadResponse,
)

router = APIRouter()


# Agent endpoints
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
    return core.get_agents(
        store,
        search=search,
        category_id=category_id,
        is_featured=is_featured,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/agents", response_model=AgentResponse, status_code=201)
def create_agent(
    body: AgentCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_agent(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Category not found")
    return result


@router.get("/agents/{agent_id}", response_model=AgentResponse)
def get_agent(
    agent_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_agent(store, agent_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.put("/agents/{agent_id}", response_model=AgentResponse)
def update_agent(
    agent_id: str,
    body: AgentUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_agent(store, agent_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.delete("/agents/{agent_id}", status_code=204)
def delete_agent(
    agent_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    if not core.delete_agent(store, agent_id):
        raise HTTPException(status_code=404, detail="Agent not found")
    return None


# Category endpoints
@router.get("/categories", response_model=CategoryListResponse)
def list_categories(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_categories(store)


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
    result = core.get_category(store, category_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Category not found")
    return result


@router.put("/categories/{category_id}", response_model=CategoryResponse)
def update_category(
    category_id: str,
    body: CategoryUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_category(store, category_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Category not found")
    return result


@router.delete("/categories/{category_id}", status_code=204)
def delete_category(
    category_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_category(store, category_id)
    if result == "has_agents":
        raise HTTPException(status_code=400, detail="Cannot delete category with agents")
    if not result:
        raise HTTPException(status_code=404, detail="Category not found")
    return None


# User endpoints
@router.get("/users/me", response_model=UserResponse)
def get_current_user(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_current_user(store)


@router.put("/users/me", response_model=UserResponse)
def update_current_user(
    body: UserUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.update_current_user(store, body)


# Project endpoints
@router.get("/projects", response_model=ProjectListResponse)
def list_projects(
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(store, search=search, page=page, page_size=page_size)


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(
    body: ProjectCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_project(store, body)


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_project(store, project_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: str,
    body: ProjectUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_project(store, project_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    if not core.delete_project(store, project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    return None


# Chat endpoints
@router.get("/chats", response_model=ChatListResponse)
def list_chats(
    project_id: Optional[str] = Query(default=None),
    is_archived: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_chats(store, project_id=project_id, is_archived=is_archived, page=page, page_size=page_size)


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(
    body: ChatCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_chat(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.get("/chats/{chat_id}", response_model=ChatResponse)
def get_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_chat(store, chat_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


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
    body: ArchiveChatRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.archive_chat(store, chat_id, body.is_archived)
    if result is None:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.post("/chats/{chat_id}/messages", response_model=MessageResponse, status_code=201)
def send_message(
    chat_id: str,
    body: MessageCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.send_message(store, chat_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


# Favorite endpoints
@router.get("/favorites", response_model=FavoriteListResponse)
def list_favorites(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_favorites(store, page=page, page_size=page_size)


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(
    body: FavoriteCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.add_favorite(store, body)
    if result == "agent_not_found":
        raise HTTPException(status_code=404, detail="Agent not found")
    if result == "already_favorited":
        raise HTTPException(status_code=422, detail="Agent already favorited")
    return result


@router.delete("/favorites/{agent_id}", status_code=204)
def remove_favorite(
    agent_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    if not core.remove_favorite(store, agent_id):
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
    return core.list_notifications(store, is_read=is_read, page=page, page_size=page_size)


@router.patch("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(
    notification_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.mark_notification_read(store, notification_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.patch("/notifications/read-all", response_model=MarkAllReadResponse)
def mark_all_notifications_read(
    store: dict[str, Any] = Depends(get_store),
):
    return core.mark_all_notifications_read(store)


# Connector endpoints
@router.get("/connectors", response_model=ConnectorListResponse)
def list_connectors(
    type: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_connectors(store, connector_type=type)


@router.get("/connectors/{connector_id}", response_model=ConnectorResponse)
def get_connector(
    connector_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_connector(store, connector_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Connector not found")
    return result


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
        store,
        status=status,
        priority=priority,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/worklist", response_model=WorklistItemResponse, status_code=201)
def create_worklist_item(
    body: WorklistItemCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_worklist_item(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.get("/worklist/{item_id}", response_model=WorklistItemResponse)
def get_worklist_item(
    item_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_worklist_item(store, item_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Worklist item not found")
    return result


@router.put("/worklist/{item_id}", response_model=WorklistItemResponse)
def update_worklist_item(
    item_id: str,
    body: WorklistItemUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_worklist_item(store, item_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Worklist item not found")
    return result


@router.delete("/worklist/{item_id}", status_code=204)
def delete_worklist_item(
    item_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    if not core.delete_worklist_item(store, item_id):
        raise HTTPException(status_code=404, detail="Worklist item not found")
    return None


# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)


# File upload endpoint
@router.post("/files/upload", response_model=FileUploadResponse, status_code=201)
async def upload_file(
    file: UploadFile = File(...),
    chat_id: Optional[str] = Form(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return await core.upload_file(store, file, chat_id)