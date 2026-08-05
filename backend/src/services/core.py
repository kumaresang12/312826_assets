"""In-memory storage and CRUD operations for AIRE Worklist Application."""

import uuid
from datetime import datetime, timedelta
from typing import Optional

from src.schemas import (
    Ticket,
    TicketCreate,
    TicketUpdate,
    TicketStatus,
    TicketPriority,
    TicketWithDetails,
    Employee,
    EmployeeCreate,
    EmployeeUpdate,
    EmployeeAvailability,
    EmployeeWithStats,
    EmployeeStats,
    Category,
    Activity,
    ActivityType,
    Note,
    Attachment,
    DashboardSummary,
    SlaHealth,
    EmployeeWorkload,
    TicketsByStatus,
    PriorityDistribution,
    CategoryCount,
    MonthlyReport,
    VolumeTrendPoint,
    EmployeePerformance,
    SlaPriorityCompliance,
    CategoryBreakdown,
)


# In-memory storage
_store: dict = {
    "tickets": {},
    "employees": {},
    "categories": {},
    "activities": {},
    "notes": {},
    "attachments": {},
    "ticket_counter": 1000,
}


# SLA targets in hours (response, resolution)
SLA_TARGETS = {
    TicketPriority.CRITICAL: (4, 8),
    TicketPriority.HIGH: (8, 24),
    TicketPriority.MEDIUM: (24, 48),
    TicketPriority.LOW: (72, 96),
}


def generate_ticket_id() -> str:
    """Generate unique ticket ID in format INC-XXXX."""
    _store["ticket_counter"] += 1
    return f"INC-{_store['ticket_counter']}"


def generate_uuid() -> str:
    """Generate unique UUID string."""
    return str(uuid.uuid4())


def calculate_sla_deadlines(priority: TicketPriority, created_at: datetime) -> tuple[datetime, datetime]:
    """Calculate SLA response and resolution deadlines."""
    response_hours, resolve_hours = SLA_TARGETS[priority]
    return (
        created_at + timedelta(hours=response_hours),
        created_at + timedelta(hours=resolve_hours),
    )


def calculate_sla_status(ticket: Ticket) -> tuple[str, Optional[str], Optional[str]]:
    """Calculate SLA status, time remaining, and overdue duration."""
    now = datetime.utcnow()
    
    # If resolved or closed, check if was within SLA
    if ticket.status in [TicketStatus.RESOLVED, TicketStatus.CLOSED]:
        if ticket.resolved_at and ticket.resolved_at <= ticket.sla_resolve_due:
            return ("done", None, None)
        elif ticket.resolved_at:
            overdue = ticket.resolved_at - ticket.sla_resolve_due
            return ("breached", None, format_duration(overdue))
        return ("done", None, None)
    
    # Check if breached
    if now > ticket.sla_resolve_due:
        overdue = now - ticket.sla_resolve_due
        return ("breached", None, format_duration(overdue))
    
    # Check if at risk (within 20% of remaining time)
    remaining = ticket.sla_resolve_due - now
    total_sla = ticket.sla_resolve_due - ticket.created_at
    if remaining.total_seconds() < total_sla.total_seconds() * 0.2:
        return ("at_risk", format_duration(remaining), None)
    
    return ("within", format_duration(remaining), None)


def format_duration(delta: timedelta) -> str:
    """Format timedelta as human readable string."""
    total_seconds = int(delta.total_seconds())
    if total_seconds < 0:
        total_seconds = abs(total_seconds)
    
    days = total_seconds // 86400
    hours = (total_seconds % 86400) // 3600
    minutes = (total_seconds % 3600) // 60
    
    if days > 0:
        return f"{days}d {hours}h"
    elif hours > 0:
        return f"{hours}h {minutes}m"
    else:
        return f"{minutes}m"


# CRUD Operations - Tickets
def create_ticket(data: TicketCreate) -> Ticket:
    """Create a new ticket."""
    now = datetime.utcnow()
    ticket_id = generate_ticket_id()
    response_due, resolve_due = calculate_sla_deadlines(data.priority, now)
    
    ticket = Ticket(
        id=ticket_id,
        title=data.title,
        description=data.description,
        category_id=data.category_id,
        priority=data.priority,
        reporter_name=data.reporter_name,
        reporter_email=data.reporter_email,
        location=data.location,
        affected_service=data.affected_service,
        status=TicketStatus.OPEN,
        created_at=now,
        updated_at=now,
        sla_response_due=response_due,
        sla_resolve_due=resolve_due,
    )
    _store["tickets"][ticket_id] = ticket
    
    # Create activity
    _create_activity(
        ticket_id=ticket_id,
        actor_id="system",
        actor_name=data.reporter_name,
        action_type=ActivityType.CREATED,
        description=f"Ticket created by {data.reporter_name}",
    )
    
    return ticket


