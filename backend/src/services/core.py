"""In-memory storage and CRUD operations for Service Request Tracker."""

import uuid
from datetime import datetime, timedelta
from typing import Optional

from src.schemas import (
    ActivityLog,
    AgentPerformance,
    Attachment,
    Category,
    CategoryDistribution,
    Comment,
    CommentType,
    KPIMetrics,
    NotificationPreference,
    NotificationPreferences,
    Request,
    RequestListItem,
    RequestPriority,
    RequestStatus,
    ReportSummary,
    SLARule,
    StatusDistribution,
    SubCategory,
    TrendDataPoint,
    User,
    UserRole,
    WeeklyVolume,
    GeneralSettings,
)

# In-memory storage
_store: dict = {
    "users": {},
    "requests": {},
    "categories": {},
    "comments": {},
    "activity_logs": {},
    "attachments": {},
    "sla_rules": {},
    "settings": {},
    "notification_preferences": {},
    "ticket_counter": 0,
}


def _generate_id() -> str:
    """Generate unique ID."""
    return str(uuid.uuid4())


def _generate_ticket_id() -> str:
    """Generate ticket ID in format REQ-YYYYMMDD-XXXX."""
    _store["ticket_counter"] += 1
    date_part = datetime.now().strftime("%Y%m%d")
    counter = str(_store["ticket_counter"]).zfill(4)
    return f"REQ-{date_part}-{counter}"


# ==================== User Operations ====================

def create_user(email: str, name: str, role: UserRole, password: str) -> User:
    """Create a new user."""
    user_id = _generate_id()
    user = User(
        id=user_id,
        email=email,
        name=name,
        role=role,
        is_active=True,
        created_at=datetime.now(),
    )
    _store["users"][user_id] = {
        **user.model_dump(),
        "password": password,  # In real app, would hash this
    }
    return user


def get_user(user_id: str) -> Optional[User]:
    """Get user by ID."""
    data = _store["users"].get(user_id)
    if data:
        return User(**{k: v for k, v in data.items() if k != "password"})
    return None


def get_user_by_email(email: str) -> Optional[dict]:
    """Get user by email, including password for auth."""
    for user_data in _store["users"].values():
        if user_data["email"] == email:
            return user_data
    return None


def get_all_users() -> list[User]:
    """Get all users."""
    return [
        User(**{k: v for k, v in data.items() if k != "password"})
        for data in _store["users"].values()
    ]


def get_agents() -> list[User]:
    """Get all agents."""
    return [
        User(**{k: v for k, v in data.items() if k != "password"})
        for data in _store["users"].values()
        if data["role"] in [UserRole.AGENT, UserRole.ADMIN]
    ]


def update_user(user_id: str, **updates) -> Optional[User]:
    """Update user fields."""
    if user_id not in _store["users"]:
        return None
    for key, value in updates.items():
        if value is not None:
            _store["users"][user_id][key] = value
    return get_user(user_id)


# ==================== Category Operations ====================

def create_category(name: str, description: Optional[str] = None) -> Category:
    """Create a new category."""
    cat_id = _generate_id()
    category = Category(
        id=cat_id,
        name=name,
        description=description,
        is_active=True,
        sub_categories=[],
    )
    _store["categories"][cat_id] = category.model_dump()
    return category


def get_category(cat_id: str) -> Optional[Category]:
    """Get category by ID."""
    data = _store["categories"].get(cat_id)
    if data:
        return Category(**data)
    return None


def get_all_categories() -> list[Category]:
    """Get all categories."""
    return [Category(**data) for data in _store["categories"].values()]


def update_category(cat_id: str, **updates) -> Optional[Category]:
    """Update category fields."""
    if cat_id not in _store["categories"]:
        return None
    for key, value in updates.items():
        if value is not None:
            _store["categories"][cat_id][key] = value
    return get_category(cat_id)


def delete_category(cat_id: str) -> bool:
    """Delete a category."""
    if cat_id in _store["categories"]:
        del _store["categories"][cat_id]
        return True
    return False


def add_sub_category(cat_id: str, name: str) -> Optional[SubCategory]:
    """Add sub-category to a category."""
    if cat_id not in _store["categories"]:
        return None
    sub_id = _generate_id()
    sub = SubCategory(id=sub_id, name=name, is_active=True)
    _store["categories"][cat_id]["sub_categories"].append(sub.model_dump())
    return sub


# ==================== Request Operations ====================

