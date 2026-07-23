"""API routes for Service Request Tracker."""

from datetime import datetime, timedelta
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    BulkActionResult,
    BulkAssign,
    BulkPriorityChange,
    BulkStatusChange,
    Category,
    CategoryCreate,
    Comment,
    CommentCreate,
    CommentType,
    GeneralSettings,
    Notification,
    NotificationPreferences,
    ReportData,
    RequestPriority,
    RequestStatus,
    ServiceRequest,
    ServiceRequestCreate,
    ServiceRequestDetail,
    ServiceRequestUpdate,
    SLARule,
    SLARuleCreate,
    SubCategoryCreate,
    User,
    UserInvite,
    UserLogin,
    UserLoginResponse,
    UserRole,
)
from src.services import core

router = APIRouter()


# ==================== Health Check ====================


@router.get("/api/health")
async def health_check() -> dict:
    """Health check endpoint."""
    return {"status": "healthy", "service": "Service Request Tracker", "version": "1.0.0"}


# ==================== Authentication ====================


@router.post("/api/auth/login", response_model=UserLoginResponse)
async def login(credentials: UserLogin) -> UserLoginResponse:
    """Authenticate user and return token."""
    user = core.get_user_by_email(credentials.email)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if user.role != credentials.role:
        raise HTTPException(status_code=401, detail="Invalid role for this user")
    if not user.is_active:
        raise HTTPException(status_code=401, detail="Account is deactivated")
    
    # Update last active
    core.update_user(user.id)
    
    # In production, generate proper JWT token
    token = f"token_{user.id}_{datetime.now().timestamp()}"
    
    return UserLoginResponse(user=user, token=token)


@router.post("/api/auth/logout")
async def logout() -> dict:
    """Log out user."""
    return {"message": "Logged out successfully"}


# ==================== Users ====================


@router.get("/api/users", response_model=list[User])
async def get_users(
    role: Optional[UserRole] = None,
    is_active: Optional[bool] = None,
) -> list[User]:
    """Get all users with optional filtering."""
    return core.get_users(role=role, is_active=is_active)


@router.get("/api/users/{user_id}", response_model=User)
async def get_user(user_id: str) -> User:
    """Get user by ID."""
    user = core.get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.get("/api/agents", response_model=list[User])
async def get_agents() -> list[User]:
    """Get all active agents and admins."""
    return core.get_agents()


@router.post("/api/users/invite", response_model=User)
async def invite_user(data: UserInvite) -> User:
    """Invite a new user."""
    existing = core.get_user_by_email(data.email)
    if existing:
        raise HTTPException(status_code=400, detail="User with this email already exists")
    
    # Create user with placeholder name (would be updated via SSO)
    name = data.email.split("@")[0].replace(".", " ").title()
    user = core.create_user(data.email, name, data.role)
    return user


@router.patch("/api/users/{user_id}", response_model=User)
async def update_user(
    user_id: str,
    role: Optional[UserRole] = None,
    is_active: Optional[bool] = None,
) -> User:
    """Update user role or status."""
    user = core.update_user(user_id, role=role, is_active=is_active)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


# ==================== Categories ====================


@router.get("/api/categories", response_model=list[Category])
async def get_categories(include_inactive: bool = False) -> list[Category]:
    """Get all categories with subcategories."""
    return core.get_categories(include_inactive=include_inactive)


@router.get("/api/categories/{category_id}", response_model=Category)
async def get_category(category_id: str) -> Category:
    """Get category by ID."""
    category = core.get_category(category_id)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category


@router.post("/api/categories", response_model=Category)
async def create_category(data: CategoryCreate) -> Category:
    """Create a new category."""
    return core.create_category(data.name, data.description, data.icon)


@router.patch("/api/categories/{category_id}", response_model=Category)
async def update_category(
    category_id: str,
    name: Optional[str] = None,
    is_active: Optional[bool] = None,
) -> Category:
    """Update a category."""
    category = core.update_category(category_id, name=name, is_active=is_active)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category


@router.post("/api/subcategories", response_model=dict)
async def create_subcategory(data: SubCategoryCreate) -> dict:
    """Create a new subcategory."""
    sub = core.create_sub_category(data.category_id, data.name, data.description)
    if not sub:
        raise HTTPException(status_code=404, detail="Category not found")
    return {"id": sub.id, "name": sub.name, "category_id": sub.category_id}


# ==================== SLA Rules ====================


@router.get("/api/sla-rules", response_model=list[SLARule])
async def get_sla_rules() -> list[SLARule]:
    """Get all SLA rules."""
    return core.get_sla_rules()


