import uuid
from datetime import datetime, timedelta
from typing import Any, Optional, Tuple

from src.database import get_store
from src.schemas import (
    ChatCreateRequest,
    ChatUpdateRequest,
    FavoriteCreateRequest,
    ProjectCreateRequest,
    ProjectUpdateRequest,
)

CURRENT_USER_ID = "11111111-1111-1111-1111-111111111111"


def _now() -> datetime:
    return datetime.utcnow()


def _new_id() -> str:
    return str(uuid.uuid4())


# ---------------------------------------------------------------------------
# Lookup helpers
# ---------------------------------------------------------------------------
def _client_name(store: dict[str, Any], client_id: str) -> str:
    c = store["clients"].get(client_id)
    return c["name"] if c else ""


def _project_name(store: dict[str, Any], project_id: str) -> str:
    p = store["projects"].get(project_id)
    return p["name"] if p else ""


def _step_name(store: dict[str, Any], step_id: str) -> str:
    s = store["steps"].get(step_id)
    return s["name"] if s else ""


def _project_active(store: dict[str, Any], project_id: str) -> bool:
    p = store["projects"].get(project_id)
    return bool(p) and not p.get("is_deleted", False)


def _step_active(store: dict[str, Any], step_id: str) -> bool:
    s = store["steps"].get(step_id)
    return bool(s) and not s.get("is_deleted", False)


def _task_visible(store: dict[str, Any], task: dict) -> bool:
    if task.get("assigned_to_user_id") != CURRENT_USER_ID:
        return False
    if not _project_active(store, task["project_id"]):
        return False
    if not _step_active(store, task["step_id"]):
        return False
    return True


# ---------------------------------------------------------------------------
# Clients
# ---------------------------------------------------------------------------
def _client_to_response(store: dict[str, Any], client: dict) -> dict:
    project_count = sum(
        1
        for p in store["projects"].values()
        if p["client_id"] == client["id"] and not p.get("is_deleted", False)
    )
    task_count = sum(
        1
        for t in store["worklist_tasks"].values()
        if t["client_id"] == client["id"] and _task_visible(store, t)
    )
    return {
        "id": client["id"],
        "name": client["name"],
        "project_count": project_count,
        "task_count": task_count,
        "created_at": client["created_at"],
    }


def list_clients(store: dict[str, Any], search: Optional[str] = None) -> list[dict]:
    items = list(store["clients"].values())
    if search:
        s = search.lower()
        items = [c for c in items if s in c["name"].lower()]
    items.sort(key=lambda c: c["name"].lower())
    return [_client_to_response(store, c) for c in items]


def _create_client(store: dict[str, Any], name: str) -> dict:
    cid = _new_id()
    record = {"id": cid, "name": name, "created_at": _now()}
    store["clients"][cid] = record
    return record


# ---------------------------------------------------------------------------
# Projects
# ---------------------------------------------------------------------------
def _project_to_response(store: dict[str, Any], p: dict) -> dict:
    step_count = sum(
        1
        for s in store["steps"].values()
        if s["project_id"] == p["id"] and not s.get("is_deleted", False)
    )
    task_count = sum(
        1
        for t in store["worklist_tasks"].values()
        if t["project_id"] == p["id"] and _task_visible(store, t)
    )
    return {
        "id": p["id"],
        "name": p["name"],
        "client_id": p["client_id"],
        "client_name": _client_name(store, p["client_id"]),
        "description": p.get("description"),
        "step_count": step_count,
        "task_count": task_count,
        "created_at": p["created_at"],
        "updated_at": p["updated_at"],
    }


def list_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [p for p in store["projects"].values() if not p.get("is_deleted", False)]
    if client_id:
        items = [p for p in items if p["client_id"] == client_id]
    if search:
        s = search.lower()
        items = [p for p in items if s in p["name"].lower()]
    items.sort(key=lambda p: p["created_at"], reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    return {
        "items": [_project_to_response(store, p) for p in paginated],
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if page_size else 0,
        },
    }