def create_request(
    title: str,
    description: str,
    category_id: str,
    requester_id: str,
    priority: RequestPriority = RequestPriority.MEDIUM,
    sub_category_id: Optional[str] = None,
    preferred_due_date: Optional[datetime] = None,
    preferred_assignee_id: Optional[str] = None,
) -> Request:
    """Create a new service request."""
    request_id = _generate_id()
    ticket_id = _generate_ticket_id()
    now = datetime.now()
    
    # Get category and sub-category names
    category = get_category(category_id)
    category_name = category.name if category else "Unknown"
    sub_category_name = None
    if category and sub_category_id:
        for sub in category.sub_categories:
            if sub.id == sub_category_id:
                sub_category_name = sub.name
                break
    
    # Get requester info
    requester = get_user(requester_id)
    requester_name = requester.name if requester else "Unknown"
    requester_email = requester.email if requester else "unknown@example.com"
    
    # Get assignee info if provided
    assignee_name = None
    if preferred_assignee_id:
        assignee = get_user(preferred_assignee_id)
        assignee_name = assignee.name if assignee else None
    
    # Calculate SLA due dates
    sla_rule = get_sla_rule(priority)
    sla_response_due = None
    sla_resolution_due = None
    if sla_rule:
        sla_response_due = now + timedelta(hours=sla_rule.first_response_hours)
        sla_resolution_due = now + timedelta(hours=sla_rule.resolution_hours)
    
    request = Request(
        id=request_id,
        ticket_id=ticket_id,
        title=title,
        description=description,
        category_id=category_id,
        category_name=category_name,
        sub_category_id=sub_category_id,
        sub_category_name=sub_category_name,
        priority=priority,
        status=RequestStatus.OPEN,
        requester_id=requester_id,
        requester_name=requester_name,
        requester_email=requester_email,
        assignee_id=preferred_assignee_id,
        assignee_name=assignee_name,
        created_at=now,
        updated_at=now,
        sla_response_due=sla_response_due,
        sla_resolution_due=sla_resolution_due,
        attachments=[],
    )
    
    _store["requests"][request_id] = request.model_dump()
    
    # Create activity log
    _add_activity(
        request_id=request_id,
        user_id=requester_id,
        user_name=requester_name,
        action="created",
        details="Request created",
    )
    
    return request


def get_request(request_id: str) -> Optional[Request]:
    """Get request by ID."""
    data = _store["requests"].get(request_id)
    if data:
        return Request(**data)
    return None


def get_all_requests(
    status: Optional[RequestStatus] = None,
    priority: Optional[RequestPriority] = None,
    category_id: Optional[str] = None,
    assignee_id: Optional[str] = None,
    requester_id: Optional[str] = None,
    search: Optional[str] = None,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
) -> list[RequestListItem]:
    """Get all requests with optional filters."""
    results = []
    for data in _store["requests"].values():
        # Apply filters
        if status and data["status"] != status:
            continue
        if priority and data["priority"] != priority:
            continue
        if category_id and data["category_id"] != category_id:
            continue
        if assignee_id and data["assignee_id"] != assignee_id:
            continue
        if requester_id and data["requester_id"] != requester_id:
            continue
        if search:
            search_lower = search.lower()
            if (
                search_lower not in data["title"].lower()
                and search_lower not in data["description"].lower()
                and search_lower not in data["ticket_id"].lower()
            ):
                continue
        if start_date:
            created = data["created_at"]
            if isinstance(created, str):
                created = datetime.fromisoformat(created)
            if created < start_date:
                continue
        if end_date:
            created = data["created_at"]
            if isinstance(created, str):
                created = datetime.fromisoformat(created)
            if created > end_date:
                continue
        
        results.append(RequestListItem(
            id=data["id"],
            ticket_id=data["ticket_id"],
            title=data["title"],
            status=data["status"],
            priority=data["priority"],
            category_name=data["category_name"],
            requester_name=data["requester_name"],
            assignee_name=data["assignee_name"],
            created_at=data["created_at"],
            updated_at=data["updated_at"],
        ))
    
    # Sort by created_at descending
    results.sort(key=lambda x: x.created_at, reverse=True)
    return results


