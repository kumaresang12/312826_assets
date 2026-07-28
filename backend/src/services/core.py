from __future__ import annotations

from datetime import datetime, timezone
from uuid import uuid4

from src.schemas import (
    Client,
    ClientGroup,
    FlatWorklistResponse,
    Project,
    ProjectGroup,
    Step,
    StepGroup,
    Task,
    TaskCreate,
    TaskStatus,
    User,
    WorklistFilterRequest,
    WorklistResponse,
    WorklistTask,
)

_store: dict[str, dict[str, object]] = {
    "users": {},
    "clients": {},
    "projects": {},
    "steps": {},
    "tasks": {},
}


def _new_id() -> str:
    return str(uuid4())


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _seed() -> None:
    if _store["clients"]:
        return

    user = User(
        id=_new_id(),
        name="Matthew Hogger",
        role="Solution Architect",
        email="matthew.hogger@accenture.com",
    )
    _store["users"][user.id] = user

    data = [
        (
            "Blue Wave",
            [
                (
                    "Technology Reinvention",
                    [
                        ("Profile and Insights", "Review", TaskStatus.MARK_AS_COMPLETED),
                        ("Profile and Insights", "Approval", TaskStatus.COMPLETED),
                        ("Strategy Development", "Input Required", TaskStatus.MARK_AS_COMPLETED),
                    ],
                ),
                (
                    "SAP S/4HANA Enhancement",
                    [
                        ("Feedback Phase / Analysis", "Approval", TaskStatus.COMPLETED),
                        ("Implementation Review", "Review", TaskStatus.MARK_AS_COMPLETED),
                    ],
                ),
            ],
        ),
        (
            "Apex Global",
            [
                (
                    "SAP S/4HANA Optimization",
                    [
                        ("Post-Implementation / Review", "Input Required", TaskStatus.MARK_AS_COMPLETED),
                        ("Performance Testing", "Review", TaskStatus.MARK_AS_COMPLETED),
                    ],
                ),
                (
                    "SAP S/4HANA Future",
                    [("Strategic Phase / Future Planning", "Input Required", TaskStatus.MARK_AS_COMPLETED)],
                ),
            ],
        ),
        (
            "Meridian Corp",
            [
                (
                    "SAP S/4HANA Maintenance",
                    [
                        ("Maintenance Phase / Updates", "Approval", TaskStatus.MARK_AS_COMPLETED),
                        ("Security Patching", "Input Required", TaskStatus.MARK_AS_COMPLETED),
                    ],
                ),
                (
                    "SAP S/4HANA Documentation",
                    [("Final Phase / Documentation", "Input Required", TaskStatus.MARK_AS_COMPLETED)],
                ),
            ],
        ),
        (
            "NovaTech",
            [
                (
                    "SAP S/4HANA Security",
                    [
                        ("Audit Phase / Compliance Check", "Input Required", TaskStatus.COMPLETED),
                        ("Vulnerability Assessment", "Review", TaskStatus.MARK_AS_COMPLETED),
                    ],
                )
            ],
        ),
        (
            "Quantum Ltd",
            [
                (
                    "SAP S/4HANA Improvement",
                    [
                        ("Maintenance Phase / User Feedback", "Review", TaskStatus.MARK_AS_COMPLETED),
                        ("UX Enhancement", "Approval", TaskStatus.MARK_AS_COMPLETED),
                    ],
                )
            ],
        ),
    ]

    for client_name, projects in data:
        client = Client(id=_new_id(), name=client_name)
        _store["clients"][client.id] = client
        for project_name, tasks in projects:
            project = Project(id=_new_id(), client_id=client.id, name=project_name)
            _store["projects"][project.id] = project
            step_by_name: dict[str, Step] = {}
            for step_name, task_name, status in tasks:
                step = step_by_name.get(step_name)
                if step is None:
                    step = Step(id=_new_id(), project_id=project.id, name=step_name)
                    step_by_name[step_name] = step
                    _store["steps"][step.id] = step
                created = _now()
                task = Task(
                    id=_new_id(),
                    step_id=step.id,
                    assigned_user_id=user.id,
                    name=task_name,
                    status=status,
                    created_at=created,
                    updated_at=created,
                )
                _store["tasks"][task.id] = task


def get_profile() -> User:
    return next(iter(_store["users"].values()))  # type: ignore[return-value]


def list_clients() -> list[Client]:
    clients: list[Client] = []
    for client in _store["clients"].values():
        assert isinstance(client, Client)
        projects = [p for p in _store["projects"].values() if isinstance(p, Project) and p.client_id == client.id]
        project_ids = {p.id for p in projects}
        step_ids = {s.id for s in _store["steps"].values() if isinstance(s, Step) and s.project_id in project_ids}
        task_count = sum(1 for t in _store["tasks"].values() if isinstance(t, Task) and t.step_id in step_ids)
        clients.append(client.model_copy(update={"project_count": len(projects), "task_count": task_count}))
    return clients


