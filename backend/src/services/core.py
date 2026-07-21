"""In-memory data store and CRUD operations for Service Desk."""
import uuid
from datetime import datetime, timedelta, date
from typing import Optional

from src.schemas import (
    Ticket, TicketCreate, TicketUpdate, TicketStatus, TicketPriority, TicketCategory,
    Employee, EmployeeCreate, EmployeeUpdate, EmployeeAvailability, EmployeeWithStats,
    Activity, ActivityCreate, ActivityType,
    Note, NoteCreate,
    SLA_CONFIG, TicketWithDetails
)


# --- In-memory data stores ---
_store: dict = {
    "tickets": {},
    "employees": {},
    "activities": {},
    "notes": {},
    "ticket_counter": 1035,  # Start from #INC-1035
}


def _get_initials(name: str) -> str:
    """Get initials from a full name."""
    parts = name.split()
    if len(parts) >= 2:
        return (parts[0][0] + parts[-1][0]).upper()
    return name[:2].upper()


def _time_ago(dt: datetime) -> str:
    """Convert datetime to human-readable time ago string."""
    now = datetime.utcnow()
    diff = now - dt
    
    if diff.days > 1:
        return f"{diff.days} days ago"
    elif diff.days == 1:
        return "1 day ago"
    elif diff.seconds >= 3600:
        hours = diff.seconds // 3600
        return f"{hours} hrs ago" if hours > 1 else "1 hr ago"
    elif diff.seconds >= 60:
        minutes = diff.seconds // 60
        return f"{minutes} mins ago"
    else:
        return "just now"


