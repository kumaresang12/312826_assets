import uuid
from typing import Dict, List, Optional
from src.schemas import (
    Task, TaskCreate, TaskUpdate, TaskStatus,
    Client, ClientWithCounts, Project, ProjectWithCounts, Step
)

# In-memory store
_store: Dict[str, Dict] = {
    "clients": {},
    "projects": {},
    "steps": {},
    "tasks": {},
}


def _seed():
    """Seed the in-memory store with sample data."""
    if _store["clients"]:
        return  # Already seeded

    # Clients
    clients_data = [
        ("Blue Wave", "client-1"),
        ("Apex Global", "client-2"),
        ("Meridian Corp", "client-3"),
        ("NovaTech", "client-4"),
        ("Quantum Ltd", "client-5"),
    ]
    for name, cid in clients_data:
        _store["clients"][cid] = {"id": cid, "name": name}

    # Projects
    projects_data = [
        # Blue Wave projects
        ("Technology Reinvention", "proj-1", "client-1"),
        ("SAP S/4HANA Enhancement", "proj-2", "client-1"),
        # Apex Global projects
        ("SAP S/4HANA Optimization", "proj-3", "client-2"),
        ("SAP S/4HANA Future", "proj-4", "client-2"),
        # Meridian Corp projects
        ("SAP S/4HANA Maintenance", "proj-5", "client-3"),
        ("SAP S/4HANA Documentation", "proj-6", "client-3"),
        # NovaTech projects
        ("SAP S/4HANA Security", "proj-7", "client-4"),
        # Quantum Ltd projects
        ("SAP S/4HANA Improvement", "proj-8", "client-5"),
    ]
    for name, pid, cid in projects_data:
        _store["projects"][pid] = {"id": pid, "name": name, "client_id": cid}

    # Steps
    steps_data = [
        # Technology Reinvention steps
        ("Profile and Insights", "step-1", "proj-1"),
        ("Strategy Development", "step-2", "proj-1"),
        # SAP S/4HANA Enhancement steps
        ("Feedback Phase / Analysis", "step-3", "proj-2"),
        ("Implementation Review", "step-4", "proj-2"),
        # SAP S/4HANA Optimization steps
        ("Post-Implementation / Review", "step-5", "proj-3"),
        ("Performance Testing", "step-6", "proj-3"),
        # SAP S/4HANA Future steps
        ("Strategic Phase / Future Planning", "step-7", "proj-4"),
        # SAP S/4HANA Maintenance steps
        ("Maintenance Phase / Updates", "step-8", "proj-5"),
        ("Security Patching", "step-9", "proj-5"),
        # SAP S/4HANA Documentation steps
        ("Final Phase / Documentation", "step-10", "proj-6"),
        # SAP S/4HANA Security steps
        ("Audit Phase / Compliance Check", "step-11", "proj-7"),
        ("Vulnerability Assessment", "step-12", "proj-7"),
        # SAP S/4HANA Improvement steps
        ("Maintenance Phase / User Feedback", "step-13", "proj-8"),
        ("UX Enhancement", "step-14", "proj-8"),
    ]
    for name, sid, pid in steps_data:
        _store["steps"][sid] = {"id": sid, "name": name, "project_id": pid}

    # Tasks
    tasks_data = [
        # Technology Reinvention - Profile and Insights
        ("Review", "task-1", "step-1", TaskStatus.Review),
        # Technology Reinvention - Profile and Insights (2nd task)
        ("Approval", "task-2", "step-1", TaskStatus.Completed),
        # Technology Reinvention - Strategy Development
        ("Input Required", "task-3", "step-2", TaskStatus.InputRequired),
        # SAP S/4HANA Enhancement - Feedback Phase / Analysis
        ("Implementation Review", "task-4", "step-3", TaskStatus.Completed),
        # SAP S/4HANA Enhancement - Implementation Review
        ("Review", "task-5", "step-4", TaskStatus.Review),
        # SAP S/4HANA Optimization - Post-Implementation / Review
        ("Input Required", "task-6", "step-5", TaskStatus.InputRequired),
        # SAP S/4HANA Optimization - Performance Testing
        ("Review", "task-7", "step-6", TaskStatus.Review),
        # SAP S/4HANA Future - Strategic Phase / Future Planning
        ("Input Required", "task-8", "step-7", TaskStatus.InputRequired),
        # SAP S/4HANA Maintenance - Maintenance Phase / Updates
        ("Approval", "task-9", "step-8", TaskStatus.Approval),
        # SAP S/4HANA Maintenance - Security Patching
        ("Input Required", "task-10", "step-9", TaskStatus.InputRequired),
        # SAP S/4HANA Documentation - Final Phase / Documentation
        ("Input Required", "task-11", "step-10", TaskStatus.InputRequired),
        # SAP S/4HANA Security - Audit Phase / Compliance Check
        ("Input Required", "task-12", "step-11", TaskStatus.Completed),
        # SAP S/4HANA Security - Vulnerability Assessment
        ("Review", "task-13", "step-12", TaskStatus.Review),
        # SAP S/4HANA Improvement - Maintenance Phase / User Feedback
        ("Review", "task-14", "step-13", TaskStatus.Review),
        # SAP S/4HANA Improvement - UX Enhancement
        ("Approval", "task-15", "step-14", TaskStatus.Approval),
    ]
    for name, tid, sid, status in tasks_data:
        _store["tasks"][tid] = {
            "id": tid,
            "name": name,
            "step_id": sid,
            "status": status,
            "due_date": None,
        }


