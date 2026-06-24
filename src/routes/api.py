"""API route handlers."""
from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from src.database import get_store
from src.services import core
from src.schemas import (
    AgentCreateRequest, AgentUpdateRequest, AgentResponse, AgentListResponse,
    CategoryCreateRequest, CategoryUpdateRequest, CategoryResponse, CategoryListResponse,
    UserResponse, UserUpdateRequest,
    ProjectCreateRequest, ProjectUpdateRequest, ProjectResponse, ProjectListResponse,
    ChatCreateRequest, ChatResponse, ChatDetailResponse, ChatListResponse,
    ChatMessageCreateRequest, ChatMessageResponse, ArchiveRequest,
    FavoriteCreateRequest, FavoriteResponse, FavoriteListResponse,
    NotificationResponse, NotificationListResponse, UpdatedCountResponse,
    DashboardStatsResponse,
    WorklistItemCreateRequest, WorklistItemUpdateRequest, WorklistItemResponse, WorklistItemListResponse,
    ConnectorResponse, ConnectorListResponse,
    FileUploadResponse,
    FeaturedAgentsResponse,
    MarketplaceSearchResponse,
    SearchSuggestionsResponse,
    QuickActionsResponse,
    RecentChatsResponse,
    ArchivedChatsResponse,
    MarketplaceHomeResponse,
    FeaturedCategoriesResponse,
    PromotionalContentResponse,
)

router = APIRouter()


