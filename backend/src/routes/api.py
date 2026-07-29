"""API routes for HelpDesk Portal."""

from datetime import datetime, timedelta
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    AssignUpdate,
    BulkAssignUpdate,
    BulkPriorityUpdate,
    BulkStatusUpdate,
    Category,
    CategoryCreate,
    CategoryUpdate,
    Comment,
    CommentCreate,
    CommentUpdate,
    GeneralSettings,
    LoginRequest,
    LoginResponse,
    NotificationSettings,
    PaginationMeta,
    Priority,
    Request,
    RequestCreate,
    RequestStatus,
    RequestUpdate,
    RequestWithDetails,
    Settings,
    SLARule,
    SLARuleCreate,
    SLARuleUpdate,
    StatusUpdate,
    Subcategory,
    SubcategoryCreate,
    User,
    UserCreate,
    UserRole,
    UserStatus,
    UserUpdate,
)
from src.services.core import (
    bulk_update_requests,
    create_attachment,
    create_category,
    create_comment,
    create_request,
    create_sla_rule,
    create_subcategory,
    create_user,
    delete_attachment,
    delete_category,
    delete_comment,
    delete_sla_rule,
    get_activities,
    get_agent_performance,
    get_agents,
    get_attachment,
    get_attachments,
    get_categories,
    get_category,
    get_category_breakdown,
    get_comment,
    get_comments,
    get_dashboard_kpis,
    get_recent_requests,
    get_report_summary,
    get_request,
    get_request_by_ticket_id,
    get_request_trend,
    get_requests,
    get_sla_rule,
    get_sla_rules,
    get_settings,
    get_status_breakdown,
    get_subcategory,
    get_user,
    get_user_by_email,
    get_users,
    get_weekly_volume,
    update_category,
    update_comment,
    update_general_settings,
    update_last_login,
    update_notification_settings,
    update_request,
    update_sla_rule,
    update_subcategory,
    update_user,
)

router = APIRouter()


# Health check
@router.get("/api/health")
def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "service": "helpdesk-portal"}


# Authentication endpoints
@router.post("/api/auth/login", response_model=LoginResponse)
def login(request: LoginRequest):
    """Authenticate user and return session."""
    user_data = get_user_by_email(request.email)
    
    if not user_data:
        return LoginResponse(
            success=False,
            message="Invalid email or password. Please try again."
        )
    
    # Simple password check (in real app, hash comparison)
    if user_data["password_hash"] != request.password:
        return LoginResponse(
            success=False,
            message="Invalid email or password. Please try again."
        )
    
    # Check role
    if user_data["role"] != request.role:
        return LoginResponse(
            success=False,
            message="You do not have permission for this role."
        )
    
    # Check status
    if user_data["status"] != UserStatus.ACTIVE:
        return LoginResponse(
            success=False,
            message="Account temporarily locked. Please try again in 15 minutes."
        )
    
    # Update last login
    update_last_login(user_data["id"])
    
    # Create user response (exclude password)
    user = User(**{k: v for k, v in user_data.items() if k != "password_hash"})
    
    return LoginResponse(
        success=True,
        user=user,
        token=f"token_{user_data['id']}_{datetime.utcnow().timestamp()}"
    )


@router.post("/api/auth/logout")
def logout():
    """Log out user."""
    return {"success": True, "message": "Logged out successfully"}


# User endpoints
@router.get("/api/users", response_model=list[User])
def list_users(
    role: Optional[UserRole] = None,
    status: Optional[UserStatus] = None,
    search: Optional[str] = None,
):
    """List all users with optional filtering."""
    return get_users(role=role, status=status, search=search)


@router.get("/api/users/agents", response_model=list[User])
def list_agents():
    """List all active agents."""
    return get_agents()


@router.get("/api/users/{user_id}", response_model=User)
def get_user_by_id(user_id: str):
    """Get a user by ID."""
    user = get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.post("/api/users/invite", response_model=User)
def invite_user(user_data: UserCreate):
    """Invite a new user."""
    # Check if email already exists
    existing = get_user_by_email(user_data.email)
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    return create_user(
        email=user_data.email,
        password=user_data.password,
        first_name=user_data.first_name,
        last_name=user_data.last_name,
        role=user_data.role,
        phone=user_data.phone,
        department=user_data.department,
        location=user_data.location,
    )


