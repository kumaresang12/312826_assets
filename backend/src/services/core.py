"""In-memory store and CRUD operations for AIRE Worklist."""

import uuid
from datetime import datetime, timedelta
from typing import Optional

from src.schemas import (
    Activity,
    ActivityType,
    Category,
    Employee,
    EmployeeAvailability,
    EmployeeStats,
    Note,
    Priority,
    PriorityLevel,
    Reporter,
    Request,
    RequestStatus,
    Status,
    TaskStatus,
    WorklistTask,
)

# === In-Memory Store ===

_store: dict = {
    "requests": {},
    "employees": {},
    "categories": {},
    "priorities": {},
    "statuses": {},
    "worklist_tasks": {},
}


def _gen_id() -> str:
    """Generate a new UUID."""
    return str(uuid.uuid4())


# === Seed Data ===

def _seed() -> None:
    """Populate store with initial data. Idempotent."""
    if _store["categories"]:
        return

    # Categories
    categories = [
        Category(id="cat-infra", name="Infrastructure", icon="🖥"),
        Category(id="cat-network", name="Network", icon="🌐"),
        Category(id="cat-software", name="Software", icon="💻"),
        Category(id="cat-hardware", name="Hardware", icon="🖨"),
        Category(id="cat-email", name="Email / Comms", icon="📧"),
        Category(id="cat-onboarding", name="Onboarding", icon="👤"),
        Category(id="cat-facilities", name="Facilities", icon="🏢"),
    ]
    for cat in categories:
        _store["categories"][cat.id] = cat

    # Priorities
    priorities = [
        Priority(id="pri-critical", name="Critical", level=1, sla_response_hours=1, sla_resolution_hours=4, color="#DC2626"),
        Priority(id="pri-high", name="High", level=2, sla_response_hours=2, sla_resolution_hours=8, color="#F59E0B"),
        Priority(id="pri-medium", name="Medium", level=3, sla_response_hours=4, sla_resolution_hours=24, color="#3B82F6"),
        Priority(id="pri-low", name="Low", level=4, sla_response_hours=8, sla_resolution_hours=72, color="#6B7280"),
    ]
    for pri in priorities:
        _store["priorities"][pri.id] = pri

    # Statuses
    statuses = [
        Status(id="sta-open", name="Open", order=1),
        Status(id="sta-in_progress", name="In Progress", order=2),
        Status(id="sta-resolved", name="Resolved", order=3),
        Status(id="sta-closed", name="Closed", order=4),
    ]
    for sta in statuses:
        _store["statuses"][sta.id] = sta

    # Employees
    now = datetime.now()
    employees = [
        Employee(
            id="emp-james",
            name="James Dornan",
            email="james@company.com",
            avatar=None,
            role="Senior Engineer",
            specialty="Infrastructure",
            skills=["Linux/Unix", "Networking", "AWS"],
            availability=EmployeeAvailability.AVAILABLE,
            joined_at=datetime(2022, 7, 15),
            stats=EmployeeStats(active_tickets=6, critical_tickets=2, resolved_this_month=48, avg_resolve_time_hours=2.4),
        ),
        Employee(
            id="emp-kira",
            name="Kira P.",
            email="kira@company.com",
            avatar=None,
            role="Mid Engineer",
            specialty="Network & Security",
            skills=["Cisco/VPN", "Firewalls"],
            availability=EmployeeAvailability.BUSY,
            joined_at=datetime(2023, 3, 10),
            stats=EmployeeStats(active_tickets=8, critical_tickets=1, resolved_this_month=62, avg_resolve_time_hours=3.1),
        ),
        Employee(
            id="emp-sara",
            name="Sara Patel",
            email="sara@company.com",
            avatar=None,
            role="Junior Engineer",
            specialty="Software Support",
            skills=["Windows", "Office365"],
            availability=EmployeeAvailability.AVAILABLE,
            joined_at=datetime(2024, 1, 5),
            stats=EmployeeStats(active_tickets=3, critical_tickets=0, resolved_this_month=24, avg_resolve_time_hours=4.8),
        ),
        Employee(
            id="emp-ryan",
            name="Ryan Torres",
            email="ryan@company.com",
            avatar=None,
            role="Senior Engineer",
            specialty="Hardware",
            skills=["Printers", "Servers"],
            availability=EmployeeAvailability.ON_LEAVE,
            leave_end_date=datetime(2026, 7, 25),
            joined_at=datetime(2021, 11, 20),
            stats=EmployeeStats(active_tickets=0, critical_tickets=0, resolved_this_month=31, avg_resolve_time_hours=2.9),
        ),
        Employee(
            id="emp-anna",
            name="Anna Nguyen",
            email="anna@company.com",
            avatar=None,
            role="Mid Engineer",
            specialty="DevOps",
            skills=["Docker", "Kubernetes", "CI/CD"],
            availability=EmployeeAvailability.AVAILABLE,
            joined_at=datetime(2023, 9, 1),
            stats=EmployeeStats(active_tickets=4, critical_tickets=1, resolved_this_month=38, avg_resolve_time_hours=2.8),
        ),
    ]
    for emp in employees:
        _store["employees"][emp.id] = emp

    # Requests
    base_date = datetime(2026, 7, 21, 9, 10)
    requests_data = [
        {
            "id": "INC-1042",
            "title": "Production server down — all services affected",
            "description": "The main production server went offline at approximately 09:10 AM. All customer-facing services are currently unavailable including the web app, API endpoints, and internal dashboards.",
            "category_id": "cat-infra",
            "category_name": "Infrastructure",
            "priority": PriorityLevel.CRITICAL,
            "status": RequestStatus.IN_PROGRESS,
            "assignee_id": "emp-james",
            "assignee_name": "James D.",
            "reporter": Reporter(name="Sarah Lin", email="sarah@company.com", department="Engineering"),
            "affected_service": "Web Application, API",
            "location": "Engineering — Floor 4",
            "sla_deadline": base_date + timedelta(hours=4),
            "created_at": base_date,
        },
        {
            "id": "INC-1041",
            "title": "Unable to access email — entire HR department",
            "description": "The entire HR department cannot access their email accounts. This is affecting around 30 employees.",
            "category_id": "cat-email",
            "category_name": "Email / Comms",
            "priority": PriorityLevel.HIGH,
            "status": RequestStatus.OPEN,
            "assignee_id": None,
            "assignee_name": None,
            "reporter": Reporter(name="Mike K.", email="mike@company.com", department="HR"),
            "affected_service": "Email System",
            "location": "HR — Floor 2",
            "sla_deadline": base_date - timedelta(hours=1) + timedelta(hours=8),
            "created_at": base_date - timedelta(hours=1),
        },
        {
            "id": "INC-1040",
            "title": "VPN disconnects every 30 minutes",
            "description": "Remote workers are experiencing VPN disconnections approximately every 30 minutes. This is causing productivity issues.",
            "category_id": "cat-network",
            "category_name": "Network",
            "priority": PriorityLevel.MEDIUM,
            "status": RequestStatus.IN_PROGRESS,
            "assignee_id": "emp-kira",
            "assignee_name": "Kira P.",
            "reporter": Reporter(name="Anna N.", email="anna@company.com", department="Remote"),
            "affected_service": "VPN Service",
            "location": "Remote",
            "sla_deadline": base_date - timedelta(hours=3) + timedelta(hours=24),
            "created_at": base_date - timedelta(hours=3),
        },
        {
            "id": "INC-1039",
            "title": "Printer on floor 3 not responding",
            "description": "The shared printer on floor 3 is not responding to print jobs. Paper is loaded and no error lights are showing.",
            "category_id": "cat-hardware",
            "category_name": "Hardware",
            "priority": PriorityLevel.MEDIUM,
            "status": RequestStatus.OPEN,
            "assignee_id": "emp-sara",
            "assignee_name": "Sara P.",
            "reporter": Reporter(name="Carlos B.", email="carlos@company.com", department="Sales"),
            "affected_service": "Print Services",
            "location": "Floor 3",
            "sla_deadline": base_date - timedelta(days=1) + timedelta(hours=24),
            "created_at": base_date - timedelta(days=1),
        },
        {
            "id": "INC-1038",
            "title": "New employee laptop setup request",
            "description": "New employee starting Monday needs laptop configured with standard software suite.",
            "category_id": "cat-onboarding",
            "category_name": "Onboarding",
            "priority": PriorityLevel.LOW,
            "status": RequestStatus.OPEN,
            "assignee_id": None,
            "assignee_name": None,
            "reporter": Reporter(name="HR Team", email="hr@company.com", department="HR"),
            "affected_service": "IT Onboarding",
            "location": "HR — Floor 2",
            "sla_deadline": base_date - timedelta(days=1, hours=2) + timedelta(hours=72),
            "created_at": base_date - timedelta(days=1, hours=2),
        },
        {
            "id": "INC-1037",
            "title": "Software license renewal — Adobe Suite",
            "description": "Adobe Creative Suite licenses expire in 5 days. Need renewal for 15 design team members.",
            "category_id": "cat-software",
            "category_name": "Software",
            "priority": PriorityLevel.HIGH,
            "status": RequestStatus.IN_PROGRESS,
            "assignee_id": "emp-james",
            "assignee_name": "James D.",
            "reporter": Reporter(name="Design Team", email="design@company.com", department="Design"),
            "affected_service": "Software Licensing",
            "location": "Design — Floor 5",
            "sla_deadline": base_date - timedelta(days=2) + timedelta(hours=8),
            "created_at": base_date - timedelta(days=2),
        },
        {
            "id": "INC-1036",
            "title": "Monitor flickering — Desk 24B",
            "description": "Monitor at desk 24B has been flickering intermittently. May need replacement.",
            "category_id": "cat-hardware",
            "category_name": "Hardware",
            "priority": PriorityLevel.LOW,
            "status": RequestStatus.RESOLVED,
            "assignee_id": "emp-kira",
            "assignee_name": "Kira P.",
            "reporter": Reporter(name="Ryan T.", email="ryan.t@company.com", department="Finance"),
            "affected_service": "Hardware",
            "location": "Finance — Floor 3",
            "sla_deadline": base_date - timedelta(days=3) + timedelta(hours=72),
            "created_at": base_date - timedelta(days=3),
            "resolved_at": base_date - timedelta(days=1),
        },
        {
            "id": "INC-1035",
            "title": "Meeting room booking system error",
            "description": "Meeting room booking system shows all rooms as unavailable even when they are free.",
            "category_id": "cat-facilities",
            "category_name": "Facilities",
            "priority": PriorityLevel.MEDIUM,
            "status": RequestStatus.CLOSED,
            "assignee_id": "emp-sara",
            "assignee_name": "Sara P.",
            "reporter": Reporter(name="Laura W.", email="laura@company.com", department="Operations"),
            "affected_service": "Booking System",
            "location": "All Floors",
            "sla_deadline": base_date - timedelta(days=4) + timedelta(hours=24),
            "created_at": base_date - timedelta(days=4),
            "resolved_at": base_date - timedelta(days=3),
            "closed_at": base_date - timedelta(days=2),
        },
        # Additional requests for dashboard data
        {
            "id": "INC-1033",
            "title": "Database backup failure",
            "description": "Nightly database backup has failed for the past 2 nights. Need immediate attention.",
            "category_id": "cat-infra",
            "category_name": "Infrastructure",
            "priority": PriorityLevel.CRITICAL,
            "status": RequestStatus.IN_PROGRESS,
            "assignee_id": "emp-kira",
            "assignee_name": "Kira P.",
            "reporter": Reporter(name="DBA Team", email="dba@company.com", department="Database"),
            "affected_service": "Database",
            "location": "Data Center",
            "sla_deadline": base_date - timedelta(hours=5),  # Breached
            "created_at": base_date - timedelta(hours=8),
        },
    ]

    for req_data in requests_data:
        req = Request(
            id=req_data["id"],
            title=req_data["title"],
            description=req_data["description"],
            category_id=req_data["category_id"],
            category_name=req_data["category_name"],
            priority=req_data["priority"],
            status=req_data["status"],
            assignee_id=req_data.get("assignee_id"),
            assignee_name=req_data.get("assignee_name"),
            reporter=req_data["reporter"],
            affected_service=req_data.get("affected_service"),
            location=req_data.get("location"),
            sla_deadline=req_data["sla_deadline"],
            created_at=req_data["created_at"],
            updated_at=req_data["created_at"],
            resolved_at=req_data.get("resolved_at"),
            closed_at=req_data.get("closed_at"),
        )
        _store["requests"][req.id] = req

    # Worklist Tasks
    worklist_tasks = [
        # Blue Wave client
        WorklistTask(id="task-1", client_id="client-bluewave", client_name="Blue Wave", project_id="proj-tech-reinv", project_name="Technology Reinvention", step_name="Profile and Insights", task_name="Review", status=TaskStatus.REVIEW, assignee_id="user-1"),
        WorklistTask(id="task-2", client_id="client-bluewave", client_name="Blue Wave", project_id="proj-tech-reinv", project_name="Technology Reinvention", step_name="Profile and Insights", task_name="Approval", status=TaskStatus.COMPLETED, assignee_id="user-1"),
        WorklistTask(id="task-3", client_id="client-bluewave", client_name="Blue Wave", project_id="proj-tech-reinv", project_name="Technology Reinvention", step_name="Strategy Development", task_name="Input Required", status=TaskStatus.INPUT_REQUIRED, assignee_id="user-1"),
        WorklistTask(id="task-4", client_id="client-bluewave", client_name="Blue Wave", project_id="proj-sap-enhance", project_name="SAP S/4HANA Enhancement", step_name="Feedback Phase / Analysis", task_name="Approval", status=TaskStatus.COMPLETED, assignee_id="user-1"),
        WorklistTask(id="task-5", client_id="client-bluewave", client_name="Blue Wave", project_id="proj-sap-enhance", project_name="SAP S/4HANA Enhancement", step_name="Implementation Review", task_name="Review", status=TaskStatus.REVIEW, assignee_id="user-1"),
        # Apex Global client
        WorklistTask(id="task-6", client_id="client-apex", client_name="Apex Global", project_id="proj-sap-optim", project_name="SAP S/4HANA Optimization", step_name="Post-Implementation / Review", task_name="Input Required", status=TaskStatus.INPUT_REQUIRED, assignee_id="user-1"),
        WorklistTask(id="task-7", client_id="client-apex", client_name="Apex Global", project_id="proj-sap-optim", project_name="SAP S/4HANA Optimization", step_name="Performance Testing", task_name="Review", status=TaskStatus.REVIEW, assignee_id="user-1"),
        WorklistTask(id="task-8", client_id="client-apex", client_name="Apex Global", project_id="proj-sap-future", project_name="SAP S/4HANA Future", step_name="Strategic Phase / Future Planning", task_name="Input Required", status=TaskStatus.INPUT_REQUIRED, assignee_id="user-1"),
        # Meridian Corp client
        WorklistTask(id="task-9", client_id="client-meridian", client_name="Meridian Corp", project_id="proj-sap-maint", project_name="SAP S/4HANA Maintenance", step_name="Maintenance Phase / Updates", task_name="Approval", status=TaskStatus.APPROVAL, assignee_id="user-1"),
        WorklistTask(id="task-10", client_id="client-meridian", client_name="Meridian Corp", project_id="proj-sap-maint", project_name="SAP S/4HANA Maintenance", step_name="Security Patching", task_name="Input Required", status=TaskStatus.INPUT_REQUIRED, assignee_id="user-1"),
        WorklistTask(id="task-11", client_id="client-meridian", client_name="Meridian Corp", project_id="proj-sap-docs", project_name="SAP S/4HANA Documentation", step_name="Final Phase / Documentation", task_name="Input Required", status=TaskStatus.INPUT_REQUIRED, assignee_id="user-1"),
        # NovaTech client
        WorklistTask(id="task-12", client_id="client-novatech", client_name="NovaTech", project_id="proj-sap-sec", project_name="SAP S/4HANA Security", step_name="Audit Phase / Compliance Check", task_name="Input Required", status=TaskStatus.COMPLETED, assignee_id="user-1"),
        WorklistTask(id="task-13", client_id="client-novatech", client_name="NovaTech", project_id="proj-sap-sec", project_name="SAP S/4HANA Security", step_name="Vulnerability Assessment", task_name="Review", status=TaskStatus.REVIEW, assignee_id="user-1"),
        # Quantum Ltd client
        WorklistTask(id="task-14", client_id="client-quantum", client_name="Quantum Ltd", project_id="proj-sap-improv", project_name="SAP S/4HANA Improvement", step_name="Maintenance Phase / User Feedback", task_name="Review", status=TaskStatus.REVIEW, assignee_id="user-1"),
        WorklistTask(id="task-15", client_id="client-quantum", client_name="Quantum Ltd", project_id="proj-sap-improv", project_name="SAP S/4HANA Improvement", step_name="UX Enhancement", task_name="Approval", status=TaskStatus.APPROVAL, assignee_id="user-1"),
    ]
    for task in worklist_tasks:
        _store["worklist_tasks"][task.id] = task


