"""In-memory store and CRUD operations for Service Request Tracker."""

import uuid
from datetime import datetime, timedelta
from typing import Optional

from src.schemas import (
    ActivityLog,
    ActivityType,
    AgentPerformance,
    Attachment,
    BulkActionResult,
    Category,
    Comment,
    CommentType,
    KPISummary,
    NotificationPreference,
    NotificationSettings,
    OrganizationSettings,
    Priority,
    RequestsByCategory,
    RequestStatus,
    RequestTrend,
    ServiceRequest,
    ServiceRequestDetail,
    SLARule,
    SLAStatus,
    SubCategory,
    User,
    UserRole,
    UserStatus,
)

# =====================
# In-Memory Store
# =====================

_store: dict = {
    "users": {},
    "categories": {},
    "sub_categories": {},
    "requests": {},
    "comments": {},
    "attachments": {},
    "activity_logs": {},
    "sla_rules": {},
    "organization_settings": None,
    "notification_settings": {},
    "ticket_counter": 0,
}


def _generate_id() -> str:
    return str(uuid.uuid4())


def _generate_ticket_id() -> str:
    _store["ticket_counter"] += 1
    year = datetime.now().year
    return f"REQ-{year}-{_store['ticket_counter']:06d}"


def _now() -> datetime:
    return datetime.utcnow()


# =====================
# User Operations
# =====================

def get_user(user_id: str) -> Optional[User]:
    return _store["users"].get(user_id)


def get_user_by_email(email: str) -> Optional[User]:
    for user in _store["users"].values():
        if user.email == email:
            return user
    return None


def get_all_users(
    role: Optional[UserRole] = None,
    status: Optional[UserStatus] = None,
    search: Optional[str] = None,
) -> list[User]:
    users = list(_store["users"].values())
    if role:
        users = [u for u in users if u.role == role]
    if status:
        users = [u for u in users if u.status == status]
    if search:
        search_lower = search.lower()
        users = [u for u in users if search_lower in u.name.lower() or search_lower in u.email.lower()]
    return users


def get_agents() -> list[User]:
    return [u for u in _store["users"].values() if u.role in [UserRole.AGENT, UserRole.ADMIN]]


def create_user(
    email: str,
    name: str,
    password: str,
    role: UserRole = UserRole.EMPLOYEE,
    status: UserStatus = UserStatus.ACTIVE,
    department: Optional[str] = None,
) -> User:
    user_id = _generate_id()
    user = User(
        id=user_id,
        email=email,
        name=name,
        role=role,
        status=status,
        department=department,
        created_at=_now(),
        last_active=_now(),
    )
    _store["users"][user_id] = user
    # Store password separately (in real app would hash)
    _store.setdefault("passwords", {})[user_id] = password
    return user


def update_user(user_id: str, **kwargs) -> Optional[User]:
    user = _store["users"].get(user_id)
    if not user:
        return None
    user_dict = user.model_dump()
    user_dict.update({k: v for k, v in kwargs.items() if v is not None})
    updated_user = User(**user_dict)
    _store["users"][user_id] = updated_user
    return updated_user


def delete_user(user_id: str) -> bool:
    if user_id in _store["users"]:
        del _store["users"][user_id]
        _store.get("passwords", {}).pop(user_id, None)
        return True
    return False


def authenticate_user(email: str, password: str, role: UserRole) -> Optional[User]:
    user = get_user_by_email(email)
    if not user:
        return None
    stored_password = _store.get("passwords", {}).get(user.id)
    if stored_password != password:
        return None
    if user.role != role:
        return None
    if user.status != UserStatus.ACTIVE:
        return None
    # Update last active
    update_user(user.id, last_active=_now())
    return user


# =====================
# Category Operations
# =====================

def get_category(category_id: str) -> Optional[Category]:
    cat = _store["categories"].get(category_id)
    if cat:
        # Attach sub-categories
        subs = [s for s in _store["sub_categories"].values() if s.category_id == category_id]
        return Category(**{**cat.model_dump(), "sub_categories": subs})
    return None


def get_all_categories(include_inactive: bool = False) -> list[Category]:
    categories = []
    for cat in _store["categories"].values():
        if not include_inactive and not cat.is_active:
            continue
        subs = [s for s in _store["sub_categories"].values() if s.category_id == cat.id]
        if not include_inactive:
            subs = [s for s in subs if s.is_active]
        categories.append(Category(**{**cat.model_dump(), "sub_categories": subs}))
    return categories


def create_category(name: str, description: Optional[str] = None, icon: Optional[str] = None) -> Category:
    cat_id = _generate_id()
    cat = Category(id=cat_id, name=name, description=description, icon=icon, sub_categories=[])
    _store["categories"][cat_id] = cat
    return cat


def update_category(category_id: str, **kwargs) -> Optional[Category]:
    cat = _store["categories"].get(category_id)
    if not cat:
        return None
    cat_dict = cat.model_dump()
    cat_dict.update({k: v for k, v in kwargs.items() if v is not None})
    updated_cat = Category(**cat_dict)
    _store["categories"][category_id] = updated_cat
    return get_category(category_id)


