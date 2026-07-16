from .core import _store, _now, _generate_id, _get_client_name, _get_project_name, _get_user_name, _paginate, CURRENT_USER_ID, CURRENT_TENANT_ID

def _project_task_count(pid): return len([t for t in _store["tasks"].values() if t["project_id"] == pid])
def _is_favorite(uid, pid): return any(f["user_id"] == uid and f["entity_type"] == "project" and f["entity_id"] == pid for f in _store["favorites"].values())
def _enrich_project(p, uid): return {**p, "client_name": _get_client_name(p["client_id"]), "is_favorite": _is_favorite(uid, p["id"]), "task_count": _project_task_count(p["id"])}

def get_projects(user_id, client_id=None, status=None, search=None, page=1, page_size=10):
    projects = list(_store["projects"].values())
    if client_id: projects = [p for p in projects if p["client_id"] == client_id]
    if status: projects = [p for p in projects if p["status"] == status]
    if search: projects = [p for p in projects if search.lower() in p["name"].lower()]
    paginated, pagination = _paginate(projects, page, page_size)
    return {"items": [_enrich_project(p, user_id) for p in paginated], "pagination": pagination}

def create_project(data):
    if not _store["clients"].get(data["client_id"]): raise ValueError("Client not found")
    pid, now = _generate_id(), _now()
    proj = {"id": pid, "client_id": data["client_id"], "name": data["name"], "description": data.get("description"), "type": data["type"], "phase": data["phase"], "status": data.get("status", "Active"), "created_at": now, "updated_at": now}
    _store["projects"][pid] = proj
    return {**proj, "client_name": _get_client_name(proj["client_id"]), "is_favorite": False, "task_count": 0}

def get_project(project_id, user_id):
    proj = _store["projects"].get(project_id)
    return _enrich_project(proj, user_id) if proj else None

def update_project(project_id, user_id, data):
    proj = _store["projects"].get(project_id)
    if not proj: return None
    for k in ["name", "description", "type", "phase", "status"]:
        if k in data and data[k] is not None: proj[k] = data[k]
    proj["updated_at"] = _now()
    return _enrich_project(proj, user_id)

def delete_project(project_id):
    if project_id not in _store["projects"]: return False
    for tid in [t["id"] for t in _store["tasks"].values() if t["project_id"] == project_id]: del _store["tasks"][tid]
    del _store["projects"][project_id]
    return True

def add_to_favorites(user_id, project_id):
    if not _store["projects"].get(project_id): raise ValueError("Project not found")
    if _is_favorite(user_id, project_id): raise ValueError("Already favorited")
    fid = _generate_id()
    fav = {"id": fid, "user_id": user_id, "entity_type": "project", "entity_id": project_id, "created_at": _now()}
    _store["favorites"][fid] = fav
    return {**fav, "entity_name": _store["projects"][project_id]["name"]}

def remove_from_favorites(user_id, project_id):
    for fid, f in list(_store["favorites"].items()):
        if f["user_id"] == user_id and f["entity_type"] == "project" and f["entity_id"] == project_id:
            del _store["favorites"][fid]; return True
    return False

def _client_project_count(cid): return len([p for p in _store["projects"].values() if p["client_id"] == cid])
def _enrich_client(c): return {**c, "project_count": _client_project_count(c["id"])}

def get_clients(tenant_id=None, status=None, search=None, page=1, page_size=10):
    clients = list(_store["clients"].values())
    if tenant_id: clients = [c for c in clients if c["tenant_id"] == tenant_id]
    if status: clients = [c for c in clients if c["status"] == status]
    if search: clients = [c for c in clients if search.lower() in c["name"].lower()]
    paginated, pagination = _paginate(clients, page, page_size)
    return {"items": [_enrich_client(c) for c in paginated], "pagination": pagination}