# === CRUD Operations ===

# Categories
def get_categories() -> list[Category]:
    return list(_store["categories"].values())


def get_category(category_id: str) -> Optional[Category]:
    return _store["categories"].get(category_id)


# Priorities
def get_priorities() -> list[Priority]:
    return sorted(list(_store["priorities"].values()), key=lambda p: p.level)


def get_priority(priority_id: str) -> Optional[Priority]:
    return _store["priorities"].get(priority_id)


def get_priority_by_level(level: PriorityLevel) -> Optional[Priority]:
    for p in _store["priorities"].values():
        if p.name.lower() == level.value:
            return p
    return None


# Statuses
def get_statuses() -> list[Status]:
    return sorted(list(_store["statuses"].values()), key=lambda s: s.order)


# Employees
def get_employees(search: Optional[str] = None) -> list[Employee]:
    employees = list(_store["employees"].values())
    if search:
        search_lower = search.lower()
        employees = [e for e in employees if search_lower in e.name.lower() or search_lower in e.email.lower() or any(search_lower in s.lower() for s in e.skills)]
    return employees


def get_employee(employee_id: str) -> Optional[Employee]:
    return _store["employees"].get(employee_id)


def create_employee(name: str, email: str, role: str, specialty: str, skills: list[str], availability: EmployeeAvailability) -> Employee:
    emp = Employee(
        id=_gen_id(),
        name=name,
        email=email,
        role=role,
        specialty=specialty,
        skills=skills,
        availability=availability,
        joined_at=datetime.now(),
        stats=EmployeeStats(),
    )
    _store["employees"][emp.id] = emp
    return emp


