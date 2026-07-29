"""In-memory data store and CRUD operations for HelpDesk Portal."""

import uuid
from datetime import datetime, timedelta
from typing import Any, Optional

from src.schemas import (
    Activity,
    ActivityType,
    Attachment,
    Category,
    Comment,
    CommentType,
    GeneralSettings,
    NotificationSettings,
    Priority,
    Request,
    RequestStatus,
    Settings,
    SLARule,
    Subcategory,
    User,
    UserRole,
    UserStatus,
)

# In-memory data store
_store: dict[str, dict[str, Any]] = {
    "users": {},
    "categories": {},
    "subcategories": {},
    "requests": {},
    "comments": {},
    "attachments": {},
    "activities": {},
    "sla_rules": {},
    "settings": {},
}

# Counter for ticket ID generation
_ticket_counter = 0


def _generate_id() -> str:
    """Generate a new UUID string."""
    return str(uuid.uuid4())


def _generate_ticket_id() -> str:
    """Generate a ticket ID in format HD-YYYYMMDD-XXXX."""
    global _ticket_counter
    _ticket_counter += 1
    today = datetime.now().strftime("%Y%m%d")
    return f"HD-{today}-{_ticket_counter:04d}"


def _now() -> datetime:
    """Get current UTC datetime."""
    return datetime.utcnow()


# User CRUD operations
def create_user(
    email: str,
    password: str,
    first_name: str,
    last_name: str,
    role: UserRole,
    phone: Optional[str] = None,
    department: Optional[str] = None,
    location: Optional[str] = None,
) -> User:
    """Create a new user."""
    user_id = _generate_id()
    now = _now()
    user_data = {
        "id": user_id,
        "email": email,
        "password_hash": password,  # In real app, hash this
        "first_name": first_name,
        "last_name": last_name,
        "role": role,
        "status": UserStatus.ACTIVE,
        "phone": phone,
        "department": department,
        "location": location,
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
        "last_login_at": None,
    }
    _store["users"][user_id] = user_data
    return User(**{k: v for k, v in user_data.items() if k != "password_hash"})


def get_user(user_id: str) -> Optional[User]:
    """Get a user by ID."""
    user_data = _store["users"].get(user_id)
    if user_data:
        return User(**{k: v for k, v in user_data.items() if k != "password_hash"})
    return None


def get_user_by_email(email: str) -> Optional[dict]:
    """Get a user by email (includes password_hash for auth)."""
    for user_data in _store["users"].values():
        if user_data["email"].lower() == email.lower():
            return user_data
    return None


def get_users(
    role: Optional[UserRole] = None,
    status: Optional[UserStatus] = None,
    search: Optional[str] = None,
) -> list[User]:
    """Get all users with optional filtering."""
    users = []
    for user_data in _store["users"].values():
        if role and user_data["role"] != role:
            continue
        if status and user_data["status"] != status:
            continue
        if search:
            search_lower = search.lower()
            name = f"{user_data['first_name']} {user_data['last_name']}".lower()
            if search_lower not in name and search_lower not in user_data["email"].lower():
                continue
        users.append(User(**{k: v for k, v in user_data.items() if k != "password_hash"}))
    return sorted(users, key=lambda u: u.created_at, reverse=True)


def get_agents() -> list[User]:
    """Get all agent users."""
    return get_users(role=UserRole.AGENT, status=UserStatus.ACTIVE)


def update_user(user_id: str, **updates) -> Optional[User]:
    """Update a user."""
    if user_id not in _store["users"]:
        return None
    _store["users"][user_id].update(updates)
    _store["users"][user_id]["updated_at"] = _now()
    user_data = _store["users"][user_id]
    return User(**{k: v for k, v in user_data.items() if k != "password_hash"})


def update_last_login(user_id: str) -> None:
    """Update user's last login timestamp."""
    if user_id in _store["users"]:
        _store["users"][user_id]["last_login_at"] = _now()


# Category CRUD operations
def create_category(
    name: str,
    description: Optional[str] = None,
    is_active: bool = True,
    sort_order: int = 0,
) -> Category:
    """Create a new category."""
    cat_id = _generate_id()
    now = _now()
    cat_data = {
        "id": cat_id,
        "name": name,
        "description": description,
        "is_active": is_active,
        "sort_order": sort_order,
        "created_at": now,
        "updated_at": now,
    }
    _store["categories"][cat_id] = cat_data
    return Category(**cat_data, subcategories=get_subcategories(cat_id))


def get_category(category_id: str) -> Optional[Category]:
    """Get a category by ID."""
    cat_data = _store["categories"].get(category_id)
    if cat_data:
        return Category(**cat_data, subcategories=get_subcategories(category_id))
    return None


