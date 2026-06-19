"""Core business logic for the Migration Tracker API."""
import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ModuleCreate, ModuleUpdate,
    WaveCreate, WaveUpdate,
    DefectCreate, DefectUpdate,
)


# Collection keys
MODULES = "modules"
WAVES = "waves"
DEFECTS = "defects"

# Valid status transitions
MODULE_STATUS_TRANSITIONS = {
    "pending": ["in_progress"],
    "in_progress": ["migrated", "failed"],
    "migrated": [],
    "failed": ["in_progress"],
}

WAVE_STATUS_TRANSITIONS = {
    "planned": ["active"],
    "active": ["completed", "on_hold"],
    "completed": [],
    "on_hold": ["active"],
}

DEFECT_STATUS_TRANSITIONS = {
    "open": ["in_progress"],
    "in_progress": ["resolved"],
    "resolved": ["closed", "open"],
    "closed": [],
}


def _get_wave_name(store: dict[str, Any], wave_id: Optional[str]) -> Optional[str]:
    """Get wave name by ID."""
    if not wave_id:
        return None
    wave = store[WAVES].get(wave_id)
    return wave["name"] if wave else None


def _get_module_name(store: dict[str, Any], module_id: str) -> str:
    """Get module name by ID."""
    module = store[MODULES].get(module_id)
    return module["name"] if module else "Unknown"


def _get_module_count(store: dict[str, Any], wave_id: str) -> int:
    """Count modules for a wave."""
    return sum(1 for m in store[MODULES].values() if m.get("wave_id") == wave_id)


def _next_defect_number(store: dict[str, Any]) -> str:
    """Generate next defect number."""
    count = len(store[DEFECTS])
    return f"DEF-{count + 1:03d}"


def _enrich_module(store: dict[str, Any], module: dict) -> dict:
    """Add computed fields to module."""
    module["wave_name"] = _get_wave_name(store, module.get("wave_id"))
    return module


def _enrich_wave(store: dict[str, Any], wave: dict) -> dict:
    """Add computed fields to wave."""
    wave["module_count"] = _get_module_count(store, wave["id"])
    return wave


def _enrich_defect(store: dict[str, Any], defect: dict) -> dict:
    """Add computed fields to defect."""
    defect["module_name"] = _get_module_name(store, defect["module_id"])
    return defect


# Module CRUD
def create_module(store: dict[str, Any], data: ModuleCreate) -> dict:
    """Create a new module."""
    # Check for duplicate name
    for m in store[MODULES].values():
        if m["name"].lower() == data.name.lower():
            return {"error": "Module with this name already exists", "status_code": 422}
    
    # Verify wave exists if provided
    if data.wave_id and data.wave_id not in store[WAVES]:
        return {"error": "Wave not found", "status_code": 404}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "actual_hours": None,
        "notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[MODULES][record_id] = record
    return _enrich_module(store, record.copy())


def get_module(store: dict[str, Any], module_id: str) -> Optional[dict]:
    """Get a module by ID."""
    module = store[MODULES].get(module_id)
    if module:
        return _enrich_module(store, module.copy())
    return None


