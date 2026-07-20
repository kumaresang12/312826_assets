import uuid
from datetime import datetime, date, timedelta
from typing import Optional, List, Dict, Any

_store: Dict[str, Dict[str, Any]] = {"workspace": {}, "projects": {}, "users": {}, "tasks": {}, "memberships": {}, "activities": {}}

def _get_initials(full_name: str) -> str:
    parts = full_name.strip().split()
    if len(parts) >= 2:
        return (parts[0][0] + parts[1][0]).upper()
    elif len(parts) == 1 and len(parts[0]) >= 2:
        return parts[0][:2].upper()
    return "??"

def _calculate_progress(completed: int, total: int) -> int:
    return int((completed / total) * 100) if total > 0 else 0

def _is_overdue(due_date: Optional[date], status: str) -> bool:
    return due_date is not None and status != "completed" and due_date < date.today()

def _get_user_by_id(user_id: str) -> Optional[Dict[str, Any]]:
    return _store["users"].get(user_id)

def _get_project_by_id(project_id: str) -> Optional[Dict[str, Any]]:
    return _store["projects"].get(project_id)

def _get_project_members(project_id: str) -> List[Dict[str, Any]]:
    members = []
    for m in _store["memberships"].values():
        if m["project_id"] == project_id:
            user = _get_user_by_id(m["user_id"])
            if user:
                members.append({"id": user["id"], "full_name": user["full_name"], "email": user["email"], "avatar_color": user["avatar_color"], "initials": _get_initials(user["full_name"])})
    return members

def _get_project_task_summary(project_id: str) -> Dict[str, int]:
    tasks = [t for t in _store["tasks"].values() if t["project_id"] == project_id]
    total = len(tasks)
    completed = sum(1 for t in tasks if t["status"] == "completed")
    in_progress = sum(1 for t in tasks if t["status"] == "in_progress")
    overdue = sum(1 for t in tasks if _is_overdue(t.get("due_date"), t["status"]))
    return {"total": total, "completed": completed, "in_progress": in_progress, "overdue": overdue}

def _get_user_tasks_count(user_id: str) -> int:
    return sum(1 for t in _store["tasks"].values() if t.get("assignee_id") == user_id)

def _get_user_projects(user_id: str) -> List[Dict[str, Any]]:
    project_ids = [m["project_id"] for m in _store["memberships"].values() if m["user_id"] == user_id]
    projects = []
    for pid in project_ids:
        p = _get_project_by_id(pid)
        if p:
            s = _get_project_task_summary(pid)
            projects.append({"id": p["id"], "name": p["name"], "status": p["status"], "due_date": p.get("due_date"), "tasks_completed": s["completed"], "tasks_total": s["total"]})
    return projects

def add_project_member(project_id: str, user_id: str, assigned_by: str) -> Optional[Dict[str, Any]]:
    if not _get_project_by_id(project_id) or not _get_user_by_id(user_id):
        return None
    for m in _store["memberships"].values():
        if m["project_id"] == project_id and m["user_id"] == user_id:
            return m
    mid = str(uuid.uuid4())
    membership = {"id": mid, "project_id": project_id, "user_id": user_id, "assigned_at": datetime.utcnow(), "assigned_by": assigned_by}
    _store["memberships"][mid] = membership
    return membership

def remove_project_member(project_id: str, user_id: str) -> bool:
    for mid, m in list(_store["memberships"].items()):
        if m["project_id"] == project_id and m["user_id"] == user_id:
            del _store["memberships"][mid]
            return True
    return False

def create_project(data: Dict[str, Any], created_by: str) -> Dict[str, Any]:
    pid = str(uuid.uuid4())
    now = datetime.utcnow()
    project = {"id": pid, "name": data["name"], "description": data.get("description"), "status": data.get("status", "planning"), "due_date": data.get("due_date"), "created_at": now, "updated_at": now, "created_by": created_by}
    _store["projects"][pid] = project
    for uid in data.get("member_ids", []):
        add_project_member(pid, uid, created_by)
    return project

