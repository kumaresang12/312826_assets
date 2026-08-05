"""Core services with in-memory storage for AIRE Worklist."""

import uuid
from datetime import datetime, timedelta
from typing import Optional

from src.schemas import (
    ActivityEntry,
    ActivityEntryCreate,
    ActivityType,
    AvailabilityStatus,
    BreachedTicket,
    Category,
    CategoryCount,
    Client,
    ClientCreate,
    DashboardSummary,
    Employee,
    EmployeeCreate,
    EmployeeUpdate,
    EmployeeWorkload,
    FilterOptions,
    InternalNote,
    InternalNoteCreate,
    Priority,
    PriorityBreakdown,
    Project,
    ProjectCreate,
    Request,
    RequestCreate,
    RequestListItem,
    RequestStatus,
    RequestUpdate,
    RequestWithDetails,
    SLAHealth,
    StatusBreakdown,
    Step,
    StepCreate,
    Task,
    TaskCreate,
    TaskStatus,
    TaskUpdate,
    WorklistClient,
    WorklistProject,
    WorklistResponse,
    WorklistStep,
    WorklistTask,
)

# ============================================================================
# In-Memory Storage
# ============================================================================

_store: dict = {
    "clients": {},
    "projects": {},
    "steps": {},
    "tasks": {},
    "requests": {},
    "employees": {},
    "activity_entries": {},
    "internal_notes": {},
    "request_counter": 1000,
}


def _now() -> datetime:
    return datetime.utcnow()


def _gen_id() -> str:
    return str(uuid.uuid4())


# ============================================================================
# Client CRUD
# ============================================================================

def create_client(data: ClientCreate) -> Client:
    client_id = _gen_id()
    now = _now()
    client = Client(
        id=client_id,
        name=data.name,
        project_count=0,
        task_count=0,
        created_at=now,
        updated_at=now,
    )
    _store["clients"][client_id] = client
    return client


def get_client(client_id: str) -> Optional[Client]:
    return _store["clients"].get(client_id)


def get_all_clients() -> list[Client]:
    return list(_store["clients"].values())


# ============================================================================
# Project CRUD
# ============================================================================

def create_project(data: ProjectCreate) -> Project:
    project_id = _gen_id()
    now = _now()
    project = Project(
        id=project_id,
        name=data.name,
        client_id=data.client_id,
        step_count=0,
        task_count=0,
        created_at=now,
        updated_at=now,
    )
    _store["projects"][project_id] = project
    # Update client project count
    client = _store["clients"].get(data.client_id)
    if client:
        client.project_count += 1
    return project


def get_project(project_id: str) -> Optional[Project]:
    return _store["projects"].get(project_id)


def get_projects_by_client(client_id: str) -> list[Project]:
    return [p for p in _store["projects"].values() if p.client_id == client_id]


def get_all_projects() -> list[Project]:
    return list(_store["projects"].values())


# ============================================================================
# Step CRUD
# ============================================================================

def create_step(data: StepCreate) -> Step:
    step_id = _gen_id()
    step = Step(
        id=step_id,
        name=data.name,
        project_id=data.project_id,
        phase=data.phase,
        order=data.order,
        task_count=0,
    )
    _store["steps"][step_id] = step
    # Update project step count
    project = _store["projects"].get(data.project_id)
    if project:
        project.step_count += 1
    return step


def get_step(step_id: str) -> Optional[Step]:
    return _store["steps"].get(step_id)


def get_steps_by_project(project_id: str) -> list[Step]:
    return [s for s in _store["steps"].values() if s.project_id == project_id]


def get_all_steps() -> list[Step]:
    return list(_store["steps"].values())


# ============================================================================
# Task CRUD
# ============================================================================

def create_task(data: TaskCreate) -> Task:
    task_id = _gen_id()
    now = _now()
    task = Task(
        id=task_id,
        name=data.name,
        step_id=data.step_id,
        project_id=data.project_id,
        client_id=data.client_id,
        status=data.status,
        assignee_id=data.assignee_id,
        due_date=data.due_date,
        created_at=now,
        updated_at=now,
    )
    _store["tasks"][task_id] = task
    
    # Update counts
    step = _store["steps"].get(data.step_id)
    if step:
        step.task_count += 1
    project = _store["projects"].get(data.project_id)
    if project:
        project.task_count += 1
    client = _store["clients"].get(data.client_id)
    if client:
        client.task_count += 1
    
    return task


def get_task(task_id: str) -> Optional[Task]:
    return _store["tasks"].get(task_id)


def update_task(task_id: str, data: TaskUpdate) -> Optional[Task]:
    task = _store["tasks"].get(task_id)
    if not task:
        return None
    
    if data.name is not None:
        task.name = data.name
    if data.status is not None:
        task.status = data.status
        if data.status == TaskStatus.COMPLETED:
            task.completed_at = _now()
    if data.assignee_id is not None:
        task.assignee_id = data.assignee_id
    if data.due_date is not None:
        task.due_date = data.due_date
    
    task.updated_at = _now()
    return task


