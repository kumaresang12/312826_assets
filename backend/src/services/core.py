"""In-memory data store and CRUD operations for the Service Request Tracker."""

import uuid
from datetime import datetime, timedelta
from typing import Optional
import random

from src.schemas import (
    User, UserRole, UserCreate,
    Category, SubCategory,
    ServiceRequest, ServiceRequestCreate, ServiceRequestUpdate, RequestStatus, RequestPriority, SLAStatus,
    Comment, CommentCreate,
    ActivityLog,
    Attachment,
    SLARule,
    GeneralSettings, NotificationSetting, Settings,
    DashboardStats, AgentPerformance, ReportsData
)

# In-memory storage
_store: dict = {
    "users": {},
    "categories": {},
    "requests": {},
    "comments": {},
    "activity_logs": {},
    "settings": None,
    "sla_rules": {},
    "notifications": {},
}

# SLA time mapping (in hours)
SLA_TIMES = {
    RequestPriority.CRITICAL: {"response": 1, "resolution": 4},
    RequestPriority.HIGH: {"response": 4, "resolution": 24},
    RequestPriority.MEDIUM: {"response": 8, "resolution": 48},
    RequestPriority.LOW: {"response": 24, "resolution": 72},
}


def _generate_id() -> str:
    return str(uuid.uuid4())


def _generate_request_id() -> str:
    year = datetime.now().year
    num = len(_store["requests"]) + 1
    return f"REQ-{year}-{num:04d}"


