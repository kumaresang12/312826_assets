"""In-memory data store and CRUD operations for AIRE Worklist."""

import uuid
from datetime import datetime, timedelta
from typing import Optional

from src.schemas import (
    Project, ProjectCreate, ProjectUpdate, ProjectMember, ProjectStatus,
    User, UserCreate, UserUpdate, UserRole, UserStatus, AssignedProject,
    Client, ClientCreate,
    Step, StepCreate,
    Task, TaskCreate, TaskUpdate, TaskStatus,
    Employee, EmployeeCreate, EmployeeUpdate, EmployeeAvailability,
    Ticket, TicketCreate, TicketUpdate, TicketPriority, TicketStatus, TicketActivity,
)


# =============================================================================
# In-Memory Store
# =============================================================================

_store: dict = {
    "projects": {},
    "users": {},
    "clients": {},
    "steps": {},
    "tasks": {},
    "employees": {},
    "tickets": {},
}


def _generate_id() -> str:
    return str(uuid.uuid4())


def _get_initials(name: str) -> str:
    parts = name.split()
    if len(parts) >= 2:
        return (parts[0][0] + parts[-1][0]).upper()
    return name[:2].upper() if name else "??"


def _now() -> datetime:
    return datetime.utcnow()


# =============================================================================
# Project CRUD
# =============================================================================

def get_projects(search: Optional[str] = None) -> list[Project]:
    projects = list(_store["projects"].values())
    if search:
        search_lower = search.lower()
        projects = [p for p in projects if search_lower in p.name.lower()]
    return sorted(projects, key=lambda p: p.created_at, reverse=True)


def get_project(project_id: str) -> Optional[Project]:
    return _store["projects"].get(project_id)


def create_project(data: ProjectCreate) -> Project:
    project_id = _generate_id()
    now = _now()
    
    # Get members from user store
    members = []
    for uid in data.member_ids:
        user = _store["users"].get(uid)
        if user:
            members.append(ProjectMember(
                id=user.id,
                name=user.name,
                initials=user.initials,
                color=user.avatar_color
            ))
    
    project = Project(
        id=project_id,
        name=data.name,
        description=data.description,
        status=data.status,
        due_date=data.due_date,
        members=members,
        total_tasks=0,
        completed_tasks=0,
        created_at=now,
        updated_at=now,
    )
    _store["projects"][project_id] = project
    
    # Update user assignments
    for uid in data.member_ids:
        if uid in _store["users"]:
            user = _store["users"][uid]
            user.assigned_projects.append(AssignedProject(id=project_id, name=data.name))
    
    return project


def update_project(project_id: str, data: ProjectUpdate) -> Optional[Project]:
    project = _store["projects"].get(project_id)
    if not project:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "member_ids" in update_data:
        member_ids = update_data.pop("member_ids")
        members = []
        for uid in member_ids:
            user = _store["users"].get(uid)
            if user:
                members.append(ProjectMember(
                    id=user.id,
                    name=user.name,
                    initials=user.initials,
                    color=user.avatar_color
                ))
        project.members = members
    
    for key, value in update_data.items():
        setattr(project, key, value)
    
    project.updated_at = _now()
    return project


def delete_project(project_id: str) -> bool:
    if project_id not in _store["projects"]:
        return False
    
    # Remove tasks associated with project
    tasks_to_delete = [t.id for t in _store["tasks"].values() if t.project_id == project_id]
    for tid in tasks_to_delete:
        del _store["tasks"][tid]
    
    # Remove steps associated with project
    steps_to_delete = [s.id for s in _store["steps"].values() if s.project_id == project_id]
    for sid in steps_to_delete:
        del _store["steps"][sid]
    
    # Update user assignments
    for user in _store["users"].values():
        user.assigned_projects = [p for p in user.assigned_projects if p.id != project_id]
    
    del _store["projects"][project_id]
    return True


# =============================================================================
# User CRUD
# =============================================================================

def get_users(search: Optional[str] = None) -> list[User]:
    users = list(_store["users"].values())
    if search:
        search_lower = search.lower()
        users = [u for u in users if search_lower in u.name.lower() or search_lower in u.email.lower()]
    return sorted(users, key=lambda u: u.joined_at, reverse=True)


def get_user(user_id: str) -> Optional[User]:
    return _store["users"].get(user_id)


