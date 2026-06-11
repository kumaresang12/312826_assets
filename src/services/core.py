import uuid
from datetime import datetime, timedelta, date
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    ChatCreate,
    FavoriteCreate,
    ProjectCreate,
    ProjectUpdate,
)


# ─────────────────────────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────────────────────────
def _now() -> datetime:
    return datetime.utcnow()


def _paginate(items: list, page: int, page_size: int) -> dict:
    total = len(items)
    start = (page - 1) * page_size
    end = start + page_size
    paginated = items[start:end]
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if page_size else 0,
        },
    }


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    client = store["clients"].get(project.get("client_id"))
    return {**project, "client_name": client["name"] if client else ""}


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    client = store["clients"].get(task.get("client_id"))
    project = store["projects"].get(task.get("project_id"))
    step = store["steps"].get(task.get("step_id"))
    journey = (
        store["journeys"].get(task.get("journey_id"))
        if task.get("journey_id")
        else None
    )
    return {
        **task,
        "client_name": client["name"] if client else "",
        "project_name": project["name"] if project else "",
        "step_name": step["name"] if step else "",
        "journey_name": journey["name"] if journey else None,
    }


def _task_is_valid(store: dict[str, Any], task: dict) -> bool:
    """Apply the worklist exclusion rules."""
    if not task.get("is_assignment_active", True):
        return False
    project = store["projects"].get(task.get("project_id"))
    if not project or project.get("is_deleted"):
        return False
    step = store["steps"].get(task.get("step_id"))
    if not step or step.get("is_deleted"):
        return False
    if task.get("journey_id"):
        journey = store["journeys"].get(task["journey_id"])
        if not journey or journey.get("is_deleted"):
            return False
    return True


# ─────────────────────────────────────────────────────────────
# Clients
# ─────────────────────────────────────────────────────────────
def _create_client_internal(store: dict[str, Any], name: str) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": name,
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record_id] = record
    return record


def list_clients(store: dict[str, Any], search: Optional[str] = None) -> list[dict]:
    items = list(store["clients"].values())
    if search:
        s = search.lower()
        items = [c for c in items if s in c.get("name", "").lower()]
    items.sort(key=lambda c: c.get("name", "").lower())
    return items


# ─────────────────────────────────────────────────────────────
# Projects
# ─────────────────────────────────────────────────────────────
def _create_project_internal(
    store: dict[str, Any],
    name: str,
    client_id: str,
    description: Optional[str] = None,
) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": name,
        "client_id": client_id,
        "description": description,
        "is_deleted": False,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return record


def list_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[str] = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = [p for p in store["projects"].values() if not p.get("is_deleted")]

    if search:
        s = search.lower()
        items = [p for p in items if s in p.get("name", "").lower()]

    if client_id:
        items = [p for p in items if p.get("client_id") == client_id]

    items.sort(key=lambda p: p.get("created_at") or datetime.min, reverse=True)

    enriched = [_enrich_project(store, p) for p in items]
    return _paginate(enriched, page, page_size)


def create_project(store: dict[str, Any], data: ProjectCreate) -> Optional[dict]:
    if data.client_id not in store["clients"]:
        return None
    record = _create_project_internal(
        store, name=data.name, client_id=data.client_id, description=data.description
    )
    return _enrich_project(store, record)


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record or record.get("is_deleted"):
        return None
    return _enrich_project(store, record)


def update_project(
    store: dict[str, Any], project_id: str, data: ProjectUpdate
) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record or record.get("is_deleted"):
        return None
    payload = data.model_dump(exclude_unset=True)
    for k, v in payload.items():
        record[k] = v
    record["updated_at"] = _now()
    return _enrich_project(store, record)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    record = store["projects"].get(project_id)
    if not record or record.get("is_deleted"):
        return False
    record["is_deleted"] = True
    record["updated_at"] = _now()
    return True


# ─────────────────────────────────────────────────────────────
# Journeys / Steps / Worklist Tasks (internal seeders)
# ─────────────────────────────────────────────────────────────
def _create_journey_internal(
    store: dict[str, Any], name: str, project_id: str
) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": name,
        "project_id": project_id,
        "is_deleted": False,
        "created_at": now,
        "updated_at": now,
    }
    store["journeys"][record_id] = record
    return record


