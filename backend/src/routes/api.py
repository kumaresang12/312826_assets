"""API routes for Service Desk."""

from datetime import datetime, timedelta
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    AgentPerformance,
    BulkAssignUpdate,
    BulkStatusUpdate,
    Category,
    CategoryCreate,
    CategoryDistribution,
    CategoryUpdate,
    Comment,
    CommentCreate,
    GeneralSettings,
    KPIMetrics,
    LoginRequest,
    LoginResponse,
    Notification,
    Priority,
    ReportData,
    RequestStatus,
    RequestTrend,
    ServiceRequest,
    ServiceRequestCreate,
    ServiceRequestSummary,
    ServiceRequestUpdate,
    SLARule,
    SLARuleCreate,
    StatusDistribution,
    User,
    UserCreate,
    UserRole,
    Agent,
)
from src.services.core import (
    add_comment,
    bulk_assign,
    bulk_update_status,
    create_category,
    create_request,
    create_sla_rule,
    create_user,
    create_agent,
    delete_category,
    delete_request,
    delete_user,
    get_agent_by_id,
    get_all_agents,
    get_all_categories,
    get_all_requests,
    get_all_sla_rules,
    get_all_users,
    get_category_by_id,
    get_comments,
    get_notifications,
    get_request_by_id,
    get_requests_by_requester,
    get_settings,
    get_user_by_email,
    get_user_by_id,
    get_users_by_role,
    mark_notification_read,
    update_category,
    update_request,
    update_settings,
    update_sla_rule,
    verify_user_password,
)

router = APIRouter()


# Health check
@router.get("/api/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "service": "Service Desk API"}


# Auth endpoints
@router.post("/api/auth/login", response_model=LoginResponse)
async def login(request: LoginRequest):
    """Authenticate user and return token."""
    user = get_user_by_email(request.email)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    if not verify_user_password(request.email, request.password):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    if user.role != request.role:
        raise HTTPException(status_code=401, detail=f"User is not registered as {request.role.value}")
    
    # Generate a simple token (in production, use JWT)
    token = f"token_{user.id}_{datetime.now().timestamp()}"
    
    return LoginResponse(user=user, token=token)


@router.post("/api/auth/logout")
async def logout():
    """Logout user."""
    return {"message": "Logged out successfully"}


# User endpoints
@router.get("/api/users", response_model=list[User])
async def get_users(role: Optional[UserRole] = None):
    """Get all users, optionally filtered by role."""
    if role:
        return get_users_by_role(role)
    return get_all_users()


@router.get("/api/users/{user_id}", response_model=User)
async def get_user(user_id: str):
    """Get user by ID."""
    user = get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.post("/api/users", response_model=User, status_code=201)
async def create_new_user(data: UserCreate):
    """Create a new user."""
    existing = get_user_by_email(data.email)
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user = create_user(data.email, data.password, data.name, data.role)
    
    # Create agent if role is agent
    if data.role == UserRole.AGENT:
        create_agent(user)
    
    return user


@router.delete("/api/users/{user_id}")
async def remove_user(user_id: str):
    """Delete a user."""
    if not delete_user(user_id):
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "User deleted"}


# Agent endpoints
@router.get("/api/agents", response_model=list[Agent])
async def get_agents():
    """Get all agents."""
    return get_all_agents()