# Seed on module load
_seed()


def _get_task_full(task_data: dict) -> Task:
    """Convert raw task data to full Task with denormalized names."""
    step = _store["steps"].get(task_data["step_id"], {})
    project = _store["projects"].get(step.get("project_id", ""), {})
    client = _store["clients"].get(project.get("client_id", ""), {})
    return Task(
        id=task_data["id"],
        name=task_data["name"],
        client_id=client.get("id", ""),
        client_name=client.get("name", ""),
        project_id=project.get("id", ""),
        project_name=project.get("name", ""),
        step_id=step.get("id", ""),
        step_name=step.get("name", ""),
        status=task_data["status"],
        due_date=task_data.get("due_date"),
    )


def get_tasks(
    search: Optional[str] = None,
    client_ids: Optional[List[str]] = None,
    project_ids: Optional[List[str]] = None,
    statuses: Optional[List[TaskStatus]] = None,
    page: int = 1,
    per_page: int = 10,
) -> tuple[List[Task], int]:
    """Get paginated tasks with optional filters."""
    tasks = []
    for task_data in _store["tasks"].values():
        task = _get_task_full(task_data)
        
        # Apply filters
        if search:
            search_lower = search.lower()
            if not (
                search_lower in task.name.lower()
                or search_lower in task.client_name.lower()
                or search_lower in task.project_name.lower()
                or search_lower in task.step_name.lower()
            ):
                continue
        
        if client_ids and task.client_id not in client_ids:
            continue
        
        if project_ids and task.project_id not in project_ids:
            continue
        
        if statuses and task.status not in statuses:
            continue
        
        tasks.append(task)
    
    # Sort by client name, then project name, then step name
    tasks.sort(key=lambda t: (t.client_name, t.project_name, t.step_name))
    
    total = len(tasks)
    start = (page - 1) * per_page
    end = start + per_page
    return tasks[start:end], total


def get_task(task_id: str) -> Optional[Task]:
    """Get a single task by ID."""
    task_data = _store["tasks"].get(task_id)
    if not task_data:
        return None
    return _get_task_full(task_data)


def update_task(task_id: str, data: TaskUpdate) -> Optional[Task]:
    """Update a task."""
    task_data = _store["tasks"].get(task_id)
    if not task_data:
        return None
    
    if data.name is not None:
        task_data["name"] = data.name
    if data.status is not None:
        task_data["status"] = data.status
    if data.due_date is not None:
        task_data["due_date"] = data.due_date
    
    return _get_task_full(task_data)


def get_clients() -> List[Client]:
    """Get all clients."""
    return [Client(**c) for c in _store["clients"].values()]


def get_clients_grouped() -> List[ClientWithCounts]:
    """Get all clients with project and task counts."""
    clients = []
    for client_data in _store["clients"].values():
        project_count = sum(
            1 for p in _store["projects"].values()
            if p["client_id"] == client_data["id"]
        )
        task_count = 0
        for project in _store["projects"].values():
            if project["client_id"] == client_data["id"]:
                for step in _store["steps"].values():
                    if step["project_id"] == project["id"]:
                        task_count += sum(
                            1 for t in _store["tasks"].values()
                            if t["step_id"] == step["id"]
                        )
        clients.append(ClientWithCounts(
            id=client_data["id"],
            name=client_data["name"],
            project_count=project_count,
            task_count=task_count,
        ))
    return sorted(clients, key=lambda c: c.name)


def get_client_projects(client_id: str) -> List[ProjectWithCounts]:
    """Get projects for a client with step and task counts."""
    projects = []
    for project_data in _store["projects"].values():
        if project_data["client_id"] != client_id:
            continue
        
        step_count = sum(
            1 for s in _store["steps"].values()
            if s["project_id"] == project_data["id"]
        )
        task_count = 0
        for step in _store["steps"].values():
            if step["project_id"] == project_data["id"]:
                task_count += sum(
                    1 for t in _store["tasks"].values()
                    if t["step_id"] == step["id"]
                )
        
        projects.append(ProjectWithCounts(
            id=project_data["id"],
            name=project_data["name"],
            client_id=project_data["client_id"],
            step_count=step_count,
            task_count=task_count,
        ))
    return sorted(projects, key=lambda p: p.name)


def get_project_tasks(project_id: str) -> List[Task]:
    """Get all tasks for a project."""
    tasks = []
    project_step_ids = [
        s["id"] for s in _store["steps"].values()
        if s["project_id"] == project_id
    ]
    for task_data in _store["tasks"].values():
        if task_data["step_id"] in project_step_ids:
            tasks.append(_get_task_full(task_data))
    return sorted(tasks, key=lambda t: t.step_name)


def get_projects() -> List[Project]:
    """Get all projects."""
    return [Project(**p) for p in _store["projects"].values()]
