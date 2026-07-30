"""In-memory data store and CRUD operations for Service Request Tracker."""
import uuid
from datetime import datetime, timedelta
from typing import Optional

from src.schemas import (
    User, UserCreate, UserUpdate, UserWithPassword, UserRole,
    Category, CategoryCreate, CategoryUpdate,
    SLARule, SLARuleCreate, SLARuleUpdate,
    ServiceRequest, ServiceRequestCreate, ServiceRequestUpdate, RequestStatus, Priority,
    Comment, CommentCreate, CommentUpdate,
    ActivityLogEntry, ActivityAction,
    Notification, NotificationBase,
    Attachment, AttachmentCreate,
    SLAInfo, DashboardStats, AgentStats,
    NotificationConfiguration, RoleNotificationRule, SLANotificationRule,
    NotificationEvent, NotificationChannel
)

# In-memory data store
_store: dict = {
    "users": {},
    "categories": {},
    "sla_rules": {},
    "requests": {},
    "comments": {},
    "activity_logs": {},
    "notifications": {},
    "attachments": {},
    "notification_config": None,
    "current_user_id": None,  # Simulated auth
}


def _now() -> datetime:
    return datetime.utcnow()


def _generate_id() -> str:
    return str(uuid.uuid4())


# ============ USER OPERATIONS ============

def create_user(data: UserCreate) -> User:
    user_id = _generate_id()
    now = _now()
    user = UserWithPassword(
        id=user_id,
        email=data.email,
        first_name=data.first_name,
        last_name=data.last_name,
        role=data.role,
        department=data.department,
        is_active=data.is_active,
        password_hash=data.password,  # In real app, hash it
        created_at=now,
        updated_at=now,
        last_login=None
    )
    _store["users"][user_id] = user.model_dump()
    return User(**{k: v for k, v in user.model_dump().items() if k != "password_hash"})


def get_user(user_id: str) -> Optional[User]:
    user_data = _store["users"].get(user_id)
    if not user_data:
        return None
    return User(**{k: v for k, v in user_data.items() if k != "password_hash"})


def get_user_by_email(email: str) -> Optional[dict]:
    for user_data in _store["users"].values():
        if user_data["email"] == email:
            return user_data
    return None


def list_users(role: Optional[UserRole] = None, is_active: Optional[bool] = None, search: Optional[str] = None) -> list[User]:
    users = []
    for user_data in _store["users"].values():
        if role and user_data["role"] != role:
            continue
        if is_active is not None and user_data["is_active"] != is_active:
            continue
        if search:
            search_lower = search.lower()
            full_name = f"{user_data['first_name']} {user_data['last_name']}".lower()
            if search_lower not in full_name and search_lower not in user_data["email"].lower():
                continue
        users.append(User(**{k: v for k, v in user_data.items() if k != "password_hash"}))
    return users


def update_user(user_id: str, data: UserUpdate) -> Optional[User]:
    if user_id not in _store["users"]:
        return None
    user_data = _store["users"][user_id]
    update_dict = data.model_dump(exclude_unset=True)
    for key, value in update_dict.items():
        if value is not None:
            user_data[key] = value
    user_data["updated_at"] = _now()
    _store["users"][user_id] = user_data
    return User(**{k: v for k, v in user_data.items() if k != "password_hash"})


def delete_user(user_id: str) -> bool:
    if user_id in _store["users"]:
        del _store["users"][user_id]
        return True
    return False


def authenticate_user(email: str, password: str) -> Optional[User]:
    user_data = get_user_by_email(email)
    if not user_data:
        return None
    if user_data["password_hash"] != password:  # In real app, verify hash
        return None
    # Update last login
    user_data["last_login"] = _now()
    _store["current_user_id"] = user_data["id"]
    return User(**{k: v for k, v in user_data.items() if k != "password_hash"})


def get_current_user() -> Optional[User]:
    user_id = _store.get("current_user_id")
    if not user_id:
        return None
    return get_user(user_id)


def logout_user() -> bool:
    _store["current_user_id"] = None
    return True


# ============ CATEGORY OPERATIONS ============

def create_category(data: CategoryCreate) -> Category:
    cat_id = _generate_id()
    now = _now()
    category = Category(
        id=cat_id,
        **data.model_dump(),
        created_at=now,
        updated_at=now
    )
    _store["categories"][cat_id] = category.model_dump()
    return category


