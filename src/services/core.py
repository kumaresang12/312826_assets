import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ModuleCreate, ModuleUpdate,
    DefectCreate, DefectUpdate,
    MetricCreate
)

_MODULES = "modules"
_DEFECTS = "defects"
_METRICS = "metrics"

# Counter for defect numbers
_defect_counter = {"value": 0}


def _compute_progress_percent(migrated: int, total: int) -> float:
    if total == 0:
        return 0.0
    return round((migrated / total) * 100, 2)


def _next_defect_number(store: dict[str, Any]) -> str:
    _defect_counter["value"] += 1
    return f"DEF-{_defect_counter['value']:03d}"


# Module Functions
def create_module(store: dict[str, Any], data: ModuleCreate) -> Optional[dict]:
    # Check name uniqueness
    for existing in store[_MODULES].values():
        if existing["name"].lower() == data.name.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "phase": data.phase,
        "status": "pending",
        "total_components": data.total_components,
        "migrated_components": 0,
        "progress_percent": 0.0,
        "target_date": data.target_date,
        "assigned_lead": data.assigned_lead,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store[_MODULES][record_id] = record
    return record


def get_module(store: dict[str, Any], module_id: str) -> Optional[dict]:
    return store[_MODULES].get(module_id)


def get_modules(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    phase: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_MODULES].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by phase
    if phase:
        items = [i for i in items if i.get("phase") == phase]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, (datetime, date)):
            return val.isoformat()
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


def update_module(store: dict[str, Any], module_id: str, data: ModuleUpdate) -> Optional[Any]:
    record = store[_MODULES].get(module_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check name uniqueness if name is being updated
    if "name" in update_data:
        for existing_id, existing in store[_MODULES].items():
            if existing_id != module_id and existing["name"].lower() == update_data["name"].lower():
                return "name_exists"
    
    # Validate migrated_components <= total_components
    new_migrated = update_data.get("migrated_components", record["migrated_components"])
    new_total = update_data.get("total_components", record["total_components"])
    if new_migrated > new_total:
        return "validation_error"
    
    for field, value in update_data.items():
        record[field] = value
    
    # Recalculate progress_percent
    record["progress_percent"] = _compute_progress_percent(
        record["migrated_components"],
        record["total_components"]
    )
    record["updated_at"] = datetime.utcnow()
    return record


def delete_module(store: dict[str, Any], module_id: str) -> bool:
    if module_id not in store[_MODULES]:
        return False
    
    # Cascade delete defects
    defects_to_delete = [
        d_id for d_id, d in store[_DEFECTS].items()
        if d.get("module_id") == module_id
    ]
    for d_id in defects_to_delete:
        del store[_DEFECTS][d_id]
    
    # Cascade delete metrics
    metrics_to_delete = [
        m_id for m_id, m in store[_METRICS].items()
        if m.get("module_id") == module_id
    ]
    for m_id in metrics_to_delete:
        del store[_METRICS][m_id]
    
    del store[_MODULES][module_id]
    return True


# Defect Functions
def create_defect(store: dict[str, Any], data: DefectCreate) -> Optional[dict]:
    # Validate module exists
    if data.module_id not in store[_MODULES]:
        return None
    
    module = store[_MODULES][data.module_id]
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "defect_number": _next_defect_number(store),
        "module_id": data.module_id,
        "module_name": module["name"],
        "title": data.title,
        "description": data.description,
        "priority": data.priority,
        "status": "open",
        "reporter": data.reporter,
        "assignee": data.assignee,
        "resolution_notes": None,
        "resolved_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_DEFECTS][record_id] = record
    return record


def get_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    defect = store[_DEFECTS].get(defect_id)
    if defect:
        # Ensure module_name is current
        module = store[_MODULES].get(defect["module_id"])
        if module:
            defect["module_name"] = module["name"]
    return defect


def get_defects(
    store: dict[str, Any],
    search: str = None,
    module_id: str = None,
    priority: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_DEFECTS].values())
    
    # Update module_name for all defects
    for item in items:
        module = store[_MODULES].get(item["module_id"])
        if module:
            item["module_name"] = module["name"]
    
    # Search by title and description
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("title", "").lower()
            or search_lower in i.get("description", "").lower()
        ]
    
    # Filter by module_id
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]
    
    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, (datetime, date)):
            return val.isoformat()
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


