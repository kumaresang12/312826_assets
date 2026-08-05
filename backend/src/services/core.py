"""In-memory data store and CRUD operations for Worklist UI."""

import uuid
from datetime import datetime, timedelta
from typing import Optional

from src.schemas import (
    ActivityType,
    Category,
    Client,
    Employee,
    EmployeeAvailability,
    EmployeeRoleLevel,
    Project,
    Task,
    TaskStatus,
    Ticket,
    TicketActivity,
    TicketPriority,
    TicketStatus,
)

# In-memory storage
_store: dict = {
    "tickets": {},
    "employees": {},
    "categories": {},
    "tasks": {},
    "clients": {},
    "projects": {},
    "activities": {},
}


def _seed() -> None:
    """Seed initial data into the store. Idempotent."""
    if _store["categories"]:
        return

    # Seed categories
    categories = [
        Category(id="cat-1", name="Infrastructure", icon="server"),
        Category(id="cat-2", name="Network", icon="wifi"),
        Category(id="cat-3", name="Software", icon="code"),
        Category(id="cat-4", name="Hardware", icon="hard-drive"),
    ]
    for cat in categories:
        _store["categories"][cat.id] = cat

    # Seed employees
    employees = [
        Employee(
            id="emp-1",
            name="James Dornan",
            initials="JD",
            email="james.dornan@company.com",
            department="Infrastructure",
            role_level=EmployeeRoleLevel.SENIOR,
            availability_status=EmployeeAvailability.AVAILABLE,
            avg_resolve_time_hrs=2.4,
            active_ticket_count=3,
            open_count=2,
            in_progress_count=4,
            resolved_count=12,
        ),
        Employee(
            id="emp-2",
            name="Kira Patel",
            initials="KP",
            email="kira.patel@company.com",
            department="Network",
            role_level=EmployeeRoleLevel.MID,
            availability_status=EmployeeAvailability.BUSY,
            avg_resolve_time_hrs=3.1,
            active_ticket_count=5,
            open_count=5,
            in_progress_count=3,
            resolved_count=8,
        ),
        Employee(
            id="emp-3",
            name="Sara Patel",
            initials="SP",
            email="sara.patel@company.com",
            department="Software",
            role_level=EmployeeRoleLevel.SENIOR,
            availability_status=EmployeeAvailability.AVAILABLE,
            avg_resolve_time_hrs=2.8,
            active_ticket_count=2,
            open_count=1,
            in_progress_count=2,
            resolved_count=15,
        ),
        Employee(
            id="emp-4",
            name="Ryan Torres",
            initials="RT",
            email="ryan.torres@company.com",
            department="Hardware",
            role_level=EmployeeRoleLevel.JUNIOR,
            availability_status=EmployeeAvailability.ON_LEAVE,
            leave_return_date="Jul 25, 2026",
            avg_resolve_time_hrs=4.2,
            active_ticket_count=0,
            open_count=0,
            in_progress_count=0,
            resolved_count=5,
        ),
        Employee(
            id="emp-5",
            name="Alex Chen",
            initials="AC",
            email="alex.chen@company.com",
            department="Infrastructure",
            role_level=EmployeeRoleLevel.MID,
            availability_status=EmployeeAvailability.AVAILABLE,
            avg_resolve_time_hrs=3.5,
            active_ticket_count=4,
            open_count=3,
            in_progress_count=2,
            resolved_count=10,
        ),
    ]
    for emp in employees:
        _store["employees"][emp.id] = emp

    # Seed tickets
    base_date = datetime(2026, 7, 21, 9, 10)
    tickets = [
        Ticket(
            id="INC-1042",
            title="Production server down — all services affected",
            description="All production services are currently unavailable. Users are reporting 503 errors across all endpoints. This is affecting approximately 5000 users and critical business operations.",
            priority=TicketPriority.CRITICAL,
            status=TicketStatus.IN_PROGRESS,
            category_id="cat-1",
            category_name="Infrastructure",
            reporter_name="Sarah Lin",
            assignee_id="emp-1",
            assignee_name="James Dornan",
            created_at="Jul 21, 2026 09:10 AM",
            sla_response_deadline="Jul 21, 2026 01:10 PM",
            sla_resolve_deadline="Jul 21, 2026 05:10 PM",
            affected_services=["Web Application", "API"],
            location="Engineering — Floor 4",
            activities=[],
        ),
        Ticket(
            id="INC-1038",
            title="Laptop setup required for new hire",
            description="New employee starting on Monday needs laptop configured with standard software suite and VPN access.",
            priority=TicketPriority.MEDIUM,
            status=TicketStatus.OPEN,
            category_id="cat-4",
            category_name="Hardware",
            reporter_name="HR Department",
            assignee_id=None,
            assignee_name=None,
            created_at="Jul 20, 2026 02:30 PM",
            sla_response_deadline="Jul 20, 2026 06:30 PM",
            sla_resolve_deadline="Jul 22, 2026 02:30 PM",
            affected_services=["Onboarding"],
            location="HR — Floor 2",
            activities=[],
        ),
        Ticket(
            id="INC-1045",
            title="Network latency in Building B",
            description="Users in Building B are experiencing slow network connections. Affecting approximately 50 users.",
            priority=TicketPriority.HIGH,
            status=TicketStatus.OPEN,
            category_id="cat-2",
            category_name="Network",
            reporter_name="Mike Johnson",
            assignee_id="emp-2",
            assignee_name="Kira Patel",
            created_at="Jul 21, 2026 08:00 AM",
            sla_response_deadline="Jul 21, 2026 12:00 PM",
            sla_resolve_deadline="Jul 21, 2026 04:00 PM",
            affected_services=["Network"],
            location="Building B — All Floors",
            activities=[],
        ),
        Ticket(
            id="INC-1046",
            title="Software license renewal",
            description="Annual software license for development tools needs renewal before expiration.",
            priority=TicketPriority.LOW,
            status=TicketStatus.OPEN,
            category_id="cat-3",
            category_name="Software",
            reporter_name="Dev Team Lead",
            assignee_id="emp-3",
            assignee_name="Sara Patel",
            created_at="Jul 21, 2026 07:30 AM",
            sla_response_deadline="Jul 22, 2026 07:30 AM",
            sla_resolve_deadline="Jul 25, 2026 07:30 AM",
            affected_services=["Development Tools"],
            location="Engineering — Floor 3",
            activities=[],
        ),
        Ticket(
            id="INC-1047",
            title="Email server sync issues",
            description="Some users are not receiving emails in a timely manner. Delays of up to 30 minutes observed.",
            priority=TicketPriority.HIGH,
            status=TicketStatus.IN_PROGRESS,
            category_id="cat-1",
            category_name="Infrastructure",
            reporter_name="Operations Team",
            assignee_id="emp-1",
            assignee_name="James Dornan",
            created_at="Jul 21, 2026 06:45 AM",
            sla_response_deadline="Jul 21, 2026 10:45 AM",
            sla_resolve_deadline="Jul 21, 2026 02:45 PM",
            affected_services=["Email", "Calendar"],
            location="HQ — Server Room",
            activities=[],
        ),
    ]
    
    # Add more tickets for dashboard variety
    additional_tickets = [
        ("INC-1048", "Printer offline in Conference Room A", TicketPriority.LOW, TicketStatus.RESOLVED, "cat-4"),
        ("INC-1049", "VPN connection drops frequently", TicketPriority.MEDIUM, TicketStatus.IN_PROGRESS, "cat-2"),
        ("INC-1050", "Database backup failure", TicketPriority.CRITICAL, TicketStatus.RESOLVED, "cat-1"),
        ("INC-1051", "Application crash on login", TicketPriority.HIGH, TicketStatus.IN_PROGRESS, "cat-3"),
        ("INC-1052", "Monitor flickering", TicketPriority.LOW, TicketStatus.OPEN, "cat-4"),
        ("INC-1053", "SSL certificate expiring", TicketPriority.HIGH, TicketStatus.OPEN, "cat-1"),
        ("INC-1054", "Slow file server access", TicketPriority.MEDIUM, TicketStatus.IN_PROGRESS, "cat-2"),
        ("INC-1055", "Code deployment failed", TicketPriority.CRITICAL, TicketStatus.IN_PROGRESS, "cat-3"),
        ("INC-1056", "Keyboard replacement needed", TicketPriority.LOW, TicketStatus.RESOLVED, "cat-4"),
        ("INC-1057", "Firewall rule update", TicketPriority.MEDIUM, TicketStatus.OPEN, "cat-2"),
    ]
    
    for idx, (tid, title, priority, status, cat_id) in enumerate(additional_tickets):
        cat_name = _store["categories"][cat_id].name
        emp_idx = (idx % 4) + 1
        emp = _store["employees"].get(f"emp-{emp_idx}")
        tickets.append(
            Ticket(
                id=tid,
                title=title,
                description=f"Description for {title}",
                priority=priority,
                status=status,
                category_id=cat_id,
                category_name=cat_name,
                reporter_name="System User",
                assignee_id=f"emp-{emp_idx}" if emp and emp.availability_status != EmployeeAvailability.ON_LEAVE else None,
                assignee_name=emp.name if emp and emp.availability_status != EmployeeAvailability.ON_LEAVE else None,
                created_at=f"Jul {20 - idx % 5}, 2026 10:00 AM",
                sla_response_deadline=f"Jul {20 - idx % 5}, 2026 02:00 PM",
                sla_resolve_deadline=f"Jul {21 - idx % 5}, 2026 10:00 AM",
                affected_services=["General"],
                location="HQ",
                resolved_at=f"Jul {21}, 2026 09:00 AM" if status == TicketStatus.RESOLVED else None,
                activities=[],
            )
        )

    for ticket in tickets:
        _store["tickets"][ticket.id] = ticket

    # Seed activities for INC-1042
    activities = [
        TicketActivity(
            id=str(uuid.uuid4()),
            ticket_id="INC-1042",
            actor_name="Admin",
            activity_type=ActivityType.ASSIGNMENT,
            description="assigned ticket to James D.",
            is_internal=False,
            created_at="Jul 21, 09:15 AM",
        ),
        TicketActivity(
            id=str(uuid.uuid4()),
            ticket_id="INC-1042",
            actor_name="James D.",
            activity_type=ActivityType.STATUS_CHANGE,
            description="accepted the ticket",
            is_internal=False,
            created_at="Jul 21, 09:20 AM",
        ),
        TicketActivity(
            id=str(uuid.uuid4()),
            ticket_id="INC-1042",
            actor_name="Sarah Lin",
            activity_type=ActivityType.COMMENT,
            description="Still down, urgent!",
            is_internal=False,
            created_at="Jul 21, 09:45 AM",
        ),
        TicketActivity(
            id=str(uuid.uuid4()),
            ticket_id="INC-1042",
            actor_name="System",
            activity_type=ActivityType.STATUS_CHANGE,
            description="Status changed to In Progress",
            is_internal=False,
            created_at="Jul 21, 10:00 AM",
        ),
    ]
    for activity in activities:
        _store["activities"][activity.id] = activity
        _store["tickets"]["INC-1042"].activities.append(activity)

    # Seed clients
    clients = [
        Client(id="client-1", name="Acme Corporation"),
        Client(id="client-2", name="TechStart Inc"),
        Client(id="client-3", name="Global Industries"),
        Client(id="client-4", name="Innovate Labs"),
    ]
    for client in clients:
        _store["clients"][client.id] = client

    # Seed projects
    projects = [
        Project(id="proj-1", name="Website Redesign", client_id="client-1"),
        Project(id="proj-2", name="Mobile App", client_id="client-1"),
        Project(id="proj-3", name="API Integration", client_id="client-2"),
        Project(id="proj-4", name="Cloud Migration", client_id="client-3"),
        Project(id="proj-5", name="Security Audit", client_id="client-4"),
    ]
    for proj in projects:
        _store["projects"][proj.id] = proj

    # Seed tasks
    tasks = [
        Task(
            id=str(uuid.uuid4()),
            client_id="client-1",
            client_name="Acme Corporation",
            project_id="proj-1",
            project_name="Website Redesign",
            step_name="Design Phase",
            task_name="Homepage Mockup Review",
            assignee_id="user-1",
            status=TaskStatus.REVIEW,
            created_at="Jul 15, 2026",
        ),
        Task(
            id=str(uuid.uuid4()),
            client_id="client-1",
            client_name="Acme Corporation",
            project_id="proj-1",
            project_name="Website Redesign",
            step_name="Feedback Phase",
            task_name="Client Feedback Analysis",
            assignee_id="user-1",
            status=TaskStatus.INPUT_REQUIRED,
            created_at="Jul 16, 2026",
        ),
        Task(
            id=str(uuid.uuid4()),
            client_id="client-2",
            client_name="TechStart Inc",
            project_id="proj-3",
            project_name="API Integration",
            step_name="Development",
            task_name="Endpoint Implementation",
            assignee_id="user-1",
            status=TaskStatus.IMPLEMENTATION_REVIEW,
            created_at="Jul 17, 2026",
        ),
        Task(
            id=str(uuid.uuid4()),
            client_id="client-3",
            client_name="Global Industries",
            project_id="proj-4",
            project_name="Cloud Migration",
            step_name="Testing Phase",
            task_name="Load Testing",
            assignee_id="user-1",
            status=TaskStatus.PERFORMANCE_TESTING,
            created_at="Jul 18, 2026",
        ),
        Task(
            id=str(uuid.uuid4()),
            client_id="client-4",
            client_name="Innovate Labs",
            project_id="proj-5",
            project_name="Security Audit",
            step_name="Remediation",
            task_name="Vulnerability Patching",
            assignee_id="user-1",
            status=TaskStatus.SECURITY_PATCHING,
            created_at="Jul 19, 2026",
        ),
        Task(
            id=str(uuid.uuid4()),
            client_id="client-1",
            client_name="Acme Corporation",
            project_id="proj-2",
            project_name="Mobile App",
            step_name="QA Phase",
            task_name="Final Approval",
            assignee_id="user-1",
            status=TaskStatus.APPROVAL,
            created_at="Jul 20, 2026",
        ),
        Task(
            id=str(uuid.uuid4()),
            client_id="client-2",
            client_name="TechStart Inc",
            project_id="proj-3",
            project_name="API Integration",
            step_name="Documentation",
            task_name="API Documentation Review",
            assignee_id="user-1",
            status=TaskStatus.REVIEW,
            created_at="Jul 14, 2026",
        ),
        Task(
            id=str(uuid.uuid4()),
            client_id="client-3",
            client_name="Global Industries",
            project_id="proj-4",
            project_name="Cloud Migration",
            step_name="Deployment",
            task_name="Production Deployment Sign-off",
            assignee_id="user-1",
            status=TaskStatus.APPROVAL,
            created_at="Jul 13, 2026",
        ),
        Task(
            id=str(uuid.uuid4()),
            client_id="client-4",
            client_name="Innovate Labs",
            project_id="proj-5",
            project_name="Security Audit",
            step_name="Reporting",
            task_name="Final Report Review",
            assignee_id="user-1",
            status=TaskStatus.COMPLETED,
            created_at="Jul 12, 2026",
            completed_at="Jul 20, 2026",
        ),
        Task(
            id=str(uuid.uuid4()),
            client_id="client-1",
            client_name="Acme Corporation",
            project_id="proj-1",
            project_name="Website Redesign",
            step_name="Implementation",
            task_name="Frontend Development",
            assignee_id="user-1",
            status=TaskStatus.INPUT_REQUIRED,
            created_at="Jul 11, 2026",
        ),
        Task(
            id=str(uuid.uuid4()),
            client_id="client-2",
            client_name="TechStart Inc",
            project_id="proj-3",
            project_name="API Integration",
            step_name="Testing",
            task_name="Integration Testing",
            assignee_id="user-1",
            status=TaskStatus.REVIEW,
            created_at="Jul 10, 2026",
        ),
        Task(
            id=str(uuid.uuid4()),
            client_id="client-3",
            client_name="Global Industries",
            project_id="proj-4",
            project_name="Cloud Migration",
            step_name="Planning",
            task_name="Architecture Review",
            assignee_id="user-1",
            status=TaskStatus.COMPLETED,
            created_at="Jul 9, 2026",
            completed_at="Jul 15, 2026",
        ),
        Task(
            id=str(uuid.uuid4()),
            client_id="client-4",
            client_name="Innovate Labs",
            project_id="proj-5",
            project_name="Security Audit",
            step_name="Assessment",
            task_name="Penetration Testing Results",
            assignee_id="user-1",
            status=TaskStatus.REVIEW,
            created_at="Jul 8, 2026",
        ),
        Task(
            id=str(uuid.uuid4()),
            client_id="client-1",
            client_name="Acme Corporation",
            project_id="proj-2",
            project_name="Mobile App",
            step_name="Design",
            task_name="UI/UX Approval",
            assignee_id="user-1",
            status=TaskStatus.APPROVAL,
            created_at="Jul 7, 2026",
        ),
        Task(
            id=str(uuid.uuid4()),
            client_id="client-2",
            client_name="TechStart Inc",
            project_id="proj-3",
            project_name="API Integration",
            step_name="Deployment",
            task_name="Staging Deployment",
            assignee_id="user-1",
            status=TaskStatus.INPUT_REQUIRED,
            created_at="Jul 6, 2026",
        ),
    ]
    for task in tasks:
        _store["tasks"][task.id] = task


