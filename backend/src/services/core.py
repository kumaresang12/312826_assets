"""In-memory store and CRUD operations for AIRE Worklist."""

import uuid
from datetime import datetime, timezone
from typing import Optional

from src.schemas import (
    ClientBase,
    FilterOptions,
    PaginationInfo,
    ProjectBase,
    StatusUpdateResponse,
    StepInfo,
    TaskInfo,
    TaskStatus,
    UserBase,
    WorklistItem,
    WorklistResponse,
)

# In-memory store
_store: dict = {
    "clients": {},
    "projects": {},
    "tasks": {},
    "users": {},
}


def _seed() -> None:
    """Seed the store with initial data. Idempotent."""
    if _store["clients"]:
        return

    # Create clients
    clients = [
        {"id": "client-001", "name": "Blue Wave"},
        {"id": "client-002", "name": "Apex Global"},
        {"id": "client-003", "name": "Meridian Corp"},
    ]
    for c in clients:
        _store["clients"][c["id"]] = c

    # Create users
    users = [
        {"id": "user-001", "name": "Matthew Hogger", "role": "Solution Architect"},
    ]
    for u in users:
        _store["users"][u["id"]] = u

    # Create projects
    projects = [
        {"id": "project-001", "clientId": "client-001", "name": "Technology Reinvention"},
        {"id": "project-002", "clientId": "client-001", "name": "SAP S/4HANA Enhancement"},
        {"id": "project-003", "clientId": "client-002", "name": "SAP S/4HANA Optimization"},
        {"id": "project-004", "clientId": "client-002", "name": "SAP S/4HANA Future"},
        {"id": "project-005", "clientId": "client-003", "name": "SAP S/4HANA Maintenance"},
    ]
    for p in projects:
        _store["projects"][p["id"]] = p

    # Create tasks - matching the Figma design data exactly
    now = datetime.now(timezone.utc)
    tasks = [
        {
            "id": str(uuid.uuid4()),
            "clientId": "client-001",
            "projectId": "project-001",
            "step": {"phase": "Profile and Insights", "name": "Review"},
            "task": {"id": "task-001", "name": "Review", "description": "Complete profile and insights review"},
            "status": TaskStatus.REVIEW,
            "assigneeId": "user-001",
            "dueDate": datetime(2026, 1, 20, tzinfo=timezone.utc),
            "createdAt": datetime(2026, 1, 10, tzinfo=timezone.utc),
            "updatedAt": now,
        },
        {
            "id": str(uuid.uuid4()),
            "clientId": "client-001",
            "projectId": "project-001",
            "step": {"phase": "Profile and Insights", "name": "Approval"},
            "task": {"id": "task-002", "name": "Approval", "description": "Approve profile and insights"},
            "status": TaskStatus.APPROVAL,
            "assigneeId": "user-001",
            "dueDate": datetime(2026, 1, 22, tzinfo=timezone.utc),
            "createdAt": datetime(2026, 1, 11, tzinfo=timezone.utc),
            "updatedAt": now,
        },
        {
            "id": str(uuid.uuid4()),
            "clientId": "client-001",
            "projectId": "project-001",
            "step": {"phase": "Strategy Development", "name": "Input Required"},
            "task": {"id": "task-003", "name": "Input Required", "description": "Provide strategy input"},
            "status": TaskStatus.INPUT_REQUIRED,
            "assigneeId": "user-001",
            "dueDate": datetime(2026, 1, 25, tzinfo=timezone.utc),
            "createdAt": datetime(2026, 1, 12, tzinfo=timezone.utc),
            "updatedAt": now,
        },
        {
            "id": str(uuid.uuid4()),
            "clientId": "client-001",
            "projectId": "project-002",
            "step": {"phase": "Feedback Phase / Analysis", "name": "Approval"},
            "task": {"id": "task-004", "name": "Approval", "description": "Approve feedback analysis"},
            "status": TaskStatus.APPROVAL,
            "assigneeId": "user-001",
            "dueDate": datetime(2026, 1, 28, tzinfo=timezone.utc),
            "createdAt": datetime(2026, 1, 13, tzinfo=timezone.utc),
            "updatedAt": now,
        },
        {
            "id": str(uuid.uuid4()),
            "clientId": "client-001",
            "projectId": "project-002",
            "step": {"phase": "Implementation Review", "name": "Review"},
            "task": {"id": "task-005", "name": "Implementation Review", "description": "Review implementation"},
            "status": TaskStatus.REVIEW,
            "assigneeId": "user-001",
            "dueDate": datetime(2026, 1, 30, tzinfo=timezone.utc),
            "createdAt": datetime(2026, 1, 14, tzinfo=timezone.utc),
            "updatedAt": now,
        },
        {
            "id": str(uuid.uuid4()),
            "clientId": "client-002",
            "projectId": "project-003",
            "step": {"phase": "Post-Implementation / Review", "name": "Input Required"},
            "task": {"id": "task-006", "name": "Input Required", "description": "Provide post-implementation input"},
            "status": TaskStatus.INPUT_REQUIRED,
            "assigneeId": "user-001",
            "dueDate": datetime(2026, 2, 1, tzinfo=timezone.utc),
            "createdAt": datetime(2026, 1, 15, tzinfo=timezone.utc),
            "updatedAt": now,
        },
        {
            "id": str(uuid.uuid4()),
            "clientId": "client-002",
            "projectId": "project-003",
            "step": {"phase": "Performance Testing", "name": "Review"},
            "task": {"id": "task-007", "name": "Performance Testing", "description": "Review performance tests"},
            "status": TaskStatus.REVIEW,
            "assigneeId": "user-001",
            "dueDate": datetime(2026, 2, 3, tzinfo=timezone.utc),
            "createdAt": datetime(2026, 1, 16, tzinfo=timezone.utc),
            "updatedAt": now,
        },
        {
            "id": str(uuid.uuid4()),
            "clientId": "client-002",
            "projectId": "project-004",
            "step": {"phase": "Strategic Phase / Future Planning", "name": "Input Required"},
            "task": {"id": "task-008", "name": "Input Required", "description": "Provide strategic planning input"},
            "status": TaskStatus.INPUT_REQUIRED,
            "assigneeId": "user-001",
            "dueDate": datetime(2026, 2, 5, tzinfo=timezone.utc),
            "createdAt": datetime(2026, 1, 17, tzinfo=timezone.utc),
            "updatedAt": now,
        },
        {
            "id": str(uuid.uuid4()),
            "clientId": "client-003",
            "projectId": "project-005",
            "step": {"phase": "Maintenance Phase / Updates", "name": "Approval"},
            "task": {"id": "task-009", "name": "Approval", "description": "Approve maintenance updates"},
            "status": TaskStatus.APPROVAL,
            "assigneeId": "user-001",
            "dueDate": datetime(2026, 2, 7, tzinfo=timezone.utc),
            "createdAt": datetime(2026, 1, 18, tzinfo=timezone.utc),
            "updatedAt": now,
        },
        {
            "id": str(uuid.uuid4()),
            "clientId": "client-003",
            "projectId": "project-005",
            "step": {"phase": "Security Patching", "name": "Input Required"},
            "task": {"id": "task-010", "name": "Security Patching", "description": "Provide security patch input"},
            "status": TaskStatus.INPUT_REQUIRED,
            "assigneeId": "user-001",
            "dueDate": datetime(2026, 2, 10, tzinfo=timezone.utc),
            "createdAt": datetime(2026, 1, 19, tzinfo=timezone.utc),
            "updatedAt": now,
        },
        # Additional tasks to make 15 total for pagination testing
        {
            "id": str(uuid.uuid4()),
            "clientId": "client-001",
            "projectId": "project-001",
            "step": {"phase": "Documentation", "name": "Review"},
            "task": {"id": "task-011", "name": "Documentation Review", "description": "Review project documentation"},
            "status": TaskStatus.REVIEW,
            "assigneeId": "user-001",
            "dueDate": datetime(2026, 2, 12, tzinfo=timezone.utc),
            "createdAt": datetime(2026, 1, 20, tzinfo=timezone.utc),
            "updatedAt": now,
        },
        {
            "id": str(uuid.uuid4()),
            "clientId": "client-002",
            "projectId": "project-003",
            "step": {"phase": "Quality Assurance", "name": "Approval"},
            "task": {"id": "task-012", "name": "QA Approval", "description": "Approve QA results"},
            "status": TaskStatus.APPROVAL,
            "assigneeId": "user-001",
            "dueDate": datetime(2026, 2, 14, tzinfo=timezone.utc),
            "createdAt": datetime(2026, 1, 21, tzinfo=timezone.utc),
            "updatedAt": now,
        },
        {
            "id": str(uuid.uuid4()),
            "clientId": "client-003",
            "projectId": "project-005",
            "step": {"phase": "Data Migration", "name": "Input Required"},
            "task": {"id": "task-013", "name": "Data Migration Input", "description": "Provide data migration requirements"},
            "status": TaskStatus.INPUT_REQUIRED,
            "assigneeId": "user-001",
            "dueDate": datetime(2026, 2, 16, tzinfo=timezone.utc),
            "createdAt": datetime(2026, 1, 22, tzinfo=timezone.utc),
            "updatedAt": now,
        },
        {
            "id": str(uuid.uuid4()),
            "clientId": "client-001",
            "projectId": "project-002",
            "step": {"phase": "User Training", "name": "Review"},
            "task": {"id": "task-014", "name": "Training Review", "description": "Review training materials"},
            "status": TaskStatus.REVIEW,
            "assigneeId": "user-001",
            "dueDate": datetime(2026, 2, 18, tzinfo=timezone.utc),
            "createdAt": datetime(2026, 1, 23, tzinfo=timezone.utc),
            "updatedAt": now,
        },
        {
            "id": str(uuid.uuid4()),
            "clientId": "client-002",
            "projectId": "project-004",
            "step": {"phase": "Final Sign-off", "name": "Approval"},
            "task": {"id": "task-015", "name": "Final Sign-off", "description": "Final project approval"},
            "status": TaskStatus.APPROVAL,
            "assigneeId": "user-001",
            "dueDate": datetime(2026, 2, 20, tzinfo=timezone.utc),
            "createdAt": datetime(2026, 1, 24, tzinfo=timezone.utc),
            "updatedAt": now,
        },
    ]
    for t in tasks:
        _store["tasks"][t["id"]] = t


