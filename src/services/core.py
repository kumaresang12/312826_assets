import uuid
from datetime import datetime, timedelta
from typing import Any, Optional, List, Tuple

from src.database import get_store
from src.schemas import (
    ProjectCreate,
    ProjectUpdate,
    FavoriteCreate,
    ChatCreate,
    UserPreferencesUpdate,
)

# Collection keys
C_CLIENTS = "clients"
C_PROJECTS = "projects"
C_STEPS = "steps"
C_TASKS = "worklist_tasks"
C_MARKET = "marketplace_items"
C_FAVORITES = "favorites"
C_NOTIFICATIONS = "notifications"
C_PREFERENCES = "user_preferences"
C_CHATS = "chats"

# Default current user (single-user demo)
CURRENT_USER_ID = "00000000-0000-0000-0000-000000000001"


# ────────────────────────────────────────────────────────────
# Helpers
# ────────────────────────────────────────────────────────────
def _now() -> datetime:
    return datetime.utcnow()


def _new_id() -> str:
    return str(uuid.uuid4())


def _paginate(items: List[dict], page: int, page_size: int) -> dict:
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    total_pages = (total + page_size - 1) // page_size if page_size > 0 else 0
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": total_pages,
        },
    }


def _is_task_valid(store: dict[str, Any], task: dict) -> bool:
    """Worklist validity rules: project not deleted, step not deleted, assigned to user."""
    if task.get("assigned_to_user_id") != CURRENT_USER_ID:
        return False
    project = store[C_PROJECTS].get(task.get("project_id"))
    if not project or project.get("is_deleted"):
        return False
    step = store[C_STEPS].get(task.get("step_id"))
    if not step or step.get("is_deleted"):
        return False
    return True


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    client = store[C_CLIENTS].get(task.get("client_id"), {})
    project = store[C_PROJECTS].get(task.get("project_id"), {})
    step = store[C_STEPS].get(task.get("step_id"), {})
    return {
        **task,
        "client_name": client.get("name", ""),
        "project_name": project.get("name", ""),
        "step_name": step.get("name", ""),
    }


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    client = store[C_CLIENTS].get(project.get("client_id"), {})
    step_count = sum(
        1
        for s in store[C_STEPS].values()
        if s.get("project_id") == project["id"] and not s.get("is_deleted")
    )
    task_count = sum(
        1
        for t in store[C_TASKS].values()
        if t.get("project_id") == project["id"] and _is_task_valid(store, t)
    )
    return {
        **project,
        "client_name": client.get("name", ""),
        "step_count": step_count,
        "task_count": task_count,
    }


def _enrich_client(store: dict[str, Any], client: dict) -> dict:
    project_count = sum(
        1
        for p in store[C_PROJECTS].values()
        if p.get("client_id") == client["id"] and not p.get("is_deleted")
    )
    task_count = sum(
        1
        for t in store[C_TASKS].values()
        if t.get("client_id") == client["id"] and _is_task_valid(store, t)
    )
    return {
        **client,
        "project_count": project_count,
        "task_count": task_count,
    }


# ────────────────────────────────────────────────────────────
# Clients
# ────────────────────────────────────────────────────────────
def get_clients(store: dict[str, Any], search: Optional[str] = None) -> List[dict]:
    items = list(store[C_CLIENTS].values())
    if search:
        s = search.lower()
        items = [c for c in items if s in str(c.get("name", "")).lower()]
    items.sort(key=lambda c: str(c.get("name", "")).lower())
    return [_enrich_client(store, c) for c in items]


def _create_client_internal(store: dict[str, Any], name: str) -> dict:
    record_id = _new_id()
    now = _now()
    record = {
        "id": record_id,
        "name": name,
        "created_at": now,
        "updated_at": now,
    }
    store[C_CLIENTS][record_id] = record
    return record


