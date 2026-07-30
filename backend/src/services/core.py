"""Core services with in-memory storage for the Service Request Tracker."""

import hashlib
import uuid
from datetime import datetime, timedelta
from typing import Optional

from src.schemas import (
    User, UserCreate, UserUpdate, UserWithPassword, UserRole, UserStatus,
    Request, RequestCreate, RequestUpdate, RequestStatus, RequestPriority, SLAStatus,
    Category, CategoryCreate, CategoryUpdate, CategoryStatus,
    Subcategory, SubcategoryCreate, SubcategoryUpdate,
    SLAPolicy, SLAPolicyCreate, SLAPolicyUpdate,
    Comment, CommentCreate,
    Feedback, FeedbackCreate,
    SystemSettings, SystemSettingsUpdate,
    DashboardMetrics, AgentDashboardMetrics, EmployeeDashboardMetrics,
    VolumeReportItem, SLAReportItem, AgentPerformanceItem,
)


# In-memory storage
_store: dict = {
    "users": {},
    "requests": {},
    "categories": {},
    "subcategories": {},
    "sla_policies": {},
    "comments": {},
    "feedbacks": {},
    "settings": None,
    "daily_counter": {},  # For ticket ID generation
    "sessions": {},
}


def _hash_password(password: str) -> str:
    """Simple password hashing (in production use bcrypt)."""
    return hashlib.sha256(password.encode()).hexdigest()


def _verify_password(password: str, hashed: str) -> bool:
    """Verify password against hash."""
    return _hash_password(password) == hashed


def _generate_ticket_id() -> str:
    """Generate unique ticket ID in format HR-YYYYMMDD-XXXX."""
    today = datetime.now().strftime("%Y%m%d")
    key = f"counter_{today}"
    
    if key not in _store["daily_counter"]:
        _store["daily_counter"][key] = 0
    
    _store["daily_counter"][key] += 1
    counter = _store["daily_counter"][key]
    
    settings = _store["settings"]
    prefix = settings.ticket_prefix if settings else "HR"
    
    return f"{prefix}-{today}-{counter:04d}"


def _calculate_sla_dates(category_id: str, priority: RequestPriority) -> tuple[Optional[datetime], Optional[datetime]]:
    """Calculate SLA due dates based on category and priority."""
    category = _store["categories"].get(category_id)
    if not category or not category.get("sla_id"):
        # Default SLA times
        response_hours = {"low": 48, "medium": 24, "high": 4}
        resolution_hours = {"low": 120, "medium": 72, "high": 24}
    else:
        sla = _store["sla_policies"].get(category["sla_id"])
        if sla:
            response_hours = {
                "low": sla["response_time_low"],
                "medium": sla["response_time_medium"],
                "high": sla["response_time_high"],
            }
            resolution_hours = {
                "low": sla["resolution_time_low"],
                "medium": sla["resolution_time_medium"],
                "high": sla["resolution_time_high"],
            }
        else:
            response_hours = {"low": 48, "medium": 24, "high": 4}
            resolution_hours = {"low": 120, "medium": 72, "high": 24}
    
    now = datetime.now()
    response_due = now + timedelta(hours=response_hours[priority.value])
    resolution_due = now + timedelta(hours=resolution_hours[priority.value])
    
    return response_due, resolution_due


def _calculate_sla_status(request_data: dict) -> SLAStatus:
    """Calculate current SLA status for a request."""
    if request_data["status"] in [RequestStatus.RESOLVED.value, RequestStatus.CLOSED.value]:
        if request_data.get("sla_resolution_met") is False:
            return SLAStatus.BREACHED
        return SLAStatus.ON_TRACK
    
    now = datetime.now()
    resolution_due = request_data.get("sla_resolution_due")
    
    if resolution_due:
        if isinstance(resolution_due, str):
            resolution_due = datetime.fromisoformat(resolution_due)
        
        if now > resolution_due:
            return SLAStatus.BREACHED
        elif (resolution_due - now).total_seconds() < 4 * 3600:  # Less than 4 hours
            return SLAStatus.AT_RISK
    
    return SLAStatus.ON_TRACK


# User operations
def create_user(user_data: UserCreate) -> User:
    """Create a new user."""
    user_id = str(uuid.uuid4())
    now = datetime.now()
    
    user_dict = {
        "id": user_id,
        "email": user_data.email,
        "first_name": user_data.first_name,
        "last_name": user_data.last_name,
        "role": user_data.role.value,
        "department": user_data.department,
        "phone": user_data.phone,
        "status": user_data.status.value,
        "password_hash": _hash_password(user_data.password),
        "created_at": now,
        "updated_at": now,
    }
    
    _store["users"][user_id] = user_dict
    return User(**{k: v for k, v in user_dict.items() if k != "password_hash"})


def get_user(user_id: str) -> Optional[User]:
    """Get a user by ID."""
    user_dict = _store["users"].get(user_id)
    if not user_dict:
        return None
    return User(**{k: v for k, v in user_dict.items() if k != "password_hash"})


def get_user_by_email(email: str) -> Optional[UserWithPassword]:
    """Get a user by email (includes password hash for auth)."""
    for user_dict in _store["users"].values():
        if user_dict["email"] == email:
            return UserWithPassword(**user_dict)
    return None


