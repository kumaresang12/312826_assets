import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional


def _get_task_with_relations(store: dict[str, Any], task: dict) -> dict:
    """Enrich task with step, project, client info."""
    step = store["steps"].get(task.get("step_id", ""))
    project = store["projects"].get(step.get("project_id", "") if step else "")
    client = store["clients"].get(project.get("client_id", "") if project else "")

    return {
        **task,
        "step_name": step.get("step_name", "") if step else "",
        "project_id": project.get("id", "") if project else "",
        "project_name": project.get("project_name", "") if project else "",
        "client_id": client.get("id", "") if client else "",
        "client_name": client.get("client_name", "") if client else "",
    }


def _get_user_tasks(store: dict[str, Any], user_id: str) -> list[dict]:
    """Get all tasks assigned to a user with relations."""
    tasks = [
        t for t in store["tasks"].values() if t.get("assigned_user_id") == user_id
    ]
    return [_get_task_with_relations(store, t) for t in tasks]


def get_worklist(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    client_ids: Optional[list[str]] = None,
    project_ids: Optional[list[str]] = None,
    statuses: Optional[list[str]] = None,
    view: str = "hierarchical",
    sort_by: str = "client_name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    tasks = _get_user_tasks(store, user_id)

    # Apply search filter
    if search:
        search_lower = search.lower()
        tasks = [
            t
            for t in tasks
            if search_lower in t.get("client_name", "").lower()
            or search_lower in t.get("project_name", "").lower()
            or search_lower in t.get("step_name", "").lower()
        ]

    # Apply filters
    if client_ids:
        tasks = [t for t in tasks if t.get("client_id") in client_ids]
    if project_ids:
        tasks = [t for t in tasks if t.get("project_id") in project_ids]
    if statuses:
        tasks = [t for t in tasks if t.get("status") in statuses]

    total_tasks = len(tasks)
    unique_clients = set(t.get("client_id") for t in tasks)
    total_clients = len(unique_clients)

    if view == "flat":
        # Flat view - sort and paginate tasks
        reverse = order == "desc"
        tasks.sort(key=lambda t: t.get(sort_by, "") or "", reverse=reverse)

        start = (page - 1) * page_size
        paginated_tasks = tasks[start : start + page_size]
        total_pages = (total_tasks + page_size - 1) // page_size if total_tasks > 0 else 0

        return {
            "clients": [],
            "tasks": paginated_tasks,
            "pagination": {
                "page": page,
                "page_size": page_size,
                "total_items": total_tasks,
                "total_pages": total_pages,
            },
            "total_tasks": total_tasks,
            "total_clients": total_clients,
        }
    else:
        # Hierarchical view - group by client > project > step
        clients_dict: dict[str, dict] = {}

        for task in tasks:
            client_id = task.get("client_id", "")
            project_id = task.get("project_id", "")
            step_id = task.get("step_id", "")

            if client_id not in clients_dict:
                clients_dict[client_id] = {
                    "id": client_id,
                    "client_name": task.get("client_name", ""),
                    "projects": {},
                }

            if project_id not in clients_dict[client_id]["projects"]:
                clients_dict[client_id]["projects"][project_id] = {
                    "id": project_id,
                    "project_name": task.get("project_name", ""),
                    "steps": {},
                }

            if step_id not in clients_dict[client_id]["projects"][project_id]["steps"]:
                clients_dict[client_id]["projects"][project_id]["steps"][step_id] = {
                    "id": step_id,
                    "step_name": task.get("step_name", ""),
                    "tasks": [],
                }

            clients_dict[client_id]["projects"][project_id]["steps"][step_id][
                "tasks"
            ].append(task)

        # Convert to list format
        clients_list = []
        for client_data in clients_dict.values():
            projects_list = []
            for project_data in client_data["projects"].values():
                steps_list = list(project_data["steps"].values())
                project_tasks = sum(len(s["tasks"]) for s in steps_list)
                projects_list.append(
                    {
                        "id": project_data["id"],
                        "project_name": project_data["project_name"],
                        "step_count": len(steps_list),
                        "task_count": project_tasks,
                        "steps": steps_list,
                    }
                )
            client_tasks = sum(p["task_count"] for p in projects_list)
            clients_list.append(
                {
                    "id": client_data["id"],
                    "client_name": client_data["client_name"],
                    "project_count": len(projects_list),
                    "task_count": client_tasks,
                    "projects": projects_list,
                }
            )

        # Sort clients
        reverse = order == "desc"
        clients_list.sort(key=lambda c: c.get("client_name", ""), reverse=reverse)

        # Paginate by clients
        start = (page - 1) * page_size
        paginated_clients = clients_list[start : start + page_size]
        total_pages = (
            (len(clients_list) + page_size - 1) // page_size
            if len(clients_list) > 0
            else 0
        )

        return {
            "clients": paginated_clients,
            "tasks": [],
            "pagination": {
                "page": page,
                "page_size": page_size,
                "total_items": len(clients_list),
                "total_pages": total_pages,
            },
            "total_tasks": total_tasks,
            "total_clients": total_clients,
        }


def get_worklist_summary(store: dict[str, Any], user_id: str) -> dict:
    tasks = _get_user_tasks(store, user_id)
    total_tasks = len(tasks)
    unique_clients = set(t.get("client_id") for t in tasks)

    tasks_by_status = {
        "review": 0,
        "completed": 0,
        "input_required": 0,
        "approval": 0,
    }
    for task in tasks:
        status = task.get("status", "")
        if status in tasks_by_status:
            tasks_by_status[status] += 1

    return {
        "total_tasks": total_tasks,
        "total_clients": len(unique_clients),
        "tasks_by_status": tasks_by_status,
    }


def get_task(store: dict[str, Any], task_id: str, user_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task or task.get("assigned_user_id") != user_id:
        return None
    return _get_task_with_relations(store, task)


def update_task_status(
    store: dict[str, Any], task_id: str, user_id: str, status: str
) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task or task.get("assigned_user_id") != user_id:
        return None

    old_status = task.get("status")
    task["status"] = status
    task["updated_at"] = datetime.utcnow()

    # Create activity log
    _create_activity_log(
        store=store,
        user_id=user_id,
        task_id=task_id,
        action="status_changed",
        old_status=old_status,
        new_status=status,
    )

    return _get_task_with_relations(store, task)


def mark_task_completed(
    store: dict[str, Any], task_id: str, user_id: str
) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task or task.get("assigned_user_id") != user_id:
        return None

    old_status = task.get("status")
    task["status"] = "completed"
    task["updated_at"] = datetime.utcnow()

    # Create activity log
    _create_activity_log(
        store=store,
        user_id=user_id,
        task_id=task_id,
        action="task_completed",
        old_status=old_status,
        new_status="completed",
    )

    return _get_task_with_relations(store, task)


def _create_activity_log(
    store: dict[str, Any],
    user_id: str,
    task_id: str,
    action: str,
    old_status: Optional[str] = None,
    new_status: Optional[str] = None,
) -> dict:
    log_id = str(uuid.uuid4())
    now = datetime.utcnow()
    log = {
        "id": log_id,
        "user_id": user_id,
        "task_id": task_id,
        "action": action,
        "old_status": old_status,
        "new_status": new_status,
        "timestamp": now,
    }
    store["activity_logs"][log_id] = log
    return log


def get_clients(
    store: dict[str, Any], user_id: str, search: Optional[str] = None
) -> dict:
    tasks = _get_user_tasks(store, user_id)

    # Get unique clients with tasks for this user
    client_task_counts: dict[str, int] = {}
    client_project_ids: dict[str, set] = {}

    for task in tasks:
        client_id = task.get("client_id", "")
        project_id = task.get("project_id", "")
        if client_id:
            client_task_counts[client_id] = client_task_counts.get(client_id, 0) + 1
            if client_id not in client_project_ids:
                client_project_ids[client_id] = set()
            if project_id:
                client_project_ids[client_id].add(project_id)

    clients = []
    for client_id in client_task_counts:
        client = store["clients"].get(client_id)
        if client:
            client_name = client.get("client_name", "")
            if search and search.lower() not in client_name.lower():
                continue
            clients.append(
                {
                    **client,
                    "project_count": len(client_project_ids.get(client_id, set())),
                    "task_count": client_task_counts[client_id],
                }
            )

    return {"clients": clients}


def get_client(
    store: dict[str, Any], client_id: str, user_id: str
) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None

    tasks = _get_user_tasks(store, user_id)
    client_tasks = [t for t in tasks if t.get("client_id") == client_id]

    project_ids = set(t.get("project_id") for t in client_tasks)

    return {
        **client,
        "project_count": len(project_ids),
        "task_count": len(client_tasks),
    }


def get_projects(
    store: dict[str, Any],
    user_id: str,
    client_id: Optional[str] = None,
    search: Optional[str] = None,
) -> dict:
    tasks = _get_user_tasks(store, user_id)

    # Get unique projects with tasks for this user
    project_task_counts: dict[str, int] = {}
    project_step_ids: dict[str, set] = {}

    for task in tasks:
        proj_id = task.get("project_id", "")
        step_id = task.get("step_id", "")
        if proj_id:
            project_task_counts[proj_id] = project_task_counts.get(proj_id, 0) + 1
            if proj_id not in project_step_ids:
                project_step_ids[proj_id] = set()
            if step_id:
                project_step_ids[proj_id].add(step_id)

    projects = []
    for proj_id in project_task_counts:
        project = store["projects"].get(proj_id)
        if project:
            if client_id and project.get("client_id") != client_id:
                continue
            project_name = project.get("project_name", "")
            if search and search.lower() not in project_name.lower():
                continue

            client = store["clients"].get(project.get("client_id", ""))
            projects.append(
                {
                    **project,
                    "client_name": client.get("client_name", "") if client else "",
                    "step_count": len(project_step_ids.get(proj_id, set())),
                    "task_count": project_task_counts[proj_id],
                }
            )

    return {"projects": projects}


def get_project(
    store: dict[str, Any], project_id: str, user_id: str
) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None

    tasks = _get_user_tasks(store, user_id)
    project_tasks = [t for t in tasks if t.get("project_id") == project_id]

    step_ids = set(t.get("step_id") for t in project_tasks)
    client = store["clients"].get(project.get("client_id", ""))

    return {
        **project,
        "client_name": client.get("client_name", "") if client else "",
        "step_count": len(step_ids),
        "task_count": len(project_tasks),
    }


def get_filter_options(store: dict[str, Any], user_id: str) -> dict:
    tasks = _get_user_tasks(store, user_id)

    # Aggregate clients
    client_counts: dict[str, int] = {}
    for task in tasks:
        client_id = task.get("client_id", "")
        if client_id:
            client_counts[client_id] = client_counts.get(client_id, 0) + 1

    clients = []
    for client_id, count in client_counts.items():
        client = store["clients"].get(client_id)
        if client:
            clients.append(
                {
                    "id": client_id,
                    "name": client.get("client_name", ""),
                    "count": count,
                }
            )

    # Aggregate projects
    project_counts: dict[str, int] = {}
    for task in tasks:
        project_id = task.get("project_id", "")
        if project_id:
            project_counts[project_id] = project_counts.get(project_id, 0) + 1

    projects = []
    for project_id, count in project_counts.items():
        project = store["projects"].get(project_id)
        if project:
            projects.append(
                {
                    "id": project_id,
                    "name": project.get("project_name", ""),
                    "count": count,
                }
            )

    # Aggregate statuses
    status_counts: dict[str, int] = {
        "review": 0,
        "completed": 0,
        "input_required": 0,
        "approval": 0,
    }
    for task in tasks:
        status = task.get("status", "")
        if status in status_counts:
            status_counts[status] += 1

    status_labels = {
        "review": "Review",
        "completed": "Completed",
        "input_required": "Input Required",
        "approval": "Approval",
    }
    statuses = [
        {"value": status, "label": status_labels[status], "count": count}
        for status, count in status_counts.items()
    ]

    return {"clients": clients, "projects": projects, "statuses": statuses}


def get_dashboard_stats(store: dict[str, Any], user_id: str) -> dict:
    tasks = _get_user_tasks(store, user_id)
    total_tasks = len(tasks)

    tasks_pending_review = sum(1 for t in tasks if t.get("status") == "review")
    tasks_input_required = sum(1 for t in tasks if t.get("status") == "input_required")
    tasks_awaiting_approval = sum(1 for t in tasks if t.get("status") == "approval")

    today = date.today()
    week_start = today - timedelta(days=today.weekday())

    tasks_completed_today = 0
    tasks_completed_this_week = 0

    for task in tasks:
        if task.get("status") == "completed":
            updated_at = task.get("updated_at")
            if updated_at:
                if isinstance(updated_at, datetime):
                    task_date = updated_at.date()
                else:
                    task_date = updated_at
                if task_date == today:
                    tasks_completed_today += 1
                if task_date >= week_start:
                    tasks_completed_this_week += 1

    # Workload by client
    client_task_counts: dict[str, int] = {}
    for task in tasks:
        client_id = task.get("client_id", "")
        if client_id:
            client_task_counts[client_id] = client_task_counts.get(client_id, 0) + 1

    workload_by_client = []
    for client_id, count in client_task_counts.items():
        client = store["clients"].get(client_id)
        if client:
            workload_by_client.append(
                {
                    "client_id": client_id,
                    "client_name": client.get("client_name", ""),
                    "task_count": count,
                }
            )

    return {
        "total_tasks": total_tasks,
        "tasks_pending_review": tasks_pending_review,
        "tasks_input_required": tasks_input_required,
        "tasks_awaiting_approval": tasks_awaiting_approval,
        "tasks_completed_today": tasks_completed_today,
        "tasks_completed_this_week": tasks_completed_this_week,
        "workload_by_client": workload_by_client,
    }


def get_recent_activity(store: dict[str, Any], user_id: str, limit: int = 10) -> dict:
    activities = [
        a for a in store["activity_logs"].values() if a.get("user_id") == user_id
    ]

    # Sort by timestamp descending
    activities.sort(key=lambda a: a.get("timestamp", datetime.min), reverse=True)
    activities = activities[:limit]

    # Enrich with task info
    enriched = []
    for activity in activities:
        task_id = activity.get("task_id", "")
        task = store["tasks"].get(task_id)
        if task:
            enriched_task = _get_task_with_relations(store, task)
            enriched.append(
                {
                    "id": activity.get("id"),
                    "action": activity.get("action"),
                    "task_id": task_id,
                    "task_name": task.get("task_name", ""),
                    "project_name": enriched_task.get("project_name", ""),
                    "client_name": enriched_task.get("client_name", ""),
                    "old_status": activity.get("old_status"),
                    "new_status": activity.get("new_status"),
                    "timestamp": activity.get("timestamp"),
                }
            )

    return {"activities": enriched}


def get_marketplace_items(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    category: Optional[str] = None,
    page: int = 1,
    page_size: int = 12,
) -> dict:
    items = list(store["marketplace_items"].values())

    # Apply search
    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in i.get("name", "").lower()
            or search_lower in i.get("description", "").lower()
        ]

    # Apply category filter
    if category:
        items = [i for i in items if i.get("category") == category]

    # Get user favorites
    user_favorites = [
        f
        for f in store["favorites"].values()
        if f.get("user_id") == user_id and f.get("favorite_type") == "marketplace_item"
    ]
    favorite_item_ids = set(f.get("item_id") for f in user_favorites)

    # Add is_favorited flag
    items = [{**i, "is_favorited": i.get("id") in favorite_item_ids} for i in items]

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": total_pages,
        },
    }


