"""In-memory store and CRUD operations for AIRE Worklist."""

import uuid
from datetime import datetime, timedelta
from typing import Optional

from src.schemas import (
    Activity,
    ActivityCreate,
    ActivityType,
    AvailabilityStatus,
    BreachedTicket,
    Category,
    CategoryCount,
    DailyCount,
    DashboardSummary,
    Employee,
    EmployeeCreate,
    EmployeeLevel,
    EmployeePerformance,
    EmployeeRole,
    EmployeeUpdate,
    EmployeeWithStats,
    EmployeeWorkload,
    MonthlyReport,
    NoteCreate,
    Priority,
    PriorityLevel,
    SLACompliance,
    SLAHealth,
    Ticket,
    TicketCreate,
    TicketStatus,
    TicketUpdate,
    TicketWithDetails,
    WeeklyTrend,
)

# In-memory store
_store: dict = {
    "categories": {},
    "priorities": {},
    "employees": {},
    "tickets": {},
    "activities": {},
}

# Priority SLA targets in hours
PRIORITY_SLA = {
    PriorityLevel.CRITICAL: {"response": 4, "resolution": 8},
    PriorityLevel.HIGH: {"response": 8, "resolution": 24},
    PriorityLevel.MEDIUM: {"response": 24, "resolution": 48},
    PriorityLevel.LOW: {"response": 48, "resolution": 72},
}


def _gen_id() -> str:
    return str(uuid.uuid4())


def _now_iso() -> str:
    return datetime.now().isoformat()


def _parse_iso(iso_str: str) -> datetime:
    return datetime.fromisoformat(iso_str.replace("Z", "+00:00"))


def _calc_sla_deadline(priority: PriorityLevel, created_at: str) -> str:
    created = _parse_iso(created_at)
    hours = PRIORITY_SLA[priority]["resolution"]
    return (created + timedelta(hours=hours)).isoformat()


def _calc_sla_status(ticket: Ticket) -> tuple[str, bool]:
    """Returns (status_text, is_at_risk)."""
    if ticket.status == TicketStatus.CLOSED:
        return "Closed", False
    if ticket.status == TicketStatus.RESOLVED:
        return "✓ Done", False

    deadline_str = ticket.sla_due_override or ticket.sla_deadline
    deadline = _parse_iso(deadline_str)
    now = datetime.now()
    diff = deadline - now

    if diff.total_seconds() < 0:
        hours_overdue = abs(diff.total_seconds()) / 3600
        if hours_overdue < 1:
            return f"{int(hours_overdue * 60)}m overdue", True
        return f"{hours_overdue:.0f}h overdue", True

    hours_left = diff.total_seconds() / 3600
    at_risk = hours_left <= 2

    if hours_left < 1:
        return f"⚠ {int(hours_left * 60)}m left", at_risk
    elif hours_left < 24:
        return f"{'⚠ ' if at_risk else ''}{hours_left:.0f}h left", at_risk
    else:
        days = int(hours_left / 24)
        return f"{days}d left", False


# Categories CRUD
def get_categories() -> list[Category]:
    return list(_store["categories"].values())


def get_category(category_id: str) -> Optional[Category]:
    return _store["categories"].get(category_id)


# Priorities CRUD
def get_priorities() -> list[Priority]:
    return list(_store["priorities"].values())


def get_priority(priority_name: PriorityLevel) -> Optional[Priority]:
    for p in _store["priorities"].values():
        if p.name == priority_name:
            return p
    return None


# Employees CRUD
def get_employees(search: Optional[str] = None) -> list[Employee]:
    employees = list(_store["employees"].values())
    if search:
        search_lower = search.lower()
        employees = [
            e for e in employees
            if search_lower in e.name.lower()
            or search_lower in e.email.lower()
            or any(search_lower in skill.lower() for skill in e.skills)
            or search_lower in e.role.specialty.lower()
        ]
    return employees


