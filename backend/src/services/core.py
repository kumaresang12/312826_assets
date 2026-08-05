"""In-memory data store and CRUD operations for AIRE Worklist Dashboard."""

import uuid
from datetime import datetime, date, timedelta
from typing import Optional

from src.schemas import (
    Category, CategoryCreate,
    Priority, PriorityCreate,
    Employee, EmployeeCreate, EmployeeUpdate, EmployeeStatus, EmployeeLevel,
    Ticket, TicketCreate, TicketUpdate, TicketStatus,
    Activity, ActivityCreate, ActivityType,
    User, UserCreate,
    Attachment, AttachmentCreate,
)

# In-memory store
_store: dict = {
    "categories": {},
    "priorities": {},
    "employees": {},
    "tickets": {},
    "activities": {},
    "users": {},
    "attachments": {},
    "ticket_counter": 1000,
}


def _generate_id() -> str:
    return str(uuid.uuid4())


def _now() -> datetime:
    return datetime.utcnow()


# Category CRUD
def create_category(data: CategoryCreate) -> Category:
    cat_id = _generate_id()
    category = Category(
        id=cat_id,
        name=data.name,
        icon=data.icon,
        is_active=data.is_active,
    )
    _store["categories"][cat_id] = category
    return category


def get_category(cat_id: str) -> Optional[Category]:
    return _store["categories"].get(cat_id)


def list_categories() -> list[Category]:
    return list(_store["categories"].values())


# Priority CRUD
def create_priority(data: PriorityCreate) -> Priority:
    prio_id = _generate_id()
    priority = Priority(
        id=prio_id,
        name=data.name,
        level=data.level,
        response_hours=data.response_hours,
        resolution_hours=data.resolution_hours,
        color=data.color,
    )
    _store["priorities"][prio_id] = priority
    return priority


def get_priority(prio_id: str) -> Optional[Priority]:
    return _store["priorities"].get(prio_id)


def list_priorities() -> list[Priority]:
    return sorted(_store["priorities"].values(), key=lambda p: p.level)


# User CRUD
def create_user(data: UserCreate) -> User:
    user_id = _generate_id()
    user = User(
        id=user_id,
        email=data.email,
        name=data.name,
        role=data.role,
    )
    _store["users"][user_id] = user
    return user


def get_user(user_id: str) -> Optional[User]:
    return _store["users"].get(user_id)


def list_users() -> list[User]:
    return list(_store["users"].values())


# Employee CRUD
def create_employee(data: EmployeeCreate) -> Employee:
    emp_id = _generate_id()
    now = _now()
    employee = Employee(
        id=emp_id,
        name=data.name,
        email=data.email,
        role=data.role,
        level=data.level,
        specialty=data.specialty,
        skills=data.skills,
        status=data.status,
        leave_start=data.leave_start,
        leave_end=data.leave_end,
        joined_at=data.joined_at or date.today(),
        created_at=now,
        updated_at=now,
    )
    _store["employees"][emp_id] = employee
    return employee


def get_employee(emp_id: str) -> Optional[Employee]:
    return _store["employees"].get(emp_id)


def list_employees() -> list[Employee]:
    return list(_store["employees"].values())


def update_employee(emp_id: str, data: EmployeeUpdate) -> Optional[Employee]:
    emp = _store["employees"].get(emp_id)
    if not emp:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    emp_dict = emp.model_dump()
    emp_dict.update(update_data)
    emp_dict["updated_at"] = _now()
    
    updated = Employee(**emp_dict)
    _store["employees"][emp_id] = updated
    return updated


def get_employee_stats(emp_id: str) -> dict:
    """Get workload statistics for an employee."""
    tickets = list_tickets(assignee_id=emp_id)
    open_count = sum(1 for t in tickets if t.status == TicketStatus.OPEN)
    in_progress = sum(1 for t in tickets if t.status == TicketStatus.IN_PROGRESS)
    resolved = [t for t in tickets if t.status in (TicketStatus.RESOLVED, TicketStatus.CLOSED)]
    resolved_count = len(resolved)
    
    # Calculate average resolve time
    avg_time = 0.0
    if resolved:
        total_time = sum(
            (t.resolved_at - t.created_at).total_seconds() / 3600
            for t in resolved if t.resolved_at
        )
        avg_time = round(total_time / len(resolved), 1)
    
    return {
        "open_count": open_count,
        "in_progress_count": in_progress,
        "resolved_count": resolved_count,
        "avg_resolve_time_hours": avg_time,
    }