def get_tasks_by_step(step_id: str) -> list[Task]:
    return [t for t in _store["tasks"].values() if t.step_id == step_id]


def get_all_tasks() -> list[Task]:
    return list(_store["tasks"].values())


# ============================================================================
# Employee CRUD
# ============================================================================

def create_employee(data: EmployeeCreate) -> Employee:
    emp_id = _gen_id()
    now = _now()
    employee = Employee(
        id=emp_id,
        name=data.name,
        email=data.email,
        role=data.role,
        department=data.department,
        skills=data.skills,
        avatar=data.avatar,
        availability=AvailabilityStatus.AVAILABLE,
        active_ticket_count=0,
        resolved_ticket_count=0,
        average_resolve_time=0.0,
        joined_at=now,
    )
    _store["employees"][emp_id] = employee
    return employee


def get_employee(emp_id: str) -> Optional[Employee]:
    return _store["employees"].get(emp_id)


def update_employee(emp_id: str, data: EmployeeUpdate) -> Optional[Employee]:
    emp = _store["employees"].get(emp_id)
    if not emp:
        return None
    
    if data.name is not None:
        emp.name = data.name
    if data.email is not None:
        emp.email = data.email
    if data.role is not None:
        emp.role = data.role
    if data.department is not None:
        emp.department = data.department
    if data.skills is not None:
        emp.skills = data.skills
    if data.availability is not None:
        emp.availability = data.availability
    if data.leave_start_date is not None:
        emp.leave_start_date = data.leave_start_date
    if data.leave_end_date is not None:
        emp.leave_end_date = data.leave_end_date
    
    return emp


def get_all_employees() -> list[Employee]:
    return list(_store["employees"].values())


def search_employees(
    search: Optional[str] = None,
    availability: Optional[AvailabilityStatus] = None,
    skills: Optional[list[str]] = None
) -> list[Employee]:
    employees = list(_store["employees"].values())
    
    if search:
        search_lower = search.lower()
        employees = [
            e for e in employees
            if search_lower in e.name.lower()
            or search_lower in e.email.lower()
            or search_lower in e.role.lower()
            or any(search_lower in skill.lower() for skill in e.skills)
        ]
    
    if availability:
        employees = [e for e in employees if e.availability == availability]
    
    if skills:
        employees = [
            e for e in employees
            if any(skill.lower() in [s.lower() for s in e.skills] for skill in skills)
        ]
    
    return employees


# ============================================================================
# Request CRUD
# ============================================================================

def _get_sla_hours(priority: Priority) -> tuple[int, int]:
    """Returns (response_hours, resolution_hours) based on priority."""
    sla_map = {
        Priority.CRITICAL: (1, 4),
        Priority.HIGH: (2, 8),
        Priority.MEDIUM: (4, 24),
        Priority.LOW: (8, 48),
    }
    return sla_map.get(priority, (4, 24))


def create_request(data: RequestCreate) -> Request:
    req_id = _gen_id()
    now = _now()
    
    _store["request_counter"] += 1
    ticket_id = f"INC-{_store['request_counter']}"
    
    response_hours, resolution_hours = _get_sla_hours(data.priority)
    
    request = Request(
        id=req_id,
        ticket_id=ticket_id,
        title=data.title,
        description=data.description,
        category=data.category,
        priority=data.priority,
        status=RequestStatus.OPEN,
        reported_by_id=data.reported_by_id,
        assignee_id=None,
        affected_service=data.affected_service,
        location=data.location,
        contact_email=data.contact_email,
        attachments=[],
        sla_response_deadline=now + timedelta(hours=response_hours),
        sla_deadline=now + timedelta(hours=resolution_hours),
        created_at=now,
        updated_at=now,
    )
    _store["requests"][req_id] = request
    
    # Create activity entry
    reporter = get_employee(data.reported_by_id)
    reporter_name = reporter.name if reporter else "Unknown"
    create_activity_entry(ActivityEntryCreate(
        request_id=req_id,
        activity_type=ActivityType.CREATED,
        actor_id=data.reported_by_id,
        actor_name=reporter_name,
        description=f"Request created by {reporter_name}",
    ))
    
    return request


def get_request(req_id: str) -> Optional[Request]:
    return _store["requests"].get(req_id)


def get_request_with_details(req_id: str) -> Optional[RequestWithDetails]:
    req = _store["requests"].get(req_id)
    if not req:
        return None
    
    reporter = get_employee(req.reported_by_id)
    assignee = get_employee(req.assignee_id) if req.assignee_id else None
    
    return RequestWithDetails(
        **req.model_dump(),
        reported_by_name=reporter.name if reporter else "Unknown",
        assignee_name=assignee.name if assignee else None,
    )