def update_employee(employee_id: str, **kwargs) -> Optional[Employee]:
    emp = _store["employees"].get(employee_id)
    if not emp:
        return None
    emp_dict = emp.model_dump()
    for k, v in kwargs.items():
        if v is not None and k in emp_dict:
            emp_dict[k] = v
    updated_emp = Employee(**emp_dict)
    _store["employees"][employee_id] = updated_emp
    return updated_emp


# Requests
def get_requests(
    status: Optional[list[RequestStatus]] = None,
    priority: Optional[list[PriorityLevel]] = None,
    category_id: Optional[str] = None,
    assignee_id: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    limit: int = 20,
) -> tuple[list[Request], int]:
    reqs = list(_store["requests"].values())

    # Filters
    if status:
        reqs = [r for r in reqs if r.status in status]
    if priority:
        reqs = [r for r in reqs if r.priority in priority]
    if category_id:
        reqs = [r for r in reqs if r.category_id == category_id]
    if assignee_id:
        if assignee_id == "unassigned":
            reqs = [r for r in reqs if r.assignee_id is None]
        else:
            reqs = [r for r in reqs if r.assignee_id == assignee_id]
    if search:
        search_lower = search.lower()
        reqs = [r for r in reqs if search_lower in r.id.lower() or search_lower in r.title.lower() or search_lower in r.reporter.name.lower()]

    # Sort by created_at descending
    reqs.sort(key=lambda r: r.created_at, reverse=True)

    total = len(reqs)
    start = (page - 1) * limit
    end = start + limit
    return reqs[start:end], total


