"""API routes for the Service Request Tracker."""

import uuid
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    User, UserCreate, UserUpdate, UserRole, UserStatus,
    LoginRequest, LoginResponse,
    Request, RequestCreate, RequestUpdate, RequestStatus, RequestPriority, RequestWithDetails,
    Category, CategoryCreate, CategoryUpdate, CategoryStatus,
    Subcategory, SubcategoryCreate, SubcategoryUpdate,
    SLAPolicy, SLAPolicyCreate, SLAPolicyUpdate,
    Comment, CommentCreate, CommentWithUser,
    Feedback, FeedbackCreate,
    StatusChangeRequest, AssignRequest,
    SystemSettings, SystemSettingsUpdate,
    DashboardMetrics, AgentDashboardMetrics, EmployeeDashboardMetrics,
    VolumeReportItem, SLAReportItem, AgentPerformanceItem,
    PaginatedResponse,
)
from src.services import core


router = APIRouter()


# ============== Health Check ==============

@router.get("/api/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "timestamp": datetime.now().isoformat()}


# ============== Authentication ==============

@router.post("/api/auth/login", response_model=LoginResponse)
async def login(request: LoginRequest):
    """Authenticate user and return token."""
    user = core.verify_user_credentials(request.email, request.password)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    # Generate simple token (in production use JWT)
    token = str(uuid.uuid4())
    core._store["sessions"][token] = user.id
    
    return LoginResponse(user=user, token=token)


@router.post("/api/auth/logout")
async def logout(token: str = Query(...)):
    """Logout and invalidate session."""
    if token in core._store["sessions"]:
        del core._store["sessions"][token]
    return {"message": "Logged out successfully"}


@router.post("/api/auth/forgot-password")
async def forgot_password(email: str = Query(...)):
    """Initiate password reset (stub - would send email)."""
    user = core.get_user_by_email(email)
    if not user:
        # Don't reveal if email exists
        pass
    return {"message": "If the email exists, a reset link has been sent"}


# ============== Users ==============

@router.get("/api/users", response_model=list[User])
async def list_users(
    role: Optional[UserRole] = None,
    status: Optional[UserStatus] = None,
    search: Optional[str] = None,
):
    """List all users with optional filters."""
    return core.get_users(role=role, status=status, search=search)


@router.post("/api/users", response_model=User, status_code=201)
async def create_user(user_data: UserCreate):
    """Create a new user."""
    # Check if email already exists
    existing = core.get_user_by_email(user_data.email)
    if existing:
        raise HTTPException(status_code=400, detail="Email already exists")
    
    return core.create_user(user_data)


@router.get("/api/users/{user_id}", response_model=User)
async def get_user(user_id: str):
    """Get a user by ID."""
    user = core.get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.put("/api/users/{user_id}", response_model=User)
async def update_user(user_id: str, update_data: UserUpdate):
    """Update a user."""
    user = core.update_user(user_id, update_data)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.delete("/api/users/{user_id}")
async def deactivate_user(user_id: str):
    """Deactivate a user (soft delete)."""
    user = core.update_user(user_id, UserUpdate(status=UserStatus.INACTIVE))
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "User deactivated"}


# ============== Categories ==============

@router.get("/api/categories", response_model=list[Category])
async def list_categories(
    status: Optional[CategoryStatus] = None,
):
    """List all categories."""
    return core.get_categories(status=status)


@router.post("/api/categories", response_model=Category, status_code=201)
async def create_category(category_data: CategoryCreate):
    """Create a new category."""
    return core.create_category(category_data)


@router.get("/api/categories/{category_id}", response_model=Category)
async def get_category(category_id: str):
    """Get a category by ID."""
    category = core.get_category(category_id)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category


@router.put("/api/categories/{category_id}", response_model=Category)
async def update_category(category_id: str, update_data: CategoryUpdate):
    """Update a category."""
    category = core.update_category(category_id, update_data)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category


@router.get("/api/categories/{category_id}/subcategories", response_model=list[Subcategory])
async def list_subcategories(
    category_id: str,
    status: Optional[CategoryStatus] = None,
):
    """List subcategories for a category."""
    return core.get_subcategories(category_id=category_id, status=status)


# ============== Subcategories ==============

@router.get("/api/subcategories", response_model=list[Subcategory])
async def list_all_subcategories(
    category_id: Optional[str] = None,
    status: Optional[CategoryStatus] = None,
):
    """List all subcategories."""
    return core.get_subcategories(category_id=category_id, status=status)


@router.post("/api/subcategories", response_model=Subcategory, status_code=201)
async def create_subcategory(subcategory_data: SubcategoryCreate):
    """Create a new subcategory."""
    # Verify category exists
    if not core.get_category(subcategory_data.category_id):
        raise HTTPException(status_code=400, detail="Category not found")
    return core.create_subcategory(subcategory_data)