def get_projects(search: Optional[str] = None, status: Optional[str] = None, sort_by: str = "due_date", order: str = "asc", page: int = 1, page_size: int = 20) -> Dict[str, Any]:
    projects = list(_store["projects"].values())
    if search:
        sl = search.lower()
        projects = [p for p in projects if sl in p["name"].lower()]
    if status:
        projects = [p for p in projects if p["status"] == status]
    def sort_key(p):
        if sort_by == "name": return p["name"].lower()
        if sort_by == "status": return p["status"]
        if sort_by == "progress": return _calculate_progress(_get_project_task_summary(p["id"])["completed"], _get_project_task_summary(p["id"])["total"])
        if sort_by == "created_at": return p["created_at"]
        return p.get("due_date") or date.max
    projects.sort(key=sort_key, reverse=(order == "desc"))
    total = len(projects)
    total_pages = (total + page_size - 1) // page_size if page_size > 0 else 1
    paginated = projects[(page-1)*page_size:page*page_size]
    items = []
    for p in paginated:
        s = _get_project_task_summary(p["id"])
        items.append({"id": p["id"], "name": p["name"], "status": p["status"], "due_date": p.get("due_date"), "members": _get_project_members(p["id"])[:5], "tasks_completed": s["completed"], "tasks_total": s["total"], "progress": _calculate_progress(s["completed"], s["total"])})
    return {"items": items, "pagination": {"page": page, "page_size": page_size, "total_items": total, "total_pages": total_pages}}

def get_project(project_id: str) -> Optional[Dict[str, Any]]:
    p = _get_project_by_id(project_id)
    if not p: return None
    s = _get_project_task_summary(project_id)
    return {**p, "members": _get_project_members(project_id), "task_summary": s, "progress": _calculate_progress(s["completed"], s["total"])}

