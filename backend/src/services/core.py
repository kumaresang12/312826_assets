"""In-memory data store and CRUD operations for Service Request Tracker."""

import uuid
from datetime import datetime, timedelta
from typing import Optional

from src.schemas import (
    ActivityAction,
    ActivityLog,
    Attachment,
    Category,
    Comment,
    CommentType,
    GeneralSettings,
    Notification,
    NotificationSettings,
    NotificationType,
    Priority,
    RequestStatus,
    ServiceRequest,
    SLARule,
    SLAStatus,
    User,
    UserRole,
    UserStatus,
)

# In-memory data store
_store: dict = {
    "users": {},
    "categories": {},
    "sla_rules": {},
    "requests": {},
    "comments": {},
    "attachments": {},
    "activity_logs": {},
    "notifications": {},
    "settings": {
        "general": None,
        "notification": None,
    },
    "request_counter": 0,
}


def _gen_id() -> str:
    """Generate a unique ID."""
    return str(uuid.uuid4())


def _now() -> datetime:
    """Get current UTC timestamp."""
    return datetime.utcnow()


def _gen_ticket_id() -> str:
    """Generate a ticket ID in format REQ-YYYYMM-XXXXX."""
    _store["request_counter"] += 1
    now = _now()
    return f"REQ-{now.year}{now.month:02d}-{_store['request_counter']:05d}"


# User CRUD
def create_user(
    email: str,
    password: str,
    first_name: str,
    last_name: str,
    role: UserRole = UserRole.EMPLOYEE,
    department: Optional[str] = None,
) -> User:
    """Create a new user."""
    user_id = _gen_id()
    now = _now()
    user_data = {
        "id": user_id,
        "email": email,
        "password_hash": password,  # In production, hash this properly
        "first_name": first_name,
        "last_name": last_name,
        "role": role,
        "department": department,
        "status": UserStatus.ACTIVE,
        "avatar_url": None,
        "last_login_at": None,
        "created_at": now,
        "updated_at": now,
    }
    _store["users"][user_id] = user_data
    return User(**{k: v for k, v in user_data.items() if k != "password_hash"})


def get_user_by_id(user_id: str) -> Optional[User]:
    """Get user by ID."""
    data = _store["users"].get(user_id)
    if data:
        return User(**{k: v for k, v in data.items() if k != "password_hash"})
    return None


def get_user_by_email(email: str) -> Optional[dict]:
    """Get user by email (includes password_hash for auth)."""
    for data in _store["users"].values():
        if data["email"].lower() == email.lower():
            return data
    return None


def get_all_users(role: Optional[UserRole] = None, status: Optional[UserStatus] = None) -> list[User]:
    """Get all users with optional filters."""
    users = []
    for data in _store["users"].values():
        if role and data["role"] != role:
            continue
        if status and data["status"] != status:
            continue
        users.append(User(**{k: v for k, v in data.items() if k != "password_hash"}))
    return sorted(users, key=lambda u: u.created_at, reverse=True)


def update_user(user_id: str, **updates) -> Optional[User]:
    """Update user fields."""
    if user_id not in _store["users"]:
        return None
    _store["users"][user_id].update(updates)
    _store["users"][user_id]["updated_at"] = _now()
    return get_user_by_id(user_id)


def delete_user(user_id: str) -> bool:
    """Delete a user."""
    if user_id in _store["users"]:
        del _store["users"][user_id]
        return True
    return False


