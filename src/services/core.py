import uuid
from datetime import datetime, timedelta
from typing import Any, Optional


def _now() -> datetime:
    return datetime.utcnow()


def _now_iso() -> str:
    return _now().isoformat() + "Z"


# ============ CLIENT FUNCTIONS ============

def create_client(store: dict[str, Any], name: str) -> dict:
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


def get_clients(store: dict[str, Any], search: Optional[str] = None) -> dict:
    items = list(store["clients"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    items.sort(key=lambda x: x.get("name", ""))
    
    return {"items": items}


# ============ PROJECT FUNCTIONS ============

def create_project(store: dict[str, Any], name: str, client_id: str, 
                   description: Optional[str] = None, status: str = "active") -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": name,
        "description": description,
        "client_id": client_id,
        "status": status,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return record


def get_projects(store: dict[str, Any], search: Optional[str] = None, 
                 client_id: Optional[str] = None) -> dict:
    items = list(store["projects"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    
    # Enrich with client_name
    enriched = []
    for item in items:
        client = store["clients"].get(item.get("client_id"))
        if client:
            enriched.append({
                **item,
                "client_name": client.get("name", "")
            })
    
    enriched.sort(key=lambda x: x.get("name", ""))
    
    return {"items": enriched}


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    client = store["clients"].get(project.get("client_id"))
    if not client:
        return None
    
    return {
        **project,
        "client_name": client.get("name", "")
    }


# ============ STEP FUNCTIONS ============

def create_step(store: dict[str, Any], name: str, project_id: str, 
                journey_id: Optional[str] = None, is_deleted: bool = False) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": name,
        "project_id": project_id,
        "journey_id": journey_id,
        "is_deleted": is_deleted,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][record_id] = record
    return record


# ============ JOURNEY FUNCTIONS ============

def create_journey(store: dict[str, Any], name: str, project_id: str, 
                   is_deleted: bool = False) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": name,
        "project_id": project_id,
        "is_deleted": is_deleted,
        "created_at": now,
        "updated_at": now,
    }
    store["journeys"][record_id] = record
    return record


# ============ TASK FUNCTIONS ============

def create_task(store: dict[str, Any], step_id: str, assigned_user_id: str, 
                task_type: str, assigned_at: datetime, status: str = "pending",
                completed_at: Optional[datetime] = None) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "step_id": step_id,
        "assigned_user_id": assigned_user_id,
        "task_type": task_type,
        "status": status,
        "assigned_at": assigned_at,
        "completed_at": completed_at,
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][record_id] = record
    return record


def _enrich_task(store: dict[str, Any], task: dict) -> Optional[dict]:
    """Enrich a task with step, project, client, and journey information."""
    step = store["steps"].get(task.get("step_id"))
    if not step or step.get("is_deleted"):
        return None
    
    project = store["projects"].get(step.get("project_id"))
    if not project:
        return None
    
    client = store["clients"].get(project.get("client_id"))
    if not client:
        return None
    
    journey = None
    journey_id = step.get("journey_id")
    if journey_id:
        journey = store["journeys"].get(journey_id)
        if journey and journey.get("is_deleted"):
            return None
    
    return {
        "id": task["id"],
        "client_id": client["id"],
        "client_name": client["name"],
        "project_id": project["id"],
        "project_name": project["name"],
        "step_id": step["id"],
        "step_name": step["name"],
        "journey_id": journey["id"] if journey else None,
        "journey_name": journey["name"] if journey else None,
        "task_type": task["task_type"],
        "status": task["status"],
        "assigned_at": task["assigned_at"],
        "completed_at": task.get("completed_at"),
        "created_at": task["created_at"],
        "updated_at": task["updated_at"],
    }


def _filter_tasks(store: dict[str, Any], user_id: str, search: Optional[str] = None,
                  client_id: Optional[str] = None, project_id: Optional[str] = None,
                  task_type: Optional[str] = None, status: Optional[str] = None) -> list[dict]:
    """Filter and enrich tasks based on criteria."""
    tasks = list(store["tasks"].values())
    
    # Filter by user
    tasks = [t for t in tasks if t.get("assigned_user_id") == user_id]
    
    enriched = []
    for task in tasks:
        enriched_task = _enrich_task(store, task)
        if enriched_task:
            enriched.append(enriched_task)
    
    # Apply search
    if search:
        search_lower = search.lower()
        enriched = [t for t in enriched if (
            search_lower in t.get("client_name", "").lower() or
            search_lower in t.get("project_name", "").lower() or
            search_lower in t.get("step_name", "").lower() or
            search_lower in t.get("task_type", "").lower()
        )]
    
    # Apply filters
    if client_id:
        enriched = [t for t in enriched if t.get("client_id") == client_id]
    
    if project_id:
        enriched = [t for t in enriched if t.get("project_id") == project_id]
    
    if task_type:
        enriched = [t for t in enriched if t.get("task_type") == task_type]
    
    if status:
        enriched = [t for t in enriched if t.get("status") == status]
    
    return enriched


def get_tasks(store: dict[str, Any], user_id: str, search: Optional[str] = None,
              client_id: Optional[str] = None, project_id: Optional[str] = None,
              task_type: Optional[str] = None, status: Optional[str] = None,
              sort_by: str = "assigned_at", order: str = "desc",
              page: int = 1, page_size: int = 10) -> dict:
    
    items = _filter_tasks(store, user_id, search, client_id, project_id, task_type, status)
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_tasks_grouped(store: dict[str, Any], user_id: str, search: Optional[str] = None,
                      client_id: Optional[str] = None, project_id: Optional[str] = None,
                      task_type: Optional[str] = None, clients_per_page: int = 10,
                      page: int = 1) -> dict:
    
    items = _filter_tasks(store, user_id, search, client_id, project_id, task_type, None)
    
    # Group by client then project
    client_groups: dict[str, dict] = {}
    
    for task in items:
        cid = task["client_id"]
        pid = task["project_id"]
        
        if cid not in client_groups:
            client_groups[cid] = {
                "client_id": cid,
                "client_name": task["client_name"],
                "projects": {}
            }
        
        if pid not in client_groups[cid]["projects"]:
            client_groups[cid]["projects"][pid] = {
                "project_id": pid,
                "project_name": task["project_name"],
                "steps": set(),
                "tasks": []
            }
        
        client_groups[cid]["projects"][pid]["steps"].add(task["step_id"])
        client_groups[cid]["projects"][pid]["tasks"].append(task)
    
    # Build response structure
    clients = []
    for cid, cdata in client_groups.items():
        projects = []
        for pid, pdata in cdata["projects"].items():
            projects.append({
                "project_id": pdata["project_id"],
                "project_name": pdata["project_name"],
                "step_count": len(pdata["steps"]),
                "task_count": len(pdata["tasks"]),
                "tasks": pdata["tasks"]
            })
        
        clients.append({
            "client_id": cdata["client_id"],
            "client_name": cdata["client_name"],
            "project_count": len(projects),
            "task_count": sum(p["task_count"] for p in projects),
            "projects": projects
        })
    
    # Sort clients by name
    clients.sort(key=lambda c: c["client_name"])
    
    # Paginate clients
    total_clients = len(clients)
    start = (page - 1) * clients_per_page
    paginated_clients = clients[start:start + clients_per_page]
    
    total_tasks = len(items)
    
    return {
        "clients": paginated_clients,
        "total_tasks": total_tasks,
        "total_clients": total_clients,
        "pagination": {
            "page": page,
            "page_size": clients_per_page,
            "total_items": total_clients,
            "total_pages": (total_clients + clients_per_page - 1) // clients_per_page if total_clients > 0 else 0
        }
    }


def get_task(store: dict[str, Any], user_id: str, task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    if task.get("assigned_user_id") != user_id:
        return None
    
    return _enrich_task(store, task)


def update_task_status(store: dict[str, Any], user_id: str, task_id: str, 
                       status: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    if task.get("assigned_user_id") != user_id:
        return None
    
    task["status"] = status
    task["updated_at"] = _now()
    
    if status == "completed":
        task["completed_at"] = _now()
    else:
        task["completed_at"] = None
    
    return _enrich_task(store, task)


def export_tasks(store: dict[str, Any], user_id: str, search: Optional[str] = None,
                 client_id: Optional[str] = None, project_id: Optional[str] = None,
                 task_type: Optional[str] = None, status: Optional[str] = None,
                 export_format: str = "csv") -> Any:
    
    items = _filter_tasks(store, user_id, search, client_id, project_id, task_type, status)
    items.sort(key=lambda i: i.get("assigned_at") or datetime.min, reverse=True)
    
    if export_format == "json":
        return items
    
    # CSV format
    lines = ["Client,Project,Step,Task Type,Status,Assigned Date,Completed Date"]
    for task in items:
        assigned_at = task.get("assigned_at")
        if isinstance(assigned_at, datetime):
            assigned_str = assigned_at.isoformat()
        else:
            assigned_str = str(assigned_at) if assigned_at else ""
        
        completed_at = task.get("completed_at")
        if isinstance(completed_at, datetime):
            completed_str = completed_at.isoformat()
        else:
            completed_str = str(completed_at) if completed_at else ""
        
        lines.append(
            f"{task.get('client_name', '')},{task.get('project_name', '')},"
            f"{task.get('step_name', '')},{task.get('task_type', '')},"
            f"{task.get('status', '')},{assigned_str},{completed_str}"
        )
    
    return "\n".join(lines)


# ============ DASHBOARD FUNCTIONS ============

def get_dashboard_summary(store: dict[str, Any], user_id: str) -> dict:
    tasks = list(store["tasks"].values())
    tasks = [t for t in tasks if t.get("assigned_user_id") == user_id]
    
    enriched = []
    for task in tasks:
        enriched_task = _enrich_task(store, task)
        if enriched_task:
            enriched.append(enriched_task)
    
    total_pending = sum(1 for t in enriched if t.get("status") == "pending")
    total_completed = sum(1 for t in enriched if t.get("status") == "completed")
    
    # Tasks by type
    by_type: dict[str, int] = {}
    for t in enriched:
        tt = t.get("task_type", "Unknown")
        by_type[tt] = by_type.get(tt, 0) + 1
    
    tasks_by_type = [{"task_type": k, "count": v} for k, v in by_type.items()]
    
    # Tasks by client (top 5)
    by_client: dict[str, int] = {}
    for t in enriched:
        cn = t.get("client_name", "Unknown")
        by_client[cn] = by_client.get(cn, 0) + 1
    
    tasks_by_client = sorted(
        [{"client_name": k, "count": v} for k, v in by_client.items()],
        key=lambda x: x["count"],
        reverse=True
    )[:5]
    
    # Recent activity (last 5 completed)
    completed = [t for t in enriched if t.get("status") == "completed"]
    completed.sort(key=lambda t: t.get("completed_at") or datetime.min, reverse=True)
    recent_activity = completed[:5]
    
    return {
        "total_pending_tasks": total_pending,
        "total_completed_tasks": total_completed,
        "tasks_by_type": tasks_by_type,
        "tasks_by_client": tasks_by_client,
        "recent_activity": recent_activity
    }


# ============ FAVORITE FUNCTIONS ============

def create_favorite(store: dict[str, Any], user_id: str, item_type: str, 
                    item_id: str) -> Optional[dict]:
    # Validate item exists
    item_name = None
    item_description = None
    
    if item_type == "project":
        item = store["projects"].get(item_id)
        if item:
            item_name = item.get("name")
            item_description = item.get("description")
    elif item_type == "journey":
        item = store["journeys"].get(item_id)
        if item and not item.get("is_deleted"):
            item_name = item.get("name")
    elif item_type == "step":
        item = store["steps"].get(item_id)
        if item and not item.get("is_deleted"):
            item_name = item.get("name")
    
    if not item_name:
        return None
    
    # Check for duplicate
    for fav in store["favorites"].values():
        if (fav.get("user_id") == user_id and 
            fav.get("item_type") == item_type and 
            fav.get("item_id") == item_id):
            return {"error": "duplicate"}
    
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "user_id": user_id,
        "item_type": item_type,
        "item_id": item_id,
        "item_name": item_name,
        "item_description": item_description,
        "created_at": now,
    }
    store["favorites"][record_id] = record
    return record


def get_favorites(store: dict[str, Any], user_id: str, item_type: Optional[str] = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store["favorites"].values())
    items = [f for f in items if f.get("user_id") == user_id]
    
    if item_type:
        items = [f for f in items if f.get("item_type") == item_type]
    
    # Filter out deleted items
    valid_items = []
    for fav in items:
        it = fav.get("item_type")
        iid = fav.get("item_id")
        
        if it == "project" and iid in store["projects"]:
            valid_items.append(fav)
        elif it == "journey":
            journey = store["journeys"].get(iid)
            if journey and not journey.get("is_deleted"):
                valid_items.append(fav)
        elif it == "step":
            step = store["steps"].get(iid)
            if step and not step.get("is_deleted"):
                valid_items.append(fav)
    
    items = valid_items
    items.sort(key=lambda x: x.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def delete_favorite(store: dict[str, Any], user_id: str, favorite_id: str) -> bool:
    fav = store["favorites"].get(favorite_id)
    if not fav or fav.get("user_id") != user_id:
        return False
    
    del store["favorites"][favorite_id]
    return True


# ============ MARKETPLACE FUNCTIONS ============

def create_marketplace_item(store: dict[str, Any], name: str, category: str,
                            description: str, short_description: Optional[str] = None,
                            icon_url: Optional[str] = None, popularity: int = 0,
                            tags: Optional[list[str]] = None) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": name,
        "category": category,
        "description": description,
        "short_description": short_description,
        "icon_url": icon_url,
        "popularity": popularity,
        "tags": tags or [],
        "created_at": now,
        "updated_at": now,
    }
    store["marketplace_items"][record_id] = record
    return record


def get_marketplace_items(store: dict[str, Any], search: Optional[str] = None,
                          category: Optional[str] = None, sort_by: str = "popularity",
                          order: str = "desc", page: int = 1, page_size: int = 12) -> dict:
    items = list(store["marketplace_items"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("name", "").lower() or
            search_lower in i.get("description", "").lower()
        )]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    reverse = (order == "desc")
    if sort_by == "popularity":
        items.sort(key=lambda i: i.get("popularity", 0), reverse=reverse)
    elif sort_by == "name":
        items.sort(key=lambda i: i.get("name", "").lower(), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


# ============ SEED DATA ============

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store["clients"]:
        return  # Already seeded
    
    # Default user
    user_id = "00000000-0000-0000-0000-000000000001"
    
    # Create clients
    client1 = create_client(store, "Acme Corporation")
    client2 = create_client(store, "TechStart Inc")
    client3 = create_client(store, "Global Finance Ltd")
    
    # Create projects
    project1 = create_project(
        store, "Digital Transformation", client1["id"],
        description="End-to-end digital transformation initiative"
    )
    project2 = create_project(
        store, "Cloud Migration", client1["id"],
        description="Migrate legacy systems to cloud infrastructure"
    )
    project3 = create_project(
        store, "Mobile App Development", client2["id"],
        description="Build native mobile applications"
    )
    project4 = create_project(
        store, "Risk Assessment Platform", client3["id"],
        description="Automated risk assessment and compliance"
    )
    
    # Create journeys
    journey1 = create_journey(store, "Customer Onboarding", project1["id"])
    journey2 = create_journey(store, "Infrastructure Setup", project2["id"])
    journey3 = create_journey(store, "App Launch", project3["id"])
    
    # Create steps
    step1 = create_step(store, "Requirements Gathering", project1["id"], journey1["id"])
    step2 = create_step(store, "Design Review", project1["id"], journey1["id"])
    step3 = create_step(store, "Architecture Planning", project2["id"], journey2["id"])
    step4 = create_step(store, "Security Assessment", project2["id"], journey2["id"])
    step5 = create_step(store, "UI/UX Design", project3["id"], journey3["id"])
    step6 = create_step(store, "Beta Testing", project3["id"], journey3["id"])
    step7 = create_step(store, "Risk Analysis", project4["id"])
    step8 = create_step(store, "Compliance Review", project4["id"])
    
    # Create tasks
    now = _now()
    
    create_task(
        store, step1["id"], user_id, "Review",
        assigned_at=now - timedelta(days=5)
    )
    create_task(
        store, step2["id"], user_id, "Approval",
        assigned_at=now - timedelta(days=3)
    )
    create_task(
        store, step3["id"], user_id, "Input Required",
        assigned_at=now - timedelta(days=7)
    )
    create_task(
        store, step4["id"], user_id, "Review",
        assigned_at=now - timedelta(days=2),
        status="completed",
        completed_at=now - timedelta(days=1)
    )
    create_task(
        store, step5["id"], user_id, "Review",
        assigned_at=now - timedelta(days=1)
    )
    create_task(
        store, step6["id"], user_id, "Approval",
        assigned_at=now - timedelta(days=4),
        status="completed",
        completed_at=now - timedelta(hours=12)
    )
    create_task(
        store, step7["id"], user_id, "Input Required",
        assigned_at=now - timedelta(days=6)
    )
    create_task(
        store, step8["id"], user_id, "Approval",
        assigned_at=now - timedelta(hours=6)
    )
    
    # Create favorites
    create_favorite(store, user_id, "project", project1["id"])
    create_favorite(store, user_id, "journey", journey1["id"])
    create_favorite(store, user_id, "step", step5["id"])
    
    # Create marketplace items
    create_marketplace_item(
        store,
        name="Customer Journey Template",
        category="template",
        description="Comprehensive customer journey mapping template with built-in analytics and touchpoint tracking",
        short_description="Map customer journeys effectively",
        popularity=245,
        tags=["customer", "journey", "analytics"]
    )
    create_marketplace_item(
        store,
        name="Agile Project Accelerator",
        category="accelerator",
        description="Speed up agile project delivery with pre-configured sprints, templates, and automation tools",
        short_description="Accelerate agile delivery",
        popularity=189,
        tags=["agile", "automation", "sprints"]
    )
    create_marketplace_item(
        store,
        name="Compliance Workflow Journey",
        category="journey",
        description="End-to-end compliance workflow covering risk assessment, documentation, and audit preparation",
        short_description="Streamline compliance processes",
        popularity=156,
        tags=["compliance", "risk", "audit"]
    )
    create_marketplace_item(
        store,
        name="Salesforce Integration",
        category="integration",
        description="Connect your worklist with Salesforce CRM for seamless data synchronization and workflow automation",
        short_description="Sync with Salesforce",
        popularity=312,
        tags=["salesforce", "crm", "integration"]
    )
    create_marketplace_item(
        store,
        name="Data Migration Template",
        category="template",
        description="Structured template for planning and executing data migration projects with validation checkpoints",
        short_description="Plan data migrations",
        popularity=98,
        tags=["data", "migration", "planning"]
    )