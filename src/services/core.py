import uuid
from datetime import datetime, timedelta
from typing import Any, Optional
import csv
import io

from src.schemas import (
    ClientCreate, ClientUpdate,
    ProjectCreate, ProjectUpdate,
    TaskStatusUpdate,
    FavoriteCreate,
)


# ============== Client Functions ==============

def create_client(store: dict[str, Any], data: ClientCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record_id] = record
    return _enrich_client(store, record)


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    record = store["clients"].get(client_id)
    if not record:
        return None
    return _enrich_client(store, record)


def get_clients(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 50) -> dict:
    items = list(store["clients"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    items.sort(key=lambda i: i.get("name", "").lower())
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_client(store, c) for c in paginated]
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdate) -> Optional[dict]:
    record = store["clients"].get(client_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_client(store, record)


def delete_client(store: dict[str, Any], client_id: str) -> bool:
    if client_id not in store["clients"]:
        return False
    
    # Cascade delete projects
    projects_to_delete = [p["id"] for p in store["projects"].values() if p.get("client_id") == client_id]
    for pid in projects_to_delete:
        delete_project(store, pid)
    
    del store["clients"][client_id]
    return True


def _enrich_client(store: dict[str, Any], client: dict) -> dict:
    project_count = sum(1 for p in store["projects"].values() if p.get("client_id") == client["id"])
    return {**client, "project_count": project_count}


# ============== Project Functions ==============

def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "client_id": data.client_id,
        "description": data.description,
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    
    # Log activity
    _create_activity(store, "project_created", f"Project '{data.name}' was created", "project", record_id, data.name)
    
    return _enrich_project(store, record)


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    return _enrich_project(store, record)


def get_projects(store: dict[str, Any], search: str = None, client_id: list[str] = None,
                 status: list[str] = None, sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 10) -> dict:
    items = list(store["projects"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or
                 search_lower in (i.get("description") or "").lower()]
    
    if client_id:
        items = [i for i in items if i.get("client_id") in client_id]
    
    if status:
        items = [i for i in items if i.get("status") in status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_project(store, p) for p in paginated]
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    
    old_status = record.get("status")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Log activity if archived
    if data.status == "archived" and old_status != "archived":
        _create_activity(store, "project_archived", f"Project '{record['name']}' was archived",
                        "project", project_id, record["name"])
    
    return _enrich_project(store, record)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    
    # Cascade delete steps
    steps_to_delete = [s["id"] for s in store["steps"].values() if s.get("project_id") == project_id]
    for sid in steps_to_delete:
        _delete_step(store, sid)
    
    # Delete related tasks
    tasks_to_delete = [t["id"] for t in store["tasks"].values() if t.get("project_id") == project_id]
    for tid in tasks_to_delete:
        del store["tasks"][tid]
    
    # Delete related favorites
    favs_to_delete = [f["id"] for f in store["favorites"].values()
                      if f.get("item_type") == "project" and f.get("item_id") == project_id]
    for fid in favs_to_delete:
        del store["favorites"][fid]
    
    del store["projects"][project_id]
    return True


def archive_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    
    record["status"] = "archived"
    record["updated_at"] = datetime.utcnow()
    
    _create_activity(store, "project_archived", f"Project '{record['name']}' was archived",
                    "project", project_id, record["name"])
    
    return _enrich_project(store, record)


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    client = store["clients"].get(project.get("client_id"), {})
    client_name = client.get("name", "Unknown")
    
    task_count = sum(1 for t in store["tasks"].values() if t.get("project_id") == project["id"])
    
    is_favorited = any(
        f.get("item_type") == "project" and f.get("item_id") == project["id"]
        for f in store["favorites"].values()
    )
    
    return {
        **project,
        "client_name": client_name,
        "task_count": task_count,
        "is_favorited": is_favorited,
    }


# ============== Step Functions (internal) ==============

def _create_step(store: dict[str, Any], project_id: str, name: str, order_index: int) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "project_id": project_id,
        "name": name,
        "order_index": order_index,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][record_id] = record
    return record


def _delete_step(store: dict[str, Any], step_id: str) -> bool:
    if step_id not in store["steps"]:
        return False
    
    # Delete related tasks
    tasks_to_delete = [t["id"] for t in store["tasks"].values() if t.get("step_id") == step_id]
    for tid in tasks_to_delete:
        del store["tasks"][tid]
    
    del store["steps"][step_id]
    return True


# ============== Task Functions ==============

def _create_task(store: dict[str, Any], client_id: str, project_id: str, step_id: str,
                 step_name: str, task_type: str) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "client_id": client_id,
        "project_id": project_id,
        "step_id": step_id,
        "step_name": step_name,
        "task_type": task_type,
        "status": "pending",
        "assigned_at": now,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][record_id] = record
    
    # Log activity
    _create_activity(store, "task_assigned", f"Task '{step_name}' was assigned",
                    "task", record_id, step_name)
    
    return record


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    return _enrich_task(store, record)


