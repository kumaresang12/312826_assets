"""In-memory data store and CRUD operations for IT Service Desk."""

import uuid
from datetime import datetime, timedelta
from typing import Optional

from src.schemas import (
    ActivityLog,
    AgentPerformance,
    Attachment,
    Category,
    CategoryBreakdown,
    CategoryCreate,
    CategoryUpdate,
    CategoryWithChildren,
    Comment,
    CommentCreate,
    CommentType,
    DashboardKPIs,
    GeneralSettings,
    Notification,
    NotificationPreferences,
    PaginatedResponse,
    Request,
    RequestCreate,
    RequestDetail,
    RequestListParams,
    RequestPriority,
    RequestStatus,
    RequestTrend,
    RequestUpdate,
    SLAInfo,
    SLARule,
    SLARuleCreate,
    SLARuleUpdate,
    SLAStatus,
    StatusDistribution,
    User,
    UserCreate,
    UserRole,
    UserStatus,
    UserUpdate,
    UserWithStats,
)


# In-memory storage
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
        "general": GeneralSettings().model_dump(),
        "notification_preferences": {},
    },
    "request_counter": 0,
}


def _now() -> datetime:
    return datetime.utcnow()


def _gen_id() -> str:
    return str(uuid.uuid4())


def _gen_ticket_id() -> str:
    _store["request_counter"] += 1
    return f"REQ-{_now().strftime('%Y%m%d')}-{_store['request_counter']:04d}"


# Password hashing (simplified for in-memory demo)
def _hash_password(password: str) -> str:
    return f"hashed_{password}"


def _verify_password(password: str, hashed: str) -> bool:
    return hashed == f"hashed_{password}"


# ============== User CRUD ==============

def create_user(data: UserCreate) -> User:
    user_id = _gen_id()
    now = _now()
    user_data = {
        "id": user_id,
        **data.model_dump(exclude={"password"}),
        "password_hash": _hash_password(data.password),
        "status": UserStatus.ACTIVE,
        "avatar_url": None,
        "last_login_at": None,
        "created_at": now,
        "updated_at": now,
    }
    _store["users"][user_id] = user_data
    return User(**{k: v for k, v in user_data.items() if k != "password_hash"})


def get_user(user_id: str) -> Optional[User]:
    user_data = _store["users"].get(user_id)
    if user_data:
        return User(**{k: v for k, v in user_data.items() if k != "password_hash"})
    return None


def get_user_by_email(email: str) -> Optional[dict]:
    for user_data in _store["users"].values():
        if user_data["email"].lower() == email.lower():
            return user_data
    return None


def authenticate_user(email: str, password: str, role: UserRole) -> Optional[User]:
    user_data = get_user_by_email(email)
    if user_data and _verify_password(password, user_data["password_hash"]):
        if user_data["role"] == role:
            # Update last login
            user_data["last_login_at"] = _now()
            return User(**{k: v for k, v in user_data.items() if k != "password_hash"})
    return None


def list_users(role: Optional[UserRole] = None, status: Optional[UserStatus] = None, search: Optional[str] = None) -> list[User]:
    users = []
    for user_data in _store["users"].values():
        if role and user_data["role"] != role:
            continue
        if status and user_data["status"] != status:
            continue
        if search:
            search_lower = search.lower()
            full_name = f"{user_data['first_name']} {user_data['last_name']}".lower()
            if search_lower not in full_name and search_lower not in user_data["email"].lower():
                continue
        users.append(User(**{k: v for k, v in user_data.items() if k != "password_hash"}))
    return users


def list_agents() -> list[User]:
    return list_users(role=UserRole.AGENT) + list_users(role=UserRole.ADMIN)


def update_user(user_id: str, data: UserUpdate) -> Optional[User]:
    user_data = _store["users"].get(user_id)
    if not user_data:
        return None
    update_dict = data.model_dump(exclude_unset=True)
    for key, value in update_dict.items():
        user_data[key] = value
    user_data["updated_at"] = _now()
    return User(**{k: v for k, v in user_data.items() if k != "password_hash"})


def delete_user(user_id: str) -> bool:
    if user_id in _store["users"]:
        del _store["users"][user_id]
        return True
    return False


def get_user_with_stats(user_id: str) -> Optional[UserWithStats]:
    user = get_user(user_id)
    if not user:
        return None
    
    assigned_count = sum(1 for r in _store["requests"].values() if r.get("assignee_id") == user_id)
    resolved_count = sum(1 for r in _store["requests"].values() 
                        if r.get("assignee_id") == user_id and r["status"] == RequestStatus.RESOLVED)
    
    return UserWithStats(
        **user.model_dump(),
        assigned_count=assigned_count,
        resolved_count=resolved_count
    )


# ============== Category CRUD ==============