def list_modules(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    wave_id: Optional[str] = None,
    priority: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List modules with filtering, sorting, and pagination."""
    items = list(store[MODULES].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by wave_id
    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]
    
    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_enrich_module(store, m.copy()) for m in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_module(store: dict[str, Any], module_id: str, data: ModuleUpdate) -> Optional[dict]:
    """Update a module."""
    record = store[MODULES].get(module_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for duplicate name
    if "name" in update_data:
        for m in store[MODULES].values():
            if m["id"] != module_id and m["name"].lower() == update_data["name"].lower():
                return {"error": "Module with this name already exists", "status_code": 422}
    
    # Verify wave exists if provided
    if "wave_id" in update_data and update_data["wave_id"]:
        if update_data["wave_id"] not in store[WAVES]:
            return {"error": "Wave not found", "status_code": 404}
    
    # Validate status transition
    if "status" in update_data:
        current_status = record["status"]
        new_status = update_data["status"]
        if new_status != current_status:
            allowed = MODULE_STATUS_TRANSITIONS.get(current_status, [])
            if new_status not in allowed:
                return {"error": f"Invalid status transition from {current_status} to {new_status}", "status_code": 422}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_module(store, record.copy())


def delete_module(store: dict[str, Any], module_id: str) -> bool:
    """Delete a module and cascade delete its defects."""
    if module_id not in store[MODULES]:
        return False
    
    # Cascade delete defects
    defect_ids_to_delete = [
        d_id for d_id, d in store[DEFECTS].items() if d.get("module_id") == module_id
    ]
    for d_id in defect_ids_to_delete:
        del store[DEFECTS][d_id]
    
    del store[MODULES][module_id]
    return True


# Wave CRUD
def create_wave(store: dict[str, Any], data: WaveCreate) -> dict:
    """Create a new wave."""
    # Validate dates
    if data.end_date < data.start_date:
        return {"error": "End date must be >= start date", "status_code": 422}
    
    # Check for duplicate name
    for w in store[WAVES].values():
        if w["name"].lower() == data.name.lower():
            return {"error": "Wave with this name already exists", "status_code": 422}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "planned",
        "created_at": now,
        "updated_at": now,
    }
    store[WAVES][record_id] = record
    return _enrich_wave(store, record.copy())


def get_wave(store: dict[str, Any], wave_id: str) -> Optional[dict]:
    """Get a wave by ID."""
    wave = store[WAVES].get(wave_id)
    if wave:
        return _enrich_wave(store, wave.copy())
    return None


def list_waves(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "start_date",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List waves with filtering, sorting, and pagination."""
    items = list(store[WAVES].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_enrich_wave(store, w.copy()) for w in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_wave(store: dict[str, Any], wave_id: str, data: WaveUpdate) -> Optional[dict]:
    """Update a wave."""
    record = store[WAVES].get(wave_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for duplicate name
    if "name" in update_data:
        for w in store[WAVES].values():
            if w["id"] != wave_id and w["name"].lower() == update_data["name"].lower():
                return {"error": "Wave with this name already exists", "status_code": 422}
    
    # Calculate dates for validation
    start_date = update_data.get("start_date", record["start_date"])
    end_date = update_data.get("end_date", record["end_date"])
    if end_date < start_date:
        return {"error": "End date must be >= start date", "status_code": 422}
    
    # Validate status transition
    if "status" in update_data:
        current_status = record["status"]
        new_status = update_data["status"]
        if new_status != current_status:
            allowed = WAVE_STATUS_TRANSITIONS.get(current_status, [])
            if new_status not in allowed:
                return {"error": f"Invalid status transition from {current_status} to {new_status}", "status_code": 422}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_wave(store, record.copy())


def delete_wave(store: dict[str, Any], wave_id: str) -> bool:
    """Delete a wave after setting wave_id to null on all associated modules."""
    if wave_id not in store[WAVES]:
        return False
    
    # Set wave_id to null on associated modules
    for module in store[MODULES].values():
        if module.get("wave_id") == wave_id:
            module["wave_id"] = None
            module["updated_at"] = datetime.utcnow()
    
    del store[WAVES][wave_id]
    return True


# Defect CRUD
def create_defect(store: dict[str, Any], data: DefectCreate) -> dict:
    """Create a new defect."""
    # Verify module exists
    if data.module_id not in store[MODULES]:
        return {"error": "Module not found", "status_code": 404}
    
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
    store[DEFECTS][record_id] = record
    return _enrich_defect(store, record.copy())


def get_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    """Get a defect by ID."""
    defect = store[DEFECTS].get(defect_id)
    if defect:
        return _enrich_defect(store, defect.copy())
    return None


def list_defects(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    severity: Optional[str] = None,
    module_id: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List defects with filtering, sorting, and pagination."""
    items = list(store[DEFECTS].values())
    
    # Search by title or description
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("title", "").lower()
            or search_lower in i.get("description", "").lower()
        ]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by severity
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    
    # Filter by module_id
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_enrich_defect(store, d.copy()) for d in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_defect(store: dict[str, Any], defect_id: str, data: DefectUpdate) -> Optional[dict]:
    """Update a defect."""
    record = store[DEFECTS].get(defect_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Verify module exists if changing module_id
    if "module_id" in update_data and update_data["module_id"] not in store[MODULES]:
        return {"error": "Module not found", "status_code": 404}
    
    # Validate status transition
    if "status" in update_data:
        current_status = record["status"]
        new_status = update_data["status"]
        if new_status != current_status:
            allowed = DEFECT_STATUS_TRANSITIONS.get(current_status, [])
            if new_status not in allowed:
                return {"error": f"Invalid status transition from {current_status} to {new_status}", "status_code": 422}
            
            # Require resolution_notes when transitioning to resolved
            if new_status == "resolved":
                resolution_notes = update_data.get("resolution_notes") or record.get("resolution_notes")
                if not resolution_notes:
                    return {"error": "Resolution notes required when resolving a defect", "status_code": 422}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_defect(store, record.copy())


def delete_defect(store: dict[str, Any], defect_id: str) -> bool:
    """Delete a defect."""
    if defect_id not in store[DEFECTS]:
        return False
    del store[DEFECTS][defect_id]
    return True


# Dashboard Stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get migration dashboard statistics."""
    modules = list(store[MODULES].values())
    waves = list(store[WAVES].values())
    defects = list(store[DEFECTS].values())
    
    return {
        "total_modules": len(modules),
        "modules_pending": sum(1 for m in modules if m.get("status") == "pending"),
        "modules_in_progress": sum(1 for m in modules if m.get("status") == "in_progress"),
        "modules_migrated": sum(1 for m in modules if m.get("status") == "migrated"),
        "modules_failed": sum(1 for m in modules if m.get("status") == "failed"),
        "total_waves": len(waves),
        "active_waves": sum(1 for w in waves if w.get("status") == "active"),
        "open_defects": sum(1 for d in defects if d.get("status") == "open"),
        "critical_defects": sum(1 for d in defects if d.get("severity") == "critical"),
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[MODULES] or store[WAVES] or store[DEFECTS]:
        return  # Already seeded
    
    today = date.today()
    
    # Create waves
    wave1_id = str(uuid.uuid4())
    wave2_id = str(uuid.uuid4())
    wave3_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    store[WAVES][wave1_id] = {
        "id": wave1_id,
        "name": "Wave 1 - Core Infrastructure",
        "description": "Migration of core infrastructure modules including authentication and logging",
        "status": "active",
        "start_date": today - timedelta(days=30),
        "end_date": today + timedelta(days=60),
        "created_at": now,
        "updated_at": now,
    }
    
    store[WAVES][wave2_id] = {
        "id": wave2_id,
        "name": "Wave 2 - Business Logic",
        "description": "Migration of business logic modules including order processing and inventory",
        "status": "planned",
        "start_date": today + timedelta(days=61),
        "end_date": today + timedelta(days=150),
        "created_at": now,
        "updated_at": now,
    }
    
    store[WAVES][wave3_id] = {
        "id": wave3_id,
        "name": "Wave 3 - User Interface",
        "description": "Migration of UI components and frontend services",
        "status": "planned",
        "start_date": today + timedelta(days=151),
        "end_date": today + timedelta(days=240),
        "created_at": now,
        "updated_at": now,
    }
    
    # Create modules
    module1_id = str(uuid.uuid4())
    module2_id = str(uuid.uuid4())
    module3_id = str(uuid.uuid4())
    module4_id = str(uuid.uuid4())
    module5_id = str(uuid.uuid4())
    
    store[MODULES][module1_id] = {
        "id": module1_id,
        "name": "Authentication Service",
        "description": "PHP authentication and session management module handling user login, logout, and token validation",
        "status": "in_progress",
        "priority": "critical",
        "wave_id": wave1_id,
        "estimated_hours": 120,
        "actual_hours": 45,
        "dependencies": "Database connector, Session handler",
        "notes": "Migration started, JWT implementation in progress",
        "created_at": now,
        "updated_at": now,
    }
    
    store[MODULES][module2_id] = {
        "id": module2_id,
        "name": "Logging Framework",
        "description": "Centralized logging module with file and database backends",
        "status": "pending",
        "priority": "high",
        "wave_id": wave1_id,
        "estimated_hours": 40,
        "actual_hours": None,
        "dependencies": "File system utils",
        "notes": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[MODULES][module3_id] = {
        "id": module3_id,
        "name": "Order Processing Engine",
        "description": "Core order management including creation, validation, and fulfillment workflows",
        "status": "pending",
        "priority": "critical",
        "wave_id": wave2_id,
        "estimated_hours": 200,
        "actual_hours": None,
        "dependencies": "Authentication Service, Payment Gateway, Inventory Service",
        "notes": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[MODULES][module4_id] = {
        "id": module4_id,
        "name": "Report Generator",
        "description": "PDF and Excel report generation for sales and inventory reports",
        "status": "pending",
        "priority": "medium",
        "wave_id": wave2_id,
        "estimated_hours": 80,
        "actual_hours": None,
        "dependencies": "Database connector",
        "notes": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[MODULES][module5_id] = {
        "id": module5_id,
        "name": "Email Notification Service",
        "description": "SMTP-based email notification system for transactional and marketing emails",
        "status": "pending",
        "priority": "low",
        "wave_id": None,
        "estimated_hours": 60,
        "actual_hours": None,
        "dependencies": "Template engine",
        "notes": "Not yet assigned to a wave",
        "created_at": now,
        "updated_at": now,
    }
    
    # Create defects
    defect1_id = str(uuid.uuid4())
    defect2_id = str(uuid.uuid4())
    defect3_id = str(uuid.uuid4())
    
    store[DEFECTS][defect1_id] = {
        "id": defect1_id,
        "defect_number": "DEF-001",
        "title": "JWT token expiration not handled correctly",
        "description": "When JWT tokens expire, the system throws an unhandled exception instead of redirecting to login",
        "status": "open",
        "severity": "high",
        "module_id": module1_id,
        "steps_to_reproduce": "1. Login to the system\n2. Wait for token to expire (30 minutes)\n3. Try to access a protected resource\n4. Observe 500 error instead of redirect",
        "assignee": "John Smith",
        "resolution_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[DEFECTS][defect2_id] = {
        "id": defect2_id,
        "defect_number": "DEF-002",
        "title": "Session data not properly serialized",
        "description": "Complex objects in session are not being serialized correctly when migrating from PHP serialize to JSON",
        "status": "in_progress",
        "severity": "critical",
        "module_id": module1_id,
        "steps_to_reproduce": "1. Store a DateTime object in session\n2. Retrieve it after page reload\n3. Object is corrupted",
        "assignee": "Jane Doe",
        "resolution_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[DEFECTS][defect3_id] = {
        "id": defect3_id,
        "defect_number": "DEF-003",
        "title": "Password hashing algorithm compatibility",
        "description": "PHP password_hash uses bcrypt by default, need to ensure Jakarta EE implementation is compatible",
        "status": "open",
        "severity": "medium",
        "module_id": module1_id,
        "steps_to_reproduce": "1. Hash password with PHP\n2. Verify with Jakarta EE\n3. Verification fails",
        "assignee": None,
        "resolution_notes": None,
        "created_at": now,
        "updated_at": now,
    }