@router.get("/api/subcategories/{subcategory_id}", response_model=Subcategory)
async def get_subcategory(subcategory_id: str):
    """Get a subcategory by ID."""
    subcategory = core.get_subcategory(subcategory_id)
    if not subcategory:
        raise HTTPException(status_code=404, detail="Subcategory not found")
    return subcategory


@router.put("/api/subcategories/{subcategory_id}", response_model=Subcategory)
async def update_subcategory(subcategory_id: str, update_data: SubcategoryUpdate):
    """Update a subcategory."""
    subcategory = core.update_subcategory(subcategory_id, update_data)
    if not subcategory:
        raise HTTPException(status_code=404, detail="Subcategory not found")
    return subcategory


# ============== SLA Policies ==============

@router.get("/api/sla-policies", response_model=list[SLAPolicy])
async def list_sla_policies():
    """List all SLA policies."""
    return core.get_sla_policies()


@router.post("/api/sla-policies", response_model=SLAPolicy, status_code=201)
async def create_sla_policy(sla_data: SLAPolicyCreate):
    """Create a new SLA policy."""
    return core.create_sla_policy(sla_data)


@router.get("/api/sla-policies/{sla_id}", response_model=SLAPolicy)
async def get_sla_policy(sla_id: str):
    """Get an SLA policy by ID."""
    policy = core.get_sla_policy(sla_id)
    if not policy:
        raise HTTPException(status_code=404, detail="SLA policy not found")
    return policy


@router.put("/api/sla-policies/{sla_id}", response_model=SLAPolicy)
async def update_sla_policy(sla_id: str, update_data: SLAPolicyUpdate):
    """Update an SLA policy."""
    policy = core.update_sla_policy(sla_id, update_data)
    if not policy:
        raise HTTPException(status_code=404, detail="SLA policy not found")
    return policy


# ============== Requests ==============

