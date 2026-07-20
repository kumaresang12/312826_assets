"""In-memory data store and CRUD operations for Worklist API."""
import uuid
from typing import Optional
from src.schemas import (
    Client, Project, Step, WorklistTask, TaskStatus,
    ClientGroup, ProjectGroup, WorklistTaskUpdate
)

_store: dict = {
    "clients": {},
    "projects": {},
    "steps": {},
    "tasks": {},
}


def _seed() -> None:
    """Seed initial data - idempotent."""
    if _store["clients"]:
        return

    # Clients
    clients_data = [
        ("Blue Wave", "c1"),
        ("Apex Global", "c2"),
        ("Meridian Corp", "c3"),
        ("NovaTech", "c4"),
        ("Quantum Ltd", "c5"),
    ]
    
    for name, cid in clients_data:
        _store["clients"][cid] = Client(id=cid, name=name)

    # Projects
    projects_data = [
        ("Technology Reinvention", "p1", "c1"),
        ("SAP S/4HANA Enhancement", "p2", "c1"),
        ("SAP S/4HANA Optimization", "p3", "c2"),
        ("SAP S/4HANA Future", "p4", "c2"),
        ("SAP S/4HANA Maintenance", "p5", "c3"),
        ("SAP S/4HANA Documentation", "p6", "c3"),
        ("SAP S/4HANA Security", "p7", "c4"),
        ("SAP S/4HANA Improvement", "p8", "c5"),
    ]
    
    for name, pid, cid in projects_data:
        _store["projects"][pid] = Project(id=pid, name=name, client_id=cid)

    # Steps
    steps_data = [
        ("Profile and Insights", "s1", "p1"),
        ("Strategy Development", "s2", "p1"),
        ("Feedback Phase / Analysis", "s3", "p2"),
        ("Implementation Review", "s4", "p2"),
        ("Post-Implementation / Review", "s5", "p3"),
        ("Performance Testing", "s6", "p3"),
        ("Strategic Phase / Future Planning", "s7", "p4"),
        ("Maintenance Phase / Updates", "s8", "p5"),
        ("Security Patching", "s9", "p5"),
        ("Final Phase / Documentation", "s10", "p6"),
        ("Audit Phase / Compliance Check", "s11", "p7"),
        ("Vulnerability Assessment", "s12", "p7"),
        ("Maintenance Phase / User Feedback", "s13", "p8"),
        ("UX Enhancement", "s14", "p8"),
    ]
    
    for name, sid, pid in steps_data:
        _store["steps"][sid] = Step(id=sid, name=name, project_id=pid)

    # Tasks (worklist items)
    tasks_data = [
        # Blue Wave - Technology Reinvention
        ("t1", "c1", "Blue Wave", "p1", "Technology Reinvention", "s1", "Profile and Insights", "Review", TaskStatus.REVIEW, False),
        ("t2", "c1", "Blue Wave", "p1", "Technology Reinvention", "s1", "Profile and Insights", "Approval", TaskStatus.APPROVAL, True),
        ("t3", "c1", "Blue Wave", "p1", "Technology Reinvention", "s2", "Strategy Development", "Input Required", TaskStatus.INPUT_REQUIRED, False),
        # Blue Wave - SAP S/4HANA Enhancement
        ("t4", "c1", "Blue Wave", "p2", "SAP S/4HANA Enhancement", "s3", "Feedback Phase / Analysis", "Approval", TaskStatus.APPROVAL, True),
        ("t5", "c1", "Blue Wave", "p2", "SAP S/4HANA Enhancement", "s4", "Implementation Review", "Review", TaskStatus.REVIEW, False),
        # Apex Global - SAP S/4HANA Optimization
        ("t6", "c2", "Apex Global", "p3", "SAP S/4HANA Optimization", "s5", "Post-Implementation / Review", "Input Required", TaskStatus.INPUT_REQUIRED, False),
        ("t7", "c2", "Apex Global", "p3", "SAP S/4HANA Optimization", "s6", "Performance Testing", "Review", TaskStatus.REVIEW, False),
        # Apex Global - SAP S/4HANA Future
        ("t8", "c2", "Apex Global", "p4", "SAP S/4HANA Future", "s7", "Strategic Phase / Future Planning", "Input Required", TaskStatus.INPUT_REQUIRED, False),
        # Meridian Corp - SAP S/4HANA Maintenance
        ("t9", "c3", "Meridian Corp", "p5", "SAP S/4HANA Maintenance", "s8", "Maintenance Phase / Updates", "Approval", TaskStatus.APPROVAL, False),
        ("t10", "c3", "Meridian Corp", "p5", "SAP S/4HANA Maintenance", "s9", "Security Patching", "Input Required", TaskStatus.INPUT_REQUIRED, False),
        # Meridian Corp - SAP S/4HANA Documentation  
        ("t11", "c3", "Meridian Corp", "p6", "SAP S/4HANA Documentation", "s10", "Final Phase / Documentation", "Input Required", TaskStatus.INPUT_REQUIRED, False),
        # NovaTech - SAP S/4HANA Security
        ("t12", "c4", "NovaTech", "p7", "SAP S/4HANA Security", "s11", "Audit Phase / Compliance Check", "Input Required", TaskStatus.INPUT_REQUIRED, True),
        ("t13", "c4", "NovaTech", "p7", "SAP S/4HANA Security", "s12", "Vulnerability Assessment", "Review", TaskStatus.REVIEW, False),
        # Quantum Ltd - SAP S/4HANA Improvement
        ("t14", "c5", "Quantum Ltd", "p8", "SAP S/4HANA Improvement", "s13", "Maintenance Phase / User Feedback", "Review", TaskStatus.REVIEW, False),
        ("t15", "c5", "Quantum Ltd", "p8", "SAP S/4HANA Improvement", "s14", "UX Enhancement", "Approval", TaskStatus.APPROVAL, False),
    ]
    
    for tid, cid, cname, pid, pname, sid, sname, ttype, status, completed in tasks_data:
        _store["tasks"][tid] = WorklistTask(
            id=tid,
            client_id=cid,
            client_name=cname,
            project_id=pid,
            project_name=pname,
            step_id=sid,
            step_name=sname,
            task_type=ttype,
            status=status,
            completed=completed,
        )


