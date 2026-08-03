"""Core business logic for the Migration Tracker API."""
import uuid
from datetime import datetime
from typing import Any, Optional

from src.schemas import (
    ModuleCreate, ModuleUpdate,
    DefectCreate, DefectUpdate,
    QualityMetricCreate,
)

# Collection keys
MODULES = "modules"
DEFECTS = "defects"
QUALITY_METRICS = "quality_metrics"

# Default target values for quality metrics
DEFAULT_TARGETS = {
    "test_coverage": 80.0,
    "lighthouse_score": 90.0,
    "bundle_size": 400.0,
    "fcp": 1.5,
    "tti": 2.5,
}


def _compute_passes_threshold(metric_type: str, value: float, target_value: Optional[float]) -> bool:
    """Compute whether a metric passes its threshold."""
    target = target_value if target_value is not None else DEFAULT_TARGETS.get(metric_type)
    if target is None:
        return False
    if metric_type in ["test_coverage", "lighthouse_score"]:
        return value >= target
    else:  # bundle_size, fcp, tti - lower is better
        return value <= target


def _get_defect_count(store: dict[str, Any], module_id: str) -> int:
    """Count defects for a module."""
    return sum(1 for d in store[DEFECTS].values() if d.get("module_id") == module_id)


def _get_module_name(store: dict[str, Any], module_id: str) -> Optional[str]:
    """Get module name by ID."""
    module = store[MODULES].get(module_id)
    return module.get("name") if module else None


def _next_defect_number(store: dict[str, Any]) -> str:
    """Generate the next defect number."""
    count = len(store[DEFECTS])
    return f"DEF-{count + 1:03d}"