def get_request(request_id: str) -> Optional[Request]:
    return _store["requests"].get(request_id)


def create_request(
    title: str,
    description: str,
    category_id: str,
    priority: PriorityLevel,
    reporter_name: str,
    reporter_email: str,
    reporter_department: Optional[str] = None,
    affected_service: Optional[str] = None,
    location: Optional[str] = None,
) -> Request:
    category = get_category(category_id)
    priority_info = get_priority_by_level(priority)
    now = datetime.now()

    # Calculate SLA deadline
    sla_hours = priority_info.sla_resolution_hours if priority_info else 24
    sla_deadline = now + timedelta(hours=sla_hours)

    # Generate ticket ID
    existing_ids = [int(r.id.split("-")[1]) for r in _store["requests"].values() if r.id.startswith("INC-")]
    next_id = max(existing_ids) + 1 if existing_ids else 1000
    ticket_id = f"INC-{next_id}"

    req = Request(
        id=ticket_id,
        title=title,
        description=description,
        category_id=category_id,
        category_name=category.name if category else "Unknown",
        priority=priority,
        status=RequestStatus.OPEN,
        reporter=Reporter(name=reporter_name, email=reporter_email, department=reporter_department),
        affected_service=affected_service,
        location=location,
        sla_deadline=sla_deadline,
        created_at=now,
        updated_at=now,
    )

    # Add creation activity
    req.activity_log.append(Activity(
        id=_gen_id(),
        request_id=req.id,
        type=ActivityType.CREATED,
        actor=reporter_name,
        description=f"Request created by {reporter_name}",
        timestamp=now,
    ))

    _store["requests"][req.id] = req
    return req


