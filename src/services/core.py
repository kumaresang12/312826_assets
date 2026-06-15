"""Core business logic and in-memory CRUD operations."""
import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List

from src.database import get_store
from src.schemas import (
    ProjectCreate, ProjectUpdate,
    TaskCreate, TaskUpdate,
    FavoriteCreate,
    ChatCreate,
)


# Helper functions
def _generate_id() -> str:
    return str(uuid.uuid4())


def _now() -> datetime:
    return datetime.utcnow()


def _get_client_name(store: dict[str, Any], client_id: str) -> str:
    client = store["clients"].get(client_id)
    return client["name"] if client else ""


def _get_project_name(store: dict[str, Any], project_id: str) -> str:
    project = store["projects"].get(project_id)
    return project["name"] if project else ""


def _get_user_name(store: dict[str, Any], user_id: str) -> str:
    user = store["users"].get(user_id)
    return user["name"] if user else ""


def _get_step_name(store: dict[str, Any], step_id: str) -> str:
    step = store["steps"].get(step_id)
    return step["name"] if step else ""


def _get_task_assignees(store: dict[str, Any], task_id: str) -> List[dict]:
    assignees = []
    for assignment in store["task_assignments"].values():
        if assignment["task_id"] == task_id:
            user = store["users"].get(assignment["user_id"])
            if user:
                assignees.append({
                    "user_id": user["id"],
                    "name": user["name"],
                    "email": user["email"],
                    "avatar_url": user.get("avatar_url"),
                })
    return assignees


def _get_project_task_count(store: dict[str, Any], project_id: str) -> int:
    return sum(1 for t in store["tasks"].values() if t["project_id"] == project_id)


def _get_project_member_count(store: dict[str, Any], project_id: str) -> int:
    return sum(1 for m in store["project_members"].values() if m["project_id"] == project_id)


def _get_client_project_count(store: dict[str, Any], client_id: str) -> int:
    return sum(1 for p in store["projects"].values() if p["client_id"] == client_id)


def _get_user_assigned_task_count(store: dict[str, Any], user_id: str) -> int:
    return sum(1 for a in store["task_assignments"].values() 
               if a["user_id"] == user_id and a["status"] == "pending")


def _log_activity(store: dict[str, Any], user_id: str, activity_type: str, 
                  description: str, entity_type: str, entity_id: str) -> None:
    user = store["users"].get(user_id)
    activity = {
        "id": _generate_id(),
        "user_id": user_id,
        "type": activity_type,
        "description": description,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "actor_name": user["name"] if user else "Unknown",
        "actor_avatar_url": user.get("avatar_url") if user else None,
        "created_at": _now(),
    }
    store["activity_logs"][activity["id"]] = activity


# Client operations
def get_clients(store: dict[str, Any], search: Optional[str] = None,
                page: int = 1, page_size: int = 50) -> dict:
    items = list(store["clients"].values())
    
    if search:
        search_lower = search.lower()
        items = [c for c in items if search_lower in c["name"].lower()]
    
    for item in items:
        item["project_count"] = _get_client_project_count(store, item["id"])
    
    items.sort(key=lambda x: x["name"])
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if client:
        client["project_count"] = _get_client_project_count(store, client_id)
    return client


# User operations
def get_team_members(store: dict[str, Any], search: Optional[str] = None,
                     project_id: Optional[str] = None, page: int = 1, 
                     page_size: int = 20) -> dict:
    items = list(store["users"].values())
    
    if project_id:
        member_user_ids = {m["user_id"] for m in store["project_members"].values() 
                          if m["project_id"] == project_id}
        items = [u for u in items if u["id"] in member_user_ids]
    
    if search:
        search_lower = search.lower()
        items = [u for u in items if search_lower in u["name"].lower() or 
                 search_lower in u["email"].lower()]
    
    for item in items:
        item["assigned_task_count"] = _get_user_assigned_task_count(store, item["id"])
    
    items.sort(key=lambda x: x["name"])
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_current_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