def _seed():
    """Seed the in-memory store with realistic dummy data."""
    if _store["users"]:
        return  # Already seeded

    # Seed Users
    admins = [
        {"id": _generate_id(), "email": "sarah.johnson@acme.com", "name": "Sarah Johnson", "role": UserRole.ADMIN, "avatar": "", "is_active": True},
        {"id": _generate_id(), "email": "mike.chen@acme.com", "name": "Mike Chen", "role": UserRole.ADMIN, "avatar": "", "is_active": True},
        {"id": _generate_id(), "email": "lisa.park@acme.com", "name": "Lisa Park", "role": UserRole.ADMIN, "avatar": "", "is_active": True},
    ]
    agents = [
        {"id": _generate_id(), "email": "david.brown@acme.com", "name": "David Brown", "role": UserRole.AGENT, "avatar": "", "is_active": True},
        {"id": _generate_id(), "email": "emily.white@acme.com", "name": "Emily White", "role": UserRole.AGENT, "avatar": "", "is_active": True},
        {"id": _generate_id(), "email": "james.wilson@acme.com", "name": "James Wilson", "role": UserRole.AGENT, "avatar": "", "is_active": True},
        {"id": _generate_id(), "email": "maria.garcia@acme.com", "name": "Maria Garcia", "role": UserRole.AGENT, "avatar": "", "is_active": True},
        {"id": _generate_id(), "email": "tom.anderson@acme.com", "name": "Tom Anderson", "role": UserRole.AGENT, "avatar": "", "is_active": True},
    ]
    employees = [
        {"id": _generate_id(), "email": "john.doe@acme.com", "name": "John Doe", "role": UserRole.EMPLOYEE, "avatar": "", "is_active": True},
        {"id": _generate_id(), "email": "jane.smith@acme.com", "name": "Jane Smith", "role": UserRole.EMPLOYEE, "avatar": "", "is_active": True},
        {"id": _generate_id(), "email": "bob.johnson@acme.com", "name": "Bob Johnson", "role": UserRole.EMPLOYEE, "avatar": "", "is_active": True},
        {"id": _generate_id(), "email": "alice.williams@acme.com", "name": "Alice Williams", "role": UserRole.EMPLOYEE, "avatar": "", "is_active": True},
        {"id": _generate_id(), "email": "charlie.brown@acme.com", "name": "Charlie Brown", "role": UserRole.EMPLOYEE, "avatar": "", "is_active": True},
        {"id": _generate_id(), "email": "diana.ross@acme.com", "name": "Diana Ross", "role": UserRole.EMPLOYEE, "avatar": "", "is_active": True},
        {"id": _generate_id(), "email": "edward.king@acme.com", "name": "Edward King", "role": UserRole.EMPLOYEE, "avatar": "", "is_active": True},
        {"id": _generate_id(), "email": "fiona.green@acme.com", "name": "Fiona Green", "role": UserRole.EMPLOYEE, "avatar": "", "is_active": True},
        {"id": _generate_id(), "email": "george.miller@acme.com", "name": "George Miller", "role": UserRole.EMPLOYEE, "avatar": "", "is_active": True},
        {"id": _generate_id(), "email": "hannah.davis@acme.com", "name": "Hannah Davis", "role": UserRole.EMPLOYEE, "avatar": "", "is_active": True},
        {"id": _generate_id(), "email": "ivan.petrov@acme.com", "name": "Ivan Petrov", "role": UserRole.EMPLOYEE, "avatar": "", "is_active": True},
        {"id": _generate_id(), "email": "julia.martinez@acme.com", "name": "Julia Martinez", "role": UserRole.EMPLOYEE, "avatar": "", "is_active": True},
    ]
    
    all_users = admins + agents + employees
    for u in all_users:
        _store["users"][u["id"]] = User(**u)

    # Seed Categories with Subcategories
    categories_data = [
        {
            "name": "IT Support",
            "description": "Technical support and IT related issues",
            "sub_categories": ["Hardware Issue", "Software Installation", "Network/Connectivity", "Email/Communication", "Other IT"]
        },
        {
            "name": "HR Services",
            "description": "Human resources related requests",
            "sub_categories": ["Payroll Inquiry", "Benefits Question", "Time Off Request", "Policy Question", "Other HR"]
        },
        {
            "name": "Facilities",
            "description": "Office and facilities management",
            "sub_categories": ["Maintenance Request", "Room Booking", "Access/Security", "Supplies Request", "Other Facilities"]
        },
        {
            "name": "General",
            "description": "General inquiries and feedback",
            "sub_categories": ["General Inquiry", "Feedback/Suggestion"]
        },
    ]
    
    for i, cat_data in enumerate(categories_data):
        cat_id = _generate_id()
        sub_cats = [SubCategory(id=_generate_id(), name=name, is_active=True) for name in cat_data["sub_categories"]]
        cat = Category(
            id=cat_id,
            name=cat_data["name"],
            description=cat_data["description"],
            is_active=True,
            sort_order=i,
            sub_categories=sub_cats
        )
        _store["categories"][cat_id] = cat

    # Seed SLA Rules
    for priority in RequestPriority:
        sla_id = _generate_id()
        rule = SLARule(
            id=sla_id,
            priority=priority,
            response_time_hours=SLA_TIMES[priority]["response"],
            resolution_time_hours=SLA_TIMES[priority]["resolution"],
            business_hours_only=True,
            escalation_email="escalation@acme.com"
        )
        _store["sla_rules"][sla_id] = rule

    # Seed Notification Settings
    notifications_data = [
        {"name": "New Request", "description": "When a new request is created"},
        {"name": "Status Change", "description": "When request status is updated"},
        {"name": "Comment Added", "description": "When a comment is added to a request"},
        {"name": "SLA Warning", "description": "When SLA is at risk"},
        {"name": "SLA Breach", "description": "When SLA has been breached"},
    ]
    for notif_data in notifications_data:
        notif_id = _generate_id()
        _store["notifications"][notif_id] = NotificationSetting(
            id=notif_id,
            name=notif_data["name"],
            description=notif_data["description"],
            email_enabled=True,
            in_app_enabled=True
        )

    # Seed General Settings
    _store["settings"] = GeneralSettings()

    # Seed Service Requests (156 total)
    categories = list(_store["categories"].values())
    agent_users = [u for u in _store["users"].values() if u.role == UserRole.AGENT]
    employee_users = [u for u in _store["users"].values() if u.role == UserRole.EMPLOYEE]
    
    # Status distribution: New (12), Assigned (18), In Progress (34), Pending (8), Resolved (52), Closed (32)
    status_counts = {
        RequestStatus.NEW: 12,
        RequestStatus.ASSIGNED: 18,
        RequestStatus.IN_PROGRESS: 34,
        RequestStatus.PENDING: 8,
        RequestStatus.RESOLVED: 52,
        RequestStatus.CLOSED: 32,
    }
    
    # Priority distribution: Critical (8), High (28), Medium (76), Low (44)
    priority_weights = {
        RequestPriority.CRITICAL: 8,
        RequestPriority.HIGH: 28,
        RequestPriority.MEDIUM: 76,
        RequestPriority.LOW: 44,
    }
    priorities = []
    for p, count in priority_weights.items():
        priorities.extend([p] * count)
    random.shuffle(priorities)
    
    # SLA distribution: 70% On Track, 20% At Risk, 10% Breached
    sla_weights = [SLAStatus.ON_TRACK] * 70 + [SLAStatus.AT_RISK] * 20 + [SLAStatus.BREACHED] * 10
    
    request_titles = [
        "Cannot connect to VPN from home",
        "Need Microsoft Office installation",
        "Printer not working on 3rd floor",
        "Request for new laptop",
        "Email not syncing on mobile",
        "Wi-Fi connection issues in conference room",
        "Software license renewal needed",
        "Request new monitor",
        "Password reset for system account",
        "Install Adobe Creative Suite",
        "Keyboard not responding",
        "Mouse replacement needed",
        "Payroll inquiry for overtime",
        "Benefits enrollment question",
        "Time off request for vacation",
        "Policy question about remote work",
        "Update direct deposit information",
        "Request for salary statement",
        "Conference room booking for Q3 meeting",
        "AC not working in office area",
        "Light bulb replacement needed",
        "Request office supplies",
        "Building access card issue",
        "Parking pass request",
        "Desk chair replacement",
        "General inquiry about company policies",
        "Feedback on new cafeteria menu",
        "Suggestion for team building activity",
        "Network slow in building B",
        "Cannot access shared drive",
    ]
    
    request_idx = 0
    now = datetime.now()
    
    for status, count in status_counts.items():
        for _ in range(count):
            if request_idx >= len(priorities):
                break
                
            priority = priorities[request_idx]
            category = random.choice(categories)
            sub_cat = random.choice(category.sub_categories)
            submitter = random.choice(employee_users)
            
            # Assign agent for non-new requests
            assignee = None
            if status != RequestStatus.NEW:
                assignee = random.choice(agent_users)
            
            # Create timestamps
            days_ago = random.randint(0, 90)
            created_at = now - timedelta(days=days_ago, hours=random.randint(0, 23), minutes=random.randint(0, 59))
            updated_at = created_at + timedelta(hours=random.randint(1, 48))
            
            # Resolved time
            resolved_at = None
            if status in [RequestStatus.RESOLVED, RequestStatus.CLOSED]:
                resolved_at = updated_at + timedelta(hours=random.randint(1, 72))
            
            # SLA deadlines
            sla_times = SLA_TIMES[priority]
            sla_response_deadline = created_at + timedelta(hours=sla_times["response"])
            sla_resolution_deadline = created_at + timedelta(hours=sla_times["resolution"])
            sla_status = random.choice(sla_weights)
            
            title = random.choice(request_titles)
            req_id = _generate_request_id()
            
            request = ServiceRequest(
                id=req_id,
                title=title,
                description=f"This is a detailed description for the request: {title}. The user is experiencing issues that need to be addressed promptly. Please review and take appropriate action.",
                category=category.name,
                sub_category=sub_cat.name,
                priority=priority,
                status=status,
                submitter=submitter,
                assignee=assignee,
                attachments=[],
                due_date=created_at + timedelta(days=7),
                sla_response_deadline=sla_response_deadline,
                sla_resolution_deadline=sla_resolution_deadline,
                sla_status=sla_status,
                created_at=created_at,
                updated_at=updated_at,
                resolved_at=resolved_at,
            )
            _store["requests"][req_id] = request
            
            # Add activity log for creation
            log_id = _generate_id()
            _store["activity_logs"][log_id] = ActivityLog(
                id=log_id,
                request_id=req_id,
                action="Request created",
                actor=submitter,
                details={"status": status.value},
                created_at=created_at
            )
            
            # Add some comments
            if random.random() > 0.5:
                comment_id = _generate_id()
                comment_author = assignee if assignee else random.choice(agent_users)
                _store["comments"][comment_id] = Comment(
                    id=comment_id,
                    request_id=req_id,
                    author=comment_author,
                    content="I am looking into this issue and will update you shortly.",
                    is_internal=False,
                    created_at=created_at + timedelta(hours=2)
                )
                
                # Add internal note sometimes
                if random.random() > 0.7:
                    note_id = _generate_id()
                    _store["comments"][note_id] = Comment(
                        id=note_id,
                        request_id=req_id,
                        author=comment_author,
                        content="Internal note: Checked inventory, waiting for parts.",
                        is_internal=True,
                        created_at=created_at + timedelta(hours=3)
                    )
            
            request_idx += 1