@router.put("/api/users/{user_id}", response_model=User)
def update_user_endpoint(user_id: str, user_data: UserUpdate):
    """Update a user."""
    updates = user_data.model_dump(exclude_none=True)
    user = update_user(user_id, **updates)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.delete("/api/users/{user_id}")
def deactivate_user(user_id: str):
    """Deactivate a user."""
    user = update_user(user_id, status=UserStatus.INACTIVE)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return {"success": True, "message": "User deactivated"}


# Category endpoints
@router.get("/api/categories", response_model=list[Category])
def list_categories(active_only: bool = False):
    """List all categories."""
    return get_categories(active_only=active_only)


@router.get("/api/categories/{category_id}", response_model=Category)
def get_category_by_id(category_id: str):
    """Get a category by ID."""
    category = get_category(category_id)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category


@router.post("/api/categories", response_model=Category)
def create_category_endpoint(category_data: CategoryCreate):
    """Create a new category."""
    return create_category(
        name=category_data.name,
        description=category_data.description,
        is_active=category_data.is_active,
        sort_order=category_data.sort_order,
    )


@router.put("/api/categories/{category_id}", response_model=Category)
def update_category_endpoint(category_id: str, category_data: CategoryUpdate):
    """Update a category."""
    updates = category_data.model_dump(exclude_none=True)
    category = update_category(category_id, **updates)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category


@router.delete("/api/categories/{category_id}")
def delete_category_endpoint(category_id: str):
    """Archive a category."""
    if not delete_category(category_id):
        raise HTTPException(status_code=404, detail="Category not found")
    return {"success": True, "message": "Category archived"}


@router.get("/api/categories/{category_id}/subcategories", response_model=list[Subcategory])
def list_subcategories(category_id: str, active_only: bool = False):
    """List subcategories for a category."""
    from src.services.core import get_subcategories
    return get_subcategories(category_id, active_only=active_only)


@router.post("/api/categories/{category_id}/subcategories", response_model=Subcategory)
def create_subcategory_endpoint(category_id: str, subcategory_data: SubcategoryCreate):
    """Create a new subcategory."""
    subcategory = create_subcategory(
        category_id=category_id,
        name=subcategory_data.name,
        description=subcategory_data.description,
        is_active=subcategory_data.is_active,
        sort_order=subcategory_data.sort_order,
    )
    if not subcategory:
        raise HTTPException(status_code=404, detail="Category not found")
    return subcategory


# Request endpoints
@router.get("/api/requests")
def list_requests(
    requester_id: Optional[str] = None,
    assignee_id: Optional[str] = None,
    status: Optional[str] = Query(None, description="Comma-separated status values"),
    priority: Optional[str] = Query(None, description="Comma-separated priority values"),
    category_id: Optional[str] = None,
    search: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    page: int = 1,
    page_size: int = 25,
    sort_by: str = "created_at",
    sort_order: str = "desc",
):
    """List requests with filtering and pagination."""
    # Parse status filter
    status_list = None
    if status:
        status_list = [RequestStatus(s.strip()) for s in status.split(",") if s.strip()]
    
    # Parse priority filter
    priority_list = None
    if priority:
        priority_list = [Priority(p.strip()) for p in priority.split(",") if p.strip()]
    
    # Parse dates
    date_from_dt = datetime.fromisoformat(date_from) if date_from else None
    date_to_dt = datetime.fromisoformat(date_to) if date_to else None
    
    requests, total_count = get_requests(
        requester_id=requester_id,
        assignee_id=assignee_id,
        status=status_list,
        priority=priority_list,
        category_id=category_id,
        search=search,
        date_from=date_from_dt,
        date_to=date_to_dt,
        page=page,
        page_size=page_size,
        sort_by=sort_by,
        sort_order=sort_order,
    )
    
    # Enrich with user data
    enriched = []
    for req in requests:
        req_dict = req.model_dump()
        req_dict["requester"] = get_user(req.requester_id)
        req_dict["assignee"] = get_user(req.assignee_id) if req.assignee_id else None
        req_dict["category"] = get_category(req.category_id)
        enriched.append(req_dict)
    
    total_pages = (total_count + page_size - 1) // page_size
    
    return {
        "success": True,
        "data": enriched,
        "meta": {
            "page": page,
            "page_size": page_size,
            "total_count": total_count,
            "total_pages": total_pages,
        }
    }