@router.get("/api/sla-rules/{rule_id}", response_model=SLARule)
async def get_sla_rule(rule_id: str) -> SLARule:
    """Get SLA rule by ID."""
    rule = core.get_sla_rule(rule_id)
    if not rule:
        raise HTTPException(status_code=404, detail="SLA rule not found")
    return rule


@router.post("/api/sla-rules", response_model=SLARule)
async def create_sla_rule(data: SLARuleCreate) -> SLARule:
    """Create a new SLA rule."""
    return core.create_sla_rule(
        name=data.name,
        priority=data.priority,
        response_time_hours=data.response_time_hours,
        resolution_time_hours=data.resolution_time_hours,
        category_id=data.category_id,
        business_hours_only=data.business_hours_only,
    )


# ==================== Service Requests ====================


@router.get("/api/requests", response_model=dict)
async def get_requests(
    requester_id: Optional[str] = None,
    assignee_id: Optional[str] = None,
    status: Optional[str] = Query(None, description="Comma-separated status values"),
    priority: Optional[str] = Query(None, description="Comma-separated priority values"),
    category_id: Optional[str] = None,
    search: Optional[str] = None,
    date_from: Optional[datetime] = None,
    date_to: Optional[datetime] = None,
    page: int = 1,
    page_size: int = 25,
    sort_by: str = "created_at",
    sort_order: str = "desc",
) -> dict:
    """Get paginated list of service requests."""
    # Parse comma-separated filters
    status_list = None
    if status:
        status_list = [RequestStatus(s.strip()) for s in status.split(",")]
    
    priority_list = None
    if priority:
        priority_list = [RequestPriority(p.strip()) for p in priority.split(",")]
    
    requests, total = core.get_requests(
        requester_id=requester_id,
        assignee_id=assignee_id,
        status=status_list,
        priority=priority_list,
        category_id=category_id,
        search=search,
        date_from=date_from,
        date_to=date_to,
        page=page,
        page_size=page_size,
        sort_by=sort_by,
        sort_order=sort_order,
    )
    
    total_pages = (total + page_size - 1) // page_size
    
    return {
        "items": requests,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


@router.get("/api/requests/{request_id}", response_model=ServiceRequestDetail)
async def get_request_detail(request_id: str) -> ServiceRequestDetail:
    """Get detailed service request with comments and activity log."""
    detail = core.get_request_detail(request_id)
    if not detail:
        raise HTTPException(status_code=404, detail="Request not found")
    return detail


@router.post("/api/requests", response_model=ServiceRequest, status_code=201)
async def create_request(
    data: ServiceRequestCreate,
    requester_id: str = Query(..., description="ID of the user creating the request"),
) -> ServiceRequest:
    """Create a new service request."""
    requester = core.get_user(requester_id)
    if not requester:
        raise HTTPException(status_code=400, detail="Requester not found")
    
    # Validate category and subcategory
    category = core.get_category(data.category_id)
    if not category:
        raise HTTPException(status_code=400, detail="Category not found")
    
    sub = core.get_sub_category(data.sub_category_id)
    if not sub or sub.category_id != data.category_id:
        raise HTTPException(status_code=400, detail="Invalid subcategory")
    
    return core.create_request(data, requester)


@router.patch("/api/requests/{request_id}", response_model=ServiceRequest)
async def update_request(
    request_id: str,
    data: ServiceRequestUpdate,
    updated_by_id: str = Query(..., description="ID of the user making the update"),
) -> ServiceRequest:
    """Update a service request."""
    updated_by = core.get_user(updated_by_id)
    if not updated_by:
        raise HTTPException(status_code=400, detail="User not found")
    
    request = core.update_request(request_id, data, updated_by)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    return request


# ==================== Bulk Actions ====================


@router.post("/api/requests/bulk/status", response_model=BulkActionResult)
async def bulk_change_status(
    data: BulkStatusChange,
    updated_by_id: str = Query(..., description="ID of the user making the update"),
) -> BulkActionResult:
    """Change status of multiple requests."""
    updated_by = core.get_user(updated_by_id)
    if not updated_by:
        raise HTTPException(status_code=400, detail="User not found")
    
    if len(data.request_ids) > 50:
        raise HTTPException(status_code=400, detail="Maximum 50 requests per bulk action")
    
    return core.bulk_update_status(data.request_ids, data.new_status, updated_by)


@router.post("/api/requests/bulk/assign", response_model=BulkActionResult)
async def bulk_assign(
    data: BulkAssign,
    updated_by_id: str = Query(..., description="ID of the user making the update"),
) -> BulkActionResult:
    """Assign multiple requests to an agent."""
    updated_by = core.get_user(updated_by_id)
    if not updated_by:
        raise HTTPException(status_code=400, detail="User not found")
    
    if len(data.request_ids) > 50:
        raise HTTPException(status_code=400, detail="Maximum 50 requests per bulk action")
    
    return core.bulk_assign(data.request_ids, data.assignee_id, updated_by)


@router.post("/api/requests/bulk/priority", response_model=BulkActionResult)
async def bulk_change_priority(
    data: BulkPriorityChange,
    updated_by_id: str = Query(..., description="ID of the user making the update"),
) -> BulkActionResult:
    """Change priority of multiple requests."""
    updated_by = core.get_user(updated_by_id)
    if not updated_by:
        raise HTTPException(status_code=400, detail="User not found")
    
    if len(data.request_ids) > 50:
        raise HTTPException(status_code=400, detail="Maximum 50 requests per bulk action")
    
    return core.bulk_update_priority(data.request_ids, data.new_priority, updated_by)


# ==================== Comments ====================


@router.get("/api/requests/{request_id}/comments", response_model=list[Comment])
async def get_comments(
    request_id: str,
    include_internal: bool = False,
) -> list[Comment]:
    """Get comments for a request."""
    req = core.get_request(request_id)
    if not req:
        raise HTTPException(status_code=404, detail="Request not found")
    return core.get_comments(request_id, include_internal=include_internal)


@router.post("/api/requests/{request_id}/comments", response_model=Comment, status_code=201)
async def create_comment(
    request_id: str,
    data: CommentCreate,
    author_id: str = Query(..., description="ID of the comment author"),
) -> Comment:
    """Add a comment to a request."""
    author = core.get_user(author_id)
    if not author:
        raise HTTPException(status_code=400, detail="Author not found")
    
    # Employees can only add public comments
    if author.role == UserRole.EMPLOYEE and data.comment_type == CommentType.INTERNAL:
        raise HTTPException(status_code=403, detail="Employees cannot add internal notes")
    
    comment = core.create_comment(request_id, data.content, author, data.comment_type)
    if not comment:
        raise HTTPException(status_code=404, detail="Request not found")
    return comment


# ==================== Notifications ====================


@router.get("/api/notifications", response_model=list[Notification])
async def get_notifications(
    user_id: str = Query(..., description="User ID"),
    unread_only: bool = False,
) -> list[Notification]:
    """Get notifications for a user."""
    return core.get_notifications(user_id, unread_only=unread_only)


@router.patch("/api/notifications/{notification_id}/read", response_model=Notification)
async def mark_notification_read(notification_id: str) -> Notification:
    """Mark a notification as read."""
    notif = core.mark_notification_read(notification_id)
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")
    return notif


@router.post("/api/notifications/mark-all-read")
async def mark_all_read(user_id: str = Query(..., description="User ID")) -> dict:
    """Mark all notifications as read for a user."""
    count = core.mark_all_notifications_read(user_id)
    return {"marked_read": count}


# ==================== Reports ====================


@router.get("/api/reports", response_model=ReportData)
async def get_reports(
    date_from: Optional[datetime] = None,
    date_to: Optional[datetime] = None,
    agent_id: Optional[str] = None,
) -> ReportData:
    """Get report data for the specified date range."""
    if not date_from:
        date_from = datetime.now() - timedelta(days=30)
    if not date_to:
        date_to = datetime.now()
    
    return core.get_report_data(date_from, date_to, agent_id=agent_id)


# ==================== Settings ====================


@router.get("/api/settings/general", response_model=GeneralSettings)
async def get_general_settings() -> GeneralSettings:
    """Get general system settings."""
    return core.get_general_settings()


@router.put("/api/settings/general", response_model=GeneralSettings)
async def update_general_settings(settings: GeneralSettings) -> GeneralSettings:
    """Update general system settings."""
    return core.update_general_settings(settings)


@router.get("/api/settings/notifications/{user_id}", response_model=NotificationPreferences)
async def get_notification_preferences(user_id: str) -> NotificationPreferences:
    """Get notification preferences for a user."""
    return core.get_notification_preferences(user_id)


@router.put("/api/settings/notifications/{user_id}", response_model=NotificationPreferences)
async def update_notification_preferences(
    user_id: str,
    prefs: NotificationPreferences,
) -> NotificationPreferences:
    """Update notification preferences for a user."""
    return core.update_notification_preferences(user_id, prefs)