def get_categories(active_only: bool = False) -> list[Category]:
    """Get all categories."""
    categories = []
    for cat_data in _store["categories"].values():
        if active_only and not cat_data["is_active"]:
            continue
        categories.append(Category(**cat_data, subcategories=get_subcategories(cat_data["id"])))
    return sorted(categories, key=lambda c: c.sort_order)


def update_category(category_id: str, **updates) -> Optional[Category]:
    """Update a category."""
    if category_id not in _store["categories"]:
        return None
    _store["categories"][category_id].update(updates)
    _store["categories"][category_id]["updated_at"] = _now()
    return get_category(category_id)


def delete_category(category_id: str) -> bool:
    """Soft delete a category (set inactive)."""
    if category_id not in _store["categories"]:
        return False
    _store["categories"][category_id]["is_active"] = False
    _store["categories"][category_id]["updated_at"] = _now()
    return True


# Subcategory CRUD operations
def create_subcategory(
    category_id: str,
    name: str,
    description: Optional[str] = None,
    is_active: bool = True,
    sort_order: int = 0,
) -> Optional[Subcategory]:
    """Create a new subcategory."""
    if category_id not in _store["categories"]:
        return None
    sub_id = _generate_id()
    now = _now()
    sub_data = {
        "id": sub_id,
        "category_id": category_id,
        "name": name,
        "description": description,
        "is_active": is_active,
        "sort_order": sort_order,
        "created_at": now,
        "updated_at": now,
    }
    _store["subcategories"][sub_id] = sub_data
    return Subcategory(**sub_data)


def get_subcategory(subcategory_id: str) -> Optional[Subcategory]:
    """Get a subcategory by ID."""
    sub_data = _store["subcategories"].get(subcategory_id)
    if sub_data:
        return Subcategory(**sub_data)
    return None


def get_subcategories(category_id: str, active_only: bool = False) -> list[Subcategory]:
    """Get subcategories for a category."""
    subcategories = []
    for sub_data in _store["subcategories"].values():
        if sub_data["category_id"] != category_id:
            continue
        if active_only and not sub_data["is_active"]:
            continue
        subcategories.append(Subcategory(**sub_data))
    return sorted(subcategories, key=lambda s: s.sort_order)


def update_subcategory(subcategory_id: str, **updates) -> Optional[Subcategory]:
    """Update a subcategory."""
    if subcategory_id not in _store["subcategories"]:
        return None
    _store["subcategories"][subcategory_id].update(updates)
    _store["subcategories"][subcategory_id]["updated_at"] = _now()
    return get_subcategory(subcategory_id)


# Request CRUD operations
def create_request(
    title: str,
    description: str,
    category_id: str,
    requester_id: str,
    subcategory_id: Optional[str] = None,
    priority: Priority = Priority.MEDIUM,
    due_date: Optional[datetime] = None,
    assignee_id: Optional[str] = None,
) -> Request:
    """Create a new service request."""
    req_id = _generate_id()
    ticket_id = _generate_ticket_id()
    now = _now()
    req_data = {
        "id": req_id,
        "ticket_id": ticket_id,
        "title": title,
        "description": description,
        "category_id": category_id,
        "subcategory_id": subcategory_id,
        "priority": priority,
        "status": RequestStatus.NEW,
        "requester_id": requester_id,
        "assignee_id": assignee_id,
        "due_date": due_date,
        "created_at": now,
        "updated_at": now,
        "resolved_at": None,
    }
    _store["requests"][req_id] = req_data
    
    # Create activity log entry
    create_activity(req_id, ActivityType.CREATED, "Request created", requester_id)
    
    return Request(**req_data)


def get_request(request_id: str) -> Optional[Request]:
    """Get a request by ID."""
    req_data = _store["requests"].get(request_id)
    if req_data:
        return Request(**req_data)
    return None


def get_request_by_ticket_id(ticket_id: str) -> Optional[Request]:
    """Get a request by ticket ID."""
    for req_data in _store["requests"].values():
        if req_data["ticket_id"] == ticket_id:
            return Request(**req_data)
    return None