def update_request(req_id: str, data: RequestUpdate, actor_id: Optional[str] = None) -> Optional[Request]:
    req = _store["requests"].get(req_id)
    if not req:
        return None
    
    actor = get_employee(actor_id) if actor_id else None
    actor_name = actor.name if actor else "System"
    
    if data.title is not None:
        req.title = data.title
    if data.description is not None:
        req.description = data.description
    if data.category is not None:
        req.category = data.category
    if data.priority is not None:
        old_priority = req.priority
        req.priority = data.priority
        # Update SLA
        response_hours, resolution_hours = _get_sla_hours(data.priority)
        req.sla_response_deadline = req.created_at + timedelta(hours=response_hours)
        req.sla_deadline = req.created_at + timedelta(hours=resolution_hours)
        if actor_id:
            create_activity_entry(ActivityEntryCreate(
                request_id=req_id,
                activity_type=ActivityType.PRIORITY_CHANGED,
                actor_id=actor_id,
                actor_name=actor_name,
                description=f"Priority changed from {old_priority.value} to {data.priority.value}",
            ))
    if data.status is not None:
        old_status = req.status
        req.status = data.status
        if data.status == RequestStatus.RESOLVED:
            req.resolved_at = _now()
            # Update assignee resolved count
            if req.assignee_id:
                assignee = get_employee(req.assignee_id)
                if assignee:
                    assignee.resolved_ticket_count += 1
        if actor_id:
            create_activity_entry(ActivityEntryCreate(
                request_id=req_id,
                activity_type=ActivityType.STATUS_CHANGED,
                actor_id=actor_id,
                actor_name=actor_name,
                description=f"Status changed from {old_status.value} to {data.status.value}",
            ))
    if data.assignee_id is not None:
        # Update old assignee active count
        if req.assignee_id:
            old_assignee = get_employee(req.assignee_id)
            if old_assignee:
                old_assignee.active_ticket_count = max(0, old_assignee.active_ticket_count - 1)
        
        req.assignee_id = data.assignee_id
        
        # Update new assignee active count
        new_assignee = get_employee(data.assignee_id)
        if new_assignee:
            new_assignee.active_ticket_count += 1
            if actor_id:
                create_activity_entry(ActivityEntryCreate(
                    request_id=req_id,
                    activity_type=ActivityType.ASSIGNED,
                    actor_id=actor_id,
                    actor_name=actor_name,
                    description=f"Assigned to {new_assignee.name}",
                ))
    if data.affected_service is not None:
        req.affected_service = data.affected_service
    if data.location is not None:
        req.location = data.location
    
    req.updated_at = _now()
    return req


def assign_request(req_id: str, employee_id: str, actor_id: str, override_due_date: Optional[datetime] = None) -> Optional[Request]:
    """Assign a request to an employee."""
    req = _store["requests"].get(req_id)
    if not req:
        return None
    
    actor = get_employee(actor_id)
    actor_name = actor.name if actor else "System"
    
    # Update old assignee
    if req.assignee_id:
        old_assignee = get_employee(req.assignee_id)
        if old_assignee:
            old_assignee.active_ticket_count = max(0, old_assignee.active_ticket_count - 1)
    
    # Assign new
    req.assignee_id = employee_id
    new_assignee = get_employee(employee_id)
    if new_assignee:
        new_assignee.active_ticket_count += 1
        create_activity_entry(ActivityEntryCreate(
            request_id=req_id,
            activity_type=ActivityType.ASSIGNED,
            actor_id=actor_id,
            actor_name=actor_name,
            description=f"Assigned to {new_assignee.name}",
        ))
    
    # Override due date if provided
    if override_due_date:
        req.sla_deadline = override_due_date
        create_activity_entry(ActivityEntryCreate(
            request_id=req_id,
            activity_type=ActivityType.DUE_DATE_CHANGED,
            actor_id=actor_id,
            actor_name=actor_name,
            description=f"Due date overridden to {override_due_date.isoformat()}",
        ))
    
    # Update status to In Progress if Open
    if req.status == RequestStatus.OPEN:
        req.status = RequestStatus.IN_PROGRESS
        create_activity_entry(ActivityEntryCreate(
            request_id=req_id,
            activity_type=ActivityType.STATUS_CHANGED,
            actor_id=actor_id,
            actor_name=actor_name,
            description="Status changed from Open to In Progress",
        ))
    
    req.updated_at = _now()
    return req


def get_all_requests() -> list[Request]:
    return list(_store["requests"].values())


