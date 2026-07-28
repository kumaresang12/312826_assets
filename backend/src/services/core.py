"""In-memory storage and CRUD operations for ServiceDesk."""

import uuid
from datetime import datetime, timedelta
from typing import Optional

from src.schemas import (
    ActionType,
    ActivityLog,
    ActivityLogCreate,
    AssignRequest,
    Availability,
    BreachedTicket,
    Category,
    CategoryCount,
    DashboardData,
    DashboardSummary,
    Employee,
    EmployeeCreate,
    EmployeePerformance,
    EmployeeRole,
    EmployeeUpdate,
    EmployeeWithMetrics,
    EmployeeWorkload,
    InternalNote,
    InternalNoteCreate,
    MonthlyReport,
    Priority,
    PriorityCount,
    ReportData,
    Request,
    RequestCreate,
    RequestListResponse,
    RequestUpdate,
    SLACompliance,
    SLAHealth,
    Status,
)

# In-memory storage
_store: dict = {
    "employees": {},
    "requests": {},
    "activity_logs": {},
    "internal_notes": {},
    "ticket_counter": 1034,  # Start at 1035 for seeding
}

# SLA Configuration (in hours)
SLA_CONFIG = {
    Priority.CRITICAL: {"response": 4, "resolution": 8},
    Priority.HIGH: {"response": 8, "resolution": 24},
    Priority.MEDIUM: {"response": 24, "resolution": 72},
    Priority.LOW: {"response": 72, "resolution": 168},
}


def _generate_ticket_id() -> str:
    """Generate sequential ticket ID in #INC-XXXX format."""
    _store["ticket_counter"] += 1
    return f"#INC-{_store['ticket_counter']}"


def _calculate_sla_deadline(priority: Priority, created_at: datetime) -> tuple[datetime, datetime]:
    """Calculate SLA response and resolution deadlines based on priority."""
    config = SLA_CONFIG[priority]
    response_deadline = created_at + timedelta(hours=config["response"])
    resolution_deadline = created_at + timedelta(hours=config["resolution"])
    return response_deadline, resolution_deadline


# Employee CRUD
def create_employee(data: EmployeeCreate) -> Employee:
    """Create a new employee."""
    employee_id = str(uuid.uuid4())
    now = datetime.utcnow()
    employee = Employee(
        id=employee_id,
        email=data.email,
        name=data.name,
        role=data.role,
        specialization=data.specialization,
        skills=data.skills,
        availability=data.availability,
        leave_start=data.leave_start,
        leave_end=data.leave_end,
        join_date=data.join_date or now,
        created_at=now,
        updated_at=now,
    )
    _store["employees"][employee_id] = employee.model_dump()
    return employee


def get_employee(employee_id: str) -> Optional[Employee]:
    """Get employee by ID."""
    data = _store["employees"].get(employee_id)
    if data:
        return Employee(**data)
    return None


def get_employees(search: Optional[str] = None) -> list[Employee]:
    """Get all employees, optionally filtered by search term."""
    employees = [Employee(**data) for data in _store["employees"].values()]
    if search:
        search_lower = search.lower()
        employees = [
            e
            for e in employees
            if search_lower in e.name.lower()
            or search_lower in e.email.lower()
            or any(search_lower in skill.lower() for skill in e.skills)
        ]
    return employees


def get_employees_with_metrics(search: Optional[str] = None) -> list[EmployeeWithMetrics]:
    """Get all employees with their performance metrics."""
    employees = get_employees(search)
    result = []
    now = datetime.utcnow()
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    for emp in employees:
        # Calculate metrics from requests
        active = 0
        critical = 0
        resolved_this_month = 0
        total_resolve_time = 0.0
        resolved_count = 0
        sla_met = 0
        
        for req_data in _store["requests"].values():
            req = Request(**req_data)
            if req.assignee_id == emp.id:
                if req.status in [Status.OPEN, Status.IN_PROGRESS]:
                    active += 1
                    if req.priority == Priority.CRITICAL:
                        critical += 1
                if req.status in [Status.RESOLVED, Status.CLOSED]:
                    resolved_count += 1
                    if req.resolved_at and req.resolved_at >= month_start:
                        resolved_this_month += 1
                    if req.resolved_at:
                        resolve_time = (req.resolved_at - req.created_at).total_seconds() / 3600
                        total_resolve_time += resolve_time
                        if req.resolved_at <= req.sla_deadline:
                            sla_met += 1
        
        avg_time = total_resolve_time / resolved_count if resolved_count > 0 else 0.0
        sla_percent = (sla_met / resolved_count * 100) if resolved_count > 0 else 100.0
        
        result.append(
            EmployeeWithMetrics(
                **emp.model_dump(),
                active_tickets=active,
                critical_tickets=critical,
                resolved_this_month=resolved_this_month,
                avg_resolve_time_hours=round(avg_time, 1),
                sla_compliance_percent=round(sla_percent, 1),
            )
        )
    return result


