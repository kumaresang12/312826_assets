"""In-memory data store and CRUD operations for Service Request Tracker."""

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
    CategoryDistribution,
    Comment,
    CommentType,
    GeneralSettings,
    KPISummary,
    Notification,
    NotificationPreferences,
    ReportData,
    RequestPriority,
    RequestStatus,
    ResolutionTimeTrend,
    ServiceRequest,
    ServiceRequestCreate,
    ServiceRequestDetail,
    ServiceRequestUpdate,
    SLARule,
    SLAStatus,
    StatusDistribution,
    SubCategory,
    User,
    UserRole,
    VolumeByWeek,
)

# In-memory store
_store: dict = {
    "users": {},
    "requests": {},
    "categories": {},
    "sub_categories": {},
    "sla_rules": {},
    "comments": {},
    "activity_logs": {},
    "notifications": {},
    "settings": {},
    "notification_preferences": {},
    "ticket_counter": 0,
}


def _gen_id() -> str:
    return str(uuid.uuid4())


def _gen_ticket_id() -> str:
    _store["ticket_counter"] += 1
    today = datetime.now().strftime("%Y%m%d")
    return f"SR-{today}-{_store['ticket_counter']:04d}"


def _now() -> datetime:
    return datetime.now()


# ==================== User Operations ====================


def get_user(user_id: str) -> Optional[User]:
    return _store["users"].get(user_id)


def get_user_by_email(email: str) -> Optional[User]:
    for user in _store["users"].values():
        if user.email == email:
            return user
    return None


def get_users(role: Optional[UserRole] = None, is_active: Optional[bool] = None) -> list[User]:
    users = list(_store["users"].values())
    if role:
        users = [u for u in users if u.role == role]
    if is_active is not None:
        users = [u for u in users if u.is_active == is_active]
    return users


def create_user(email: str, name: str, role: UserRole, department: Optional[str] = None) -> User:
    user = User(
        id=_gen_id(),
        email=email,
        name=name,
        role=role,
        department=department,
        is_active=True,
        created_at=_now(),
    )
    _store["users"][user.id] = user
    return user


def update_user(user_id: str, role: Optional[UserRole] = None, is_active: Optional[bool] = None) -> Optional[User]:
    user = _store["users"].get(user_id)
    if not user:
        return None
    if role:
        user = User(**{**user.model_dump(), "role": role})
    if is_active is not None:
        user = User(**{**user.model_dump(), "is_active": is_active})
    _store["users"][user_id] = user
    return user


def get_agents() -> list[User]:
    return [u for u in _store["users"].values() if u.role in [UserRole.AGENT, UserRole.ADMIN] and u.is_active]


# ==================== Category Operations ====================


def get_categories(include_inactive: bool = False) -> list[Category]:
    categories = list(_store["categories"].values())
    if not include_inactive:
        categories = [c for c in categories if c.is_active]
    for cat in categories:
        cat.sub_categories = [
            s for s in _store["sub_categories"].values() 
            if s.category_id == cat.id and (include_inactive or s.is_active)
        ]
    return categories


def get_category(category_id: str) -> Optional[Category]:
    cat = _store["categories"].get(category_id)
    if cat:
        cat.sub_categories = [s for s in _store["sub_categories"].values() if s.category_id == cat.id]
    return cat


def create_category(name: str, description: Optional[str] = None, icon: Optional[str] = None) -> Category:
    category = Category(
        id=_gen_id(),
        name=name,
        description=description,
        icon=icon,
        is_active=True,
        sub_categories=[],
    )
    _store["categories"][category.id] = category
    return category


def create_sub_category(category_id: str, name: str, description: Optional[str] = None) -> Optional[SubCategory]:
    if category_id not in _store["categories"]:
        return None
    sub = SubCategory(
        id=_gen_id(),
        category_id=category_id,
        name=name,
        description=description,
        is_active=True,
    )
    _store["sub_categories"][sub.id] = sub
    return sub


def get_sub_category(sub_id: str) -> Optional[SubCategory]:
    return _store["sub_categories"].get(sub_id)


def update_category(category_id: str, name: Optional[str] = None, is_active: Optional[bool] = None) -> Optional[Category]:
    cat = _store["categories"].get(category_id)
    if not cat:
        return None
    data = cat.model_dump()
    if name:
        data["name"] = name
    if is_active is not None:
        data["is_active"] = is_active
    updated = Category(**data)
    _store["categories"][category_id] = updated
    return updated


