import uuid
from datetime import datetime, timedelta
from typing import Any, Optional

from src.database import get_store


def _now() -> datetime:
    return datetime.utcnow()


def _new_id() -> str:
    return str(uuid.uuid4())


def _paginate(items: list, page: int, page_size: int) -> dict:
    total = len(items)
    start = (page - 1) * page_size
    end = start + page_size
    return {
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if page_size else 0,
    }, items[start:end]


# ============ CLIENTS ============
def list_clients(store: dict[str, Any]) -> list[dict]:
    items = list(store["clients"].values())
    items.sort(key=lambda c: c.get("name", "").lower())
    return items


def _create_client(store: dict[str, Any], name: str) -> dict:
    record = {"id": _new_id(), "name": name, "created_at": _now()}
    store["clients"][record["id"]] = record
    return record


# ============ PROJECTS ============
def create_project(store: dict[str, Any], data) -> Optional[dict]:
    client = store["clients"].get(data.client_id)
    if not client:
        return None
    now = _now()
    record = {
        "id": _new_id(),
        "name": data.name,
        "client_id": data.client_id,
        "client_name": client["name"],
        "description": data.description,
        "status": data.status,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record["id"]] = record
    return record


def list_projects(
    store: dict[str, Any],
    client_id: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["projects"].values())
    if client_id:
        items = [p for p in items if p["client_id"] == client_id]
    if search:
        s = search.lower()
        items = [p for p in items if s in p["name"].lower()]
    items.sort(key=lambda p: p.get("created_at") or datetime.min, reverse=True)
    pagination, paginated = _paginate(items, page, page_size)
    return {"items": paginated, "pagination": pagination}


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    return store["projects"].get(project_id)


def update_project(store: dict[str, Any], project_id: str, data):
    record = store["projects"].get(project_id)
    if not record:
        return None, "not_found"
    client = store["clients"].get(data.client_id)
    if not client:
        return None, "client_not_found"
    record["name"] = data.name
    record["client_id"] = data.client_id
    record["client_name"] = client["name"]
    record["description"] = data.description
    record["status"] = data.status
    record["updated_at"] = _now()
    # Sync denormalized names on related worklist tasks
    for t in store["worklist_tasks"].values():
        if t["project_id"] == project_id:
            t["project_name"] = record["name"]
            t["client_id"] = record["client_id"]
            t["client_name"] = record["client_name"]
    return record, None


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    del store["projects"][project_id]
    # Mark worklist tasks as excluded (project missing)
    for t in store["worklist_tasks"].values():
        if t["project_id"] == project_id:
            t["is_project_deleted"] = True
    return True


# ============ WORKLIST TASKS ============
def _is_task_valid(store: dict[str, Any], task: dict) -> bool:
    if task.get("is_step_deleted") or task.get("is_journey_deleted") or task.get("is_project_deleted"):
        return False
    if task["project_id"] not in store["projects"]:
        return False
    return True


def _create_worklist_task(store: dict[str, Any], **kwargs) -> dict:
    now = _now()
    record = {
        "id": _new_id(),
        "client_id": kwargs["client_id"],
        "client_name": kwargs["client_name"],
        "project_id": kwargs["project_id"],
        "project_name": kwargs["project_name"],
        "step_id": kwargs.get("step_id") or _new_id(),
        "step_name": kwargs["step_name"],
        "journey_id": kwargs.get("journey_id"),
        "task_type": kwargs["task_type"],
        "status": kwargs.get("status", "Pending"),
        "assigned_to_user_id": kwargs.get("assigned_to_user_id", "current-user"),
        "is_step_deleted": False,
        "is_journey_deleted": False,
        "is_project_deleted": False,
        "assigned_at": kwargs.get("assigned_at", now),
        "completed_at": kwargs.get("completed_at"),
        "created_at": now,
        "updated_at": now,
    }
    store["worklist_tasks"][record["id"]] = record
    return record