# CRUD Operations

# Tickets
def get_tickets(
    status: Optional[TicketStatus] = None,
    priority: Optional[TicketPriority] = None,
    assignee_id: Optional[str] = None,
) -> list[Ticket]:
    """Get tickets with optional filters."""
    tickets = list(_store["tickets"].values())
    if status:
        tickets = [t for t in tickets if t.status == status]
    if priority:
        tickets = [t for t in tickets if t.priority == priority]
    if assignee_id:
        tickets = [t for t in tickets if t.assignee_id == assignee_id]
    return tickets


def get_ticket(ticket_id: str) -> Optional[Ticket]:
    """Get a single ticket by ID."""
    return _store["tickets"].get(ticket_id)


def update_ticket(ticket_id: str, updates: dict) -> Optional[Ticket]:
    """Update a ticket."""
    ticket = _store["tickets"].get(ticket_id)
    if not ticket:
        return None
    
    ticket_dict = ticket.model_dump()
    ticket_dict.update(updates)
    
    # Update assignee name if assignee_id changed
    if "assignee_id" in updates and updates["assignee_id"]:
        emp = _store["employees"].get(updates["assignee_id"])
        if emp:
            ticket_dict["assignee_name"] = emp.name
    
    updated_ticket = Ticket(**ticket_dict)
    _store["tickets"][ticket_id] = updated_ticket
    return updated_ticket