# --- User CRUD ---
def get_users() -> list[User]:
    return list(_store["users"].values())


def get_user_by_id(user_id: str) -> Optional[User]:
    return _store["users"].get(user_id)


def get_user_by_email(email: str) -> Optional[User]:
    for user in _store["users"].values():
        if user.email == email:
            return user
    return None


def create_user(data: UserCreate) -> User:
    user_id = _generate_id()
    user = User(id=user_id, **data.model_dump())
    _store["users"][user_id] = user
    return user


def update_user(user_id: str, updates: dict) -> Optional[User]:
    user = _store["users"].get(user_id)
    if not user:
        return None
    updated = user.model_copy(update=updates)
    _store["users"][user_id] = updated
    return updated


# --- Category CRUD ---
def get_categories() -> list[Category]:
    return sorted(_store["categories"].values(), key=lambda c: c.sort_order)


def get_category_by_id(cat_id: str) -> Optional[Category]:
    return _store["categories"].get(cat_id)


def create_category(name: str, description: str = "", sub_categories: list[str] = None) -> Category:
    cat_id = _generate_id()
    sub_cats = []
    if sub_categories:
        sub_cats = [SubCategory(id=_generate_id(), name=n, is_active=True) for n in sub_categories]
    cat = Category(
        id=cat_id,
        name=name,
        description=description,
        is_active=True,
        sort_order=len(_store["categories"]),
        sub_categories=sub_cats
    )
    _store["categories"][cat_id] = cat
    return cat