def delete_category(category_id: str) -> bool:
    # Check if any requests use this category
    for req in _store["requests"].values():
        if req.category_id == category_id:
            return False
    if category_id in _store["categories"]:
        del _store["categories"][category_id]
        # Delete sub-categories
        to_delete = [k for k, v in _store["sub_categories"].items() if v.category_id == category_id]
        for key in to_delete:
            del _store["sub_categories"][key]
        return True
    return False


def create_sub_category(category_id: str, name: str, description: Optional[str] = None) -> Optional[SubCategory]:
    if category_id not in _store["categories"]:
        return None
    sub_id = _generate_id()
    sub = SubCategory(id=sub_id, category_id=category_id, name=name, description=description)
    _store["sub_categories"][sub_id] = sub
    return sub


def update_sub_category(sub_id: str, **kwargs) -> Optional[SubCategory]:
    sub = _store["sub_categories"].get(sub_id)
    if not sub:
        return None
    sub_dict = sub.model_dump()
    sub_dict.update({k: v for k, v in kwargs.items() if v is not None})
    updated_sub = SubCategory(**sub_dict)
    _store["sub_categories"][sub_id] = updated_sub
    return updated_sub


def delete_sub_category(sub_id: str) -> bool:
    if sub_id in _store["sub_categories"]:
        del _store["sub_categories"][sub_id]
        return True
    return False


# =====================
# SLA Rule Operations
# =====================

def get_sla_rules() -> list[SLARule]:
    return list(_store["sla_rules"].values())


def get_sla_rule_by_priority(priority: Priority) -> Optional[SLARule]:
    for rule in _store["sla_rules"].values():
        if rule.priority == priority:
            return rule
    return None


def update_sla_rule(rule_id: str, **kwargs) -> Optional[SLARule]:
    rule = _store["sla_rules"].get(rule_id)
    if not rule:
        return None
    rule_dict = rule.model_dump()
    rule_dict.update({k: v for k, v in kwargs.items() if v is not None})
    updated_rule = SLARule(**rule_dict)
    _store["sla_rules"][rule_id] = updated_rule
    return updated_rule


# =====================
# Service Request Operations
# =====================

def _calculate_sla_status(request: ServiceRequest) -> tuple[SLAStatus, Optional[int], Optional[int]]:
    rule = get_sla_rule_by_priority(request.priority)
    if not rule:
        return SLAStatus.ON_TRACK, None, None
    
    now = _now()
    created = request.created_at
    
    # Response SLA
    response_deadline = created + timedelta(hours=rule.first_response_hours)
    if request.first_response_at:
        response_remaining = None
    else:
        response_remaining = int((response_deadline - now).total_seconds() / 60)
    
    # Resolution SLA
    resolution_deadline = created + timedelta(hours=rule.resolution_hours)
    if request.resolved_at:
        resolution_remaining = None
    else:
        resolution_remaining = int((resolution_deadline - now).total_seconds() / 60)
    
    # Determine status
    if request.resolved_at:
        if request.resolved_at <= resolution_deadline:
            return SLAStatus.ON_TRACK, response_remaining, resolution_remaining
        else:
            return SLAStatus.BREACHED, response_remaining, resolution_remaining
    
    if resolution_remaining is not None:
        total_minutes = rule.resolution_hours * 60
        if resolution_remaining <= 0:
            return SLAStatus.BREACHED, response_remaining, resolution_remaining
        elif resolution_remaining <= total_minutes * 0.25:
            return SLAStatus.AT_RISK, response_remaining, resolution_remaining
    
    return SLAStatus.ON_TRACK, response_remaining, resolution_remaining


def get_request(request_id: str) -> Optional[ServiceRequest]:
    req = _store["requests"].get(request_id)
    if req:
        sla_status, response_remaining, resolution_remaining = _calculate_sla_status(req)
        return ServiceRequest(**{
            **req.model_dump(),
            "sla_status": sla_status,
            "response_sla_remaining": response_remaining,
            "resolution_sla_remaining": resolution_remaining,
        })
    return None


def get_request_detail(request_id: str) -> Optional[ServiceRequestDetail]:
    req = get_request(request_id)
    if not req:
        return None
    
    comments = [c for c in _store["comments"].values() if c.request_id == request_id]
    comments.sort(key=lambda x: x.created_at)
    
    attachments = [a for a in _store["attachments"].values() if a.request_id == request_id]
    
    activities = [a for a in _store["activity_logs"].values() if a.request_id == request_id]
    activities.sort(key=lambda x: x.created_at, reverse=True)
    
    return ServiceRequestDetail(**{
        **req.model_dump(),
        "comments": comments,
        "attachments": attachments,
        "activity_log": activities,
    })


