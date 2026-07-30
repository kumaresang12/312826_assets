"""API routes for the Service Request Tracker."""

from datetime import datetime
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    LoginRequest, LoginResponse,
    User, UserCreate, UserRole,
    Category, CategoryCreate, CategoryUpdate,
    ServiceRequest, ServiceRequestCreate, ServiceRequestUpdate, ServiceRequestListResponse, RequestStatus, RequestPriority,
    BulkUpdateRequest,
    Comment, CommentCreate,
    ActivityLog,
    DashboardStats,
    ReportsData,
    Settings, GeneralSettings, SLARule, SLARuleUpdate, NotificationSetting,
)
from src.services.core import (
    get_users, get_user_by_id, get_user_by_email, create_user, update_user,
    get_categories, get_category_by_id, create_category, update_category, delete_category,
    get_requests, get_request_by_id, create_request, update_request, bulk_update_requests,
    get_comments_for_request, create_comment,
    get_activity_logs_for_request,
    get_dashboard_stats,
    get_reports_data,
    get_settings, update_general_settings, update_sla_rule, update_notification,
)

router = APIRouter()


# --- Health Check ---
@router.get("/api/health")
async def health_check():
    return {"status": "healthy", "service": "service-request-tracker"}


# --- Authentication ---
@router.post("/api/auth/login", response_model=LoginResponse)
async def login(data: LoginRequest):
    """Authenticate user and return token."""
    # For prototype, accept any valid-format credentials
    user = get_user_by_email(data.email)
    if not user:
        # Create user on the fly for demo
        user = create_user(UserCreate(
            email=data.email,
            name=data.email.split("@")[0].replace(".", " ").title(),
            role=data.role,
            avatar="",
            is_active=True
        ))
    
    return LoginResponse(
        user=user,
        token="mock-jwt-token-" + user.id
    )


# --- Users ---
@router.get("/api/users", response_model=list[User])
async def list_users(role: Optional[UserRole] = None):
    """List all users, optionally filtered by role."""
    users = get_users()
    if role:
        users = [u for u in users if u.role == role]
    return users


@router.get("/api/users/{user_id}", response_model=User)
async def get_user(user_id: str):
    """Get a specific user by ID."""
    user = get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.patch("/api/users/{user_id}", response_model=User)
async def patch_user(user_id: str, updates: dict):
    """Update a user."""
    user = update_user(user_id, updates)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


# --- Categories ---
@router.get("/api/categories", response_model=list[Category])
async def list_categories():
    """List all categories with subcategories."""
    return get_categories()


@router.post("/api/categories", response_model=Category)
async def add_category(data: CategoryCreate):
    """Create a new category."""
    return create_category(data.name, data.description, data.sub_categories)


@router.get("/api/categories/{cat_id}", response_model=Category)
async def get_single_category(cat_id: str):
    """Get a specific category."""
    cat = get_category_by_id(cat_id)
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    return cat


@router.patch("/api/categories/{cat_id}", response_model=Category)
async def patch_category(cat_id: str, updates: CategoryUpdate):
    """Update a category."""
    cat = update_category(cat_id, updates.model_dump(exclude_unset=True))
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    return cat


@router.delete("/api/categories/{cat_id}")
async def remove_category(cat_id: str):
    """Delete a category."""
    if not delete_category(cat_id):
        raise HTTPException(status_code=404, detail="Category not found")
    return {"message": "Category deleted"}


# --- Service Requests ---
@router.get("/api/requests", response_model=ServiceRequestListResponse)
async def list_requests(
    status: Optional[str] = Query(None, description="Comma-separated status values"),
    priority: Optional[str] = Query(None, description="Comma-separated priority values"),
    category: Optional[str] = None,
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    per_page: int = Query(10, ge=1, le=100),
    sort_by: str = "created_at",
    sort_order: str = "desc"
):
    """List service requests with filtering and pagination."""
    status_list = None
    if status:
        status_list = [RequestStatus(s.strip()) for s in status.split(",")]
    
    priority_list = None
    if priority:
        priority_list = [RequestPriority(p.strip()) for p in priority.split(",")]
    
    items, total = get_requests(
        status=status_list,
        priority=priority_list,
        category=category,
        search=search,
        page=page,
        per_page=per_page,
        sort_by=sort_by,
        sort_order=sort_order
    )
    
    return ServiceRequestListResponse(
        items=items,
        total=total,
        page=page,
        per_page=per_page
    )