def _calculate_sla_status(ticket: Ticket) -> tuple[str, str]:
    """Calculate SLA status and time remaining.
    
    Returns (sla_status, sla_time_left)
    """
    if ticket.status in [TicketStatus.RESOLVED, TicketStatus.CLOSED]:
        return ("Done", "✓ Done")
    
    now = datetime.utcnow()
    deadline = ticket.sla_override_deadline or ticket.sla_resolution_deadline
    
    diff = deadline - now
    total_hours = diff.total_seconds() / 3600
    
    if total_hours < 0:
        # Breached
        overdue = abs(total_hours)
        if overdue >= 24:
            return ("Breached", f"{int(overdue // 24)}d overdue")
        else:
            return ("Breached", f"{int(overdue)}h overdue")
    elif total_hours < 2:
        # At risk (less than 2 hours)
        return ("At Risk", f"⚠ {int(total_hours * 60)}m left" if total_hours < 1 else f"⚠ {int(total_hours)}h left")
    elif total_hours < 24:
        return ("Within SLA", f"{int(total_hours)}h left")
    else:
        days = int(total_hours // 24)
        return ("Within SLA", f"{days}d left")


def _enrich_ticket(ticket: Ticket) -> TicketWithDetails:
    """Add computed fields to a ticket."""
    sla_status, sla_time_left = _calculate_sla_status(ticket)
    activities = [a for a in _store["activities"].values() if a.ticket_id == ticket.id]
    activities.sort(key=lambda x: x.created_at)
    
    return TicketWithDetails(
        **ticket.model_dump(),
        activities=activities,
        time_ago=_time_ago(ticket.created_at),
        sla_status=sla_status,
        sla_time_left=sla_time_left
    )


# --- Ticket CRUD ---
def create_ticket(data: TicketCreate) -> Ticket:
    """Create a new ticket."""
    _store["ticket_counter"] += 1
    ticket_number = f"#INC-{_store['ticket_counter']}"
    ticket_id = str(uuid.uuid4())
    
    now = datetime.utcnow()
    sla = SLA_CONFIG[data.priority]
    
    ticket = Ticket(
        id=ticket_id,
        ticket_number=ticket_number,
        title=data.title,
        description=data.description,
        category=data.category,
        priority=data.priority,
        status=TicketStatus.OPEN,
        reporter_name=data.reporter_name,
        reporter_email=data.reporter_email,
        affected_service=data.affected_service,
        location=data.location,
        sla_response_deadline=now + timedelta(hours=sla["response_hours"]),
        sla_resolution_deadline=now + timedelta(hours=sla["resolution_hours"]),
        created_at=now
    )
    _store["tickets"][ticket_id] = ticket
    
    # Create activity
    create_activity(ActivityCreate(
        ticket_id=ticket_id,
        user_id="system",
        user_name=data.reporter_name,
        action_type=ActivityType.CREATED,
        details=f"Ticket created by {data.reporter_name}"
    ))
    
    return ticket


def get_ticket(ticket_id: str) -> Optional[Ticket]:
    """Get a ticket by ID."""
    return _store["tickets"].get(ticket_id)


def get_ticket_with_details(ticket_id: str) -> Optional[TicketWithDetails]:
    """Get a ticket with all computed fields."""
    ticket = get_ticket(ticket_id)
    if not ticket:
        return None
    return _enrich_ticket(ticket)


def list_tickets(
    status: Optional[TicketStatus] = None,
    priority: Optional[TicketPriority] = None,
    category: Optional[TicketCategory] = None,
    assignee_id: Optional[str] = None,
    search: Optional[str] = None
) -> list[TicketWithDetails]:
    """List tickets with optional filters."""
    tickets = list(_store["tickets"].values())
    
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
        tickets = [t for t in tickets if (
            search_lower in t.title.lower() or
            search_lower in t.ticket_number.lower() or
            search_lower in t.reporter_name.lower() or
            search_lower in t.description.lower()
        )]
    
    # Sort by created_at descending (newest first)
    tickets.sort(key=lambda x: x.created_at, reverse=True)
    
    return [_enrich_ticket(t) for t in tickets]


def update_ticket(ticket_id: str, data: TicketUpdate) -> Optional[Ticket]:
    """Update a ticket."""
    ticket = get_ticket(ticket_id)
    if not ticket:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    now = datetime.utcnow()
    
    # Handle status change
    old_status = ticket.status
    if "status" in update_data and update_data["status"] != old_status:
        new_status = update_data["status"]
        if new_status == TicketStatus.RESOLVED:
            update_data["resolved_at"] = now
        elif new_status == TicketStatus.CLOSED:
            update_data["closed_at"] = now
        
        create_activity(ActivityCreate(
            ticket_id=ticket_id,
            user_id="admin",
            user_name="Admin",
            action_type=ActivityType.STATUS_CHANGE,
            details=f"Status changed to {new_status.value}"
        ))
    
    # Handle assignment
    if "assignee_id" in update_data:
        assignee = get_employee(update_data["assignee_id"])
        if assignee:
            update_data["assignee_name"] = assignee.name
            create_activity(ActivityCreate(
                ticket_id=ticket_id,
                user_id="admin",
                user_name="Admin",
                action_type=ActivityType.ASSIGNED,
                details=f"Admin assigned ticket to {assignee.name}"
            ))
    
    # Handle SLA override
    if "sla_override_deadline" in update_data and update_data["sla_override_deadline"]:
        update_data["sla_override"] = True
    
    update_data["updated_at"] = now
    
    # Update ticket
    updated_ticket = ticket.model_copy(update=update_data)
    _store["tickets"][ticket_id] = updated_ticket
    
    return updated_ticket


def assign_ticket(ticket_id: str, employee_id: str) -> Optional[Ticket]:
    """Assign a ticket to an employee."""
    return update_ticket(ticket_id, TicketUpdate(assignee_id=employee_id))


# --- Employee CRUD ---
def create_employee(data: EmployeeCreate) -> Employee:
    """Create a new employee."""
    employee_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    employee = Employee(
        id=employee_id,
        name=data.name,
        email=data.email,
        role=data.role,
        specialization=data.specialization,
        skills=data.skills,
        availability=data.availability,
        leave_start=data.leave_start,
        leave_end=data.leave_end,
        join_date=date.today(),
        created_at=now
    )
    _store["employees"][employee_id] = employee
    return employee


def get_employee(employee_id: str) -> Optional[Employee]:
    """Get an employee by ID."""
    return _store["employees"].get(employee_id)


def get_employee_with_stats(employee_id: str) -> Optional[EmployeeWithStats]:
    """Get an employee with computed statistics."""
    employee = get_employee(employee_id)
    if not employee:
        return None
    return _compute_employee_stats(employee)


def _compute_employee_stats(employee: Employee) -> EmployeeWithStats:
    """Compute statistics for an employee."""
    tickets = [t for t in _store["tickets"].values() if t.assignee_id == employee.id]
    
    active = [t for t in tickets if t.status in [TicketStatus.OPEN, TicketStatus.IN_PROGRESS]]
    critical = [t for t in active if t.priority == TicketPriority.CRITICAL]
    
    now = datetime.utcnow()
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    resolved_this_month = [t for t in tickets if t.resolved_at and t.resolved_at >= month_start]
    
    # Calculate average resolve time
    resolve_times = []
    for t in tickets:
        if t.resolved_at:
            resolve_time = (t.resolved_at - t.created_at).total_seconds() / 3600
            resolve_times.append(resolve_time)
    avg_resolve_time = sum(resolve_times) / len(resolve_times) if resolve_times else 0.0
    
    open_tickets = len([t for t in tickets if t.status == TicketStatus.OPEN])
    in_progress = len([t for t in tickets if t.status == TicketStatus.IN_PROGRESS])
    resolved = len([t for t in tickets if t.status == TicketStatus.RESOLVED])
    
    return EmployeeWithStats(
        **employee.model_dump(),
        active_tickets=len(active),
        critical_tickets=len(critical),
        resolved_this_month=len(resolved_this_month),
        avg_resolve_time=round(avg_resolve_time, 1),
        open_tickets=open_tickets,
        in_progress_tickets=in_progress,
        resolved_tickets=resolved
    )


def list_employees(search: Optional[str] = None) -> list[EmployeeWithStats]:
    """List all employees with stats."""
    employees = list(_store["employees"].values())
    
    if search:
        search_lower = search.lower()
        employees = [e for e in employees if (
            search_lower in e.name.lower() or
            search_lower in e.specialization.lower() or
            any(search_lower in skill.lower() for skill in e.skills)
        )]
    
    return [_compute_employee_stats(e) for e in employees]


def update_employee(employee_id: str, data: EmployeeUpdate) -> Optional[Employee]:
    """Update an employee."""
    employee = get_employee(employee_id)
    if not employee:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    updated_employee = employee.model_copy(update=update_data)
    _store["employees"][employee_id] = updated_employee
    
    return updated_employee


# --- Activity CRUD ---
def create_activity(data: ActivityCreate) -> Activity:
    """Create a new activity."""
    activity_id = str(uuid.uuid4())
    
    activity = Activity(
        id=activity_id,
        ticket_id=data.ticket_id,
        user_id=data.user_id,
        user_name=data.user_name,
        action_type=data.action_type,
        details=data.details,
        created_at=datetime.utcnow()
    )
    _store["activities"][activity_id] = activity
    return activity


def list_activities(ticket_id: str) -> list[Activity]:
    """List activities for a ticket."""
    activities = [a for a in _store["activities"].values() if a.ticket_id == ticket_id]
    activities.sort(key=lambda x: x.created_at)
    return activities


# --- Note CRUD ---
def create_note(ticket_id: str, data: NoteCreate, user_id: str = "admin", user_name: str = "Admin") -> Note:
    """Create a new note."""
    note_id = str(uuid.uuid4())
    
    note = Note(
        id=note_id,
        ticket_id=ticket_id,
        user_id=user_id,
        user_name=user_name,
        content=data.content,
        created_at=datetime.utcnow()
    )
    _store["notes"][note_id] = note
    
    # Create activity
    create_activity(ActivityCreate(
        ticket_id=ticket_id,
        user_id=user_id,
        user_name=user_name,
        action_type=ActivityType.NOTE,
        details=f'{user_name} added: "{data.content[:50]}..."' if len(data.content) > 50 else f'{user_name} added: "{data.content}"'
    ))
    
    return note


# --- Dashboard Helpers ---
def get_dashboard_summary() -> dict:
    """Get dashboard summary statistics."""
    tickets = list(_store["tickets"].values())
    now = datetime.utcnow()
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    
    total = len(tickets)
    open_count = len([t for t in tickets if t.status == TicketStatus.OPEN])
    in_progress = len([t for t in tickets if t.status == TicketStatus.IN_PROGRESS])
    resolved_today = len([t for t in tickets if t.resolved_at and t.resolved_at >= today_start])
    
    # Count SLA breached
    sla_breached = 0
    for t in tickets:
        if t.status not in [TicketStatus.RESOLVED, TicketStatus.CLOSED]:
            deadline = t.sla_override_deadline or t.sla_resolution_deadline
            if now > deadline:
                sla_breached += 1
    
    # Calculate average resolve time
    resolve_times = []
    for t in tickets:
        if t.resolved_at:
            resolve_time = (t.resolved_at - t.created_at).total_seconds() / 3600
            resolve_times.append(resolve_time)
    avg_resolve_time = sum(resolve_times) / len(resolve_times) if resolve_times else 0.0
    
    return {
        "total_tickets": total,
        "open_tickets": open_count,
        "in_progress_tickets": in_progress,
        "resolved_today": resolved_today,
        "sla_breached": sla_breached,
        "avg_resolve_time": round(avg_resolve_time, 1),
        "last_updated": now
    }


def get_tickets_by_status() -> dict:
    """Get tickets grouped by status."""
    tickets = list(_store["tickets"].values())
    
    return {
        "open": [t for t in tickets if t.status == TicketStatus.OPEN],
        "in_progress": [t for t in tickets if t.status == TicketStatus.IN_PROGRESS],
        "resolved": [t for t in tickets if t.status == TicketStatus.RESOLVED]
    }


def get_tickets_by_priority() -> dict:
    """Get ticket counts by priority."""
    tickets = list(_store["tickets"].values())
    
    return {
        "critical": len([t for t in tickets if t.priority == TicketPriority.CRITICAL]),
        "high": len([t for t in tickets if t.priority == TicketPriority.HIGH]),
        "medium": len([t for t in tickets if t.priority == TicketPriority.MEDIUM]),
        "low": len([t for t in tickets if t.priority == TicketPriority.LOW])
    }


def get_employee_workload() -> list[dict]:
    """Get workload for all employees."""
    employees = list(_store["employees"].values())
    result = []
    
    for emp in employees:
        stats = _compute_employee_stats(emp)
        result.append({
            "employee_id": emp.id,
            "employee_name": emp.name,
            "initials": _get_initials(emp.name),
            "open_tickets": stats.open_tickets,
            "in_progress_tickets": stats.in_progress_tickets,
            "resolved_tickets": stats.resolved_tickets,
            "status": emp.availability
        })
    
    return result


def get_sla_health() -> dict:
    """Get SLA health metrics."""
    tickets = [t for t in _store["tickets"].values() if t.status not in [TicketStatus.CLOSED]]
    now = datetime.utcnow()
    
    within_sla = 0
    at_risk = 0
    breached = 0
    
    for t in tickets:
        status, _ = _calculate_sla_status(t)
        if status == "Breached":
            breached += 1
        elif status == "At Risk":
            at_risk += 1
        else:
            within_sla += 1
    
    total = len(tickets) or 1
    return {
        "within_sla": within_sla,
        "within_sla_percent": round(within_sla / total * 100, 0),
        "at_risk": at_risk,
        "at_risk_percent": round(at_risk / total * 100, 0),
        "breached": breached,
        "breached_percent": round(breached / total * 100, 0)
    }


def get_breached_tickets() -> list[dict]:
    """Get list of SLA-breached tickets."""
    tickets = [t for t in _store["tickets"].values() 
               if t.status not in [TicketStatus.RESOLVED, TicketStatus.CLOSED]]
    now = datetime.utcnow()
    
    breached = []
    for t in tickets:
        deadline = t.sla_override_deadline or t.sla_resolution_deadline
        if now > deadline:
            overdue = (now - deadline).total_seconds() / 3600
            if overdue >= 24:
                overdue_str = f"{int(overdue // 24)}d overdue"
            else:
                overdue_str = f"{int(overdue)}h overdue"
            
            breached.append({
                "id": t.id,
                "ticket_number": t.ticket_number,
                "title": t.title[:30] + "..." if len(t.title) > 30 else t.title,
                "assignee_name": t.assignee_name or "Unassigned",
                "overdue_duration": overdue_str
            })
    
    return breached


def get_category_stats() -> list[dict]:
    """Get ticket counts by category."""
    tickets = list(_store["tickets"].values())
    
    category_icons = {
        TicketCategory.INFRASTRUCTURE: "🖥",
        TicketCategory.NETWORK: "🌐",
        TicketCategory.SOFTWARE: "💻",
        TicketCategory.HARDWARE: "🖨",
        TicketCategory.ONBOARDING: "👤",
        TicketCategory.FACILITIES: "🏢",
        TicketCategory.EMAIL_COMMS: "📧"
    }
    
    counts = {}
    for t in tickets:
        counts[t.category] = counts.get(t.category, 0) + 1
    
    result = []
    for cat, count in sorted(counts.items(), key=lambda x: x[1], reverse=True):
        result.append({
            "category": cat.value,
            "count": count,
            "icon": category_icons.get(cat, "📁")
        })
    
    return result


# --- Reports Helpers ---
def get_monthly_report(month: int, year: int) -> dict:
    """Get monthly report data."""
    tickets = list(_store["tickets"].values())
    
    # Filter tickets for the month
    month_start = datetime(year, month, 1)
    if month == 12:
        month_end = datetime(year + 1, 1, 1)
    else:
        month_end = datetime(year, month + 1, 1)
    
    month_tickets = [t for t in tickets if month_start <= t.created_at < month_end]
    resolved = [t for t in month_tickets if t.resolved_at]
    
    # Calculate SLA met percentage
    sla_met = 0
    for t in resolved:
        deadline = t.sla_override_deadline or t.sla_resolution_deadline
        if t.resolved_at <= deadline:
            sla_met += 1
    sla_met_percent = (sla_met / len(resolved) * 100) if resolved else 0
    
    # Calculate average resolve time
    resolve_times = []
    for t in resolved:
        resolve_time = (t.resolved_at - t.created_at).total_seconds() / 3600
        resolve_times.append(resolve_time)
    avg_time = sum(resolve_times) / len(resolve_times) if resolve_times else 0
    
    return {
        "month": month_start.strftime("%b"),
        "year": year,
        "total_tickets": len(month_tickets),
        "resolved": len(resolved),
        "sla_met_percent": round(sla_met_percent, 0),
        "avg_resolve_time": round(avg_time, 1),
        "reopened": 8,  # Mock data
        "csat_score": 4.6  # Mock data
    }


def get_ticket_volume(month: int, year: int) -> list[dict]:
    """Get daily ticket volume for a month."""
    tickets = list(_store["tickets"].values())
    
    month_start = datetime(year, month, 1)
    if month == 12:
        month_end = datetime(year + 1, 1, 1)
    else:
        month_end = datetime(year, month + 1, 1)
    
    month_tickets = [t for t in tickets if month_start <= t.created_at < month_end]
    
    # Group by day
    daily_counts = {}
    for t in month_tickets:
        day = t.created_at.date()
        daily_counts[day] = daily_counts.get(day, 0) + 1
    
    # Find max for spike detection
    max_count = max(daily_counts.values()) if daily_counts else 0
    
    result = []
    current = month_start.date()
    end = (month_end - timedelta(days=1)).date()
    
    while current <= end:
        count = daily_counts.get(current, 0)
        result.append({
            "date": current.isoformat(),
            "count": count,
            "is_spike": count >= max_count * 0.9 and count > 0
        })
        current += timedelta(days=1)
    
    return result


def get_employee_performance() -> list[dict]:
    """Get employee performance data."""
    employees = list(_store["employees"].values())
    colors = ["#818CF8", "#34D399", "#F472B6", "#FBBF24", "#F97316"]
    
    result = []
    for i, emp in enumerate(employees):
        stats = _compute_employee_stats(emp)
        
        # Calculate SLA percentage
        emp_tickets = [t for t in _store["tickets"].values() 
                      if t.assignee_id == emp.id and t.resolved_at]
        sla_met = 0
        for t in emp_tickets:
            deadline = t.sla_override_deadline or t.sla_resolution_deadline
            if t.resolved_at <= deadline:
                sla_met += 1
        sla_percent = (sla_met / len(emp_tickets) * 100) if emp_tickets else 0
        
        result.append({
            "employee_id": emp.id,
            "employee_name": emp.name,
            "initials": _get_initials(emp.name),
            "avatar_color": colors[i % len(colors)],
            "resolved": stats.resolved_this_month,
            "sla_percent": round(sla_percent, 0),
            "avg_time": stats.avg_resolve_time,
            "is_on_leave": emp.availability == EmployeeAvailability.ON_LEAVE
        })
    
    return result


def get_sla_compliance() -> list[dict]:
    """Get SLA compliance by priority."""
    tickets = list(_store["tickets"].values())
    
    priorities = [
        (TicketPriority.CRITICAL, "4h"),
        (TicketPriority.HIGH, "8h"),
        (TicketPriority.MEDIUM, "24h"),
        (TicketPriority.LOW, "72h")
    ]
    
    result = []
    for priority, target in priorities:
        priority_tickets = [t for t in tickets if t.priority == priority and t.resolved_at]
        
        if priority_tickets:
            total_time = sum((t.resolved_at - t.created_at).total_seconds() / 3600 
                           for t in priority_tickets)
            avg_time = total_time / len(priority_tickets)
            target_hours = SLA_CONFIG[priority]["resolution_hours"]
            is_met = avg_time <= target_hours
        else:
            avg_time = 0
            is_met = True
        
        result.append({
            "priority": priority.value,
            "target": target,
            "actual": f"{avg_time:.1f}h",
            "is_met": is_met
        })
    
    return result


# --- Seed Data ---
def _seed():
    """Seed initial data."""
    if _store["employees"]:
        return  # Already seeded
    
    # Create employees
    employees_data = [
        {"name": "James Dornan", "email": "james@company.com", "role": "Senior Engineer", 
         "specialization": "Infrastructure", "skills": ["Linux/Unix", "Networking", "AWS"],
         "availability": EmployeeAvailability.AVAILABLE, "join_date": date(2022, 7, 15)},
        {"name": "Kira P.", "email": "kira@company.com", "role": "Mid Engineer",
         "specialization": "Network & Security", "skills": ["Cisco/VPN", "Firewalls"],
         "availability": EmployeeAvailability.BUSY, "join_date": date(2023, 3, 1)},
        {"name": "Sara Patel", "email": "sara@company.com", "role": "Junior Engineer",
         "specialization": "Software Support", "skills": ["Windows", "Office365"],
         "availability": EmployeeAvailability.AVAILABLE, "join_date": date(2024, 1, 10)},
        {"name": "Ryan Torres", "email": "ryan@company.com", "role": "Senior Engineer",
         "specialization": "Hardware", "skills": ["Printers", "Servers"],
         "availability": EmployeeAvailability.ON_LEAVE, "join_date": date(2021, 5, 20),
         "leave_start": date(2026, 7, 22), "leave_end": date(2026, 7, 25)},
        {"name": "Anna Nguyen", "email": "anna@company.com", "role": "Mid Engineer",
         "specialization": "DevOps", "skills": ["Docker", "Kubernetes", "CI/CD"],
         "availability": EmployeeAvailability.AVAILABLE, "join_date": date(2023, 9, 1)},
    ]
    
    employee_ids = []
    for emp_data in employees_data:
        emp_id = str(uuid.uuid4())
        join_date = emp_data.pop("join_date")
        leave_start = emp_data.pop("leave_start", None)
        leave_end = emp_data.pop("leave_end", None)
        
        employee = Employee(
            id=emp_id,
            join_date=join_date,
            leave_start=leave_start,
            leave_end=leave_end,
            created_at=datetime.utcnow(),
            **emp_data
        )
        _store["employees"][emp_id] = employee
        employee_ids.append(emp_id)
    
    james_id, kira_id, sara_id, ryan_id, anna_id = employee_ids
    
    # Create tickets (from most recent to oldest)
    now = datetime.utcnow()
    tickets_data = [
        {"title": "Production server down — all services affected", "category": TicketCategory.INFRASTRUCTURE,
         "priority": TicketPriority.CRITICAL, "status": TicketStatus.IN_PROGRESS,
         "reporter_name": "Sarah Lin", "reporter_email": "sarah@company.com",
         "affected_service": "Web Application, API", "location": "Engineering — Floor 4",
         "description": "The main production server went offline at approximately 09:10 AM. All customer-facing services are unavailable including the web app, API endpoints, and dashboards.",
         "assignee_id": james_id, "created_hours_ago": 2},
        {"title": "Unable to access email — entire HR department", "category": TicketCategory.EMAIL_COMMS,
         "priority": TicketPriority.HIGH, "status": TicketStatus.OPEN,
         "reporter_name": "Mike K.", "description": "HR team cannot access their email accounts since this morning.",
         "assignee_id": None, "created_hours_ago": 3},
        {"title": "VPN disconnects every 30 minutes", "category": TicketCategory.NETWORK,
         "priority": TicketPriority.MEDIUM, "status": TicketStatus.IN_PROGRESS,
         "reporter_name": "Anna N.", "description": "Remote workers experiencing frequent VPN disconnections.",
         "assignee_id": kira_id, "created_hours_ago": 5},
        {"title": "Printer on floor 3 not responding", "category": TicketCategory.HARDWARE,
         "priority": TicketPriority.MEDIUM, "status": TicketStatus.OPEN,
         "reporter_name": "Carlos B.", "description": "Main printer on floor 3 shows offline status.",
         "assignee_id": sara_id, "created_hours_ago": 34},
        {"title": "New employee laptop setup request", "category": TicketCategory.ONBOARDING,
         "priority": TicketPriority.LOW, "status": TicketStatus.OPEN,
         "reporter_name": "HR Team", "description": "New hire starting next week needs laptop configured.",
         "assignee_id": None, "created_hours_ago": 37},
        {"title": "Software license renewal — Adobe Suite", "category": TicketCategory.SOFTWARE,
         "priority": TicketPriority.HIGH, "status": TicketStatus.IN_PROGRESS,
         "reporter_name": "Design Team", "description": "Adobe Creative Suite licenses expiring soon.",
         "assignee_id": james_id, "created_hours_ago": 48},
        {"title": "Monitor flickering — Desk 24B", "category": TicketCategory.HARDWARE,
         "priority": TicketPriority.LOW, "status": TicketStatus.RESOLVED,
         "reporter_name": "Ryan T.", "description": "Monitor at desk 24B has intermittent flickering.",
         "assignee_id": kira_id, "created_hours_ago": 72, "resolved": True},
        {"title": "Meeting room booking system error", "category": TicketCategory.FACILITIES,
         "priority": TicketPriority.MEDIUM, "status": TicketStatus.CLOSED,
         "reporter_name": "Laura W.", "description": "Room booking system showing incorrect availability.",
         "assignee_id": sara_id, "created_hours_ago": 96, "closed": True},
    ]
    
    for ticket_data in tickets_data:
        _store["ticket_counter"] += 1
        ticket_id = str(uuid.uuid4())
        
        created_at = now - timedelta(hours=ticket_data.pop("created_hours_ago"))
        assignee_id = ticket_data.pop("assignee_id")
        resolved = ticket_data.pop("resolved", False)
        closed = ticket_data.pop("closed", False)
        
        sla = SLA_CONFIG[ticket_data["priority"]]
        
        assignee_name = None
        if assignee_id:
            emp = _store["employees"].get(assignee_id)
            assignee_name = emp.name if emp else None
        
        resolved_at = None
        closed_at = None
        if resolved:
            resolved_at = created_at + timedelta(hours=2.5)
        if closed:
            resolved_at = created_at + timedelta(hours=3)
            closed_at = created_at + timedelta(hours=4)
        
        ticket = Ticket(
            id=ticket_id,
            ticket_number=f"#INC-{_store['ticket_counter']}",
            status=ticket_data.pop("status"),
            assignee_id=assignee_id,
            assignee_name=assignee_name,
            sla_response_deadline=created_at + timedelta(hours=sla["response_hours"]),
            sla_resolution_deadline=created_at + timedelta(hours=sla["resolution_hours"]),
            created_at=created_at,
            resolved_at=resolved_at,
            closed_at=closed_at,
            **ticket_data
        )
        _store["tickets"][ticket_id] = ticket
        
        # Create activity for ticket creation
        create_activity(ActivityCreate(
            ticket_id=ticket_id,
            user_id="system",
            user_name=ticket.reporter_name,
            action_type=ActivityType.CREATED,
            details=f"Ticket created by {ticket.reporter_name}"
        ))
        
        # Create assignment activity if assigned
        if assignee_id:
            create_activity(ActivityCreate(
                ticket_id=ticket_id,
                user_id="admin",
                user_name="Admin",
                action_type=ActivityType.ASSIGNED,
                details=f"Admin assigned ticket to {assignee_name}"
            ))


# Call seed on module load
_seed()