def get_all_requests(
    user_id: Optional[str] = None,
    user_role: Optional[UserRole] = None,
    status: Optional[list[RequestStatus]] = None,
    priority: Optional[list[Priority]] = None,
    category_id: Optional[str] = None,
    assignee_id: Optional[str] = None,
    search: Optional[str] = None,
    created_from: Optional[datetime] = None,
    created_to: Optional[datetime] = None,
    page: int = 1,
    page_size: int = 25,
    sort_by: str = "created_at",
    sort_desc: bool = True,
) -> tuple[list[ServiceRequest], int]:
    requests = list(_store["requests"].values())
    
    # Filter by user if employee
    if user_role == UserRole.EMPLOYEE and user_id:
        requests = [r for r in requests if r.created_by == user_id]
    
    # Filter by status
    if status:
        requests = [r for r in requests if r.status in status]
    
    # Filter by priority
    if priority:
        requests = [r for r in requests if r.priority in priority]
    
    # Filter by category
    if category_id:
        requests = [r for r in requests if r.category_id == category_id]
    
    # Filter by assignee
    if assignee_id:
        requests = [r for r in requests if r.assignee_id == assignee_id]
    
    # Filter by date range
    if created_from:
        requests = [r for r in requests if r.created_at >= created_from]
    if created_to:
        requests = [r for r in requests if r.created_at <= created_to]
    
    # Search
    if search:
        search_lower = search.lower()
        requests = [
            r for r in requests
            if search_lower in r.ticket_id.lower()
            or search_lower in r.title.lower()
            or search_lower in r.description.lower()
        ]
    
    # Sort
    reverse = sort_desc
    if sort_by == "created_at":
        requests.sort(key=lambda x: x.created_at, reverse=reverse)
    elif sort_by == "updated_at":
        requests.sort(key=lambda x: x.updated_at, reverse=reverse)
    elif sort_by == "priority":
        priority_order = {Priority.CRITICAL: 0, Priority.HIGH: 1, Priority.MEDIUM: 2, Priority.LOW: 3}
        requests.sort(key=lambda x: priority_order.get(x.priority, 99), reverse=reverse)
    elif sort_by == "status":
        requests.sort(key=lambda x: x.status.value, reverse=reverse)
    elif sort_by == "title":
        requests.sort(key=lambda x: x.title.lower(), reverse=reverse)
    
    total = len(requests)
    
    # Paginate
    start = (page - 1) * page_size
    end = start + page_size
    paginated = requests[start:end]
    
    # Calculate SLA status for each
    result = []
    for req in paginated:
        sla_status, response_remaining, resolution_remaining = _calculate_sla_status(req)
        result.append(ServiceRequest(**{
            **req.model_dump(),
            "sla_status": sla_status,
            "response_sla_remaining": response_remaining,
            "resolution_sla_remaining": resolution_remaining,
        }))
    
    return result, total


def create_request(
    title: str,
    category_id: str,
    priority: Priority,
    description: str,
    created_by: str,
    sub_category_id: Optional[str] = None,
    due_date: Optional[datetime] = None,
    preferred_assignee_id: Optional[str] = None,
) -> ServiceRequest:
    request_id = _generate_id()
    ticket_id = _generate_ticket_id()
    
    creator = get_user(created_by)
    category = _store["categories"].get(category_id)
    sub_category = _store["sub_categories"].get(sub_category_id) if sub_category_id else None
    assignee = get_user(preferred_assignee_id) if preferred_assignee_id else None
    
    now = _now()
    req = ServiceRequest(
        id=request_id,
        ticket_id=ticket_id,
        title=title,
        category_id=category_id,
        category_name=category.name if category else "Unknown",
        sub_category_id=sub_category_id,
        sub_category_name=sub_category.name if sub_category else None,
        priority=priority,
        description=description,
        status=RequestStatus.NEW,
        created_by=created_by,
        created_by_name=creator.name if creator else "Unknown",
        assignee_id=preferred_assignee_id,
        assignee_name=assignee.name if assignee else None,
        due_date=due_date,
        created_at=now,
        updated_at=now,
    )
    _store["requests"][request_id] = req
    
    # Create activity log
    _create_activity_log(request_id, created_by, ActivityType.CREATED, "Request created")
    
    return req