def get_tasks(store: dict[str, Any], search: str = None, client_id: list[str] = None,
              project_id: list[str] = None, task_type: list[str] = None, status: str = None,
              sort_by: str = "assigned_at", order: str = "desc",
              page: int = 1, page_size: int = 10) -> dict:
    items = list(store["tasks"].values())
    
    # Enrich all tasks first for search
    enriched_items = [_enrich_task(store, t) for t in items]
    
    if search:
        search_lower = search.lower()
        enriched_items = [i for i in enriched_items if
                         search_lower in i.get("client_name", "").lower() or
                         search_lower in i.get("project_name", "").lower() or
                         search_lower in i.get("step_name", "").lower() or
                         search_lower in i.get("task_type", "").lower()]
    
    if client_id:
        enriched_items = [i for i in enriched_items if i.get("client_id") in client_id]
    
    if project_id:
        enriched_items = [i for i in enriched_items if i.get("project_id") in project_id]
    
    if task_type:
        enriched_items = [i for i in enriched_items if i.get("task_type") in task_type]
    
    if status:
        enriched_items = [i for i in enriched_items if i.get("status") == status]
    
    reverse = (order == "desc")
    enriched_items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(enriched_items)
    start = (page - 1) * page_size
    paginated = enriched_items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def update_task_status(store: dict[str, Any], task_id: str, data: TaskStatusUpdate) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    
    record["status"] = data.status
    record["updated_at"] = datetime.utcnow()
    
    if data.status == "completed":
        record["completed_at"] = datetime.utcnow()
        _create_activity(store, "task_completed", f"Task '{record['step_name']}' was completed",
                        "task", task_id, record["step_name"])
    else:
        record["completed_at"] = None
    
    return _enrich_task(store, record)


def get_tasks_grouped(store: dict[str, Any], search: str = None, client_id: list[str] = None,
                      project_id: list[str] = None, task_type: list[str] = None) -> dict:
    items = list(store["tasks"].values())
    enriched_items = [_enrich_task(store, t) for t in items]
    
    if search:
        search_lower = search.lower()
        enriched_items = [i for i in enriched_items if
                         search_lower in i.get("client_name", "").lower() or
                         search_lower in i.get("project_name", "").lower() or
                         search_lower in i.get("step_name", "").lower() or
                         search_lower in i.get("task_type", "").lower()]
    
    if client_id:
        enriched_items = [i for i in enriched_items if i.get("client_id") in client_id]
    
    if project_id:
        enriched_items = [i for i in enriched_items if i.get("project_id") in project_id]
    
    if task_type:
        enriched_items = [i for i in enriched_items if i.get("task_type") in task_type]
    
    # Group by client > project
    client_groups: dict[str, dict] = {}
    
    for task in enriched_items:
        cid = task["client_id"]
        pid = task["project_id"]
        
        if cid not in client_groups:
            client_groups[cid] = {
                "client_id": cid,
                "client_name": task["client_name"],
                "projects": {},
            }
        
        if pid not in client_groups[cid]["projects"]:
            client_groups[cid]["projects"][pid] = {
                "project_id": pid,
                "project_name": task["project_name"],
                "tasks": [],
                "steps": set(),
            }
        
        client_groups[cid]["projects"][pid]["tasks"].append(task)
        client_groups[cid]["projects"][pid]["steps"].add(task["step_id"])
    
    # Build response
    clients = []
    for cg in client_groups.values():
        projects = []
        for pg in cg["projects"].values():
            projects.append({
                "project_id": pg["project_id"],
                "project_name": pg["project_name"],
                "step_count": len(pg["steps"]),
                "task_count": len(pg["tasks"]),
                "tasks": pg["tasks"],
            })
        
        clients.append({
            "client_id": cg["client_id"],
            "client_name": cg["client_name"],
            "project_count": len(projects),
            "task_count": sum(p["task_count"] for p in projects),
            "projects": projects,
        })
    
    return {
        "clients": clients,
        "total_tasks": len(enriched_items),
        "total_clients": len(clients),
    }