@router.get("/api/agents/{agent_id}", response_model=Agent)
async def get_agent(agent_id: str):
    """Get agent by ID."""
    agent = get_agent_by_id(agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent


# Category endpoints
@router.get("/api/categories", response_model=list[Category])
async def get_categories():
    """Get all categories."""
    return get_all_categories()


@router.get("/api/categories/{category_id}", response_model=Category)
async def get_category(category_id: str):
    """Get category by ID."""
    cat = get_category_by_id(category_id)
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    return cat


@router.post("/api/categories", response_model=Category, status_code=201)
async def create_new_category(data: CategoryCreate):
    """Create a new category."""
    return create_category(data.name, data.sub_categories)


@router.patch("/api/categories/{category_id}", response_model=Category)
async def update_existing_category(category_id: str, data: CategoryUpdate):
    """Update a category."""
    cat = update_category(category_id, data.name, data.sub_categories)
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    return cat


@router.delete("/api/categories/{category_id}")
async def remove_category(category_id: str):
    """Delete a category."""
    if not delete_category(category_id):
        raise HTTPException(status_code=404, detail="Category not found")
    return {"message": "Category deleted"}


# Request endpoints
@router.get("/api/requests", response_model=list[ServiceRequestSummary])
async def list_requests(
    status: Optional[RequestStatus] = None,
    priority: Optional[Priority] = None,
    category: Optional[str] = None,
    assignee_id: Optional[str] = None,
    requester_id: Optional[str] = None,
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    sort_by: str = "created_at",
    sort_order: str = "desc",
):
    """Get all requests with filtering, sorting, and pagination."""
    requests = get_all_requests()
    
    # Apply filters
    if status:
        requests = [r for r in requests if r.status == status]
    if priority:
        requests = [r for r in requests if r.priority == priority]
    if category:
        requests = [r for r in requests if r.category == category]
    if assignee_id:
        requests = [r for r in requests if r.assignee_id == assignee_id]
    if requester_id:
        requests = [r for r in requests if r.requester_id == requester_id]
    if search:
        search_lower = search.lower()
        requests = [
            r for r in requests
            if search_lower in r.id.lower()
            or search_lower in r.title.lower()
            or search_lower in r.requester_name.lower()
        ]
    
    # Apply sorting
    reverse = sort_order == "desc"
    if sort_by == "created_at":
        requests.sort(key=lambda r: r.created_at, reverse=reverse)
    elif sort_by == "title":
        requests.sort(key=lambda r: r.title.lower(), reverse=reverse)
    elif sort_by == "priority":
        priority_order = {Priority.CRITICAL: 0, Priority.HIGH: 1, Priority.MEDIUM: 2, Priority.LOW: 3}
        requests.sort(key=lambda r: priority_order[r.priority], reverse=reverse)
    elif sort_by == "status":
        requests.sort(key=lambda r: r.status.value, reverse=reverse)
    
    # Convert to summary
    summaries = [
        ServiceRequestSummary(
            id=r.id,
            title=r.title,
            requester_name=r.requester_name,
            category=r.category,
            priority=r.priority,
            status=r.status,
            assignee_name=r.assignee_name,
            created_at=r.created_at,
            sla_status=r.sla_status,
        )
        for r in requests
    ]
    
    # Apply pagination
    start = (page - 1) * page_size
    end = start + page_size
    
    return summaries[start:end]


@router.get("/api/requests/count")
async def get_request_count(
    status: Optional[RequestStatus] = None,
    priority: Optional[Priority] = None,
    category: Optional[str] = None,
    assignee_id: Optional[str] = None,
    requester_id: Optional[str] = None,
    search: Optional[str] = None,
):
    """Get total count of requests matching filters."""
    requests = get_all_requests()
    
    if status:
        requests = [r for r in requests if r.status == status]
    if priority:
        requests = [r for r in requests if r.priority == priority]
    if category:
        requests = [r for r in requests if r.category == category]
    if assignee_id:
        requests = [r for r in requests if r.assignee_id == assignee_id]
    if requester_id:
        requests = [r for r in requests if r.requester_id == requester_id]
    if search:
        search_lower = search.lower()
        requests = [
            r for r in requests
            if search_lower in r.id.lower()
            or search_lower in r.title.lower()
            or search_lower in r.requester_name.lower()
        ]
    
    return {"total": len(requests)}


@router.get("/api/requests/{request_id}", response_model=ServiceRequest)
async def get_single_request(request_id: str):
    """Get a single request by ID."""
    req = get_request_by_id(request_id)
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    return req


@router.post("/api/requests", response_model=ServiceRequest, status_code=201)
async def create_new_request(
    data: ServiceRequestCreate,
    requester_id: str = Query(..., description="ID of the user creating the request"),
):
    """Create a new service request."""
    requester = get_user_by_id(requester_id)
    if not requester:
        raise HTTPException(status_code=400, detail="Invalid requester ID")
    
    return create_request(
        title=data.title,
        description=data.description,
        category=data.category,
        sub_category=data.sub_category,
        priority=data.priority,
        requester_id=requester.id,
        requester_name=requester.name,
        due_date=data.due_date,
        assignee_id=data.assignee_id,
    )


@router.patch("/api/requests/{request_id}", response_model=ServiceRequest)
async def update_existing_request(
    request_id: str,
    data: ServiceRequestUpdate,
    user_id: str = Query(..., description="ID of the user making the update"),
):
    """Update a service request."""
    user = get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=400, detail="Invalid user ID")
    
    updates = data.model_dump(exclude_unset=True)
    req = update_request(request_id, user.id, user.name, **updates)
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    return req