def update_request(request_id: str, user_id: str, user_name: str, **updates) -> Optional[Request]:
    """Update request fields."""
    if request_id not in _store["requests"]:
        return None
    
    old_data = _store["requests"][request_id].copy()
    now = datetime.now()
    
    for key, value in updates.items():
        if value is not None:
            _store["requests"][request_id][key] = value
            
            # Log changes
            if key == "status" and old_data.get("status") != value:
                _add_activity(
                    request_id=request_id,
                    user_id=user_id,
                    user_name=user_name,
                    action="status_changed",
                    details=f"Status changed from {old_data.get('status')} to {value}",
                )
                # Update resolved_at if moving to resolved
                if value == RequestStatus.RESOLVED:
                    _store["requests"][request_id]["resolved_at"] = now
                # Update closed_at if moving to closed
                if value == RequestStatus.CLOSED:
                    _store["requests"][request_id]["closed_at"] = now
            
            if key == "priority" and old_data.get("priority") != value:
                _add_activity(
                    request_id=request_id,
                    user_id=user_id,
                    user_name=user_name,
                    action="priority_changed",
                    details=f"Priority changed from {old_data.get('priority')} to {value}",
                )
            
            if key == "assignee_id" and old_data.get("assignee_id") != value:
                # Update assignee name
                if value:
                    assignee = get_user(value)
                    _store["requests"][request_id]["assignee_name"] = assignee.name if assignee else None
                else:
                    _store["requests"][request_id]["assignee_name"] = None
                
                _add_activity(
                    request_id=request_id,
                    user_id=user_id,
                    user_name=user_name,
                    action="assigned",
                    details=f"Assigned to {_store['requests'][request_id]['assignee_name'] or 'Unassigned'}",
                )
    
    _store["requests"][request_id]["updated_at"] = now
    return get_request(request_id)


def bulk_update_requests(
    request_ids: list[str],
    user_id: str,
    user_name: str,
    status: Optional[RequestStatus] = None,
    priority: Optional[RequestPriority] = None,
    assignee_id: Optional[str] = None,
) -> list[Request]:
    """Bulk update multiple requests."""
    results = []
    updates = {}
    if status:
        updates["status"] = status
    if priority:
        updates["priority"] = priority
    if assignee_id:
        updates["assignee_id"] = assignee_id
    
    for req_id in request_ids:
        updated = update_request(req_id, user_id, user_name, **updates)
        if updated:
            results.append(updated)
    
    return results


# ==================== Comment Operations ====================

def add_comment(
    request_id: str,
    author_id: str,
    content: str,
    comment_type: CommentType = CommentType.PUBLIC,
) -> Optional[Comment]:
    """Add a comment to a request."""
    if request_id not in _store["requests"]:
        return None
    
    author = get_user(author_id)
    if not author:
        return None
    
    comment_id = _generate_id()
    now = datetime.now()
    
    comment = Comment(
        id=comment_id,
        request_id=request_id,
        author_id=author_id,
        author_name=author.name,
        content=content,
        comment_type=comment_type,
        created_at=now,
        attachments=[],
    )
    
    _store["comments"][comment_id] = comment.model_dump()
    
    # Update first_response_at if this is first agent response
    request_data = _store["requests"][request_id]
    if not request_data.get("first_response_at") and author.role in [UserRole.AGENT, UserRole.ADMIN]:
        _store["requests"][request_id]["first_response_at"] = now
    
    _store["requests"][request_id]["updated_at"] = now
    
    # Log activity
    _add_activity(
        request_id=request_id,
        user_id=author_id,
        user_name=author.name,
        action="comment_added",
        details=f"{'Internal note' if comment_type == CommentType.INTERNAL else 'Comment'} added",
    )
    
    return comment


def get_comments(request_id: str, include_internal: bool = True) -> list[Comment]:
    """Get all comments for a request."""
    comments = []
    for data in _store["comments"].values():
        if data["request_id"] == request_id:
            if not include_internal and data["comment_type"] == CommentType.INTERNAL:
                continue
            comments.append(Comment(**data))
    comments.sort(key=lambda x: x.created_at)
    return comments


# ==================== Activity Log Operations ====================

def _add_activity(
    request_id: str,
    user_id: str,
    user_name: str,
    action: str,
    details: Optional[str] = None,
) -> ActivityLog:
    """Add activity log entry."""
    log_id = _generate_id()
    log = ActivityLog(
        id=log_id,
        request_id=request_id,
        user_id=user_id,
        user_name=user_name,
        action=action,
        details=details,
        created_at=datetime.now(),
    )
    _store["activity_logs"][log_id] = log.model_dump()
    return log