# Category CRUD
def create_category(
    name: str,
    description: Optional[str] = None,
    parent_id: Optional[str] = None,
    icon: Optional[str] = None,
    default_assignee_id: Optional[str] = None,
    sort_order: int = 0,
) -> Category:
    """Create a new category."""
    cat_id = _gen_id()
    now = _now()
    cat_data = {
        "id": cat_id,
        "name": name,
        "description": description,
        "parent_id": parent_id,
        "icon": icon,
        "default_assignee_id": default_assignee_id,
        "sort_order": sort_order,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    _store["categories"][cat_id] = cat_data
    return Category(**cat_data)


def get_category_by_id(cat_id: str) -> Optional[Category]:
    """Get category by ID."""
    data = _store["categories"].get(cat_id)
    if data:
        return Category(**data)
    return None


def get_all_categories(parent_id: Optional[str] = None, active_only: bool = True) -> list[Category]:
    """Get all categories with optional filters."""
    categories = []
    for data in _store["categories"].values():
        if active_only and not data["is_active"]:
            continue
        if parent_id is not None and data["parent_id"] != parent_id:
            continue
        categories.append(Category(**data))
    return sorted(categories, key=lambda c: c.sort_order)


def update_category(cat_id: str, **updates) -> Optional[Category]:
    """Update category fields."""
    if cat_id not in _store["categories"]:
        return None
    _store["categories"][cat_id].update(updates)
    _store["categories"][cat_id]["updated_at"] = _now()
    return get_category_by_id(cat_id)


def delete_category(cat_id: str) -> bool:
    """Delete a category."""
    if cat_id in _store["categories"]:
        del _store["categories"][cat_id]
        return True
    return False


# SLA Rule CRUD
def create_sla_rule(
    name: str,
    first_response_hours: int,
    resolution_hours: int,
    priority: Optional[Priority] = None,
    category_id: Optional[str] = None,
    escalation_percentage: int = 80,
    notify_user_ids: Optional[list[str]] = None,
) -> SLARule:
    """Create a new SLA rule."""
    rule_id = _gen_id()
    now = _now()
    rule_data = {
        "id": rule_id,
        "name": name,
        "priority": priority,
        "category_id": category_id,
        "first_response_hours": first_response_hours,
        "resolution_hours": resolution_hours,
        "escalation_percentage": escalation_percentage,
        "notify_user_ids": notify_user_ids or [],
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    _store["sla_rules"][rule_id] = rule_data
    return SLARule(**rule_data)


def get_sla_rule_by_id(rule_id: str) -> Optional[SLARule]:
    """Get SLA rule by ID."""
    data = _store["sla_rules"].get(rule_id)
    if data:
        return SLARule(**data)
    return None


def get_all_sla_rules(active_only: bool = True) -> list[SLARule]:
    """Get all SLA rules."""
    rules = []
    for data in _store["sla_rules"].values():
        if active_only and not data["is_active"]:
            continue
        rules.append(SLARule(**data))
    return rules


def get_sla_rule_for_request(priority: Priority, category_id: str) -> Optional[SLARule]:
    """Find the best matching SLA rule for a request."""
    # Priority: exact match (priority + category) > category only > priority only
    rules = get_all_sla_rules()
    exact_match = None
    category_match = None
    priority_match = None

    for rule in rules:
        if rule.priority == priority and rule.category_id == category_id:
            exact_match = rule
            break
        if rule.category_id == category_id and not rule.priority:
            category_match = rule
        if rule.priority == priority and not rule.category_id:
            priority_match = rule

    return exact_match or category_match or priority_match


def update_sla_rule(rule_id: str, **updates) -> Optional[SLARule]:
    """Update SLA rule fields."""
    if rule_id not in _store["sla_rules"]:
        return None
    _store["sla_rules"][rule_id].update(updates)
    _store["sla_rules"][rule_id]["updated_at"] = _now()
    return get_sla_rule_by_id(rule_id)


def delete_sla_rule(rule_id: str) -> bool:
    """Delete an SLA rule."""
    if rule_id in _store["sla_rules"]:
        del _store["sla_rules"][rule_id]
        return True
    return False


# Request CRUD
def create_request(
    title: str,
    description: str,
    category_id: str,
    requester_id: str,
    priority: Priority = Priority.MEDIUM,
    due_date: Optional[datetime] = None,
    assignee_id: Optional[str] = None,
) -> ServiceRequest:
    """Create a new service request."""
    req_id = _gen_id()
    ticket_id = _gen_ticket_id()
    now = _now()

    # Auto-assign if not specified
    if not assignee_id:
        cat = get_category_by_id(category_id)
        if cat and cat.default_assignee_id:
            assignee_id = cat.default_assignee_id
        else:
            # Round-robin among agents
            agents = get_all_users(role=UserRole.AGENT, status=UserStatus.ACTIVE)
            if agents:
                assignee_id = agents[0].id

    # Find applicable SLA rule
    sla_rule = get_sla_rule_for_request(priority, category_id)
    sla_rule_id = sla_rule.id if sla_rule else None

    req_data = {
        "id": req_id,
        "ticket_id": ticket_id,
        "title": title,
        "description": description,
        "category_id": category_id,
        "requester_id": requester_id,
        "assignee_id": assignee_id,
        "priority": priority,
        "status": RequestStatus.OPEN,
        "due_date": due_date,
        "sla_rule_id": sla_rule_id,
        "sla_status": SLAStatus.ON_TRACK,
        "first_response_at": None,
        "resolved_at": None,
        "closed_at": None,
        "is_deleted": False,
        "created_at": now,
        "updated_at": now,
    }
    _store["requests"][req_id] = req_data

    # Log creation activity
    create_activity_log(
        request_id=req_id,
        user_id=requester_id,
        action=ActivityAction.CREATED,
        new_value=ticket_id,
    )

    return _enrich_request(req_data)


def _enrich_request(req_data: dict) -> ServiceRequest:
    """Enrich request data with related entities."""
    data = dict(req_data)
    data["requester"] = get_user_by_id(req_data["requester_id"])
    data["assignee"] = get_user_by_id(req_data["assignee_id"]) if req_data["assignee_id"] else None
    data["category"] = get_category_by_id(req_data["category_id"])
    return ServiceRequest(**data)


def get_request_by_id(req_id: str, include_deleted: bool = False) -> Optional[ServiceRequest]:
    """Get request by ID."""
    data = _store["requests"].get(req_id)
    if data and (include_deleted or not data["is_deleted"]):
        return _enrich_request(data)
    return None


def get_requests(
    requester_id: Optional[str] = None,
    assignee_id: Optional[str] = None,
    status: Optional[list[RequestStatus]] = None,
    priority: Optional[list[Priority]] = None,
    category_id: Optional[str] = None,
    search: Optional[str] = None,
    include_deleted: bool = False,
) -> list[ServiceRequest]:
    """Get requests with filters."""
    requests = []
    for data in _store["requests"].values():
        if not include_deleted and data["is_deleted"]:
            continue
        if requester_id and data["requester_id"] != requester_id:
            continue
        if assignee_id and data["assignee_id"] != assignee_id:
            continue
        if status and data["status"] not in status:
            continue
        if priority and data["priority"] not in priority:
            continue
        if category_id and data["category_id"] != category_id:
            continue
        if search:
            search_lower = search.lower()
            if (
                search_lower not in data["title"].lower()
                and search_lower not in data["description"].lower()
                and search_lower not in data["ticket_id"].lower()
            ):
                continue
        requests.append(_enrich_request(data))
    return sorted(requests, key=lambda r: r.created_at, reverse=True)


def update_request(req_id: str, user_id: str, **updates) -> Optional[ServiceRequest]:
    """Update request fields."""
    if req_id not in _store["requests"]:
        return None

    old_data = dict(_store["requests"][req_id])
    now = _now()

    # Handle status changes
    if "status" in updates and updates["status"] != old_data["status"]:
        create_activity_log(
            request_id=req_id,
            user_id=user_id,
            action=ActivityAction.STATUS_CHANGED,
            old_value=old_data["status"].value if isinstance(old_data["status"], RequestStatus) else old_data["status"],
            new_value=updates["status"].value if isinstance(updates["status"], RequestStatus) else updates["status"],
        )
        if updates["status"] == RequestStatus.RESOLVED:
            updates["resolved_at"] = now
        elif updates["status"] == RequestStatus.CLOSED:
            updates["closed_at"] = now

    # Handle priority changes
    if "priority" in updates and updates["priority"] != old_data["priority"]:
        create_activity_log(
            request_id=req_id,
            user_id=user_id,
            action=ActivityAction.PRIORITY_CHANGED,
            old_value=old_data["priority"].value if isinstance(old_data["priority"], Priority) else old_data["priority"],
            new_value=updates["priority"].value if isinstance(updates["priority"], Priority) else updates["priority"],
        )

    # Handle assignment changes
    if "assignee_id" in updates and updates["assignee_id"] != old_data["assignee_id"]:
        old_assignee = get_user_by_id(old_data["assignee_id"]) if old_data["assignee_id"] else None
        new_assignee = get_user_by_id(updates["assignee_id"]) if updates["assignee_id"] else None
        create_activity_log(
            request_id=req_id,
            user_id=user_id,
            action=ActivityAction.ASSIGNED,
            old_value=f"{old_assignee.first_name} {old_assignee.last_name}" if old_assignee else None,
            new_value=f"{new_assignee.first_name} {new_assignee.last_name}" if new_assignee else None,
        )

    _store["requests"][req_id].update(updates)
    _store["requests"][req_id]["updated_at"] = now
    return get_request_by_id(req_id)


def delete_request(req_id: str, soft: bool = True) -> bool:
    """Delete a request."""
    if req_id in _store["requests"]:
        if soft:
            _store["requests"][req_id]["is_deleted"] = True
            _store["requests"][req_id]["updated_at"] = _now()
        else:
            del _store["requests"][req_id]
        return True
    return False


# Comment CRUD
def create_comment(
    request_id: str,
    user_id: str,
    content: str,
    comment_type: CommentType = CommentType.PUBLIC,
) -> Comment:
    """Create a new comment."""
    comment_id = _gen_id()
    now = _now()
    comment_data = {
        "id": comment_id,
        "request_id": request_id,
        "user_id": user_id,
        "content": content,
        "comment_type": comment_type,
        "is_deleted": False,
        "created_at": now,
        "updated_at": now,
    }
    _store["comments"][comment_id] = comment_data

    # Check if this is the first agent response
    user = get_user_by_id(user_id)
    if user and user.role in [UserRole.AGENT, UserRole.ADMIN]:
        req_data = _store["requests"].get(request_id)
        if req_data and not req_data["first_response_at"]:
            _store["requests"][request_id]["first_response_at"] = now

    # Log activity
    create_activity_log(
        request_id=request_id,
        user_id=user_id,
        action=ActivityAction.COMMENT_ADDED,
        new_value=f"{comment_type.value} comment",
    )

    return _enrich_comment(comment_data)


def _enrich_comment(comment_data: dict) -> Comment:
    """Enrich comment data with user info."""
    data = dict(comment_data)
    data["user"] = get_user_by_id(comment_data["user_id"])
    data["attachments"] = get_attachments_for_comment(comment_data["id"])
    return Comment(**data)


def get_comment_by_id(comment_id: str) -> Optional[Comment]:
    """Get comment by ID."""
    data = _store["comments"].get(comment_id)
    if data and not data["is_deleted"]:
        return _enrich_comment(data)
    return None


def get_comments_for_request(request_id: str, include_internal: bool = True) -> list[Comment]:
    """Get all comments for a request."""
    comments = []
    for data in _store["comments"].values():
        if data["request_id"] != request_id:
            continue
        if data["is_deleted"]:
            continue
        if not include_internal and data["comment_type"] == CommentType.INTERNAL:
            continue
        comments.append(_enrich_comment(data))
    return sorted(comments, key=lambda c: c.created_at)


def update_comment(comment_id: str, user_id: str, **updates) -> Optional[Comment]:
    """Update comment fields."""
    if comment_id not in _store["comments"]:
        return None
    _store["comments"][comment_id].update(updates)
    _store["comments"][comment_id]["updated_at"] = _now()

    # Log activity
    comment = _store["comments"][comment_id]
    create_activity_log(
        request_id=comment["request_id"],
        user_id=user_id,
        action=ActivityAction.COMMENT_EDITED,
    )

    return get_comment_by_id(comment_id)


def delete_comment(comment_id: str, user_id: str) -> bool:
    """Delete a comment."""
    if comment_id in _store["comments"]:
        comment = _store["comments"][comment_id]
        _store["comments"][comment_id]["is_deleted"] = True
        _store["comments"][comment_id]["updated_at"] = _now()

        create_activity_log(
            request_id=comment["request_id"],
            user_id=user_id,
            action=ActivityAction.COMMENT_DELETED,
        )
        return True
    return False


# Attachment CRUD
def create_attachment(
    filename: str,
    original_filename: str,
    file_path: str,
    file_size: int,
    mime_type: str,
    uploaded_by: str,
    request_id: Optional[str] = None,
    comment_id: Optional[str] = None,
) -> Attachment:
    """Create a new attachment."""
    att_id = _gen_id()
    att_data = {
        "id": att_id,
        "request_id": request_id,
        "comment_id": comment_id,
        "filename": filename,
        "original_filename": original_filename,
        "file_path": file_path,
        "file_size": file_size,
        "mime_type": mime_type,
        "uploaded_by": uploaded_by,
        "is_deleted": False,
        "created_at": _now(),
    }
    _store["attachments"][att_id] = att_data

    if request_id:
        create_activity_log(
            request_id=request_id,
            user_id=uploaded_by,
            action=ActivityAction.ATTACHMENT_ADDED,
            new_value=original_filename,
        )

    return Attachment(**att_data)


def get_attachments_for_request(request_id: str) -> list[Attachment]:
    """Get all attachments for a request."""
    attachments = []
    for data in _store["attachments"].values():
        if data["request_id"] == request_id and not data["is_deleted"]:
            attachments.append(Attachment(**data))
    return attachments


def get_attachments_for_comment(comment_id: str) -> list[Attachment]:
    """Get all attachments for a comment."""
    attachments = []
    for data in _store["attachments"].values():
        if data["comment_id"] == comment_id and not data["is_deleted"]:
            attachments.append(Attachment(**data))
    return attachments


def delete_attachment(att_id: str, user_id: str) -> bool:
    """Delete an attachment."""
    if att_id in _store["attachments"]:
        att = _store["attachments"][att_id]
        _store["attachments"][att_id]["is_deleted"] = True

        if att["request_id"]:
            create_activity_log(
                request_id=att["request_id"],
                user_id=user_id,
                action=ActivityAction.ATTACHMENT_DELETED,
                old_value=att["original_filename"],
            )
        return True
    return False


# Activity Log CRUD
def create_activity_log(
    request_id: str,
    user_id: str,
    action: ActivityAction,
    old_value: Optional[str] = None,
    new_value: Optional[str] = None,
    ip_address: Optional[str] = None,
) -> ActivityLog:
    """Create an activity log entry."""
    log_id = _gen_id()
    log_data = {
        "id": log_id,
        "request_id": request_id,
        "user_id": user_id,
        "action": action,
        "old_value": old_value,
        "new_value": new_value,
        "ip_address": ip_address,
        "created_at": _now(),
    }
    _store["activity_logs"][log_id] = log_data
    return _enrich_activity_log(log_data)


def _enrich_activity_log(log_data: dict) -> ActivityLog:
    """Enrich activity log with user info."""
    data = dict(log_data)
    data["user"] = get_user_by_id(log_data["user_id"])
    return ActivityLog(**data)


def get_activity_logs_for_request(request_id: str) -> list[ActivityLog]:
    """Get all activity logs for a request."""
    logs = []
    for data in _store["activity_logs"].values():
        if data["request_id"] == request_id:
            logs.append(_enrich_activity_log(data))
    return sorted(logs, key=lambda l: l.created_at, reverse=True)


# Notification CRUD
def create_notification(
    user_id: str,
    notification_type: NotificationType,
    title: str,
    content: str,
) -> Notification:
    """Create a notification."""
    notif_id = _gen_id()
    notif_data = {
        "id": notif_id,
        "user_id": user_id,
        "type": notification_type,
        "title": title,
        "content": content,
        "read": False,
        "created_at": _now(),
    }
    _store["notifications"][notif_id] = notif_data
    return Notification(**notif_data)


def get_notifications_for_user(user_id: str, unread_only: bool = False) -> list[Notification]:
    """Get notifications for a user."""
    notifications = []
    for data in _store["notifications"].values():
        if data["user_id"] != user_id:
            continue
        if unread_only and data["read"]:
            continue
        notifications.append(Notification(**data))
    return sorted(notifications, key=lambda n: n.created_at, reverse=True)


def mark_notification_read(notif_id: str) -> bool:
    """Mark a notification as read."""
    if notif_id in _store["notifications"]:
        _store["notifications"][notif_id]["read"] = True
        return True
    return False


# Settings
def get_general_settings() -> GeneralSettings:
    """Get general settings."""
    if _store["settings"]["general"]:
        return _store["settings"]["general"]
    return GeneralSettings()


def update_general_settings(settings: GeneralSettings) -> GeneralSettings:
    """Update general settings."""
    _store["settings"]["general"] = settings
    return settings


def get_notification_settings() -> NotificationSettings:
    """Get notification settings."""
    if _store["settings"]["notification"]:
        return _store["settings"]["notification"]
    return NotificationSettings()


def update_notification_settings(settings: NotificationSettings) -> NotificationSettings:
    """Update notification settings."""
    _store["settings"]["notification"] = settings
    return settings


# Dashboard and Reports
def get_kpi_stats(
    requester_id: Optional[str] = None,
    assignee_id: Optional[str] = None,
) -> dict:
    """Get KPI statistics."""
    requests = get_requests(requester_id=requester_id, assignee_id=assignee_id)
    total = len(requests)
    open_count = len([r for r in requests if r.status not in [RequestStatus.RESOLVED, RequestStatus.CLOSED]])
    resolved_count = len([r for r in requests if r.status == RequestStatus.RESOLVED])

    # Calculate average resolution time
    resolved_requests = [r for r in requests if r.resolved_at]
    if resolved_requests:
        total_hours = sum(
            (r.resolved_at - r.created_at).total_seconds() / 3600
            for r in resolved_requests
        )
        avg_resolution_hours = total_hours / len(resolved_requests)
    else:
        avg_resolution_hours = 0

    return {
        "total_requests": total,
        "open_requests": open_count,
        "resolved_requests": resolved_count,
        "avg_resolution_hours": round(avg_resolution_hours, 1),
    }


def get_status_distribution() -> list[dict]:
    """Get request distribution by status."""
    requests = get_requests()
    distribution = {}
    for status in RequestStatus:
        distribution[status] = 0
    for r in requests:
        distribution[r.status] += 1
    return [{"status": k, "count": v} for k, v in distribution.items()]


def get_request_trends(days: int = 30) -> list[dict]:
    """Get request trends over time."""
    requests = get_requests()
    now = _now()
    trends = {}

    for i in range(days):
        date = (now - timedelta(days=i)).strftime("%Y-%m-%d")
        trends[date] = {"date": date, "created": 0, "resolved": 0}

    for r in requests:
        created_date = r.created_at.strftime("%Y-%m-%d")
        if created_date in trends:
            trends[created_date]["created"] += 1
        if r.resolved_at:
            resolved_date = r.resolved_at.strftime("%Y-%m-%d")
            if resolved_date in trends:
                trends[resolved_date]["resolved"] += 1

    return sorted(trends.values(), key=lambda t: t["date"])


def get_agent_performance() -> list[dict]:
    """Get agent performance metrics."""
    agents = get_all_users(role=UserRole.AGENT)
    performance = []

    for agent in agents:
        requests = get_requests(assignee_id=agent.id)
        assigned = len(requests)
        resolved = [r for r in requests if r.status == RequestStatus.RESOLVED]

        # Calculate average resolution time
        if resolved:
            total_hours = sum(
                (r.resolved_at - r.created_at).total_seconds() / 3600
                for r in resolved
                if r.resolved_at
            )
            avg_hours = total_hours / len(resolved)
        else:
            avg_hours = 0

        # Calculate SLA compliance
        sla_compliant = len([r for r in resolved if r.sla_status != SLAStatus.BREACHED])
        sla_rate = (sla_compliant / len(resolved) * 100) if resolved else 100

        performance.append({
            "agent_id": agent.id,
            "agent_name": f"{agent.first_name} {agent.last_name}",
            "assigned_count": assigned,
            "resolved_count": len(resolved),
            "avg_resolution_hours": round(avg_hours, 1),
            "sla_compliance_percentage": round(sla_rate, 1),
        })

    return performance


# Seed data
def _seed() -> None:
    """Seed initial data for development."""
    if _store["users"]:
        return  # Already seeded

    # Create users
    admin = create_user(
        email="admin@example.com",
        password="admin123",
        first_name="Admin",
        last_name="User",
        role=UserRole.ADMIN,
        department="IT",
    )
    _store["users"][admin.id]["role"] = UserRole.ADMIN

    agent1 = create_user(
        email="agent1@example.com",
        password="agent123",
        first_name="Sarah",
        last_name="Johnson",
        role=UserRole.AGENT,
        department="Support",
    )
    _store["users"][agent1.id]["role"] = UserRole.AGENT

    agent2 = create_user(
        email="agent2@example.com",
        password="agent123",
        first_name="Mike",
        last_name="Smith",
        role=UserRole.AGENT,
        department="Support",
    )
    _store["users"][agent2.id]["role"] = UserRole.AGENT

    emp1 = create_user(
        email="employee@example.com",
        password="employee123",
        first_name="John",
        last_name="Doe",
        role=UserRole.EMPLOYEE,
        department="Marketing",
    )

    emp2 = create_user(
        email="jane@example.com",
        password="jane123",
        first_name="Jane",
        last_name="Williams",
        role=UserRole.EMPLOYEE,
        department="Sales",
    )

    # Create categories
    it_cat = create_category(
        name="IT Support",
        description="Technical support and IT issues",
        icon="computer",
        default_assignee_id=agent1.id,
    )

    hw_cat = create_category(
        name="Hardware",
        description="Hardware issues and requests",
        parent_id=it_cat.id,
        icon="desktop",
    )

    sw_cat = create_category(
        name="Software",
        description="Software issues and installations",
        parent_id=it_cat.id,
        icon="code",
    )

    hr_cat = create_category(
        name="HR Services",
        description="Human resources requests",
        icon="users",
        default_assignee_id=agent2.id,
    )

    facilities_cat = create_category(
        name="Facilities",
        description="Building and facilities requests",
        icon="building",
    )

    # Create SLA rules
    create_sla_rule(
        name="Critical Priority SLA",
        priority=Priority.CRITICAL,
        first_response_hours=1,
        resolution_hours=4,
    )

    create_sla_rule(
        name="High Priority SLA",
        priority=Priority.HIGH,
        first_response_hours=4,
        resolution_hours=8,
    )

    create_sla_rule(
        name="Medium Priority SLA",
        priority=Priority.MEDIUM,
        first_response_hours=8,
        resolution_hours=24,
    )

    create_sla_rule(
        name="Low Priority SLA",
        priority=Priority.LOW,
        first_response_hours=24,
        resolution_hours=72,
    )

    # Create sample requests
    req1 = create_request(
        title="Laptop not starting properly",
        description="My laptop shows a blue screen error when I try to boot it. The error code is DRIVER_IRQL_NOT_LESS_OR_EQUAL. I need urgent help as I have an important presentation today.",
        category_id=hw_cat.id,
        requester_id=emp1.id,
        priority=Priority.HIGH,
        assignee_id=agent1.id,
    )
    _store["requests"][req1.id]["status"] = RequestStatus.IN_PROGRESS

    req2 = create_request(
        title="Need access to project management tool",
        description="I need access to the company's project management tool (Jira) for my new project assignment. My manager has approved this request.",
        category_id=sw_cat.id,
        requester_id=emp2.id,
        priority=Priority.MEDIUM,
        assignee_id=agent1.id,
    )

    req3 = create_request(
        title="Update my emergency contact information",
        description="I need to update my emergency contact information in the HR system. My new contact is my spouse, and the phone number is 555-0123.",
        category_id=hr_cat.id,
        requester_id=emp1.id,
        priority=Priority.LOW,
        assignee_id=agent2.id,
    )
    _store["requests"][req3.id]["status"] = RequestStatus.RESOLVED
    _store["requests"][req3.id]["resolved_at"] = _now() - timedelta(hours=2)

    req4 = create_request(
        title="Office chair replacement",
        description="My office chair is broken and needs replacement. The hydraulic system is not working and the chair won't stay at the proper height.",
        category_id=facilities_cat.id,
        requester_id=emp2.id,
        priority=Priority.LOW,
    )
    _store["requests"][req4.id]["status"] = RequestStatus.PENDING

    req5 = create_request(
        title="VPN connection issues",
        description="I cannot connect to the VPN from home. Getting timeout errors every time I try. I've restarted my router and computer but the issue persists.",
        category_id=it_cat.id,
        requester_id=emp1.id,
        priority=Priority.CRITICAL,
        assignee_id=agent1.id,
    )

    # Add some comments
    create_comment(
        request_id=req1.id,
        user_id=agent1.id,
        content="I've received your request and will look into it right away. Can you please tell me the exact model of your laptop?",
        comment_type=CommentType.PUBLIC,
    )

    create_comment(
        request_id=req1.id,
        user_id=emp1.id,
        content="It's a Dell Latitude 5520, purchased last year.",
        comment_type=CommentType.PUBLIC,
    )

    create_comment(
        request_id=req1.id,
        user_id=agent1.id,
        content="Checking if this is the same driver issue we saw last week with other Dell laptops.",
        comment_type=CommentType.INTERNAL,
    )

    create_comment(
        request_id=req3.id,
        user_id=agent2.id,
        content="Your emergency contact information has been updated in the system. Is there anything else you need?",
        comment_type=CommentType.PUBLIC,
    )


# Run seed on module load
_seed()