def get_category(cat_id: str) -> Optional[Category]:
    cat_data = _store["categories"].get(cat_id)
    if not cat_data:
        return None
    return Category(**cat_data)


def list_categories(parent_id: Optional[str] = None, is_active: Optional[bool] = None) -> list[Category]:
    categories = []
    for cat_data in _store["categories"].values():
        if parent_id is not None and cat_data.get("parent_id") != parent_id:
            continue
        if is_active is not None and cat_data["is_active"] != is_active:
            continue
        categories.append(Category(**cat_data))
    return sorted(categories, key=lambda c: c.sort_order)


def update_category(cat_id: str, data: CategoryUpdate) -> Optional[Category]:
    if cat_id not in _store["categories"]:
        return None
    cat_data = _store["categories"][cat_id]
    update_dict = data.model_dump(exclude_unset=True)
    for key, value in update_dict.items():
        if value is not None:
            cat_data[key] = value
    cat_data["updated_at"] = _now()
    _store["categories"][cat_id] = cat_data
    return Category(**cat_data)


def delete_category(cat_id: str) -> bool:
    if cat_id in _store["categories"]:
        del _store["categories"][cat_id]
        return True
    return False


def reorder_categories(order: list[dict]) -> list[Category]:
    for item in order:
        if item["id"] in _store["categories"]:
            _store["categories"][item["id"]]["sort_order"] = item["sort_order"]
    return list_categories()


# ============ SLA RULE OPERATIONS ============

def create_sla_rule(data: SLARuleCreate) -> SLARule:
    rule_id = _generate_id()
    now = _now()
    rule = SLARule(
        id=rule_id,
        **data.model_dump(),
        created_at=now,
        updated_at=now
    )
    _store["sla_rules"][rule_id] = rule.model_dump()
    return rule


def get_sla_rule(rule_id: str) -> Optional[SLARule]:
    rule_data = _store["sla_rules"].get(rule_id)
    if not rule_data:
        return None
    return SLARule(**rule_data)


def list_sla_rules(is_active: Optional[bool] = None) -> list[SLARule]:
    rules = []
    for rule_data in _store["sla_rules"].values():
        if is_active is not None and rule_data["is_active"] != is_active:
            continue
        rules.append(SLARule(**rule_data))
    return rules


def update_sla_rule(rule_id: str, data: SLARuleUpdate) -> Optional[SLARule]:
    if rule_id not in _store["sla_rules"]:
        return None
    rule_data = _store["sla_rules"][rule_id]
    update_dict = data.model_dump(exclude_unset=True)
    for key, value in update_dict.items():
        if value is not None:
            rule_data[key] = value
    rule_data["updated_at"] = _now()
    _store["sla_rules"][rule_id] = rule_data
    return SLARule(**rule_data)


def delete_sla_rule(rule_id: str) -> bool:
    if rule_id in _store["sla_rules"]:
        del _store["sla_rules"][rule_id]
        return True
    return False


def get_applicable_sla_rule(category_id: str, priority: Priority) -> Optional[SLARule]:
    """Find matching SLA rule for category and priority."""
    for rule_data in _store["sla_rules"].values():
        if not rule_data["is_active"]:
            continue
        # Match if no specific categories or category matches
        if rule_data["category_ids"] and category_id not in rule_data["category_ids"]:
            continue
        # Match if no specific priorities or priority matches
        if rule_data["priorities"] and priority not in rule_data["priorities"]:
            continue
        return SLARule(**rule_data)
    return None


# ============ SERVICE REQUEST OPERATIONS ============

def _calculate_sla_info(request_data: dict) -> SLAInfo:
    """Calculate SLA info for a request."""
    rule = get_applicable_sla_rule(request_data["category_id"], request_data["priority"])
    if not rule:
        return SLAInfo()
    
    created_at = request_data["created_at"]
    if isinstance(created_at, str):
        created_at = datetime.fromisoformat(created_at)
    
    response_deadline = created_at + timedelta(minutes=rule.response_time_minutes)
    resolution_deadline = created_at + timedelta(minutes=rule.resolution_time_minutes)
    
    now = _now()
    time_elapsed = (now - created_at).total_seconds()
    total_time = rule.resolution_time_minutes * 60
    time_remaining = int(total_time - time_elapsed)
    
    # Determine resolution status
    if request_data["status"] in [RequestStatus.RESOLVED, RequestStatus.CLOSED]:
        resolution_status = "met"
    elif time_remaining <= 0:
        resolution_status = "breached"
    elif time_remaining < total_time * 0.5:
        resolution_status = "at-risk"
    else:
        resolution_status = "on-track"
    
    return SLAInfo(
        rule_id=rule.id,
        rule_name=rule.name,
        response_deadline=response_deadline,
        resolution_deadline=resolution_deadline,
        response_status="pending",
        resolution_status=resolution_status,
        time_remaining_seconds=max(0, time_remaining),
        breached_at=now if resolution_status == "breached" else None
    )