def get_activity_logs(request_id: str) -> list[ActivityLog]:
    """Get activity logs for a request."""
    logs = []
    for data in _store["activity_logs"].values():
        if data["request_id"] == request_id:
            logs.append(ActivityLog(**data))
    logs.sort(key=lambda x: x.created_at, reverse=True)
    return logs


# ==================== SLA Operations ====================

def get_sla_rule(priority: RequestPriority) -> Optional[SLARule]:
    """Get SLA rule for priority."""
    data = _store["sla_rules"].get(priority)
    if data:
        return SLARule(**data)
    return None


def get_all_sla_rules() -> list[SLARule]:
    """Get all SLA rules."""
    return [SLARule(**data) for data in _store["sla_rules"].values()]


def update_sla_rule(priority: RequestPriority, **updates) -> SLARule:
    """Update SLA rule."""
    if priority not in _store["sla_rules"]:
        # Create default
        _store["sla_rules"][priority] = {
            "priority": priority,
            "first_response_hours": 4,
            "resolution_hours": 24,
            "business_hours_only": True,
        }
    
    for key, value in updates.items():
        if value is not None:
            _store["sla_rules"][priority][key] = value
    
    return SLARule(**_store["sla_rules"][priority])


# ==================== Report Operations ====================

def get_kpi_metrics() -> KPIMetrics:
    """Get dashboard KPI metrics."""
    now = datetime.now()
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    week_ago = now - timedelta(days=7)
    two_weeks_ago = now - timedelta(days=14)
    
    total = 0
    open_count = 0
    resolved_today = 0
    total_resolution_hours = 0
    resolved_count = 0
    
    # This week counts
    this_week_total = 0
    this_week_open = 0
    this_week_resolved = 0
    
    # Last week counts
    last_week_total = 0
    last_week_open = 0
    last_week_resolved = 0
    
    for data in _store["requests"].values():
        total += 1
        created_at = data["created_at"]
        if isinstance(created_at, str):
            created_at = datetime.fromisoformat(created_at)
        
        if data["status"] == RequestStatus.OPEN:
            open_count += 1
        
        resolved_at = data.get("resolved_at")
        if resolved_at:
            if isinstance(resolved_at, str):
                resolved_at = datetime.fromisoformat(resolved_at)
            if resolved_at >= today_start:
                resolved_today += 1
            
            # Calculate resolution time
            delta = resolved_at - created_at
            total_resolution_hours += delta.total_seconds() / 3600
            resolved_count += 1
        
        # This week
        if created_at >= week_ago:
            this_week_total += 1
            if data["status"] == RequestStatus.OPEN:
                this_week_open += 1
            if resolved_at and resolved_at >= week_ago:
                this_week_resolved += 1
        
        # Last week
        if two_weeks_ago <= created_at < week_ago:
            last_week_total += 1
            if data["status"] == RequestStatus.OPEN:
                last_week_open += 1
            if resolved_at and two_weeks_ago <= resolved_at < week_ago:
                last_week_resolved += 1
    
    avg_resolution = total_resolution_hours / resolved_count if resolved_count > 0 else 0
    
    # Calculate trends
    def calc_trend(current: int, previous: int) -> float:
        if previous == 0:
            return 100.0 if current > 0 else 0.0
        return ((current - previous) / previous) * 100
    
    return KPIMetrics(
        total_requests=total,
        open_requests=open_count,
        resolved_today=resolved_today,
        avg_resolution_hours=round(avg_resolution, 1),
        total_trend=round(calc_trend(this_week_total, last_week_total), 1),
        open_trend=round(calc_trend(this_week_open, last_week_open), 1),
        resolved_trend=round(calc_trend(this_week_resolved, last_week_resolved), 1),
        resolution_trend=0.0,  # Would need more historical data
    )


def get_status_distribution() -> list[StatusDistribution]:
    """Get request count by status."""
    counts: dict[RequestStatus, int] = {status: 0 for status in RequestStatus}
    total = 0
    
    for data in _store["requests"].values():
        status = data["status"]
        if isinstance(status, str):
            status = RequestStatus(status)
        counts[status] += 1
        total += 1
    
    return [
        StatusDistribution(
            status=status,
            count=count,
            percentage=round((count / total * 100) if total > 0 else 0, 1),
        )
        for status, count in counts.items()
    ]


