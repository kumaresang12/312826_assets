"""In-memory storage and core service functions for Service Desk Application."""

import uuid
from datetime import datetime, timedelta
from typing import Optional

from src.schemas import (
    Activity,
    ActivityType,
    Attachment,
    AvailabilityStatus,
    BreachedTicket,
    CategoryCount,
    CategoryDistribution,
    DailyVolume,
    DashboardSummary,
    Employee,
    EmployeeBrief,
    EmployeeCreate,
    EmployeePerformance,
    EmployeeRole,
    EmployeeUpdate,
    EmployeeWorkload,
    InternalNote,
    MonthlySummary,
    PriorityDistribution,
    SLACompliance,
    SLAConfig,
    SLAHealth,
    StatusDistribution,
    TeamStats,
    Ticket,
    TicketAssign,
    TicketBrief,
    TicketCategory,
    TicketCreate,
    TicketPriority,
    TicketStatus,
    TicketUpdate,
    User,
    WeeklyResolution,
)

# ========================
# In-Memory Store
# ========================

_store: dict = {
    "users": {},
    "employees": {},
    "tickets": {},
    "attachments": {},
    "activities": {},
    "internal_notes": {},
    "sla_configs": {},
    "ticket_sequence": 1000,
}


def _get_initials(name: str) -> str:
    """Generate initials from a name."""
    parts = name.split()
    if len(parts) >= 2:
        return (parts[0][0] + parts[-1][0]).upper()
    return name[:2].upper() if len(name) >= 2 else name.upper()


def _relative_time(dt: datetime) -> str:
    """Convert datetime to relative time string."""
    now = datetime.now()
    diff = now - dt
    
    if diff.days > 1:
        return f"{diff.days} days ago"
    elif diff.days == 1:
        return "1 day ago"
    elif diff.seconds >= 3600:
        hours = diff.seconds // 3600
        return f"{hours} hr{'s' if hours > 1 else ''} ago"
    elif diff.seconds >= 60:
        mins = diff.seconds // 60
        return f"{mins} min{'s' if mins > 1 else ''} ago"
    else:
        return "just now"


def _sla_display(ticket: Ticket) -> str:
    """Generate SLA display string."""
    now = datetime.now()
    
    if ticket.status == TicketStatus.CLOSED:
        return "Closed"
    
    if ticket.status == TicketStatus.RESOLVED:
        return "✓ Done"
    
    time_left = ticket.sla_resolve_due - now
    
    if time_left.total_seconds() < 0:
        hours_overdue = abs(time_left.total_seconds()) / 3600
        if hours_overdue >= 24:
            return f"⚠ {int(hours_overdue / 24)}d overdue"
        return f"⚠ {int(hours_overdue)}h overdue"
    
    hours_left = time_left.total_seconds() / 3600
    
    if hours_left <= 2:
        return f"⚠ {int(hours_left)}h left"
    elif hours_left <= 24:
        return f"{int(hours_left)}h left"
    else:
        days_left = int(hours_left / 24)
        return f"{days_left}d left"


# ========================
# SLA Config Functions
# ========================

def get_sla_config(priority: TicketPriority) -> SLAConfig:
    """Get SLA config for a priority level."""
    return _store["sla_configs"].get(priority.value)


def calculate_sla_deadlines(priority: TicketPriority, created_at: datetime) -> tuple[datetime, datetime]:
    """Calculate response and resolution SLA deadlines."""
    config = get_sla_config(priority)
    if not config:
        # Default fallback
        response_hours = 24
        resolution_hours = 72
    else:
        response_hours = config.response_hours
        resolution_hours = config.resolution_hours
    
    response_due = created_at + timedelta(hours=response_hours)
    resolve_due = created_at + timedelta(hours=resolution_hours)
    return response_due, resolve_due


# ========================
# User Functions
# ========================

def get_user(user_id: str) -> Optional[User]:
    """Get a user by ID."""
    return _store["users"].get(user_id)


def get_all_users() -> list[User]:
    """Get all users."""
    return list(_store["users"].values())


# ========================
# Employee Functions
# ========================

def get_employee(employee_id: str) -> Optional[Employee]:
    """Get an employee by ID."""
    return _store["employees"].get(employee_id)


def get_all_employees(search: Optional[str] = None) -> list[Employee]:
    """Get all employees, optionally filtered by search."""
    employees = list(_store["employees"].values())
    
    if search:
        search_lower = search.lower()
        employees = [
            e for e in employees
            if search_lower in e.name.lower()
            or search_lower in e.email.lower()
            or any(search_lower in skill.lower() for skill in e.skills)
        ]
    
    # Calculate stats for each employee
    for emp in employees:
        _calculate_employee_stats(emp)
    
    return employees