def get_requests(
    requester_id: Optional[str] = None,
    assignee_id: Optional[str] = None,
    status: Optional[list[RequestStatus]] = None,
    priority: Optional[list[Priority]] = None,
    category_id: Optional[str] = None,
    search: Optional[str] = None,
    date_from: Optional[datetime] = None,
    date_to: Optional[datetime] = None,
    page: int = 1,
    page_size: int = 25,
    sort_by: str = "created_at",
    sort_order: str = "desc",
) -> tuple[list[Request], int]:
    """Get requests with filtering, pagination, and sorting."""
    requests = []
    
    for req_data in _store["requests"].values():
        # Apply filters
        if requester_id and req_data["requester_id"] != requester_id:
            continue
        if assignee_id is not None:
            if assignee_id == "" and req_data["assignee_id"] is not None:
                continue
            elif assignee_id != "" and req_data["assignee_id"] != assignee_id:
                continue
        if status and req_data["status"] not in status:
            continue
        if priority and req_data["priority"] not in priority:
            continue
        if category_id and req_data["category_id"] != category_id:
            continue
        if date_from and req_data["created_at"] < date_from:
            continue
        if date_to and req_data["created_at"] > date_to:
            continue
        if search:
            search_lower = search.lower()
            if (
                search_lower not in req_data["ticket_id"].lower()
                and search_lower not in req_data["title"].lower()
                and search_lower not in req_data["description"].lower()
            ):
                # Check requester name
                requester = get_user(req_data["requester_id"])
                if requester:
                    requester_name = f"{requester.first_name} {requester.last_name}".lower()
                    if search_lower not in requester_name:
                        continue
                else:
                    continue
        
        requests.append(Request(**req_data))
    
    # Sort
    reverse = sort_order == "desc"
    if sort_by == "priority":
        priority_order = {"critical": 0, "high": 1, "medium": 2, "low": 3}
        requests.sort(key=lambda r: priority_order.get(r.priority, 99), reverse=reverse)
    else:
        requests.sort(key=lambda r: getattr(r, sort_by, r.created_at), reverse=reverse)
    
    total_count = len(requests)
    
    # Paginate
    start = (page - 1) * page_size
    end = start + page_size
    requests = requests[start:end]
    
    return requests, total_count


def update_request(request_id: str, changed_by_id: str, **updates) -> Optional[Request]:
    """Update a request."""
    if request_id not in _store["requests"]:
        return None
    
    old_data = _store["requests"][request_id].copy()
    _store["requests"][request_id].update(updates)
    _store["requests"][request_id]["updated_at"] = _now()
    
    # Log status change
    if "status" in updates and updates["status"] != old_data["status"]:
        create_activity(
            request_id,
            ActivityType.STATUS_CHANGED,
            f"Status changed from {old_data['status']} to {updates['status']}",
            changed_by_id,
            old_value=old_data["status"],
            new_value=updates["status"],
        )
        if updates["status"] == RequestStatus.RESOLVED:
            _store["requests"][request_id]["resolved_at"] = _now()
    
    # Log assignment change
    if "assignee_id" in updates and updates["assignee_id"] != old_data["assignee_id"]:
        old_assignee = get_user(old_data["assignee_id"]) if old_data["assignee_id"] else None
        new_assignee = get_user(updates["assignee_id"]) if updates["assignee_id"] else None
        create_activity(
            request_id,
            ActivityType.ASSIGNED,
            f"Assigned to {new_assignee.first_name if new_assignee else 'Unassigned'}",
            changed_by_id,
            old_value=f"{old_assignee.first_name} {old_assignee.last_name}" if old_assignee else None,
            new_value=f"{new_assignee.first_name} {new_assignee.last_name}" if new_assignee else None,
        )
    
    # Log priority change
    if "priority" in updates and updates["priority"] != old_data["priority"]:
        create_activity(
            request_id,
            ActivityType.PRIORITY_CHANGED,
            f"Priority changed from {old_data['priority']} to {updates['priority']}",
            changed_by_id,
            old_value=old_data["priority"],
            new_value=updates["priority"],
        )
    
    # Log due date change
    if "due_date" in updates and updates["due_date"] != old_data["due_date"]:
        create_activity(
            request_id,
            ActivityType.DUE_DATE_CHANGED,
            "Due date updated",
            changed_by_id,
            old_value=str(old_data["due_date"]) if old_data["due_date"] else None,
            new_value=str(updates["due_date"]) if updates["due_date"] else None,
        )
    
    return get_request(request_id)


def bulk_update_requests(request_ids: list[str], changed_by_id: str, **updates) -> list[Request]:
    """Bulk update multiple requests."""
    updated = []
    for req_id in request_ids:
        result = update_request(req_id, changed_by_id, **updates)
        if result:
            updated.append(result)
    return updated


# Comment CRUD operations
def create_comment(
    request_id: str,
    author_id: str,
    content: str,
    comment_type: CommentType = CommentType.PUBLIC,
) -> Optional[Comment]:
    """Create a new comment."""
    if request_id not in _store["requests"]:
        return None
    
    comment_id = _generate_id()
    now = _now()
    comment_data = {
        "id": comment_id,
        "request_id": request_id,
        "author_id": author_id,
        "content": content,
        "comment_type": comment_type,
        "created_at": now,
        "updated_at": now,
    }
    _store["comments"][comment_id] = comment_data
    
    # Update request updated_at
    _store["requests"][request_id]["updated_at"] = now
    
    # Create activity
    create_activity(
        request_id,
        ActivityType.COMMENT_ADDED,
        f"{'Internal note' if comment_type == CommentType.INTERNAL else 'Comment'} added",
        author_id,
    )
    
    author = get_user(author_id)
    return Comment(**comment_data, author=author)