def update_defect(store: dict[str, Any], defect_id: str, data: DefectUpdate) -> Optional[dict]:
    record = store[_DEFECTS].get(defect_id)
    if not record:
        return None
    
    old_status = record["status"]
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    
    # Set resolved_at when status changes to resolved or closed
    new_status = record["status"]
    if new_status in ("resolved", "closed") and old_status not in ("resolved", "closed"):
        record["resolved_at"] = datetime.utcnow()
    
    record["updated_at"] = datetime.utcnow()
    
    # Update module_name
    module = store[_MODULES].get(record["module_id"])
    if module:
        record["module_name"] = module["name"]
    
    return record


def delete_defect(store: dict[str, Any], defect_id: str) -> bool:
    if defect_id not in store[_DEFECTS]:
        return False
    del store[_DEFECTS][defect_id]
    return True


# Metric Functions
def create_metric(store: dict[str, Any], data: MetricCreate) -> Optional[dict]:
    # Validate module exists
    if data.module_id not in store[_MODULES]:
        return None
    
    module = store[_MODULES][data.module_id]
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "module_id": data.module_id,
        "module_name": module["name"],
        "unit_test_coverage": data.unit_test_coverage,
        "integration_test_coverage": data.integration_test_coverage,
        "e2e_test_coverage": data.e2e_test_coverage,
        "lighthouse_score": data.lighthouse_score,
        "bundle_size_kb": data.bundle_size_kb,
        "build_time_seconds": data.build_time_seconds,
        "recorded_at": now,
        "created_at": now,
    }
    store[_METRICS][record_id] = record
    return record


def get_metric(store: dict[str, Any], metric_id: str) -> Optional[dict]:
    metric = store[_METRICS].get(metric_id)
    if metric:
        # Ensure module_name is current
        module = store[_MODULES].get(metric["module_id"])
        if module:
            metric["module_name"] = module["name"]
    return metric


def get_metrics(
    store: dict[str, Any],
    module_id: str = None,
    sort_by: str = "recorded_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_METRICS].values())
    
    # Update module_name for all metrics
    for item in items:
        module = store[_MODULES].get(item["module_id"])
        if module:
            item["module_name"] = module["name"]
    
    # Filter by module_id
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, (datetime, date)):
            return val.isoformat()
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


