import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Union

from src.schemas import (
    ModuleCreate, ModuleUpdate,
    SprintCreate, SprintUpdate,
    IncidentCreate, IncidentUpdate
)
from src.database import get_store

MODULES_COLLECTION = "modules"
SPRINTS_COLLECTION = "sprints"
INCIDENTS_COLLECTION = "incidents"


# Module Functions
def create_module(store: dict[str, Any], data: ModuleCreate) -> Optional[dict]:
    # Check for duplicate name
    for module in store[MODULES_COLLECTION].values():
        if module["name"].lower() == data.name.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "phase": data.phase,
        "status": "pending",
        "priority": data.priority,
        "traffic_percentage": data.traffic_percentage if data.traffic_percentage is not None else 0,
        "progress": 0,
        "target_fcp_ms": data.target_fcp_ms if data.target_fcp_ms is not None else 1500,
        "target_tti_ms": data.target_tti_ms if data.target_tti_ms is not None else 2500,
        "actual_fcp_ms": None,
        "actual_tti_ms": None,
        "assigned_developer": data.assigned_developer,
        "created_at": now,
        "updated_at": now,
    }
    store[MODULES_COLLECTION][record_id] = record
    return record


def get_module(store: dict[str, Any], module_id: str) -> Optional[dict]:
    return store[MODULES_COLLECTION].get(module_id)