def get_ticket(ticket_id: str) -> Optional[Ticket]:
    """Get a ticket by ID."""
    return _store["tickets"].get(ticket_id)


def get_ticket_with_details(ticket_id: str) -> Optional[TicketWithDetails]:
    """Get a ticket with all related details."""
    ticket = get_ticket(ticket_id)
    if not ticket:
        return None
    return _enrich_ticket(ticket)


def _enrich_ticket(ticket: Ticket) -> TicketWithDetails:
    """Add related details to a ticket."""
    category = _store["categories"].get(ticket.category_id)
    category_name = category.name if category else "Unknown"
    
    assignee_name = None
    assignee_avatar = None
    if ticket.assignee_id:
        employee = _store["employees"].get(ticket.assignee_id)
        if employee:
            assignee_name = employee.full_name
            assignee_avatar = employee.avatar_url
    
    sla_status, time_remaining, overdue_duration = calculate_sla_status(ticket)
    
    return TicketWithDetails(
        **ticket.model_dump(),
        category_name=category_name,
        assignee_name=assignee_name,
        assignee_avatar=assignee_avatar,
        sla_status=sla_status,
        time_remaining=time_remaining,
        overdue_duration=overdue_duration,
    )


def list_tickets(
    status: Optional[TicketStatus] = None,
    priority: Optional[TicketPriority] = None,
    category_id: Optional[str] = None,
    assignee_id: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    limit: int = 20,
    sort_by: str = "created",
    sort_order: str = "desc",
) -> tuple[list[TicketWithDetails], int]:
    """List tickets with filtering and pagination."""
    tickets = list(_store["tickets"].values())
    
    # Filter
    if status:
        tickets = [t for t in tickets if t.status == status]
    if priority:
        tickets = [t for t in tickets if t.priority == priority]
    if category_id:
        tickets = [t for t in tickets if t.category_id == category_id]
    if assignee_id:
        if assignee_id == "unassigned":
            tickets = [t for t in tickets if t.assignee_id is None]
        else:
            tickets = [t for t in tickets if t.assignee_id == assignee_id]
    if search:
        search_lower = search.lower()
        tickets = [
            t for t in tickets
            if search_lower in t.id.lower()
            or search_lower in t.title.lower()
            or search_lower in t.reporter_name.lower()
        ]
    
    total = len(tickets)
    
    # Sort
    sort_key = {
        "created": lambda t: t.created_at,
        "updated": lambda t: t.updated_at,
        "sla_due": lambda t: t.sla_resolve_due,
        "priority": lambda t: ["critical", "high", "medium", "low"].index(t.priority.value),
    }.get(sort_by, lambda t: t.created_at)
    
    tickets.sort(key=sort_key, reverse=(sort_order == "desc"))
    
    # Paginate
    start = (page - 1) * limit
    end = start + limit
    tickets = tickets[start:end]
    
    # Enrich
    enriched = [_enrich_ticket(t) for t in tickets]
    
    return enriched, total


def update_ticket(ticket_id: str, data: TicketUpdate, actor_id: str = "system", actor_name: str = "System") -> Optional[Ticket]:
    """Update a ticket."""
    ticket = _store["tickets"].get(ticket_id)
    if not ticket:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Track status change
    old_status = ticket.status
    
    for field, value in update_data.items():
        setattr(ticket, field, value)
    
    ticket.updated_at = datetime.utcnow()
    
    # Handle resolution
    if data.status == TicketStatus.RESOLVED and old_status != TicketStatus.RESOLVED:
        ticket.resolved_at = datetime.utcnow()
        _create_activity(
            ticket_id=ticket_id,
            actor_id=actor_id,
            actor_name=actor_name,
            action_type=ActivityType.STATUS_CHANGED,
            description=f"Status changed to Resolved",
        )
    elif data.status and data.status != old_status:
        _create_activity(
            ticket_id=ticket_id,
            actor_id=actor_id,
            actor_name=actor_name,
            action_type=ActivityType.STATUS_CHANGED,
            description=f"Status changed from {old_status.value} to {data.status.value}",
        )
    
    _store["tickets"][ticket_id] = ticket
    return ticket