def get_users(
    role: Optional[UserRole] = None,
    status: Optional[UserStatus] = None,
    search: Optional[str] = None,
) -> list[User]:
    """Get all users with optional filters."""
    users = []
    for user_dict in _store["users"].values():
        if role and user_dict["role"] != role.value:
            continue
        if status and user_dict["status"] != status.value:
            continue
        if search:
            search_lower = search.lower()
            name = f"{user_dict['first_name']} {user_dict['last_name']}".lower()
            if search_lower not in name and search_lower not in user_dict["email"].lower():
                continue
        users.append(User(**{k: v for k, v in user_dict.items() if k != "password_hash"}))
    return users


def update_user(user_id: str, update_data: UserUpdate) -> Optional[User]:
    """Update a user."""
    user_dict = _store["users"].get(user_id)
    if not user_dict:
        return None
    
    update_fields = update_data.model_dump(exclude_unset=True)
    for key, value in update_fields.items():
        if value is not None:
            if isinstance(value, (UserRole, UserStatus)):
                user_dict[key] = value.value
            else:
                user_dict[key] = value
    
    user_dict["updated_at"] = datetime.now()
    return User(**{k: v for k, v in user_dict.items() if k != "password_hash"})


def verify_user_credentials(email: str, password: str) -> Optional[User]:
    """Verify user credentials for login."""
    user = get_user_by_email(email)
    if not user or user.status == UserStatus.INACTIVE:
        return None
    if _verify_password(password, user.password_hash):
        return User(**{k: v for k, v in user.model_dump().items() if k != "password_hash"})
    return None


# Category operations
def create_category(category_data: CategoryCreate) -> Category:
    """Create a new category."""
    category_id = str(uuid.uuid4())
    now = datetime.now()
    
    category_dict = {
        "id": category_id,
        "name": category_data.name,
        "description": category_data.description,
        "sla_id": category_data.sla_id,
        "status": category_data.status.value,
        "display_order": category_data.display_order,
        "created_at": now,
        "updated_at": now,
    }
    
    _store["categories"][category_id] = category_dict
    return Category(**category_dict)


def get_category(category_id: str) -> Optional[Category]:
    """Get a category by ID."""
    category_dict = _store["categories"].get(category_id)
    if not category_dict:
        return None
    return Category(**category_dict)


def get_categories(status: Optional[CategoryStatus] = None) -> list[Category]:
    """Get all categories."""
    categories = []
    for cat_dict in _store["categories"].values():
        if status and cat_dict["status"] != status.value:
            continue
        categories.append(Category(**cat_dict))
    return sorted(categories, key=lambda x: x.display_order)


def update_category(category_id: str, update_data: CategoryUpdate) -> Optional[Category]:
    """Update a category."""
    category_dict = _store["categories"].get(category_id)
    if not category_dict:
        return None
    
    update_fields = update_data.model_dump(exclude_unset=True)
    for key, value in update_fields.items():
        if value is not None:
            if isinstance(value, CategoryStatus):
                category_dict[key] = value.value
            else:
                category_dict[key] = value
    
    category_dict["updated_at"] = datetime.now()
    return Category(**category_dict)


# Subcategory operations
def create_subcategory(subcategory_data: SubcategoryCreate) -> Subcategory:
    """Create a new subcategory."""
    subcategory_id = str(uuid.uuid4())
    now = datetime.now()
    
    subcategory_dict = {
        "id": subcategory_id,
        "category_id": subcategory_data.category_id,
        "name": subcategory_data.name,
        "description": subcategory_data.description,
        "status": subcategory_data.status.value,
        "display_order": subcategory_data.display_order,
        "created_at": now,
        "updated_at": now,
    }
    
    _store["subcategories"][subcategory_id] = subcategory_dict
    return Subcategory(**subcategory_dict)


def get_subcategory(subcategory_id: str) -> Optional[Subcategory]:
    """Get a subcategory by ID."""
    subcategory_dict = _store["subcategories"].get(subcategory_id)
    if not subcategory_dict:
        return None
    return Subcategory(**subcategory_dict)


def get_subcategories(category_id: Optional[str] = None, status: Optional[CategoryStatus] = None) -> list[Subcategory]:
    """Get subcategories, optionally filtered by category."""
    subcategories = []
    for sub_dict in _store["subcategories"].values():
        if category_id and sub_dict["category_id"] != category_id:
            continue
        if status and sub_dict["status"] != status.value:
            continue
        subcategories.append(Subcategory(**sub_dict))
    return sorted(subcategories, key=lambda x: x.display_order)


def update_subcategory(subcategory_id: str, update_data: SubcategoryUpdate) -> Optional[Subcategory]:
    """Update a subcategory."""
    subcategory_dict = _store["subcategories"].get(subcategory_id)
    if not subcategory_dict:
        return None
    
    update_fields = update_data.model_dump(exclude_unset=True)
    for key, value in update_fields.items():
        if value is not None:
            if isinstance(value, CategoryStatus):
                subcategory_dict[key] = value.value
            else:
                subcategory_dict[key] = value
    
    subcategory_dict["updated_at"] = datetime.now()
    return Subcategory(**subcategory_dict)