def get_modules(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    phase: Optional[str] = None,
    sort_by: str = "priority",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[MODULES_COLLECTION].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Phase filter
    if phase:
        items = [i for i in items if i.get("phase") == phase]
    
    # Sort
    reverse = order == "desc"
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else 0
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


def update_module(store: dict[str, Any], module_id: str, data: ModuleUpdate) -> Optional[Union[dict, str]]:
    record = store[MODULES_COLLECTION].get(module_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for duplicate name if name is being updated
    if "name" in update_data:
        for mid, module in store[MODULES_COLLECTION].items():
            if mid != module_id and module["name"].lower() == update_data["name"].lower():
                return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    
    # If status changes to completed, set progress to 100
    if record.get("status") == "completed" and record.get("progress", 0) < 100:
        record["progress"] = 100
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_module(store: dict[str, Any], module_id: str) -> bool:
    if module_id not in store[MODULES_COLLECTION]:
        return False
    
    # Cascade delete related incidents
    incidents_to_delete = [
        iid for iid, incident in store[INCIDENTS_COLLECTION].items()
        if incident.get("module_id") == module_id
    ]
    for iid in incidents_to_delete:
        del store[INCIDENTS_COLLECTION][iid]
    
    del store[MODULES_COLLECTION][module_id]
    return True


# Sprint Functions
def create_sprint(store: dict[str, Any], data: SprintCreate) -> Optional[Union[dict, str]]:
    # Validate dates
    if data.end_date <= data.start_date:
        return "invalid_dates"
    
    # Check for duplicate name
    for sprint in store[SPRINTS_COLLECTION].values():
        if sprint["name"].lower() == data.name.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "goal": data.goal,
        "start_date": data.start_date,
        "end_date": data.end_date,
        "status": "planned",
        "velocity_target": data.velocity_target if data.velocity_target is not None else 0,
        "velocity_actual": None,
        "created_at": now,
        "updated_at": now,
    }
    store[SPRINTS_COLLECTION][record_id] = record
    return record


def get_sprint(store: dict[str, Any], sprint_id: str) -> Optional[dict]:
    return store[SPRINTS_COLLECTION].get(sprint_id)


def get_sprints(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "start_date",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[SPRINTS_COLLECTION].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = order == "desc"
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else date.min
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


def update_sprint(store: dict[str, Any], sprint_id: str, data: SprintUpdate) -> Optional[Union[dict, str]]:
    record = store[SPRINTS_COLLECTION].get(sprint_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for duplicate name if name is being updated
    if "name" in update_data:
        for sid, sprint in store[SPRINTS_COLLECTION].items():
            if sid != sprint_id and sprint["name"].lower() == update_data["name"].lower():
                return "duplicate"
    
    # Validate dates if being updated
    new_start = update_data.get("start_date", record["start_date"])
    new_end = update_data.get("end_date", record["end_date"])
    if new_end <= new_start:
        return "invalid_dates"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_sprint(store: dict[str, Any], sprint_id: str) -> bool:
    if sprint_id not in store[SPRINTS_COLLECTION]:
        return False
    del store[SPRINTS_COLLECTION][sprint_id]
    return True


# Incident Functions
def _next_incident_number(store: dict[str, Any]) -> str:
    count = len(store[INCIDENTS_COLLECTION])
    return f"INC-{count + 1:03d}"


def create_incident(store: dict[str, Any], data: IncidentCreate) -> Union[dict, str]:
    # Validate module exists
    if data.module_id not in store[MODULES_COLLECTION]:
        return "module_not_found"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    incident_number = _next_incident_number(store)
    
    module = store[MODULES_COLLECTION][data.module_id]
    
    record = {
        "id": record_id,
        "incident_number": incident_number,
        "title": data.title,
        "description": data.description,
        "severity": data.severity,
        "status": "open",
        "module_id": data.module_id,
        "module_name": module["name"],
        "root_cause": data.root_cause,
        "resolution": data.resolution,
        "resolved_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[INCIDENTS_COLLECTION][record_id] = record
    return record


def get_incident(store: dict[str, Any], incident_id: str) -> Optional[dict]:
    incident = store[INCIDENTS_COLLECTION].get(incident_id)
    if not incident:
        return None
    
    # Update module_name in case it changed
    module = store[MODULES_COLLECTION].get(incident["module_id"])
    if module:
        incident["module_name"] = module["name"]
    
    return incident


def get_incidents(
    store: dict[str, Any],
    search: Optional[str] = None,
    severity: Optional[str] = None,
    status: Optional[str] = None,
    module_id: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[INCIDENTS_COLLECTION].values())
    
    # Update module_name for all incidents
    for item in items:
        module = store[MODULES_COLLECTION].get(item["module_id"])
        if module:
            item["module_name"] = module["name"]
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]
    
    # Severity filter
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Module filter
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]
    
    # Sort
    reverse = order == "desc"
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            if sort_by == "created_at":
                return datetime.min
            return ""
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


def update_incident(store: dict[str, Any], incident_id: str, data: IncidentUpdate) -> Optional[Union[dict, str]]:
    record = store[INCIDENTS_COLLECTION].get(incident_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate module_id if being updated
    if "module_id" in update_data:
        if update_data["module_id"] not in store[MODULES_COLLECTION]:
            return "module_not_found"
        # Update module_name
        module = store[MODULES_COLLECTION][update_data["module_id"]]
        record["module_name"] = module["name"]
    
    old_status = record.get("status")
    
    for field, value in update_data.items():
        record[field] = value
    
    # Auto-set resolved_at if status changes to resolved or closed
    new_status = record.get("status")
    if new_status in ("resolved", "closed") and old_status not in ("resolved", "closed"):
        if record.get("resolved_at") is None:
            record["resolved_at"] = datetime.utcnow()
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_incident(store: dict[str, Any], incident_id: str) -> bool:
    if incident_id not in store[INCIDENTS_COLLECTION]:
        return False
    del store[INCIDENTS_COLLECTION][incident_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    modules = list(store[MODULES_COLLECTION].values())
    incidents = list(store[INCIDENTS_COLLECTION].values())
    sprints = list(store[SPRINTS_COLLECTION].values())
    
    total_modules = len(modules)
    modules_completed = sum(1 for m in modules if m.get("status") == "completed")
    modules_in_progress = sum(1 for m in modules if m.get("status") == "in_progress")
    modules_blocked = sum(1 for m in modules if m.get("status") == "blocked")
    
    # Calculate overall progress as average of module progress
    if total_modules > 0:
        overall_progress = sum(m.get("progress", 0) for m in modules) // total_modules
    else:
        overall_progress = 0
    
    total_incidents = len(incidents)
    open_incidents = sum(1 for i in incidents if i.get("status") != "closed")
    critical_incidents = sum(
        1 for i in incidents
        if i.get("severity") == "critical" and i.get("status") == "open"
    )
    
    # Find current active sprint
    current_sprint = None
    current_sprint_status = None
    for sprint in sprints:
        if sprint.get("status") == "active":
            current_sprint = sprint.get("name")
            current_sprint_status = sprint.get("status")
            break
    
    # Calculate average FCP and TTI from completed modules with actual values
    completed_with_fcp = [m for m in modules if m.get("status") == "completed" and m.get("actual_fcp_ms") is not None]
    completed_with_tti = [m for m in modules if m.get("status") == "completed" and m.get("actual_tti_ms") is not None]
    
    avg_fcp_ms = None
    avg_tti_ms = None
    
    if completed_with_fcp:
        avg_fcp_ms = sum(m["actual_fcp_ms"] for m in completed_with_fcp) // len(completed_with_fcp)
    
    if completed_with_tti:
        avg_tti_ms = sum(m["actual_tti_ms"] for m in completed_with_tti) // len(completed_with_tti)
    
    return {
        "total_modules": total_modules,
        "modules_completed": modules_completed,
        "modules_in_progress": modules_in_progress,
        "modules_blocked": modules_blocked,
        "overall_progress": overall_progress,
        "total_incidents": total_incidents,
        "open_incidents": open_incidents,
        "critical_incidents": critical_incidents,
        "current_sprint": current_sprint,
        "current_sprint_status": current_sprint_status,
        "avg_fcp_ms": avg_fcp_ms,
        "avg_tti_ms": avg_tti_ms
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[MODULES_COLLECTION]:
        return  # Already seeded
    
    # Create sample modules
    module1 = create_module(store, ModuleCreate(
        name="User Dashboard",
        description="Main user dashboard with analytics and widgets",
        phase="pilot",
        priority=1,
        traffic_percentage=25,
        target_fcp_ms=1200,
        target_tti_ms=2000,
        assigned_developer="Alice Johnson"
    ))
    
    module2 = create_module(store, ModuleCreate(
        name="Authentication Module",
        description="Login, registration, and SSO integration",
        phase="foundation",
        priority=2,
        traffic_percentage=100,
        target_fcp_ms=800,
        target_tti_ms=1500,
        assigned_developer="Bob Smith"
    ))
    
    module3 = create_module(store, ModuleCreate(
        name="Settings Panel",
        description="User preferences and account settings",
        phase="accelerated",
        priority=3,
        traffic_percentage=50,
        target_fcp_ms=1000,
        target_tti_ms=1800,
        assigned_developer="Carol Williams"
    ))
    
    module4 = create_module(store, ModuleCreate(
        name="Notification Center",
        description="Real-time notifications and alerts",
        phase="completion",
        priority=4,
        traffic_percentage=75,
        target_fcp_ms=900,
        target_tti_ms=1600,
        assigned_developer="David Brown"
    ))
    
    # Update some modules to different statuses
    if module1:
        update_module(store, module1["id"], ModuleUpdate(status="in_progress", progress=45, actual_fcp_ms=1350, actual_tti_ms=2100))
    if module2:
        update_module(store, module2["id"], ModuleUpdate(status="completed", progress=100, actual_fcp_ms=750, actual_tti_ms=1400))
    if module3:
        update_module(store, module3["id"], ModuleUpdate(status="in_progress", progress=30))
    if module4:
        update_module(store, module4["id"], ModuleUpdate(status="blocked", progress=60))
    
    # Create sample sprints
    today = date.today()
    
    create_sprint(store, SprintCreate(
        name="Sprint 1 - Foundation",
        goal="Set up core infrastructure and authentication",
        start_date=today + timedelta(days=-28),
        end_date=today + timedelta(days=-14),
        velocity_target=40
    ))
    
    sprint2 = create_sprint(store, SprintCreate(
        name="Sprint 2 - Dashboard Migration",
        goal="Migrate user dashboard components to React",
        start_date=today + timedelta(days=-14),
        end_date=today,
        velocity_target=45
    ))
    
    create_sprint(store, SprintCreate(
        name="Sprint 3 - Settings & Notifications",
        goal="Complete settings panel and notification center migration",
        start_date=today,
        end_date=today + timedelta(days=14),
        velocity_target=50
    ))
    
    # Update sprint statuses
    sprints = list(store[SPRINTS_COLLECTION].values())
    if len(sprints) >= 1:
        update_sprint(store, sprints[0]["id"], SprintUpdate(status="completed", velocity_actual=38))
    if len(sprints) >= 2:
        update_sprint(store, sprints[1]["id"], SprintUpdate(status="active", velocity_actual=35))
    
    # Create sample incidents
    if module1:
        create_incident(store, IncidentCreate(
            title="Dashboard widget loading timeout",
            description="Analytics widgets intermittently fail to load under high traffic",
            severity="major",
            module_id=module1["id"],
            root_cause="Inefficient data fetching causing API timeout"
        ))
    
    if module4:
        incident2 = create_incident(store, IncidentCreate(
            title="Notification delivery delay",
            description="Push notifications are delayed by 5-10 minutes during peak hours",
            severity="minor",
            module_id=module4["id"]
        ))
        if isinstance(incident2, dict):
            update_incident(store, incident2["id"], IncidentUpdate(
                status="investigating",
                root_cause="WebSocket connection pool exhaustion"
            ))
    
    if module1:
        incident3 = create_incident(store, IncidentCreate(
            title="Critical rendering failure on Safari",
            description="Dashboard completely fails to render on Safari 15+",
            severity="critical",
            module_id=module1["id"],
            root_cause="Incompatible CSS Grid usage",
            resolution="Applied Safari-specific CSS fallbacks"
        ))
        if isinstance(incident3, dict):
            update_incident(store, incident3["id"], IncidentUpdate(status="resolved"))