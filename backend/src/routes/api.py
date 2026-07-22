"""API routes for Service Request Tracker."""

from datetime import datetime
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    AgentPerformance,
    BulkOperation,
    Category,
    CategoryCreate,
    CategoryUpdate,
    Comment,
    CommentCreate,
    CommentUpdate,
    CommentType,
    DashboardData,
    GeneralSettings,
    HealthCheck,
    KPIStats,
    LoginRequest,
    LoginResponse,
    Notification,
    NotificationSettings,
    Priority,
    ReportData,
    ReportSummary,
    RequestsByCategory,
    RequestStatus,
    RequestTrend,
    ServiceRequest,
    ServiceRequestDetail,
    RequestCreate,
    RequestUpdate,
    SLARule,
    SLARuleCreate,
    SLARuleUpdate,
    StatusDistribution,
    User,
    UserCreate,
    UserRole,
    UserStatus,
    UserUpdate,
    VolumeByWeek,
)
from src.services import core

router = APIRouter()


# Health check
@router.get("/api/health", response_model=HealthCheck)
async def health_check() -> HealthCheck:
    """Health check endpoint."""
    return HealthCheck()


# Authentication endpoints
@router.post("/api/auth/login", response_model=LoginResponse)
async def login(request: LoginRequest) -> LoginResponse:
    """Authenticate user and return token."""
    user_data = core.get_user_by_email(request.email)
    if not user_data or user_data["password_hash"] != request.password:
        raise HTTPException(status_code=401, detail="Invalid credentials")

    if user_data["status"] != UserStatus.ACTIVE:
        raise HTTPException(status_code=403, detail="Account is not active")

    # Update last login
    core.update_user(user_data["id"], last_login_at=datetime.utcnow())

    user = User(**{k: v for k, v in user_data.items() if k != "password_hash"})

    return LoginResponse(
        user=user,
        access_token=f"token_{user.id}",  # Simplified token for demo
        token_type="bearer",
    )


@router.get("/api/auth/me", response_model=User)
async def get_current_user(user_id: str = Query(..., alias="userId")) -> User:
    """Get current user profile."""
    user = core.get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


# Dashboard endpoints
@router.get("/api/dashboard", response_model=DashboardData)
async def get_dashboard(
    user_id: Optional[str] = Query(None, alias="userId"),
    role: Optional[UserRole] = None,
) -> DashboardData:
    """Get dashboard data."""
    requester_id = None
    assignee_id = None

    if role == UserRole.EMPLOYEE and user_id:
        requester_id = user_id
    elif role == UserRole.AGENT and user_id:
        assignee_id = user_id

    kpis = core.get_kpi_stats(requester_id=requester_id, assignee_id=assignee_id)
    status_dist = core.get_status_distribution()
    trends = core.get_request_trends(30)
    recent = core.get_requests(requester_id=requester_id, assignee_id=assignee_id)[:10]

    return DashboardData(
        kpis=KPIStats(**kpis),
        status_distribution=[StatusDistribution(**s) for s in status_dist],
        trends=[RequestTrend(**t) for t in trends],
        recent_requests=recent,
    )


@router.get("/api/dashboard/kpis", response_model=KPIStats)
async def get_dashboard_kpis(
    user_id: Optional[str] = Query(None, alias="userId"),
    role: Optional[UserRole] = None,
) -> KPIStats:
    """Get KPI metrics."""
    requester_id = None
    assignee_id = None

    if role == UserRole.EMPLOYEE and user_id:
        requester_id = user_id
    elif role == UserRole.AGENT and user_id:
        assignee_id = user_id

    kpis = core.get_kpi_stats(requester_id=requester_id, assignee_id=assignee_id)
    return KPIStats(**kpis)


