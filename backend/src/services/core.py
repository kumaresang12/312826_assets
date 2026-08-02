"""In-memory data store and CRUD operations for AIRE-Worklist."""

import uuid
from datetime import datetime, timedelta
from typing import Optional

from src.schemas import (
    Activity,
    ActivityType,
    Availability,
    Case,
    CaseCreate,
    CaseUpdate,
    Category,
    Employee,
    EmployeeCreate,
    EmployeeUpdate,
    Priority,
    Reporter,
    Status,
    TaskStatus,
    WorklistTask,
)

# In-memory data stores
_store: dict = {
    "cases": {},
    "employees": {},
    "activities": {},
    "worklist_tasks": {},
}

# SLA configuration (in hours)
SLA_CONFIG = {
    Priority.CRITICAL: {"response": 4, "resolution": 8},
    Priority.HIGH: {"response": 8, "resolution": 24},
    Priority.MEDIUM: {"response": 24, "resolution": 48},
    Priority.LOW: {"response": 48, "resolution": 72},
}


def _calculate_sla_deadline(priority: Priority, created_at: datetime) -> datetime:
    """Calculate SLA resolution deadline based on priority."""
    hours = SLA_CONFIG[priority]["resolution"]
    return created_at + timedelta(hours=hours)


def _calculate_sla_response_deadline(priority: Priority, created_at: datetime) -> datetime:
    """Calculate SLA response deadline based on priority."""
    hours = SLA_CONFIG[priority]["response"]
    return created_at + timedelta(hours=hours)


def _calculate_sla_remaining(deadline: datetime, status: Status) -> str:
    """Calculate SLA remaining time as a human-readable string."""
    if status == Status.RESOLVED or status == Status.CLOSED:
        return "✓ Done"
    
    now = datetime.utcnow()
    diff = deadline - now
    total_hours = diff.total_seconds() / 3600
    
    if total_hours < 0:
        return f"{abs(int(total_hours))}h overdue"
    elif total_hours < 2:
        return f"⚠ {int(total_hours * 60)}m left" if total_hours < 1 else f"⚠ {int(total_hours)}h left"
    elif total_hours < 24:
        return f"{int(total_hours)}h left"
    else:
        days = int(total_hours / 24)
        return f"{days}d left"


# Employee CRUD
def create_employee(data: EmployeeCreate) -> Employee:
    """Create a new employee."""
    employee_id = str(uuid.uuid4())
    employee = Employee(
        id=employee_id,
        name=data.name,
        email=data.email,
        role=data.role,
        department=data.department,
        skills=data.skills,
        joined_date=data.joined_date,
        availability=data.availability,
        avatar_color=_get_avatar_color(data.name),
    )
    _store["employees"][employee_id] = employee
    return employee


def get_employee(employee_id: str) -> Optional[Employee]:
    """Get an employee by ID."""
    return _store["employees"].get(employee_id)


def get_all_employees(search: Optional[str] = None) -> list[Employee]:
    """Get all employees, optionally filtered by search term."""
    employees = list(_store["employees"].values())
    if search:
        search_lower = search.lower()
        employees = [e for e in employees if search_lower in e.name.lower() or search_lower in e.email.lower()]
    return employees


def update_employee(employee_id: str, data: EmployeeUpdate) -> Optional[Employee]:
    """Update an employee."""
    employee = _store["employees"].get(employee_id)
    if not employee:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(employee, key, value)
    
    _store["employees"][employee_id] = employee
    return employee


def _get_avatar_color(name: str) -> str:
    """Generate a consistent avatar color based on name."""
    colors = ["#818CF8", "#34D399", "#F472B6", "#FBBF24", "#F97316", "#60A5FA", "#8B5CF6"]
    return colors[hash(name) % len(colors)]


# Case CRUD
def create_case(data: CaseCreate) -> Case:
    """Create a new case."""
    case_id = f"INC-{1042 + len(_store['cases'])}"
    now = datetime.utcnow()
    
    case = Case(
        id=case_id,
        title=data.title,
        description=data.description,
        category=data.category,
        priority=data.priority,
        reported_by=data.reported_by,
        affected_service=data.affected_service,
        location=data.location,
        contact_email=data.contact_email,
        status=Status.OPEN,
        created_at=now,
        updated_at=now,
        sla_deadline=_calculate_sla_deadline(data.priority, now),
        sla_response_deadline=_calculate_sla_response_deadline(data.priority, now),
        activities=[],
    )
    
    # Create initial activity
    activity = Activity(
        id=str(uuid.uuid4()),
        case_id=case_id,
        type=ActivityType.CREATED,
        description=f"Case created by {data.reported_by.name}",
        performed_by=data.reported_by.name,
        timestamp=now,
    )
    case.activities.append(activity)
    
    _store["cases"][case_id] = case
    return case