def create_project(
    store: dict[str, Any], data: ProjectCreateRequest
) -> Tuple[Optional[dict], Optional[Tuple[int, str]]]:
    if data.client_id not in store["clients"]:
        return None, (404, "Client not found")
    pid = _new_id()
    now = _now()
    record = {
        "id": pid,
        "name": data.name,
        "client_id": data.client_id,
        "description": data.description,
        "is_deleted": False,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][pid] = record
    return _project_to_response(store, record), None


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    p = store["projects"].get(project_id)
    if not p or p.get("is_deleted", False):
        return None
    return _project_to_response(store, p)


def update_project(
    store: dict[str, Any], project_id: str, data: ProjectUpdateRequest
) -> Optional[dict]:
    p = store["projects"].get(project_id)
    if not p or p.get("is_deleted", False):
        return None
    payload = data.model_dump(exclude_unset=True)
    for field, value in payload.items():
        p[field] = value
    p["updated_at"] = _now()
    return _project_to_response(store, p)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    p = store["projects"].get(project_id)
    if not p or p.get("is_deleted", False):
        return False
    p["is_deleted"] = True
    p["updated_at"] = _now()
    # Cascade soft-delete to steps
    for s in store["steps"].values():
        if s["project_id"] == project_id:
            s["is_deleted"] = True
    return True


# ---------------------------------------------------------------------------
# Steps
# ---------------------------------------------------------------------------
def _step_to_response(store: dict[str, Any], s: dict) -> dict:
    return {
        "id": s["id"],
        "name": s["name"],
        "project_id": s["project_id"],
        "project_name": _project_name(store, s["project_id"]),
        "is_deleted": s.get("is_deleted", False),
    }


def list_steps(
    store: dict[str, Any],
    project_id: Optional[str] = None,
    search: Optional[str] = None,
) -> list[dict]:
    items = [s for s in store["steps"].values() if not s.get("is_deleted", False)]
    if project_id:
        items = [s for s in items if s["project_id"] == project_id]
    if search:
        q = search.lower()
        items = [s for s in items if q in s["name"].lower()]
    items.sort(key=lambda s: s["name"].lower())
    return [_step_to_response(store, s) for s in items]


def _create_step(store: dict[str, Any], name: str, project_id: str) -> dict:
    sid = _new_id()
    record = {
        "id": sid,
        "name": name,
        "project_id": project_id,
        "is_deleted": False,
        "created_at": _now(),
    }
    store["steps"][sid] = record
    return record


# ---------------------------------------------------------------------------
# Worklist tasks
# ---------------------------------------------------------------------------
def _task_to_response(store: dict[str, Any], t: dict) -> dict:
    return {
        "id": t["id"],
        "client_id": t["client_id"],
        "client_name": _client_name(store, t["client_id"]),
        "project_id": t["project_id"],
        "project_name": _project_name(store, t["project_id"]),
        "step_id": t["step_id"],
        "step_name": _step_name(store, t["step_id"]),
        "task_type": t["task_type"],
        "status": t["status"],
        "assigned_to_user_id": t.get("assigned_to_user_id"),
        "assigned_at": t["assigned_at"],
        "completed_at": t.get("completed_at"),
        "created_at": t["created_at"],
        "updated_at": t["updated_at"],
    }


