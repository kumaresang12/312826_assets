"""In-memory data store and CRUD operations for Service Desk."""
import uuid
from datetime import datetime, date, timedelta
from typing import Optional

from src.schemas import (
    Ticket, TicketCreate, TicketUpdate, TicketStatus, TicketWithDetails,
    Employee, EmployeeCreate, EmployeeUpdate, EmployeeWithStats,
    Category, CategoryCreate,
    ActivityLog, ActivityLogCreate, ActivityType,
    Priority, AvailabilityStatus, EmployeeLevel,
    DashboardSummary, TicketsByStatus, TicketsByPriority, CategoryTicketCount,
    EmployeeWorkload, SLAHealth, BreachedTicket,
    MonthlyReport, DailyVolume, CategoryBreakdown, EmployeePerformance,
    WeeklyResolveTime, SLAComplianceByPriority, ReportData, SLAConfig
)

# In-memory storage
_store: dict = {
    "tickets": {},
    "employees": {},
    "categories": {},
    "activity_logs": {},
    "sla_config": {},
    "ticket_counter": 1035,
}

# SLA defaults by priority (in hours)
SLA_DEFAULTS = {
    Priority.CRITICAL: {"response": 4, "resolution": 8},
    Priority.HIGH: {"response": 8, "resolution": 24},
    Priority.MEDIUM: {"response": 24, "resolution": 48},
    Priority.LOW: {"response": 48, "resolution": 72},
}


def _generate_employee_code(full_name: str) -> str:
    """Generate employee code from initials."""
    parts = full_name.split()
    if len(parts) >= 2:
        return (parts[0][0] + parts[-1][0]).upper()
    return full_name[:2].upper()


def _calculate_sla_dates(priority: Priority, created_at: datetime) -> tuple[datetime, datetime]:
    """Calculate SLA response and resolution due dates."""
    sla = SLA_DEFAULTS[priority]
    response_due = created_at + timedelta(hours=sla["response"])
    resolution_due = created_at + timedelta(hours=sla["resolution"])
    return response_due, resolution_due


# Category CRUD
def get_categories() -> list[Category]:
    return list(_store["categories"].values())


def get_category(category_id: str) -> Optional[Category]:
    return _store["categories"].get(category_id)


def create_category(data: CategoryCreate) -> Category:
    category_id = str(uuid.uuid4())
    category = Category(id=category_id, **data.model_dump())
    _store["categories"][category_id] = category
    return category


# Employee CRUD
def get_employees(search: Optional[str] = None, available_only: bool = False) -> list[EmployeeWithStats]:
    employees = list(_store["employees"].values())
    
    if search:
        search_lower = search.lower()
        employees = [
            e for e in employees 
            if search_lower in e.full_name.lower() 
            or any(search_lower in skill.lower() for skill in e.skills)
        ]
    
    if available_only:
        employees = [e for e in employees if e.availability_status == AvailabilityStatus.AVAILABLE]
    
    # Add stats to each employee
    result = []
    for emp in employees:
        stats = _calculate_employee_stats(emp.id)
        result.append(EmployeeWithStats(
            **emp.model_dump(),
            active_tickets=stats["active_tickets"],
            critical_tickets=stats["critical_tickets"],
            resolved_this_month=stats["resolved_this_month"],
            avg_resolve_time_hours=stats["avg_resolve_time_hours"]
        ))
    
    return result


def get_employee(employee_id: str) -> Optional[Employee]:
    return _store["employees"].get(employee_id)


def create_employee(data: EmployeeCreate) -> Employee:
    employee_id = str(uuid.uuid4())
    now = datetime.utcnow()
    employee_code = _generate_employee_code(data.full_name)
    
    employee = Employee(
        id=employee_id,
        employee_code=employee_code,
        is_active=True,
        created_at=now,
        updated_at=now,
        availability_status=AvailabilityStatus.AVAILABLE,
        **data.model_dump()
    )
    _store["employees"][employee_id] = employee
    return employee