def create_client(tenant_id, data):
    cid, now = _generate_id(), _now()
    client = {"id": cid, "tenant_id": tenant_id, "name": data["name"], "status": data.get("status", "Active"), "created_at": now, "updated_at": now}
    _store["clients"][cid] = client
    return {**client, "project_count": 0}

def get_client(client_id):
    client = _store["clients"].get(client_id)
    return _enrich_client(client) if client else None

def update_client(client_id, data):
    client = _store["clients"].get(client_id)
    if not client: return None
    for k in ["name", "status"]:
        if data.get(k): client[k] = data[k]
    client["updated_at"] = _now()
    return _enrich_client(client)

def delete_client(client_id):
    if client_id not in _store["clients"]: return False
    for pid in [p["id"] for p in _store["projects"].values() if p["client_id"] == client_id]: delete_project(pid)
    del _store["clients"][client_id]
    return True

def _chat_msg_count(cid): return len([m for m in _store["chat_messages"].values() if m["chat_id"] == cid])
def _chat_last_msg(cid):
    msgs = [m for m in _store["chat_messages"].values() if m["chat_id"] == cid]
    return max((m["created_at"] for m in msgs), default=None) if msgs else None
def _enrich_chat(c): return {**c, "project_name": _get_project_name(c["project_id"]) if c["project_id"] else None, "message_count": _chat_msg_count(c["id"]), "last_message_at": _chat_last_msg(c["id"])}

def get_chats(user_id, limit=10, archived=False, project_id=None):
    chats = [c for c in _store["chats"].values() if c["user_id"] == user_id and c["archived"] == archived]
    if project_id: chats = [c for c in chats if c["project_id"] == project_id]
    chats = sorted(chats, key=lambda c: _chat_last_msg(c["id"]) or c["created_at"], reverse=True)[:limit]
    return {"items": [_enrich_chat(c) for c in chats], "total_count": len(chats)}

def create_chat(user_id, data):
    cid, now = _generate_id(), _now()
    chat = {"id": cid, "user_id": user_id, "project_id": data.get("project_id"), "title": data.get("title") or "New Chat", "archived": False, "created_at": now, "updated_at": now}
    _store["chats"][cid] = chat
    return _enrich_chat(chat)

def get_chat(chat_id, user_id):
    chat = _store["chats"].get(chat_id)
    if not chat or chat["user_id"] != user_id: return None
    msgs = sorted([m for m in _store["chat_messages"].values() if m["chat_id"] == chat_id], key=lambda m: m["created_at"])
    return {**chat, "messages": msgs}

def delete_chat(chat_id, user_id):
    chat = _store["chats"].get(chat_id)
    if not chat or chat["user_id"] != user_id: return False
    for mid in [m["id"] for m in _store["chat_messages"].values() if m["chat_id"] == chat_id]: del _store["chat_messages"][mid]
    del _store["chats"][chat_id]
    return True

def archive_chat(chat_id, user_id, archived):
    chat = _store["chats"].get(chat_id)
    if not chat or chat["user_id"] != user_id: return None
    chat["archived"], chat["updated_at"] = archived, _now()
    return _enrich_chat(chat)

def send_message(chat_id, user_id, content):
    chat = _store["chats"].get(chat_id)
    if not chat or chat["user_id"] != user_id: return None
    now = _now()
    user_msg = {"id": _generate_id(), "chat_id": chat_id, "role": "user", "content": content, "created_at": now}
    _store["chat_messages"][user_msg["id"]] = user_msg
    asst_msg = {"id": _generate_id(), "chat_id": chat_id, "role": "assistant", "content": f"I understand: {content[:50]}. How can I help?", "created_at": now}
    _store["chat_messages"][asst_msg["id"]] = asst_msg
    return {"user_message": user_msg, "assistant_message": asst_msg}

def get_user_profile(user_id): return _store["users"].get(user_id)