# SLA Policy operations
def create_sla_policy(sla_data: SLAPolicyCreate) -> SLAPolicy:
    """Create a new SLA policy."""
    sla_id = str(uuid.uuid4())
    now = datetime.now()
    
    sla_dict = {
        "id": sla_id,
        "name": sla_data.name,
        "description": sla_data.description,
        "response_time_low": sla_data.response_time_low,
        "response_time_medium": sla_data.response_time_medium,
        "response_time_high": sla_data.response_time_high,
        "resolution_time_low": sla_data.resolution_time_low,
        "resolution_time_medium": sla_data.resolution_time_medium,
        "resolution_time_high": sla_data.resolution_time_high,
        "created_at": now,
        "updated_at": now,
    }
    
    _store["sla_policies"][sla_id] = sla_dict
    return SLAPolicy(**sla_dict)


def get_sla_policy(sla_id: str) -> Optional[SLAPolicy]:
    """Get an SLA policy by ID."""
    sla_dict = _store["sla_policies"].get(sla_id)
    if not sla_dict:
        return None
    return SLAPolicy(**sla_dict)


def get_sla_policies() -> list[SLAPolicy]:
    """Get all SLA policies."""
    return [SLAPolicy(**sla_dict) for sla_dict in _store["sla_policies"].values()]


def update_sla_policy(sla_id: str, update_data: SLAPolicyUpdate) -> Optional[SLAPolicy]:
    """Update an SLA policy."""
    sla_dict = _store["sla_policies"].get(sla_id)
    if not sla_dict:
        return None
    
    update_fields = update_data.model_dump(exclude_unset=True)
    for key, value in update_fields.items():
        if value is not None:
            sla_dict[key] = value
    
    sla_dict["updated_at"] = datetime.now()
    return SLAPolicy(**sla_dict)


# Request operations
def create_request(request_data: RequestCreate, requester_id: str) -> Request:
    """Create a new service request."""
    request_id = str(uuid.uuid4())
    ticket_id = _generate_ticket_id()
    now = datetime.now()
    
    response_due, resolution_due = _calculate_sla_dates(request_data.category_id, request_data.priority)
    
    request_dict = {
        "id": request_id,
        "ticket_id": ticket_id,
        "requester_id": requester_id,
        "assigned_to_id": None,
        "category_id": request_data.category_id,
        "subcategory_id": request_data.subcategory_id,
        "subject": request_data.subject,
        "description": request_data.description,
        "priority": request_data.priority.value,
        "status": RequestStatus.OPEN.value,
        "resolution_type": None,
        "resolution_summary": None,
        "sla_response_due": response_due,
        "sla_resolution_due": resolution_due,
        "sla_response_met": None,
        "sla_resolution_met": None,
        "sla_status": SLAStatus.ON_TRACK.value,
        "created_at": now,
        "updated_at": now,
        "resolved_at": None,
    }
    
    _store["requests"][request_id] = request_dict
    return Request(**request_dict)


def get_request(request_id: str) -> Optional[Request]:
    """Get a request by ID."""
    request_dict = _store["requests"].get(request_id)
    if not request_dict:
        return None
    
    # Update SLA status
    request_dict["sla_status"] = _calculate_sla_status(request_dict).value
    
    return Request(**request_dict)