def update_employee(employee_id: str, data: EmployeeUpdate) -> Optional[Employee]:
    employee = _store["employees"].get(employee_id)
    if not employee:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    updated = employee.model_copy(update={**update_data, "updated_at": datetime.utcnow()})
    _store["employees"][employee_id] = updated
    return updated


def _calculate_employee_stats(employee_id: str) -> dict:
    """Calculate stats for an employee."""
    tickets = [t for t in _store["tickets"].values() if t.assignee_id == employee_id]
    active = [t for t in tickets if t.status in [TicketStatus.OPEN, TicketStatus.IN_PROGRESS]]
    critical = [t for t in active if t.priority == Priority.CRITICAL]
    
    now = datetime.utcnow()
    month_start = datetime(now.year, now.month, 1)
    resolved_this_month = [
        t for t in tickets 
        if t.status in [TicketStatus.RESOLVED, TicketStatus.CLOSED]
        and t.resolved_at and t.resolved_at >= month_start
    ]
    
    avg_time = 0.0
    if resolved_this_month:
        times = []
        for t in resolved_this_month:
            if t.resolved_at:
                diff = (t.resolved_at - t.created_at).total_seconds() / 3600
                times.append(diff)
        avg_time = sum(times) / len(times) if times else 0.0
    
    return {
        "active_tickets": len(active),
        "critical_tickets": len(critical),
        "resolved_this_month": len(resolved_this_month),
        "avg_resolve_time_hours": round(avg_time, 1)
    }


# Ticket CRUD
def get_tickets(
    status: Optional[TicketStatus] = None,
    priority: Optional[Priority] = None,
    category_id: Optional[str] = None,
    assignee_id: Optional[str] = None,
    search: Optional[str] = None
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
            if search_lower in t.ticket_number.lower()
            or search_lower in t.title.lower()
            or search_lower in t.reporter_name.lower()
        ]
    
    # Sort by created_at descending
    tickets.sort(key=lambda t: t.created_at, reverse=True)
    
    # Enrich with details
    result = []
    for ticket in tickets:
        category = _store["categories"].get(ticket.category_id)
        assignee = _store["employees"].get(ticket.assignee_id) if ticket.assignee_id else None
        
        result.append(TicketWithDetails(
            **ticket.model_dump(),
            category_name=category.name if category else "",
            assignee_name=assignee.full_name if assignee else None,
            assignee_code=assignee.employee_code if assignee else None
        ))
    
    return result


def get_ticket(ticket_id: str) -> Optional[TicketWithDetails]:
    ticket = _store["tickets"].get(ticket_id)
    if not ticket:
        return None
    
    category = _store["categories"].get(ticket.category_id)
    assignee = _store["employees"].get(ticket.assignee_id) if ticket.assignee_id else None
    
    return TicketWithDetails(
        **ticket.model_dump(),
        category_name=category.name if category else "",
        assignee_name=assignee.full_name if assignee else None,
        assignee_code=assignee.employee_code if assignee else None
    )


def create_ticket(data: TicketCreate) -> Ticket:
    ticket_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    _store["ticket_counter"] += 1
    ticket_number = f"#INC-{_store['ticket_counter']}"
    
    response_due, resolution_due = _calculate_sla_dates(data.priority, now)
    
    ticket = Ticket(
        id=ticket_id,
        ticket_number=ticket_number,
        status=TicketStatus.OPEN,
        assignee_id=None,
        sla_response_due=response_due,
        sla_resolution_due=resolution_due,
        created_at=now,
        updated_at=now,
        **data.model_dump()
    )
    _store["tickets"][ticket_id] = ticket
    
    # Create activity log
    _add_activity(ticket_id, "System", ActivityType.CREATED, new_value=ticket_number)
    
    return ticket


def update_ticket(ticket_id: str, data: TicketUpdate) -> Optional[Ticket]:
    ticket = _store["tickets"].get(ticket_id)
    if not ticket:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    updated = ticket.model_copy(update={**update_data, "updated_at": datetime.utcnow()})
    _store["tickets"][ticket_id] = updated
    
    return updated