def _create_step_internal(
    store: dict[str, Any],
    name: str,
    project_id: str,
    journey_id: Optional[str] = None,
) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": name,
        "project_id": project_id,
        "journey_id": journey_id,
        "is_deleted": False,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][record_id] = record
    return record


def _create_worklist_task_internal(
    store: dict[str, Any],
    user_id: str,
    client_id: str,
    project_id: str,
    step_id: str,
    task_type: str,
    journey_id: Optional[str] = None,
    status: str = "Pending",
    assigned_at: Optional[datetime] = None,
) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    assigned = assigned_at or now
    record = {
        "id": record_id,
        "user_id": user_id,
        "client_id": client_id,
        "project_id": project_id,
        "journey_id": journey_id,
        "step_id": step_id,
        "task_type": task_type,
        "status": status,
        "assigned_at": assigned,
        "completed_at": now if status == "Completed" else None,
        "is_assignment_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store["worklist_tasks"][record_id] = record
    return record


# ─────────────────────────────────────────────────────────────
# Worklist queries
# ─────────────────────────────────────────────────────────────
_VALID_SORT_FIELDS = {"client_name", "project_name", "step_name", "task_type", "assigned_at"}


def _filter_worklist(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_ids: Optional[list[str]] = None,
    project_ids: Optional[list[str]] = None,
    task_types: Optional[list[str]] = None,
    status: Optional[str] = None,
) -> list[dict]:
    """Apply validity rules + filters and return ENRICHED tasks."""
    valid = [t for t in store["worklist_tasks"].values() if _task_is_valid(store, t)]
    enriched = [_enrich_task(store, t) for t in valid]

    if client_ids:
        enriched = [t for t in enriched if t.get("client_id") in client_ids]
    if project_ids:
        enriched = [t for t in enriched if t.get("project_id") in project_ids]
    if task_types:
        enriched = [t for t in enriched if t.get("task_type") in task_types]
    if status:
        enriched = [t for t in enriched if t.get("status") == status]

    if search:
        tokens = [tok for tok in search.lower().split() if tok]
        if tokens:
            def matches(t: dict) -> bool:
                haystack = " ".join(
                    [
                        str(t.get("client_name", "")),
                        str(t.get("project_name", "")),
                        str(t.get("step_name", "")),
                        str(t.get("task_type", "")),
                    ]
                ).lower()
                return all(tok in haystack for tok in tokens)

            enriched = [t for t in enriched if matches(t)]

    return enriched


def list_worklist_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_ids: Optional[list[str]] = None,
    project_ids: Optional[list[str]] = None,
    task_types: Optional[list[str]] = None,
    status: Optional[str] = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = _filter_worklist(
        store,
        search=search,
        client_ids=client_ids,
        project_ids=project_ids,
        task_types=task_types,
        status=status,
    )

    if sort_by not in _VALID_SORT_FIELDS:
        sort_by = "assigned_at"
        order = "desc"
    reverse = order == "desc"

    def sort_key(t: dict):
        val = t.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, datetime):
            return val
        return str(val).lower()

    items.sort(key=sort_key, reverse=reverse)

    return _paginate(items, page, page_size)


def get_worklist_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["worklist_tasks"].get(task_id)
    if not task or not _task_is_valid(store, task):
        return None
    return _enrich_task(store, task)


def update_worklist_task_status(
    store: dict[str, Any], task_id: str, status: str
) -> Optional[dict]:
    task = store["worklist_tasks"].get(task_id)
    if not task or not _task_is_valid(store, task):
        return None
    task["status"] = status
    if status == "Completed":
        if not task.get("completed_at"):
            task["completed_at"] = _now()
    else:
        task["completed_at"] = None
    task["updated_at"] = _now()
    return _enrich_task(store, task)


