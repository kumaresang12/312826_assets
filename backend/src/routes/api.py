"""API routes for IT Service Desk."""

from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    BulkUpdateRequest,
    CategoryCreate,
    CategoryUpdate,
    CategoryWithChildren,
    CommentCreate,
    DashboardKPIs,
    GeneralSettings,
    LoginRequest,
    LoginResponse,
    Notification,
    NotificationPreferences,
    PaginatedResponse,
    Request,
    RequestCreate,
    RequestDetail,
    RequestListParams,
    RequestPriority,
    RequestStatus,
    RequestUpdate,
    SLARule,
    SLARuleCreate,
    SLARuleUpdate,
    User,
    UserCreate,
    UserRole,
    UserStatus,
    UserUpdate,
    UserWithStats,
    Comment,
    StatusDistribution,
    RequestTrend,
    CategoryBreakdown,
    AgentPerformance,
    Category,
)
from src.services.core import (
    authenticate_user,
    bulk_update_requests,
    create_category,
    create_comment,
    create_notification,
    create_request,
    create_sla_rule,
    create_user,
    delete_category,
    delete_request,
    delete_sla_rule,
    delete_user,
    get_agent_performance,
    get_category,
    get_category_breakdown,
    get_dashboard_kpis,
    get_general_settings,
    get_notification_preferences,
    get_request,
    get_request_detail,
    get_request_trend,
    get_sla_rule,
    get_status_distribution,
    get_user,
    get_user_with_stats,
    list_activity_logs,
    list_agents,
    list_categories,
    list_categories_with_children,
    list_comments,
    list_notifications,
    list_requests,
    list_sla_rules,
    list_users,
    mark_all_notifications_read,
    mark_notification_read,
    update_category,
    update_general_settings,
    update_notification_preferences,
    update_request,
    update_sla_rule,
    update_user,
)

router = APIRouter()


# ============== Health Check ==============