def update_ticket_status(ticket_id: str, status: TicketStatus, user_name: str = "Admin") -> Optional[Ticket]:
    ticket = _store["tickets"].get(ticket_id)
    if not ticket:
        return None
    
    old_status = ticket.status
    now = datetime.utcnow()
    
    updates = {"status": status, "updated_at": now}
    
    if status == TicketStatus.RESOLVED and ticket.status != TicketStatus.RESOLVED:
        updates["resolved_at"] = now
        updates["sla_resolution_met"] = now <= ticket.sla_resolution_due
    elif status == TicketStatus.CLOSED:
        updates["closed_at"] = now
    
    updated = ticket.model_copy(update=updates)
    _store["tickets"][ticket_id] = updated
    
    _add_activity(ticket_id, user_name, ActivityType.STATUS_CHANGED, 
                  old_value=old_status.value, new_value=status.value)
    
    return updated


def assign_ticket(ticket_id: str, assignee_id: Optional[str], sla_override: Optional[datetime] = None, user_name: str = "Admin") -> Optional[Ticket]:
    ticket = _store["tickets"].get(ticket_id)
    if not ticket:
        return None
    
    old_assignee = _store["employees"].get(ticket.assignee_id) if ticket.assignee_id else None
    new_assignee = _store["employees"].get(assignee_id) if assignee_id else None
    
    updates = {"assignee_id": assignee_id, "updated_at": datetime.utcnow()}
    if sla_override:
        updates["sla_resolution_due"] = sla_override
    
    updated = ticket.model_copy(update=updates)
    _store["tickets"][ticket_id] = updated
    
    old_name = old_assignee.full_name if old_assignee else "Unassigned"
    new_name = new_assignee.full_name if new_assignee else "Unassigned"
    _add_activity(ticket_id, user_name, ActivityType.ASSIGNED,
                  old_value=old_name, new_value=new_name)
    
    return updated


# Activity Log
def _add_activity(ticket_id: str, user_name: str, action_type: ActivityType, 
                  old_value: Optional[str] = None, new_value: Optional[str] = None,
                  note: Optional[str] = None, is_internal: bool = False) -> ActivityLog:
    log_id = str(uuid.uuid4())
    log = ActivityLog(
        id=log_id,
        ticket_id=ticket_id,
        user_name=user_name,
        action_type=action_type,
        old_value=old_value,
        new_value=new_value,
        note=note,
        is_internal=is_internal,
        created_at=datetime.utcnow()
    )
    _store["activity_logs"][log_id] = log
    return log


def get_ticket_activity(ticket_id: str) -> list[ActivityLog]:
    logs = [l for l in _store["activity_logs"].values() if l.ticket_id == ticket_id]
    logs.sort(key=lambda l: l.created_at)
    return logs


def add_ticket_note(ticket_id: str, data: ActivityLogCreate, user_name: str = "Admin") -> Optional[ActivityLog]:
    ticket = _store["tickets"].get(ticket_id)
    if not ticket:
        return None
    
    return _add_activity(
        ticket_id, user_name, ActivityType.NOTE_ADDED,
        note=data.note, is_internal=data.is_internal
    )


# Dashboard
def get_dashboard_summary() -> DashboardSummary:
    tickets = list(_store["tickets"].values())
    now = datetime.utcnow()
    today_start = datetime(now.year, now.month, now.day)
    
    open_tickets = len([t for t in tickets if t.status == TicketStatus.OPEN])
    in_progress = len([t for t in tickets if t.status == TicketStatus.IN_PROGRESS])
    resolved_today = len([
        t for t in tickets 
        if t.status == TicketStatus.RESOLVED and t.resolved_at and t.resolved_at >= today_start
    ])
    
    breached = len([
        t for t in tickets 
        if t.status in [TicketStatus.OPEN, TicketStatus.IN_PROGRESS]
        and now > t.sla_resolution_due
    ])
    
    resolved = [t for t in tickets if t.resolved_at]
    avg_time = 0.0
    if resolved:
        times = [(t.resolved_at - t.created_at).total_seconds() / 3600 for t in resolved if t.resolved_at]
        avg_time = sum(times) / len(times) if times else 0.0
    
    return DashboardSummary(
        total_tickets=len(tickets),
        open_tickets=open_tickets,
        in_progress_tickets=in_progress,
        resolved_today=resolved_today,
        sla_breached=breached,
        avg_resolve_time_hours=round(avg_time, 1),
        last_updated=now
    )


