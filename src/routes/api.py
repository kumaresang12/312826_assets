"""API route handlers."""
from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from src.database import get_store
from src.services import core
from src.schemas import (
    UserCreate, UserUpdate, UserResponse, UserListResponse,
    LoginRequest, SessionResponse,
    CategoryCreate, CategoryUpdate, CategoryResponse,
    LLMModelResponse,
    AgentCreate, AgentUpdate, AgentResponse, AgentListResponse, AgentDetailResponse,
    AgentIdentityUpdate, AgentInstructionsUpdate, AgentIntelligenceUpdate,
    AgentPublishRequest, AgentListingResponse, AgentListingDetailResponse,
    MarketplaceListResponse,
    KnowledgeFileResponse,
    PreviewChatRequest, PreviewChatResponse,
    InstructionTemplateResponse, GenerateInstructionsRequest, ImproveInstructionsRequest, GenerateInstructionsResponse,
    ReviewCreate, ReviewResponse, ReviewListResponse,
    OrderCreate, OrderResponse, OrderListResponse,
    PurchasedAgentResponse, PurchasedAgentListResponse,
    SellerDashboardResponse, EarningsResponse,
    ProjectCreate, ProjectUpdate, ProjectResponse, ProjectListResponse,
    ChatCreate, ChatResponse, ChatListResponse, ChatDetailResponse, ChatMessageCreate, ChatMessageResponse,
    FavoriteCreate, FavoriteResponse, FavoriteListResponse,
    NotificationResponse, NotificationListResponse, NotificationCountResponse,
    WorklistItemCreate, WorklistItemUpdate, WorklistItemResponse, WorklistResponse,
    DashboardResponse,
)

router = APIRouter()


