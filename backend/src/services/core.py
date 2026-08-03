"""In-memory store and CRUD operations for AIRE Worklist."""

import uuid
from datetime import datetime, timedelta
from typing import Optional

from src.schemas import (
    AppliedFilters,
    Chat,
    ChatCreate,
    Client,
    ClientCreate,
    FilterCategory,
    FilterOption,
    FiltersResponse,
    PaginationMeta,
    Project,
    ProjectCreate,
    ProjectStatus,
    Step,
    StepCreate,
    Task,
    TaskCreate,
    TaskStatus,
    TaskUpdate,
    TaskWithDetails,
    User,
    UserCreate,
    WorklistResponse,
)

# In-memory store
_store: dict = {
    "clients": {},
    "projects": {},
    "steps": {},
    "tasks": {},
    "users": {},
    "chats": {},
    "current_user_id": None,
}


def _now() -> datetime:
    """Get current datetime."""
    return datetime.utcnow()


def _uuid() -> str:
    """Generate UUID string."""
    return str(uuid.uuid4())


# ===== Client CRUD =====
def create_client(data: ClientCreate) -> Client:
    """Create a new client."""
    client = Client(id=_uuid(), **data.model_dump())
    _store["clients"][client.id] = client
    return client


def get_client(client_id: str) -> Optional[Client]:
    """Get client by ID."""
    return _store["clients"].get(client_id)


def get_all_clients() -> list[Client]:
    """Get all clients."""
    return list(_store["clients"].values())


# ===== Project CRUD =====
def create_project(data: ProjectCreate) -> Project:
    """Create a new project."""
    project = Project(id=_uuid(), **data.model_dump())
    _store["projects"][project.id] = project
    return project


def get_project(project_id: str) -> Optional[Project]:
    """Get project by ID."""
    return _store["projects"].get(project_id)


def get_projects_by_client(client_id: Optional[str] = None) -> list[Project]:
    """Get projects, optionally filtered by client."""
    projects = list(_store["projects"].values())
    if client_id:
        projects = [p for p in projects if p.client_id == client_id]
    return projects


def get_all_projects() -> list[Project]:
    """Get all projects."""
    return list(_store["projects"].values())


# ===== Step CRUD =====
def create_step(data: StepCreate) -> Step:
    """Create a new step."""
    step = Step(id=_uuid(), **data.model_dump())
    _store["steps"][step.id] = step
    return step


def get_step(step_id: str) -> Optional[Step]:
    """Get step by ID."""
    return _store["steps"].get(step_id)


def get_steps_by_project(project_id: str) -> list[Step]:
    """Get steps for a project."""
    return [s for s in _store["steps"].values() if s.project_id == project_id]


# ===== User CRUD =====
def create_user(data: UserCreate) -> User:
    """Create a new user."""
    user = User(id=_uuid(), **data.model_dump())
    _store["users"][user.id] = user
    return user


def get_user(user_id: str) -> Optional[User]:
    """Get user by ID."""
    return _store["users"].get(user_id)


def get_current_user() -> Optional[User]:
    """Get current logged-in user."""
    if _store["current_user_id"]:
        return _store["users"].get(_store["current_user_id"])
    return None


# ===== Task CRUD =====
def create_task(data: TaskCreate) -> Task:
    """Create a new task."""
    now = _now()
    task = Task(
        id=_uuid(),
        step_id=data.step_id,
        assigned_to=data.assigned_to,
        task_type=data.task_type,
        status=data.status,
        due_date=data.due_date,
        created_at=now,
        updated_at=now,
    )
    _store["tasks"][task.id] = task
    return task


def get_task(task_id: str) -> Optional[Task]:
    """Get task by ID."""
    return _store["tasks"].get(task_id)


def update_task(task_id: str, data: TaskUpdate) -> Optional[Task]:
    """Update task by ID."""
    task = _store["tasks"].get(task_id)
    if not task:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    updated_task = task.model_copy(update={**update_data, "updated_at": _now()})
    _store["tasks"][task_id] = updated_task
    return updated_task


