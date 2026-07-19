import uuid
from datetime import datetime, date
from typing import Optional, List, Dict, Any

# In-memory store
_store: Dict[str, Dict[str, Any]] = {
    "tenants": {},
    "projects": {},
    "users": {},
    "project_members": {},
    "tasks": {},
}

DEFAULT_TENANT_ID = "00000000-0000-0000-0000-000000000001"
DEFAULT_USER_ID = "00000000-0000-0000-0000-000000000002"


def _now() -> datetime:
    return datetime.utcnow()


def _today() -> date:
    return date.today()


def _seed():
    if _store["tenants"]:
        return
    
    _store["tenants"][DEFAULT_TENANT_ID] = {
        "id": DEFAULT_TENANT_ID,
        "name": "Acme Corp",
        "created_at": _now(),
        "updated_at": _now(),
    }
    
    users_data = [
        {"id": DEFAULT_USER_ID, "full_name": "You", "email": "you@acme.com", "role": "admin", "status": "active", "avatar_color": "#FBBF24", "joined_at": datetime(2026, 7, 1)},
        {"id": str(uuid.uuid4()), "full_name": "Sarah Lin", "email": "sarah@acme.com", "role": "member", "status": "active", "avatar_color": "#818CF8", "joined_at": datetime(2026, 7, 2)},
        {"id": str(uuid.uuid4()), "full_name": "James M.", "email": "james@acme.com", "role": "member", "status": "active", "avatar_color": "#F472B6", "joined_at": datetime(2026, 7, 3)},
        {"id": str(uuid.uuid4()), "full_name": "Kira P.", "email": "kira@acme.com", "role": "member", "status": "active", "avatar_color": "#34D399", "joined_at": datetime(2026, 7, 5)},
    ]
    
    for user_data in users_data:
        user_id = user_data["id"]
        _store["users"][user_id] = {**user_data, "tenant_id": DEFAULT_TENANT_ID, "invited_at": _now(), "created_at": _now(), "updated_at": _now()}
    
    user_ids = list(_store["users"].keys())
    you_id, sarah_id, james_id, kira_id = user_ids[0], user_ids[1], user_ids[2], user_ids[3]
    
    projects_data = [
        {"id": str(uuid.uuid4()), "name": "Website Redesign Q3", "description": "Redesign the company website.", "status": "on_track", "due_date": date(2026, 9, 30), "member_ids": [sarah_id, james_id]},
        {"id": str(uuid.uuid4()), "name": "Mobile App v2", "description": "Version 2 of mobile app.", "status": "at_risk", "due_date": date(2026, 8, 15), "member_ids": [kira_id]},
        {"id": str(uuid.uuid4()), "name": "Q3 Marketing Campaign", "description": "Marketing campaign for Q3.", "status": "on_track", "due_date": date(2026, 7, 31), "member_ids": [james_id]},
        {"id": str(uuid.uuid4()), "name": "Brand Refresh", "description": "Refresh company branding.", "status": "planning", "due_date": date(2026, 10, 15), "member_ids": [you_id, kira_id]},
    ]
    
    for proj_data in projects_data:
        project_id = proj_data["id"]
        member_ids = proj_data.pop("member_ids", [])
        _store["projects"][project_id] = {**proj_data, "tenant_id": DEFAULT_TENANT_ID, "created_at": _now(), "updated_at": _now()}
        for uid in member_ids:
            pm_id = str(uuid.uuid4())
            _store["project_members"][pm_id] = {"id": pm_id, "project_id": project_id, "user_id": uid, "assigned_at": _now(), "assigned_by": DEFAULT_USER_ID}
    
    project_ids = list(_store["projects"].keys())
    tasks_config = [(project_ids[0], 29, 18, [sarah_id, james_id]), (project_ids[1], 20, 7, [kira_id]), (project_ids[2], 30, 24, [james_id]), (project_ids[3], 25, 3, [you_id, kira_id])]
    
    for proj_id, total, completed, assignees in tasks_config:
        for i in range(total):
            task_id = str(uuid.uuid4())
            status = "completed" if i < completed else ("in_progress" if i < completed + 5 else "todo")
            _store["tasks"][task_id] = {"id": task_id, "project_id": proj_id, "assigned_to": assignees[i % len(assignees)], "title": f"Task {i+1}", "status": status, "due_date": date(2026, 9, 15), "created_at": _now(), "updated_at": _now()}


