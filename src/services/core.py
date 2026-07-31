import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    TeamCreate, TeamUpdate,
    ModuleCreate, ModuleUpdate,
    DefectCreate, DefectUpdate
)
from src.database import get_store


# Team functions
def create_team(store: dict[str, Any], data: TeamCreate) -> Optional[dict]:
    # Check for unique name
    for team in store["teams"].values():
        if team["name"].lower() == data.name.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["teams"][record_id] = record
    return _enrich_team(store, record)


def get_team(store: dict[str, Any], team_id: str) -> Optional[dict]:
    record = store["teams"].get(team_id)
    if not record:
        return None
    return _enrich_team(store, record)


def get_teams(store: dict[str, Any], search: str = None, sort_by: str = "name",
              order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["teams"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "member_count":
        items.sort(key=lambda i: i.get("member_count", 0), reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("name", "").lower(), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with modules_assigned
    enriched = [_enrich_team(store, item) for item in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_team(store: dict[str, Any], team_id: str, data: TeamUpdate) -> Optional[Any]:
    record = store["teams"].get(team_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for unique name if changing
    if "name" in update_data:
        for tid, team in store["teams"].items():
            if tid != team_id and team["name"].lower() == update_data["name"].lower():
                return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_team(store, record)


def delete_team(store: dict[str, Any], team_id: str) -> str:
    if team_id not in store["teams"]:
        return "not_found"
    
    # Check for assigned modules
    for module in store["modules"].values():
        if module.get("team_id") == team_id:
            return "has_modules"
    
    del store["teams"][team_id]
    return "success"


def _enrich_team(store: dict[str, Any], team: dict) -> dict:
    modules_assigned = sum(1 for m in store["modules"].values() if m.get("team_id") == team["id"])
    return {**team, "modules_assigned": modules_assigned}


# Module functions
def create_module(store: dict[str, Any], data: ModuleCreate) -> Any:
    # Validate team exists
    if data.team_id not in store["teams"]:
        return "team_not_found"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "not_started",
        "progress": 0,
        "actual_hours": None,
        "created_at": now,
        "updated_at": now,
    }
    store["modules"][record_id] = record
    return _enrich_module(store, record)


def get_module(store: dict[str, Any], module_id: str) -> Optional[dict]:
    record = store["modules"].get(module_id)
    if not record:
        return None
    return _enrich_module(store, record)


def get_modules(store: dict[str, Any], search: str = None, status: str = None,
                wave: int = None, team_id: str = None, sort_by: str = "wave",
                order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["modules"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if wave is not None:
        items = [i for i in items if i.get("wave") == wave]
    
    if team_id:
        items = [i for i in items if i.get("team_id") == team_id]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "progress":
        items.sort(key=lambda i: i.get("progress", 0), reverse=reverse)
    elif sort_by == "due_date":
        items.sort(key=lambda i: i.get("due_date") or date.max, reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=reverse)
    elif sort_by == "wave":
        items.sort(key=lambda i: i.get("wave", 0), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("name", "").lower(), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_module(store, item) for item in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_module(store: dict[str, Any], module_id: str, data: ModuleUpdate) -> Optional[Any]:
    record = store["modules"].get(module_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate team if changing
    if "team_id" in update_data and update_data["team_id"] not in store["teams"]:
        return "team_not_found"
    
    for field, value in update_data.items():
        record[field] = value
    
    # Auto-set status to completed if progress reaches 100
    if record.get("progress", 0) >= 100 and record.get("status") != "completed":
        record["status"] = "completed"
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_module(store, record)


def delete_module(store: dict[str, Any], module_id: str) -> bool:
    if module_id not in store["modules"]:
        return False
    
    # Cascade delete defects
    defects_to_delete = [did for did, d in store["defects"].items() if d.get("module_id") == module_id]
    for did in defects_to_delete:
        del store["defects"][did]
    
    del store["modules"][module_id]
    return True


def _enrich_module(store: dict[str, Any], module: dict) -> dict:
    team = store["teams"].get(module.get("team_id"), {})
    team_name = team.get("name", "")
    
    # Calculate is_overdue
    is_overdue = False
    due_date = module.get("due_date")
    if due_date and module.get("status") not in ["completed"]:
        if isinstance(due_date, date):
            is_overdue = due_date < date.today()
    
    return {**module, "team_name": team_name, "is_overdue": is_overdue}


# Defect functions
def _next_defect_number(store: dict[str, Any]) -> str:
    count = len(store["defects"])
    return f"DEF-{count + 1:03d}"


def create_defect(store: dict[str, Any], data: DefectCreate) -> Any:
    # Validate module exists
    if data.module_id not in store["modules"]:
        return "module_not_found"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "defect_number": _next_defect_number(store),
        **data.model_dump(),
        "status": "open",
        "resolution_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store["defects"][record_id] = record
    return _enrich_defect(store, record)


def get_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    record = store["defects"].get(defect_id)
    if not record:
        return None
    return _enrich_defect(store, record)


def get_defects(store: dict[str, Any], search: str = None, severity: str = None,
                status: str = None, module_id: str = None, sort_by: str = "created_at",
                order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["defects"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower() or 
                 search_lower in (i.get("description") or "").lower()]
    
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "severity":
        severity_order = {"p0": 0, "p1": 1, "p2": 2, "p3": 3}
        items.sort(key=lambda i: severity_order.get(i.get("severity"), 99), reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda i: i.get("status", ""), reverse=reverse)
    elif sort_by == "title":
        items.sort(key=lambda i: i.get("title", "").lower(), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_defect(store, item) for item in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_defect(store: dict[str, Any], defect_id: str, data: DefectUpdate) -> Optional[Any]:
    record = store["defects"].get(defect_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate module if changing
    if "module_id" in update_data and update_data["module_id"] not in store["modules"]:
        return "module_not_found"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_defect(store, record)


def delete_defect(store: dict[str, Any], defect_id: str) -> bool:
    if defect_id not in store["defects"]:
        return False
    del store["defects"][defect_id]
    return True


def _enrich_defect(store: dict[str, Any], defect: dict) -> dict:
    module = store["modules"].get(defect.get("module_id"), {})
    module_name = module.get("name", "")
    return {**defect, "module_name": module_name}


# Dashboard functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    modules = list(store["modules"].values())
    defects = list(store["defects"].values())
    teams = list(store["teams"].values())
    
    total_modules = len(modules)
    completed_modules = sum(1 for m in modules if m.get("status") == "completed")
    in_progress_modules = sum(1 for m in modules if m.get("status") == "in_progress")
    blocked_modules = sum(1 for m in modules if m.get("status") == "blocked")
    
    # Calculate overall progress (average)
    if total_modules > 0:
        overall_progress = sum(m.get("progress", 0) for m in modules) // total_modules
    else:
        overall_progress = 0
    
    total_defects = len(defects)
    open_defects = sum(1 for d in defects if d.get("status") == "open")
    p0_defects = sum(1 for d in defects if d.get("severity") == "p0" and d.get("status") != "closed")
    p1_defects = sum(1 for d in defects if d.get("severity") == "p1" and d.get("status") != "closed")
    
    # Days without critical defect
    critical_defects = [d for d in defects if d.get("severity") in ("p0", "p1")]
    if critical_defects:
        latest_critical = max(d.get("created_at", datetime.min) for d in critical_defects)
        days_without = (datetime.utcnow() - latest_critical).days
    else:
        days_without = 999
    
    return {
        "total_modules": total_modules,
        "completed_modules": completed_modules,
        "in_progress_modules": in_progress_modules,
        "blocked_modules": blocked_modules,
        "overall_progress": overall_progress,
        "total_defects": total_defects,
        "open_defects": open_defects,
        "p0_defects": p0_defects,
        "p1_defects": p1_defects,
        "days_without_critical_defect": days_without,
        "total_teams": len(teams)
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["teams"]:
        return
    
    # Create teams
    team1 = create_team(store, TeamCreate(
        name="Frontend Tigers",
        description="Core UI migration team",
        member_count=5,
        lead_name="Sarah Chen"
    ))
    
    team2 = create_team(store, TeamCreate(
        name="Component Crusaders",
        description="Shared component library team",
        member_count=4,
        lead_name="Mike Johnson"
    ))
    
    team3 = create_team(store, TeamCreate(
        name="Data Flow Dragons",
        description="State management and API integration",
        member_count=6,
        lead_name="Alex Rivera"
    ))
    
    # Create modules
    module1 = create_module(store, ModuleCreate(
        name="Dashboard Components",
        description="Main dashboard widgets and charts",
        wave=1,
        team_id=team1["id"],
        estimated_hours=120,
        due_date=date.today() + timedelta(days=30),
        components_count=15
    ))
    
    module2 = create_module(store, ModuleCreate(
        name="User Authentication",
        description="Login, registration, and session management",
        wave=1,
        team_id=team3["id"],
        estimated_hours=80,
        due_date=date.today() + timedelta(days=21),
        components_count=8
    ))
    
    module3 = create_module(store, ModuleCreate(
        name="Form Library",
        description="Reusable form components and validation",
        wave=2,
        team_id=team2["id"],
        estimated_hours=100,
        due_date=date.today() + timedelta(days=45),
        components_count=20
    ))
    
    module4 = create_module(store, ModuleCreate(
        name="Navigation System",
        description="Header, sidebar, and routing",
        wave=1,
        team_id=team1["id"],
        estimated_hours=60,
        due_date=date.today() - timedelta(days=5),
        components_count=6
    ))
    
    module5 = create_module(store, ModuleCreate(
        name="Data Tables",
        description="Complex data grid with sorting and filtering",
        wave=3,
        team_id=team2["id"],
        estimated_hours=150,
        due_date=date.today() + timedelta(days=60),
        components_count=12
    ))
    
    # Update some modules with progress
    update_module(store, module1["id"], ModuleUpdate(status="in_progress", progress=45, actual_hours=54))
    update_module(store, module2["id"], ModuleUpdate(status="testing", progress=85, actual_hours=72))
    update_module(store, module4["id"], ModuleUpdate(status="blocked", progress=30, actual_hours=20))
    
    # Create defects
    create_defect(store, DefectCreate(
        title="Dashboard chart not rendering on mobile",
        description="The pie chart component crashes on screens smaller than 768px",
        severity="p1",
        module_id=module1["id"],
        reported_by="QA Team"
    ))
    
    create_defect(store, DefectCreate(
        title="Session timeout not working correctly",
        description="Users are not being logged out after 30 minutes of inactivity",
        severity="p0",
        module_id=module2["id"],
        reported_by="Security Team"
    ))
    
    create_defect(store, DefectCreate(
        title="Form validation messages overlap",
        description="When multiple validation errors occur, messages overlap each other",
        severity="p2",
        module_id=module3["id"],
        reported_by="UX Team"
    ))
    
    create_defect(store, DefectCreate(
        title="Navigation dropdown closes prematurely",
        description="The navigation dropdown menu closes when trying to click nested items",
        severity="p2",
        module_id=module4["id"],
        reported_by="Product Owner"
    ))