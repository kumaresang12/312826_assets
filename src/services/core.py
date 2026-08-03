import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    WaveCreate, WaveUpdate,
    DefectCreate, DefectUpdate,
    MetricCreate
)
from src.database import get_store

_WAVES = "waves"
_DEFECTS = "defects"
_METRICS = "metrics"

# Counter for defect numbers
_defect_counter = 0


def _next_defect_number(store: dict[str, Any]) -> str:
    global _defect_counter
    _defect_counter = len(store[_DEFECTS]) + 1
    return f"DEF-{_defect_counter:04d}"


def _get_defect_count(store: dict[str, Any], wave_id: str) -> int:
    return sum(1 for d in store[_DEFECTS].values() if d.get("wave_id") == wave_id)


def _get_wave_name(store: dict[str, Any], wave_id: str) -> str:
    wave = store[_WAVES].get(wave_id)
    return wave.get("name", "") if wave else ""


# Wave Functions
def create_wave(store: dict[str, Any], data: WaveCreate) -> dict:
    # Check for duplicate wave_number
    for wave in store[_WAVES].values():
        if wave.get("wave_number") == data.wave_number:
            return {"error": "duplicate_wave_number"}
    
    # Validate dates
    if data.end_date < data.start_date:
        return {"error": "invalid_dates"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "wave_number": data.wave_number,
        "description": data.description,
        "start_date": data.start_date,
        "end_date": data.end_date,
        "status": "planned",
        "progress_percentage": 0.0,
        "target_coverage": data.target_coverage,
        "defect_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[_WAVES][record_id] = record
    return record


def get_waves(store: dict[str, Any], status: str = None, sort_by: str = "wave_number", order: str = "asc") -> list:
    items = list(store[_WAVES].values())
    
    # Add defect counts
    for item in items:
        item["defect_count"] = _get_defect_count(store, item["id"])
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or 0, reverse=reverse)
    
    return items


def get_wave(store: dict[str, Any], wave_id: str) -> Optional[dict]:
    wave = store[_WAVES].get(wave_id)
    if wave:
        wave["defect_count"] = _get_defect_count(store, wave_id)
    return wave