def update_request(request_id: str, **kwargs) -> Optional[Request]:
    req = _store["requests"].get(request_id)
    if not req:
        return None
    req_dict = req.model_dump()
    for k, v in kwargs.items():
        if v is not None and k in req_dict:
            req_dict[k] = v
    req_dict["updated_at"] = datetime.now()
    updated_req = Request(**req_dict)
    _store["requests"][request_id] = updated_req
    return updated_req


def update_request_status(request_id: str, status: RequestStatus, actor: str = "System") -> Optional[Request]:
    req = _store["requests"].get(request_id)
    if not req:
        return None

    now = datetime.now()
    req_dict = req.model_dump()
    req_dict["status"] = status
    req_dict["updated_at"] = now

    if status == RequestStatus.RESOLVED:
        req_dict["resolved_at"] = now
    elif status == RequestStatus.CLOSED:
        req_dict["closed_at"] = now

    # Add activity
    activity_log = list(req_dict["activity_log"])
    activity_log.append(Activity(
        id=_gen_id(),
        request_id=request_id,
        type=ActivityType.STATUS_CHANGED,
        actor=actor,
        description=f"Status changed to {status.value.replace('_', ' ').title()}",
        timestamp=now,
    ).model_dump())
    req_dict["activity_log"] = activity_log

    updated_req = Request(**req_dict)
    _store["requests"][request_id] = updated_req
    return updated_req