def assign_ticket(ticket_id: str, employee_id: str, due_date_override: Optional[str] = None, note: Optional[str] = None) -> Optional[Ticket]:
    """Assign a ticket to an employee."""
    ticket = _store["tickets"].get(ticket_id)
    employee = _store["employees"].get(employee_id)
    
    if not ticket or not employee:
        return None
    
    ticket_dict = ticket.model_dump()
    ticket_dict["assignee_id"] = employee_id
    ticket_dict["assignee_name"] = employee.name
    if due_date_override:
        ticket_dict["due_date_override"] = due_date_override
    
    # Add activity
    activity = TicketActivity(
        id=str(uuid.uuid4()),
        ticket_id=ticket_id,
        actor_name="Admin",
        activity_type=ActivityType.ASSIGNMENT,
        description=f"assigned ticket to {employee.name}",
        is_internal=False,
        created_at=datetime.now().strftime("%b %d, %I:%M %p"),
    )
    _store["activities"][activity.id] = activity
    ticket_dict["activities"] = ticket.activities + [activity]
    
    # Add internal note if provided
    if note:
        note_activity = TicketActivity(
            id=str(uuid.uuid4()),
            ticket_id=ticket_id,
            actor_name="Admin",
            activity_type=ActivityType.NOTE,
            description=note,
            is_internal=True,
            created_at=datetime.now().strftime("%b %d, %I:%M %p"),
        )
        _store["activities"][note_activity.id] = note_activity
        ticket_dict["activities"].append(note_activity)
    
    updated_ticket = Ticket(**ticket_dict)
    _store["tickets"][ticket_id] = updated_ticket
    
    # Update employee active count
    employee.active_ticket_count += 1
    
    return updated_ticket