# ==================== SLA Rule Operations ====================


def get_sla_rules() -> list[SLARule]:
    return list(_store["sla_rules"].values())


def get_sla_rule(rule_id: str) -> Optional[SLARule]:
    return _store["sla_rules"].get(rule_id)


def create_sla_rule(
    name: str,
    priority: RequestPriority,
    response_time_hours: int,
    resolution_time_hours: int,
    category_id: Optional[str] = None,
    business_hours_only: bool = True,
) -> SLARule:
    rule = SLARule(
        id=_gen_id(),
        name=name,
        priority=priority,
        category_id=category_id,
        response_time_hours=response_time_hours,
        resolution_time_hours=resolution_time_hours,
        business_hours_only=business_hours_only,
        is_active=True,
    )
    _store["sla_rules"][rule.id] = rule
    return rule


def get_applicable_sla(priority: RequestPriority, category_id: Optional[str] = None) -> Optional[SLARule]:
    # Try to find category-specific rule first
    for rule in _store["sla_rules"].values():
        if rule.priority == priority and rule.category_id == category_id and rule.is_active:
            return rule
    # Fall back to generic priority rule
    for rule in _store["sla_rules"].values():
        if rule.priority == priority and rule.category_id is None and rule.is_active:
            return rule
    return None


# ==================== Service Request Operations ====================


def get_requests(
    requester_id: Optional[str] = None,
    assignee_id: Optional[str] = None,
    status: Optional[list[RequestStatus]] = None,
    priority: Optional[list[RequestPriority]] = None,
    category_id: Optional[str] = None,
    search: Optional[str] = None,
    date_from: Optional[datetime] = None,
    date_to: Optional[datetime] = None,
    page: int = 1,
    page_size: int = 25,
    sort_by: str = "created_at",
    sort_order: str = "desc",
) -> tuple[list[ServiceRequest], int]:
    requests = list(_store["requests"].values())
    
    # Apply filters
    if requester_id:
        requests = [r for r in requests if r.requester_id == requester_id]
    if assignee_id:
        if assignee_id == "unassigned":
            requests = [r for r in requests if r.assignee_id is None]
        else:
            requests = [r for r in requests if r.assignee_id == assignee_id]
    if status:
        requests = [r for r in requests if r.status in status]
    if priority:
        requests = [r for r in requests if r.priority in priority]
    if category_id:
        requests = [r for r in requests if r.category_id == category_id]
    if search:
        search_lower = search.lower()
        requests = [
            r for r in requests 
            if search_lower in r.title.lower() 
            or search_lower in r.description.lower()
            or search_lower in r.ticket_id.lower()
            or search_lower in r.requester_name.lower()
        ]
    if date_from:
        requests = [r for r in requests if r.created_at >= date_from]
    if date_to:
        requests = [r for r in requests if r.created_at <= date_to]
    
    # Sort
    reverse = sort_order == "desc"
    if sort_by == "created_at":
        requests.sort(key=lambda r: r.created_at, reverse=reverse)
    elif sort_by == "updated_at":
        requests.sort(key=lambda r: r.updated_at, reverse=reverse)
    elif sort_by == "priority":
        priority_order = {RequestPriority.CRITICAL: 0, RequestPriority.HIGH: 1, RequestPriority.MEDIUM: 2, RequestPriority.LOW: 3}
        requests.sort(key=lambda r: priority_order.get(r.priority, 99), reverse=reverse)
    elif sort_by == "status":
        requests.sort(key=lambda r: r.status.value, reverse=reverse)
    
    total = len(requests)
    
    # Paginate
    start = (page - 1) * page_size
    end = start + page_size
    requests = requests[start:end]
    
    return requests, total


def get_request(request_id: str) -> Optional[ServiceRequest]:
    return _store["requests"].get(request_id)


def get_request_detail(request_id: str) -> Optional[ServiceRequestDetail]:
    req = _store["requests"].get(request_id)
    if not req:
        return None
    
    comments = [c for c in _store["comments"].values() if c.request_id == request_id]
    comments.sort(key=lambda c: c.created_at)
    
    activity = [a for a in _store["activity_logs"].values() if a.request_id == request_id]
    activity.sort(key=lambda a: a.timestamp, reverse=True)
    
    return ServiceRequestDetail(
        **req.model_dump(),
        comments=comments,
        activity_log=activity,
    )


