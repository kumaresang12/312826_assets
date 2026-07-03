import uuid
from datetime import datetime, timedelta
from typing import Any, Optional

from src.schemas import (
    ProjectCreateRequest,
    ProjectUpdateRequest,
    FavoriteCreateRequest,
    ChatCreateRequest,
)
from src.database import get_store


def get_worklist(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    tasks = list(store["tasks"].values())
    steps = store["steps"]
    projects = store["projects"]
    clients = store["clients"]

    # Build hierarchical structure
    client_data = {}
    total_tasks = 0

    for task in tasks:
        step = steps.get(task.get("step_id"))
        if not step:
            continue
        project = projects.get(step.get("project_id"))
        if not project:
            continue
        client = clients.get(project.get("client_id"))
        if not client:
            continue

        # Apply search filter
        if search:
            search_lower = search.lower()
            if not (
                search_lower in client.get("client_name", "").lower()
                or search_lower in project.get("project_name", "").lower()
                or search_lower in step.get("step_name", "").lower()
            ):
                continue

        client_id = client["id"]
        project_id = project["id"]

        if client_id not in client_data:
            client_data[client_id] = {
                "id": client_id,
                "client_name": client["client_name"],
                "project_count": 0,
                "task_count": 0,
                "projects": {},
            }

        if project_id not in client_data[client_id]["projects"]:
            client_data[client_id]["projects"][project_id] = {
                "id": project_id,
                "project_name": project["project_name"],
                "step_count": 0,
                "task_count": 0,
                "tasks": [],
                "step_ids": set(),
            }

        proj_data = client_data[client_id]["projects"][project_id]
        proj_data["tasks"].append({
            "id": task["id"],
            "task_name": task["task_name"],
            "step_name": step["step_name"],
            "phase_name": step["phase_name"],
            "status": task["status"],
            "can_complete": task["status"] != "Completed",
        })
        proj_data["task_count"] += 1
        proj_data["step_ids"].add(step["id"])
        client_data[client_id]["task_count"] += 1
        total_tasks += 1

    # Build final client list
    client_list = []
    for cid, cdata in client_data.items():
        project_list = []
        for pid, pdata in cdata["projects"].items():
            project_list.append({
                "id": pdata["id"],
                "project_name": pdata["project_name"],
                "step_count": len(pdata["step_ids"]),
                "task_count": pdata["task_count"],
                "tasks": pdata["tasks"],
            })
        client_list.append({
            "id": cdata["id"],
            "client_name": cdata["client_name"],
            "project_count": len(cdata["projects"]),
            "task_count": cdata["task_count"],
            "projects": project_list,
        })

    # Paginate by clients
    total_clients = len(client_list)
    start = (page - 1) * page_size
    paginated_clients = client_list[start : start + page_size]

    return {
        "clients": paginated_clients,
        "total_tasks": total_tasks,
        "total_clients": total_clients,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total_clients,
            "total_pages": (total_clients + page_size - 1) // page_size if total_clients > 0 else 0,
        },
    }


def mark_task_completed(
    store: dict[str, Any],
    task_id: str,
    user_id: str,
) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None

    allowed_statuses = ["Review", "Input Required", "Approval"]
    if task["status"] not in allowed_statuses:
        return "invalid_status"

    task["status"] = "Completed"
    task["updated_at"] = datetime.utcnow()

    # Create activity
    create_activity(
        store,
        user_id,
        "task_completed",
        f"Task '{task['task_name']}' marked as completed",
        "task",
        task_id,
    )

    return task


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None

    step = store["steps"].get(task.get("step_id"))
    if not step:
        return None

    project = store["projects"].get(step.get("project_id"))
    if not project:
        return None

    client = store["clients"].get(project.get("client_id"))
    if not client:
        return None

    assigned_user = None
    if task.get("assigned_user_id"):
        user = store["users"].get(task["assigned_user_id"])
        if user:
            assigned_user = {"id": user["id"], "user_name": user["user_name"]}

    return {
        "id": task["id"],
        "task_name": task["task_name"],
        "description": task.get("description"),
        "status": task["status"],
        "step": {
            "id": step["id"],
            "step_name": step["step_name"],
            "phase_name": step["phase_name"],
        },
        "project": {
            "id": project["id"],
            "project_name": project["project_name"],
        },
        "client": {
            "id": client["id"],
            "client_name": client["client_name"],
        },
        "assigned_user": assigned_user,
        "created_at": task["created_at"],
        "updated_at": task["updated_at"],
    }