def get_comments(
    request_id: str,
    include_internal: bool = True,
) -> list[Comment]:
    """Get comments for a request."""
    comments = []
    for comment_data in _store["comments"].values():
        if comment_data["request_id"] != request_id:
            continue
        if not include_internal and comment_data["comment_type"] == CommentType.INTERNAL:
            continue
        author = get_user(comment_data["author_id"])
        comments.append(Comment(**comment_data, author=author))
    return sorted(comments, key=lambda c: c.created_at, reverse=True)


def update_comment(comment_id: str, content: str) -> Optional[Comment]:
    """Update a comment."""
    if comment_id not in _store["comments"]:
        return None
    _store["comments"][comment_id]["content"] = content
    _store["comments"][comment_id]["updated_at"] = _now()
    comment_data = _store["comments"][comment_id]
    author = get_user(comment_data["author_id"])
    return Comment(**comment_data, author=author)


def delete_comment(comment_id: str) -> bool:
    """Delete a comment."""
    if comment_id not in _store["comments"]:
        return False
    del _store["comments"][comment_id]
    return True


def get_comment(comment_id: str) -> Optional[Comment]:
    """Get a single comment by ID."""
    comment_data = _store["comments"].get(comment_id)
    if comment_data:
        author = get_user(comment_data["author_id"])
        return Comment(**comment_data, author=author)
    return None


# Attachment operations (simulated)
def create_attachment(
    request_id: str,
    uploaded_by_id: str,
    filename: str,
    file_size: int,
    content_type: str,
) -> Optional[Attachment]:
    """Create an attachment record."""
    if request_id not in _store["requests"]:
        return None
    
    attachment_id = _generate_id()
    now = _now()
    attachment_data = {
        "id": attachment_id,
        "request_id": request_id,
        "uploaded_by_id": uploaded_by_id,
        "filename": filename,
        "file_size": file_size,
        "content_type": content_type,
        "url": f"/api/attachments/{attachment_id}",
        "created_at": now,
    }
    _store["attachments"][attachment_id] = attachment_data
    
    # Create activity
    create_activity(
        request_id,
        ActivityType.ATTACHMENT_ADDED,
        f"File '{filename}' uploaded",
        uploaded_by_id,
    )
    
    return Attachment(**attachment_data)


def get_attachments(request_id: str) -> list[Attachment]:
    """Get attachments for a request."""
    attachments = []
    for att_data in _store["attachments"].values():
        if att_data["request_id"] == request_id:
            attachments.append(Attachment(**att_data))
    return sorted(attachments, key=lambda a: a.created_at, reverse=True)


def get_attachment(attachment_id: str) -> Optional[Attachment]:
    """Get an attachment by ID."""
    att_data = _store["attachments"].get(attachment_id)
    if att_data:
        return Attachment(**att_data)
    return None


def delete_attachment(attachment_id: str) -> bool:
    """Delete an attachment."""
    if attachment_id not in _store["attachments"]:
        return False
    del _store["attachments"][attachment_id]
    return True


# Activity Log operations
def create_activity(
    request_id: str,
    activity_type: ActivityType,
    description: str,
    changed_by_id: str,
    old_value: Optional[str] = None,
    new_value: Optional[str] = None,
) -> Activity:
    """Create an activity log entry."""
    activity_id = _generate_id()
    now = _now()
    activity_data = {
        "id": activity_id,
        "request_id": request_id,
        "activity_type": activity_type,
        "description": description,
        "changed_by_id": changed_by_id,
        "old_value": old_value,
        "new_value": new_value,
        "created_at": now,
    }
    _store["activities"][activity_id] = activity_data
    return Activity(**activity_data)


def get_activities(request_id: str) -> list[Activity]:
    """Get activity log for a request."""
    activities = []
    for act_data in _store["activities"].values():
        if act_data["request_id"] == request_id:
            changed_by = get_user(act_data["changed_by_id"])
            activities.append(Activity(**act_data, changed_by=changed_by))
    return sorted(activities, key=lambda a: a.created_at, reverse=True)


# SLA Rule operations
def create_sla_rule(
    name: str,
    priority: Priority,
    response_time_hours: int,
    resolution_time_hours: int,
    category_id: Optional[str] = None,
    business_hours_only: bool = True,
    escalation_enabled: bool = True,
) -> SLARule:
    """Create an SLA rule."""
    rule_id = _generate_id()
    now = _now()
    rule_data = {
        "id": rule_id,
        "name": name,
        "priority": priority,
        "category_id": category_id,
        "response_time_hours": response_time_hours,
        "resolution_time_hours": resolution_time_hours,
        "business_hours_only": business_hours_only,
        "escalation_enabled": escalation_enabled,
        "created_at": now,
        "updated_at": now,
    }
    _store["sla_rules"][rule_id] = rule_data
    return SLARule(**rule_data)