def list_worklist_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_ids: Optional[list[str]] = None,
    project_ids: Optional[list[str]] = None,
    task_types: Optional[list[str]] = None,
    statuses: Optional[list[str]] = None,
    view: str = "list",
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    raw = [t for t in store["worklist_tasks"].values() if _task_visible(store, t)]

    # Build enriched dicts for filter/sort
    enriched = []
    for t in raw:
        enriched.append(
            {
                **t,
                "_client_name": _client_name(store, t["client_id"]),
                "_project_name": _project_name(store, t["project_id"]),
                "_step_name": _step_name(store, t["step_id"]),
            }
        )

    if search:
        tokens = [tok for tok in search.lower().split() if tok]
        def matches(t):
            haystack = " ".join(
                [
                    t["_client_name"],
                    t["_project_name"],
                    t["_step_name"],
                    t["task_type"],
                ]
            ).lower()
            return all(tok in haystack for tok in tokens)
        enriched = [t for t in enriched if matches(t)]

    if client_ids:
        enriched = [t for t in enriched if t["client_id"] in client_ids]
    if project_ids:
        enriched = [t for t in enriched if t["project_id"] in project_ids]
    if task_types:
        enriched = [t for t in enriched if t["task_type"] in task_types]
    if statuses:
        enriched = [t for t in enriched if t["status"] in statuses]

    sort_key_map = {
        "assigned_at": lambda t: t["assigned_at"],
        "client_name": lambda t: t["_client_name"].lower(),
        "project_name": lambda t: t["_project_name"].lower(),
        "step_name": lambda t: t["_step_name"].lower(),
        "task_type": lambda t: t["task_type"],
    }
    key_fn = sort_key_map.get(sort_by, sort_key_map["assigned_at"])
    enriched.sort(key=key_fn, reverse=(order == "desc"))

    total = len(enriched)
    start = (page - 1) * page_size
    page_items = enriched[start : start + page_size]

    response = {
        "items": [_task_to_response(store, t) for t in page_items],
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if page_size else 0,
        },
        "groups": None,
    }

    if view == "grouped":
        # Aggregate the FULL filtered set (not paginated) by client→project
        by_client: dict[str, dict] = {}
        for t in enriched:
            cid = t["client_id"]
            client_bucket = by_client.setdefault(
                cid,
                {
                    "client_id": cid,
                    "client_name": t["_client_name"],
                    "projects": {},
                },
            )
            pid = t["project_id"]
            project_bucket = client_bucket["projects"].setdefault(
                pid,
                {
                    "project_id": pid,
                    "project_name": t["_project_name"],
                    "step_ids": set(),
                    "task_ids": [],
                },
            )
            project_bucket["step_ids"].add(t["step_id"])
            project_bucket["task_ids"].append(t["id"])

        groups = []
        for client_bucket in by_client.values():
            projects = []
            total_tasks = 0
            for pb in client_bucket["projects"].values():
                projects.append(
                    {
                        "project_id": pb["project_id"],
                        "project_name": pb["project_name"],
                        "step_count": len(pb["step_ids"]),
                        "task_count": len(pb["task_ids"]),
                        "task_ids": pb["task_ids"],
                    }
                )
                total_tasks += len(pb["task_ids"])
            projects.sort(key=lambda p: p["project_name"].lower())
            groups.append(
                {
                    "client_id": client_bucket["client_id"],
                    "client_name": client_bucket["client_name"],
                    "project_count": len(projects),
                    "task_count": total_tasks,
                    "projects": projects,
                }
            )
        groups.sort(key=lambda g: g["client_name"].lower())
        response["groups"] = groups

    return response


def get_worklist_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    t = store["worklist_tasks"].get(task_id)
    if not t or not _task_visible(store, t):
        return None
    return _task_to_response(store, t)


def update_worklist_task_status(
    store: dict[str, Any], task_id: str, status: str
) -> Optional[dict]:
    t = store["worklist_tasks"].get(task_id)
    if not t or not _task_visible(store, t):
        return None
    t["status"] = status
    if status == "Completed":
        if not t.get("completed_at"):
            t["completed_at"] = _now()
    else:
        t["completed_at"] = None
    t["updated_at"] = _now()
    return _task_to_response(store, t)


def _create_task(
    store: dict[str, Any],
    client_id: str,
    project_id: str,
    step_id: str,
    task_type: str,
    status: str = "Pending",
    assigned_at: Optional[datetime] = None,
    assigned_to_user_id: str = CURRENT_USER_ID,
) -> dict:
    tid = _new_id()
    now = _now()
    record = {
        "id": tid,
        "client_id": client_id,
        "project_id": project_id,
        "step_id": step_id,
        "task_type": task_type,
        "status": status,
        "assigned_to_user_id": assigned_to_user_id,
        "assigned_at": assigned_at or now,
        "completed_at": now if status == "Completed" else None,
        "created_at": now,
        "updated_at": now,
    }
    store["worklist_tasks"][tid] = record
    return record