def get_marketplace_item(
    store: dict[str, Any], item_id: str, user_id: str
) -> Optional[dict]:
    item = store["marketplace_items"].get(item_id)
    if not item:
        return None

    user_favorites = [
        f
        for f in store["favorites"].values()
        if f.get("user_id") == user_id
        and f.get("favorite_type") == "marketplace_item"
        and f.get("item_id") == item_id
    ]

    return {**item, "is_favorited": len(user_favorites) > 0}


def get_favorites(
    store: dict[str, Any], user_id: str, favorite_type: Optional[str] = None
) -> dict:
    favorites = [f for f in store["favorites"].values() if f.get("user_id") == user_id]

    if favorite_type:
        favorites = [f for f in favorites if f.get("favorite_type") == favorite_type]

    # Enrich with item names
    enriched = []
    for fav in favorites:
        item_name = ""
        fav_type = fav.get("favorite_type")
        item_id = fav.get("item_id")

        if fav_type == "project":
            project = store["projects"].get(item_id)
            item_name = project.get("project_name", "") if project else ""
        elif fav_type == "client":
            client = store["clients"].get(item_id)
            item_name = client.get("client_name", "") if client else ""
        elif fav_type == "marketplace_item":
            item = store["marketplace_items"].get(item_id)
            item_name = item.get("name", "") if item else ""

        enriched.append({**fav, "item_name": item_name})

    return {"favorites": enriched}


