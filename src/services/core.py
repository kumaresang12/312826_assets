import uuid
from datetime import datetime, timedelta
from typing import Optional, List, Dict, Any

_store: Dict[str, Dict[str, Any]] = {"tenants":{},"users":{},"clients":{},"projects":{},"steps":{},"tasks":{},"chats":{},"chat_messages":{},"favorites":{},"marketplace_items":{},"notifications":{},"activity_logs":{}}
DEFAULT_USER_ID = "user-001"
DEFAULT_TENANT_ID = "tenant-001"

def _now(): return datetime.utcnow()

def _seed():
    if _store["tenants"]: return
    _store["tenants"][DEFAULT_TENANT_ID] = {"id":DEFAULT_TENANT_ID,"name":"Accenture","is_active":True,"created_at":_now(),"updated_at":_now()}
    _store["users"][DEFAULT_USER_ID] = {"id":DEFAULT_USER_ID,"tenant_id":DEFAULT_TENANT_ID,"email":"matthew.hogger@accenture.com","name":"Matthew Hogger","role":"Solution Architect","avatar_url":None,"is_active":True,"created_at":_now(),"updated_at":_now()}
    for cid,name in [("client-001","Blue Wave"),("client-002","Apex Global"),("client-003","NovaTech"),("client-004","Quantum Ltd"),("client-005","Meridian Corp")]:
        _store["clients"][cid] = {"id":cid,"tenant_id":DEFAULT_TENANT_ID,"name":name,"is_active":True,"created_at":_now(),"updated_at":_now()}
    projects = [("project-001","client-001","Technology Reinvention","Profile and Insights",None),("project-002","client-001","Strategy Development","Strategy Development",None),("project-003","client-002","SAP S/4HANA Enhancement","Feedback Phase / Analysis","Feedback Phase / Analysis"),("project-004","client-002","SAP S/4HANA Optimization","Post-Implementation / Review","Post-Implementation / Review"),("project-005","client-002","SAP S/4HANA Future","Strategic Phase / Future Planning","Strategic Phase / Future Planning"),("project-006","client-005","SAP S/4HANA Maintenance","Maintenance Phase / Updates","Maintenance Phase / Updates")]
    for idx,(pid,cid,pname,sname,phase) in enumerate(projects):
        _store["projects"][pid] = {"id":pid,"client_id":cid,"name":pname,"description":f"Project: {pname}","status":"ACTIVE","created_at":_now(),"updated_at":_now()}
        sid = f"step-{idx+1:03d}"
        _store["steps"][sid] = {"id":sid,"project_id":pid,"name":sname,"phase":phase,"order_index":0,"created_at":_now(),"updated_at":_now()}
    tasks = [("task-001","step-001","Review","Review","PENDING"),("task-002","step-002","Approval","Approval","COMPLETED"),("task-003","step-002","Input Required","Input Required","INPUT_REQUIRED"),("task-004","step-003","Implementation Review","Review","PENDING"),("task-005","step-004","Performance Testing","Review","PENDING"),("task-006","step-005","Review","Review","PENDING"),("task-007","step-006","Security Patching","Review","PENDING"),("task-008","step-001","Data Analysis","Review","PENDING"),("task-009","step-002","Strategy Review","Approval","APPROVAL"),("task-010","step-003","Code Review","Review","PENDING"),("task-011","step-004","Load Testing","Review","COMPLETED"),("task-012","step-005","Architecture Review","Review","PENDING"),("task-013","step-006","Maintenance Check","Review","INPUT_REQUIRED"),("task-014","step-001","Documentation","Review","PENDING"),("task-015","step-002","Final Approval","Approval","APPROVAL")]
    base = _now() - timedelta(days=30)
    for idx,(tid,sid,tname,ttype,status) in enumerate(tasks):
        at = base + timedelta(days=idx)
        _store["tasks"][tid] = {"id":tid,"step_id":sid,"assignee_id":DEFAULT_USER_ID,"name":tname,"task_type":ttype,"description":f"Task: {tname}","status":status,"due_date":at+timedelta(days=14),"completed_at":_now() if status=="COMPLETED" else None,"assigned_at":at,"created_at":at,"updated_at":_now()}
    for cid,title,pid in [("chat-001","Technology Reinvention Discussion","project-001"),("chat-002","SAP Implementation Questions","project-003")]:
        _store["chats"][cid] = {"id":cid,"user_id":DEFAULT_USER_ID,"project_id":pid,"title":title,"is_archived":False,"last_activity":_now(),"created_at":_now(),"updated_at":_now()}
    for mid,name,desc,cat,feat in [("mp-001","AI Code Assistant","Intelligent code suggestions","AI_STARTERS",True),("mp-002","Project Template","Standard project structure","TEMPLATES",True),("mp-003","Data Analyzer","Automated data analysis","TOOLS",False),("mp-004","SAP Integration","Connect to SAP systems","INTEGRATIONS",True)]:
        _store["marketplace_items"][mid] = {"id":mid,"name":name,"description":desc,"long_description":f"Detailed: {name}","category":cat,"icon_url":None,"is_featured":feat,"usage_count":100,"configuration_schema":None,"created_at":_now(),"updated_at":_now()}
    _store["notifications"]["notif-001"] = {"id":"notif-001","user_id":DEFAULT_USER_ID,"title":"New Task Assigned","message":"You have been assigned a new review task","notification_type":"TASK_ASSIGNED","is_read":False,"entity_type":"task","entity_id":"task-001","created_at":_now()}