def list_worklist_grouped_by_client(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_ids: Optional[list[str]] = None,
    project_ids: Optional[list[str]] = None,
    task_types: Optional[list[str]] = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    tasks = _filter_worklist(
        store,
        search=search,
        client_ids=client_ids,
        project_ids=project_ids,
        task_types=task_types,
    )

    # Group by client → project
    clients_map: dict[str, dict] = {}
    for t in tasks:
        cid = t["client_id"]
        cname = t["client_name"]
        client_entry = clients_map.setdefault(
            cid,
            {
                "client_id": cid,
                "client_name": cname,
                "_projects": {},
            },
        )
        pid = t["project_id"]
        pname = t["project_name"]
        proj_entry = client_entry["_projects"].setdefault(
            pid,
            {
                "project_id": pid,
                "project_name": pname,
                "_step_ids": set(),
                "tasks": [],
            },
        )
        proj_entry["_step_ids"].add(t["step_id"])
        proj_entry["tasks"].append(t)

    grouped_clients = []
    total_tasks = 0
    for cid, c in clients_map.items():
        projects_list = []
        client_task_count = 0
        for pid, p in c["_projects"].items():
            tcount = len(p["tasks"])
            client_task_count += tcount
            projects_list.append(
                {
                    "project_id": p["project_id"],
                    "project_name": p["project_name"],
                    "step_count": len(p["_step_ids"]),
                    "task_count": tcount,
                    "tasks": p["tasks"],
                }
            )
        projects_list.sort(key=lambda x: x["project_name"].lower())
        grouped_clients.append(
            {
                "client_id": c["client_id"],
                "client_name": c["client_name"],
                "project_count": len(projects_list),
                "task_count": client_task_count,
                "projects": projects_list,
            }
        )
        total_tasks += client_task_count

    grouped_clients.sort(key=lambda x: x["client_name"].lower())

    total_clients = len(grouped_clients)
    total_pages = (total_clients + page_size - 1) // page_size if page_size else 0
    start = (page - 1) * page_size
    end = start + page_size
    page_clients = grouped_clients[start:end]

    return {
        "clients": page_clients,
        "total_tasks": total_tasks,
        "total_clients": total_clients,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total_clients,
            "total_pages": total_pages,
        },
    }


# ─────────────────────────────────────────────────────────────
# Dashboard
# ─────────────────────────────────────────────────────────────
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    valid_tasks = [
        t for t in store["worklist_tasks"].values() if _task_is_valid(store, t)
    ]
    open_tasks = sum(1 for t in valid_tasks if t.get("status") == "Pending")
    today = date.today()
    completed_today = sum(
        1
        for t in valid_tasks
        if t.get("status") == "Completed"
        and t.get("completed_at")
        and t["completed_at"].date() == today
    )
    pending_approvals = sum(
        1
        for t in valid_tasks
        if t.get("status") == "Pending" and t.get("task_type") == "Approval"
    )
    active_projects = sum(
        1 for p in store["projects"].values() if not p.get("is_deleted")
    )
    review_count = sum(
        1
        for t in valid_tasks
        if t.get("status") == "Pending" and t.get("task_type") == "Review"
    )
    input_required_count = sum(
        1
        for t in valid_tasks
        if t.get("status") == "Pending" and t.get("task_type") == "Input Required"
    )
    return {
        "open_tasks": open_tasks,
        "completed_today": completed_today,
        "pending_approvals": pending_approvals,
        "active_projects": active_projects,
        "tasks_by_type": {
            "review": review_count,
            "approval": pending_approvals,
            "input_required": input_required_count,
        },
    }


# ─────────────────────────────────────────────────────────────
# Marketplace
# ─────────────────────────────────────────────────────────────
def _create_marketplace_internal(
    store: dict[str, Any],
    name: str,
    category: str,
    description: str,
    icon: Optional[str] = None,
    popularity: int = 0,
) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": name,
        "category": category,
        "description": description,
        "icon": icon,
        "popularity": popularity,
        "created_at": now,
        "updated_at": now,
    }
    store["marketplace_items"][record_id] = record
    return record


def list_marketplace_items(
    store: dict[str, Any],
    search: Optional[str] = None,
    categories: Optional[list[str]] = None,
    page: int = 1,
    page_size: int = 12,
) -> dict:
    items = list(store["marketplace_items"].values())
    if search:
        s = search.lower()
        items = [
            i
            for i in items
            if s in i.get("name", "").lower()
            or s in i.get("description", "").lower()
        ]
    if categories:
        items = [i for i in items if i.get("category") in categories]
    items.sort(key=lambda i: i.get("popularity", 0), reverse=True)
    return _paginate(items, page, page_size)


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