def _check_module_name_unique(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    """Check if module name is unique."""
    for mod_id, mod in store[MODULES].items():
        if mod.get("name", "").lower() == name.lower() and mod_id != exclude_id:
            return False
    return True


# Module Functions
def create_module(store: dict[str, Any], data: ModuleCreate) -> Optional[dict]:
    """Create a new module."""
    if not _check_module_name_unique(store, data.name):
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[MODULES][record_id] = record
    
    result = dict(record)
    result["defect_count"] = 0
    return result


def get_module(store: dict[str, Any], module_id: str) -> Optional[dict]:
    """Get a module by ID."""
    record = store[MODULES].get(module_id)
    if not record:
        return None
    result = dict(record)
    result["defect_count"] = _get_defect_count(store, module_id)
    return result


def get_modules(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    phase: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get all modules with filtering, sorting, and pagination."""
    items = list(store[MODULES].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by phase
    if phase:
        items = [i for i in items if i.get("phase") == phase]
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add defect_count to each module
    result_items = []
    for item in paginated:
        item_copy = dict(item)
        item_copy["defect_count"] = _get_defect_count(store, item["id"])
        result_items.append(item_copy)
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_module(store: dict[str, Any], module_id: str, data: ModuleUpdate) -> Optional[dict | str]:
    """Update a module."""
    record = store[MODULES].get(module_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check name uniqueness if being changed
    if "name" in update_data and update_data["name"] != record.get("name"):
        if not _check_module_name_unique(store, update_data["name"], module_id):
            return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    result = dict(record)
    result["defect_count"] = _get_defect_count(store, module_id)
    return result


def delete_module(store: dict[str, Any], module_id: str) -> bool:
    """Delete a module and cascade to defects and quality metrics."""
    if module_id not in store[MODULES]:
        return False
    
    # Cascade delete defects
    defects_to_delete = [d_id for d_id, d in store[DEFECTS].items() if d.get("module_id") == module_id]
    for d_id in defects_to_delete:
        del store[DEFECTS][d_id]
    
    # Cascade delete quality metrics
    metrics_to_delete = [m_id for m_id, m in store[QUALITY_METRICS].items() if m.get("module_id") == module_id]
    for m_id in metrics_to_delete:
        del store[QUALITY_METRICS][m_id]
    
    del store[MODULES][module_id]
    return True


# Defect Functions
def create_defect(store: dict[str, Any], data: DefectCreate) -> Optional[dict]:
    """Create a new defect."""
    # Validate module exists
    if data.module_id not in store[MODULES]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "defect_number": _next_defect_number(store),
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[DEFECTS][record_id] = record
    
    result = dict(record)
    result["module_name"] = _get_module_name(store, data.module_id)
    return result


def get_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    """Get a defect by ID."""
    record = store[DEFECTS].get(defect_id)
    if not record:
        return None
    result = dict(record)
    result["module_name"] = _get_module_name(store, record.get("module_id"))
    return result


def get_defects(
    store: dict[str, Any],
    search: Optional[str] = None,
    module_id: Optional[str] = None,
    priority: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get all defects with filtering, sorting, and pagination."""
    items = list(store[DEFECTS].values())
    
    # Search by title or description
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("title", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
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
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add module_name to each defect
    result_items = []
    for item in paginated:
        item_copy = dict(item)
        item_copy["module_name"] = _get_module_name(store, item.get("module_id"))
        result_items.append(item_copy)
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_defect(store: dict[str, Any], defect_id: str, data: DefectUpdate) -> Optional[dict]:
    """Update a defect (module_id is immutable)."""
    record = store[DEFECTS].get(defect_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    result = dict(record)
    result["module_name"] = _get_module_name(store, record.get("module_id"))
    return result


def delete_defect(store: dict[str, Any], defect_id: str) -> bool:
    """Delete a defect."""
    if defect_id not in store[DEFECTS]:
        return False
    del store[DEFECTS][defect_id]
    return True


# Quality Metric Functions
def create_quality_metric(store: dict[str, Any], data: QualityMetricCreate) -> Optional[dict]:
    """Create a new quality metric."""
    # Validate module exists
    if data.module_id not in store[MODULES]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "recorded_at": now,
    }
    store[QUALITY_METRICS][record_id] = record
    
    result = dict(record)
    result["module_name"] = _get_module_name(store, data.module_id)
    result["passes_threshold"] = _compute_passes_threshold(
        data.metric_type, data.value, data.target_value
    )
    return result


def get_quality_metric(store: dict[str, Any], metric_id: str) -> Optional[dict]:
    """Get a quality metric by ID."""
    record = store[QUALITY_METRICS].get(metric_id)
    if not record:
        return None
    result = dict(record)
    result["module_name"] = _get_module_name(store, record.get("module_id"))
    result["passes_threshold"] = _compute_passes_threshold(
        record.get("metric_type"), record.get("value"), record.get("target_value")
    )
    return result


def get_quality_metrics(
    store: dict[str, Any],
    module_id: Optional[str] = None,
    metric_type: Optional[str] = None,
    sort_by: str = "recorded_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get all quality metrics with filtering, sorting, and pagination."""
    items = list(store[QUALITY_METRICS].values())
    
    # Filter by module_id
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]
    
    # Filter by metric_type
    if metric_type:
        items = [i for i in items if i.get("metric_type") == metric_type]
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add computed fields
    result_items = []
    for item in paginated:
        item_copy = dict(item)
        item_copy["module_name"] = _get_module_name(store, item.get("module_id"))
        item_copy["passes_threshold"] = _compute_passes_threshold(
            item.get("metric_type"), item.get("value"), item.get("target_value")
        )
        result_items.append(item_copy)
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def delete_quality_metric(store: dict[str, Any], metric_id: str) -> bool:
    """Delete a quality metric."""
    if metric_id not in store[QUALITY_METRICS]:
        return False
    del store[QUALITY_METRICS][metric_id]
    return True


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    """Get aggregated dashboard statistics."""
    modules = list(store[MODULES].values())
    defects = list(store[DEFECTS].values())
    metrics = list(store[QUALITY_METRICS].values())
    
    total_modules = len(modules)
    
    # Modules by status
    modules_by_status = {
        "not_started": 0,
        "in_progress": 0,
        "testing": 0,
        "deployed": 0,
        "completed": 0,
    }
    for module in modules:
        status = module.get("status")
        if status in modules_by_status:
            modules_by_status[status] += 1
    
    # Modules by phase
    modules_by_phase = {
        "phase_0": 0,
        "phase_1": 0,
        "phase_2": 0,
        "phase_3": 0,
        "phase_4": 0,
    }
    for module in modules:
        phase = module.get("phase")
        if phase in modules_by_phase:
            modules_by_phase[phase] += 1
    
    total_defects = len(defects)
    open_defects = sum(1 for d in defects if d.get("status") == "open")
    
    # Defects by priority
    defects_by_priority = {"P0": 0, "P1": 0, "P2": 0, "P3": 0}
    for defect in defects:
        priority = defect.get("priority")
        if priority in defects_by_priority:
            defects_by_priority[priority] += 1
    
    # Average traffic percentage
    if modules:
        average_traffic = sum(m.get("traffic_percentage", 0) for m in modules) / len(modules)
    else:
        average_traffic = 0.0
    
    # Quality gates - get latest metric per module/type combo
    latest_metrics: dict[str, dict] = {}
    for metric in metrics:
        key = f"{metric.get('module_id')}_{metric.get('metric_type')}"
        existing = latest_metrics.get(key)
        if not existing or metric.get("recorded_at") > existing.get("recorded_at"):
            latest_metrics[key] = metric
    
    quality_gates_total = len(latest_metrics)
    quality_gates_passed = sum(
        1 for m in latest_metrics.values()
        if _compute_passes_threshold(m.get("metric_type"), m.get("value"), m.get("target_value"))
    )
    
    return {
        "total_modules": total_modules,
        "modules_by_status": modules_by_status,
        "modules_by_phase": modules_by_phase,
        "total_defects": total_defects,
        "open_defects": open_defects,
        "defects_by_priority": defects_by_priority,
        "average_traffic_percentage": round(average_traffic, 2),
        "quality_gates_passed": quality_gates_passed,
        "quality_gates_total": quality_gates_total,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    if store[MODULES]:
        return  # Already seeded
    
    # Create sample modules
    from src.schemas import ModuleCreate, DefectCreate, QualityMetricCreate
    
    module1_data = ModuleCreate(
        name="User Authentication",
        description="Login, registration, and session management",
        phase="phase_2",
        status="in_progress",
        traffic_percentage=45,
        owner="Alice Chen",
        target_week=12,
    )
    module1 = create_module(store, module1_data)
    
    module2_data = ModuleCreate(
        name="Dashboard",
        description="Main dashboard with analytics and metrics",
        phase="phase_1",
        status="testing",
        traffic_percentage=75,
        owner="Bob Martinez",
        target_week=10,
    )
    module2 = create_module(store, module2_data)
    
    module3_data = ModuleCreate(
        name="Settings Panel",
        description="User preferences and configuration",
        phase="phase_0",
        status="not_started",
        traffic_percentage=0,
        owner="Carol Johnson",
        target_week=18,
    )
    module3 = create_module(store, module3_data)
    
    module4_data = ModuleCreate(
        name="Notification System",
        description="Real-time alerts and email notifications",
        phase="phase_3",
        status="deployed",
        traffic_percentage=90,
        owner="David Kim",
        target_week=8,
    )
    module4 = create_module(store, module4_data)
    
    module5_data = ModuleCreate(
        name="Report Generator",
        description="PDF and CSV export functionality",
        phase="phase_4",
        status="completed",
        traffic_percentage=100,
        owner="Eva Williams",
        target_week=6,
    )
    module5 = create_module(store, module5_data)
    
    # Create sample defects
    defect1_data = DefectCreate(
        title="OAuth token refresh fails intermittently",
        description="Users are being logged out unexpectedly when token refresh occurs",
        module_id=module1["id"],
        priority="P0",
        status="in_progress",
        assignee="Alice Chen",
    )
    create_defect(store, defect1_data)
    
    defect2_data = DefectCreate(
        title="Dashboard charts not rendering on Safari",
        description="Charts show blank on Safari 15+",
        module_id=module2["id"],
        priority="P1",
        status="open",
        assignee="Bob Martinez",
    )
    create_defect(store, defect2_data)
    
    defect3_data = DefectCreate(
        title="Memory leak in real-time updates",
        description="Memory usage grows over time with WebSocket connections",
        module_id=module4["id"],
        priority="P2",
        status="resolved",
        assignee="David Kim",
        resolution_notes="Fixed by properly cleaning up subscriptions",
    )
    create_defect(store, defect3_data)
    
    defect4_data = DefectCreate(
        title="PDF export truncates long tables",
        description="Tables with more than 50 rows get cut off",
        module_id=module5["id"],
        priority="P3",
        status="closed",
        assignee="Eva Williams",
        resolution_notes="Added pagination to PDF exports",
    )
    create_defect(store, defect4_data)
    
    # Create sample quality metrics
    metric1_data = QualityMetricCreate(
        module_id=module1["id"],
        metric_type="test_coverage",
        value=72.5,
        target_value=80.0,
        notes="Need more integration tests",
    )
    create_quality_metric(store, metric1_data)
    
    metric2_data = QualityMetricCreate(
        module_id=module2["id"],
        metric_type="lighthouse_score",
        value=92.0,
        target_value=90.0,
        notes="Performance optimizations complete",
    )
    create_quality_metric(store, metric2_data)
    
    metric3_data = QualityMetricCreate(
        module_id=module4["id"],
        metric_type="bundle_size",
        value=385.0,
        target_value=400.0,
        notes="Under budget after tree shaking",
    )
    create_quality_metric(store, metric3_data)
    
    metric4_data = QualityMetricCreate(
        module_id=module5["id"],
        metric_type="fcp",
        value=1.2,
        target_value=1.5,
        notes="First contentful paint within target",
    )
    create_quality_metric(store, metric4_data)
    
    metric5_data = QualityMetricCreate(
        module_id=module5["id"],
        metric_type="tti",
        value=2.1,
        target_value=2.5,
        notes="Time to interactive acceptable",
    )
    create_quality_metric(store, metric5_data)