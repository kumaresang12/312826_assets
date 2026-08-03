import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    WaveCreate, WaveUpdate,
    ApplicationCreate, ApplicationUpdate,
    DefectCreate, DefectUpdate
)
from src.database import get_store

_WAVES = "waves"
_APPLICATIONS = "applications"
_DEFECTS = "defects"

# Defect number counter
_defect_counter = {"value": 0}


def _next_defect_number(store: dict[str, Any]) -> str:
    """Generate next defect number."""
    existing_count = len(store[_DEFECTS])
    _defect_counter["value"] = max(_defect_counter["value"], existing_count) + 1
    return f"DEF-{_defect_counter['value']:04d}"


# Wave Functions
def create_wave(store: dict[str, Any], data: WaveCreate) -> dict:
    if data.end_date < data.start_date:
        return {"error": "end_date must be >= start_date"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "start_date": data.start_date,
        "end_date": data.end_date,
        "status": "planned",
        "created_at": now,
        "updated_at": now,
    }
    store[_WAVES][record_id] = record
    return _enrich_wave(store, record)


def get_wave(store: dict[str, Any], wave_id: str) -> Optional[dict]:
    record = store[_WAVES].get(wave_id)
    if record is None:
        return None
    return _enrich_wave(store, record)


def get_waves(store: dict[str, Any], search: str = None, status: str = None,
              sort_by: str = "start_date", order: str = "asc",
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_WAVES].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    
    def sort_key(i):
        val = i.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, (date, datetime)):
            return val.isoformat()
        return str(val)
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_wave(store, w) for w in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_wave(store: dict[str, Any], wave_id: str, data: WaveUpdate) -> Optional[dict]:
    record = store[_WAVES].get(wave_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    start_date = update_data.get("start_date", record.get("start_date"))
    end_date = update_data.get("end_date", record.get("end_date"))
    if end_date < start_date:
        return {"error": "end_date must be >= start_date"}
    
    new_status = update_data.get("status")
    if new_status == "completed":
        apps = [a for a in store[_APPLICATIONS].values() if a.get("wave_id") == wave_id]
        in_progress_apps = [a for a in apps if a.get("status") == "in_progress"]
        if in_progress_apps:
            return {"error": "Cannot complete wave with applications still in progress"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_wave(store, record)


def delete_wave(store: dict[str, Any], wave_id: str) -> Optional[bool]:
    if wave_id not in store[_WAVES]:
        return None
    
    assigned_apps = [a for a in store[_APPLICATIONS].values() if a.get("wave_id") == wave_id]
    if assigned_apps:
        return {"error": "Cannot delete wave with assigned applications"}
    
    del store[_WAVES][wave_id]
    return True


def _enrich_wave(store: dict[str, Any], wave: dict) -> dict:
    app_count = sum(1 for a in store[_APPLICATIONS].values() if a.get("wave_id") == wave["id"])
    return {**wave, "application_count": app_count}


# Application Functions
def create_application(store: dict[str, Any], data: ApplicationCreate) -> dict:
    if data.wave_id and data.wave_id not in store[_WAVES]:
        return {"error": "Wave not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "priority": data.priority,
        "status": "pending",
        "wave_id": data.wave_id,
        "owner": data.owner,
        "repository_url": data.repository_url,
        "estimated_effort_days": data.estimated_effort_days,
        "completion_percentage": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[_APPLICATIONS][record_id] = record
    return _enrich_application(store, record)


def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store[_APPLICATIONS].get(application_id)
    if record is None:
        return None
    return _enrich_application(store, record)


def get_applications(store: dict[str, Any], search: str = None, status: str = None,
                     wave_id: str = None, priority: str = None,
                     sort_by: str = "created_at", order: str = "desc",
                     page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_APPLICATIONS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    reverse = (order == "desc")
    
    def sort_key(i):
        val = i.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, datetime):
            return val.isoformat()
        return str(val)
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_application(store, a) for a in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_application(store: dict[str, Any], application_id: str, data: ApplicationUpdate) -> Optional[dict]:
    record = store[_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "wave_id" in update_data and update_data["wave_id"] is not None:
        if update_data["wave_id"] not in store[_WAVES]:
            return {"error": "Wave not found"}
    
    new_status = update_data.get("status")
    new_completion = update_data.get("completion_percentage", record.get("completion_percentage", 0))
    if new_status == "completed" and new_completion != 100:
        update_data["completion_percentage"] = 100
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_application(store, record)


def delete_application(store: dict[str, Any], application_id: str) -> bool:
    if application_id not in store[_APPLICATIONS]:
        return False
    
    defects_to_delete = [d_id for d_id, d in store[_DEFECTS].items() if d.get("application_id") == application_id]
    for d_id in defects_to_delete:
        del store[_DEFECTS][d_id]
    
    del store[_APPLICATIONS][application_id]
    return True


def _enrich_application(store: dict[str, Any], app: dict) -> dict:
    wave_name = None
    if app.get("wave_id"):
        wave = store[_WAVES].get(app["wave_id"])
        if wave:
            wave_name = wave.get("name")
    
    defect_count = sum(1 for d in store[_DEFECTS].values() if d.get("application_id") == app["id"])
    
    return {**app, "wave_name": wave_name, "defect_count": defect_count}


# Defect Functions
def create_defect(store: dict[str, Any], data: DefectCreate) -> dict:
    if data.application_id not in store[_APPLICATIONS]:
        return {"error": "Application not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    defect_number = _next_defect_number(store)
    
    record = {
        "id": record_id,
        "defect_number": defect_number,
        "title": data.title,
        "description": data.description,
        "application_id": data.application_id,
        "severity": data.severity,
        "status": "open",
        "reported_by": data.reported_by,
        "assigned_to": None,
        "resolution_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_DEFECTS][record_id] = record
    return _enrich_defect(store, record)


def get_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    record = store[_DEFECTS].get(defect_id)
    if record is None:
        return None
    return _enrich_defect(store, record)


def get_defects(store: dict[str, Any], search: str = None, application_id: str = None,
                severity: str = None, status: str = None,
                sort_by: str = "created_at", order: str = "desc",
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_DEFECTS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]
    
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    
    def sort_key(i):
        val = i.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, datetime):
            return val.isoformat()
        return str(val)
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_defect(store, d) for d in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_defect(store: dict[str, Any], defect_id: str, data: DefectUpdate) -> Optional[dict]:
    record = store[_DEFECTS].get(defect_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_defect(store, record)


def delete_defect(store: dict[str, Any], defect_id: str) -> bool:
    if defect_id not in store[_DEFECTS]:
        return False
    del store[_DEFECTS][defect_id]
    return True


def _enrich_defect(store: dict[str, Any], defect: dict) -> dict:
    app_name = ""
    app = store[_APPLICATIONS].get(defect.get("application_id"))
    if app:
        app_name = app.get("name", "")
    return {**defect, "application_name": app_name}


# Dashboard Stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    applications = list(store[_APPLICATIONS].values())
    waves = list(store[_WAVES].values())
    defects = list(store[_DEFECTS].values())
    
    total_applications = len(applications)
    completed_applications = sum(1 for a in applications if a.get("status") == "completed")
    in_progress_applications = sum(1 for a in applications if a.get("status") == "in_progress")
    pending_applications = sum(1 for a in applications if a.get("status") == "pending")
    
    total_waves = len(waves)
    active_waves = sum(1 for w in waves if w.get("status") == "active")
    
    open_defects = sum(1 for d in defects if d.get("status") == "open")
    critical_defects = sum(1 for d in defects if d.get("severity") == "critical" and d.get("status") in ["open", "in_progress"])
    
    if total_applications > 0:
        overall_completion_percentage = sum(a.get("completion_percentage", 0) for a in applications) // total_applications
    else:
        overall_completion_percentage = 0
    
    return {
        "total_applications": total_applications,
        "completed_applications": completed_applications,
        "in_progress_applications": in_progress_applications,
        "pending_applications": pending_applications,
        "total_waves": total_waves,
        "active_waves": active_waves,
        "open_defects": open_defects,
        "critical_defects": critical_defects,
        "overall_completion_percentage": overall_completion_percentage
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_WAVES]:
        return
    
    today = date.today()
    
    wave1_data = WaveCreate(
        name="Wave 1 - Core Components",
        description="Migration of core shared components and utilities",
        start_date=today,
        end_date=today + timedelta(days=60)
    )
    wave1 = create_wave(store, wave1_data)
    
    wave2_data = WaveCreate(
        name="Wave 2 - Customer Portal",
        description="Migration of customer-facing portal applications",
        start_date=today + timedelta(days=30),
        end_date=today + timedelta(days=120)
    )
    wave2 = create_wave(store, wave2_data)
    
    wave3_data = WaveCreate(
        name="Wave 3 - Admin Dashboard",
        description="Migration of internal admin dashboard applications",
        start_date=today + timedelta(days=90),
        end_date=today + timedelta(days=180)
    )
    wave3 = create_wave(store, wave3_data)
    
    store[_WAVES][wave1["id"]]["status"] = "active"
    store[_WAVES][wave1["id"]]["updated_at"] = datetime.utcnow()
    
    app1_data = ApplicationCreate(
        name="Shared UI Components",
        description="Core UI component library used across all applications",
        priority="critical",
        wave_id=wave1["id"],
        owner="John Smith",
        repository_url="https://github.com/company/shared-ui",
        estimated_effort_days=45
    )
    app1 = create_application(store, app1_data)
    store[_APPLICATIONS][app1["id"]]["status"] = "in_progress"
    store[_APPLICATIONS][app1["id"]]["completion_percentage"] = 65
    store[_APPLICATIONS][app1["id"]]["updated_at"] = datetime.utcnow()
    
    app2_data = ApplicationCreate(
        name="Customer Dashboard",
        description="Main customer-facing dashboard for account management",
        priority="high",
        wave_id=wave2["id"],
        owner="Jane Doe",
        repository_url="https://github.com/company/customer-dashboard",
        estimated_effort_days=60
    )
    app2 = create_application(store, app2_data)
    store[_APPLICATIONS][app2["id"]]["status"] = "pending"
    store[_APPLICATIONS][app2["id"]]["completion_percentage"] = 0
    
    app3_data = ApplicationCreate(
        name="Payment Processing UI",
        description="Payment and billing interface for customers",
        priority="critical",
        wave_id=wave2["id"],
        owner="Bob Wilson",
        repository_url="https://github.com/company/payment-ui",
        estimated_effort_days=30
    )
    app3 = create_application(store, app3_data)
    store[_APPLICATIONS][app3["id"]]["status"] = "testing"
    store[_APPLICATIONS][app3["id"]]["completion_percentage"] = 85
    store[_APPLICATIONS][app3["id"]]["updated_at"] = datetime.utcnow()
    
    app4_data = ApplicationCreate(
        name="Admin User Management",
        description="Internal tool for managing user accounts and permissions",
        priority="medium",
        wave_id=wave3["id"],
        owner="Alice Johnson",
        repository_url="https://github.com/company/admin-users",
        estimated_effort_days=40
    )
    app4 = create_application(store, app4_data)
    
    app5_data = ApplicationCreate(
        name="Legacy Reporting Module",
        description="Old reporting system scheduled for migration",
        priority="low",
        wave_id=None,
        owner="Charlie Brown",
        estimated_effort_days=90
    )
    app5 = create_application(store, app5_data)
    store[_APPLICATIONS][app5["id"]]["status"] = "on_hold"
    
    defect1_data = DefectCreate(
        title="Button styling inconsistent in dark mode",
        description="The primary button component shows incorrect colors when dark mode is enabled. The hover state also doesn't match the design spec.",
        application_id=app1["id"],
        severity="medium",
        reported_by="QA Team"
    )
    defect1 = create_defect(store, defect1_data)
    store[_DEFECTS][defect1["id"]]["status"] = "in_progress"
    store[_DEFECTS][defect1["id"]]["assigned_to"] = "John Smith"
    
    defect2_data = DefectCreate(
        title="Memory leak in data table component",
        description="When scrolling through large datasets, the data table component doesn't properly clean up event listeners, causing memory usage to grow indefinitely.",
        application_id=app1["id"],
        severity="critical",
        reported_by="Performance Team"
    )
    create_defect(store, defect2_data)
    
    defect3_data = DefectCreate(
        title="Payment form validation error",
        description="Credit card expiry date field accepts invalid dates. Need to add proper validation for month/year combinations.",
        application_id=app3["id"],
        severity="high",
        reported_by="Security Team"
    )
    defect3 = create_defect(store, defect3_data)
    store[_DEFECTS][defect3["id"]]["status"] = "resolved"
    store[_DEFECTS][defect3["id"]]["assigned_to"] = "Bob Wilson"
    store[_DEFECTS][defect3["id"]]["resolution_notes"] = "Added comprehensive date validation using date-fns library"
    
    defect4_data = DefectCreate(
        title="Mobile responsive layout broken",
        description="The payment form doesn't render correctly on screens smaller than 375px width.",
        application_id=app3["id"],
        severity="medium",
        reported_by="Mobile Team"
    )
    create_defect(store, defect4_data)