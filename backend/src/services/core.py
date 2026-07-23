"""In-memory data store and business logic for Service Request Tracker."""
import uuid
from datetime import datetime, timedelta
from typing import Optional

from src.schemas import (
    Activity,
    ActivityType,
    AgentPerformance,
    Attachment,
    AttachmentCreate,
    BulkActionRequest,
    BulkActionType,
    Category,
    CategoryCreate,
    CategoryUpdate,
    ChartDataPoint,
    Comment,
    CommentCreate,
    CommentUpdate,
    DashboardCharts,
    DashboardKPIs,
    GeneralSettings,
    NotificationPreferences,
    ReportSummary,
    Request,
    RequestCreate,
    RequestListItem,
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
    UserSummary,
    UserUpdate,
)

# In-memory data store
_store: dict = {
    "users": {},
    "requests": {},
    "comments": {},
    "attachments": {},
    "categories": {},
    "subcategories": {},
    "sla_rules": {},
    "activities": {},
    "settings": {},
    "notification_preferences": {},
    "request_counter": 0,
}


def _now() -> datetime:
    return datetime.utcnow()


def _generate_id() -> str:
    return str(uuid.uuid4())


def _generate_request_number() -> str:
    _store["request_counter"] += 1
    year = _now().year
    return f"REQ-{year}-{_store['request_counter']:05d}"


# User functions
def get_user_summary(user_id: str) -> Optional[UserSummary]:
    user = _store["users"].get(user_id)
    if not user:
        return None
    return UserSummary(
        id=user["id"],
        email=user["email"],
        first_name=user["first_name"],
        last_name=user["last_name"],
        role=user["role"],
        avatar_url=user.get("avatar_url"),
    )


def create_user(data: UserCreate) -> User:
    user_id = _generate_id()
    now = _now()
    user = {
        "id": user_id,
        "email": data.email,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "role": data.role,
        "department": data.department,
        "phone": data.phone,
        "avatar_url": data.avatar_url,
        "password_hash": data.password,  # In production, hash this
        "is_active": True,
        "last_login": None,
        "created_at": now,
        "updated_at": now,
    }
    _store["users"][user_id] = user
    return User(**{k: v for k, v in user.items() if k != "password_hash"})


def get_user(user_id: str) -> Optional[User]:
    user = _store["users"].get(user_id)
    if not user:
        return None
    return User(**{k: v for k, v in user.items() if k != "password_hash"})


def get_user_by_email(email: str) -> Optional[dict]:
    for user in _store["users"].values():
        if user["email"] == email:
            return user
    return None


def list_users(
    role: Optional[UserRole] = None,
    is_active: Optional[bool] = None,
    search: Optional[str] = None,
) -> list[User]:
    users = []
    for user in _store["users"].values():
        if role and user["role"] != role:
            continue
        if is_active is not None and user["is_active"] != is_active:
            continue
        if search:
            search_lower = search.lower()
            if not (
                search_lower in user["email"].lower()
                or search_lower in user["first_name"].lower()
                or search_lower in user["last_name"].lower()
            ):
                continue
        users.append(User(**{k: v for k, v in user.items() if k != "password_hash"}))
    return users


def update_user(user_id: str, data: UserUpdate) -> Optional[User]:
    user = _store["users"].get(user_id)
    if not user:
        return None
    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        user[key] = value
    user["updated_at"] = _now()
    return User(**{k: v for k, v in user.items() if k != "password_hash"})


def delete_user(user_id: str) -> bool:
    user = _store["users"].get(user_id)
    if not user:
        return False
    user["is_active"] = False
    user["updated_at"] = _now()
    return True