# ---------------------------------------------------------------------------
# Dashboard
# ---------------------------------------------------------------------------
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    visible_tasks = [
        t for t in store["worklist_tasks"].values() if _task_visible(store, t)
    ]
    pending = sum(1 for t in visible_tasks if t["status"] == "Pending")
    completed = sum(1 for t in visible_tasks if t["status"] == "Completed")

    active_project_ids = {
        p["id"] for p in store["projects"].values() if not p.get("is_deleted", False)
    }
    active_client_ids = {
        store["projects"][pid]["client_id"]
        for pid in active_project_ids
        if pid in store["projects"]
    }

    by_type: dict[str, int] = {"Review": 0, "Approval": 0, "Input Required": 0}
    for t in visible_tasks:
        by_type[t["task_type"]] = by_type.get(t["task_type"], 0) + 1

    return {
        "pending_tasks": pending,
        "completed_tasks": completed,
        "active_projects": len(active_project_ids),
        "active_clients": len(active_client_ids),
        "tasks_by_type": by_type,
    }


# ---------------------------------------------------------------------------
# Marketplace
# ---------------------------------------------------------------------------
def list_marketplace_items(
    store: dict[str, Any],
    search: Optional[str] = None,
    categories: Optional[list[str]] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["marketplace_items"].values())
    if search:
        s = search.lower()
        items = [
            i
            for i in items
            if s in i["name"].lower()
            or s in (i.get("description") or "").lower()
        ]
    if categories:
        items = [i for i in items if i["category"] in categories]
    items.sort(key=lambda i: i["created_at"], reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    return {
        "items": items[start : start + page_size],
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if page_size else 0,
        },
    }


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


def _create_marketplace_item(
    store: dict[str, Any],
    name: str,
    category: str,
    description: Optional[str] = None,
    icon: Optional[str] = None,
) -> dict:
    iid = _new_id()
    record = {
        "id": iid,
        "name": name,
        "description": description,
        "category": category,
        "icon": icon,
        "created_at": _now(),
    }
    store["marketplace_items"][iid] = record
    return record


# ---------------------------------------------------------------------------
# Favorites
# ---------------------------------------------------------------------------
def list_favorites(
    store: dict[str, Any],
    search: Optional[str] = None,
    entity_types: Optional[list[str]] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["favorites"].values())
    if search:
        s = search.lower()
        items = [i for i in items if s in i["label"].lower()]
    if entity_types:
        items = [i for i in items if i["entity_type"] in entity_types]
    items.sort(key=lambda i: i["created_at"], reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    return {
        "items": items[start : start + page_size],
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if page_size else 0,
        },
    }


def create_favorite(
    store: dict[str, Any], data: FavoriteCreateRequest
) -> Tuple[Optional[dict], Optional[Tuple[int, str]]]:
    # Uniqueness on (entity_type, entity_id)
    for f in store["favorites"].values():
        if f["entity_type"] == data.entity_type and f["entity_id"] == data.entity_id:
            return None, (422, "Favorite already exists for this entity")
    # Soft validation that target exists
    target_collection = {
        "project": "projects",
        "task": "worklist_tasks",
        "marketplace_item": "marketplace_items",
        "chat": "chats",
    }.get(data.entity_type)
    if target_collection and data.entity_id not in store.get(target_collection, {}):
        return None, (422, f"Target {data.entity_type} not found")

    fid = _new_id()
    record = {
        "id": fid,
        "entity_type": data.entity_type,
        "entity_id": data.entity_id,
        "label": data.label,
        "created_at": _now(),
    }
    store["favorites"][fid] = record
    return record, None


def delete_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


# ---------------------------------------------------------------------------
# Chats
# ---------------------------------------------------------------------------
def list_chats(
    store: dict[str, Any],
    search: Optional[str] = None,
    archived: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [c for c in store["chats"].values() if c["archived"] == archived]
    if search:
        s = search.lower()
        items = [c for c in items if s in c["title"].lower()]

    def sort_key(c):
        # last_message_at DESC nulls last, then created_at DESC
        lm = c.get("last_message_at")
        return (
            0 if lm is not None else 1,
            -(lm.timestamp()) if lm else 0,
            -(c["created_at"].timestamp()),
        )

    items.sort(key=sort_key)
    total = len(items)
    start = (page - 1) * page_size
    return {
        "items": items[start : start + page_size],
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if page_size else 0,
        },
    }