def get_all_tasks(
    client_id: Optional[str] = None,
    project_id: Optional[str] = None,
    status: Optional[TaskStatus] = None,
    search: Optional[str] = None,
) -> list[WorklistTask]:
    """Get all tasks with optional filters."""
    tasks = list(_store["tasks"].values())
    
    if client_id:
        tasks = [t for t in tasks if t.client_id == client_id]
    if project_id:
        tasks = [t for t in tasks if t.project_id == project_id]
    if status:
        tasks = [t for t in tasks if t.status == status]
    if search:
        search_lower = search.lower()
        tasks = [t for t in tasks if (
            search_lower in t.client_name.lower() or
            search_lower in t.project_name.lower() or
            search_lower in t.step_name.lower()
        )]
    
    return tasks


def get_task(task_id: str) -> Optional[WorklistTask]:
    """Get a single task by ID."""
    return _store["tasks"].get(task_id)


def update_task(task_id: str, data: WorklistTaskUpdate) -> Optional[WorklistTask]:
    """Update a task."""
    task = _store["tasks"].get(task_id)
    if not task:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    updated_task = task.model_copy(update=update_data)
    _store["tasks"][task_id] = updated_task
    return updated_task


def get_grouped_tasks(
    client_ids: Optional[list[str]] = None,
    project_ids: Optional[list[str]] = None,
    statuses: Optional[list[TaskStatus]] = None,
    search: Optional[str] = None,
) -> list[ClientGroup]:
    """Get tasks grouped by client and project."""
    tasks = list(_store["tasks"].values())
    
    # Apply filters
    if client_ids:
        tasks = [t for t in tasks if t.client_id in client_ids]
    if project_ids:
        tasks = [t for t in tasks if t.project_id in project_ids]
    if statuses:
        tasks = [t for t in tasks if t.status in statuses]
    if search:
        search_lower = search.lower()
        tasks = [t for t in tasks if (
            search_lower in t.client_name.lower() or
            search_lower in t.project_name.lower() or
            search_lower in t.step_name.lower()
        )]
    
    # Group by client
    client_map: dict[str, dict] = {}
    for task in tasks:
        if task.client_id not in client_map:
            client_map[task.client_id] = {
                "client_id": task.client_id,
                "client_name": task.client_name,
                "projects": {},
            }
        
        client_data = client_map[task.client_id]
        if task.project_id not in client_data["projects"]:
            client_data["projects"][task.project_id] = {
                "project_id": task.project_id,
                "project_name": task.project_name,
                "tasks": [],
            }
        
        client_data["projects"][task.project_id]["tasks"].append(task)
    
    # Build result
    result = []
    for client_data in client_map.values():
        projects = []
        for proj_data in client_data["projects"].values():
            proj_tasks = proj_data["tasks"]
            # Count unique steps
            step_ids = set(t.step_id for t in proj_tasks)
            projects.append(ProjectGroup(
                project_id=proj_data["project_id"],
                project_name=proj_data["project_name"],
                step_count=len(step_ids),
                task_count=len(proj_tasks),
                tasks=proj_tasks,
            ))
        
        result.append(ClientGroup(
            client_id=client_data["client_id"],
            client_name=client_data["client_name"],
            project_count=len(projects),
            task_count=sum(p.task_count for p in projects),
            projects=projects,
        ))
    
    return result


def get_all_clients() -> list[Client]:
    """Get all clients."""
    return list(_store["clients"].values())


def get_all_projects() -> list[Project]:
    """Get all projects."""
    return list(_store["projects"].values())


# Seed on module load
_seed()