def get_breached_tickets() -> list[Ticket]:
    """Get SLA-breached tickets."""
    # For demo, return specific tickets as breached
    breached_ids = ["INC-1042", "INC-1038"]
    return [t for t in _store["tickets"].values() if t.id in breached_ids]


# Employees
def get_employees(search: Optional[str] = None) -> list[Employee]:
    """Get employees with optional search."""
    employees = list(_store["employees"].values())
    if search:
        search_lower = search.lower()
        employees = [
            e for e in employees
            if search_lower in e.name.lower() or search_lower in e.department.lower()
        ]
    return employees


def get_employee(employee_id: str) -> Optional[Employee]:
    """Get a single employee by ID."""
    return _store["employees"].get(employee_id)


# Categories
def get_categories() -> list[Category]:
    """Get all categories."""
    return list(_store["categories"].values())


# Tasks (Worklist)
def get_tasks(
    assignee_id: str,
    client_id: Optional[str] = None,
    project_id: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    per_page: int = 10,
) -> tuple[list[Task], int]:
    """Get tasks for a user with optional filters."""
    tasks = [t for t in _store["tasks"].values() if t.assignee_id == assignee_id]
    
    if client_id:
        tasks = [t for t in tasks if t.client_id == client_id]
    if project_id:
        tasks = [t for t in tasks if t.project_id == project_id]
    if search:
        search_lower = search.lower()
        tasks = [
            t for t in tasks
            if search_lower in (t.client_name or "").lower()
            or search_lower in (t.project_name or "").lower()
            or search_lower in t.step_name.lower()
            or search_lower in t.task_name.lower()
        ]
    
    total = len(tasks)
    start = (page - 1) * per_page
    end = start + per_page
    
    return tasks[start:end], total