def update_wave(store: dict[str, Any], wave_id: str, data: WaveUpdate) -> Optional[dict]:
    record = store[_WAVES].get(wave_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate dates if updated
    new_start = update_data.get("start_date", record.get("start_date"))
    new_end = update_data.get("end_date", record.get("end_date"))
    if new_end < new_start:
        return {"error": "invalid_dates"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["defect_count"] = _get_defect_count(store, wave_id)
    return record


def delete_wave(store: dict[str, Any], wave_id: str) -> bool:
    if wave_id not in store[_WAVES]:
        return False
    
    # Cascade delete defects
    defects_to_delete = [d_id for d_id, d in store[_DEFECTS].items() if d.get("wave_id") == wave_id]
    for d_id in defects_to_delete:
        del store[_DEFECTS][d_id]
    
    # Cascade delete metrics
    metrics_to_delete = [m_id for m_id, m in store[_METRICS].items() if m.get("wave_id") == wave_id]
    for m_id in metrics_to_delete:
        del store[_METRICS][m_id]
    
    del store[_WAVES][wave_id]
    return True


# Defect Functions
def create_defect(store: dict[str, Any], data: DefectCreate) -> dict:
    # Verify wave exists
    if data.wave_id not in store[_WAVES]:
        return {"error": "wave_not_found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "defect_number": _next_defect_number(store),
        "title": data.title,
        "description": data.description,
        "severity": data.severity,
        "status": "open",
        "wave_id": data.wave_id,
        "wave_name": _get_wave_name(store, data.wave_id),
        "affected_component": data.affected_component,
        "assigned_to": data.assigned_to,
        "resolution_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_DEFECTS][record_id] = record
    return record


def get_defects(
    store: dict[str, Any],
    wave_id: str = None,
    severity: str = None,
    status: str = None,
    search: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_DEFECTS].values())
    
    # Add wave_name
    for item in items:
        item["wave_name"] = _get_wave_name(store, item.get("wave_id", ""))
    
    # Filters
    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    if status:
        items = [i for i in items if i.get("status") == status]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]
    
    # Sort - handle severity specially for proper ordering
    reverse = (order == "desc")
    if sort_by == "severity":
        severity_order = {"P0": 0, "P1": 1, "P2": 2, "P3": 3}
        items.sort(key=lambda i: severity_order.get(i.get("severity", "P3"), 3), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    defect = store[_DEFECTS].get(defect_id)
    if defect:
        defect["wave_name"] = _get_wave_name(store, defect.get("wave_id", ""))
    return defect


def update_defect(store: dict[str, Any], defect_id: str, data: DefectUpdate) -> Optional[dict]:
    record = store[_DEFECTS].get(defect_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["wave_name"] = _get_wave_name(store, record.get("wave_id", ""))
    return record


def delete_defect(store: dict[str, Any], defect_id: str) -> bool:
    if defect_id not in store[_DEFECTS]:
        return False
    del store[_DEFECTS][defect_id]
    return True


# Metric Functions
def create_metric(store: dict[str, Any], data: MetricCreate) -> dict:
    # Verify wave exists
    if data.wave_id not in store[_WAVES]:
        return {"error": "wave_not_found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "metric_type": data.metric_type,
        "value": data.value,
        "wave_id": data.wave_id,
        "wave_name": _get_wave_name(store, data.wave_id),
        "notes": data.notes,
        "recorded_at": now,
        "created_at": now,
    }
    store[_METRICS][record_id] = record
    return record


def get_metrics(
    store: dict[str, Any],
    wave_id: str = None,
    metric_type: str = None,
    sort_by: str = "recorded_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_METRICS].values())
    
    # Add wave_name
    for item in items:
        item["wave_name"] = _get_wave_name(store, item.get("wave_id", ""))
    
    # Filters
    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]
    if metric_type:
        items = [i for i in items if i.get("metric_type") == metric_type]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_metric(store: dict[str, Any], metric_id: str) -> Optional[dict]:
    metric = store[_METRICS].get(metric_id)
    if metric:
        metric["wave_name"] = _get_wave_name(store, metric.get("wave_id", ""))
    return metric


def delete_metric(store: dict[str, Any], metric_id: str) -> bool:
    if metric_id not in store[_METRICS]:
        return False
    del store[_METRICS][metric_id]
    return True


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    waves = list(store[_WAVES].values())
    defects = list(store[_DEFECTS].values())
    metrics = list(store[_METRICS].values())
    
    total_waves = len(waves)
    completed_waves = sum(1 for w in waves if w.get("status") == "completed")
    in_progress_waves = sum(1 for w in waves if w.get("status") == "in_progress")
    
    total_defects = len(defects)
    open_defects = sum(1 for d in defects if d.get("status") == "open")
    p0_defects = sum(1 for d in defects if d.get("severity") == "P0")
    p1_defects = sum(1 for d in defects if d.get("severity") == "P1")
    
    # Get latest metrics for each type
    def get_latest_metric_value(m_type: str) -> float:
        type_metrics = [m for m in metrics if m.get("metric_type") == m_type]
        if not type_metrics:
            return 0.0
        type_metrics.sort(key=lambda m: m.get("recorded_at") or "", reverse=True)
        return type_metrics[0].get("value", 0.0)
    
    current_unit_coverage = get_latest_metric_value("unit_coverage")
    current_e2e_coverage = get_latest_metric_value("e2e_coverage")
    current_lighthouse_score = get_latest_metric_value("lighthouse_score")
    
    # Calculate overall progress
    if total_waves > 0:
        overall_progress = sum(w.get("progress_percentage", 0) for w in waves) / total_waves
    else:
        overall_progress = 0.0
    
    return {
        "total_waves": total_waves,
        "completed_waves": completed_waves,
        "in_progress_waves": in_progress_waves,
        "total_defects": total_defects,
        "open_defects": open_defects,
        "p0_defects": p0_defects,
        "p1_defects": p1_defects,
        "current_unit_coverage": current_unit_coverage,
        "current_e2e_coverage": current_e2e_coverage,
        "current_lighthouse_score": current_lighthouse_score,
        "overall_progress": overall_progress
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_WAVES]:
        return  # Already seeded
    
    today = date.today()
    
    # Create waves
    wave1_data = WaveCreate(
        name="Foundation Wave",
        wave_number=1,
        description="Initial migration wave focusing on core UI components and shared utilities",
        start_date=today - timedelta(days=60),
        end_date=today - timedelta(days=30),
        target_coverage=80.0
    )
    wave1 = create_wave(store, wave1_data)
    wave1["status"] = "completed"
    wave1["progress_percentage"] = 100.0
    
    wave2_data = WaveCreate(
        name="Dashboard Wave",
        wave_number=2,
        description="Migration of dashboard components and data visualization modules",
        start_date=today - timedelta(days=30),
        end_date=today + timedelta(days=15),
        target_coverage=85.0
    )
    wave2 = create_wave(store, wave2_data)
    wave2["status"] = "in_progress"
    wave2["progress_percentage"] = 65.0
    
    wave3_data = WaveCreate(
        name="Forms Wave",
        wave_number=3,
        description="Migration of all form components and validation logic",
        start_date=today + timedelta(days=15),
        end_date=today + timedelta(days=60),
        target_coverage=90.0
    )
    wave3 = create_wave(store, wave3_data)
    wave3["status"] = "planned"
    wave3["progress_percentage"] = 0.0
    
    wave4_data = WaveCreate(
        name="Analytics Wave",
        wave_number=4,
        description="Final wave covering analytics, reporting, and admin modules",
        start_date=today + timedelta(days=60),
        end_date=today + timedelta(days=120),
        target_coverage=90.0
    )
    wave4 = create_wave(store, wave4_data)
    wave4["status"] = "planned"
    wave4["progress_percentage"] = 0.0
    
    # Create defects
    defect1_data = DefectCreate(
        title="Memory leak in dashboard chart component",
        description="The chart component does not properly clean up event listeners on unmount, causing memory leaks",
        severity="P1",
        wave_id=wave2["id"],
        affected_component="DashboardChart",
        assigned_to="John Smith"
    )
    defect1 = create_defect(store, defect1_data)
    defect1["status"] = "in_progress"
    
    defect2_data = DefectCreate(
        title="Date picker timezone inconsistency",
        description="Dates are displayed incorrectly for users in non-UTC timezones",
        severity="P2",
        wave_id=wave2["id"],
        affected_component="DatePicker",
        assigned_to="Jane Doe"
    )
    defect2 = create_defect(store, defect2_data)
    defect2["status"] = "open"
    
    defect3_data = DefectCreate(
        title="Critical: Authentication token not refreshing",
        description="Auth token refresh fails silently, logging users out unexpectedly",
        severity="P0",
        wave_id=wave1["id"],
        affected_component="AuthService",
        assigned_to="Mike Johnson"
    )
    defect3 = create_defect(store, defect3_data)
    defect3["status"] = "resolved"
    defect3["resolution_notes"] = "Fixed token refresh logic and added retry mechanism"
    
    defect4_data = DefectCreate(
        title="Table sorting not working for numeric columns",
        description="Numeric columns are being sorted alphabetically instead of numerically",
        severity="P3",
        wave_id=wave2["id"],
        affected_component="DataTable",
        assigned_to="Sarah Wilson"
    )
    create_defect(store, defect4_data)
    
    # Create metrics
    metric1_data = MetricCreate(
        metric_type="unit_coverage",
        value=78.5,
        wave_id=wave1["id"],
        notes="Initial unit test coverage for Wave 1 components"
    )
    create_metric(store, metric1_data)
    
    metric2_data = MetricCreate(
        metric_type="unit_coverage",
        value=82.3,
        wave_id=wave2["id"],
        notes="Current unit test coverage for Wave 2"
    )
    create_metric(store, metric2_data)
    
    metric3_data = MetricCreate(
        metric_type="e2e_coverage",
        value=65.0,
        wave_id=wave1["id"],
        notes="E2E coverage for critical user flows"
    )
    create_metric(store, metric3_data)
    
    metric4_data = MetricCreate(
        metric_type="lighthouse_score",
        value=89.0,
        wave_id=wave2["id"],
        notes="Lighthouse performance score for dashboard pages"
    )
    create_metric(store, metric4_data)
    
    metric5_data = MetricCreate(
        metric_type="bundle_size",
        value=245.8,
        wave_id=wave2["id"],
        notes="Main bundle size in KB after tree shaking"
    )
    create_metric(store, metric5_data)
    
    metric6_data = MetricCreate(
        metric_type="load_time",
        value=1.8,
        wave_id=wave2["id"],
        notes="Average page load time in seconds"
    )
    create_metric(store, metric6_data)