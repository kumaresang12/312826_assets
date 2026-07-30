"""API routes for Service Request Tracker."""
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    UserRole, Priority, RequestStatus,
    LoginRequest, LoginResponse, AuthStatus,
    User, UserCreate, UserUpdate,
    Category, CategoryCreate, CategoryUpdate,
    SLARule, SLARuleCreate, SLARuleUpdate,
    ServiceRequest, ServiceRequestCreate, ServiceRequestUpdate, ServiceRequestListItem,
    Comment, CommentCreate, CommentUpdate,
    ActivityLogEntry,
    Notification,
    Attachment, AttachmentCreate,
    NotificationConfiguration,
    DashboardStats, AgentStats, ReportData,
    BulkAssignRequest, BulkStatusChangeRequest, BulkPriorityChangeRequest,
    PaginatedResponse
)
from src.services.core import (
    authenticate_user, get_current_user, logout_user,
    create_user, get_user, list_users, update_user, delete_user,
    create_category, get_category, list_categories, update_category, delete_category, reorder_categories,
    create_sla_rule, get_sla_rule, list_sla_rules, update_sla_rule, delete_sla_rule,
    create_service_request, get_service_request, list_service_requests,
    update_service_request, delete_service_request, assign_request, change_request_status,
    bulk_assign_requests, bulk_change_status, bulk_change_priority,
    create_comment, get_comment, list_comments_for_request, update_comment, delete_comment,
    list_activity_logs_for_request,
    create_attachment, get_attachment, delete_attachment,
    list_notifications_for_user, mark_notification_read, mark_all_notifications_read,
    get_notification_config, update_notification_config,
    get_dashboard_stats, get_agent_stats
)

router = APIRouter()


# ============ HEALTH CHECK ============

@router.get("/api/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "service": "service-request-tracker"}


# ============ AUTHENTICATION ============

@router.post("/api/auth/login", response_model=LoginResponse)
async def login(data: LoginRequest):
    """User login."""
    user = authenticate_user(data.email, data.password)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return LoginResponse(user=user, token="mock-jwt-token")


@router.post("/api/auth/logout")
async def logout():
    """User logout."""
    logout_user()
    return {"message": "Logged out successfully"}


@router.get("/api/auth/status", response_model=AuthStatus)
async def auth_status():
    """Check authentication status."""
    user = get_current_user()
    return AuthStatus(authenticated=user is not None, user=user)


@router.get("/api/auth/me", response_model=User)
async def get_me():
    """Get current user profile."""
    user = get_current_user()
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user


# ============ USERS ============

@router.get("/api/users", response_model=list[User])
async def list_users_endpoint(
    role: Optional[UserRole] = None,
    is_active: Optional[bool] = None,
    search: Optional[str] = None
):
    """List users (admin only)."""
    return list_users(role=role, is_active=is_active, search=search)


@router.get("/api/users/{user_id}", response_model=User)
async def get_user_endpoint(user_id: str):
    """Get user by ID."""
    user = get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.post("/api/users", response_model=User, status_code=201)
async def create_user_endpoint(data: UserCreate):
    """Create a new user (admin only)."""
    return create_user(data)


@router.put("/api/users/{user_id}", response_model=User)
async def update_user_endpoint(user_id: str, data: UserUpdate):
    """Update user."""
    user = update_user(user_id, data)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.delete("/api/users/{user_id}")
async def delete_user_endpoint(user_id: str):
    """Delete user (admin only)."""
    if not delete_user(user_id):
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "User deleted"}


@router.put("/api/users/me", response_model=User)
async def update_my_profile(data: UserUpdate):
    """Update current user profile."""
    user = get_current_user()
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    updated = update_user(user.id, data)
    if not updated:
        raise HTTPException(status_code=404, detail="User not found")
    return updated


# ============ CATEGORIES ============

@router.get("/api/categories", response_model=list[Category])
async def list_categories_endpoint(
    parent_id: Optional[str] = None,
    is_active: Optional[bool] = None
):
    """List categories."""
    return list_categories(parent_id=parent_id, is_active=is_active)


@router.get("/api/categories/{category_id}", response_model=Category)
async def get_category_endpoint(category_id: str):
    """Get category by ID."""
    category = get_category(category_id)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category


@router.post("/api/categories", response_model=Category, status_code=201)
async def create_category_endpoint(data: CategoryCreate):
    """Create a new category (admin only)."""
    return create_category(data)


@router.put("/api/categories/{category_id}", response_model=Category)
async def update_category_endpoint(category_id: str, data: CategoryUpdate):
    """Update category (admin only)."""
    category = update_category(category_id, data)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category


@router.delete("/api/categories/{category_id}")
async def delete_category_endpoint(category_id: str):
    """Delete category (admin only)."""
    if not delete_category(category_id):
        raise HTTPException(status_code=404, detail="Category not found")
    return {"message": "Category deleted"}