_seed()

def _ctx(sid):
    s = _store["steps"].get(sid)
    if not s: return None
    p = _store["projects"].get(s["project_id"])
    if not p: return None
    c = _store["clients"].get(p["client_id"])
    return {"step":s,"project":p,"client":c} if c else None

def _ptc(pid): return sum(1 for s in _store["steps"].values() if s["project_id"]==pid for t in _store["tasks"].values() if t["step_id"]==s["id"])
def _cpc(cid): return sum(1 for p in _store["projects"].values() if p["client_id"]==cid)
def _pag(items,pg,sz):
    t=len(items);tp=(t+sz-1)//sz if t>0 else 0
    return items[(pg-1)*sz:pg*sz],{"page":pg,"page_size":sz,"total_items":t,"total_pages":tp}

def get_worklist_tasks(uid,search=None,cids=None,pids=None,stats=None,ttypes=None,sort_by="assigned_at",sort_order="desc",page=1,page_size=10):
    res=[]
    for t in _store["tasks"].values():
        if t["assignee_id"]!=uid:continue
        x=_ctx(t["step_id"])
        if not x:continue
        s,p,c=x["step"],x["project"],x["client"]
        if cids and c["id"] not in cids:continue
        if pids and p["id"] not in pids:continue
        if stats and t["status"] not in stats:continue
        if ttypes and t["task_type"] not in ttypes:continue
        if search and not any(search.lower() in n.lower() for n in [c["name"],p["name"],s["name"]]):continue
        res.append({"id":t["id"],"client":{"id":c["id"],"name":c["name"]},"project":{"id":p["id"],"name":p["name"]},"step":{"id":s["id"],"name":s["name"],"phase":s.get("phase")},"task_name":t["name"],"task_type":t["task_type"],"status":t["status"],"assigned_at":t["assigned_at"],"due_date":t.get("due_date"),"completed_at":t.get("completed_at"),"_c":c["name"],"_p":p["name"],"_s":s["name"]})
    km={"client_name":"_c","project_name":"_p","step_name":"_s","task_name":"task_name","status":"status","assigned_at":"assigned_at","due_date":"due_date"}
    k=km.get(sort_by,"assigned_at")
    res.sort(key=lambda x:(x.get(k)is None,x.get(k)or""),reverse=sort_order=="desc")
    for r in res:r.pop("_c",None);r.pop("_p",None);r.pop("_s",None)
    d,pg=_pag(res,page,page_size)
    return{"data":d,"pagination":pg}

def get_worklist_task(uid,tid):
    t=_store["tasks"].get(tid)
    if not t or t["assignee_id"]!=uid:return None
    x=_ctx(t["step_id"])
    if not x:return None
    s,p,c=x["step"],x["project"],x["client"]
    u=_store["users"].get(uid)
    return{"id":t["id"],"client":{"id":c["id"],"name":c["name"]},"project":{"id":p["id"],"name":p["name"]},"step":{"id":s["id"],"name":s["name"],"phase":s.get("phase")},"task_name":t["name"],"task_type":t["task_type"],"description":t.get("description"),"status":t["status"],"assignee":{"id":u["id"],"name":u["name"],"role":u["role"]}if u else None,"assigned_at":t["assigned_at"],"due_date":t.get("due_date"),"completed_at":t.get("completed_at"),"created_at":t["created_at"],"updated_at":t["updated_at"]}