def update_user_profile(user_id, data):
    user = _store["users"].get(user_id)
    if not user: return None
    if data.get("name"): user["name"] = data["name"]
    if "avatar_url" in data: user["avatar_url"] = data["avatar_url"]
    user["updated_at"] = _now()
    return user

def get_dashboard_stats(user_id):
    tasks = [t for t in _store["tasks"].values() if t["assignee_id"] == user_id]
    return {"total_tasks": len(tasks), "tasks_pending_review": len([t for t in tasks if t["status"] == "Review"]), "tasks_pending_approval": len([t for t in tasks if t["status"] == "Approval"]), "tasks_completed": len([t for t in tasks if t["status"] == "Completed"]), "tasks_input_required": len([t for t in tasks if t["status"] == "Input Required"]), "active_projects": len([p for p in _store["projects"].values() if p["status"] == "Active"]), "total_clients": len(_store["clients"]), "recent_chats": len([c for c in _store["chats"].values() if c["user_id"] == user_id and not c["archived"]])}

def get_recent_activity(user_id, limit=10):
    activities = sorted([a for a in _store["activities"].values() if a["user_id"] == user_id], key=lambda a: a["created_at"], reverse=True)[:limit]
    return {"items": activities}

def get_favorites(user_id, ftype="all"):
    favs = [f for f in _store["favorites"].values() if f["user_id"] == user_id]
    if ftype != "all": favs = [f for f in favs if f["entity_type"] == ftype]
    items = []
    for f in favs:
        name = _store["projects"].get(f["entity_id"], {}).get("name") if f["entity_type"] == "project" else _store["chats"].get(f["entity_id"], {}).get("title", "Unknown")
        items.append({**f, "entity_name": name or "Unknown"})
    return {"items": items}

def _is_installed(uid, mid): return any(i["user_id"] == uid and i["marketplace_item_id"] == mid for i in _store["installations"].values())

def get_marketplace_items(user_id, category=None, search=None, page=1, page_size=12):
    items = list(_store["marketplace_items"].values())
    if category and category != "all": items = [i for i in items if i["category"] == category]
    if search: items = [i for i in items if search.lower() in i["name"].lower() or search.lower() in i["description"].lower()]
    paginated, pagination = _paginate(items, page, page_size)
    return {"items": [{**i, "is_installed": _is_installed(user_id, i["id"])} for i in paginated], "pagination": pagination}

def get_marketplace_item(item_id, user_id):
    item = _store["marketplace_items"].get(item_id)
    return {**item, "is_installed": _is_installed(user_id, item_id)} if item else None

def install_marketplace_item(item_id, user_id, project_id=None):
    item = _store["marketplace_items"].get(item_id)
    if not item: raise ValueError("Item not found")
    if _is_installed(user_id, item_id): raise ValueError("Already installed")
    iid = _generate_id()
    inst = {"id": iid, "marketplace_item_id": item_id, "user_id": user_id, "project_id": project_id, "installed_at": _now()}
    _store["installations"][iid] = inst
    item["install_count"] += 1
    return inst

def get_notifications(user_id, unread_only=False, limit=20):
    notifs = [n for n in _store["notifications"].values() if n["user_id"] == user_id]
    if unread_only: notifs = [n for n in notifs if not n["is_read"]]
    notifs = sorted(notifs, key=lambda n: n["created_at"], reverse=True)[:limit]
    unread_count = len([n for n in _store["notifications"].values() if n["user_id"] == user_id and not n["is_read"]])
    return {"items": notifs, "unread_count": unread_count}

def mark_notification_read(notification_id, user_id):
    notif = _store["notifications"].get(notification_id)
    if not notif or notif["user_id"] != user_id: return None
    notif["is_read"] = True
    return notif

def mark_all_notifications_read(user_id):
    count = 0
    for n in _store["notifications"].values():
        if n["user_id"] == user_id and not n["is_read"]:
            n["is_read"] = True
            count += 1
    return {"updated_count": count}