def create_service_request(data: ServiceRequestCreate, requester_id: str) -> ServiceRequest:
    req_id = _generate_id()
    now = _now()
    
    request_data = {
        "id": req_id,
        **data.model_dump(),
        "status": RequestStatus.OPEN,
        "requester_id": requester_id,
        "assignee_id": None,
        "created_at": now,
        "updated_at": now,
        "resolved_at": None,
        "closed_at": None
    }
    _store["requests"][req_id] = request_data
    
    # Create activity log
    _create_activity_log(req_id, requester_id, ActivityAction.CREATED, {})
    
    return _enrich_request(request_data)


def _enrich_request(request_data: dict) -> ServiceRequest:
    """Add related data to request."""
    enriched = {**request_data}
    enriched["requester"] = get_user(request_data["requester_id"])
    enriched["assignee"] = get_user(request_data["assignee_id"]) if request_data.get("assignee_id") else None
    enriched["category"] = get_category(request_data["category_id"])
    enriched["subcategory"] = get_category(request_data["subcategory_id"]) if request_data.get("subcategory_id") else None
    enriched["sla"] = _calculate_sla_info(request_data)
    enriched["attachments"] = list_attachments_for_request(request_data["id"])
    return ServiceRequest(**enriched)


def get_service_request(req_id: str) -> Optional[ServiceRequest]:
    req_data = _store["requests"].get(req_id)
    if not req_data:
        return None
    return _enrich_request(req_data)


def list_service_requests(
    requester_id: Optional[str] = None,
    assignee_id: Optional[str] = None,
    status: Optional[list[RequestStatus]] = None,
    priority: Optional[list[Priority]] = None,
    category_id: Optional[str] = None,
    sla_status: Optional[list[str]] = None,
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 25
) -> tuple[list[ServiceRequest], int]:
    """List requests with filtering and pagination."""
    filtered = []
    
    for req_data in _store["requests"].values():
        if requester_id and req_data["requester_id"] != requester_id:
            continue
        if assignee_id and req_data.get("assignee_id") != assignee_id:
            continue
        if status and req_data["status"] not in status:
            continue
        if priority and req_data["priority"] not in priority:
            continue
        if category_id and req_data["category_id"] != category_id:
            continue
        if search:
            search_lower = search.lower()
            if search_lower not in req_data["title"].lower() and search_lower not in req_data.get("description", "").lower():
                continue
        
        enriched = _enrich_request(req_data)
        
        # Filter by SLA status if specified
        if sla_status and enriched.sla:
            if enriched.sla.resolution_status not in sla_status:
                continue
        
        filtered.append(enriched)
    
    # Sort by created_at descending
    filtered.sort(key=lambda r: r.created_at, reverse=True)
    
    total = len(filtered)
    start = (page - 1) * page_size
    end = start + page_size
    
    return filtered[start:end], total


def update_service_request(req_id: str, data: ServiceRequestUpdate, actor_id: str) -> Optional[ServiceRequest]:
    if req_id not in _store["requests"]:
        return None
    
    req_data = _store["requests"][req_id]
    update_dict = data.model_dump(exclude_unset=True)
    
    # Track changes for activity log
    for key, value in update_dict.items():
        if value is not None and req_data.get(key) != value:
            old_value = req_data.get(key)
            req_data[key] = value
            
            # Create activity log entries for specific changes
            if key == "status":
                action = ActivityAction.STATUS_CHANGED
                if value == RequestStatus.RESOLVED:
                    action = ActivityAction.RESOLVED
                    req_data["resolved_at"] = _now()
                elif value == RequestStatus.CLOSED:
                    action = ActivityAction.CLOSED
                    req_data["closed_at"] = _now()
                elif old_value == RequestStatus.RESOLVED and value in [RequestStatus.IN_PROGRESS, RequestStatus.OPEN]:
                    action = ActivityAction.REOPENED
                _create_activity_log(req_id, actor_id, action, {"old": old_value, "new": value})
            elif key == "priority":
                _create_activity_log(req_id, actor_id, ActivityAction.PRIORITY_CHANGED, {"old": old_value, "new": value})
            elif key == "assignee_id":
                if value:
                    _create_activity_log(req_id, actor_id, ActivityAction.ASSIGNED, {"assignee_id": value})
                else:
                    _create_activity_log(req_id, actor_id, ActivityAction.UNASSIGNED, {})
    
    req_data["updated_at"] = _now()
    _store["requests"][req_id] = req_data
    return _enrich_request(req_data)


