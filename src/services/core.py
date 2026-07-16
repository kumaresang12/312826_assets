import uuid
from datetime import datetime, date, timedelta
from typing import Optional, List, Dict, Any

_store: Dict[str, Dict[str, Any]] = {"tenants": {}, "users": {}, "clients": {}, "projects": {}, "steps": {}, "tasks": {}, "favorites": {}, "chats": {}, "chat_messages": {}, "marketplace_items": {}, "installations": {}, "notifications": {}, "activities": {}}
DEFAULT_TENANT_ID = "11111111-1111-1111-1111-111111111111"
DEFAULT_USER_ID = "22222222-2222-2222-2222-222222222222"

def _now(): return datetime.utcnow()
def _id(): return str(uuid.uuid4())
def _paginate(items, page, size):
    total = len(items)
    return items[(page-1)*size:page*size], {"page": page, "page_size": size, "total_items": total, "total_pages": (total + size - 1) // size if total else 0}

def _seed():
    if _store["tenants"]: return
    now = _now()
    _store["tenants"][DEFAULT_TENANT_ID] = {"id": DEFAULT_TENANT_ID, "name": "Accenture", "created_at": now, "updated_at": now}
    _store["users"][DEFAULT_USER_ID] = {"id": DEFAULT_USER_ID, "tenant_id": DEFAULT_TENANT_ID, "email": "matthew.hogger@accenture.com", "name": "Matthew Hogger", "role": "Solution Architect", "avatar_url": None, "created_at": now, "updated_at": now}
    cids = {}
    for i, n in enumerate(["Blue Wave", "Apex Global", "Meridian Corp", "NovaTech", "Quantum Ltd"], 1):
        cid = f"c000000{i}"; cids[n] = cid
        _store["clients"][cid] = {"id": cid, "tenant_id": DEFAULT_TENANT_ID, "name": n, "created_at": now, "updated_at": now}
    pids = {}
    for i, (cn, pn) in enumerate([("Blue Wave", "Technology Reinvention"), ("Blue Wave", "Strategy Development"), ("Blue Wave", "SAP S/4HANA Enhancement"), ("Apex Global", "SAP S/4HANA Optimization"), ("Apex Global", "SAP S/4HANA Future"), ("Meridian Corp", "SAP S/4HANA Maintenance")], 1):
        pid = f"p000000{i}"; pids[pn] = pid
        _store["projects"][pid] = {"id": pid, "client_id": cids[cn], "name": pn, "description": pn, "status": "active", "created_at": now, "updated_at": now}
    sids = {}
    for i, (pn, sn, ph) in enumerate([("Technology Reinvention", "Profile and Insights", None), ("Strategy Development", "Strategy Development", None), ("SAP S/4HANA Enhancement", "Feedback Phase / Analysis", "Feedback"), ("SAP S/4HANA Enhancement", "Implementation Review", "Impl"), ("SAP S/4HANA Optimization", "Post-Implementation / Review", "Post"), ("SAP S/4HANA Optimization", "Performance Testing", "Test"), ("SAP S/4HANA Future", "Strategic Phase / Future Planning", "Strategic"), ("SAP S/4HANA Maintenance", "Maintenance Phase / Updates", "Maint"), ("SAP S/4HANA Maintenance", "Security Patching", "Sec")], 1):
        sid = f"s00000{i:02d}"; sids[sn] = sid
        _store["steps"][sid] = {"id": sid, "project_id": pids[pn], "name": sn, "phase": ph, "order": i, "created_at": now}
    for i, (sn, tn, tt, st) in enumerate([("Profile and Insights", "Review", "review", "pending"), ("Profile and Insights", "Approval", "approval", "completed"), ("Strategy Development", "Input Required", "input_required", "input_required"), ("Feedback Phase / Analysis", "Approval", "approval", "completed"), ("Implementation Review", "Review", "review", "pending"), ("Post-Implementation / Review", "Input Required", "input_required", "input_required"), ("Performance Testing", "Review", "review", "pending"), ("Strategic Phase / Future Planning", "Input Required", "input_required", "input_required"), ("Maintenance Phase / Updates", "Approval", "approval", "pending"), ("Security Patching", "Input Required", "input_required", "input_required"), ("Profile and Insights", "Doc", "review", "pending"), ("Strategy Development", "Analysis", "review", "approval"), ("Performance Testing", "Valid", "approval", "pending"), ("Security Patching", "Audit", "review", "pending"), ("Maintenance Phase / Updates", "Backup", "review", "pending")], 1):
        tid = f"t00000{i:02d}"
        _store["tasks"][tid] = {"id": tid, "step_id": sids[sn], "assigned_to": DEFAULT_USER_ID, "name": tn, "description": tn, "task_type": tt, "status": st, "due_date": date.today() + timedelta(days=i%7), "completed_at": now if st=="completed" else None, "created_at": now - timedelta(days=i), "updated_at": now}
    for i in range(1, 4):
        chid = f"ch00000{i}"
        _store["chats"][chid] = {"id": chid, "user_id": DEFAULT_USER_ID, "title": f"Chat {i}", "archived": False, "created_at": now, "updated_at": now}
        for j, r in enumerate(["user", "assistant"]):
            _store["chat_messages"][f"m{i}{j}"] = {"id": f"m{i}{j}", "chat_id": chid, "role": r, "content": f"Msg {j+1}", "created_at": now}
    for i, (n, c, d, r) in enumerate([("SAP Template", "template", 1250, 4.5), ("Analytics", "accelerator", 890, 4.2), ("Cloud Tool", "tool", 2100, 4.8), ("Salesforce", "integration", 560, 3.9)], 1):
        _store["marketplace_items"][f"mp{i}"] = {"id": f"mp{i}", "name": n, "description": c, "long_description": n, "category": c, "icon_url": None, "downloads": d, "rating": r, "review_count": d//10, "version": "1.0", "author": "Accenture", "created_at": now, "updated_at": now}
    _store["notifications"]["n1"] = {"id": "n1", "user_id": DEFAULT_USER_ID, "type": "task_assigned", "title": "New Task", "message": "Task assigned", "is_read": False, "entity_type": "task", "entity_id": "t0000001", "created_at": now}

def _proj_for_step(sid): s = _store["steps"].get(sid); return _store["projects"].get(s["project_id"]) if s else {}

def get_worklist(user_id, search=None, client_ids=None, project_ids=None, statuses=None, task_types=None, sort_by="created_at", order="desc", page=1, page_size=10):
    tasks = []
    for t in _store["tasks"].values():
        if t["assigned_to"] != user_id: continue
        s = _store["steps"].get(t["step_id"], {})
        p = _store["projects"].get(s.get("project_id", ""), {})
        c = _store["clients"].get(p.get("client_id", ""), {})
        if client_ids and c.get("id") not in client_ids: continue
        if project_ids and p.get("id") not in project_ids: continue
        if statuses and t["status"] not in statuses: continue
        if task_types and t["task_type"] not in task_types: continue
        if search and search.lower() not in f"{c.get('name','')} {p.get('name','')} {s.get('name','')}".lower(): continue
        tasks.append({"id": t["id"], "client_id": c.get("id",""), "client_name": c.get("name",""), "project_id": p.get("id",""), "project_name": p.get("name",""), "step_id": s.get("id",""), "step_name": s.get("name",""), "step_phase": s.get("phase"), "task_name": t["name"], "task_type": t["task_type"], "status": t["status"], "due_date": t["due_date"], "created_at": t["created_at"], "updated_at": t["updated_at"]})
    tasks.sort(key=lambda x: x["created_at"], reverse=(order=="desc"))
    paged, pag = _paginate(tasks, page, page_size)
    return {"tasks": paged, "pagination": pag}

def get_worklist_filters(user_id):
    cs, ps = {}, {}
    for t in _store["tasks"].values():
        if t["assigned_to"] != user_id: continue
        s = _store["steps"].get(t["step_id"], {})
        p = _store["projects"].get(s.get("project_id",""), {})
        c = _store["clients"].get(p.get("client_id",""), {})
        if c.get("id"): cs[c["id"]] = {"id": c["id"], "name": c["name"]}
        if p.get("id"): ps[p["id"]] = {"id": p["id"], "name": p["name"], "client_id": p["client_id"]}
    return {"clients": list(cs.values()), "projects": list(ps.values()), "statuses": ["pending","in_progress","completed","input_required","approval"], "task_types": ["review","approval","input_required"]}

def export_worklist(user_id, search=None, client_ids=None, statuses=None, fmt="csv"):
    r = get_worklist(user_id, search, client_ids, statuses=statuses, page=1, page_size=10000)
    if fmt=="json": return r["tasks"]
    lines = ["Client,Project,Step,Task,Status"]
    for t in r["tasks"]: lines.append(f"{t['client_name']},{t['project_name']},{t['step_name']},{t['task_name']},{t['status']}")
    return "\n".join(lines)

def get_task(task_id, user_id):
    t = _store["tasks"].get(task_id)
    if not t or t["assigned_to"] != user_id: return None
    s = _store["steps"].get(t["step_id"], {})
    p = _store["projects"].get(s.get("project_id",""), {})
    c = _store["clients"].get(p.get("client_id",""), {})
    u = _store["users"].get(t["assigned_to"], {})
    return {"id": t["id"], "step_id": t["step_id"], "step_name": s.get("name",""), "project_id": p.get("id",""), "project_name": p.get("name",""), "client_id": c.get("id",""), "client_name": c.get("name",""), "assigned_to": t["assigned_to"], "assigned_to_name": u.get("name",""), "name": t["name"], "description": t["description"], "task_type": t["task_type"], "status": t["status"], "due_date": t["due_date"], "completed_at": t["completed_at"], "created_at": t["created_at"], "updated_at": t["updated_at"]}

def update_task_status(task_id, user_id, new_status):
    t = _store["tasks"].get(task_id)
    if not t or t["assigned_to"] != user_id: return None
    t["status"] = new_status; t["updated_at"] = _now()
    if new_status == "completed" and not t["completed_at"]: t["completed_at"] = _now()
    return t

def get_user_profile(user_id):
    u = _store["users"].get(user_id)
    if not u: return None
    unread = sum(1 for n in _store["notifications"].values() if n["user_id"]==user_id and not n["is_read"])
    return {**u, "unread_notification_count": unread}

def update_user_profile(user_id, name=None, avatar_url=None):
    u = _store["users"].get(user_id)
    if not u: return None
    if name: u["name"] = name
    if avatar_url is not None: u["avatar_url"] = avatar_url
    u["updated_at"] = _now()
    unread = sum(1 for n in _store["notifications"].values() if n["user_id"]==user_id and not n["is_read"])
    return {**u, "unread_notification_count": unread}

def get_recent_chats(user_id, limit=5):
    cs = sorted([c for c in _store["chats"].values() if c["user_id"]==user_id and not c["archived"]], key=lambda x: x["updated_at"], reverse=True)[:limit]
    result = []
    for c in cs:
        msgs = sorted([m for m in _store["chat_messages"].values() if m["chat_id"]==c["id"]], key=lambda x: x["created_at"], reverse=True)
        result.append({"id": c["id"], "title": c["title"], "last_message_preview": msgs[0]["content"][:100] if msgs else None, "updated_at": c["updated_at"]})
    return result

def get_projects(tenant_id, user_id, search=None, client_id=None, status=None, sort_by="created_at", order="desc", page=1, page_size=25):
    ps = []
    for p in _store["projects"].values():
        c = _store["clients"].get(p["client_id"], {})
        if c.get("tenant_id") != tenant_id: continue
        if client_id and p["client_id"] != client_id: continue
        if status and p["status"] != status: continue
        if search and search.lower() not in p["name"].lower(): continue
        ts = [t for t in _store["tasks"].values() if _proj_for_step(t["step_id"]).get("id")==p["id"]]
        ps.append({**p, "client_name": c.get("name",""), "task_count": len(ts), "completed_task_count": sum(1 for t in ts if t["status"]=="completed"), "is_favorite": any(f["user_id"]==user_id and f["project_id"]==p["id"] for f in _store["favorites"].values())})
    ps.sort(key=lambda x: x["created_at"], reverse=(order=="desc"))
    paged, pag = _paginate(ps, page, page_size)
    return {"projects": paged, "pagination": pag}

_seed()