def assign_request(request_id: str, employee_id: str, actor: str = "Admin") -> Optional[Request]:
    req = _store["requests"].get(request_id)
    emp = _store["employees"].get(employee_id)
    if not req or not emp:
        return None

    now = datetime.now()
    req_dict = req.model_dump()
    req_dict["assignee_id"] = employee_id
    req_dict["assignee_name"] = emp.name.split()[0] + " " + emp.name.split()[-1][0] + "." if len(emp.name.split()) > 1 else emp.name
    req_dict["updated_at"] = now

    # Add activity
    activity_log = list(req_dict["activity_log"])
    activity_log.append(Activity(
        id=_gen_id(),
        request_id=request_id,
        type=ActivityType.ASSIGNED,
        actor=actor,
        description=f"{actor} assigned ticket to {emp.name}",
        timestamp=now,
    ).model_dump())
    req_dict["activity_log"] = activity_log

    updated_req = Request(**req_dict)
    _store["requests"][request_id] = updated_req
    return updated_req


def add_note(request_id: str, content: str, author_id: str, author_name: str) -> Optional[Request]:
    req = _store["requests"].get(request_id)
    if not req:
        return None

    now = datetime.now()
    req_dict = req.model_dump()

    # Add note
    notes = list(req_dict["internal_notes"])
    notes.append(Note(
        id=_gen_id(),
        content=content,
        author_id=author_id,
        author_name=author_name,
        created_at=now,
    ).model_dump())
    req_dict["internal_notes"] = notes

    # Add activity
    activity_log = list(req_dict["activity_log"])
    activity_log.append(Activity(
        id=_gen_id(),
        request_id=request_id,
        type=ActivityType.NOTE_ADDED,
        actor=author_name,
        description=f"{author_name} added an internal note",
        timestamp=now,
    ).model_dump())
    req_dict["activity_log"] = activity_log
    req_dict["updated_at"] = now

    updated_req = Request(**req_dict)
    _store["requests"][request_id] = updated_req
    return updated_req


def override_sla(request_id: str, new_deadline: datetime, actor: str = "Admin") -> Optional[Request]:
    req = _store["requests"].get(request_id)
    if not req:
        return None

    now = datetime.now()
    req_dict = req.model_dump()
    req_dict["sla_deadline"] = new_deadline
    req_dict["sla_overridden"] = True
    req_dict["updated_at"] = now

    # Add activity
    activity_log = list(req_dict["activity_log"])
    activity_log.append(Activity(
        id=_gen_id(),
        request_id=request_id,
        type=ActivityType.SLA_OVERRIDDEN,
        actor=actor,
        description=f"{actor} overrode SLA deadline to {new_deadline.strftime('%b %d, %Y %I:%M %p')}",
        timestamp=now,
    ).model_dump())
    req_dict["activity_log"] = activity_log

    updated_req = Request(**req_dict)
    _store["requests"][request_id] = updated_req
    return updated_req


