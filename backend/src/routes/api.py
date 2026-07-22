"""API routes for Service Request Tracker."""

from datetime import datetime
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    AgentPerformance,
    BulkUpdateRequest,
    Category,
    CategoryCreate,
    CategoryDistribution,
    CategoryUpdate,
    Comment,
    CommentCreate,
    GeneralSettings,
    KPIMetrics,
    LoginResponse,
    NotificationPreference,
    NotificationPreferences,
    Request,
    RequestCreate,
    RequestDetail,
    RequestListItem,
    RequestPriority,
    RequestStatus,
    RequestUpdate,
    ReportSummary,
    SLARule,
    SLARuleUpdate,
    StatusDistribution,
    SubCategory,
    SubCategoryCreate,
    TrendDataPoint,
    User,
    UserCreate,
    UserLogin,
    UserRole,
    UserUpdate,
    WeeklyVolume,
)
from src.services.core import (
    add_comment,
    add_sub_category,
    bulk_update_requests,
    create_category,
    create_request,
    create_user,
    delete_category,
    get_activity_logs,
    get_agent_performance,
    get_agents,
    get_all_categories,
    get_all_requests,
    get_all_sla_rules,
    get_all_users,
    get_category,
    get_category_distribution,
    get_comments,
    get_general_settings,
    get_kpi_metrics,
    get_notification_preferences,
    get_report_summary,
    get_request,
    get_sla_rule,
    get_status_distribution,
    get_trend_data,
    get_user,
    get_user_by_email,
    get_weekly_volume,
    update_category,
    update_general_settings,
    update_notification_preferences,
    update_request,
    update_sla_rule,
    update_user,
)

router = APIRouter()


# ==================== Health Check ====================

@router.get("/api/health")
async def health_check() -> dict:
    """Health check endpoint."""
    return {"status": "healthy", "service": "Service Request Tracker"}


# ==================== Authentication ====================

@router.post("/api/auth/login", response_model=LoginResponse)
async def login(data: UserLogin) -> LoginResponse:
    """Login with email, password, and role selection."""
    user_data = get_user_by_email(data.email)
    
    if not user_data:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    if user_data["password"] != data.password:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    if user_data["role"] != data.role:
        raise HTTPException(status_code=401, detail="Role mismatch. Please select the correct role.")
    
    if not user_data.get("is_active", True):
        raise HTTPException(status_code=401, detail="Account is deactivated")
    
    user = User(**{k: v for k, v in user_data.items() if k != "password"})
    
    # In a real app, would generate JWT here
    token = f"mock-token-{user.id}"
    
    return LoginResponse(token=token, user=user)


@router.get("/api/auth/me", response_model=User)
async def get_current_user(user_id: str = Query(..., description="Current user ID")) -> User:
    """Get current user info."""
    user = get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


# ==================== Users ====================

@router.get("/api/users", response_model=list[User])
async def list_users() -> list[User]:
    """Get all users."""
    return get_all_users()


@router.get("/api/users/agents", response_model=list[User])
async def list_agents() -> list[User]:
    """Get all agents (including admins)."""
    return get_agents()


@router.post("/api/users", response_model=User, status_code=201)
async def create_new_user(data: UserCreate) -> User:
    """Create a new user."""
    existing = get_user_by_email(data.email)
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    return create_user(
        email=data.email,
        name=data.name,
        role=data.role,
        password=data.password,
    )


@router.get("/api/users/{user_id}", response_model=User)
async def get_user_by_id(user_id: str) -> User:
    """Get user by ID."""
    user = get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.patch("/api/users/{user_id}", response_model=User)
async def update_user_by_id(user_id: str, data: UserUpdate) -> User:
    """Update user."""
    user = update_user(user_id, **data.model_dump(exclude_none=True))
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


# ==================== Categories ====================

@router.get("/api/categories", response_model=list[Category])
async def list_categories() -> list[Category]:
    """Get all categories."""
    return get_all_categories()


@router.post("/api/categories", response_model=Category, status_code=201)
async def create_new_category(data: CategoryCreate) -> Category:
    """Create a new category."""
    return create_category(name=data.name, description=data.description)