def get_trend_data(days: int = 30) -> list[TrendDataPoint]:
    """Get request trend data for last N days."""
    now = datetime.now()
    data_points = []
    
    for i in range(days - 1, -1, -1):
        date = now - timedelta(days=i)
        date_str = date.strftime("%Y-%m-%d")
        date_start = date.replace(hour=0, minute=0, second=0, microsecond=0)
        date_end = date_start + timedelta(days=1)
        
        created = 0
        resolved = 0
        
        for req_data in _store["requests"].values():
            created_at = req_data["created_at"]
            if isinstance(created_at, str):
                created_at = datetime.fromisoformat(created_at)
            
            if date_start <= created_at < date_end:
                created += 1
            
            resolved_at = req_data.get("resolved_at")
            if resolved_at:
                if isinstance(resolved_at, str):
                    resolved_at = datetime.fromisoformat(resolved_at)
                if date_start <= resolved_at < date_end:
                    resolved += 1
        
        data_points.append(TrendDataPoint(
            date=date_str,
            created=created,
            resolved=resolved,
        ))
    
    return data_points


def get_category_distribution() -> list[CategoryDistribution]:
    """Get request count by category."""
    counts: dict[str, int] = {}
    
    for data in _store["requests"].values():
        cat_name = data["category_name"]
        counts[cat_name] = counts.get(cat_name, 0) + 1
    
    return sorted(
        [CategoryDistribution(category=cat, count=count) for cat, count in counts.items()],
        key=lambda x: x.count,
        reverse=True,
    )


def get_agent_performance(
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
) -> list[AgentPerformance]:
    """Get agent performance metrics."""
    if not start_date:
        start_date = datetime.now() - timedelta(days=30)
    if not end_date:
        end_date = datetime.now()
    
    agents = get_agents()
    results = []
    
    for agent in agents:
        assigned = 0
        resolved = 0
        total_resolution_hours = 0
        sla_met = 0
        
        for req_data in _store["requests"].values():
            if req_data.get("assignee_id") != agent.id:
                continue
            
            created_at = req_data["created_at"]
            if isinstance(created_at, str):
                created_at = datetime.fromisoformat(created_at)
            
            if not (start_date <= created_at <= end_date):
                continue
            
            assigned += 1
            
            resolved_at = req_data.get("resolved_at")
            if resolved_at:
                if isinstance(resolved_at, str):
                    resolved_at = datetime.fromisoformat(resolved_at)
                resolved += 1
                
                delta = resolved_at - created_at
                total_resolution_hours += delta.total_seconds() / 3600
                
                # Check SLA
                sla_due = req_data.get("sla_resolution_due")
                if sla_due:
                    if isinstance(sla_due, str):
                        sla_due = datetime.fromisoformat(sla_due)
                    if resolved_at <= sla_due:
                        sla_met += 1
        
        avg_resolution = total_resolution_hours / resolved if resolved > 0 else 0
        sla_percentage = (sla_met / resolved * 100) if resolved > 0 else 100
        
        results.append(AgentPerformance(
            agent_id=agent.id,
            agent_name=agent.name,
            assigned=assigned,
            resolved=resolved,
            avg_resolution_hours=round(avg_resolution, 1),
            sla_met_percentage=round(sla_percentage, 1),
            rating=round(4.0 + (sla_percentage / 100), 1),  # Simple rating calc
        ))
    
    return sorted(results, key=lambda x: x.resolved, reverse=True)


def get_report_summary(
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
) -> ReportSummary:
    """Get report summary metrics."""
    if not start_date:
        start_date = datetime.now() - timedelta(days=30)
    if not end_date:
        end_date = datetime.now()
    
    total = 0
    resolved = 0
    total_resolution_hours = 0
    total_first_response_minutes = 0
    first_response_count = 0
    sla_met = 0
    sla_applicable = 0
    
    for req_data in _store["requests"].values():
        created_at = req_data["created_at"]
        if isinstance(created_at, str):
            created_at = datetime.fromisoformat(created_at)
        
        if not (start_date <= created_at <= end_date):
            continue
        
        total += 1
        
        resolved_at = req_data.get("resolved_at")
        if resolved_at:
            if isinstance(resolved_at, str):
                resolved_at = datetime.fromisoformat(resolved_at)
            resolved += 1
            
            delta = resolved_at - created_at
            total_resolution_hours += delta.total_seconds() / 3600
            
            # Check SLA
            sla_due = req_data.get("sla_resolution_due")
            if sla_due:
                sla_applicable += 1
                if isinstance(sla_due, str):
                    sla_due = datetime.fromisoformat(sla_due)
                if resolved_at <= sla_due:
                    sla_met += 1
        
        first_response_at = req_data.get("first_response_at")
        if first_response_at:
            if isinstance(first_response_at, str):
                first_response_at = datetime.fromisoformat(first_response_at)
            delta = first_response_at - created_at
            total_first_response_minutes += delta.total_seconds() / 60
            first_response_count += 1
    
    resolved_rate = (resolved / total * 100) if total > 0 else 0
    avg_resolution = total_resolution_hours / resolved if resolved > 0 else 0
    avg_first_response = total_first_response_minutes / first_response_count if first_response_count > 0 else 0
    sla_compliance = (sla_met / sla_applicable * 100) if sla_applicable > 0 else 100
    
    return ReportSummary(
        total_requests=total,
        resolved_rate=round(resolved_rate, 1),
        avg_resolution_hours=round(avg_resolution, 1),
        avg_first_response_minutes=round(avg_first_response, 1),
        sla_compliance=round(sla_compliance, 1),
    )