def update_employee(employee_id: str, data: EmployeeUpdate) -> Optional[Employee]:
    """Update an employee."""
    if employee_id not in _store["employees"]:
        return None
    
    current = _store["employees"][employee_id]
    update_data = data.model_dump(exclude_unset=True)
    update_data["updated_at"] = datetime.utcnow()
    current.update(update_data)
    _store["employees"][employee_id] = current
    return Employee(**current)


def get_available_employees(search: Optional[str] = None) -> list[EmployeeWithMetrics]:
    """Get available employees for assignment."""
    employees = get_employees_with_metrics(search)
    return [e for e in employees if e.availability in [Availability.AVAILABLE, Availability.BUSY]]


# Request CRUD
def create_request(data: RequestCreate) -> Request:
    """Create a new service request."""
    request_id = str(uuid.uuid4())
    ticket_id = _generate_ticket_id()
    now = datetime.utcnow()
    response_deadline, resolution_deadline = _calculate_sla_deadline(data.priority, now)
    
    # Get reporter name
    reporter = get_employee(data.reporter_id)
    reporter_name = reporter.name if reporter else "Unknown"
    
    request = Request(
        id=request_id,
        ticket_id=ticket_id,
        title=data.title,
        description=data.description,
        category=data.category,
        priority=data.priority,
        reporter_id=data.reporter_id,
        reporter_name=reporter_name,
        status=Status.OPEN,
        affected_service=data.affected_service,
        location=data.location,
        contact_email=data.contact_email,
        sla_deadline=resolution_deadline,
        sla_response_deadline=response_deadline,
        created_at=now,
        updated_at=now,
    )
    _store["requests"][request_id] = request.model_dump()
    
    # Create activity log
    _create_activity_log(
        request_id=request_id,
        data=ActivityLogCreate(
            actor_id=data.reporter_id,
            action_type=ActionType.CREATED,
            description=f"Request created by {reporter_name}",
        ),
    )
    
    return request


def get_request(request_id: str) -> Optional[Request]:
    """Get request by ID."""
    data = _store["requests"].get(request_id)
    if data:
        return Request(**data)
    return None


def get_requests(
    status: Optional[Status] = None,
    priority: Optional[Priority] = None,
    category: Optional[Category] = None,
    assignee_id: Optional[str] = None,
    search: Optional[str] = None,
) -> RequestListResponse:
    """Get all requests with optional filters."""
    requests = [Request(**data) for data in _store["requests"].values()]
    
    # Apply filters
    if status:
        requests = [r for r in requests if r.status == status]
    if priority:
        requests = [r for r in requests if r.priority == priority]
    if category:
        requests = [r for r in requests if r.category == category]
    if assignee_id:
        requests = [r for r in requests if r.assignee_id == assignee_id]
    if search:
        search_lower = search.lower()
        requests = [
            r
            for r in requests
            if search_lower in r.title.lower()
            or search_lower in r.description.lower()
            or search_lower in r.ticket_id.lower()
        ]
    
    # Sort by SLA urgency (most urgent first)
    now = datetime.utcnow()
    requests.sort(key=lambda r: (r.status == Status.CLOSED, r.status == Status.RESOLVED, r.sla_deadline))
    
    # Calculate counts from all requests (not filtered)
    all_requests = [Request(**data) for data in _store["requests"].values()]
    open_count = sum(1 for r in all_requests if r.status == Status.OPEN)
    in_progress_count = sum(1 for r in all_requests if r.status == Status.IN_PROGRESS)
    resolved_count = sum(1 for r in all_requests if r.status == Status.RESOLVED)
    closed_count = sum(1 for r in all_requests if r.status == Status.CLOSED)
    sla_breached = sum(
        1 for r in all_requests 
        if r.status not in [Status.RESOLVED, Status.CLOSED] and r.sla_deadline < now
    )
    critical_count = sum(1 for r in all_requests if r.priority == Priority.CRITICAL)
    
    return RequestListResponse(
        items=requests,
        total=len(all_requests),
        open_count=open_count,
        in_progress_count=in_progress_count,
        resolved_count=resolved_count,
        closed_count=closed_count,
        sla_breached_count=sla_breached,
        critical_count=critical_count,
    )