def update_request(request_id: str, user_id: str, **kwargs) -> Optional[ServiceRequest]:
    req = _store["requests"].get(request_id)
    if not req:
        return None
    
    user = get_user(user_id)
    req_dict = req.model_dump()
    old_values = {}
    
    for key, value in kwargs.items():
        if value is not None and key in req_dict:
            old_values[key] = req_dict[key]
            req_dict[key] = value
    
    # Update category/sub-category names if changed
    if "category_id" in kwargs and kwargs["category_id"]:
        cat = _store["categories"].get(kwargs["category_id"])
        req_dict["category_name"] = cat.name if cat else "Unknown"
    
    if "sub_category_id" in kwargs:
        if kwargs["sub_category_id"]:
            sub = _store["sub_categories"].get(kwargs["sub_category_id"])
            req_dict["sub_category_name"] = sub.name if sub else None
        else:
            req_dict["sub_category_name"] = None
    
    if "assignee_id" in kwargs:
        if kwargs["assignee_id"]:
            assignee = get_user(kwargs["assignee_id"])
            req_dict["assignee_name"] = assignee.name if assignee else None
        else:
            req_dict["assignee_name"] = None
    
    req_dict["updated_at"] = _now()
    
    # Track resolved time
    if "status" in kwargs:
        if kwargs["status"] == RequestStatus.RESOLVED and not req.resolved_at:
            req_dict["resolved_at"] = _now()
        elif kwargs["status"] not in [RequestStatus.RESOLVED, RequestStatus.CLOSED] and req.resolved_at:
            req_dict["resolved_at"] = None
    
    updated_req = ServiceRequest(**req_dict)
    _store["requests"][request_id] = updated_req
    
    # Create activity logs
    if "status" in kwargs and kwargs["status"] != old_values.get("status"):
        _create_activity_log(
            request_id, user_id, ActivityType.STATUS_CHANGED,
            f"Status changed from {old_values.get('status', 'none')} to {kwargs['status']}",
            str(old_values.get("status")), str(kwargs["status"])
        )
    
    if "priority" in kwargs and kwargs["priority"] != old_values.get("priority"):
        _create_activity_log(
            request_id, user_id, ActivityType.PRIORITY_CHANGED,
            f"Priority changed from {old_values.get('priority', 'none')} to {kwargs['priority']}",
            str(old_values.get("priority")), str(kwargs["priority"])
        )
    
    if "assignee_id" in kwargs and kwargs["assignee_id"] != old_values.get("assignee_id"):
        old_assignee = get_user(old_values.get("assignee_id")) if old_values.get("assignee_id") else None
        new_assignee = get_user(kwargs["assignee_id"]) if kwargs["assignee_id"] else None
        activity_type = ActivityType.REASSIGNED if old_assignee else ActivityType.ASSIGNED
        _create_activity_log(
            request_id, user_id, activity_type,
            f"Assigned to {new_assignee.name if new_assignee else 'Unassigned'}",
            old_assignee.name if old_assignee else None,
            new_assignee.name if new_assignee else None
        )
    
    return get_request(request_id)


def bulk_update_status(request_ids: list[str], status: RequestStatus, user_id: str) -> BulkActionResult:
    success = 0
    failed = []
    for rid in request_ids:
        result = update_request(rid, user_id, status=status)
        if result:
            success += 1
        else:
            failed.append(rid)
    return BulkActionResult(success_count=success, failure_count=len(failed), failed_ids=failed)


def bulk_assign(request_ids: list[str], assignee_id: str, user_id: str) -> BulkActionResult:
    success = 0
    failed = []
    for rid in request_ids:
        result = update_request(rid, user_id, assignee_id=assignee_id)
        if result:
            success += 1
        else:
            failed.append(rid)
    return BulkActionResult(success_count=success, failure_count=len(failed), failed_ids=failed)


def bulk_update_priority(request_ids: list[str], priority: Priority, user_id: str) -> BulkActionResult:
    success = 0
    failed = []
    for rid in request_ids:
        result = update_request(rid, user_id, priority=priority)
        if result:
            success += 1
        else:
            failed.append(rid)
    return BulkActionResult(success_count=success, failure_count=len(failed), failed_ids=failed)


# =====================
# Comment Operations
# =====================

def create_comment(
    request_id: str,
    author_id: str,
    content: str,
    comment_type: CommentType = CommentType.PUBLIC,
) -> Optional[Comment]:
    req = _store["requests"].get(request_id)
    if not req:
        return None
    
    author = get_user(author_id)
    if not author:
        return None
    
    comment_id = _generate_id()
    comment = Comment(
        id=comment_id,
        request_id=request_id,
        author_id=author_id,
        author_name=author.name,
        author_avatar=author.avatar_url,
        content=content,
        comment_type=comment_type,
        created_at=_now(),
    )
    _store["comments"][comment_id] = comment
    
    # Update first response time if this is the first agent/admin response
    if author.role in [UserRole.AGENT, UserRole.ADMIN] and not req.first_response_at:
        update_request(request_id, author_id, first_response_at=_now())
    
    # Update request updated_at
    req_dict = req.model_dump()
    req_dict["updated_at"] = _now()
    _store["requests"][request_id] = ServiceRequest(**req_dict)
    
    _create_activity_log(request_id, author_id, ActivityType.COMMENT_ADDED, "Comment added")
    
    return comment


def get_comments(request_id: str, include_internal: bool = True) -> list[Comment]:
    comments = [c for c in _store["comments"].values() if c.request_id == request_id]
    if not include_internal:
        comments = [c for c in comments if c.comment_type == CommentType.PUBLIC]
    comments.sort(key=lambda x: x.created_at)
    return comments


# =====================
# Activity Log Operations
# =====================

def _create_activity_log(
    request_id: str,
    user_id: str,
    activity_type: ActivityType,
    description: str,
    old_value: Optional[str] = None,
    new_value: Optional[str] = None,
) -> ActivityLog:
    user = get_user(user_id)
    log_id = _generate_id()
    log = ActivityLog(
        id=log_id,
        request_id=request_id,
        user_id=user_id,
        user_name=user.name if user else "Unknown",
        activity_type=activity_type,
        description=description,
        old_value=old_value,
        new_value=new_value,
        created_at=_now(),
    )
    _store["activity_logs"][log_id] = log
    return log


# =====================
# Attachment Operations
# =====================