def list_worklist_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_ids: Optional[list[str]] = None,
    project_ids: Optional[list[str]] = None,
    task_types: Optional[list[str]] = None,
    status: Optional[str] = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    view: str = "flat",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = [t for t in store["worklist_tasks"].values() if _is_task_valid(store, t)]

    if search:
        s = search.lower()
        items = [
            t for t in items
            if s in t["client_name"].lower()
            or s in t["project_name"].lower()
            or s in t["step_name"].lower()
            or s in t["task_type"].lower()
        ]
    if client_ids:
        items = [t for t in items if t["client_id"] in client_ids]
    if project_ids:
        items = [t for t in items if t["project_id"] in project_ids]
    if task_types:
        items = [t for t in items if t["task_type"] in task_types]
    if status:
        items = [t for t in items if t["status"] == status]

    reverse = order == "desc"
    items.sort(key=lambda t: t.get(sort_by) or "", reverse=reverse)

    if view == "grouped":
        # Group by client → project (paginate on client groups)
        by_client: dict[str, dict] = {}
        for t in items:
            cg = by_client.setdefault(
                t["client_id"],
                {
                    "client_id": t["client_id"],
                    "client_name": t["client_name"],
                    "projects_map": {},
                },
            )
            pg = cg["projects_map"].setdefault(
                t["project_id"],
                {
                    "project_id": t["project_id"],
                    "project_name": t["project_name"],
                    "tasks": [],
                    "step_ids": set(),
                },
            )
            pg["tasks"].append(t)
            pg["step_ids"].add(t.get("step_id"))

        groups = []
        for cg in by_client.values():
            projects = []
            total_tasks = 0
            for pg in cg["projects_map"].values():
                projects.append(
                    {
                        "project_id": pg["project_id"],
                        "project_name": pg["project_name"],
                        "step_count": len(pg["step_ids"]),
                        "task_count": len(pg["tasks"]),
                        "tasks": pg["tasks"],
                    }
                )
                total_tasks += len(pg["tasks"])
            groups.append(
                {
                    "client_id": cg["client_id"],
                    "client_name": cg["client_name"],
                    "project_count": len(projects),
                    "task_count": total_tasks,
                    "projects": projects,
                }
            )

        groups.sort(key=lambda g: g["client_name"].lower())
        pagination, paginated_groups = _paginate(groups, page, page_size)
        return {
            "view": "grouped",
            "items": [],
            "groups": paginated_groups,
            "pagination": pagination,
        }

    pagination, paginated = _paginate(items, page, page_size)
    return {
        "view": "flat",
        "items": paginated,
        "groups": None,
        "pagination": pagination,
    }


def get_worklist_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store["worklist_tasks"].get(task_id)
    if not record or not _is_task_valid(store, record):
        return None
    return record


def update_worklist_task_status(store: dict[str, Any], task_id: str, status: str) -> Optional[dict]:
    record = store["worklist_tasks"].get(task_id)
    if not record or not _is_task_valid(store, record):
        return None
    record["status"] = status
    record["completed_at"] = _now() if status == "Completed" else None
    record["updated_at"] = _now()
    return record


def get_worklist_summary(store: dict[str, Any]) -> dict:
    valid = [t for t in store["worklist_tasks"].values() if _is_task_valid(store, t)]
    pending = [t for t in valid if t["status"] == "Pending"]
    completed = [t for t in valid if t["status"] == "Completed"]
    clients = {t["client_id"] for t in pending}
    return {
        "total_tasks": len(valid),
        "pending_tasks": len(pending),
        "completed_tasks": len(completed),
        "clients_count": len(clients),
    }


# ============ MARKETPLACE ============
def _create_marketplace_item(store, name, description, category, publisher, rating) -> dict:
    record = {
        "id": _new_id(),
        "name": name,
        "description": description,
        "category": category,
        "publisher": publisher,
        "rating": rating,
        "created_at": _now(),
    }
    store["marketplace_items"][record["id"]] = record
    return record


def list_marketplace_items(
    store: dict[str, Any],
    search: Optional[str] = None,
    categories: Optional[list[str]] = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["marketplace_items"].values())
    if search:
        s = search.lower()
        items = [
            i for i in items
            if s in i["name"].lower() or (i.get("description") and s in i["description"].lower())
        ]
    if categories:
        items = [i for i in items if i["category"] in categories]
    items.sort(key=lambda i: i["name"].lower())
    pagination, paginated = _paginate(items, page, page_size)
    return {"items": paginated, "pagination": pagination}


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


# ============ FAVORITES ============
def list_favorites(store: dict[str, Any]) -> list[dict]:
    items = list(store["favorites"].values())
    items.sort(key=lambda f: f.get("created_at") or datetime.min, reverse=True)
    return items


def create_favorite(store: dict[str, Any], data):
    target_collection = {
        "Project": "projects",
        "MarketplaceItem": "marketplace_items",
        "Chat": "chats",
    }[data.target_type]
    if data.target_id not in store[target_collection]:
        return None, "target_not_found"
    for f in store["favorites"].values():
        if f["target_type"] == data.target_type and f["target_id"] == data.target_id:
            return None, "duplicate"
    record = {
        "id": _new_id(),
        "target_type": data.target_type,
        "target_id": data.target_id,
        "label": data.label,
        "created_at": _now(),
    }
    store["favorites"][record["id"]] = record
    return record, None


def delete_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


# ============ NOTIFICATIONS ============
def _create_notification(store, title, body, is_read=False) -> dict:
    record = {
        "id": _new_id(),
        "title": title,
        "body": body,
        "is_read": is_read,
        "created_at": _now(),
    }
    store["notifications"][record["id"]] = record
    return record


