"""Core service module with in-memory storage and CRUD operations."""

import uuid
from typing import Optional
from ..schemas import (
    Client, Project, Step, Task, TaskDetail, TaskStatus,
    GroupedClient, GroupedProject, GroupedTaskItem
)

# In-memory storage
_store: dict = {
    "clients": {},
    "projects": {},
    "steps": {},
    "tasks": {}
}


def _seed():
    """Seed the database with sample data matching the Figma design."""
    if _store["clients"]:
        return  # Already seeded
    
    # Clients
    clients_data = [
        {"name": "Blue Wave"},
        {"name": "Apex Global"},
        {"name": "Meridian Corp"},
        {"name": "NovaTech"},
        {"name": "Quantum Ltd"},
    ]
    
    for c in clients_data:
        client_id = str(uuid.uuid4())
        _store["clients"][client_id] = Client(id=client_id, name=c["name"])
    
    # Helper to get client by name
    def get_client_id(name: str) -> str:
        for cid, client in _store["clients"].items():
            if client.name == name:
                return cid
        return ""
    
    # Projects with their clients
    projects_data = [
        {"name": "Technology Reinvention", "client": "Blue Wave"},
        {"name": "SAP S/4HANA Enhancement", "client": "Blue Wave"},
        {"name": "SAP S/4HANA Optimization", "client": "Apex Global"},
        {"name": "SAP S/4HANA Future", "client": "Apex Global"},
        {"name": "SAP S/4HANA Maintenance", "client": "Meridian Corp"},
        {"name": "SAP S/4HANA Documentation", "client": "Meridian Corp"},
        {"name": "SAP S/4HANA Security", "client": "NovaTech"},
        {"name": "SAP S/4HANA Improvement", "client": "Quantum Ltd"},
    ]
    
    for p in projects_data:
        project_id = str(uuid.uuid4())
        client_id = get_client_id(p["client"])
        _store["projects"][project_id] = Project(
            id=project_id,
            name=p["name"],
            client_id=client_id
        )
    
    # Helper to get project by name
    def get_project_id(name: str) -> str:
        for pid, project in _store["projects"].items():
            if project.name == name:
                return pid
        return ""
    
    # Steps with their projects
    steps_data = [
        {"name": "Profile and Insights", "project": "Technology Reinvention"},
        {"name": "Strategy Development", "project": "Technology Reinvention"},
        {"name": "Feedback Phase / Analysis", "project": "SAP S/4HANA Enhancement"},
        {"name": "Implementation Review", "project": "SAP S/4HANA Enhancement"},
        {"name": "Post-Implementation / Review", "project": "SAP S/4HANA Optimization"},
        {"name": "Performance Testing", "project": "SAP S/4HANA Optimization"},
        {"name": "Strategic Phase / Future Planning", "project": "SAP S/4HANA Future"},
        {"name": "Maintenance Phase / Updates", "project": "SAP S/4HANA Maintenance"},
        {"name": "Security Patching", "project": "SAP S/4HANA Maintenance"},
        {"name": "Final Phase / Documentation", "project": "SAP S/4HANA Documentation"},
        {"name": "Audit Phase / Compliance Check", "project": "SAP S/4HANA Security"},
        {"name": "Vulnerability Assessment", "project": "SAP S/4HANA Security"},
        {"name": "Maintenance Phase / User Feedback", "project": "SAP S/4HANA Improvement"},
        {"name": "UX Enhancement", "project": "SAP S/4HANA Improvement"},
    ]
    
    for s in steps_data:
        step_id = str(uuid.uuid4())
        project_id = get_project_id(s["project"])
        _store["steps"][step_id] = Step(
            id=step_id,
            name=s["name"],
            project_id=project_id
        )
    
    # Helper to get step by name
    def get_step_id(name: str) -> str:
        for sid, step in _store["steps"].items():
            if step.name == name:
                return sid
        return ""
    
    # Tasks with their steps and statuses
    tasks_data = [
        {"name": "Review", "step": "Profile and Insights", "status": TaskStatus.REVIEW, "completed": False},
        {"name": "Approval", "step": "Profile and Insights", "status": TaskStatus.APPROVAL, "completed": True},
        {"name": "Input Required", "step": "Strategy Development", "status": TaskStatus.INPUT_REQUIRED, "completed": False},
        {"name": "Approval", "step": "Feedback Phase / Analysis", "status": TaskStatus.APPROVAL, "completed": True},
        {"name": "Review", "step": "Implementation Review", "status": TaskStatus.REVIEW, "completed": False},
        {"name": "Input Required", "step": "Post-Implementation / Review", "status": TaskStatus.INPUT_REQUIRED, "completed": False},
        {"name": "Review", "step": "Performance Testing", "status": TaskStatus.REVIEW, "completed": False},
        {"name": "Input Required", "step": "Strategic Phase / Future Planning", "status": TaskStatus.INPUT_REQUIRED, "completed": False},
        {"name": "Approval", "step": "Maintenance Phase / Updates", "status": TaskStatus.APPROVAL, "completed": False},
        {"name": "Input Required", "step": "Security Patching", "status": TaskStatus.INPUT_REQUIRED, "completed": False},
        {"name": "Input Required", "step": "Final Phase / Documentation", "status": TaskStatus.INPUT_REQUIRED, "completed": False},
        {"name": "Input Required", "step": "Audit Phase / Compliance Check", "status": TaskStatus.INPUT_REQUIRED, "completed": True},
        {"name": "Review", "step": "Vulnerability Assessment", "status": TaskStatus.REVIEW, "completed": False},
        {"name": "Review", "step": "Maintenance Phase / User Feedback", "status": TaskStatus.REVIEW, "completed": False},
        {"name": "Approval", "step": "UX Enhancement", "status": TaskStatus.APPROVAL, "completed": False},
    ]
    
    for t in tasks_data:
        task_id = str(uuid.uuid4())
        step_id = get_step_id(t["step"])
        _store["tasks"][task_id] = Task(
            id=task_id,
            name=t["name"],
            status=t["status"],
            step_id=step_id,
            completed=t["completed"]
        )