def get_sla_rules() -> list[SLARule]:
    """Get all SLA rules."""
    rules = []
    for rule_data in _store["sla_rules"].values():
        rules.append(SLARule(**rule_data))
    return sorted(rules, key=lambda r: r.created_at)


def get_sla_rule(rule_id: str) -> Optional[SLARule]:
    """Get an SLA rule by ID."""
    rule_data = _store["sla_rules"].get(rule_id)
    if rule_data:
        return SLARule(**rule_data)
    return None


def update_sla_rule(rule_id: str, **updates) -> Optional[SLARule]:
    """Update an SLA rule."""
    if rule_id not in _store["sla_rules"]:
        return None
    _store["sla_rules"][rule_id].update(updates)
    _store["sla_rules"][rule_id]["updated_at"] = _now()
    return get_sla_rule(rule_id)


def delete_sla_rule(rule_id: str) -> bool:
    """Delete an SLA rule."""
    if rule_id not in _store["sla_rules"]:
        return False
    del _store["sla_rules"][rule_id]
    return True


# Settings operations
def get_settings() -> Settings:
    """Get system settings."""
    if "main" not in _store["settings"]:
        _store["settings"]["main"] = {
            "general": GeneralSettings().model_dump(),
            "notifications": NotificationSettings().model_dump(),
        }
    return Settings(
        general=GeneralSettings(**_store["settings"]["main"]["general"]),
        notifications=NotificationSettings(**_store["settings"]["main"]["notifications"]),
    )


def update_general_settings(**updates) -> GeneralSettings:
    """Update general settings."""
    settings = get_settings()
    current = settings.general.model_dump()
    current.update(updates)
    _store["settings"]["main"]["general"] = current
    return GeneralSettings(**current)


def update_notification_settings(**updates) -> NotificationSettings:
    """Update notification settings."""
    settings = get_settings()
    current = settings.notifications.model_dump()
    current.update(updates)
    _store["settings"]["main"]["notifications"] = current
    return NotificationSettings(**current)


# Dashboard and reporting helpers
def get_dashboard_kpis(user_id: Optional[str] = None, role: Optional[UserRole] = None) -> dict:
    """Get KPI metrics for dashboard."""
    requests = list(_store["requests"].values())
    
    # Filter for employee
    if role == UserRole.EMPLOYEE and user_id:
        requests = [r for r in requests if r["requester_id"] == user_id]
    
    total = len(requests)
    open_statuses = [RequestStatus.NEW, RequestStatus.IN_PROGRESS, RequestStatus.PENDING]
    open_count = len([r for r in requests if r["status"] in open_statuses])
    
    # Resolved this month
    now = _now()
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    resolved = [r for r in requests if r["status"] == RequestStatus.RESOLVED and r["resolved_at"] and r["resolved_at"] >= month_start]
    resolved_count = len(resolved)
    
    # Average resolution time
    avg_resolution = None
    resolution_times = []
    for r in requests:
        if r["resolved_at"] and r["created_at"]:
            delta = r["resolved_at"] - r["created_at"]
            resolution_times.append(delta.total_seconds() / 3600)
    if resolution_times:
        avg_resolution = sum(resolution_times) / len(resolution_times)
    
    return {
        "total_requests": total,
        "open_requests": open_count,
        "resolved_requests": resolved_count,
        "avg_resolution_time_hours": round(avg_resolution, 1) if avg_resolution else None,
    }


def get_status_breakdown(user_id: Optional[str] = None, role: Optional[UserRole] = None) -> list[dict]:
    """Get request counts by status."""
    requests = list(_store["requests"].values())
    
    if role == UserRole.EMPLOYEE and user_id:
        requests = [r for r in requests if r["requester_id"] == user_id]
    
    total = len(requests) or 1
    counts = {}
    for status in RequestStatus:
        counts[status] = 0
    for r in requests:
        counts[r["status"]] += 1
    
    return [
        {
            "status": status.value,
            "count": count,
            "percentage": round(count / total * 100, 1),
        }
        for status, count in counts.items()
    ]