@router.delete("/api/requests/{request_id}")
async def remove_request(request_id: str):
    """Delete a request."""
    if not delete_request(request_id):
        raise HTTPException(status_code=404, detail="Request not found")
    return {"message": "Request deleted"}


# Bulk actions
@router.post("/api/requests/bulk/status", response_model=list[ServiceRequest])
async def bulk_status_update(
    data: BulkStatusUpdate,
    user_id: str = Query(..., description="ID of the user making the update"),
):
    """Bulk update request status."""
    user = get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=400, detail="Invalid user ID")
    
    return bulk_update_status(data.request_ids, data.status, user.id, user.name)


@router.post("/api/requests/bulk/assign", response_model=list[ServiceRequest])
async def bulk_assignment(
    data: BulkAssignUpdate,
    user_id: str = Query(..., description="ID of the user making the update"),
):
    """Bulk assign requests."""
    user = get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=400, detail="Invalid user ID")
    
    return bulk_assign(data.request_ids, data.assignee_id, user.id, user.name)


# Comment endpoints
@router.get("/api/requests/{request_id}/comments", response_model=list[Comment])
async def get_request_comments(request_id: str, include_internal: bool = True):
    """Get comments for a request."""
    req = get_request_by_id(request_id)
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    return get_comments(request_id, include_internal)


@router.post("/api/requests/{request_id}/comments", response_model=Comment, status_code=201)
async def add_request_comment(
    request_id: str,
    data: CommentCreate,
    user_id: str = Query(..., description="ID of the user adding the comment"),
):
    """Add a comment to a request."""
    user = get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=400, detail="Invalid user ID")
    
    comment = add_comment(request_id, user.id, user.name, data.content, data.is_internal)
    if not comment:
        raise HTTPException(status_code=404, detail="Request not found")
    return comment


# SLA endpoints
@router.get("/api/sla-rules", response_model=list[SLARule])
async def get_sla_rules():
    """Get all SLA rules."""
    return get_all_sla_rules()


@router.post("/api/sla-rules", response_model=SLARule, status_code=201)
async def create_new_sla_rule(data: SLARuleCreate):
    """Create a new SLA rule."""
    return create_sla_rule(data.priority, data.response_time_hours, data.resolution_time_hours)


@router.patch("/api/sla-rules/{rule_id}", response_model=SLARule)
async def update_existing_sla_rule(rule_id: str, data: SLARuleCreate):
    """Update an SLA rule."""
    rule = update_sla_rule(rule_id, data.response_time_hours, data.resolution_time_hours)
    if not rule:
        raise HTTPException(status_code=404, detail="SLA rule not found")
    return rule


# Notification endpoints
@router.get("/api/notifications", response_model=list[Notification])
async def get_user_notifications(user_id: str = Query(...)):
    """Get notifications for a user."""
    return get_notifications(user_id)


@router.patch("/api/notifications/{notification_id}/read")
async def mark_as_read(notification_id: str):
    """Mark a notification as read."""
    if not mark_notification_read(notification_id):
        raise HTTPException(status_code=404, detail="Notification not found")
    return {"message": "Marked as read"}


# Settings endpoints
@router.get("/api/settings", response_model=GeneralSettings)
async def get_general_settings():
    """Get general settings."""
    return get_settings()


@router.patch("/api/settings", response_model=GeneralSettings)
async def update_general_settings(
    company_name: Optional[str] = None,
    support_email: Optional[str] = None,
    auto_assign_enabled: Optional[bool] = None,
    max_attachment_size_mb: Optional[int] = None,
):
    """Update general settings."""
    return update_settings(company_name, support_email, auto_assign_enabled, max_attachment_size_mb)