def get_employee(employee_id: str) -> Optional[Employee]:
    return _store["employees"].get(employee_id)


def create_employee(data: EmployeeCreate) -> Employee:
    emp_id = _gen_id()
    employee = Employee(
        id=emp_id,
        join_date=_now_iso()[:10],
        **data.model_dump(),
    )
    _store["employees"][emp_id] = employee
    return employee


def update_employee(employee_id: str, data: EmployeeUpdate) -> Optional[Employee]:
    employee = _store["employees"].get(employee_id)
    if not employee:
        return None
    update_data = data.model_dump(exclude_unset=True)
    updated = employee.model_copy(update=update_data)
    _store["employees"][employee_id] = updated
    return updated


def get_employee_workload(employee_id: str) -> Optional[EmployeeWorkload]:
    employee = _store["employees"].get(employee_id)
    if not employee:
        return None

    tickets = [t for t in _store["tickets"].values() if t.assignee_id == employee_id]
    open_count = sum(1 for t in tickets if t.status == TicketStatus.OPEN)
    in_progress = sum(1 for t in tickets if t.status == TicketStatus.IN_PROGRESS)
    resolved = sum(1 for t in tickets if t.status == TicketStatus.RESOLVED)
    critical = sum(1 for t in tickets if t.priority == PriorityLevel.CRITICAL and t.status not in [TicketStatus.RESOLVED, TicketStatus.CLOSED])

    return EmployeeWorkload(
        employee_id=employee_id,
        open_tickets=open_count,
        in_progress_tickets=in_progress,
        resolved_tickets=resolved,
        avg_resolve_time=2.5,  # Mock
        critical_count=critical,
    )


def get_employees_with_stats() -> list[EmployeeWithStats]:
    result = []
    for emp in _store["employees"].values():
        tickets = [t for t in _store["tickets"].values() if t.assignee_id == emp.id]
        active = sum(1 for t in tickets if t.status in [TicketStatus.OPEN, TicketStatus.IN_PROGRESS])
        critical = sum(1 for t in tickets if t.priority == PriorityLevel.CRITICAL and t.status not in [TicketStatus.RESOLVED, TicketStatus.CLOSED])
        resolved = sum(1 for t in tickets if t.status in [TicketStatus.RESOLVED, TicketStatus.CLOSED])

        # Mock avg resolve time based on employee
        avg_times = {"James Dornan": 2.4, "Kira P.": 3.1, "Sara Patel": 4.8, "Ryan Torres": 2.9, "Anna Nguyen": 2.8}
        avg_time = avg_times.get(emp.name, 3.0)

        result.append(EmployeeWithStats(
            **emp.model_dump(),
            active_tickets=active,
            critical_count=critical,
            resolved_this_month=resolved,
            avg_resolve_time=avg_time,
        ))
    return result


# Tickets CRUD
def get_tickets(
    status: Optional[TicketStatus] = None,
    priority: Optional[PriorityLevel] = None,
    category_id: Optional[str] = None,
    assignee_id: Optional[str] = None,
    search: Optional[str] = None,
) -> list[TicketWithDetails]:
    tickets = list(_store["tickets"].values())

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
        ]

    # Sort by created_at descending
    tickets.sort(key=lambda t: t.created_at, reverse=True)

    # Enrich with details
    result = []
    for t in tickets:
        category = _store["categories"].get(t.category_id)
        assignee = _store["employees"].get(t.assignee_id) if t.assignee_id else None
        sla_status, at_risk = _calc_sla_status(t)

        result.append(TicketWithDetails(
            **t.model_dump(),
            category_name=category.name if category else "Unknown",
            assignee_name=assignee.name if assignee else None,
            assignee_initials=assignee.initials if assignee else None,
            assignee_avatar_color=assignee.avatar_color if assignee else None,
            sla_status=sla_status,
            sla_at_risk=at_risk,
        ))

    return result