def get_tasks_for_user(user_id: str) -> list[Task]:
    """Get all tasks assigned to a user."""
    return [t for t in _store["tasks"].values() if t.assigned_to == user_id]


# ===== Chat CRUD =====
def create_chat(data: ChatCreate) -> Chat:
    """Create a new chat."""
    chat = Chat(
        id=_uuid(),
        title=data.title,
        project_id=data.project_id,
        updated_at=_now(),
    )
    _store["chats"][chat.id] = chat
    return chat


def get_recent_chats(limit: int = 5) -> list[Chat]:
    """Get recent chats."""
    chats = list(_store["chats"].values())
    chats.sort(key=lambda c: c.updated_at, reverse=True)
    return chats[:limit]


# ===== Worklist Operations =====
def _get_task_with_details(task: Task) -> Optional[TaskWithDetails]:
    """Enrich task with client, project, step details."""
    step = get_step(task.step_id)
    if not step:
        return None
    
    project = get_project(step.project_id)
    if not project:
        return None
    
    client = get_client(project.client_id)
    if not client:
        return None
    
    return TaskWithDetails(
        id=task.id,
        client=client,
        project=project,
        step=step,
        task_type=task.task_type,
        status=task.status,
        assigned_to=task.assigned_to,
        due_date=task.due_date,
        created_at=task.created_at,
        updated_at=task.updated_at,
    )