def export_tasks(store: dict[str, Any], search: str = None, client_id: list[str] = None,
                 project_id: list[str] = None, task_type: list[str] = None,
                 status: str = None) -> str:
    items = list(store["tasks"].values())
    enriched_items = [_enrich_task(store, t) for t in items]
    
    if search:
        search_lower = search.lower()
        enriched_items = [i for i in enriched_items if
                         search_lower in i.get("client_name", "").lower() or
                         search_lower in i.get("project_name", "").lower() or
                         search_lower in i.get("step_name", "").lower() or
                         search_lower in i.get("task_type", "").lower()]
    
    if client_id:
        enriched_items = [i for i in enriched_items if i.get("client_id") in client_id]
    
    if project_id:
        enriched_items = [i for i in enriched_items if i.get("project_id") in project_id]
    
    if task_type:
        enriched_items = [i for i in enriched_items if i.get("task_type") in task_type]
    
    if status:
        enriched_items = [i for i in enriched_items if i.get("status") == status]
    
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Client", "Project", "Step", "Task Type", "Status", "Assigned Date"])
    
    for task in enriched_items:
        assigned_at = task.get("assigned_at")
        if isinstance(assigned_at, datetime):
            assigned_str = assigned_at.strftime("%Y-%m-%d %H:%M:%S")
        else:
            assigned_str = str(assigned_at) if assigned_at else ""
        
        writer.writerow([
            task.get("client_name", ""),
            task.get("project_name", ""),
            task.get("step_name", ""),
            task.get("task_type", ""),
            task.get("status", ""),
            assigned_str,
        ])
    
    return output.getvalue()


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    client = store["clients"].get(task.get("client_id"), {})
    project = store["projects"].get(task.get("project_id"), {})
    
    return {
        **task,
        "client_name": client.get("name", "Unknown"),
        "project_name": project.get("name", "Unknown"),
    }


# ============== Marketplace Functions ==============

def _create_marketplace_item(store: dict[str, Any], name: str, description: str,
                              category: str, tags: list[str], popularity: int) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": name,
        "description": description,
        "category": category,
        "tags": tags,
        "popularity": popularity,
        "created_at": now,
        "updated_at": now,
    }
    store["marketplace_items"][record_id] = record
    return record


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    record = store["marketplace_items"].get(item_id)
    if not record:
        return None
    return _enrich_marketplace_item(store, record)


def get_marketplace_items(store: dict[str, Any], search: str = None, category: list[str] = None,
                          tag: str = None, sort_by: str = "popularity", order: str = "desc",
                          page: int = 1, page_size: int = 12) -> dict:
    items = list(store["marketplace_items"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or
                 search_lower in (i.get("description") or "").lower()]
    
    if category:
        items = [i for i in items if i.get("category") in category]
    
    if tag:
        tag_lower = tag.lower()
        items = [i for i in items if any(tag_lower in t.lower() for t in i.get("tags", []))]
    
    reverse = (order == "desc")
    if sort_by == "popularity":
        items.sort(key=lambda i: i.get("popularity", 0), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_marketplace_item(store, m) for m in paginated]
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def _enrich_marketplace_item(store: dict[str, Any], item: dict) -> dict:
    is_favorited = any(
        f.get("item_type") == "marketplace_item" and f.get("item_id") == item["id"]
        for f in store["favorites"].values()
    )
    return {**item, "is_favorited": is_favorited}


# ============== Favorite Functions ==============

def get_favorites(store: dict[str, Any], item_type: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["favorites"].values())
    
    if item_type:
        items = [i for i in items if i.get("item_type") == item_type]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_favorite(store, f) for f in paginated]
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def add_favorite(store: dict[str, Any], data: FavoriteCreate) -> Optional[dict]:
    # Check if item exists
    if data.item_type == "project":
        if data.item_id not in store["projects"]:
            return None
    elif data.item_type == "marketplace_item":
        if data.item_id not in store["marketplace_items"]:
            return None
    
    # Check for duplicates
    for fav in store["favorites"].values():
        if fav.get("item_type") == data.item_type and fav.get("item_id") == data.item_id:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "item_type": data.item_type,
        "item_id": data.item_id,
        "created_at": now,
    }
    store["favorites"][record_id] = record
    return _enrich_favorite(store, record)


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