@router.put("/api/categories/reorder", response_model=list[Category])
async def reorder_categories_endpoint(order: list[dict]):
    """Reorder categories (admin only)."""
    return reorder_categories(order)


# ============ SLA RULES ============

@router.get("/api/sla-rules", response_model=list[SLARule])
async def list_sla_rules_endpoint(is_active: Optional[bool] = None):
    """List SLA rules."""
    return list_sla_rules(is_active=is_active)


@router.get("/api/sla-rules/{rule_id}", response_model=SLARule)
async def get_sla_rule_endpoint(rule_id: str):
    """Get SLA rule by ID."""
    rule = get_sla_rule(rule_id)
    if not rule:
        raise HTTPException(status_code=404, detail="SLA rule not found")
    return rule


@router.post("/api/sla-rules", response_model=SLARule, status_code=201)
async def create_sla_rule_endpoint(data: SLARuleCreate):
    """Create a new SLA rule (admin only)."""
    return create_sla_rule(data)


@router.put("/api/sla-rules/{rule_id}", response_model=SLARule)
async def update_sla_rule_endpoint(rule_id: str, data: SLARuleUpdate):
    """Update SLA rule (admin only)."""
    rule = update_sla_rule(rule_id, data)
    if not rule:
        raise HTTPException(status_code=404, detail="SLA rule not found")
    return rule


@router.delete("/api/sla-rules/{rule_id}")
async def delete_sla_rule_endpoint(rule_id: str):
    """Delete SLA rule (admin only)."""
    if not delete_sla_rule(rule_id):
        raise HTTPException(status_code=404, detail="SLA rule not found")
    return {"message": "SLA rule deleted"}


# ============ SERVICE REQUESTS ============

