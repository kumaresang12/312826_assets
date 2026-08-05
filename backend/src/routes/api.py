"""API routes for AIRE Worklist."""

from datetime import datetime
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    ProjectCreate, ProjectUpdate, ProjectResponse, ProjectsSummary, ProjectStatus,
    UserCreate, UserUpdate, UserResponse, UsersSummary, UserRole, UserStatus,
    ClientResponse,
    StepResponse,
    TaskCreate, TaskUpdate, TaskResponse, TaskStatus,
    EmployeeCreate, EmployeeUpdate, EmployeeResponse, EmployeesSummary, EmployeeAvailability,
    TicketCreate, TicketUpdate, TicketResponse, TicketPriority, TicketStatus,
    DashboardMetrics, TicketsByStatus, TicketsByPriority, TopCategory, SLAHealth, 
    BreachedTicket, EmployeeWorkload,
    WorklistResponse, WorklistClient, WorklistProject, WorklistStep, WorklistTask,
)
from src.services.core import (
    get_projects, get_project, create_project, update_project, delete_project,
    get_users, get_user, create_user, update_user, delete_user,
    get_clients, get_client,
    get_steps,
    get_tasks, get_task, create_task, update_task, delete_task,
    get_employees, get_employee, create_employee, update_employee, delete_employee,
    get_tickets, get_ticket, create_ticket, update_ticket, assign_ticket,
    _store,
)

router = APIRouter()


# =============================================================================
# Health Check
# =============================================================================

@router.get("/api/health")
async def health_check():
    return {"status": "healthy", "service": "AIRE Worklist API"}


# =============================================================================
# Projects API
# =============================================================================

@router.get("/api/projects", response_model=list[ProjectResponse])
async def list_projects(search: Optional[str] = Query(None)):
    projects = get_projects(search=search)
    return [
        ProjectResponse(
            id=p.id,
            name=p.name,
            description=p.description,
            status=p.status,
            due_date=p.due_date,
            members=p.members,
            total_tasks=p.total_tasks,
            completed_tasks=p.completed_tasks,
            progress=p.progress,
            created_at=p.created_at,
            updated_at=p.updated_at,
        )
        for p in projects
    ]


@router.get("/api/projects/summary", response_model=ProjectsSummary)
async def get_projects_summary():
    projects = get_projects()
    return ProjectsSummary(
        total=len(projects),
        on_track=sum(1 for p in projects if p.status == ProjectStatus.ON_TRACK),
        at_risk=sum(1 for p in projects if p.status == ProjectStatus.AT_RISK),
        planning=sum(1 for p in projects if p.status == ProjectStatus.PLANNING),
        overdue=sum(1 for p in projects if p.status == ProjectStatus.OVERDUE),
        total_tasks=sum(p.total_tasks for p in projects),
    )


@router.get("/api/projects/{project_id}", response_model=ProjectResponse)
async def get_project_by_id(project_id: str):
    project = get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return ProjectResponse(
        id=project.id,
        name=project.name,
        description=project.description,
        status=project.status,
        due_date=project.due_date,
        members=project.members,
        total_tasks=project.total_tasks,
        completed_tasks=project.completed_tasks,
        progress=project.progress,
        created_at=project.created_at,
        updated_at=project.updated_at,
    )


@router.post("/api/projects", response_model=ProjectResponse, status_code=201)
async def create_new_project(data: ProjectCreate):
    project = create_project(data)
    return ProjectResponse(
        id=project.id,
        name=project.name,
        description=project.description,
        status=project.status,
        due_date=project.due_date,
        members=project.members,
        total_tasks=project.total_tasks,
        completed_tasks=project.completed_tasks,
        progress=project.progress,
        created_at=project.created_at,
        updated_at=project.updated_at,
    )


@router.patch("/api/projects/{project_id}", response_model=ProjectResponse)
async def update_existing_project(project_id: str, data: ProjectUpdate):
    project = update_project(project_id, data)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return ProjectResponse(
        id=project.id,
        name=project.name,
        description=project.description,
        status=project.status,
        due_date=project.due_date,
        members=project.members,
        total_tasks=project.total_tasks,
        completed_tasks=project.completed_tasks,
        progress=project.progress,
        created_at=project.created_at,
        updated_at=project.updated_at,
    )