def get_ticket(ticket_id: str) -> Optional[TicketWithDetails]:
    ticket = _store["tickets"].get(ticket_id)
    if not ticket:
        return None

    category = _store["categories"].get(ticket.category_id)
    assignee = _store["employees"].get(ticket.assignee_id) if ticket.assignee_id else None
    sla_status, at_risk = _calc_sla_status(ticket)

    return TicketWithDetails(
        **ticket.model_dump(),
        category_name=category.name if category else "Unknown",
        assignee_name=assignee.name if assignee else None,
        assignee_initials=assignee.initials if assignee else None,
        assignee_avatar_color=assignee.avatar_color if assignee else None,
        sla_status=sla_status,
        sla_at_risk=at_risk,
    )


def create_ticket(data: TicketCreate) -> Ticket:
    # Generate ticket ID like #INC-1043
    existing_ids = [int(t.id.split("-")[1]) for t in _store["tickets"].values() if "-" in t.id]
    next_num = max(existing_ids, default=1000) + 1
    ticket_id = f"#INC-{next_num}"

    created_at = _now_iso()
    sla_deadline = _calc_sla_deadline(data.priority, created_at)

    ticket = Ticket(
        id=ticket_id,
        created_at=created_at,
        updated_at=created_at,
        sla_deadline=sla_deadline,
        **data.model_dump(),
    )
    _store["tickets"][ticket_id] = ticket

    # Add creation activity
    create_activity(ActivityCreate(
        ticket_id=ticket_id,
        type=ActivityType.CREATED,
        description=f"Ticket created by {data.reported_by_name}",
        actor_name=data.reported_by_name,
    ))

    return ticket


def update_ticket(ticket_id: str, data: TicketUpdate) -> Optional[Ticket]:
    ticket = _store["tickets"].get(ticket_id)
    if not ticket:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # Handle priority change -> recalc SLA
    if "priority" in update_data and update_data["priority"] != ticket.priority:
        update_data["sla_deadline"] = _calc_sla_deadline(update_data["priority"], ticket.created_at)

    update_data["updated_at"] = _now_iso()
    updated = ticket.model_copy(update=update_data)
    _store["tickets"][ticket_id] = updated
    return updated


# Activities CRUD
def get_activities(ticket_id: str) -> list[Activity]:
    activities = [a for a in _store["activities"].values() if a.ticket_id == ticket_id]
    activities.sort(key=lambda a: a.timestamp)
    return activities


def create_activity(data: ActivityCreate) -> Activity:
    activity_id = _gen_id()
    activity = Activity(
        id=activity_id,
        timestamp=_now_iso(),
        **data.model_dump(),
    )
    _store["activities"][activity_id] = activity
    return activity


def add_note(ticket_id: str, data: NoteCreate) -> Activity:
    return create_activity(ActivityCreate(
        ticket_id=ticket_id,
        type=ActivityType.NOTE_ADDED,
        description=data.content,
        actor_id=data.actor_id,
        actor_name=data.actor_name,
    ))


# Dashboard
def get_dashboard_summary() -> DashboardSummary:
    tickets = list(_store["tickets"].values())
    now = datetime.now()

    total = len(tickets)
    open_count = sum(1 for t in tickets if t.status == TicketStatus.OPEN)
    in_progress = sum(1 for t in tickets if t.status == TicketStatus.IN_PROGRESS)

    # Resolved today
    today_str = now.strftime("%Y-%m-%d")
    resolved_today = sum(
        1 for t in tickets
        if t.status == TicketStatus.RESOLVED and t.updated_at.startswith(today_str)
    )

    # SLA breached (overdue)
    breached = 0
    for t in tickets:
        if t.status in [TicketStatus.RESOLVED, TicketStatus.CLOSED]:
            continue
        deadline = _parse_iso(t.sla_due_override or t.sla_deadline)
        if now > deadline:
            breached += 1

    return DashboardSummary(
        total_tickets=total,
        open_count=open_count,
        in_progress_count=in_progress,
        resolved_today=resolved_today,
        sla_breached=breached,
        avg_resolve_time=3.2,  # Mock
        last_updated=_now_iso(),
    )