def get_tickets_by_status() -> TicketsByStatus:
    tickets = list(_store["tickets"].values())
    return TicketsByStatus(
        open=len([t for t in tickets if t.status == TicketStatus.OPEN]),
        in_progress=len([t for t in tickets if t.status == TicketStatus.IN_PROGRESS]),
        resolved=len([t for t in tickets if t.status == TicketStatus.RESOLVED]),
        closed=len([t for t in tickets if t.status == TicketStatus.CLOSED])
    )


def get_tickets_by_priority() -> TicketsByPriority:
    tickets = list(_store["tickets"].values())
    return TicketsByPriority(
        critical=len([t for t in tickets if t.priority == Priority.CRITICAL]),
        high=len([t for t in tickets if t.priority == Priority.HIGH]),
        medium=len([t for t in tickets if t.priority == Priority.MEDIUM]),
        low=len([t for t in tickets if t.priority == Priority.LOW])
    )


def get_tickets_by_category() -> list[CategoryTicketCount]:
    tickets = list(_store["tickets"].values())
    categories = list(_store["categories"].values())
    
    counts = {}
    for ticket in tickets:
        counts[ticket.category_id] = counts.get(ticket.category_id, 0) + 1
    
    result = []
    for cat in categories:
        if cat.id in counts:
            result.append(CategoryTicketCount(
                category_id=cat.id,
                category_name=cat.name,
                icon=cat.icon,
                count=counts[cat.id]
            ))
    
    result.sort(key=lambda c: c.count, reverse=True)
    return result[:4]  # Top 4 categories


def get_employee_workload() -> list[EmployeeWorkload]:
    employees = list(_store["employees"].values())
    tickets = list(_store["tickets"].values())
    
    result = []
    for emp in employees:
        emp_tickets = [t for t in tickets if t.assignee_id == emp.id]
        result.append(EmployeeWorkload(
            employee_id=emp.id,
            employee_name=emp.full_name,
            employee_code=emp.employee_code,
            open_count=len([t for t in emp_tickets if t.status == TicketStatus.OPEN]),
            in_progress_count=len([t for t in emp_tickets if t.status == TicketStatus.IN_PROGRESS]),
            resolved_count=len([t for t in emp_tickets if t.status == TicketStatus.RESOLVED]),
            status=emp.availability_status
        ))
    
    return result


def get_sla_health() -> SLAHealth:
    tickets = [t for t in _store["tickets"].values() 
               if t.status in [TicketStatus.OPEN, TicketStatus.IN_PROGRESS]]
    
    if not tickets:
        return SLAHealth(within_sla_percent=100.0, at_risk_percent=0.0, breached_percent=0.0)
    
    now = datetime.utcnow()
    breached = 0
    at_risk = 0
    within_sla = 0
    
    for t in tickets:
        remaining = (t.sla_resolution_due - now).total_seconds() / 3600
        if remaining < 0:
            breached += 1
        elif remaining < 2:  # Less than 2 hours = at risk
            at_risk += 1
        else:
            within_sla += 1
    
    total = len(tickets)
    return SLAHealth(
        within_sla_percent=round(within_sla / total * 100, 1),
        at_risk_percent=round(at_risk / total * 100, 1),
        breached_percent=round(breached / total * 100, 1)
    )