def create_request(data: ServiceRequestCreate, requester: User) -> ServiceRequest:
    category = _store["categories"].get(data.category_id)
    sub_category = _store["sub_categories"].get(data.sub_category_id)
    
    assignee = None
    assignee_name = None
    if data.assignee_id:
        assignee = _store["users"].get(data.assignee_id)
        if assignee:
            assignee_name = assignee.name
    
    # Calculate SLA deadlines
    sla = get_applicable_sla(data.priority, data.category_id)
    now = _now()
    sla_response_deadline = None
    sla_resolution_deadline = None
    if sla:
        sla_response_deadline = now + timedelta(hours=sla.response_time_hours)
        sla_resolution_deadline = now + timedelta(hours=sla.resolution_time_hours)
    
    request = ServiceRequest(
        id=_gen_id(),
        ticket_id=_gen_ticket_id(),
        title=data.title,
        description=data.description,
        category_id=data.category_id,
        sub_category_id=data.sub_category_id,
        category_name=category.name if category else "Unknown",
        sub_category_name=sub_category.name if sub_category else "Unknown",
        priority=data.priority,
        status=RequestStatus.OPEN,
        requester_id=requester.id,
        requester_name=requester.name,
        requester_email=requester.email,
        requester_department=requester.department,
        assignee_id=data.assignee_id,
        assignee_name=assignee_name,
        due_date=data.due_date,
        created_at=now,
        updated_at=now,
        sla_response_deadline=sla_response_deadline,
        sla_resolution_deadline=sla_resolution_deadline,
    )
    _store["requests"][request.id] = request
    
    # Log creation
    _create_activity_log(request.id, requester.id, requester.name, ActivityType.CREATED, "Request created")
    
    return request


def update_request(request_id: str, data: ServiceRequestUpdate, updated_by: User) -> Optional[ServiceRequest]:
    req = _store["requests"].get(request_id)
    if not req:
        return None
    
    updates = data.model_dump(exclude_unset=True)
    req_data = req.model_dump()
    
    for key, value in updates.items():
        if value is not None:
            old_value = req_data.get(key)
            req_data[key] = value
            
            # Log changes
            if key == "status" and old_value != value:
                _create_activity_log(
                    request_id, updated_by.id, updated_by.name,
                    ActivityType.STATUS_CHANGED, f"Status changed",
                    str(old_value), str(value)
                )
                if value in [RequestStatus.RESOLVED, RequestStatus.CLOSED]:
                    req_data["resolved_at"] = _now()
                if value == RequestStatus.CLOSED:
                    req_data["closed_at"] = _now()
            elif key == "priority" and old_value != value:
                _create_activity_log(
                    request_id, updated_by.id, updated_by.name,
                    ActivityType.PRIORITY_CHANGED, "Priority changed",
                    str(old_value), str(value)
                )
            elif key == "assignee_id" and old_value != value:
                new_assignee = _store["users"].get(value) if value else None
                req_data["assignee_name"] = new_assignee.name if new_assignee else None
                _create_activity_log(
                    request_id, updated_by.id, updated_by.name,
                    ActivityType.ASSIGNEE_CHANGED, "Assignee changed",
                    old_value, value
                )
    
    req_data["updated_at"] = _now()
    
    # Update SLA status
    if req_data.get("sla_resolution_deadline"):
        deadline = req_data["sla_resolution_deadline"]
        now = _now()
        if now > deadline:
            req_data["sla_status"] = SLAStatus.BREACHED
        elif (deadline - now).total_seconds() < (deadline - req.created_at).total_seconds() * 0.25:
            req_data["sla_status"] = SLAStatus.AT_RISK
        else:
            req_data["sla_status"] = SLAStatus.ON_TRACK
    
    updated = ServiceRequest(**req_data)
    _store["requests"][request_id] = updated
    return updated


def bulk_update_status(request_ids: list[str], new_status: RequestStatus, updated_by: User) -> BulkActionResult:
    success = 0
    failed = []
    for rid in request_ids:
        result = update_request(rid, ServiceRequestUpdate(status=new_status), updated_by)
        if result:
            success += 1
        else:
            failed.append(rid)
    return BulkActionResult(success_count=success, failure_count=len(failed), failed_ids=failed)