def assign_ticket(ticket_id: str, assignee_id: str, actor_id: str, actor_name: str, note: Optional[str] = None) -> Optional[Ticket]:
    """Assign a ticket to an employee."""
    ticket = _store["tickets"].get(ticket_id)
    employee = _store["employees"].get(assignee_id)
    
    if not ticket or not employee:
        return None
    
    # Check if employee is available
    if employee.availability in [EmployeeAvailability.ON_LEAVE, EmployeeAvailability.UNAVAILABLE]:
        return None
    
    old_assignee_id = ticket.assignee_id
    ticket.assignee_id = assignee_id
    ticket.updated_at = datetime.utcnow()
    
    # Update status to in_progress if currently open
    if ticket.status == TicketStatus.OPEN:
        ticket.status = TicketStatus.IN_PROGRESS
        # Mark as responded
        if not ticket.sla_responded_at:
            ticket.sla_responded_at = datetime.utcnow()
    
    _store["tickets"][ticket_id] = ticket
    
    # Create activity
    if old_assignee_id != assignee_id:
        _create_activity(
            ticket_id=ticket_id,
            actor_id=actor_id,
            actor_name=actor_name,
            action_type=ActivityType.ASSIGNED,
            description=f"Assigned to {employee.full_name}",
        )
    
    # Add note if provided
    if note:
        create_note(ticket_id, actor_id, actor_name, note)
    
    return ticket


def delete_ticket(ticket_id: str) -> bool:
    """Soft delete a ticket (set to closed)."""
    ticket = _store["tickets"].get(ticket_id)
    if not ticket:
        return False
    ticket.status = TicketStatus.CLOSED
    ticket.updated_at = datetime.utcnow()
    _store["tickets"][ticket_id] = ticket
    return True


# CRUD Operations - Employees
def create_employee(data: EmployeeCreate) -> Employee:
    """Create a new employee."""
    employee_id = generate_uuid()
    employee = Employee(
        id=employee_id,
        email=data.email,
        full_name=data.full_name,
        role=data.role,
        skills=data.skills,
        availability=data.availability,
        avatar_url=data.avatar_url,
        join_date=datetime.utcnow(),
    )
    _store["employees"][employee_id] = employee
    return employee


def get_employee(employee_id: str) -> Optional[Employee]:
    """Get an employee by ID."""
    return _store["employees"].get(employee_id)


def get_employee_with_stats(employee_id: str) -> Optional[EmployeeWithStats]:
    """Get an employee with stats."""
    employee = get_employee(employee_id)
    if not employee:
        return None
    
    stats = get_employee_stats(employee_id)
    return EmployeeWithStats(
        **employee.model_dump(),
        active_tickets=stats.active_tickets,
        resolved_this_month=stats.resolved_this_month,
        avg_resolution_time_hours=stats.avg_resolution_time_hours,
    )


def list_employees(
    skill: Optional[str] = None,
    availability: Optional[EmployeeAvailability] = None,
    search: Optional[str] = None,
    page: int = 1,
    limit: int = 20,
) -> tuple[list[EmployeeWithStats], int]:
    """List employees with filtering and pagination."""
    employees = list(_store["employees"].values())
    
    # Filter
    if skill:
        skill_lower = skill.lower()
        employees = [e for e in employees if any(skill_lower in s.lower() for s in e.skills)]
    if availability:
        employees = [e for e in employees if e.availability == availability]
    if search:
        search_lower = search.lower()
        employees = [
            e for e in employees
            if search_lower in e.full_name.lower()
            or search_lower in e.email.lower()
            or any(search_lower in s.lower() for s in e.skills)
        ]
    
    total = len(employees)
    
    # Sort by name
    employees.sort(key=lambda e: e.full_name)
    
    # Paginate
    start = (page - 1) * limit
    end = start + limit
    employees = employees[start:end]
    
    # Add stats
    result = []
    for emp in employees:
        stats = get_employee_stats(emp.id)
        result.append(EmployeeWithStats(
            **emp.model_dump(),
            active_tickets=stats.active_tickets,
            resolved_this_month=stats.resolved_this_month,
            avg_resolution_time_hours=stats.avg_resolution_time_hours,
        ))
    
    return result, total


