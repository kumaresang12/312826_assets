"""API routes for the Service Request Tracker."""

from datetime import datetime
from typing import Optional

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from src.schemas import (
    BulkActionResult,
    BulkAssignUpdate,
    BulkPriorityUpdate,
    BulkStatusUpdate,
    Category,
    CategoryCreate,
    CategoryUpdate,
    Comment,
    CommentCreate,
    CommentType,
    KPISummary,
    LoginRequest,
    LoginResponse,
    NotificationSettings,
    OrganizationSettings,
    Priority,
    RequestStatus,
    ServiceRequest,
    ServiceRequestCreate,
    ServiceRequestDetail,
    ServiceRequestUpdate,
    SLARule,
    SLARuleUpdate,
    SubCategory,
    SubCategoryCreate,
    User,
    UserCreate,
    UserInvite,
    UserRole,
    UserStatus,
    UserUpdate,
)
from src.services import core

router = APIRouter()


# =====================
# Health Check
# =====================

@router.get("/api/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat()}


# =====================
# Authentication
# =====================

@router.post("/api/auth/login", response_model=LoginResponse)
async def login(request: LoginRequest):
    user = core.authenticate_user(request.email, request.password, request.role)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials or incorrect role")
    
    # Generate a simple token (in production, use proper JWT)
    token = f"token_{user.id}_{user.role.value}"
    
    return LoginResponse(
        access_token=token,
        user=user,
    )


@router.post("/api/auth/logout")
async def logout():
    return {"message": "Logged out successfully"}


# =====================
# Users
# =====================

@router.get("/api/users", response_model=list[User])
async def get_users(
    role: Optional[UserRole] = None,
    status: Optional[UserStatus] = None,
    search: Optional[str] = None,
):
    return core.get_all_users(role=role, status=status, search=search)


@router.get("/api/users/{user_id}", response_model=User)
async def get_user(user_id: str):
    user = core.get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.post("/api/users", response_model=User, status_code=201)
async def create_user(data: UserCreate):
    existing = core.get_user_by_email(data.email)
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    return core.create_user(
        email=data.email,
        name=data.name,
        password=data.password,
        role=data.role,
        status=data.status,
        department=data.department,
    )


@router.patch("/api/users/{user_id}", response_model=User)
async def update_user(user_id: str, data: UserUpdate):
    user = core.update_user(user_id, **data.model_dump(exclude_unset=True))
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.delete("/api/users/{user_id}")
async def delete_user(user_id: str):
    if not core.delete_user(user_id):
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "User deleted"}


@router.post("/api/users/invite", response_model=User, status_code=201)
async def invite_user(data: UserInvite):
    existing = core.get_user_by_email(data.email)
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    # Create user with pending status
    return core.create_user(
        email=data.email,
        name=data.email.split("@")[0],  # Default name from email
        password="pending123",  # Temporary password
        role=data.role,
        status=UserStatus.PENDING,
    )


@router.get("/api/agents", response_model=list[User])
async def get_agents():
    return core.get_agents()


# =====================
# Categories
# =====================

@router.get("/api/categories", response_model=list[Category])
async def get_categories(include_inactive: bool = False):
    return core.get_all_categories(include_inactive=include_inactive)


@router.get("/api/categories/{category_id}", response_model=Category)
async def get_category(category_id: str):
    category = core.get_category(category_id)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category


@router.post("/api/categories", response_model=Category, status_code=201)
async def create_category(data: CategoryCreate):
    return core.create_category(
        name=data.name,
        description=data.description,
        icon=data.icon,
    )


@router.patch("/api/categories/{category_id}", response_model=Category)
async def update_category(category_id: str, data: CategoryUpdate):
    category = core.update_category(category_id, **data.model_dump(exclude_unset=True))
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category


@router.delete("/api/categories/{category_id}")
async def delete_category(category_id: str):
    if not core.delete_category(category_id):
        raise HTTPException(status_code=400, detail="Cannot delete category with associated requests")
    return {"message": "Category deleted"}


@router.post("/api/categories/{category_id}/sub-categories", response_model=SubCategory, status_code=201)
async def create_sub_category(category_id: str, data: SubCategoryCreate):
    sub = core.create_sub_category(category_id, data.name, data.description)
    if not sub:
        raise HTTPException(status_code=404, detail="Category not found")
    return sub


@router.patch("/api/sub-categories/{sub_id}", response_model=SubCategory)
async def update_sub_category(sub_id: str, data: SubCategoryCreate):
    sub = core.update_sub_category(sub_id, **data.model_dump(exclude_unset=True))
    if not sub:
        raise HTTPException(status_code=404, detail="Sub-category not found")
    return sub


@router.delete("/api/sub-categories/{sub_id}")
async def delete_sub_category(sub_id: str):
    if not core.delete_sub_category(sub_id):
        raise HTTPException(status_code=404, detail="Sub-category not found")
    return {"message": "Sub-category deleted"}


# =====================
# SLA Rules
# =====================

@router.get("/api/sla-rules", response_model=list[SLARule])
async def get_sla_rules():
    return core.get_sla_rules()


@router.patch("/api/sla-rules/{rule_id}", response_model=SLARule)
async def update_sla_rule(rule_id: str, data: SLARuleUpdate):
    rule = core.update_sla_rule(rule_id, **data.model_dump(exclude_unset=True))
    if not rule:
        raise HTTPException(status_code=404, detail="SLA rule not found")
    return rule


# =====================
# Service Requests
# =====================

class PaginatedRequests(BaseModel):
    items: list[ServiceRequest]
    total: int
    page: int
    page_size: int
    total_pages: int