@router.get("/api/categories/{category_id}", response_model=Category)
async def get_category_by_id(category_id: str) -> Category:
    """Get category by ID."""
    category = get_category(category_id)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category


@router.patch("/api/categories/{category_id}", response_model=Category)
async def update_category_by_id(category_id: str, data: CategoryUpdate) -> Category:
    """Update category."""
    category = update_category(category_id, **data.model_dump(exclude_none=True))
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category


@router.delete("/api/categories/{category_id}")
async def delete_category_by_id(category_id: str) -> dict:
    """Delete category."""
    success = delete_category(category_id)
    if not success:
        raise HTTPException(status_code=404, detail="Category not found")
    return {"message": "Category deleted"}


@router.post("/api/categories/{category_id}/subcategories", response_model=SubCategory, status_code=201)
async def add_subcategory(category_id: str, data: SubCategoryCreate) -> SubCategory:
    """Add subcategory to category."""
    sub = add_sub_category(category_id, data.name)
    if not sub:
        raise HTTPException(status_code=404, detail="Category not found")
    return sub


# ==================== Requests ====================

@router.get("/api/requests", response_model=list[RequestListItem])
async def list_requests(
    status: Optional[RequestStatus] = None,
    priority: Optional[RequestPriority] = None,
    category_id: Optional[str] = None,
    assignee_id: Optional[str] = None,
    requester_id: Optional[str] = None,
    search: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
) -> list[RequestListItem]:
    """Get all requests with filters."""
    start_dt = datetime.fromisoformat(start_date) if start_date else None
    end_dt = datetime.fromisoformat(end_date) if end_date else None
    
    return get_all_requests(
        status=status,
        priority=priority,
        category_id=category_id,
        assignee_id=assignee_id,
        requester_id=requester_id,
        search=search,
        start_date=start_dt,
        end_date=end_dt,
    )


@router.post("/api/requests", response_model=Request, status_code=201)
async def create_new_request(
    data: RequestCreate,
    requester_id: str = Query(..., description="Requester user ID"),
) -> Request:
    """Create a new service request."""
    return create_request(
        title=data.title,
        description=data.description,
        category_id=data.category_id,
        requester_id=requester_id,
        priority=data.priority,
        sub_category_id=data.sub_category_id,
        preferred_due_date=data.preferred_due_date,
        preferred_assignee_id=data.preferred_assignee_id,
    )


@router.get("/api/requests/{request_id}", response_model=RequestDetail)
async def get_request_detail(
    request_id: str,
    user_role: Optional[UserRole] = None,
) -> RequestDetail:
    """Get request with full details."""
    req = get_request(request_id)
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    
    # Get comments - include internal only for agents/admins
    include_internal = user_role in [UserRole.AGENT, UserRole.ADMIN] if user_role else True
    comments = get_comments(request_id, include_internal=include_internal)
    
    # Get activity logs
    activity = get_activity_logs(request_id)
    
    return RequestDetail(
        **req.model_dump(),
        comments=comments,
        activity_log=activity,
    )


@router.patch("/api/requests/{request_id}", response_model=Request)
async def update_request_by_id(
    request_id: str,
    data: RequestUpdate,
    user_id: str = Query(..., description="User making the update"),
) -> Request:
    """Update a request."""
    user = get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    req = update_request(request_id, user_id, user.name, **data.model_dump(exclude_none=True))
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    return req


@router.post("/api/requests/bulk-update", response_model=list[Request])
async def bulk_update(
    data: BulkUpdateRequest,
    user_id: str = Query(..., description="User making the update"),
) -> list[Request]:
    """Bulk update multiple requests."""
    user = get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return bulk_update_requests(
        request_ids=data.request_ids,
        user_id=user_id,
        user_name=user.name,
        status=data.status,
        priority=data.priority,
        assignee_id=data.assignee_id,
    )


# ==================== Comments ====================

@router.post("/api/requests/{request_id}/comments", response_model=Comment, status_code=201)
async def add_request_comment(
    request_id: str,
    data: CommentCreate,
    author_id: str = Query(..., description="Comment author ID"),
) -> Comment:
    """Add comment to request."""
    comment = add_comment(
        request_id=request_id,
        author_id=author_id,
        content=data.content,
        comment_type=data.comment_type,
    )
    if not comment:
        raise HTTPException(status_code=404, detail="Request or user not found")
    return comment