@router.get("/api/requests")
async def list_requests_endpoint(
    requester_id: Optional[str] = None,
    assignee_id: Optional[str] = None,
    status: Optional[str] = Query(None, description="Comma-separated statuses"),
    priority: Optional[str] = Query(None, description="Comma-separated priorities"),
    category_id: Optional[str] = None,
    sla_status: Optional[str] = Query(None, description="Comma-separated SLA statuses"),
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100)
):
    """List service requests with filtering and pagination."""
    # Parse comma-separated filter values
    status_list = [RequestStatus(s.strip()) for s in status.split(",")] if status else None
    priority_list = [Priority(p.strip()) for p in priority.split(",")] if priority else None
    sla_status_list = [s.strip() for s in sla_status.split(",")] if sla_status else None
    
    items, total = list_service_requests(
        requester_id=requester_id,
        assignee_id=assignee_id,
        status=status_list,
        priority=priority_list,
        category_id=category_id,
        sla_status=sla_status_list,
        search=search,
        page=page,
        page_size=page_size
    )
    
    total_pages = (total + page_size - 1) // page_size
    
    return {
        "items": [r.model_dump() for r in items],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


@router.get("/api/requests/{request_id}", response_model=ServiceRequest)
async def get_request_endpoint(request_id: str):
    """Get service request by ID."""
    request = get_service_request(request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    return request


@router.post("/api/requests", response_model=ServiceRequest, status_code=201)
async def create_request_endpoint(data: ServiceRequestCreate):
    """Create a new service request."""
    user = get_current_user()
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return create_service_request(data, user.id)


@router.put("/api/requests/{request_id}", response_model=ServiceRequest)
async def update_request_endpoint(request_id: str, data: ServiceRequestUpdate):
    """Update service request."""
    user = get_current_user()
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    request = update_service_request(request_id, data, user.id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    return request


@router.delete("/api/requests/{request_id}")
async def delete_request_endpoint(request_id: str):
    """Delete service request (admin only)."""
    if not delete_service_request(request_id):
        raise HTTPException(status_code=404, detail="Request not found")
    return {"message": "Request deleted"}


@router.post("/api/requests/{request_id}/assign", response_model=ServiceRequest)
async def assign_request_endpoint(request_id: str, assignee_id: str):
    """Assign request to an agent."""
    user = get_current_user()
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    request = assign_request(request_id, assignee_id, user.id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    return request


@router.post("/api/requests/{request_id}/status", response_model=ServiceRequest)
async def change_status_endpoint(request_id: str, status: RequestStatus):
    """Change request status."""
    user = get_current_user()
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    request = change_request_status(request_id, status, user.id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    return request


@router.get("/api/requests/{request_id}/activity", response_model=list[ActivityLogEntry])
async def get_activity_endpoint(request_id: str):
    """Get activity log for a request."""
    return list_activity_logs_for_request(request_id)


# ============ BULK ACTIONS ============

@router.post("/api/requests/bulk/assign")
async def bulk_assign_endpoint(data: BulkAssignRequest):
    """Bulk assign requests to an agent."""
    user = get_current_user()
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    results = bulk_assign_requests(data.request_ids, data.assignee_id, user.id)
    return {"updated": len(results)}


@router.post("/api/requests/bulk/status")
async def bulk_status_endpoint(data: BulkStatusChangeRequest):
    """Bulk change request status."""
    user = get_current_user()
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    results = bulk_change_status(data.request_ids, data.status, user.id)
    return {"updated": len(results)}


@router.post("/api/requests/bulk/priority")
async def bulk_priority_endpoint(data: BulkPriorityChangeRequest):
    """Bulk change request priority."""
    user = get_current_user()
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    results = bulk_change_priority(data.request_ids, data.priority, user.id)
    return {"updated": len(results)}


# ============ COMMENTS ============

@router.get("/api/requests/{request_id}/comments", response_model=list[Comment])
async def list_comments_endpoint(request_id: str):
    """List comments for a request."""
    return list_comments_for_request(request_id)


@router.post("/api/requests/{request_id}/comments", response_model=Comment, status_code=201)
async def create_comment_endpoint(request_id: str, data: CommentCreate):
    """Add a comment to a request."""
    user = get_current_user()
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return create_comment(request_id, data, user.id)


@router.put("/api/comments/{comment_id}", response_model=Comment)
async def update_comment_endpoint(comment_id: str, data: CommentUpdate):
    """Update a comment."""
    comment = update_comment(comment_id, data)
    if not comment:
        raise HTTPException(status_code=404, detail="Comment not found")
    return comment


@router.delete("/api/comments/{comment_id}")
async def delete_comment_endpoint(comment_id: str):
    """Delete a comment."""
    if not delete_comment(comment_id):
        raise HTTPException(status_code=404, detail="Comment not found")
    return {"message": "Comment deleted"}


# ============ ATTACHMENTS ============

@router.post("/api/attachments", response_model=Attachment, status_code=201)
async def upload_attachment_endpoint(data: AttachmentCreate):
    """Upload an attachment."""
    user = get_current_user()
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return create_attachment(data, user.id)


@router.get("/api/attachments/{attachment_id}", response_model=Attachment)
async def get_attachment_endpoint(attachment_id: str):
    """Get attachment details."""
    attachment = get_attachment(attachment_id)
    if not attachment:
        raise HTTPException(status_code=404, detail="Attachment not found")
    return attachment


@router.delete("/api/attachments/{attachment_id}")
async def delete_attachment_endpoint(attachment_id: str):
    """Delete an attachment."""
    user = get_current_user()
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    if not delete_attachment(attachment_id, user.id):
        raise HTTPException(status_code=404, detail="Attachment not found")
    return {"message": "Attachment deleted"}


# ============ NOTIFICATIONS ============

@router.get("/api/notifications", response_model=list[Notification])
async def list_notifications_endpoint(unread_only: bool = False):
    """Get notifications for current user."""
    user = get_current_user()
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return list_notifications_for_user(user.id, unread_only=unread_only)


@router.put("/api/notifications/{notification_id}/read", response_model=Notification)
async def mark_read_endpoint(notification_id: str):
    """Mark notification as read."""
    notification = mark_notification_read(notification_id)
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
    return notification


@router.put("/api/notifications/read-all")
async def mark_all_read_endpoint():
    """Mark all notifications as read."""
    user = get_current_user()
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    count = mark_all_notifications_read(user.id)
    return {"marked_read": count}


@router.get("/api/notification-rules", response_model=NotificationConfiguration)
async def get_notification_rules_endpoint():
    """Get notification configuration (admin only)."""
    return get_notification_config()


@router.put("/api/notification-rules", response_model=NotificationConfiguration)
async def update_notification_rules_endpoint(config: NotificationConfiguration):
    """Update notification configuration (admin only)."""
    return update_notification_config(config)


# ============ DASHBOARD & REPORTS ============

@router.get("/api/dashboard/stats", response_model=DashboardStats)
async def get_dashboard_stats_endpoint():
    """Get dashboard statistics."""
    return get_dashboard_stats()


@router.get("/api/dashboard/agent-stats", response_model=AgentStats)
async def get_agent_stats_endpoint():
    """Get agent-specific statistics."""
    user = get_current_user()
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return get_agent_stats(user.id)


@router.get("/api/reports/summary", response_model=ReportData)
async def get_report_summary(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None
):
    """Get report summary."""
    # For now, return dashboard stats as report data
    stats = get_dashboard_stats()
    return ReportData(
        period=f"{start_date or 'all'} to {end_date or 'now'}",
        total_created=stats.total_requests,
        total_resolved=stats.resolved_requests,
        avg_resolution_time_hours=stats.avg_resolution_time_hours,
        sla_compliance_rate=stats.sla_compliance_rate,
        by_category=stats.requests_by_category,
        by_priority=stats.requests_by_priority,
        by_agent=[]
    )