def search_requests(
    status: Optional[RequestStatus] = None,
    priority: Optional[Priority] = None,
    category: Optional[Category] = None,
    assignee_id: Optional[str] = None,
    search: Optional[str] = None,
) -> list[Request]:
    requests = list(_store["requests"].values())
    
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
            r for r in requests
            if search_lower in r.ticket_id.lower()
            or search_lower in r.title.lower()
            or search_lower in r.description.lower()
        ]
    
    return sorted(requests, key=lambda x: x.created_at, reverse=True)


def get_request_list_items(
    status: Optional[RequestStatus] = None,
    priority: Optional[Priority] = None,
    category: Optional[Category] = None,
    assignee_id: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    limit: int = 10,
) -> tuple[list[RequestListItem], int, dict]:
    """Get request list with stats."""
    requests = search_requests(status, priority, category, assignee_id, search)
    total = len(requests)
    
    # Stats
    all_requests = list(_store["requests"].values())
    now = _now()
    stats = {
        "total": len(all_requests),
        "open": len([r for r in all_requests if r.status == RequestStatus.OPEN]),
        "in_progress": len([r for r in all_requests if r.status == RequestStatus.IN_PROGRESS]),
        "resolved": len([r for r in all_requests if r.status == RequestStatus.RESOLVED]),
        "closed": len([r for r in all_requests if r.status == RequestStatus.CLOSED]),
        "sla_breached": len([r for r in all_requests if r.sla_deadline < now and r.status not in [RequestStatus.RESOLVED, RequestStatus.CLOSED]]),
    }
    
    # Pagination
    start = (page - 1) * limit
    end = start + limit
    paginated = requests[start:end]
    
    items = []
    for req in paginated:
        reporter = get_employee(req.reported_by_id)
        assignee = get_employee(req.assignee_id) if req.assignee_id else None
        
        # Calculate SLA status
        if req.status in [RequestStatus.RESOLVED, RequestStatus.CLOSED]:
            sla_status = "done"
            sla_time_remaining = None
        else:
            time_left = req.sla_deadline - now
            hours_left = time_left.total_seconds() / 3600
            if hours_left <= 0:
                sla_status = "breached"
                sla_time_remaining = f"{abs(int(hours_left))}h overdue"
            elif hours_left <= 2:
                sla_status = "at_risk"
                if hours_left < 1:
                    mins_left = int(hours_left * 60)
                    sla_time_remaining = f"{mins_left}m left"
                else:
                    sla_time_remaining = f"{int(hours_left)}h left"
            else:
                sla_status = "ok"
                sla_time_remaining = f"{int(hours_left)}h left"
        
        items.append(RequestListItem(
            id=req.id,
            ticket_id=req.ticket_id,
            title=req.title,
            category=req.category,
            priority=req.priority,
            status=req.status,
            assignee_id=req.assignee_id,
            assignee_name=assignee.name if assignee else None,
            reported_by_id=req.reported_by_id,
            reported_by_name=reporter.name if reporter else "Unknown",
            created_at=req.created_at,
            sla_deadline=req.sla_deadline,
            sla_status=sla_status,
            sla_time_remaining=sla_time_remaining,
        ))
    
    return items, total, stats


# ============================================================================
# Activity Entry CRUD
# ============================================================================

def create_activity_entry(data: ActivityEntryCreate) -> ActivityEntry:
    entry_id = _gen_id()
    entry = ActivityEntry(
        id=entry_id,
        request_id=data.request_id,
        activity_type=data.activity_type,
        actor_id=data.actor_id,
        actor_name=data.actor_name,
        description=data.description,
        metadata=data.metadata,
        created_at=_now(),
    )
    _store["activity_entries"][entry_id] = entry
    return entry


def get_activity_entries_for_request(request_id: str) -> list[ActivityEntry]:
    entries = [e for e in _store["activity_entries"].values() if e.request_id == request_id]
    return sorted(entries, key=lambda x: x.created_at, reverse=True)


# ============================================================================
# Internal Notes CRUD
# ============================================================================

def create_internal_note(data: InternalNoteCreate) -> InternalNote:
    note_id = _gen_id()
    author = get_employee(data.author_id)
    note = InternalNote(
        id=note_id,
        request_id=data.request_id,
        author_id=data.author_id,
        author_name=author.name if author else "Unknown",
        content=data.content,
        created_at=_now(),
    )
    _store["internal_notes"][note_id] = note
    
    # Create activity entry
    create_activity_entry(ActivityEntryCreate(
        request_id=data.request_id,
        activity_type=ActivityType.COMMENT_ADDED,
        actor_id=data.author_id,
        actor_name=author.name if author else "Unknown",
        description="Added an internal note",
    ))
    
    return note


def get_notes_for_request(request_id: str) -> list[InternalNote]:
    notes = [n for n in _store["internal_notes"].values() if n.request_id == request_id]
    return sorted(notes, key=lambda x: x.created_at, reverse=True)