def _enrich_favorite(store: dict[str, Any], favorite: dict) -> dict:
    item_name = "Unknown"
    if favorite.get("item_type") == "project":
        project = store["projects"].get(favorite.get("item_id"), {})
        item_name = project.get("name", "Unknown")
    elif favorite.get("item_type") == "marketplace_item":
        item = store["marketplace_items"].get(favorite.get("item_id"), {})
        item_name = item.get("name", "Unknown")
    
    return {**favorite, "item_name": item_name}


# ============== Activity Functions ==============

def _create_activity(store: dict[str, Any], activity_type: str, description: str,
                     entity_type: str, entity_id: str, entity_name: str) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "activity_type": activity_type,
        "description": description,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "entity_name": entity_name,
        "created_at": now,
    }
    store["activities"][record_id] = record
    return record


def get_recent_activity(store: dict[str, Any], limit: int = 10) -> dict:
    items = list(store["activities"].values())
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    return {"items": items[:limit]}


# ============== Dashboard Functions ==============

def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    projects = list(store["projects"].values())
    clients = list(store["clients"].values())
    
    total_tasks = len(tasks)
    pending_tasks = sum(1 for t in tasks if t.get("status") == "pending")
    completed_tasks = sum(1 for t in tasks if t.get("status") == "completed")
    
    tasks_by_type = {
        "Review": 0,
        "Approval": 0,
        "Input Required": 0,
    }
    for task in tasks:
        tt = task.get("task_type")
        if tt in tasks_by_type:
            tasks_by_type[tt] += 1
    
    active_projects = sum(1 for p in projects if p.get("status") == "active")
    total_clients = len(clients)
    
    return {
        "total_tasks": total_tasks,
        "pending_tasks": pending_tasks,
        "completed_tasks": completed_tasks,
        "tasks_by_type": tasks_by_type,
        "active_projects": active_projects,
        "total_clients": total_clients,
    }


# ============== Filter Options ==============

def get_filter_options(store: dict[str, Any]) -> dict:
    clients = [{"id": c["id"], "name": c["name"]} for c in store["clients"].values()]
    clients.sort(key=lambda c: c["name"].lower())
    
    projects = [{"id": p["id"], "name": p["name"], "client_id": p["client_id"]}
                for p in store["projects"].values()]
    projects.sort(key=lambda p: p["name"].lower())
    
    task_types = ["Review", "Approval", "Input Required"]
    
    return {
        "clients": clients,
        "projects": projects,
        "task_types": task_types,
    }


