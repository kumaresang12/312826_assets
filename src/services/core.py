import uuid
from datetime import datetime
from typing import Optional, List, Dict, Any

_store: Dict[str, Dict[str, Any]] = {"tenants": {}, "clients": {}, "projects": {}, "steps": {}, "tasks": {}, "users": {}, "chats": {}, "messages": {}, "favorites": {}, "marketplace_items": {}, "activities": {}}
CURRENT_USER_ID = "user-001"
CURRENT_TENANT_ID = "tenant-001"

def _now(): return datetime.utcnow()
def _id(): return str(uuid.uuid4())

def get_worklist(user_id: str, search: str = None, status: str = None, client_id: str = None, project_id: str = None, sort_by: str = "created_at", order: str = "desc", page: int = 1, page_size: int = 10):
    items = []
    for task in _store["tasks"].values():
        if task.get("assignee_id") != user_id: continue
        step = _store["steps"].get(task["step_id"])
        if not step: continue
        proj = _store["projects"].get(step["project_id"])
        if not proj: continue
        cli = _store["clients"].get(proj["client_id"])
        if not cli: continue
        if status and task["status"] != status: continue
        if client_id and cli["id"] != client_id: continue
        if project_id and proj["id"] != project_id: continue
        if search and not (search.lower() in cli["name"].lower() or search.lower() in proj["name"].lower() or search.lower() in step["name"].lower()): continue
        items.append({"id": task["id"], "client": {"id": cli["id"], "name": cli["name"]}, "project": {"id": proj["id"], "name": proj["name"]}, "step": {"id": step["id"], "name": step["name"], "phase": step.get("phase")}, "task": {"id": task["id"], "name": task["name"]}, "status": task["status"], "due_date": task.get("due_date"), "assigned_at": task.get("assigned_at", task["created_at"]), "created_at": task["created_at"]})
    items.sort(key=lambda x: x.get(sort_by, x["created_at"]) or datetime.min, reverse=(order == "desc"))
    total = len(items)
    return {"data": items[(page-1)*page_size:page*page_size], "pagination": {"page": page, "page_size": page_size, "total_items": total, "total_pages": (total + page_size - 1) // page_size if total else 0}}

def update_task_status(task_id: str, status: str, user_id: str):
    task = _store["tasks"].get(task_id)
    if not task: return None
    task["status"], task["updated_at"] = status, _now()
    if status == "COMPLETED": task["completed_at"], task["completed_by"] = _now(), user_id
    return {"id": task["id"], "status": task["status"], "completed_at": task.get("completed_at"), "completed_by": task.get("completed_by")}

def export_worklist(user_id, search=None, status=None): return get_worklist(user_id, search, status, page_size=10000)["data"]

def get_clients(tenant_id, search=None, sort_by="name", order="asc", page=1, page_size=25):
    clients = [{**c, "project_count": len([p for p in _store["projects"].values() if p["client_id"]==c["id"]])} for c in _store["clients"].values() if c["tenant_id"]==tenant_id]
    if search: clients = [c for c in clients if search.lower() in c["name"].lower()]
    clients.sort(key=lambda x: x["name"].lower(), reverse=(order=="desc"))
    total = len(clients)
    return {"data": clients[(page-1)*page_size:page*page_size], "pagination": {"page": page, "page_size": page_size, "total_items": total, "total_pages": (total+page_size-1)//page_size if total else 0}}

def get_client(client_id, tenant_id):
    c = _store["clients"].get(client_id)
    if c and c["tenant_id"]==tenant_id: return {**c, "project_count": len([p for p in _store["projects"].values() if p["client_id"]==client_id])}
    return None

def create_client(tenant_id, name):
    cid = _id()
    c = {"id": cid, "tenant_id": tenant_id, "name": name, "created_at": _now(), "updated_at": _now()}
    _store["clients"][cid] = c
    return {**c, "project_count": 0}

def update_client(client_id, tenant_id, name=None):
    c = _store["clients"].get(client_id)
    if not c or c["tenant_id"]!=tenant_id: return None
    if name: c["name"] = name
    c["updated_at"] = _now()
    return {**c, "project_count": len([p for p in _store["projects"].values() if p["client_id"]==client_id])}

def delete_client(client_id, tenant_id):
    c = _store["clients"].get(client_id)
    if not c or c["tenant_id"]!=tenant_id: return False
    del _store["clients"][client_id]
    return True

def _enrich_project(p, user_id):
    cli = _store["clients"].get(p["client_id"], {})
    sids = [s["id"] for s in _store["steps"].values() if s["project_id"]==p["id"]]
    tasks = [t for t in _store["tasks"].values() if t["step_id"] in sids]
    return {**p, "client_name": cli.get("name","Unknown"), "is_favorite": any(f["project_id"]==p["id"] and f["user_id"]==user_id for f in _store["favorites"].values()), "task_count": len(tasks), "completed_task_count": len([t for t in tasks if t["status"]=="COMPLETED"])}

def get_projects(tenant_id, user_id, search=None, client_id=None, status=None, sort_by="updated_at", order="desc", page=1, page_size=25):
    tcids = {c["id"] for c in _store["clients"].values() if c["tenant_id"]==tenant_id}
    projects = [_enrich_project(p, user_id) for p in _store["projects"].values() if p["client_id"] in tcids]
    if search: projects = [p for p in projects if search.lower() in p["name"].lower()]
    if client_id: projects = [p for p in projects if p["client_id"]==client_id]
    if status: projects = [p for p in projects if p["status"]==status]
    projects.sort(key=lambda x: x.get(sort_by, x["updated_at"]), reverse=(order=="desc"))
    total = len(projects)
    return {"data": projects[(page-1)*page_size:page*page_size], "pagination": {"page": page, "page_size": page_size, "total_items": total, "total_pages": (total+page_size-1)//page_size if total else 0}}

def get_project(project_id, user_id):
    p = _store["projects"].get(project_id)
    if not p: return None
    enriched = _enrich_project(p, user_id)
    enriched["steps"] = sorted([{**s, "task_count": len([t for t in _store["tasks"].values() if t["step_id"]==s["id"]]), "completed_task_count": len([t for t in _store["tasks"].values() if t["step_id"]==s["id"] and t["status"]=="COMPLETED"])} for s in _store["steps"].values() if s["project_id"]==project_id], key=lambda x: x["sequence_order"])
    return enriched

def create_project(client_id, name, description=None):
    if client_id not in _store["clients"]: return None
    pid = _id()
    p = {"id": pid, "client_id": client_id, "name": name, "description": description, "status": "ACTIVE", "created_at": _now(), "updated_at": _now()}
    _store["projects"][pid] = p
    return _enrich_project(p, CURRENT_USER_ID)

def update_project(project_id, name=None, description=None, status=None):
    p = _store["projects"].get(project_id)
    if not p: return None
    if name: p["name"] = name
    if description is not None: p["description"] = description
    if status: p["status"] = status
    p["updated_at"] = _now()
    return _enrich_project(p, CURRENT_USER_ID)

def delete_project(project_id):
    if project_id not in _store["projects"]: return False
    del _store["projects"][project_id]
    return True

def add_to_favorites(user_id, project_id):
    p = _store["projects"].get(project_id)
    if not p or any(f["project_id"]==project_id and f["user_id"]==user_id for f in _store["favorites"].values()): return None
    fid = _id()
    fav = {"id": fid, "user_id": user_id, "project_id": project_id, "created_at": _now()}
    _store["favorites"][fid] = fav
    return {**fav, "project": _enrich_project(p, user_id)}

def remove_from_favorites(user_id, project_id):
    fav = next((f for f in _store["favorites"].values() if f["user_id"]==user_id and f["project_id"]==project_id), None)
    if not fav: return False
    del _store["favorites"][fav["id"]]
    return True

def get_favorites(user_id, page=1, page_size=25):
    favs = [{**f, "project": _enrich_project(_store["projects"][f["project_id"]], user_id)} for f in _store["favorites"].values() if f["user_id"]==user_id and f["project_id"] in _store["projects"]]
    total = len(favs)
    return {"data": favs[(page-1)*page_size:page*page_size], "pagination": {"page": page, "page_size": page_size, "total_items": total, "total_pages": (total+page_size-1)//page_size if total else 0}}

def get_tasks(step_id=None, project_id=None, assignee_id=None, status=None, sort_by="created_at", order="desc", page=1, page_size=25):
    tasks = list(_store["tasks"].values())
    if step_id: tasks = [t for t in tasks if t["step_id"]==step_id]
    if project_id:
        sids = {s["id"] for s in _store["steps"].values() if s["project_id"]==project_id}
        tasks = [t for t in tasks if t["step_id"] in sids]
    if assignee_id: tasks = [t for t in tasks if t.get("assignee_id")==assignee_id]
    if status: tasks = [t for t in tasks if t["status"]==status]
    tasks = [{**t, "assignee_name": _store["users"].get(t.get("assignee_id") or "", {}).get("display_name")} for t in tasks]
    tasks.sort(key=lambda x: x.get(sort_by, x["created_at"]) or datetime.min, reverse=(order=="desc"))
    total = len(tasks)
    return {"data": tasks[(page-1)*page_size:page*page_size], "pagination": {"page": page, "page_size": page_size, "total_items": total, "total_pages": (total+page_size-1)//page_size if total else 0}}

def get_task(task_id):
    t = _store["tasks"].get(task_id)
    if t: return {**t, "assignee_name": _store["users"].get(t.get("assignee_id") or "", {}).get("display_name")}
    return None

def create_task(step_id, name, assignee_id=None, due_date=None):
    if step_id not in _store["steps"]: return None
    tid = _id()
    t = {"id": tid, "step_id": step_id, "assignee_id": assignee_id, "name": name, "status": "PENDING", "due_date": due_date, "completed_at": None, "completed_by": None, "assigned_at": _now() if assignee_id else None, "created_at": _now(), "updated_at": _now()}
    _store["tasks"][tid] = t
    return {**t, "assignee_name": _store["users"].get(assignee_id or "", {}).get("display_name")}

def update_task(task_id, name=None, assignee_id=None, status=None, due_date=None):
    t = _store["tasks"].get(task_id)
    if not t: return None
    if name: t["name"] = name
    if assignee_id is not None: t["assignee_id"] = assignee_id
    if status: t["status"] = status
    if due_date is not None: t["due_date"] = due_date
    t["updated_at"] = _now()
    return {**t, "assignee_name": _store["users"].get(t.get("assignee_id") or "", {}).get("display_name")}

def delete_task(task_id):
    if task_id in _store["tasks"]: del _store["tasks"][task_id]; return True
    return False

def _enrich_chat(c):
    p = _store["projects"].get(c.get("project_id") or "")
    return {**c, "project_name": p["name"] if p else None}

def create_chat(user_id, title, project_id=None):
    cid = _id()
    c = {"id": cid, "user_id": user_id, "title": title, "project_id": project_id if project_id in _store["projects"] else None, "is_archived": False, "last_message_at": None, "created_at": _now()}
    _store["chats"][cid] = c
    return _enrich_chat(c)

def get_chats(user_id, is_archived=None, project_id=None, search=None, sort_by="last_message_at", order="desc", page=1, page_size=25):
    chats = [c for c in _store["chats"].values() if c["user_id"]==user_id]
    if is_archived is not None: chats = [c for c in chats if c["is_archived"]==is_archived]
    if project_id: chats = [c for c in chats if c.get("project_id")==project_id]
    if search: chats = [c for c in chats if search.lower() in c["title"].lower()]
    chats = [_enrich_chat(c) for c in chats]
    chats.sort(key=lambda x: x.get(sort_by) or datetime.min, reverse=(order=="desc"))
    total = len(chats)
    return {"data": chats[(page-1)*page_size:page*page_size], "pagination": {"page": page, "page_size": page_size, "total_items": total, "total_pages": (total+page_size-1)//page_size if total else 0}}

def get_recent_chats(user_id, limit=5):
    chats = sorted([c for c in _store["chats"].values() if c["user_id"]==user_id and not c["is_archived"]], key=lambda x: x["last_message_at"] or x["created_at"], reverse=True)
    return [_enrich_chat(c) for c in chats[:limit]]

def get_chat(chat_id, user_id):
    c = _store["chats"].get(chat_id)
    if not c or c["user_id"]!=user_id: return None
    enriched = _enrich_chat(c)
    enriched["messages"] = sorted([m for m in _store["messages"].values() if m["chat_id"]==chat_id], key=lambda x: x["created_at"])
    return enriched

def update_chat(chat_id, user_id, title=None, is_archived=None):
    c = _store["chats"].get(chat_id)
    if not c or c["user_id"]!=user_id: return None
    if title: c["title"] = title
    if is_archived is not None: c["is_archived"] = is_archived
    return _enrich_chat(c)

def archive_chat(chat_id, user_id, is_archived): return update_chat(chat_id, user_id, is_archived=is_archived)

def delete_chat(chat_id, user_id):
    c = _store["chats"].get(chat_id)
    if not c or c["user_id"]!=user_id: return False
    del _store["chats"][chat_id]
    return True

def get_chat_messages(chat_id, user_id, page=1, page_size=50):
    c = _store["chats"].get(chat_id)
    if not c or c["user_id"]!=user_id: return None
    msgs = sorted([m for m in _store["messages"].values() if m["chat_id"]==chat_id], key=lambda x: x["created_at"])
    total = len(msgs)
    return {"data": msgs[(page-1)*page_size:page*page_size], "pagination": {"page": page, "page_size": page_size, "total_items": total, "total_pages": (total+page_size-1)//page_size if total else 0}}

def create_chat_message(chat_id, user_id, content, role):
    c = _store["chats"].get(chat_id)
    if not c or c["user_id"]!=user_id: return None
    mid = _id()
    m = {"id": mid, "chat_id": chat_id, "content": content, "role": role, "created_at": _now()}
    _store["messages"][mid] = m
    c["last_message_at"] = _now()
    return m

def get_dashboard_stats(user_id, tenant_id):
    tasks = [t for t in _store["tasks"].values() if t.get("assignee_id")==user_id]
    by_status = {}
    for t in tasks: by_status[t["status"]] = by_status.get(t["status"], 0) + 1
    tcids = {c["id"] for c in _store["clients"].values() if c["tenant_id"]==tenant_id}
    return {"total_tasks": len(tasks), "pending_tasks": len(tasks)-by_status.get("COMPLETED",0), "completed_tasks": by_status.get("COMPLETED",0), "overdue_tasks": 0, "active_projects": len([p for p in _store["projects"].values() if p["client_id"] in tcids and p["status"]=="ACTIVE"]), "total_clients": len(tcids), "tasks_by_status": by_status}

def get_recent_activity(user_id, tenant_id, limit=10):
    return sorted([a for a in _store["activities"].values() if a["tenant_id"]==tenant_id], key=lambda x: x["created_at"], reverse=True)[:limit]

def get_marketplace_items(search=None, category=None, sort_by="name", order="asc", page=1, page_size=25):
    items = list(_store["marketplace_items"].values())
    if search: items = [i for i in items if search.lower() in i["name"].lower()]
    if category: items = [i for i in items if i["category"]==category]
    items.sort(key=lambda x: x.get(sort_by, x["name"]), reverse=(order=="desc"))
    total = len(items)
    return {"data": items[(page-1)*page_size:page*page_size], "pagination": {"page": page, "page_size": page_size, "total_items": total, "total_pages": (total+page_size-1)//page_size if total else 0}}

def get_marketplace_item(item_id): return _store["marketplace_items"].get(item_id)

def get_current_user(user_id): return _store["users"].get(user_id)

def get_navigation_data(user_id):
    user = _store["users"].get(user_id)
    recent_projects = sorted(_store["projects"].values(), key=lambda x: x["updated_at"], reverse=True)[:5]
    recent_chats = get_recent_chats(user_id, 5)
    return {"user": user, "recent_projects": [{"id": p["id"], "name": p["name"]} for p in recent_projects], "recent_chats": recent_chats}