def list_notifications(store: dict[str, Any]) -> list[dict]:
    items = list(store["notifications"].values())
    items.sort(key=lambda n: n.get("created_at") or datetime.min, reverse=True)
    return items


def mark_notification_read(store: dict[str, Any], notification_id: str, is_read: bool) -> Optional[dict]:
    record = store["notifications"].get(notification_id)
    if not record:
        return None
    record["is_read"] = is_read
    return record


# ============ CHATS ============
def list_chats(store: dict[str, Any]) -> list[dict]:
    items = list(store["chats"].values())
    items.sort(key=lambda c: c.get("created_at") or datetime.min, reverse=True)
    return items


def create_chat(store: dict[str, Any], data) -> dict:
    record = {"id": _new_id(), "title": data.title, "created_at": _now()}
    store["chats"][record["id"]] = record
    return record


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
    del store["chats"][chat_id]
    return True


# ============ SEED ============
def seed_data() -> None:
    store = get_store()
    if store["clients"]:
        return

    # Clients
    acme = _create_client(store, "Acme Corporation")
    globex = _create_client(store, "Globex Industries")
    initech = _create_client(store, "Initech Solutions")
    umbrella = _create_client(store, "Umbrella Enterprises")

    # Projects
    class _PD:
        def __init__(self, name, client_id, description, status="Active"):
            self.name = name
            self.client_id = client_id
            self.description = description
            self.status = status

    p1 = create_project(store, _PD("Customer Onboarding Revamp", acme["id"], "Streamline new customer flow"))
    p2 = create_project(store, _PD("Q4 Marketing Automation", acme["id"], "Marketing journey automation"))
    p3 = create_project(store, _PD("ERP Migration", globex["id"], "Migrate legacy ERP to cloud"))
    p4 = create_project(store, _PD("Compliance Audit 2025", initech["id"], "Annual compliance review"))
    p5 = create_project(store, _PD("Sales Enablement Portal", umbrella["id"], "Internal sales tools rollout"))

    # Worklist tasks
    now = _now()
    tasks_seed = [
        (acme, p1, "Approve onboarding email copy", "Approval", "Pending", 1),
        (acme, p1, "Review welcome workflow", "Review", "Pending", 2),
        (acme, p2, "Provide segmentation criteria", "Input Required", "Pending", 3),
        (globex, p3, "Approve data migration plan", "Approval", "Completed", 5),
        (globex, p3, "Review schema mapping", "Review", "Pending", 4),
        (initech, p4, "Provide audit responses", "Input Required", "Pending", 6),
        (initech, p4, "Approve final audit report", "Approval", "Pending", 7),
        (umbrella, p5, "Review portal mockups", "Review", "Pending", 8),
        (umbrella, p5, "Approve content guidelines", "Approval", "Completed", 10),
    ]
    for client, project, step_name, ttype, status, days_ago in tasks_seed:
        completed_at = now - timedelta(days=max(days_ago - 1, 0)) if status == "Completed" else None
        _create_worklist_task(
            store,
            client_id=client["id"],
            client_name=client["name"],
            project_id=project["id"],
            project_name=project["name"],
            step_name=step_name,
            task_type=ttype,
            status=status,
            assigned_at=now - timedelta(days=days_ago),
            completed_at=completed_at,
            journey_id=_new_id(),
        )

    # Marketplace items
    _create_marketplace_item(store, "Customer Insight Agent", "AI agent for analyzing customer feedback", "Agent", "Reinvention Labs", 4.6)
    _create_marketplace_item(store, "Email Drafting Prompt", "Prompt template for marketing emails", "Prompt", "Acme Studio", 4.2)
    _create_marketplace_item(store, "Onboarding Workflow", "End-to-end customer onboarding workflow", "Workflow", "Globex Templates", 4.8)
    _create_marketplace_item(store, "Compliance Audit Template", "Template for annual compliance audits", "Template", "Initech", 4.0)
    _create_marketplace_item(store, "Sales Outreach Agent", "Automated outbound sales agent", "Agent", "Umbrella AI", 4.4)

    # Notifications
    _create_notification(store, "New task assigned", "You have a new approval task on Acme Corporation.")
    _create_notification(store, "Project updated", "Globex ERP Migration plan has been revised.", is_read=True)
    _create_notification(store, "Reminder", "Compliance audit responses are due soon.")
    _create_notification(store, "Marketplace update", "A new Workflow template is now available.")

    # Chats
    create_chat(store, type("C", (), {"title": "Welcome onboarding ideas"})())
    create_chat(store, type("C", (), {"title": "Q4 marketing brainstorm"})())
    create_chat(store, type("C", (), {"title": "ERP migration risks"})())