# ────────────────────────────────────────────────────────────
# Projects
# ────────────────────────────────────────────────────────────
def get_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [p for p in store[C_PROJECTS].values() if not p.get("is_deleted")]
    if search:
        s = search.lower()
        items = [p for p in items if s in str(p.get("name", "")).lower()]
    if client_id:
        items = [p for p in items if p.get("client_id") == client_id]
    items.sort(key=lambda p: str(p.get("name", "")).lower())
    enriched = [_enrich_project(store, p) for p in items]
    return _paginate(enriched, page, page_size)


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store[C_PROJECTS].get(project_id)
    if not project or project.get("is_deleted"):
        return None
    return _enrich_project(store, project)


def create_project(
    store: dict[str, Any], data: ProjectCreate
) -> Tuple[Optional[dict], Optional[str]]:
    if data.client_id not in store[C_CLIENTS]:
        return None, "client_not_found"
    record_id = _new_id()
    now = _now()
    record = {
        "id": record_id,
        "name": data.name,
        "client_id": data.client_id,
        "is_deleted": False,
        "created_at": now,
        "updated_at": now,
    }
    store[C_PROJECTS][record_id] = record
    return _enrich_project(store, record), None


def update_project(
    store: dict[str, Any], project_id: str, data: ProjectUpdate
) -> Tuple[Optional[dict], Optional[str]]:
    project = store[C_PROJECTS].get(project_id)
    if not project or project.get("is_deleted"):
        return None, "not_found"
    payload = data.model_dump(exclude_unset=True)
    if "client_id" in payload and payload["client_id"] not in store[C_CLIENTS]:
        return None, "client_not_found"
    for field, value in payload.items():
        project[field] = value
    project["updated_at"] = _now()
    return _enrich_project(store, project), None


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    project = store[C_PROJECTS].get(project_id)
    if not project or project.get("is_deleted"):
        return False
    project["is_deleted"] = True
    project["updated_at"] = _now()
    return True


# ────────────────────────────────────────────────────────────
# Steps
# ────────────────────────────────────────────────────────────
def get_steps(
    store: dict[str, Any],
    project_id: Optional[str] = None,
    search: Optional[str] = None,
) -> List[dict]:
    items = [s for s in store[C_STEPS].values() if not s.get("is_deleted")]
    if project_id:
        items = [s for s in items if s.get("project_id") == project_id]
    if search:
        s_lower = search.lower()
        items = [s for s in items if s_lower in str(s.get("name", "")).lower()]
    items.sort(key=lambda s: str(s.get("name", "")).lower())
    return items


# ────────────────────────────────────────────────────────────
# Worklist Tasks
# ────────────────────────────────────────────────────────────
def _filter_worklist_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[List[str]] = None,
    project_id: Optional[List[str]] = None,
    task_type: Optional[List[str]] = None,
    status: Optional[str] = None,
) -> List[dict]:
    raw = [t for t in store[C_TASKS].values() if _is_task_valid(store, t)]
    enriched = [_enrich_task(store, t) for t in raw]

    if search:
        s = search.lower()
        enriched = [
            t
            for t in enriched
            if s in str(t.get("project_name", "")).lower()
            or s in str(t.get("client_name", "")).lower()
            or s in str(t.get("step_name", "")).lower()
            or s in str(t.get("task_type", "")).lower()
        ]
    if client_id:
        enriched = [t for t in enriched if t.get("client_id") in client_id]
    if project_id:
        enriched = [t for t in enriched if t.get("project_id") in project_id]
    if task_type:
        enriched = [t for t in enriched if t.get("task_type") in task_type]
    if status:
        enriched = [t for t in enriched if t.get("status") == status]
    return enriched


