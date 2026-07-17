import uuid
from datetime import datetime, date
from typing import Optional, List, Dict, Any
import random

# In-memory storage
_store: Dict[str, Dict[str, Any]] = {
    "users": {},
    "projects": {},
    "project_members": {},
    "tasks": {},
}


def _generate_id() -> str:
    return str(uuid.uuid4())


def _generate_avatar_color() -> str:
    colors = ["#818CF8", "#F472B6", "#34D399", "#FBBF24", "#6366F1", "#EF4444"]
    return random.choice(colors)


def _now() -> datetime:
    return datetime.utcnow()


def _seed():
    if _store["users"] or _store["projects"]:
        return
    
    user1_id = _generate_id()
    user2_id = _generate_id()
    user3_id = _generate_id()
    user4_id = _generate_id()
    
    _store["users"][user1_id] = {
        "id": user1_id, "email": "sarah@acme.com", "full_name": "Sarah Lin",
        "role": "member", "status": "active", "avatar_color": "#818CF8",
        "joined_at": datetime(2026, 7, 2), "invitation_sent_at": None,
        "created_at": datetime(2026, 7, 2), "updated_at": datetime(2026, 7, 2),
    }
    _store["users"][user2_id] = {
        "id": user2_id, "email": "james@acme.com", "full_name": "James M.",
        "role": "member", "status": "active", "avatar_color": "#F472B6",
        "joined_at": datetime(2026, 7, 3), "invitation_sent_at": None,
        "created_at": datetime(2026, 7, 3), "updated_at": datetime(2026, 7, 3),
    }
    _store["users"][user3_id] = {
        "id": user3_id, "email": "kira@acme.com", "full_name": "Kira P.",
        "role": "member", "status": "active", "avatar_color": "#34D399",
        "joined_at": datetime(2026, 7, 5), "invitation_sent_at": None,
        "created_at": datetime(2026, 7, 5), "updated_at": datetime(2026, 7, 5),
    }
    _store["users"][user4_id] = {
        "id": user4_id, "email": "you@acme.com", "full_name": "You",
        "role": "admin", "status": "active", "avatar_color": "#FBBF24",
        "joined_at": datetime(2026, 7, 1), "invitation_sent_at": None,
        "created_at": datetime(2026, 7, 1), "updated_at": datetime(2026, 7, 1),
    }
    
    project1_id = _generate_id()
    project2_id = _generate_id()
    project3_id = _generate_id()
    project4_id = _generate_id()
    
    _store["projects"][project1_id] = {
        "id": project1_id, "name": "Website Redesign Q3",
        "description": "Redesign the company website with updated branding and improved user experience.",
        "status": "on_track", "due_date": date(2026, 9, 30),
        "created_at": datetime(2026, 6, 1), "updated_at": datetime(2026, 6, 1),
    }
    _store["projects"][project2_id] = {
        "id": project2_id, "name": "Mobile App v2",
        "description": "Second version of the mobile application.",
        "status": "at_risk", "due_date": date(2026, 8, 15),
        "created_at": datetime(2026, 6, 2), "updated_at": datetime(2026, 6, 2),
    }
    _store["projects"][project3_id] = {
        "id": project3_id, "name": "Q3 Marketing Campaign",
        "description": "Marketing campaign for Q3.",
        "status": "on_track", "due_date": date(2026, 7, 31),
        "created_at": datetime(2026, 6, 3), "updated_at": datetime(2026, 6, 3),
    }
    _store["projects"][project4_id] = {
        "id": project4_id, "name": "Brand Refresh",
        "description": "Refresh brand identity.",
        "status": "planning", "due_date": date(2026, 10, 15),
        "created_at": datetime(2026, 6, 4), "updated_at": datetime(2026, 6, 4),
    }
    
    _store["project_members"][f"{project1_id}:{user1_id}"] = {"project_id": project1_id, "user_id": user1_id, "assigned_at": datetime(2026, 6, 1)}
    _store["project_members"][f"{project1_id}:{user2_id}"] = {"project_id": project1_id, "user_id": user2_id, "assigned_at": datetime(2026, 6, 1)}
    _store["project_members"][f"{project2_id}:{user3_id}"] = {"project_id": project2_id, "user_id": user3_id, "assigned_at": datetime(2026, 6, 2)}
    _store["project_members"][f"{project3_id}:{user2_id}"] = {"project_id": project3_id, "user_id": user2_id, "assigned_at": datetime(2026, 6, 3)}
    _store["project_members"][f"{project4_id}:{user4_id}"] = {"project_id": project4_id, "user_id": user4_id, "assigned_at": datetime(2026, 6, 4)}
    _store["project_members"][f"{project4_id}:{user3_id}"] = {"project_id": project4_id, "user_id": user3_id, "assigned_at": datetime(2026, 6, 4)}
    
    for i in range(29):
        task_id = _generate_id()
        status = "completed" if i < 18 else ("in_progress" if i < 25 else "todo")
        _store["tasks"][task_id] = {
            "id": task_id, "project_id": project1_id, "title": f"Task {i+1}",
            "status": status, "due_date": None, "assignee_id": user1_id if i % 2 == 0 else user2_id,
            "created_at": datetime(2026, 6, 1), "updated_at": datetime(2026, 6, 1),
        }
    for i in range(20):
        task_id = _generate_id()
        status = "completed" if i < 7 else ("in_progress" if i < 15 else "todo")
        _store["tasks"][task_id] = {
            "id": task_id, "project_id": project2_id, "title": f"Task {i+1}",
            "status": status, "due_date": None, "assignee_id": user3_id,
            "created_at": datetime(2026, 6, 2), "updated_at": datetime(2026, 6, 2),
        }
    for i in range(30):
        task_id = _generate_id()
        status = "completed" if i < 24 else ("in_progress" if i < 28 else "todo")
        _store["tasks"][task_id] = {
            "id": task_id, "project_id": project3_id, "title": f"Task {i+1}",
            "status": status, "due_date": None, "assignee_id": user2_id,
            "created_at": datetime(2026, 6, 3), "updated_at": datetime(2026, 6, 3),
        }
    for i in range(25):
        task_id = _generate_id()
        status = "completed" if i < 3 else ("in_progress" if i < 10 else "todo")
        _store["tasks"][task_id] = {
            "id": task_id, "project_id": project4_id, "title": f"Task {i+1}",
            "status": status, "due_date": None, "assignee_id": user4_id if i % 2 == 0 else user3_id,
            "created_at": datetime(2026, 6, 4), "updated_at": datetime(2026, 6, 4),
        }


