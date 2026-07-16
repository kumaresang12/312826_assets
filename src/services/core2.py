import uuid
from datetime import datetime
from typing import Optional, List
from .core import _store, _now, _pag, _ctx, _ptc, _cpc, DEFAULT_USER_ID, DEFAULT_TENANT_ID

def get_projects(tid,search=None,client_id=None,status=None,sort_by="created_at",sort_order="desc",page=1,page_size=25):
    items=[]
    for p in _store["projects"].values():
        c=_store["clients"].get(p["client_id"])
        if not c or c["tenant_id"]!=tid:continue
        if client_id and p["client_id"]!=client_id:continue
        if status and p["status"]!=status:continue
        if search and search.lower()not in p["name"].lower():continue
        items.append({**p,"client":{"id":c["id"],"name":c["name"]},"task_count":_ptc(p["id"])})
    k={"name":"name","status":"status","created_at":"created_at"}.get(sort_by,"created_at")
    if sort_by=="client_name":items.sort(key=lambda x:x["client"]["name"],reverse=sort_order=="desc")
    else:items.sort(key=lambda x:x.get(k,""),reverse=sort_order=="desc")
    d,pg=_pag(items,page,page_size);return{"data":d,"pagination":pg}

def create_project(tid,name,client_id,description=None):
    c=_store["clients"].get(client_id)
    if not c or c["tenant_id"]!=tid or not c["is_active"]:return None
    pid=str(uuid.uuid4());p={"id":pid,"client_id":client_id,"name":name,"description":description,"status":"ACTIVE","created_at":_now(),"updated_at":_now()}
    _store["projects"][pid]=p;return{**p,"client":{"id":c["id"],"name":c["name"]},"task_count":0}

def get_project(tid,pid):
    p=_store["projects"].get(pid)
    if not p:return None
    c=_store["clients"].get(p["client_id"])
    if not c or c["tenant_id"]!=tid:return None
    steps,total,done=[],0,0
    for s in _store["steps"].values():
        if s["project_id"]==pid:
            st=[t for t in _store["tasks"].values()if t["step_id"]==s["id"]]
            steps.append({"id":s["id"],"name":s["name"],"phase":s.get("phase"),"order_index":s["order_index"],"task_count":len(st)})
            total+=len(st);done+=sum(1 for t in st if t["status"]=="COMPLETED")
    steps.sort(key=lambda x:x["order_index"])
    return{**p,"client":{"id":c["id"],"name":c["name"]},"steps":steps,"task_count":total,"completed_task_count":done}

def update_project(tid,pid,name=None,description=None,status=None):
    p=_store["projects"].get(pid)
    if not p:return None
    c=_store["clients"].get(p["client_id"])
    if not c or c["tenant_id"]!=tid:return None
    if name:p["name"]=name
    if description is not None:p["description"]=description
    if status:p["status"]=status
    p["updated_at"]=_now();return{**p,"client":{"id":c["id"],"name":c["name"]},"task_count":_ptc(pid)}

def delete_project(tid,pid):
    p=_store["projects"].get(pid)
    if not p:return False
    c=_store["clients"].get(p["client_id"])
    if not c or c["tenant_id"]!=tid:return False
    p["status"]="ARCHIVED";p["updated_at"]=_now();return True

def get_chats(uid,is_archived=False,project_id=None,page=1,page_size=20):
    items=[]
    for ch in _store["chats"].values():
        if ch["user_id"]!=uid or ch["is_archived"]!=is_archived:continue
        if project_id and ch.get("project_id")!=project_id:continue
        pn=_store["projects"].get(ch.get("project_id"),{}).get("name")if ch.get("project_id")else None
        mc=sum(1 for m in _store["chat_messages"].values()if m["chat_id"]==ch["id"])
        items.append({**ch,"project_name":pn,"message_count":mc})
    items.sort(key=lambda x:x["last_activity"],reverse=True);d,pg=_pag(items,page,page_size);return{"data":d,"pagination":pg}

def create_chat(uid,title=None,project_id=None,initial_message=None):
    cid=str(uuid.uuid4());ch={"id":cid,"user_id":uid,"project_id":project_id,"title":title or"New Chat","is_archived":False,"last_activity":_now(),"created_at":_now(),"updated_at":_now()}
    _store["chats"][cid]=ch;pn=_store["projects"].get(project_id,{}).get("name")if project_id else None;mc=0
    if initial_message:send_chat_message(uid,cid,initial_message);mc=2
    return{**ch,"project_name":pn,"message_count":mc}

def get_chat(uid,cid):
    ch=_store["chats"].get(cid)
    if not ch or ch["user_id"]!=uid:return None
    pn=_store["projects"].get(ch.get("project_id"),{}).get("name")if ch.get("project_id")else None
    msgs=sorted([m for m in _store["chat_messages"].values()if m["chat_id"]==cid],key=lambda x:x["created_at"])
    return{**ch,"project_name":pn,"messages":msgs}

def delete_chat(uid,cid):
    ch=_store["chats"].get(cid)
    if not ch or ch["user_id"]!=uid:return False
    del _store["chats"][cid];_store["chat_messages"]={k:v for k,v in _store["chat_messages"].items()if v["chat_id"]!=cid};return True