@router.get("/api/requests/{request_id}", response_model=RequestWithDetails)
def get_request_by_id(request_id: str):
    """Get a request by ID with all details."""
    req = get_request(request_id)
    if not req:
        # Try by ticket ID
        req = get_request_by_ticket_id(request_id)
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    
    # Enrich with related data
    return RequestWithDetails(
        **req.model_dump(),
        requester=get_user(req.requester_id),
        assignee=get_user(req.assignee_id) if req.assignee_id else None,
        category=get_category(req.category_id),
        subcategory=get_subcategory(req.subcategory_id) if req.subcategory_id else None,
        comments=get_comments(req.id),
        attachments=get_attachments(req.id),
        activity_log=get_activities(req.id),
    )


@router.post("/api/requests", response_model=Request)
def create_request_endpoint(
    request_data: RequestCreate,
    requester_id: str = Query(..., description="ID of the user creating the request"),
):
    """Create a new service request."""
    # Validate category exists
    if not get_category(request_data.category_id):
        raise HTTPException(status_code=400, detail="Invalid category")
    
    return create_request(
        title=request_data.title,
        description=request_data.description,
        category_id=request_data.category_id,
        subcategory_id=request_data.subcategory_id,
        priority=request_data.priority,
        requester_id=requester_id,
        due_date=request_data.due_date,
        assignee_id=request_data.assignee_id,
    )


@router.put("/api/requests/{request_id}", response_model=Request)
def update_request_endpoint(
    request_id: str,
    request_data: RequestUpdate,
    changed_by_id: str = Query(..., description="ID of the user making the change"),
):
    """Update a request."""
    updates = request_data.model_dump(exclude_none=True)
    req = update_request(request_id, changed_by_id, **updates)
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    return req


@router.patch("/api/requests/{request_id}/status", response_model=Request)
def update_request_status(
    request_id: str,
    status_data: StatusUpdate,
    changed_by_id: str = Query(..., description="ID of the user making the change"),
):
    """Update request status."""
    req = update_request(request_id, changed_by_id, status=status_data.status)
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    return req


@router.patch("/api/requests/{request_id}/assign", response_model=Request)
def assign_request(
    request_id: str,
    assign_data: AssignUpdate,
    changed_by_id: str = Query(..., description="ID of the user making the change"),
):
    """Assign a request to an agent."""
    req = update_request(request_id, changed_by_id, assignee_id=assign_data.assignee_id)
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    return req


@router.delete("/api/requests/{request_id}")
def delete_request_endpoint(
    request_id: str,
    changed_by_id: str = Query(..., description="ID of the user making the change"),
):
    """Soft delete (cancel) a request."""
    req = update_request(request_id, changed_by_id, status=RequestStatus.CANCELLED)
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    return {"success": True, "message": "Request cancelled"}


@router.post("/api/requests/bulk-update")
def bulk_update_endpoint(
    update_type: str = Query(..., description="Type: status, assign, priority"),
    status_update: Optional[BulkStatusUpdate] = None,
    assign_update: Optional[BulkAssignUpdate] = None,
    priority_update: Optional[BulkPriorityUpdate] = None,
    changed_by_id: str = Query(..., description="ID of the user making the change"),
):
    """Bulk update multiple requests."""
    if update_type == "status" and status_update:
        updated = bulk_update_requests(
            status_update.request_ids,
            changed_by_id,
            status=status_update.status,
        )
    elif update_type == "assign" and assign_update:
        updated = bulk_update_requests(
            assign_update.request_ids,
            changed_by_id,
            assignee_id=assign_update.assignee_id,
        )
    elif update_type == "priority" and priority_update:
        updated = bulk_update_requests(
            priority_update.request_ids,
            changed_by_id,
            priority=priority_update.priority,
        )
    else:
        raise HTTPException(status_code=400, detail="Invalid update type or missing data")
    
    return {"success": True, "updated_count": len(updated)}


# Comment endpoints
@router.get("/api/requests/{request_id}/comments", response_model=list[Comment])
def list_comments(
    request_id: str,
    include_internal: bool = True,
):
    """List comments for a request."""
    req = get_request(request_id)
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    return get_comments(request_id, include_internal=include_internal)