def list_available_employees() -> list[EmployeeWithStats]:
    """List employees available for assignment."""
    employees = [
        e for e in _store["employees"].values()
        if e.availability in [EmployeeAvailability.AVAILABLE, EmployeeAvailability.BUSY]
    ]
    employees.sort(key=lambda e: e.full_name)
    
    result = []
    for emp in employees:
        stats = get_employee_stats(emp.id)
        result.append(EmployeeWithStats(
            **emp.model_dump(),
            active_tickets=stats.active_tickets,
            resolved_this_month=stats.resolved_this_month,
            avg_resolution_time_hours=stats.avg_resolution_time_hours,
        ))
    
    return result


def update_employee(employee_id: str, data: EmployeeUpdate) -> Optional[Employee]:
    """Update an employee."""
    employee = _store["employees"].get(employee_id)
    if not employee:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(employee, field, value)
    
    _store["employees"][employee_id] = employee
    return employee


def get_employee_stats(employee_id: str) -> EmployeeStats:
    """Get performance stats for an employee."""
    tickets = list(_store["tickets"].values())
    
    # Active tickets
    active = [t for t in tickets if t.assignee_id == employee_id and t.status in [TicketStatus.OPEN, TicketStatus.IN_PROGRESS]]
    
    # Resolved this month
    now = datetime.utcnow()
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    resolved = [
        t for t in tickets
        if t.assignee_id == employee_id
        and t.status in [TicketStatus.RESOLVED, TicketStatus.CLOSED]
        and t.resolved_at and t.resolved_at >= month_start
    ]
    
    # Average resolution time
    resolution_times = []
    sla_met = 0
    for t in tickets:
        if t.assignee_id == employee_id and t.resolved_at:
            resolution_time = (t.resolved_at - t.created_at).total_seconds() / 3600
            resolution_times.append(resolution_time)
            if t.resolved_at <= t.sla_resolve_due:
                sla_met += 1
    
    avg_time = sum(resolution_times) / len(resolution_times) if resolution_times else 0
    sla_percent = (sla_met / len(resolution_times) * 100) if resolution_times else 100
    
    critical_count = len([t for t in active if t.priority == TicketPriority.CRITICAL])
    
    return EmployeeStats(
        employee_id=employee_id,
        active_tickets=len(active),
        resolved_this_month=len(resolved),
        avg_resolution_time_hours=round(avg_time, 1),
        sla_compliance_percent=round(sla_percent, 1),
        critical_tickets=critical_count,
    )


# CRUD Operations - Activities
def _create_activity(
    ticket_id: str,
    actor_id: str,
    actor_name: str,
    action_type: ActivityType,
    description: str,
    metadata: Optional[dict] = None,
) -> Activity:
    """Create an activity log entry."""
    activity_id = generate_uuid()
    activity = Activity(
        id=activity_id,
        ticket_id=ticket_id,
        actor_id=actor_id,
        actor_name=actor_name,
        action_type=action_type,
        description=description,
        metadata=metadata,
        timestamp=datetime.utcnow(),
    )
    _store["activities"][activity_id] = activity
    return activity


def get_ticket_activities(ticket_id: str) -> list[Activity]:
    """Get all activities for a ticket."""
    activities = [a for a in _store["activities"].values() if a.ticket_id == ticket_id]
    activities.sort(key=lambda a: a.timestamp, reverse=True)
    return activities


# CRUD Operations - Notes
def create_note(ticket_id: str, author_id: str, author_name: str, content: str) -> Note:
    """Create an internal note."""
    note_id = generate_uuid()
    note = Note(
        id=note_id,
        ticket_id=ticket_id,
        author_id=author_id,
        author_name=author_name,
        content=content,
        created_at=datetime.utcnow(),
    )
    _store["notes"][note_id] = note
    
    _create_activity(
        ticket_id=ticket_id,
        actor_id=author_id,
        actor_name=author_name,
        action_type=ActivityType.NOTE_ADDED,
        description="Added internal note",
    )
    
    return note


def get_ticket_notes(ticket_id: str) -> list[Note]:
    """Get all notes for a ticket."""
    notes = [n for n in _store["notes"].values() if n.ticket_id == ticket_id]
    notes.sort(key=lambda n: n.created_at, reverse=True)
    return notes


# CRUD Operations - Categories
def list_categories() -> list[Category]:
    """List all categories."""
    return list(_store["categories"].values())