def create_category(data: CategoryCreate) -> Category:
    cat_id = _gen_id()
    now = _now()
    cat_data = {
        "id": cat_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    _store["categories"][cat_id] = cat_data
    return Category(**cat_data)


def get_category(cat_id: str) -> Optional[Category]:
    cat_data = _store["categories"].get(cat_id)
    if cat_data:
        return Category(**cat_data)
    return None


def list_categories(parent_id: Optional[str] = None, active_only: bool = True) -> list[Category]:
    categories = []
    for cat_data in _store["categories"].values():
        if active_only and not cat_data["is_active"]:
            continue
        if parent_id is None:
            if cat_data["parent_id"] is None:
                categories.append(Category(**cat_data))
        else:
            if cat_data["parent_id"] == parent_id:
                categories.append(Category(**cat_data))
    return sorted(categories, key=lambda c: c.display_order)


def list_categories_with_children() -> list[CategoryWithChildren]:
    parent_categories = list_categories(parent_id=None, active_only=False)
    result = []
    for parent in parent_categories:
        children = list_categories(parent_id=parent.id, active_only=False)
        cat_with_children = CategoryWithChildren(
            **parent.model_dump(),
            children=[CategoryWithChildren(**c.model_dump(), children=[]) for c in children]
        )
        result.append(cat_with_children)
    return result


def update_category(cat_id: str, data: CategoryUpdate) -> Optional[Category]:
    cat_data = _store["categories"].get(cat_id)
    if not cat_data:
        return None
    update_dict = data.model_dump(exclude_unset=True)
    for key, value in update_dict.items():
        cat_data[key] = value
    cat_data["updated_at"] = _now()
    return Category(**cat_data)


def delete_category(cat_id: str) -> bool:
    # Check if category has requests
    for req in _store["requests"].values():
        if req.get("category_id") == cat_id or req.get("subcategory_id") == cat_id:
            return False
    if cat_id in _store["categories"]:
        del _store["categories"][cat_id]
        return True
    return False


# ============== SLA Rule CRUD ==============

def create_sla_rule(data: SLARuleCreate) -> SLARule:
    rule_id = _gen_id()
    now = _now()
    rule_data = {
        "id": rule_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    _store["sla_rules"][rule_id] = rule_data
    return SLARule(**rule_data)


def get_sla_rule(rule_id: str) -> Optional[SLARule]:
    rule_data = _store["sla_rules"].get(rule_id)
    if rule_data:
        return SLARule(**rule_data)
    return None


def list_sla_rules(active_only: bool = True) -> list[SLARule]:
    rules = []
    for rule_data in _store["sla_rules"].values():
        if active_only and not rule_data["is_active"]:
            continue
        rules.append(SLARule(**rule_data))
    return rules


def get_applicable_sla_rule(priority: RequestPriority, category_id: Optional[str] = None) -> Optional[SLARule]:
    # First try to find a rule matching both priority and category
    for rule_data in _store["sla_rules"].values():
        if not rule_data["is_active"]:
            continue
        if rule_data["priority"] == priority and rule_data.get("category_id") == category_id:
            return SLARule(**rule_data)
    
    # Then try to find a rule matching just priority
    for rule_data in _store["sla_rules"].values():
        if not rule_data["is_active"]:
            continue
        if rule_data["priority"] == priority and rule_data.get("category_id") is None:
            return SLARule(**rule_data)
    
    return None


def update_sla_rule(rule_id: str, data: SLARuleUpdate) -> Optional[SLARule]:
    rule_data = _store["sla_rules"].get(rule_id)
    if not rule_data:
        return None
    update_dict = data.model_dump(exclude_unset=True)
    for key, value in update_dict.items():
        rule_data[key] = value
    rule_data["updated_at"] = _now()
    return SLARule(**rule_data)


def delete_sla_rule(rule_id: str) -> bool:
    if rule_id in _store["sla_rules"]:
        del _store["sla_rules"][rule_id]
        return True
    return False


# ============== Request CRUD ==============

def _calculate_sla_info(request_data: dict) -> Optional[SLAInfo]:
    sla_rule = get_applicable_sla_rule(request_data["priority"], request_data.get("category_id"))
    if not sla_rule:
        return None
    
    created_at = request_data["created_at"]
    first_response_target = created_at + timedelta(hours=sla_rule.first_response_hours)
    resolution_target = created_at + timedelta(hours=sla_rule.resolution_hours)
    
    now = _now()
    first_response_actual = request_data.get("first_response_at")
    resolution_actual = request_data.get("resolved_at")
    
    # Calculate first response status
    if first_response_actual:
        first_response_status = SLAStatus.MET if first_response_actual <= first_response_target else SLAStatus.BREACHED
    elif now > first_response_target:
        first_response_status = SLAStatus.BREACHED
    elif now > first_response_target - timedelta(hours=1):
        first_response_status = SLAStatus.AT_RISK
    else:
        first_response_status = SLAStatus.ON_TRACK
    
    # Calculate resolution status
    if resolution_actual:
        resolution_status = SLAStatus.MET if resolution_actual <= resolution_target else SLAStatus.BREACHED
    elif now > resolution_target:
        resolution_status = SLAStatus.BREACHED
    elif now > resolution_target - timedelta(hours=2):
        resolution_status = SLAStatus.AT_RISK
    else:
        resolution_status = SLAStatus.ON_TRACK
    
    return SLAInfo(
        first_response_target=first_response_target,
        first_response_actual=first_response_actual,
        first_response_status=first_response_status,
        resolution_target=resolution_target,
        resolution_actual=resolution_actual,
        resolution_status=resolution_status
    )


def _build_request_response(request_data: dict) -> Request:
    # Get requester info
    requester = _store["users"].get(request_data["requester_id"], {})
    requester_name = f"{requester.get('first_name', '')} {requester.get('last_name', '')}".strip() or "Unknown"
    
    # Get assignee info
    assignee_name = None
    assignee_avatar = None
    if request_data.get("assignee_id"):
        assignee = _store["users"].get(request_data["assignee_id"], {})
        assignee_name = f"{assignee.get('first_name', '')} {assignee.get('last_name', '')}".strip() or None
        assignee_avatar = assignee.get("avatar_url")
    
    # Get category info
    category = _store["categories"].get(request_data.get("category_id"), {})
    category_name = category.get("name", "Unknown")
    
    subcategory_name = None
    if request_data.get("subcategory_id"):
        subcategory = _store["categories"].get(request_data["subcategory_id"], {})
        subcategory_name = subcategory.get("name")
    
    return Request(
        id=request_data["id"],
        ticket_id=request_data["ticket_id"],
        title=request_data["title"],
        description=request_data["description"],
        status=request_data["status"],
        priority=request_data["priority"],
        category_id=request_data["category_id"],
        subcategory_id=request_data.get("subcategory_id"),
        category_name=category_name,
        subcategory_name=subcategory_name,
        requester_id=request_data["requester_id"],
        requester_name=requester_name,
        requester_email=requester.get("email", ""),
        requester_avatar=requester.get("avatar_url"),
        assignee_id=request_data.get("assignee_id"),
        assignee_name=assignee_name,
        assignee_avatar=assignee_avatar,
        due_date=request_data.get("due_date"),
        first_response_at=request_data.get("first_response_at"),
        resolved_at=request_data.get("resolved_at"),
        closed_at=request_data.get("closed_at"),
        sla_info=_calculate_sla_info(request_data),
        created_at=request_data["created_at"],
        updated_at=request_data["updated_at"],
    )


def create_request(data: RequestCreate, requester_id: str) -> Request:
    req_id = _gen_id()
    now = _now()
    
    # Calculate due date based on SLA if not provided
    due_date = data.due_date
    if not due_date:
        sla_rule = get_applicable_sla_rule(data.priority, data.category_id)
        if sla_rule:
            due_date = now + timedelta(hours=sla_rule.resolution_hours)
    
    req_data = {
        "id": req_id,
        "ticket_id": _gen_ticket_id(),
        **data.model_dump(),
        "status": RequestStatus.NEW,
        "requester_id": requester_id,
        "assignee_id": None,
        "due_date": due_date,
        "first_response_at": None,
        "resolved_at": None,
        "closed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    _store["requests"][req_id] = req_data
    
    # Create activity log
    _create_activity_log(req_id, requester_id, "Request created")
    
    return _build_request_response(req_data)


def get_request(req_id: str) -> Optional[Request]:
    req_data = _store["requests"].get(req_id)
    if req_data:
        return _build_request_response(req_data)
    return None


def get_request_detail(req_id: str) -> Optional[RequestDetail]:
    req_data = _store["requests"].get(req_id)
    if not req_data:
        return None
    
    base_request = _build_request_response(req_data)
    
    # Get comments
    comments = [Comment(**c) for c in _store["comments"].values() if c["request_id"] == req_id]
    comments.sort(key=lambda c: c.created_at)
    
    # Get attachments
    attachments = [Attachment(**a) for a in _store["attachments"].values() if a["request_id"] == req_id]
    
    # Get activity log
    activity_log = [ActivityLog(**a) for a in _store["activity_logs"].values() if a["request_id"] == req_id]
    activity_log.sort(key=lambda a: a.created_at, reverse=True)
    
    return RequestDetail(
        **base_request.model_dump(),
        comments=comments,
        attachments=attachments,
        activity_log=activity_log
    )


def list_requests(params: RequestListParams, user_id: Optional[str] = None, user_role: Optional[UserRole] = None) -> PaginatedResponse:
    filtered_requests = []
    
    for req_data in _store["requests"].values():
        # Role-based filtering
        if user_role == UserRole.EMPLOYEE and req_data["requester_id"] != user_id:
            continue
        
        # Status filter
        if params.status and req_data["status"] not in params.status:
            continue
        
        # Priority filter
        if params.priority and req_data["priority"] not in params.priority:
            continue
        
        # Category filter
        if params.category_id and req_data.get("category_id") != params.category_id:
            continue
        
        # Assignee filter
        if params.assignee_id:
            if params.assignee_id == "unassigned":
                if req_data.get("assignee_id") is not None:
                    continue
            elif req_data.get("assignee_id") != params.assignee_id:
                continue
        
        # Requester filter
        if params.requester_id and req_data.get("requester_id") != params.requester_id:
            continue
        
        # Date range filter
        if params.date_from and req_data["created_at"] < params.date_from:
            continue
        if params.date_to and req_data["created_at"] > params.date_to:
            continue
        
        # Search filter
        if params.search:
            search_lower = params.search.lower()
            requester = _store["users"].get(req_data["requester_id"], {})
            requester_name = f"{requester.get('first_name', '')} {requester.get('last_name', '')}".lower()
            if (
                search_lower not in req_data["title"].lower() and
                search_lower not in req_data["description"].lower() and
                search_lower not in req_data["ticket_id"].lower() and
                search_lower not in requester_name
            ):
                continue
        
        filtered_requests.append(_build_request_response(req_data))
    
    # Sort
    reverse = params.sort_order == "desc"
    if params.sort_by == "created_at":
        filtered_requests.sort(key=lambda r: r.created_at, reverse=reverse)
    elif params.sort_by == "priority":
        priority_order = {RequestPriority.CRITICAL: 4, RequestPriority.HIGH: 3, RequestPriority.MEDIUM: 2, RequestPriority.LOW: 1}
        filtered_requests.sort(key=lambda r: priority_order.get(r.priority, 0), reverse=reverse)
    elif params.sort_by == "status":
        filtered_requests.sort(key=lambda r: r.status.value, reverse=reverse)
    elif params.sort_by == "title":
        filtered_requests.sort(key=lambda r: r.title.lower(), reverse=reverse)
    
    total = len(filtered_requests)
    total_pages = (total + params.page_size - 1) // params.page_size
    
    # Paginate
    start = (params.page - 1) * params.page_size
    end = start + params.page_size
    paginated = filtered_requests[start:end]
    
    return PaginatedResponse(
        items=[r.model_dump() for r in paginated],
        total=total,
        page=params.page,
        page_size=params.page_size,
        total_pages=total_pages
    )


def update_request(req_id: str, data: RequestUpdate, user_id: str) -> Optional[Request]:
    req_data = _store["requests"].get(req_id)
    if not req_data:
        return None
    
    update_dict = data.model_dump(exclude_unset=True)
    changes = []
    
    for key, value in update_dict.items():
        old_value = req_data.get(key)
        if old_value != value:
            req_data[key] = value
            
            # Track changes for activity log
            if key == "status":
                changes.append(f"Status changed from {old_value} to {value}")
                if value == RequestStatus.RESOLVED:
                    req_data["resolved_at"] = _now()
                elif value == RequestStatus.CLOSED:
                    req_data["closed_at"] = _now()
            elif key == "priority":
                changes.append(f"Priority changed from {old_value} to {value}")
            elif key == "assignee_id":
                old_assignee = _store["users"].get(old_value, {}) if old_value else {}
                new_assignee = _store["users"].get(value, {}) if value else {}
                old_name = f"{old_assignee.get('first_name', '')} {old_assignee.get('last_name', '')}".strip() or "Unassigned"
                new_name = f"{new_assignee.get('first_name', '')} {new_assignee.get('last_name', '')}".strip() or "Unassigned"
                changes.append(f"Assignee changed from {old_name} to {new_name}")
                # Mark first response if this is the first assignment
                if not req_data.get("first_response_at") and value:
                    req_data["first_response_at"] = _now()
            elif key == "category_id":
                old_cat = _store["categories"].get(old_value, {}).get("name", "Unknown")
                new_cat = _store["categories"].get(value, {}).get("name", "Unknown")
                changes.append(f"Category changed from {old_cat} to {new_cat}")
    
    req_data["updated_at"] = _now()
    
    # Create activity logs
    for change in changes:
        _create_activity_log(req_id, user_id, change)
    
    return _build_request_response(req_data)


def bulk_update_requests(data: dict, user_id: str) -> list[Request]:
    updated = []
    for req_id in data.get("request_ids", []):
        update_data = RequestUpdate(
            status=data.get("status"),
            priority=data.get("priority"),
            assignee_id=data.get("assignee_id")
        )
        result = update_request(req_id, update_data, user_id)
        if result:
            updated.append(result)
    return updated


def delete_request(req_id: str) -> bool:
    if req_id in _store["requests"]:
        del _store["requests"][req_id]
        # Also delete related comments, attachments, activity logs
        _store["comments"] = {k: v for k, v in _store["comments"].items() if v["request_id"] != req_id}
        _store["attachments"] = {k: v for k, v in _store["attachments"].items() if v["request_id"] != req_id}
        _store["activity_logs"] = {k: v for k, v in _store["activity_logs"].items() if v["request_id"] != req_id}
        return True
    return False


# ============== Comments ==============

def create_comment(req_id: str, data: CommentCreate, author_id: str) -> Optional[Comment]:
    if req_id not in _store["requests"]:
        return None
    
    comment_id = _gen_id()
    author = _store["users"].get(author_id, {})
    author_name = f"{author.get('first_name', '')} {author.get('last_name', '')}".strip() or "Unknown"
    
    comment_data = {
        "id": comment_id,
        "request_id": req_id,
        "author_id": author_id,
        "author_name": author_name,
        "author_avatar": author.get("avatar_url"),
        **data.model_dump(),
        "created_at": _now(),
    }
    _store["comments"][comment_id] = comment_data
    
    # Update request
    _store["requests"][req_id]["updated_at"] = _now()
    
    # Mark first response if this is agent/admin commenting
    if not _store["requests"][req_id].get("first_response_at"):
        if author.get("role") in [UserRole.AGENT, UserRole.ADMIN]:
            _store["requests"][req_id]["first_response_at"] = _now()
    
    # Create activity log
    comment_type_str = "internal" if data.comment_type == CommentType.INTERNAL else "public"
    _create_activity_log(req_id, author_id, f"Added {comment_type_str} comment")
    
    return Comment(**comment_data)


def list_comments(req_id: str, include_internal: bool = False) -> list[Comment]:
    comments = []
    for comment_data in _store["comments"].values():
        if comment_data["request_id"] != req_id:
            continue
        if not include_internal and comment_data["comment_type"] == CommentType.INTERNAL:
            continue
        comments.append(Comment(**comment_data))
    return sorted(comments, key=lambda c: c.created_at)


# ============== Activity Log ==============

def _create_activity_log(req_id: str, user_id: str, action: str, details: Optional[str] = None):
    log_id = _gen_id()
    user = _store["users"].get(user_id, {})
    user_name = f"{user.get('first_name', '')} {user.get('last_name', '')}".strip() or "System"
    
    log_data = {
        "id": log_id,
        "request_id": req_id,
        "user_id": user_id,
        "user_name": user_name,
        "action": action,
        "details": details,
        "created_at": _now(),
    }
    _store["activity_logs"][log_id] = log_data


def list_activity_logs(req_id: str) -> list[ActivityLog]:
    logs = [ActivityLog(**a) for a in _store["activity_logs"].values() if a["request_id"] == req_id]
    return sorted(logs, key=lambda a: a.created_at, reverse=True)


# ============== Notifications ==============

def create_notification(user_id: str, title: str, message: str, link: Optional[str] = None) -> Notification:
    notif_id = _gen_id()
    notif_data = {
        "id": notif_id,
        "user_id": user_id,
        "title": title,
        "message": message,
        "link": link,
        "is_read": False,
        "created_at": _now(),
    }
    _store["notifications"][notif_id] = notif_data
    return Notification(**notif_data)


def list_notifications(user_id: str, unread_only: bool = False) -> list[Notification]:
    notifs = []
    for notif_data in _store["notifications"].values():
        if notif_data["user_id"] != user_id:
            continue
        if unread_only and notif_data["is_read"]:
            continue
        notifs.append(Notification(**notif_data))
    return sorted(notifs, key=lambda n: n.created_at, reverse=True)


def mark_notification_read(notif_id: str) -> bool:
    if notif_id in _store["notifications"]:
        _store["notifications"][notif_id]["is_read"] = True
        return True
    return False


def mark_all_notifications_read(user_id: str) -> int:
    count = 0
    for notif_data in _store["notifications"].values():
        if notif_data["user_id"] == user_id and not notif_data["is_read"]:
            notif_data["is_read"] = True
            count += 1
    return count


# ============== Settings ==============

def get_general_settings() -> GeneralSettings:
    return GeneralSettings(**_store["settings"]["general"])


def update_general_settings(data: dict) -> GeneralSettings:
    _store["settings"]["general"].update(data)
    return GeneralSettings(**_store["settings"]["general"])


def get_notification_preferences(user_id: str) -> NotificationPreferences:
    prefs = _store["settings"]["notification_preferences"].get(user_id, {})
    return NotificationPreferences(**prefs)


def update_notification_preferences(user_id: str, data: dict) -> NotificationPreferences:
    if user_id not in _store["settings"]["notification_preferences"]:
        _store["settings"]["notification_preferences"][user_id] = {}
    _store["settings"]["notification_preferences"][user_id].update(data)
    return NotificationPreferences(**_store["settings"]["notification_preferences"][user_id])


# ============== Reports ==============

def get_dashboard_kpis(user_id: Optional[str] = None, user_role: Optional[UserRole] = None) -> DashboardKPIs:
    now = _now()
    week_ago = now - timedelta(days=7)
    two_weeks_ago = now - timedelta(days=14)
    
    # Filter requests based on role
    relevant_requests = []
    for req_data in _store["requests"].values():
        if user_role == UserRole.EMPLOYEE and req_data["requester_id"] != user_id:
            continue
        relevant_requests.append(req_data)
    
    # Current period
    current_total = len([r for r in relevant_requests if r["created_at"] >= week_ago])
    current_resolved = len([r for r in relevant_requests if r.get("resolved_at") and r["resolved_at"] >= week_ago])
    
    # Previous period
    prev_total = len([r for r in relevant_requests if two_weeks_ago <= r["created_at"] < week_ago])
    prev_resolved = len([r for r in relevant_requests if r.get("resolved_at") and two_weeks_ago <= r["resolved_at"] < week_ago])
    
    # Open requests (current statuses)
    open_statuses = [RequestStatus.NEW, RequestStatus.IN_PROGRESS, RequestStatus.PENDING]
    open_requests = len([r for r in relevant_requests if r["status"] in open_statuses])
    
    # Calculate average resolution time
    resolved_requests = [r for r in relevant_requests if r.get("resolved_at")]
    if resolved_requests:
        total_hours = sum((r["resolved_at"] - r["created_at"]).total_seconds() / 3600 for r in resolved_requests)
        avg_resolution = total_hours / len(resolved_requests)
    else:
        avg_resolution = 0
    
    # SLA compliance
    sla_tracked = 0
    sla_met = 0
    for req_data in relevant_requests:
        sla_info = _calculate_sla_info(req_data)
        if sla_info:
            sla_tracked += 1
            if sla_info.resolution_status in [SLAStatus.MET, SLAStatus.ON_TRACK]:
                sla_met += 1
    
    sla_compliance = (sla_met / sla_tracked * 100) if sla_tracked > 0 else 100.0
    
    # Calculate changes
    total_change = ((current_total - prev_total) / prev_total * 100) if prev_total > 0 else 0
    resolved_change = ((current_resolved - prev_resolved) / prev_resolved * 100) if prev_resolved > 0 else 0
    
    return DashboardKPIs(
        total_requests=len(relevant_requests),
        total_requests_change=round(total_change, 1),
        open_requests=open_requests,
        resolved_requests=len(resolved_requests),
        resolved_requests_change=round(resolved_change, 1),
        avg_resolution_hours=round(avg_resolution, 1),
        avg_resolution_change=0,  # Would need historical data
        sla_compliance_rate=round(sla_compliance, 1)
    )


def get_status_distribution(user_id: Optional[str] = None, user_role: Optional[UserRole] = None) -> list[StatusDistribution]:
    # Filter requests based on role
    relevant_requests = []
    for req_data in _store["requests"].values():
        if user_role == UserRole.EMPLOYEE and req_data["requester_id"] != user_id:
            continue
        relevant_requests.append(req_data)
    
    total = len(relevant_requests)
    status_counts = {}
    
    for status in RequestStatus:
        count = len([r for r in relevant_requests if r["status"] == status])
        if count > 0:
            status_counts[status] = count
    
    return [
        StatusDistribution(
            status=status,
            count=count,
            percentage=round(count / total * 100, 1) if total > 0 else 0
        )
        for status, count in status_counts.items()
    ]


def get_request_trend(days: int = 30) -> list[RequestTrend]:
    now = _now()
    trend = []
    
    for i in range(days - 1, -1, -1):
        date = now - timedelta(days=i)
        date_str = date.strftime("%Y-%m-%d")
        
        created = len([r for r in _store["requests"].values() 
                      if r["created_at"].strftime("%Y-%m-%d") == date_str])
        resolved = len([r for r in _store["requests"].values() 
                       if r.get("resolved_at") and r["resolved_at"].strftime("%Y-%m-%d") == date_str])
        
        trend.append(RequestTrend(date=date_str, created=created, resolved=resolved))
    
    return trend


def get_category_breakdown() -> list[CategoryBreakdown]:
    category_counts = {}
    total = len(_store["requests"])
    
    for req_data in _store["requests"].values():
        cat_id = req_data.get("category_id")
        if cat_id:
            if cat_id not in category_counts:
                category_counts[cat_id] = 0
            category_counts[cat_id] += 1
    
    result = []
    for cat_id, count in category_counts.items():
        cat = _store["categories"].get(cat_id, {})
        result.append(CategoryBreakdown(
            category_id=cat_id,
            category_name=cat.get("name", "Unknown"),
            count=count,
            percentage=round(count / total * 100, 1) if total > 0 else 0
        ))
    
    return sorted(result, key=lambda c: c.count, reverse=True)


def get_agent_performance() -> list[AgentPerformance]:
    agents = list_agents()
    result = []
    
    for agent in agents:
        assigned = [r for r in _store["requests"].values() if r.get("assignee_id") == agent.id]
        resolved = [r for r in assigned if r["status"] == RequestStatus.RESOLVED]
        
        # Calculate avg resolution time
        if resolved:
            total_hours = sum((r["resolved_at"] - r["created_at"]).total_seconds() / 3600 
                             for r in resolved if r.get("resolved_at"))
            avg_resolution = total_hours / len(resolved) if resolved else 0
        else:
            avg_resolution = 0
        
        # Calculate SLA compliance
        sla_tracked = 0
        sla_met = 0
        for req_data in assigned:
            sla_info = _calculate_sla_info(req_data)
            if sla_info:
                sla_tracked += 1
                if sla_info.resolution_status in [SLAStatus.MET, SLAStatus.ON_TRACK]:
                    sla_met += 1
        
        sla_compliance = (sla_met / sla_tracked * 100) if sla_tracked > 0 else 100.0
        
        result.append(AgentPerformance(
            agent_id=agent.id,
            agent_name=f"{agent.first_name} {agent.last_name}",
            agent_avatar=agent.avatar_url,
            assigned_count=len(assigned),
            resolved_count=len(resolved),
            avg_resolution_hours=round(avg_resolution, 1),
            sla_compliance_rate=round(sla_compliance, 1)
        ))
    
    return result


# ============== Seed Data ==============

def _seed():
    """Seed initial data for development/demo."""
    if _store["users"]:
        return  # Already seeded
    
    # Create admin user
    admin = create_user(UserCreate(
        email="admin@company.com",
        password="admin123",
        first_name="Sarah",
        last_name="Johnson",
        role=UserRole.ADMIN,
        department="IT Management"
    ))
    
    # Create agents
    agent1 = create_user(UserCreate(
        email="agent1@company.com",
        password="agent123",
        first_name="Mike",
        last_name="Chen",
        role=UserRole.AGENT,
        department="IT Support"
    ))
    
    agent2 = create_user(UserCreate(
        email="agent2@company.com",
        password="agent123",
        first_name="Emily",
        last_name="Davis",
        role=UserRole.AGENT,
        department="IT Support"
    ))
    
    # Create employees
    emp1 = create_user(UserCreate(
        email="john@company.com",
        password="user1234",
        first_name="John",
        last_name="Smith",
        role=UserRole.EMPLOYEE,
        department="Marketing"
    ))
    
    emp2 = create_user(UserCreate(
        email="jane@company.com",
        password="user1234",
        first_name="Jane",
        last_name="Wilson",
        role=UserRole.EMPLOYEE,
        department="Sales"
    ))
    
    emp3 = create_user(UserCreate(
        email="robert@company.com",
        password="user1234",
        first_name="Robert",
        last_name="Brown",
        role=UserRole.EMPLOYEE,
        department="Engineering"
    ))
    
    # Create categories
    hardware = create_category(CategoryCreate(
        name="Hardware",
        description="Hardware-related issues",
        icon="monitor",
        display_order=1
    ))
    
    laptop_sub = create_category(CategoryCreate(
        name="Laptop/Desktop",
        description="Laptop and desktop issues",
        icon="laptop",
        parent_id=hardware.id,
        display_order=1
    ))
    
    peripheral_sub = create_category(CategoryCreate(
        name="Peripherals",
        description="Mouse, keyboard, monitor issues",
        icon="mouse",
        parent_id=hardware.id,
        display_order=2
    ))
    
    software = create_category(CategoryCreate(
        name="Software",
        description="Software-related issues",
        icon="app-window",
        display_order=2
    ))
    
    install_sub = create_category(CategoryCreate(
        name="Installation",
        description="Software installation requests",
        icon="download",
        parent_id=software.id,
        display_order=1
    ))
    
    license_sub = create_category(CategoryCreate(
        name="Licensing",
        description="Software licensing issues",
        icon="key",
        parent_id=software.id,
        display_order=2
    ))
    
    network = create_category(CategoryCreate(
        name="Network",
        description="Network and connectivity issues",
        icon="wifi",
        display_order=3
    ))
    
    vpn_sub = create_category(CategoryCreate(
        name="VPN Access",
        description="VPN connectivity issues",
        icon="shield",
        parent_id=network.id,
        display_order=1
    ))
    
    access = create_category(CategoryCreate(
        name="Access & Permissions",
        description="Account and permission requests",
        icon="lock",
        display_order=4
    ))
    
    password_sub = create_category(CategoryCreate(
        name="Password Reset",
        description="Password reset requests",
        icon="key-round",
        parent_id=access.id,
        display_order=1
    ))
    
    # Create SLA rules
    create_sla_rule(SLARuleCreate(
        name="Critical Priority SLA",
        priority=RequestPriority.CRITICAL,
        first_response_hours=1,
        resolution_hours=4,
        business_hours_only=False,
        escalation_enabled=True,
        escalation_after_hours=2,
        escalate_to_id=admin.id
    ))
    
    create_sla_rule(SLARuleCreate(
        name="High Priority SLA",
        priority=RequestPriority.HIGH,
        first_response_hours=4,
        resolution_hours=8,
        business_hours_only=True
    ))
    
    create_sla_rule(SLARuleCreate(
        name="Medium Priority SLA",
        priority=RequestPriority.MEDIUM,
        first_response_hours=8,
        resolution_hours=24,
        business_hours_only=True
    ))
    
    create_sla_rule(SLARuleCreate(
        name="Low Priority SLA",
        priority=RequestPriority.LOW,
        first_response_hours=24,
        resolution_hours=72,
        business_hours_only=True
    ))
    
    # Create sample requests
    req1 = create_request(RequestCreate(
        title="Laptop screen flickering intermittently when on battery power",
        description="My laptop screen has been flickering for the past two days. It happens more frequently when the laptop is on battery power. I've tried restarting and updating the display drivers but the issue persists. This is affecting my productivity significantly.",
        category_id=hardware.id,
        subcategory_id=laptop_sub.id,
        priority=RequestPriority.HIGH
    ), emp1.id)
    
    # Update request with assignee
    update_request(req1.id, RequestUpdate(
        assignee_id=agent1.id,
        status=RequestStatus.IN_PROGRESS
    ), admin.id)
    
    # Add comments
    create_comment(req1.id, CommentCreate(
        content="I'll look into this right away. Can you please provide the laptop model and the exact error message if any appears?",
        comment_type=CommentType.PUBLIC
    ), agent1.id)
    
    create_comment(req1.id, CommentCreate(
        content="It's a Dell Latitude 5520. No error messages, just the flickering. It seems to happen every 5-10 minutes.",
        comment_type=CommentType.PUBLIC
    ), emp1.id)
    
    create_comment(req1.id, CommentCreate(
        content="Checked the inventory - we have replacement screens available if needed.",
        comment_type=CommentType.INTERNAL
    ), agent1.id)
    
    req2 = create_request(RequestCreate(
        title="Request for Adobe Creative Cloud license for marketing campaign",
        description="I need Adobe Creative Cloud installed on my workstation for the upcoming Q2 marketing campaign. Specifically, I'll need Photoshop, Illustrator, and InDesign. The campaign starts next week so this is time-sensitive.",
        category_id=software.id,
        subcategory_id=license_sub.id,
        priority=RequestPriority.MEDIUM
    ), emp1.id)
    
    update_request(req2.id, RequestUpdate(
        assignee_id=agent2.id,
        status=RequestStatus.PENDING
    ), admin.id)
    
    create_comment(req2.id, CommentCreate(
        content="I've submitted the license request to procurement. Waiting for approval from your manager. I'll keep you updated.",
        comment_type=CommentType.PUBLIC
    ), agent2.id)
    
    req3 = create_request(RequestCreate(
        title="Cannot connect to VPN from home office - connection times out",
        description="Since yesterday, I've been unable to connect to the company VPN from my home office. The connection attempt times out after about 30 seconds. I've tried restarting my router and computer, but the issue persists. I need VPN access to access internal resources for my work.",
        category_id=network.id,
        subcategory_id=vpn_sub.id,
        priority=RequestPriority.CRITICAL
    ), emp2.id)
    
    update_request(req3.id, RequestUpdate(
        assignee_id=agent1.id,
        status=RequestStatus.IN_PROGRESS
    ), admin.id)
    
    req4 = create_request(RequestCreate(
        title="Need password reset for company email account",
        description="I've forgotten my company email password and the self-service reset isn't working. It says my security questions don't match. I need access to my email urgently for an important client meeting today.",
        category_id=access.id,
        subcategory_id=password_sub.id,
        priority=RequestPriority.HIGH
    ), emp3.id)
    
    update_request(req4.id, RequestUpdate(
        assignee_id=agent2.id,
        status=RequestStatus.RESOLVED
    ), agent2.id)
    
    create_comment(req4.id, CommentCreate(
        content="I've reset your password. Please check your mobile phone for the temporary password. You'll be prompted to create a new password on first login.",
        comment_type=CommentType.PUBLIC
    ), agent2.id)
    
    create_comment(req4.id, CommentCreate(
        content="Thank you! Got the temporary password and I'm back in.",
        comment_type=CommentType.PUBLIC
    ), emp3.id)
    
    req5 = create_request(RequestCreate(
        title="New employee laptop setup request for Marketing team",
        description="We have a new team member starting next Monday, March 20th. They will need a laptop with standard marketing software suite including Microsoft Office, Adobe Creative Cloud, and access to our project management tools. Please prepare the equipment before their start date.",
        category_id=hardware.id,
        subcategory_id=laptop_sub.id,
        priority=RequestPriority.MEDIUM
    ), emp1.id)
    
    req6 = create_request(RequestCreate(
        title="External monitor not detected when connected to docking station",
        description="My external monitor stopped working yesterday. When I connect my laptop to the docking station, the external monitor shows 'No Signal'. I've tried different cables and ports but nothing works. The monitor works fine with another laptop.",
        category_id=hardware.id,
        subcategory_id=peripheral_sub.id,
        priority=RequestPriority.MEDIUM
    ), emp2.id)
    
    update_request(req6.id, RequestUpdate(
        assignee_id=agent1.id
    ), admin.id)
    
    req7 = create_request(RequestCreate(
        title="Request to install project management software - Asana",
        description="Our team would like to use Asana for project management. We need the desktop application installed on 5 computers in the Sales department. We already have a team subscription. Please help with the installation.",
        category_id=software.id,
        subcategory_id=install_sub.id,
        priority=RequestPriority.LOW
    ), emp2.id)
    
    # Create notifications
    create_notification(
        emp1.id,
        "Request Updated",
        "Your request 'Laptop screen flickering' has been assigned to Mike Chen",
        f"/requests/{req1.id}"
    )
    
    create_notification(
        emp1.id,
        "New Comment",
        "Mike Chen commented on your request 'Laptop screen flickering'",
        f"/requests/{req1.id}"
    )
    
    create_notification(
        agent1.id,
        "Request Assigned",
        "You have been assigned a new critical request: 'Cannot connect to VPN'",
        f"/requests/{req3.id}"
    )


# Run seed on module load
_seed()