# ============================================================================
# Worklist Service
# ============================================================================

def get_worklist(
    assignee_id: Optional[str] = None,
    search: Optional[str] = None,
    client_ids: Optional[list[str]] = None,
    status: Optional[TaskStatus] = None,
) -> WorklistResponse:
    """Get hierarchical worklist data."""
    tasks = list(_store["tasks"].values())
    
    # Filter by assignee if specified
    if assignee_id:
        tasks = [t for t in tasks if t.assignee_id == assignee_id]
    
    # Filter by search
    if search:
        search_lower = search.lower()
        filtered_tasks = []
        for task in tasks:
            step = get_step(task.step_id)
            project = get_project(task.project_id)
            client = get_client(task.client_id)
            
            if (search_lower in task.name.lower()
                or (step and search_lower in step.name.lower())
                or (project and search_lower in project.name.lower())
                or (client and search_lower in client.name.lower())):
                filtered_tasks.append(task)
        tasks = filtered_tasks
    
    # Filter by client
    if client_ids:
        tasks = [t for t in tasks if t.client_id in client_ids]
    
    # Filter by status
    if status:
        tasks = [t for t in tasks if t.status == status]
    
    # Build hierarchical structure
    client_map: dict = {}
    for task in tasks:
        client_id = task.client_id
        project_id = task.project_id
        step_id = task.step_id
        
        if client_id not in client_map:
            client = get_client(client_id)
            if client:
                client_map[client_id] = {
                    "client": client,
                    "projects": {},
                    "task_count": 0,
                }
        
        if client_id in client_map:
            client_map[client_id]["task_count"] += 1
            
            if project_id not in client_map[client_id]["projects"]:
                project = get_project(project_id)
                if project:
                    client_map[client_id]["projects"][project_id] = {
                        "project": project,
                        "steps": {},
                        "task_count": 0,
                    }
            
            if project_id in client_map[client_id]["projects"]:
                client_map[client_id]["projects"][project_id]["task_count"] += 1
                
                if step_id not in client_map[client_id]["projects"][project_id]["steps"]:
                    step = get_step(step_id)
                    if step:
                        client_map[client_id]["projects"][project_id]["steps"][step_id] = {
                            "step": step,
                            "tasks": [],
                        }
                
                if step_id in client_map[client_id]["projects"][project_id]["steps"]:
                    step = get_step(step_id)
                    client_map[client_id]["projects"][project_id]["steps"][step_id]["tasks"].append(
                        WorklistTask(
                            id=task.id,
                            name=task.name,
                            status=task.status,
                            step_name=step.name if step else "",
                        )
                    )
    
    # Convert to response structure
    worklist_clients = []
    total_tasks = 0
    
    for client_id, client_data in client_map.items():
        client = client_data["client"]
        projects = []
        
        for project_id, project_data in client_data["projects"].items():
            project = project_data["project"]
            steps = []
            
            for step_id, step_data in project_data["steps"].items():
                step = step_data["step"]
                steps.append(WorklistStep(
                    id=step.id,
                    name=step.name,
                    tasks=step_data["tasks"],
                ))
            
            projects.append(WorklistProject(
                id=project.id,
                name=project.name,
                step_count=len(steps),
                task_count=project_data["task_count"],
                steps=steps,
            ))
        
        worklist_clients.append(WorklistClient(
            id=client.id,
            name=client.name,
            project_count=len(projects),
            task_count=client_data["task_count"],
            projects=projects,
        ))
        total_tasks += client_data["task_count"]
    
    return WorklistResponse(
        clients=worklist_clients,
        total_tasks=total_tasks,
        total_clients=len(worklist_clients),
    )


def get_filter_options() -> FilterOptions:
    """Get available filter options."""
    clients = [{"id": c.id, "name": c.name} for c in get_all_clients()]
    projects = [{"id": p.id, "name": p.name, "client_id": p.client_id} for p in get_all_projects()]
    steps = [{"id": s.id, "name": s.name, "project_id": s.project_id} for s in get_all_steps()]
    statuses = [s.value for s in TaskStatus]
    
    return FilterOptions(
        clients=clients,
        projects=projects,
        steps=steps,
        statuses=statuses,
    )


# ============================================================================
# Dashboard Service
# ============================================================================