# ─────────────────────────────────────────────────────────────
# Favorites
# ─────────────────────────────────────────────────────────────
def list_favorites(
    store: dict[str, Any],
    search: Optional[str] = None,
    entity_type: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["favorites"].values())
    if search:
        s = search.lower()
        items = [f for f in items if s in f.get("label", "").lower()]
    if entity_type:
        items = [f for f in items if f.get("entity_type") == entity_type]
    items.sort(key=lambda f: f.get("created_at") or datetime.min, reverse=True)
    return _paginate(items, page, page_size)


def create_favorite(store: dict[str, Any], data: FavoriteCreate) -> dict:
    # Uniqueness on (entity_type, entity_id) — return existing if duplicate
    for existing in store["favorites"].values():
        if (
            existing.get("entity_type") == data.entity_type
            and existing.get("entity_id") == data.entity_id
        ):
            return existing
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "entity_type": data.entity_type,
        "entity_id": data.entity_id,
        "label": data.label,
        "created_at": _now(),
    }
    store["favorites"][record_id] = record
    return record


def delete_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


# ─────────────────────────────────────────────────────────────
# Notifications
# ─────────────────────────────────────────────────────────────
def _create_notification_internal(
    store: dict[str, Any],
    title: str,
    message: str,
    type_: str = "info",
    is_read: bool = False,
    link: Optional[str] = None,
    created_at: Optional[datetime] = None,
) -> dict:
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "title": title,
        "message": message,
        "type": type_,
        "is_read": is_read,
        "link": link,
        "created_at": created_at or _now(),
    }
    store["notifications"][record_id] = record
    return record


def list_notifications(
    store: dict[str, Any],
    unread_only: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["notifications"].values())
    if unread_only:
        items = [n for n in items if not n.get("is_read")]
    items.sort(key=lambda n: n.get("created_at") or datetime.min, reverse=True)

    unread_count = sum(
        1 for n in store["notifications"].values() if not n.get("is_read")
    )
    paged = _paginate(items, page, page_size)
    paged["unread_count"] = unread_count
    return paged


def mark_notification_read(
    store: dict[str, Any], notification_id: str, is_read: bool
) -> Optional[dict]:
    record = store["notifications"].get(notification_id)
    if not record:
        return None
    record["is_read"] = is_read
    return record


# ─────────────────────────────────────────────────────────────
# Chats
# ─────────────────────────────────────────────────────────────
def _create_chat_internal(
    store: dict[str, Any], title: str, preview: Optional[str] = None
) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "title": title,
        "preview": preview,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    return record


def list_chats(
    store: dict[str, Any],
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["chats"].values())
    if search:
        s = search.lower()
        items = [
            c
            for c in items
            if s in c.get("title", "").lower()
            or s in (c.get("preview") or "").lower()
        ]
    items.sort(key=lambda c: c.get("updated_at") or datetime.min, reverse=True)
    return _paginate(items, page, page_size)


def create_chat(store: dict[str, Any], data: ChatCreate) -> dict:
    preview = data.initial_message[:500] if data.initial_message else None
    return _create_chat_internal(store, title=data.title, preview=preview)


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
    del store["chats"][chat_id]
    return True