# Ticket CRUD
def create_ticket(data: TicketCreate) -> Ticket:
    ticket_id = _generate_id()
    now = _now()
    
    # Get related entities
    category = get_category(data.category_id)
    priority = get_priority(data.priority_id)
    user = get_user(data.reporter_id)
    
    if not category or not priority or not user:
        raise ValueError("Invalid category, priority, or reporter ID")
    
    # Generate human-readable ticket ID
    _store["ticket_counter"] += 1
    display_id = f"INC-{_store['ticket_counter']}"
    
    # Calculate SLA deadlines
    sla_response = now + timedelta(hours=priority.response_hours)
    sla_resolution = now + timedelta(hours=priority.resolution_hours)
    
    ticket = Ticket(
        id=ticket_id,
        ticket_id=display_id,
        title=data.title,
        description=data.description,
        reporter_id=data.reporter_id,
        reporter_name=user.name,
        reporter_email=user.email,
        category_id=data.category_id,
        category_name=category.name,
        priority_id=data.priority_id,
        priority_name=priority.name,
        priority_level=priority.level,
        status=TicketStatus.OPEN,
        affected_service=data.affected_service,
        location=data.location,
        contact_email=data.contact_email,
        sla_response_at=sla_response,
        sla_resolution_at=sla_resolution,
        created_at=now,
        updated_at=now,
    )
    _store["tickets"][ticket_id] = ticket
    
    # Create initial activity
    create_activity(ticket_id, ActivityCreate(
        type=ActivityType.CREATED,
        content=f"Ticket created by {user.name}",
    ), user.id, user.name)
    
    return ticket


def get_ticket(ticket_id: str) -> Optional[Ticket]:
    return _store["tickets"].get(ticket_id)


def list_tickets(
    status: Optional[TicketStatus] = None,
    priority_id: Optional[str] = None,
    category_id: Optional[str] = None,
    assignee_id: Optional[str] = None,
    search: Optional[str] = None,
) -> list[Ticket]:
    tickets = list(_store["tickets"].values())
    
    if status:
        tickets = [t for t in tickets if t.status == status]
    if priority_id:
        tickets = [t for t in tickets if t.priority_id == priority_id]
    if category_id:
        tickets = [t for t in tickets if t.category_id == category_id]
    if assignee_id:
        tickets = [t for t in tickets if t.assignee_id == assignee_id]
    if search:
        search_lower = search.lower()
        tickets = [
            t for t in tickets
            if search_lower in t.ticket_id.lower()
            or search_lower in t.title.lower()
            or search_lower in t.reporter_name.lower()
        ]
    
    return sorted(tickets, key=lambda t: t.created_at, reverse=True)