def create_user(data: UserCreate) -> User:
    user_id = _generate_id()
    user = User(
        id=user_id,
        name=data.name,
        email=data.email,
        role=data.role,
        avatar_color=data.avatar_color,
        status=UserStatus.ACTIVE,
        initials=_get_initials(data.name),
        assigned_projects=[],
        task_count=0,
        joined_at=_now(),
    )
    _store["users"][user_id] = user
    return user


def update_user(user_id: str, data: UserUpdate) -> Optional[User]:
    user = _store["users"].get(user_id)
    if not user:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(user, key, value)
    
    if "name" in update_data:
        user.initials = _get_initials(user.name)
    
    return user


def delete_user(user_id: str) -> bool:
    if user_id not in _store["users"]:
        return False
    
    # Remove user from project members
    for project in _store["projects"].values():
        project.members = [m for m in project.members if m.id != user_id]
    
    del _store["users"][user_id]
    return True


# =============================================================================
# Client CRUD
# =============================================================================

def get_clients() -> list[Client]:
    return list(_store["clients"].values())


def get_client(client_id: str) -> Optional[Client]:
    return _store["clients"].get(client_id)


def create_client(data: ClientCreate) -> Client:
    client_id = _generate_id()
    client = Client(
        id=client_id,
        name=data.name,
        project_count=0,
        task_count=0,
    )
    _store["clients"][client_id] = client
    return client


# =============================================================================
# Step CRUD
# =============================================================================

def get_steps(project_id: Optional[str] = None) -> list[Step]:
    steps = list(_store["steps"].values())
    if project_id:
        steps = [s for s in steps if s.project_id == project_id]
    return steps


def get_step(step_id: str) -> Optional[Step]:
    return _store["steps"].get(step_id)


def create_step(data: StepCreate) -> Step:
    step_id = _generate_id()
    step = Step(
        id=step_id,
        name=data.name,
        project_id=data.project_id,
        task_count=0,
    )
    _store["steps"][step_id] = step
    return step


# =============================================================================
# Task CRUD
# =============================================================================

def get_tasks(
    project_id: Optional[str] = None,
    assignee_id: Optional[str] = None,
    status: Optional[TaskStatus] = None,
    search: Optional[str] = None,
) -> list[Task]:
    tasks = list(_store["tasks"].values())
    
    if project_id:
        tasks = [t for t in tasks if t.project_id == project_id]
    if assignee_id:
        tasks = [t for t in tasks if t.assignee_id == assignee_id]
    if status:
        tasks = [t for t in tasks if t.status == status]
    if search:
        search_lower = search.lower()
        tasks = [t for t in tasks if search_lower in t.title.lower()]
    
    return sorted(tasks, key=lambda t: t.created_at, reverse=True)


def get_task(task_id: str) -> Optional[Task]:
    return _store["tasks"].get(task_id)


def create_task(data: TaskCreate) -> Task:
    task_id = _generate_id()
    now = _now()
    task = Task(
        id=task_id,
        title=data.title,
        description=data.description,
        status=data.status,
        project_id=data.project_id,
        step_id=data.step_id,
        client_id=data.client_id,
        assignee_id=data.assignee_id,
        due_date=data.due_date,
        created_at=now,
        updated_at=now,
    )
    _store["tasks"][task_id] = task
    
    # Update project task counts
    if task.project_id in _store["projects"]:
        project = _store["projects"][task.project_id]
        project.total_tasks += 1
        if task.status == TaskStatus.COMPLETED:
            project.completed_tasks += 1
    
    # Update step task count
    if task.step_id in _store["steps"]:
        _store["steps"][task.step_id].task_count += 1
    
    # Update client task count
    if task.client_id in _store["clients"]:
        _store["clients"][task.client_id].task_count += 1
    
    # Update user task count
    if task.assignee_id and task.assignee_id in _store["users"]:
        _store["users"][task.assignee_id].task_count += 1
    
    return task


def update_task(task_id: str, data: TaskUpdate) -> Optional[Task]:
    task = _store["tasks"].get(task_id)
    if not task:
        return None
    
    old_status = task.status
    old_assignee = task.assignee_id
    
    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(task, key, value)
    
    task.updated_at = _now()
    
    # Update project completed count if status changed
    if task.project_id in _store["projects"]:
        project = _store["projects"][task.project_id]
        if old_status != TaskStatus.COMPLETED and task.status == TaskStatus.COMPLETED:
            project.completed_tasks += 1
        elif old_status == TaskStatus.COMPLETED and task.status != TaskStatus.COMPLETED:
            project.completed_tasks -= 1
    
    # Update user task counts if assignee changed
    if old_assignee != task.assignee_id:
        if old_assignee and old_assignee in _store["users"]:
            _store["users"][old_assignee].task_count -= 1
        if task.assignee_id and task.assignee_id in _store["users"]:
            _store["users"][task.assignee_id].task_count += 1
    
    return task