def update_category(cat_id: str, updates: dict) -> Optional[Category]:
    cat = _store["categories"].get(cat_id)
    if not cat:
        return None
    updated = cat.model_copy(update=updates)
    _store["categories"][cat_id] = updated
    return updated


def delete_category(cat_id: str) -> bool:
    if cat_id in _store["categories"]:
        del _store["categories"][cat_id]
        return True
    return False


# --- Service Request CRUD ---
def get_requests(
    status: Optional[list[RequestStatus]] = None,
    priority: Optional[list[RequestPriority]] = None,
    category: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    per_page: int = 10,
    sort_by: str = "created_at",
    sort_order: str = "desc"
) -> tuple[list[ServiceRequest], int]:
    requests = list(_store["requests"].values())
    
    # Filter by status
    if status:
        requests = [r for r in requests if r.status in status]
    
    # Filter by priority
    if priority:
        requests = [r for r in requests if r.priority in priority]
    
    # Filter by category
    if category:
        requests = [r for r in requests if r.category == category]
    
    # Search
    if search:
        search_lower = search.lower()
        requests = [r for r in requests if 
                    search_lower in r.id.lower() or
                    search_lower in r.title.lower() or
                    search_lower in r.description.lower() or
                    search_lower in r.submitter.name.lower()]
    
    # Sort
    reverse = sort_order == "desc"
    if hasattr(requests[0] if requests else ServiceRequest, sort_by):
        requests = sorted(requests, key=lambda r: getattr(r, sort_by, ""), reverse=reverse)
    
    total = len(requests)
    
    # Paginate
    start = (page - 1) * per_page
    end = start + per_page
    requests = requests[start:end]
    
    return requests, total