@router.get("/api/requests", response_model=PaginatedRequests)
async def get_requests(
    user_id: Optional[str] = Query(None, description="Current user ID for filtering"),
    user_role: Optional[UserRole] = Query(None, description="Current user role"),
    status: Optional[str] = Query(None, description="Comma-separated status values"),
    priority: Optional[str] = Query(None, description="Comma-separated priority values"),
    category_id: Optional[str] = None,
    assignee_id: Optional[str] = None,
    search: Optional[str] = None,
    created_from: Optional[datetime] = None,
    created_to: Optional[datetime] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
    sort_by: str = "created_at",
    sort_desc: bool = True,
):
    status_list = [RequestStatus(s.strip()) for s in status.split(",")] if status else None
    priority_list = [Priority(p.strip()) for p in priority.split(",")] if priority else None
    
    items, total = core.get_all_requests(
        user_id=user_id,
        user_role=user_role,
        status=status_list,
        priority=priority_list,
        category_id=category_id,
        assignee_id=assignee_id,
        search=search,
        created_from=created_from,
        created_to=created_to,
        page=page,
        page_size=page_size,
        sort_by=sort_by,
        sort_desc=sort_desc,
    )
    
    total_pages = (total + page_size - 1) // page_size
    
    return PaginatedRequests(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get("/api/requests/{request_id}", response_model=ServiceRequestDetail)
async def get_request(request_id: str, include_internal: bool = False):
    request = core.get_request_detail(request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    
    # Filter internal comments if needed
    if not include_internal:
        request.comments = [c for c in request.comments if c.comment_type == CommentType.PUBLIC]
    
    return request


@router.post("/api/requests", response_model=ServiceRequest, status_code=201)
async def create_request(data: ServiceRequestCreate, user_id: str = Query(..., description="Current user ID")):
    return core.create_request(
        title=data.title,
        category_id=data.category_id,
        sub_category_id=data.sub_category_id,
        priority=data.priority,
        description=data.description,
        created_by=user_id,
        due_date=data.due_date,
        preferred_assignee_id=data.preferred_assignee_id,
    )


@router.patch("/api/requests/{request_id}", response_model=ServiceRequest)
async def update_request(
    request_id: str,
    data: ServiceRequestUpdate,
    user_id: str = Query(..., description="Current user ID"),
):
    request = core.update_request(request_id, user_id, **data.model_dump(exclude_unset=True))
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    return request


# =====================
# Bulk Actions
# =====================

@router.post("/api/requests/bulk/status", response_model=BulkActionResult)
async def bulk_update_status(
    data: BulkStatusUpdate,
    user_id: str = Query(..., description="Current user ID"),
):
    return core.bulk_update_status(data.request_ids, data.status, user_id)


@router.post("/api/requests/bulk/assign", response_model=BulkActionResult)
async def bulk_assign(
    data: BulkAssignUpdate,
    user_id: str = Query(..., description="Current user ID"),
):
    return core.bulk_assign(data.request_ids, data.assignee_id, user_id)


@router.post("/api/requests/bulk/priority", response_model=BulkActionResult)
async def bulk_update_priority(
    data: BulkPriorityUpdate,
    user_id: str = Query(..., description="Current user ID"),
):
    return core.bulk_update_priority(data.request_ids, data.priority, user_id)


# =====================
# Comments
# =====================

@router.get("/api/requests/{request_id}/comments", response_model=list[Comment])
async def get_comments(request_id: str, include_internal: bool = False):
    return core.get_comments(request_id, include_internal=include_internal)


@router.post("/api/requests/{request_id}/comments", response_model=Comment, status_code=201)
async def create_comment(
    request_id: str,
    data: CommentCreate,
    user_id: str = Query(..., description="Current user ID"),
):
    comment = core.create_comment(
        request_id=request_id,
        author_id=user_id,
        content=data.content,
        comment_type=data.comment_type,
    )
    if not comment:
        raise HTTPException(status_code=404, detail="Request not found")
    return comment


# =====================
# Dashboard & Reports
# =====================

@router.get("/api/dashboard/metrics", response_model=KPISummary)
async def get_dashboard_metrics(
    user_id: Optional[str] = None,
    user_role: Optional[UserRole] = None,
):
    return core.get_dashboard_metrics(user_id=user_id, user_role=user_role)


@router.get("/api/dashboard/status-distribution")
async def get_status_distribution(
    user_id: Optional[str] = None,
    user_role: Optional[UserRole] = None,
):
    return core.get_status_distribution(user_id=user_id, user_role=user_role)


@router.get("/api/dashboard/recent-requests", response_model=list[ServiceRequest])
async def get_recent_requests(
    user_id: Optional[str] = None,
    user_role: Optional[UserRole] = None,
    limit: int = Query(10, ge=1, le=50),
):
    return core.get_recent_requests(user_id=user_id, user_role=user_role, limit=limit)


@router.get("/api/reports")
async def get_report_data(
    start_date: datetime = Query(...),
    end_date: datetime = Query(...),
):
    return core.get_report_data(start_date, end_date)


# =====================
# Settings
# =====================

@router.get("/api/settings/organization", response_model=OrganizationSettings)
async def get_organization_settings():
    return core.get_organization_settings()


@router.patch("/api/settings/organization", response_model=OrganizationSettings)
async def update_organization_settings(data: OrganizationSettings):
    return core.update_organization_settings(**data.model_dump(exclude_unset=True))


@router.get("/api/settings/notifications/{user_id}", response_model=NotificationSettings)
async def get_notification_settings(user_id: str):
    return core.get_notification_settings(user_id)


@router.put("/api/settings/notifications/{user_id}", response_model=NotificationSettings)
async def update_notification_settings(user_id: str, data: NotificationSettings):
    return core.update_notification_settings(user_id, data)