def get_category(category_id: str) -> Optional[Category]:
    """Get a category by ID."""
    return _store["categories"].get(category_id)


# Dashboard Operations
def get_dashboard_summary() -> DashboardSummary:
    """Get dashboard KPI summary."""
    tickets = list(_store["tickets"].values())
    now = datetime.utcnow()
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    
    open_count = len([t for t in tickets if t.status == TicketStatus.OPEN])
    in_progress_count = len([t for t in tickets if t.status == TicketStatus.IN_PROGRESS])
    
    resolved_today = len([
        t for t in tickets
        if t.status == TicketStatus.RESOLVED
        and t.resolved_at and t.resolved_at >= today_start
    ])
    
    breached = len([
        t for t in tickets
        if t.status in [TicketStatus.OPEN, TicketStatus.IN_PROGRESS]
        and now > t.sla_resolve_due
    ])
    
    # Average resolve time
    resolution_times = []
    for t in tickets:
        if t.resolved_at:
            resolution_times.append((t.resolved_at - t.created_at).total_seconds() / 3600)
    avg_time = sum(resolution_times) / len(resolution_times) if resolution_times else 0
    
    return DashboardSummary(
        total_tickets=len(tickets),
        open_tickets=open_count,
        in_progress_tickets=in_progress_count,
        resolved_today=resolved_today,
        sla_breached=breached,
        avg_resolve_time_hours=round(avg_time, 1),
    )


def get_sla_health() -> SlaHealth:
    """Get SLA health metrics."""
    tickets = [
        t for t in _store["tickets"].values()
        if t.status in [TicketStatus.OPEN, TicketStatus.IN_PROGRESS]
    ]
    
    if not tickets:
        return SlaHealth(
            within_sla_percent=100,
            at_risk_percent=0,
            breached_percent=0,
            within_sla_count=0,
            at_risk_count=0,
            breached_count=0,
        )
    
    now = datetime.utcnow()
    within = at_risk = breached = 0
    
    for t in tickets:
        status, _, _ = calculate_sla_status(t)
        if status == "within":
            within += 1
        elif status == "at_risk":
            at_risk += 1
        else:
            breached += 1
    
    total = len(tickets)
    return SlaHealth(
        within_sla_percent=round(within / total * 100, 1),
        at_risk_percent=round(at_risk / total * 100, 1),
        breached_percent=round(breached / total * 100, 1),
        within_sla_count=within,
        at_risk_count=at_risk,
        breached_count=breached,
    )


def get_tickets_by_status() -> TicketsByStatus:
    """Get ticket counts by status."""
    tickets = list(_store["tickets"].values())
    return TicketsByStatus(
        open=len([t for t in tickets if t.status == TicketStatus.OPEN]),
        in_progress=len([t for t in tickets if t.status == TicketStatus.IN_PROGRESS]),
        resolved=len([t for t in tickets if t.status == TicketStatus.RESOLVED]),
        closed=len([t for t in tickets if t.status == TicketStatus.CLOSED]),
    )


def get_priority_distribution() -> PriorityDistribution:
    """Get tickets by priority."""
    tickets = [
        t for t in _store["tickets"].values()
        if t.status in [TicketStatus.OPEN, TicketStatus.IN_PROGRESS]
    ]
    return PriorityDistribution(
        critical=len([t for t in tickets if t.priority == TicketPriority.CRITICAL]),
        high=len([t for t in tickets if t.priority == TicketPriority.HIGH]),
        medium=len([t for t in tickets if t.priority == TicketPriority.MEDIUM]),
        low=len([t for t in tickets if t.priority == TicketPriority.LOW]),
    )


def get_category_counts() -> list[CategoryCount]:
    """Get ticket counts by category."""
    tickets = [
        t for t in _store["tickets"].values()
        if t.status in [TicketStatus.OPEN, TicketStatus.IN_PROGRESS]
    ]
    
    counts: dict[str, int] = {}
    for t in tickets:
        counts[t.category_id] = counts.get(t.category_id, 0) + 1
    
    result = []
    for cat_id, count in counts.items():
        category = _store["categories"].get(cat_id)
        if category:
            result.append(CategoryCount(
                category_id=cat_id,
                category_name=category.name,
                count=count,
            ))
    
    result.sort(key=lambda c: c.count, reverse=True)
    return result