def delete_service_request(req_id: str) -> bool:
    if req_id in _store["requests"]:
        del _store["requests"][req_id]
        # Also delete related comments and activity logs
        _store["comments"] = {k: v for k, v in _store["comments"].items() if v["request_id"] != req_id}
        _store["activity_logs"] = {k: v for k, v in _store["activity_logs"].items() if v["request_id"] != req_id}
        return True
    return False


def assign_request(req_id: str, assignee_id: str, actor_id: str) -> Optional[ServiceRequest]:
    return update_service_request(req_id, ServiceRequestUpdate(assignee_id=assignee_id), actor_id)


def change_request_status(req_id: str, status: RequestStatus, actor_id: str) -> Optional[ServiceRequest]:
    return update_service_request(req_id, ServiceRequestUpdate(status=status), actor_id)


def bulk_assign_requests(request_ids: list[str], assignee_id: str, actor_id: str) -> list[ServiceRequest]:
    results = []
    for req_id in request_ids:
        result = assign_request(req_id, assignee_id, actor_id)
        if result:
            results.append(result)
    return results


def bulk_change_status(request_ids: list[str], status: RequestStatus, actor_id: str) -> list[ServiceRequest]:
    results = []
    for req_id in request_ids:
        result = change_request_status(req_id, status, actor_id)
        if result:
            results.append(result)
    return results


def bulk_change_priority(request_ids: list[str], priority: Priority, actor_id: str) -> list[ServiceRequest]:
    results = []
    for req_id in request_ids:
        result = update_service_request(req_id, ServiceRequestUpdate(priority=priority), actor_id)
        if result:
            results.append(result)
    return results


# ============ COMMENT OPERATIONS ============

def create_comment(request_id: str, data: CommentCreate, author_id: str) -> Comment:
    comment_id = _generate_id()
    now = _now()
    
    comment = Comment(
        id=comment_id,
        request_id=request_id,
        author_id=author_id,
        content=data.content,
        comment_type=data.comment_type,
        created_at=now,
        is_edited=False,
        attachments=[]
    )
    _store["comments"][comment_id] = comment.model_dump()
    
    # Create activity log
    _create_activity_log(request_id, author_id, ActivityAction.COMMENT_ADDED, {"comment_id": comment_id})
    
    # Update request updated_at
    if request_id in _store["requests"]:
        _store["requests"][request_id]["updated_at"] = now
    
    return _enrich_comment(comment.model_dump())


def _enrich_comment(comment_data: dict) -> Comment:
    enriched = {**comment_data}
    enriched["author"] = get_user(comment_data["author_id"])
    enriched["attachments"] = list_attachments_for_comment(comment_data["id"])
    return Comment(**enriched)


def get_comment(comment_id: str) -> Optional[Comment]:
    comment_data = _store["comments"].get(comment_id)
    if not comment_data:
        return None
    return _enrich_comment(comment_data)


def list_comments_for_request(request_id: str) -> list[Comment]:
    comments = []
    for comment_data in _store["comments"].values():
        if comment_data["request_id"] == request_id:
            comments.append(_enrich_comment(comment_data))
    return sorted(comments, key=lambda c: c.created_at)


def update_comment(comment_id: str, data: CommentUpdate) -> Optional[Comment]:
    if comment_id not in _store["comments"]:
        return None
    
    comment_data = _store["comments"][comment_id]
    if data.content is not None:
        comment_data["content"] = data.content
        comment_data["is_edited"] = True
        comment_data["updated_at"] = _now()
    
    _store["comments"][comment_id] = comment_data
    return _enrich_comment(comment_data)


def delete_comment(comment_id: str) -> bool:
    if comment_id in _store["comments"]:
        del _store["comments"][comment_id]
        return True
    return False


# ============ ACTIVITY LOG OPERATIONS ============

