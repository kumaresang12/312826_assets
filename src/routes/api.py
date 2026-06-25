"""API route handlers."""
from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from src.database import get_store
from src.services import core
from src.schemas import (
    UserRegisterRequest, UserUpdateRequest, UserResponse,
    LoginRequest, AuthResponse,
    CategoryCreateRequest, CategoryResponse, CategoryListResponse,
    AIModelListResponse,
    InstructionTemplateResponse, InstructionTemplateListResponse,
    AgentCreateRequest, AgentUpdateRequest, AgentResponse, AgentListResponse,
    AgentIdentityRequest, AgentInstructionsRequest,
    GenerateInstructionsRequest, GeneratedInstructionsResponse,
    AgentIntelligenceRequest, ModelRecommendationResponse,
    PublishAgentRequest,
    DocumentResponse, DocumentListResponse,
    PreviewChatRequest, PreviewChatResponse,
    OrderCreateRequest, OrderResponse, OrderListResponse,
    PurchasedAgentResponse, PurchasedAgentListResponse,
    ChatRequest, ChatResponse,
    ConversationResponse, ConversationDetailResponse, ConversationListResponse,
    MessageRequest, MessagePairResponse,
    ReviewCreateRequest, ReviewUpdateRequest, ReviewResponse, ReviewListResponse,
    SellerDashboardResponse, SalesListResponse, SellerAnalyticsResponse,
    ProjectCreateRequest, ProjectUpdateRequest, ProjectResponse, ProjectListResponse,
    FavoriteCreateRequest, FavoriteResponse, FavoriteListResponse,
    NotificationResponse, NotificationListResponse, NotificationCountResponse,
    RecentChatListResponse,
    WorklistItemUpdateRequest, WorklistItemResponse, WorklistResponse,
    ConnectorListResponse, AgentConnectorCreateRequest, AgentConnectorResponse, AgentConnectorListResponse,
)

router = APIRouter()

# Default user ID for demo purposes (no auth implementation)
DEFAULT_USER_ID = "default-user-id"


# ============== AGENTS ==============