def get_sla_health() -> SLAHealth:
    tickets = list(_store["tickets"].values())
    if not tickets:
        return SLAHealth(within_sla_percent=100, at_risk_percent=0, breached_percent=0)

    now = datetime.now()
    within = 0
    at_risk = 0
    breached = 0

    for t in tickets:
        if t.status in [TicketStatus.RESOLVED, TicketStatus.CLOSED]:
            within += 1
            continue

        deadline = _parse_iso(t.sla_due_override or t.sla_deadline)
        diff = (deadline - now).total_seconds() / 3600

        if diff < 0:
            breached += 1
        elif diff <= 2:
            at_risk += 1
        else:
            within += 1

    total = len(tickets)
    return SLAHealth(
        within_sla_percent=round(within / total * 100),
        at_risk_percent=round(at_risk / total * 100),
        breached_percent=round(breached / total * 100),
    )


def get_breached_tickets() -> list[BreachedTicket]:
    tickets = list(_store["tickets"].values())
    now = datetime.now()
    result = []

    for t in tickets:
        if t.status in [TicketStatus.RESOLVED, TicketStatus.CLOSED]:
            continue

        deadline = _parse_iso(t.sla_due_override or t.sla_deadline)
        if now > deadline:
            hours_over = (now - deadline).total_seconds() / 3600
            assignee = _store["employees"].get(t.assignee_id) if t.assignee_id else None
            result.append(BreachedTicket(
                ticket_id=t.id,
                title=t.title,
                assignee_name=assignee.name if assignee else None,
                overdue_hours=round(hours_over, 1),
            ))

    result.sort(key=lambda x: x.overdue_hours, reverse=True)
    return result


# Reports
def get_monthly_report(month: str) -> MonthlyReport:
    # month format: "Jul 2026" or "2026-07"
    # For demo, return mock data
    return MonthlyReport(
        period=month,
        total_tickets=186,
        resolved=162,
        sla_met_percent=87.0,
        avg_resolve_time=3.2,
        reopened=8,
        csat_score=4.6,
        tickets_by_category=[
            CategoryCount(category_id="cat-1", category_name="Infrastructure", count=42),
            CategoryCount(category_id="cat-2", category_name="Network", count=35),
            CategoryCount(category_id="cat-3", category_name="Software", count=31),
            CategoryCount(category_id="cat-4", category_name="Hardware", count=25),
            CategoryCount(category_id="cat-5", category_name="Onboarding", count=18),
            CategoryCount(category_id="cat-6", category_name="Facilities", count=14),
        ],
        tickets_by_day=[
            DailyCount(date="2026-07-01", count=8),
            DailyCount(date="2026-07-07", count=12),
            DailyCount(date="2026-07-14", count=15),
            DailyCount(date="2026-07-19", count=18),
            DailyCount(date="2026-07-21", count=10),
        ],
        employee_performance=[
            EmployeePerformance(employee_id="emp-1", employee_name="James D.", employee_initials="JD", resolved=48, sla_percent=92, avg_time=2.4),
            EmployeePerformance(employee_id="emp-2", employee_name="Kira P.", employee_initials="KP", resolved=62, sla_percent=88, avg_time=3.1),
            EmployeePerformance(employee_id="emp-3", employee_name="Sara P.", employee_initials="SP", resolved=24, sla_percent=79, avg_time=4.8),
            EmployeePerformance(employee_id="emp-4", employee_name="Ryan T.", employee_initials="RT", resolved=31, sla_percent=84, avg_time=2.9),
            EmployeePerformance(employee_id="emp-5", employee_name="Anna N.", employee_initials="AN", resolved=38, sla_percent=91, avg_time=2.8),
        ],
        sla_by_priority=[
            SLACompliance(priority=PriorityLevel.CRITICAL, target="4h", actual="6.2h", met=False),
            SLACompliance(priority=PriorityLevel.HIGH, target="8h", actual="7.1h", met=True),
            SLACompliance(priority=PriorityLevel.MEDIUM, target="24h", actual="18.4h", met=True),
            SLACompliance(priority=PriorityLevel.LOW, target="72h", actual="48h", met=True),
        ],
        weekly_resolution_trend=[
            WeeklyTrend(week="W1", value=4.1),
            WeeklyTrend(week="W2", value=3.8),
            WeeklyTrend(week="W3", value=3.5),
            WeeklyTrend(week="W4", value=3.2),
        ],
    )