def update_ticket(ticket_id: str, data: TicketUpdate, actor_id: str = None, actor_name: str = None) -> Optional[Ticket]:
    ticket = _store["tickets"].get(ticket_id)
    if not ticket:
        return None
    
    old_status = ticket.status
    old_assignee = ticket.assignee_id
    
    update_data = data.model_dump(exclude_unset=True)
    ticket_dict = ticket.model_dump()
    
    # Handle assignee change
    if "assignee_id" in update_data and update_data["assignee_id"]:
        employee = get_employee(update_data["assignee_id"])
        if employee:
            update_data["assignee_name"] = employee.name
    
    # Handle category change
    if "category_id" in update_data:
        category = get_category(update_data["category_id"])
        if category:
            update_data["category_name"] = category.name
    
    # Handle priority change
    if "priority_id" in update_data:
        priority = get_priority(update_data["priority_id"])
        if priority:
            update_data["priority_name"] = priority.name
            update_data["priority_level"] = priority.level
    
    # Handle status change to resolved
    if "status" in update_data and update_data["status"] in (TicketStatus.RESOLVED, TicketStatus.CLOSED):
        if not ticket.resolved_at:
            update_data["resolved_at"] = _now()
    
    ticket_dict.update(update_data)
    ticket_dict["updated_at"] = _now()
    
    updated = Ticket(**ticket_dict)
    _store["tickets"][ticket_id] = updated
    
    # Create activity for status change
    if actor_id and "status" in update_data and update_data["status"] != old_status:
        create_activity(ticket_id, ActivityCreate(
            type=ActivityType.STATUS_CHANGE,
            content=f"Status changed from {old_status.value} to {update_data['status'].value}",
            metadata={"old_status": old_status.value, "new_status": update_data["status"].value}
        ), actor_id, actor_name or "System")
    
    # Create activity for assignment change
    if actor_id and "assignee_id" in update_data and update_data["assignee_id"] != old_assignee:
        emp = get_employee(update_data["assignee_id"]) if update_data["assignee_id"] else None
        create_activity(ticket_id, ActivityCreate(
            type=ActivityType.ASSIGNMENT,
            content=f"Assigned to {emp.name}" if emp else "Unassigned",
            metadata={"assignee_id": update_data["assignee_id"]}
        ), actor_id, actor_name or "System")
    
    return updated


def assign_ticket(ticket_id: str, employee_id: str, actor_id: str, actor_name: str, sla_override: datetime = None) -> Optional[Ticket]:
    """Assign a ticket to an employee."""
    employee = get_employee(employee_id)
    if not employee:
        return None
    
    update_data = TicketUpdate(assignee_id=employee_id)
    if sla_override:
        update_data.sla_override_at = sla_override
    
    return update_ticket(ticket_id, update_data, actor_id, actor_name)


# Activity CRUD
def create_activity(ticket_id: str, data: ActivityCreate, actor_id: str, actor_name: str) -> Activity:
    act_id = _generate_id()
    activity = Activity(
        id=act_id,
        ticket_id=ticket_id,
        actor_id=actor_id,
        actor_name=actor_name,
        type=data.type,
        content=data.content,
        metadata=data.metadata,
        is_internal=data.is_internal,
        created_at=_now(),
    )
    _store["activities"][act_id] = activity
    return activity


def list_activities(ticket_id: str) -> list[Activity]:
    activities = [a for a in _store["activities"].values() if a.ticket_id == ticket_id]
    return sorted(activities, key=lambda a: a.created_at, reverse=True)


# Attachment CRUD
def create_attachment(ticket_id: str, data: AttachmentCreate, uploaded_by: str) -> Attachment:
    att_id = _generate_id()
    attachment = Attachment(
        id=att_id,
        ticket_id=ticket_id,
        filename=data.filename,
        file_type=data.file_type,
        file_size=data.file_size,
        storage_path=f"/attachments/{ticket_id}/{att_id}",
        uploaded_by=uploaded_by,
        created_at=_now(),
    )
    _store["attachments"][att_id] = attachment
    return attachment


def list_attachments(ticket_id: str) -> list[Attachment]:
    return [a for a in _store["attachments"].values() if a.ticket_id == ticket_id]


# Dashboard functions
def get_dashboard_metrics() -> dict:
    """Get all dashboard KPIs."""
    tickets = list_tickets()
    now = _now()
    today_start = datetime(now.year, now.month, now.day)
    
    total = len(tickets)
    open_count = sum(1 for t in tickets if t.status == TicketStatus.OPEN)
    in_progress = sum(1 for t in tickets if t.status == TicketStatus.IN_PROGRESS)
    resolved_today = sum(
        1 for t in tickets
        if t.status in (TicketStatus.RESOLVED, TicketStatus.CLOSED)
        and t.resolved_at and t.resolved_at >= today_start
    )
    
    # SLA breached count
    breached = sum(
        1 for t in tickets
        if t.status not in (TicketStatus.RESOLVED, TicketStatus.CLOSED)
        and now > (t.sla_override_at or t.sla_resolution_at)
    )
    
    # Average resolve time
    resolved_tickets = [
        t for t in tickets
        if t.status in (TicketStatus.RESOLVED, TicketStatus.CLOSED) and t.resolved_at
    ]
    avg_time = 0.0
    if resolved_tickets:
        total_time = sum(
            (t.resolved_at - t.created_at).total_seconds() / 3600
            for t in resolved_tickets
        )
        avg_time = round(total_time / len(resolved_tickets), 1)
    
    return {
        "total_tickets": total,
        "open_tickets": open_count,
        "in_progress_tickets": in_progress,
        "resolved_today": resolved_today,
        "sla_breached": breached,
        "avg_resolve_time_hours": avg_time,
        "last_updated": now,
    }