# ─────────────────────────────────────────────────────────────
# Seed Data
# ─────────────────────────────────────────────────────────────
def seed_data() -> None:
    """Populate the store with realistic sample data only if empty."""
    store = get_store()
    if store.get("clients"):
        return  # Already seeded

    now = _now()

    # Clients
    acme = _create_client_internal(store, "Acme Corporation")
    globex = _create_client_internal(store, "Globex Industries")
    initech = _create_client_internal(store, "Initech Solutions")
    umbrella = _create_client_internal(store, "Umbrella Innovations")

    # Projects
    p_acme1 = _create_project_internal(
        store,
        "Customer Experience Reinvention",
        acme["id"],
        "End-to-end CX overhaul leveraging AI-driven personalization.",
    )
    p_acme2 = _create_project_internal(
        store,
        "Supply Chain Optimization",
        acme["id"],
        "Predictive analytics for demand forecasting.",
    )
    p_globex = _create_project_internal(
        store,
        "Employee Onboarding Automation",
        globex["id"],
        "Automated journeys for new hire onboarding.",
    )
    p_initech = _create_project_internal(
        store,
        "Finance Modernization",
        initech["id"],
        "Cloud migration and AI-assisted reporting.",
    )
    p_umbrella = _create_project_internal(
        store,
        "Product Launch Acceleration",
        umbrella["id"],
        "Go-to-market reinvention with generative content.",
    )

    # Journeys
    j1 = _create_journey_internal(store, "Discovery Journey", p_acme1["id"])
    j2 = _create_journey_internal(store, "Design Sprint", p_acme1["id"])
    j3 = _create_journey_internal(store, "Logistics Mapping", p_acme2["id"])
    j4 = _create_journey_internal(store, "Onboarding Flow", p_globex["id"])
    j5 = _create_journey_internal(store, "Reporting Pipeline", p_initech["id"])
    j6 = _create_journey_internal(store, "Launch Readiness", p_umbrella["id"])

    # Steps
    s1 = _create_step_internal(store, "Stakeholder Interviews", p_acme1["id"], j1["id"])
    s2 = _create_step_internal(store, "Persona Definition", p_acme1["id"], j1["id"])
    s3 = _create_step_internal(store, "Wireframe Review", p_acme1["id"], j2["id"])
    s4 = _create_step_internal(store, "Demand Forecast Model", p_acme2["id"], j3["id"])
    s5 = _create_step_internal(store, "Inventory Rules Approval", p_acme2["id"], j3["id"])
    s6 = _create_step_internal(store, "Welcome Email Template", p_globex["id"], j4["id"])
    s7 = _create_step_internal(store, "HR System Integration", p_globex["id"], j4["id"])
    s8 = _create_step_internal(store, "Quarterly Report Draft", p_initech["id"], j5["id"])
    s9 = _create_step_internal(store, "Audit Trail Approval", p_initech["id"], j5["id"])
    s10 = _create_step_internal(store, "Press Kit Review", p_umbrella["id"], j6["id"])
    s11 = _create_step_internal(store, "Launch Plan Approval", p_umbrella["id"], j6["id"])

    user_id = str(uuid.uuid4())  # Simulated current user

    # Worklist Tasks
    _create_worklist_task_internal(
        store, user_id, acme["id"], p_acme1["id"], s1["id"], "Review",
        journey_id=j1["id"], assigned_at=now - timedelta(hours=2),
    )
    _create_worklist_task_internal(
        store, user_id, acme["id"], p_acme1["id"], s2["id"], "Input Required",
        journey_id=j1["id"], assigned_at=now - timedelta(hours=5),
    )
    _create_worklist_task_internal(
        store, user_id, acme["id"], p_acme1["id"], s3["id"], "Approval",
        journey_id=j2["id"], assigned_at=now - timedelta(days=1),
    )
    _create_worklist_task_internal(
        store, user_id, acme["id"], p_acme2["id"], s4["id"], "Review",
        journey_id=j3["id"], assigned_at=now - timedelta(days=2),
    )
    _create_worklist_task_internal(
        store, user_id, acme["id"], p_acme2["id"], s5["id"], "Approval",
        journey_id=j3["id"], assigned_at=now - timedelta(days=3),
    )
    _create_worklist_task_internal(
        store, user_id, globex["id"], p_globex["id"], s6["id"], "Review",
        journey_id=j4["id"], assigned_at=now - timedelta(hours=8),
    )
    _create_worklist_task_internal(
        store, user_id, globex["id"], p_globex["id"], s7["id"], "Input Required",
        journey_id=j4["id"], assigned_at=now - timedelta(days=1, hours=3),
    )
    _create_worklist_task_internal(
        store, user_id, initech["id"], p_initech["id"], s8["id"], "Review",
        journey_id=j5["id"], assigned_at=now - timedelta(days=4),
    )
    _create_worklist_task_internal(
        store, user_id, initech["id"], p_initech["id"], s9["id"], "Approval",
        journey_id=j5["id"], assigned_at=now - timedelta(days=5),
        status="Completed",
    )
    _create_worklist_task_internal(
        store, user_id, umbrella["id"], p_umbrella["id"], s10["id"], "Review",
        journey_id=j6["id"], assigned_at=now - timedelta(hours=1),
    )
    _create_worklist_task_internal(
        store, user_id, umbrella["id"], p_umbrella["id"], s11["id"], "Approval",
        journey_id=j6["id"], assigned_at=now - timedelta(hours=12),
    )
    # One completed today
    completed_today_task = _create_worklist_task_internal(
        store, user_id, acme["id"], p_acme1["id"], s1["id"], "Review",
        journey_id=j1["id"], assigned_at=now - timedelta(hours=6),
        status="Completed",
    )
    completed_today_task["completed_at"] = now - timedelta(hours=1)

    # Marketplace Items
    _create_marketplace_internal(
        store,
        "Customer Insights Starter",
        "Starter",
        "Jumpstart customer insight extraction with pre-built personas and survey templates.",
        icon="lightbulb",
        popularity=124,
    )
    _create_marketplace_internal(
        store,
        "Reinvention Roadmap Template",
        "Template",
        "Strategic roadmap template for end-to-end business reinvention initiatives.",
        icon="map",
        popularity=98,
    )
    _create_marketplace_internal(
        store,
        "Approval Routing Agent",
        "Agent",
        "Autonomous agent that routes documents through your approval hierarchy.",
        icon="bot",
        popularity=87,
    )
    _create_marketplace_internal(
        store,
        "Stakeholder Email Prompt Pack",
        "Prompt",
        "Curated prompts for drafting executive-quality stakeholder communications.",
        icon="mail",
        popularity=63,
    )
    _create_marketplace_internal(
        store,
        "Process Mining Starter",
        "Starter",
        "Discover and visualize end-to-end processes from your event logs.",
        icon="workflow",
        popularity=51,
    )

    # Favorites
    fav1_id = str(uuid.uuid4())
    store["favorites"][fav1_id] = {
        "id": fav1_id,
        "entity_type": "project",
        "entity_id": p_acme1["id"],
        "label": "Customer Experience Reinvention",
        "created_at": now - timedelta(days=2),
    }
    fav2_id = str(uuid.uuid4())
    store["favorites"][fav2_id] = {
        "id": fav2_id,
        "entity_type": "project",
        "entity_id": p_umbrella["id"],
        "label": "Product Launch Acceleration",
        "created_at": now - timedelta(days=1),
    }
    fav3_id = str(uuid.uuid4())
    store["favorites"][fav3_id] = {
        "id": fav3_id,
        "entity_type": "marketplace_item",
        "entity_id": list(store["marketplace_items"].keys())[0],
        "label": "Customer Insights Starter",
        "created_at": now - timedelta(hours=10),
    }

    # Notifications
    _create_notification_internal(
        store,
        "New task assigned",
        "You have been assigned a new Review task on Customer Experience Reinvention.",
        type_="info",
        link="/worklist",
        created_at=now - timedelta(hours=1),
    )
    _create_notification_internal(
        store,
        "Approval requested",
        "Launch Plan Approval is awaiting your decision.",
        type_="warning",
        link="/worklist",
        created_at=now - timedelta(hours=4),
    )
    _create_notification_internal(
        store,
        "Task completed",
        "Audit Trail Approval has been marked complete.",
        type_="success",
        is_read=True,
        link="/worklist",
        created_at=now - timedelta(days=1),
    )
    _create_notification_internal(
        store,
        "Project updated",
        "Supply Chain Optimization project description was updated.",
        type_="info",
        is_read=True,
        created_at=now - timedelta(days=2),
    )

    # Chats
    _create_chat_internal(
        store,
        "Brainstorm: CX personas",
        "Let's enumerate the top five customer personas...",
    )
    _create_chat_internal(
        store,
        "Approval workflow design",
        "How should we structure multi-step approvals across regions?",
    )
    _create_chat_internal(
        store,
        "Launch press kit review",
        "Drafting the executive summary for the upcoming product launch.",
    )
    _create_chat_internal(
        store,
        "Quarterly KPI review",
        "Pulling together the Q-end metrics for finance modernization.",
    )