def get_employee_workloads() -> list[EmployeeWorkload]:
    """Get employee workload distribution."""
    result = []
    for emp in _store["employees"].values():
        tickets = [t for t in _store["tickets"].values() if t.assignee_id == emp.id]
        result.append(EmployeeWorkload(
            employee_id=emp.id,
            employee_name=emp.full_name,
            avatar_url=emp.avatar_url,
            open_count=len([t for t in tickets if t.status == TicketStatus.OPEN]),
            in_progress_count=len([t for t in tickets if t.status == TicketStatus.IN_PROGRESS]),
            resolved_count=len([t for t in tickets if t.status == TicketStatus.RESOLVED]),
            availability=emp.availability,
        ))
    
    result.sort(key=lambda w: w.open_count + w.in_progress_count, reverse=True)
    return result


def get_breached_tickets() -> list[TicketWithDetails]:
    """Get list of SLA-breached tickets."""
    now = datetime.utcnow()
    tickets = [
        t for t in _store["tickets"].values()
        if t.status in [TicketStatus.OPEN, TicketStatus.IN_PROGRESS]
        and now > t.sla_resolve_due
    ]
    tickets.sort(key=lambda t: t.sla_resolve_due)
    return [_enrich_ticket(t) for t in tickets]


# Reports Operations
def get_monthly_report(period: str) -> MonthlyReport:
    """Get monthly report for a period (YYYY-MM)."""
    year, month = map(int, period.split("-"))
    month_start = datetime(year, month, 1)
    if month == 12:
        month_end = datetime(year + 1, 1, 1)
    else:
        month_end = datetime(year, month + 1, 1)
    
    tickets = [
        t for t in _store["tickets"].values()
        if t.created_at >= month_start and t.created_at < month_end
    ]
    
    resolved = [
        t for t in tickets
        if t.status in [TicketStatus.RESOLVED, TicketStatus.CLOSED]
    ]
    
    # SLA compliance
    sla_met = 0
    resolution_times = []
    for t in resolved:
        if t.resolved_at:
            resolution_times.append((t.resolved_at - t.created_at).total_seconds() / 3600)
            if t.resolved_at <= t.sla_resolve_due:
                sla_met += 1
    
    sla_percent = (sla_met / len(resolved) * 100) if resolved else 100
    avg_time = sum(resolution_times) / len(resolution_times) if resolution_times else 0
    
    return MonthlyReport(
        period=period,
        total_tickets=len(tickets),
        resolved_tickets=len(resolved),
        sla_met_percent=round(sla_percent, 1),
        avg_resolve_time_hours=round(avg_time, 1),
        reopened_count=0,  # Would track reopened tickets
        csat_score=4.2,  # Mock CSAT score
    )


def get_volume_trend(period: str) -> list[VolumeTrendPoint]:
    """Get daily ticket volume trend for a period."""
    year, month = map(int, period.split("-"))
    month_start = datetime(year, month, 1)
    if month == 12:
        month_end = datetime(year + 1, 1, 1)
    else:
        month_end = datetime(year, month + 1, 1)
    
    tickets = [
        t for t in _store["tickets"].values()
        if t.created_at >= month_start and t.created_at < month_end
    ]
    
    # Count by day
    daily_counts: dict[str, int] = {}
    current = month_start
    while current < month_end:
        day_str = current.strftime("%Y-%m-%d")
        daily_counts[day_str] = 0
        current += timedelta(days=1)
    
    for t in tickets:
        day_str = t.created_at.strftime("%Y-%m-%d")
        if day_str in daily_counts:
            daily_counts[day_str] += 1
    
    # Identify spikes (2x average)
    avg = sum(daily_counts.values()) / len(daily_counts) if daily_counts else 0
    
    result = []
    for date, count in sorted(daily_counts.items()):
        result.append(VolumeTrendPoint(
            date=date,
            count=count,
            is_spike=count > avg * 2,
        ))
    
    return result


def get_employee_performance_report() -> list[EmployeePerformance]:
    """Get employee performance metrics."""
    result = []
    for emp in _store["employees"].values():
        stats = get_employee_stats(emp.id)
        result.append(EmployeePerformance(
            employee_id=emp.id,
            employee_name=emp.full_name,
            avatar_url=emp.avatar_url,
            resolved_count=stats.resolved_this_month,
            sla_percent=stats.sla_compliance_percent,
            avg_resolution_time_hours=stats.avg_resolution_time_hours,
        ))
    
    result.sort(key=lambda p: p.resolved_count, reverse=True)
    return result