def get_tickets_by_status() -> list[dict]:
    """Get ticket distribution by status."""
    result = []
    for status in TicketStatus:
        tickets = list_tickets(status=status)
        result.append({
            "status": status.value,
            "count": len(tickets),
            "tickets": tickets[:10],  # Limit to 10 per status for dashboard
        })
    return result


def get_tickets_by_priority() -> list[dict]:
    """Get ticket distribution by priority."""
    priorities = list_priorities()
    tickets = list_tickets()
    
    result = []
    for prio in priorities:
        count = sum(1 for t in tickets if t.priority_id == prio.id)
        result.append({
            "priority": prio.name,
            "count": count,
            "color": prio.color,
        })
    return result


def get_top_categories(limit: int = 5) -> list[dict]:
    """Get top categories by ticket count."""
    categories = list_categories()
    tickets = list_tickets()
    
    counts = []
    for cat in categories:
        count = sum(1 for t in tickets if t.category_id == cat.id)
        counts.append({
            "category_id": cat.id,
            "category_name": cat.name,
            "icon": cat.icon,
            "count": count,
        })
    
    return sorted(counts, key=lambda c: c["count"], reverse=True)[:limit]


def get_employee_workload() -> list[dict]:
    """Get workload for all employees."""
    employees = list_employees()
    result = []
    
    for emp in employees:
        stats = get_employee_stats(emp.id)
        result.append({
            "employee_id": emp.id,
            "employee_name": emp.name,
            "open_count": stats["open_count"],
            "in_progress_count": stats["in_progress_count"],
            "resolved_count": stats["resolved_count"],
            "status": emp.status.value,
        })
    
    return result


def get_sla_health() -> dict:
    """Get SLA health breakdown."""
    tickets = [t for t in list_tickets() if t.status not in (TicketStatus.RESOLVED, TicketStatus.CLOSED)]
    now = _now()
    
    if not tickets:
        return {
            "within_sla_count": 0,
            "within_sla_percent": 100.0,
            "at_risk_count": 0,
            "at_risk_percent": 0.0,
            "breached_count": 0,
            "breached_percent": 0.0,
        }
    
    total = len(tickets)
    breached = 0
    at_risk = 0
    within = 0
    
    for t in tickets:
        deadline = t.sla_override_at or t.sla_resolution_at
        time_left = (deadline - now).total_seconds() / 3600
        
        if time_left < 0:
            breached += 1
        elif time_left < 2:  # At risk if less than 2 hours left
            at_risk += 1
        else:
            within += 1
    
    return {
        "within_sla_count": within,
        "within_sla_percent": round(within / total * 100, 1),
        "at_risk_count": at_risk,
        "at_risk_percent": round(at_risk / total * 100, 1),
        "breached_count": breached,
        "breached_percent": round(breached / total * 100, 1),
    }


def get_breached_tickets() -> list[dict]:
    """Get list of SLA breached tickets."""
    tickets = [t for t in list_tickets() if t.status not in (TicketStatus.RESOLVED, TicketStatus.CLOSED)]
    now = _now()
    
    breached = []
    for t in tickets:
        deadline = t.sla_override_at or t.sla_resolution_at
        if now > deadline:
            overdue_hours = round((now - deadline).total_seconds() / 3600, 1)
            breached.append({
                "ticket_id": t.id,
                "ticket_display_id": t.ticket_id,
                "title": t.title,
                "assignee_name": t.assignee_name,
                "overdue_hours": overdue_hours,
            })
    
    return breached