# Dashboard
def get_dashboard_metrics() -> dict:
    reqs = list(_store["requests"].values())
    now = datetime.now()
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)

    total = len(reqs)
    open_count = len([r for r in reqs if r.status == RequestStatus.OPEN])
    in_progress = len([r for r in reqs if r.status == RequestStatus.IN_PROGRESS])
    resolved_today = len([r for r in reqs if r.resolved_at and r.resolved_at >= today_start])
    breached = len([r for r in reqs if r.sla_deadline < now and r.status not in [RequestStatus.RESOLVED, RequestStatus.CLOSED]])

    # Avg resolve time for resolved tickets
    resolved_reqs = [r for r in reqs if r.resolved_at]
    if resolved_reqs:
        total_hours = sum((r.resolved_at - r.created_at).total_seconds() / 3600 for r in resolved_reqs)
        avg_time = round(total_hours / len(resolved_reqs), 1)
    else:
        avg_time = 0.0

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
    reqs = list(_store["requests"].values())
    result = []

    for status in [RequestStatus.OPEN, RequestStatus.IN_PROGRESS, RequestStatus.RESOLVED]:
        status_reqs = [r for r in reqs if r.status == status]
        tickets = [{
            "id": r.id,
            "title": r.title[:30] + "..." if len(r.title) > 30 else r.title,
            "priority": r.priority.value,
        } for r in status_reqs[:5]]  # Limit to 5 per status
        result.append({
            "status": status.value.replace("_", " ").title(),
            "count": len(status_reqs),
            "tickets": tickets,
        })

    return result


def get_sla_health() -> dict:
    reqs = list(_store["requests"].values())
    now = datetime.now()

    # Exclude closed tickets
    active_reqs = [r for r in reqs if r.status not in [RequestStatus.CLOSED]]
    total = len(active_reqs)

    if total == 0:
        return {"within_sla_percent": 100, "at_risk_percent": 0, "breached_percent": 0}

    breached = 0
    at_risk = 0
    within = 0

    for r in active_reqs:
        if r.status == RequestStatus.RESOLVED:
            within += 1
        elif r.sla_deadline < now:
            breached += 1
        elif (r.sla_deadline - now).total_seconds() / 3600 < 2:  # Less than 2 hours
            at_risk += 1
        else:
            within += 1

    return {
        "within_sla_percent": round(within / total * 100),
        "at_risk_percent": round(at_risk / total * 100),
        "breached_percent": round(breached / total * 100),
    }


def get_employee_workload() -> list[dict]:
    employees = list(_store["employees"].values())
    reqs = list(_store["requests"].values())
    result = []

    for emp in employees:
        emp_reqs = [r for r in reqs if r.assignee_id == emp.id]
        open_count = len([r for r in emp_reqs if r.status == RequestStatus.OPEN])
        in_prog = len([r for r in emp_reqs if r.status == RequestStatus.IN_PROGRESS])
        resolved = len([r for r in emp_reqs if r.status in [RequestStatus.RESOLVED, RequestStatus.CLOSED]])

        status = "Active"
        if emp.availability == EmployeeAvailability.ON_LEAVE:
            status = "On leave"
        elif emp.availability == EmployeeAvailability.BUSY:
            status = "Busy"

        result.append({
            "employee_id": emp.id,
            "employee_name": emp.name,
            "avatar": emp.avatar,
            "open_count": open_count,
            "in_progress_count": in_prog,
            "resolved_count": resolved,
            "status": status,
        })

    return result


def get_breached_tickets() -> list[dict]:
    reqs = list(_store["requests"].values())
    now = datetime.now()

    breached = [r for r in reqs if r.sla_deadline < now and r.status not in [RequestStatus.RESOLVED, RequestStatus.CLOSED]]
    breached.sort(key=lambda r: r.sla_deadline)

    return [{
        "ticket_id": r.id,
        "title": r.title[:30] + "..." if len(r.title) > 30 else r.title,
        "assignee_name": r.assignee_name or "Unassigned",
        "overdue_hours": round((now - r.sla_deadline).total_seconds() / 3600, 1),
    } for r in breached[:5]]


def get_tickets_by_priority() -> list[dict]:
    reqs = list(_store["requests"].values())
    result = []
    for priority in [PriorityLevel.CRITICAL, PriorityLevel.HIGH, PriorityLevel.MEDIUM, PriorityLevel.LOW]:
        count = len([r for r in reqs if r.priority == priority])
        result.append({"priority": priority.value.title(), "count": count})
    return result


def get_top_categories() -> list[dict]:
    reqs = list(_store["requests"].values())
    categories = {}
    for r in reqs:
        if r.category_name not in categories:
            categories[r.category_name] = 0
        categories[r.category_name] += 1
    sorted_cats = sorted(categories.items(), key=lambda x: x[1], reverse=True)
    return [{"category": cat, "count": count} for cat, count in sorted_cats[:5]]