# User endpoints
@router.get("/users", response_model=UserListResponse)
def list_users(
    search: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_users(store, search=search, role=role, page=page, page_size=page_size)


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: UserCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_user(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Email already exists")
    return result


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    user = core.get_user(store, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.put("/users/{user_id}", response_model=UserResponse)
def update_user(user_id: str, body: UserUpdate, store: dict[str, Any] = Depends(get_store)):
    user = core.update_user(store, user_id, body)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.delete("/users/{user_id}", status_code=204)
def delete_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_user(store, user_id):
        raise HTTPException(status_code=404, detail="User not found")
    return None


# Auth endpoints
@router.post("/auth/login", response_model=SessionResponse)
def login(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.login(store, body)
    if not result:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return result


@router.post("/auth/logout", status_code=204)
def logout(store: dict[str, Any] = Depends(get_store)):
    core.logout(store)
    return None


@router.get("/auth/me", response_model=UserResponse)
def get_current_user(store: dict[str, Any] = Depends(get_store)):
    user = core.get_current_user(store)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user


# Category endpoints
@router.get("/categories", response_model=List[CategoryResponse])
def list_categories(store: dict[str, Any] = Depends(get_store)):
    return core.list_categories(store)


@router.post("/categories", response_model=CategoryResponse, status_code=201)
def create_category(body: CategoryCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_category(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Category name or slug already exists")
    return result


@router.get("/categories/{category_id}", response_model=CategoryResponse)
def get_category(category_id: str, store: dict[str, Any] = Depends(get_store)):
    category = core.get_category(store, category_id)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category


@router.put("/categories/{category_id}", response_model=CategoryResponse)
def update_category(category_id: str, body: CategoryUpdate, store: dict[str, Any] = Depends(get_store)):
    category = core.update_category(store, category_id, body)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category


@router.delete("/categories/{category_id}", status_code=204)
def delete_category(category_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_category(store, category_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Category not found")
    if result == "in_use":
        raise HTTPException(status_code=400, detail="Category is in use by agents")
    return None


# LLM Model endpoints
@router.get("/llm-models", response_model=List[LLMModelResponse])
def list_llm_models(store: dict[str, Any] = Depends(get_store)):
    return core.list_llm_models(store)


@router.get("/llm-models/{model_id}", response_model=LLMModelResponse)
def get_llm_model(model_id: str, store: dict[str, Any] = Depends(get_store)):
    model = core.get_llm_model(store, model_id)
    if not model:
        raise HTTPException(status_code=404, detail="LLM model not found")
    return model


# Agent endpoints
@router.get("/agents", response_model=AgentListResponse)
def list_agents(
    search: Optional[str] = Query(default=None),
    category_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    seller_id: Optional[str] = Query(default=None),
    min_price: Optional[float] = Query(default=None, ge=0),
    max_price: Optional[float] = Query(default=None, ge=0),
    min_rating: Optional[float] = Query(default=None, ge=0, le=5),
    sort_by: Optional[str] = Query(default=None),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_agents(
        store, search=search, category_id=category_id, status=status,
        seller_id=seller_id, min_price=min_price, max_price=max_price,
        min_rating=min_rating, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )


@router.post("/agents", response_model=AgentResponse, status_code=201)
def create_agent(body: AgentCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_agent(store, body)


@router.get("/agents/{agent_id}", response_model=AgentDetailResponse)
def get_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    agent = core.get_agent_detail(store, agent_id)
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
    result = core.delete_agent(store, agent_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Agent not found")
    if result == "has_orders":
        raise HTTPException(status_code=400, detail="Agent has active orders")
    return None


@router.put("/agents/{agent_id}/identity", response_model=AgentResponse)
def update_agent_identity(agent_id: str, body: AgentIdentityUpdate, store: dict[str, Any] = Depends(get_store)):
    agent = core.update_agent_identity(store, agent_id, body)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent


@router.put("/agents/{agent_id}/instructions", response_model=AgentResponse)
def update_agent_instructions(agent_id: str, body: AgentInstructionsUpdate, store: dict[str, Any] = Depends(get_store)):
    agent = core.update_agent_instructions(store, agent_id, body)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent


@router.put("/agents/{agent_id}/intelligence", response_model=AgentResponse)
def update_agent_intelligence(agent_id: str, body: AgentIntelligenceUpdate, store: dict[str, Any] = Depends(get_store)):
    agent = core.update_agent_intelligence(store, agent_id, body)
    if agent is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    if agent == "invalid_model":
        raise HTTPException(status_code=422, detail="Invalid LLM model ID")
    return agent


@router.get("/agents/{agent_id}/knowledge", response_model=List[KnowledgeFileResponse])
def list_agent_knowledge_files(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.list_agent_knowledge_files(store, agent_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.post("/agents/{agent_id}/knowledge", response_model=KnowledgeFileResponse, status_code=201)
def upload_knowledge_file(agent_id: str, file: UploadFile = File(...), store: dict[str, Any] = Depends(get_store)):
    result = core.upload_knowledge_file(store, agent_id, file)
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    if result == "invalid_type":
        raise HTTPException(status_code=400, detail="Invalid file type. Allowed: pdf, docx, csv, txt")
    return result


@router.delete("/agents/{agent_id}/knowledge/{file_id}", status_code=204)
def delete_knowledge_file(agent_id: str, file_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_knowledge_file(store, agent_id, file_id)
    if result == "agent_not_found":
        raise HTTPException(status_code=404, detail="Agent not found")
    if result == "file_not_found":
        raise HTTPException(status_code=404, detail="Knowledge file not found")
    return None


@router.post("/agents/{agent_id}/preview", response_model=PreviewChatResponse)
def preview_agent_chat(agent_id: str, body: PreviewChatRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.preview_agent_chat(store, agent_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    if result == "no_model":
        raise HTTPException(status_code=422, detail="Agent has no LLM model configured")
    return result


@router.post("/agents/{agent_id}/preview/clear", status_code=204)
def clear_preview_chat(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.clear_preview_chat(store, agent_id)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return None


@router.post("/agents/{agent_id}/publish", response_model=AgentListingResponse)
def publish_agent(agent_id: str, body: AgentPublishRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.publish_agent(store, agent_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    if result == "incomplete":
        raise HTTPException(status_code=400, detail="Agent must be at least 80% complete to publish")
    if result == "already_published":
        raise HTTPException(status_code=400, detail="Agent is already published")
    return result


@router.post("/agents/{agent_id}/clone", response_model=AgentResponse, status_code=201)
def clone_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.clone_agent(store, agent_id)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.get("/agents/{agent_id}/reviews", response_model=ReviewListResponse)
def list_agent_reviews(
    agent_id: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.list_agent_reviews(store, agent_id, page=page, page_size=page_size)
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.post("/agents/{agent_id}/reviews", response_model=ReviewResponse, status_code=201)
def create_review(agent_id: str, body: ReviewCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_review(store, agent_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    if result == "not_purchased":
        raise HTTPException(status_code=400, detail="You must purchase the agent before reviewing")
    if result == "already_reviewed":
        raise HTTPException(status_code=400, detail="You have already reviewed this agent")
    return result


# Instruction Template endpoints
@router.get("/instruction-templates", response_model=List[InstructionTemplateResponse])
def list_instruction_templates(store: dict[str, Any] = Depends(get_store)):
    return core.list_instruction_templates(store)


@router.post("/instructions/generate", response_model=GenerateInstructionsResponse)
def generate_instructions(body: GenerateInstructionsRequest, store: dict[str, Any] = Depends(get_store)):
    return core.generate_instructions(store, body)


@router.post("/instructions/improve", response_model=GenerateInstructionsResponse)
def improve_instructions(body: ImproveInstructionsRequest, store: dict[str, Any] = Depends(get_store)):
    return core.improve_instructions(store, body)


# Marketplace endpoints
@router.get("/marketplace", response_model=MarketplaceListResponse)
def browse_marketplace(
    search: Optional[str] = Query(default=None),
    category_id: Optional[str] = Query(default=None),
    min_price: Optional[float] = Query(default=None, ge=0),
    max_price: Optional[float] = Query(default=None, ge=0),
    min_rating: Optional[float] = Query(default=None, ge=0, le=5),
    sort_by: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.browse_marketplace(
        store, search=search, category_id=category_id,
        min_price=min_price, max_price=max_price, min_rating=min_rating,
        sort_by=sort_by, page=page, page_size=page_size
    )


@router.get("/marketplace/{listing_id}", response_model=AgentListingDetailResponse)
def get_marketplace_listing(listing_id: str, store: dict[str, Any] = Depends(get_store)):
    listing = core.get_marketplace_listing(store, listing_id)
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    return listing


# Order endpoints
@router.get("/orders", response_model=OrderListResponse)
def list_orders(
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_orders(store, status=status, page=page, page_size=page_size)


@router.post("/orders", response_model=OrderResponse, status_code=201)
def create_order(body: OrderCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_order(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Listing not found")
    if result == "already_purchased":
        raise HTTPException(status_code=400, detail="You have already purchased this agent")
    return result


@router.get("/orders/{order_id}", response_model=OrderResponse)
def get_order(order_id: str, store: dict[str, Any] = Depends(get_store)):
    order = core.get_order(store, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order


@router.post("/orders/{order_id}/cancel", response_model=OrderResponse)
def cancel_order(order_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.cancel_order(store, order_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Order not found")
    if result == "not_pending":
        raise HTTPException(status_code=400, detail="Only pending orders can be cancelled")
    return result


# Library endpoints
@router.get("/library", response_model=PurchasedAgentListResponse)
def list_purchased_agents(
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_purchased_agents(store, search=search, page=page, page_size=page_size)


@router.get("/library/{access_id}", response_model=PurchasedAgentResponse)
def get_purchased_agent(access_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_purchased_agent(store, access_id)
    if not result:
        raise HTTPException(status_code=404, detail="Purchased agent not found")
    return result


# Seller endpoints
@router.get("/seller/dashboard", response_model=SellerDashboardResponse)
def get_seller_dashboard(
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_seller_dashboard(store, date_from=date_from, date_to=date_to)


@router.get("/seller/agents", response_model=AgentListResponse)
def list_seller_agents(
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_seller_agents(store, status=status, page=page, page_size=page_size)


@router.get("/seller/earnings", response_model=EarningsResponse)
def get_seller_earnings(
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_seller_earnings(store, date_from=date_from, date_to=date_to, page=page, page_size=page_size)


# Project endpoints
@router.get("/projects", response_model=ProjectListResponse)
def list_projects(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_projects(store, page=page, page_size=page_size)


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


# Chat endpoints
@router.get("/chats", response_model=ChatListResponse)
def list_chats(
    project_id: Optional[str] = Query(default=None),
    archived: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_chats(store, project_id=project_id, archived=archived, page=page, page_size=page_size)


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(body: ChatCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_chat(store, body)


@router.get("/chats/{chat_id}", response_model=ChatDetailResponse)
def get_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    chat = core.get_chat_detail(store, chat_id)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return chat


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_chat(store, chat_id):
        raise HTTPException(status_code=404, detail="Chat not found")
    return None


@router.post("/chats/{chat_id}/messages", response_model=ChatMessageResponse, status_code=201)
def send_chat_message(chat_id: str, body: ChatMessageCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.send_chat_message(store, chat_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.post("/chats/{chat_id}/archive", response_model=ChatResponse)
def archive_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.archive_chat(store, chat_id)
    if not result:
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
def add_favorite(body: FavoriteCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.add_favorite(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    if result == "already_favorited":
        raise HTTPException(status_code=400, detail="Agent is already in favorites")
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(favorite_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.remove_favorite(store, favorite_id):
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


# Notification endpoints
@router.get("/notifications", response_model=NotificationListResponse)
def list_notifications(
    unread_only: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_notifications(store, unread_only=unread_only, page=page, page_size=page_size)


@router.get("/notifications/count", response_model=NotificationCountResponse)
def get_notification_count(store: dict[str, Any] = Depends(get_store)):
    return core.get_notification_count(store)


@router.patch("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(notification_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.mark_notification_read(store, notification_id)
    if not result:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.post("/notifications/read-all", status_code=204)
def mark_all_notifications_read(store: dict[str, Any] = Depends(get_store)):
    core.mark_all_notifications_read(store)
    return None


# Worklist endpoints
@router.get("/worklist", response_model=WorklistResponse)
def list_worklist_items(
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_worklist_items(store, status=status, priority=priority, page=page, page_size=page_size)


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


# Dashboard endpoint
@router.get("/dashboard", response_model=DashboardResponse)
def get_dashboard(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard(store)