def update_request(request_id: str, data: RequestUpdate) -> Optional[Request]:
    """Update a request."""
    if request_id not in _store["requests"]:
        return None
    
    current = _store["requests"][request_id]
    update_data = data.model_dump(exclude_unset=True)
    update_data["updated_at"] = datetime.utcnow()
    
    # Handle status transitions
    if "status" in update_data:
        new_status = update_data["status"]
        if new_status in [Status.RESOLVED, Status.CLOSED] and current.get("resolved_at") is None:
            update_data["resolved_at"] = datetime.utcnow()
    
    current.update(update_data)
    _store["requests"][request_id] = current
    return Request(**current)


def assign_request(request_id: str, data: AssignRequest, actor_id: str) -> Optional[Request]:
    """Assign a request to an employee."""
    if request_id not in _store["requests"]:
        return None
    
    employee = get_employee(data.assignee_id)
    if not employee:
        return None
    
    current = _store["requests"][request_id]
    now = datetime.utcnow()
    
    current["assignee_id"] = data.assignee_id
    current["assignee_name"] = employee.name
    current["updated_at"] = now
    
    # Update SLA deadline if overridden
    if data.due_date_override:
        current["sla_deadline"] = data.due_date_override
    
    # Update status to in_progress if currently open
    if current["status"] == Status.OPEN.value:
        current["status"] = Status.IN_PROGRESS.value
    
    _store["requests"][request_id] = current
    
    # Create activity log
    actor = get_employee(actor_id)
    actor_name = actor.name if actor else "System"
    _create_activity_log(
        request_id=request_id,
        data=ActivityLogCreate(
            actor_id=actor_id,
            action_type=ActionType.ASSIGNED,
            description=f"Assigned to {employee.name} by {actor_name}",
        ),
    )
    
    return Request(**current)


def update_request_status(request_id: str, status: Status, actor_id: str) -> Optional[Request]:
    """Update request status."""
    if request_id not in _store["requests"]:
        return None
    
    current = _store["requests"][request_id]
    old_status = current["status"]
    now = datetime.utcnow()
    
    current["status"] = status.value
    current["updated_at"] = now
    
    if status in [Status.RESOLVED, Status.CLOSED] and current.get("resolved_at") is None:
        current["resolved_at"] = now
    
    _store["requests"][request_id] = current
    
    # Create activity log
    actor = get_employee(actor_id)
    actor_name = actor.name if actor else "System"
    _create_activity_log(
        request_id=request_id,
        data=ActivityLogCreate(
            actor_id=actor_id,
            action_type=ActionType.STATUS_CHANGED,
            description=f"Status changed from {old_status} to {status.value} by {actor_name}",
            metadata={"old_status": old_status, "new_status": status.value},
        ),
    )
    
    return Request(**current)


# Activity Log
def _create_activity_log(request_id: str, data: ActivityLogCreate) -> ActivityLog:
    """Create an activity log entry."""
    log_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    actor = get_employee(data.actor_id)
    actor_name = actor.name if actor else "System"
    
    log = ActivityLog(
        id=log_id,
        request_id=request_id,
        actor_id=data.actor_id,
        actor_name=actor_name,
        action_type=data.action_type,
        description=data.description,
        metadata=data.metadata,
        created_at=now,
    )
    
    if request_id not in _store["activity_logs"]:
        _store["activity_logs"][request_id] = []
    _store["activity_logs"][request_id].append(log.model_dump())
    
    return log