# Agents endpoints
@router.get("/agents", response_model=AgentListResponse)
def list_agents(
    search: Optional[str] = Query(default=None),
    category_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List AI agents in the marketplace."""
    return core.list_agents(store, search=search, category_id=category_id, status=status,
                            sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/agents", response_model=AgentResponse, status_code=201)
def create_agent(
    body: AgentCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new AI agent."""
    result = core.create_agent(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Invalid category_id")
    return result


@router.get("/agents/{agent_id}", response_model=AgentResponse)
def get_agent(
    agent_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get agent details."""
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
    """Update an AI agent."""
    result = core.update_agent(store, agent_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.delete("/agents/{agent_id}", status_code=204)
def delete_agent(
    agent_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete an AI agent."""
    if not core.delete_agent(store, agent_id):
        raise HTTPException(status_code=404, detail="Agent not found")
    return None


# Categories endpoints
@router.get("/categories", response_model=CategoryListResponse)
def list_categories(
    store: dict[str, Any] = Depends(get_store),
):
    """List agent categories."""
    return core.list_categories(store)


@router.post("/categories", response_model=CategoryResponse, status_code=201)
def create_category(
    body: CategoryCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new category."""
    return core.create_category(store, body)


@router.get("/categories/{category_id}", response_model=CategoryResponse)
def get_category(
    category_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get category details."""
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
    """Update a category."""
    result = core.update_category(store, category_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Category not found")
    return result


@router.delete("/categories/{category_id}", status_code=204)
def delete_category(
    category_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a category."""
    if not core.delete_category(store, category_id):
        raise HTTPException(status_code=404, detail="Category not found")
    return None


# User endpoints
@router.get("/users/me", response_model=UserResponse)
def get_current_user(
    store: dict[str, Any] = Depends(get_store),
):
    """Get current user profile."""
    result = core.get_current_user(store)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.put("/users/me", response_model=UserResponse)
def update_current_user(
    body: UserUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Update current user profile."""
    result = core.update_current_user(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return result


# Projects endpoints
@router.get("/projects", response_model=ProjectListResponse)
def list_projects(
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List user projects."""
    return core.list_projects(store, search=search, page=page, page_size=page_size)


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(
    body: ProjectCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new project."""
    return core.create_project(store, body)


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get project details."""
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
    """Update a project."""
    result = core.update_project(store, project_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a project."""
    if not core.delete_project(store, project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    return None


# Chats endpoints
@router.get("/chats", response_model=ChatListResponse)
def list_chats(
    project_id: Optional[str] = Query(default=None),
    archived: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List user chat sessions."""
    return core.list_chats(store, project_id=project_id, archived=archived, page=page, page_size=page_size)


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(
    body: ChatCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Start a new chat session."""
    return core.create_chat(store, body)


@router.get("/chats/{chat_id}", response_model=ChatDetailResponse)
def get_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get chat details with messages."""
    result = core.get_chat(store, chat_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a chat session."""
    if not core.delete_chat(store, chat_id):
        raise HTTPException(status_code=404, detail="Chat not found")
    return None


@router.patch("/chats/{chat_id}/archive", response_model=ChatResponse)
def archive_chat(
    chat_id: str,
    body: ArchiveRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Archive or unarchive a chat."""
    result = core.archive_chat(store, chat_id, body.archived)
    if result is None:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.post("/chats/{chat_id}/messages", response_model=ChatMessageResponse, status_code=201)
def send_chat_message(
    chat_id: str,
    body: ChatMessageCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Send a message in a chat."""
    result = core.send_chat_message(store, chat_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


# Favorites endpoints
@router.get("/favorites", response_model=FavoriteListResponse)
def list_favorites(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List user's favorite agents."""
    return core.list_favorites(store, page=page, page_size=page_size)


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(
    body: FavoriteCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Add an agent to favorites."""
    result = core.add_favorite(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.delete("/favorites/{agent_id}", status_code=204)
def remove_favorite(
    agent_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Remove an agent from favorites."""
    if not core.remove_favorite(store, agent_id):
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


# Notifications endpoints
@router.get("/notifications", response_model=NotificationListResponse)
def list_notifications(
    unread_only: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    """List user notifications."""
    return core.list_notifications(store, unread_only=unread_only, page=page, page_size=page_size)


@router.patch("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(
    notification_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Mark a notification as read."""
    result = core.mark_notification_read(store, notification_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.patch("/notifications/read-all", response_model=UpdatedCountResponse)
def mark_all_notifications_read(
    store: dict[str, Any] = Depends(get_store),
):
    """Mark all notifications as read."""
    return core.mark_all_notifications_read(store)


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    """Get dashboard statistics."""
    return core.get_dashboard_stats(store)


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
    """List worklist items."""
    return core.list_worklist_items(store, status=status, priority=priority,
                                     sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/worklist", response_model=WorklistItemResponse, status_code=201)
def create_worklist_item(
    body: WorklistItemCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a worklist item."""
    return core.create_worklist_item(store, body)


@router.get("/worklist/{item_id}", response_model=WorklistItemResponse)
def get_worklist_item(
    item_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get worklist item details."""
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
    """Update a worklist item."""
    result = core.update_worklist_item(store, item_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Worklist item not found")
    return result


@router.delete("/worklist/{item_id}", status_code=204)
def delete_worklist_item(
    item_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a worklist item."""
    if not core.delete_worklist_item(store, item_id):
        raise HTTPException(status_code=404, detail="Worklist item not found")
    return None


# Connectors endpoints
@router.get("/connectors", response_model=ConnectorListResponse)
def list_connectors(
    type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List available connectors."""
    return core.list_connectors(store, connector_type=type, page=page, page_size=page_size)


@router.get("/connectors/{connector_id}", response_model=ConnectorResponse)
def get_connector(
    connector_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get connector details."""
    result = core.get_connector(store, connector_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Connector not found")
    return result


# File uploads endpoint
@router.post("/file-uploads", response_model=FileUploadResponse, status_code=201)
def upload_file(
    file: UploadFile = File(...),
    chat_id: Optional[str] = Form(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    """Upload a file for chat context."""
    result = core.upload_file(store, file, chat_id)
    if result is None:
        raise HTTPException(status_code=400, detail="File upload failed")
    return result


# Marketplace endpoints
@router.get("/marketplace/featured-agents", response_model=FeaturedAgentsResponse)
def get_featured_agents(
    limit: int = Query(default=3, ge=1, le=10),
    store: dict[str, Any] = Depends(get_store),
):
    """Get featured AI agents for homepage."""
    return core.get_featured_agents(store, limit=limit)


@router.get("/marketplace/search", response_model=MarketplaceSearchResponse)
def search_marketplace(
    q: Optional[str] = Query(default=None, max_length=500),
    category_id: Optional[str] = Query(default=None),
    min_rating: Optional[float] = Query(default=None, ge=0, le=5),
    pricing_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="relevance"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    """Search marketplace agents."""
    return core.search_marketplace(store, q=q, category_id=category_id, min_rating=min_rating,
                                   pricing_type=pricing_type, sort_by=sort_by, order=order,
                                   page=page, page_size=page_size)


@router.get("/marketplace/suggestions", response_model=SearchSuggestionsResponse)
def get_search_suggestions(
    q: str = Query(min_length=2, max_length=100),
    limit: int = Query(default=5, ge=1, le=10),
    store: dict[str, Any] = Depends(get_store),
):
    """Get search autocomplete suggestions."""
    return core.get_search_suggestions(store, q=q, limit=limit)


@router.get("/marketplace/quick-actions", response_model=QuickActionsResponse)
def get_quick_actions(
    store: dict[str, Any] = Depends(get_store),
):
    """Get homepage quick action cards."""
    return core.get_quick_actions(store)


@router.get("/recent-chats", response_model=RecentChatsResponse)
def get_recent_chats(
    limit: int = Query(default=5, ge=1, le=20),
    store: dict[str, Any] = Depends(get_store),
):
    """Get user's recent chats."""
    return core.get_recent_chats(store, limit=limit)


@router.get("/archived-chats", response_model=ArchivedChatsResponse)
def get_archived_chats(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    """Get user's archived chats."""
    return core.get_archived_chats(store, page=page, page_size=page_size)


@router.get("/marketplace/home", response_model=MarketplaceHomeResponse)
def get_marketplace_home(
    store: dict[str, Any] = Depends(get_store),
):
    """Get marketplace home page data."""
    return core.get_marketplace_home(store)


@router.get("/marketplace/categories/featured", response_model=FeaturedCategoriesResponse)
def get_featured_categories(
    limit: int = Query(default=6, ge=1, le=20),
    store: dict[str, Any] = Depends(get_store),
):
    """Get featured categories for marketplace home."""
    return core.get_featured_categories(store, limit=limit)


@router.get("/marketplace/promotional-content", response_model=PromotionalContentResponse)
def get_promotional_content(
    store: dict[str, Any] = Depends(get_store),
):
    """Get promotional content for marketplace home."""
    return core.get_promotional_content(store)