# ============== Seed Data ==============

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store["clients"]:
        return  # Already seeded
    
    now = datetime.utcnow()
    
    # Create Clients
    client1_id = str(uuid.uuid4())
    store["clients"][client1_id] = {
        "id": client1_id, "name": "Acme Corporation",
        "created_at": now - timedelta(days=30), "updated_at": now - timedelta(days=30)
    }
    
    client2_id = str(uuid.uuid4())
    store["clients"][client2_id] = {
        "id": client2_id, "name": "Global Tech Solutions",
        "created_at": now - timedelta(days=25), "updated_at": now - timedelta(days=25)
    }
    
    client3_id = str(uuid.uuid4())
    store["clients"][client3_id] = {
        "id": client3_id, "name": "Pinnacle Industries",
        "created_at": now - timedelta(days=20), "updated_at": now - timedelta(days=20)
    }
    
    # Create Projects
    project1_id = str(uuid.uuid4())
    store["projects"][project1_id] = {
        "id": project1_id, "client_id": client1_id, "name": "Website Redesign",
        "description": "Complete redesign of corporate website with modern UI/UX",
        "status": "active", "created_at": now - timedelta(days=28), "updated_at": now - timedelta(days=5)
    }
    
    project2_id = str(uuid.uuid4())
    store["projects"][project2_id] = {
        "id": project2_id, "client_id": client1_id, "name": "Mobile App Development",
        "description": "Native iOS and Android application for customer engagement",
        "status": "active", "created_at": now - timedelta(days=20), "updated_at": now - timedelta(days=2)
    }
    
    project3_id = str(uuid.uuid4())
    store["projects"][project3_id] = {
        "id": project3_id, "client_id": client2_id, "name": "Data Analytics Platform",
        "description": "Business intelligence dashboard with real-time analytics",
        "status": "active", "created_at": now - timedelta(days=15), "updated_at": now - timedelta(days=1)
    }
    
    project4_id = str(uuid.uuid4())
    store["projects"][project4_id] = {
        "id": project4_id, "client_id": client3_id, "name": "ERP Integration",
        "description": "Integration of legacy systems with new ERP solution",
        "status": "completed", "created_at": now - timedelta(days=60), "updated_at": now - timedelta(days=10)
    }
    
    # Create Steps
    step1_id = str(uuid.uuid4())
    store["steps"][step1_id] = {
        "id": step1_id, "project_id": project1_id, "name": "Design Review",
        "order_index": 0, "created_at": now - timedelta(days=28), "updated_at": now - timedelta(days=28)
    }
    
    step2_id = str(uuid.uuid4())
    store["steps"][step2_id] = {
        "id": step2_id, "project_id": project1_id, "name": "Content Approval",
        "order_index": 1, "created_at": now - timedelta(days=28), "updated_at": now - timedelta(days=28)
    }
    
    step3_id = str(uuid.uuid4())
    store["steps"][step3_id] = {
        "id": step3_id, "project_id": project2_id, "name": "Wireframe Review",
        "order_index": 0, "created_at": now - timedelta(days=20), "updated_at": now - timedelta(days=20)
    }
    
    step4_id = str(uuid.uuid4())
    store["steps"][step4_id] = {
        "id": step4_id, "project_id": project3_id, "name": "Requirements Gathering",
        "order_index": 0, "created_at": now - timedelta(days=15), "updated_at": now - timedelta(days=15)
    }
    
    step5_id = str(uuid.uuid4())
    store["steps"][step5_id] = {
        "id": step5_id, "project_id": project3_id, "name": "Dashboard Design",
        "order_index": 1, "created_at": now - timedelta(days=15), "updated_at": now - timedelta(days=15)
    }
    
    # Create Tasks
    task1_id = str(uuid.uuid4())
    store["tasks"][task1_id] = {
        "id": task1_id, "client_id": client1_id, "project_id": project1_id,
        "step_id": step1_id, "step_name": "Design Review", "task_type": "Review",
        "status": "pending", "assigned_at": now - timedelta(days=5),
        "completed_at": None, "created_at": now - timedelta(days=5), "updated_at": now - timedelta(days=5)
    }
    
    task2_id = str(uuid.uuid4())
    store["tasks"][task2_id] = {
        "id": task2_id, "client_id": client1_id, "project_id": project1_id,
        "step_id": step2_id, "step_name": "Content Approval", "task_type": "Approval",
        "status": "pending", "assigned_at": now - timedelta(days=3),
        "completed_at": None, "created_at": now - timedelta(days=3), "updated_at": now - timedelta(days=3)
    }
    
    task3_id = str(uuid.uuid4())
    store["tasks"][task3_id] = {
        "id": task3_id, "client_id": client1_id, "project_id": project2_id,
        "step_id": step3_id, "step_name": "Wireframe Review", "task_type": "Review",
        "status": "completed", "assigned_at": now - timedelta(days=10),
        "completed_at": now - timedelta(days=2), "created_at": now - timedelta(days=10), "updated_at": now - timedelta(days=2)
    }
    
    task4_id = str(uuid.uuid4())
    store["tasks"][task4_id] = {
        "id": task4_id, "client_id": client2_id, "project_id": project3_id,
        "step_id": step4_id, "step_name": "Requirements Gathering", "task_type": "Input Required",
        "status": "pending", "assigned_at": now - timedelta(days=7),
        "completed_at": None, "created_at": now - timedelta(days=7), "updated_at": now - timedelta(days=7)
    }
    
    task5_id = str(uuid.uuid4())
    store["tasks"][task5_id] = {
        "id": task5_id, "client_id": client2_id, "project_id": project3_id,
        "step_id": step5_id, "step_name": "Dashboard Design", "task_type": "Review",
        "status": "pending", "assigned_at": now - timedelta(days=1),
        "completed_at": None, "created_at": now - timedelta(days=1), "updated_at": now - timedelta(days=1)
    }
    
    # Create Marketplace Items
    mp1_id = str(uuid.uuid4())
    store["marketplace_items"][mp1_id] = {
        "id": mp1_id, "name": "Project Kickoff Template",
        "description": "Comprehensive template for starting new projects with all required documentation",
        "category": "template", "tags": ["project management", "onboarding", "documentation"],
        "popularity": 245, "created_at": now - timedelta(days=90), "updated_at": now - timedelta(days=5)
    }
    
    mp2_id = str(uuid.uuid4())
    store["marketplace_items"][mp2_id] = {
        "id": mp2_id, "name": "Agile Sprint Accelerator",
        "description": "Pre-configured sprint board with automated workflows and reporting",
        "category": "accelerator", "tags": ["agile", "scrum", "automation"],
        "popularity": 189, "created_at": now - timedelta(days=60), "updated_at": now - timedelta(days=10)
    }
    
    mp3_id = str(uuid.uuid4())
    store["marketplace_items"][mp3_id] = {
        "id": mp3_id, "name": "Resource Capacity Planner",
        "description": "Visual tool for managing team capacity and workload distribution",
        "category": "tool", "tags": ["resource management", "planning", "team"],
        "popularity": 156, "created_at": now - timedelta(days=45), "updated_at": now - timedelta(days=15)
    }
    
    mp4_id = str(uuid.uuid4())
    store["marketplace_items"][mp4_id] = {
        "id": mp4_id, "name": "Slack Integration",
        "description": "Bi-directional sync with Slack for notifications and task updates",
        "category": "integration", "tags": ["slack", "notifications", "communication"],
        "popularity": 312, "created_at": now - timedelta(days=120), "updated_at": now - timedelta(days=3)
    }
    
    mp5_id = str(uuid.uuid4())
    store["marketplace_items"][mp5_id] = {
        "id": mp5_id, "name": "Client Onboarding Workflow",
        "description": "Automated workflow for new client onboarding with checklist and milestones",
        "category": "template", "tags": ["client management", "onboarding", "workflow"],
        "popularity": 178, "created_at": now - timedelta(days=30), "updated_at": now - timedelta(days=7)
    }
    
    # Create some Favorites
    fav1_id = str(uuid.uuid4())
    store["favorites"][fav1_id] = {
        "id": fav1_id, "item_type": "project", "item_id": project1_id,
        "created_at": now - timedelta(days=10)
    }
    
    fav2_id = str(uuid.uuid4())
    store["favorites"][fav2_id] = {
        "id": fav2_id, "item_type": "marketplace_item", "item_id": mp4_id,
        "created_at": now - timedelta(days=5)
    }
    
    # Create some Activities
    act1_id = str(uuid.uuid4())
    store["activities"][act1_id] = {
        "id": act1_id, "activity_type": "project_created",
        "description": "Project 'Website Redesign' was created",
        "entity_type": "project", "entity_id": project1_id, "entity_name": "Website Redesign",
        "created_at": now - timedelta(days=28)
    }
    
    act2_id = str(uuid.uuid4())
    store["activities"][act2_id] = {
        "id": act2_id, "activity_type": "task_assigned",
        "description": "Task 'Design Review' was assigned",
        "entity_type": "task", "entity_id": task1_id, "entity_name": "Design Review",
        "created_at": now - timedelta(days=5)
    }
    
    act3_id = str(uuid.uuid4())
    store["activities"][act3_id] = {
        "id": act3_id, "activity_type": "task_completed",
        "description": "Task 'Wireframe Review' was completed",
        "entity_type": "task", "entity_id": task3_id, "entity_name": "Wireframe Review",
        "created_at": now - timedelta(days=2)
    }
    
    act4_id = str(uuid.uuid4())
    store["activities"][act4_id] = {
        "id": act4_id, "activity_type": "project_created",
        "description": "Project 'Data Analytics Platform' was created",
        "entity_type": "project", "entity_id": project3_id, "entity_name": "Data Analytics Platform",
        "created_at": now - timedelta(days=15)
    }