_seed()


def _get_user_summary(user_id: str) -> Optional[Dict]:
    user = _store["users"].get(user_id)
    if not user:
        return None
    return {"id": user["id"], "full_name": user["full_name"], "email": user["email"], "avatar_color": user.get("avatar_color")}


def _get_project_members(project_id: str) -> List[Dict]:
    members = []
    for pm in _store["project_members"].values():
        if pm["project_id"] == project_id:
            user_summary = _get_user_summary(pm["user_id"])
            if user_summary:
                members.append(user_summary)
    return members


def _get_project_task_counts(project_id: str) -> tuple:
    total, completed, in_progress, overdue = 0, 0, 0, 0
    today = _today()
    for task in _store["tasks"].values():
        if task["project_id"] == project_id:
            total += 1
            if task["status"] == "completed":
                completed += 1
            elif task["status"] == "in_progress":
                in_progress += 1
            if task.get("due_date") and task["due_date"] < today and task["status"] != "completed":
                overdue += 1
    return total, completed, in_progress, overdue


def _calculate_progress(total: int, completed: int) -> int:
    return int((completed / total) * 100) if total > 0 else 0


def list_projects(search: Optional[str] = None, status: Optional[str] = None, member_id: Optional[str] = None, due_date_from: Optional[date] = None, due_date_to: Optional[date] = None, sort_by: str = "due_date", order: str = "asc", page: int = 1, page_size: int = 20) -> Dict:
    projects = list(_store["projects"].values())
    
    if search:
        search_lower = search.lower()
        projects = [p for p in projects if search_lower in p["name"].lower() or (p.get("description") and search_lower in p["description"].lower())]
    if status:
        projects = [p for p in projects if p["status"] == status]
    if member_id:
        proj_ids = {pm["project_id"] for pm in _store["project_members"].values() if pm["user_id"] == member_id}
        projects = [p for p in projects if p["id"] in proj_ids]
    if due_date_from:
        projects = [p for p in projects if p.get("due_date") and p["due_date"] >= due_date_from]
    if due_date_to:
        projects = [p for p in projects if p.get("due_date") and p["due_date"] <= due_date_to]
    
    enriched = []
    for p in projects:
        total, completed, _, _ = _get_project_task_counts(p["id"])
        enriched.append({**p, "members": _get_project_members(p["id"]), "task_count": total, "completed_tasks": completed, "progress_percentage": _calculate_progress(total, completed)})
    
    reverse = order == "desc"
    sort_keys = {"name": lambda x: x["name"].lower(), "status": lambda x: ["planning", "on_track", "at_risk", "completed"].index(x["status"]) if x["status"] in ["planning", "on_track", "at_risk", "completed"] else 0, "due_date": lambda x: x.get("due_date") or date.max, "created_at": lambda x: x["created_at"], "progress": lambda x: x["progress_percentage"]}
    if sort_by in sort_keys:
        enriched.sort(key=sort_keys[sort_by], reverse=reverse)
    
    total_items = len(enriched)
    total_pages = (total_items + page_size - 1) // page_size if total_items > 0 else 0
    items = enriched[(page - 1) * page_size : page * page_size]
    
    return {"items": items, "pagination": {"page": page, "page_size": page_size, "total_items": total_items, "total_pages": total_pages}}


def get_project(project_id: str) -> Optional[Dict]:
    project = _store["projects"].get(project_id)
    if not project:
        return None
    total, completed, in_progress, overdue = _get_project_task_counts(project_id)
    return {**project, "members": _get_project_members(project_id), "task_summary": {"completed": completed, "in_progress": in_progress, "overdue": overdue, "total": total}}