def create_attachment(
    request_id: str,
    uploaded_by: str,
    filename: str,
    file_size: int,
    file_type: str,
    url: str,
) -> Optional[Attachment]:
    req = _store["requests"].get(request_id)
    if not req:
        return None
    
    uploader = get_user(uploaded_by)
    attachment_id = _generate_id()
    attachment = Attachment(
        id=attachment_id,
        request_id=request_id,
        filename=filename,
        file_size=file_size,
        file_type=file_type,
        url=url,
        uploaded_by=uploaded_by,
        uploaded_by_name=uploader.name if uploader else "Unknown",
        uploaded_at=_now(),
    )
    _store["attachments"][attachment_id] = attachment
    
    _create_activity_log(request_id, uploaded_by, ActivityType.ATTACHMENT_ADDED, f"Attachment added: {filename}")
    
    return attachment


# =====================
# Organization Settings
# =====================

def get_organization_settings() -> OrganizationSettings:
    if _store["organization_settings"] is None:
        _store["organization_settings"] = OrganizationSettings()
    return _store["organization_settings"]


def update_organization_settings(**kwargs) -> OrganizationSettings:
    settings = get_organization_settings()
    settings_dict = settings.model_dump()
    settings_dict.update({k: v for k, v in kwargs.items() if v is not None})
    _store["organization_settings"] = OrganizationSettings(**settings_dict)
    return _store["organization_settings"]


# =====================
# Notification Settings
# =====================

def get_notification_settings(user_id: str) -> NotificationSettings:
    if user_id not in _store["notification_settings"]:
        _store["notification_settings"][user_id] = NotificationSettings(
            preferences=[
                NotificationPreference(event="new_assigned", email=True, in_app=True, push=True),
                NotificationPreference(event="status_changed", email=True, in_app=True, push=True),
                NotificationPreference(event="new_comment", email=True, in_app=True, push=True),
                NotificationPreference(event="sla_warning", email=True, in_app=True, push=True),
                NotificationPreference(event="sla_breach", email=True, in_app=True, push=True),
                NotificationPreference(event="request_resolved", email=True, in_app=True, push=True),
                NotificationPreference(event="daily_summary", email=True, in_app=False, push=False),
                NotificationPreference(event="weekly_report", email=True, in_app=False, push=False),
            ]
        )
    return _store["notification_settings"][user_id]


def update_notification_settings(user_id: str, settings: NotificationSettings) -> NotificationSettings:
    _store["notification_settings"][user_id] = settings
    return settings


# =====================
# Reporting
# =====================

def get_dashboard_metrics(
    user_id: Optional[str] = None,
    user_role: Optional[UserRole] = None,
) -> KPISummary:
    requests = list(_store["requests"].values())
    
    # Filter by user if employee
    if user_role == UserRole.EMPLOYEE and user_id:
        requests = [r for r in requests if r.created_by == user_id]
    elif user_role == UserRole.AGENT and user_id:
        # For agents, show both assigned and all
        pass
    
    now = _now()
    thirty_days_ago = now - timedelta(days=30)
    sixty_days_ago = now - timedelta(days=60)
    
    # Current period
    current_requests = [r for r in requests if r.created_at >= thirty_days_ago]
    current_resolved = [r for r in current_requests if r.resolved_at]
    current_open = [r for r in current_requests if r.status not in [RequestStatus.RESOLVED, RequestStatus.CLOSED, RequestStatus.CANCELLED]]
    
    # Previous period
    previous_requests = [r for r in requests if sixty_days_ago <= r.created_at < thirty_days_ago]
    previous_resolved = [r for r in previous_requests if r.resolved_at]
    previous_open = [r for r in previous_requests if r.status not in [RequestStatus.RESOLVED, RequestStatus.CLOSED, RequestStatus.CANCELLED]]
    
    # Calculate resolution time
    resolution_times = []
    for r in current_resolved:
        if r.resolved_at and r.created_at:
            hours = (r.resolved_at - r.created_at).total_seconds() / 3600
            resolution_times.append(hours)
    avg_resolution = sum(resolution_times) / len(resolution_times) if resolution_times else 0
    
    prev_resolution_times = []
    for r in previous_resolved:
        if r.resolved_at and r.created_at:
            hours = (r.resolved_at - r.created_at).total_seconds() / 3600
            prev_resolution_times.append(hours)
    prev_avg_resolution = sum(prev_resolution_times) / len(prev_resolution_times) if prev_resolution_times else 0
    
    # SLA compliance
    sla_compliant = 0
    for r in current_resolved:
        rule = get_sla_rule_by_priority(r.priority)
        if rule and r.resolved_at:
            deadline = r.created_at + timedelta(hours=rule.resolution_hours)
            if r.resolved_at <= deadline:
                sla_compliant += 1
    sla_rate = (sla_compliant / len(current_resolved) * 100) if current_resolved else 100
    
    # First response time
    response_times = []
    for r in current_requests:
        if r.first_response_at and r.created_at:
            hours = (r.first_response_at - r.created_at).total_seconds() / 3600
            response_times.append(hours)
    avg_response = sum(response_times) / len(response_times) if response_times else 0
    
    # Calculate change percentages
    def calc_change(current: int, previous: int) -> float:
        if previous == 0:
            return 100.0 if current > 0 else 0.0
        return ((current - previous) / previous) * 100
    
    return KPISummary(
        total_requests=len(current_requests),
        created_count=len(current_requests),
        resolved_count=len(current_resolved),
        open_count=len(current_open),
        avg_resolution_hours=round(avg_resolution, 1),
        sla_compliance_rate=round(sla_rate, 1),
        avg_first_response_hours=round(avg_response, 1),
        total_change_pct=round(calc_change(len(current_requests), len(previous_requests)), 1),
        open_change_pct=round(calc_change(len(current_open), len(previous_open)), 1),
        resolved_change_pct=round(calc_change(len(current_resolved), len(previous_resolved)), 1),
        resolution_time_change_pct=round(calc_change(int(avg_resolution), int(prev_avg_resolution)), 1) if prev_avg_resolution else 0,
    )