def archive_chat(uid,cid,is_archived):
    ch=_store["chats"].get(cid)
    if not ch or ch["user_id"]!=uid:return None
    ch["is_archived"]=is_archived;ch["updated_at"]=_now()
    pn=_store["projects"].get(ch.get("project_id"),{}).get("name")if ch.get("project_id")else None
    mc=sum(1 for m in _store["chat_messages"].values()if m["chat_id"]==cid)
    return{**ch,"project_name":pn,"message_count":mc}

def send_chat_message(uid,cid,content):
    ch=_store["chats"].get(cid)
    if not ch or ch["user_id"]!=uid:return None
    umid,amid=str(uuid.uuid4()),str(uuid.uuid4())
    um={"id":umid,"chat_id":cid,"role":"user","content":content,"created_at":_now()}
    am={"id":amid,"chat_id":cid,"role":"assistant","content":f"I understand you're asking about: {content[:50]}... How can I help?","created_at":_now()}
    _store["chat_messages"][umid]=um;_store["chat_messages"][amid]=am;ch["last_activity"]=_now();ch["updated_at"]=_now()
    return{"user_message":um,"assistant_message":am}

def get_favorites(uid,item_type=None):
    items=[f for f in _store["favorites"].values()if f.get("user_id")==uid and(not item_type or f["item_type"]==item_type)]
    return{"data":items}

def add_favorite(uid,item_type,item_id):
    for f in _store["favorites"].values():
        if f.get("user_id")==uid and f["item_type"]==item_type and f["item_id"]==item_id:return None
    name="Unknown"
    if item_type=="project":name=_store["projects"].get(item_id,{}).get("name","Unknown")
    elif item_type=="chat":name=_store["chats"].get(item_id,{}).get("title","Unknown")
    elif item_type=="marketplace_item":name=_store["marketplace_items"].get(item_id,{}).get("name","Unknown")
    fid=str(uuid.uuid4());f={"id":fid,"user_id":uid,"item_type":item_type,"item_id":item_id,"item_name":name,"created_at":_now()}
    _store["favorites"][fid]=f;return f

def remove_favorite(uid,fid):
    f=_store["favorites"].get(fid)
    if not f or f.get("user_id")!=uid:return False
    del _store["favorites"][fid];return True

def get_marketplace_items(search=None,category=None,is_featured=None,page=1,page_size=20):
    items=[m for m in _store["marketplace_items"].values()if(not category or m["category"]==category)and(is_featured is None or m["is_featured"]==is_featured)and(not search or search.lower()in m["name"].lower()or search.lower()in m["description"].lower())]
    d,pg=_pag(items,page,page_size);return{"data":d,"pagination":pg}

def get_marketplace_item(mid):
    return _store["marketplace_items"].get(mid)

def get_dashboard_stats(uid):
    tasks=[t for t in _store["tasks"].values()if t["assignee_id"]==uid]
    total=len(tasks);pending=sum(1 for t in tasks if t["status"]=="PENDING");completed=sum(1 for t in tasks if t["status"]=="COMPLETED")
    overdue=sum(1 for t in tasks if t.get("due_date")and t["due_date"]<_now()and t["status"]!="COMPLETED")
    pids=set()
    for t in tasks:
        x=_ctx(t["step_id"])
        if x:pids.add(x["project"]["id"])
    active_projects=sum(1 for p in pids if _store["projects"].get(p,{}).get("status")=="ACTIVE")
    total_clients=len([c for c in _store["clients"].values()if c["tenant_id"]==DEFAULT_TENANT_ID and c["is_active"]])
    rate=(completed/total*100)if total>0 else 0
    return{"total_tasks":total,"pending_tasks":pending,"completed_tasks":completed,"overdue_tasks":overdue,"active_projects":active_projects,"total_clients":total_clients,"tasks_completed_this_week":completed,"completion_rate":round(rate,1)}

def get_recent_activity(uid,limit=10):
    items=sorted([a for a in _store["activity_logs"].values()if a.get("user_id")==uid],key=lambda x:x["created_at"],reverse=True)[:limit]
    return{"data":items}

def get_notifications(uid,is_read=None,page=1,page_size=20):
    items=[n for n in _store["notifications"].values()if n["user_id"]==uid and(is_read is None or n["is_read"]==is_read)]
    items.sort(key=lambda x:x["created_at"],reverse=True)
    unread=sum(1 for n in _store["notifications"].values()if n["user_id"]==uid and not n["is_read"])
    d,pg=_pag(items,page,page_size);return{"data":d,"pagination":pg,"unread_count":unread}

def mark_notification_read(uid,nid):
    n=_store["notifications"].get(nid)
    if not n or n["user_id"]!=uid:return None
    n["is_read"]=True;return n

def mark_all_notifications_read(uid):
    count=0
    for n in _store["notifications"].values():
        if n["user_id"]==uid and not n["is_read"]:n["is_read"]=True;count+=1
    return{"updated_count":count}