@router.get("/api/requests", response_model=PaginatedResponse)
async def list_requests(
    requester_id: Optional[str] = None,
    assigned_to_id: Optional[str] = None,
    category_id: Optional[str] = None,
    status: Optional[RequestStatus] = None,
    priority: Optional[RequestPriority] = None,
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
):
    """List requests with filters and pagination."""
    requests, total = core.get_requests(
        requester_id=requester_id,
        assigned_to_id=assigned_to_id,
        category_id=category_id,
        status=status,
        priority=priority,
        search=search,
        page=page,
        page_size=page_size,
    )
    
    total_pages = (total + page_size - 1) // page_size
    
    return PaginatedResponse(
        items=requests,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.post("/api/requests", response_model=Request, status_code=201)
async def create_request(
    request_data: RequestCreate,
    requester_id: str = Query(..., description="ID of the user creating the request"),
):
    """Create a new service request."""
    # Verify category exists
    if not core.get_category(request_data.category_id):
        raise HTTPException(status_code=400, detail="Category not found")
    
    # Verify subcategory if provided
    if request_data.subcategory_id:
        subcategory = core.get_subcategory(request_data.subcategory_id)
        if not subcategory or subcategory.category_id != request_data.category_id:
            raise HTTPException(status_code=400, detail="Invalid subcategory for selected category")
    
    return core.create_request(request_data, requester_id)


@router.get("/api/requests/{request_id}", response_model=RequestWithDetails)
async def get_request(request_id: str):
    """Get a request by ID with full details."""
    request = core.get_request(request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    
    # Enrich with related data
    requester = core.get_user(request.requester_id)
    assigned_to = core.get_user(request.assigned_to_id) if request.assigned_to_id else None
    category = core.get_category(request.category_id)
    subcategory = core.get_subcategory(request.subcategory_id) if request.subcategory_id else None
    
    return RequestWithDetails(
        **request.model_dump(),
        requester=requester,
        assigned_to=assigned_to,
        category=category,
        subcategory=subcategory,
    )


@router.put("/api/requests/{request_id}", response_model=Request)
async def update_request(request_id: str, update_data: RequestUpdate):
    """Update a request."""
    request = core.update_request(request_id, update_data)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    return request


@router.delete("/api/requests/{request_id}")
async def delete_request(request_id: str):
    """Delete a request (admin only)."""
    if not core.delete_request(request_id):
        raise HTTPException(status_code=404, detail="Request not found")
    return {"message": "Request deleted"}


@router.post("/api/requests/{request_id}/assign", response_model=Request)
async def assign_request(request_id: str, assign_data: AssignRequest):
    """Assign a request to an agent."""
    # Verify agent exists and is an agent
    agent = core.get_user(assign_data.agent_id)
    if not agent:
        raise HTTPException(status_code=400, detail="Agent not found")
    if agent.role not in [UserRole.AGENT, UserRole.ADMIN]:
        raise HTTPException(status_code=400, detail="User is not an agent")
    
    request = core.assign_request(request_id, assign_data.agent_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    
    return request


@router.post("/api/requests/{request_id}/status", response_model=Request)
async def update_request_status(request_id: str, status_data: StatusChangeRequest):
    """Update request status with comment."""
    # Verify request exists
    request = core.get_request(request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    
    # Update status
    update_data = RequestUpdate(status=status_data.status)
    
    if status_data.status == RequestStatus.RESOLVED:
        update_data.resolution_type = "Completed"
        update_data.resolution_summary = status_data.comment
    
    updated_request = core.update_request(request_id, update_data)
    
    # Add status change comment
    core.create_comment(
        request_id,
        request.assigned_to_id or request.requester_id,
        CommentCreate(content=f"Status changed to {status_data.status.value}: {status_data.comment}", is_internal=False)
    )
    
    return updated_request


# ============== Comments ==============

@router.get("/api/requests/{request_id}/comments", response_model=list[CommentWithUser])
async def list_comments(
    request_id: str,
    include_internal: bool = Query(False, description="Include internal notes (agents/admins only)"),
):
    """Get comments for a request."""
    comments = core.get_comments(request_id, include_internal=include_internal)
    
    # Enrich with user data
    enriched = []
    for comment in comments:
        user = core.get_user(comment.user_id)
        enriched.append(CommentWithUser(**comment.model_dump(), user=user))
    
    return enriched


@router.post("/api/requests/{request_id}/comments", response_model=Comment, status_code=201)
async def add_comment(
    request_id: str,
    comment_data: CommentCreate,
    user_id: str = Query(..., description="ID of the user adding the comment"),
):
    """Add a comment to a request."""
    # Verify request exists
    if not core.get_request(request_id):
        raise HTTPException(status_code=404, detail="Request not found")
    
    return core.create_comment(request_id, user_id, comment_data)


# ============== Feedback ==============

@router.get("/api/requests/{request_id}/feedback", response_model=Optional[Feedback])
async def get_feedback(request_id: str):
    """Get feedback for a request."""
    return core.get_feedback(request_id)


@router.post("/api/requests/{request_id}/feedback", response_model=Feedback, status_code=201)
async def add_feedback(
    request_id: str,
    feedback_data: FeedbackCreate,
    user_id: str = Query(..., description="ID of the user providing feedback"),
):
    """Add feedback to a resolved request."""
    # Verify request exists and is resolved
    request = core.get_request(request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    if request.status != RequestStatus.RESOLVED:
        raise HTTPException(status_code=400, detail="Feedback can only be added to resolved requests")
    
    # Check if feedback already exists
    existing = core.get_feedback(request_id)
    if existing:
        raise HTTPException(status_code=400, detail="Feedback already submitted for this request")
    
    return core.create_feedback(request_id, user_id, feedback_data)


# ============== Settings ==============

@router.get("/api/settings", response_model=SystemSettings)
async def get_settings():
    """Get system settings."""
    return core.get_settings()


@router.put("/api/settings", response_model=SystemSettings)
async def update_settings(update_data: SystemSettingsUpdate):
    """Update system settings."""
    return core.update_settings(update_data)


# ============== Reports / Dashboard ==============

@router.get("/api/reports/dashboard", response_model=DashboardMetrics)
async def get_admin_dashboard():
    """Get admin dashboard metrics."""
    return core.get_admin_dashboard_metrics()


@router.get("/api/reports/dashboard/agent", response_model=AgentDashboardMetrics)
async def get_agent_dashboard(
    agent_id: str = Query(..., description="Agent user ID"),
):
    """Get agent dashboard metrics."""
    agent = core.get_user(agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    
    # For simplicity, assume agent has access to all categories
    # In production, this would be based on category assignments
    categories = core.get_categories()
    category_ids = [c.id for c in categories]
    
    return core.get_agent_dashboard_metrics(agent_id, category_ids)


@router.get("/api/reports/dashboard/employee", response_model=EmployeeDashboardMetrics)
async def get_employee_dashboard(
    employee_id: str = Query(..., description="Employee user ID"),
):
    """Get employee dashboard metrics."""
    return core.get_employee_dashboard_metrics(employee_id)


@router.get("/api/reports/volume", response_model=list[VolumeReportItem])
async def get_volume_report(
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
):
    """Get request volume report."""
    return core.get_volume_report(start_date=start_date, end_date=end_date)


@router.get("/api/reports/sla", response_model=list[SLAReportItem])
async def get_sla_report(
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
):
    """Get SLA performance report."""
    return core.get_sla_report(start_date=start_date, end_date=end_date)


@router.get("/api/reports/agents", response_model=list[AgentPerformanceItem])
async def get_agent_performance_report(
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
):
    """Get agent performance report."""
    return core.get_agent_performance_report(start_date=start_date, end_date=end_date)