def create_project(data: Dict) -> Dict:
    project_id = str(uuid.uuid4())
    now = _now()
    project = {"id": project_id, "tenant_id": DEFAULT_TENANT_ID, "name": data["name"], "description": data.get("description"), "status": data.get("status", "planning"), "due_date": data.get("due_date"), "created_at": now, "updated_at": now}
    _store["projects"][project_id] = project
    for uid in data.get("member_ids", []):
        if uid in _store["users"]:
            pm_id = str(uuid.uuid4())
            _store["project_members"][pm_id] = {"id": pm_id, "project_id": project_id, "user_id": uid, "assigned_at": now, "assigned_by": DEFAULT_USER_ID}
    return {**project, "members": _get_project_members(project_id), "task_count": 0, "completed_tasks": 0, "progress_percentage": 0}


def update_project(project_id: str, data: Dict) -> Optional[Dict]:
    project = _store["projects"].get(project_id)
    if not project:
        return None
    for key in ["name", "description", "status", "due_date"]:
        if key in data and data[key] is not None:
            project[key] = data[key]
    project["updated_at"] = _now()
    if "member_ids" in data and data["member_ids"] is not None:
        for pm_id in [k for k, v in _store["project_members"].items() if v["project_id"] == project_id]:
            del _store["project_members"][pm_id]
        for uid in data["member_ids"]:
            if uid in _store["users"]:
                pm_id = str(uuid.uuid4())
                _store["project_members"][pm_id] = {"id": pm_id, "project_id": project_id, "user_id": uid, "assigned_at": _now(), "assigned_by": DEFAULT_USER_ID}
    total, completed, _, _ = _get_project_task_counts(project_id)
    return {**project, "members": _get_project_members(project_id), "task_count": total, "completed_tasks": completed, "progress_percentage": _calculate_progress(total, completed)}


def delete_project(project_id: str) -> bool:
    if project_id not in _store["projects"]:
        return False
    del _store["projects"][project_id]
    for pm_id in [k for k, v in _store["project_members"].items() if v["project_id"] == project_id]:
        del _store["project_members"][pm_id]
    for t_id in [k for k, v in _store["tasks"].items() if v["project_id"] == project_id]:
        del _store["tasks"][t_id]
    return True


def add_project_member(project_id: str, user_id: str) -> Optional[Dict]:
    if project_id not in _store["projects"] or user_id not in _store["users"]:
        return None
    for pm in _store["project_members"].values():
        if pm["project_id"] == project_id and pm["user_id"] == user_id:
            return None
    pm_id = str(uuid.uuid4())
    pm = {"id": pm_id, "project_id": project_id, "user_id": user_id, "assigned_at": _now(), "assigned_by": DEFAULT_USER_ID}
    _store["project_members"][pm_id] = pm
    return pm


def remove_project_member(project_id: str, user_id: str) -> bool:
    for pm_id, pm in list(_store["project_members"].items()):
        if pm["project_id"] == project_id and pm["user_id"] == user_id:
            del _store["project_members"][pm_id]
            return True
    return False


def _get_user_assigned_projects(user_id: str) -> List[Dict]:
    projects = []
    for pm in _store["project_members"].values():
        if pm["user_id"] == user_id:
            project = _store["projects"].get(pm["project_id"])
            if project:
                total, completed, _, _ = _get_project_task_counts(project["id"])
                projects.append({"id": project["id"], "name": project["name"], "status": project["status"], "due_date": project.get("due_date"), "task_count": total, "completed_tasks": completed})
    return projects


def _get_user_task_count(user_id: str) -> int:
    return sum(1 for t in _store["tasks"].values() if t.get("assigned_to") == user_id)