def _get_project_members(project_id: str) -> List[Dict[str, Any]]:
    members = []
    for key, pm in _store["project_members"].items():
        if pm["project_id"] == project_id:
            user = _store["users"].get(pm["user_id"])
            if user:
                members.append({
                    "id": user["id"], "full_name": user["full_name"],
                    "email": user["email"], "avatar_color": user["avatar_color"],
                    "assigned_at": pm["assigned_at"],
                })
    return members


def _get_task_summary(project_id: str) -> Dict[str, int]:
    total = completed = in_progress = overdue = 0
    today = date.today()
    for task in _store["tasks"].values():
        if task["project_id"] == project_id:
            total += 1
            if task["status"] == "completed":
                completed += 1
            elif task["status"] == "in_progress":
                in_progress += 1
            if task["status"] != "completed" and task["due_date"] and task["due_date"] < today:
                overdue += 1
    return {"total": total, "completed": completed, "in_progress": in_progress, "overdue": overdue}


def _calculate_progress(project_id: str) -> int:
    summary = _get_task_summary(project_id)
    if summary["total"] == 0:
        return 0
    return int((summary["completed"] / summary["total"]) * 100)


def get_projects(search: Optional[str] = None, status: Optional[str] = None, member_id: Optional[str] = None,
                 sort_by: str = "created_at", order: str = "desc", page: int = 1, page_size: int = 20) -> Dict[str, Any]:
    projects = list(_store["projects"].values())
    if search:
        sl = search.lower()
        projects = [p for p in projects if sl in p["name"].lower() or (p.get("description") and sl in p["description"].lower())]
    if status:
        projects = [p for p in projects if p["status"] == status]
    if member_id:
        pids = {pm["project_id"] for pm in _store["project_members"].values() if pm["user_id"] == member_id}
        projects = [p for p in projects if p["id"] in pids]
    reverse = order == "desc"
    if sort_by == "name":
        projects.sort(key=lambda p: p["name"].lower(), reverse=reverse)
    elif sort_by == "status":
        projects.sort(key=lambda p: p["status"], reverse=reverse)
    elif sort_by == "due_date":
        projects.sort(key=lambda p: p["due_date"] or date.max, reverse=reverse)
    elif sort_by == "progress":
        projects.sort(key=lambda p: _calculate_progress(p["id"]), reverse=reverse)
    else:
        projects.sort(key=lambda p: p["created_at"], reverse=reverse)
    total_items = len(projects)
    total_pages = (total_items + page_size - 1) // page_size if total_items > 0 else 0
    projects = projects[(page - 1) * page_size:page * page_size]
    items = []
    for p in projects:
        members = _get_project_members(p["id"])
        items.append({
            "id": p["id"], "name": p["name"], "status": p["status"], "due_date": p["due_date"],
            "members": [{"id": m["id"], "full_name": m["full_name"], "email": m["email"], "avatar_color": m["avatar_color"]} for m in members],
            "task_summary": _get_task_summary(p["id"]), "progress": _calculate_progress(p["id"]),
            "created_at": p["created_at"], "updated_at": p["updated_at"],
        })
    return {"items": items, "pagination": {"page": page, "page_size": page_size, "total_items": total_items, "total_pages": total_pages}}