def create_chat(store: dict[str, Any], data: ChatCreateRequest) -> dict:
    cid = _new_id()
    now = _now()
    record = {
        "id": cid,
        "title": data.title,
        "archived": False,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][cid] = record
    return record


def update_chat(
    store: dict[str, Any], chat_id: str, data: ChatUpdateRequest
) -> Optional[dict]:
    c = store["chats"].get(chat_id)
    if not c:
        return None
    payload = data.model_dump(exclude_unset=True)
    for k, v in payload.items():
        c[k] = v
    c["updated_at"] = _now()
    return c


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
    del store["chats"][chat_id]
    return True


# ---------------------------------------------------------------------------
# Notifications
# ---------------------------------------------------------------------------
def list_notifications(
    store: dict[str, Any],
    unread_only: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["notifications"].values())
    if unread_only:
        items = [n for n in items if not n["read"]]
    items.sort(key=lambda n: n["created_at"], reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    unread_count = sum(1 for n in store["notifications"].values() if not n["read"])
    return {
        "items": items[start : start + page_size],
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if page_size else 0,
        },
        "unread_count": unread_count,
    }


def mark_notification_read(
    store: dict[str, Any], notification_id: str, read: bool
) -> Optional[dict]:
    n = store["notifications"].get(notification_id)
    if not n:
        return None
    n["read"] = read
    return n


def _create_notification(store: dict[str, Any], title: str, message: str, read: bool = False) -> dict:
    nid = _new_id()
    record = {
        "id": nid,
        "title": title,
        "message": message,
        "read": read,
        "created_at": _now(),
    }
    store["notifications"][nid] = record
    return record