def delete_metric(store: dict[str, Any], metric_id: str) -> bool:
    if metric_id not in store[_METRICS]:
        return False
    del store[_METRICS][metric_id]
    return True


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    modules = list(store[_MODULES].values())
    defects = list(store[_DEFECTS].values())
    metrics = list(store[_METRICS].values())
    
    total_modules = len(modules)
    completed_modules = sum(1 for m in modules if m["status"] == "completed")
    in_progress_modules = sum(1 for m in modules if m["status"] == "in_progress")
    
    total_components = sum(m["total_components"] for m in modules)
    migrated_components = sum(m["migrated_components"] for m in modules)
    
    overall_progress_percent = 0.0
    if total_components > 0:
        overall_progress_percent = round((migrated_components / total_components) * 100, 2)
    
    open_defects = sum(1 for d in defects if d["status"] == "open")
    critical_defects = sum(
        1 for d in defects
        if d["priority"] in ("p0", "p1") and d["status"] in ("open", "in_progress")
    )
    
    # Calculate avg test coverage and lighthouse score from latest metrics per module
    latest_metrics_by_module = {}
    for metric in metrics:
        mid = metric["module_id"]
        if mid not in latest_metrics_by_module:
            latest_metrics_by_module[mid] = metric
        else:
            if metric["recorded_at"] > latest_metrics_by_module[mid]["recorded_at"]:
                latest_metrics_by_module[mid] = metric
    
    latest_metrics = list(latest_metrics_by_module.values())
    
    avg_unit_test_coverage = 0.0
    avg_lighthouse_score = 0
    
    if latest_metrics:
        avg_unit_test_coverage = round(
            sum(m["unit_test_coverage"] for m in latest_metrics) / len(latest_metrics), 2
        )
        avg_lighthouse_score = round(
            sum(m["lighthouse_score"] for m in latest_metrics) / len(latest_metrics)
        )
    
    return {
        "total_modules": total_modules,
        "completed_modules": completed_modules,
        "in_progress_modules": in_progress_modules,
        "overall_progress_percent": overall_progress_percent,
        "total_components": total_components,
        "migrated_components": migrated_components,
        "open_defects": open_defects,
        "critical_defects": critical_defects,
        "avg_unit_test_coverage": avg_unit_test_coverage,
        "avg_lighthouse_score": avg_lighthouse_score
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[_MODULES]:
        return  # Already seeded
    
    # Create sample modules
    module1 = create_module(store, ModuleCreate(
        name="User Authentication Module",
        description="Core authentication and authorization components including login, logout, and session management",
        phase="phase_2",
        total_components=12,
        target_date=date.today() + timedelta(days=30),
        assigned_lead="Sarah Chen",
        notes="High priority - security critical"
    ))
    
    module2 = create_module(store, ModuleCreate(
        name="Dashboard Analytics",
        description="Main dashboard with charts, KPIs, and real-time data visualization",
        phase="phase_2",
        total_components=8,
        target_date=date.today() + timedelta(days=45),
        assigned_lead="Michael Rodriguez",
        notes="Depends on charting library migration"
    ))
    
    module3 = create_module(store, ModuleCreate(
        name="Report Generation Engine",
        description="PDF and Excel report generation with templates and scheduling",
        phase="phase_3",
        total_components=15,
        target_date=date.today() + timedelta(days=60),
        assigned_lead="Emily Watson",
        notes="Complex state management required"
    ))
    
    module4 = create_module(store, ModuleCreate(
        name="User Profile Management",
        description="User settings, preferences, and profile customization features",
        phase="phase_2",
        total_components=6,
        target_date=date.today() + timedelta(days=20),
        assigned_lead="David Kim",
        notes="Relatively straightforward migration"
    ))
    
    # Update some modules with progress
    if module1:
        update_module(store, module1["id"], ModuleUpdate(
            status="in_progress",
            migrated_components=5
        ))
    
    if module4:
        update_module(store, module4["id"], ModuleUpdate(
            status="testing",
            migrated_components=6
        ))
    
    # Create sample defects
    if module1:
        create_defect(store, DefectCreate(
            module_id=module1["id"],
            title="Token refresh fails on session timeout",
            description="When the user session times out after 30 minutes, the token refresh mechanism throws an uncaught exception instead of redirecting to login",
            priority="p0",
            reporter="QA Team",
            assignee="Sarah Chen"
        ))
        
        create_defect(store, DefectCreate(
            module_id=module1["id"],
            title="Password validation regex mismatch",
            description="The React password validator uses a different regex pattern than the Angular version, causing some valid passwords to be rejected",
            priority="p1",
            reporter="John Smith",
            assignee="Sarah Chen"
        ))
    
    if module2:
        create_defect(store, DefectCreate(
            module_id=module2["id"],
            title="Chart tooltip positioning incorrect on mobile",
            description="On mobile viewports, the chart tooltips appear outside the visible area when hovering over data points on the right side",
            priority="p2",
            reporter="Mobile QA",
            assignee="Michael Rodriguez"
        ))
    
    if module3:
        create_defect(store, DefectCreate(
            module_id=module3["id"],
            title="Excel export missing custom formatting",
            description="Custom cell formatting like conditional colors and borders are not preserved when exporting to Excel format",
            priority="p2",
            reporter="Business Analyst Team",
            assignee=None
        ))
    
    # Create sample metrics
    if module1:
        create_metric(store, MetricCreate(
            module_id=module1["id"],
            unit_test_coverage=78.5,
            integration_test_coverage=65.0,
            e2e_test_coverage=45.0,
            lighthouse_score=82,
            bundle_size_kb=245,
            build_time_seconds=38
        ))
    
    if module2:
        create_metric(store, MetricCreate(
            module_id=module2["id"],
            unit_test_coverage=85.0,
            integration_test_coverage=70.0,
            e2e_test_coverage=55.0,
            lighthouse_score=75,
            bundle_size_kb=380,
            build_time_seconds=52
        ))
    
    if module4:
        create_metric(store, MetricCreate(
            module_id=module4["id"],
            unit_test_coverage=92.0,
            integration_test_coverage=80.0,
            e2e_test_coverage=70.0,
            lighthouse_score=90,
            bundle_size_kb=120,
            build_time_seconds=22
        ))