def get_employees_brief(search: Optional[str] = None) -> list[EmployeeBrief]:
    """Get brief employee info for assignment UI."""
    employees = get_all_employees(search)
    
    result = []
    for emp in employees:
        leave_info = None
        if emp.availability == AvailabilityStatus.ON_LEAVE and emp.leave_end:
            leave_info = f"On leave until {emp.leave_end}"
        
        result.append(EmployeeBrief(
            id=emp.id,
            name=emp.name,
            initials=_get_initials(emp.name),
            role=emp.role,
            department=emp.department,
            skills=emp.skills,
            active_tickets=emp.active_tickets,
            avg_resolve_time=emp.avg_resolve_time,
            availability=emp.availability,
            leave_info=leave_info,
        ))
    
    return result


def create_employee(data: EmployeeCreate) -> Employee:
    """Create a new employee."""
    now = datetime.now()
    
    # Create user first
    user_id = str(uuid.uuid4())
    user = User(
        id=user_id,
        email=data.email,
        name=data.name,
        created_at=now,
    )
    _store["users"][user_id] = user
    
    # Create employee
    employee_id = str(uuid.uuid4())
    employee = Employee(
        id=employee_id,
        user_id=user_id,
        name=data.name,
        email=data.email,
        role=data.role,
        department=data.department,
        skills=data.skills,
        availability=data.availability,
        leave_start=data.leave_start,
        leave_end=data.leave_end,
        joined_date=data.joined_date,
        active_tickets=0,
        critical_tickets=0,
        resolved_this_month=0,
        avg_resolve_time=0.0,
        created_at=now,
        updated_at=now,
    )
    _store["employees"][employee_id] = employee
    
    return employee


def update_employee(employee_id: str, data: EmployeeUpdate) -> Optional[Employee]:
    """Update an employee."""
    emp = _store["employees"].get(employee_id)
    if not emp:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for key, value in update_data.items():
        setattr(emp, key, value)
    
    emp.updated_at = datetime.now()
    
    # Update corresponding user
    user = _store["users"].get(emp.user_id)
    if user and "name" in update_data:
        user.name = update_data["name"]
    if user and "email" in update_data:
        user.email = update_data["email"]
    
    return emp


def _calculate_employee_stats(emp: Employee) -> None:
    """Calculate employee stats from tickets."""
    active = 0
    critical = 0
    resolved_times = []
    
    for ticket in _store["tickets"].values():
        if ticket.assignee_id == emp.id:
            if ticket.status in [TicketStatus.OPEN, TicketStatus.IN_PROGRESS]:
                active += 1
                if ticket.priority == TicketPriority.CRITICAL:
                    critical += 1
            elif ticket.status == TicketStatus.RESOLVED and ticket.resolved_at:
                # Calculate resolve time
                resolve_time = (ticket.resolved_at - ticket.created_at).total_seconds() / 3600
                resolved_times.append(resolve_time)
    
    emp.active_tickets = active
    emp.critical_tickets = critical
    emp.resolved_this_month = len(resolved_times)
    emp.avg_resolve_time = round(sum(resolved_times) / len(resolved_times), 1) if resolved_times else 0.0


def get_team_stats() -> TeamStats:
    """Get team statistics."""
    employees = list(_store["employees"].values())
    
    available = sum(1 for e in employees if e.availability == AvailabilityStatus.AVAILABLE)
    busy = sum(1 for e in employees if e.availability == AvailabilityStatus.BUSY)
    on_leave = sum(1 for e in employees if e.availability == AvailabilityStatus.ON_LEAVE)
    
    total_tickets = 0
    all_resolve_times = []
    
    for emp in employees:
        _calculate_employee_stats(emp)
        total_tickets += emp.active_tickets
        if emp.avg_resolve_time > 0:
            all_resolve_times.append(emp.avg_resolve_time)
    
    avg_tickets = round(total_tickets / len(employees), 1) if employees else 0
    team_avg = round(sum(all_resolve_times) / len(all_resolve_times), 1) if all_resolve_times else 0
    
    return TeamStats(
        total_employees=len(employees),
        available=available,
        busy=busy,
        on_leave=on_leave,
        avg_tickets_per_person=avg_tickets,
        team_avg_resolve_time=team_avg,
    )


# ========================
# Ticket Functions
# ========================

def get_ticket(ticket_id: str) -> Optional[Ticket]:
    """Get a ticket by ID."""
    return _store["tickets"].get(ticket_id)


def get_ticket_by_number(ticket_number: str) -> Optional[Ticket]:
    """Get a ticket by ticket number."""
    for ticket in _store["tickets"].values():
        if ticket.ticket_number == ticket_number:
            return ticket
    return None