def bulk_assign(request_ids: list[str], assignee_id: str, updated_by: User) -> BulkActionResult:
    success = 0
    failed = []
    for rid in request_ids:
        result = update_request(rid, ServiceRequestUpdate(assignee_id=assignee_id), updated_by)
        if result:
            success += 1
        else:
            failed.append(rid)
    return BulkActionResult(success_count=success, failure_count=len(failed), failed_ids=failed)


def bulk_update_priority(request_ids: list[str], new_priority: RequestPriority, updated_by: User) -> BulkActionResult:
    success = 0
    failed = []
    for rid in request_ids:
        result = update_request(rid, ServiceRequestUpdate(priority=new_priority), updated_by)
        if result:
            success += 1
        else:
            failed.append(rid)
    return BulkActionResult(success_count=success, failure_count=len(failed), failed_ids=failed)


# ==================== Comment Operations ====================


def get_comments(request_id: str, include_internal: bool = False) -> list[Comment]:
    comments = [c for c in _store["comments"].values() if c.request_id == request_id]
    if not include_internal:
        comments = [c for c in comments if c.comment_type == CommentType.PUBLIC]
    comments.sort(key=lambda c: c.created_at)
    return comments


def create_comment(request_id: str, content: str, author: User, comment_type: CommentType = CommentType.PUBLIC) -> Optional[Comment]:
    if request_id not in _store["requests"]:
        return None
    
    comment = Comment(
        id=_gen_id(),
        request_id=request_id,
        content=content,
        comment_type=comment_type,
        author_id=author.id,
        author_name=author.name,
        author_avatar=author.avatar_url,
        created_at=_now(),
    )
    _store["comments"][comment.id] = comment
    
    # Update first response time if this is first agent comment
    req = _store["requests"][request_id]
    if req.first_response_at is None and author.role in [UserRole.AGENT, UserRole.ADMIN]:
        req_data = req.model_dump()
        req_data["first_response_at"] = _now()
        req_data["updated_at"] = _now()
        _store["requests"][request_id] = ServiceRequest(**req_data)
    
    # Log activity
    activity_type = ActivityType.COMMENT_ADDED if comment_type == CommentType.PUBLIC else ActivityType.INTERNAL_NOTE_ADDED
    _create_activity_log(request_id, author.id, author.name, activity_type, "Comment added")
    
    return comment


# ==================== Activity Log Operations ====================


def _create_activity_log(
    request_id: str, 
    user_id: str, 
    user_name: str, 
    action: ActivityType, 
    details: Optional[str] = None,
    old_value: Optional[str] = None,
    new_value: Optional[str] = None,
) -> ActivityLog:
    log = ActivityLog(
        id=_gen_id(),
        request_id=request_id,
        user_id=user_id,
        user_name=user_name,
        action=action,
        details=details,
        old_value=old_value,
        new_value=new_value,
        timestamp=_now(),
    )
    _store["activity_logs"][log.id] = log
    return log


# ==================== Notification Operations ====================


def get_notifications(user_id: str, unread_only: bool = False) -> list[Notification]:
    notifs = [n for n in _store["notifications"].values() if n.user_id == user_id]
    if unread_only:
        notifs = [n for n in notifs if not n.is_read]
    notifs.sort(key=lambda n: n.created_at, reverse=True)
    return notifs[:20]


def create_notification(user_id: str, title: str, message: str, link: Optional[str] = None) -> Notification:
    notif = Notification(
        id=_gen_id(),
        user_id=user_id,
        title=title,
        message=message,
        link=link,
        is_read=False,
        created_at=_now(),
    )
    _store["notifications"][notif.id] = notif
    return notif


def mark_notification_read(notification_id: str) -> Optional[Notification]:
    notif = _store["notifications"].get(notification_id)
    if notif:
        data = notif.model_dump()
        data["is_read"] = True
        updated = Notification(**data)
        _store["notifications"][notification_id] = updated
        return updated
    return None


def mark_all_notifications_read(user_id: str) -> int:
    count = 0
    for nid, notif in _store["notifications"].items():
        if notif.user_id == user_id and not notif.is_read:
            data = notif.model_dump()
            data["is_read"] = True
            _store["notifications"][nid] = Notification(**data)
            count += 1
    return count


# ==================== Settings Operations ====================


def get_general_settings() -> GeneralSettings:
    if "general" not in _store["settings"]:
        _store["settings"]["general"] = GeneralSettings(organization_name="Acme Corporation")
    return _store["settings"]["general"]