# ---------------------------------------------------------------------------
# Seed data
# ---------------------------------------------------------------------------
def seed_data() -> None:
    store = get_store()
    # Ensure required keys exist (in case lifespan ordering changes)
    for k in [
        "clients",
        "projects",
        "steps",
        "worklist_tasks",
        "marketplace_items",
        "favorites",
        "chats",
        "notifications",
    ]:
        store.setdefault(k, {})

    if store["clients"]:
        return  # Already seeded

    now = _now()

    # --- Clients ---
    acme = _create_client(store, "Acme Corporation")
    globex = _create_client(store, "Globex Industries")
    initech = _create_client(store, "Initech Solutions")
    umbrella = _create_client(store, "Umbrella Holdings")

    # --- Projects ---
    proj_acme_dt = {
        "id": _new_id(),
        "name": "Digital Transformation",
        "client_id": acme["id"],
        "description": "Modernize legacy systems and enable cloud-native operations.",
        "is_deleted": False,
        "created_at": now - timedelta(days=40),
        "updated_at": now - timedelta(days=2),
    }
    store["projects"][proj_acme_dt["id"]] = proj_acme_dt

    proj_acme_data = {
        "id": _new_id(),
        "name": "Customer Data Platform",
        "client_id": acme["id"],
        "description": "Unify customer data across channels.",
        "is_deleted": False,
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=1),
    }
    store["projects"][proj_acme_data["id"]] = proj_acme_data

    proj_globex = {
        "id": _new_id(),
        "name": "Supply Chain Optimization",
        "client_id": globex["id"],
        "description": "AI-driven inventory forecasting.",
        "is_deleted": False,
        "created_at": now - timedelta(days=18),
        "updated_at": now - timedelta(days=3),
    }
    store["projects"][proj_globex["id"]] = proj_globex

    proj_initech = {
        "id": _new_id(),
        "name": "HR Modernization",
        "client_id": initech["id"],
        "description": "Onboarding workflow automation.",
        "is_deleted": False,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=1),
    }
    store["projects"][proj_initech["id"]] = proj_initech

    proj_umbrella = {
        "id": _new_id(),
        "name": "R&D Knowledge Base",
        "client_id": umbrella["id"],
        "description": "Internal AI assistant for research.",
        "is_deleted": False,
        "created_at": now - timedelta(days=6),
        "updated_at": now - timedelta(hours=5),
    }
    store["projects"][proj_umbrella["id"]] = proj_umbrella

    # --- Steps ---
    steps = {}
    for project, names in [
        (proj_acme_dt, ["Discovery", "Assessment", "Roadmap", "Implementation"]),
        (proj_acme_data, ["Data Audit", "Schema Design", "Pipeline Build"]),
        (proj_globex, ["Requirements", "Model Training", "Pilot Rollout"]),
        (proj_initech, ["Process Mapping", "Vendor Selection", "Integration"]),
        (proj_umbrella, ["Content Ingestion", "Embedding Pipeline", "Beta Launch"]),
    ]:
        steps[project["id"]] = []
        for n in names:
            s = _create_step(store, n, project["id"])
            steps[project["id"]].append(s)

    # --- Worklist tasks ---
    task_specs = [
        (proj_acme_dt, 0, "Review", "Pending", 2),
        (proj_acme_dt, 1, "Approval", "Pending", 1),
        (proj_acme_dt, 2, "Input Required", "Completed", 5),
        (proj_acme_data, 0, "Review", "Pending", 3),
        (proj_acme_data, 1, "Input Required", "Pending", 1),
        (proj_globex, 0, "Approval", "Pending", 4),
        (proj_globex, 1, "Review", "Completed", 7),
        (proj_globex, 2, "Input Required", "Pending", 2),
        (proj_initech, 0, "Review", "Pending", 1),
        (proj_initech, 2, "Approval", "Pending", 6),
        (proj_umbrella, 0, "Input Required", "Pending", 0),
        (proj_umbrella, 2, "Review", "Completed", 3),
    ]
    for proj, step_idx, ttype, status, days_ago in task_specs:
        step = steps[proj["id"]][step_idx]
        _create_task(
            store,
            client_id=proj["client_id"],
            project_id=proj["id"],
            step_id=step["id"],
            task_type=ttype,
            status=status,
            assigned_at=now - timedelta(days=days_ago, hours=3),
        )

    # --- Marketplace items ---
    _create_marketplace_item(
        store,
        "Strategy Copilot",
        "Agent",
        "AI agent that drafts strategy briefs from research notes.",
        "🧠",
    )
    _create_marketplace_item(
        store,
        "Market Sizing Starter",
        "Starter",
        "Pre-built workflow for TAM/SAM/SOM analysis.",
        "📈",
    )
    _create_marketplace_item(
        store,
        "Customer Interview Template",
        "Template",
        "Structured template for synthesizing interview transcripts.",
        "📝",
    )
    _create_marketplace_item(
        store,
        "Competitive Scanner",
        "Tool",
        "Continuous monitoring of competitor websites and filings.",
        "🔍",
    )
    _create_marketplace_item(
        store,
        "Workshop Facilitator",
        "Agent",
        "AI co-pilot that runs collaborative workshops end-to-end.",
        "🎯",
    )

    # --- Chats ---
    chat1 = create_chat(store, ChatCreateRequest(title="Brainstorm: Q3 priorities"))
    chat1["last_message_at"] = now - timedelta(hours=2)
    chat2 = create_chat(store, ChatCreateRequest(title="Acme — discovery summary"))
    chat2["last_message_at"] = now - timedelta(days=1)
    chat3 = create_chat(store, ChatCreateRequest(title="Supply chain model questions"))
    chat3["last_message_at"] = now - timedelta(days=3)
    chat4 = create_chat(store, ChatCreateRequest(title="Old onboarding draft"))
    chat4["archived"] = True
    chat4["last_message_at"] = now - timedelta(days=20)

    # --- Notifications ---
    _create_notification(
        store,
        "New task assigned",
        "You have a new Review task on the Digital Transformation project.",
        read=False,
    )
    _create_notification(
        store,
        "Approval needed",
        "Globex Supply Chain pilot rollout is awaiting your approval.",
        read=False,
    )
    _create_notification(
        store,
        "Project updated",
        "The Customer Data Platform roadmap has been updated.",
        read=True,
    )
    _create_notification(
        store,
        "Marketplace update",
        "A new agent — Workshop Facilitator — is available.",
        read=False,
    )