def get_request_trend(days: int = 30, user_id: Optional[str] = None, role: Optional[UserRole] = None) -> list[dict]:
    """Get request volume trend."""
    requests = list(_store["requests"].values())
    
    if role == UserRole.EMPLOYEE and user_id:
        requests = [r for r in requests if r["requester_id"] == user_id]
    
    now = _now()
    start_date = now - timedelta(days=days)
    
    # Group by date
    counts = {}
    for i in range(days):
        date = (start_date + timedelta(days=i)).strftime("%Y-%m-%d")
        counts[date] = 0
    
    for r in requests:
        if r["created_at"] >= start_date:
            date = r["created_at"].strftime("%Y-%m-%d")
            if date in counts:
                counts[date] += 1
    
    return [{"date": date, "count": count} for date, count in sorted(counts.items())]


def get_recent_requests(
    limit: int = 10,
    user_id: Optional[str] = None,
    role: Optional[UserRole] = None,
    assignee_id: Optional[str] = None,
) -> list[Request]:
    """Get recent requests."""
    requests = list(_store["requests"].values())
    
    if role == UserRole.EMPLOYEE and user_id:
        requests = [r for r in requests if r["requester_id"] == user_id]
    elif role == UserRole.AGENT and assignee_id:
        requests = [r for r in requests if r["assignee_id"] == assignee_id or r["assignee_id"] is None]
    
    requests.sort(key=lambda r: r["created_at"], reverse=True)
    return [Request(**r) for r in requests[:limit]]


def get_report_summary(date_from: datetime, date_to: datetime) -> dict:
    """Get report summary for date range."""
    requests = [
        r for r in _store["requests"].values()
        if r["created_at"] >= date_from and r["created_at"] <= date_to
    ]
    
    total = len(requests)
    resolved = [r for r in requests if r["status"] == RequestStatus.RESOLVED]
    resolved_count = len(resolved)
    
    # Resolution time
    resolution_times = []
    for r in resolved:
        if r["resolved_at"]:
            delta = r["resolved_at"] - r["created_at"]
            resolution_times.append(delta.total_seconds() / 3600)
    avg_resolution = sum(resolution_times) / len(resolution_times) if resolution_times else None
    
    # SLA compliance (simplified - assume 24h SLA)
    sla_compliant = len([t for t in resolution_times if t <= 24])
    sla_compliance_rate = (sla_compliant / resolved_count * 100) if resolved_count > 0 else 100.0
    
    return {
        "total_requests": total,
        "resolved_requests": resolved_count,
        "avg_resolution_time_hours": round(avg_resolution, 1) if avg_resolution else None,
        "sla_compliance_rate": round(sla_compliance_rate, 1),
        "first_response_time_hours": 2.5,  # Simulated
        "reopen_rate": 3.2,  # Simulated
    }


def get_category_breakdown(date_from: datetime, date_to: datetime) -> list[dict]:
    """Get request breakdown by category."""
    requests = [
        r for r in _store["requests"].values()
        if r["created_at"] >= date_from and r["created_at"] <= date_to
    ]
    
    total = len(requests) or 1
    counts = {}
    for r in requests:
        cat = get_category(r["category_id"])
        if cat:
            if cat.id not in counts:
                counts[cat.id] = {"id": cat.id, "name": cat.name, "count": 0}
            counts[cat.id]["count"] += 1
    
    result = sorted(counts.values(), key=lambda x: x["count"], reverse=True)
    return [
        {
            "category_id": c["id"],
            "category_name": c["name"],
            "count": c["count"],
            "percentage": round(c["count"] / total * 100, 1),
        }
        for c in result
    ]


def get_agent_performance(date_from: datetime, date_to: datetime) -> list[dict]:
    """Get agent performance metrics."""
    agents = get_agents()
    result = []
    
    for agent in agents:
        requests = [
            r for r in _store["requests"].values()
            if r["assignee_id"] == agent.id
            and r["created_at"] >= date_from
            and r["created_at"] <= date_to
        ]
        
        assigned_count = len(requests)
        resolved = [r for r in requests if r["status"] == RequestStatus.RESOLVED]
        resolved_count = len(resolved)
        
        resolution_times = []
        for r in resolved:
            if r["resolved_at"]:
                delta = r["resolved_at"] - r["created_at"]
                resolution_times.append(delta.total_seconds() / 3600)
        
        avg_resolution = sum(resolution_times) / len(resolution_times) if resolution_times else None
        sla_compliant = len([t for t in resolution_times if t <= 24])
        sla_rate = (sla_compliant / resolved_count * 100) if resolved_count > 0 else 100.0
        
        result.append({
            "agent_id": agent.id,
            "agent_name": f"{agent.first_name} {agent.last_name}",
            "assigned_count": assigned_count,
            "resolved_count": resolved_count,
            "avg_resolution_time_hours": round(avg_resolution, 1) if avg_resolution else None,
            "sla_compliance_rate": round(sla_rate, 1),
        })
    
    return sorted(result, key=lambda x: x["resolved_count"], reverse=True)