def get_case(case_id: str) -> Optional[Case]:
    """Get a case by ID."""
    case = _store["cases"].get(case_id)
    if case and case.assignee_id:
        case.assignee = get_employee(case.assignee_id)
    return case


def get_all_cases(
    status: Optional[Status] = None,
    priority: Optional[Priority] = None,
    category: Optional[Category] = None,
    assignee_id: Optional[str] = None,
    search: Optional[str] = None,
) -> list[Case]:
    """Get all cases with optional filters."""
    cases = list(_store["cases"].values())
    
    if status:
        cases = [c for c in cases if c.status == status]
    if priority:
        cases = [c for c in cases if c.priority == priority]
    if category:
        cases = [c for c in cases if c.category == category]
    if assignee_id:
        cases = [c for c in cases if c.assignee_id == assignee_id]
    if search:
        search_lower = search.lower()
        cases = [c for c in cases if (
            search_lower in c.id.lower() or 
            search_lower in c.title.lower() or 
            search_lower in c.reported_by.name.lower()
        )]
    
    # Attach assignee info and sort by urgency
    for case in cases:
        if case.assignee_id:
            case.assignee = get_employee(case.assignee_id)
    
    # Sort: Critical first, then by SLA deadline
    priority_order = {Priority.CRITICAL: 0, Priority.HIGH: 1, Priority.MEDIUM: 2, Priority.LOW: 3}
    cases.sort(key=lambda c: (priority_order[c.priority], c.sla_deadline))
    
    return cases


def update_case(case_id: str, data: CaseUpdate, performed_by: str = "Admin") -> Optional[Case]:
    """Update a case."""
    case = _store["cases"].get(case_id)
    if not case:
        return None
    
    now = datetime.utcnow()
    update_data = data.model_dump(exclude_unset=True)
    
    for key, value in update_data.items():
        if key == "internal_note" and value:
            # Add note as activity
            activity = Activity(
                id=str(uuid.uuid4()),
                case_id=case_id,
                type=ActivityType.NOTE_ADDED,
                description=f'Internal note: "{value}"',
                performed_by=performed_by,
                timestamp=now,
            )
            case.activities.append(activity)
        elif key == "status" and value != case.status:
            # Add status change activity
            activity = Activity(
                id=str(uuid.uuid4()),
                case_id=case_id,
                type=ActivityType.STATUS_CHANGED,
                description=f"Status changed to {value.value}",
                performed_by=performed_by,
                timestamp=now,
            )
            case.activities.append(activity)
            setattr(case, key, value)
        elif key == "sla_override" and value:
            # Add SLA override activity
            activity = Activity(
                id=str(uuid.uuid4()),
                case_id=case_id,
                type=ActivityType.SLA_OVERRIDE,
                description=f"SLA deadline overridden to {value}",
                performed_by=performed_by,
                timestamp=now,
            )
            case.activities.append(activity)
            case.sla_deadline = value
        elif key != "internal_note":
            setattr(case, key, value)
    
    case.updated_at = now
    _store["cases"][case_id] = case
    
    if case.assignee_id:
        case.assignee = get_employee(case.assignee_id)
    
    return case


def assign_case(case_id: str, employee_id: str, sla_override: Optional[datetime] = None, performed_by: str = "Admin") -> Optional[Case]:
    """Assign a case to an employee."""
    case = _store["cases"].get(case_id)
    employee = _store["employees"].get(employee_id)
    
    if not case or not employee:
        return None
    
    now = datetime.utcnow()
    
    # Update assignment
    case.assignee_id = employee_id
    case.assignee = employee
    case.updated_at = now
    
    # Add assignment activity
    activity = Activity(
        id=str(uuid.uuid4()),
        case_id=case_id,
        type=ActivityType.ASSIGNED,
        description=f"{performed_by} assigned ticket to {employee.name}",
        performed_by=performed_by,
        timestamp=now,
    )
    case.activities.append(activity)
    
    if sla_override:
        case.sla_deadline = sla_override
        override_activity = Activity(
            id=str(uuid.uuid4()),
            case_id=case_id,
            type=ActivityType.SLA_OVERRIDE,
            description=f"SLA deadline overridden to {sla_override}",
            performed_by=performed_by,
            timestamp=now,
        )
        case.activities.append(override_activity)
    
    _store["cases"][case_id] = case
    
    # Update employee ticket count
    _recalculate_employee_stats(employee_id)
    
    return case