# Reports functions
def get_monthly_report(year: int, month: int) -> dict:
    """Get monthly performance report."""
    tickets = list_tickets()
    
    # Filter to month
    month_tickets = [
        t for t in tickets
        if t.created_at.year == year and t.created_at.month == month
    ]
    
    resolved = [t for t in month_tickets if t.status in (TicketStatus.RESOLVED, TicketStatus.CLOSED)]
    
    # SLA met
    sla_met = sum(
        1 for t in resolved
        if t.resolved_at and t.resolved_at <= (t.sla_override_at or t.sla_resolution_at)
    )
    sla_percent = round(sla_met / len(resolved) * 100, 1) if resolved else 100.0
    
    # Average resolve time
    avg_time = 0.0
    if resolved:
        total_time = sum(
            (t.resolved_at - t.created_at).total_seconds() / 3600
            for t in resolved if t.resolved_at
        )
        avg_time = round(total_time / len(resolved), 1)
    
    return {
        "month": month,
        "year": year,
        "total_tickets": len(month_tickets),
        "resolved_tickets": len(resolved),
        "sla_met_percent": sla_percent,
        "avg_resolve_time_hours": avg_time,
        "reopened_count": 8,  # Mock data
        "csat_score": 4.6,  # Mock data
    }


def get_ticket_volume(year: int, month: int) -> list[dict]:
    """Get daily ticket volume for a month."""
    import calendar
    
    tickets = list_tickets()
    days_in_month = calendar.monthrange(year, month)[1]
    
    result = []
    for day in range(1, days_in_month + 1):
        day_tickets = [
            t for t in tickets
            if t.created_at.year == year
            and t.created_at.month == month
            and t.created_at.day == day
        ]
        count = len(day_tickets)
        avg_count = len(tickets) / days_in_month if tickets else 0
        result.append({
            "date": f"{year}-{month:02d}-{day:02d}",
            "count": count,
            "spike": count > avg_count * 1.5,
        })
    
    return result


def get_employee_performance(year: int, month: int) -> list[dict]:
    """Get employee performance for a month."""
    employees = list_employees()
    tickets = list_tickets()
    
    result = []
    for emp in employees:
        emp_tickets = [t for t in tickets if t.assignee_id == emp.id]
        resolved = [
            t for t in emp_tickets
            if t.status in (TicketStatus.RESOLVED, TicketStatus.CLOSED)
            and t.resolved_at
            and t.resolved_at.year == year
            and t.resolved_at.month == month
        ]
        
        sla_met = sum(
            1 for t in resolved
            if t.resolved_at <= (t.sla_override_at or t.sla_resolution_at)
        )
        sla_percent = round(sla_met / len(resolved) * 100, 1) if resolved else 100.0
        
        avg_time = 0.0
        if resolved:
            total_time = sum(
                (t.resolved_at - t.created_at).total_seconds() / 3600
                for t in resolved
            )
            avg_time = round(total_time / len(resolved), 1)
        
        result.append({
            "employee_id": emp.id,
            "employee_name": emp.name,
            "resolved_count": len(resolved),
            "sla_met_percent": sla_percent,
            "avg_resolve_time_hours": avg_time,
        })
    
    return sorted(result, key=lambda r: r["resolved_count"], reverse=True)


def get_sla_compliance() -> list[dict]:
    """Get SLA compliance by priority."""
    priorities = list_priorities()
    tickets = list_tickets()
    
    result = []
    for prio in priorities:
        prio_tickets = [t for t in tickets if t.priority_id == prio.id]
        resolved = [
            t for t in prio_tickets
            if t.status in (TicketStatus.RESOLVED, TicketStatus.CLOSED) and t.resolved_at
        ]
        
        if not resolved:
            result.append({
                "priority": prio.name,
                "target_hours": prio.resolution_hours,
                "actual_hours": 0.0,
                "compliance_percent": 100.0,
            })
            continue
        
        # Average actual time
        total_time = sum(
            (t.resolved_at - t.created_at).total_seconds() / 3600
            for t in resolved
        )
        actual_hours = round(total_time / len(resolved), 1)
        
        # Compliance
        met = sum(
            1 for t in resolved
            if t.resolved_at <= (t.sla_override_at or t.sla_resolution_at)
        )
        compliance = round(met / len(resolved) * 100, 1)
        
        result.append({
            "priority": prio.name,
            "target_hours": prio.resolution_hours,
            "actual_hours": actual_hours,
            "compliance_percent": compliance,
        })
    
    return result