def delete_task(task_id: str) -> bool:
    task = _store["tasks"].get(task_id)
    if not task:
        return False
    
    # Update project task counts
    if task.project_id in _store["projects"]:
        project = _store["projects"][task.project_id]
        project.total_tasks -= 1
        if task.status == TaskStatus.COMPLETED:
            project.completed_tasks -= 1
    
    del _store["tasks"][task_id]
    return True


# =============================================================================
# Employee CRUD
# =============================================================================

def get_employees(search: Optional[str] = None) -> list[Employee]:
    employees = list(_store["employees"].values())
    if search:
        search_lower = search.lower()
        employees = [e for e in employees 
                     if search_lower in e.name.lower() 
                     or search_lower in e.email.lower()
                     or any(search_lower in s.lower() for s in e.skills)]
    return sorted(employees, key=lambda e: e.name)


def get_employee(employee_id: str) -> Optional[Employee]:
    return _store["employees"].get(employee_id)


def create_employee(data: EmployeeCreate) -> Employee:
    employee_id = _generate_id()
    colors = ["#10B981", "#6366F1", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899"]
    employee = Employee(
        id=employee_id,
        name=data.name,
        email=data.email,
        role=data.role,
        skills=data.skills,
        availability=data.availability,
        leave_return_date=data.leave_return_date,
        initials=_get_initials(data.name),
        avatar_color=colors[len(_store["employees"]) % len(colors)],
        active_tickets=0,
        resolved_tickets=0,
        avg_resolve_time=0.0,
        joined_at=_now(),
    )
    _store["employees"][employee_id] = employee
    return employee


def update_employee(employee_id: str, data: EmployeeUpdate) -> Optional[Employee]:
    employee = _store["employees"].get(employee_id)
    if not employee:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(employee, key, value)
    
    if "name" in update_data:
        employee.initials = _get_initials(employee.name)
    
    return employee


def delete_employee(employee_id: str) -> bool:
    if employee_id not in _store["employees"]:
        return False
    del _store["employees"][employee_id]
    return True


# =============================================================================
# Ticket CRUD
# =============================================================================

_ticket_counter = 1000


def get_tickets(
    status: Optional[TicketStatus] = None,
    priority: Optional[TicketPriority] = None,
    assignee_id: Optional[str] = None,
    search: Optional[str] = None,
) -> list[Ticket]:
    tickets = list(_store["tickets"].values())
    
    if status:
        tickets = [t for t in tickets if t.status == status]
    if priority:
        tickets = [t for t in tickets if t.priority == priority]
    if assignee_id:
        tickets = [t for t in tickets if t.assignee_id == assignee_id]
    if search:
        search_lower = search.lower()
        tickets = [t for t in tickets if search_lower in t.title.lower() or search_lower in t.ticket_number.lower()]
    
    return sorted(tickets, key=lambda t: t.created_at, reverse=True)


def get_ticket(ticket_id: str) -> Optional[Ticket]:
    return _store["tickets"].get(ticket_id)


def create_ticket(data: TicketCreate) -> Ticket:
    global _ticket_counter
    _ticket_counter += 1
    
    ticket_id = _generate_id()
    now = _now()
    
    # Set SLA deadlines based on priority
    sla_response_hours = {"Critical": 1, "High": 4, "Medium": 8, "Low": 24}
    sla_resolution_hours = {"Critical": 4, "High": 8, "Medium": 24, "Low": 72}
    
    priority_str = data.priority.value
    
    ticket = Ticket(
        id=ticket_id,
        ticket_number=f"INC-{_ticket_counter}",
        title=data.title,
        description=data.description,
        priority=data.priority,
        status=data.status,
        category=data.category,
        reporter=data.reporter,
        affected_services=data.affected_services,
        location=data.location,
        assignee_id=None,
        sla_response_deadline=now + timedelta(hours=sla_response_hours[priority_str]),
        sla_resolution_deadline=now + timedelta(hours=sla_resolution_hours[priority_str]),
        due_date=None,
        activities=[
            TicketActivity(
                id=_generate_id(),
                action="Ticket created",
                actor=data.reporter,
                timestamp=now,
            )
        ],
        created_at=now,
        updated_at=now,
    )
    _store["tickets"][ticket_id] = ticket
    return ticket


def update_ticket(ticket_id: str, data: TicketUpdate) -> Optional[Ticket]:
    ticket = _store["tickets"].get(ticket_id)
    if not ticket:
        return None
    
    old_assignee = ticket.assignee_id
    old_status = ticket.status
    
    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(ticket, key, value)
    
    ticket.updated_at = _now()
    
    # Update employee ticket counts
    if "assignee_id" in update_data and update_data["assignee_id"] != old_assignee:
        if old_assignee and old_assignee in _store["employees"]:
            _store["employees"][old_assignee].active_tickets -= 1
        if ticket.assignee_id and ticket.assignee_id in _store["employees"]:
            _store["employees"][ticket.assignee_id].active_tickets += 1
            # Add activity
            ticket.activities.append(TicketActivity(
                id=_generate_id(),
                action="Assigned to employee",
                actor="System",
                timestamp=_now(),
                details=_store["employees"][ticket.assignee_id].name
            ))
    
    if "status" in update_data and update_data["status"] != old_status:
        if ticket.status == TicketStatus.RESOLVED:
            if ticket.assignee_id and ticket.assignee_id in _store["employees"]:
                emp = _store["employees"][ticket.assignee_id]
                emp.resolved_tickets += 1
                emp.active_tickets = max(0, emp.active_tickets - 1)
        ticket.activities.append(TicketActivity(
            id=_generate_id(),
            action=f"Status changed to {ticket.status.value}",
            actor="System",
            timestamp=_now(),
        ))
    
    return ticket


def assign_ticket(ticket_id: str, employee_id: str) -> Optional[Ticket]:
    ticket = _store["tickets"].get(ticket_id)
    employee = _store["employees"].get(employee_id)
    
    if not ticket or not employee:
        return None
    
    if employee.availability in [EmployeeAvailability.UNAVAILABLE, EmployeeAvailability.ON_LEAVE]:
        return None
    
    return update_ticket(ticket_id, TicketUpdate(assignee_id=employee_id))


# =============================================================================
# Seed Data
# =============================================================================

def _seed():
    """Initialize store with seed data."""
    if _store["users"]:  # Already seeded
        return
    
    now = _now()
    
    # Create users
    user_data = [
        ("Sarah Lee", "sarah.lee@accenture.com", UserRole.ADMIN, "#6366F1"),
        ("James Miller", "james.miller@accenture.com", UserRole.ADMIN, "#10B981"),
        ("Kate Park", "kate.park@accenture.com", UserRole.MEMBER, "#F59E0B"),
        ("Tom Reed", "tom.reed@accenture.com", UserRole.MEMBER, "#EF4444"),
        ("Matthew Hogger", "matthew.hogger@accenture.com", UserRole.MEMBER, "#8B5CF6"),
        ("Nina Chen", "nina.chen@accenture.com", UserRole.MEMBER, "#EC4899"),
        ("Alex Johnson", "alex.johnson@accenture.com", UserRole.MEMBER, "#14B8A6"),
        ("Emily Davis", "emily.davis@accenture.com", UserRole.MEMBER, "#F97316"),
        ("Michael Brown", "michael.brown@accenture.com", UserRole.MEMBER, "#84CC16"),
        ("Lisa Wang", "lisa.wang@accenture.com", UserRole.MEMBER, "#06B6D4"),
    ]
    
    user_ids = []
    for i, (name, email, role, color) in enumerate(user_data):
        user = User(
            id=_generate_id(),
            name=name,
            email=email,
            role=role,
            avatar_color=color,
            status=UserStatus.PENDING if i == 9 else UserStatus.ACTIVE,
            initials=_get_initials(name),
            assigned_projects=[],
            task_count=0,
            joined_at=now - timedelta(days=30*(10-i)),
        )
        _store["users"][user.id] = user
        user_ids.append(user.id)
    
    # Create clients
    client_data = ["Blue Wave", "Apex Industries", "Vertex Corp", "Horizon Tech", "Nova Solutions"]
    client_ids = []
    for name in client_data:
        client = Client(
            id=_generate_id(),
            name=name,
            project_count=0,
            task_count=0,
        )
        _store["clients"][client.id] = client
        client_ids.append(client.id)
    
    # Create projects
    project_data = [
        ("Website Redesign Q3", ProjectStatus.ON_TRACK, 7),
        ("Mobile App v2", ProjectStatus.ON_TRACK, 14),
        ("Technology Reinvention", ProjectStatus.AT_RISK, 21),
        ("Data Migration Phase 2", ProjectStatus.ON_TRACK, 30),
        ("API Integration Platform", ProjectStatus.PLANNING, 45),
        ("Customer Portal Upgrade", ProjectStatus.ON_TRACK, 10),
        ("Security Audit 2025", ProjectStatus.AT_RISK, 5),
        ("Cloud Infrastructure Setup", ProjectStatus.ON_TRACK, 60),
        ("Employee Training Platform", ProjectStatus.PLANNING, 90),
        ("Legacy System Modernization", ProjectStatus.OVERDUE, -5),
    ]
    
    project_ids = []
    for i, (name, status, days_until_due) in enumerate(project_data):
        members = []
        member_ids = user_ids[i % 5:i % 5 + 3]
        for uid in member_ids:
            user = _store["users"][uid]
            members.append(ProjectMember(
                id=user.id,
                name=user.name,
                initials=user.initials,
                color=user.avatar_color
            ))
        
        project = Project(
            id=_generate_id(),
            name=name,
            description=f"Project description for {name}",
            status=status,
            due_date=now + timedelta(days=days_until_due),
            members=members,
            total_tasks=0,
            completed_tasks=0,
            created_at=now - timedelta(days=60-i*5),
            updated_at=now - timedelta(days=i),
        )
        _store["projects"][project.id] = project
        project_ids.append(project.id)
        
        # Update user assignments
        for uid in member_ids:
            _store["users"][uid].assigned_projects.append(
                AssignedProject(id=project.id, name=name)
            )
        
        # Update client project count
        client_idx = i % len(client_ids)
        _store["clients"][client_ids[client_idx]].project_count += 1
    
    # Create steps and tasks
    step_names = ["Profile and Insights", "Strategy Development", "Implementation", "Testing", "Deployment"]
    task_titles = [
        "Initial Assessment", "Stakeholder Review", "Requirements Gathering",
        "Design Review", "Technical Approval", "Documentation Update",
        "Code Review", "Security Check", "Performance Testing",
    ]
    
    task_statuses = [TaskStatus.REVIEW, TaskStatus.APPROVAL, TaskStatus.INPUT_REQUIRED, TaskStatus.COMPLETED]
    
    for i, project_id in enumerate(project_ids):
        project = _store["projects"][project_id]
        client_id = client_ids[i % len(client_ids)]
        
        # Create 2-3 steps per project
        num_steps = 2 + (i % 2)
        for j in range(num_steps):
            step = Step(
                id=_generate_id(),
                name=step_names[j % len(step_names)],
                project_id=project_id,
                task_count=0,
            )
            _store["steps"][step.id] = step
            
            # Create 2-4 tasks per step
            num_tasks = 2 + (i + j) % 3
            for k in range(num_tasks):
                status = task_statuses[(i + j + k) % len(task_statuses)]
                assignee_id = user_ids[(i + k) % len(user_ids)]
                
                task = Task(
                    id=_generate_id(),
                    title=task_titles[(i + j + k) % len(task_titles)],
                    description=f"Task description for {task_titles[(i + j + k) % len(task_titles)]}",
                    status=status,
                    project_id=project_id,
                    step_id=step.id,
                    client_id=client_id,
                    assignee_id=assignee_id,
                    due_date=now + timedelta(days=5 + k),
                    created_at=now - timedelta(days=10-k),
                    updated_at=now - timedelta(days=k),
                )
                _store["tasks"][task.id] = task
                
                # Update counts
                step.task_count += 1
                project.total_tasks += 1
                if status == TaskStatus.COMPLETED:
                    project.completed_tasks += 1
                _store["users"][assignee_id].task_count += 1
                _store["clients"][client_id].task_count += 1
    
    # Create employees
    employee_data = [
        ("David Wilson", "david.wilson@accenture.com", "Senior Engineer", ["Infrastructure", "Linux/Unix", "Networking", "AWS"], EmployeeAvailability.AVAILABLE),
        ("Rachel Green", "rachel.green@accenture.com", "Support Analyst", ["Software", "Windows", "Office 365"], EmployeeAvailability.AVAILABLE),
        ("Mike Chen", "mike.chen@accenture.com", "Network Specialist", ["Networking", "Cisco", "Firewall", "VPN"], EmployeeAvailability.BUSY),
        ("Jessica Taylor", "jessica.taylor@accenture.com", "Systems Admin", ["Hardware", "Servers", "Storage"], EmployeeAvailability.ON_LEAVE),
        ("Chris Anderson", "chris.anderson@accenture.com", "Security Analyst", ["Security", "IAM", "Compliance"], EmployeeAvailability.AVAILABLE),
    ]
    
    employee_ids = []
    for i, (name, email, role, skills, availability) in enumerate(employee_data):
        employee = Employee(
            id=_generate_id(),
            name=name,
            email=email,
            role=role,
            skills=skills,
            availability=availability,
            leave_return_date=now + timedelta(days=5) if availability == EmployeeAvailability.ON_LEAVE else None,
            initials=_get_initials(name),
            avatar_color=["#10B981", "#6366F1", "#F59E0B", "#EF4444", "#8B5CF6"][i],
            active_tickets=3 + i,
            resolved_tickets=40 + i * 8,
            avg_resolve_time=2.5 + i * 0.3,
            joined_at=now - timedelta(days=180 + i * 30),
        )
        _store["employees"][employee.id] = employee
        employee_ids.append(employee.id)
    
    # Create tickets
    global _ticket_counter
    ticket_data = [
        ("Email server not responding", TicketPriority.CRITICAL, TicketStatus.IN_PROGRESS, "Infrastructure", "John Smith"),
        ("VPN connection drops frequently", TicketPriority.HIGH, TicketStatus.OPEN, "Network", "Sarah Johnson"),
        ("Unable to access shared drive", TicketPriority.MEDIUM, TicketStatus.IN_PROGRESS, "Software", "Mike Brown"),
        ("Laptop keyboard not working", TicketPriority.LOW, TicketStatus.OPEN, "Hardware", "Emily Davis"),
        ("Password reset required", TicketPriority.MEDIUM, TicketStatus.RESOLVED, "Software", "Tom Wilson"),
        ("Printer offline on 3rd floor", TicketPriority.LOW, TicketStatus.OPEN, "Hardware", "Lisa Chen"),
        ("Database backup failed", TicketPriority.CRITICAL, TicketStatus.IN_PROGRESS, "Infrastructure", "David Lee"),
        ("Software license expired", TicketPriority.HIGH, TicketStatus.OPEN, "Software", "Anna White"),
        ("Network slowdown reported", TicketPriority.HIGH, TicketStatus.IN_PROGRESS, "Network", "Chris Martin"),
        ("New employee laptop setup", TicketPriority.MEDIUM, TicketStatus.OPEN, "Hardware", "HR Team"),
    ]
    
    for i, (title, priority, status, category, reporter) in enumerate(ticket_data):
        _ticket_counter = 1040 + i
        assignee_id = employee_ids[i % len(employee_ids)] if status != TicketStatus.OPEN or i < 3 else None
        
        ticket = Ticket(
            id=_generate_id(),
            ticket_number=f"INC-{_ticket_counter + 1}",
            title=title,
            description=f"Detailed description for: {title}. User reports issue affecting productivity.",
            priority=priority,
            status=status,
            category=category,
            reporter=reporter,
            affected_services=["Email", "Network"] if "email" in title.lower() or "vpn" in title.lower() else ["General"],
            location="Building A, Floor 3" if i % 2 == 0 else "Building B, Floor 2",
            assignee_id=assignee_id,
            sla_response_deadline=now + timedelta(hours=1 if priority == TicketPriority.CRITICAL else 4),
            sla_resolution_deadline=now + timedelta(hours=4 if priority == TicketPriority.CRITICAL else 24),
            due_date=now + timedelta(hours=8),
            activities=[
                TicketActivity(
                    id=_generate_id(),
                    action="Ticket created",
                    actor=reporter,
                    timestamp=now - timedelta(hours=2 + i),
                ),
            ],
            created_at=now - timedelta(hours=2 + i),
            updated_at=now - timedelta(minutes=30 + i * 10),
        )
        
        if assignee_id:
            ticket.activities.append(TicketActivity(
                id=_generate_id(),
                action="Assigned to employee",
                actor="System",
                timestamp=now - timedelta(hours=1 + i),
                details=_store["employees"][assignee_id].name
            ))
        
        _store["tickets"][ticket.id] = ticket
    
    _ticket_counter = 1050


# Run seed on module import
_seed()