def list_users(search: Optional[str] = None, role: Optional[str] = None, status: Optional[str] = None, project_id: Optional[str] = None, sort_by: str = "full_name", order: str = "asc", page: int = 1, page_size: int = 20) -> Dict:
    users = list(_store["users"].values())
    if search:
        search_lower = search.lower()
        users = [u for u in users if search_lower in u["full_name"].lower() or search_lower in u["email"].lower()]
    if role:
        users = [u for u in users if u["role"] == role]
    if status:
        users = [u for u in users if u["status"] == status]
    if project_id:
        user_ids = {pm["user_id"] for pm in _store["project_members"].values() if pm["project_id"] == project_id}
        users = [u for u in users if u["id"] in user_ids]
    enriched = [{**u, "assigned_projects": _get_user_assigned_projects(u["id"]), "task_count": _get_user_task_count(u["id"])} for u in users]
    reverse = order == "desc"
    sort_keys = {"full_name": lambda x: x["full_name"].lower(), "email": lambda x: x["email"].lower(), "role": lambda x: x["role"], "status": lambda x: x["status"], "joined_at": lambda x: x.get("joined_at") or datetime.min}
    if sort_by in sort_keys:
        enriched.sort(key=sort_keys[sort_by], reverse=reverse)
    total_items = len(enriched)
    total_pages = (total_items + page_size - 1) // page_size if total_items > 0 else 0
    items = enriched[(page - 1) * page_size : page * page_size]
    return {"items": items, "pagination": {"page": page, "page_size": page_size, "total_items": total_items, "total_pages": total_pages}}


def get_user(user_id: str) -> Optional[Dict]:
    user = _store["users"].get(user_id)
    if not user:
        return None
    assigned_projects = _get_user_assigned_projects(user_id)
    assigned_ids = {p["id"] for p in assigned_projects}
    all_projects = []
    for project in _store["projects"].values():
        total, completed, _, _ = _get_project_task_counts(project["id"])
        all_projects.append({"id": project["id"], "name": project["name"], "status": project["status"], "due_date": project.get("due_date"), "task_count": total, "completed_tasks": completed, "is_assigned": project["id"] in assigned_ids})
    return {**user, "assigned_projects": assigned_projects, "all_projects": all_projects, "task_count": _get_user_task_count(user_id)}


def create_user(data: Dict) -> Dict:
    user_id = str(uuid.uuid4())
    now = _now()
    user = {"id": user_id, "tenant_id": DEFAULT_TENANT_ID, "full_name": data["full_name"], "email": data["email"], "role": data.get("role", "member"), "status": "pending", "avatar_color": data.get("avatar_color"), "joined_at": None, "invited_at": now, "created_at": now, "updated_at": now}
    _store["users"][user_id] = user
    return {**user, "assigned_projects": [], "task_count": 0}


def update_user(user_id: str, data: Dict) -> Optional[Dict]:
    user = _store["users"].get(user_id)
    if not user:
        return None
    for key in ["full_name", "email", "role", "status", "avatar_color"]:
        if key in data and data[key] is not None:
            user[key] = data[key]
            if key == "status" and data[key] == "active" and not user.get("joined_at"):
                user["joined_at"] = _now()
    user["updated_at"] = _now()
    return {**user, "assigned_projects": _get_user_assigned_projects(user_id), "task_count": _get_user_task_count(user_id)}


def delete_user(user_id: str) -> bool:
    if user_id not in _store["users"]:
        return False
    del _store["users"][user_id]
    for pm_id in [k for k, v in _store["project_members"].items() if v["user_id"] == user_id]:
        del _store["project_members"][pm_id]
    for task in _store["tasks"].values():
        if task.get("assigned_to") == user_id:
            task["assigned_to"] = None
    return True


def get_user_projects(user_id: str) -> Optional[List[Dict]]:
    if user_id not in _store["users"]:
        return None
    projects = []
    for pm in _store["project_members"].values():
        if pm["user_id"] == user_id:
            project = _store["projects"].get(pm["project_id"])
            if project:
                total, completed, _, _ = _get_project_task_counts(project["id"])
                projects.append({**project, "members": _get_project_members(project["id"]), "task_count": total, "completed_tasks": completed, "progress_percentage": _calculate_progress(total, completed)})
    return projects


def update_user_projects(user_id: str, project_ids: List[str]) -> Optional[List[Dict]]:
    if user_id not in _store["users"]:
        return None
    for pm_id in [k for k, v in _store["project_members"].items() if v["user_id"] == user_id]:
        del _store["project_members"][pm_id]
    for proj_id in project_ids:
        if proj_id in _store["projects"]:
            pm_id = str(uuid.uuid4())
            _store["project_members"][pm_id] = {"id": pm_id, "project_id": proj_id, "user_id": user_id, "assigned_at": _now(), "assigned_by": DEFAULT_USER_ID}
    return get_user_projects(user_id)