def _create_activity_log(request_id: str, actor_id: str, action: ActivityAction, details: dict) -> ActivityLogEntry:
    log_id = _generate_id()
    log = ActivityLogEntry(
        id=log_id,
        request_id=request_id,
        actor_id=actor_id,
        action=action,
        details=details,
        timestamp=_now()
    )
    _store["activity_logs"][log_id] = log.model_dump()
    return log


def list_activity_logs_for_request(request_id: str) -> list[ActivityLogEntry]:
    logs = []
    for log_data in _store["activity_logs"].values():
        if log_data["request_id"] == request_id:
            enriched = {**log_data}
            enriched["actor"] = get_user(log_data["actor_id"])
            logs.append(ActivityLogEntry(**enriched))
    return sorted(logs, key=lambda l: l.timestamp, reverse=True)


# ============ ATTACHMENT OPERATIONS ============

def create_attachment(data: AttachmentCreate, uploaded_by_id: str) -> Attachment:
    att_id = _generate_id()
    attachment = Attachment(
        id=att_id,
        **data.model_dump(),
        uploaded_by_id=uploaded_by_id,
        created_at=_now()
    )
    _store["attachments"][att_id] = attachment.model_dump()
    
    # Create activity log if attached to request
    if data.request_id:
        _create_activity_log(data.request_id, uploaded_by_id, ActivityAction.ATTACHMENT_ADDED, {"attachment_id": att_id})
    
    return attachment


def get_attachment(att_id: str) -> Optional[Attachment]:
    att_data = _store["attachments"].get(att_id)
    if not att_data:
        return None
    return Attachment(**att_data)


def list_attachments_for_request(request_id: str) -> list[Attachment]:
    attachments = []
    for att_data in _store["attachments"].values():
        if att_data.get("request_id") == request_id:
            attachments.append(Attachment(**att_data))
    return attachments


def list_attachments_for_comment(comment_id: str) -> list[Attachment]:
    attachments = []
    for att_data in _store["attachments"].values():
        if att_data.get("comment_id") == comment_id:
            attachments.append(Attachment(**att_data))
    return attachments


def delete_attachment(att_id: str, actor_id: str) -> bool:
    att_data = _store["attachments"].get(att_id)
    if not att_data:
        return False
    
    # Create activity log if attached to request
    if att_data.get("request_id"):
        _create_activity_log(att_data["request_id"], actor_id, ActivityAction.ATTACHMENT_REMOVED, {"attachment_id": att_id})
    
    del _store["attachments"][att_id]
    return True


# ============ NOTIFICATION OPERATIONS ============

def create_notification(user_id: str, data: NotificationBase) -> Notification:
    notif_id = _generate_id()
    notification = Notification(
        id=notif_id,
        user_id=user_id,
        **data.model_dump(),
        is_read=False,
        created_at=_now()
    )
    _store["notifications"][notif_id] = notification.model_dump()
    return notification


def list_notifications_for_user(user_id: str, unread_only: bool = False) -> list[Notification]:
    notifications = []
    for notif_data in _store["notifications"].values():
        if notif_data["user_id"] == user_id:
            if unread_only and notif_data["is_read"]:
                continue
            notifications.append(Notification(**notif_data))
    return sorted(notifications, key=lambda n: n.created_at, reverse=True)


def mark_notification_read(notif_id: str) -> Optional[Notification]:
    if notif_id not in _store["notifications"]:
        return None
    _store["notifications"][notif_id]["is_read"] = True
    return Notification(**_store["notifications"][notif_id])


def mark_all_notifications_read(user_id: str) -> int:
    count = 0
    for notif_data in _store["notifications"].values():
        if notif_data["user_id"] == user_id and not notif_data["is_read"]:
            notif_data["is_read"] = True
            count += 1
    return count


# ============ NOTIFICATION CONFIGURATION ============

def get_notification_config() -> NotificationConfiguration:
    config = _store.get("notification_config")
    if not config:
        return NotificationConfiguration()
    return NotificationConfiguration(**config)


def update_notification_config(config: NotificationConfiguration) -> NotificationConfiguration:
    _store["notification_config"] = config.model_dump()
    return config


# ============ DASHBOARD STATS ============