def get_task_detail(task_id: str) -> Optional[TaskDetail]:
    """Get detailed task information with all related entities."""
    task = _store["tasks"].get(task_id)
    if not task:
        return None
    
    step = _store["steps"].get(task.step_id)
    if not step:
        return None
    
    project = _store["projects"].get(step.project_id)
    if not project:
        return None
    
    client = _store["clients"].get(project.client_id)
    if not client:
        return None
    
    return TaskDetail(
        id=task.id,
        name=task.name,
        status=task.status,
        completed=task.completed,
        step_id=step.id,
        step_name=step.name,
        project_id=project.id,
        project_name=project.name,
        client_id=client.id,
        client_name=client.name
    )


def get_all_tasks_detailed() -> list[TaskDetail]:
    """Get all tasks with detailed information."""
    tasks = []
    for task_id in _store["tasks"]:
        detail = get_task_detail(task_id)
        if detail:
            tasks.append(detail)
    return tasks


def filter_tasks(
    tasks: list[TaskDetail],
    search: Optional[str] = None,
    client_ids: Optional[list[str]] = None,
    project_ids: Optional[list[str]] = None,
    task_names: Optional[list[str]] = None
) -> list[TaskDetail]:
    """Filter tasks based on search query and filter criteria."""
    result = tasks
    
    if search:
        search_lower = search.lower()
        result = [
            t for t in result
            if search_lower in t.client_name.lower()
            or search_lower in t.project_name.lower()
            or search_lower in t.step_name.lower()
            or search_lower in t.name.lower()
        ]
    
    if client_ids:
        result = [t for t in result if t.client_id in client_ids]
    
    if project_ids:
        result = [t for t in result if t.project_id in project_ids]
    
    if task_names:
        result = [t for t in result if t.name in task_names]
    
    return result


def paginate_tasks(
    tasks: list[TaskDetail],
    page: int = 1,
    per_page: int = 10
) -> tuple[list[TaskDetail], int]:
    """Paginate tasks and return (paginated_tasks, total_count)."""
    total = len(tasks)
    start = (page - 1) * per_page
    end = start + per_page
    return tasks[start:end], total


def group_tasks_by_client(tasks: list[TaskDetail]) -> list[GroupedClient]:
    """Group tasks by client and project."""
    # Build a nested structure
    clients_map: dict[str, dict] = {}
    
    for task in tasks:
        if task.client_id not in clients_map:
            clients_map[task.client_id] = {
                "client_id": task.client_id,
                "client_name": task.client_name,
                "projects": {}
            }
        
        client = clients_map[task.client_id]
        if task.project_id not in client["projects"]:
            client["projects"][task.project_id] = {
                "project_id": task.project_id,
                "project_name": task.project_name,
                "tasks": []
            }
        
        client["projects"][task.project_id]["tasks"].append(
            GroupedTaskItem(
                step_name=task.step_name,
                task_name=task.name,
                status=task.status,
                completed=task.completed,
                task_id=task.id
            )
        )
    
    # Convert to output format
    result = []
    for client_data in clients_map.values():
        projects = []
        total_tasks = 0
        for project_data in client_data["projects"].values():
            task_list = project_data["tasks"]
            step_names = set(t.step_name for t in task_list)
            projects.append(GroupedProject(
                project_id=project_data["project_id"],
                project_name=project_data["project_name"],
                step_count=len(step_names),
                task_count=len(task_list),
                tasks=task_list
            ))
            total_tasks += len(task_list)
        
        result.append(GroupedClient(
            client_id=client_data["client_id"],
            client_name=client_data["client_name"],
            project_count=len(projects),
            task_count=total_tasks,
            projects=projects
        ))
    
    return result


def mark_task_completed(task_id: str) -> Optional[TaskDetail]:
    """Mark a task as completed."""
    task = _store["tasks"].get(task_id)
    if not task:
        return None
    
    # Update the task
    task.completed = True
    task.status = TaskStatus.COMPLETED
    _store["tasks"][task_id] = task
    
    return get_task_detail(task_id)


def get_all_clients() -> list[Client]:
    """Get all clients."""
    return list(_store["clients"].values())


def get_all_projects() -> list[Project]:
    """Get all projects."""
    return list(_store["projects"].values())


def get_unique_task_names() -> list[str]:
    """Get unique task names."""
    return list(set(t.name for t in _store["tasks"].values()))


# Seed the database on module load
_seed()