def _recalculate_employee_stats(employee_id: str) -> None:
    """Recalculate employee ticket statistics."""
    employee = _store["employees"].get(employee_id)
    if not employee:
        return
    
    cases = [c for c in _store["cases"].values() if c.assignee_id == employee_id]
    
    active = [c for c in cases if c.status in (Status.OPEN, Status.IN_PROGRESS)]
    critical = [c for c in active if c.priority == Priority.CRITICAL]
    resolved = [c for c in cases if c.status in (Status.RESOLVED, Status.CLOSED)]
    
    employee.active_tickets = len(active)
    employee.critical_tickets = len(critical)
    employee.resolved_count = len(resolved)
    
    _store["employees"][employee_id] = employee


def get_case_sla_remaining(case: Case) -> str:
    """Get SLA remaining time string for a case."""
    deadline = case.sla_override or case.sla_deadline
    return _calculate_sla_remaining(deadline, case.status)


# Worklist task CRUD
def create_worklist_task(task: WorklistTask) -> WorklistTask:
    """Create a new worklist task."""
    _store["worklist_tasks"][task.id] = task
    return task


def get_worklist_tasks(
    assigned_to: Optional[str] = None,
    client: Optional[str] = None,
    project: Optional[str] = None,
    status: Optional[TaskStatus] = None,
    search: Optional[str] = None,
) -> list[WorklistTask]:
    """Get worklist tasks with optional filters."""
    tasks = list(_store["worklist_tasks"].values())
    
    if assigned_to:
        tasks = [t for t in tasks if t.assigned_to == assigned_to]
    if client:
        tasks = [t for t in tasks if t.client == client]
    if project:
        tasks = [t for t in tasks if t.project == project]
    if status:
        tasks = [t for t in tasks if t.status == status]
    if search:
        search_lower = search.lower()
        tasks = [t for t in tasks if (
            search_lower in t.client.lower() or
            search_lower in t.project.lower() or
            search_lower in t.step.lower() or
            search_lower in t.task_name.lower()
        )]
    
    return tasks


def update_worklist_task_status(task_id: str, status: TaskStatus) -> Optional[WorklistTask]:
    """Update a worklist task status."""
    task = _store["worklist_tasks"].get(task_id)
    if not task:
        return None
    
    task.status = status
    _store["worklist_tasks"][task_id] = task
    return task


def get_unique_clients() -> list[str]:
    """Get unique client names from worklist tasks."""
    return list(set(t.client for t in _store["worklist_tasks"].values()))


def get_unique_projects() -> list[str]:
    """Get unique project names from worklist tasks."""
    return list(set(t.project for t in _store["worklist_tasks"].values()))


# Dashboard metrics
def get_dashboard_metrics() -> dict:
    """Get dashboard KPI metrics."""
    cases = list(_store["cases"].values())
    now = datetime.utcnow()
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    
    total = len(cases)
    open_count = len([c for c in cases if c.status == Status.OPEN])
    in_progress = len([c for c in cases if c.status == Status.IN_PROGRESS])
    resolved_today = len([c for c in cases if c.status == Status.RESOLVED and c.updated_at >= today_start])
    
    # SLA breached: cases where deadline passed and not resolved
    breached = len([c for c in cases if c.status not in (Status.RESOLVED, Status.CLOSED) and c.sla_deadline < now])
    
    # Average resolve time (mock)
    avg_time = 3.2
    
    return {
        "total_tickets": total,
        "open_tickets": open_count,
        "in_progress_tickets": in_progress,
        "resolved_today": resolved_today,
        "sla_breached": breached,
        "avg_resolve_time": avg_time,
    }