@router.post("/api/requests", response_model=ServiceRequest)
async def add_request(data: ServiceRequestCreate, submitter_id: Optional[str] = None):
    """Create a new service request."""
    # For demo, use first employee if no submitter provided
    if submitter_id:
        submitter = get_user_by_id(submitter_id)
    else:
        users = get_users()
        submitter = next((u for u in users if u.role == UserRole.EMPLOYEE), users[0])
    
    if not submitter:
        raise HTTPException(status_code=400, detail="Submitter not found")
    
    return create_request(data, submitter)


@router.get("/api/requests/{req_id}", response_model=ServiceRequest)
async def get_single_request(req_id: str):
    """Get a specific service request."""
    request = get_request_by_id(req_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    return request


@router.patch("/api/requests/{req_id}", response_model=ServiceRequest)
async def patch_request(req_id: str, updates: ServiceRequestUpdate, actor_id: Optional[str] = None):
    """Update a service request."""
    # For demo, use first agent as actor
    if actor_id:
        actor = get_user_by_id(actor_id)
    else:
        users = get_users()
        actor = next((u for u in users if u.role == UserRole.AGENT), users[0])
    
    request = update_request(req_id, updates, actor)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    return request


@router.post("/api/requests/bulk-update")
async def bulk_update(data: BulkUpdateRequest, actor_id: Optional[str] = None):
    """Bulk update multiple service requests."""
    if actor_id:
        actor = get_user_by_id(actor_id)
    else:
        users = get_users()
        actor = next((u for u in users if u.role == UserRole.AGENT), users[0])
    
    updated = bulk_update_requests(data.req_ids, data.updates, actor)
    return {"updated": len(updated), "items": updated}


# --- Comments ---
@router.get("/api/requests/{req_id}/comments", response_model=list[Comment])
async def list_comments(req_id: str, include_internal: bool = True):
    """List comments for a request."""
    request = get_request_by_id(req_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    return get_comments_for_request(req_id, include_internal)


@router.post("/api/requests/{req_id}/comments", response_model=Comment)
async def add_comment(req_id: str, data: CommentCreate, author_id: Optional[str] = None):
    """Add a comment to a request."""
    request = get_request_by_id(req_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    
    if author_id:
        author = get_user_by_id(author_id)
    else:
        users = get_users()
        author = next((u for u in users if u.role == UserRole.AGENT), users[0])
    
    if not author:
        raise HTTPException(status_code=400, detail="Author not found")
    
    return create_comment(req_id, data, author)


# --- Activity Logs ---
@router.get("/api/requests/{req_id}/activity", response_model=list[ActivityLog])
async def list_activity(req_id: str):
    """Get activity log for a request."""
    request = get_request_by_id(req_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    return get_activity_logs_for_request(req_id)


# --- Dashboard ---
@router.get("/api/dashboard/stats", response_model=DashboardStats)
async def dashboard_stats():
    """Get dashboard statistics."""
    return get_dashboard_stats()


# --- Reports ---
@router.get("/api/reports", response_model=ReportsData)
async def reports(
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None
):
    """Get reports data."""
    return get_reports_data(start_date, end_date)


# --- Settings ---
@router.get("/api/settings", response_model=Settings)
async def get_all_settings():
    """Get all settings."""
    return get_settings()


@router.patch("/api/settings/general", response_model=GeneralSettings)
async def patch_general_settings(updates: dict):
    """Update general settings."""
    return update_general_settings(updates)


@router.patch("/api/settings/sla/{rule_id}", response_model=SLARule)
async def patch_sla_rule(rule_id: str, updates: SLARuleUpdate):
    """Update an SLA rule."""
    rule = update_sla_rule(rule_id, updates.model_dump(exclude_unset=True))
    if not rule:
        raise HTTPException(status_code=404, detail="SLA rule not found")
    return rule


@router.patch("/api/settings/notifications/{notif_id}", response_model=NotificationSetting)
async def patch_notification(notif_id: str, updates: dict):
    """Update a notification setting."""
    notif = update_notification(notif_id, updates)
    if not notif:
        raise HTTPException(status_code=404, detail="Notification setting not found")
    return notif