def add_favorite(
    store: dict[str, Any], user_id: str, favorite_type: str, item_id: str
) -> Optional[dict]:
    # Validate item exists
    if favorite_type == "project" and item_id not in store["projects"]:
        return None
    if favorite_type == "client" and item_id not in store["clients"]:
        return None
    if favorite_type == "marketplace_item" and item_id not in store["marketplace_items"]:
        return None

    # Check for duplicate
    existing = [
        f
        for f in store["favorites"].values()
        if f.get("user_id") == user_id
        and f.get("favorite_type") == favorite_type
        and f.get("item_id") == item_id
    ]
    if existing:
        return None

    fav_id = str(uuid.uuid4())
    now = datetime.utcnow()

    # Get item name
    item_name = ""
    if favorite_type == "project":
        project = store["projects"].get(item_id)
        item_name = project.get("project_name", "") if project else ""
    elif favorite_type == "client":
        client = store["clients"].get(item_id)
        item_name = client.get("client_name", "") if client else ""
    elif favorite_type == "marketplace_item":
        item = store["marketplace_items"].get(item_id)
        item_name = item.get("name", "") if item else ""

    favorite = {
        "id": fav_id,
        "user_id": user_id,
        "favorite_type": favorite_type,
        "item_id": item_id,
        "item_name": item_name,
        "created_at": now,
    }
    store["favorites"][fav_id] = favorite
    return favorite