# Request endpoints
@router.get("/api/requests", response_model=list[ServiceRequest])
async def list_requests(
    user_id: Optional[str] = Query(None, alias="userId"),
    role: Optional[UserRole] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    category_id: Optional[str] = Query(None, alias="categoryId"),
    search: Optional[str] = None,
    assignee_id: Optional[str] = Query(None, alias="assigneeId"),
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100, alias="pageSize"),
) -> list[ServiceRequest]:
    """List requests with filters."""
    requester_id = None

    # Role-based filtering
    if role == UserRole.EMPLOYEE and user_id:
        requester_id = user_id
    elif role == UserRole.AGENT and user_id and not assignee_id:
        assignee_id = user_id

    # Parse status and priority filters
    status_list = None
    if status:
        status_list = [RequestStatus(s) for s in status.split(",")]

    priority_list = None
    if priority:
        priority_list = [Priority(p) for p in priority.split(",")]

    requests = core.get_requests(
        requester_id=requester_id,
        assignee_id=assignee_id,
        status=status_list,
        priority=priority_list,
        category_id=category_id,
        search=search,
    )

    # Pagination
    start = (page - 1) * page_size
    end = start + page_size
    return requests[start:end]


@router.post("/api/requests", response_model=ServiceRequest, status_code=201)
async def create_request(data: RequestCreate, user_id: str = Query(..., alias="userId")) -> ServiceRequest:
    """Create a new service request."""
    # Validate category exists
    category = core.get_category_by_id(data.category_id)
    if not category:
        raise HTTPException(status_code=400, detail="Invalid category")

    request = core.create_request(
        title=data.title,
        description=data.description,
        category_id=data.category_id,
        requester_id=user_id,
        priority=data.priority,
        due_date=data.due_date,
        assignee_id=data.assignee_id,
    )
    return request


