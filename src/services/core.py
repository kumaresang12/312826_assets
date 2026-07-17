import uuid
from datetime import datetime, timedelta
from typing import Optional, List, Dict, Any
from ..schemas import TaskStatus, ProjectStatus, ChatContext, MessageRole, ActivityType, MarketplaceCategory, ArchiveType

_store: Dict[str, Dict] = {"users": {}, "tenants": {}, "clients": {}, "projects": {}, "steps": {}, "tasks": {}, "task_assignments": {}, "chats": {}, "chat_messages": {}, "favorites": {}, "marketplace_items": {}, "activities": {}}
CURRENT_USER_ID, CURRENT_TENANT_ID = "user-001", "tenant-001"

def _seed():
    if _store["users"]: return
    now = datetime.utcnow()
    _store["tenants"]["tenant-001"] = {"id": "tenant-001", "name": "Accenture", "created_at": now, "updated_at": now}
    _store["users"]["user-001"] = {"id": "user-001", "tenant_id": "tenant-001", "name": "Matthew Hogger", "email": "matthew.hogger@accenture.com", "role": "Solution Architect", "avatar_url": None, "created_at": now, "updated_at": now}
    for cid, nm in [("client-001", "Blue Wave"), ("client-002", "Apex Global"), ("client-003", "Meridian Corp")]: _store["clients"][cid] = {"id": cid, "name": nm, "tenant_id": "tenant-001", "created_at": now, "updated_at": now}
    for pid, cid, nm in [("proj-001", "client-001", "Technology Reinvention"), ("proj-002", "client-001", "SAP S/4HANA Enhancement"), ("proj-003", "client-002", "SAP S/4HANA Optimization"), ("proj-004", "client-002", "SAP S/4HANA Future"), ("proj-005", "client-003", "SAP S/4HANA Maintenance")]: _store["projects"][pid] = {"id": pid, "client_id": cid, "name": nm, "description": nm, "status": ProjectStatus.active, "created_at": now, "updated_at": now}
    steps = [("step-001", "proj-001", "Profile and Insights", "Discovery"), ("step-002", "proj-001", "Strategy Development", "Planning"), ("step-003", "proj-002", "Feedback Phase / Analysis", "Analysis"), ("step-004", "proj-002", "Implementation Review", "Implementation"), ("step-005", "proj-003", "Post-Implementation / Review", "Review"), ("step-006", "proj-003", "Performance Testing", "Testing"), ("step-007", "proj-004", "Strategic Phase / Future Planning", "Planning"), ("step-008", "proj-005", "Maintenance Phase / Updates", "Maintenance"), ("step-009", "proj-005", "Security Patching", "Security")]
    for i, (sid, pid, nm, ph) in enumerate(steps): _store["steps"][sid] = {"id": sid, "project_id": pid, "name": nm, "phase": ph, "order": i+1, "created_at": now, "updated_at": now}
    tasks = [("task-001", "step-001", "Review", TaskStatus.pending), ("task-002", "step-001", "Approval", TaskStatus.approval), ("task-003", "step-002", "Input Required", TaskStatus.input_required), ("task-004", "step-003", "Approval", TaskStatus.approval), ("task-005", "step-004", "Review", TaskStatus.pending), ("task-006", "step-005", "Input Required", TaskStatus.input_required), ("task-007", "step-006", "Review", TaskStatus.pending), ("task-008", "step-007", "Input Required", TaskStatus.input_required), ("task-009", "step-008", "Approval", TaskStatus.approval), ("task-010", "step-009", "Input Required", TaskStatus.input_required), ("task-011", "step-001", "Documentation", TaskStatus.completed), ("task-012", "step-002", "Planning", TaskStatus.in_progress), ("task-013", "step-003", "Analysis", TaskStatus.completed), ("task-014", "step-004", "Testing", TaskStatus.in_progress), ("task-015", "step-005", "Deployment", TaskStatus.pending)]
    for i, (tid, sid, nm, st) in enumerate(tasks):
        _store["tasks"][tid] = {"id": tid, "step_id": sid, "name": nm, "description": nm, "status": st, "created_at": now, "updated_at": now}
        _store["task_assignments"][f"a-{i+1:03d}"] = {"id": f"a-{i+1:03d}", "task_id": tid, "user_id": "user-001", "assigned_at": now-timedelta(days=i), "due_date": now+timedelta(days=7+i), "completed_at": now if st==TaskStatus.completed else None}
    _store["chats"]["chat-001"] = {"id": "chat-001", "user_id": "user-001", "project_id": "proj-001", "title": "Technology Discussion", "context": ChatContext.project, "is_archived": False, "created_at": now, "updated_at": now}
    _store["chats"]["chat-002"] = {"id": "chat-002", "user_id": "user-001", "project_id": "proj-002", "title": "SAP Enhancement", "context": ChatContext.project, "is_archived": False, "created_at": now, "updated_at": now}
    _store["favorites"]["fav-001"] = {"id": "fav-001", "user_id": "user-001", "project_id": "proj-001", "created_at": now}
    _store["marketplace_items"]["mp-001"] = {"id": "mp-001", "name": "SAP Template", "category": MarketplaceCategory.template, "description": "SAP integration", "long_description": "Details", "features": ["F1"], "popularity": 150, "icon_url": None, "documentation_url": None, "created_at": now}
    _store["activities"]["act-001"] = {"id": "act-001", "user_id": "user-001", "type": ActivityType.task_completed, "description": "Completed task", "project_id": "proj-001", "client_id": "client-001", "timestamp": now}