def update_general_settings(settings: GeneralSettings) -> GeneralSettings:
    _store["settings"]["general"] = settings
    return settings


def get_notification_preferences(user_id: str) -> NotificationPreferences:
    if user_id not in _store["notification_preferences"]:
        _store["notification_preferences"][user_id] = NotificationPreferences()
    return _store["notification_preferences"][user_id]


def update_notification_preferences(user_id: str, prefs: NotificationPreferences) -> NotificationPreferences:
    _store["notification_preferences"][user_id] = prefs
    return prefs


# ==================== Report Operations ====================


def get_report_data(
    date_from: datetime,
    date_to: datetime,
    agent_id: Optional[str] = None,
) -> ReportData:
    # Get all requests in date range
    all_requests = list(_store["requests"].values())
    requests = [r for r in all_requests if date_from <= r.created_at <= date_to]
    
    # Previous period for comparison
    period_length = (date_to - date_from).days
    prev_from = date_from - timedelta(days=period_length)
    prev_to = date_from
    prev_requests = [r for r in all_requests if prev_from <= r.created_at < prev_to]
    
    # KPI Summary
    total = len(requests)
    prev_total = len(prev_requests)
    total_change = ((total - prev_total) / prev_total * 100) if prev_total > 0 else 0
    
    open_statuses = [RequestStatus.OPEN, RequestStatus.IN_PROGRESS, RequestStatus.PENDING]
    open_count = len([r for r in requests if r.status in open_statuses])
    prev_open = len([r for r in prev_requests if r.status in open_statuses])
    open_change = ((open_count - prev_open) / prev_open * 100) if prev_open > 0 else 0
    
    resolved_statuses = [RequestStatus.RESOLVED, RequestStatus.CLOSED]
    resolved_count = len([r for r in requests if r.status in resolved_statuses])
    prev_resolved = len([r for r in prev_requests if r.status in resolved_statuses])
    resolved_change = ((resolved_count - prev_resolved) / prev_resolved * 100) if prev_resolved > 0 else 0
    
    # Avg resolution time
    resolved_with_time = [r for r in requests if r.resolved_at and r.status in resolved_statuses]
    if resolved_with_time:
        avg_resolution = sum((r.resolved_at - r.created_at).total_seconds() / 3600 for r in resolved_with_time) / len(resolved_with_time)
    else:
        avg_resolution = 0
    
    prev_resolved_with_time = [r for r in prev_requests if r.resolved_at and r.status in resolved_statuses]
    if prev_resolved_with_time:
        prev_avg_resolution = sum((r.resolved_at - r.created_at).total_seconds() / 3600 for r in prev_resolved_with_time) / len(prev_resolved_with_time)
    else:
        prev_avg_resolution = 0
    avg_resolution_change = ((avg_resolution - prev_avg_resolution) / prev_avg_resolution * 100) if prev_avg_resolution > 0 else 0
    
    # SLA compliance
    sla_met = len([r for r in resolved_with_time if r.sla_status != SLAStatus.BREACHED])
    sla_rate = (sla_met / len(resolved_with_time) * 100) if resolved_with_time else 100
    
    prev_sla_met = len([r for r in prev_resolved_with_time if r.sla_status != SLAStatus.BREACHED])
    prev_sla_rate = (prev_sla_met / len(prev_resolved_with_time) * 100) if prev_resolved_with_time else 100
    sla_change = sla_rate - prev_sla_rate
    
    # First response time
    with_response = [r for r in requests if r.first_response_at]
    if with_response:
        avg_first_response = sum((r.first_response_at - r.created_at).total_seconds() / 3600 for r in with_response) / len(with_response)
    else:
        avg_first_response = 0
    
    kpi_summary = KPISummary(
        total_requests=total,
        total_requests_change=round(total_change, 1),
        open_requests=open_count,
        open_requests_change=round(open_change, 1),
        resolved_requests=resolved_count,
        resolved_requests_change=round(resolved_change, 1),
        avg_resolution_time_hours=round(avg_resolution, 1),
        avg_resolution_time_change=round(avg_resolution_change, 1),
        sla_compliance_rate=round(sla_rate, 1),
        sla_compliance_change=round(sla_change, 1),
        first_response_time_hours=round(avg_first_response, 1),
        first_response_time_change=0,
    )
    
    # Status distribution
    status_dist = []
    for status in RequestStatus:
        count = len([r for r in requests if r.status == status])
        pct = (count / total * 100) if total > 0 else 0
        status_dist.append(StatusDistribution(status=status, count=count, percentage=round(pct, 1)))
    
    # Volume by week
    volume_by_week = []
    current = date_from
    while current <= date_to:
        week_end = current + timedelta(days=6)
        week_requests = [r for r in requests if current <= r.created_at <= week_end]
        week_resolved = [r for r in requests if r.resolved_at and current <= r.resolved_at <= week_end]
        volume_by_week.append(VolumeByWeek(
            week_start=current,
            week_label=current.strftime("%b %d"),
            created_count=len(week_requests),
            resolved_count=len(week_resolved),
        ))
        current = week_end + timedelta(days=1)
    
    # Category distribution
    cat_dist = []
    for cat in _store["categories"].values():
        count = len([r for r in requests if r.category_id == cat.id])
        pct = (count / total * 100) if total > 0 else 0
        cat_dist.append(CategoryDistribution(category_name=cat.name, count=count, percentage=round(pct, 1)))
    cat_dist.sort(key=lambda c: c.count, reverse=True)
    
    # Resolution time trend (simplified - daily)
    resolution_trend = []
    current = date_from
    while current <= date_to:
        day_end = current + timedelta(days=1)
        day_resolved = [r for r in resolved_with_time if current <= r.resolved_at < day_end]
        if day_resolved:
            times = [(r.resolved_at - r.created_at).total_seconds() / 3600 for r in day_resolved]
            avg_time = sum(times) / len(times)
            times_sorted = sorted(times)
            p90_idx = int(len(times_sorted) * 0.9)
            p90_time = times_sorted[p90_idx] if p90_idx < len(times_sorted) else times_sorted[-1]
        else:
            avg_time = 0
            p90_time = 0
        resolution_trend.append(ResolutionTimeTrend(
            date=current,
            avg_resolution_time=round(avg_time, 1),
            p90_resolution_time=round(p90_time, 1),
            sla_target=24,  # Default 24 hour target
        ))
        current = day_end
    
    # Agent performance
    agent_perf = []
    agents = get_agents()
    for agent in agents:
        if agent_id and agent.id != agent_id:
            continue
        assigned = len([r for r in requests if r.assignee_id == agent.id])
        resolved = len([r for r in resolved_with_time if r.assignee_id == agent.id])
        agent_resolved = [r for r in resolved_with_time if r.assignee_id == agent.id]
        if agent_resolved:
            agent_avg_time = sum((r.resolved_at - r.created_at).total_seconds() / 3600 for r in agent_resolved) / len(agent_resolved)
            agent_sla_met = len([r for r in agent_resolved if r.sla_status != SLAStatus.BREACHED])
            agent_sla_rate = (agent_sla_met / len(agent_resolved) * 100)
        else:
            agent_avg_time = 0
            agent_sla_rate = 100
        agent_perf.append(AgentPerformance(
            agent_id=agent.id,
            agent_name=agent.name,
            requests_assigned=assigned,
            requests_resolved=resolved,
            avg_resolution_time_hours=round(agent_avg_time, 1),
            sla_compliance_rate=round(agent_sla_rate, 1),
        ))
    agent_perf.sort(key=lambda a: a.requests_resolved, reverse=True)
    
    return ReportData(
        kpi_summary=kpi_summary,
        status_distribution=status_dist,
        volume_by_week=volume_by_week,
        category_distribution=cat_dist,
        resolution_time_trend=resolution_trend,
        agent_performance=agent_perf,
    )