def get_worklist(
    page: int = 1,
    limit: int = 10,
    search: Optional[str] = None,
    status: Optional[list[str]] = None,
    sort_by: str = "createdAt",
    sort_order: str = "desc",
) -> WorklistResponse:
    """Get paginated worklist items."""
    tasks = list(_store["tasks"].values())

    # Filter by search query
    if search:
        search_lower = search.lower()
        filtered_tasks = []
        for t in tasks:
            client = _store["clients"].get(t["clientId"], {})
            project = _store["projects"].get(t["projectId"], {})
            step_name = t["step"]["phase"]
            if (
                search_lower in client.get("name", "").lower()
                or search_lower in project.get("name", "").lower()
                or search_lower in step_name.lower()
            ):
                filtered_tasks.append(t)
        tasks = filtered_tasks

    # Filter by status
    if status:
        tasks = [t for t in tasks if t["status"].value in status]

    # Sort
    reverse = sort_order == "desc"
    if sort_by == "createdAt":
        tasks.sort(key=lambda x: x["createdAt"], reverse=reverse)
    elif sort_by == "dueDate":
        tasks.sort(key=lambda x: x.get("dueDate") or datetime.min.replace(tzinfo=timezone.utc), reverse=reverse)

    # Pagination
    total_results = len(tasks)
    total_pages = max(1, (total_results + limit - 1) // limit)
    start_idx = (page - 1) * limit
    end_idx = start_idx + limit
    paginated_tasks = tasks[start_idx:end_idx]

    # Build response items
    items = []
    for t in paginated_tasks:
        client = _store["clients"].get(t["clientId"], {"id": "", "name": ""})
        project = _store["projects"].get(t["projectId"], {"id": "", "name": ""})
        assignee = _store["users"].get(t["assigneeId"], {"id": "", "name": ""})

        item = WorklistItem(
            id=t["id"],
            client=ClientBase(id=client["id"], name=client["name"]),
            project=ProjectBase(id=project["id"], name=project["name"]),
            step=StepInfo(phase=t["step"]["phase"], name=t["step"]["name"]),
            task=TaskInfo(
                id=t["task"]["id"],
                name=t["task"]["name"],
                description=t["task"]["description"],
            ),
            status=t["status"],
            assignee=UserBase(id=assignee["id"], name=assignee["name"]),
            dueDate=t.get("dueDate"),
            createdAt=t["createdAt"],
            updatedAt=t["updatedAt"],
        )
        items.append(item)

    return WorklistResponse(
        data=items,
        pagination=PaginationInfo(
            currentPage=page,
            totalPages=total_pages,
            totalResults=total_results,
            resultsPerPage=limit,
        ),
    )


def update_task_status(task_id: str, new_status: TaskStatus, user_id: str = "user-001") -> Optional[StatusUpdateResponse]:
    """Update a task's status."""
    if task_id not in _store["tasks"]:
        return None

    now = datetime.now(timezone.utc)
    _store["tasks"][task_id]["status"] = new_status
    _store["tasks"][task_id]["updatedAt"] = now

    return StatusUpdateResponse(
        id=task_id,
        status=new_status,
        updatedAt=now,
        updatedBy=user_id,
    )


def get_task_by_id(task_id: str) -> Optional[dict]:
    """Get a task by ID."""
    return _store["tasks"].get(task_id)


def get_filter_options() -> FilterOptions:
    """Get available filter options."""
    clients = [
        ClientBase(id=c["id"], name=c["name"])
        for c in _store["clients"].values()
    ]
    projects = [
        ProjectBase(id=p["id"], name=p["name"])
        for p in _store["projects"].values()
    ]
    statuses = [s.value for s in TaskStatus]

    return FilterOptions(
        clients=clients,
        statuses=statuses,
        projects=projects,
    )


# Seed on module load
_seed()