# Project operations
def get_projects(store: dict[str, Any], user_id: str, search: Optional[str] = None,
                 client_id: Optional[str] = None, page: int = 1, 
                 page_size: int = 20) -> dict:
    # Get projects user has access to via project_members
    member_project_ids = {m["project_id"] for m in store["project_members"].values() 
                         if m["user_id"] == user_id}
    
    items = [p for p in store["projects"].values() if p["id"] in member_project_ids]
    
    if search:
        search_lower = search.lower()
        items = [p for p in items if search_lower in p["name"].lower()]
    
    if client_id:
        items = [p for p in items if p["client_id"] == client_id]
    
    for item in items:
        item["client_name"] = _get_client_name(store, item["client_id"])
        item["owner_name"] = _get_user_name(store, item["owner_id"])
        item["task_count"] = _get_project_task_count(store, item["id"])
        item["member_count"] = _get_project_member_count(store, item["id"])
    
    items.sort(key=lambda x: x["created_at"], reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def create_project(store: dict[str, Any], data: ProjectCreate, owner_id: str) -> Optional[dict]:
    if not store["clients"].get(data.client_id):
        return None
    
    now = _now()
    project_id = _generate_id()
    
    project = {
        "id": project_id,
        "name": data.name,
        "description": data.description,
        "client_id": data.client_id,
        "owner_id": owner_id,
        "status": data.status,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][project_id] = project
    
    # Create project member for owner
    member_id = _generate_id()
    store["project_members"][member_id] = {
        "id": member_id,
        "project_id": project_id,
        "user_id": owner_id,
        "role": "owner",
        "created_at": now,
    }
    
    _log_activity(store, owner_id, "project_created", 
                  f"Created project '{data.name}'", "project", project_id)
    
    project["client_name"] = _get_client_name(store, data.client_id)
    project["owner_name"] = _get_user_name(store, owner_id)
    project["task_count"] = 0
    project["member_count"] = 1
    
    return project


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if project:
        project["client_name"] = _get_client_name(store, project["client_id"])
        project["owner_name"] = _get_user_name(store, project["owner_id"])
        project["task_count"] = _get_project_task_count(store, project_id)
        project["member_count"] = _get_project_member_count(store, project_id)
    return project


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        project[field] = value
    project["updated_at"] = _now()
    
    project["client_name"] = _get_client_name(store, project["client_id"])
    project["owner_name"] = _get_user_name(store, project["owner_id"])
    project["task_count"] = _get_project_task_count(store, project_id)
    project["member_count"] = _get_project_member_count(store, project_id)
    
    return project


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    
    # Delete associated tasks and their assignments
    task_ids_to_delete = [t["id"] for t in store["tasks"].values() 
                         if t["project_id"] == project_id]
    for task_id in task_ids_to_delete:
        # Delete task assignments
        assignment_ids = [a["id"] for a in store["task_assignments"].values() 
                         if a["task_id"] == task_id]
        for aid in assignment_ids:
            del store["task_assignments"][aid]
        del store["tasks"][task_id]
    
    # Delete project members
    member_ids = [m["id"] for m in store["project_members"].values() 
                 if m["project_id"] == project_id]
    for mid in member_ids:
        del store["project_members"][mid]
    
    # Delete steps
    step_ids = [s["id"] for s in store["steps"].values() 
               if s["project_id"] == project_id]
    for sid in step_ids:
        del store["steps"][sid]
    
    # Delete journeys
    journey_ids = [j["id"] for j in store["journeys"].values() 
                  if j["project_id"] == project_id]
    for jid in journey_ids:
        del store["journeys"][jid]
    
    del store["projects"][project_id]
    return True


# Task operations
def get_tasks(store: dict[str, Any], project_id: Optional[str] = None,
              status: Optional[str] = None, priority: Optional[str] = None,
              page: int = 1, page_size: int = 10) -> dict:
    items = list(store["tasks"].values())
    
    if project_id:
        items = [t for t in items if t["project_id"] == project_id]
    
    if status:
        items = [t for t in items if t["status"] == status]
    
    if priority:
        items = [t for t in items if t["priority"] == priority]
    
    for item in items:
        item["project_name"] = _get_project_name(store, item["project_id"])
        item["step_name"] = _get_step_name(store, item.get("step_id", "")) if item.get("step_id") else None
        item["created_by_name"] = _get_user_name(store, item["created_by"])
        item["assignees"] = _get_task_assignees(store, item["id"])
    
    items.sort(key=lambda x: x["created_at"], reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def create_task(store: dict[str, Any], data: TaskCreate, created_by: str) -> Optional[dict]:
    if not store["projects"].get(data.project_id):
        return None
    
    if data.step_id:
        step = store["steps"].get(data.step_id)
        if not step or step["project_id"] != data.project_id:
            return None
    
    now = _now()
    task_id = _generate_id()
    
    task = {
        "id": task_id,
        "title": data.title,
        "description": data.description,
        "project_id": data.project_id,
        "step_id": data.step_id,
        "task_type": data.task_type,
        "priority": data.priority,
        "status": "pending",
        "due_date": data.due_date,
        "created_by": created_by,
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][task_id] = task
    
    # Create assignments if assignee_ids provided
    if data.assignee_ids:
        for user_id in data.assignee_ids:
            if store["users"].get(user_id):
                assign_task(store, task_id, user_id)
    
    _log_activity(store, created_by, "task_created",
                  f"Created task '{data.title}'", "task", task_id)
    
    task["project_name"] = _get_project_name(store, data.project_id)
    task["step_name"] = _get_step_name(store, data.step_id) if data.step_id else None
    task["created_by_name"] = _get_user_name(store, created_by)
    task["assignees"] = _get_task_assignees(store, task_id)
    
    return task


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if task:
        task["project_name"] = _get_project_name(store, task["project_id"])
        task["step_name"] = _get_step_name(store, task.get("step_id", "")) if task.get("step_id") else None
        task["created_by_name"] = _get_user_name(store, task["created_by"])
        task["assignees"] = _get_task_assignees(store, task_id)
    return task


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        task[field] = value
    task["updated_at"] = _now()
    
    task["project_name"] = _get_project_name(store, task["project_id"])
    task["step_name"] = _get_step_name(store, task.get("step_id", "")) if task.get("step_id") else None
    task["created_by_name"] = _get_user_name(store, task["created_by"])
    task["assignees"] = _get_task_assignees(store, task_id)
    
    return task


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store["tasks"]:
        return False
    
    # Delete task assignments
    assignment_ids = [a["id"] for a in store["task_assignments"].values() 
                     if a["task_id"] == task_id]
    for aid in assignment_ids:
        del store["task_assignments"][aid]
    
    del store["tasks"][task_id]
    return True


# Task Assignment operations
def assign_task(store: dict[str, Any], task_id: str, user_id: str) -> Optional[dict]:
    # Check if already assigned
    for assignment in store["task_assignments"].values():
        if assignment["task_id"] == task_id and assignment["user_id"] == user_id:
            return None
    
    now = _now()
    assignment_id = _generate_id()
    
    assignment = {
        "id": assignment_id,
        "task_id": task_id,
        "user_id": user_id,
        "status": "pending",
        "assigned_at": now,
        "completed_at": None,
    }
    store["task_assignments"][assignment_id] = assignment
    
    user = store["users"].get(user_id)
    assignment["user_name"] = user["name"] if user else ""
    assignment["user_email"] = user["email"] if user else ""
    assignment["user_avatar_url"] = user.get("avatar_url") if user else None
    
    return assignment


def unassign_task(store: dict[str, Any], task_id: str, user_id: str) -> bool:
    for aid, assignment in list(store["task_assignments"].items()):
        if assignment["task_id"] == task_id and assignment["user_id"] == user_id:
            del store["task_assignments"][aid]
            return True
    return False


def bulk_assign_tasks(store: dict[str, Any], task_ids: List[str], 
                      user_ids: List[str]) -> dict:
    assigned_count = 0
    skipped_count = 0
    assignments = []
    
    for task_id in task_ids:
        if not store["tasks"].get(task_id):
            continue
        for user_id in user_ids:
            if not store["users"].get(user_id):
                continue
            result = assign_task(store, task_id, user_id)
            if result:
                assigned_count += 1
                assignments.append(result)
            else:
                skipped_count += 1
    
    return {
        "assigned_count": assigned_count,
        "skipped_count": skipped_count,
        "assignments": assignments,
    }


def get_task_assignments(store: dict[str, Any], task_id: str) -> List[dict]:
    assignments = []
    for assignment in store["task_assignments"].values():
        if assignment["task_id"] == task_id:
            user = store["users"].get(assignment["user_id"])
            result = dict(assignment)
            result["user_name"] = user["name"] if user else ""
            result["user_email"] = user["email"] if user else ""
            result["user_avatar_url"] = user.get("avatar_url") if user else None
            assignments.append(result)
    return assignments


# Worklist operations
def get_worklist_tasks(store: dict[str, Any], user_id: str, 
                       search: Optional[str] = None,
                       client_ids: Optional[List[str]] = None,
                       project_ids: Optional[List[str]] = None,
                       task_types: Optional[List[str]] = None,
                       status: Optional[str] = None,
                       sort_by: str = "assigned_at",
                       order: str = "desc",
                       page: int = 1, page_size: int = 10) -> dict:
    # Get user's assignments
    user_assignments = [a for a in store["task_assignments"].values() 
                       if a["user_id"] == user_id]
    
    items = []
    for assignment in user_assignments:
        task = store["tasks"].get(assignment["task_id"])
        if not task:
            continue
        
        project = store["projects"].get(task["project_id"])
        if not project:
            continue
        
        client = store["clients"].get(project["client_id"])
        if not client:
            continue
        
        step = store["steps"].get(task.get("step_id", "")) if task.get("step_id") else None
        
        worklist_item = {
            "id": assignment["id"],
            "client_id": client["id"],
            "client_name": client["name"],
            "project_id": project["id"],
            "project_name": project["name"],
            "step_id": step["id"] if step else None,
            "step_name": step["name"] if step else None,
            "task_type": task["task_type"],
            "status": assignment["status"],
            "assigned_at": assignment["assigned_at"],
            "completed_at": assignment.get("completed_at"),
        }
        items.append(worklist_item)
    
    # Apply search
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i["client_name"].lower() or
                 search_lower in i["project_name"].lower() or
                 (i["step_name"] and search_lower in i["step_name"].lower()) or
                 search_lower in i["task_type"].lower()]
    
    # Apply filters
    if client_ids:
        items = [i for i in items if i["client_id"] in client_ids]
    
    if project_ids:
        items = [i for i in items if i["project_id"] in project_ids]
    
    if task_types:
        items = [i for i in items if i["task_type"] in task_types]
    
    if status:
        items = [i for i in items if i["status"] == status]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda x: x.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_worklist_grouped(store: dict[str, Any], user_id: str,
                         search: Optional[str] = None,
                         client_id: Optional[str] = None,
                         project_id: Optional[str] = None,
                         task_type: Optional[str] = None,
                         clients_per_page: int = 10) -> dict:
    # Get all worklist items first
    result = get_worklist_tasks(store, user_id, search=search,
                                client_ids=[client_id] if client_id else None,
                                project_ids=[project_id] if project_id else None,
                                task_types=[task_type] if task_type else None,
                                page=1, page_size=1000)
    
    items = result["items"]
    
    # Group by client
    client_groups = {}
    for item in items:
        cid = item["client_id"]
        if cid not in client_groups:
            client_groups[cid] = {
                "client_id": cid,
                "client_name": item["client_name"],
                "projects": {},
                "task_count": 0,
            }
        
        pid = item["project_id"]
        if pid not in client_groups[cid]["projects"]:
            client_groups[cid]["projects"][pid] = {
                "project_id": pid,
                "project_name": item["project_name"],
                "tasks": [],
                "step_count": 0,
            }
        
        client_groups[cid]["projects"][pid]["tasks"].append(item)
        client_groups[cid]["task_count"] += 1
        
        if item.get("step_id"):
            step_ids = {t.get("step_id") for t in client_groups[cid]["projects"][pid]["tasks"] 
                       if t.get("step_id")}
            client_groups[cid]["projects"][pid]["step_count"] = len(step_ids)
    
    # Convert to list format
    clients = []
    for cid, cdata in client_groups.items():
        projects = []
        for pid, pdata in cdata["projects"].items():
            projects.append({
                "project_id": pid,
                "project_name": pdata["project_name"],
                "step_count": pdata["step_count"],
                "task_count": len(pdata["tasks"]),
                "tasks": pdata["tasks"],
            })
        clients.append({
            "client_id": cid,
            "client_name": cdata["client_name"],
            "project_count": len(projects),
            "task_count": cdata["task_count"],
            "projects": projects,
        })
    
    # Apply pagination to clients
    clients = clients[:clients_per_page]
    
    return {
        "clients": clients,
        "total_tasks": len(items),
        "total_clients": len(client_groups),
    }


def get_worklist_task(store: dict[str, Any], user_id: str, task_id: str) -> Optional[dict]:
    assignment = store["task_assignments"].get(task_id)
    if not assignment or assignment["user_id"] != user_id:
        return None
    
    task = store["tasks"].get(assignment["task_id"])
    if not task:
        return None
    
    project = store["projects"].get(task["project_id"])
    if not project:
        return None
    
    client = store["clients"].get(project["client_id"])
    if not client:
        return None
    
    step = store["steps"].get(task.get("step_id", "")) if task.get("step_id") else None
    journey = None
    if step:
        journey = store["journeys"].get(step.get("journey_id", ""))
    
    return {
        "id": assignment["id"],
        "client_id": client["id"],
        "client_name": client["name"],
        "project_id": project["id"],
        "project_name": project["name"],
        "project_description": project.get("description"),
        "step_id": step["id"] if step else None,
        "step_name": step["name"] if step else None,
        "step_description": step.get("description") if step else None,
        "journey_id": journey["id"] if journey else None,
        "journey_name": journey["name"] if journey else None,
        "task_type": task["task_type"],
        "status": assignment["status"],
        "instructions": task.get("description"),
        "assigned_at": assignment["assigned_at"],
        "completed_at": assignment.get("completed_at"),
        "created_at": task["created_at"],
    }


def toggle_task_completion(store: dict[str, Any], user_id: str, 
                           task_id: str, completed: bool) -> Optional[dict]:
    assignment = store["task_assignments"].get(task_id)
    if not assignment or assignment["user_id"] != user_id:
        return None
    
    now = _now()
    if completed:
        assignment["status"] = "completed"
        assignment["completed_at"] = now
    else:
        assignment["status"] = "pending"
        assignment["completed_at"] = None
    
    task = store["tasks"].get(assignment["task_id"])
    project = store["projects"].get(task["project_id"]) if task else None
    client = store["clients"].get(project["client_id"]) if project else None
    step = store["steps"].get(task.get("step_id", "")) if task and task.get("step_id") else None
    
    return {
        "id": assignment["id"],
        "client_id": client["id"] if client else "",
        "client_name": client["name"] if client else "",
        "project_id": project["id"] if project else "",
        "project_name": project["name"] if project else "",
        "step_id": step["id"] if step else None,
        "step_name": step["name"] if step else None,
        "task_type": task["task_type"] if task else "",
        "status": assignment["status"],
        "assigned_at": assignment["assigned_at"],
        "completed_at": assignment.get("completed_at"),
    }


# Dashboard operations
def get_dashboard_stats(store: dict[str, Any], user_id: str) -> dict:
    tasks = list(store["tasks"].values())
    projects = list(store["projects"].values())
    clients = list(store["clients"].values())
    
    today = date.today()
    
    total_tasks = len(tasks)
    pending_tasks = sum(1 for t in tasks if t["status"] == "pending")
    completed_tasks = sum(1 for t in tasks if t["status"] == "completed")
    overdue_tasks = sum(1 for t in tasks 
                        if t.get("due_date") and t["due_date"] < today 
                        and t["status"] not in ("completed", "cancelled"))
    
    total_projects = len(projects)
    active_projects = sum(1 for p in projects if p["status"] == "active")
    total_clients = len(clients)
    
    tasks_by_type = {}
    for task in tasks:
        tt = task["task_type"]
        tasks_by_type[tt] = tasks_by_type.get(tt, 0) + 1
    
    tasks_by_priority = {}
    for task in tasks:
        tp = task["priority"]
        tasks_by_priority[tp] = tasks_by_priority.get(tp, 0) + 1
    
    return {
        "total_tasks": total_tasks,
        "pending_tasks": pending_tasks,
        "completed_tasks": completed_tasks,
        "overdue_tasks": overdue_tasks,
        "total_projects": total_projects,
        "active_projects": active_projects,
        "total_clients": total_clients,
        "tasks_by_type": tasks_by_type,
        "tasks_by_priority": tasks_by_priority,
    }


def get_recent_activity(store: dict[str, Any], user_id: str, limit: int = 10) -> List[dict]:
    activities = list(store["activity_logs"].values())
    activities.sort(key=lambda x: x["created_at"], reverse=True)
    return activities[:limit]


# Marketplace operations
def get_marketplace_items(store: dict[str, Any], search: Optional[str] = None,
                          category: Optional[str] = None, page: int = 1,
                          page_size: int = 12) -> dict:
    items = list(store["marketplace_items"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i["name"].lower() or
                 search_lower in i["description"].lower()]
    
    if category:
        items = [i for i in items if i["category"] == category]
    
    items.sort(key=lambda x: x["created_at"], reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


# Favorites operations
def get_favorites(store: dict[str, Any], user_id: str, 
                  item_type: Optional[str] = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = [f for f in store["favorites"].values() if f["user_id"] == user_id]
    
    if item_type:
        items = [f for f in items if f["item_type"] == item_type]
    
    # Enrich with item names
    for item in items:
        item_name = ""
        if item["item_type"] == "project":
            project = store["projects"].get(item["item_id"])
            item_name = project["name"] if project else "Unknown Project"
        elif item["item_type"] == "chat":
            chat = store["chats"].get(item["item_id"])
            item_name = chat["title"] if chat else "Unknown Chat"
        elif item["item_type"] == "marketplace_item":
            mp_item = store["marketplace_items"].get(item["item_id"])
            item_name = mp_item["name"] if mp_item else "Unknown Item"
        item["item_name"] = item_name
    
    items.sort(key=lambda x: x["created_at"], reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def add_favorite(store: dict[str, Any], user_id: str, data: FavoriteCreate) -> Optional[dict]:
    # Check if item exists
    if data.item_type == "project":
        if not store["projects"].get(data.item_id):
            return None
    elif data.item_type == "chat":
        if not store["chats"].get(data.item_id):
            return None
    elif data.item_type == "marketplace_item":
        if not store["marketplace_items"].get(data.item_id):
            return None
    
    # Check for duplicate
    for f in store["favorites"].values():
        if (f["user_id"] == user_id and f["item_type"] == data.item_type 
            and f["item_id"] == data.item_id):
            return None
    
    now = _now()
    fav_id = _generate_id()
    
    favorite = {
        "id": fav_id,
        "user_id": user_id,
        "item_type": data.item_type,
        "item_id": data.item_id,
        "created_at": now,
    }
    store["favorites"][fav_id] = favorite
    
    # Get item name
    item_name = ""
    if data.item_type == "project":
        project = store["projects"].get(data.item_id)
        item_name = project["name"] if project else ""
    elif data.item_type == "chat":
        chat = store["chats"].get(data.item_id)
        item_name = chat["title"] if chat else ""
    elif data.item_type == "marketplace_item":
        mp_item = store["marketplace_items"].get(data.item_id)
        item_name = mp_item["name"] if mp_item else ""
    
    favorite["item_name"] = item_name
    return favorite


def remove_favorite(store: dict[str, Any], favorite_id: str, user_id: str) -> bool:
    favorite = store["favorites"].get(favorite_id)
    if not favorite or favorite["user_id"] != user_id:
        return False
    del store["favorites"][favorite_id]
    return True


# Chat operations
def get_chats(store: dict[str, Any], user_id: str, 
              project_id: Optional[str] = None,
              archived: bool = False, page: int = 1, 
              page_size: int = 20) -> dict:
    items = [c for c in store["chats"].values() 
             if c["user_id"] == user_id and c["is_archived"] == archived]
    
    if project_id:
        items = [c for c in items if c.get("project_id") == project_id]
    
    for item in items:
        if item.get("project_id"):
            project = store["projects"].get(item["project_id"])
            item["project_name"] = project["name"] if project else None
        else:
            item["project_name"] = None
        
        # Count messages
        message_count = sum(1 for m in store["chat_messages"].values() 
                          if m["chat_id"] == item["id"])
        item["message_count"] = message_count
        
        # Get last message time
        chat_messages = [m for m in store["chat_messages"].values() 
                        if m["chat_id"] == item["id"]]
        if chat_messages:
            chat_messages.sort(key=lambda x: x["created_at"], reverse=True)
            item["last_message_at"] = chat_messages[0]["created_at"]
        else:
            item["last_message_at"] = None
    
    items.sort(key=lambda x: x["updated_at"], reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def create_chat(store: dict[str, Any], user_id: str, data: ChatCreate) -> Optional[dict]:
    if data.project_id and not store["projects"].get(data.project_id):
        return None
    
    now = _now()
    chat_id = _generate_id()
    
    chat = {
        "id": chat_id,
        "user_id": user_id,
        "title": data.title or "New Chat",
        "project_id": data.project_id,
        "is_archived": False,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][chat_id] = chat
    
    if data.project_id:
        project = store["projects"].get(data.project_id)
        chat["project_name"] = project["name"] if project else None
    else:
        chat["project_name"] = None
    
    chat["message_count"] = 0
    chat["last_message_at"] = None
    
    return chat


def get_chat(store: dict[str, Any], chat_id: str, user_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat["user_id"] != user_id:
        return None
    
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"])
        chat["project_name"] = project["name"] if project else None
    else:
        chat["project_name"] = None
    
    # Get messages
    messages = [m for m in store["chat_messages"].values() if m["chat_id"] == chat_id]
    messages.sort(key=lambda x: x["created_at"])
    chat["messages"] = messages
    
    return chat


def delete_chat(store: dict[str, Any], chat_id: str, user_id: str) -> bool:
    chat = store["chats"].get(chat_id)
    if not chat or chat["user_id"] != user_id:
        return False
    
    # Delete messages
    message_ids = [m["id"] for m in store["chat_messages"].values() 
                  if m["chat_id"] == chat_id]
    for mid in message_ids:
        del store["chat_messages"][mid]
    
    del store["chats"][chat_id]
    return True


def toggle_chat_archive(store: dict[str, Any], chat_id: str, 
                        user_id: str, archived: bool) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat["user_id"] != user_id:
        return None
    
    chat["is_archived"] = archived
    chat["updated_at"] = _now()
    
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"])
        chat["project_name"] = project["name"] if project else None
    else:
        chat["project_name"] = None
    
    # Count messages
    message_count = sum(1 for m in store["chat_messages"].values() 
                       if m["chat_id"] == chat_id)
    chat["message_count"] = message_count
    
    # Get last message time
    chat_messages = [m for m in store["chat_messages"].values() 
                    if m["chat_id"] == chat_id]
    if chat_messages:
        chat_messages.sort(key=lambda x: x["created_at"], reverse=True)
        chat["last_message_at"] = chat_messages[0]["created_at"]
    else:
        chat["last_message_at"] = None
    
    return chat


# Filter options
def get_filter_options(store: dict[str, Any], user_id: str) -> dict:
    # Get clients
    clients = [{"id": c["id"], "name": c["name"]} for c in store["clients"].values()]
    clients.sort(key=lambda x: x["name"])
    
    # Get projects
    projects = [{"id": p["id"], "name": p["name"], "client_id": p["client_id"]} 
                for p in store["projects"].values()]
    projects.sort(key=lambda x: x["name"])
    
    # Task types
    task_types = ["Review", "Approval", "Input Required"]
    
    return {
        "clients": clients,
        "projects": projects,
        "task_types": task_types,
    }


# Seed data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["users"]:
        return  # Already seeded
    
    now = _now()
    
    # Create users
    users = [
        {"id": "user-001", "email": "john.smith@acme.com", "name": "John Smith", 
         "password_hash": "hashed", "role": "Project Manager", "avatar_url": None,
         "created_at": now, "updated_at": now},
        {"id": "user-002", "email": "sarah.jones@acme.com", "name": "Sarah Jones",
         "password_hash": "hashed", "role": "Developer", "avatar_url": None,
         "created_at": now, "updated_at": now},
        {"id": "user-003", "email": "mike.wilson@acme.com", "name": "Mike Wilson",
         "password_hash": "hashed", "role": "Designer", "avatar_url": None,
         "created_at": now, "updated_at": now},
        {"id": "user-004", "email": "emily.chen@acme.com", "name": "Emily Chen",
         "password_hash": "hashed", "role": "Analyst", "avatar_url": None,
         "created_at": now, "updated_at": now},
    ]
    for user in users:
        store["users"][user["id"]] = user
    
    # Create clients
    clients = [
        {"id": "client-001", "name": "TechCorp Industries", "industry": "Technology",
         "created_at": now, "updated_at": now},
        {"id": "client-002", "name": "Global Finance Ltd", "industry": "Finance",
         "created_at": now, "updated_at": now},
        {"id": "client-003", "name": "HealthFirst Medical", "industry": "Healthcare",
         "created_at": now, "updated_at": now},
        {"id": "client-004", "name": "RetailMax Group", "industry": "Retail",
         "created_at": now, "updated_at": now},
    ]
    for client in clients:
        store["clients"][client["id"]] = client
    
    # Create projects
    projects = [
        {"id": "proj-001", "name": "Website Redesign", "description": "Complete overhaul of corporate website",
         "client_id": "client-001", "owner_id": "user-001", "status": "active",
         "created_at": now, "updated_at": now},
        {"id": "proj-002", "name": "Mobile App Development", "description": "iOS and Android banking app",
         "client_id": "client-002", "owner_id": "user-001", "status": "active",
         "created_at": now, "updated_at": now},
        {"id": "proj-003", "name": "Patient Portal", "description": "Online patient management system",
         "client_id": "client-003", "owner_id": "user-001", "status": "active",
         "created_at": now, "updated_at": now},
        {"id": "proj-004", "name": "E-commerce Platform", "description": "New online shopping platform",
         "client_id": "client-004", "owner_id": "user-001", "status": "on_hold",
         "created_at": now, "updated_at": now},
    ]
    for project in projects:
        store["projects"][project["id"]] = project
    
    # Create project members
    members = [
        {"id": "pm-001", "project_id": "proj-001", "user_id": "user-001", "role": "owner", "created_at": now},
        {"id": "pm-002", "project_id": "proj-001", "user_id": "user-002", "role": "member", "created_at": now},
        {"id": "pm-003", "project_id": "proj-001", "user_id": "user-003", "role": "member", "created_at": now},
        {"id": "pm-004", "project_id": "proj-002", "user_id": "user-001", "role": "owner", "created_at": now},
        {"id": "pm-005", "project_id": "proj-002", "user_id": "user-002", "role": "member", "created_at": now},
        {"id": "pm-006", "project_id": "proj-003", "user_id": "user-001", "role": "owner", "created_at": now},
        {"id": "pm-007", "project_id": "proj-003", "user_id": "user-004", "role": "member", "created_at": now},
        {"id": "pm-008", "project_id": "proj-004", "user_id": "user-001", "role": "owner", "created_at": now},
    ]
    for member in members:
        store["project_members"][member["id"]] = member
    
    # Create journeys
    journeys = [
        {"id": "jour-001", "name": "Design Phase", "description": "UI/UX design work",
         "project_id": "proj-001", "order": 1, "created_at": now, "updated_at": now},
        {"id": "jour-002", "name": "Development Phase", "description": "Implementation",
         "project_id": "proj-001", "order": 2, "created_at": now, "updated_at": now},
    ]
    for journey in journeys:
        store["journeys"][journey["id"]] = journey
    
    # Create steps
    steps = [
        {"id": "step-001", "name": "Wireframes", "description": "Create wireframe mockups",
         "journey_id": "jour-001", "project_id": "proj-001", "order": 1,
         "created_at": now, "updated_at": now},
        {"id": "step-002", "name": "Visual Design", "description": "Create visual designs",
         "journey_id": "jour-001", "project_id": "proj-001", "order": 2,
         "created_at": now, "updated_at": now},
        {"id": "step-003", "name": "Frontend Development", "description": "Build frontend",
         "journey_id": "jour-002", "project_id": "proj-001", "order": 1,
         "created_at": now, "updated_at": now},
    ]
    for step in steps:
        store["steps"][step["id"]] = step
    
    # Create tasks
    today = date.today()
    tasks = [
        {"id": "task-001", "title": "Review homepage wireframes", "description": "Review and approve the homepage layout",
         "project_id": "proj-001", "step_id": "step-001", "task_type": "Review",
         "priority": "high", "status": "pending", "due_date": today + timedelta(days=3),
         "created_by": "user-001", "created_at": now, "updated_at": now},
        {"id": "task-002", "title": "Approve color scheme", "description": "Sign off on the final color palette",
         "project_id": "proj-001", "step_id": "step-002", "task_type": "Approval",
         "priority": "medium", "status": "pending", "due_date": today + timedelta(days=5),
         "created_by": "user-001", "created_at": now, "updated_at": now},
        {"id": "task-003", "title": "Provide brand guidelines", "description": "Upload brand assets and guidelines",
         "project_id": "proj-001", "step_id": "step-002", "task_type": "Input Required",
         "priority": "urgent", "status": "pending", "due_date": today + timedelta(days=1),
         "created_by": "user-001", "created_at": now, "updated_at": now},
        {"id": "task-004", "title": "Review API documentation", "description": "Review the banking API documentation",
         "project_id": "proj-002", "step_id": None, "task_type": "Review",
         "priority": "high", "status": "pending", "due_date": today + timedelta(days=7),
         "created_by": "user-001", "created_at": now, "updated_at": now},
        {"id": "task-005", "title": "Approve security requirements", "description": "Sign off on security specifications",
         "project_id": "proj-002", "step_id": None, "task_type": "Approval",
         "priority": "urgent", "status": "in_progress", "due_date": today + timedelta(days=2),
         "created_by": "user-001", "created_at": now, "updated_at": now},
    ]
    for task in tasks:
        store["tasks"][task["id"]] = task
    
    # Create task assignments
    assignments = [
        {"id": "assign-001", "task_id": "task-001", "user_id": "user-001", 
         "status": "pending", "assigned_at": now, "completed_at": None},
        {"id": "assign-002", "task_id": "task-002", "user_id": "user-001",
         "status": "pending", "assigned_at": now, "completed_at": None},
        {"id": "assign-003", "task_id": "task-003", "user_id": "user-001",
         "status": "pending", "assigned_at": now, "completed_at": None},
        {"id": "assign-004", "task_id": "task-004", "user_id": "user-001",
         "status": "pending", "assigned_at": now, "completed_at": None},
        {"id": "assign-005", "task_id": "task-005", "user_id": "user-001",
         "status": "pending", "assigned_at": now, "completed_at": None},
        {"id": "assign-006", "task_id": "task-001", "user_id": "user-002",
         "status": "pending", "assigned_at": now, "completed_at": None},
    ]
    for assignment in assignments:
        store["task_assignments"][assignment["id"]] = assignment
    
    # Create marketplace items
    marketplace_items = [
        {"id": "mp-001", "name": "AI Content Generator", "description": "Generate marketing content using AI",
         "category": "ai_starter", "icon_url": None, "is_featured": True, "usage_count": 156,
         "tags": ["ai", "content", "marketing"], "created_at": now, "updated_at": now},
        {"id": "mp-002", "name": "Project Template - Agile", "description": "Pre-configured agile project template",
         "category": "template", "icon_url": None, "is_featured": True, "usage_count": 89,
         "tags": ["agile", "scrum", "project"], "created_at": now, "updated_at": now},
        {"id": "mp-003", "name": "Slack Integration", "description": "Connect your workspace to Slack",
         "category": "integration", "icon_url": None, "is_featured": False, "usage_count": 234,
         "tags": ["slack", "communication", "notifications"], "created_at": now, "updated_at": now},
        {"id": "mp-004", "name": "Time Tracker", "description": "Track time spent on tasks",
         "category": "tool", "icon_url": None, "is_featured": False, "usage_count": 67,
         "tags": ["time", "tracking", "productivity"], "created_at": now, "updated_at": now},
    ]
    for item in marketplace_items:
        store["marketplace_items"][item["id"]] = item
    
    # Create chats
    chats = [
        {"id": "chat-001", "user_id": "user-001", "title": "Website Design Discussion",
         "project_id": "proj-001", "is_archived": False, "created_at": now, "updated_at": now},
        {"id": "chat-002", "user_id": "user-001", "title": "General Questions",
         "project_id": None, "is_archived": False, "created_at": now, "updated_at": now},
    ]
    for chat in chats:
        store["chats"][chat["id"]] = chat
    
    # Create chat messages
    chat_messages = [
        {"id": "msg-001", "chat_id": "chat-001", "role": "user",
         "content": "What are the key design principles for the homepage?", "created_at": now},
        {"id": "msg-002", "chat_id": "chat-001", "role": "assistant",
         "content": "The key design principles include clarity, consistency, and user-centric navigation.", 
         "created_at": now},
    ]
    for message in chat_messages:
        store["chat_messages"][message["id"]] = message
    
    # Create activity logs
    activities = [
        {"id": "act-001", "user_id": "user-001", "type": "project_created",
         "description": "Created project 'Website Redesign'", "entity_type": "project",
         "entity_id": "proj-001", "actor_name": "John Smith", "actor_avatar_url": None,
         "created_at": now},
        {"id": "act-002", "user_id": "user-001", "type": "task_created",
         "description": "Created task 'Review homepage wireframes'", "entity_type": "task",
         "entity_id": "task-001", "actor_name": "John Smith", "actor_avatar_url": None,
         "created_at": now},
    ]
    for activity in activities:
        store["activity_logs"][activity["id"]] = activity