def get_task(task_id: str) -> Optional[Task]:
    """Get a single task by ID."""
    return _store["tasks"].get(task_id)


def update_task(task_id: str, status: TaskStatus) -> Optional[Task]:
    """Update a task status."""
    task = _store["tasks"].get(task_id)
    if not task:
        return None
    
    task_dict = task.model_dump()
    task_dict["status"] = status
    if status == TaskStatus.COMPLETED:
        task_dict["completed_at"] = datetime.now().strftime("%b %d, %Y")
    
    updated_task = Task(**task_dict)
    _store["tasks"][task_id] = updated_task
    return updated_task


# Clients and Projects
def get_clients() -> list[Client]:
    """Get all clients."""
    return list(_store["clients"].values())


def get_projects(client_id: Optional[str] = None) -> list[Project]:
    """Get projects, optionally filtered by client."""
    projects = list(_store["projects"].values())
    if client_id:
        projects = [p for p in projects if p.client_id == client_id]
    return projects


# Dashboard Metrics
def get_dashboard_metrics() -> dict:
    """Calculate dashboard metrics."""
    tickets = list(_store["tickets"].values())
    
    total = len(tickets)
    open_tickets = len([t for t in tickets if t.status == TicketStatus.OPEN])
    in_progress = len([t for t in tickets if t.status == TicketStatus.IN_PROGRESS])
    resolved_today = len([t for t in tickets if t.status == TicketStatus.RESOLVED and t.resolved_at])
    
    # Count by priority
    critical = len([t for t in tickets if t.priority == TicketPriority.CRITICAL])
    high = len([t for t in tickets if t.priority == TicketPriority.HIGH])
    medium = len([t for t in tickets if t.priority == TicketPriority.MEDIUM])
    low = len([t for t in tickets if t.priority == TicketPriority.LOW])
    
    # SLA metrics (simplified for demo)
    sla_breached = 3
    within_sla_pct = 76.0
    at_risk_pct = 20.0
    breached_pct = 4.0
    
    # Count by category
    category_counts = {}
    for ticket in tickets:
        cat_id = ticket.category_id
        if cat_id not in category_counts:
            cat = _store["categories"].get(cat_id)
            category_counts[cat_id] = {
                "category_id": cat_id,
                "category_name": cat.name if cat else "Unknown",
                "icon": cat.icon if cat else "help-circle",
                "count": 0,
            }
        category_counts[cat_id]["count"] += 1
    
    # Breached tickets
    breached = get_breached_tickets()
    breached_list = [
        {
            "id": t.id,
            "title": t.title,
            "assignee_name": t.assignee_name,
            "overdue_hours": 1.0 if t.id == "INC-1042" else 2.0,
        }
        for t in breached
    ]
    
    return {
        "metrics": {
            "total_tickets": total,
            "open_tickets": open_tickets,
            "in_progress_tickets": in_progress,
            "resolved_today": resolved_today,
            "sla_breached": sla_breached,
            "avg_resolve_time_hrs": 3.2,
            "within_sla_pct": within_sla_pct,
            "at_risk_pct": at_risk_pct,
            "breached_pct": breached_pct,
            "last_updated": "10:05 AM · Jul 21, 2026",
        },
        "tickets_by_priority": {
            "critical": critical,
            "high": high,
            "medium": medium,
            "low": low,
        },
        "categories": list(category_counts.values()),
        "breached_tickets": breached_list,
        "sla_health": {
            "within_sla_pct": within_sla_pct,
            "at_risk_pct": at_risk_pct,
            "breached_pct": breached_pct,
        },
    }