def get_request_by_id(req_id: str) -> Optional[ServiceRequest]:
    return _store["requests"].get(req_id)


def create_request(data: ServiceRequestCreate, submitter: User) -> ServiceRequest:
    req_id = _generate_request_id()
    now = datetime.now()
    
    sla_times = SLA_TIMES[data.priority]
    
    assignee = None
    if data.assignee_id:
        assignee = get_user_by_id(data.assignee_id)
    
    request = ServiceRequest(
        id=req_id,
        title=data.title,
        description=data.description,
        category=data.category,
        sub_category=data.sub_category,
        priority=data.priority,
        status=RequestStatus.NEW,
        submitter=submitter,
        assignee=assignee,
        attachments=[],
        due_date=data.due_date or (now + timedelta(days=7)),
        sla_response_deadline=now + timedelta(hours=sla_times["response"]),
        sla_resolution_deadline=now + timedelta(hours=sla_times["resolution"]),
        sla_status=SLAStatus.ON_TRACK,
        created_at=now,
        updated_at=now,
        resolved_at=None
    )
    _store["requests"][req_id] = request
    
    # Add activity log
    log_id = _generate_id()
    _store["activity_logs"][log_id] = ActivityLog(
        id=log_id,
        request_id=req_id,
        action="Request created",
        actor=submitter,
        details={},
        created_at=now
    )
    
    return request


def update_request(req_id: str, updates: ServiceRequestUpdate, actor: User) -> Optional[ServiceRequest]:
    request = _store["requests"].get(req_id)
    if not request:
        return None
    
    now = datetime.now()
    update_dict = updates.model_dump(exclude_unset=True)
    
    # Handle assignee
    if "assignee_id" in update_dict:
        assignee_id = update_dict.pop("assignee_id")
        if assignee_id:
            update_dict["assignee"] = get_user_by_id(assignee_id)
        else:
            update_dict["assignee"] = None
    
    # Track status change
    old_status = request.status
    if "status" in update_dict:
        new_status = update_dict["status"]
        if new_status in [RequestStatus.RESOLVED, RequestStatus.CLOSED]:
            update_dict["resolved_at"] = now
        
        # Add activity log for status change
        if old_status != new_status:
            log_id = _generate_id()
            _store["activity_logs"][log_id] = ActivityLog(
                id=log_id,
                request_id=req_id,
                action=f"Status changed from {old_status.value} to {new_status.value}",
                actor=actor,
                details={"old_status": old_status.value, "new_status": new_status.value},
                created_at=now
            )
    
    update_dict["updated_at"] = now
    updated = request.model_copy(update=update_dict)
    _store["requests"][req_id] = updated
    return updated


def bulk_update_requests(req_ids: list[str], updates: ServiceRequestUpdate, actor: User) -> list[ServiceRequest]:
    updated = []
    for req_id in req_ids:
        result = update_request(req_id, updates, actor)
        if result:
            updated.append(result)
    return updated


# --- Comment CRUD ---
def get_comments_for_request(req_id: str, include_internal: bool = True) -> list[Comment]:
    comments = [c for c in _store["comments"].values() if c.request_id == req_id]
    if not include_internal:
        comments = [c for c in comments if not c.is_internal]
    return sorted(comments, key=lambda c: c.created_at, reverse=True)


def create_comment(req_id: str, data: CommentCreate, author: User) -> Comment:
    comment_id = _generate_id()
    now = datetime.now()
    
    comment = Comment(
        id=comment_id,
        request_id=req_id,
        author=author,
        content=data.content,
        is_internal=data.is_internal,
        created_at=now
    )
    _store["comments"][comment_id] = comment
    
    # Update request timestamp
    request = _store["requests"].get(req_id)
    if request:
        _store["requests"][req_id] = request.model_copy(update={"updated_at": now})
    
    # Add activity log
    log_id = _generate_id()
    _store["activity_logs"][log_id] = ActivityLog(
        id=log_id,
        request_id=req_id,
        action="Comment added" if not data.is_internal else "Internal note added",
        actor=author,
        details={},
        created_at=now
    )
    
    return comment