def get_sla_compliance_by_priority() -> list[SlaPriorityCompliance]:
    """Get SLA compliance breakdown by priority."""
    result = []
    for priority in TicketPriority:
        response_target, resolve_target = SLA_TARGETS[priority]
        tickets = [
            t for t in _store["tickets"].values()
            if t.priority == priority
            and t.status in [TicketStatus.RESOLVED, TicketStatus.CLOSED]
            and t.resolved_at
        ]
        
        if tickets:
            resolution_times = [(t.resolved_at - t.created_at).total_seconds() / 3600 for t in tickets]
            met_sla = sum(1 for t in tickets if t.resolved_at <= t.sla_resolve_due)
            compliance = met_sla / len(tickets) * 100
            avg_time = sum(resolution_times) / len(resolution_times)
        else:
            compliance = 100
            avg_time = 0
        
        result.append(SlaPriorityCompliance(
            priority=priority,
            target_hours=resolve_target,
            actual_avg_hours=round(avg_time, 1),
            compliance_percent=round(compliance, 1),
        ))
    
    return result


def get_category_breakdown() -> list[CategoryBreakdown]:
    """Get ticket breakdown by category."""
    tickets = list(_store["tickets"].values())
    total = len(tickets)
    
    if total == 0:
        return []
    
    counts: dict[str, int] = {}
    for t in tickets:
        counts[t.category_id] = counts.get(t.category_id, 0) + 1
    
    result = []
    for cat_id, count in counts.items():
        category = _store["categories"].get(cat_id)
        if category:
            result.append(CategoryBreakdown(
                category_id=cat_id,
                category_name=category.name,
                count=count,
                percentage=round(count / total * 100, 1),
            ))
    
    result.sort(key=lambda c: c.count, reverse=True)
    return result


