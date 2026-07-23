"""API routes for Service Request Tracker."""
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    Activity,
    AgentPerformance,
    Attachment,
    AttachmentCreate,
    AuthUser,
    BulkActionRequest,
    Category,
    CategoryCreate,
    CategoryUpdate,
    Comment,
    CommentCreate,
    CommentUpdate,
    DashboardCharts,
    DashboardKPIs,
    GeneralSettings,
    LoginRequest,
    LoginResponse,
    NotificationPreferences,
    ReportSummary,
    Request,
    RequestCreate,
    RequestListItem,
    RequestListResponse,
    RequestPriority,
    RequestStatus,
    RequestUpdate,
    RequestWithDetails,
    SLARule,
    SLARuleCreate,
    SLARuleUpdate,
    SLAStatus,
    SubCategory,
    SubCategoryCreate,
    User,
    UserCreate,
    UserRole,
    UserUpdate,
)
from src.services.core import (
    bulk_action,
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
    delete_request,
    delete_sla_rule,
    delete_user,
    get_agent_performance,
    get_category,
    get_comment,
    get_dashboard_charts,
    get_dashboard_kpis,
    get_general_settings,
    get_notification_preferences,
    get_recent_requests,
    get_report_summary,
    get_request,
    get_request_with_details,
    get_sla_rule,
    get_user,
    get_user_by_email,
    list_activities,
    list_attachments,
    list_categories,
    list_comments,
    list_requests,
    list_sla_rules,
    list_subcategories,
    list_users,
    update_category,
    update_comment,
    update_general_settings,
    update_notification_preferences,
    update_request,
    update_sla_rule,
    update_user,
)

router = APIRouter()

# Simulated current user for demo (in production, this would come from JWT)
CURRENT_USER_ID: Optional[str] = None


def _get_current_user_id() -> str:
    """Get current user ID. In production, extract from JWT."""
    global CURRENT_USER_ID
    if not CURRENT_USER_ID:
        # Get first admin user for demo
        users = list_users(role=UserRole.ADMIN)
        if users:
            CURRENT_USER_ID = users[0].id
        else:
            users = list_users()
            if users:
                CURRENT_USER_ID = users[0].id
    return CURRENT_USER_ID or ""


def _get_current_user() -> Optional[User]:
    user_id = _get_current_user_id()
    return get_user(user_id) if user_id else None


# Health check
@router.get("/api/health")
async def health_check():
    return {"status": "healthy", "service": "Service Request Tracker"}


# Auth endpoints
@router.post("/api/auth/login", response_model=LoginResponse)
async def login(data: LoginRequest):
    user = get_user_by_email(data.email)
    if not user or user["password_hash"] != data.password:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if not user["is_active"]:
        raise HTTPException(status_code=401, detail="Account is deactivated")

    global CURRENT_USER_ID
    CURRENT_USER_ID = user["id"]

    return LoginResponse(
        access_token="demo_token_" + user["id"],
        user=User(**{k: v for k, v in user.items() if k != "password_hash"}),
    )


@router.post("/api/auth/logout")
async def logout():
    global CURRENT_USER_ID
    CURRENT_USER_ID = None
    return {"message": "Logged out successfully"}


@router.get("/api/auth/me", response_model=User)
async def get_current_user_profile():
    user = _get_current_user()
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user


# Dashboard endpoints
@router.get("/api/dashboard/kpis", response_model=DashboardKPIs)
async def get_kpis():
    return get_dashboard_kpis()


@router.get("/api/dashboard/charts", response_model=DashboardCharts)
async def get_charts(days: int = Query(7, ge=1, le=90)):
    return get_dashboard_charts(days)


@router.get("/api/dashboard/recent", response_model=list[RequestListItem])
async def get_recent(limit: int = Query(10, ge=1, le=50)):
    return get_recent_requests(limit)


# Request endpoints
@router.get("/api/requests", response_model=RequestListResponse)
async def list_all_requests(
    status: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    category_id: Optional[str] = Query(None),
    assigned_to_id: Optional[str] = Query(None),
    requester_id: Optional[str] = Query(None),
    sla_status: Optional[SLAStatus] = Query(None),
    search: Optional[str] = Query(None),
    start_date: Optional[datetime] = Query(None),
    end_date: Optional[datetime] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=10, le=100),
    sort_by: str = Query("created_at"),
    sort_order: str = Query("desc"),
):
    # Parse comma-separated values
    status_list = [RequestStatus(s) for s in status.split(",")] if status else None
    priority_list = [RequestPriority(p) for p in priority.split(",")] if priority else None
    category_list = category_id.split(",") if category_id else None
    assigned_list = assigned_to_id.split(",") if assigned_to_id else None

    items, total = list_requests(
        status=status_list,
        priority=priority_list,
        category_id=category_list,
        assigned_to_id=assigned_list,
        requester_id=requester_id,
        sla_status=sla_status,
        search=search,
        start_date=start_date,
        end_date=end_date,
        page=page,
        page_size=page_size,
        sort_by=sort_by,
        sort_order=sort_order,
    )

    total_pages = (total + page_size - 1) // page_size

    return RequestListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get("/api/requests/my", response_model=RequestListResponse)