def get_status_distribution() -> dict:
    """Get case distribution by status."""
    cases = list(_store["cases"].values())
    return {
        "open": len([c for c in cases if c.status == Status.OPEN]),
        "in_progress": len([c for c in cases if c.status == Status.IN_PROGRESS]),
        "resolved": len([c for c in cases if c.status == Status.RESOLVED]),
    }


def get_priority_distribution() -> dict:
    """Get case distribution by priority."""
    cases = list(_store["cases"].values())
    return {
        "critical": len([c for c in cases if c.priority == Priority.CRITICAL]),
        "high": len([c for c in cases if c.priority == Priority.HIGH]),
        "medium": len([c for c in cases if c.priority == Priority.MEDIUM]),
        "low": len([c for c in cases if c.priority == Priority.LOW]),
    }


def get_category_counts() -> list[dict]:
    """Get case counts by category."""
    cases = list(_store["cases"].values())
    category_icons = {
        Category.INFRASTRUCTURE: "🖥",
        Category.NETWORK: "🌐",
        Category.SOFTWARE: "💻",
        Category.HARDWARE: "🖨",
        Category.ONBOARDING: "👤",
        Category.FACILITIES: "🏢",
        Category.EMAIL_COMMS: "📧",
    }
    
    counts = {}
    for case in cases:
        counts[case.category] = counts.get(case.category, 0) + 1
    
    return sorted(
        [{"category": cat.value, "count": count, "icon": category_icons.get(cat, "📁")} for cat, count in counts.items()],
        key=lambda x: x["count"],
        reverse=True,
    )[:4]


def get_employee_workload() -> list[dict]:
    """Get workload for all employees."""
    employees = list(_store["employees"].values())
    cases = list(_store["cases"].values())
    
    workloads = []
    for emp in employees:
        emp_cases = [c for c in cases if c.assignee_id == emp.id]
        workloads.append({
            "employee": emp.model_dump(),
            "open_count": len([c for c in emp_cases if c.status == Status.OPEN]),
            "in_progress_count": len([c for c in emp_cases if c.status == Status.IN_PROGRESS]),
            "resolved_count": len([c for c in emp_cases if c.status == Status.RESOLVED]),
        })
    
    return workloads


def get_sla_health() -> dict:
    """Get SLA health metrics."""
    cases = list(_store["cases"].values())
    now = datetime.utcnow()
    
    if not cases:
        return {"within_sla_percent": 100, "at_risk_percent": 0, "breached_percent": 0}
    
    active_cases = [c for c in cases if c.status not in (Status.RESOLVED, Status.CLOSED)]
    
    if not active_cases:
        return {"within_sla_percent": 100, "at_risk_percent": 0, "breached_percent": 0}
    
    within_sla = 0
    at_risk = 0
    breached = 0
    
    for case in active_cases:
        deadline = case.sla_override or case.sla_deadline
        hours_remaining = (deadline - now).total_seconds() / 3600
        
        if hours_remaining < 0:
            breached += 1
        elif hours_remaining < 2:
            at_risk += 1
        else:
            within_sla += 1
    
    total = len(active_cases)
    return {
        "within_sla_percent": round(within_sla / total * 100, 1),
        "at_risk_percent": round(at_risk / total * 100, 1),
        "breached_percent": round(breached / total * 100, 1),
    }


def get_breached_cases() -> list[dict]:
    """Get list of SLA-breached cases."""
    cases = list(_store["cases"].values())
    now = datetime.utcnow()
    
    breached = []
    for case in cases:
        if case.status not in (Status.RESOLVED, Status.CLOSED):
            deadline = case.sla_override or case.sla_deadline
            if deadline < now:
                hours_overdue = (now - deadline).total_seconds() / 3600
                assignee_name = None
                if case.assignee_id:
                    emp = get_employee(case.assignee_id)
                    assignee_name = emp.name if emp else None
                
                breached.append({
                    "id": case.id,
                    "title": case.title,
                    "assignee_name": assignee_name or "Unassigned",
                    "hours_overdue": round(hours_overdue, 1),
                })
    
    return sorted(breached, key=lambda x: x["hours_overdue"], reverse=True)[:5]


# Reports
def get_monthly_metrics() -> dict:
    """Get monthly report metrics."""
    return {
        "total_tickets": 186,
        "resolved": 162,
        "sla_met_percent": 87.0,
        "avg_resolve_time": 3.2,
        "reopened": 8,
        "csat_score": 4.6,
    }