@router.get("/api/requests/{request_id}", response_model=ServiceRequestDetail)
async def get_request(request_id: str, user_id: Optional[str] = Query(None, alias="userId"), role: Optional[UserRole] = None) -> ServiceRequestDetail:
    """Get request details."""
    request = core.get_request_by_id(request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")

    # Get related data
    include_internal = role in [UserRole.AGENT, UserRole.ADMIN] if role else True
    comments = core.get_comments_for_request(request_id, include_internal=include_internal)
    attachments = core.get_attachments_for_request(request_id)
    activity_log = core.get_activity_logs_for_request(request_id)

    return ServiceRequestDetail(
        **request.model_dump(),
        comments=comments,
        attachments=attachments,
        activity_log=activity_log,
    )


@router.patch("/api/requests/{request_id}", response_model=ServiceRequest)
async def update_request(
    request_id: str,
    data: RequestUpdate,
    user_id: str = Query(..., alias="userId"),
) -> ServiceRequest:
    """Update a request."""
    request = core.get_request_by_id(request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")

    updates = data.model_dump(exclude_unset=True)
    updated = core.update_request(request_id, user_id, **updates)
    if not updated:
        raise HTTPException(status_code=500, detail="Failed to update request")
    return updated


@router.delete("/api/requests/{request_id}", status_code=204)
async def delete_request(request_id: str, user_id: str = Query(..., alias="userId")) -> None:
    """Delete a request (soft delete)."""
    request = core.get_request_by_id(request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")

    core.delete_request(request_id, soft=True)


@router.post("/api/requests/bulk", response_model=dict)
async def bulk_operation(
    data: BulkOperation,
    user_id: str = Query(..., alias="userId"),
) -> dict:
    """Perform bulk operations on requests."""
    updated = 0
    for req_id in data.request_ids:
        request = core.get_request_by_id(req_id)
        if not request:
            continue

        if data.operation == "status" and data.value:
            core.update_request(req_id, user_id, status=RequestStatus(data.value))
            updated += 1
        elif data.operation == "assign" and data.value:
            core.update_request(req_id, user_id, assignee_id=data.value)
            updated += 1
        elif data.operation == "priority" and data.value:
            core.update_request(req_id, user_id, priority=Priority(data.value))
            updated += 1
        elif data.operation == "delete":
            core.delete_request(req_id, soft=True)
            updated += 1

    return {"updated": updated}


# Comment endpoints
@router.get("/api/requests/{request_id}/comments", response_model=list[Comment])
async def list_comments(
    request_id: str,
    role: Optional[UserRole] = None,
) -> list[Comment]:
    """Get comments for a request."""
    request = core.get_request_by_id(request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")

    include_internal = role in [UserRole.AGENT, UserRole.ADMIN] if role else True
    return core.get_comments_for_request(request_id, include_internal=include_internal)


@router.post("/api/requests/{request_id}/comments", response_model=Comment, status_code=201)
async def create_comment(
    request_id: str,
    data: CommentCreate,
    user_id: str = Query(..., alias="userId"),
) -> Comment:
    """Add a comment to a request."""
    request = core.get_request_by_id(request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")

    return core.create_comment(
        request_id=request_id,
        user_id=user_id,
        content=data.content,
        comment_type=data.comment_type,
    )


@router.patch("/api/requests/{request_id}/comments/{comment_id}", response_model=Comment)
async def update_comment(
    request_id: str,
    comment_id: str,
    data: CommentUpdate,
    user_id: str = Query(..., alias="userId"),
) -> Comment:
    """Update a comment."""
    comment = core.get_comment_by_id(comment_id)
    if not comment or comment.request_id != request_id:
        raise HTTPException(status_code=404, detail="Comment not found")

    updates = data.model_dump(exclude_unset=True)
    updated = core.update_comment(comment_id, user_id, **updates)
    if not updated:
        raise HTTPException(status_code=500, detail="Failed to update comment")
    return updated


@router.delete("/api/requests/{request_id}/comments/{comment_id}", status_code=204)
async def delete_comment(
    request_id: str,
    comment_id: str,
    user_id: str = Query(..., alias="userId"),
) -> None:
    """Delete a comment."""
    comment = core.get_comment_by_id(comment_id)
    if not comment or comment.request_id != request_id:
        raise HTTPException(status_code=404, detail="Comment not found")

    core.delete_comment(comment_id, user_id)


# Activity log endpoint
@router.get("/api/requests/{request_id}/activity")
async def get_activity_log(request_id: str):
    """Get activity log for a request."""
    request = core.get_request_by_id(request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")

    return core.get_activity_logs_for_request(request_id)


# Category endpoints
@router.get("/api/categories", response_model=list[Category])
async def list_categories(
    parent_id: Optional[str] = Query(None, alias="parentId"),
    active_only: bool = Query(True, alias="activeOnly"),
) -> list[Category]:
    """List all categories."""
    return core.get_all_categories(parent_id=parent_id, active_only=active_only)


@router.post("/api/categories", response_model=Category, status_code=201)
async def create_category(data: CategoryCreate) -> Category:
    """Create a new category."""
    return core.create_category(
        name=data.name,
        description=data.description,
        parent_id=data.parent_id,
        icon=data.icon,
        default_assignee_id=data.default_assignee_id,
        sort_order=data.sort_order,
    )


@router.get("/api/categories/{category_id}", response_model=Category)
async def get_category(category_id: str) -> Category:
    """Get category by ID."""
    category = core.get_category_by_id(category_id)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category


@router.patch("/api/categories/{category_id}", response_model=Category)
async def update_category(category_id: str, data: CategoryUpdate) -> Category:
    """Update a category."""
    category = core.get_category_by_id(category_id)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")

    updates = data.model_dump(exclude_unset=True)
    updated = core.update_category(category_id, **updates)
    if not updated:
        raise HTTPException(status_code=500, detail="Failed to update category")
    return updated


@router.delete("/api/categories/{category_id}", status_code=204)
async def delete_category(category_id: str) -> None:
    """Delete a category."""
    category = core.get_category_by_id(category_id)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")

    core.delete_category(category_id)


# SLA Rule endpoints
@router.get("/api/sla-rules", response_model=list[SLARule])
async def list_sla_rules(
    active_only: bool = Query(True, alias="activeOnly"),
) -> list[SLARule]:
    """List all SLA rules."""
    return core.get_all_sla_rules(active_only=active_only)


@router.post("/api/sla-rules", response_model=SLARule, status_code=201)
async def create_sla_rule(data: SLARuleCreate) -> SLARule:
    """Create a new SLA rule."""
    return core.create_sla_rule(
        name=data.name,
        priority=data.priority,
        category_id=data.category_id,
        first_response_hours=data.first_response_hours,
        resolution_hours=data.resolution_hours,
        escalation_percentage=data.escalation_percentage,
        notify_user_ids=data.notify_user_ids,
    )


@router.get("/api/sla-rules/{rule_id}", response_model=SLARule)
async def get_sla_rule(rule_id: str) -> SLARule:
    """Get SLA rule by ID."""
    rule = core.get_sla_rule_by_id(rule_id)
    if not rule:
        raise HTTPException(status_code=404, detail="SLA rule not found")
    return rule


@router.patch("/api/sla-rules/{rule_id}", response_model=SLARule)
async def update_sla_rule(rule_id: str, data: SLARuleUpdate) -> SLARule:
    """Update an SLA rule."""
    rule = core.get_sla_rule_by_id(rule_id)
    if not rule:
        raise HTTPException(status_code=404, detail="SLA rule not found")

    updates = data.model_dump(exclude_unset=True)
    updated = core.update_sla_rule(rule_id, **updates)
    if not updated:
        raise HTTPException(status_code=500, detail="Failed to update SLA rule")
    return updated


@router.delete("/api/sla-rules/{rule_id}", status_code=204)
async def delete_sla_rule(rule_id: str) -> None:
    """Delete an SLA rule."""
    rule = core.get_sla_rule_by_id(rule_id)
    if not rule:
        raise HTTPException(status_code=404, detail="SLA rule not found")

    core.delete_sla_rule(rule_id)


# User endpoints
@router.get("/api/users", response_model=list[User])
async def list_users(
    role: Optional[UserRole] = None,
    status: Optional[UserStatus] = None,
) -> list[User]:
    """List all users."""
    return core.get_all_users(role=role, status=status)


@router.post("/api/users", response_model=User, status_code=201)
async def create_user(data: UserCreate) -> User:
    """Create a new user."""
    # Check if email already exists
    existing = core.get_user_by_email(data.email)
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    return core.create_user(
        email=data.email,
        password=data.password,
        first_name=data.first_name,
        last_name=data.last_name,
        role=data.role,
        department=data.department,
    )


@router.get("/api/users/{user_id}", response_model=User)
async def get_user(user_id: str) -> User:
    """Get user by ID."""
    user = core.get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.patch("/api/users/{user_id}", response_model=User)
async def update_user(user_id: str, data: UserUpdate) -> User:
    """Update a user."""
    user = core.get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    updates = data.model_dump(exclude_unset=True)
    updated = core.update_user(user_id, **updates)
    if not updated:
        raise HTTPException(status_code=500, detail="Failed to update user")
    return updated


@router.delete("/api/users/{user_id}", status_code=204)
async def delete_user(user_id: str) -> None:
    """Delete a user."""
    user = core.get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    core.delete_user(user_id)


@router.patch("/api/users/{user_id}/status", response_model=User)
async def update_user_status(user_id: str, status: UserStatus) -> User:
    """Activate or deactivate a user."""
    user = core.get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    updated = core.update_user(user_id, status=status)
    if not updated:
        raise HTTPException(status_code=500, detail="Failed to update user status")
    return updated


# Reports endpoints
@router.get("/api/reports/summary", response_model=ReportSummary)
async def get_report_summary(
    start_date: Optional[str] = Query(None, alias="startDate"),
    end_date: Optional[str] = Query(None, alias="endDate"),
) -> ReportSummary:
    """Get report summary."""
    requests = core.get_requests()
    total = len(requests)
    resolved = [r for r in requests if r.status == RequestStatus.RESOLVED]

    # Calculate metrics
    resolution_rate = (len(resolved) / total * 100) if total > 0 else 0

    # First response time
    with_response = [r for r in requests if r.first_response_at]
    if with_response:
        total_response_hours = sum(
            (r.first_response_at - r.created_at).total_seconds() / 3600
            for r in with_response
        )
        avg_first_response = total_response_hours / len(with_response)
    else:
        avg_first_response = 0

    # Resolution time
    if resolved:
        total_resolution_hours = sum(
            (r.resolved_at - r.created_at).total_seconds() / 3600
            for r in resolved
            if r.resolved_at
        )
        avg_resolution = total_resolution_hours / len(resolved)
    else:
        avg_resolution = 0

    # SLA compliance
    sla_compliant = len([r for r in resolved if r.sla_status != "breached"])
    sla_rate = (sla_compliant / len(resolved) * 100) if resolved else 100

    now = datetime.utcnow()
    return ReportSummary(
        period_start=datetime(now.year, now.month, 1),
        period_end=now,
        total_requests=total,
        resolution_rate=round(resolution_rate, 1),
        avg_first_response_hours=round(avg_first_response, 1),
        avg_resolution_hours=round(avg_resolution, 1),
        sla_compliance_rate=round(sla_rate, 1),
    )


@router.get("/api/reports/volume", response_model=list[VolumeByWeek])
async def get_volume_by_week() -> list[VolumeByWeek]:
    """Get request volume by week."""
    trends = core.get_request_trends(90)
    # Group by week
    weeks = {}
    for t in trends:
        week = t["date"][:7]  # YYYY-MM
        if week not in weeks:
            weeks[week] = 0
        weeks[week] += t["created"]

    return [VolumeByWeek(week=w, count=c) for w, c in sorted(weeks.items())]


@router.get("/api/reports/by-category", response_model=list[RequestsByCategory])
async def get_requests_by_category() -> list[RequestsByCategory]:
    """Get requests grouped by category."""
    requests = core.get_requests()
    categories = {}
    for r in requests:
        cat_id = r.category_id
        if cat_id not in categories:
            cat = core.get_category_by_id(cat_id)
            categories[cat_id] = {
                "category_id": cat_id,
                "category_name": cat.name if cat else "Unknown",
                "count": 0,
            }
        categories[cat_id]["count"] += 1

    return [RequestsByCategory(**c) for c in categories.values()]


@router.get("/api/reports/performance", response_model=list[AgentPerformance])
async def get_agent_performance() -> list[AgentPerformance]:
    """Get agent performance metrics."""
    performance = core.get_agent_performance()
    return [AgentPerformance(**p) for p in performance]


# Notifications endpoints
@router.get("/api/notifications", response_model=list[Notification])
async def list_notifications(
    user_id: str = Query(..., alias="userId"),
    unread_only: bool = Query(False, alias="unreadOnly"),
) -> list[Notification]:
    """Get notifications for a user."""
    return core.get_notifications_for_user(user_id, unread_only=unread_only)


@router.patch("/api/notifications/{notification_id}/read", status_code=204)
async def mark_notification_read(notification_id: str) -> None:
    """Mark a notification as read."""
    if not core.mark_notification_read(notification_id):
        raise HTTPException(status_code=404, detail="Notification not found")


# Settings endpoints
@router.get("/api/settings/general", response_model=GeneralSettings)
async def get_general_settings() -> GeneralSettings:
    """Get general settings."""
    return core.get_general_settings()


@router.patch("/api/settings/general", response_model=GeneralSettings)
async def update_general_settings(settings: GeneralSettings) -> GeneralSettings:
    """Update general settings."""
    return core.update_general_settings(settings)


@router.get("/api/settings/notifications", response_model=NotificationSettings)
async def get_notification_settings() -> NotificationSettings:
    """Get notification settings."""
    return core.get_notification_settings()


@router.patch("/api/settings/notifications", response_model=NotificationSettings)
async def update_notification_settings(settings: NotificationSettings) -> NotificationSettings:
    """Update notification settings."""
    return core.update_notification_settings(settings)