def get_task(task_id: str) -> Task | None:
    task = _store["tasks"].get(task_id)
    return task if isinstance(task, Task) else None


def create_task(payload: TaskCreate) -> Task | None:
    if payload.step_id not in _store["steps"] or payload.assigned_user_id not in _store["users"]:
        return None
    created = _now()
    task = Task(
        id=_new_id(),
        step_id=payload.step_id,
        assigned_user_id=payload.assigned_user_id,
        name=payload.name,
        status=payload.status,
        created_at=created,
        updated_at=created,
    )
    _store["tasks"][task.id] = task
    return task


def update_task_status(task_id: str, status: TaskStatus) -> Task | None:
    task = get_task(task_id)
    if task is None:
        return None
    updated = task.model_copy(update={"status": status, "updated_at": _now()})
    _store["tasks"][task_id] = updated
    return updated


def _flatten_tasks() -> list[WorklistTask]:
    rows: list[WorklistTask] = []
    for task in _store["tasks"].values():
        assert isinstance(task, Task)
        step = _store["steps"].get(task.step_id)
        if not isinstance(step, Step):
            continue
        project = _store["projects"].get(step.project_id)
        if not isinstance(project, Project):
            continue
        client = _store["clients"].get(project.client_id)
        if not isinstance(client, Client):
            continue
        rows.append(
            WorklistTask(
                id=task.id,
                step_id=step.id,
                step_name=step.name,
                project_id=project.id,
                project_name=project.name,
                client_id=client.id,
                client_name=client.name,
                name=task.name,
                status=task.status,
                created_at=task.created_at,
                updated_at=task.updated_at,
            )
        )
    client_order = {client.id: index for index, client in enumerate(_store["clients"].values()) if isinstance(client, Client)}
    return sorted(rows, key=lambda row: (client_order.get(row.client_id, 999), row.project_name, row.step_name, row.created_at))


def _matches_query(row: WorklistTask, search: str | None) -> bool:
    if not search:
        return True
    needle = search.casefold().strip()
    return any(
        needle in value.casefold()
        for value in (row.client_name, row.project_name, row.step_name, row.name, row.status.value)
    )


def get_worklist(search: str | None = None) -> WorklistResponse:
    rows = [row for row in _flatten_tasks() if _matches_query(row, search)]
    clients: list[ClientGroup] = []
    for client in list_clients():
        client_rows = [row for row in rows if row.client_id == client.id]
        if not client_rows:
            continue
        projects: list[ProjectGroup] = []
        project_ids = list(dict.fromkeys(row.project_id for row in client_rows))
        for project_id in project_ids:
            project = _store["projects"].get(project_id)
            if not isinstance(project, Project):
                continue
            project_rows = [row for row in client_rows if row.project_id == project_id]
            steps: list[StepGroup] = []
            step_ids = list(dict.fromkeys(row.step_id for row in project_rows))
            for step_id in step_ids:
                step = _store["steps"].get(step_id)
                if not isinstance(step, Step):
                    continue
                tasks = [task for task in (get_task(row.id) for row in project_rows if row.step_id == step_id) if task]
                steps.append(StepGroup(id=step.id, name=step.name, tasks=tasks))
            projects.append(
                ProjectGroup(
                    id=project.id,
                    client_id=client.id,
                    name=project.name,
                    step_count=len(steps),
                    task_count=len(project_rows),
                    steps=steps,
                )
            )
        clients.append(
            ClientGroup(
                id=client.id,
                name=client.name,
                project_count=len(projects),
                task_count=len(client_rows),
                projects=projects,
            )
        )
    return WorklistResponse(clients=clients, total_tasks=len(rows), total_clients=len(clients))


def search_worklist(search: str, page: int = 1, page_size: int = 10) -> FlatWorklistResponse:
    rows = [row for row in _flatten_tasks() if _matches_query(row, search)]
    start = (page - 1) * page_size
    return FlatWorklistResponse(tasks=rows[start : start + page_size], total=len(rows), page=page, page_size=page_size)


def filter_worklist(payload: WorklistFilterRequest) -> FlatWorklistResponse:
    rows = _flatten_tasks()
    if payload.clients:
        rows = [row for row in rows if row.client_name in payload.clients or row.client_id in payload.clients]
    if payload.projects:
        rows = [row for row in rows if row.project_name in payload.projects or row.project_id in payload.projects]
    if payload.steps:
        rows = [row for row in rows if row.step_name in payload.steps or row.step_id in payload.steps]
    if payload.tasks:
        rows = [row for row in rows if row.name in payload.tasks or row.id in payload.tasks]
    if payload.statuses:
        rows = [row for row in rows if row.status in payload.statuses]
    start = (payload.page - 1) * payload.page_size
    return FlatWorklistResponse(
        tasks=rows[start : start + payload.page_size],
        total=len(rows),
        page=payload.page,
        page_size=payload.page_size,
    )


def list_steps() -> list[Step]:
    return [step for step in _store["steps"].values() if isinstance(step, Step)]


_seed()