# Seed Data
def _seed() -> None:
    """Seed initial data."""
    if _store["categories"]:
        return  # Already seeded
    
    # Seed categories
    categories = [
        Category(id="cat-001", name="Infrastructure", icon="server"),
        Category(id="cat-002", name="Network", icon="wifi"),
        Category(id="cat-003", name="Software", icon="package"),
        Category(id="cat-004", name="Hardware", icon="monitor"),
        Category(id="cat-005", name="Onboarding", icon="user-plus"),
        Category(id="cat-006", name="Facilities", icon="building"),
        Category(id="cat-007", name="Email/Comms", icon="mail"),
    ]
    for cat in categories:
        _store["categories"][cat.id] = cat
    
    # Seed employees
    employees_data = [
        ("emp-001", "john.smith@aire.com", "John Smith", "Senior Engineer", ["Linux/Unix", "Networking", "AWS"], EmployeeAvailability.AVAILABLE),
        ("emp-002", "sarah.johnson@aire.com", "Sarah Johnson", "Support Engineer", ["Windows", "Active Directory", "O365"], EmployeeAvailability.AVAILABLE),
        ("emp-003", "mike.chen@aire.com", "Mike Chen", "DevOps Engineer", ["Docker", "Kubernetes", "CI/CD"], EmployeeAvailability.BUSY),
        ("emp-004", "emily.davis@aire.com", "Emily Davis", "Network Specialist", ["Networking", "Firewalls", "VPN"], EmployeeAvailability.AVAILABLE),
        ("emp-005", "david.wilson@aire.com", "David Wilson", "Hardware Technician", ["Hardware", "Printers", "Mobile Devices"], EmployeeAvailability.ON_LEAVE),
        ("emp-006", "lisa.martinez@aire.com", "Lisa Martinez", "Service Desk Lead", ["ITIL", "ServiceNow", "Training"], EmployeeAvailability.AVAILABLE),
        ("emp-007", "james.brown@aire.com", "James Brown", "Cloud Engineer", ["AWS", "Azure", "GCP"], EmployeeAvailability.AVAILABLE),
        ("emp-008", "rachel.taylor@aire.com", "Rachel Taylor", "Security Analyst", ["Security", "Compliance", "IAM"], EmployeeAvailability.BUSY),
    ]
    
    for emp_id, email, name, role, skills, availability in employees_data:
        employee = Employee(
            id=emp_id,
            email=email,
            full_name=name,
            role=role,
            skills=skills,
            availability=availability,
            join_date=datetime.utcnow() - timedelta(days=180 + hash(emp_id) % 365),
        )
        _store["employees"][emp_id] = employee
    
    # Seed tickets
    tickets_data = [
        ("VPN connection failing", "cat-002", TicketPriority.HIGH, "emp-001", TicketStatus.IN_PROGRESS, "Alice Brown", "alice.brown@company.com", -2),
        ("Email not syncing on mobile", "cat-007", TicketPriority.MEDIUM, "emp-002", TicketStatus.IN_PROGRESS, "Bob Green", "bob.green@company.com", -4),
        ("New laptop setup for hire", "cat-005", TicketPriority.MEDIUM, None, TicketStatus.OPEN, "HR Team", "hr@company.com", -1),
        ("Server room AC failure", "cat-006", TicketPriority.CRITICAL, "emp-003", TicketStatus.IN_PROGRESS, "Facilities", "facilities@company.com", -0.5),
        ("Software license renewal", "cat-003", TicketPriority.LOW, "emp-002", TicketStatus.OPEN, "Carol White", "carol.white@company.com", -24),
        ("Network printer offline", "cat-002", TicketPriority.MEDIUM, None, TicketStatus.OPEN, "Dan Black", "dan.black@company.com", -6),
        ("Password reset request", "cat-001", TicketPriority.LOW, "emp-002", TicketStatus.RESOLVED, "Eve Gray", "eve.gray@company.com", -48),
        ("Database performance issue", "cat-001", TicketPriority.CRITICAL, "emp-001", TicketStatus.IN_PROGRESS, "Frank Silver", "frank.silver@company.com", -3),
        ("WiFi access for contractor", "cat-002", TicketPriority.MEDIUM, "emp-004", TicketStatus.RESOLVED, "Grace Gold", "grace.gold@company.com", -72),
        ("Monitor replacement request", "cat-004", TicketPriority.LOW, None, TicketStatus.OPEN, "Henry Blue", "henry.blue@company.com", -12),
        ("Video conferencing setup", "cat-007", TicketPriority.HIGH, "emp-006", TicketStatus.IN_PROGRESS, "Ivy Red", "ivy.red@company.com", -5),
        ("Cloud storage quota increase", "cat-001", TicketPriority.MEDIUM, "emp-007", TicketStatus.OPEN, "Jack Orange", "jack.orange@company.com", -8),
        ("Security badge not working", "cat-006", TicketPriority.HIGH, None, TicketStatus.OPEN, "Kate Purple", "kate.purple@company.com", -1),
        ("Application crash on startup", "cat-003", TicketPriority.HIGH, "emp-003", TicketStatus.IN_PROGRESS, "Leo Cyan", "leo.cyan@company.com", -10),
        ("Office relocation IT support", "cat-006", TicketPriority.MEDIUM, "emp-006", TicketStatus.OPEN, "Mia Pink", "mia.pink@company.com", -36),
    ]
    
    now = datetime.utcnow()
    for title, cat_id, priority, assignee_id, status, reporter, email, hours_ago in tickets_data:
        created_at = now + timedelta(hours=hours_ago)
        response_due, resolve_due = calculate_sla_deadlines(priority, created_at)
        
        ticket_id = generate_ticket_id()
        ticket = Ticket(
            id=ticket_id,
            title=title,
            description=f"Detailed description for: {title}. This is a sample ticket for demonstration purposes.",
            category_id=cat_id,
            priority=priority,
            status=status,
            assignee_id=assignee_id,
            reporter_name=reporter,
            reporter_email=email,
            location="Building A, Floor 2",
            created_at=created_at,
            updated_at=created_at,
            sla_response_due=response_due,
            sla_resolve_due=resolve_due,
            sla_responded_at=created_at + timedelta(minutes=30) if assignee_id else None,
            resolved_at=created_at + timedelta(hours=4) if status == TicketStatus.RESOLVED else None,
        )
        _store["tickets"][ticket_id] = ticket
        
        # Create activity
        _create_activity(
            ticket_id=ticket_id,
            actor_id="system",
            actor_name=reporter,
            action_type=ActivityType.CREATED,
            description=f"Ticket created by {reporter}",
        )
        
        if assignee_id:
            emp = _store["employees"].get(assignee_id)
            if emp:
                _create_activity(
                    ticket_id=ticket_id,
                    actor_id="system",
                    actor_name="System",
                    action_type=ActivityType.ASSIGNED,
                    description=f"Assigned to {emp.full_name}",
                )


# Initialize seed data
_seed()