def get_dashboard_summary() -> DashboardSummary:
    """Get dashboard KPI summary."""
    requests = list(_store["requests"].values())
    now = _now()
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    
    resolved_today = [
        r for r in requests 
        if r.resolved_at and r.resolved_at >= today_start
    ]
    
    sla_breached = [
        r for r in requests
        if r.sla_deadline < now and r.status not in [RequestStatus.RESOLVED, RequestStatus.CLOSED]
    ]
    
    # Calculate average resolve time
    resolved_with_time = [r for r in requests if r.resolved_at]
    if resolved_with_time:
        total_hours = sum(
            (r.resolved_at - r.created_at).total_seconds() / 3600
            for r in resolved_with_time
        )
        avg_resolve_time = total_hours / len(resolved_with_time)
    else:
        avg_resolve_time = 0.0
    
    return DashboardSummary(
        total_tickets=len(requests),
        open_count=len([r for r in requests if r.status == RequestStatus.OPEN]),
        in_progress_count=len([r for r in requests if r.status == RequestStatus.IN_PROGRESS]),
        resolved_today=len(resolved_today),
        sla_breached=len(sla_breached),
        avg_resolve_time=round(avg_resolve_time, 1),
    )


def get_tickets_by_status() -> list[StatusBreakdown]:
    """Get ticket breakdown by status."""
    requests = list(_store["requests"].values())
    status_counts = {}
    
    for status in RequestStatus:
        status_counts[status.value] = len([r for r in requests if r.status == status])
    
    return [StatusBreakdown(status=s, count=c) for s, c in status_counts.items()]


def get_tickets_by_priority() -> list[PriorityBreakdown]:
    """Get ticket breakdown by priority."""
    requests = list(_store["requests"].values())
    priority_counts = {}
    
    for priority in Priority:
        priority_counts[priority.value] = len([r for r in requests if r.priority == priority])
    
    return [PriorityBreakdown(priority=p, count=c) for p, c in priority_counts.items()]


def get_top_categories() -> list[CategoryCount]:
    """Get top categories by ticket count."""
    requests = list(_store["requests"].values())
    category_counts = {}
    
    for category in Category:
        category_counts[category.value] = len([r for r in requests if r.category == category])
    
    sorted_categories = sorted(category_counts.items(), key=lambda x: x[1], reverse=True)
    return [CategoryCount(category=c, count=cnt) for c, cnt in sorted_categories[:5]]


def get_employee_workload() -> list[EmployeeWorkload]:
    """Get employee workload data."""
    employees = list(_store["employees"].values())
    requests = list(_store["requests"].values())
    
    workload_data = []
    for emp in employees:
        emp_requests = [r for r in requests if r.assignee_id == emp.id]
        open_count = len([r for r in emp_requests if r.status == RequestStatus.OPEN])
        in_progress = len([r for r in emp_requests if r.status == RequestStatus.IN_PROGRESS])
        resolved = len([r for r in emp_requests if r.status in [RequestStatus.RESOLVED, RequestStatus.CLOSED]])
        
        workload_data.append(EmployeeWorkload(
            id=emp.id,
            name=emp.name,
            open_count=open_count,
            in_progress_count=in_progress,
            resolved_count=resolved,
            status=emp.availability,
        ))
    
    return workload_data


def get_sla_health() -> SLAHealth:
    """Get SLA health metrics."""
    requests = [r for r in _store["requests"].values() if r.status not in [RequestStatus.RESOLVED, RequestStatus.CLOSED]]
    now = _now()
    
    if not requests:
        return SLAHealth(within_sla_percent=100.0, at_risk_percent=0.0, breached_percent=0.0)
    
    within_sla = 0
    at_risk = 0
    breached = 0
    
    for req in requests:
        time_left = req.sla_deadline - now
        hours_left = time_left.total_seconds() / 3600
        
        if hours_left <= 0:
            breached += 1
        elif hours_left <= 2:
            at_risk += 1
        else:
            within_sla += 1
    
    total = len(requests)
    return SLAHealth(
        within_sla_percent=round((within_sla / total) * 100, 1),
        at_risk_percent=round((at_risk / total) * 100, 1),
        breached_percent=round((breached / total) * 100, 1),
    )


def get_breached_tickets() -> list[BreachedTicket]:
    """Get list of SLA breached tickets."""
    now = _now()
    requests = [
        r for r in _store["requests"].values()
        if r.sla_deadline < now and r.status not in [RequestStatus.RESOLVED, RequestStatus.CLOSED]
    ]
    
    breached = []
    for req in requests:
        assignee = get_employee(req.assignee_id) if req.assignee_id else None
        overdue_hours = (now - req.sla_deadline).total_seconds() / 3600
        
        breached.append(BreachedTicket(
            id=req.id,
            ticket_id=req.ticket_id,
            title=req.title,
            assignee_name=assignee.name if assignee else None,
            overdue_hours=round(overdue_hours, 1),
        ))
    
    return sorted(breached, key=lambda x: x.overdue_hours, reverse=True)


# ============================================================================
# Seed Data
# ============================================================================