def get_dashboard_stats() -> DashboardStats:
    requests = list(_store["requests"].values())
    
    total = len(requests)
    open_count = sum(1 for r in requests if r["status"] == RequestStatus.OPEN)
    in_progress = sum(1 for r in requests if r["status"] == RequestStatus.IN_PROGRESS)
    resolved = sum(1 for r in requests if r["status"] == RequestStatus.RESOLVED)
    pending = sum(1 for r in requests if r["status"] == RequestStatus.PENDING_INFO)
    
    # Calculate SLA compliance
    resolved_requests = [r for r in requests if r["status"] in [RequestStatus.RESOLVED, RequestStatus.CLOSED]]
    on_time = sum(1 for r in resolved_requests if _calculate_sla_info(r).resolution_status != "breached")
    sla_compliance = (on_time / len(resolved_requests) * 100) if resolved_requests else 100.0
    
    # Calculate avg resolution time
    resolution_times = []
    for r in resolved_requests:
        created = r["created_at"]
        resolved_at = r.get("resolved_at") or r.get("updated_at")
        if isinstance(created, str):
            created = datetime.fromisoformat(created)
        if isinstance(resolved_at, str):
            resolved_at = datetime.fromisoformat(resolved_at)
        if created and resolved_at:
            resolution_times.append((resolved_at - created).total_seconds() / 3600)
    avg_resolution = sum(resolution_times) / len(resolution_times) if resolution_times else 0.0
    
    # Count by priority
    by_priority = {}
    for p in Priority:
        by_priority[p.value] = sum(1 for r in requests if r["priority"] == p)
    
    # Count by category
    by_category = {}
    for r in requests:
        cat = get_category(r["category_id"])
        cat_name = cat.name if cat else "Unknown"
        by_category[cat_name] = by_category.get(cat_name, 0) + 1
    
    # Count by status
    by_status = {}
    for s in RequestStatus:
        by_status[s.value] = sum(1 for r in requests if r["status"] == s)
    
    return DashboardStats(
        total_requests=total,
        open_requests=open_count,
        in_progress_requests=in_progress,
        resolved_requests=resolved,
        pending_requests=pending,
        sla_compliance_rate=sla_compliance,
        avg_resolution_time_hours=avg_resolution,
        requests_by_priority=by_priority,
        requests_by_category=by_category,
        requests_by_status=by_status
    )


def get_agent_stats(agent_id: str) -> AgentStats:
    requests = [r for r in _store["requests"].values() if r.get("assignee_id") == agent_id]
    
    assigned_count = len(requests)
    
    # Resolved this week
    week_ago = _now() - timedelta(days=7)
    resolved_this_week = sum(1 for r in requests 
        if r["status"] in [RequestStatus.RESOLVED, RequestStatus.CLOSED]
        and r.get("resolved_at") and (
            datetime.fromisoformat(r["resolved_at"]) if isinstance(r["resolved_at"], str) else r["resolved_at"]
        ) > week_ago)
    
    # Avg resolution time
    resolved_requests = [r for r in requests if r["status"] in [RequestStatus.RESOLVED, RequestStatus.CLOSED]]
    resolution_times = []
    for r in resolved_requests:
        created = r["created_at"]
        resolved_at = r.get("resolved_at") or r.get("updated_at")
        if isinstance(created, str):
            created = datetime.fromisoformat(created)
        if isinstance(resolved_at, str):
            resolved_at = datetime.fromisoformat(resolved_at)
        if created and resolved_at:
            resolution_times.append((resolved_at - created).total_seconds() / 3600)
    avg_resolution = sum(resolution_times) / len(resolution_times) if resolution_times else 0.0
    
    # SLA compliance
    on_time = sum(1 for r in resolved_requests if _calculate_sla_info(r).resolution_status != "breached")
    sla_compliance = (on_time / len(resolved_requests) * 100) if resolved_requests else 100.0
    
    # Urgent requests
    urgent = [_enrich_request(r) for r in requests 
              if r["priority"] in [Priority.HIGH, Priority.CRITICAL] 
              and r["status"] not in [RequestStatus.RESOLVED, RequestStatus.CLOSED, RequestStatus.CANCELLED]]
    
    # Due today (SLA breaching soon)
    due_today = [_enrich_request(r) for r in requests
                 if r["status"] not in [RequestStatus.RESOLVED, RequestStatus.CLOSED, RequestStatus.CANCELLED]
                 and _calculate_sla_info(r).resolution_status == "at-risk"]
    
    return AgentStats(
        assigned_count=assigned_count,
        resolved_this_week=resolved_this_week,
        avg_resolution_time_hours=avg_resolution,
        sla_compliance_rate=sla_compliance,
        urgent_requests=[r.model_dump() for r in urgent[:5]],
        due_today=[r.model_dump() for r in due_today[:5]]
    )