@router.post("/api/requests/{request_id}/comments", response_model=Comment)
def create_comment_endpoint(
    request_id: str,
    comment_data: CommentCreate,
    author_id: str = Query(..., description="ID of the comment author"),
):
    """Add a comment to a request."""
    comment = create_comment(
        request_id=request_id,
        author_id=author_id,
        content=comment_data.content,
        comment_type=comment_data.comment_type,
    )
    if not comment:
        raise HTTPException(status_code=404, detail="Request not found")
    return comment


@router.put("/api/comments/{comment_id}", response_model=Comment)
def update_comment_endpoint(comment_id: str, comment_data: CommentUpdate):
    """Update a comment."""
    comment = update_comment(comment_id, comment_data.content)
    if not comment:
        raise HTTPException(status_code=404, detail="Comment not found")
    return comment


@router.delete("/api/comments/{comment_id}")
def delete_comment_endpoint(comment_id: str):
    """Delete a comment."""
    if not delete_comment(comment_id):
        raise HTTPException(status_code=404, detail="Comment not found")
    return {"success": True, "message": "Comment deleted"}


# Attachment endpoints
@router.post("/api/requests/{request_id}/attachments")
def upload_attachment(
    request_id: str,
    filename: str = Query(...),
    file_size: int = Query(...),
    content_type: str = Query(...),
    uploaded_by_id: str = Query(...),
):
    """Create an attachment record (file upload simulated)."""
    attachment = create_attachment(
        request_id=request_id,
        uploaded_by_id=uploaded_by_id,
        filename=filename,
        file_size=file_size,
        content_type=content_type,
    )
    if not attachment:
        raise HTTPException(status_code=404, detail="Request not found")
    return attachment


@router.get("/api/attachments/{attachment_id}")
def get_attachment_endpoint(attachment_id: str):
    """Get attachment details."""
    attachment = get_attachment(attachment_id)
    if not attachment:
        raise HTTPException(status_code=404, detail="Attachment not found")
    return attachment


@router.delete("/api/attachments/{attachment_id}")
def delete_attachment_endpoint(attachment_id: str):
    """Delete an attachment."""
    if not delete_attachment(attachment_id):
        raise HTTPException(status_code=404, detail="Attachment not found")
    return {"success": True, "message": "Attachment deleted"}


# Dashboard endpoints
@router.get("/api/dashboard/kpis")
def get_dashboard_kpis_endpoint(
    user_id: Optional[str] = None,
    role: Optional[UserRole] = None,
):
    """Get KPI metrics for dashboard."""
    return get_dashboard_kpis(user_id=user_id, role=role)


@router.get("/api/dashboard/status-chart")
def get_status_chart(
    user_id: Optional[str] = None,
    role: Optional[UserRole] = None,
):
    """Get status breakdown for chart."""
    return get_status_breakdown(user_id=user_id, role=role)


@router.get("/api/dashboard/trend")
def get_trend_chart(
    days: int = 30,
    user_id: Optional[str] = None,
    role: Optional[UserRole] = None,
):
    """Get request trend data."""
    return get_request_trend(days=days, user_id=user_id, role=role)


@router.get("/api/dashboard/recent")
def get_recent_requests_endpoint(
    limit: int = 10,
    user_id: Optional[str] = None,
    role: Optional[UserRole] = None,
    assignee_id: Optional[str] = None,
):
    """Get recent requests."""
    requests = get_recent_requests(
        limit=limit,
        user_id=user_id,
        role=role,
        assignee_id=assignee_id,
    )
    
    # Enrich with user data
    enriched = []
    for req in requests:
        req_dict = req.model_dump()
        req_dict["requester"] = get_user(req.requester_id)
        req_dict["assignee"] = get_user(req.assignee_id) if req.assignee_id else None
        req_dict["category"] = get_category(req.category_id)
        enriched.append(req_dict)
    
    return enriched


# Report endpoints
@router.get("/api/reports/summary")
def get_report_summary_endpoint(
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
):
    """Get report summary for date range."""
    now = datetime.utcnow()
    date_from_dt = datetime.fromisoformat(date_from) if date_from else now - timedelta(days=30)
    date_to_dt = datetime.fromisoformat(date_to) if date_to else now
    return get_report_summary(date_from_dt, date_to_dt)