@router.get("/api/requests/{request_id}/comments", response_model=list[Comment])
async def get_request_comments(
    request_id: str,
    include_internal: bool = True,
) -> list[Comment]:
    """Get comments for a request."""
    return get_comments(request_id, include_internal=include_internal)


# ==================== SLA Rules ====================

@router.get("/api/sla-rules", response_model=list[SLARule])
async def list_sla_rules() -> list[SLARule]:
    """Get all SLA rules."""
    return get_all_sla_rules()


@router.get("/api/sla-rules/{priority}", response_model=SLARule)
async def get_sla_rule_by_priority(priority: RequestPriority) -> SLARule:
    """Get SLA rule for priority."""
    rule = get_sla_rule(priority)
    if not rule:
        raise HTTPException(status_code=404, detail="SLA rule not found")
    return rule


@router.patch("/api/sla-rules/{priority}", response_model=SLARule)
async def update_sla_rule_by_priority(priority: RequestPriority, data: SLARuleUpdate) -> SLARule:
    """Update SLA rule."""
    return update_sla_rule(priority, **data.model_dump(exclude_none=True))


# ==================== Reports ====================

@router.get("/api/reports/kpi", response_model=KPIMetrics)
async def get_dashboard_kpis() -> KPIMetrics:
    """Get dashboard KPI metrics."""
    return get_kpi_metrics()


@router.get("/api/reports/status-distribution", response_model=list[StatusDistribution])
async def get_status_dist() -> list[StatusDistribution]:
    """Get status distribution for chart."""
    return get_status_distribution()


@router.get("/api/reports/trends", response_model=list[TrendDataPoint])
async def get_trends(days: int = 30) -> list[TrendDataPoint]:
    """Get request trend data."""
    return get_trend_data(days)


@router.get("/api/reports/category-distribution", response_model=list[CategoryDistribution])
async def get_category_dist() -> list[CategoryDistribution]:
    """Get category distribution."""
    return get_category_distribution()


@router.get("/api/reports/agent-performance", response_model=list[AgentPerformance])
async def get_agent_perf(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
) -> list[AgentPerformance]:
    """Get agent performance metrics."""
    start_dt = datetime.fromisoformat(start_date) if start_date else None
    end_dt = datetime.fromisoformat(end_date) if end_date else None
    return get_agent_performance(start_dt, end_dt)


@router.get("/api/reports/summary", response_model=ReportSummary)
async def get_report_summary_endpoint(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
) -> ReportSummary:
    """Get report summary."""
    start_dt = datetime.fromisoformat(start_date) if start_date else None
    end_dt = datetime.fromisoformat(end_date) if end_date else None
    return get_report_summary(start_dt, end_dt)


@router.get("/api/reports/weekly-volume", response_model=list[WeeklyVolume])
async def get_weekly_volume_endpoint(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
) -> list[WeeklyVolume]:
    """Get weekly request volume."""
    start_dt = datetime.fromisoformat(start_date) if start_date else None
    end_dt = datetime.fromisoformat(end_date) if end_date else None
    return get_weekly_volume(start_dt, end_dt)


# ==================== Settings ====================

@router.get("/api/settings/general", response_model=GeneralSettings)
async def get_settings() -> GeneralSettings:
    """Get general settings."""
    return get_general_settings()


@router.patch("/api/settings/general", response_model=GeneralSettings)
async def update_settings(data: dict) -> GeneralSettings:
    """Update general settings."""
    return update_general_settings(**data)


@router.get("/api/settings/notifications/{user_id}", response_model=NotificationPreferences)
async def get_user_notifications(user_id: str) -> NotificationPreferences:
    """Get user notification preferences."""
    return get_notification_preferences(user_id)


@router.put("/api/settings/notifications/{user_id}", response_model=NotificationPreferences)
async def update_user_notifications(user_id: str, data: NotificationPreferences) -> NotificationPreferences:
    """Update user notification preferences."""
    return update_notification_preferences(user_id, data.preferences)