def get_activity_logs(request_id: str) -> list[ActivityLog]:
    """Get activity logs for a request."""
    logs = _store["activity_logs"].get(request_id, [])
    return [ActivityLog(**log) for log in logs]


# Internal Notes
def create_internal_note(request_id: str, data: InternalNoteCreate, author_id: str) -> Optional[InternalNote]:
    """Create an internal note for a request."""
    if request_id not in _store["requests"]:
        return None
    
    note_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    author = get_employee(author_id)
    author_name = author.name if author else "Unknown"
    
    note = InternalNote(
        id=note_id,
        request_id=request_id,
        author_id=author_id,
        author_name=author_name,
        content=data.content,
        created_at=now,
    )
    
    if request_id not in _store["internal_notes"]:
        _store["internal_notes"][request_id] = []
    _store["internal_notes"][request_id].append(note.model_dump())
    
    # Create activity log
    _create_activity_log(
        request_id=request_id,
        data=ActivityLogCreate(
            actor_id=author_id,
            action_type=ActionType.NOTE_ADDED,
            description=f"Internal note added by {author_name}",
        ),
    )
    
    return note


def get_internal_notes(request_id: str) -> list[InternalNote]:
    """Get internal notes for a request."""
    notes = _store["internal_notes"].get(request_id, [])
    return [InternalNote(**note) for note in notes]


# Dashboard
def get_dashboard_data() -> DashboardData:
    """Get dashboard summary data."""
    now = datetime.utcnow()
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    
    requests = [Request(**data) for data in _store["requests"].values()]
    
    # Summary counts
    total = len(requests)
    open_count = sum(1 for r in requests if r.status == Status.OPEN)
    in_progress = sum(1 for r in requests if r.status == Status.IN_PROGRESS)
    resolved_today = sum(
        1 for r in requests 
        if r.status in [Status.RESOLVED, Status.CLOSED] 
        and r.resolved_at and r.resolved_at >= today_start
    )
    
    # SLA health
    active_requests = [r for r in requests if r.status not in [Status.RESOLVED, Status.CLOSED]]
    breached = [r for r in active_requests if r.sla_deadline < now]
    at_risk = [r for r in active_requests if now <= r.sla_deadline < now + timedelta(hours=2)]
    within_sla = [r for r in active_requests if r.sla_deadline >= now + timedelta(hours=2)]
    
    active_total = len(active_requests) if active_requests else 1  # Prevent division by zero
    
    # Average resolve time
    resolved = [r for r in requests if r.resolved_at]
    total_time = sum((r.resolved_at - r.created_at).total_seconds() / 3600 for r in resolved) if resolved else 0
    avg_time = total_time / len(resolved) if resolved else 0
    
    # Breached tickets detail
    breached_tickets = [
        BreachedTicket(
            id=r.id,
            ticket_id=r.ticket_id,
            title=r.title,
            assignee_name=r.assignee_name,
            overdue_hours=round((now - r.sla_deadline).total_seconds() / 3600, 1),
        )
        for r in breached
    ]
    
    # Employee workload
    employees = get_employees()
    workload = []
    for emp in employees:
        emp_requests = [r for r in requests if r.assignee_id == emp.id]
        workload.append(
            EmployeeWorkload(
                employee_id=emp.id,
                employee_name=emp.name,
                open_tickets=sum(1 for r in emp_requests if r.status == Status.OPEN),
                in_progress_tickets=sum(1 for r in emp_requests if r.status == Status.IN_PROGRESS),
                resolved_tickets=sum(1 for r in emp_requests if r.status in [Status.RESOLVED, Status.CLOSED]),
                availability=emp.availability,
            )
        )
    
    # Tickets by category
    category_counts = {}
    for r in requests:
        category_counts[r.category] = category_counts.get(r.category, 0) + 1
    tickets_by_category = [
        CategoryCount(category=cat, count=count) for cat, count in category_counts.items()
    ]
    
    # Tickets by priority
    priority_counts = {}
    for r in requests:
        priority_counts[r.priority] = priority_counts.get(r.priority, 0) + 1
    tickets_by_priority = [
        PriorityCount(priority=pri, count=count) for pri, count in priority_counts.items()
    ]
    
    return DashboardData(
        summary=DashboardSummary(
            total_tickets=total,
            open_tickets=open_count,
            in_progress_tickets=in_progress,
            resolved_today=resolved_today,
            sla_breached=len(breached),
            avg_resolve_time_hours=round(avg_time, 1),
            last_updated=now,
        ),
        sla_health=SLAHealth(
            within_sla_percent=round(len(within_sla) / active_total * 100, 1) if active_requests else 100,
            at_risk_percent=round(len(at_risk) / active_total * 100, 1) if active_requests else 0,
            breached_percent=round(len(breached) / active_total * 100, 1) if active_requests else 0,
            within_sla_count=len(within_sla),
            at_risk_count=len(at_risk),
            breached_count=len(breached),
        ),
        breached_tickets=breached_tickets,
        employee_workload=workload,
        tickets_by_category=tickets_by_category,
        tickets_by_priority=tickets_by_priority,
    )