def get_worklist_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[List[str]] = None,
    project_id: Optional[List[str]] = None,
    task_type: Optional[List[str]] = None,
    status: Optional[str] = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = _filter_worklist_tasks(
        store, search, client_id, project_id, task_type, status
    )

    valid_sort = {"project_name", "client_name", "step_name", "task_type", "assigned_at"}
    if sort_by not in valid_sort:
        sort_by = "assigned_at"
    reverse = order == "desc"

    def sort_key(t):
        val = t.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, datetime):
            return val
        return str(val).lower()

    # Separate datetime vs str sorting safely
    if sort_by == "assigned_at":
        items.sort(key=lambda t: t.get("assigned_at") or datetime.min, reverse=reverse)
    else:
        items.sort(key=sort_key, reverse=reverse)

    return _paginate(items, page, page_size)


def get_worklist_grouped(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[List[str]] = None,
    project_id: Optional[List[str]] = None,
    task_type: Optional[List[str]] = None,
    status: Optional[str] = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    tasks = _filter_worklist_tasks(
        store, search, client_id, project_id, task_type, status
    )

    # Group by client
    clients_map: dict[str, dict] = {}
    for t in tasks:
        cid = t["client_id"]
        if cid not in clients_map:
            clients_map[cid] = {
                "client_id": cid,
                "client_name": t.get("client_name", ""),
                "projects_map": {},
            }
        proj_map = clients_map[cid]["projects_map"]
        pid = t["project_id"]
        if pid not in proj_map:
            proj_map[pid] = {
                "project_id": pid,
                "project_name": t.get("project_name", ""),
                "tasks": [],
                "step_ids": set(),
            }
        proj_map[pid]["tasks"].append(t)
        proj_map[pid]["step_ids"].add(t.get("step_id"))

    # Build ordered list of clients
    clients_list = []
    total_tasks = 0
    for cid, cdata in clients_map.items():
        projects_list = []
        client_task_count = 0
        for pid, pdata in cdata["projects_map"].items():
            t_count = len(pdata["tasks"])
            client_task_count += t_count
            projects_list.append(
                {
                    "project_id": pdata["project_id"],
                    "project_name": pdata["project_name"],
                    "step_count": len(pdata["step_ids"]),
                    "task_count": t_count,
                    "tasks": pdata["tasks"],
                }
            )
        projects_list.sort(key=lambda p: p["project_name"].lower())
        total_tasks += client_task_count
        clients_list.append(
            {
                "client_id": cdata["client_id"],
                "client_name": cdata["client_name"],
                "project_count": len(projects_list),
                "task_count": client_task_count,
                "projects": projects_list,
            }
        )
    clients_list.sort(key=lambda c: c["client_name"].lower())

    total_clients = len(clients_list)
    start = (page - 1) * page_size
    paginated = clients_list[start : start + page_size]
    total_pages = (total_clients + page_size - 1) // page_size if page_size > 0 else 0

    return {
        "total_tasks": total_tasks,
        "total_clients": total_clients,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total_clients,
            "total_pages": total_pages,
        },
        "clients": paginated,
    }


def get_worklist_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store[C_TASKS].get(task_id)
    if not task or not _is_task_valid(store, task):
        return None
    return _enrich_task(store, task)


def update_worklist_task_status(
    store: dict[str, Any], task_id: str, status: str
) -> Optional[dict]:
    task = store[C_TASKS].get(task_id)
    if not task or not _is_task_valid(store, task):
        return None
    task["status"] = status
    if status == "Completed":
        task["completed_at"] = _now()
    else:
        task["completed_at"] = None
    task["updated_at"] = _now()
    return _enrich_task(store, task)