_seed()

def _pn(pid): return _store["projects"].get(pid, {}).get("name")
def _tr(s, n=15): return s if len(s)<=n else s[:n]+"\u2026"
def _pg(items, pg, sz): t=len(items); return items[(pg-1)*sz:pg*sz], {"page":pg,"page_size":sz,"total_items":t,"total_pages":(t+sz-1)//sz if t else 0}

def get_worklist_tasks(uid, search=None, status=None, sort_by="assigned_at", order="desc", page=1, page_size=10):
    res=[]
    for a in _store["task_assignments"].values():
        if a["user_id"]!=uid: continue
        t=_store["tasks"].get(a["task_id"]); s=_store["steps"].get(t["step_id"]) if t else None; p=_store["projects"].get(s["project_id"]) if s else None; c=_store["clients"].get(p["client_id"]) if p else None
        if not all([t,s,p,c]): continue
        if status and t["status"]!=status: continue
        if search and not any(search.lower() in x.lower() for x in [c["name"],p["name"],s["name"]]): continue
        res.append({"id":a["id"],"client":{"id":c["id"],"name":c["name"]},"project":{"id":p["id"],"name":p["name"]},"step":{"id":s["id"],"name":s["name"],"phase":s.get("phase")},"task":{"id":t["id"],"name":t["name"],"description":t.get("description")},"status":t["status"],"assigned_at":a["assigned_at"],"due_date":a.get("due_date"),"can_complete":t["status"]!=TaskStatus.approval})
    res.sort(key=lambda x:x.get("assigned_at") or datetime.min, reverse=(order=="desc"))
    d,pg=_pg(res,page,page_size); return {"data":d,"pagination":pg}

def update_task_status(uid, tid, status):
    for a in _store["task_assignments"].values():
        if a["user_id"]==uid:
            t=_store["tasks"].get(a["task_id"])
            if t and t["id"]==tid: now=datetime.utcnow(); t["status"]=status; t["updated_at"]=now; a["completed_at"]=now if status==TaskStatus.completed else a.get("completed_at"); return {"id":t["id"],"status":status,"updated_at":now,"updated_by":uid}
    return None

def export_worklist_tasks(uid, search=None, status=None, fmt="json"): return get_worklist_tasks(uid,search,status,page=1,page_size=1000)["data"]

def get_recent_chats(uid, limit=5):
    cs=sorted([c for c in _store["chats"].values() if c["user_id"]==uid and not c["is_archived"]], key=lambda x:x["updated_at"], reverse=True)[:limit]
    return {"chats":[{"id":c["id"],"project_name":_pn(c["project_id"]) or c["title"] or "Chat","last_message":c["updated_at"],"truncated_name":_tr(_pn(c["project_id"]) or c["title"] or "Chat")} for c in cs]}

def get_chats(uid, project_id=None, archived=False, page=1, page_size=20):
    cs=[c for c in _store["chats"].values() if c["user_id"]==uid and c["is_archived"]==archived and (not project_id or c["project_id"]==project_id)]
    cs.sort(key=lambda x:x["updated_at"], reverse=True)
    d,pg=_pg([{"id":c["id"],"project_id":c["project_id"],"project_name":_pn(c["project_id"]),"title":c["title"],"context":c["context"],"is_archived":c["is_archived"],"created_at":c["created_at"],"updated_at":c["updated_at"]} for c in cs],page,page_size)
    return {"data":d,"pagination":pg}

def create_chat(uid, project_id=None, context=ChatContext.general, title=None):
    now,cid=datetime.utcnow(),str(uuid.uuid4()); _store["chats"][cid]={"id":cid,"user_id":uid,"project_id":project_id,"title":title,"context":context,"is_archived":False,"created_at":now,"updated_at":now}
    return {"id":cid,"project_id":project_id,"project_name":_pn(project_id),"title":title,"context":context,"is_archived":False,"created_at":now,"updated_at":now}

def get_chat(uid, cid):
    c=_store["chats"].get(cid)
    if not c or c["user_id"]!=uid: return None
    msgs=sorted([{"id":m["id"],"role":m["role"],"content":m["content"],"created_at":m["created_at"]} for m in _store["chat_messages"].values() if m["chat_id"]==cid], key=lambda x:x["created_at"])
    return {"id":c["id"],"project_id":c["project_id"],"project_name":_pn(c["project_id"]),"title":c["title"],"context":c["context"],"is_archived":c["is_archived"],"messages":msgs,"created_at":c["created_at"],"updated_at":c["updated_at"]}

def delete_chat(uid, cid):
    c=_store["chats"].get(cid)
    if not c or c["user_id"]!=uid: return False
    for mid in [k for k,v in _store["chat_messages"].items() if v["chat_id"]==cid]: del _store["chat_messages"][mid]
    del _store["chats"][cid]; return True

def archive_chat(uid, cid, is_archived):
    c=_store["chats"].get(cid)
    if not c or c["user_id"]!=uid: return None
    c["is_archived"]=is_archived; c["updated_at"]=datetime.utcnow()
    return {"id":c["id"],"project_id":c["project_id"],"project_name":_pn(c["project_id"]),"title":c["title"],"context":c["context"],"is_archived":c["is_archived"],"created_at":c["created_at"],"updated_at":c["updated_at"]}

def send_chat_message(uid, cid, content):
    c=_store["chats"].get(cid)
    if not c or c["user_id"]!=uid: return None
    now=datetime.utcnow(); umid,amid=str(uuid.uuid4()),str(uuid.uuid4())
    _store["chat_messages"][umid]={"id":umid,"chat_id":cid,"role":MessageRole.user,"content":content,"created_at":now}
    _store["chat_messages"][amid]={"id":amid,"chat_id":cid,"role":MessageRole.assistant,"content":f"Response: {content[:30]}","created_at":now}
    c["updated_at"]=now
    return {"user_message":{"id":umid,"role":MessageRole.user,"content":content,"created_at":now},"assistant_message":{"id":amid,"role":MessageRole.assistant,"content":f"Response: {content[:30]}","created_at":now}}

def get_projects(uid, search=None, client_id=None, status=None, sort_by="updated_at", order="desc", page=1, page_size=20):
    ps=[p for p in _store["projects"].values() if (not search or search.lower() in p["name"].lower()) and (not client_id or p["client_id"]==client_id) and (not status or p["status"]==status)]
    ps.sort(key=lambda x:x.get(sort_by) or datetime.min, reverse=(order=="desc"))
    favs={f["project_id"] for f in _store["favorites"].values() if f["user_id"]==uid}
    res=[{"id":p["id"],"name":p["name"],"description":p.get("description"),"client":{"id":_store["clients"][p["client_id"]]["id"],"name":_store["clients"][p["client_id"]]["name"]},"status":p["status"],"is_favorite":p["id"] in favs,"created_at":p["created_at"],"updated_at":p.get("updated_at")} for p in ps if p["client_id"] in _store["clients"]]
    d,pg=_pg(res,page,page_size); return {"data":d,"pagination":pg}

def create_project(uid, name, client_id, description=None):
    if client_id not in _store["clients"]: return None
    now,pid=datetime.utcnow(),str(uuid.uuid4()); _store["projects"][pid]={"id":pid,"client_id":client_id,"name":name,"description":description,"status":ProjectStatus.active,"created_at":now,"updated_at":now}
    return {"id":pid,"name":name,"description":description,"client":{"id":client_id,"name":_store["clients"][client_id]["name"]},"status":ProjectStatus.active,"is_favorite":False,"created_at":now,"updated_at":now}

def get_project(uid, pid):
    p=_store["projects"].get(pid)
    if not p: return None
    c=_store["clients"].get(p["client_id"])
    if not c: return None
    steps=[{"id":s["id"],"name":s["name"],"phase":s.get("phase")} for s in _store["steps"].values() if s["project_id"]==pid]
    tids=[s["id"] for s in _store["steps"].values() if s["project_id"]==pid]
    tasks=[t for t in _store["tasks"].values() if t["step_id"] in tids]
    summary={"total":len(tasks),"completed":sum(1 for t in tasks if t["status"]==TaskStatus.completed),"pending":sum(1 for t in tasks if t["status"]==TaskStatus.pending),"in_progress":sum(1 for t in tasks if t["status"]==TaskStatus.in_progress)}
    favs={f["project_id"] for f in _store["favorites"].values() if f["user_id"]==uid}
    return {"id":p["id"],"name":p["name"],"description":p.get("description"),"client":{"id":c["id"],"name":c["name"]},"status":p["status"],"is_favorite":p["id"] in favs,"steps":steps,"task_summary":summary,"created_at":p["created_at"],"updated_at":p.get("updated_at")}

def update_project(uid, pid, name=None, description=None, status=None):
    p=_store["projects"].get(pid)
    if not p: return None
    if name: p["name"]=name
    if description is not None: p["description"]=description
    if status: p["status"]=status
    p["updated_at"]=datetime.utcnow()
    c=_store["clients"].get(p["client_id"]); favs={f["project_id"] for f in _store["favorites"].values() if f["user_id"]==uid}
    return {"id":p["id"],"name":p["name"],"description":p.get("description"),"client":{"id":c["id"],"name":c["name"]},"status":p["status"],"is_favorite":p["id"] in favs,"created_at":p["created_at"],"updated_at":p["updated_at"]}

def delete_project(pid): return _store["projects"].pop(pid, None) is not None
def add_project_to_favorites(uid, pid):
    if pid not in _store["projects"]: return None
    if any(f["user_id"]==uid and f["project_id"]==pid for f in _store["favorites"].values()): return {"error":"conflict"}
    now,fid=datetime.utcnow(),str(uuid.uuid4()); _store["favorites"][fid]={"id":fid,"user_id":uid,"project_id":pid,"created_at":now}
    return {"id":fid,"project_id":pid,"created_at":now}

def remove_project_from_favorites(uid, pid):
    for fid,f in list(_store["favorites"].items()):
        if f["user_id"]==uid and f["project_id"]==pid: del _store["favorites"][fid]; return True
    return False

def get_clients(tenant_id, search=None, page=1, page_size=20):
    cs=[c for c in _store["clients"].values() if c["tenant_id"]==tenant_id and (not search or search.lower() in c["name"].lower())]
    d,pg=_pg([{"id":c["id"],"name":c["name"]} for c in cs],page,page_size); return {"data":d,"pagination":pg}

def get_dashboard_stats(uid):
    tasks=[_store["tasks"][a["task_id"]] for a in _store["task_assignments"].values() if a["user_id"]==uid and a["task_id"] in _store["tasks"]]
    return {"tasks_pending":sum(1 for t in tasks if t["status"]==TaskStatus.pending),"tasks_in_progress":sum(1 for t in tasks if t["status"]==TaskStatus.in_progress),"tasks_completed_today":sum(1 for t in tasks if t["status"]==TaskStatus.completed),"tasks_requiring_input":sum(1 for t in tasks if t["status"]==TaskStatus.input_required),"active_projects":sum(1 for p in _store["projects"].values() if p["status"]==ProjectStatus.active),"recent_completions":sum(1 for t in tasks if t["status"]==TaskStatus.completed)}

def get_dashboard_activity(uid, limit=10):
    acts=sorted([a for a in _store["activities"].values() if a["user_id"]==uid], key=lambda x:x["timestamp"], reverse=True)[:limit]
    return {"data":[{"id":a["id"],"type":a["type"],"description":a["description"],"project_name":_pn(a.get("project_id")),"client_name":_store["clients"].get(a.get("client_id"),{}).get("name"),"timestamp":a["timestamp"]} for a in acts]}

def get_favorites(uid, page=1, page_size=20):
    fs=[f for f in _store["favorites"].values() if f["user_id"]==uid]
    d,pg=_pg([{"id":f["id"],"project_id":f["project_id"],"project":None,"created_at":f["created_at"]} for f in fs],page,page_size); return {"data":d,"pagination":pg}

def get_marketplace_items(search=None, category=None, sort_by="popularity", order="desc", page=1, page_size=20):
    items=[i for i in _store["marketplace_items"].values() if (not search or search.lower() in i["name"].lower()) and (not category or i["category"]==category)]
    items.sort(key=lambda x:x.get(sort_by) or 0, reverse=(order=="desc"))
    d,pg=_pg([{"id":i["id"],"name":i["name"],"category":i["category"],"description":i["description"],"icon_url":i.get("icon_url"),"popularity":i["popularity"],"created_at":i["created_at"]} for i in items],page,page_size); return {"data":d,"pagination":pg}

def get_marketplace_item(iid):
    i=_store["marketplace_items"].get(iid)
    if not i: return None
    return {"id":i["id"],"name":i["name"],"category":i["category"],"description":i["description"],"long_description":i.get("long_description"),"icon_url":i.get("icon_url"),"features":i.get("features",[]),"popularity":i["popularity"],"documentation_url":i.get("documentation_url"),"created_at":i["created_at"]}

def get_archives(uid, type_filter=None, search=None, page=1, page_size=20):
    res=[]
    for p in _store["projects"].values():
        if p["status"]==ProjectStatus.archived and (not search or search.lower() in p["name"].lower()) and type_filter in [None,"project","all"]:
            res.append({"id":p["id"],"type":ArchiveType.project,"name":p["name"],"original_id":p["id"],"client_name":_store["clients"].get(p["client_id"],{}).get("name"),"archived_at":p["updated_at"]})
    for c in _store["chats"].values():
        if c["user_id"]==uid and c["is_archived"] and (not search or search.lower() in (c["title"] or "").lower()) and type_filter in [None,"chat","all"]:
            res.append({"id":c["id"],"type":ArchiveType.chat,"name":c["title"] or "Chat","original_id":c["id"],"client_name":None,"archived_at":c["updated_at"]})
    d,pg=_pg(res,page,page_size); return {"data":d,"pagination":pg}

def restore_archive(uid, aid):
    if aid in _store["projects"] and _store["projects"][aid]["status"]==ProjectStatus.archived:
        _store["projects"][aid]["status"]=ProjectStatus.active; _store["projects"][aid]["updated_at"]=datetime.utcnow()
        return {"id":aid,"type":ArchiveType.project,"restored_id":aid,"message":"Restored"}
    if aid in _store["chats"] and _store["chats"][aid]["is_archived"]:
        _store["chats"][aid]["is_archived"]=False; _store["chats"][aid]["updated_at"]=datetime.utcnow()
        return {"id":aid,"type":ArchiveType.chat,"restored_id":aid,"message":"Restored"}
    return None

def get_current_user(uid):
    u=_store["users"].get(uid)
    if not u: return None
    return {"id":u["id"],"name":u["name"],"email":u["email"],"role":u["role"],"avatar_url":u.get("avatar_url"),"tenant_id":u["tenant_id"]}