def get_requests(
    requester_id: Optional[str] = None,
    assigned_to_id: Optional[str] = None,
    category_id: Optional[str] = None,
    status: Optional[RequestStatus] = None,
    priority: Optional[RequestPriority] = None,
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> tuple[list[Request], int]:
    """Get requests with filters and pagination."""
    requests = []
    
    for req_dict in _store["requests"].values():
        if requester_id and req_dict["requester_id"] != requester_id:
            continue
        if assigned_to_id and req_dict["assigned_to_id"] != assigned_to_id:
            continue
        if category_id and req_dict["category_id"] != category_id:
            continue
        if status and req_dict["status"] != status.value:
            continue
        if priority and req_dict["priority"] != priority.value:
            continue
        if search:
            search_lower = search.lower()
            if (search_lower not in req_dict["ticket_id"].lower() and 
                search_lower not in req_dict["subject"].lower() and
                search_lower not in req_dict["description"].lower()):
                continue
        
        # Update SLA status
        req_dict["sla_status"] = _calculate_sla_status(req_dict).value
        requests.append(Request(**req_dict))
    
    # Sort by created_at descending
    requests.sort(key=lambda x: x.created_at, reverse=True)
    
    total = len(requests)
    start = (page - 1) * page_size
    end = start + page_size
    
    return requests[start:end], total


def get_requests_for_agent(
    agent_id: str,
    agent_categories: list[str],
    filter_type: str = "all",  # "all", "mine", "unassigned"
    status: Optional[RequestStatus] = None,
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> tuple[list[Request], int]:
    """Get requests accessible to an agent."""
    requests = []
    
    for req_dict in _store["requests"].values():
        # Filter by accessibility
        is_mine = req_dict["assigned_to_id"] == agent_id
        is_in_my_categories = req_dict["category_id"] in agent_categories
        
        if not (is_mine or is_in_my_categories):
            continue
        
        if filter_type == "mine" and not is_mine:
            continue
        if filter_type == "unassigned" and req_dict["assigned_to_id"] is not None:
            continue
        
        if status and req_dict["status"] != status.value:
            continue
        if search:
            search_lower = search.lower()
            if (search_lower not in req_dict["ticket_id"].lower() and 
                search_lower not in req_dict["subject"].lower()):
                continue
        
        # Update SLA status
        req_dict["sla_status"] = _calculate_sla_status(req_dict).value
        requests.append(Request(**req_dict))
    
    # Sort by SLA due then created_at
    requests.sort(key=lambda x: (x.sla_resolution_due or datetime.max, x.created_at))
    
    total = len(requests)
    start = (page - 1) * page_size
    end = start + page_size
    
    return requests[start:end], total


def update_request(request_id: str, update_data: RequestUpdate) -> Optional[Request]:
    """Update a request."""
    request_dict = _store["requests"].get(request_id)
    if not request_dict:
        return None
    
    update_fields = update_data.model_dump(exclude_unset=True)
    for key, value in update_fields.items():
        if value is not None:
            if isinstance(value, (RequestStatus, RequestPriority)):
                request_dict[key] = value.value
            else:
                request_dict[key] = value
    
    # Handle status change to resolved
    if update_data.status == RequestStatus.RESOLVED:
        request_dict["resolved_at"] = datetime.now()
        resolution_due = request_dict.get("sla_resolution_due")
        if resolution_due:
            if isinstance(resolution_due, str):
                resolution_due = datetime.fromisoformat(resolution_due)
            request_dict["sla_resolution_met"] = request_dict["resolved_at"] <= resolution_due
    
    request_dict["updated_at"] = datetime.now()
    request_dict["sla_status"] = _calculate_sla_status(request_dict).value
    
    return Request(**request_dict)


def assign_request(request_id: str, agent_id: str) -> Optional[Request]:
    """Assign a request to an agent."""
    request_dict = _store["requests"].get(request_id)
    if not request_dict:
        return None
    
    request_dict["assigned_to_id"] = agent_id
    request_dict["updated_at"] = datetime.now()
    
    # Check if first response SLA is met
    if request_dict.get("sla_response_met") is None:
        response_due = request_dict.get("sla_response_due")
        if response_due:
            if isinstance(response_due, str):
                response_due = datetime.fromisoformat(response_due)
            request_dict["sla_response_met"] = datetime.now() <= response_due
    
    return Request(**request_dict)


def delete_request(request_id: str) -> bool:
    """Delete a request (admin only)."""
    if request_id in _store["requests"]:
        del _store["requests"][request_id]
        return True
    return False


# Comment operations
def create_comment(request_id: str, user_id: str, comment_data: CommentCreate) -> Comment:
    """Add a comment to a request."""
    comment_id = str(uuid.uuid4())
    now = datetime.now()
    
    comment_dict = {
        "id": comment_id,
        "request_id": request_id,
        "user_id": user_id,
        "content": comment_data.content,
        "is_internal": comment_data.is_internal,
        "created_at": now,
    }
    
    _store["comments"][comment_id] = comment_dict
    
    # Update request updated_at
    if request_id in _store["requests"]:
        _store["requests"][request_id]["updated_at"] = now
    
    return Comment(**comment_dict)


def get_comments(request_id: str, include_internal: bool = False) -> list[Comment]:
    """Get comments for a request."""
    comments = []
    for comment_dict in _store["comments"].values():
        if comment_dict["request_id"] != request_id:
            continue
        if not include_internal and comment_dict["is_internal"]:
            continue
        comments.append(Comment(**comment_dict))
    return sorted(comments, key=lambda x: x.created_at)


# Feedback operations
def create_feedback(request_id: str, user_id: str, feedback_data: FeedbackCreate) -> Feedback:
    """Create feedback for a resolved request."""
    feedback_id = str(uuid.uuid4())
    now = datetime.now()
    
    feedback_dict = {
        "id": feedback_id,
        "request_id": request_id,
        "user_id": user_id,
        "rating": feedback_data.rating,
        "comment": feedback_data.comment,
        "created_at": now,
    }
    
    _store["feedbacks"][feedback_id] = feedback_dict
    return Feedback(**feedback_dict)


def get_feedback(request_id: str) -> Optional[Feedback]:
    """Get feedback for a request."""
    for feedback_dict in _store["feedbacks"].values():
        if feedback_dict["request_id"] == request_id:
            return Feedback(**feedback_dict)
    return None


# Settings operations
def get_settings() -> SystemSettings:
    """Get system settings."""
    if _store["settings"] is None:
        _store["settings"] = SystemSettings()
    return _store["settings"]


def update_settings(update_data: SystemSettingsUpdate) -> SystemSettings:
    """Update system settings."""
    if _store["settings"] is None:
        _store["settings"] = SystemSettings()
    
    update_fields = update_data.model_dump(exclude_unset=True)
    settings_dict = _store["settings"].model_dump()
    
    for key, value in update_fields.items():
        if value is not None:
            if isinstance(value, RequestPriority):
                settings_dict[key] = value
            else:
                settings_dict[key] = value
    
    _store["settings"] = SystemSettings(**settings_dict)
    return _store["settings"]


# Report/Dashboard operations
def get_admin_dashboard_metrics() -> DashboardMetrics:
    """Get dashboard metrics for admin."""
    now = datetime.now()
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    week_start = today_start - timedelta(days=now.weekday())
    month_start = today_start.replace(day=1)
    
    status_counts = {s.value: 0 for s in RequestStatus}
    category_counts: dict[str, int] = {}
    priority_counts = {p.value: 0 for p in RequestPriority}
    
    sla_total_today = 0
    sla_met_today = 0
    sla_total_week = 0
    sla_met_week = 0
    sla_total_month = 0
    sla_met_month = 0
    
    resolution_times = []
    recent_requests = []
    
    for req_dict in _store["requests"].values():
        req_dict["sla_status"] = _calculate_sla_status(req_dict).value
        
        status_counts[req_dict["status"]] += 1
        priority_counts[req_dict["priority"]] += 1
        
        category = _store["categories"].get(req_dict["category_id"])
        cat_name = category["name"] if category else "Unknown"
        category_counts[cat_name] = category_counts.get(cat_name, 0) + 1
        
        created_at = req_dict["created_at"]
        if isinstance(created_at, str):
            created_at = datetime.fromisoformat(created_at)
        
        resolved_at = req_dict.get("resolved_at")
        if resolved_at:
            if isinstance(resolved_at, str):
                resolved_at = datetime.fromisoformat(resolved_at)
            
            resolution_time = (resolved_at - created_at).total_seconds() / 3600
            resolution_times.append(resolution_time)
            
            # SLA compliance
            if resolved_at >= today_start:
                sla_total_today += 1
                if req_dict.get("sla_resolution_met"):
                    sla_met_today += 1
            if resolved_at >= week_start:
                sla_total_week += 1
                if req_dict.get("sla_resolution_met"):
                    sla_met_week += 1
            if resolved_at >= month_start:
                sla_total_month += 1
                if req_dict.get("sla_resolution_met"):
                    sla_met_month += 1
        
        recent_requests.append(Request(**req_dict))
    
    # Sort and limit recent requests
    recent_requests.sort(key=lambda x: x.created_at, reverse=True)
    recent_requests = recent_requests[:10]
    
    avg_resolution = sum(resolution_times) / len(resolution_times) if resolution_times else 0
    
    return DashboardMetrics(
        total_open=status_counts[RequestStatus.OPEN.value],
        total_in_progress=status_counts[RequestStatus.IN_PROGRESS.value],
        total_pending=status_counts[RequestStatus.PENDING.value],
        total_resolved=status_counts[RequestStatus.RESOLVED.value],
        total_closed=status_counts[RequestStatus.CLOSED.value],
        sla_compliance_today=sla_met_today / sla_total_today * 100 if sla_total_today else 100,
        sla_compliance_week=sla_met_week / sla_total_week * 100 if sla_total_week else 100,
        sla_compliance_month=sla_met_month / sla_total_month * 100 if sla_total_month else 100,
        avg_resolution_time_hours=round(avg_resolution, 1),
        requests_by_category=category_counts,
        requests_by_priority=priority_counts,
        recent_requests=recent_requests,
    )


def get_agent_dashboard_metrics(agent_id: str, agent_categories: list[str]) -> AgentDashboardMetrics:
    """Get dashboard metrics for an agent."""
    now = datetime.now()
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    week_start = today_start - timedelta(days=now.weekday())
    
    unassigned_count = 0
    assigned_to_me = 0
    approaching_sla = 0
    breached_sla = 0
    resolved_today = 0
    resolved_week = 0
    urgent_requests = []
    
    for req_dict in _store["requests"].values():
        in_my_categories = req_dict["category_id"] in agent_categories
        is_mine = req_dict["assigned_to_id"] == agent_id
        
        if not (in_my_categories or is_mine):
            continue
        
        req_dict["sla_status"] = _calculate_sla_status(req_dict).value
        
        if req_dict["status"] not in [RequestStatus.RESOLVED.value, RequestStatus.CLOSED.value]:
            if req_dict["assigned_to_id"] is None and in_my_categories:
                unassigned_count += 1
            if is_mine:
                assigned_to_me += 1
            
            if req_dict["sla_status"] == SLAStatus.AT_RISK.value:
                approaching_sla += 1
            elif req_dict["sla_status"] == SLAStatus.BREACHED.value:
                breached_sla += 1
            
            urgent_requests.append(Request(**req_dict))
        
        if is_mine:
            resolved_at = req_dict.get("resolved_at")
            if resolved_at:
                if isinstance(resolved_at, str):
                    resolved_at = datetime.fromisoformat(resolved_at)
                if resolved_at >= today_start:
                    resolved_today += 1
                if resolved_at >= week_start:
                    resolved_week += 1
    
    # Sort urgent by SLA due
    urgent_requests.sort(key=lambda x: x.sla_resolution_due or datetime.max)
    urgent_requests = urgent_requests[:10]
    
    return AgentDashboardMetrics(
        unassigned_count=unassigned_count,
        assigned_to_me=assigned_to_me,
        approaching_sla=approaching_sla,
        breached_sla=breached_sla,
        resolved_today=resolved_today,
        resolved_week=resolved_week,
        urgent_requests=urgent_requests,
    )


def get_employee_dashboard_metrics(employee_id: str) -> EmployeeDashboardMetrics:
    """Get dashboard metrics for an employee."""
    now = datetime.now()
    thirty_days_ago = now - timedelta(days=30)
    
    open_count = 0
    in_progress_count = 0
    resolved_count = 0
    recent_requests = []
    needs_action = []
    
    for req_dict in _store["requests"].values():
        if req_dict["requester_id"] != employee_id:
            continue
        
        req_dict["sla_status"] = _calculate_sla_status(req_dict).value
        request = Request(**req_dict)
        recent_requests.append(request)
        
        if req_dict["status"] == RequestStatus.OPEN.value:
            open_count += 1
        elif req_dict["status"] == RequestStatus.IN_PROGRESS.value:
            in_progress_count += 1
        elif req_dict["status"] == RequestStatus.RESOLVED.value:
            resolved_at = req_dict.get("resolved_at")
            if resolved_at:
                if isinstance(resolved_at, str):
                    resolved_at = datetime.fromisoformat(resolved_at)
                if resolved_at >= thirty_days_ago:
                    resolved_count += 1
            
            # Check if feedback needed
            if not get_feedback(req_dict["id"]):
                needs_action.append(request)
        elif req_dict["status"] == RequestStatus.PENDING.value:
            needs_action.append(request)
    
    recent_requests.sort(key=lambda x: x.created_at, reverse=True)
    recent_requests = recent_requests[:5]
    
    return EmployeeDashboardMetrics(
        open_count=open_count,
        in_progress_count=in_progress_count,
        resolved_count=resolved_count,
        recent_requests=recent_requests,
        requests_needing_action=needs_action,
    )


def get_volume_report(
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
) -> list[VolumeReportItem]:
    """Get request volume report."""
    if not start_date:
        start_date = datetime.now() - timedelta(days=30)
    if not end_date:
        end_date = datetime.now()
    
    # Group by date, category, status
    volume_data: dict[tuple[str, str, str], int] = {}
    
    for req_dict in _store["requests"].values():
        created_at = req_dict["created_at"]
        if isinstance(created_at, str):
            created_at = datetime.fromisoformat(created_at)
        
        if created_at < start_date or created_at > end_date:
            continue
        
        date_str = created_at.strftime("%Y-%m-%d")
        category = _store["categories"].get(req_dict["category_id"])
        cat_name = category["name"] if category else "Unknown"
        status = req_dict["status"]
        
        key = (date_str, cat_name, status)
        volume_data[key] = volume_data.get(key, 0) + 1
    
    return [
        VolumeReportItem(date=k[0], category=k[1], status=k[2], count=v)
        for k, v in sorted(volume_data.items())
    ]


def get_sla_report(
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
) -> list[SLAReportItem]:
    """Get SLA performance report."""
    if not start_date:
        start_date = datetime.now() - timedelta(days=30)
    if not end_date:
        end_date = datetime.now()
    
    # Group by category
    sla_data: dict[str, dict] = {}
    
    for req_dict in _store["requests"].values():
        resolved_at = req_dict.get("resolved_at")
        if not resolved_at:
            continue
        
        if isinstance(resolved_at, str):
            resolved_at = datetime.fromisoformat(resolved_at)
        
        if resolved_at < start_date or resolved_at > end_date:
            continue
        
        category = _store["categories"].get(req_dict["category_id"])
        cat_name = category["name"] if category else "Unknown"
        
        if cat_name not in sla_data:
            sla_data[cat_name] = {"total": 0, "met": 0, "breached": 0}
        
        sla_data[cat_name]["total"] += 1
        if req_dict.get("sla_resolution_met"):
            sla_data[cat_name]["met"] += 1
        else:
            sla_data[cat_name]["breached"] += 1
    
    return [
        SLAReportItem(
            category=cat,
            total=data["total"],
            met=data["met"],
            breached=data["breached"],
            compliance_rate=data["met"] / data["total"] * 100 if data["total"] else 0
        )
        for cat, data in sorted(sla_data.items())
    ]


def get_agent_performance_report(
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
) -> list[AgentPerformanceItem]:
    """Get agent performance report."""
    if not start_date:
        start_date = datetime.now() - timedelta(days=30)
    if not end_date:
        end_date = datetime.now()
    
    # Group by agent
    agent_data: dict[str, dict] = {}
    
    for req_dict in _store["requests"].values():
        agent_id = req_dict.get("assigned_to_id")
        if not agent_id:
            continue
        
        resolved_at = req_dict.get("resolved_at")
        if not resolved_at:
            continue
        
        if isinstance(resolved_at, str):
            resolved_at = datetime.fromisoformat(resolved_at)
        
        if resolved_at < start_date or resolved_at > end_date:
            continue
        
        if agent_id not in agent_data:
            agent = get_user(agent_id)
            agent_name = f"{agent.first_name} {agent.last_name}" if agent else "Unknown"
            agent_data[agent_id] = {
                "name": agent_name,
                "resolved": 0,
                "resolution_times": [],
                "sla_met": 0,
                "ratings": [],
            }
        
        agent_data[agent_id]["resolved"] += 1
        
        created_at = req_dict["created_at"]
        if isinstance(created_at, str):
            created_at = datetime.fromisoformat(created_at)
        
        resolution_time = (resolved_at - created_at).total_seconds() / 3600
        agent_data[agent_id]["resolution_times"].append(resolution_time)
        
        if req_dict.get("sla_resolution_met"):
            agent_data[agent_id]["sla_met"] += 1
        
        # Get rating if exists
        feedback = get_feedback(req_dict["id"])
        if feedback:
            agent_data[agent_id]["ratings"].append(feedback.rating)
    
    return [
        AgentPerformanceItem(
            agent_id=aid,
            agent_name=data["name"],
            total_resolved=data["resolved"],
            avg_resolution_hours=round(
                sum(data["resolution_times"]) / len(data["resolution_times"]), 1
            ) if data["resolution_times"] else 0,
            avg_rating=round(
                sum(data["ratings"]) / len(data["ratings"]), 1
            ) if data["ratings"] else None,
            sla_compliance_rate=data["sla_met"] / data["resolved"] * 100 if data["resolved"] else 0
        )
        for aid, data in sorted(agent_data.items(), key=lambda x: x[1]["resolved"], reverse=True)
    ]


# Seed data
def _seed():
    """Populate initial seed data."""
    if _store["users"]:
        return  # Already seeded
    
    # Initialize settings
    _store["settings"] = SystemSettings()
    
    # Create SLA policies
    standard_sla = create_sla_policy(SLAPolicyCreate(
        name="Standard SLA",
        description="Default SLA policy for most categories",
        response_time_low=48,
        response_time_medium=24,
        response_time_high=4,
        resolution_time_low=120,
        resolution_time_medium=72,
        resolution_time_high=24,
    ))
    
    priority_sla = create_sla_policy(SLAPolicyCreate(
        name="Priority SLA",
        description="Faster SLA for urgent categories",
        response_time_low=24,
        response_time_medium=8,
        response_time_high=2,
        resolution_time_low=72,
        resolution_time_medium=48,
        resolution_time_high=12,
    ))
    
    # Create categories
    benefits_cat = create_category(CategoryCreate(
        name="Benefits & Compensation",
        description="Health insurance, retirement, pay inquiries",
        sla_id=standard_sla.id,
        display_order=1,
    ))
    
    time_cat = create_category(CategoryCreate(
        name="Time & Attendance",
        description="Leave requests, timesheet issues, attendance",
        sla_id=standard_sla.id,
        display_order=2,
    ))
    
    onboarding_cat = create_category(CategoryCreate(
        name="Onboarding & Offboarding",
        description="New hire setup, termination processes",
        sla_id=priority_sla.id,
        display_order=3,
    ))
    
    payroll_cat = create_category(CategoryCreate(
        name="Payroll",
        description="Paycheck issues, direct deposit, tax forms",
        sla_id=priority_sla.id,
        display_order=4,
    ))
    
    policy_cat = create_category(CategoryCreate(
        name="HR Policies",
        description="Policy questions, compliance, workplace issues",
        sla_id=standard_sla.id,
        display_order=5,
    ))
    
    training_cat = create_category(CategoryCreate(
        name="Training & Development",
        description="Training requests, certifications, career development",
        sla_id=standard_sla.id,
        display_order=6,
    ))
    
    # Create subcategories
    create_subcategory(SubcategoryCreate(category_id=benefits_cat.id, name="Health Insurance", display_order=1))
    create_subcategory(SubcategoryCreate(category_id=benefits_cat.id, name="Dental/Vision", display_order=2))
    create_subcategory(SubcategoryCreate(category_id=benefits_cat.id, name="401k/Retirement", display_order=3))
    create_subcategory(SubcategoryCreate(category_id=benefits_cat.id, name="Life Insurance", display_order=4))
    
    create_subcategory(SubcategoryCreate(category_id=time_cat.id, name="PTO Request", display_order=1))
    create_subcategory(SubcategoryCreate(category_id=time_cat.id, name="Sick Leave", display_order=2))
    create_subcategory(SubcategoryCreate(category_id=time_cat.id, name="Timesheet Correction", display_order=3))
    create_subcategory(SubcategoryCreate(category_id=time_cat.id, name="FMLA", display_order=4))
    
    create_subcategory(SubcategoryCreate(category_id=onboarding_cat.id, name="New Hire Setup", display_order=1))
    create_subcategory(SubcategoryCreate(category_id=onboarding_cat.id, name="Equipment Request", display_order=2))
    create_subcategory(SubcategoryCreate(category_id=onboarding_cat.id, name="Termination", display_order=3))
    
    create_subcategory(SubcategoryCreate(category_id=payroll_cat.id, name="Paycheck Issue", display_order=1))
    create_subcategory(SubcategoryCreate(category_id=payroll_cat.id, name="Direct Deposit", display_order=2))
    create_subcategory(SubcategoryCreate(category_id=payroll_cat.id, name="Tax Forms (W2/W4)", display_order=3))
    
    create_subcategory(SubcategoryCreate(category_id=policy_cat.id, name="Policy Question", display_order=1))
    create_subcategory(SubcategoryCreate(category_id=policy_cat.id, name="Workplace Concern", display_order=2))
    create_subcategory(SubcategoryCreate(category_id=policy_cat.id, name="Accommodation Request", display_order=3))
    
    create_subcategory(SubcategoryCreate(category_id=training_cat.id, name="Training Request", display_order=1))
    create_subcategory(SubcategoryCreate(category_id=training_cat.id, name="Certification", display_order=2))
    create_subcategory(SubcategoryCreate(category_id=training_cat.id, name="Conference/Event", display_order=3))
    
    # Create users
    admin_user = create_user(UserCreate(
        email="admin@company.com",
        password="Admin123!",
        first_name="Sarah",
        last_name="Johnson",
        role=UserRole.ADMIN,
        department="Human Resources",
        phone="555-0100",
    ))
    
    agent1 = create_user(UserCreate(
        email="agent1@company.com",
        password="Agent123!",
        first_name="Michael",
        last_name="Chen",
        role=UserRole.AGENT,
        department="Human Resources",
        phone="555-0101",
    ))
    
    agent2 = create_user(UserCreate(
        email="agent2@company.com",
        password="Agent123!",
        first_name="Emily",
        last_name="Rodriguez",
        role=UserRole.AGENT,
        department="Human Resources",
        phone="555-0102",
    ))
    
    employee1 = create_user(UserCreate(
        email="employee1@company.com",
        password="Employee123!",
        first_name="John",
        last_name="Smith",
        role=UserRole.EMPLOYEE,
        department="Engineering",
        phone="555-0201",
    ))
    
    employee2 = create_user(UserCreate(
        email="employee2@company.com",
        password="Employee123!",
        first_name="Lisa",
        last_name="Wong",
        role=UserRole.EMPLOYEE,
        department="Marketing",
        phone="555-0202",
    ))
    
    employee3 = create_user(UserCreate(
        email="employee3@company.com",
        password="Employee123!",
        first_name="David",
        last_name="Brown",
        role=UserRole.EMPLOYEE,
        department="Sales",
        phone="555-0203",
    ))
    
    # Create sample requests
    # Request 1 - Open
    req1 = create_request(
        RequestCreate(
            category_id=benefits_cat.id,
            subject="Question about health insurance enrollment",
            description="I recently got married and need to add my spouse to my health insurance plan. Can you please let me know what documents I need to submit and the deadline for making this change?",
            priority=RequestPriority.MEDIUM,
        ),
        requester_id=employee1.id,
    )
    
    # Request 2 - In Progress, Assigned
    req2 = create_request(
        RequestCreate(
            category_id=payroll_cat.id,
            subject="Missing overtime pay on last paycheck",
            description="I worked 12 hours of overtime during the pay period ending 01/15, but I don't see the overtime pay reflected in my paycheck. My timesheet was approved by my manager. Please investigate this discrepancy.",
            priority=RequestPriority.HIGH,
        ),
        requester_id=employee2.id,
    )
    assign_request(req2.id, agent1.id)
    update_request(req2.id, RequestUpdate(status=RequestStatus.IN_PROGRESS))
    create_comment(req2.id, agent1.id, CommentCreate(
        content="I'm looking into this now. Can you confirm your employee ID and the exact dates you worked overtime?",
        is_internal=False,
    ))
    
    # Request 3 - Pending
    req3 = create_request(
        RequestCreate(
            category_id=time_cat.id,
            subject="FMLA leave request for medical procedure",
            description="I need to request FMLA leave for an upcoming medical procedure. My surgery is scheduled for February 15th and I expect to need 4-6 weeks of recovery time. Please advise on the process.",
            priority=RequestPriority.MEDIUM,
        ),
        requester_id=employee3.id,
    )
    assign_request(req3.id, agent2.id)
    update_request(req3.id, RequestUpdate(status=RequestStatus.PENDING))
    create_comment(req3.id, agent2.id, CommentCreate(
        content="I've started processing your FMLA request. Please upload your medical certification from your healthcare provider.",
        is_internal=False,
    ))
    create_comment(req3.id, agent2.id, CommentCreate(
        content="Employee has been notified about required documentation. Setting to pending until received.",
        is_internal=True,
    ))
    
    # Request 4 - Resolved
    req4 = create_request(
        RequestCreate(
            category_id=onboarding_cat.id,
            subject="New laptop request for team member",
            description="Our team has a new hire starting on January 20th. We need to request a laptop and standard software setup. The employee will be in the Engineering department working on backend development.",
            priority=RequestPriority.HIGH,
        ),
        requester_id=employee1.id,
    )
    assign_request(req4.id, agent1.id)
    update_request(req4.id, RequestUpdate(
        status=RequestStatus.RESOLVED,
        resolution_type="Completed",
        resolution_summary="Laptop has been ordered and will be ready for pickup on the start date. IT has been notified to set up the standard development environment.",
    ))
    create_comment(req4.id, agent1.id, CommentCreate(
        content="Equipment order has been placed. Asset tag: LAP-2025-0042",
        is_internal=False,
    ))
    
    # Request 5 - Open, high priority
    req5 = create_request(
        RequestCreate(
            category_id=policy_cat.id,
            subject="Urgent: Workplace harassment concern",
            description="I need to report a concern about inappropriate comments made by a colleague during a team meeting yesterday. The comments were directed at me and made me very uncomfortable. I would like to discuss this confidentially with HR.",
            priority=RequestPriority.HIGH,
        ),
        requester_id=employee2.id,
    )
    
    # Request 6 - In Progress
    req6 = create_request(
        RequestCreate(
            category_id=training_cat.id,
            subject="Request for AWS certification training",
            description="I would like to request approval for AWS Solutions Architect certification training. The course costs $2,500 and takes about 40 hours to complete. This certification would help me in my current role managing our cloud infrastructure.",
            priority=RequestPriority.LOW,
        ),
        requester_id=employee3.id,
    )
    assign_request(req6.id, agent2.id)
    update_request(req6.id, RequestUpdate(status=RequestStatus.IN_PROGRESS))
    create_comment(req6.id, agent2.id, CommentCreate(
        content="I've forwarded your request to your manager and L&D team for budget approval. Will update you once I hear back.",
        is_internal=False,
    ))


# Run seed on module load
_seed()