# ==================== Seed Data ====================


def _seed() -> None:
    """Populate store with initial data. Idempotent."""
    if _store["users"]:
        return
    
    # Create users
    admin = create_user("admin@acme.com", "Alice Admin", UserRole.ADMIN, "IT Management")
    agent1 = create_user("john.agent@acme.com", "John Smith", UserRole.AGENT, "IT Support")
    agent2 = create_user("jane.agent@acme.com", "Jane Doe", UserRole.AGENT, "IT Support")
    agent3 = create_user("bob.agent@acme.com", "Bob Wilson", UserRole.AGENT, "IT Support")
    emp1 = create_user("mike.employee@acme.com", "Mike Johnson", UserRole.EMPLOYEE, "Marketing")
    emp2 = create_user("sarah.employee@acme.com", "Sarah Connor", UserRole.EMPLOYEE, "Sales")
    emp3 = create_user("david.employee@acme.com", "David Lee", UserRole.EMPLOYEE, "Finance")
    
    # Create categories
    hw = create_category("Hardware", "Hardware related issues", "laptop")
    sw = create_category("Software", "Software related issues", "code")
    net = create_category("Network", "Network and connectivity issues", "wifi")
    access = create_category("Access", "Access and permissions", "key")
    other = create_category("Other", "Other requests", "help-circle")
    
    # Create subcategories
    create_sub_category(hw.id, "Laptop/Desktop Issue", "Issues with computers")
    create_sub_category(hw.id, "Monitor/Display", "Monitor problems")
    create_sub_category(hw.id, "Keyboard/Mouse", "Peripheral issues")
    hw_printer = create_sub_category(hw.id, "Printer", "Printer problems")
    hw_mobile = create_sub_category(hw.id, "Mobile Device", "Phone/tablet issues")
    
    sw_install = create_sub_category(sw.id, "Installation Request", "New software installation")
    sw_license = create_sub_category(sw.id, "License Request", "Software licensing")
    sw_error = create_sub_category(sw.id, "Application Error", "Application crashes/errors")
    create_sub_category(sw.id, "Update/Patch", "Software updates")
    
    net_conn = create_sub_category(net.id, "Connectivity Issue", "Network connection problems")
    net_vpn = create_sub_category(net.id, "VPN Access", "VPN related issues")
    create_sub_category(net.id, "WiFi Problem", "Wireless network issues")
    
    acc_new = create_sub_category(access.id, "New Account", "New account creation")
    acc_pwd = create_sub_category(access.id, "Password Reset", "Password assistance")
    acc_perm = create_sub_category(access.id, "Permission Change", "Access permission changes")
    
    other_gen = create_sub_category(other.id, "General Inquiry", "General questions")
    create_sub_category(other.id, "Training Request", "Training requests")
    
    # Create SLA rules
    create_sla_rule("Critical - 4hr", RequestPriority.CRITICAL, 1, 4)
    create_sla_rule("High - 1 day", RequestPriority.HIGH, 4, 24)
    create_sla_rule("Medium - 3 days", RequestPriority.MEDIUM, 8, 72)
    create_sla_rule("Low - 5 days", RequestPriority.LOW, 24, 120)
    
    # Create sample requests
    now = _now()
    
    # Request 1 - Open, High priority
    req1_data = ServiceRequestCreate(
        title="Laptop not booting - urgent help needed",
        description="My laptop stopped working this morning. When I press the power button, nothing happens. No lights, no fan noise. I tried different power outlets but still no response. I have an important presentation in 2 hours and need this fixed ASAP.",
        category_id=hw.id,
        sub_category_id=hw_printer.id,
        priority=RequestPriority.HIGH,
        assignee_id=agent1.id,
    )
    req1 = create_request(req1_data, emp1)
    
    # Request 2 - In Progress, Medium priority
    req2_data = ServiceRequestCreate(
        title="Need Adobe Creative Suite installed",
        description="I need Adobe Creative Suite (Photoshop, Illustrator, InDesign) installed on my workstation for the new marketing campaign. The license has been approved by my manager. Please install all three applications with the latest versions.",
        category_id=sw.id,
        sub_category_id=sw_install.id,
        priority=RequestPriority.MEDIUM,
        assignee_id=agent2.id,
    )
    req2 = create_request(req2_data, emp2)
    update_request(req2.id, ServiceRequestUpdate(status=RequestStatus.IN_PROGRESS), agent2)
    create_comment(req2.id, "I've started the installation process. Will update once complete.", agent2, CommentType.PUBLIC)
    
    # Request 3 - Pending, Critical
    req3_data = ServiceRequestCreate(
        title="VPN connection failing - cannot work remotely",
        description="Since yesterday, I cannot connect to the corporate VPN from home. The error message says 'Connection timed out'. I've tried restarting my router and computer but the issue persists. This is blocking all my work as I need access to internal systems.",
        category_id=net.id,
        sub_category_id=net_vpn.id,
        priority=RequestPriority.CRITICAL,
        assignee_id=agent1.id,
    )
    req3 = create_request(req3_data, emp3)
    update_request(req3.id, ServiceRequestUpdate(status=RequestStatus.PENDING, pending_reason="Waiting for Vendor"), agent1)
    create_comment(req3.id, "We've identified an issue with the VPN server. Our vendor is working on it.", agent1, CommentType.PUBLIC)
    create_comment(req3.id, "Vendor ticket #VPN-4521 opened. ETA 4 hours.", agent1, CommentType.INTERNAL)
    
    # Request 4 - Resolved
    req4_data = ServiceRequestCreate(
        title="Password reset for CRM application",
        description="I forgot my password for the Salesforce CRM application. I've tried the 'Forgot Password' feature but didn't receive any email. Could you please reset my password manually? My username is sconnor@acme.com.",
        category_id=access.id,
        sub_category_id=acc_pwd.id,
        priority=RequestPriority.LOW,
        assignee_id=agent3.id,
    )
    req4 = create_request(req4_data, emp2)
    update_request(req4.id, ServiceRequestUpdate(status=RequestStatus.IN_PROGRESS), agent3)
    create_comment(req4.id, "Password has been reset. Check your email for the temporary password.", agent3, CommentType.PUBLIC)
    create_comment(req4.id, "Thank you so much! I can log in now.", emp2, CommentType.PUBLIC)
    update_request(req4.id, ServiceRequestUpdate(status=RequestStatus.RESOLVED), agent3)
    
    # Request 5 - Closed
    req5_data = ServiceRequestCreate(
        title="New employee account setup for Marketing team",
        description="We have a new employee joining the Marketing team next Monday. Please create accounts for: Email, Slack, Jira, and shared drive access. Employee details: Name: Tom Baker, Start date: Next Monday, Manager: Mike Johnson.",
        category_id=access.id,
        sub_category_id=acc_new.id,
        priority=RequestPriority.MEDIUM,
        assignee_id=agent2.id,
    )
    req5 = create_request(req5_data, emp1)
    update_request(req5.id, ServiceRequestUpdate(status=RequestStatus.IN_PROGRESS), agent2)
    update_request(req5.id, ServiceRequestUpdate(status=RequestStatus.RESOLVED), agent2)
    update_request(req5.id, ServiceRequestUpdate(status=RequestStatus.CLOSED), admin)
    
    # More requests for realistic data
    req6_data = ServiceRequestCreate(
        title="Software license expired for Microsoft Office",
        description="My Microsoft Office license expired yesterday. I'm getting a popup every time I open Word or Excel asking me to activate. I need this resolved as I use Office daily for all my reports and documentation work.",
        category_id=sw.id,
        sub_category_id=sw_license.id,
        priority=RequestPriority.HIGH,
        assignee_id=agent1.id,
    )
    req6 = create_request(req6_data, emp3)
    
    req7_data = ServiceRequestCreate(
        title="Internet connection dropping frequently",
        description="My internet connection keeps dropping every 15-20 minutes. This started happening after the office network maintenance last weekend. I've tried switching Ethernet ports but the issue persists. Very disruptive to my work.",
        category_id=net.id,
        sub_category_id=net_conn.id,
        priority=RequestPriority.MEDIUM,
    )
    req7 = create_request(req7_data, emp1)
    
    req8_data = ServiceRequestCreate(
        title="Request for additional monitor",
        description="I would like to request an additional monitor for my workstation. Working on spreadsheets and reports is difficult with just one screen. I've checked with my manager and he has approved this request. Please advise on next steps.",
        category_id=hw.id,
        sub_category_id=hw_mobile.id,
        priority=RequestPriority.LOW,
        assignee_id=agent3.id,
    )
    req8 = create_request(req8_data, emp2)
    update_request(req8.id, ServiceRequestUpdate(status=RequestStatus.IN_PROGRESS), agent3)
    
    # Create some notifications
    create_notification(emp1.id, "Request Assigned", f"Your request {req1.ticket_id} has been assigned to John Smith", f"/requests/{req1.id}")
    create_notification(emp2.id, "Status Update", f"Request {req2.ticket_id} is now In Progress", f"/requests/{req2.id}")
    create_notification(emp3.id, "New Comment", f"John Smith commented on {req3.ticket_id}", f"/requests/{req3.id}")
    create_notification(agent1.id, "New Request Assigned", f"You have been assigned to {req1.ticket_id}", f"/requests/{req1.id}")
    create_notification(agent2.id, "New Request Assigned", f"You have been assigned to {req2.ticket_id}", f"/requests/{req2.id}")


# Run seed on module load
_seed()