def get_report_data(start_date: datetime, end_date: datetime) -> dict:
    requests = list(_store["requests"].values())
    filtered = [r for r in requests if start_date <= r.created_at <= end_date]
    
    # Previous period for comparison
    period_length = (end_date - start_date).days
    prev_start = start_date - timedelta(days=period_length)
    prev_end = start_date
    prev_filtered = [r for r in requests if prev_start <= r.created_at < prev_end]
    
    resolved = [r for r in filtered if r.resolved_at]
    open_reqs = [r for r in filtered if r.status not in [RequestStatus.RESOLVED, RequestStatus.CLOSED, RequestStatus.CANCELLED]]
    
    # Resolution times
    resolution_times = []
    for r in resolved:
        if r.resolved_at and r.created_at:
            hours = (r.resolved_at - r.created_at).total_seconds() / 3600
            resolution_times.append(hours)
    avg_resolution = sum(resolution_times) / len(resolution_times) if resolution_times else 0
    
    # SLA compliance
    sla_compliant = 0
    for r in resolved:
        rule = get_sla_rule_by_priority(r.priority)
        if rule and r.resolved_at:
            deadline = r.created_at + timedelta(hours=rule.resolution_hours)
            if r.resolved_at <= deadline:
                sla_compliant += 1
    sla_rate = (sla_compliant / len(resolved) * 100) if resolved else 100
    
    # First response time
    response_times = []
    for r in filtered:
        if r.first_response_at and r.created_at:
            hours = (r.first_response_at - r.created_at).total_seconds() / 3600
            response_times.append(hours)
    avg_response = sum(response_times) / len(response_times) if response_times else 0
    
    # Change percentages
    def calc_change(current: int, previous: int) -> float:
        if previous == 0:
            return 100.0 if current > 0 else 0.0
        return ((current - previous) / previous) * 100
    
    prev_resolved = [r for r in prev_filtered if r.resolved_at]
    
    kpi = KPISummary(
        total_requests=len(filtered),
        created_count=len(filtered),
        resolved_count=len(resolved),
        open_count=len(open_reqs),
        avg_resolution_hours=round(avg_resolution, 1),
        sla_compliance_rate=round(sla_rate, 1),
        avg_first_response_hours=round(avg_response, 1),
        total_change_pct=round(calc_change(len(filtered), len(prev_filtered)), 1),
        resolved_change_pct=round(calc_change(len(resolved), len(prev_resolved)), 1),
    )
    
    # Agent performance
    agent_perf = []
    for agent in get_agents():
        assigned = [r for r in filtered if r.assignee_id == agent.id]
        agent_resolved = [r for r in assigned if r.resolved_at]
        agent_times = []
        for r in agent_resolved:
            if r.resolved_at and r.created_at:
                hours = (r.resolved_at - r.created_at).total_seconds() / 3600
                agent_times.append(hours)
        
        agent_compliant = 0
        for r in agent_resolved:
            rule = get_sla_rule_by_priority(r.priority)
            if rule and r.resolved_at:
                deadline = r.created_at + timedelta(hours=rule.resolution_hours)
                if r.resolved_at <= deadline:
                    agent_compliant += 1
        
        agent_perf.append(AgentPerformance(
            agent_id=agent.id,
            agent_name=agent.name,
            agent_avatar=agent.avatar_url,
            assigned_count=len(assigned),
            resolved_count=len(agent_resolved),
            avg_resolution_hours=round(sum(agent_times) / len(agent_times), 1) if agent_times else 0,
            sla_compliance_rate=round(agent_compliant / len(agent_resolved) * 100, 1) if agent_resolved else 100,
        ))
    
    # Requests by category
    cat_counts: dict[str, int] = {}
    for r in filtered:
        cat_counts[r.category_id] = cat_counts.get(r.category_id, 0) + 1
    
    by_category = []
    for cat_id, count in sorted(cat_counts.items(), key=lambda x: x[1], reverse=True):
        cat = _store["categories"].get(cat_id)
        by_category.append(RequestsByCategory(
            category_id=cat_id,
            category_name=cat.name if cat else "Unknown",
            count=count,
            percentage=round(count / len(filtered) * 100, 1) if filtered else 0,
        ))
    
    # Request trends
    trends = []
    current = start_date
    while current <= end_date:
        day_end = current + timedelta(days=1)
        day_created = len([r for r in filtered if current <= r.created_at < day_end])
        day_resolved = len([r for r in filtered if r.resolved_at and current <= r.resolved_at < day_end])
        trends.append(RequestTrend(
            date=current.strftime("%Y-%m-%d"),
            created=day_created,
            resolved=day_resolved,
        ))
        current = day_end
    
    return {
        "kpi_summary": kpi,
        "agent_performance": agent_perf,
        "requests_by_category": by_category,
        "request_trends": trends,
    }