def get_weekly_volume(
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
) -> list[WeeklyVolume]:
    """Get weekly request volume."""
    if not start_date:
        start_date = datetime.now() - timedelta(days=90)
    if not end_date:
        end_date = datetime.now()
    
    # Group by week
    weeks: dict[str, dict[str, int]] = {}
    
    for req_data in _store["requests"].values():
        created_at = req_data["created_at"]
        if isinstance(created_at, str):
            created_at = datetime.fromisoformat(created_at)
        
        if not (start_date <= created_at <= end_date):
            continue
        
        # Get week start (Monday)
        week_start = created_at - timedelta(days=created_at.weekday())
        week_key = week_start.strftime("%Y-%m-%d")
        
        if week_key not in weeks:
            weeks[week_key] = {
                "open": 0,
                "in_progress": 0,
                "pending": 0,
                "resolved": 0,
                "closed": 0,
            }
        
        status = req_data["status"]
        if isinstance(status, str):
            status = RequestStatus(status)
        
        if status == RequestStatus.OPEN:
            weeks[week_key]["open"] += 1
        elif status == RequestStatus.IN_PROGRESS:
            weeks[week_key]["in_progress"] += 1
        elif status == RequestStatus.PENDING:
            weeks[week_key]["pending"] += 1
        elif status == RequestStatus.RESOLVED:
            weeks[week_key]["resolved"] += 1
        elif status == RequestStatus.CLOSED:
            weeks[week_key]["closed"] += 1
    
    return sorted(
        [
            WeeklyVolume(
                week_start=week,
                open_count=data["open"],
                in_progress_count=data["in_progress"],
                pending_count=data["pending"],
                resolved_count=data["resolved"],
                closed_count=data["closed"],
            )
            for week, data in weeks.items()
        ],
        key=lambda x: x.week_start,
    )


# ==================== Settings Operations ====================

def get_general_settings() -> GeneralSettings:
    """Get general settings."""
    if "general" not in _store["settings"]:
        _store["settings"]["general"] = GeneralSettings().model_dump()
    return GeneralSettings(**_store["settings"]["general"])


def update_general_settings(**updates) -> GeneralSettings:
    """Update general settings."""
    if "general" not in _store["settings"]:
        _store["settings"]["general"] = GeneralSettings().model_dump()
    
    for key, value in updates.items():
        if value is not None:
            _store["settings"]["general"][key] = value
    
    return GeneralSettings(**_store["settings"]["general"])


def get_notification_preferences(user_id: str) -> NotificationPreferences:
    """Get notification preferences for user."""
    if user_id not in _store["notification_preferences"]:
        # Default preferences
        default_prefs = [
            NotificationPreference(event="new_request_assigned", email=True, in_app=True, push=False),
            NotificationPreference(event="status_changed", email=True, in_app=True, push=False),
            NotificationPreference(event="new_comment", email=True, in_app=True, push=True),
            NotificationPreference(event="sla_warning", email=True, in_app=True, push=True),
            NotificationPreference(event="request_resolved", email=True, in_app=True, push=False),
            NotificationPreference(event="daily_summary", email=True, in_app=False, push=False),
        ]
        _store["notification_preferences"][user_id] = {
            "preferences": [p.model_dump() for p in default_prefs]
        }
    
    return NotificationPreferences(**_store["notification_preferences"][user_id])