def _seed():
    """Seed the store with initial data."""
    if _store["categories"]:
        return  # Already seeded

    # Categories
    categories = [
        Category(id="cat-1", name="Infrastructure", icon="🖥"),
        Category(id="cat-2", name="Network", icon="🌐"),
        Category(id="cat-3", name="Software", icon="💻"),
        Category(id="cat-4", name="Hardware", icon="🖨"),
        Category(id="cat-5", name="Onboarding", icon="👤"),
        Category(id="cat-6", name="Facilities", icon="🏢"),
        Category(id="cat-7", name="Email / Comms", icon="📧"),
    ]
    for c in categories:
        _store["categories"][c.id] = c

    # Priorities
    priorities = [
        Priority(id="pri-1", name=PriorityLevel.CRITICAL, response_target=4, resolution_target=8, color="#EF4444"),
        Priority(id="pri-2", name=PriorityLevel.HIGH, response_target=8, resolution_target=24, color="#F97316"),
        Priority(id="pri-3", name=PriorityLevel.MEDIUM, response_target=24, resolution_target=48, color="#FBBF24"),
        Priority(id="pri-4", name=PriorityLevel.LOW, response_target=48, resolution_target=72, color="#6B7280"),
    ]
    for p in priorities:
        _store["priorities"][p.id] = p

    # Employees
    employees_data = [
        {
            "id": "emp-1", "name": "James Dornan", "email": "james@company.com", "initials": "JD",
            "avatar_color": "#818CF8", "join_date": "2022-07-15",
            "role": EmployeeRole(level=EmployeeLevel.SENIOR, title="Engineer", specialty="Infrastructure"),
            "skills": ["Linux/Unix", "Networking", "AWS"],
            "availability": AvailabilityStatus.AVAILABLE,
        },
        {
            "id": "emp-2", "name": "Kira P.", "email": "kira@company.com", "initials": "KP",
            "avatar_color": "#34D399", "join_date": "2023-03-01",
            "role": EmployeeRole(level=EmployeeLevel.MID, title="Engineer", specialty="Network & Security"),
            "skills": ["Cisco/VPN", "Firewalls"],
            "availability": AvailabilityStatus.BUSY,
        },
        {
            "id": "emp-3", "name": "Sara Patel", "email": "sara@company.com", "initials": "SP",
            "avatar_color": "#F472B6", "join_date": "2024-01-10",
            "role": EmployeeRole(level=EmployeeLevel.JUNIOR, title="Engineer", specialty="Software Support"),
            "skills": ["Windows", "Office365"],
            "availability": AvailabilityStatus.AVAILABLE,
        },
        {
            "id": "emp-4", "name": "Ryan Torres", "email": "ryan@company.com", "initials": "RT",
            "avatar_color": "#FBBF24", "join_date": "2021-09-20",
            "role": EmployeeRole(level=EmployeeLevel.SENIOR, title="Engineer", specialty="Hardware"),
            "skills": ["Printers", "Servers"],
            "availability": AvailabilityStatus.ON_LEAVE,
            "leave_start": "2026-07-22", "leave_end": "2026-07-25",
        },
        {
            "id": "emp-5", "name": "Anna Nguyen", "email": "anna@company.com", "initials": "AN",
            "avatar_color": "#60A5FA", "join_date": "2023-09-05",
            "role": EmployeeRole(level=EmployeeLevel.MID, title="Engineer", specialty="DevOps"),
            "skills": ["Docker", "Kubernetes", "CI/CD"],
            "availability": AvailabilityStatus.AVAILABLE,
        },
    ]
    for e in employees_data:
        emp = Employee(**e)
        _store["employees"][emp.id] = emp

    # Tickets - Use specific timestamps for demo
    base_time = datetime(2026, 7, 21, 9, 10)
    tickets_data = [
        {
            "id": "#INC-1042", "title": "Production server down — all services affected",
            "description": "The main production server went offline at approximately 09:10 AM. All customer-facing services are unavailable including the web app, API endpoints, and dashboards.",
            "category_id": "cat-1", "priority": PriorityLevel.CRITICAL, "status": TicketStatus.IN_PROGRESS,
            "reported_by_name": "Sarah Lin", "reported_by_email": "sarah@company.com",
            "affected_service": "Web Application, API", "location": "Engineering — Floor 4",
            "assignee_id": "emp-1",
            "created_at": (base_time).isoformat(),
            "sla_deadline": (base_time + timedelta(hours=8)).isoformat(),
        },
        {
            "id": "#INC-1041", "title": "Unable to access email — entire HR department",
            "description": "The entire HR department cannot access their email accounts. This is affecting approximately 20 employees.",
            "category_id": "cat-7", "priority": PriorityLevel.HIGH, "status": TicketStatus.OPEN,
            "reported_by_name": "Mike K.", "reported_by_email": "mike@company.com",
            "assignee_id": None,
            "created_at": (base_time - timedelta(hours=1)).isoformat(),
            "sla_deadline": (base_time + timedelta(hours=23)).isoformat(),
        },
        {
            "id": "#INC-1040", "title": "VPN disconnects every 30 minutes",
            "description": "Multiple users reporting VPN disconnection issues. Affects remote work productivity.",
            "category_id": "cat-2", "priority": PriorityLevel.MEDIUM, "status": TicketStatus.IN_PROGRESS,
            "reported_by_name": "Anna N.", "reported_by_email": "anna@company.com",
            "assignee_id": "emp-2",
            "created_at": (base_time - timedelta(hours=3)).isoformat(),
            "sla_deadline": (base_time + timedelta(hours=45)).isoformat(),
        },
        {
            "id": "#INC-1039", "title": "Printer on floor 3 not responding",
            "description": "The main printer on floor 3 is not responding to print jobs.",
            "category_id": "cat-4", "priority": PriorityLevel.MEDIUM, "status": TicketStatus.OPEN,
            "reported_by_name": "Carlos B.", "reported_by_email": "carlos@company.com",
            "assignee_id": "emp-3",
            "created_at": (base_time - timedelta(days=1)).isoformat(),
            "sla_deadline": (base_time + timedelta(hours=47)).isoformat(),
        },
        {
            "id": "#INC-1038", "title": "New employee laptop setup request",
            "description": "Need to set up a new laptop for a new hire starting next week.",
            "category_id": "cat-5", "priority": PriorityLevel.LOW, "status": TicketStatus.OPEN,
            "reported_by_name": "HR Team", "reported_by_email": "hr@company.com",
            "assignee_id": None,
            "created_at": (base_time - timedelta(days=1, hours=2)).isoformat(),
            "sla_deadline": (base_time + timedelta(hours=70)).isoformat(),
        },
        {
            "id": "#INC-1037", "title": "Software license renewal — Adobe Suite",
            "description": "Adobe Creative Suite licenses expiring soon. Need renewal for design team.",
            "category_id": "cat-3", "priority": PriorityLevel.HIGH, "status": TicketStatus.IN_PROGRESS,
            "reported_by_name": "Design Team", "reported_by_email": "design@company.com",
            "assignee_id": "emp-1",
            "created_at": (base_time - timedelta(days=2)).isoformat(),
            "sla_deadline": (base_time + timedelta(hours=22)).isoformat(),
        },
        {
            "id": "#INC-1036", "title": "Monitor flickering — Desk 24B",
            "description": "Monitor at desk 24B is flickering intermittently.",
            "category_id": "cat-4", "priority": PriorityLevel.LOW, "status": TicketStatus.RESOLVED,
            "reported_by_name": "Ryan T.", "reported_by_email": "ryan@company.com",
            "assignee_id": "emp-2",
            "created_at": (base_time - timedelta(days=3)).isoformat(),
            "sla_deadline": (base_time + timedelta(hours=69)).isoformat(),
        },
        {
            "id": "#INC-1035", "title": "Meeting room booking system error",
            "description": "The meeting room booking system shows errors when trying to book Conference Room A.",
            "category_id": "cat-6", "priority": PriorityLevel.MEDIUM, "status": TicketStatus.CLOSED,
            "reported_by_name": "Laura W.", "reported_by_email": "laura@company.com",
            "assignee_id": "emp-3",
            "created_at": (base_time - timedelta(days=4)).isoformat(),
            "sla_deadline": (base_time + timedelta(hours=44)).isoformat(),
        },
    ]

    for t in tickets_data:
        ticket = Ticket(
            id=t["id"],
            title=t["title"],
            description=t["description"],
            category_id=t["category_id"],
            priority=t["priority"],
            status=t.get("status", TicketStatus.OPEN),
            reported_by_name=t["reported_by_name"],
            reported_by_email=t.get("reported_by_email"),
            affected_service=t.get("affected_service"),
            location=t.get("location"),
            assignee_id=t.get("assignee_id"),
            created_at=t["created_at"],
            updated_at=t["created_at"],
            sla_deadline=t["sla_deadline"],
        )
        _store["tickets"][ticket.id] = ticket

    # Activities for #INC-1042
    activities_data = [
        {
            "ticket_id": "#INC-1042", "type": ActivityType.CREATED,
            "description": "Ticket created by Sarah Lin",
            "actor_name": "Sarah Lin",
            "timestamp": (base_time).isoformat(),
        },
        {
            "ticket_id": "#INC-1042", "type": ActivityType.ASSIGNMENT,
            "description": "Admin assigned ticket to James D.",
            "actor_name": "Admin", "actor_id": "admin",
            "timestamp": (base_time + timedelta(minutes=5)).isoformat(),
        },
        {
            "ticket_id": "#INC-1042", "type": ActivityType.NOTE_ADDED,
            "description": "James D. accepted the ticket",
            "actor_name": "James D.", "actor_id": "emp-1",
            "timestamp": (base_time + timedelta(minutes=10)).isoformat(),
        },
        {
            "ticket_id": "#INC-1042", "type": ActivityType.COMMENT,
            "description": 'Sarah Lin added: "Still down, urgent!"',
            "actor_name": "Sarah Lin",
            "timestamp": (base_time + timedelta(minutes=35)).isoformat(),
        },
        {
            "ticket_id": "#INC-1042", "type": ActivityType.STATUS_CHANGE,
            "description": "Status changed to In Progress",
            "actor_name": "James D.", "actor_id": "emp-1",
            "timestamp": (base_time + timedelta(minutes=50)).isoformat(),
        },
    ]

    for a in activities_data:
        activity = Activity(
            id=_gen_id(),
            ticket_id=a["ticket_id"],
            type=a["type"],
            description=a["description"],
            actor_id=a.get("actor_id"),
            actor_name=a["actor_name"],
            timestamp=a["timestamp"],
        )
        _store["activities"][activity.id] = activity


# Seed on module load
_seed()