# ============ SEED DATA ============

def _seed():
    """Initialize with sample data."""
    if _store["users"]:
        return  # Already seeded
    
    # Create users
    admin = create_user(UserCreate(
        email="admin@company.com",
        first_name="System",
        last_name="Admin",
        role=UserRole.ADMIN,
        department="IT",
        password="admin123"
    ))
    
    agent1 = create_user(UserCreate(
        email="john.agent@company.com",
        first_name="John",
        last_name="Smith",
        role=UserRole.AGENT,
        department="IT Support",
        password="agent123"
    ))
    
    agent2 = create_user(UserCreate(
        email="sarah.agent@company.com",
        first_name="Sarah",
        last_name="Johnson",
        role=UserRole.AGENT,
        department="IT Support",
        password="agent123"
    ))
    
    emp1 = create_user(UserCreate(
        email="mike.employee@company.com",
        first_name="Mike",
        last_name="Wilson",
        role=UserRole.EMPLOYEE,
        department="Marketing",
        password="emp123"
    ))
    
    emp2 = create_user(UserCreate(
        email="lisa.employee@company.com",
        first_name="Lisa",
        last_name="Brown",
        role=UserRole.EMPLOYEE,
        department="Finance",
        password="emp123"
    ))
    
    # Create categories
    it_cat = create_category(CategoryCreate(
        name="IT Support",
        description="Technical support and IT-related requests",
        icon="laptop",
        color="#3B82F6",
        sort_order=1
    ))
    
    hw_cat = create_category(CategoryCreate(
        name="Hardware",
        description="Hardware-related issues and requests",
        parent_id=it_cat.id,
        icon="cpu",
        color="#10B981",
        sort_order=1
    ))
    
    sw_cat = create_category(CategoryCreate(
        name="Software",
        description="Software installation and issues",
        parent_id=it_cat.id,
        icon="code",
        color="#8B5CF6",
        sort_order=2
    ))
    
    network_cat = create_category(CategoryCreate(
        name="Network",
        description="Network connectivity issues",
        parent_id=it_cat.id,
        icon="wifi",
        color="#F59E0B",
        sort_order=3
    ))
    
    hr_cat = create_category(CategoryCreate(
        name="HR Services",
        description="Human resources related requests",
        icon="users",
        color="#EC4899",
        sort_order=2
    ))
    
    facilities_cat = create_category(CategoryCreate(
        name="Facilities",
        description="Office and facilities management",
        icon="building",
        color="#6366F1",
        sort_order=3
    ))
    
    # Create SLA rules
    create_sla_rule(SLARuleCreate(
        name="Critical SLA",
        description="SLA for critical priority requests",
        priorities=[Priority.CRITICAL],
        response_time_minutes=15,
        resolution_time_minutes=120
    ))
    
    create_sla_rule(SLARuleCreate(
        name="High Priority SLA",
        description="SLA for high priority requests",
        priorities=[Priority.HIGH],
        response_time_minutes=30,
        resolution_time_minutes=240
    ))
    
    create_sla_rule(SLARuleCreate(
        name="Standard SLA",
        description="Default SLA for medium and low priority",
        priorities=[Priority.MEDIUM, Priority.LOW],
        response_time_minutes=60,
        resolution_time_minutes=480
    ))
    
    # Create sample requests
    req1 = create_service_request(
        ServiceRequestCreate(
            title="Cannot connect to VPN from home office setup",
            description="I've been trying to connect to the company VPN from my home office for the past 2 hours but keep getting connection timeout errors. I've tried restarting my computer and router but the issue persists. This is blocking my work.",
            category_id=network_cat.id,
            priority=Priority.HIGH
        ),
        emp1.id
    )
    # Assign to agent
    update_service_request(req1.id, ServiceRequestUpdate(assignee_id=agent1.id, status=RequestStatus.IN_PROGRESS), admin.id)
    create_comment(req1.id, CommentCreate(content="I'm looking into this now. Can you confirm which VPN client version you're using?", comment_type="public"), agent1.id)
    
    req2 = create_service_request(
        ServiceRequestCreate(
            title="Request for new laptop - Current one is too slow for data analysis",
            description="My current laptop is 4 years old and struggles with the data analysis tools we use. Excel crashes frequently when handling large datasets, and running Python scripts takes forever. I need a more powerful machine to maintain productivity.",
            category_id=hw_cat.id,
            priority=Priority.MEDIUM
        ),
        emp2.id
    )
    
    req3 = create_service_request(
        ServiceRequestCreate(
            title="Install Adobe Creative Suite on my workstation computer",
            description="I need Adobe Creative Suite (Photoshop, Illustrator, InDesign) installed on my workstation for the upcoming marketing campaign. The campaign starts next week so this is somewhat urgent. I have manager approval for the license.",
            category_id=sw_cat.id,
            priority=Priority.MEDIUM
        ),
        emp1.id
    )
    update_service_request(req3.id, ServiceRequestUpdate(assignee_id=agent2.id), admin.id)
    
    req4 = create_service_request(
        ServiceRequestCreate(
            title="Office printer on 3rd floor is not working properly",
            description="The main printer on the 3rd floor is jamming constantly and print quality is very poor. Multiple people have reported this issue. We need it fixed or replaced as it's the only printer on this floor.",
            category_id=facilities_cat.id,
            priority=Priority.LOW
        ),
        emp2.id
    )
    
    req5 = create_service_request(
        ServiceRequestCreate(
            title="Critical: Email server down - No one can send emails",
            description="The email server appears to be completely down. No one in the office can send or receive emails. This is affecting all departments and we have important client communications pending. Please treat this as the highest priority.",
            category_id=it_cat.id,
            priority=Priority.CRITICAL
        ),
        emp1.id
    )
    update_service_request(req5.id, ServiceRequestUpdate(assignee_id=agent1.id, status=RequestStatus.IN_PROGRESS), admin.id)
    create_comment(req5.id, CommentCreate(content="Emergency escalation initiated. Infrastructure team has been notified.", comment_type="internal"), agent1.id)
    create_comment(req5.id, CommentCreate(content="We've identified the issue - a failed network switch. Replacement is being installed now.", comment_type="public"), agent1.id)
    
    # Create some resolved requests
    req6 = create_service_request(
        ServiceRequestCreate(
            title="Password reset request for employee portal access",
            description="I forgot my password for the employee portal and need it reset. I've tried the self-service reset but it says my email is not recognized. Could you please help me regain access?",
            category_id=it_cat.id,
            priority=Priority.LOW
        ),
        emp2.id
    )
    update_service_request(req6.id, ServiceRequestUpdate(assignee_id=agent2.id, status=RequestStatus.RESOLVED), agent2.id)
    
    # Set up default notification config
    update_notification_config(NotificationConfiguration(
        email_notifications=True,
        in_app_notifications=True,
        digest_mode="immediate",
        role_rules=[
            RoleNotificationRule(
                id=_generate_id(),
                role=UserRole.ADMIN,
                events=[NotificationEvent.REQUEST_CREATED, NotificationEvent.SLA_BREACHED],
                channels=[NotificationChannel.EMAIL, NotificationChannel.IN_APP],
                is_active=True
            ),
            RoleNotificationRule(
                id=_generate_id(),
                role=UserRole.AGENT,
                events=[NotificationEvent.REQUEST_ASSIGNED, NotificationEvent.COMMENT_ADDED],
                channels=[NotificationChannel.IN_APP],
                is_active=True
            )
        ],
        sla_rules=[
            SLANotificationRule(
                id=_generate_id(),
                name="SLA Approaching Warning",
                trigger="approaching",
                threshold_percent=75,
                notify_assignee=True,
                notify_requester=False,
                notify_roles=[UserRole.ADMIN],
                channels=[NotificationChannel.EMAIL, NotificationChannel.IN_APP],
                is_active=True
            ),
            SLANotificationRule(
                id=_generate_id(),
                name="SLA Breach Alert",
                trigger="breached",
                notify_assignee=True,
                notify_requester=True,
                notify_roles=[UserRole.ADMIN],
                channels=[NotificationChannel.EMAIL, NotificationChannel.IN_APP],
                is_active=True
            )
        ]
    ))
    
    # Create some notifications
    create_notification(admin.id, NotificationBase(
        title="New Critical Request",
        message="A critical request has been submitted: Email server down",
        notification_type="request_created",
        link=f"/requests/{req5.id}"
    ))
    create_notification(agent1.id, NotificationBase(
        title="Request Assigned",
        message="You have been assigned to: VPN Connection Issue",
        notification_type="request_assigned",
        link=f"/requests/{req1.id}"
    ))


# Initialize seed data on module load
_seed()