def resend_user_invite(user_id: str) -> Optional[Dict]:
    user = _store["users"].get(user_id)
    if not user or user["status"] != "pending":
        return None
    user["invited_at"] = _now()
    return {"message": "Invitation email sent successfully", "sent_at": user["invited_at"]}


def list_tasks(search: Optional[str] = None, project_id: Optional[str] = None, assigned_to: Optional[str] = None, status: Optional[str] = None, due_date_from: Optional[date] = None, due_date_to: Optional[date] = None, sort_by: str = "created_at", order: str = "desc", page: int = 1, page_size: int = 20) -> Dict:
    tasks = list(_store["tasks"].values())
    if search:
        search_lower = search.lower()
        tasks = [t for t in tasks if search_lower in t["title"].lower()]
    if project_id:
        tasks = [t for t in tasks if t["project_id"] == project_id]
    if assigned_to:
        tasks = [t for t in tasks if t.get("assigned_to") == assigned_to]
    if status:
        tasks = [t for t in tasks if t["status"] == status]
    if due_date_from:
        tasks = [t for t in tasks if t.get("due_date") and t["due_date"] >= due_date_from]
    if due_date_to:
        tasks = [t for t in tasks if t.get("due_date") and t["due_date"] <= due_date_to]
    today = _today()
    enriched = []
    for t in tasks:
        project = _store["projects"].get(t["project_id"])
        is_overdue = t.get("due_date") and t["due_date"] < today and t["status"] != "completed"
        enriched.append({**t, "project_name": project["name"] if project else None, "assigned_user": _get_user_summary(t["assigned_to"]) if t.get("assigned_to") else None, "is_overdue": is_overdue})
    reverse = order == "desc"
    sort_keys = {"title": lambda x: x["title"].lower(), "status": lambda x: x["status"], "due_date": lambda x: x.get("due_date") or date.max, "created_at": lambda x: x["created_at"]}
    if sort_by in sort_keys:
        enriched.sort(key=sort_keys[sort_by], reverse=reverse)
    total_items = len(enriched)
    total_pages = (total_items + page_size - 1) // page_size if total_items > 0 else 0
    items = enriched[(page - 1) * page_size : page * page_size]
    return {"items": items, "pagination": {"page": page, "page_size": page_size, "total_items": total_items, "total_pages": total_pages}}


def get_task(task_id: str) -> Optional[Dict]:
    task = _store["tasks"].get(task_id)
    if not task:
        return None
    project = _store["projects"].get(task["project_id"])
    today = _today()
    is_overdue = task.get("due_date") and task["due_date"] < today and task["status"] != "completed"
    return {**task, "project_name": project["name"] if project else None, "assigned_user": _get_user_summary(task["assigned_to"]) if task.get("assigned_to") else None, "is_overdue": is_overdue}


def create_task(data: Dict) -> Optional[Dict]:
    if data["project_id"] not in _store["projects"]:
        return None
    task_id = str(uuid.uuid4())
    now = _now()
    task = {"id": task_id, "project_id": data["project_id"], "assigned_to": data.get("assigned_to"), "title": data["title"], "status": data.get("status", "todo"), "due_date": data.get("due_date"), "created_at": now, "updated_at": now}
    _store["tasks"][task_id] = task
    return get_task(task_id)


def update_task(task_id: str, data: Dict) -> Optional[Dict]:
    task = _store["tasks"].get(task_id)
    if not task:
        return None
    for key in ["assigned_to", "title", "status", "due_date"]:
        if key in data and data[key] is not None:
            task[key] = data[key]
    task["updated_at"] = _now()
    return get_task(task_id)


def delete_task(task_id: str) -> bool:
    if task_id not in _store["tasks"]:
        return False
    del _store["tasks"][task_id]
    return True