def update_notification_preferences(user_id: str, preferences: list[NotificationPreference]) -> NotificationPreferences:
    """Update notification preferences."""
    _store["notification_preferences"][user_id] = {
        "preferences": [p.model_dump() for p in preferences]
    }
    return NotificationPreferences(**_store["notification_preferences"][user_id])


# ==================== Seed Data ====================

def _seed() -> None:
    """Seed initial data."""
    if _store["users"]:
        return  # Already seeded
    
    # Create users
    admin = create_user("admin@servicedesk.com", "Sarah Admin", UserRole.ADMIN, "password123")
    agent1 = create_user("john.doe@servicedesk.com", "John Doe", UserRole.AGENT, "password123")
    agent2 = create_user("jane.smith@servicedesk.com", "Jane Smith", UserRole.AGENT, "password123")
    agent3 = create_user("mike.wilson@servicedesk.com", "Mike Wilson", UserRole.AGENT, "password123")
    emp1 = create_user("alice.johnson@company.com", "Alice Johnson", UserRole.EMPLOYEE, "password123")
    emp2 = create_user("bob.williams@company.com", "Bob Williams", UserRole.EMPLOYEE, "password123")
    emp3 = create_user("carol.davis@company.com", "Carol Davis", UserRole.EMPLOYEE, "password123")
    
    # Create categories
    it_cat = create_category("IT Support", "Technical support and IT services")
    add_sub_category(it_cat.id, "Hardware")
    add_sub_category(it_cat.id, "Software")
    add_sub_category(it_cat.id, "Network")
    add_sub_category(it_cat.id, "Access")
    
    hr_cat = create_category("HR", "Human resources requests")
    add_sub_category(hr_cat.id, "Payroll")
    add_sub_category(hr_cat.id, "Benefits")
    add_sub_category(hr_cat.id, "Leave")
    
    facilities_cat = create_category("Facilities", "Building and facilities requests")
    add_sub_category(facilities_cat.id, "Maintenance")
    add_sub_category(facilities_cat.id, "Security")
    add_sub_category(facilities_cat.id, "Parking")
    
    finance_cat = create_category("Finance", "Financial requests")
    add_sub_category(finance_cat.id, "Expenses")
    add_sub_category(finance_cat.id, "Invoices")
    
    other_cat = create_category("Other", "General requests")
    
    # Setup SLA rules
    _store["sla_rules"] = {
        RequestPriority.CRITICAL: SLARule(
            priority=RequestPriority.CRITICAL,
            first_response_hours=1,
            resolution_hours=4,
            business_hours_only=False,
        ).model_dump(),
        RequestPriority.HIGH: SLARule(
            priority=RequestPriority.HIGH,
            first_response_hours=2,
            resolution_hours=8,
            business_hours_only=True,
        ).model_dump(),
        RequestPriority.MEDIUM: SLARule(
            priority=RequestPriority.MEDIUM,
            first_response_hours=4,
            resolution_hours=24,
            business_hours_only=True,
        ).model_dump(),
        RequestPriority.LOW: SLARule(
            priority=RequestPriority.LOW,
            first_response_hours=8,
            resolution_hours=72,
            business_hours_only=True,
        ).model_dump(),
    }
    
    # Create sample requests
    now = datetime.now()
    
    # Request 1 - Open, High priority
    req1 = create_request(
        title="Laptop not connecting to network after update",
        description="After the latest Windows update, my laptop can no longer connect to the office WiFi. I've tried restarting and forgetting the network but nothing works. This is urgent as I have deadlines to meet.",
        category_id=it_cat.id,
        requester_id=emp1.id,
        priority=RequestPriority.HIGH,
    )
    update_request(req1.id, admin.id, admin.name, assignee_id=agent1.id)
    
    # Request 2 - In Progress, Medium priority
    req2 = create_request(
        title="Need access to SharePoint project folder",
        description="I recently joined the marketing team and need access to the Q1 Campaign SharePoint folder. My manager is Lisa Thompson.",
        category_id=it_cat.id,
        requester_id=emp2.id,
        priority=RequestPriority.MEDIUM,
    )
    update_request(req2.id, agent2.id, agent2.name, status=RequestStatus.IN_PROGRESS, assignee_id=agent2.id)
    add_comment(req2.id, agent2.id, "I've submitted the access request to IT Security. Should be approved within 24 hours.")
    
    # Request 3 - Resolved
    req3 = create_request(
        title="Expense reimbursement for conference travel",
        description="Requesting reimbursement for travel expenses to the Tech Summit conference. Total amount: $1,250. Receipts attached.",
        category_id=finance_cat.id,
        requester_id=emp3.id,
        priority=RequestPriority.LOW,
    )
    update_request(req3.id, agent3.id, agent3.name, assignee_id=agent3.id)
    add_comment(req3.id, agent3.id, "Expense report received and approved. Payment will be processed in the next payroll cycle.")
    update_request(req3.id, agent3.id, agent3.name, status=RequestStatus.RESOLVED)
    
    # Request 4 - Critical, Open
    req4 = create_request(
        title="Email server down - cannot send or receive emails",
        description="The entire email system appears to be down. Multiple employees are reporting the same issue. This is affecting company-wide communication.",
        category_id=it_cat.id,
        requester_id=emp1.id,
        priority=RequestPriority.CRITICAL,
    )
    update_request(req4.id, admin.id, admin.name, assignee_id=agent1.id)
    add_comment(req4.id, agent1.id, "We've identified the issue - DNS configuration error. Working on a fix now.", CommentType.INTERNAL)
    
    # Request 5 - Pending
    req5 = create_request(
        title="Request for standing desk",
        description="I would like to request a standing desk for ergonomic reasons. My doctor has recommended this due to back issues.",
        category_id=facilities_cat.id,
        requester_id=emp2.id,
        priority=RequestPriority.LOW,
    )
    update_request(req5.id, agent3.id, agent3.name, status=RequestStatus.PENDING, assignee_id=agent3.id)
    add_comment(req5.id, agent3.id, "Waiting for manager approval and budget confirmation.")
    
    # Request 6 - In Progress
    req6 = create_request(
        title="Software license for Adobe Creative Suite",
        description="Need Adobe Creative Suite license for the new marketing campaign. Required applications: Photoshop, Illustrator, and Premiere Pro.",
        category_id=it_cat.id,
        requester_id=emp3.id,
        priority=RequestPriority.MEDIUM,
    )
    update_request(req6.id, agent2.id, agent2.name, status=RequestStatus.IN_PROGRESS, assignee_id=agent2.id)
    add_comment(req6.id, agent2.id, "License procurement in progress. ETA: 2 business days.")
    
    # Request 7 - Closed
    req7 = create_request(
        title="Payroll discrepancy - overtime not calculated",
        description="My overtime hours from last month were not included in my paycheck. I worked 15 extra hours as approved by my manager.",
        category_id=hr_cat.id,
        requester_id=emp1.id,
        priority=RequestPriority.HIGH,
    )
    update_request(req7.id, agent3.id, agent3.name, assignee_id=agent3.id)
    add_comment(req7.id, agent3.id, "Found the issue - timesheet wasn't submitted properly. Corrected and payment will be in next check.")
    update_request(req7.id, agent3.id, agent3.name, status=RequestStatus.RESOLVED)
    update_request(req7.id, emp1.id, emp1.name, status=RequestStatus.CLOSED)
    
    # Request 8 - Open, unassigned
    req8 = create_request(
        title="VPN connection issues while working remotely",
        description="Having trouble connecting to the company VPN from home. Connection drops frequently and is very slow when it does work.",
        category_id=it_cat.id,
        requester_id=emp2.id,
        priority=RequestPriority.MEDIUM,
    )
    
    # Add more historical requests for better reporting
    for i in range(20):
        days_ago = 30 - i
        req = create_request(
            title=f"Historical request #{i+1} - General inquiry",
            description="This is a historical request for testing reporting functionality.",
            category_id=[it_cat.id, hr_cat.id, facilities_cat.id, finance_cat.id][i % 4],
            requester_id=[emp1.id, emp2.id, emp3.id][i % 3],
            priority=[RequestPriority.LOW, RequestPriority.MEDIUM, RequestPriority.HIGH][i % 3],
        )
        # Modify created_at to simulate historical data
        _store["requests"][req.id]["created_at"] = now - timedelta(days=days_ago)
        
        # Assign and resolve some
        if i % 2 == 0:
            update_request(req.id, agent1.id, agent1.name, assignee_id=[agent1.id, agent2.id, agent3.id][i % 3])
        if i % 3 == 0:
            update_request(req.id, agent1.id, agent1.name, status=RequestStatus.RESOLVED)
            _store["requests"][req.id]["resolved_at"] = now - timedelta(days=days_ago - 1)


# Run seed on module load
_seed()