def get_project(project_id: str) -> Optional[Dict[str, Any]]:
    project = _store["projects"].get(project_id)
    if not project:
        return None
    members = _get_project_members(project_id)
    return {
        "id": project["id"], "name": project["name"], "description": project.get("description"),
        "status": project["status"], "due_date": project["due_date"], "members": members,
        "task_summary": _get_task_summary(project_id), "progress": _calculate_progress(project_id),
        "created_at": project["created_at"], "updated_at": project["updated_at"],
    }


def create_project(data: Dict[str, Any]) -> Dict[str, Any]:
    project_id = _generate_id()
    now = _now()
    project = {
        "id": project_id, "name": data["name"], "description": data.get("description"),
        "status": data.get("status", "planning"), "due_date": data.get("due_date"),
        "created_at": now, "updated_at": now,
    }
    _store["projects"][project_id] = project
    for user_id in data.get("member_ids", []):
        if user_id in _store["users"]:
            _store["project_members"][f"{project_id}:{user_id}"] = {"project_id": project_id, "user_id": user_id, "assigned_at": now}
    return get_project(project_id)


def update_project(project_id: str, data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    project = _store["projects"].get(project_id)
    if not project:
        return None
    now = _now()
    if "name" in data and data["name"] is not None:
        project["name"] = data["name"]
    if "description" in data:
        project["description"] = data["description"]
    if "status" in data and data["status"] is not None:
        project["status"] = data["status"]
    if "due_date" in data:
        project["due_date"] = data["due_date"]
    project["updated_at"] = now
    if "member_ids" in data and data["member_ids"] is not None:
        for k in [k for k in _store["project_members"] if k.startswith(f"{project_id}:")]:
            del _store["project_members"][k]
        for user_id in data["member_ids"]:
            if user_id in _store["users"]:
                _store["project_members"][f"{project_id}:{user_id}"] = {"project_id": project_id, "user_id": user_id, "assigned_at": now}
    return get_project(project_id)


def delete_project(project_id: str) -> bool:
    if project_id not in _store["projects"]:
        return False
    del _store["projects"][project_id]
    for k in [k for k in _store["project_members"] if k.startswith(f"{project_id}:")]:
        del _store["project_members"][k]
    for tid in [t["id"] for t in _store["tasks"].values() if t["project_id"] == project_id]:
        del _store["tasks"][tid]
    return True


def add_project_member(project_id: str, user_id: str) -> Optional[Dict[str, Any]]:
    if project_id not in _store["projects"] or user_id not in _store["users"]:
        return None
    key = f"{project_id}:{user_id}"
    if key not in _store["project_members"]:
        _store["project_members"][key] = {"project_id": project_id, "user_id": user_id, "assigned_at": _now()}
    return _store["project_members"][key]


def remove_project_member(project_id: str, user_id: str) -> bool:
    key = f"{project_id}:{user_id}"
    if key not in _store["project_members"]:
        return False
    del _store["project_members"][key]
    return True


def get_users(search: Optional[str] = None, role: Optional[str] = None, status: Optional[str] = None,
              project_id: Optional[str] = None, sort_by: str = "created_at", order: str = "desc",
              page: int = 1, page_size: int = 20) -> Dict[str, Any]:
    users = list(_store["users"].values())
    if search:
        sl = search.lower()
        users = [u for u in users if sl in u["email"].lower() or (u.get("full_name") and sl in u["full_name"].lower())]
    if role:
        users = [u for u in users if u["role"] == role]
    if status:
        users = [u for u in users if u["status"] == status]
    if project_id:
        uids = {pm["user_id"] for pm in _store["project_members"].values() if pm["project_id"] == project_id}
        users = [u for u in users if u["id"] in uids]
    reverse = order == "desc"
    if sort_by == "full_name":
        users.sort(key=lambda u: (u.get("full_name") or "").lower(), reverse=reverse)
    elif sort_by == "email":
        users.sort(key=lambda u: u["email"].lower(), reverse=reverse)
    elif sort_by == "role":
        users.sort(key=lambda u: u["role"], reverse=reverse)
    elif sort_by == "status":
        users.sort(key=lambda u: u["status"], reverse=reverse)
    elif sort_by == "joined_at":
        users.sort(key=lambda u: u.get("joined_at") or datetime.min, reverse=reverse)
    else:
        users.sort(key=lambda u: u["created_at"], reverse=reverse)
    total_items = len(users)
    total_pages = (total_items + page_size - 1) // page_size if total_items > 0 else 0
    users = users[(page - 1) * page_size:page * page_size]
    items = []
    for u in users:
        assigned_projects = [{"id": _store["projects"][pm["project_id"]]["id"], "name": _store["projects"][pm["project_id"]]["name"]}
                             for pm in _store["project_members"].values() if pm["user_id"] == u["id"] and pm["project_id"] in _store["projects"]]
        task_count = sum(1 for t in _store["tasks"].values() if t.get("assignee_id") == u["id"])
        items.append({
            "id": u["id"], "full_name": u.get("full_name"), "email": u["email"], "role": u["role"],
            "status": u["status"], "avatar_color": u.get("avatar_color"), "assigned_projects": assigned_projects,
            "task_count": task_count, "joined_at": u.get("joined_at"), "invitation_sent_at": u.get("invitation_sent_at"),
            "created_at": u["created_at"], "updated_at": u.get("updated_at"),
        })
    return {"items": items, "pagination": {"page": page, "page_size": page_size, "total_items": total_items, "total_pages": total_pages}}


def get_user(user_id: str) -> Optional[Dict[str, Any]]:
    user = _store["users"].get(user_id)
    if not user:
        return None
    assigned_projects = []
    for pm in _store["project_members"].values():
        if pm["user_id"] == user_id and pm["project_id"] in _store["projects"]:
            p = _store["projects"][pm["project_id"]]
            tc = sum(1 for t in _store["tasks"].values() if t["project_id"] == p["id"] and t.get("assignee_id") == user_id)
            assigned_projects.append({"id": p["id"], "name": p["name"], "status": p["status"], "due_date": p["due_date"], "task_count": tc, "assigned_at": pm["assigned_at"]})
    task_count = sum(1 for t in _store["tasks"].values() if t.get("assignee_id") == user_id)
    return {
        "id": user["id"], "full_name": user.get("full_name"), "email": user["email"], "role": user["role"],
        "status": user["status"], "avatar_color": user.get("avatar_color"), "assigned_projects": assigned_projects,
        "task_count": task_count, "joined_at": user.get("joined_at"), "invitation_sent_at": user.get("invitation_sent_at"),
        "created_at": user["created_at"], "updated_at": user.get("updated_at"),
    }


def invite_user(data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    for u in _store["users"].values():
        if u["email"].lower() == data["email"].lower():
            return None
    user_id = _generate_id()
    now = _now()
    user = {
        "id": user_id, "email": data["email"], "full_name": data.get("full_name"),
        "role": data.get("role", "member"), "status": "pending",
        "avatar_color": data.get("avatar_color") or _generate_avatar_color(),
        "joined_at": None, "invitation_sent_at": now, "created_at": now, "updated_at": now,
    }
    _store["users"][user_id] = user
    for pid in data.get("project_ids", []):
        if pid in _store["projects"]:
            _store["project_members"][f"{pid}:{user_id}"] = {"project_id": pid, "user_id": user_id, "assigned_at": now}
    return get_user(user_id)


def update_user(user_id: str, data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    user = _store["users"].get(user_id)
    if not user:
        return None
    now = _now()
    if "full_name" in data:
        user["full_name"] = data["full_name"]
    if "email" in data and data["email"]:
        for u in _store["users"].values():
            if u["id"] != user_id and u["email"].lower() == data["email"].lower():
                return None
        user["email"] = data["email"]
    if "role" in data and data["role"]:
        user["role"] = data["role"]
    if "status" in data and data["status"]:
        user["status"] = data["status"]
    if "avatar_color" in data:
        user["avatar_color"] = data["avatar_color"]
    user["updated_at"] = now
    if "project_ids" in data and data["project_ids"] is not None:
        for k in [k for k in _store["project_members"] if k.endswith(f":{user_id}")]:
            del _store["project_members"][k]
        for pid in data["project_ids"]:
            if pid in _store["projects"]:
                _store["project_members"][f"{pid}:{user_id}"] = {"project_id": pid, "user_id": user_id, "assigned_at": now}
    return get_user(user_id)


def remove_user(user_id: str) -> bool:
    if user_id not in _store["users"]:
        return False
    del _store["users"][user_id]
    for k in [k for k in _store["project_members"] if k.endswith(f":{user_id}")]:
        del _store["project_members"][k]
    for t in _store["tasks"].values():
        if t.get("assignee_id") == user_id:
            t["assignee_id"] = None
    return True


def resend_invitation(user_id: str) -> Optional[Dict[str, Any]]:
    user = _store["users"].get(user_id)
    if not user or user["status"] != "pending":
        return None
    user["invitation_sent_at"] = _now()
    return {"message": "Invitation resent successfully", "invitation_sent_at": user["invitation_sent_at"]}


def revoke_invitation(user_id: str) -> bool:
    user = _store["users"].get(user_id)
    if not user or user["status"] != "pending":
        return False
    del _store["users"][user_id]
    for k in [k for k in _store["project_members"] if k.endswith(f":{user_id}")]:
        del _store["project_members"][k]
    return True


_seed()