def get_worklist_filter_options(store: dict[str, Any]) -> dict:
    valid = [t for t in store[C_TASKS].values() if _is_task_valid(store, t)]

    client_counts: dict[str, int] = {}
    project_counts: dict[str, int] = {}
    type_counts: dict[str, int] = {"Review": 0, "Approval": 0, "Input Required": 0}

    for t in valid:
        client_counts[t["client_id"]] = client_counts.get(t["client_id"], 0) + 1
        project_counts[t["project_id"]] = project_counts.get(t["project_id"], 0) + 1
        tt = t.get("task_type")
        if tt in type_counts:
            type_counts[tt] += 1

    clients_out = []
    for cid, count in client_counts.items():
        c = store[C_CLIENTS].get(cid)
        if c:
            clients_out.append({"id": cid, "name": c.get("name", ""), "count": count})
    clients_out.sort(key=lambda x: x["name"].lower())

    projects_out = []
    for pid, count in project_counts.items():
        p = store[C_PROJECTS].get(pid)
        if p:
            projects_out.append({"id": pid, "name": p.get("name", ""), "count": count})
    projects_out.sort(key=lambda x: x["name"].lower())

    task_types_out = [{"value": k, "count": v} for k, v in type_counts.items()]

    return {
        "clients": clients_out,
        "projects": projects_out,
        "task_types": task_types_out,
    }


# ────────────────────────────────────────────────────────────
# Dashboard
# ────────────────────────────────────────────────────────────
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    valid = [t for t in store[C_TASKS].values() if _is_task_valid(store, t)]
    total = len(valid)
    pending = sum(1 for t in valid if t.get("status") == "Pending")
    completed = sum(1 for t in valid if t.get("status") == "Completed")
    distinct_clients = len({t["client_id"] for t in valid})
    distinct_projects = len({t["project_id"] for t in valid})
    by_type = {"Review": 0, "Approval": 0, "Input Required": 0}
    for t in valid:
        tt = t.get("task_type")
        if tt in by_type:
            by_type[tt] += 1
    return {
        "total_tasks": total,
        "pending_tasks": pending,
        "completed_tasks": completed,
        "distinct_clients": distinct_clients,
        "distinct_projects": distinct_projects,
        "tasks_by_type": by_type,
    }


# ────────────────────────────────────────────────────────────
# Marketplace
# ────────────────────────────────────────────────────────────
def get_marketplace_items(
    store: dict[str, Any],
    search: Optional[str] = None,
    category: Optional[List[str]] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[C_MARKET].values())
    if search:
        s = search.lower()
        items = [
            i
            for i in items
            if s in str(i.get("name", "")).lower()
            or s in str(i.get("description", "")).lower()
        ]
    if category:
        items = [i for i in items if i.get("category") in category]
    items.sort(key=lambda i: str(i.get("name", "")).lower())
    return _paginate(items, page, page_size)


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store[C_MARKET].get(item_id)


# ────────────────────────────────────────────────────────────
# Favorites
# ────────────────────────────────────────────────────────────
def _resolve_favorite_label(store: dict[str, Any], fav_type: str, target_id: str) -> Optional[str]:
    if fav_type == "project":
        p = store[C_PROJECTS].get(target_id)
        if p and not p.get("is_deleted"):
            return p.get("name")
        return None
    if fav_type == "marketplace_item":
        m = store[C_MARKET].get(target_id)
        if m:
            return m.get("name")
        return None
    if fav_type == "task":
        t = store[C_TASKS].get(target_id)
        if t:
            project = store[C_PROJECTS].get(t.get("project_id"), {})
            step = store[C_STEPS].get(t.get("step_id"), {})
            return f"{project.get('name', 'Project')} — {step.get('name', 'Step')}"
        return None
    return None


def get_favorites(store: dict[str, Any], type_filter: Optional[str] = None) -> List[dict]:
    items = [
        f for f in store[C_FAVORITES].values() if f.get("user_id") == CURRENT_USER_ID
    ]
    if type_filter:
        items = [f for f in items if f.get("type") == type_filter]
    items.sort(key=lambda f: f.get("created_at") or datetime.min, reverse=True)
    return items


def create_favorite(
    store: dict[str, Any], data: FavoriteCreate
) -> Tuple[Optional[dict], Optional[str]]:
    label = _resolve_favorite_label(store, data.type, data.target_id)
    if label is None:
        return None, "target_not_found"
    # uniqueness check
    for f in store[C_FAVORITES].values():
        if (
            f.get("user_id") == CURRENT_USER_ID
            and f.get("type") == data.type
            and f.get("target_id") == data.target_id
        ):
            return None, "duplicate_favorite"
    record_id = _new_id()
    record = {
        "id": record_id,
        "user_id": CURRENT_USER_ID,
        "type": data.type,
        "target_id": data.target_id,
        "label": label,
        "created_at": _now(),
    }
    store[C_FAVORITES][record_id] = record
    return record, None