# Reports
def get_monthly_report(month: str) -> dict:
    """Generate monthly report data."""
    # Simplified report data for demo
    return {
        "month": month,
        "total_tickets": 156,
        "resolved_count": 142,
        "sla_met_pct": 94.2,
        "avg_resolve_time_hrs": 3.8,
        "reopened_count": 4,
        "csat_score": 4.5,
        "daily_volume": [
            {"date": "Jul 1", "count": 12, "is_spike": False},
            {"date": "Jul 2", "count": 8, "is_spike": False},
            {"date": "Jul 3", "count": 15, "is_spike": False},
            {"date": "Jul 4", "count": 5, "is_spike": False},
            {"date": "Jul 5", "count": 6, "is_spike": False},
            {"date": "Jul 6", "count": 10, "is_spike": False},
            {"date": "Jul 7", "count": 18, "is_spike": True},
            {"date": "Jul 8", "count": 14, "is_spike": False},
            {"date": "Jul 9", "count": 11, "is_spike": False},
            {"date": "Jul 10", "count": 9, "is_spike": False},
            {"date": "Jul 11", "count": 7, "is_spike": False},
            {"date": "Jul 12", "count": 8, "is_spike": False},
            {"date": "Jul 13", "count": 12, "is_spike": False},
            {"date": "Jul 14", "count": 16, "is_spike": False},
            {"date": "Jul 15", "count": 10, "is_spike": False},
        ],
        "tickets_by_category": [
            {"category_id": "cat-1", "category_name": "Infrastructure", "icon": "server", "count": 45},
            {"category_id": "cat-2", "category_name": "Network", "icon": "wifi", "count": 38},
            {"category_id": "cat-3", "category_name": "Software", "icon": "code", "count": 42},
            {"category_id": "cat-4", "category_name": "Hardware", "icon": "hard-drive", "count": 31},
        ],
        "employee_performance": [
            {"employee_id": "emp-1", "employee_name": "James Dornan", "resolved_count": 38, "sla_percentage": 97.4, "avg_resolution_time_hrs": 2.4},
            {"employee_id": "emp-2", "employee_name": "Kira Patel", "resolved_count": 32, "sla_percentage": 93.8, "avg_resolution_time_hrs": 3.1},
            {"employee_id": "emp-3", "employee_name": "Sara Patel", "resolved_count": 41, "sla_percentage": 95.1, "avg_resolution_time_hrs": 2.8},
            {"employee_id": "emp-5", "employee_name": "Alex Chen", "resolved_count": 31, "sla_percentage": 90.3, "avg_resolution_time_hrs": 3.5},
        ],
        "weekly_resolution_times": [
            {"week": "Week 1", "avg_time_hrs": 4.2, "prev_period_hrs": 4.8},
            {"week": "Week 2", "avg_time_hrs": 3.9, "prev_period_hrs": 4.2},
            {"week": "Week 3", "avg_time_hrs": 3.5, "prev_period_hrs": 3.9},
            {"week": "Week 4", "avg_time_hrs": 3.2, "prev_period_hrs": 3.5},
        ],
        "sla_compliance_by_priority": [
            {"priority": "Critical", "target_pct": 95.0, "actual_pct": 92.0},
            {"priority": "High", "target_pct": 90.0, "actual_pct": 94.0},
            {"priority": "Medium", "target_pct": 85.0, "actual_pct": 96.0},
            {"priority": "Low", "target_pct": 80.0, "actual_pct": 98.0},
        ],
        "overall_sla_compliance_pct": 94.2,
    }


# Initialize data
_seed()