# Seed data
def _seed():
    """Seed initial data."""
    if _store["categories"]:
        return  # Already seeded
    
    # Categories
    categories_data = [
        ("Infrastructure", "server"),
        ("Email/Comms", "mail"),
        ("Network", "wifi"),
        ("Hardware", "monitor"),
        ("Software", "code"),
        ("Security", "shield"),
        ("Access Management", "key"),
    ]
    cat_map = {}
    for name, icon in categories_data:
        cat = create_category(CategoryCreate(name=name, icon=icon))
        cat_map[name] = cat.id
    
    # Priorities
    priorities_data = [
        ("Critical", 1, 1, 4, "#DC2626"),
        ("High", 2, 2, 8, "#D97706"),
        ("Medium", 3, 4, 24, "#2563EB"),
        ("Low", 4, 8, 48, "#059669"),
    ]
    prio_map = {}
    for name, level, response, resolution, color in priorities_data:
        prio = create_priority(PriorityCreate(
            name=name, level=level,
            response_hours=response, resolution_hours=resolution,
            color=color
        ))
        prio_map[name] = prio.id
    
    # Users (reporters)
    users_data = [
        ("sarah.lin@company.com", "Sarah Lin", "requester"),
        ("john.doe@company.com", "John Doe", "requester"),
        ("emily.chen@company.com", "Emily Chen", "requester"),
        ("mike.johnson@company.com", "Mike Johnson", "requester"),
        ("anna.smith@company.com", "Anna Smith", "admin"),
    ]
    user_map = {}
    for email, name, role in users_data:
        user = create_user(UserCreate(email=email, name=name, role=role))
        user_map[name] = user.id
    
    # Employees
    employees_data = [
        ("Alex Turner", "alex.turner@company.com", "Engineer", EmployeeLevel.SENIOR, "Infrastructure", ["Linux/Unix", "Networking", "AWS"], EmployeeStatus.AVAILABLE),
        ("Maria Garcia", "maria.garcia@company.com", "Engineer", EmployeeLevel.MID, "Network", ["Cisco", "Firewall", "VPN"], EmployeeStatus.BUSY),
        ("James Wilson", "james.wilson@company.com", "Analyst", EmployeeLevel.JUNIOR, "Security", ["SIEM", "Incident Response"], EmployeeStatus.AVAILABLE),
        ("Sophie Brown", "sophie.brown@company.com", "Engineer", EmployeeLevel.SENIOR, "Email/Comms", ["Exchange", "Teams", "O365"], EmployeeStatus.ON_LEAVE),
        ("David Kim", "david.kim@company.com", "Technician", EmployeeLevel.MID, "Hardware", ["Workstations", "Peripherals", "Printers"], EmployeeStatus.AVAILABLE),
        ("Lisa Wang", "lisa.wang@company.com", "Engineer", EmployeeLevel.SENIOR, "Software", ["Deployment", "Packaging", "SCCM"], EmployeeStatus.BUSY),
    ]
    emp_map = {}
    for i, (name, email, role, level, specialty, skills, status) in enumerate(employees_data):
        leave_start = None
        leave_end = None
        if status == EmployeeStatus.ON_LEAVE:
            leave_start = date.today()
            leave_end = date.today() + timedelta(days=3)
        
        emp = create_employee(EmployeeCreate(
            name=name, email=email, role=role, level=level,
            specialty=specialty, skills=skills, status=status,
            leave_start=leave_start, leave_end=leave_end,
            joined_at=date.today() - timedelta(days=365 + i * 100)
        ))
        emp_map[name] = emp.id
    
    # Tickets
    tickets_data = [
        ("VPN connection failing for remote users", "Multiple users reporting VPN disconnects", "Infrastructure", "Critical", "Sarah Lin", "Alex Turner"),
        ("Email sync issues with Outlook", "Emails not syncing properly on mobile devices", "Email/Comms", "High", "John Doe", "Sophie Brown"),
        ("New laptop setup request", "New employee starting Monday needs workstation", "Hardware", "Medium", "Emily Chen", "David Kim"),
        ("Network printer not responding", "3rd floor printer showing offline status", "Network", "Low", "Mike Johnson", "Maria Garcia"),
        ("Software license renewal", "Adobe Creative Suite licenses expiring next week", "Software", "Medium", "Anna Smith", None),
        ("Security badge not working", "Access badge deactivated after system update", "Access Management", "High", "Sarah Lin", "James Wilson"),
        ("Server disk space alert", "Production server at 90% capacity", "Infrastructure", "Critical", "John Doe", "Alex Turner"),
        ("Teams meeting connectivity issues", "Audio drops during video calls", "Email/Comms", "Medium", "Emily Chen", None),
        ("Firewall rule change request", "Need to open port 8080 for new application", "Security", "High", "Mike Johnson", "Maria Garcia"),
        ("Workstation BSOD", "Finance team workstation crashing repeatedly", "Hardware", "Critical", "Anna Smith", "David Kim"),
        ("Password reset not working", "Self-service password reset failing", "Access Management", "High", "Sarah Lin", None),
        ("WiFi dead zones on 2nd floor", "Poor connectivity in conference rooms", "Network", "Medium", "John Doe", "Maria Garcia"),
    ]
    
    now = _now()
    for i, (title, desc, cat_name, prio_name, reporter_name, assignee_name) in enumerate(tickets_data):
        # Modify created time to spread tickets
        created_offset = timedelta(hours=i * 3 + (i % 5))
        
        # Create ticket manually to control timing
        ticket_id = _generate_id()
        _store["ticket_counter"] += 1
        display_id = f"INC-{_store['ticket_counter']}"
        
        category = get_category(cat_map[cat_name])
        priority = get_priority(prio_map[prio_name])
        user = get_user(user_map[reporter_name])
        
        created_at = now - created_offset
        sla_response = created_at + timedelta(hours=priority.response_hours)
        sla_resolution = created_at + timedelta(hours=priority.resolution_hours)
        
        assignee_id = emp_map.get(assignee_name) if assignee_name else None
        emp = get_employee(assignee_id) if assignee_id else None
        
        # Determine status based on age and assignment
        status = TicketStatus.OPEN
        resolved_at = None
        if i < 3:
            status = TicketStatus.IN_PROGRESS
        elif i >= 10:
            status = TicketStatus.RESOLVED
            resolved_at = created_at + timedelta(hours=2 + i % 4)
        
        ticket = Ticket(
            id=ticket_id,
            ticket_id=display_id,
            title=title,
            description=desc,
            reporter_id=user.id,
            reporter_name=user.name,
            reporter_email=user.email,
            assignee_id=assignee_id,
            assignee_name=emp.name if emp else None,
            category_id=category.id,
            category_name=category.name,
            priority_id=priority.id,
            priority_name=priority.name,
            priority_level=priority.level,
            status=status,
            sla_response_at=sla_response,
            sla_resolution_at=sla_resolution,
            resolved_at=resolved_at,
            created_at=created_at,
            updated_at=created_at,
        )
        _store["tickets"][ticket_id] = ticket
        
        # Add activity
        create_activity(ticket_id, ActivityCreate(
            type=ActivityType.CREATED,
            content=f"Ticket created by {user.name}",
        ), user.id, user.name)
        
        if assignee_id:
            create_activity(ticket_id, ActivityCreate(
                type=ActivityType.ASSIGNMENT,
                content=f"Assigned to {emp.name}",
                metadata={"assignee_id": assignee_id}
            ), user_map["Anna Smith"], "Anna Smith")


# Run seed on import
_seed()