@router.get("/agents", response_model=AgentListResponse)
def list_agents(
    search: Optional[str] = Query(default=None),
    category_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    min_price: Optional[float] = Query(default=None, ge=0),
    max_price: Optional[float] = Query(default=None, ge=0),
    model_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_agents(
        store, search=search, category_id=category_id, status=status,
        min_price=min_price, max_price=max_price, model_id=model_id,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/agents", response_model=AgentResponse, status_code=201)
def create_agent(
    body: AgentCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_agent(store, body, DEFAULT_USER_ID)


@router.get("/agents/{agent_id}", response_model=AgentResponse)
def get_agent(
    agent_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_agent(store, agent_id)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.put("/agents/{agent_id}", response_model=AgentResponse)
def update_agent(
    agent_id: str,
    body: AgentUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_agent(store, agent_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.delete("/agents/{agent_id}", status_code=204)
def delete_agent(
    agent_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success, error = core.delete_agent(store, agent_id)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Agent not found")
    if error == "not_draft":
        raise HTTPException(status_code=422, detail="Only draft agents can be deleted")
    return None


@router.put("/agents/{agent_id}/identity", response_model=AgentResponse)
def update_agent_identity(
    agent_id: str,
    body: AgentIdentityRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_agent_identity(store, agent_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.put("/agents/{agent_id}/instructions", response_model=AgentResponse)
def update_agent_instructions(
    agent_id: str,
    body: AgentInstructionsRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_agent_instructions(store, agent_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.post("/agents/{agent_id}/instructions/generate", response_model=GeneratedInstructionsResponse)
def generate_agent_instructions(
    agent_id: str,
    body: GenerateInstructionsRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.generate_agent_instructions(store, agent_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.put("/agents/{agent_id}/intelligence", response_model=AgentResponse)
def update_agent_intelligence(
    agent_id: str,
    body: AgentIntelligenceRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_agent_intelligence(store, agent_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.get("/agents/{agent_id}/intelligence/recommend", response_model=ModelRecommendationResponse)
def get_model_recommendation(
    agent_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_model_recommendation(store, agent_id)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.get("/agents/{agent_id}/knowledge", response_model=DocumentListResponse)
def list_agent_documents(
    agent_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.list_agent_documents(store, agent_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.post("/agents/{agent_id}/knowledge", response_model=DocumentResponse, status_code=201)
def upload_agent_document(
    agent_id: str,
    file: UploadFile = File(...),
    name: Optional[str] = Form(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    result, error = core.upload_agent_document(store, agent_id, file, name)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Agent not found")
    if error == "invalid_type":
        raise HTTPException(status_code=422, detail="Invalid file type. Allowed: PDF, DOCX, CSV, TXT")
    return result


@router.delete("/agents/{agent_id}/knowledge/{document_id}", status_code=204)
def delete_agent_document(
    agent_id: str,
    document_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_agent_document(store, agent_id, document_id)
    if not success:
        raise HTTPException(status_code=404, detail="Document not found")
    return None


@router.post("/agents/{agent_id}/preview", response_model=PreviewChatResponse)
def preview_agent_chat(
    agent_id: str,
    body: PreviewChatRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.preview_agent_chat(store, agent_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.delete("/agents/{agent_id}/preview", status_code=204)
def clear_preview_chat(
    agent_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.clear_preview_chat(store, agent_id)
    if not success:
        raise HTTPException(status_code=404, detail="Agent not found")
    return None


@router.post("/agents/{agent_id}/publish", response_model=AgentResponse)
def publish_agent(
    agent_id: str,
    body: PublishAgentRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result, error = core.publish_agent(store, agent_id, body)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Agent not found")
    if error == "incomplete":
        raise HTTPException(status_code=422, detail="Agent must be at least 80% complete to publish")
    return result


@router.post("/agents/{agent_id}/unpublish", response_model=AgentResponse)
def unpublish_agent(
    agent_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.unpublish_agent(store, agent_id)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.post("/agents/{agent_id}/clone", response_model=AgentResponse, status_code=201)
def clone_agent(
    agent_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.clone_agent(store, agent_id, DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


# ============== AI MODELS ==============

@router.get("/ai-models", response_model=AIModelListResponse)
def list_ai_models(
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_ai_models(store)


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
    result = core.get_instruction_template(store, template_id)
    if not result:
        raise HTTPException(status_code=404, detail="Template not found")
    return result


# ============== USERS ==============

@router.post("/users", response_model=UserResponse, status_code=201)
def register_user(
    body: UserRegisterRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result, error = core.register_user(store, body)
    if error == "email_exists":
        raise HTTPException(status_code=422, detail="Email already registered")
    return result


@router.get("/users/me", response_model=UserResponse)
def get_current_user(
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_current_user(store, DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.put("/users/me", response_model=UserResponse)
def update_current_user(
    body: UserUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_current_user(store, DEFAULT_USER_ID, body)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


# ============== AUTH ==============

@router.post("/auth/login", response_model=AuthResponse)
def login(
    body: LoginRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result, error = core.login(store, body)
    if error:
        raise HTTPException(status_code=422, detail="Invalid credentials")
    return result


@router.post("/auth/logout", status_code=204)
def logout(
    store: dict[str, Any] = Depends(get_store),
):
    core.logout(store, DEFAULT_USER_ID)
    return None


# ============== ORDERS ==============

@router.get("/orders", response_model=OrderListResponse)
def list_orders(
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_orders(store, DEFAULT_USER_ID, status=status, page=page, page_size=page_size)


@router.post("/orders", response_model=OrderResponse, status_code=201)
def create_order(
    body: OrderCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result, error = core.create_order(store, DEFAULT_USER_ID, body)
    if error == "not_found":
        raise HTTPException(status_code=422, detail="Agent not found")
    if error == "not_published":
        raise HTTPException(status_code=422, detail="Agent is not published")
    return result


@router.get("/orders/{order_id}", response_model=OrderResponse)
def get_order(
    order_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_order(store, order_id)
    if not result:
        raise HTTPException(status_code=404, detail="Order not found")
    return result


@router.post("/orders/{order_id}/cancel", response_model=OrderResponse)
def cancel_order(
    order_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result, error = core.cancel_order(store, order_id)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Order not found")
    if error == "not_pending":
        raise HTTPException(status_code=422, detail="Only pending orders can be cancelled")
    return result


# ============== PURCHASED AGENTS ==============

@router.get("/purchased-agents", response_model=PurchasedAgentListResponse)
def list_purchased_agents(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_purchased_agents(store, DEFAULT_USER_ID, page=page, page_size=page_size)


@router.get("/purchased-agents/{purchased_agent_id}", response_model=PurchasedAgentResponse)
def get_purchased_agent(
    purchased_agent_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_purchased_agent(store, purchased_agent_id)
    if not result:
        raise HTTPException(status_code=404, detail="Purchased agent not found")
    return result


@router.post("/purchased-agents/{purchased_agent_id}/chat", response_model=ChatResponse)
def chat_with_purchased_agent(
    purchased_agent_id: str,
    body: ChatRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.chat_with_purchased_agent(store, purchased_agent_id, body, DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Purchased agent not found")
    return result


@router.get("/purchased-agents/{purchased_agent_id}/conversations", response_model=ConversationListResponse)
def list_conversations(
    purchased_agent_id: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.list_conversations(store, purchased_agent_id, page=page, page_size=page_size)
    if result is None:
        raise HTTPException(status_code=404, detail="Purchased agent not found")
    return result


@router.post("/purchased-agents/{purchased_agent_id}/conversations", response_model=ConversationResponse, status_code=201)
def create_conversation(
    purchased_agent_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_conversation(store, purchased_agent_id, DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Purchased agent not found")
    return result


# ============== CONVERSATIONS ==============

@router.get("/conversations/{conversation_id}", response_model=ConversationDetailResponse)
def get_conversation(
    conversation_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_conversation(store, conversation_id)
    if not result:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return result


@router.delete("/conversations/{conversation_id}", status_code=204)
def delete_conversation(
    conversation_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_conversation(store, conversation_id)
    if not success:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return None


@router.post("/conversations/{conversation_id}/messages", response_model=MessagePairResponse, status_code=201)
def send_message(
    conversation_id: str,
    body: MessageRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.send_message(store, conversation_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return result


@router.post("/conversations/{conversation_id}/archive", response_model=ConversationResponse)
def archive_conversation(
    conversation_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.archive_conversation(store, conversation_id)
    if not result:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return result


# ============== REVIEWS ==============

@router.get("/reviews", response_model=ReviewListResponse)
def list_reviews(
    agent_id: Optional[str] = Query(default=None),
    rating: Optional[int] = Query(default=None, ge=1, le=5),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_reviews(
        store, agent_id=agent_id, rating=rating,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/reviews", response_model=ReviewResponse, status_code=201)
def create_review(
    body: ReviewCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result, error = core.create_review(store, DEFAULT_USER_ID, body)
    if error == "not_purchased":
        raise HTTPException(status_code=422, detail="You must purchase this agent to review it")
    return result


@router.put("/reviews/{review_id}", response_model=ReviewResponse)
def update_review(
    review_id: str,
    body: ReviewUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result, error = core.update_review(store, review_id, DEFAULT_USER_ID, body)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Review not found")
    if error == "not_owner":
        raise HTTPException(status_code=422, detail="You can only update your own reviews")
    return result


@router.delete("/reviews/{review_id}", status_code=204)
def delete_review(
    review_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success, error = core.delete_review(store, review_id, DEFAULT_USER_ID)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Review not found")
    if error == "not_owner":
        raise HTTPException(status_code=422, detail="You can only delete your own reviews")
    return None


# ============== SELLER ==============

@router.get("/seller/dashboard", response_model=SellerDashboardResponse)
def get_seller_dashboard(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_seller_dashboard(store, DEFAULT_USER_ID)


@router.get("/seller/agents", response_model=AgentListResponse)
def list_seller_agents(
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_seller_agents(store, DEFAULT_USER_ID, status=status, page=page, page_size=page_size)


@router.get("/seller/sales", response_model=SalesListResponse)
def list_seller_sales(
    agent_id: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_seller_sales(
        store, DEFAULT_USER_ID, agent_id=agent_id,
        date_from=date_from, date_to=date_to, page=page, page_size=page_size
    )


@router.get("/seller/analytics", response_model=SellerAnalyticsResponse)
def get_seller_analytics(
    period: str = Query(default="30d"),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_seller_analytics(store, DEFAULT_USER_ID, period=period)


# ============== PROJECTS ==============

@router.get("/projects", response_model=ProjectListResponse)
def list_projects(
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_projects(store, DEFAULT_USER_ID, search=search, page=page, page_size=page_size)


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(
    body: ProjectCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_project(store, DEFAULT_USER_ID, body)


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_project(store, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: str,
    body: ProjectUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_project(store, project_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_project(store, project_id)
    if not success:
        raise HTTPException(status_code=404, detail="Project not found")
    return None


# ============== FAVORITES ==============

@router.get("/favorites", response_model=FavoriteListResponse)
def list_favorites(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_favorites(store, DEFAULT_USER_ID, page=page, page_size=page_size)


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(
    body: FavoriteCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result, error = core.add_favorite(store, DEFAULT_USER_ID, body)
    if error == "not_found":
        raise HTTPException(status_code=422, detail="Agent not found")
    return result


@router.delete("/favorites/{agent_id}", status_code=204)
def remove_favorite(
    agent_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.remove_favorite(store, DEFAULT_USER_ID, agent_id)
    if not success:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


# ============== NOTIFICATIONS ==============

@router.get("/notifications", response_model=NotificationListResponse)
def list_notifications(
    unread_only: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_notifications(store, DEFAULT_USER_ID, unread_only=unread_only, page=page, page_size=page_size)


@router.get("/notifications/count", response_model=NotificationCountResponse)
def get_notification_count(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_notification_count(store, DEFAULT_USER_ID)


@router.patch("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(
    notification_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.mark_notification_read(store, notification_id)
    if not result:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.post("/notifications/read-all")
def mark_all_notifications_read(
    store: dict[str, Any] = Depends(get_store),
):
    count = core.mark_all_notifications_read(store, DEFAULT_USER_ID)
    return {"marked_count": count}


# ============== CHATS ==============

@router.get("/chats/recent", response_model=RecentChatListResponse)
def list_recent_chats(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_recent_chats(store, DEFAULT_USER_ID, limit=limit)


@router.get("/chats/archived", response_model=ConversationListResponse)
def list_archived_chats(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_archived_chats(store, DEFAULT_USER_ID, page=page, page_size=page_size)


# ============== WORKLIST ==============

@router.get("/worklist", response_model=WorklistResponse)
def get_worklist(
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist(store, DEFAULT_USER_ID, status=status, priority=priority, page=page, page_size=page_size)


@router.patch("/worklist/{item_id}", response_model=WorklistItemResponse)
def update_worklist_item(
    item_id: str,
    body: WorklistItemUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_worklist_item(store, item_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Worklist item not found")
    return result


# ============== CONNECTORS ==============

@router.get("/connectors", response_model=ConnectorListResponse)
def list_connectors(
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_connectors(store)


@router.get("/agents/{agent_id}/connectors", response_model=AgentConnectorListResponse)
def list_agent_connectors(
    agent_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.list_agent_connectors(store, agent_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.post("/agents/{agent_id}/connectors", response_model=AgentConnectorResponse, status_code=201)
def add_agent_connector(
    agent_id: str,
    body: AgentConnectorCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result, error = core.add_agent_connector(store, agent_id, body)
    if error == "agent_not_found":
        raise HTTPException(status_code=404, detail="Agent not found")
    if error == "connector_not_found":
        raise HTTPException(status_code=422, detail="Connector not found")
    return result


@router.delete("/agents/{agent_id}/connectors/{connector_id}", status_code=204)
def remove_agent_connector(
    agent_id: str,
    connector_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.remove_agent_connector(store, agent_id, connector_id)
    if not success:
        raise HTTPException(status_code=404, detail="Agent connector not found")
    return None