@router.get("/api/reports/volume")
def get_volume_report(
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
):
    """Get weekly volume data."""
    now = datetime.utcnow()
    date_from_dt = datetime.fromisoformat(date_from) if date_from else now - timedelta(days=90)
    date_to_dt = datetime.fromisoformat(date_to) if date_to else now
    return get_weekly_volume(date_from_dt, date_to_dt)


@router.get("/api/reports/categories")
def get_categories_report(
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
):
    """Get category breakdown."""
    now = datetime.utcnow()
    date_from_dt = datetime.fromisoformat(date_from) if date_from else now - timedelta(days=30)
    date_to_dt = datetime.fromisoformat(date_to) if date_to else now
    return get_category_breakdown(date_from_dt, date_to_dt)


@router.get("/api/reports/resolution-time")
def get_resolution_time_report(
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
):
    """Get resolution time trend."""
    now = datetime.utcnow()
    date_from_dt = datetime.fromisoformat(date_from) if date_from else now - timedelta(days=30)
    date_to_dt = datetime.fromisoformat(date_to) if date_to else now
    
    # Return daily averages (simulated for now)
    days = (date_to_dt - date_from_dt).days
    result = []
    for i in range(min(days, 30)):
        date = (date_from_dt + timedelta(days=i)).strftime("%Y-%m-%d")
        result.append({
            "date": date,
            "avg_hours": 12 + (i % 10) - 5,  # Simulated variance
        })
    return result


@router.get("/api/reports/agent-performance")
def get_agent_performance_endpoint(
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
):
    """Get agent performance metrics."""
    now = datetime.utcnow()
    date_from_dt = datetime.fromisoformat(date_from) if date_from else now - timedelta(days=30)
    date_to_dt = datetime.fromisoformat(date_to) if date_to else now
    return get_agent_performance(date_from_dt, date_to_dt)


@router.get("/api/reports/export")
def export_report(
    format: str = "csv",
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
):
    """Export report data."""
    # In a real app, this would generate and return a file
    return {
        "success": True,
        "message": f"Export in {format} format would be generated",
        "download_url": f"/api/reports/download/{format}",
    }


# Settings endpoints
@router.get("/api/settings", response_model=Settings)
def get_settings_endpoint():
    """Get all settings."""
    return get_settings()


@router.put("/api/settings/general", response_model=GeneralSettings)
def update_general_settings_endpoint(settings_data: GeneralSettings):
    """Update general settings."""
    return update_general_settings(**settings_data.model_dump())


@router.get("/api/settings/sla-rules", response_model=list[SLARule])
def list_sla_rules():
    """List all SLA rules."""
    return get_sla_rules()


@router.post("/api/settings/sla-rules", response_model=SLARule)
def create_sla_rule_endpoint(rule_data: SLARuleCreate):
    """Create a new SLA rule."""
    return create_sla_rule(
        name=rule_data.name,
        priority=rule_data.priority,
        category_id=rule_data.category_id,
        response_time_hours=rule_data.response_time_hours,
        resolution_time_hours=rule_data.resolution_time_hours,
        business_hours_only=rule_data.business_hours_only,
        escalation_enabled=rule_data.escalation_enabled,
    )


@router.put("/api/settings/sla-rules/{rule_id}", response_model=SLARule)
def update_sla_rule_endpoint(rule_id: str, rule_data: SLARuleUpdate):
    """Update an SLA rule."""
    updates = rule_data.model_dump(exclude_none=True)
    rule = update_sla_rule(rule_id, **updates)
    if not rule:
        raise HTTPException(status_code=404, detail="SLA rule not found")
    return rule


@router.delete("/api/settings/sla-rules/{rule_id}")
def delete_sla_rule_endpoint(rule_id: str):
    """Delete an SLA rule."""
    if not delete_sla_rule(rule_id):
        raise HTTPException(status_code=404, detail="SLA rule not found")
    return {"success": True, "message": "SLA rule deleted"}


@router.put("/api/settings/notifications", response_model=NotificationSettings)
def update_notification_settings_endpoint(settings_data: NotificationSettings):
    """Update notification settings."""
    return update_notification_settings(**settings_data.model_dump())