def update_project(project_id: str, data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    p = _get_project_by_id(project_id)
    if not p: return None
    if data.get("name"): p["name"] = data["name"]
    if "description" in data: p["description"] = data["description"]
    if data.get("status"): p["status"] = data["status"]
    if "due_date" in data: p["due_date"] = data["due_date"]
    p["updated_at"] = datetime.utcnow()
    if "member_ids" in data and data["member_ids"] is not None:
        for mid in [m for m, v in list(_store["memberships"].items()) if v["project_id"] == project_id]:
            del _store["memberships"][mid]
        for uid in data["member_ids"]:
            add_project_member(project_id, uid, p["created_by"])
    return get_project(project_id)

def delete_project(project_id: str) -> bool:
    if project_id not in _store["projects"]: return False
    for tid in [t for t, v in list(_store["tasks"].items()) if v["project_id"] == project_id]:
        del _store["tasks"][tid]
    for mid in [m for m, v in list(_store["memberships"].items()) if v["project_id"] == project_id]:
        del _store["memberships"][mid]
    del _store["projects"][project_id]
    return True

def get_project_stats() -> Dict[str, int]:
    projects = list(_store["projects"].values())
    return {"total_projects": len(projects), "on_track": sum(1 for p in projects if p["status"] == "on_track"), "at_risk": sum(1 for p in projects if p["status"] == "at_risk"), "overdue": sum(1 for p in projects if p["status"] == "overdue"), "planning": sum(1 for p in projects if p["status"] == "planning"), "completed": sum(1 for p in projects if p["status"] == "completed"), "total_tasks": len(_store["tasks"])}

def get_project_members_list(project_id: str) -> Optional[List[Dict[str, Any]]]:
    if not _get_project_by_id(project_id): return None
    return _get_project_members(project_id)

def create_user(data: Dict[str, Any], invited_by: Optional[str] = None) -> Dict[str, Any]:
    uid = str(uuid.uuid4())
    now = datetime.utcnow()
    user = {"id": uid, "full_name": data["full_name"], "email": data["email"], "role": data.get("role", "member"), "status": "pending", "avatar_color": data.get("avatar_color", "#4A90D9"), "joined_at": now, "invited_by": invited_by, "invite_expiry": now + timedelta(days=7), "resend_count": 0}
    _store["users"][uid] = user
    for pid in data.get("project_ids", []):
        add_project_member(pid, uid, invited_by or uid)
    return user

def get_users(search: Optional[str] = None, role: Optional[str] = None, status: Optional[str] = None, sort_by: str = "joined_at", order: str = "desc", page: int = 1, page_size: int = 20) -> Dict[str, Any]:
    users = list(_store["users"].values())
    if search:
        sl = search.lower()
        users = [u for u in users if sl in u["full_name"].lower() or sl in u["email"].lower()]
    if role: users = [u for u in users if u["role"] == role]
    if status: users = [u for u in users if u["status"] == status]
    def sort_key(u):
        if sort_by == "full_name": return u["full_name"].lower()
        if sort_by == "email": return u["email"].lower()
        if sort_by == "role": return u["role"]
        if sort_by == "status": return u["status"]
        return u["joined_at"]
    users.sort(key=sort_key, reverse=(order == "desc"))
    total = len(users)
    total_pages = (total + page_size - 1) // page_size if page_size > 0 else 1
    paginated = users[(page-1)*page_size:page*page_size]
    items = []
    for u in paginated:
        projs = _get_user_projects(u["id"])
        items.append({"id": u["id"], "full_name": u["full_name"], "email": u["email"], "role": u["role"], "status": u["status"], "avatar_color": u["avatar_color"], "initials": _get_initials(u["full_name"]), "joined_at": u["joined_at"], "assigned_projects": [{"id": p["id"], "name": p["name"]} for p in projs[:3]], "tasks_count": _get_user_tasks_count(u["id"])})
    return {"items": items, "pagination": {"page": page, "page_size": page_size, "total_items": total, "total_pages": total_pages}}

def get_user(user_id: str) -> Optional[Dict[str, Any]]:
    u = _get_user_by_id(user_id)
    if not u: return None
    return {**u, "initials": _get_initials(u["full_name"]), "assigned_projects": _get_user_projects(user_id), "tasks_count": _get_user_tasks_count(user_id)}

def update_user(user_id: str, data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    u = _get_user_by_id(user_id)
    if not u: return None
    if data.get("full_name"): u["full_name"] = data["full_name"]
    if data.get("email"): u["email"] = data["email"]
    if data.get("role"): u["role"] = data["role"]
    if data.get("status"): u["status"] = data["status"]
    if data.get("avatar_color"): u["avatar_color"] = data["avatar_color"]
    return get_user(user_id)

def delete_user(user_id: str) -> bool:
    if user_id not in _store["users"]: return False
    for mid in [m for m, v in list(_store["memberships"].items()) if v["user_id"] == user_id]:
        del _store["memberships"][mid]
    for t in _store["tasks"].values():
        if t.get("assignee_id") == user_id: t["assignee_id"] = None
    del _store["users"][user_id]
    return True

def get_user_stats() -> Dict[str, int]:
    users = list(_store["users"].values())
    return {"total_users": len(users), "admins": sum(1 for u in users if u["role"] == "admin"), "members": sum(1 for u in users if u["role"] == "member"), "active": sum(1 for u in users if u["status"] == "active"), "pending": sum(1 for u in users if u["status"] == "pending"), "inactive": sum(1 for u in users if u["status"] == "inactive"), "total_tasks": sum(_get_user_tasks_count(u["id"]) for u in users)}

def resend_user_invite(user_id: str) -> Optional[Dict[str, Any]]:
    u = _get_user_by_id(user_id)
    if not u: return None
    if u["status"] != "pending": return {"error": "not_pending"}
    if u["resend_count"] >= 3: return {"error": "max_resends"}
    u["resend_count"] += 1
    u["invite_expiry"] = datetime.utcnow() + timedelta(days=7)
    return {"message": "Invitation resent successfully", "resend_count": u["resend_count"]}

def revoke_user_invite(user_id: str) -> Optional[Dict[str, Any]]:
    u = _get_user_by_id(user_id)
    if not u: return None
    if u["status"] != "pending": return {"error": "not_pending"}
    delete_user(user_id)
    return {"success": True}

def get_user_projects_list(user_id: str) -> Optional[Dict[str, Any]]:
    if not _get_user_by_id(user_id): return None
    projs = _get_user_projects(user_id)
    return {"projects": projs, "total_tasks_assigned": sum(p["tasks_total"] for p in projs)}

def update_user_projects(user_id: str, project_ids: List[str]) -> Optional[Dict[str, Any]]:
    if not _get_user_by_id(user_id): return None
    for mid in [m for m, v in list(_store["memberships"].items()) if v["user_id"] == user_id]:
        del _store["memberships"][mid]
    for pid in project_ids:
        add_project_member(pid, user_id, user_id)
    return get_user_projects_list(user_id)

def create_task(data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    if not _get_project_by_id(data["project_id"]): return None
    tid = str(uuid.uuid4())
    now = datetime.utcnow()
    task = {"id": tid, "project_id": data["project_id"], "title": data["title"], "description": data.get("description"), "status": data.get("status", "todo"), "assignee_id": data.get("assignee_id"), "due_date": data.get("due_date"), "created_at": now, "updated_at": now}
    _store["tasks"][tid] = task
    return task

def get_tasks(project_id: Optional[str] = None, assignee_id: Optional[str] = None, status: Optional[str] = None, search: Optional[str] = None, sort_by: str = "created_at", order: str = "desc", page: int = 1, page_size: int = 20) -> Dict[str, Any]:
    tasks = list(_store["tasks"].values())
    if project_id: tasks = [t for t in tasks if t["project_id"] == project_id]
    if assignee_id: tasks = [t for t in tasks if t.get("assignee_id") == assignee_id]
    if status: tasks = [t for t in tasks if t["status"] == status]
    if search:
        sl = search.lower()
        tasks = [t for t in tasks if sl in t["title"].lower()]
    def sort_key(t):
        if sort_by == "title": return t["title"].lower()
        if sort_by == "status": return t["status"]
        if sort_by == "due_date": return t.get("due_date") or date.max
        return t["created_at"]
    tasks.sort(key=sort_key, reverse=(order == "desc"))
    total = len(tasks)
    total_pages = (total + page_size - 1) // page_size if page_size > 0 else 1
    paginated = tasks[(page-1)*page_size:page*page_size]
    items = []
    for t in paginated:
        assignee = None
        if t.get("assignee_id"):
            u = _get_user_by_id(t["assignee_id"])
            if u: assignee = {"id": u["id"], "full_name": u["full_name"], "email": u["email"], "avatar_color": u["avatar_color"], "initials": _get_initials(u["full_name"])}
        items.append({"id": t["id"], "project_id": t["project_id"], "title": t["title"], "description": t.get("description"), "status": t["status"], "assignee": assignee, "due_date": t.get("due_date"), "is_overdue": _is_overdue(t.get("due_date"), t["status"]), "created_at": t["created_at"], "updated_at": t["updated_at"]})
    return {"items": items, "pagination": {"page": page, "page_size": page_size, "total_items": total, "total_pages": total_pages}}

def get_task(task_id: str) -> Optional[Dict[str, Any]]:
    t = _store["tasks"].get(task_id)
    if not t: return None
    assignee = None
    if t.get("assignee_id"):
        u = _get_user_by_id(t["assignee_id"])
        if u: assignee = {"id": u["id"], "full_name": u["full_name"], "email": u["email"], "avatar_color": u["avatar_color"], "initials": _get_initials(u["full_name"])}
    return {**t, "assignee": assignee, "is_overdue": _is_overdue(t.get("due_date"), t["status"])}

def update_task(task_id: str, data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    t = _store["tasks"].get(task_id)
    if not t: return None
    if data.get("title"): t["title"] = data["title"]
    if "description" in data: t["description"] = data["description"]
    if data.get("status"): t["status"] = data["status"]
    if "assignee_id" in data: t["assignee_id"] = data["assignee_id"]
    if "due_date" in data: t["due_date"] = data["due_date"]
    t["updated_at"] = datetime.utcnow()
    return get_task(task_id)

def delete_task(task_id: str) -> bool:
    if task_id not in _store["tasks"]: return False
    del _store["tasks"][task_id]
    return True

def get_workspace_settings() -> Dict[str, Any]:
    return _store.get("workspace", {})

def update_workspace_settings(data: Dict[str, Any]) -> Dict[str, Any]:
    ws = _store.get("workspace", {})
    if data.get("name"): ws["name"] = data["name"]
    if data.get("timezone"): ws["timezone"] = data["timezone"]
    if data.get("date_format"): ws["date_format"] = data["date_format"]
    ws["updated_at"] = datetime.utcnow()
    return ws

def get_current_user_id() -> str:
    for u in _store["users"].values():
        if u["email"] == "you@acme.com":
            return u["id"]
    return list(_store["users"].keys())[0] if _store["users"] else ""