def get_breached_tickets() -> list[BreachedTicket]:
    now = datetime.utcnow()
    tickets = [
        t for t in _store["tickets"].values()
        if t.status in [TicketStatus.OPEN, TicketStatus.IN_PROGRESS]
        and now > t.sla_resolution_due
    ]
    
    result = []
    for t in tickets:
        assignee = _store["employees"].get(t.assignee_id) if t.assignee_id else None
        overdue = (now - t.sla_resolution_due).total_seconds() / 3600
        result.append(BreachedTicket(
            ticket_id=t.id,
            ticket_number=t.ticket_number,
            title=t.title,
            assignee_name=assignee.full_name if assignee else None,
            overdue_hours=round(overdue, 1)
        ))
    
    result.sort(key=lambda b: b.overdue_hours, reverse=True)
    return result


# Reports
def get_monthly_report(month: str) -> ReportData:
    """Get report data for a specific month (format: YYYY-MM)."""
    # For demo purposes, generate sample data
    tickets = list(_store["tickets"].values())
    employees = list(_store["employees"].values())
    
    total = len(tickets)
    resolved = len([t for t in tickets if t.status in [TicketStatus.RESOLVED, TicketStatus.CLOSED]])
    
    summary = MonthlyReport(
        month=month,
        total_tickets=186,
        resolved=162,
        sla_met_percent=87.0,
        avg_resolve_time_hours=3.2,
        reopened=8,
        csat_score=4.6
    )
    
    # Daily volume (sample data for the month)
    daily_volume = [
        DailyVolume(date="1", count=8),
        DailyVolume(date="7", count=12),
        DailyVolume(date="14", count=15),
        DailyVolume(date="19", count=19),
        DailyVolume(date="21", count=14),
    ]
    
    # Categories breakdown
    categories = [
        CategoryBreakdown(category_name="Infrastructure", count=42),
        CategoryBreakdown(category_name="Network", count=35),
        CategoryBreakdown(category_name="Software", count=31),
        CategoryBreakdown(category_name="Hardware", count=25),
        CategoryBreakdown(category_name="Onboarding", count=18),
        CategoryBreakdown(category_name="Facilities", count=14),
    ]
    
    # Employee performance
    emp_performance = []
    for emp in employees:
        stats = _calculate_employee_stats(emp.id)
        emp_performance.append(EmployeePerformance(
            employee_id=emp.id,
            employee_name=emp.full_name,
            employee_code=emp.employee_code,
            resolved_count=stats["resolved_this_month"] or 30,
            sla_percent=88.0,
            avg_time_hours=stats["avg_resolve_time_hours"] or 3.0
        ))
    
    # Weekly resolve time
    weekly = [
        WeeklyResolveTime(week="W1", avg_hours=4.1),
        WeeklyResolveTime(week="W2", avg_hours=3.8),
        WeeklyResolveTime(week="W3", avg_hours=3.5),
        WeeklyResolveTime(week="W4", avg_hours=3.2),
    ]
    
    # SLA compliance by priority
    sla_compliance = [
        SLAComplianceByPriority(priority=Priority.CRITICAL, target_hours=4, actual_hours=6.2),
        SLAComplianceByPriority(priority=Priority.HIGH, target_hours=8, actual_hours=7.1),
        SLAComplianceByPriority(priority=Priority.MEDIUM, target_hours=24, actual_hours=18.4),
        SLAComplianceByPriority(priority=Priority.LOW, target_hours=72, actual_hours=48.0),
    ]
    
    return ReportData(
        summary=summary,
        daily_volume=daily_volume,
        categories=categories,
        employee_performance=emp_performance,
        weekly_resolve_time=weekly,
        sla_compliance=sla_compliance,
        overall_sla_compliance=87.4,
        csat_score=4.6,
        improvement_vs_last_month=-22.0
    )