def get_worklist(
    user_id: str,
    page: int = 1,
    limit: int = 10,
    search: Optional[str] = None,
    client_ids: Optional[list[str]] = None,
    project_ids: Optional[list[str]] = None,
    statuses: Optional[list[TaskStatus]] = None,
) -> WorklistResponse:
    """Get paginated worklist for a user with filtering."""
    tasks = get_tasks_for_user(user_id)
    
    # Enrich with details
    enriched: list[TaskWithDetails] = []
    for task in tasks:
        detail = _get_task_with_details(task)
        if detail:
            enriched.append(detail)
    
    # Apply filters
    if client_ids:
        enriched = [t for t in enriched if t.client.id in client_ids]
    
    if project_ids:
        enriched = [t for t in enriched if t.project.id in project_ids]
    
    if statuses:
        enriched = [t for t in enriched if t.status in statuses]
    
    # Apply search
    if search:
        search_lower = search.lower()
        enriched = [
            t for t in enriched
            if (
                search_lower in t.client.name.lower()
                or search_lower in t.project.name.lower()
                or search_lower in t.step.phase.lower()
                or search_lower in t.step.stage.lower()
                or search_lower in t.task_type.lower()
            )
        ]
    
    # Calculate pagination
    total = len(enriched)
    total_pages = max(1, (total + limit - 1) // limit)
    
    # Apply pagination
    start = (page - 1) * limit
    end = start + limit
    paginated = enriched[start:end]
    
    return WorklistResponse(
        data=paginated,
        pagination=PaginationMeta(
            page=page,
            limit=limit,
            total=total,
            total_pages=total_pages,
        ),
        filters=AppliedFilters(
            client_ids=client_ids or [],
            project_ids=project_ids or [],
            statuses=statuses or [],
            search=search,
        ),
    )


def get_filter_options(user_id: str) -> FiltersResponse:
    """Get available filter options based on user's tasks."""
    tasks = get_tasks_for_user(user_id)
    
    # Collect unique clients and projects from user's tasks
    client_counts: dict[str, int] = {}
    project_counts: dict[str, int] = {}
    status_counts: dict[TaskStatus, int] = {}
    
    for task in tasks:
        detail = _get_task_with_details(task)
        if detail:
            client_counts[detail.client.id] = client_counts.get(detail.client.id, 0) + 1
            project_counts[detail.project.id] = project_counts.get(detail.project.id, 0) + 1
            status_counts[detail.status] = status_counts.get(detail.status, 0) + 1
    
    # Build client options
    client_options = [
        FilterOption(id="all", name="All", count=len(tasks))
    ]
    for client_id, count in client_counts.items():
        client = get_client(client_id)
        if client:
            client_options.append(FilterOption(id=client.id, name=client.name, count=count))
    
    # Build project options
    project_options = [
        FilterOption(id="all", name="All", count=len(tasks))
    ]
    for project_id, count in project_counts.items():
        project = get_project(project_id)
        if project:
            project_options.append(FilterOption(id=project.id, name=project.name, count=count))
    
    # Build status options
    status_options = [
        FilterOption(id="all", name="All", count=len(tasks))
    ]
    for status, count in status_counts.items():
        status_label = status.value.replace("_", " ").title()
        status_options.append(FilterOption(id=status.value, name=status_label, count=count))
    
    return FiltersResponse(
        categories=[
            FilterCategory(category="Client", options=client_options),
            FilterCategory(category="Project", options=project_options),
            FilterCategory(category="Status", options=status_options),
        ]
    )


# ===== Seed Data =====
def _seed() -> None:
    """Seed the store with sample data. Idempotent."""
    if _store["clients"]:
        return  # Already seeded
    
    # Create clients from spec
    clients_data = [
        ("Blue Wave", "BW"),
        ("Apex Global", "AG"),
        ("Meridian Corp", "MC"),
        ("NovaTech", "NT"),
        ("Quantum Ltd", "QL"),
    ]
    clients = {}
    for name, code in clients_data:
        client = create_client(ClientCreate(name=name, code=code))
        clients[name] = client
    
    # Create projects
    projects_data = [
        ("Blue Wave", "Technology Reinvention", "Digital transformation initiative"),
        ("Blue Wave", "Cloud Migration", "AWS migration project"),
        ("Apex Global", "SAP S/4HANA Enhancement", "ERP system upgrade"),
        ("Apex Global", "Data Analytics Platform", "Building BI infrastructure"),
        ("Meridian Corp", "Customer Experience", "CX improvement program"),
        ("Meridian Corp", "Process Automation", "RPA implementation"),
        ("NovaTech", "AI Integration", "Machine learning integration"),
        ("Quantum Ltd", "Security Compliance", "ISO 27001 certification"),
    ]
    projects = {}
    for client_name, proj_name, desc in projects_data:
        project = create_project(ProjectCreate(
            client_id=clients[client_name].id,
            name=proj_name,
            description=desc,
        ))
        projects[proj_name] = project
    
    # Create steps
    steps_data = [
        ("Technology Reinvention", "Feedback Phase", "Analysis", 1),
        ("Technology Reinvention", "Profile and Insights", "Review", 2),
        ("Technology Reinvention", "Implementation", "Development", 3),
        ("Cloud Migration", "Planning Phase", "Architecture", 1),
        ("Cloud Migration", "Migration", "Execution", 2),
        ("SAP S/4HANA Enhancement", "Discovery", "Assessment", 1),
        ("SAP S/4HANA Enhancement", "Build Phase", "Configuration", 2),
        ("SAP S/4HANA Enhancement", "Testing", "Validation", 3),
        ("Data Analytics Platform", "Requirements", "Gathering", 1),
        ("Data Analytics Platform", "Development", "Integration", 2),
        ("Customer Experience", "Research", "User Studies", 1),
        ("Customer Experience", "Design", "Prototyping", 2),
        ("Process Automation", "Analysis", "Process Mapping", 1),
        ("Process Automation", "Development", "Bot Building", 2),
        ("AI Integration", "Research", "Model Selection", 1),
        ("AI Integration", "Training", "Model Training", 2),
        ("Security Compliance", "Audit", "Gap Analysis", 1),
        ("Security Compliance", "Remediation", "Controls", 2),
    ]
    steps = {}
    for proj_name, phase, stage, order in steps_data:
        step = create_step(StepCreate(
            project_id=projects[proj_name].id,
            phase=phase,
            stage=stage,
            order=order,
        ))
        steps[(proj_name, phase, stage)] = step
    
    # Create current user
    current_user = create_user(UserCreate(
        name="Matthew Hogger",
        role="Solution Architect",
        email="matthew.hogger@company.com",
    ))
    _store["current_user_id"] = current_user.id
    
    # Create tasks assigned to current user
    tasks_data = [
        # From spec: Blue Wave - Technology Reinvention - Profile and Insights - Review
        (("Technology Reinvention", "Profile and Insights", "Review"), "Review", TaskStatus.PENDING),
        # Additional tasks to fill worklist
        (("Technology Reinvention", "Feedback Phase", "Analysis"), "Review", TaskStatus.COMPLETED),
        (("Technology Reinvention", "Implementation", "Development"), "Approval", TaskStatus.INPUT_REQUIRED),
        (("Cloud Migration", "Planning Phase", "Architecture"), "Review", TaskStatus.PENDING),
        (("Cloud Migration", "Migration", "Execution"), "Implementation Review", TaskStatus.IN_PROGRESS),
        (("SAP S/4HANA Enhancement", "Discovery", "Assessment"), "Review", TaskStatus.COMPLETED),
        (("SAP S/4HANA Enhancement", "Build Phase", "Configuration"), "Approval", TaskStatus.PENDING),
        (("SAP S/4HANA Enhancement", "Testing", "Validation"), "Performance Testing", TaskStatus.INPUT_REQUIRED),
        (("Data Analytics Platform", "Requirements", "Gathering"), "Review", TaskStatus.COMPLETED),
        (("Data Analytics Platform", "Development", "Integration"), "Security Patching", TaskStatus.PENDING),
        (("Customer Experience", "Research", "User Studies"), "Review", TaskStatus.COMPLETED),
        (("Customer Experience", "Design", "Prototyping"), "Approval", TaskStatus.PENDING),
        (("Process Automation", "Analysis", "Process Mapping"), "Review", TaskStatus.INPUT_REQUIRED),
        (("Process Automation", "Development", "Bot Building"), "Implementation Review", TaskStatus.IN_PROGRESS),
        (("AI Integration", "Research", "Model Selection"), "Review", TaskStatus.PENDING),
        (("AI Integration", "Training", "Model Training"), "Performance Testing", TaskStatus.PENDING),
        (("Security Compliance", "Audit", "Gap Analysis"), "Security Patching", TaskStatus.COMPLETED),
        (("Security Compliance", "Remediation", "Controls"), "Approval", TaskStatus.INPUT_REQUIRED),
    ]
    
    base_date = _now()
    for i, (step_key, task_type, status) in enumerate(tasks_data):
        proj_name, phase, stage = step_key
        step = steps.get((proj_name, phase, stage))
        if step:
            create_task(TaskCreate(
                step_id=step.id,
                assigned_to=current_user.id,
                task_type=task_type,
                status=status,
                due_date=base_date + timedelta(days=i + 1),
            ))
    
    # Create recent chats
    chats_data = [
        ("Technology Reinvention Discussion", projects["Technology Reinvention"].id),
        ("SAP Enhancement Updates", projects["SAP S/4HANA Enhancement"].id),
        ("Cloud Migration Planning", projects["Cloud Migration"].id),
        ("Security Review", projects["Security Compliance"].id),
        ("AI Project Kickoff", projects["AI Integration"].id),
    ]
    for title, proj_id in chats_data:
        chat = create_chat(ChatCreate(title=title, project_id=proj_id))
        # Update chat with mock last message
        chat_updated = chat.model_copy(update={"last_message": f"Latest update on {title}"})
        _store["chats"][chat.id] = chat_updated


# Run seed on module load
_seed()