async def list_my_requests(
    status: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=10, le=100),
):
    user_id = _get_current_user_id()

    status_list = [RequestStatus(s) for s in status.split(",")] if status else None
    priority_list = [RequestPriority(p) for p in priority.split(",")] if priority else None

    items, total = list_requests(
        status=status_list,
        priority=priority_list,
        requester_id=user_id,
        search=search,
        page=page,
        page_size=page_size,
    )

    total_pages = (total + page_size - 1) // page_size

    return RequestListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.post("/api/requests", response_model=Request)
async def create_new_request(data: RequestCreate):
    user_id = _get_current_user_id()
    return create_request(data, user_id)


@router.get("/api/requests/{request_id}", response_model=RequestWithDetails)
async def get_request_detail(request_id: str):
    request = get_request_with_details(request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    return request


@router.put("/api/requests/{request_id}", response_model=Request)
async def update_request_detail(request_id: str, data: RequestUpdate):
    user_id = _get_current_user_id()
    request = update_request(request_id, data, user_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    return request


@router.delete("/api/requests/{request_id}")
async def delete_request_by_id(request_id: str, reason: Optional[str] = None):
    user_id = _get_current_user_id()
    if not delete_request(request_id, user_id, reason):
        raise HTTPException(status_code=404, detail="Request not found")
    return {"message": "Request deleted"}


@router.post("/api/requests/bulk")
async def bulk_operations(data: BulkActionRequest):
    user_id = _get_current_user_id()
    count = bulk_action(data, user_id)
    return {"message": f"Bulk action applied to {count} requests", "count": count}


# Comments endpoints
@router.get("/api/requests/{request_id}/comments", response_model=list[Comment])
async def list_request_comments(request_id: str):
    user = _get_current_user()
    include_internal = user and user.role in [UserRole.AGENT, UserRole.ADMIN]
    return list_comments(request_id, include_internal)


@router.post("/api/requests/{request_id}/comments", response_model=Comment)
async def add_comment(request_id: str, data: CommentCreate):
    user_id = _get_current_user_id()
    comment = create_comment(request_id, data, user_id)
    if not comment:
        raise HTTPException(status_code=404, detail="Request not found")
    return comment


@router.put("/api/comments/{comment_id}", response_model=Comment)
async def update_comment_by_id(comment_id: str, data: CommentUpdate):
    user_id = _get_current_user_id()
    comment = update_comment(comment_id, data, user_id)
    if not comment:
        raise HTTPException(status_code=404, detail="Comment not found or not authorized")
    return comment


@router.delete("/api/comments/{comment_id}")
async def delete_comment_by_id(comment_id: str):
    user_id = _get_current_user_id()
    if not delete_comment(comment_id, user_id):
        raise HTTPException(status_code=404, detail="Comment not found or not authorized")
    return {"message": "Comment deleted"}


# Attachments endpoints
@router.get("/api/requests/{request_id}/attachments", response_model=list[Attachment])
async def list_request_attachments(request_id: str):
    return list_attachments(request_id)


@router.post("/api/requests/{request_id}/attachments", response_model=Attachment)
async def add_attachment(request_id: str, data: AttachmentCreate):
    user_id = _get_current_user_id()
    data.request_id = request_id
    return create_attachment(data, user_id)


@router.delete("/api/attachments/{attachment_id}")
async def delete_attachment_by_id(attachment_id: str):
    user_id = _get_current_user_id()
    if not delete_attachment(attachment_id, user_id):
        raise HTTPException(status_code=404, detail="Attachment not found")
    return {"message": "Attachment deleted"}


# Activity endpoints
@router.get("/api/requests/{request_id}/activity", response_model=list[Activity])
async def get_request_activity(request_id: str):
    return list_activities(request_id)


# Categories endpoints
@router.get("/api/categories", response_model=list[Category])
async def list_all_categories(is_active: Optional[bool] = Query(None)):
    return list_categories(is_active)


@router.post("/api/categories", response_model=Category)
async def create_new_category(data: CategoryCreate):
    return create_category(data)


@router.get("/api/categories/{category_id}", response_model=Category)
async def get_category_by_id(category_id: str):
    category = get_category(category_id)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category


@router.put("/api/categories/{category_id}", response_model=Category)
async def update_category_by_id(category_id: str, data: CategoryUpdate):
    category = update_category(category_id, data)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category


@router.delete("/api/categories/{category_id}")
async def delete_category_by_id(category_id: str):
    if not delete_category(category_id):
        raise HTTPException(status_code=404, detail="Category not found")
    return {"message": "Category deleted"}


# Subcategories endpoints
@router.get("/api/subcategories", response_model=list[SubCategory])
async def list_all_subcategories(category_id: Optional[str] = Query(None)):
    return list_subcategories(category_id)


@router.post("/api/subcategories", response_model=SubCategory)
async def create_new_subcategory(data: SubCategoryCreate):
    return create_subcategory(data)


# SLA Rules endpoints
@router.get("/api/sla-rules", response_model=list[SLARule])
async def list_all_sla_rules(is_active: Optional[bool] = Query(None)):
    return list_sla_rules(is_active)


@router.post("/api/sla-rules", response_model=SLARule)
async def create_new_sla_rule(data: SLARuleCreate):
    return create_sla_rule(data)


@router.get("/api/sla-rules/{rule_id}", response_model=SLARule)
async def get_sla_rule_by_id(rule_id: str):
    rule = get_sla_rule(rule_id)
    if not rule:
        raise HTTPException(status_code=404, detail="SLA rule not found")
    return rule


@router.put("/api/sla-rules/{rule_id}", response_model=SLARule)
async def update_sla_rule_by_id(rule_id: str, data: SLARuleUpdate):
    rule = update_sla_rule(rule_id, data)
    if not rule:
        raise HTTPException(status_code=404, detail="SLA rule not found")
    return rule


@router.delete("/api/sla-rules/{rule_id}")
async def delete_sla_rule_by_id(rule_id: str):
    if not delete_sla_rule(rule_id):
        raise HTTPException(status_code=404, detail="SLA rule not found")
    return {"message": "SLA rule deleted"}


# Users endpoints
@router.get("/api/users", response_model=list[User])
async def list_all_users(
    role: Optional[UserRole] = Query(None),
    is_active: Optional[bool] = Query(None),
    search: Optional[str] = Query(None),
):
    return list_users(role, is_active, search)


@router.post("/api/users", response_model=User)
async def create_new_user(data: UserCreate):
    # Check if email exists
    existing = get_user_by_email(data.email)
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    return create_user(data)


@router.get("/api/users/{user_id}", response_model=User)
async def get_user_by_id(user_id: str):
    user = get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.put("/api/users/{user_id}", response_model=User)
async def update_user_by_id(user_id: str, data: UserUpdate):
    user = update_user(user_id, data)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.delete("/api/users/{user_id}")
async def delete_user_by_id(user_id: str):
    if not delete_user(user_id):
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "User deactivated"}


# Reports endpoints
@router.get("/api/reports/summary", response_model=ReportSummary)
async def get_reports_summary(
    start_date: datetime = Query(...),
    end_date: datetime = Query(...),
):
    return get_report_summary(start_date, end_date)


@router.get("/api/reports/agents", response_model=list[AgentPerformance])
async def get_agents_performance(
    start_date: datetime = Query(...),
    end_date: datetime = Query(...),
):
    return get_agent_performance(start_date, end_date)


@router.get("/api/reports/volume", response_model=DashboardCharts)
async def get_volume_report(days: int = Query(30, ge=1, le=365)):
    return get_dashboard_charts(days)


@router.get("/api/reports/categories", response_model=list[dict])
async def get_category_report():
    categories = list_categories(is_active=True)
    result = []
    for cat in categories:
        count = 0
        for req in list_requests(category_id=[cat.id], page=1, page_size=1000)[0]:
            count += 1
        result.append({"category": cat, "count": count})
    return result


# Settings endpoints
@router.get("/api/settings/general", response_model=GeneralSettings)
async def get_settings():
    return get_general_settings()


@router.put("/api/settings/general", response_model=GeneralSettings)
async def update_settings(data: GeneralSettings):
    return update_general_settings(data)


@router.get("/api/notifications/preferences", response_model=NotificationPreferences)
async def get_prefs():
    user_id = _get_current_user_id()
    return get_notification_preferences(user_id)


@router.put("/api/notifications/preferences", response_model=NotificationPreferences)
async def update_prefs(data: NotificationPreferences):
    user_id = _get_current_user_id()
    return update_notification_preferences(user_id, data)