def _seed():
    """Seed initial data for development."""
    if _store["employees"]:
        return  # Already seeded
    
    now = _now()
    
    # Create employees
    employees_data = [
        EmployeeCreate(name="Matthew Hogger", email="matthew.hogger@aire.com", role="Solution Architect", department="Engineering", skills=["Python", "AWS", "Architecture"]),
        EmployeeCreate(name="Sarah Lin", email="sarah.lin@aire.com", role="Senior Engineer", department="Infrastructure", skills=["Linux/Unix", "Networking", "AWS", "Docker"]),
        EmployeeCreate(name="James Chen", email="james.chen@aire.com", role="Network Specialist", department="Infrastructure", skills=["Networking", "Cisco", "Firewall", "VPN"]),
        EmployeeCreate(name="Emily Rodriguez", email="emily.rodriguez@aire.com", role="Software Engineer", department="Engineering", skills=["Java", "Python", "Microservices"]),
        EmployeeCreate(name="Michael Park", email="michael.park@aire.com", role="IT Support Lead", department="Support", skills=["Hardware", "Windows", "Mac", "Troubleshooting"]),
        EmployeeCreate(name="Lisa Thompson", email="lisa.thompson@aire.com", role="HR Specialist", department="Human Resources", skills=["Onboarding", "Policies", "Employee Relations"]),
        EmployeeCreate(name="David Kim", email="david.kim@aire.com", role="DevOps Engineer", department="Engineering", skills=["Kubernetes", "CI/CD", "Terraform", "AWS"]),
        EmployeeCreate(name="Anna Martinez", email="anna.martinez@aire.com", role="Security Analyst", department="Security", skills=["Security", "Compliance", "Penetration Testing"]),
    ]
    
    employees = []
    for emp_data in employees_data:
        emp = create_employee(emp_data)
        employees.append(emp)
    
    # Set some availability statuses
    employees[2].availability = AvailabilityStatus.BUSY
    employees[2].active_ticket_count = 5
    employees[5].availability = AvailabilityStatus.ON_LEAVE
    employees[5].leave_start_date = now
    employees[5].leave_end_date = now + timedelta(days=7)
    
    # Update resolved counts
    employees[0].resolved_ticket_count = 45
    employees[0].average_resolve_time = 3.2
    employees[1].resolved_ticket_count = 67
    employees[1].average_resolve_time = 2.8
    employees[3].resolved_ticket_count = 38
    employees[3].average_resolve_time = 4.1
    employees[4].resolved_ticket_count = 89
    employees[4].average_resolve_time = 1.5
    
    # Create clients
    clients_data = [
        ClientCreate(name="Blue Wave"),
        ClientCreate(name="NovaTech"),
        ClientCreate(name="Quantum Ltd"),
        ClientCreate(name="Horizon Partners"),
        ClientCreate(name="Atlas Corp"),
    ]
    
    clients = []
    for client_data in clients_data:
        client = create_client(client_data)
        clients.append(client)
    
    # Create projects
    projects_data = [
        ProjectCreate(name="Technology Reinvention", client_id=clients[0].id),
        ProjectCreate(name="Cloud Migration", client_id=clients[0].id),
        ProjectCreate(name="Data Analytics Platform", client_id=clients[1].id),
        ProjectCreate(name="Security Audit", client_id=clients[2].id),
        ProjectCreate(name="Digital Transformation", client_id=clients[3].id),
        ProjectCreate(name="Infrastructure Modernization", client_id=clients[4].id),
    ]
    
    projects = []
    for project_data in projects_data:
        project = create_project(project_data)
        projects.append(project)
    
    # Create steps
    steps_data = [
        StepCreate(name="Phase 1 - Discovery", project_id=projects[0].id, phase="Discovery", order=1),
        StepCreate(name="Phase 2 - Implementation", project_id=projects[0].id, phase="Implementation", order=2),
        StepCreate(name="Phase 1 - Assessment", project_id=projects[1].id, phase="Assessment", order=1),
        StepCreate(name="Phase 1 - Analysis", project_id=projects[2].id, phase="Analysis", order=1),
        StepCreate(name="Phase 2 - Development", project_id=projects[2].id, phase="Development", order=2),
        StepCreate(name="Security Review", project_id=projects[3].id, phase="Review", order=1),
        StepCreate(name="Strategy Phase", project_id=projects[4].id, phase="Strategy", order=1),
        StepCreate(name="Assessment Phase", project_id=projects[5].id, phase="Assessment", order=1),
    ]
    
    steps = []
    for step_data in steps_data:
        step = create_step(step_data)
        steps.append(step)
    
    # Create tasks
    tasks_data = [
        TaskCreate(name="Review architecture documents", step_id=steps[0].id, project_id=projects[0].id, client_id=clients[0].id, status=TaskStatus.REVIEW, assignee_id=employees[0].id),
        TaskCreate(name="Validate requirements", step_id=steps[0].id, project_id=projects[0].id, client_id=clients[0].id, status=TaskStatus.INPUT_REQUIRED, assignee_id=employees[0].id),
        TaskCreate(name="Setup development environment", step_id=steps[1].id, project_id=projects[0].id, client_id=clients[0].id, status=TaskStatus.REVIEW, assignee_id=employees[0].id),
        TaskCreate(name="Infrastructure assessment", step_id=steps[2].id, project_id=projects[1].id, client_id=clients[0].id, status=TaskStatus.REVIEW, assignee_id=employees[0].id),
        TaskCreate(name="Migration planning", step_id=steps[2].id, project_id=projects[1].id, client_id=clients[0].id, status=TaskStatus.COMPLETED, assignee_id=employees[0].id),
        TaskCreate(name="Data model review", step_id=steps[3].id, project_id=projects[2].id, client_id=clients[1].id, status=TaskStatus.REVIEW, assignee_id=employees[0].id),
        TaskCreate(name="API specification approval", step_id=steps[4].id, project_id=projects[2].id, client_id=clients[1].id, status=TaskStatus.APPROVAL, assignee_id=employees[0].id),
        TaskCreate(name="Penetration test review", step_id=steps[5].id, project_id=projects[3].id, client_id=clients[2].id, status=TaskStatus.REVIEW, assignee_id=employees[0].id),
        TaskCreate(name="Compliance checklist", step_id=steps[5].id, project_id=projects[3].id, client_id=clients[2].id, status=TaskStatus.INPUT_REQUIRED, assignee_id=employees[0].id),
        TaskCreate(name="Strategy document review", step_id=steps[6].id, project_id=projects[4].id, client_id=clients[3].id, status=TaskStatus.REVIEW, assignee_id=employees[0].id),
        TaskCreate(name="Current state analysis", step_id=steps[7].id, project_id=projects[5].id, client_id=clients[4].id, status=TaskStatus.REVIEW, assignee_id=employees[0].id),
        TaskCreate(name="Roadmap approval", step_id=steps[7].id, project_id=projects[5].id, client_id=clients[4].id, status=TaskStatus.APPROVAL, assignee_id=employees[0].id),
    ]
    
    for task_data in tasks_data:
        create_task(task_data)
    
    # Create service requests
    requests_data = [
        RequestCreate(title="VPN connection failing for remote users", description="Multiple users reporting VPN disconnections during peak hours. Affecting productivity significantly.", category=Category.NETWORK, priority=Priority.CRITICAL, reported_by_id=employees[1].id, affected_service="Corporate VPN", location="Remote"),
        RequestCreate(title="Email server slow response", description="Email server experiencing delays of 30+ seconds. Users unable to send/receive emails promptly.", category=Category.EMAIL_COMMS, priority=Priority.HIGH, reported_by_id=employees[3].id, affected_service="Exchange Server", location="Building A"),
        RequestCreate(title="New laptop setup required", description="New employee starting Monday needs laptop configured with standard software suite.", category=Category.HARDWARE, priority=Priority.MEDIUM, reported_by_id=employees[5].id, location="Floor 3"),
        RequestCreate(title="Application deployment to production", description="Deploy v2.3.1 of the customer portal to production servers. Change request approved.", category=Category.SOFTWARE, priority=Priority.HIGH, reported_by_id=employees[6].id, affected_service="Customer Portal"),
        RequestCreate(title="Office AC not working", description="Air conditioning unit in Conference Room B not functioning. Room is too hot for meetings.", category=Category.FACILITIES, priority=Priority.LOW, reported_by_id=employees[4].id, location="Conference Room B"),
        RequestCreate(title="Database performance degradation", description="Production database showing high CPU usage and slow query times. Immediate attention required.", category=Category.INFRASTRUCTURE, priority=Priority.CRITICAL, reported_by_id=employees[3].id, affected_service="Production DB"),
        RequestCreate(title="Access badge not working", description="Security badge for new employee not activating doors. Unable to access secure areas.", category=Category.ONBOARDING, priority=Priority.MEDIUM, reported_by_id=employees[5].id, location="Main Building"),
        RequestCreate(title="Software license renewal", description="Adobe Creative Cloud licenses expiring in 5 days. Need to renew for design team.", category=Category.SOFTWARE, priority=Priority.MEDIUM, reported_by_id=employees[4].id),
    ]
    
    for i, req_data in enumerate(requests_data):
        req = create_request(req_data)
        # Assign some requests
        if i < 3:
            assign_request(req.id, employees[1].id, employees[0].id)
        elif i < 5:
            assign_request(req.id, employees[2].id, employees[0].id)
        # Resolve some
        if i == 4:
            update_request(req.id, RequestUpdate(status=RequestStatus.RESOLVED), employees[4].id)
    
    # Make one request breached (set sla_deadline in past)
    breach_req = list(_store["requests"].values())[0]
    breach_req.sla_deadline = now - timedelta(hours=2)


# Run seed on module load
_seed()