# Reports
def get_report_data(month: int, year: int) -> ReportData:
    """Get report data for a specific month."""
    month_start = datetime(year, month, 1)
    if month == 12:
        month_end = datetime(year + 1, 1, 1)
    else:
        month_end = datetime(year, month + 1, 1)
    
    requests = [Request(**data) for data in _store["requests"].values()]
    month_requests = [r for r in requests if month_start <= r.created_at < month_end]
    
    # Monthly summary
    total = len(month_requests)
    resolved = [r for r in month_requests if r.status in [Status.RESOLVED, Status.CLOSED]]
    resolved_count = len(resolved)
    
    sla_met = sum(1 for r in resolved if r.resolved_at and r.resolved_at <= r.sla_deadline)
    sla_percent = (sla_met / resolved_count * 100) if resolved_count > 0 else 100
    
    total_time = sum((r.resolved_at - r.created_at).total_seconds() / 3600 for r in resolved if r.resolved_at) if resolved else 0
    avg_time = total_time / resolved_count if resolved_count > 0 else 0
    
    # Daily volume (mock data for visualization)
    daily_volume = []
    current = month_start
    while current < month_end:
        day_count = sum(1 for r in month_requests if r.created_at.date() == current.date())
        daily_volume.append({"date": current.strftime("%Y-%m-%d"), "count": day_count})
        current += timedelta(days=1)
    
    # Category breakdown
    category_counts = {}
    for r in month_requests:
        category_counts[r.category] = category_counts.get(r.category, 0) + 1
    tickets_by_category = [
        CategoryCount(category=cat, count=count) for cat, count in category_counts.items()
    ]
    
    # Employee performance
    employees = get_employees()
    emp_performance = []
    for emp in employees:
        emp_resolved = [r for r in resolved if r.assignee_id == emp.id]
        emp_count = len(emp_resolved)
        emp_sla = sum(1 for r in emp_resolved if r.resolved_at and r.resolved_at <= r.sla_deadline)
        emp_time = sum((r.resolved_at - r.created_at).total_seconds() / 3600 for r in emp_resolved if r.resolved_at) if emp_resolved else 0
        
        if emp_count > 0:
            emp_performance.append(
                EmployeePerformance(
                    employee_id=emp.id,
                    employee_name=emp.name,
                    resolved_count=emp_count,
                    sla_percent=round(emp_sla / emp_count * 100, 1),
                    avg_resolve_time_hours=round(emp_time / emp_count, 1),
                )
            )
    
    # SLA compliance by priority
    sla_compliance = []
    for priority in Priority:
        pri_resolved = [r for r in resolved if r.priority == priority]
        if pri_resolved:
            pri_met = sum(1 for r in pri_resolved if r.resolved_at and r.resolved_at <= r.sla_deadline)
            pri_time = sum((r.resolved_at - r.created_at).total_seconds() / 3600 for r in pri_resolved if r.resolved_at)
            sla_compliance.append(
                SLACompliance(
                    priority=priority,
                    target_hours=SLA_CONFIG[priority]["resolution"],
                    actual_avg_hours=round(pri_time / len(pri_resolved), 1),
                    compliance_percent=round(pri_met / len(pri_resolved) * 100, 1),
                )
            )
    
    return ReportData(
        monthly_report=MonthlyReport(
            month=month_start.strftime("%B"),
            year=year,
            total_tickets=total,
            resolved_tickets=resolved_count,
            sla_met_percent=round(sla_percent, 1),
            avg_resolve_time_hours=round(avg_time, 1),
            reopened_count=0,  # Not tracked in this implementation
            csat_score=4.2,  # Mock CSAT score
            daily_volume=daily_volume,
            tickets_by_category=tickets_by_category,
        ),
        employee_performance=emp_performance,
        sla_compliance=sla_compliance,
        previous_period_comparison=-22.0,  # Mock comparison
    )