def get_all_tickets(
    status: Optional[TicketStatus] = None,
    priority: Optional[TicketPriority] = None,
    category: Optional[TicketCategory] = None,
    assignee_id: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> tuple[list[TicketBrief], int]:
    """Get filtered and paginated tickets."""
    tickets = list(_store["tickets"].values())
    
    # Apply filters
    if status:
        tickets = [t for t in tickets if t.status == status]
    if priority:
        tickets = [t for t in tickets if t.priority == priority]
    if category:
        tickets = [t for t in tickets if t.category == category]
    if assignee_id:
        tickets = [t for t in tickets if t.assignee_id == assignee_id]
    if search:
        search_lower = search.lower()
        tickets = [
            t for t in tickets
            if search_lower in t.title.lower()
            or search_lower in t.description.lower()
            or search_lower in t.ticket_number.lower()
        ]
    
    # Sort by created_at descending
    tickets.sort(key=lambda t: t.created_at, reverse=True)
    
    total = len(tickets)
    
    # Paginate
    start = (page - 1) * page_size
    end = start + page_size
    tickets = tickets[start:end]
    
    # Convert to brief format
    brief_tickets = []
    for t in tickets:
        brief_tickets.append(TicketBrief(
            id=t.id,
            ticket_number=t.ticket_number,
            title=t.title,
            category=t.category,
            priority=t.priority,
            status=t.status,
            reporter_name=t.reporter_name,
            reported_ago=_relative_time(t.created_at),
            assignee_name=t.assignee_name,
            assignee_initials=t.assignee_initials,
            created_at=t.created_at,
            sla_display=_sla_display(t),
        ))
    
    return brief_tickets, total


def create_ticket(data: TicketCreate) -> Ticket:
    """Create a new ticket."""
    now = datetime.now()
    
    # Generate ticket number
    _store["ticket_sequence"] += 1
    ticket_number = f"#INC-{_store['ticket_sequence']}"
    
    # Get reporter info
    reporter = _store["users"].get(data.reporter_id)
    reporter_name = reporter.name if reporter else "Unknown"
    
    # Calculate SLA deadlines
    response_due, resolve_due = calculate_sla_deadlines(data.priority, now)
    
    ticket_id = str(uuid.uuid4())
    ticket = Ticket(
        id=ticket_id,
        ticket_number=ticket_number,
        title=data.title,
        description=data.description,
        category=data.category,
        priority=data.priority,
        status=TicketStatus.OPEN,
        reporter_id=data.reporter_id,
        reporter_name=reporter_name,
        affected_service=data.affected_service,
        location=data.location,
        contact_email=data.contact_email,
        sla_response_due=response_due,
        sla_resolve_due=resolve_due,
        created_at=now,
        updated_at=now,
    )
    _store["tickets"][ticket_id] = ticket
    
    # Log activity
    _add_activity(
        ticket_id=ticket_id,
        actor_id=data.reporter_id,
        actor_name=reporter_name,
        action_type=ActivityType.CREATED,
        details=f"Ticket created: {data.title}",
    )
    
    return ticket


def update_ticket(ticket_id: str, data: TicketUpdate, actor_id: str = "system") -> Optional[Ticket]:
    """Update a ticket."""
    ticket = _store["tickets"].get(ticket_id)
    if not ticket:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    old_status = ticket.status
    old_assignee = ticket.assignee_id
    
    for key, value in update_data.items():
        setattr(ticket, key, value)
    
    ticket.updated_at = datetime.now()
    
    # Update assignee info
    if "assignee_id" in update_data and update_data["assignee_id"]:
        emp = _store["employees"].get(update_data["assignee_id"])
        if emp:
            ticket.assignee_name = emp.name
            ticket.assignee_initials = _get_initials(emp.name)
    
    # Handle status changes
    if "status" in update_data:
        if update_data["status"] == TicketStatus.RESOLVED:
            ticket.resolved_at = datetime.now()
            ticket.sla_resolve_met = ticket.resolved_at <= ticket.sla_resolve_due
        elif update_data["status"] == TicketStatus.CLOSED:
            ticket.closed_at = datetime.now()
        elif old_status == TicketStatus.RESOLVED and update_data["status"] == TicketStatus.OPEN:
            ticket.reopened_count += 1
    
    # Get actor name
    actor_name = "System"
    user = _store["users"].get(actor_id)
    if user:
        actor_name = user.name
    
    # Log activity
    if "status" in update_data and update_data["status"] != old_status:
        _add_activity(
            ticket_id=ticket_id,
            actor_id=actor_id,
            actor_name=actor_name,
            action_type=ActivityType.STATUS_CHANGED,
            details=f"Status changed to {update_data['status'].value}",
        )
    
    if "assignee_id" in update_data and update_data["assignee_id"] != old_assignee:
        _add_activity(
            ticket_id=ticket_id,
            actor_id=actor_id,
            actor_name=actor_name,
            action_type=ActivityType.ASSIGNED,
            details=f"Ticket assigned to {ticket.assignee_name}",
        )
    
    return ticket


def assign_ticket(ticket_id: str, data: TicketAssign, actor_id: str) -> Optional[Ticket]:
    """Assign a ticket to an employee."""
    ticket = _store["tickets"].get(ticket_id)
    if not ticket:
        return None
    
    emp = _store["employees"].get(data.assignee_id)
    if not emp:
        return None
    
    # Get actor name
    actor_name = "Admin"
    user = _store["users"].get(actor_id)
    if user:
        actor_name = user.name
    
    ticket.assignee_id = data.assignee_id
    ticket.assignee_name = emp.name
    ticket.assignee_initials = _get_initials(emp.name)
    
    if data.status:
        ticket.status = data.status
    
    if data.sla_override:
        ticket.sla_resolve_due = data.sla_override
        _add_activity(
            ticket_id=ticket_id,
            actor_id=actor_id,
            actor_name=actor_name,
            action_type=ActivityType.SLA_OVERRIDDEN,
            details=f"SLA deadline overridden to {data.sla_override}",
        )
    
    ticket.updated_at = datetime.now()
    
    _add_activity(
        ticket_id=ticket_id,
        actor_id=actor_id,
        actor_name=actor_name,
        action_type=ActivityType.ASSIGNED,
        details=f"{actor_name} assigned ticket to {emp.name}",
    )
    
    if data.internal_note:
        add_internal_note(ticket_id, actor_id, data.internal_note)
    
    return ticket


def get_ticket_summary() -> dict:
    """Get summary counts of tickets."""
    tickets = list(_store["tickets"].values())
    now = datetime.now()
    
    total = len(tickets)
    open_count = sum(1 for t in tickets if t.status == TicketStatus.OPEN)
    in_progress = sum(1 for t in tickets if t.status == TicketStatus.IN_PROGRESS)
    resolved = sum(1 for t in tickets if t.status == TicketStatus.RESOLVED)
    critical = sum(1 for t in tickets if t.priority == TicketPriority.CRITICAL and t.status not in [TicketStatus.RESOLVED, TicketStatus.CLOSED])
    
    # SLA breached
    breached = sum(
        1 for t in tickets
        if t.status not in [TicketStatus.RESOLVED, TicketStatus.CLOSED]
        and t.sla_resolve_due < now
    )
    
    return {
        "total": total,
        "open": open_count,
        "in_progress": in_progress,
        "resolved": resolved,
        "critical": critical,
        "sla_breached": breached,
    }


# ========================
# Activity Functions
# ========================

def _add_activity(
    ticket_id: str,
    actor_id: str,
    actor_name: str,
    action_type: ActivityType,
    details: str,
) -> Activity:
    """Add an activity log entry."""
    activity_id = str(uuid.uuid4())
    activity = Activity(
        id=activity_id,
        ticket_id=ticket_id,
        actor_id=actor_id,
        actor_name=actor_name,
        action_type=action_type,
        details=details,
        created_at=datetime.now(),
    )
    _store["activities"][activity_id] = activity
    return activity


def get_ticket_activities(ticket_id: str) -> list[Activity]:
    """Get all activities for a ticket."""
    activities = [
        a for a in _store["activities"].values()
        if a.ticket_id == ticket_id
    ]
    activities.sort(key=lambda a: a.created_at, reverse=True)
    return activities


# ========================
# Internal Note Functions
# ========================

def add_internal_note(ticket_id: str, author_id: str, content: str) -> InternalNote:
    """Add an internal note to a ticket."""
    author = _store["users"].get(author_id)
    author_name = author.name if author else "Unknown"
    
    note_id = str(uuid.uuid4())
    note = InternalNote(
        id=note_id,
        ticket_id=ticket_id,
        author_id=author_id,
        author_name=author_name,
        content=content,
        created_at=datetime.now(),
    )
    _store["internal_notes"][note_id] = note
    
    _add_activity(
        ticket_id=ticket_id,
        actor_id=author_id,
        actor_name=author_name,
        action_type=ActivityType.NOTE_ADDED,
        details=f'{author_name} added: "{content[:50]}..."' if len(content) > 50 else f'{author_name} added: "{content}"',
    )
    
    return note


def get_ticket_notes(ticket_id: str) -> list[InternalNote]:
    """Get all internal notes for a ticket."""
    notes = [
        n for n in _store["internal_notes"].values()
        if n.ticket_id == ticket_id
    ]
    notes.sort(key=lambda n: n.created_at, reverse=True)
    return notes


# ========================
# Dashboard Functions
# ========================

def get_dashboard_summary() -> DashboardSummary:
    """Get dashboard KPI summary."""
    tickets = list(_store["tickets"].values())
    now = datetime.now()
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    
    total = len(tickets)
    open_count = sum(1 for t in tickets if t.status == TicketStatus.OPEN)
    in_progress = sum(1 for t in tickets if t.status == TicketStatus.IN_PROGRESS)
    
    # Resolved today
    resolved_today = sum(
        1 for t in tickets
        if t.status == TicketStatus.RESOLVED
        and t.resolved_at
        and t.resolved_at >= today_start
    )
    
    # SLA breached
    breached = sum(
        1 for t in tickets
        if t.status not in [TicketStatus.RESOLVED, TicketStatus.CLOSED]
        and t.sla_resolve_due < now
    )
    
    # Average resolve time
    resolve_times = []
    for t in tickets:
        if t.status == TicketStatus.RESOLVED and t.resolved_at:
            hours = (t.resolved_at - t.created_at).total_seconds() / 3600
            resolve_times.append(hours)
    
    avg_resolve = round(sum(resolve_times) / len(resolve_times), 1) if resolve_times else 0.0
    
    return DashboardSummary(
        total_tickets=total,
        open_tickets=open_count,
        in_progress_tickets=in_progress,
        resolved_today=resolved_today,
        sla_breached=breached,
        avg_resolve_time=avg_resolve,
        last_updated=now,
    )


def get_status_distribution() -> list[StatusDistribution]:
    """Get ticket distribution by status."""
    tickets = list(_store["tickets"].values())
    
    counts = {}
    for status in TicketStatus:
        counts[status] = sum(1 for t in tickets if t.status == status)
    
    return [
        StatusDistribution(status=status, count=count)
        for status, count in counts.items()
    ]


def get_priority_distribution() -> list[PriorityDistribution]:
    """Get ticket distribution by priority."""
    tickets = list(_store["tickets"].values())
    
    counts = {}
    for priority in TicketPriority:
        counts[priority] = sum(1 for t in tickets if t.priority == priority)
    
    return [
        PriorityDistribution(priority=priority, count=count)
        for priority, count in counts.items()
    ]


def get_top_categories() -> list[CategoryCount]:
    """Get top categories by ticket count."""
    tickets = list(_store["tickets"].values())
    
    category_icons = {
        TicketCategory.INFRASTRUCTURE: "🖥",
        TicketCategory.NETWORK: "🌐",
        TicketCategory.SOFTWARE: "💻",
        TicketCategory.HARDWARE: "🖨",
        TicketCategory.ONBOARDING: "👤",
        TicketCategory.FACILITIES: "🏢",
        TicketCategory.EMAIL_COMMS: "📧",
    }
    
    counts = {}
    for cat in TicketCategory:
        counts[cat] = sum(1 for t in tickets if t.category == cat)
    
    result = [
        CategoryCount(category=cat, count=count, icon=category_icons.get(cat, "📋"))
        for cat, count in counts.items()
        if count > 0
    ]
    result.sort(key=lambda c: c.count, reverse=True)
    return result[:4]


def get_employee_workload() -> list[EmployeeWorkload]:
    """Get employee workload summary."""
    employees = list(_store["employees"].values())
    tickets = list(_store["tickets"].values())
    
    result = []
    for emp in employees:
        emp_tickets = [t for t in tickets if t.assignee_id == emp.id]
        
        workload = EmployeeWorkload(
            id=emp.id,
            name=emp.name,
            initials=_get_initials(emp.name),
            open_tickets=sum(1 for t in emp_tickets if t.status == TicketStatus.OPEN),
            in_progress_tickets=sum(1 for t in emp_tickets if t.status == TicketStatus.IN_PROGRESS),
            resolved_tickets=sum(1 for t in emp_tickets if t.status == TicketStatus.RESOLVED),
            availability=emp.availability,
        )
        result.append(workload)
    
    return result


def get_sla_health() -> SLAHealth:
    """Get SLA health metrics."""
    tickets = [
        t for t in _store["tickets"].values()
        if t.status not in [TicketStatus.CLOSED]
    ]
    
    if not tickets:
        return SLAHealth(within_sla_percent=100.0, at_risk_percent=0.0, breached_percent=0.0)
    
    now = datetime.now()
    within_sla = 0
    at_risk = 0
    breached = 0
    
    for t in tickets:
        time_left = (t.sla_resolve_due - now).total_seconds() / 3600
        
        if t.status == TicketStatus.RESOLVED:
            if t.sla_resolve_met:
                within_sla += 1
            else:
                breached += 1
        elif time_left < 0:
            breached += 1
        elif time_left <= 2:
            at_risk += 1
        else:
            within_sla += 1
    
    total = len(tickets)
    return SLAHealth(
        within_sla_percent=round(within_sla / total * 100, 0),
        at_risk_percent=round(at_risk / total * 100, 0),
        breached_percent=round(breached / total * 100, 0),
    )


def get_breached_tickets() -> list[BreachedTicket]:
    """Get list of breached tickets."""
    now = datetime.now()
    tickets = [
        t for t in _store["tickets"].values()
        if t.status not in [TicketStatus.RESOLVED, TicketStatus.CLOSED]
        and t.sla_resolve_due < now
    ]
    
    result = []
    for t in tickets:
        overdue = (now - t.sla_resolve_due).total_seconds() / 3600
        result.append(BreachedTicket(
            id=t.id,
            ticket_number=t.ticket_number,
            title=t.title,
            assignee_name=t.assignee_name,
            overdue_hours=round(overdue, 1),
        ))
    
    result.sort(key=lambda b: b.overdue_hours, reverse=True)
    return result


# ========================
# Reports Functions
# ========================

def get_monthly_summary(period: str) -> MonthlySummary:
    """Get monthly summary for reports."""
    tickets = list(_store["tickets"].values())
    
    total = len(tickets)
    resolved = sum(1 for t in tickets if t.status in [TicketStatus.RESOLVED, TicketStatus.CLOSED])
    
    # SLA met
    resolved_tickets = [t for t in tickets if t.status in [TicketStatus.RESOLVED, TicketStatus.CLOSED]]
    sla_met = sum(1 for t in resolved_tickets if t.sla_resolve_met) if resolved_tickets else 0
    sla_percent = round(sla_met / len(resolved_tickets) * 100, 0) if resolved_tickets else 0
    
    # Avg resolve time
    resolve_times = []
    for t in tickets:
        if t.resolved_at:
            hours = (t.resolved_at - t.created_at).total_seconds() / 3600
            resolve_times.append(hours)
    avg_resolve = round(sum(resolve_times) / len(resolve_times), 1) if resolve_times else 0
    
    reopened = sum(t.reopened_count for t in tickets)
    
    return MonthlySummary(
        period=period,
        total_tickets=total,
        resolved=resolved,
        sla_met_percent=sla_percent,
        avg_resolve_time=avg_resolve,
        reopened=reopened,
        csat_score=4.6,  # Mock value
    )


def get_daily_volume(period: str) -> list[DailyVolume]:
    """Get daily ticket volume for the period."""
    # Generate mock data for the month
    result = []
    for day in range(1, 22):
        count = 5 + (day % 7) * 2 + (1 if day == 19 else 0) * 5
        is_spike = day == 19
        result.append(DailyVolume(
            date=f"{day}",
            count=count,
            is_spike=is_spike,
        ))
    return result


def get_category_distribution() -> list[CategoryDistribution]:
    """Get ticket distribution by category."""
    tickets = list(_store["tickets"].values())
    
    counts = {}
    for cat in TicketCategory:
        counts[cat] = sum(1 for t in tickets if t.category == cat)
    
    result = [
        CategoryDistribution(category=cat, count=count)
        for cat, count in counts.items()
    ]
    result.sort(key=lambda c: c.count, reverse=True)
    return result


def get_employee_performance() -> list[EmployeePerformance]:
    """Get employee performance data."""
    employees = list(_store["employees"].values())
    tickets = list(_store["tickets"].values())
    
    result = []
    for emp in employees:
        emp_tickets = [t for t in tickets if t.assignee_id == emp.id]
        resolved = [t for t in emp_tickets if t.status in [TicketStatus.RESOLVED, TicketStatus.CLOSED]]
        
        # Calculate SLA %
        sla_met = sum(1 for t in resolved if t.sla_resolve_met) if resolved else 0
        sla_percent = round(sla_met / len(resolved) * 100, 0) if resolved else 0
        
        # Calculate avg resolve time
        resolve_times = []
        for t in resolved:
            if t.resolved_at:
                hours = (t.resolved_at - t.created_at).total_seconds() / 3600
                resolve_times.append(hours)
        avg_resolve = round(sum(resolve_times) / len(resolve_times), 1) if resolve_times else 0
        
        result.append(EmployeePerformance(
            id=emp.id,
            name=emp.name,
            initials=_get_initials(emp.name),
            resolved=len(resolved),
            sla_percent=sla_percent,
            avg_resolve_time=avg_resolve,
        ))
    
    result.sort(key=lambda e: e.resolved, reverse=True)
    return result


def get_weekly_resolution() -> list[WeeklyResolution]:
    """Get weekly resolution time trend."""
    return [
        WeeklyResolution(week="W1", avg_hours=4.1),
        WeeklyResolution(week="W2", avg_hours=3.8),
        WeeklyResolution(week="W3", avg_hours=3.5),
        WeeklyResolution(week="W4", avg_hours=3.2),
    ]


def get_sla_compliance() -> list[SLACompliance]:
    """Get SLA compliance by priority."""
    configs = list(_store["sla_configs"].values())
    tickets = list(_store["tickets"].values())
    
    result = []
    for config in configs:
        priority_tickets = [
            t for t in tickets
            if t.priority == config.priority
            and t.status in [TicketStatus.RESOLVED, TicketStatus.CLOSED]
            and t.resolved_at
        ]
        
        if priority_tickets:
            actual_times = [(t.resolved_at - t.created_at).total_seconds() / 3600 for t in priority_tickets]
            actual_avg = round(sum(actual_times) / len(actual_times), 1)
        else:
            actual_avg = config.resolution_hours * 0.8  # Mock value
        
        result.append(SLACompliance(
            priority=config.priority,
            target_hours=config.resolution_hours,
            actual_hours=actual_avg,
        ))
    
    # Sort by priority
    priority_order = [TicketPriority.CRITICAL, TicketPriority.HIGH, TicketPriority.MEDIUM, TicketPriority.LOW]
    result.sort(key=lambda c: priority_order.index(c.priority))
    
    return result


# ========================
# Seed Data
# ========================

def _seed() -> None:
    """Seed the database with initial data."""
    if _store["users"]:
        return  # Already seeded
    
    now = datetime.now()
    
    # SLA Configs
    sla_data = [
        (TicketPriority.CRITICAL, 4, 8),
        (TicketPriority.HIGH, 8, 24),
        (TicketPriority.MEDIUM, 24, 48),
        (TicketPriority.LOW, 48, 72),
    ]
    
    for priority, response, resolution in sla_data:
        sla_id = str(uuid.uuid4())
        _store["sla_configs"][priority.value] = SLAConfig(
            id=sla_id,
            priority=priority,
            response_hours=response,
            resolution_hours=resolution,
        )
    
    # Users (reporters)
    users_data = [
        ("Sarah Lin", "sarah@company.com"),
        ("Mike K.", "mike@company.com"),
        ("Anna N.", "anna.n@company.com"),
        ("Carlos B.", "carlos@company.com"),
        ("HR Team", "hr@company.com"),
        ("Design Team", "design@company.com"),
        ("Ryan T.", "ryan.t@company.com"),
        ("Laura W.", "laura@company.com"),
        ("Admin", "admin@desk.com"),
    ]
    
    user_ids = {}
    for name, email in users_data:
        user_id = str(uuid.uuid4())
        _store["users"][user_id] = User(
            id=user_id,
            email=email,
            name=name,
            created_at=now - timedelta(days=30),
        )
        user_ids[email] = user_id
    
    # Employees
    employees_data = [
        ("James Dornan", "james@company.com", EmployeeRole.SENIOR_ENGINEER, "Infrastructure", ["Linux/Unix", "Networking", "AWS"], AvailabilityStatus.AVAILABLE, "Jul 2022", None, None),
        ("Kira P.", "kira@company.com", EmployeeRole.MID_ENGINEER, "Network & Security", ["Cisco/VPN", "Firewalls"], AvailabilityStatus.BUSY, "Mar 2023", None, None),
        ("Sara Patel", "sara@company.com", EmployeeRole.JUNIOR_ENGINEER, "Software Support", ["Windows", "Office365"], AvailabilityStatus.AVAILABLE, "Jan 2024", None, None),
        ("Ryan Torres", "ryan@company.com", EmployeeRole.SENIOR_ENGINEER, "Hardware", ["Printers", "Servers"], AvailabilityStatus.ON_LEAVE, "Aug 2021", "Jul 22", "Jul 25"),
        ("Anna Nguyen", "anna@company.com", EmployeeRole.MID_ENGINEER, "DevOps", ["Docker", "Kubernetes", "CI/CD"], AvailabilityStatus.AVAILABLE, "Sep 2023", None, None),
    ]
    
    employee_ids = {}
    for name, email, role, dept, skills, avail, joined, leave_start, leave_end in employees_data:
        emp = create_employee(EmployeeCreate(
            name=name,
            email=email,
            role=role,
            department=dept,
            skills=skills,
            availability=avail,
            leave_start=leave_start,
            leave_end=leave_end,
            joined_date=joined,
        ))
        employee_ids[email] = emp.id
    
    # Tickets
    tickets_data = [
        ("#INC-1042", "Production server down — all services affected", TicketCategory.INFRASTRUCTURE, TicketPriority.CRITICAL, TicketStatus.IN_PROGRESS, "sarah@company.com", "james@company.com", "Web Application, API", "Engineering — Floor 4", 2),
        ("#INC-1041", "Unable to access email — entire HR department", TicketCategory.EMAIL_COMMS, TicketPriority.HIGH, TicketStatus.OPEN, "mike@company.com", None, None, None, 3),
        ("#INC-1040", "VPN disconnects every 30 minutes", TicketCategory.NETWORK, TicketPriority.MEDIUM, TicketStatus.IN_PROGRESS, "anna.n@company.com", "kira@company.com", None, None, 5),
        ("#INC-1039", "Printer on floor 3 not responding", TicketCategory.HARDWARE, TicketPriority.MEDIUM, TicketStatus.OPEN, "carlos@company.com", "sara@company.com", None, None, 24),
        ("#INC-1038", "New employee laptop setup request", TicketCategory.ONBOARDING, TicketPriority.LOW, TicketStatus.OPEN, "hr@company.com", None, None, None, 26),
        ("#INC-1037", "Software license renewal — Adobe Suite", TicketCategory.SOFTWARE, TicketPriority.HIGH, TicketStatus.IN_PROGRESS, "design@company.com", "james@company.com", None, None, 48),
        ("#INC-1036", "Monitor flickering — Desk 24B", TicketCategory.HARDWARE, TicketPriority.LOW, TicketStatus.RESOLVED, "ryan.t@company.com", "kira@company.com", None, None, 72),
        ("#INC-1035", "Meeting room booking system error", TicketCategory.FACILITIES, TicketPriority.MEDIUM, TicketStatus.CLOSED, "laura@company.com", "sara@company.com", None, None, 96),
    ]
    
    for ticket_num, title, category, priority, status, reporter_email, assignee_email, affected, location, hours_ago in tickets_data:
        reporter_id = user_ids.get(reporter_email)
        assignee_id = employee_ids.get(assignee_email) if assignee_email else None
        
        created_at = now - timedelta(hours=hours_ago)
        response_due, resolve_due = calculate_sla_deadlines(priority, created_at)
        
        reporter = _store["users"].get(reporter_id)
        reporter_name = reporter.name if reporter else "Unknown"
        
        assignee_name = None
        assignee_initials = None
        if assignee_id:
            emp = _store["employees"].get(assignee_id)
            if emp:
                assignee_name = emp.name
                assignee_initials = _get_initials(emp.name)
        
        resolved_at = None
        sla_resolve_met = None
        closed_at = None
        
        if status == TicketStatus.RESOLVED:
            resolved_at = created_at + timedelta(hours=2)
            sla_resolve_met = resolved_at <= resolve_due
        elif status == TicketStatus.CLOSED:
            resolved_at = created_at + timedelta(hours=3)
            closed_at = created_at + timedelta(hours=4)
            sla_resolve_met = resolved_at <= resolve_due
        
        # Override sequence
        seq_num = int(ticket_num.split("-")[1])
        
        ticket_id = str(uuid.uuid4())
        ticket = Ticket(
            id=ticket_id,
            ticket_number=ticket_num,
            title=title,
            description=f"Description for {title}. This is a detailed description of the issue.",
            category=category,
            priority=priority,
            status=status,
            reporter_id=reporter_id,
            reporter_name=reporter_name,
            assignee_id=assignee_id,
            assignee_name=assignee_name,
            assignee_initials=assignee_initials,
            affected_service=affected,
            location=location,
            sla_response_due=response_due,
            sla_resolve_due=resolve_due,
            sla_resolve_met=sla_resolve_met,
            resolved_at=resolved_at,
            closed_at=closed_at,
            created_at=created_at,
            updated_at=now,
        )
        _store["tickets"][ticket_id] = ticket
        
        # Add some activities
        _add_activity(
            ticket_id=ticket_id,
            actor_id=reporter_id,
            actor_name=reporter_name,
            action_type=ActivityType.CREATED,
            details=f"Ticket created: {title}",
        )
        
        if assignee_id:
            admin_id = user_ids.get("admin@desk.com")
            _add_activity(
                ticket_id=ticket_id,
                actor_id=admin_id,
                actor_name="Admin",
                action_type=ActivityType.ASSIGNED,
                details=f"Admin assigned ticket to {assignee_name}",
            )
    
    # Update sequence to avoid conflicts
    _store["ticket_sequence"] = 1042


# Run seed on module import
_seed()