def _seed():
    """Seed initial data."""
    if _store["categories"]:
        return  # Already seeded
    
    # Categories
    categories_data = [
        {"name": "Infrastructure", "icon": "🖥", "sla_response_hours": 4, "sla_resolution_hours": 8},
        {"name": "Network", "icon": "🌐", "sla_response_hours": 8, "sla_resolution_hours": 24},
        {"name": "Software", "icon": "💻", "sla_response_hours": 24, "sla_resolution_hours": 48},
        {"name": "Hardware", "icon": "🖨", "sla_response_hours": 24, "sla_resolution_hours": 48},
        {"name": "Email / Comms", "icon": "📧", "sla_response_hours": 8, "sla_resolution_hours": 24},
        {"name": "Onboarding", "icon": "👤", "sla_response_hours": 48, "sla_resolution_hours": 72},
        {"name": "Facilities", "icon": "🏢", "sla_response_hours": 24, "sla_resolution_hours": 48},
    ]
    
    cat_ids = {}
    for cat_data in categories_data:
        cat = create_category(CategoryCreate(**cat_data))
        cat_ids[cat.name] = cat.id
    
    # Employees
    employees_data = [
        {
            "full_name": "James Dornan",
            "email": "james@company.com",
            "role": "Senior Engineer",
            "level": EmployeeLevel.SENIOR,
            "department": "Infrastructure",
            "skills": ["Linux/Unix", "Networking", "AWS"],
            "joined_at": date(2022, 7, 15)
        },
        {
            "full_name": "Kira P.",
            "email": "kira@company.com",
            "role": "Mid Engineer",
            "level": EmployeeLevel.MID,
            "department": "Network & Security",
            "skills": ["Cisco/VPN", "Firewalls"],
            "joined_at": date(2023, 3, 1)
        },
        {
            "full_name": "Sara Patel",
            "email": "sara@company.com",
            "role": "Junior Engineer",
            "level": EmployeeLevel.JUNIOR,
            "department": "Software Support",
            "skills": ["Windows", "Office365"],
            "joined_at": date(2024, 1, 10)
        },
        {
            "full_name": "Ryan Torres",
            "email": "ryan@company.com",
            "role": "Senior Engineer",
            "level": EmployeeLevel.SENIOR,
            "department": "Hardware",
            "skills": ["Printers", "Servers"],
            "joined_at": date(2021, 9, 1)
        },
        {
            "full_name": "Anna Nguyen",
            "email": "anna@company.com",
            "role": "Mid Engineer",
            "level": EmployeeLevel.MID,
            "department": "DevOps",
            "skills": ["Docker", "Kubernetes", "CI/CD"],
            "joined_at": date(2023, 9, 15)
        },
    ]
    
    emp_ids = {}
    for emp_data in employees_data:
        emp = create_employee(EmployeeCreate(**emp_data))
        emp_ids[emp.full_name] = emp.id
    
    # Set Ryan Torres on leave
    update_employee(emp_ids["Ryan Torres"], EmployeeUpdate(
        availability_status=AvailabilityStatus.ON_LEAVE,
        leave_start_date=date(2026, 7, 22),
        leave_end_date=date(2026, 7, 25)
    ))
    
    # Set Kira as Busy
    update_employee(emp_ids["Kira P."], EmployeeUpdate(
        availability_status=AvailabilityStatus.BUSY
    ))
    
    # Tickets (from the Figma design)
    base_time = datetime(2026, 7, 21, 11, 10)  # Current time reference
    
    tickets_data = [
        {
            "title": "Production server down — all services affected",
            "description": "The main production server went offline at approximately 09:10 AM. All customer-facing services are currently unavailable including the web app, API endpoints, and internal dashboards.",
            "category_id": cat_ids["Infrastructure"],
            "priority": Priority.CRITICAL,
            "reporter_name": "Sarah Lin",
            "reporter_email": "sarah@company.com",
            "affected_service": "Web Application, API",
            "location": "Engineering — Floor 4",
            "status": TicketStatus.IN_PROGRESS,
            "assignee_id": emp_ids["James Dornan"],
            "created_offset": -2,  # 2 hours ago
        },
        {
            "title": "Unable to access email — entire HR department",
            "description": "The entire HR department is unable to access their email accounts since this morning.",
            "category_id": cat_ids["Email / Comms"],
            "priority": Priority.HIGH,
            "reporter_name": "Mike K.",
            "reporter_email": "mike@company.com",
            "status": TicketStatus.OPEN,
            "assignee_id": None,
            "created_offset": -3,
        },
        {
            "title": "VPN disconnects every 30 minutes",
            "description": "VPN connection drops approximately every 30 minutes, affecting remote work productivity.",
            "category_id": cat_ids["Network"],
            "priority": Priority.MEDIUM,
            "reporter_name": "Anna N.",
            "reporter_email": "anna@company.com",
            "status": TicketStatus.IN_PROGRESS,
            "assignee_id": emp_ids["Kira P."],
            "created_offset": -5,
        },
        {
            "title": "Printer on floor 3 not responding",
            "description": "The main printer on floor 3 is not responding to print jobs from any computer.",
            "category_id": cat_ids["Hardware"],
            "priority": Priority.MEDIUM,
            "reporter_name": "Carlos B.",
            "reporter_email": "carlos@company.com",
            "status": TicketStatus.OPEN,
            "assignee_id": emp_ids["Sara Patel"],
            "created_offset": -24,
        },
        {
            "title": "New employee laptop setup request",
            "description": "New employee starting Monday needs laptop setup with standard software suite.",
            "category_id": cat_ids["Onboarding"],
            "priority": Priority.LOW,
            "reporter_name": "HR Team",
            "reporter_email": "hr@company.com",
            "status": TicketStatus.OPEN,
            "assignee_id": None,
            "created_offset": -26,
        },
        {
            "title": "Software license renewal — Adobe Suite",
            "description": "Adobe Creative Suite licenses expiring next week, need renewal for design team.",
            "category_id": cat_ids["Software"],
            "priority": Priority.HIGH,
            "reporter_name": "Design Team",
            "reporter_email": "design@company.com",
            "status": TicketStatus.IN_PROGRESS,
            "assignee_id": emp_ids["James Dornan"],
            "created_offset": -48,
        },
        {
            "title": "Monitor flickering — Desk 24B",
            "description": "Monitor at desk 24B has been flickering intermittently.",
            "category_id": cat_ids["Hardware"],
            "priority": Priority.LOW,
            "reporter_name": "Ryan T.",
            "reporter_email": "ryan.t@company.com",
            "status": TicketStatus.RESOLVED,
            "assignee_id": emp_ids["Kira P."],
            "created_offset": -72,
        },
        {
            "title": "Meeting room booking system error",
            "description": "Meeting room booking system shows all rooms as unavailable.",
            "category_id": cat_ids["Facilities"],
            "priority": Priority.MEDIUM,
            "reporter_name": "Laura W.",
            "reporter_email": "laura@company.com",
            "status": TicketStatus.CLOSED,
            "assignee_id": emp_ids["Sara Patel"],
            "created_offset": -96,
        },
    ]
    
    for ticket_data in tickets_data:
        offset = ticket_data.pop("created_offset")
        status = ticket_data.pop("status")
        assignee_id = ticket_data.pop("assignee_id")
        
        # Create ticket
        created_at = base_time + timedelta(hours=offset)
        ticket_id = str(uuid.uuid4())
        
        _store["ticket_counter"] += 1
        ticket_number = f"#INC-{_store['ticket_counter']}"
        
        response_due, resolution_due = _calculate_sla_dates(ticket_data["priority"], created_at)
        
        ticket = Ticket(
            id=ticket_id,
            ticket_number=ticket_number,
            status=status,
            assignee_id=assignee_id,
            sla_response_due=response_due,
            sla_resolution_due=resolution_due,
            created_at=created_at,
            updated_at=created_at,
            resolved_at=created_at + timedelta(hours=abs(offset) - 1) if status in [TicketStatus.RESOLVED, TicketStatus.CLOSED] else None,
            closed_at=created_at + timedelta(hours=abs(offset)) if status == TicketStatus.CLOSED else None,
            **ticket_data
        )
        _store["tickets"][ticket_id] = ticket


# Run seed on module load
_seed()