# --- Activity Log ---
def get_activity_logs_for_request(req_id: str) -> list[ActivityLog]:
    logs = [log for log in _store["activity_logs"].values() if log.request_id == req_id]
    return sorted(logs, key=lambda l: l.created_at, reverse=True)


# --- Dashboard Stats ---
def get_dashboard_stats() -> DashboardStats:
    requests = list(_store["requests"].values())
    
    total = len(requests)
    open_statuses = [RequestStatus.NEW, RequestStatus.ASSIGNED, RequestStatus.IN_PROGRESS, RequestStatus.PENDING]
    resolved_statuses = [RequestStatus.RESOLVED, RequestStatus.CLOSED]
    
    open_count = sum(1 for r in requests if r.status in open_statuses)
    resolved_count = sum(1 for r in requests if r.status in resolved_statuses)
    
    # Calculate avg resolution time
    resolved_requests = [r for r in requests if r.resolved_at]
    if resolved_requests:
        total_hours = sum((r.resolved_at - r.created_at).total_seconds() / 3600 for r in resolved_requests)
        avg_resolution = total_hours / len(resolved_requests)
    else:
        avg_resolution = 0.0
    
    # Status distribution
    status_dist = {}
    for status in RequestStatus:
        status_dist[status.value] = sum(1 for r in requests if r.status == status)
    
    # Priority distribution
    priority_dist = {}
    for priority in RequestPriority:
        priority_dist[priority.value] = sum(1 for r in requests if r.priority == priority)
    
    # Requests by day (last 7 days)
    now = datetime.now()
    requests_by_day = []
    for i in range(6, -1, -1):
        day = now - timedelta(days=i)
        day_start = day.replace(hour=0, minute=0, second=0, microsecond=0)
        day_end = day_start + timedelta(days=1)
        
        new_count = sum(1 for r in requests if day_start <= r.created_at < day_end)
        resolved_count_day = sum(1 for r in requests if r.resolved_at and day_start <= r.resolved_at < day_end)
        
        requests_by_day.append({
            "date": day_start.strftime("%Y-%m-%d"),
            "label": day_start.strftime("%a"),
            "new": new_count,
            "resolved": resolved_count_day
        })
    
    return DashboardStats(
        total_requests=total,
        open_requests=open_count,
        resolved_requests=resolved_count,
        avg_resolution_time=round(avg_resolution, 1),
        status_distribution=status_dist,
        priority_distribution=priority_dist,
        requests_by_day=requests_by_day
    )


