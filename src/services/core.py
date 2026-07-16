import uuid
from datetime import datetime
from typing import Optional, List, Dict, Any

_store: Dict[str, Dict[str, Any]] = {"tenants": {}, "users": {}, "clients": {}, "projects": {}, "tasks": {}, "chats": {}, "chat_messages": {}, "favorites": {}, "marketplace_items": {}, "installations": {}, "notifications": {}, "activities": {}}
CURRENT_USER_ID = "user-001"
CURRENT_TENANT_ID = "tenant-001"

def _now(): return datetime.utcnow()
def _generate_id(): return str(uuid.uuid4())
def _get_client_name(cid): return _store["clients"].get(cid, {}).get("name", "Unknown")
def _get_project_name(pid): return _store["projects"].get(pid, {}).get("name", "Unknown")
def _get_user_name(uid): return _store["users"].get(uid, {}).get("name", "Unknown")
def _paginate(items, page, page_size):
    total = len(items)
    return items[(page-1)*page_size:page*page_size], {"page": page, "page_size": page_size, "total_items": total, "total_pages": max(1, (total + page_size - 1) // page_size)}
def _enrich_task(t): return {**t, "client_name": _get_client_name(t["client_id"]), "project_name": _get_project_name(t["project_id"]), "assignee_name": _get_user_name(t["assignee_id"])}

def _seed():
    if _store["tenants"]: return
    now = _now()
    _store["tenants"]["tenant-001"] = {"id": "tenant-001", "name": "Accenture", "status": "Active", "created_at": now, "updated_at": now}
    _store["users"]["user-001"] = {"id": "user-001", "tenant_id": "tenant-001", "name": "Matthew Hogger", "email": "matthew.hogger@accenture.com", "role": "Solution Architect", "avatar_url": None, "created_at": now, "updated_at": now}
    for c in [{"id": "client-001", "name": "Blue Wave"}, {"id": "client-002", "name": "Apex Global"}, {"id": "client-003", "name": "Meridian Corp"}]:
        _store["clients"][c["id"]] = {**c, "tenant_id": "tenant-001", "status": "Active", "created_at": now, "updated_at": now}
    for pid, cid, name, ptype, phase in [("proj-001", "client-001", "Technology Reinvention", "Digital Transformation", "Implementation"), ("proj-002", "client-001", "SAP S/4HANA Enhancement", "SAP Implementation", "Feedback Phase"), ("proj-003", "client-002", "SAP S/4HANA Optimization", "SAP Optimization", "Post-Implementation"), ("proj-004", "client-002", "SAP S/4HANA Future", "SAP Strategy", "Strategic Phase"), ("proj-005", "client-003", "SAP S/4HANA Maintenance", "SAP Maintenance", "Maintenance Phase")]:
        _store["projects"][pid] = {"id": pid, "client_id": cid, "name": name, "type": ptype, "phase": phase, "description": None, "status": "Active", "created_at": now, "updated_at": now}
    for tid, pid, title, step, status in [("task-001", "proj-001", "Profile and Insights", "Review", "Review"), ("task-002", "proj-001", "Strategy Development", "Approval", "Completed"), ("task-003", "proj-002", "Feedback Phase / Analysis", "Analysis", "Input Required"), ("task-004", "proj-002", "Implementation Review", "Review", "Review"), ("task-005", "proj-003", "Performance Testing", "Post-Implementation / Review", "Review"), ("task-006", "proj-004", "Strategic Planning", "Strategic Phase / Future Planning", "Review"), ("task-007", "proj-005", "Security Patching", "Maintenance Phase / Updates", "Review"), ("task-008", "proj-001", "Data Migration", "Implementation", "Approval"), ("task-009", "proj-001", "User Training", "Training", "Input Required"), ("task-010", "proj-002", "System Integration", "Integration", "Review"), ("task-011", "proj-003", "Load Testing", "Testing", "Approval"), ("task-012", "proj-003", "Documentation Update", "Documentation", "Completed"), ("task-013", "proj-004", "Roadmap Planning", "Planning", "Review"), ("task-014", "proj-005", "Backup Verification", "Maintenance", "Completed"), ("task-015", "proj-005", "License Renewal", "Administration", "Approval")]:
        _store["tasks"][tid] = {"id": tid, "project_id": pid, "title": title, "step": step, "status": status, "assignee_id": "user-001", "client_id": _store["projects"][pid]["client_id"], "completed_at": now if status == "Completed" else None, "created_at": now, "updated_at": now}
    _store["chats"]["chat-001"] = {"id": "chat-001", "title": "Technology Reinvention Discussion", "project_id": "proj-001", "user_id": "user-001", "archived": False, "created_at": now, "updated_at": now}
    _store["chats"]["chat-002"] = {"id": "chat-002", "title": "SAP Enhancement Questions", "project_id": "proj-002", "user_id": "user-001", "archived": False, "created_at": now, "updated_at": now}
    _store["chat_messages"]["msg-001"] = {"id": "msg-001", "chat_id": "chat-001", "role": "user", "content": "What are the key considerations?", "created_at": now}
    _store["chat_messages"]["msg-002"] = {"id": "msg-002", "chat_id": "chat-001", "role": "assistant", "content": "Key considerations include strategy alignment.", "created_at": now}
    for mid, name, desc, cat, cnt, rating in [("mp-001", "SAP Integration Template", "Pre-built SAP patterns", "templates", 1250, 4.5), ("mp-002", "AI Document Analyzer", "Intelligent processing", "ai_starters", 890, 4.8), ("mp-003", "Slack Connector", "Integrate with Slack", "integrations", 2100, 4.3)]:
        _store["marketplace_items"][mid] = {"id": mid, "name": name, "description": desc, "long_description": f"Detailed {name}", "category": cat, "icon_url": None, "screenshots": [], "version": "1.0.0", "publisher": "Accenture", "install_count": cnt, "rating": rating, "created_at": now, "updated_at": now}
    _store["notifications"]["notif-001"] = {"id": "notif-001", "user_id": "user-001", "type": "task_assigned", "title": "New Task", "message": "Assigned to Profile and Insights", "is_read": False, "entity_type": "task", "entity_id": "task-001", "created_at": now}
    _store["activities"]["act-001"] = {"id": "act-001", "user_id": "user-001", "type": "task_completed", "description": "Completed Strategy Development", "entity_type": "task", "entity_id": "task-002", "entity_name": "Strategy Development", "created_at": now}
    _store["favorites"]["fav-001"] = {"id": "fav-001", "user_id": "user-001", "entity_type": "project", "entity_id": "proj-001", "created_at": now}
_seed()

def get_worklist(user_id, search=None, status=None, client_id=None, project_id=None, sort_by="created_at", order="desc", page=1, page_size=10):
    tasks = [t for t in _store["tasks"].values() if t["assignee_id"] == user_id]
    if status: tasks = [t for t in tasks if t["status"] == status]
    if client_id: tasks = [t for t in tasks if t["client_id"] == client_id]
    if project_id: tasks = [t for t in tasks if t["project_id"] == project_id]
    if search:
        sl = search.lower()
        tasks = [t for t in tasks if sl in _get_client_name(t["client_id"]).lower() or sl in _get_project_name(t["project_id"]).lower() or sl in t["step"].lower()]
    sort_map = {"client": lambda t: _get_client_name(t["client_id"]).lower(), "project": lambda t: _get_project_name(t["project_id"]).lower(), "step": lambda t: t["step"].lower(), "task": lambda t: t["title"].lower(), "status": lambda t: t["status"].lower(), "created_at": lambda t: t["created_at"]}
    tasks = sorted(tasks, key=sort_map.get(sort_by, sort_map["created_at"]), reverse=(order == "desc"))
    paginated, pagination = _paginate(tasks, page, page_size)
    return {"items": [_enrich_task(t) for t in paginated], "pagination": pagination}

def complete_task(task_id, user_id, completed_at=None):
    task = _store["tasks"].get(task_id)
    if not task or task["assignee_id"] != user_id: return None
    if task["status"] == "Completed": raise ValueError("Already completed")
    task["status"], task["completed_at"], task["updated_at"] = "Completed", completed_at or _now(), _now()
    return _enrich_task(task)

def export_worklist(user_id, fmt="json", status=None):
    tasks = [t for t in _store["tasks"].values() if t["assignee_id"] == user_id]
    if status: tasks = [t for t in tasks if t["status"] == status]
    return [_enrich_task(t) for t in tasks]

def get_tasks(project_id=None, assignee_id=None, status=None, page=1, page_size=10):
    tasks = list(_store["tasks"].values())
    if project_id: tasks = [t for t in tasks if t["project_id"] == project_id]
    if assignee_id: tasks = [t for t in tasks if t["assignee_id"] == assignee_id]
    if status: tasks = [t for t in tasks if t["status"] == status]
    paginated, pagination = _paginate(tasks, page, page_size)
    return {"items": [_enrich_task(t) for t in paginated], "pagination": pagination}

def create_task(data):
    proj = _store["projects"].get(data["project_id"])
    if not proj: raise ValueError("Project not found")
    if not _store["users"].get(data["assignee_id"]): raise ValueError("Assignee not found")
    tid, now = _generate_id(), _now()
    task = {"id": tid, "project_id": data["project_id"], "assignee_id": data["assignee_id"], "client_id": proj["client_id"], "title": data["title"], "step": data["step"], "status": data.get("status", "Review"), "completed_at": None, "created_at": now, "updated_at": now}
    _store["tasks"][tid] = task
    return _enrich_task(task)

def get_task(task_id):
    task = _store["tasks"].get(task_id)
    return _enrich_task(task) if task else None

def update_task(task_id, data):
    task = _store["tasks"].get(task_id)
    if not task: return None
    for k in ["assignee_id", "title", "step", "status"]:
        if data.get(k): task[k] = data[k]
    if task["status"] == "Completed" and not task["completed_at"]: task["completed_at"] = _now()
    task["updated_at"] = _now()
    return _enrich_task(task)

def delete_task(task_id):
    if task_id in _store["tasks"]: del _store["tasks"][task_id]; return True
    return False