def get_daily_volume() -> list[dict]:
    """Get daily ticket volume for the month."""
    # Mock data matching the Figma design
    volumes = [
        {"day": 1, "count": 10, "is_spike": False},
        {"day": 2, "count": 13, "is_spike": False},
        {"day": 3, "count": 16, "is_spike": False},
        {"day": 4, "count": 12, "is_spike": False},
        {"day": 5, "count": 15, "is_spike": False},
        {"day": 6, "count": 7, "is_spike": False},
        {"day": 7, "count": 5, "is_spike": False},
        {"day": 8, "count": 17, "is_spike": False},
        {"day": 9, "count": 20, "is_spike": True},
        {"day": 10, "count": 14, "is_spike": False},
        {"day": 11, "count": 11, "is_spike": False},
        {"day": 12, "count": 8, "is_spike": False},
        {"day": 13, "count": 16, "is_spike": False},
        {"day": 14, "count": 19, "is_spike": False},
        {"day": 15, "count": 13, "is_spike": False},
        {"day": 16, "count": 10, "is_spike": False},
        {"day": 17, "count": 15, "is_spike": False},
        {"day": 18, "count": 18, "is_spike": False},
        {"day": 19, "count": 11, "is_spike": False},
        {"day": 20, "count": 14, "is_spike": False},
        {"day": 21, "count": 9, "is_spike": False},
    ]
    return volumes


def get_category_volume() -> list[dict]:
    """Get ticket volume by category."""
    return [
        {"category": "Infrastructure", "count": 42, "color": "#6366F1"},
        {"category": "Network", "count": 35, "color": "#60A5FA"},
        {"category": "Software", "count": 31, "color": "#8B5CF6"},
        {"category": "Hardware", "count": 25, "color": "#F97316"},
        {"category": "Onboarding", "count": 18, "color": "#34D399"},
        {"category": "Facilities", "count": 14, "color": "#FBBF24"},
    ]


def get_employee_performance() -> list[dict]:
    """Get employee performance metrics."""
    employees = list(_store["employees"].values())
    performances = []
    
    mock_data = {
        "James Dornan": {"resolved": 48, "sla_percent": 92, "avg_time": 2.4},
        "Kira P.": {"resolved": 62, "sla_percent": 88, "avg_time": 3.1},
        "Sara Patel": {"resolved": 24, "sla_percent": 79, "avg_time": 4.8},
        "Ryan Torres": {"resolved": 31, "sla_percent": 84, "avg_time": 2.9},
        "Anna Nguyen": {"resolved": 38, "sla_percent": 91, "avg_time": 2.8},
    }
    
    for emp in employees:
        data = mock_data.get(emp.name, {"resolved": 0, "sla_percent": 0, "avg_time": 0})
        performances.append({
            "employee": emp.model_dump(),
            "resolved": data["resolved"],
            "sla_percent": data["sla_percent"],
            "avg_time": data["avg_time"],
        })
    
    return performances


def get_sla_compliance() -> list[dict]:
    """Get SLA compliance by priority."""
    return [
        {"priority": "Critical", "target_hours": 4, "actual_hours": 6.2},
        {"priority": "High", "target_hours": 8, "actual_hours": 7.1},
        {"priority": "Medium", "target_hours": 24, "actual_hours": 18.4},
        {"priority": "Low", "target_hours": 72, "actual_hours": 48.0},
    ]


def get_weekly_resolve_time() -> list[dict]:
    """Get weekly average resolve time."""
    return [
        {"week": "W1", "hours": 4.1},
        {"week": "W2", "hours": 3.8},
        {"week": "W3", "hours": 3.5},
        {"week": "W4", "hours": 3.4},
        {"week": "W5", "hours": 3.2},
    ]