# Reports endpoints
@router.get("/api/reports/kpis", response_model=KPIMetrics)
async def get_kpis(
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
):
    """Get KPI metrics."""
    requests = get_all_requests()
    
    # Filter by date range if provided
    if start_date:
        requests = [r for r in requests if r.created_at >= start_date]
    if end_date:
        requests = [r for r in requests if r.created_at <= end_date]
    
    total = len(requests)
    open_reqs = len([r for r in requests if r.status not in [RequestStatus.RESOLVED, RequestStatus.CLOSED]])
    resolved = len([r for r in requests if r.status in [RequestStatus.RESOLVED, RequestStatus.CLOSED]])
    
    # Calculate average resolution time (mock calculation)
    avg_resolution = 48.5  # hours
    
    # Calculate SLA compliance
    on_track = len([r for r in requests if r.sla_status == "On Track"])
    sla_compliance = (on_track / total * 100) if total > 0 else 100.0
    
    return KPIMetrics(
        total_requests=total,
        open_requests=open_reqs,
        resolved_requests=resolved,
        avg_resolution_time_hours=avg_resolution,
        sla_compliance_rate=sla_compliance,
    )


@router.get("/api/reports/status-distribution", response_model=list[StatusDistribution])
async def get_status_distribution():
    """Get request distribution by status."""
    requests = get_all_requests()
    total = len(requests)
    
    if total == 0:
        return []
    
    status_counts = {}
    for req in requests:
        status = req.status.value
        status_counts[status] = status_counts.get(status, 0) + 1
    
    return [
        StatusDistribution(
            status=status,
            count=count,
            percentage=round(count / total * 100, 1),
        )
        for status, count in status_counts.items()
    ]


@router.get("/api/reports/category-distribution", response_model=list[CategoryDistribution])
async def get_category_distribution():
    """Get request distribution by category."""
    requests = get_all_requests()
    total = len(requests)
    
    if total == 0:
        return []
    
    cat_counts = {}
    for req in requests:
        cat_counts[req.category] = cat_counts.get(req.category, 0) + 1
    
    return [
        CategoryDistribution(
            category=cat,
            count=count,
            percentage=round(count / total * 100, 1),
        )
        for cat, count in cat_counts.items()
    ]


@router.get("/api/reports/trends", response_model=list[RequestTrend])
async def get_request_trends(days: int = Query(7, ge=1, le=90)):
    """Get request trends over time."""
    requests = get_all_requests()
    today = datetime.now().date()
    
    trends = []
    for i in range(days - 1, -1, -1):
        date = today - timedelta(days=i)
        date_str = date.strftime("%Y-%m-%d")
        
        # Count requests for this date
        new_count = len([
            r for r in requests
            if r.created_at.date() == date
        ])
        resolved_count = len([
            r for r in requests
            if r.status in [RequestStatus.RESOLVED, RequestStatus.CLOSED]
            and r.updated_at.date() == date
        ])
        
        trends.append(RequestTrend(
            date=date_str,
            new_requests=new_count,
            resolved_requests=resolved_count,
        ))
    
    return trends


@router.get("/api/reports/agent-performance", response_model=list[AgentPerformance])
async def get_agent_performance():
    """Get agent performance metrics."""
    agents = get_all_agents()
    
    return [
        AgentPerformance(
            agent_id=agent.id,
            agent_name=agent.name,
            assigned_count=agent.assigned_requests,
            resolved_count=agent.resolved_requests,
            avg_resolution_hours=36.5,  # Mock value
            satisfaction_score=4.5,  # Mock value
        )
        for agent in agents
    ]


@router.get("/api/reports", response_model=ReportData)
async def get_full_report(
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
):
    """Get complete report data."""
    kpis = await get_kpis(start_date, end_date)
    status_dist = await get_status_distribution()
    cat_dist = await get_category_distribution()
    trends = await get_request_trends(7)
    agent_perf = await get_agent_performance()
    
    return ReportData(
        kpis=kpis,
        status_distribution=status_dist,
        category_distribution=cat_dist,
        trends=trends,
        agent_performance=agent_perf,
    )