def delete_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    if favorite_id not in store[C_FAVORITES]:
        return False
    del store[C_FAVORITES][favorite_id]
    return True


# ────────────────────────────────────────────────────────────
# Notifications
# ────────────────────────────────────────────────────────────
def get_notifications(store: dict[str, Any], unread_only: bool = False) -> dict:
    items = [
        n for n in store[C_NOTIFICATIONS].values() if n.get("user_id") == CURRENT_USER_ID
    ]
    if unread_only:
        items = [n for n in items if not n.get("read")]
    items.sort(key=lambda n: n.get("created_at") or datetime.min, reverse=True)
    unread_count = sum(
        1
        for n in store[C_NOTIFICATIONS].values()
        if n.get("user_id") == CURRENT_USER_ID and not n.get("read")
    )
    return {"items": items, "unread_count": unread_count}


def mark_notification_read(
    store: dict[str, Any], notification_id: str, read: bool
) -> Optional[dict]:
    notif = store[C_NOTIFICATIONS].get(notification_id)
    if not notif:
        return None
    notif["read"] = read
    return notif


# ────────────────────────────────────────────────────────────
# Global Search
# ────────────────────────────────────────────────────────────
def global_search(store: dict[str, Any], q: str) -> dict:
    s = q.lower()

    # Tasks
    raw_tasks = [t for t in store[C_TASKS].values() if _is_task_valid(store, t)]
    enriched_tasks = [_enrich_task(store, t) for t in raw_tasks]
    tasks_match = [
        t
        for t in enriched_tasks
        if s in str(t.get("project_name", "")).lower()
        or s in str(t.get("client_name", "")).lower()
        or s in str(t.get("step_name", "")).lower()
        or s in str(t.get("task_type", "")).lower()
    ][:10]

    # Projects
    projects_match = [
        _enrich_project(store, p)
        for p in store[C_PROJECTS].values()
        if not p.get("is_deleted") and s in str(p.get("name", "")).lower()
    ][:10]

    # Clients
    clients_match = [
        _enrich_client(store, c)
        for c in store[C_CLIENTS].values()
        if s in str(c.get("name", "")).lower()
    ][:10]

    return {
        "query": q,
        "tasks": tasks_match,
        "projects": projects_match,
        "clients": clients_match,
    }


# ────────────────────────────────────────────────────────────
# User Preferences
# ────────────────────────────────────────────────────────────
def get_user_preferences(store: dict[str, Any]) -> dict:
    prefs = store[C_PREFERENCES].get(CURRENT_USER_ID)
    if not prefs:
        prefs = {
            "user_id": CURRENT_USER_ID,
            "theme": "light",
            "results_per_page": 10,
        }
        store[C_PREFERENCES][CURRENT_USER_ID] = prefs
    return {
        "theme": prefs["theme"],
        "results_per_page": prefs["results_per_page"],
    }


def update_user_preferences(
    store: dict[str, Any], data: UserPreferencesUpdate
) -> dict:
    prefs = store[C_PREFERENCES].get(CURRENT_USER_ID)
    if not prefs:
        prefs = {
            "user_id": CURRENT_USER_ID,
            "theme": "light",
            "results_per_page": 10,
        }
        store[C_PREFERENCES][CURRENT_USER_ID] = prefs
    payload = data.model_dump(exclude_unset=True)
    for field, value in payload.items():
        prefs[field] = value
    return {
        "theme": prefs["theme"],
        "results_per_page": prefs["results_per_page"],
    }