def remove_favorite(store: dict[str, Any], favorite_id: str, user_id: str) -> bool:
    favorite = store["favorites"].get(favorite_id)
    if not favorite or favorite.get("user_id") != user_id:
        return False
    del store["favorites"][favorite_id]
    return True


def get_user_profile(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store

    store = get_store()

    if store["users"]:
        return

    now = datetime.utcnow()

    # Create user
    user_id = "00000000-0000-0000-0000-000000000001"
    store["users"][user_id] = {
        "id": user_id,
        "name": "John Smith",
        "email": "john.smith@company.com",
        "role": "Senior Consultant",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }

    # Create clients
    client_ids = []
    client_names = ["Acme Corporation", "TechStart Inc", "Global Dynamics", "Pinnacle Holdings"]
    for i, name in enumerate(client_names):
        client_id = str(uuid.uuid4())
        client_ids.append(client_id)
        store["clients"][client_id] = {
            "id": client_id,
            "client_name": name,
            "created_at": now,
            "updated_at": now,
        }

    # Create projects
    project_ids = []
    project_data = [
        (client_ids[0], "ERP Implementation"),
        (client_ids[0], "Digital Transformation"),
        (client_ids[1], "Cloud Migration"),
        (client_ids[2], "Process Optimization"),
        (client_ids[3], "IT Infrastructure Upgrade"),
    ]
    for client_id, proj_name in project_data:
        proj_id = str(uuid.uuid4())
        project_ids.append(proj_id)
        store["projects"][proj_id] = {
            "id": proj_id,
            "project_name": proj_name,
            "client_id": client_id,
            "created_at": now,
            "updated_at": now,
        }

    # Create steps
    step_ids = []
    step_data = [
        (project_ids[0], "Discovery Phase", 1),
        (project_ids[0], "Design Phase", 2),
        (project_ids[0], "Implementation Phase", 3),
        (project_ids[1], "Assessment", 1),
        (project_ids[1], "Strategy Development", 2),
        (project_ids[2], "Infrastructure Analysis", 1),
        (project_ids[2], "Migration Execution", 2),
        (project_ids[3], "Current State Analysis", 1),
        (project_ids[4], "Requirements Gathering", 1),
    ]
    for proj_id, step_name, order in step_data:
        step_id = str(uuid.uuid4())
        step_ids.append(step_id)
        store["steps"][step_id] = {
            "id": step_id,
            "step_name": step_name,
            "project_id": proj_id,
            "phase_description": f"Description for {step_name}",
            "display_order": order,
            "created_at": now,
            "updated_at": now,
        }

    # Create tasks
    task_data = [
        (step_ids[0], "Review business requirements", "review"),
        (step_ids[0], "Conduct stakeholder interviews", "input_required"),
        (step_ids[1], "Create system architecture", "approval"),
        (step_ids[2], "Configure ERP modules", "review"),
        (step_ids[3], "Assess current technology stack", "completed"),
        (step_ids[4], "Define transformation roadmap", "review"),
        (step_ids[5], "Evaluate cloud providers", "input_required"),
        (step_ids[6], "Execute data migration", "approval"),
        (step_ids[7], "Document current processes", "review"),
        (step_ids[8], "Gather technical requirements", "input_required"),
    ]
    for step_id, task_name, status in task_data:
        task_id = str(uuid.uuid4())
        due_date = (date.today() + timedelta(days=14)) if status != "completed" else None
        store["tasks"][task_id] = {
            "id": task_id,
            "task_name": task_name,
            "step_id": step_id,
            "assigned_user_id": user_id,
            "status": status,
            "due_date": due_date,
            "created_at": now,
            "updated_at": now,
        }

    # Create marketplace items
    marketplace_data = [
        ("Data Migration Accelerator", "Streamline your data migration with pre-built connectors and validation tools.", "accelerator"),
        ("Financial Reporting Template", "Comprehensive financial reporting templates for enterprise use.", "template"),
        ("API Integration Tool", "Connect and integrate with hundreds of third-party APIs.", "tool"),
        ("Salesforce Integration", "Seamless integration with Salesforce CRM.", "integration"),
        ("Project Management Template", "Best-practice project management templates and workflows.", "template"),
    ]
    for name, desc, category in marketplace_data:
        item_id = str(uuid.uuid4())
        store["marketplace_items"][item_id] = {
            "id": item_id,
            "name": name,
            "description": desc,
            "category": category,
            "icon_url": None,
            "documentation_url": f"https://docs.example.com/{name.lower().replace(' ', '-')}",
            "created_at": now,
            "updated_at": now,
        }

    # Create some activity logs
    task_ids = list(store["tasks"].keys())
    if task_ids:
        _create_activity_log(
            store=store,
            user_id=user_id,
            task_id=task_ids[0],
            action="task_assigned",
            old_status=None,
            new_status="review",
        )
        _create_activity_log(
            store=store,
            user_id=user_id,
            task_id=task_ids[4],
            action="task_completed",
            old_status="review",
            new_status="completed",
        )