# Reports
def get_monthly_report(period: str = "Jul 2026") -> dict:
    reqs = list(_store["requests"].values())
    employees = list(_store["employees"].values())

    # Mock data for the report
    total = 186
    resolved = 162
    sla_met = 87.0
    avg_time = 3.2
    reopened = 8
    csat = 4.6

    # Volume by day (mock data for July)
    volume_by_day = []
    for day in range(1, 22):
        count = 5 + (day % 7) * 2
        is_spike = day == 19
        if is_spike:
            count = 18
        volume_by_day.append({"date": str(day), "count": count, "is_spike": is_spike})

    # By category
    by_category = [
        {"category": "Infrastructure", "count": 42},
        {"category": "Network", "count": 35},
        {"category": "Software", "count": 31},
        {"category": "Hardware", "count": 25},
        {"category": "Onboarding", "count": 18},
        {"category": "Facilities", "count": 14},
    ]

    # Employee performance
    emp_perf = [
        {"employee_id": "emp-james", "employee_name": "James D.", "avatar": None, "resolved": 48, "sla_percent": 92, "avg_time_hours": 2.4},
        {"employee_id": "emp-kira", "employee_name": "Kira P.", "avatar": None, "resolved": 62, "sla_percent": 88, "avg_time_hours": 3.1},
        {"employee_id": "emp-sara", "employee_name": "Sara P.", "avatar": None, "resolved": 24, "sla_percent": 79, "avg_time_hours": 4.8},
        {"employee_id": "emp-ryan", "employee_name": "Ryan T.", "avatar": None, "resolved": 31, "sla_percent": 84, "avg_time_hours": 2.9},
        {"employee_id": "emp-anna", "employee_name": "Anna N.", "avatar": None, "resolved": 38, "sla_percent": 91, "avg_time_hours": 2.8},
    ]

    # SLA compliance by priority
    sla_compliance = [
        {"priority": "Critical", "target_hours": 4, "actual_hours": 6.2},
        {"priority": "High", "target_hours": 8, "actual_hours": 7.1},
        {"priority": "Medium", "target_hours": 24, "actual_hours": 18.4},
        {"priority": "Low", "target_hours": 72, "actual_hours": 48.0},
    ]

    # Weekly avg resolution
    weekly_avg = [
        {"week": "W1", "hours": 4.1},
        {"week": "W2", "hours": 3.8},
        {"week": "W3", "hours": 3.5},
        {"week": "W4", "hours": 3.2},
    ]

    return {
        "period": period,
        "total_tickets": total,
        "resolved": resolved,
        "sla_met_percentage": sla_met,
        "avg_resolve_time_hours": avg_time,
        "reopened": reopened,
        "csat_score": csat,
        "volume_by_day": volume_by_day,
        "by_category": by_category,
        "employee_performance": emp_perf,
        "sla_compliance": sla_compliance,
        "weekly_avg_resolution": weekly_avg,
        "overall_sla_compliance": 87.4,
        "csat_display": "4.6 / 5.0",
    }


# Worklist
def get_my_tasks(assignee_id: str = "user-1", search: Optional[str] = None) -> list[dict]:
    tasks = [t for t in _store["worklist_tasks"].values() if t.assignee_id == assignee_id]

    if search:
        search_lower = search.lower()
        tasks = [t for t in tasks if search_lower in t.client_name.lower() or search_lower in t.project_name.lower() or search_lower in t.step_name.lower()]

    # Group by client
    clients: dict = {}
    for task in tasks:
        if task.client_id not in clients:
            clients[task.client_id] = {
                "id": task.client_id,
                "name": task.client_name,
                "projects": {},
            }
        if task.project_id not in clients[task.client_id]["projects"]:
            clients[task.client_id]["projects"][task.project_id] = {
                "id": task.project_id,
                "name": task.project_name,
                "tasks": [],
            }
        clients[task.client_id]["projects"][task.project_id]["tasks"].append({
            "id": task.id,
            "step_name": task.step_name,
            "task_name": task.task_name,
            "status": task.status.value,
        })

    # Convert to list format
    result = []
    for client in clients.values():
        projects = list(client["projects"].values())
        task_count = sum(len(p["tasks"]) for p in projects)
        result.append({
            "id": client["id"],
            "name": client["name"],
            "project_count": len(projects),
            "task_count": task_count,
            "projects": projects,
        })

    return result


def complete_task(task_id: str) -> Optional[WorklistTask]:
    task = _store["worklist_tasks"].get(task_id)
    if not task:
        return None
    task_dict = task.model_dump()
    task_dict["status"] = TaskStatus.COMPLETED
    updated_task = WorklistTask(**task_dict)
    _store["worklist_tasks"][task_id] = updated_task
    return updated_task


# Run seed on module import
_seed()