@router.delete("/api/projects/{project_id}")
async def delete_existing_project(project_id: str):
    if not delete_project(project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    return {"status": "deleted"}


# =============================================================================
# Users API
# =============================================================================

@router.get("/api/users", response_model=list[UserResponse])
async def list_users(search: Optional[str] = Query(None)):
    users = get_users(search=search)
    return [
        UserResponse(
            id=u.id,
            name=u.name,
            email=u.email,
            role=u.role,
            status=u.status,
            initials=u.initials,
            avatar_color=u.avatar_color,
            assigned_projects=u.assigned_projects,
            task_count=u.task_count,
            joined_at=u.joined_at,
        )
        for u in users
    ]


@router.get("/api/users/summary", response_model=UsersSummary)
async def get_users_summary():
    users = get_users()
    return UsersSummary(
        total=len(users),
        admins=sum(1 for u in users if u.role == UserRole.ADMIN),
        members=sum(1 for u in users if u.role == UserRole.MEMBER),
        pending=sum(1 for u in users if u.status == UserStatus.PENDING),
        total_tasks=sum(u.task_count for u in users),
    )


@router.get("/api/users/{user_id}", response_model=UserResponse)
async def get_user_by_id(user_id: str):
    user = get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return UserResponse(
        id=user.id,
        name=user.name,
        email=user.email,
        role=user.role,
        status=user.status,
        initials=user.initials,
        avatar_color=user.avatar_color,
        assigned_projects=user.assigned_projects,
        task_count=user.task_count,
        joined_at=user.joined_at,
    )


@router.post("/api/users", response_model=UserResponse, status_code=201)
async def create_new_user(data: UserCreate):
    user = create_user(data)
    return UserResponse(
        id=user.id,
        name=user.name,
        email=user.email,
        role=user.role,
        status=user.status,
        initials=user.initials,
        avatar_color=user.avatar_color,
        assigned_projects=user.assigned_projects,
        task_count=user.task_count,
        joined_at=user.joined_at,
    )


@router.patch("/api/users/{user_id}", response_model=UserResponse)
async def update_existing_user(user_id: str, data: UserUpdate):
    user = update_user(user_id, data)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return UserResponse(
        id=user.id,
        name=user.name,
        email=user.email,
        role=user.role,
        status=user.status,
        initials=user.initials,
        avatar_color=user.avatar_color,
        assigned_projects=user.assigned_projects,
        task_count=user.task_count,
        joined_at=user.joined_at,
    )


@router.delete("/api/users/{user_id}")
async def delete_existing_user(user_id: str):
    if not delete_user(user_id):
        raise HTTPException(status_code=404, detail="User not found")
    return {"status": "deleted"}


# =============================================================================
# Clients API
# =============================================================================

@router.get("/api/clients", response_model=list[ClientResponse])
async def list_clients():
    clients = get_clients()
    return [
        ClientResponse(
            id=c.id,
            name=c.name,
            project_count=c.project_count,
            task_count=c.task_count,
        )
        for c in clients
    ]


@router.get("/api/clients/{client_id}", response_model=ClientResponse)
async def get_client_by_id(client_id: str):
    client = get_client(client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return ClientResponse(
        id=client.id,
        name=client.name,
        project_count=client.project_count,
        task_count=client.task_count,
    )


# =============================================================================
# Steps API
# =============================================================================

@router.get("/api/steps", response_model=list[StepResponse])
async def list_steps(project_id: Optional[str] = Query(None)):
    steps = get_steps(project_id=project_id)
    return [
        StepResponse(
            id=s.id,
            name=s.name,
            project_id=s.project_id,
            task_count=s.task_count,
        )
        for s in steps
    ]


# =============================================================================
# Tasks API
# =============================================================================

@router.get("/api/tasks", response_model=list[TaskResponse])
async def list_tasks(
    project_id: Optional[str] = Query(None),
    assignee_id: Optional[str] = Query(None),
    status: Optional[TaskStatus] = Query(None),
    search: Optional[str] = Query(None),
):
    tasks = get_tasks(
        project_id=project_id,
        assignee_id=assignee_id,
        status=status,
        search=search,
    )
    return [
        TaskResponse(
            id=t.id,
            title=t.title,
            description=t.description,
            status=t.status,
            project_id=t.project_id,
            step_id=t.step_id,
            client_id=t.client_id,
            assignee_id=t.assignee_id,
            due_date=t.due_date,
            created_at=t.created_at,
            updated_at=t.updated_at,
        )
        for t in tasks
    ]


@router.get("/api/tasks/{task_id}", response_model=TaskResponse)
async def get_task_by_id(task_id: str):
    task = get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return TaskResponse(
        id=task.id,
        title=task.title,
        description=task.description,
        status=task.status,
        project_id=task.project_id,
        step_id=task.step_id,
        client_id=task.client_id,
        assignee_id=task.assignee_id,
        due_date=task.due_date,
        created_at=task.created_at,
        updated_at=task.updated_at,
    )


@router.post("/api/tasks", response_model=TaskResponse, status_code=201)
async def create_new_task(data: TaskCreate):
    task = create_task(data)
    return TaskResponse(
        id=task.id,
        title=task.title,
        description=task.description,
        status=task.status,
        project_id=task.project_id,
        step_id=task.step_id,
        client_id=task.client_id,
        assignee_id=task.assignee_id,
        due_date=task.due_date,
        created_at=task.created_at,
        updated_at=task.updated_at,
    )


@router.patch("/api/tasks/{task_id}", response_model=TaskResponse)
async def update_existing_task(task_id: str, data: TaskUpdate):
    task = update_task(task_id, data)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return TaskResponse(
        id=task.id,
        title=task.title,
        description=task.description,
        status=task.status,
        project_id=task.project_id,
        step_id=task.step_id,
        client_id=task.client_id,
        assignee_id=task.assignee_id,
        due_date=task.due_date,
        created_at=task.created_at,
        updated_at=task.updated_at,
    )


@router.delete("/api/tasks/{task_id}")
async def delete_existing_task(task_id: str):
    if not delete_task(task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    return {"status": "deleted"}


# =============================================================================
# Employees API
# =============================================================================

@router.get("/api/employees", response_model=list[EmployeeResponse])
async def list_employees(search: Optional[str] = Query(None)):
    employees = get_employees(search=search)
    return [
        EmployeeResponse(
            id=e.id,
            name=e.name,
            email=e.email,
            role=e.role,
            initials=e.initials,
            avatar_color=e.avatar_color,
            skills=e.skills,
            availability=e.availability,
            leave_return_date=e.leave_return_date,
            active_tickets=e.active_tickets,
            resolved_tickets=e.resolved_tickets,
            avg_resolve_time=e.avg_resolve_time,
            joined_at=e.joined_at,
        )
        for e in employees
    ]


@router.get("/api/employees/summary", response_model=EmployeesSummary)
async def get_employees_summary():
    employees = get_employees()
    total = len(employees)
    return EmployeesSummary(
        total=total,
        available=sum(1 for e in employees if e.availability == EmployeeAvailability.AVAILABLE),
        busy=sum(1 for e in employees if e.availability == EmployeeAvailability.BUSY),
        on_leave=sum(1 for e in employees if e.availability == EmployeeAvailability.ON_LEAVE),
        avg_tickets_per_person=round(sum(e.active_tickets for e in employees) / total, 1) if total > 0 else 0,
        team_avg_resolve_time=round(sum(e.avg_resolve_time for e in employees) / total, 1) if total > 0 else 0,
    )


@router.get("/api/employees/{employee_id}", response_model=EmployeeResponse)
async def get_employee_by_id(employee_id: str):
    employee = get_employee(employee_id)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return EmployeeResponse(
        id=employee.id,
        name=employee.name,
        email=employee.email,
        role=employee.role,
        initials=employee.initials,
        avatar_color=employee.avatar_color,
        skills=employee.skills,
        availability=employee.availability,
        leave_return_date=employee.leave_return_date,
        active_tickets=employee.active_tickets,
        resolved_tickets=employee.resolved_tickets,
        avg_resolve_time=employee.avg_resolve_time,
        joined_at=employee.joined_at,
    )


@router.post("/api/employees", response_model=EmployeeResponse, status_code=201)
async def create_new_employee(data: EmployeeCreate):
    employee = create_employee(data)
    return EmployeeResponse(
        id=employee.id,
        name=employee.name,
        email=employee.email,
        role=employee.role,
        initials=employee.initials,
        avatar_color=employee.avatar_color,
        skills=employee.skills,
        availability=employee.availability,
        leave_return_date=employee.leave_return_date,
        active_tickets=employee.active_tickets,
        resolved_tickets=employee.resolved_tickets,
        avg_resolve_time=employee.avg_resolve_time,
        joined_at=employee.joined_at,
    )


@router.patch("/api/employees/{employee_id}", response_model=EmployeeResponse)
async def update_existing_employee(employee_id: str, data: EmployeeUpdate):
    employee = update_employee(employee_id, data)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return EmployeeResponse(
        id=employee.id,
        name=employee.name,
        email=employee.email,
        role=employee.role,
        initials=employee.initials,
        avatar_color=employee.avatar_color,
        skills=employee.skills,
        availability=employee.availability,
        leave_return_date=employee.leave_return_date,
        active_tickets=employee.active_tickets,
        resolved_tickets=employee.resolved_tickets,
        avg_resolve_time=employee.avg_resolve_time,
        joined_at=employee.joined_at,
    )


@router.delete("/api/employees/{employee_id}")
async def delete_existing_employee(employee_id: str):
    if not delete_employee(employee_id):
        raise HTTPException(status_code=404, detail="Employee not found")
    return {"status": "deleted"}


# =============================================================================
# Tickets API
# =============================================================================

@router.get("/api/tickets", response_model=list[TicketResponse])
async def list_tickets(
    status: Optional[TicketStatus] = Query(None),
    priority: Optional[TicketPriority] = Query(None),
    assignee_id: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
):
    tickets = get_tickets(
        status=status,
        priority=priority,
        assignee_id=assignee_id,
        search=search,
    )
    return [
        TicketResponse(
            id=t.id,
            ticket_number=t.ticket_number,
            title=t.title,
            description=t.description,
            priority=t.priority,
            status=t.status,
            category=t.category,
            reporter=t.reporter,
            affected_services=t.affected_services,
            location=t.location,
            assignee_id=t.assignee_id,
            sla_response_deadline=t.sla_response_deadline,
            sla_resolution_deadline=t.sla_resolution_deadline,
            due_date=t.due_date,
            activities=t.activities,
            created_at=t.created_at,
            updated_at=t.updated_at,
        )
        for t in tickets
    ]


@router.get("/api/tickets/{ticket_id}", response_model=TicketResponse)
async def get_ticket_by_id(ticket_id: str):
    ticket = get_ticket(ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return TicketResponse(
        id=ticket.id,
        ticket_number=ticket.ticket_number,
        title=ticket.title,
        description=ticket.description,
        priority=ticket.priority,
        status=ticket.status,
        category=ticket.category,
        reporter=ticket.reporter,
        affected_services=ticket.affected_services,
        location=ticket.location,
        assignee_id=ticket.assignee_id,
        sla_response_deadline=ticket.sla_response_deadline,
        sla_resolution_deadline=ticket.sla_resolution_deadline,
        due_date=ticket.due_date,
        activities=ticket.activities,
        created_at=ticket.created_at,
        updated_at=ticket.updated_at,
    )


@router.post("/api/tickets", response_model=TicketResponse, status_code=201)
async def create_new_ticket(data: TicketCreate):
    ticket = create_ticket(data)
    return TicketResponse(
        id=ticket.id,
        ticket_number=ticket.ticket_number,
        title=ticket.title,
        description=ticket.description,
        priority=ticket.priority,
        status=ticket.status,
        category=ticket.category,
        reporter=ticket.reporter,
        affected_services=ticket.affected_services,
        location=ticket.location,
        assignee_id=ticket.assignee_id,
        sla_response_deadline=ticket.sla_response_deadline,
        sla_resolution_deadline=ticket.sla_resolution_deadline,
        due_date=ticket.due_date,
        activities=ticket.activities,
        created_at=ticket.created_at,
        updated_at=ticket.updated_at,
    )


@router.patch("/api/tickets/{ticket_id}", response_model=TicketResponse)
async def update_existing_ticket(ticket_id: str, data: TicketUpdate):
    ticket = update_ticket(ticket_id, data)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return TicketResponse(
        id=ticket.id,
        ticket_number=ticket.ticket_number,
        title=ticket.title,
        description=ticket.description,
        priority=ticket.priority,
        status=ticket.status,
        category=ticket.category,
        reporter=ticket.reporter,
        affected_services=ticket.affected_services,
        location=ticket.location,
        assignee_id=ticket.assignee_id,
        sla_response_deadline=ticket.sla_response_deadline,
        sla_resolution_deadline=ticket.sla_resolution_deadline,
        due_date=ticket.due_date,
        activities=ticket.activities,
        created_at=ticket.created_at,
        updated_at=ticket.updated_at,
    )


@router.post("/api/tickets/{ticket_id}/assign")
async def assign_ticket_to_employee(ticket_id: str, employee_id: str = Query(...)):
    ticket = assign_ticket(ticket_id, employee_id)
    if not ticket:
        raise HTTPException(status_code=400, detail="Cannot assign ticket. Employee may be unavailable or not found.")
    return {"status": "assigned", "ticket_id": ticket_id, "employee_id": employee_id}


# =============================================================================
# Dashboard API
# =============================================================================

@router.get("/api/dashboard/metrics", response_model=DashboardMetrics)
async def get_dashboard_metrics():
    tickets = get_tickets()
    now = datetime.utcnow()
    
    # Count resolved today
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    resolved_today = sum(
        1 for t in tickets 
        if t.status == TicketStatus.RESOLVED and t.updated_at >= today_start
    )
    
    # Count SLA breached
    sla_breached = sum(
        1 for t in tickets 
        if t.status != TicketStatus.RESOLVED 
        and t.sla_resolution_deadline 
        and t.sla_resolution_deadline < now
    )
    
    # Calculate average resolve time
    employees = get_employees()
    avg_resolve = sum(e.avg_resolve_time for e in employees) / len(employees) if employees else 0
    
    return DashboardMetrics(
        total_tickets=len(tickets),
        open_tickets=sum(1 for t in tickets if t.status == TicketStatus.OPEN),
        in_progress_tickets=sum(1 for t in tickets if t.status == TicketStatus.IN_PROGRESS),
        resolved_today=resolved_today,
        sla_breached=sla_breached,
        avg_resolve_time=round(avg_resolve, 1),
        last_updated=now,
    )


@router.get("/api/dashboard/tickets-by-status", response_model=TicketsByStatus)
async def get_tickets_by_status():
    tickets = get_tickets()
    return TicketsByStatus(
        open=sum(1 for t in tickets if t.status == TicketStatus.OPEN),
        in_progress=sum(1 for t in tickets if t.status == TicketStatus.IN_PROGRESS),
        resolved=sum(1 for t in tickets if t.status == TicketStatus.RESOLVED),
    )


@router.get("/api/dashboard/tickets-by-priority", response_model=TicketsByPriority)
async def get_tickets_by_priority():
    tickets = get_tickets()
    return TicketsByPriority(
        critical=sum(1 for t in tickets if t.priority == TicketPriority.CRITICAL),
        high=sum(1 for t in tickets if t.priority == TicketPriority.HIGH),
        medium=sum(1 for t in tickets if t.priority == TicketPriority.MEDIUM),
        low=sum(1 for t in tickets if t.priority == TicketPriority.LOW),
    )


@router.get("/api/dashboard/top-categories", response_model=list[TopCategory])
async def get_top_categories():
    tickets = get_tickets()
    category_counts: dict[str, int] = {}
    for t in tickets:
        category_counts[t.category] = category_counts.get(t.category, 0) + 1
    
    category_icons = {
        "Infrastructure": "server",
        "Network": "wifi",
        "Software": "code",
        "Hardware": "monitor",
        "Security": "shield",
        "General": "help-circle",
    }
    
    sorted_categories = sorted(category_counts.items(), key=lambda x: x[1], reverse=True)[:4]
    return [
        TopCategory(name=cat, count=count, icon=category_icons.get(cat, "folder"))
        for cat, count in sorted_categories
    ]


@router.get("/api/dashboard/employee-workload", response_model=list[EmployeeWorkload])
async def get_employee_workload():
    employees = get_employees()
    tickets = get_tickets()
    
    workloads = []
    for emp in employees:
        emp_tickets = [t for t in tickets if t.assignee_id == emp.id]
        workloads.append(EmployeeWorkload(
            id=emp.id,
            name=emp.name,
            open=sum(1 for t in emp_tickets if t.status == TicketStatus.OPEN),
            in_progress=sum(1 for t in emp_tickets if t.status == TicketStatus.IN_PROGRESS),
            resolved=sum(1 for t in emp_tickets if t.status == TicketStatus.RESOLVED),
            status=emp.availability,
        ))
    
    return workloads


@router.get("/api/dashboard/sla-health", response_model=SLAHealth)
async def get_sla_health():
    tickets = [t for t in get_tickets() if t.status != TicketStatus.RESOLVED]
    if not tickets:
        return SLAHealth(within_sla_percent=100, at_risk_percent=0, breached_percent=0)
    
    now = datetime.utcnow()
    breached = 0
    at_risk = 0
    
    for t in tickets:
        if t.sla_resolution_deadline:
            if t.sla_resolution_deadline < now:
                breached += 1
            elif (t.sla_resolution_deadline - now).total_seconds() < 3600:  # Less than 1 hour
                at_risk += 1
    
    total = len(tickets)
    within_sla = total - breached - at_risk
    
    return SLAHealth(
        within_sla_percent=round(within_sla / total * 100) if total > 0 else 100,
        at_risk_percent=round(at_risk / total * 100) if total > 0 else 0,
        breached_percent=round(breached / total * 100) if total > 0 else 0,
    )


@router.get("/api/dashboard/breached-tickets", response_model=list[BreachedTicket])
async def get_breached_tickets():
    tickets = get_tickets()
    now = datetime.utcnow()
    employees = {e.id: e for e in get_employees()}
    
    breached = []
    for t in tickets:
        if t.status != TicketStatus.RESOLVED and t.sla_resolution_deadline and t.sla_resolution_deadline < now:
            overdue_seconds = (now - t.sla_resolution_deadline).total_seconds()
            hours = int(overdue_seconds // 3600)
            minutes = int((overdue_seconds % 3600) // 60)
            
            assignee_name = employees[t.assignee_id].name if t.assignee_id and t.assignee_id in employees else None
            
            breached.append(BreachedTicket(
                id=t.id,
                ticket_number=t.ticket_number,
                title=t.title,
                assignee_name=assignee_name,
                overdue_duration=f"{hours}h {minutes}m" if hours > 0 else f"{minutes}m",
            ))
    
    return breached


# =============================================================================
# Worklist API
# =============================================================================

@router.get("/api/worklist", response_model=WorklistResponse)
async def get_worklist(
    assignee_id: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
):
    tasks = get_tasks(assignee_id=assignee_id)
    
    if search:
        search_lower = search.lower()
        # Filter tasks based on search in client, project, or step names
        filtered_tasks = []
        for t in tasks:
            client = get_client(t.client_id)
            project = get_project(t.project_id)
            step = _store["steps"].get(t.step_id)
            
            client_name = client.name if client else ""
            project_name = project.name if project else ""
            step_name = step.name if step else ""
            
            if (search_lower in client_name.lower() or 
                search_lower in project_name.lower() or 
                search_lower in step_name.lower() or
                search_lower in t.title.lower()):
                filtered_tasks.append(t)
        tasks = filtered_tasks
    
    # Group by client -> project -> step -> tasks
    client_map: dict = {}
    
    for t in tasks:
        client = get_client(t.client_id)
        project = get_project(t.project_id)
        step = _store["steps"].get(t.step_id)
        
        if not client or not project or not step:
            continue
        
        if client.id not in client_map:
            client_map[client.id] = {
                "client": client,
                "projects": {},
            }
        
        if project.id not in client_map[client.id]["projects"]:
            client_map[client.id]["projects"][project.id] = {
                "project": project,
                "steps": {},
            }
        
        if step.id not in client_map[client.id]["projects"][project.id]["steps"]:
            client_map[client.id]["projects"][project.id]["steps"][step.id] = {
                "step": step,
                "tasks": [],
            }
        
        client_map[client.id]["projects"][project.id]["steps"][step.id]["tasks"].append(t)
    
    # Build response
    worklist_clients = []
    total_tasks = 0
    
    for client_data in client_map.values():
        client = client_data["client"]
        worklist_projects = []
        client_task_count = 0
        
        for project_data in client_data["projects"].values():
            project = project_data["project"]
            worklist_steps = []
            project_task_count = 0
            
            for step_data in project_data["steps"].values():
                step = step_data["step"]
                step_tasks = [
                    WorklistTask(id=t.id, title=t.title, status=t.status)
                    for t in step_data["tasks"]
                ]
                project_task_count += len(step_tasks)
                
                worklist_steps.append(WorklistStep(
                    id=step.id,
                    name=step.name,
                    tasks=step_tasks,
                ))
            
            client_task_count += project_task_count
            worklist_projects.append(WorklistProject(
                id=project.id,
                name=project.name,
                step_count=len(worklist_steps),
                task_count=project_task_count,
                steps=worklist_steps,
            ))
        
        total_tasks += client_task_count
        worklist_clients.append(WorklistClient(
            id=client.id,
            name=client.name,
            project_count=len(worklist_projects),
            task_count=client_task_count,
            projects=worklist_projects,
        ))
    
    return WorklistResponse(
        clients=worklist_clients,
        total_tasks=total_tasks,
        total_clients=len(worklist_clients),
    )