@router.get("/api/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "service": "IT Service Desk API"}


# ============== Auth Endpoints ==============

@router.post("/api/v1/auth/login", response_model=LoginResponse)
async def login(data: LoginRequest):
    """Authenticate user and return access token."""
    user = authenticate_user(data.email, data.password, data.role)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials or role mismatch")
    
    # In a real app, generate JWT token
    token = f"token_{user.id}"
    
    return LoginResponse(access_token=token, user=user)


@router.post("/api/v1/auth/logout")
async def logout():
    """Logout user."""
    return {"message": "Logged out successfully"}


@router.get("/api/v1/auth/me", response_model=User)
async def get_current_user(user_id: str = Query(..., description="Current user ID")):
    """Get current authenticated user."""
    user = get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


# ============== User Endpoints ==============

@router.get("/api/v1/users", response_model=list[User])
async def get_users(
    role: Optional[UserRole] = None,
    status: Optional[UserStatus] = None,
    search: Optional[str] = None
):
    """List all users with optional filters."""
    return list_users(role=role, status=status, search=search)


@router.post("/api/v1/users", response_model=User, status_code=201)
async def create_new_user(data: UserCreate):
    """Create a new user."""
    return create_user(data)


@router.get("/api/v1/users/agents", response_model=list[User])
async def get_agents():
    """List all agents and admins."""
    return list_agents()


@router.get("/api/v1/users/{user_id}", response_model=UserWithStats)
async def get_user_by_id(user_id: str):
    """Get user by ID with stats."""
    user = get_user_with_stats(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.patch("/api/v1/users/{user_id}", response_model=User)
async def update_user_by_id(user_id: str, data: UserUpdate):
    """Update user by ID."""
    user = update_user(user_id, data)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.delete("/api/v1/users/{user_id}")
async def delete_user_by_id(user_id: str):
    """Delete user by ID."""
    if not delete_user(user_id):
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "User deleted successfully"}


@router.post("/api/v1/users/{user_id}/invite")
async def invite_user(user_id: str):
    """Send invite to user."""
    user = get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    # In a real app, send email invitation
    return {"message": "Invitation sent successfully"}


# ============== Category Endpoints ==============

@router.get("/api/v1/categories", response_model=list[CategoryWithChildren])
async def get_categories(flat: bool = False):
    """List all categories with children."""
    if flat:
        return list_categories(active_only=False)
    return list_categories_with_children()


@router.post("/api/v1/categories", response_model=Category, status_code=201)
async def create_new_category(data: CategoryCreate):
    """Create a new category."""
    return create_category(data)


@router.get("/api/v1/categories/{category_id}", response_model=Category)
async def get_category_by_id(category_id: str):
    """Get category by ID."""
    category = get_category(category_id)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category


@router.patch("/api/v1/categories/{category_id}", response_model=Category)
async def update_category_by_id(category_id: str, data: CategoryUpdate):
    """Update category by ID."""
    category = update_category(category_id, data)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category


@router.delete("/api/v1/categories/{category_id}")
async def delete_category_by_id(category_id: str):
    """Delete category by ID."""
    if not delete_category(category_id):
        raise HTTPException(status_code=400, detail="Cannot delete category with active requests")
    return {"message": "Category deleted successfully"}


@router.get("/api/v1/categories/{category_id}/subcategories", response_model=list[Category])
async def get_subcategories(category_id: str):
    """Get subcategories for a category."""
    return list_categories(parent_id=category_id, active_only=True)


# ============== SLA Rule Endpoints ==============

@router.get("/api/v1/sla-rules", response_model=list[SLARule])
async def get_sla_rules(active_only: bool = True):
    """List all SLA rules."""
    return list_sla_rules(active_only=active_only)


@router.post("/api/v1/sla-rules", response_model=SLARule, status_code=201)
async def create_new_sla_rule(data: SLARuleCreate):
    """Create a new SLA rule."""
    return create_sla_rule(data)


@router.get("/api/v1/sla-rules/{rule_id}", response_model=SLARule)
async def get_sla_rule_by_id(rule_id: str):
    """Get SLA rule by ID."""
    rule = get_sla_rule(rule_id)
    if not rule:
        raise HTTPException(status_code=404, detail="SLA rule not found")
    return rule


@router.patch("/api/v1/sla-rules/{rule_id}", response_model=SLARule)
async def update_sla_rule_by_id(rule_id: str, data: SLARuleUpdate):
    """Update SLA rule by ID."""
    rule = update_sla_rule(rule_id, data)
    if not rule:
        raise HTTPException(status_code=404, detail="SLA rule not found")
    return rule


@router.delete("/api/v1/sla-rules/{rule_id}")
async def delete_sla_rule_by_id(rule_id: str):
    """Delete SLA rule by ID."""
    if not delete_sla_rule(rule_id):
        raise HTTPException(status_code=404, detail="SLA rule not found")
    return {"message": "SLA rule deleted successfully"}


# ============== Request Endpoints ==============

@router.get("/api/v1/requests", response_model=PaginatedResponse)
async def get_requests(
    status: Optional[str] = None,
    priority: Optional[str] = None,
    category_id: Optional[str] = None,
    assignee_id: Optional[str] = None,
    requester_id: Optional[str] = None,
    search: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    page: int = 1,
    page_size: int = 10,
    sort_by: str = "created_at",
    sort_order: str = "desc",
    user_id: Optional[str] = None,
    user_role: Optional[UserRole] = None
):
    """List requests with filters and pagination."""
    # Parse status and priority lists
    status_list = None
    if status:
        status_list = [RequestStatus(s) for s in status.split(",")]
    
    priority_list = None
    if priority:
        priority_list = [RequestPriority(p) for p in priority.split(",")]
    
    params = RequestListParams(
        status=status_list,
        priority=priority_list,
        category_id=category_id,
        assignee_id=assignee_id,
        requester_id=requester_id,
        search=search,
        page=page,
        page_size=page_size,
        sort_by=sort_by,
        sort_order=sort_order
    )
    
    return list_requests(params, user_id=user_id, user_role=user_role)


@router.post("/api/v1/requests", response_model=Request, status_code=201)
async def create_new_request(data: RequestCreate, requester_id: str = Query(...)):
    """Create a new request."""
    return create_request(data, requester_id)


@router.get("/api/v1/requests/{request_id}", response_model=RequestDetail)
async def get_request_by_id(request_id: str):
    """Get request detail by ID."""
    request = get_request_detail(request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    return request


@router.patch("/api/v1/requests/{request_id}", response_model=Request)
async def update_request_by_id(request_id: str, data: RequestUpdate, user_id: str = Query(...)):
    """Update request by ID."""
    request = update_request(request_id, data, user_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    return request


@router.delete("/api/v1/requests/{request_id}")
async def delete_request_by_id(request_id: str):
    """Delete request by ID."""
    if not delete_request(request_id):
        raise HTTPException(status_code=404, detail="Request not found")
    return {"message": "Request deleted successfully"}


@router.post("/api/v1/requests/bulk", response_model=list[Request])
async def bulk_update(data: BulkUpdateRequest, user_id: str = Query(...)):
    """Bulk update multiple requests."""
    return bulk_update_requests(data.model_dump(), user_id)


# ============== Comment Endpoints ==============

@router.get("/api/v1/requests/{request_id}/comments", response_model=list[Comment])
async def get_request_comments(request_id: str, include_internal: bool = False):
    """Get comments for a request."""
    request = get_request(request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    return list_comments(request_id, include_internal=include_internal)


@router.post("/api/v1/requests/{request_id}/comments", response_model=Comment, status_code=201)
async def add_comment(request_id: str, data: CommentCreate, author_id: str = Query(...)):
    """Add a comment to a request."""
    comment = create_comment(request_id, data, author_id)
    if not comment:
        raise HTTPException(status_code=404, detail="Request not found")
    return comment


# ============== Activity Log Endpoints ==============

@router.get("/api/v1/requests/{request_id}/activity")
async def get_request_activity(request_id: str):
    """Get activity log for a request."""
    request = get_request(request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    return list_activity_logs(request_id)


# ============== Notification Endpoints ==============

@router.get("/api/v1/notifications", response_model=list[Notification])
async def get_notifications(user_id: str = Query(...), unread_only: bool = False):
    """Get notifications for a user."""
    return list_notifications(user_id, unread_only=unread_only)


@router.patch("/api/v1/notifications/{notification_id}/read")
async def mark_notification_as_read(notification_id: str):
    """Mark a notification as read."""
    if not mark_notification_read(notification_id):
        raise HTTPException(status_code=404, detail="Notification not found")
    return {"message": "Notification marked as read"}


@router.post("/api/v1/notifications/read-all")
async def mark_all_as_read(user_id: str = Query(...)):
    """Mark all notifications as read for a user."""
    count = mark_all_notifications_read(user_id)
    return {"message": f"Marked {count} notifications as read"}


# ============== Settings Endpoints ==============

@router.get("/api/v1/settings/general", response_model=GeneralSettings)
async def get_settings():
    """Get general settings."""
    return get_general_settings()


@router.patch("/api/v1/settings/general", response_model=GeneralSettings)
async def update_settings(data: dict):
    """Update general settings."""
    return update_general_settings(data)


@router.get("/api/v1/settings/notifications", response_model=NotificationPreferences)
async def get_notification_settings(user_id: str = Query(...)):
    """Get notification preferences for a user."""
    return get_notification_preferences(user_id)


@router.patch("/api/v1/settings/notifications", response_model=NotificationPreferences)
async def update_notification_settings(data: dict, user_id: str = Query(...)):
    """Update notification preferences for a user."""
    return update_notification_preferences(user_id, data)


# ============== Report Endpoints ==============

@router.get("/api/v1/reports/dashboard", response_model=DashboardKPIs)
async def get_dashboard_report(
    user_id: Optional[str] = None,
    user_role: Optional[UserRole] = None
):
    """Get dashboard KPIs."""
    return get_dashboard_kpis(user_id=user_id, user_role=user_role)


@router.get("/api/v1/reports/status-distribution", response_model=list[StatusDistribution])
async def get_status_distribution_report(
    user_id: Optional[str] = None,
    user_role: Optional[UserRole] = None
):
    """Get status distribution."""
    return get_status_distribution(user_id=user_id, user_role=user_role)


@router.get("/api/v1/reports/request-trend", response_model=list[RequestTrend])
async def get_request_trend_report(days: int = 30):
    """Get request trend over time."""
    return get_request_trend(days=days)


@router.get("/api/v1/reports/category-breakdown", response_model=list[CategoryBreakdown])
async def get_category_breakdown_report():
    """Get category breakdown."""
    return get_category_breakdown()


@router.get("/api/v1/reports/agent-performance", response_model=list[AgentPerformance])
async def get_agent_performance_report():
    """Get agent performance metrics."""
    return get_agent_performance()