def _seed() -> None:
    """Seed the database with initial data."""
    if _store["employees"] or _store["cases"]:
        return  # Already seeded
    
    # Create employees
    employees_data = [
        EmployeeCreate(
            name="James Dornan",
            email="james@company.com",
            role="Senior Engineer",
            department="Infrastructure",
            skills=["Linux/Unix", "Networking", "AWS"],
            joined_date=datetime(2022, 7, 1),
            availability=Availability.AVAILABLE,
        ),
        EmployeeCreate(
            name="Kira P.",
            email="kira@company.com",
            role="Mid Engineer",
            department="Network & Security",
            skills=["Cisco/VPN", "Firewalls"],
            joined_date=datetime(2023, 3, 1),
            availability=Availability.BUSY,
        ),
        EmployeeCreate(
            name="Sara Patel",
            email="sara@company.com",
            role="Junior Engineer",
            department="Software Support",
            skills=["Windows", "Office365"],
            joined_date=datetime(2024, 1, 1),
            availability=Availability.AVAILABLE,
        ),
        EmployeeCreate(
            name="Ryan Torres",
            email="ryan@company.com",
            role="Senior Engineer",
            department="Hardware",
            skills=["Printers", "Servers"],
            joined_date=datetime(2021, 5, 1),
            availability=Availability.ON_LEAVE,
        ),
        EmployeeCreate(
            name="Anna Nguyen",
            email="anna@company.com",
            role="Mid Engineer",
            department="DevOps",
            skills=["Docker", "Kubernetes", "CI/CD"],
            joined_date=datetime(2023, 9, 1),
            availability=Availability.AVAILABLE,
        ),
    ]
    
    employees = []
    for emp_data in employees_data:
        emp = create_employee(emp_data)
        employees.append(emp)
    
    # Set specific avatar colors to match Figma
    color_map = {
        "James Dornan": "#818CF8",
        "Kira P.": "#34D399",
        "Sara Patel": "#F472B6",
        "Ryan Torres": "#FBBF24",
        "Anna Nguyen": "#F97316",
    }
    for emp in employees:
        emp.avatar_color = color_map.get(emp.name, emp.avatar_color)
        _store["employees"][emp.id] = emp
    
    # Set Ryan on leave with dates
    ryan = [e for e in employees if e.name == "Ryan Torres"][0]
    ryan.leave_start = datetime(2026, 7, 22)
    ryan.leave_end = datetime(2026, 7, 25)
    _store["employees"][ryan.id] = ryan
    
    # Create cases with specific IDs and data
    base_date = datetime(2026, 7, 21, 9, 10)
    
    cases_data = [
        {
            "id": "INC-1042",
            "title": "Production server down — all services affected",
            "description": "The main production server went offline at approximately 09:10 AM. All customer-facing services are currently unavailable including the web app, API endpoints, and internal dashboards.",
            "category": Category.INFRASTRUCTURE,
            "priority": Priority.CRITICAL,
            "status": Status.IN_PROGRESS,
            "reported_by": Reporter(name="Sarah Lin", email="sarah@company.com"),
            "affected_service": "Web Application, API",
            "location": "Engineering — Floor 4",
            "assignee": employees[0],  # James
            "created_at": base_date,
        },
        {
            "id": "INC-1041",
            "title": "Unable to access email — entire HR department",
            "description": "The entire HR department cannot access their email accounts.",
            "category": Category.EMAIL_COMMS,
            "priority": Priority.HIGH,
            "status": Status.OPEN,
            "reported_by": Reporter(name="Mike K.", email="mike@company.com"),
            "created_at": base_date - timedelta(minutes=25),
        },
        {
            "id": "INC-1040",
            "title": "VPN disconnects every 30 minutes",
            "description": "VPN connection keeps dropping after 30 minutes of use.",
            "category": Category.NETWORK,
            "priority": Priority.MEDIUM,
            "status": Status.IN_PROGRESS,
            "reported_by": Reporter(name="Anna N."),
            "assignee": employees[1],  # Kira
            "created_at": base_date - timedelta(hours=2, minutes=40),
        },
        {
            "id": "INC-1039",
            "title": "Printer on floor 3 not responding",
            "description": "The shared printer on floor 3 is not responding to print jobs.",
            "category": Category.HARDWARE,
            "priority": Priority.MEDIUM,
            "status": Status.OPEN,
            "reported_by": Reporter(name="Carlos B."),
            "assignee": employees[2],  # Sara
            "created_at": base_date - timedelta(days=1, hours=4, minutes=50),
        },
        {
            "id": "INC-1038",
            "title": "New employee laptop setup request",
            "description": "New employee starting next week needs laptop configured.",
            "category": Category.ONBOARDING,
            "priority": Priority.LOW,
            "status": Status.OPEN,
            "reported_by": Reporter(name="HR Team"),
            "created_at": base_date - timedelta(days=1, hours=2, minutes=10),
        },
        {
            "id": "INC-1037",
            "title": "Software license renewal — Adobe Suite",
            "description": "Adobe Suite licenses expiring soon, need renewal.",
            "category": Category.SOFTWARE,
            "priority": Priority.HIGH,
            "status": Status.IN_PROGRESS,
            "reported_by": Reporter(name="Design Team"),
            "assignee": employees[0],  # James
            "created_at": base_date - timedelta(days=2),
        },
        {
            "id": "INC-1036",
            "title": "Monitor flickering — Desk 24B",
            "description": "Monitor at desk 24B has intermittent flickering issue.",
            "category": Category.HARDWARE,
            "priority": Priority.LOW,
            "status": Status.RESOLVED,
            "reported_by": Reporter(name="Ryan T."),
            "assignee": employees[1],  # Kira
            "created_at": base_date - timedelta(days=3, hours=6, minutes=20),
        },
        {
            "id": "INC-1035",
            "title": "Meeting room booking system error",
            "description": "Conference room booking system showing errors.",
            "category": Category.FACILITIES,
            "priority": Priority.MEDIUM,
            "status": Status.CLOSED,
            "reported_by": Reporter(name="Laura W."),
            "assignee": employees[2],  # Sara
            "created_at": base_date - timedelta(days=4),
        },
    ]
    
    for case_data in cases_data:
        case_id = case_data["id"]
        created_at = case_data["created_at"]
        
        case = Case(
            id=case_id,
            title=case_data["title"],
            description=case_data["description"],
            category=case_data["category"],
            priority=case_data["priority"],
            status=case_data["status"],
            reported_by=case_data["reported_by"],
            affected_service=case_data.get("affected_service"),
            location=case_data.get("location"),
            created_at=created_at,
            updated_at=created_at,
            sla_deadline=_calculate_sla_deadline(case_data["priority"], created_at),
            sla_response_deadline=_calculate_sla_response_deadline(case_data["priority"], created_at),
            activities=[],
        )
        
        # Add creation activity
        case.activities.append(Activity(
            id=str(uuid.uuid4()),
            case_id=case_id,
            type=ActivityType.CREATED,
            description=f"Case created by {case_data['reported_by'].name}",
            performed_by=case_data["reported_by"].name,
            timestamp=created_at,
        ))
        
        # Add assignment if present
        if "assignee" in case_data and case_data["assignee"]:
            emp = case_data["assignee"]
            case.assignee_id = emp.id
            case.assignee = emp
            case.activities.append(Activity(
                id=str(uuid.uuid4()),
                case_id=case_id,
                type=ActivityType.ASSIGNED,
                description=f"Admin assigned ticket to {emp.name}",
                performed_by="Admin",
                timestamp=created_at + timedelta(minutes=5),
            ))
        
        _store["cases"][case_id] = case
    
    # Add extra activities to INC-1042
    case_1042 = _store["cases"]["INC-1042"]
    case_1042.activities.extend([
        Activity(
            id=str(uuid.uuid4()),
            case_id="INC-1042",
            type=ActivityType.COMMENT_ADDED,
            description='James D. accepted the ticket',
            performed_by="James D.",
            timestamp=base_date + timedelta(minutes=10),
        ),
        Activity(
            id=str(uuid.uuid4()),
            case_id="INC-1042",
            type=ActivityType.COMMENT_ADDED,
            description='Sarah Lin added: "Still down, urgent!"',
            performed_by="Sarah Lin",
            timestamp=base_date + timedelta(minutes=35),
        ),
        Activity(
            id=str(uuid.uuid4()),
            case_id="INC-1042",
            type=ActivityType.STATUS_CHANGED,
            description="Status changed to In Progress",
            performed_by="James D.",
            timestamp=base_date + timedelta(minutes=50),
        ),
    ])
    _store["cases"]["INC-1042"] = case_1042
    
    # Update employee stats
    for emp in employees:
        _recalculate_employee_stats(emp.id)
    
    # Mock stats for display
    employees[0].active_tickets = 6
    employees[0].critical_tickets = 2
    employees[0].resolved_count = 48
    employees[0].avg_resolve_time = 2.4
    _store["employees"][employees[0].id] = employees[0]
    
    employees[1].active_tickets = 8
    employees[1].critical_tickets = 1
    employees[1].resolved_count = 62
    employees[1].avg_resolve_time = 3.1
    _store["employees"][employees[1].id] = employees[1]
    
    employees[2].active_tickets = 3
    employees[2].critical_tickets = 0
    employees[2].resolved_count = 24
    employees[2].avg_resolve_time = 4.8
    _store["employees"][employees[2].id] = employees[2]
    
    employees[3].active_tickets = 0
    employees[3].resolved_count = 31
    employees[3].avg_resolve_time = 2.9
    _store["employees"][employees[3].id] = employees[3]
    
    employees[4].active_tickets = 4
    employees[4].critical_tickets = 1
    employees[4].resolved_count = 38
    employees[4].avg_resolve_time = 2.8
    _store["employees"][employees[4].id] = employees[4]
    
    # Create worklist tasks
    worklist_data = [
        {"id": "wl-1", "client": "Blue Wave", "project": "Technology Reinvention", "step": "Profile and Insights", "task_name": "Review", "status": TaskStatus.REVIEW},
        {"id": "wl-2", "client": "Blue Wave", "project": "Technology Reinvention", "step": "Profile and Insights", "task_name": "Approval", "status": TaskStatus.COMPLETED},
        {"id": "wl-3", "client": "Blue Wave", "project": "Technology Reinvention", "step": "Strategy Development", "task_name": "Input Required", "status": TaskStatus.INPUT_REQUIRED},
        {"id": "wl-4", "client": "Blue Wave", "project": "SAP S/4HANA Enhancement", "step": "Feedback Phase / Analysis", "task_name": "Approval", "status": TaskStatus.COMPLETED},
        {"id": "wl-5", "client": "Blue Wave", "project": "SAP S/4HANA Enhancement", "step": "Implementation Review", "task_name": "Review", "status": TaskStatus.REVIEW},
        {"id": "wl-6", "client": "Apex Global", "project": "SAP S/4HANA Optimization", "step": "Post-Implementation / Review", "task_name": "Input Required", "status": TaskStatus.INPUT_REQUIRED},
        {"id": "wl-7", "client": "Apex Global", "project": "SAP S/4HANA Optimization", "step": "Performance Testing", "task_name": "Review", "status": TaskStatus.REVIEW},
        {"id": "wl-8", "client": "Apex Global", "project": "SAP S/4HANA Future", "step": "Strategic Phase / Future Planning", "task_name": "Input Required", "status": TaskStatus.INPUT_REQUIRED},
        {"id": "wl-9", "client": "Meridian Corp", "project": "SAP S/4HANA Maintenance", "step": "Maintenance Phase / Updates", "task_name": "Approval", "status": TaskStatus.APPROVAL},
        {"id": "wl-10", "client": "Meridian Corp", "project": "SAP S/4HANA Maintenance", "step": "Security Patching", "task_name": "Input Required", "status": TaskStatus.INPUT_REQUIRED},
        {"id": "wl-11", "client": "NovaTech", "project": "Cloud Migration", "step": "Planning Phase", "task_name": "Review", "status": TaskStatus.REVIEW},
        {"id": "wl-12", "client": "NovaTech", "project": "Cloud Migration", "step": "Execution", "task_name": "Pending", "status": TaskStatus.PENDING},
        {"id": "wl-13", "client": "Quantum Ltd", "project": "Data Analytics", "step": "Discovery", "task_name": "Approval", "status": TaskStatus.APPROVAL},
        {"id": "wl-14", "client": "Quantum Ltd", "project": "Data Analytics", "step": "Implementation", "task_name": "In Progress", "status": TaskStatus.IN_PROGRESS},
        {"id": "wl-15", "client": "Quantum Ltd", "project": "AI Initiative", "step": "POC Phase", "task_name": "Review", "status": TaskStatus.REVIEW},
    ]
    
    for task_data in worklist_data:
        task = WorklistTask(
            id=task_data["id"],
            client=task_data["client"],
            project=task_data["project"],
            step=task_data["step"],
            task_name=task_data["task_name"],
            status=task_data["status"],
            assigned_to="current_user",
        )
        _store["worklist_tasks"][task.id] = task


# Call seed on module load
_seed()