def get_weekly_volume(date_from: datetime, date_to: datetime) -> list[dict]:
    """Get weekly request volume."""
    requests = [
        r for r in _store["requests"].values()
        if r["created_at"] >= date_from and r["created_at"] <= date_to
    ]
    
    # Group by week
    weeks = {}
    for r in requests:
        week_start = r["created_at"] - timedelta(days=r["created_at"].weekday())
        week_key = week_start.strftime("%Y-%m-%d")
        if week_key not in weeks:
            weeks[week_key] = 0
        weeks[week_key] += 1
    
    return [{"week_start": k, "count": v} for k, v in sorted(weeks.items())]


def _seed() -> None:
    """Seed the database with sample data."""
    # Only seed if empty
    if _store["users"]:
        return
    
    # Create users
    admin = create_user(
        email="admin@helpdesk.com",
        password="password123",
        first_name="Sarah",
        last_name="Admin",
        role=UserRole.ADMIN,
        department="Operations",
        location="Building A",
    )
    
    agent1 = create_user(
        email="john.agent@helpdesk.com",
        password="password123",
        first_name="John",
        last_name="Smith",
        role=UserRole.AGENT,
        department="Facilities",
        location="Building A",
    )
    
    agent2 = create_user(
        email="emily.agent@helpdesk.com",
        password="password123",
        first_name="Emily",
        last_name="Johnson",
        role=UserRole.AGENT,
        department="Facilities",
        location="Building B",
    )
    
    employee1 = create_user(
        email="mike.employee@company.com",
        password="password123",
        first_name="Mike",
        last_name="Wilson",
        role=UserRole.EMPLOYEE,
        department="Engineering",
        location="Floor 3",
    )
    
    employee2 = create_user(
        email="lisa.employee@company.com",
        password="password123",
        first_name="Lisa",
        last_name="Brown",
        role=UserRole.EMPLOYEE,
        department="Marketing",
        location="Floor 2",
    )
    
    # Create categories
    facilities = create_category("Facilities Maintenance", "General facilities and maintenance requests")
    create_subcategory(facilities.id, "HVAC Issues", "Heating, ventilation, and air conditioning")
    create_subcategory(facilities.id, "Plumbing", "Water and plumbing issues")
    create_subcategory(facilities.id, "Electrical", "Electrical and power issues")
    create_subcategory(facilities.id, "Structural", "Building structure issues")
    hvac_sub = create_subcategory(facilities.id, "General Repairs", "Other maintenance requests")
    
    cleaning = create_category("Cleaning Services", "Cleaning and sanitation requests")
    create_subcategory(cleaning.id, "Regular Cleaning", "Routine cleaning services")
    create_subcategory(cleaning.id, "Deep Cleaning", "Thorough cleaning services")
    spill_sub = create_subcategory(cleaning.id, "Spill Cleanup", "Emergency spill cleanup")
    create_subcategory(cleaning.id, "Restroom Issues", "Restroom cleaning and supplies")
    
    equipment = create_category("Office Equipment", "Office equipment and furniture")
    furniture_sub = create_subcategory(equipment.id, "Furniture", "Desks, chairs, storage")
    create_subcategory(equipment.id, "Conference Room Setup", "Meeting room equipment")
    create_subcategory(equipment.id, "Kitchen Equipment", "Kitchen appliances")
    create_subcategory(equipment.id, "Vending Machines", "Vending machine issues")
    
    safety = create_category("Safety & Security", "Safety and security concerns")
    create_subcategory(safety.id, "Access Control", "Badge and access issues")
    lighting_sub = create_subcategory(safety.id, "Lighting Issues", "Lighting repairs")
    create_subcategory(safety.id, "Emergency Equipment", "Fire extinguishers, AED, etc.")
    create_subcategory(safety.id, "Safety Hazards", "General safety concerns")
    
    space = create_category("Space Management", "Workspace and space allocation")
    create_subcategory(space.id, "Desk/Office Assignment", "Workspace allocation")
    create_subcategory(space.id, "Meeting Room Booking", "Conference room issues")
    parking_sub = create_subcategory(space.id, "Parking", "Parking requests")
    create_subcategory(space.id, "Storage Requests", "Storage space needs")
    
    # Create SLA rules
    create_sla_rule("Critical Priority", Priority.CRITICAL, 1, 4)
    create_sla_rule("High Priority", Priority.HIGH, 2, 8)
    create_sla_rule("Medium Priority", Priority.MEDIUM, 4, 24)
    create_sla_rule("Low Priority", Priority.LOW, 8, 72)
    
    # Create sample requests
    now = _now()
    
    # Request 1 - New
    req1 = create_request(
        title="Air conditioning not working in Conference Room B",
        description="The air conditioning unit in Conference Room B on the 3rd floor has stopped working. The room temperature is uncomfortably warm, making it difficult to hold meetings. This has been an issue since yesterday morning.",
        category_id=facilities.id,
        subcategory_id=hvac_sub.id if hvac_sub else None,
        requester_id=employee1.id,
        priority=Priority.HIGH,
    )
    
    # Request 2 - In Progress
    req2 = create_request(
        title="Broken office chair needs replacement",
        description="My office chair has a broken wheel and the height adjustment mechanism is no longer functioning. I've been using a temporary chair but it's causing back discomfort. Would appreciate a replacement as soon as possible.",
        category_id=equipment.id,
        subcategory_id=furniture_sub.id if furniture_sub else None,
        requester_id=employee2.id,
        priority=Priority.MEDIUM,
        assignee_id=agent1.id,
    )
    update_request(req2.id, agent1.id, status=RequestStatus.IN_PROGRESS)
    
    # Request 3 - Pending
    req3 = create_request(
        title="Parking permit renewal request",
        description="My current parking permit expires at the end of this month. I would like to request a renewal for the underground parking lot in Building A. My current permit number is PKG-2023-0456.",
        category_id=space.id,
        subcategory_id=parking_sub.id if parking_sub else None,
        requester_id=employee1.id,
        priority=Priority.LOW,
        assignee_id=agent2.id,
    )
    update_request(req3.id, agent2.id, status=RequestStatus.IN_PROGRESS)
    update_request(req3.id, agent2.id, status=RequestStatus.PENDING)
    create_comment(req3.id, agent2.id, "Waiting for parking office to confirm availability.", CommentType.PUBLIC)
    
    # Request 4 - Resolved
    req4 = create_request(
        title="Light flickering in hallway near elevator",
        description="The fluorescent light in the hallway near the elevator on Floor 2 has been flickering intermittently for the past week. It's quite distracting and could potentially be a safety concern.",
        category_id=safety.id,
        subcategory_id=lighting_sub.id if lighting_sub else None,
        requester_id=employee2.id,
        priority=Priority.MEDIUM,
        assignee_id=agent1.id,
    )
    update_request(req4.id, agent1.id, status=RequestStatus.IN_PROGRESS)
    create_comment(req4.id, agent1.id, "Maintenance team has been notified. Will replace the bulb today.", CommentType.PUBLIC)
    update_request(req4.id, agent1.id, status=RequestStatus.RESOLVED)
    create_comment(req4.id, agent1.id, "Light bulb has been replaced. Please confirm if the issue is resolved.", CommentType.PUBLIC)
    
    # Request 5 - New, Critical
    req5 = create_request(
        title="Water leak in server room ceiling",
        description="There is an active water leak coming from the ceiling in the server room on Floor 4. Water is dripping near the equipment racks. This is urgent and needs immediate attention to prevent damage to critical infrastructure.",
        category_id=facilities.id,
        subcategory_id=hvac_sub.id if hvac_sub else None,
        requester_id=employee1.id,
        priority=Priority.CRITICAL,
    )
    
    # Request 6 - Closed
    req6 = create_request(
        title="Coffee spill cleanup in break room",
        description="There was a coffee spill in the break room on Floor 1. The area near the coffee machine has coffee stains on the floor that need cleaning. There's also some coffee splashed on the wall.",
        category_id=cleaning.id,
        subcategory_id=spill_sub.id if spill_sub else None,
        requester_id=employee2.id,
        priority=Priority.LOW,
        assignee_id=agent2.id,
    )
    update_request(req6.id, agent2.id, status=RequestStatus.IN_PROGRESS)
    update_request(req6.id, agent2.id, status=RequestStatus.RESOLVED)
    update_request(req6.id, admin.id, status=RequestStatus.CLOSED)
    
    # Add some more historical data for reports
    for i in range(15):
        days_ago = i + 5
        created_date = now - timedelta(days=days_ago)
        req = create_request(
            title=f"Historical request #{i+1}",
            description="This is a historical request created for reporting purposes. It contains sample data to demonstrate the reporting functionality of the helpdesk system.",
            category_id=[facilities.id, cleaning.id, equipment.id, safety.id, space.id][i % 5],
            requester_id=[employee1.id, employee2.id][i % 2],
            priority=[Priority.LOW, Priority.MEDIUM, Priority.HIGH][i % 3],
            assignee_id=[agent1.id, agent2.id][i % 2],
        )
        # Backdate the request
        _store["requests"][req.id]["created_at"] = created_date
        
        # Resolve some requests
        if i % 2 == 0:
            _store["requests"][req.id]["status"] = RequestStatus.RESOLVED
            _store["requests"][req.id]["resolved_at"] = created_date + timedelta(hours=8 + (i % 24))


# Seed on module load
_seed()