# --- Reports Data ---
def get_reports_data(start_date: Optional[datetime] = None, end_date: Optional[datetime] = None) -> ReportsData:
    requests = list(_store["requests"].values())
    
    # Filter by date range
    if start_date:
        requests = [r for r in requests if r.created_at >= start_date]
    if end_date:
        requests = [r for r in requests if r.created_at <= end_date]
    
    total = len(requests)
    
    # Avg resolution time
    resolved = [r for r in requests if r.resolved_at]
    avg_resolution = 0.0
    if resolved:
        total_hours = sum((r.resolved_at - r.created_at).total_seconds() / 3600 for r in resolved)
        avg_resolution = round(total_hours / len(resolved), 1)
    
    # First response time (approximation - using 2 hours as placeholder)
    first_response = 2.5
    
    # SLA compliance
    sla_on_track = sum(1 for r in requests if r.sla_status == SLAStatus.ON_TRACK)
    sla_compliance = round((sla_on_track / total * 100) if total > 0 else 0, 1)
    
    # Volume by week
    volume_by_week = []
    now = datetime.now()
    for i in range(11, -1, -1):
        week_start = now - timedelta(weeks=i)
        week_end = week_start + timedelta(weeks=1)
        week_requests = [r for r in requests if week_start <= r.created_at < week_end]
        
        critical = sum(1 for r in week_requests if r.priority == RequestPriority.CRITICAL)
        high = sum(1 for r in week_requests if r.priority == RequestPriority.HIGH)
        medium = sum(1 for r in week_requests if r.priority == RequestPriority.MEDIUM)
        low = sum(1 for r in week_requests if r.priority == RequestPriority.LOW)
        
        volume_by_week.append({
            "week": f"W{12-i}",
            "critical": critical,
            "high": high,
            "medium": medium,
            "low": low,
            "total": len(week_requests)
        })
    
    # Requests by category
    category_counts = {}
    for r in requests:
        category_counts[r.category] = category_counts.get(r.category, 0) + 1
    
    sorted_cats = sorted(category_counts.items(), key=lambda x: x[1], reverse=True)
    requests_by_category = [{"name": name, "value": count} for name, count in sorted_cats[:5]]
    if len(sorted_cats) > 5:
        other_count = sum(count for _, count in sorted_cats[5:])
        requests_by_category.append({"name": "Other", "value": other_count})
    
    # Resolution time trend
    resolution_trend = []
    for i in range(29, -1, -1):
        day = now - timedelta(days=i)
        day_start = day.replace(hour=0, minute=0, second=0, microsecond=0)
        day_end = day_start + timedelta(days=1)
        
        day_resolved = [r for r in requests if r.resolved_at and day_start <= r.resolved_at < day_end]
        if day_resolved:
            avg_hours = sum((r.resolved_at - r.created_at).total_seconds() / 3600 for r in day_resolved) / len(day_resolved)
        else:
            avg_hours = 0
        
        resolution_trend.append({
            "date": day_start.strftime("%Y-%m-%d"),
            "hours": round(avg_hours, 1)
        })
    
    # Agent performance
    agent_performance = []
    agents = [u for u in _store["users"].values() if u.role == UserRole.AGENT]
    
    for agent in agents:
        agent_requests = [r for r in requests if r.assignee and r.assignee.id == agent.id]
        assigned = len(agent_requests)
        agent_resolved = [r for r in agent_requests if r.resolved_at]
        resolved_count = len(agent_resolved)
        
        if agent_resolved:
            avg_hours = sum((r.resolved_at - r.created_at).total_seconds() / 3600 for r in agent_resolved) / len(agent_resolved)
        else:
            avg_hours = 0
        
        agent_sla_ok = sum(1 for r in agent_requests if r.sla_status == SLAStatus.ON_TRACK)
        sla_pct = round((agent_sla_ok / assigned * 100) if assigned > 0 else 0, 1)
        
        agent_performance.append(AgentPerformance(
            agent=agent,
            assigned=assigned,
            resolved=resolved_count,
            avg_resolution_hours=round(avg_hours, 1),
            sla_compliance=sla_pct,
            satisfaction=round(random.uniform(3.5, 5.0), 1)
        ))
    
    return ReportsData(
        total_requests=total,
        avg_resolution_time=avg_resolution,
        first_response_time=first_response,
        sla_compliance=sla_compliance,
        volume_by_week=volume_by_week,
        requests_by_category=requests_by_category,
        resolution_time_trend=resolution_trend,
        agent_performance=agent_performance
    )


# --- Settings ---
def get_settings() -> Settings:
    return Settings(
        general=_store["settings"] or GeneralSettings(),
        sla_rules=list(_store["sla_rules"].values()),
        notifications=list(_store["notifications"].values())
    )


def update_general_settings(updates: dict) -> GeneralSettings:
    current = _store["settings"] or GeneralSettings()
    updated = current.model_copy(update=updates)
    _store["settings"] = updated
    return updated


def update_sla_rule(rule_id: str, updates: dict) -> Optional[SLARule]:
    rule = _store["sla_rules"].get(rule_id)
    if not rule:
        return None
    updated = rule.model_copy(update=updates)
    _store["sla_rules"][rule_id] = updated
    return updated


def update_notification(notif_id: str, updates: dict) -> Optional[NotificationSetting]:
    notif = _store["notifications"].get(notif_id)
    if not notif:
        return None
    updated = notif.model_copy(update=updates)
    _store["notifications"][notif_id] = updated
    return updated


# Initialize seed data
_seed()