# Category functions
def create_category(data: CategoryCreate) -> Category:
    cat_id = _generate_id()
    now = _now()
    category = {
        "id": cat_id,
        "name": data.name,
        "description": data.description,
        "icon": data.icon,
        "color": data.color,
        "sort_order": data.sort_order,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    _store["categories"][cat_id] = category
    return Category(**category)


def get_category(cat_id: str) -> Optional[Category]:
    category = _store["categories"].get(cat_id)
    if not category:
        return None
    return Category(**category)


def list_categories(is_active: Optional[bool] = None) -> list[Category]:
    categories = []
    for cat in _store["categories"].values():
        if is_active is not None and cat["is_active"] != is_active:
            continue
        categories.append(Category(**cat))
    return sorted(categories, key=lambda c: c.sort_order)


def update_category(cat_id: str, data: CategoryUpdate) -> Optional[Category]:
    category = _store["categories"].get(cat_id)
    if not category:
        return None
    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        category[key] = value
    category["updated_at"] = _now()
    return Category(**category)


def delete_category(cat_id: str) -> bool:
    category = _store["categories"].get(cat_id)
    if not category:
        return False
    # Check if category has requests
    for req in _store["requests"].values():
        if req["category_id"] == cat_id and not req["is_deleted"]:
            # Deactivate instead of delete
            category["is_active"] = False
            category["updated_at"] = _now()
            return True
    del _store["categories"][cat_id]
    return True


# SubCategory functions
def create_subcategory(data: SubCategoryCreate) -> SubCategory:
    sub_id = _generate_id()
    now = _now()
    subcategory = {
        "id": sub_id,
        "category_id": data.category_id,
        "name": data.name,
        "description": data.description,
        "sort_order": data.sort_order,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    _store["subcategories"][sub_id] = subcategory
    return SubCategory(**subcategory)


def get_subcategory(sub_id: str) -> Optional[SubCategory]:
    subcategory = _store["subcategories"].get(sub_id)
    if not subcategory:
        return None
    return SubCategory(**subcategory)


def list_subcategories(category_id: Optional[str] = None) -> list[SubCategory]:
    subcategories = []
    for sub in _store["subcategories"].values():
        if category_id and sub["category_id"] != category_id:
            continue
        if sub["is_active"]:
            subcategories.append(SubCategory(**sub))
    return sorted(subcategories, key=lambda s: s.sort_order)


# SLA Rule functions
def create_sla_rule(data: SLARuleCreate) -> SLARule:
    rule_id = _generate_id()
    now = _now()
    rule = {
        "id": rule_id,
        "name": data.name,
        "description": data.description,
        "priorities": data.priorities,
        "category_ids": data.category_ids,
        "first_response_hours": data.first_response_hours,
        "resolution_hours": data.resolution_hours,
        "business_hours_only": data.business_hours_only,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    _store["sla_rules"][rule_id] = rule
    return SLARule(**rule)


def get_sla_rule(rule_id: str) -> Optional[SLARule]:
    rule = _store["sla_rules"].get(rule_id)
    if not rule:
        return None
    return SLARule(**rule)


def list_sla_rules(is_active: Optional[bool] = None) -> list[SLARule]:
    rules = []
    for rule in _store["sla_rules"].values():
        if is_active is not None and rule["is_active"] != is_active:
            continue
        rules.append(SLARule(**rule))
    return rules


def update_sla_rule(rule_id: str, data: SLARuleUpdate) -> Optional[SLARule]:
    rule = _store["sla_rules"].get(rule_id)
    if not rule:
        return None
    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        rule[key] = value
    rule["updated_at"] = _now()
    return SLARule(**rule)


def delete_sla_rule(rule_id: str) -> bool:
    if rule_id not in _store["sla_rules"]:
        return False
    del _store["sla_rules"][rule_id]
    return True


def find_applicable_sla_rule(
    priority: RequestPriority, category_id: str
) -> Optional[SLARule]:
    for rule in _store["sla_rules"].values():
        if not rule["is_active"]:
            continue
        if rule["priorities"] and priority not in rule["priorities"]:
            continue
        if rule["category_ids"] and category_id not in rule["category_ids"]:
            continue
        return SLARule(**rule)
    return None


def calculate_sla_status(request: dict) -> SLAStatus:
    if not request.get("sla_rule_id"):
        return SLAStatus.ON_TRACK
    rule = _store["sla_rules"].get(request["sla_rule_id"])
    if not rule:
        return SLAStatus.ON_TRACK

    created_at = request["created_at"]
    resolution_deadline = created_at + timedelta(hours=rule["resolution_hours"])
    now = _now()

    if now > resolution_deadline:
        return SLAStatus.OVERDUE
    elif now > resolution_deadline - timedelta(hours=rule["resolution_hours"] * 0.2):
        return SLAStatus.AT_RISK
    return SLAStatus.ON_TRACK


# Request functions
def create_request(data: RequestCreate, user_id: str) -> Request:
    req_id = _generate_id()
    now = _now()
    requester_id = data.requested_for_id or user_id

    sla_rule = find_applicable_sla_rule(data.priority, data.category_id)

    request = {
        "id": req_id,
        "request_number": _generate_request_number(),
        "subject": data.subject,
        "description": data.description,
        "category_id": data.category_id,
        "subcategory_id": data.subcategory_id,
        "priority": data.priority,
        "status": RequestStatus.OPEN,
        "requester_id": requester_id,
        "assigned_to_id": None,
        "created_by_id": user_id,
        "due_date": data.due_date,
        "first_response_at": None,
        "resolved_at": None,
        "closed_at": None,
        "sla_rule_id": sla_rule.id if sla_rule else None,
        "sla_breach": False,
        "sla_status": SLAStatus.ON_TRACK,
        "is_deleted": False,
        "created_at": now,
        "updated_at": now,
    }
    _store["requests"][req_id] = request

    # Log activity
    _log_activity(
        request_id=req_id,
        activity_type=ActivityType.CREATED,
        description="Request created",
        performed_by_id=user_id,
    )

    return Request(**request)


def get_request(req_id: str) -> Optional[Request]:
    request = _store["requests"].get(req_id)
    if not request or request["is_deleted"]:
        return None
    request["sla_status"] = calculate_sla_status(request)
    return Request(**request)


def get_request_with_details(req_id: str) -> Optional[RequestWithDetails]:
    request = _store["requests"].get(req_id)
    if not request or request["is_deleted"]:
        return None

    request["sla_status"] = calculate_sla_status(request)

    return RequestWithDetails(
        **request,
        requester=get_user_summary(request["requester_id"]),
        assigned_to=get_user_summary(request["assigned_to_id"])
        if request["assigned_to_id"]
        else None,
        category=get_category(request["category_id"]),
        subcategory=get_subcategory(request["subcategory_id"])
        if request["subcategory_id"]
        else None,
    )


def list_requests(
    status: Optional[list[RequestStatus]] = None,
    priority: Optional[list[RequestPriority]] = None,
    category_id: Optional[list[str]] = None,
    assigned_to_id: Optional[list[str]] = None,
    requester_id: Optional[str] = None,
    sla_status: Optional[SLAStatus] = None,
    search: Optional[str] = None,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    page: int = 1,
    page_size: int = 25,
    sort_by: str = "created_at",
    sort_order: str = "desc",
) -> tuple[list[RequestListItem], int]:
    requests = []

    for req in _store["requests"].values():
        if req["is_deleted"]:
            continue

        req["sla_status"] = calculate_sla_status(req)

        if status and req["status"] not in status:
            continue
        if priority and req["priority"] not in priority:
            continue
        if category_id and req["category_id"] not in category_id:
            continue
        if assigned_to_id:
            if "unassigned" in assigned_to_id and req["assigned_to_id"] is None:
                pass
            elif req["assigned_to_id"] not in assigned_to_id:
                continue
        if requester_id and req["requester_id"] != requester_id:
            continue
        if sla_status and req["sla_status"] != sla_status:
            continue
        if search:
            search_lower = search.lower()
            if not (
                search_lower in req["subject"].lower()
                or search_lower in req["description"].lower()
                or search_lower in req["request_number"].lower()
            ):
                continue
        if start_date and req["created_at"] < start_date:
            continue
        if end_date and req["created_at"] > end_date:
            continue

        requests.append(req)

    # Sort
    reverse = sort_order == "desc"
    requests.sort(key=lambda r: r.get(sort_by, r["created_at"]), reverse=reverse)

    total = len(requests)

    # Paginate
    start = (page - 1) * page_size
    end = start + page_size
    paginated = requests[start:end]

    items = [
        RequestListItem(
            id=r["id"],
            request_number=r["request_number"],
            subject=r["subject"],
            status=r["status"],
            priority=r["priority"],
            requester=get_user_summary(r["requester_id"]),
            assigned_to=get_user_summary(r["assigned_to_id"])
            if r["assigned_to_id"]
            else None,
            category=get_category(r["category_id"]),
            sla_status=r["sla_status"],
            created_at=r["created_at"],
            updated_at=r["updated_at"],
        )
        for r in paginated
    ]

    return items, total


def update_request(
    req_id: str, data: RequestUpdate, user_id: str
) -> Optional[Request]:
    request = _store["requests"].get(req_id)
    if not request or request["is_deleted"]:
        return None

    update_data = data.model_dump(exclude_unset=True)
    now = _now()

    for key, value in update_data.items():
        old_value = request.get(key)

        if key == "status" and old_value != value:
            _log_activity(
                request_id=req_id,
                activity_type=ActivityType.STATUS_CHANGE,
                description=f"Status changed from {old_value} to {value}",
                old_value=str(old_value) if old_value else None,
                new_value=str(value),
                performed_by_id=user_id,
            )
            if value == RequestStatus.RESOLVED:
                request["resolved_at"] = now
            elif value == RequestStatus.CLOSED:
                request["closed_at"] = now

        elif key == "assigned_to_id" and old_value != value:
            _log_activity(
                request_id=req_id,
                activity_type=ActivityType.ASSIGNMENT,
                description=f"Request assigned",
                old_value=old_value,
                new_value=value,
                performed_by_id=user_id,
            )
            if not request["first_response_at"]:
                request["first_response_at"] = now

        elif key == "priority" and old_value != value:
            _log_activity(
                request_id=req_id,
                activity_type=ActivityType.PRIORITY_CHANGE,
                description=f"Priority changed from {old_value} to {value}",
                old_value=str(old_value) if old_value else None,
                new_value=str(value),
                performed_by_id=user_id,
            )

        request[key] = value

    request["updated_at"] = now
    request["sla_status"] = calculate_sla_status(request)

    return Request(**request)


def delete_request(req_id: str, user_id: str, reason: Optional[str] = None) -> bool:
    request = _store["requests"].get(req_id)
    if not request:
        return False
    request["is_deleted"] = True
    request["deleted_at"] = _now()
    request["deleted_by_id"] = user_id
    return True


def bulk_action(data: BulkActionRequest, user_id: str) -> int:
    count = 0
    for req_id in data.request_ids:
        request = _store["requests"].get(req_id)
        if not request or request["is_deleted"]:
            continue

        if data.action == BulkActionType.ASSIGN:
            update_request(
                req_id, RequestUpdate(assigned_to_id=data.value), user_id
            )
            count += 1
        elif data.action == BulkActionType.CHANGE_STATUS:
            update_request(
                req_id, RequestUpdate(status=RequestStatus(data.value)), user_id
            )
            count += 1
        elif data.action == BulkActionType.CHANGE_PRIORITY:
            update_request(
                req_id, RequestUpdate(priority=RequestPriority(data.value)), user_id
            )
            count += 1
        elif data.action == BulkActionType.DELETE:
            delete_request(req_id, user_id, data.value)
            count += 1

    return count


# Comment functions
def create_comment(
    request_id: str, data: CommentCreate, user_id: str
) -> Optional[Comment]:
    request = _store["requests"].get(request_id)
    if not request or request["is_deleted"]:
        return None

    comment_id = _generate_id()
    now = _now()
    comment = {
        "id": comment_id,
        "request_id": request_id,
        "author_id": user_id,
        "content": data.content,
        "is_internal": data.is_internal,
        "parent_id": data.parent_id,
        "is_edited": False,
        "is_deleted": False,
        "created_at": now,
        "updated_at": now,
    }
    _store["comments"][comment_id] = comment

    _log_activity(
        request_id=request_id,
        activity_type=ActivityType.COMMENT_ADDED,
        description=f"{'Internal comment' if data.is_internal else 'Comment'} added",
        performed_by_id=user_id,
    )

    # Update request timestamp
    request["updated_at"] = now

    return Comment(**comment, author=get_user_summary(user_id))


def get_comment(comment_id: str) -> Optional[Comment]:
    comment = _store["comments"].get(comment_id)
    if not comment or comment["is_deleted"]:
        return None
    return Comment(**comment, author=get_user_summary(comment["author_id"]))


def list_comments(
    request_id: str, include_internal: bool = True
) -> list[Comment]:
    comments = []
    for comment in _store["comments"].values():
        if comment["request_id"] != request_id:
            continue
        if comment["is_deleted"]:
            continue
        if not include_internal and comment["is_internal"]:
            continue
        comments.append(
            Comment(**comment, author=get_user_summary(comment["author_id"]))
        )
    return sorted(comments, key=lambda c: c.created_at)


def update_comment(
    comment_id: str, data: CommentUpdate, user_id: str
) -> Optional[Comment]:
    comment = _store["comments"].get(comment_id)
    if not comment or comment["is_deleted"]:
        return None
    if comment["author_id"] != user_id:
        return None  # Can only edit own comments

    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        comment[key] = value
    comment["is_edited"] = True
    comment["updated_at"] = _now()

    return Comment(**comment, author=get_user_summary(comment["author_id"]))


def delete_comment(comment_id: str, user_id: str) -> bool:
    comment = _store["comments"].get(comment_id)
    if not comment:
        return False
    if comment["author_id"] != user_id:
        return False  # Can only delete own comments
    comment["is_deleted"] = True
    comment["content"] = "[deleted]"
    comment["updated_at"] = _now()
    return True


# Attachment functions
def create_attachment(data: AttachmentCreate, user_id: str) -> Attachment:
    att_id = _generate_id()
    now = _now()
    attachment = {
        "id": att_id,
        "request_id": data.request_id,
        "comment_id": data.comment_id,
        "filename": data.filename,
        "original_name": data.original_name,
        "mime_type": data.mime_type,
        "file_size": data.file_size,
        "storage_path": data.storage_path,
        "uploaded_by_id": user_id,
        "is_deleted": False,
        "created_at": now,
    }
    _store["attachments"][att_id] = attachment

    if data.request_id:
        _log_activity(
            request_id=data.request_id,
            activity_type=ActivityType.ATTACHMENT_ADDED,
            description=f"Attachment '{data.original_name}' added",
            performed_by_id=user_id,
        )

    return Attachment(**attachment, uploaded_by=get_user_summary(user_id))


def list_attachments(request_id: str) -> list[Attachment]:
    attachments = []
    for att in _store["attachments"].values():
        if att["request_id"] != request_id:
            continue
        if att["is_deleted"]:
            continue
        attachments.append(
            Attachment(**att, uploaded_by=get_user_summary(att["uploaded_by_id"]))
        )
    return sorted(attachments, key=lambda a: a.created_at)


def delete_attachment(att_id: str, user_id: str) -> bool:
    attachment = _store["attachments"].get(att_id)
    if not attachment:
        return False
    attachment["is_deleted"] = True

    if attachment["request_id"]:
        _log_activity(
            request_id=attachment["request_id"],
            activity_type=ActivityType.ATTACHMENT_REMOVED,
            description=f"Attachment '{attachment['original_name']}' removed",
            performed_by_id=user_id,
        )

    return True


# Activity log functions
def _log_activity(
    request_id: str,
    activity_type: ActivityType,
    description: str,
    performed_by_id: str,
    old_value: Optional[str] = None,
    new_value: Optional[str] = None,
) -> Activity:
    act_id = _generate_id()
    now = _now()
    activity = {
        "id": act_id,
        "request_id": request_id,
        "activity_type": activity_type,
        "description": description,
        "old_value": old_value,
        "new_value": new_value,
        "performed_by_id": performed_by_id,
        "created_at": now,
    }
    _store["activities"][act_id] = activity
    return Activity(**activity, performed_by=get_user_summary(performed_by_id))


def list_activities(request_id: str) -> list[Activity]:
    activities = []
    for act in _store["activities"].values():
        if act["request_id"] != request_id:
            continue
        activities.append(
            Activity(**act, performed_by=get_user_summary(act["performed_by_id"]))
        )
    return sorted(activities, key=lambda a: a.created_at, reverse=True)


# Dashboard functions
def get_dashboard_kpis() -> DashboardKPIs:
    now = _now()
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    thirty_days_ago = now - timedelta(days=30)

    open_count = 0
    pending_count = 0
    resolved_today = 0
    overdue_count = 0
    resolved_times = []

    for req in _store["requests"].values():
        if req["is_deleted"]:
            continue

        req["sla_status"] = calculate_sla_status(req)

        if req["status"] not in [RequestStatus.RESOLVED, RequestStatus.CLOSED]:
            open_count += 1
            if req["sla_status"] == SLAStatus.OVERDUE:
                overdue_count += 1

        if req["status"] == RequestStatus.PENDING:
            pending_count += 1

        if req["resolved_at"] and req["resolved_at"] >= today_start:
            resolved_today += 1

        if req["resolved_at"] and req["created_at"] >= thirty_days_ago:
            resolution_time = (req["resolved_at"] - req["created_at"]).total_seconds() / 3600
            resolved_times.append(resolution_time)

    avg_resolution_time = sum(resolved_times) / len(resolved_times) if resolved_times else 0

    # Calculate SLA compliance
    total_resolved = 0
    sla_compliant = 0
    for req in _store["requests"].values():
        if req["is_deleted"]:
            continue
        if req["resolved_at"] and req["created_at"] >= thirty_days_ago:
            total_resolved += 1
            if not req["sla_breach"]:
                sla_compliant += 1

    sla_compliance_rate = (sla_compliant / total_resolved * 100) if total_resolved > 0 else 100

    return DashboardKPIs(
        open_requests=open_count,
        pending_requests=pending_count,
        resolved_today=resolved_today,
        avg_resolution_time_hours=round(avg_resolution_time, 1),
        sla_compliance_rate=round(sla_compliance_rate, 1),
        overdue_requests=overdue_count,
    )


def get_dashboard_charts(days: int = 7) -> DashboardCharts:
    now = _now()
    start_date = now - timedelta(days=days)

    # Status distribution
    status_counts = {s: 0 for s in RequestStatus}
    status_colors = {
        RequestStatus.OPEN: "#3B82F6",
        RequestStatus.IN_PROGRESS: "#F59E0B",
        RequestStatus.PENDING: "#8B5CF6",
        RequestStatus.RESOLVED: "#10B981",
        RequestStatus.CLOSED: "#6B7280",
    }

    # Priority distribution
    priority_counts = {p: 0 for p in RequestPriority}
    priority_colors = {
        RequestPriority.LOW: "#10B981",
        RequestPriority.MEDIUM: "#3B82F6",
        RequestPriority.HIGH: "#F59E0B",
        RequestPriority.CRITICAL: "#EF4444",
    }

    # Trend data by day
    trend_data: dict[str, int] = {}
    for i in range(days):
        day = (start_date + timedelta(days=i)).strftime("%Y-%m-%d")
        trend_data[day] = 0

    for req in _store["requests"].values():
        if req["is_deleted"]:
            continue
        status_counts[req["status"]] += 1
        priority_counts[req["priority"]] += 1

        if req["created_at"] >= start_date:
            day = req["created_at"].strftime("%Y-%m-%d")
            if day in trend_data:
                trend_data[day] += 1

    return DashboardCharts(
        status_distribution=[
            ChartDataPoint(label=s.value, value=count, color=status_colors[s])
            for s, count in status_counts.items()
        ],
        priority_distribution=[
            ChartDataPoint(label=p.value, value=count, color=priority_colors[p])
            for p, count in priority_counts.items()
        ],
        trend_data=[
            ChartDataPoint(label=day, value=count)
            for day, count in trend_data.items()
        ],
    )


def get_recent_requests(limit: int = 10) -> list[RequestListItem]:
    requests = []
    for req in _store["requests"].values():
        if req["is_deleted"]:
            continue
        req["sla_status"] = calculate_sla_status(req)
        requests.append(req)

    requests.sort(key=lambda r: r["created_at"], reverse=True)
    recent = requests[:limit]

    return [
        RequestListItem(
            id=r["id"],
            request_number=r["request_number"],
            subject=r["subject"],
            status=r["status"],
            priority=r["priority"],
            requester=get_user_summary(r["requester_id"]),
            assigned_to=get_user_summary(r["assigned_to_id"])
            if r["assigned_to_id"]
            else None,
            category=get_category(r["category_id"]),
            sla_status=r["sla_status"],
            created_at=r["created_at"],
            updated_at=r["updated_at"],
        )
        for r in recent
    ]


# Report functions
def get_report_summary(
    start_date: datetime, end_date: datetime
) -> ReportSummary:
    total = 0
    resolved = 0
    resolution_times = []
    first_response_times = []
    sla_compliant = 0

    for req in _store["requests"].values():
        if req["is_deleted"]:
            continue
        if req["created_at"] < start_date or req["created_at"] > end_date:
            continue

        total += 1

        if req["resolved_at"]:
            resolved += 1
            resolution_time = (req["resolved_at"] - req["created_at"]).total_seconds() / 3600
            resolution_times.append(resolution_time)
            if not req["sla_breach"]:
                sla_compliant += 1

        if req["first_response_at"]:
            first_response_time = (req["first_response_at"] - req["created_at"]).total_seconds() / 3600
            first_response_times.append(first_response_time)

    avg_resolution = sum(resolution_times) / len(resolution_times) if resolution_times else 0
    avg_first_response = sum(first_response_times) / len(first_response_times) if first_response_times else 0
    sla_rate = (sla_compliant / resolved * 100) if resolved > 0 else 100

    return ReportSummary(
        total_requests=total,
        resolved_requests=resolved,
        avg_resolution_time_hours=round(avg_resolution, 1),
        avg_first_response_time_hours=round(avg_first_response, 1),
        sla_compliance_rate=round(sla_rate, 1),
    )


def get_agent_performance(
    start_date: datetime, end_date: datetime
) -> list[AgentPerformance]:
    agents = [u for u in _store["users"].values() if u["role"] in [UserRole.AGENT, UserRole.ADMIN]]

    performances = []
    for agent in agents:
        agent_id = agent["id"]
        handled = 0
        resolved = 0
        resolution_times = []
        first_response_times = []
        sla_compliant = 0
        current_open = 0

        for req in _store["requests"].values():
            if req["is_deleted"]:
                continue
            if req["assigned_to_id"] != agent_id:
                continue

            if req["created_at"] >= start_date and req["created_at"] <= end_date:
                handled += 1

                if req["resolved_at"]:
                    resolved += 1
                    resolution_time = (req["resolved_at"] - req["created_at"]).total_seconds() / 3600
                    resolution_times.append(resolution_time)
                    if not req["sla_breach"]:
                        sla_compliant += 1

                if req["first_response_at"]:
                    first_response_time = (req["first_response_at"] - req["created_at"]).total_seconds() / 3600
                    first_response_times.append(first_response_time)

            if req["status"] not in [RequestStatus.RESOLVED, RequestStatus.CLOSED]:
                current_open += 1

        avg_resolution = sum(resolution_times) / len(resolution_times) if resolution_times else 0
        avg_first_response = sum(first_response_times) / len(first_response_times) if first_response_times else 0
        sla_rate = (sla_compliant / resolved * 100) if resolved > 0 else 100

        performances.append(
            AgentPerformance(
                agent=UserSummary(
                    id=agent["id"],
                    email=agent["email"],
                    first_name=agent["first_name"],
                    last_name=agent["last_name"],
                    role=agent["role"],
                    avatar_url=agent.get("avatar_url"),
                ),
                requests_handled=handled,
                resolved=resolved,
                avg_resolution_time_hours=round(avg_resolution, 1),
                avg_first_response_time_hours=round(avg_first_response, 1),
                sla_compliance_rate=round(sla_rate, 1),
                current_open=current_open,
            )
        )

    return performances


# Settings functions
def get_general_settings() -> GeneralSettings:
    settings = _store["settings"].get("general")
    if not settings:
        settings = GeneralSettings().model_dump()
        _store["settings"]["general"] = settings
    return GeneralSettings(**settings)


def update_general_settings(data: GeneralSettings) -> GeneralSettings:
    _store["settings"]["general"] = data.model_dump()
    return data


def get_notification_preferences(user_id: str) -> NotificationPreferences:
    prefs = _store["notification_preferences"].get(user_id)
    if not prefs:
        prefs = NotificationPreferences().model_dump()
        _store["notification_preferences"][user_id] = prefs
    return NotificationPreferences(**prefs)


def update_notification_preferences(
    user_id: str, data: NotificationPreferences
) -> NotificationPreferences:
    _store["notification_preferences"][user_id] = data.model_dump()
    return data


# Seed data
def _seed():
    """Populate store with initial data."""
    if _store["users"]:
        return  # Already seeded

    now = _now()

    # Create users
    admin = {
        "id": _generate_id(),
        "email": "admin@company.com",
        "first_name": "Admin",
        "last_name": "User",
        "role": UserRole.ADMIN,
        "department": "IT",
        "phone": "555-0100",
        "avatar_url": None,
        "password_hash": "admin123",
        "is_active": True,
        "last_login": now - timedelta(hours=2),
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=90),
    }
    _store["users"][admin["id"]] = admin

    agents = []
    for i, name in enumerate([("Sarah", "Johnson"), ("Mike", "Chen"), ("Emily", "Davis")]):
        agent = {
            "id": _generate_id(),
            "email": f"{name[0].lower()}@company.com",
            "first_name": name[0],
            "last_name": name[1],
            "role": UserRole.AGENT,
            "department": "Support",
            "phone": f"555-020{i}",
            "avatar_url": None,
            "password_hash": "agent123",
            "is_active": True,
            "last_login": now - timedelta(hours=i + 1),
            "created_at": now - timedelta(days=60),
            "updated_at": now - timedelta(days=60),
        }
        _store["users"][agent["id"]] = agent
        agents.append(agent)

    employees = []
    for i, name in enumerate([("John", "Smith"), ("Jane", "Doe"), ("Bob", "Wilson"), ("Alice", "Brown")]):
        emp = {
            "id": _generate_id(),
            "email": f"{name[0].lower()}.{name[1].lower()}@company.com",
            "first_name": name[0],
            "last_name": name[1],
            "role": UserRole.EMPLOYEE,
            "department": ["Engineering", "Marketing", "Sales", "Finance"][i],
            "phone": f"555-030{i}",
            "avatar_url": None,
            "password_hash": "emp123",
            "is_active": True,
            "last_login": now - timedelta(days=i),
            "created_at": now - timedelta(days=30),
            "updated_at": now - timedelta(days=30),
        }
        _store["users"][emp["id"]] = emp
        employees.append(emp)

    # Create categories
    categories_data = [
        ("Hardware", "Hardware-related issues", "monitor", "#3B82F6"),
        ("Software", "Software and application issues", "code", "#8B5CF6"),
        ("Network", "Network and connectivity issues", "wifi", "#10B981"),
        ("Access", "Access and permissions requests", "key", "#F59E0B"),
        ("General", "General inquiries and requests", "help-circle", "#6B7280"),
    ]

    cats = []
    for i, (name, desc, icon, color) in enumerate(categories_data):
        cat = {
            "id": _generate_id(),
            "name": name,
            "description": desc,
            "icon": icon,
            "color": color,
            "sort_order": i,
            "is_active": True,
            "created_at": now - timedelta(days=90),
            "updated_at": now - timedelta(days=90),
        }
        _store["categories"][cat["id"]] = cat
        cats.append(cat)

    # Create SLA rules
    sla_rules_data = [
        ("Critical Priority SLA", [RequestPriority.CRITICAL], 1, 4),
        ("High Priority SLA", [RequestPriority.HIGH], 2, 8),
        ("Medium Priority SLA", [RequestPriority.MEDIUM], 4, 24),
        ("Low Priority SLA", [RequestPriority.LOW], 8, 72),
    ]

    for name, priorities, first_response, resolution in sla_rules_data:
        rule = {
            "id": _generate_id(),
            "name": name,
            "description": f"SLA rule for {name}",
            "priorities": priorities,
            "category_ids": [],
            "first_response_hours": first_response,
            "resolution_hours": resolution,
            "business_hours_only": True,
            "is_active": True,
            "created_at": now - timedelta(days=90),
            "updated_at": now - timedelta(days=90),
        }
        _store["sla_rules"][rule["id"]] = rule

    # Create sample requests
    requests_data = [
        ("Laptop screen flickering", "My laptop screen has been flickering intermittently for the past week. It's affecting my productivity.", cats[0]["id"], RequestPriority.HIGH, RequestStatus.IN_PROGRESS, agents[0]["id"]),
        ("Cannot access email", "Getting authentication errors when trying to access Outlook. Tried restarting but issue persists.", cats[1]["id"], RequestPriority.CRITICAL, RequestStatus.OPEN, None),
        ("VPN connection dropping", "VPN disconnects every 15-20 minutes. Need this resolved for remote work.", cats[2]["id"], RequestPriority.HIGH, RequestStatus.PENDING, agents[1]["id"]),
        ("Request access to Salesforce", "I need access to Salesforce for my new role in the sales team.", cats[3]["id"], RequestPriority.MEDIUM, RequestStatus.IN_PROGRESS, agents[2]["id"]),
        ("Printer not working", "The printer on the 3rd floor is showing offline status. Multiple team members affected.", cats[0]["id"], RequestPriority.LOW, RequestStatus.RESOLVED, agents[0]["id"]),
        ("Software license renewal", "Adobe Creative Cloud license expiring next week. Need renewal for design team.", cats[1]["id"], RequestPriority.MEDIUM, RequestStatus.OPEN, None),
        ("New employee onboarding", "Setting up accounts for new hire starting Monday. Need email, AD, and VPN access.", cats[3]["id"], RequestPriority.HIGH, RequestStatus.IN_PROGRESS, agents[1]["id"]),
        ("Slow internet connection", "Internet speed has been very slow in the marketing department area.", cats[2]["id"], RequestPriority.MEDIUM, RequestStatus.PENDING, agents[2]["id"]),
        ("Mouse not working", "Wireless mouse stopped responding. Tried new batteries.", cats[0]["id"], RequestPriority.LOW, RequestStatus.CLOSED, agents[0]["id"]),
        ("Install project management tool", "Need Jira installed on my workstation for the new project.", cats[1]["id"], RequestPriority.LOW, RequestStatus.OPEN, None),
    ]

    for i, (subject, desc, cat_id, priority, status, assigned_to) in enumerate(requests_data):
        _store["request_counter"] += 1
        req_id = _generate_id()
        created_at = now - timedelta(days=10 - i, hours=i * 2)

        sla_rule = find_applicable_sla_rule(priority, cat_id)

        request = {
            "id": req_id,
            "request_number": f"REQ-{now.year}-{_store['request_counter']:05d}",
            "subject": subject,
            "description": desc,
            "category_id": cat_id,
            "subcategory_id": None,
            "priority": priority,
            "status": status,
            "requester_id": employees[i % len(employees)]["id"],
            "assigned_to_id": assigned_to,
            "created_by_id": employees[i % len(employees)]["id"],
            "due_date": created_at + timedelta(days=3),
            "first_response_at": created_at + timedelta(hours=2) if assigned_to else None,
            "resolved_at": created_at + timedelta(days=1) if status in [RequestStatus.RESOLVED, RequestStatus.CLOSED] else None,
            "closed_at": created_at + timedelta(days=2) if status == RequestStatus.CLOSED else None,
            "sla_rule_id": sla_rule.id if sla_rule else None,
            "sla_breach": False,
            "sla_status": SLAStatus.ON_TRACK,
            "is_deleted": False,
            "created_at": created_at,
            "updated_at": created_at + timedelta(hours=4),
        }
        _store["requests"][req_id] = request

        # Add activity for creation
        act_id = _generate_id()
        _store["activities"][act_id] = {
            "id": act_id,
            "request_id": req_id,
            "activity_type": ActivityType.CREATED,
            "description": "Request created",
            "old_value": None,
            "new_value": None,
            "performed_by_id": request["requester_id"],
            "created_at": created_at,
        }

        # Add sample comments
        if i < 5:
            comment_id = _generate_id()
            comment_author = assigned_to or agents[i % len(agents)]["id"]
            _store["comments"][comment_id] = {
                "id": comment_id,
                "request_id": req_id,
                "author_id": comment_author,
                "content": "Thank you for reporting this issue. I'm looking into it now.",
                "is_internal": False,
                "parent_id": None,
                "is_edited": False,
                "is_deleted": False,
                "created_at": created_at + timedelta(hours=1),
                "updated_at": created_at + timedelta(hours=1),
            }


# Run seed on module load
_seed()