# ────────────────────────────────────────────────────────────
# Chats
# ────────────────────────────────────────────────────────────
def get_chats(store: dict[str, Any]) -> List[dict]:
    items = list(store[C_CHATS].values())
    items.sort(
        key=lambda c: (
            c.get("last_message_at") or datetime.min,
            c.get("created_at") or datetime.min,
        ),
        reverse=True,
    )
    return items


def create_chat(store: dict[str, Any], data: ChatCreate) -> dict:
    record_id = _new_id()
    now = _now()
    record = {
        "id": record_id,
        "title": data.title,
        "last_message_at": None,
        "created_at": now,
    }
    store[C_CHATS][record_id] = record
    return record


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store[C_CHATS]:
        return False
    del store[C_CHATS][chat_id]
    return True


# ────────────────────────────────────────────────────────────
# Seed Data
# ────────────────────────────────────────────────────────────
def seed_data() -> None:
    store = get_store()

    # Idempotency check
    if store.get(C_CLIENTS):
        return

    now = _now()

    # Clients
    c1 = _create_client_internal(store, "Acme Corporation")
    c2 = _create_client_internal(store, "Globex Industries")
    c3 = _create_client_internal(store, "Initech Solutions")
    c4 = _create_client_internal(store, "Umbrella Holdings")

    # Projects
    def _create_proj(name: str, client_id: str) -> dict:
        rid = _new_id()
        rec = {
            "id": rid,
            "name": name,
            "client_id": client_id,
            "is_deleted": False,
            "created_at": now,
            "updated_at": now,
        }
        store[C_PROJECTS][rid] = rec
        return rec

    p1 = _create_proj("Customer Onboarding Reinvention", c1["id"])
    p2 = _create_proj("AI-Driven Procurement", c1["id"])
    p3 = _create_proj("Digital Marketing Transformation", c2["id"])
    p4 = _create_proj("Supply Chain Optimization", c2["id"])
    p5 = _create_proj("Employee Experience Hub", c3["id"])
    p6 = _create_proj("Risk & Compliance Modernization", c4["id"])

    # Steps
    def _create_step(name: str, project_id: str) -> dict:
        rid = _new_id()
        rec = {
            "id": rid,
            "name": name,
            "project_id": project_id,
            "journey_id": None,
            "is_deleted": False,
            "created_at": now,
        }
        store[C_STEPS][rid] = rec
        return rec

    s1 = _create_step("Discovery Workshop", p1["id"])
    s2 = _create_step("Persona Definition", p1["id"])
    s3 = _create_step("Vendor Shortlist", p2["id"])
    s4 = _create_step("Approval Gate", p2["id"])
    s5 = _create_step("Campaign Brief", p3["id"])
    s6 = _create_step("Creative Review", p3["id"])
    s7 = _create_step("Logistics Audit", p4["id"])
    s8 = _create_step("HRIS Integration", p5["id"])
    s9 = _create_step("Policy Approval", p6["id"])
    s10 = _create_step("Control Mapping", p6["id"])

    # Worklist Tasks
    def _create_task(step, project_id: str, client_id: str, ttype: str, status: str, days_ago: int) -> dict:
        rid = _new_id()
        assigned = now - timedelta(days=days_ago, hours=2)
        completed = now - timedelta(days=max(days_ago - 1, 0)) if status == "Completed" else None
        rec = {
            "id": rid,
            "client_id": client_id,
            "project_id": project_id,
            "step_id": step["id"],
            "journey_id": None,
            "task_type": ttype,
            "status": status,
            "assigned_to_user_id": CURRENT_USER_ID,
            "assigned_at": assigned,
            "completed_at": completed,
            "created_at": assigned,
            "updated_at": assigned,
        }
        store[C_TASKS][rid] = rec
        return rec

    _create_task(s1, p1["id"], c1["id"], "Review", "Pending", 0)
    _create_task(s2, p1["id"], c1["id"], "Input Required", "Pending", 1)
    _create_task(s3, p2["id"], c1["id"], "Approval", "Pending", 2)
    _create_task(s4, p2["id"], c1["id"], "Approval", "Completed", 4)
    _create_task(s5, p3["id"], c2["id"], "Review", "Pending", 1)
    _create_task(s6, p3["id"], c2["id"], "Review", "Completed", 5)
    _create_task(s7, p4["id"], c2["id"], "Input Required", "Pending", 3)
    _create_task(s8, p5["id"], c3["id"], "Approval", "Pending", 0)
    _create_task(s9, p6["id"], c4["id"], "Approval", "Pending", 2)
    _create_task(s10, p6["id"], c4["id"], "Review", "Completed", 6)
    _create_task(s1, p1["id"], c1["id"], "Input Required", "Pending", 7)
    _create_task(s5, p3["id"], c2["id"], "Approval", "Completed", 8)

    # Marketplace Items
    def _create_market(name, category, description, publisher, rating, usage):
        rid = _new_id()
        rec = {
            "id": rid,
            "name": name,
            "category": category,
            "description": description,
            "publisher": publisher,
            "rating": rating,
            "usage_count": usage,
            "created_at": now,
        }
        store[C_MARKET][rid] = rec
        return rec

    _create_market(
        "Customer Insight Agent",
        "Agent",
        "Autonomous agent that analyzes customer feedback and produces actionable insights.",
        "Reinvention.AI",
        4.7,
        1240,
    )
    _create_market(
        "Executive Summary Prompt",
        "Prompt",
        "Reusable prompt that generates concise executive summaries from long documents.",
        "Reinvention.AI",
        4.5,
        892,
    )
    _create_market(
        "Project Charter Template",
        "Template",
        "Standardized project charter template for reinvention engagements.",
        "Consulting Studio",
        4.3,
        310,
    )
    _create_market(
        "Industry Benchmarks Dataset",
        "Dataset",
        "Curated dataset of cross-industry KPI benchmarks updated quarterly.",
        "Data Labs",
        4.8,
        2105,
    )
    _create_market(
        "Risk Scoring Agent",
        "Agent",
        "Agent that scores compliance risks based on policy documents and audits.",
        "Reinvention.AI",
        4.6,
        540,
    )

    # Notifications
    def _create_notif(title, message, ntype, read, hours_ago):
        rid = _new_id()
        rec = {
            "id": rid,
            "user_id": CURRENT_USER_ID,
            "title": title,
            "message": message,
            "read": read,
            "type": ntype,
            "link_url": None,
            "created_at": now - timedelta(hours=hours_ago),
        }
        store[C_NOTIFICATIONS][rid] = rec
        return rec

    _create_notif(
        "New task assigned",
        "You have been assigned a Review task in Customer Onboarding Reinvention.",
        "task_assigned",
        False,
        1,
    )
    _create_notif(
        "Approval pending",
        "Vendor Shortlist requires your approval in AI-Driven Procurement.",
        "task_assigned",
        False,
        4,
    )
    _create_notif(
        "Task completed",
        "Creative Review has been marked as completed.",
        "task_completed",
        True,
        24,
    )
    _create_notif(
        "Maintenance window",
        "Scheduled maintenance this Saturday from 2:00 to 4:00 UTC.",
        "system",
        True,
        72,
    )

    # User Preferences
    store[C_PREFERENCES][CURRENT_USER_ID] = {
        "user_id": CURRENT_USER_ID,
        "theme": "light",
        "results_per_page": 10,
    }

    # Chats
    def _create_chat(title, hours_ago):
        rid = _new_id()
        rec = {
            "id": rid,
            "title": title,
            "last_message_at": now - timedelta(hours=hours_ago),
            "created_at": now - timedelta(hours=hours_ago + 1),
        }
        store[C_CHATS][rid] = rec
        return rec

    _create_chat("Draft executive summary for Acme", 1)
    _create_chat("Brainstorm Globex campaign ideas", 5)
    _create_chat("Risk assessment outline for Umbrella", 26)
    _create_chat("Procurement vendor comparison", 50)