def get_status_distribution(
    user_id: Optional[str] = None,
    user_role: Optional[UserRole] = None,
) -> dict[str, int]:
    requests = list(_store["requests"].values())
    
    if user_role == UserRole.EMPLOYEE and user_id:
        requests = [r for r in requests if r.created_by == user_id]
    
    distribution = {}
    for status in RequestStatus:
        distribution[status.value] = len([r for r in requests if r.status == status])
    
    return distribution


def get_recent_requests(
    user_id: Optional[str] = None,
    user_role: Optional[UserRole] = None,
    limit: int = 10,
) -> list[ServiceRequest]:
    requests, _ = get_all_requests(
        user_id=user_id,
        user_role=user_role,
        page=1,
        page_size=limit,
        sort_by="created_at",
        sort_desc=True,
    )
    return requests


# =====================
# Seed Data
# =====================

def _seed():
    if _store["users"]:
        return  # Already seeded
    
    # Create users
    admin = create_user(
        email="admin@company.com",
        name="Admin User",
        password="admin123",
        role=UserRole.ADMIN,
        department="IT",
    )
    
    agent1 = create_user(
        email="agent1@company.com",
        name="Sarah Johnson",
        password="agent123",
        role=UserRole.AGENT,
        department="Support",
    )
    
    agent2 = create_user(
        email="agent2@company.com",
        name="Mike Chen",
        password="agent123",
        role=UserRole.AGENT,
        department="Support",
    )
    
    emp1 = create_user(
        email="employee1@company.com",
        name="John Smith",
        password="employee123",
        role=UserRole.EMPLOYEE,
        department="Marketing",
    )
    
    emp2 = create_user(
        email="employee2@company.com",
        name="Emily Davis",
        password="employee123",
        role=UserRole.EMPLOYEE,
        department="Sales",
    )
    
    emp3 = create_user(
        email="employee3@company.com",
        name="Robert Wilson",
        password="employee123",
        role=UserRole.EMPLOYEE,
        department="Finance",
    )
    
    # Create categories
    it_cat = create_category("IT Support", "Technical support and IT issues", "computer")
    create_sub_category(it_cat.id, "Hardware", "Computer and device issues")
    create_sub_category(it_cat.id, "Software", "Application and software issues")
    create_sub_category(it_cat.id, "Network", "Network and connectivity issues")
    create_sub_category(it_cat.id, "Email", "Email and communication issues")
    
    hr_cat = create_category("HR Services", "Human resources requests", "users")
    create_sub_category(hr_cat.id, "Leave Request", "Time off and leave requests")
    create_sub_category(hr_cat.id, "Benefits", "Benefits and insurance inquiries")
    create_sub_category(hr_cat.id, "Payroll", "Payroll and compensation issues")
    
    facilities_cat = create_category("Facilities", "Building and facilities requests", "building")
    create_sub_category(facilities_cat.id, "Maintenance", "Building maintenance requests")
    create_sub_category(facilities_cat.id, "Access", "Access cards and security")
    create_sub_category(facilities_cat.id, "Supplies", "Office supplies requests")
    
    finance_cat = create_category("Finance", "Financial and accounting requests", "dollar-sign")
    create_sub_category(finance_cat.id, "Expense", "Expense reimbursement")
    create_sub_category(finance_cat.id, "Invoice", "Invoice and billing inquiries")
    create_sub_category(finance_cat.id, "Budget", "Budget requests")
    
    # Create SLA rules
    for priority, response, resolution, escalation in [
        (Priority.CRITICAL, 1, 4, 2),
        (Priority.HIGH, 4, 8, 4),
        (Priority.MEDIUM, 8, 24, 12),
        (Priority.LOW, 24, 72, 48),
    ]:
        rule_id = _generate_id()
        _store["sla_rules"][rule_id] = SLARule(
            id=rule_id,
            priority=priority,
            first_response_hours=response,
            resolution_hours=resolution,
            escalation_hours=escalation,
        )
    
    # Create sample requests
    categories = get_all_categories()
    it_category = next((c for c in categories if c.name == "IT Support"), categories[0])
    hr_category = next((c for c in categories if c.name == "HR Services"), categories[0])
    facilities_category = next((c for c in categories if c.name == "Facilities"), categories[0])
    
    it_subs = it_category.sub_categories
    hr_subs = hr_category.sub_categories
    facilities_subs = facilities_category.sub_categories
    
    # Request 1 - Open
    req1 = create_request(
        title="Cannot connect to VPN from home",
        category_id=it_category.id,
        sub_category_id=it_subs[2].id if len(it_subs) > 2 else None,
        priority=Priority.HIGH,
        description="I'm unable to connect to the corporate VPN when working from home. I've tried restarting my computer and the VPN client but the issue persists. Error message: 'Connection timed out'.",
        created_by=emp1.id,
    )
    update_request(req1.id, admin.id, status=RequestStatus.IN_PROGRESS, assignee_id=agent1.id)
    create_comment(req1.id, agent1.id, "Hi John, I'm looking into this issue. Can you please provide your VPN client version?", CommentType.PUBLIC)
    create_comment(req1.id, emp1.id, "Sure, it's version 4.2.1", CommentType.PUBLIC)
    
    # Request 2 - Resolved
    req2 = create_request(
        title="Request for new monitor",
        category_id=it_category.id,
        sub_category_id=it_subs[0].id if it_subs else None,
        priority=Priority.LOW,
        description="My current monitor is flickering and causing eye strain. Requesting a new 27-inch monitor for better productivity.",
        created_by=emp2.id,
    )
    update_request(req2.id, admin.id, status=RequestStatus.RESOLVED, assignee_id=agent2.id)
    create_comment(req2.id, agent2.id, "Monitor has been ordered and will arrive by end of week.", CommentType.PUBLIC)
    
    # Request 3 - New
    req3 = create_request(
        title="Annual leave request - December holidays",
        category_id=hr_category.id,
        sub_category_id=hr_subs[0].id if hr_subs else None,
        priority=Priority.MEDIUM,
        description="Requesting annual leave from December 23rd to January 2nd for holiday travel.",
        created_by=emp3.id,
    )
    
    # Request 4 - Pending
    req4 = create_request(
        title="Office chair replacement",
        category_id=facilities_category.id,
        sub_category_id=facilities_subs[0].id if facilities_subs else None,
        priority=Priority.LOW,
        description="My office chair is broken - the height adjustment no longer works. Need a replacement.",
        created_by=emp1.id,
    )
    update_request(req4.id, admin.id, status=RequestStatus.PENDING, assignee_id=agent1.id)
    create_comment(req4.id, agent1.id, "Waiting for facilities approval to order new chair.", CommentType.PUBLIC)
    create_comment(req4.id, agent1.id, "Budget needs to be confirmed with finance team.", CommentType.INTERNAL)
    
    # Request 5 - Critical
    req5 = create_request(
        title="Email server down - cannot send/receive emails",
        category_id=it_category.id,
        sub_category_id=it_subs[3].id if len(it_subs) > 3 else None,
        priority=Priority.CRITICAL,
        description="The entire marketing department cannot access email. This is affecting client communications urgently.",
        created_by=emp1.id,
    )
    update_request(req5.id, admin.id, status=RequestStatus.IN_PROGRESS, assignee_id=admin.id)
    create_comment(req5.id, admin.id, "Investigating the issue immediately. Will provide update within 30 minutes.", CommentType.PUBLIC)
    
    # Request 6 - Open
    req6 = create_request(
        title="Software installation request - Adobe Creative Suite",
        category_id=it_category.id,
        sub_category_id=it_subs[1].id if len(it_subs) > 1 else None,
        priority=Priority.MEDIUM,
        description="Need Adobe Creative Suite installed on my workstation for design work on the Q1 marketing campaign.",
        created_by=emp2.id,
    )
    update_request(req6.id, admin.id, status=RequestStatus.OPEN, assignee_id=agent2.id)
    
    # Request 7 - Closed
    req7 = create_request(
        title="Printer not working on 3rd floor",
        category_id=it_category.id,
        sub_category_id=it_subs[0].id if it_subs else None,
        priority=Priority.MEDIUM,
        description="The shared printer on the 3rd floor is showing an error message and won't print.",
        created_by=emp3.id,
    )
    update_request(req7.id, admin.id, status=RequestStatus.CLOSED, assignee_id=agent1.id)
    create_comment(req7.id, agent1.id, "Replaced the toner cartridge and cleared paper jam. Printer is now working.", CommentType.PUBLIC)
    
    # More historical requests for reporting
    for i in range(15):
        days_ago = i * 2 + 3
        req = create_request(
            title=f"Historical request #{i+1}",
            category_id=categories[i % len(categories)].id,
            priority=[Priority.LOW, Priority.MEDIUM, Priority.HIGH][i % 3],
            description=f"This is a historical request for testing purposes.",
            created_by=[emp1.id, emp2.id, emp3.id][i % 3],
        )
        # Backdate the request
        req_dict = _store["requests"][req.id].model_dump()
        req_dict["created_at"] = _now() - timedelta(days=days_ago)
        req_dict["updated_at"] = _now() - timedelta(days=days_ago - 1)
        if i % 2 == 0:
            req_dict["status"] = RequestStatus.RESOLVED
            req_dict["resolved_at"] = _now() - timedelta(days=days_ago - 1)
            req_dict["assignee_id"] = [agent1.id, agent2.id][i % 2]
            req_dict["assignee_name"] = [agent1.name, agent2.name][i % 2]
        else:
            req_dict["status"] = RequestStatus.CLOSED
            req_dict["assignee_id"] = [agent1.id, agent2.id][i % 2]
            req_dict["assignee_name"] = [agent1.name, agent2.name][i % 2]
        _store["requests"][req.id] = ServiceRequest(**req_dict)


# Run seed on module load
_seed()