# Seed data
def _seed():
    """Seed initial data for development."""
    if _store["employees"]:
        return  # Already seeded
    
    # Create employees
    employees_data = [
        EmployeeCreate(
            email="admin@desk.com",
            name="Admin",
            role=EmployeeRole.ADMIN,
            specialization="System Administration",
            skills=["Linux", "AWS", "Docker", "Kubernetes"],
            availability=Availability.AVAILABLE,
            join_date=datetime(2023, 1, 15),
        ),
        EmployeeCreate(
            email="james.d@company.com",
            name="James Davidson",
            role=EmployeeRole.SENIOR_ENGINEER,
            specialization="Infrastructure",
            skills=["Linux/Unix", "AWS", "Docker", "Networking"],
            availability=Availability.BUSY,
            join_date=datetime(2023, 3, 1),
        ),
        EmployeeCreate(
            email="kira.p@company.com",
            name="Kira Patel",
            role=EmployeeRole.MID_ENGINEER,
            specialization="Network",
            skills=["Networking", "Cisco", "Firewalls", "VPN"],
            availability=Availability.AVAILABLE,
            join_date=datetime(2023, 6, 15),
        ),
        EmployeeCreate(
            email="sara.p@company.com",
            name="Sara Park",
            role=EmployeeRole.MID_ENGINEER,
            specialization="Hardware",
            skills=["Hardware", "Printers", "Laptops", "Monitors"],
            availability=Availability.AVAILABLE,
            join_date=datetime(2023, 8, 1),
        ),
        EmployeeCreate(
            email="mike.chen@company.com",
            name="Mike Chen",
            role=EmployeeRole.JUNIOR_ENGINEER,
            specialization="Software",
            skills=["Software", "Windows", "Office 365", "Adobe"],
            availability=Availability.ON_LEAVE,
            leave_start=datetime(2026, 7, 20),
            leave_end=datetime(2026, 7, 25),
            join_date=datetime(2024, 1, 10),
        ),
        EmployeeCreate(
            email="sarah.lin@company.com",
            name="Sarah Lin",
            role=EmployeeRole.MID_ENGINEER,
            specialization="Software",
            skills=["Web Development", "APIs", "Databases"],
            availability=Availability.AVAILABLE,
            join_date=datetime(2023, 9, 1),
        ),
    ]
    
    employees = {}
    for emp_data in employees_data:
        emp = create_employee(emp_data)
        employees[emp.name] = emp.id
    
    # Create requests (matching Figma design)
    now = datetime(2026, 7, 21, 11, 10)  # Simulated current time
    
    requests_data = [
        {
            "title": "Production server down — all services affected",
            "description": "The main production server went offline at approximately 09:10 AM. All customer-facing services are currently unavailable including the web app, API endpoints, and internal dashboards.",
            "category": Category.INFRASTRUCTURE,
            "priority": Priority.CRITICAL,
            "reporter_id": employees["Sarah Lin"],
            "affected_service": "Web Application",
            "location": "Engineering — Floor 4",
            "contact_email": "sarah@company.com",
            "created_at": datetime(2026, 7, 21, 9, 10),
            "assignee_id": employees["James Davidson"],
            "status": Status.IN_PROGRESS,
        },
        {
            "title": "Unable to access email — entire HR department",
            "description": "The entire HR department is unable to access their email accounts since this morning. Error message shows authentication failure.",
            "category": Category.EMAIL_COMMS,
            "priority": Priority.HIGH,
            "reporter_id": employees["Admin"],
            "affected_service": "Email System",
            "location": "HR — Floor 2",
            "created_at": datetime(2026, 7, 21, 8, 45),
            "status": Status.OPEN,
        },
        {
            "title": "VPN disconnects every 30 minutes",
            "description": "Remote workers are experiencing VPN disconnections every 30 minutes, forcing them to reconnect. This is affecting productivity.",
            "category": Category.NETWORK,
            "priority": Priority.MEDIUM,
            "reporter_id": employees["Admin"],
            "affected_service": "VPN",
            "location": "Remote",
            "created_at": datetime(2026, 7, 21, 6, 30),
            "assignee_id": employees["Kira Patel"],
            "status": Status.IN_PROGRESS,
        },
        {
            "title": "Printer on floor 3 not responding",
            "description": "The main printer on floor 3 is not responding to print jobs. It shows as offline in the system.",
            "category": Category.HARDWARE,
            "priority": Priority.MEDIUM,
            "reporter_id": employees["Admin"],
            "location": "Floor 3",
            "created_at": datetime(2026, 7, 20, 14, 0),
            "assignee_id": employees["Sara Park"],
            "status": Status.OPEN,
        },
        {
            "title": "New employee laptop setup request",
            "description": "New employee starting next week needs laptop setup with standard software suite and email configuration.",
            "category": Category.ONBOARDING,
            "priority": Priority.LOW,
            "reporter_id": employees["Admin"],
            "location": "HR",
            "created_at": datetime(2026, 7, 20, 11, 20),
            "status": Status.OPEN,
        },
        {
            "title": "Software license renewal — Adobe Suite",
            "description": "Adobe Creative Suite licenses are expiring at the end of the month. Need to renew for the design team (12 licenses).",
            "category": Category.SOFTWARE,
            "priority": Priority.HIGH,
            "reporter_id": employees["Admin"],
            "affected_service": "Adobe Creative Suite",
            "location": "Design Team",
            "created_at": datetime(2026, 7, 19, 9, 0),
            "assignee_id": employees["James Davidson"],
            "status": Status.IN_PROGRESS,
        },
        {
            "title": "Monitor flickering — Desk 24B",
            "description": "Monitor at desk 24B is flickering intermittently. May need replacement.",
            "category": Category.HARDWARE,
            "priority": Priority.LOW,
            "reporter_id": employees["Admin"],
            "location": "Desk 24B",
            "created_at": datetime(2026, 7, 18, 15, 30),
            "assignee_id": employees["Kira Patel"],
            "status": Status.RESOLVED,
            "resolved_at": datetime(2026, 7, 19, 10, 30),
        },
        {
            "title": "Meeting room booking system error",
            "description": "The meeting room booking system shows all rooms as unavailable even when they are free.",
            "category": Category.FACILITIES,
            "priority": Priority.MEDIUM,
            "reporter_id": employees["Admin"],
            "affected_service": "Meeting Room Booking",
            "location": "All floors",
            "created_at": datetime(2026, 7, 17, 10, 0),
            "assignee_id": employees["Sara Park"],
            "status": Status.CLOSED,
            "resolved_at": datetime(2026, 7, 18, 14, 0),
        },
    ]
    
    for req_data in requests_data:
        # Create base request
        create_data = RequestCreate(
            title=req_data["title"],
            description=req_data["description"],
            category=req_data["category"],
            priority=req_data["priority"],
            reporter_id=req_data["reporter_id"],
            affected_service=req_data.get("affected_service"),
            location=req_data.get("location"),
            contact_email=req_data.get("contact_email"),
        )
        request = create_request(create_data)
        
        # Override timestamps for realistic data
        stored = _store["requests"][request.id]
        stored["created_at"] = req_data["created_at"]
        
        # Recalculate SLA based on actual created_at
        response_deadline, resolution_deadline = _calculate_sla_deadline(
            req_data["priority"], req_data["created_at"]
        )
        stored["sla_response_deadline"] = response_deadline
        stored["sla_deadline"] = resolution_deadline
        
        if "assignee_id" in req_data:
            employee = get_employee(req_data["assignee_id"])
            stored["assignee_id"] = req_data["assignee_id"]
            stored["assignee_name"] = employee.name if employee else None
        
        if "status" in req_data:
            stored["status"] = req_data["status"].value
        
        if "resolved_at" in req_data:
            stored["resolved_at"] = req_data["resolved_at"]
        
        _store["requests"][request.id] = stored


# Initialize seed data
_seed()