def get_clients(
    store: dict[str, Any],
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    clients = list(store["clients"].values())

    if search:
        search_lower = search.lower()
        clients = [c for c in clients if search_lower in c.get("client_name", "").lower()]

    # Compute counts
    result = []
    for client in clients:
        project_count = sum(1 for p in store["projects"].values() if p.get("client_id") == client["id"])
        task_count = 0
        for project in store["projects"].values():
            if project.get("client_id") == client["id"]:
                for step in store["steps"].values():
                    if step.get("project_id") == project["id"]:
                        task_count += sum(1 for t in store["tasks"].values() if t.get("step_id") == step["id"])

        result.append({
            "id": client["id"],
            "client_name": client["client_name"],
            "project_count": project_count,
            "task_count": task_count,
            "created_at": client["created_at"],
        })

    total = len(result)
    start = (page - 1) * page_size
    paginated = result[start : start + page_size]

    return {
        "clients": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None

    projects = []
    task_count = 0
    for project in store["projects"].values():
        if project.get("client_id") == client_id:
            step_count = sum(1 for s in store["steps"].values() if s.get("project_id") == project["id"])
            proj_task_count = 0
            for step in store["steps"].values():
                if step.get("project_id") == project["id"]:
                    proj_task_count += sum(1 for t in store["tasks"].values() if t.get("step_id") == step["id"])

            projects.append({
                "id": project["id"],
                "project_name": project["project_name"],
                "client_id": project["client_id"],
                "client_name": client["client_name"],
                "status": project["status"],
                "step_count": step_count,
                "task_count": proj_task_count,
                "created_at": project["created_at"],
            })
            task_count += proj_task_count

    return {
        "id": client["id"],
        "client_name": client["client_name"],
        "description": client.get("description"),
        "project_count": len(projects),
        "task_count": task_count,
        "projects": projects,
        "created_at": client["created_at"],
        "updated_at": client["updated_at"],
    }


def get_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    projects = list(store["projects"].values())

    if search:
        search_lower = search.lower()
        projects = [p for p in projects if search_lower in p.get("project_name", "").lower()]

    if client_id:
        projects = [p for p in projects if p.get("client_id") == client_id]

    if status:
        projects = [p for p in projects if p.get("status") == status]

    # Enrich with counts and client name
    result = []
    for project in projects:
        client = store["clients"].get(project.get("client_id"))
        client_name = client["client_name"] if client else ""

        step_count = sum(1 for s in store["steps"].values() if s.get("project_id") == project["id"])
        task_count = 0
        for step in store["steps"].values():
            if step.get("project_id") == project["id"]:
                task_count += sum(1 for t in store["tasks"].values() if t.get("step_id") == step["id"])

        result.append({
            "id": project["id"],
            "project_name": project["project_name"],
            "client_id": project["client_id"],
            "client_name": client_name,
            "status": project["status"],
            "step_count": step_count,
            "task_count": task_count,
            "created_at": project["created_at"],
        })

    # Sort
    sort_field = "project_name" if sort_by == "name" else sort_by
    reverse = order == "desc"
    result.sort(key=lambda x: x.get(sort_field) or "", reverse=reverse)

    total = len(result)
    start = (page - 1) * page_size
    paginated = result[start : start + page_size]

    return {
        "projects": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def create_project(store: dict[str, Any], data: ProjectCreateRequest) -> Optional[dict]:
    client = store["clients"].get(data.client_id)
    if not client:
        return None

    project_id = str(uuid.uuid4())
    now = datetime.utcnow()

    project = {
        "id": project_id,
        "project_name": data.project_name,
        "description": data.description,
        "client_id": data.client_id,
        "status": data.status or "Active",
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][project_id] = project
    return project


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None

    client = store["clients"].get(project.get("client_id"))
    if not client:
        return None

    steps = []
    task_count = 0
    for step in store["steps"].values():
        if step.get("project_id") == project_id:
            step_tasks = [t for t in store["tasks"].values() if t.get("step_id") == step["id"]]
            task_count += len(step_tasks)
            steps.append({
                "id": step["id"],
                "step_name": step["step_name"],
                "phase_name": step["phase_name"],
                "order_index": step.get("order_index", 0),
                "tasks": step_tasks,
            })

    steps.sort(key=lambda x: x.get("order_index", 0))

    return {
        "id": project["id"],
        "project_name": project["project_name"],
        "description": project.get("description"),
        "client": {
            "id": client["id"],
            "client_name": client["client_name"],
        },
        "status": project["status"],
        "step_count": len(steps),
        "task_count": task_count,
        "steps": steps,
        "created_at": project["created_at"],
        "updated_at": project["updated_at"],
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdateRequest) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None

    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "client_id":
            project[field] = value

    project["updated_at"] = datetime.utcnow()
    return project


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False

    # Delete related steps and tasks
    step_ids = [s["id"] for s in store["steps"].values() if s.get("project_id") == project_id]
    for step_id in step_ids:
        task_ids = [t["id"] for t in store["tasks"].values() if t.get("step_id") == step_id]
        for task_id in task_ids:
            del store["tasks"][task_id]
        del store["steps"][step_id]

    del store["projects"][project_id]
    return True


def get_dashboard_stats(store: dict[str, Any], user_id: str) -> dict:
    tasks = list(store["tasks"].values())
    total_tasks = len(tasks)

    tasks_by_status = {
        "review": 0,
        "completed": 0,
        "input_required": 0,
        "approval": 0,
    }

    now = datetime.utcnow()
    week_ago = now - timedelta(days=7)
    tasks_completed_this_week = 0

    for task in tasks:
        status = task.get("status", "")
        if status == "Review":
            tasks_by_status["review"] += 1
        elif status == "Completed":
            tasks_by_status["completed"] += 1
            if task.get("updated_at") and task["updated_at"] >= week_ago:
                tasks_completed_this_week += 1
        elif status == "Input Required":
            tasks_by_status["input_required"] += 1
        elif status == "Approval":
            tasks_by_status["approval"] += 1

    return {
        "total_tasks": total_tasks,
        "tasks_by_status": tasks_by_status,
        "total_clients": len(store["clients"]),
        "total_projects": len(store["projects"]),
        "tasks_completed_this_week": tasks_completed_this_week,
        "tasks_due_today": 0,
    }


def get_recent_activity(store: dict[str, Any], user_id: str, limit: int = 10) -> dict:
    activities = list(store["activities"].values())
    activities.sort(key=lambda x: x.get("timestamp", datetime.min), reverse=True)
    return {"activities": activities[:limit]}


def get_marketplace_items(
    store: dict[str, Any],
    search: Optional[str] = None,
    category: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["marketplace_items"].values())

    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("name", "").lower()
            or search_lower in str(i.get("short_description", "")).lower()
        ]

    if category:
        items = [i for i in items if i.get("category") == category]

    reverse = order == "desc"
    items.sort(key=lambda x: x.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


def download_marketplace_item(store: dict[str, Any], item_id: str, user_id: str) -> Optional[dict]:
    item = store["marketplace_items"].get(item_id)
    if not item:
        return None

    item["downloads"] = item.get("downloads", 0) + 1

    create_activity(
        store,
        user_id,
        "status_changed",
        f"Downloaded marketplace item '{item['name']}'",
        "task",
        item_id,
    )

    return {
        "download_url": item.get("download_url", f"/downloads/{item_id}"),
        "item_id": item["id"],
        "filename": f"{item['name'].lower().replace(' ', '-')}.zip",
    }


def get_favorites(
    store: dict[str, Any],
    user_id: str,
    entity_type: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    favorites = [f for f in store["favorites"].values() if f.get("user_id") == user_id]

    if entity_type:
        favorites = [f for f in favorites if f.get("entity_type") == entity_type]

    result = []
    for fav in favorites:
        entity_name = ""
        entity_description = None

        if fav["entity_type"] == "project":
            entity = store["projects"].get(fav["entity_id"])
            if entity:
                entity_name = entity.get("project_name", "")
                entity_description = entity.get("description")
        elif fav["entity_type"] == "client":
            entity = store["clients"].get(fav["entity_id"])
            if entity:
                entity_name = entity.get("client_name", "")
                entity_description = entity.get("description")
        elif fav["entity_type"] == "marketplace_item":
            entity = store["marketplace_items"].get(fav["entity_id"])
            if entity:
                entity_name = entity.get("name", "")
                entity_description = entity.get("short_description")

        result.append({
            "id": fav["id"],
            "entity_type": fav["entity_type"],
            "entity_id": fav["entity_id"],
            "entity_name": entity_name,
            "entity_description": entity_description,
            "created_at": fav["created_at"],
        })

    total = len(result)
    start = (page - 1) * page_size
    paginated = result[start : start + page_size]

    return {
        "favorites": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def add_favorite(store: dict[str, Any], user_id: str, data: FavoriteCreateRequest) -> Optional[dict]:
    # Validate entity exists
    if data.entity_type == "project":
        if data.entity_id not in store["projects"]:
            return None
    elif data.entity_type == "client":
        if data.entity_id not in store["clients"]:
            return None
    elif data.entity_type == "marketplace_item":
        if data.entity_id not in store["marketplace_items"]:
            return None

    # Check for duplicate
    for fav in store["favorites"].values():
        if (
            fav.get("user_id") == user_id
            and fav.get("entity_type") == data.entity_type
            and fav.get("entity_id") == data.entity_id
        ):
            return "duplicate"

    fav_id = str(uuid.uuid4())
    now = datetime.utcnow()

    favorite = {
        "id": fav_id,
        "user_id": user_id,
        "entity_type": data.entity_type,
        "entity_id": data.entity_id,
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


def get_current_user(store: dict[str, Any], user_id: str) -> dict:
    user = store["users"].get(user_id)
    if user:
        return user

    # Return default user
    return {
        "id": user_id,
        "user_name": "Demo User",
        "email": "demo@example.com",
        "role": "Developer",
        "avatar_url": None,
        "created_at": datetime.utcnow(),
    }


def get_chats(store: dict[str, Any], user_id: str, limit: int = 10) -> dict:
    chats = [c for c in store["chats"].values() if c.get("user_id") == user_id and not c.get("is_archived")]
    chats.sort(key=lambda x: x.get("last_message_at") or x.get("created_at") or datetime.min, reverse=True)
    return {"chats": chats[:limit]}


def create_chat(store: dict[str, Any], user_id: str, data: ChatCreateRequest) -> dict:
    chat_id = str(uuid.uuid4())
    now = datetime.utcnow()

    chat = {
        "id": chat_id,
        "title": data.title or "New Chat",
        "user_id": user_id,
        "is_archived": False,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][chat_id] = chat
    return chat


def archive_chat(store: dict[str, Any], chat_id: str, user_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None

    chat["is_archived"] = True
    chat["updated_at"] = datetime.utcnow()
    return chat


def create_activity(
    store: dict[str, Any],
    user_id: str,
    activity_type: str,
    description: str,
    entity_type: str,
    entity_id: str,
) -> dict:
    activity_id = str(uuid.uuid4())
    now = datetime.utcnow()

    activity = {
        "id": activity_id,
        "user_id": user_id,
        "activity_type": activity_type,
        "description": description,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "timestamp": now,
    }
    store["activities"][activity_id] = activity
    return activity


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()

    if store["users"]:
        return

    now = datetime.utcnow()

    # Create users
    user1_id = "00000000-0000-0000-0000-000000000001"
    store["users"][user1_id] = {
        "id": user1_id,
        "user_name": "John Smith",
        "email": "john.smith@company.com",
        "role": "Senior Developer",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }

    user2_id = str(uuid.uuid4())
    store["users"][user2_id] = {
        "id": user2_id,
        "user_name": "Sarah Johnson",
        "email": "sarah.johnson@company.com",
        "role": "Project Manager",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }

    # Create clients
    client1_id = str(uuid.uuid4())
    store["clients"][client1_id] = {
        "id": client1_id,
        "client_name": "Acme Corporation",
        "description": "Global manufacturing and technology company",
        "created_at": now - timedelta(days=90),
        "updated_at": now,
    }

    client2_id = str(uuid.uuid4())
    store["clients"][client2_id] = {
        "id": client2_id,
        "client_name": "TechStart Inc",
        "description": "Innovative startup in fintech space",
        "created_at": now - timedelta(days=60),
        "updated_at": now,
    }

    client3_id = str(uuid.uuid4())
    store["clients"][client3_id] = {
        "id": client3_id,
        "client_name": "Global Retail Partners",
        "description": "International retail chain with e-commerce presence",
        "created_at": now - timedelta(days=30),
        "updated_at": now,
    }

    # Create projects
    project1_id = str(uuid.uuid4())
    store["projects"][project1_id] = {
        "id": project1_id,
        "project_name": "ERP System Migration",
        "description": "Migrate legacy ERP to cloud-based solution",
        "client_id": client1_id,
        "status": "Active",
        "created_at": now - timedelta(days=60),
        "updated_at": now,
    }

    project2_id = str(uuid.uuid4())
    store["projects"][project2_id] = {
        "id": project2_id,
        "project_name": "Mobile Payment Platform",
        "description": "Build secure mobile payment processing system",
        "client_id": client2_id,
        "status": "Active",
        "created_at": now - timedelta(days=45),
        "updated_at": now,
    }

    project3_id = str(uuid.uuid4())
    store["projects"][project3_id] = {
        "id": project3_id,
        "project_name": "E-commerce Redesign",
        "description": "Complete redesign of online shopping experience",
        "client_id": client3_id,
        "status": "Active",
        "created_at": now - timedelta(days=20),
        "updated_at": now,
    }

    project4_id = str(uuid.uuid4())
    store["projects"][project4_id] = {
        "id": project4_id,
        "project_name": "Data Analytics Dashboard",
        "description": "Real-time analytics dashboard for business intelligence",
        "client_id": client1_id,
        "status": "On Hold",
        "created_at": now - timedelta(days=100),
        "updated_at": now - timedelta(days=30),
    }

    # Create steps
    step1_id = str(uuid.uuid4())
    store["steps"][step1_id] = {
        "id": step1_id,
        "step_name": "Requirements Gathering",
        "phase_name": "Discovery",
        "project_id": project1_id,
        "order_index": 1,
        "created_at": now - timedelta(days=55),
        "updated_at": now,
    }

    step2_id = str(uuid.uuid4())
    store["steps"][step2_id] = {
        "id": step2_id,
        "step_name": "System Design",
        "phase_name": "Design",
        "project_id": project1_id,
        "order_index": 2,
        "created_at": now - timedelta(days=50),
        "updated_at": now,
    }

    step3_id = str(uuid.uuid4())
    store["steps"][step3_id] = {
        "id": step3_id,
        "step_name": "API Development",
        "phase_name": "Development",
        "project_id": project2_id,
        "order_index": 1,
        "created_at": now - timedelta(days=40),
        "updated_at": now,
    }

    step4_id = str(uuid.uuid4())
    store["steps"][step4_id] = {
        "id": step4_id,
        "step_name": "Security Audit",
        "phase_name": "Testing",
        "project_id": project2_id,
        "order_index": 2,
        "created_at": now - timedelta(days=30),
        "updated_at": now,
    }

    step5_id = str(uuid.uuid4())
    store["steps"][step5_id] = {
        "id": step5_id,
        "step_name": "UI/UX Design",
        "phase_name": "Design",
        "project_id": project3_id,
        "order_index": 1,
        "created_at": now - timedelta(days=15),
        "updated_at": now,
    }

    # Create tasks
    task1_id = str(uuid.uuid4())
    store["tasks"][task1_id] = {
        "id": task1_id,
        "task_name": "Stakeholder Interviews",
        "description": "Conduct interviews with key stakeholders",
        "status": "Review",
        "step_id": step1_id,
        "assigned_user_id": user1_id,
        "created_at": now - timedelta(days=50),
        "updated_at": now - timedelta(days=5),
    }

    task2_id = str(uuid.uuid4())
    store["tasks"][task2_id] = {
        "id": task2_id,
        "task_name": "Document Current Processes",
        "description": "Map existing business processes",
        "status": "Completed",
        "step_id": step1_id,
        "assigned_user_id": user1_id,
        "created_at": now - timedelta(days=48),
        "updated_at": now - timedelta(days=10),
    }

    task3_id = str(uuid.uuid4())
    store["tasks"][task3_id] = {
        "id": task3_id,
        "task_name": "Architecture Review",
        "description": "Review and approve system architecture",
        "status": "Approval",
        "step_id": step2_id,
        "assigned_user_id": user1_id,
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=2),
    }

    task4_id = str(uuid.uuid4())
    store["tasks"][task4_id] = {
        "id": task4_id,
        "task_name": "Payment Gateway Integration",
        "description": "Integrate with payment processing APIs",
        "status": "Input Required",
        "step_id": step3_id,
        "assigned_user_id": user1_id,
        "created_at": now - timedelta(days=35),
        "updated_at": now - timedelta(days=1),
    }

    task5_id = str(uuid.uuid4())
    store["tasks"][task5_id] = {
        "id": task5_id,
        "task_name": "Penetration Testing",
        "description": "Conduct security penetration tests",
        "status": "Review",
        "step_id": step4_id,
        "assigned_user_id": user1_id,
        "created_at": now - timedelta(days=25),
        "updated_at": now,
    }

    task6_id = str(uuid.uuid4())
    store["tasks"][task6_id] = {
        "id": task6_id,
        "task_name": "Wireframe Creation",
        "description": "Create wireframes for key user flows",
        "status": "Review",
        "step_id": step5_id,
        "assigned_user_id": user1_id,
        "created_at": now - timedelta(days=10),
        "updated_at": now,
    }

    # Create marketplace items
    mp1_id = str(uuid.uuid4())
    store["marketplace_items"][mp1_id] = {
        "id": mp1_id,
        "name": "React Component Library",
        "short_description": "Pre-built React components for enterprise apps",
        "description": "A comprehensive library of reusable React components including forms, tables, charts, and navigation elements. Fully customizable and accessible.",
        "category": "Template",
        "downloads": 1250,
        "rating": 4.8,
        "author": "Enterprise UI Team",
        "version": "2.1.0",
        "tags": ["react", "components", "ui", "enterprise"],
        "thumbnail_url": None,
        "download_url": "/downloads/react-component-library",
        "created_at": now - timedelta(days=180),
        "updated_at": now - timedelta(days=10),
    }

    mp2_id = str(uuid.uuid4())
    store["marketplace_items"][mp2_id] = {
        "id": mp2_id,
        "name": "CI/CD Pipeline Template",
        "short_description": "Production-ready CI/CD configuration",
        "description": "Complete CI/CD pipeline configuration for GitHub Actions including testing, building, and deployment stages with security scanning.",
        "category": "Tool",
        "downloads": 890,
        "rating": 4.6,
        "author": "DevOps Center of Excellence",
        "version": "1.5.0",
        "tags": ["cicd", "devops", "github", "automation"],
        "thumbnail_url": None,
        "download_url": "/downloads/cicd-pipeline",
        "created_at": now - timedelta(days=120),
        "updated_at": now - timedelta(days=5),
    }

    mp3_id = str(uuid.uuid4())
    store["marketplace_items"][mp3_id] = {
        "id": mp3_id,
        "name": "API Documentation Generator",
        "short_description": "Auto-generate API docs from code",
        "description": "Automatically generate beautiful API documentation from your OpenAPI specifications with interactive examples and code snippets.",
        "category": "Accelerator",
        "downloads": 567,
        "rating": 4.5,
        "author": "API Team",
        "version": "3.0.0",
        "tags": ["api", "documentation", "openapi", "swagger"],
        "thumbnail_url": None,
        "download_url": "/downloads/api-doc-generator",
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=15),
    }

    mp4_id = str(uuid.uuid4())
    store["marketplace_items"][mp4_id] = {
        "id": mp4_id,
        "name": "Microservices Starter Kit",
        "short_description": "Complete microservices architecture template",
        "description": "A production-ready microservices starter kit with service discovery, API gateway, distributed tracing, and monitoring built-in.",
        "category": "Framework",
        "downloads": 423,
        "rating": 4.9,
        "author": "Architecture Team",
        "version": "1.0.0",
        "tags": ["microservices", "kubernetes", "docker", "architecture"],
        "thumbnail_url": None,
        "download_url": "/downloads/microservices-starter",
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=3),
    }

    mp5_id = str(uuid.uuid4())
    store["marketplace_items"][mp5_id] = {
        "id": mp5_id,
        "name": "Security Best Practices Guide",
        "short_description": "Comprehensive security guidelines",
        "description": "Detailed documentation on security best practices for application development including authentication, authorization, and data protection.",
        "category": "Documentation",
        "downloads": 1100,
        "rating": 4.7,
        "author": "Security Team",
        "version": "2.0.0",
        "tags": ["security", "best-practices", "compliance", "guidelines"],
        "thumbnail_url": None,
        "download_url": "/downloads/security-guide",
        "created_at": now - timedelta(days=200),
        "updated_at": now - timedelta(days=20),
    }

    # Create activities
    activity1_id = str(uuid.uuid4())
    store["activities"][activity1_id] = {
        "id": activity1_id,
        "user_id": user1_id,
        "activity_type": "task_completed",
        "description": "Task 'Document Current Processes' marked as completed",
        "entity_type": "task",
        "entity_id": task2_id,
        "timestamp": now - timedelta(days=10),
    }

    activity2_id = str(uuid.uuid4())
    store["activities"][activity2_id] = {
        "id": activity2_id,
        "user_id": user1_id,
        "activity_type": "project_created",
        "description": "Project 'E-commerce Redesign' created",
        "entity_type": "project",
        "entity_id": project3_id,
        "timestamp": now - timedelta(days=20),
    }

    activity3_id = str(uuid.uuid4())
    store["activities"][activity3_id] = {
        "id": activity3_id,
        "user_id": user1_id,
        "activity_type": "status_changed",
        "description": "Task 'Architecture Review' status changed to Approval",
        "entity_type": "task",
        "entity_id": task3_id,
        "timestamp": now - timedelta(days=2),
    }

    activity4_id = str(uuid.uuid4())
    store["activities"][activity4_id] = {
        "id": activity4_id,
        "user_id": user1_id,
        "activity_type": "task_assigned",
        "description": "Task 'Penetration Testing' assigned to John Smith",
        "entity_type": "task",
        "entity_id": task5_id,
        "timestamp": now - timedelta(days=1),
    }

    # Create chats
    chat1_id = str(uuid.uuid4())
    store["chats"][chat1_id] = {
        "id": chat1_id,
        "title": "Project Status Discussion",
        "user_id": user1_id,
        "is_archived": False,
        "last_message_at": now - timedelta(hours=2),
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(hours=2),
    }

    chat2_id = str(uuid.uuid4())
    store["chats"][chat2_id] = {
        "id": chat2_id,
        "title": "Technical Architecture Review",
        "user_id": user1_id,
        "is_archived": False,
        "last_message_at": now - timedelta(hours=12),
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(hours=12),
    }

    chat3_id = str(uuid.uuid4())
    store["chats"][chat3_id] = {
        "id": chat3_id,
        "title": "Sprint Planning",
        "user_id": user1_id,
        "is_archived": True,
        "last_message_at": now - timedelta(days=7),
        "created_at": now - timedelta(days=14),
        "updated_at": now - timedelta(days=7),
    }

    # Create favorites
    fav1_id = str(uuid.uuid4())
    store["favorites"][fav1_id] = {
        "id": fav1_id,
        "user_id": user1_id,
        "entity_type": "project",
        "entity_id": project1_id,
        "created_at": now - timedelta(days=30),
    }

    fav2_id = str(uuid.uuid4())
    store["favorites"][fav2_id] = {
        "id": fav2_id,
        "user_id": user1_id,
        "entity_type": "marketplace_item",
        "entity_id": mp1_id,
        "created_at": now - timedelta(days=25),
    }

    fav3_id = str(uuid.uuid4())
    store["favorites"][fav3_id] = {
        "id": fav3_id,
        "user_id": user1_id,
        "entity_type": "client",
        "entity_id": client1_id,
        "created_at": now - timedelta(days=20),
    }