def update_task_status(uid,tid,new_status):
    t=_store["tasks"].get(tid)
    if not t or t["assignee_id"]!=uid:return None
    prev=t["status"];t["status"]=new_status;t["updated_at"]=_now()
    if new_status=="COMPLETED":t["completed_at"]=_now()
    return{"task_id":tid,"previous_status":prev,"new_status":new_status,"updated_at":t["updated_at"],"updated_by":uid}

def get_worklist_filters(uid):
    cs,ps={},{}
    for t in _store["tasks"].values():
        if t["assignee_id"]!=uid:continue
        x=_ctx(t["step_id"])
        if not x:continue
        c,p=x["client"],x["project"]
        cs[c["id"]]={"id":c["id"],"name":c["name"]};ps[p["id"]]={"id":p["id"],"name":p["name"]}
    return{"clients":list(cs.values()),"projects":list(ps.values()),"statuses":[{"value":"PENDING","label":"Mark as Completed"},{"value":"COMPLETED","label":"Completed"},{"value":"INPUT_REQUIRED","label":"Input Required"},{"value":"APPROVAL","label":"Approval"}],"task_types":[{"value":"Review","label":"Review"},{"value":"Approval","label":"Approval"},{"value":"Input Required","label":"Input Required"}]}

def export_worklist_tasks(uid,search=None,cids=None,stats=None):
    r=get_worklist_tasks(uid,search,cids,None,stats,None,"assigned_at","desc",1,10000)
    return[{"client_name":t["client"]["name"],"project_name":t["project"]["name"],"step_name":t["step"]["name"],"task_name":t["task_name"],"status":t["status"],"assigned_at":t["assigned_at"],"due_date":t.get("due_date"),"completed_at":t.get("completed_at")}for t in r["data"]]

def get_navigation_data(uid):
    u=_store["users"].get(uid)
    if not u:return None
    chats=sorted([c for c in _store["chats"].values()if c["user_id"]==uid and not c["is_archived"]],key=lambda x:x["last_activity"],reverse=True)[:5]
    pids=set()
    for t in _store["tasks"].values():
        if t["assignee_id"]==uid:
            x=_ctx(t["step_id"])
            if x:pids.add(x["project"]["id"])
    projs=[{"id":_store["projects"][p]["id"],"name":_store["projects"][p]["name"]}for p in list(pids)[:5]if p in _store["projects"]]
    return{"user":{"id":u["id"],"name":u["name"],"role":u["role"]},"recent_chats":[{"id":c["id"],"title":c["title"],"last_activity":c["last_activity"],"project_id":c.get("project_id")}for c in chats],"recent_projects":projs,"favorites_count":sum(1 for f in _store["favorites"].values()if f.get("user_id")==uid),"unread_notifications_count":sum(1 for n in _store["notifications"].values()if n["user_id"]==uid and not n["is_read"])}

def get_current_user(uid):return _store["users"].get(uid)

def get_clients(tid,search=None,is_active=None,page=1,page_size=25):
    items=[{**c,"project_count":_cpc(c["id"])}for c in _store["clients"].values()if c["tenant_id"]==tid and(is_active is None or c["is_active"]==is_active)and(not search or search.lower()in c["name"].lower())]
    items.sort(key=lambda x:x["name"]);d,pg=_pag(items,page,page_size)
    return{"data":d,"pagination":pg}

def create_client(tid,name):
    cid=str(uuid.uuid4());c={"id":cid,"tenant_id":tid,"name":name,"is_active":True,"created_at":_now(),"updated_at":_now()}
    _store["clients"][cid]=c;return{**c,"project_count":0}

def get_client(tid,cid):
    c=_store["clients"].get(cid);return{**c,"project_count":_cpc(cid)}if c and c["tenant_id"]==tid else None

def update_client(tid,cid,name=None,is_active=None):
    c=_store["clients"].get(cid)
    if not c or c["tenant_id"]!=tid:return None
    if name:c["name"]=name
    if is_active is not None:c["is_active"]=is_active
    c["updated_at"]=_now();return{**c,"project_count":_cpc(cid)}

def delete_client(tid,cid):
    c=_store["clients"].get(cid)
    if not c or c["tenant_id"]!=tid:return False
    c["is_active"]=False;c["updated_at"]=_now();return True
