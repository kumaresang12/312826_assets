import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    WaveCreate, WaveUpdate,
    ComponentCreate, ComponentUpdate,
    QualityMetricCreate
)
from src.database import get_store

WAVES_COLLECTION = "waves"
COMPONENTS_COLLECTION = "components"
QUALITY_METRICS_COLLECTION = "quality_metrics"

# Tier-based test coverage thresholds
TIER_COVERAGE_THRESHOLDS = {
    "tier_1": 85.0,
    "tier_2": 80.0,
    "tier_3": 75.0
}

# Quality gate thresholds
LCP_THRESHOLD_MS = 2500
FID_THRESHOLD_MS = 100
CLS_THRESHOLD = 0.1
ACCESSIBILITY_THRESHOLD = 95


def _get_component_count(store: dict[str, Any], wave_id: str) -> int:
    """Count components belonging to a wave."""
    return sum(1 for c in store[COMPONENTS_COLLECTION].values() if c.get("wave_id") == wave_id)


def _get_wave_name(store: dict[str, Any], wave_id: str) -> Optional[str]:
    """Get wave name by ID."""
    wave = store[WAVES_COLLECTION].get(wave_id)
    return wave["name"] if wave else None


def _get_component_name(store: dict[str, Any], component_id: str) -> Optional[str]:
    """Get component name by ID."""
    component = store[COMPONENTS_COLLECTION].get(component_id)
    return component["name"] if component else None


def _get_latest_test_coverage(store: dict[str, Any], component_id: str) -> Optional[float]:
    """Get the latest test coverage for a component."""
    metrics = [m for m in store[QUALITY_METRICS_COLLECTION].values() if m.get("component_id") == component_id]
    if not metrics:
        return None
    metrics.sort(key=lambda m: m.get("recorded_at", datetime.min), reverse=True)
    return metrics[0].get("test_coverage")


def _compute_passed_gate(store: dict[str, Any], metric_data: dict, component_id: str) -> bool:
    """Compute if a quality metric passes the quality gate."""
    component = store[COMPONENTS_COLLECTION].get(component_id)
    if not component:
        return False
    
    tier = component.get("tier", "tier_3")
    coverage_threshold = TIER_COVERAGE_THRESHOLDS.get(tier, 75.0)
    
    test_coverage = metric_data.get("test_coverage", 0)
    lcp_ms = metric_data.get("lcp_ms", float("inf"))
    fid_ms = metric_data.get("fid_ms", float("inf"))
    cls_score = metric_data.get("cls_score", float("inf"))
    accessibility_score = metric_data.get("accessibility_score", 0)
    
    return (
        test_coverage >= coverage_threshold and
        lcp_ms <= LCP_THRESHOLD_MS and
        fid_ms <= FID_THRESHOLD_MS and
        cls_score <= CLS_THRESHOLD and
        accessibility_score >= ACCESSIBILITY_THRESHOLD
    )


# Wave functions
def create_wave(store: dict[str, Any], data: WaveCreate) -> dict:
    """Create a new wave."""
    if data.end_date < data.start_date:
        return {"error": "end_date must be greater than or equal to start_date"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "start_date": data.start_date,
        "end_date": data.end_date,
        "target_test_coverage": data.target_test_coverage,
        "status": data.status,
        "created_at": now,
        "updated_at": now,
    }
    store[WAVES_COLLECTION][record_id] = record
    return {**record, "component_count": 0}


def list_waves(store: dict[str, Any], status: Optional[str] = None,
               sort_by: str = "start_date", order: str = "asc") -> list:
    """List all waves with optional filtering and sorting."""
    items = list(store[WAVES_COLLECTION].values())
    
    if status:
        items = [w for w in items if w.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda w: w.get(sort_by) or "", reverse=reverse)
    
    result = []
    for w in items:
        wave_copy = dict(w)
        wave_copy["component_count"] = _get_component_count(store, w["id"])
        result.append(wave_copy)
    
    return result


def get_wave(store: dict[str, Any], wave_id: str) -> Optional[dict]:
    """Get a wave by ID."""
    wave = store[WAVES_COLLECTION].get(wave_id)
    if not wave:
        return None
    wave_copy = dict(wave)
    wave_copy["component_count"] = _get_component_count(store, wave_id)
    return wave_copy


def update_wave(store: dict[str, Any], wave_id: str, data: WaveUpdate) -> Optional[dict]:
    """Update a wave."""
    record = store[WAVES_COLLECTION].get(wave_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    new_start = update_data.get("start_date", record["start_date"])
    new_end = update_data.get("end_date", record["end_date"])
    if new_end < new_start:
        return {"error": "end_date must be greater than or equal to start_date"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    record_copy = dict(record)
    record_copy["component_count"] = _get_component_count(store, wave_id)
    return record_copy


def delete_wave(store: dict[str, Any], wave_id: str) -> bool:
    """Delete a wave and cascade delete its components and their quality metrics."""
    if wave_id not in store[WAVES_COLLECTION]:
        return False
    
    component_ids = [c["id"] for c in store[COMPONENTS_COLLECTION].values() if c.get("wave_id") == wave_id]
    for comp_id in component_ids:
        metric_ids = [m["id"] for m in store[QUALITY_METRICS_COLLECTION].values() if m.get("component_id") == comp_id]
        for metric_id in metric_ids:
            del store[QUALITY_METRICS_COLLECTION][metric_id]
        del store[COMPONENTS_COLLECTION][comp_id]
    
    del store[WAVES_COLLECTION][wave_id]
    return True


# Component functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> dict:
    """Create a new component."""
    if data.wave_id not in store[WAVES_COLLECTION]:
        return {"error": "Wave not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "tier": data.tier,
        "wave_id": data.wave_id,
        "priority": data.priority,
        "status": data.status,
        "angular_path": data.angular_path,
        "react_path": data.react_path,
        "estimated_hours": data.estimated_hours,
        "actual_hours": None,
        "assignee": data.assignee,
        "created_at": now,
        "updated_at": now,
    }
    store[COMPONENTS_COLLECTION][record_id] = record
    
    record_copy = dict(record)
    record_copy["wave_name"] = _get_wave_name(store, data.wave_id)
    record_copy["test_coverage"] = None
    return record_copy


def list_components(store: dict[str, Any], wave_id: Optional[str] = None,
                    status: Optional[str] = None, tier: Optional[str] = None,
                    search: Optional[str] = None, sort_by: str = "priority",
                    order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    """List components with filtering, sorting, and pagination."""
    items = list(store[COMPONENTS_COLLECTION].values())
    
    if wave_id:
        items = [c for c in items if c.get("wave_id") == wave_id]
    if status:
        items = [c for c in items if c.get("status") == status]
    if tier:
        items = [c for c in items if c.get("tier") == tier]
    if search:
        search_lower = search.lower()
        items = [c for c in items if search_lower in str(c.get("name", "")).lower()]
    
    for item in items:
        item["test_coverage"] = _get_latest_test_coverage(store, item["id"])
    
    reverse = (order == "desc")
    if sort_by == "test_coverage":
        items.sort(key=lambda c: c.get("test_coverage") or -1 if not reverse else float("inf"), reverse=reverse)
    else:
        items.sort(key=lambda c: c.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result = []
    for c in paginated:
        comp_copy = dict(c)
        comp_copy["wave_name"] = _get_wave_name(store, c["wave_id"])
        result.append(comp_copy)
    
    return {
        "items": result,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    """Get a component by ID."""
    component = store[COMPONENTS_COLLECTION].get(component_id)
    if not component:
        return None
    
    comp_copy = dict(component)
    comp_copy["wave_name"] = _get_wave_name(store, component["wave_id"])
    comp_copy["test_coverage"] = _get_latest_test_coverage(store, component_id)
    return comp_copy


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[dict]:
    """Update a component."""
    record = store[COMPONENTS_COLLECTION].get(component_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "wave_id" in update_data and update_data["wave_id"] not in store[WAVES_COLLECTION]:
        return {"error": "Wave not found"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    record_copy = dict(record)
    record_copy["wave_name"] = _get_wave_name(store, record["wave_id"])
    record_copy["test_coverage"] = _get_latest_test_coverage(store, component_id)
    return record_copy


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    """Delete a component and cascade delete its quality metrics."""
    if component_id not in store[COMPONENTS_COLLECTION]:
        return False
    
    metric_ids = [m["id"] for m in store[QUALITY_METRICS_COLLECTION].values() if m.get("component_id") == component_id]
    for metric_id in metric_ids:
        del store[QUALITY_METRICS_COLLECTION][metric_id]
    
    del store[COMPONENTS_COLLECTION][component_id]
    return True


# Quality Metric functions
def create_quality_metric(store: dict[str, Any], data: QualityMetricCreate) -> dict:
    """Create a new quality metric."""
    if data.component_id not in store[COMPONENTS_COLLECTION]:
        return {"error": "Component not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    metric_data = {
        "test_coverage": data.test_coverage,
        "lcp_ms": data.lcp_ms,
        "fid_ms": data.fid_ms,
        "cls_score": data.cls_score,
        "accessibility_score": data.accessibility_score,
    }
    
    passed_gate = _compute_passed_gate(store, metric_data, data.component_id)
    
    record = {
        "id": record_id,
        "component_id": data.component_id,
        "test_coverage": data.test_coverage,
        "lcp_ms": data.lcp_ms,
        "fid_ms": data.fid_ms,
        "cls_score": data.cls_score,
        "bundle_size_kb": data.bundle_size_kb,
        "accessibility_score": data.accessibility_score,
        "passed_gate": passed_gate,
        "notes": data.notes,
        "recorded_at": now,
    }
    store[QUALITY_METRICS_COLLECTION][record_id] = record
    
    record_copy = dict(record)
    record_copy["component_name"] = _get_component_name(store, data.component_id)
    return record_copy


def list_quality_metrics(store: dict[str, Any], component_id: Optional[str] = None,
                         wave_id: Optional[str] = None, passed_gate: Optional[bool] = None,
                         sort_by: str = "recorded_at", order: str = "desc",
                         page: int = 1, page_size: int = 20) -> dict:
    """List quality metrics with filtering, sorting, and pagination."""
    items = list(store[QUALITY_METRICS_COLLECTION].values())
    
    if component_id:
        items = [m for m in items if m.get("component_id") == component_id]
    
    if wave_id:
        component_ids_in_wave = {c["id"] for c in store[COMPONENTS_COLLECTION].values() if c.get("wave_id") == wave_id}
        items = [m for m in items if m.get("component_id") in component_ids_in_wave]
    
    if passed_gate is not None:
        items = [m for m in items if m.get("passed_gate") == passed_gate]
    
    reverse = (order == "desc")
    items.sort(key=lambda m: m.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result = []
    for m in paginated:
        metric_copy = dict(m)
        metric_copy["component_name"] = _get_component_name(store, m["component_id"])
        result.append(metric_copy)
    
    return {
        "items": result,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_quality_metric(store: dict[str, Any], metric_id: str) -> Optional[dict]:
    """Get a quality metric by ID."""
    metric = store[QUALITY_METRICS_COLLECTION].get(metric_id)
    if not metric:
        return None
    
    metric_copy = dict(metric)
    metric_copy["component_name"] = _get_component_name(store, metric["component_id"])
    return metric_copy


def delete_quality_metric(store: dict[str, Any], metric_id: str) -> bool:
    """Delete a quality metric."""
    if metric_id not in store[QUALITY_METRICS_COLLECTION]:
        return False
    del store[QUALITY_METRICS_COLLECTION][metric_id]
    return True


# Dashboard functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    """Get migration dashboard summary statistics."""
    waves = list(store[WAVES_COLLECTION].values())
    components = list(store[COMPONENTS_COLLECTION].values())
    metrics = list(store[QUALITY_METRICS_COLLECTION].values())
    
    total_waves = len(waves)
    waves_in_progress = sum(1 for w in waves if w.get("status") == "in_progress")
    waves_completed = sum(1 for w in waves if w.get("status") == "completed")
    
    total_components = len(components)
    components_completed = sum(1 for c in components if c.get("status") == "completed")
    components_in_progress = sum(1 for c in components if c.get("status") == "in_progress")
    components_blocked = sum(1 for c in components if c.get("status") == "blocked")
    
    latest_metrics_by_component = {}
    for m in metrics:
        comp_id = m.get("component_id")
        if comp_id not in latest_metrics_by_component:
            latest_metrics_by_component[comp_id] = m
        elif m.get("recorded_at", datetime.min) > latest_metrics_by_component[comp_id].get("recorded_at", datetime.min):
            latest_metrics_by_component[comp_id] = m
    
    latest_metrics = list(latest_metrics_by_component.values())
    
    average_test_coverage = None
    if latest_metrics:
        coverages = [m.get("test_coverage", 0) for m in latest_metrics]
        average_test_coverage = round(sum(coverages) / len(coverages), 2)
    
    average_lcp_ms = None
    if latest_metrics:
        lcps = [m.get("lcp_ms", 0) for m in latest_metrics]
        average_lcp_ms = int(sum(lcps) / len(lcps))
    
    quality_gates_passed = sum(1 for m in metrics if m.get("passed_gate") is True)
    quality_gates_failed = sum(1 for m in metrics if m.get("passed_gate") is False)
    
    return {
        "total_waves": total_waves,
        "waves_in_progress": waves_in_progress,
        "waves_completed": waves_completed,
        "total_components": total_components,
        "components_completed": components_completed,
        "components_in_progress": components_in_progress,
        "components_blocked": components_blocked,
        "average_test_coverage": average_test_coverage,
        "average_lcp_ms": average_lcp_ms,
        "quality_gates_passed": quality_gates_passed,
        "quality_gates_failed": quality_gates_failed,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[WAVES_COLLECTION]:
        return
    
    today = date.today()
    
    wave1_data = WaveCreate(
        name="Wave 1 - Core Components",
        description="Migration of core UI components including buttons, forms, and navigation",
        start_date=today - timedelta(days=30),
        end_date=today + timedelta(days=30),
        target_test_coverage=85.0,
        status="in_progress"
    )
    wave1 = create_wave(store, wave1_data)
    wave1_id = wave1["id"]
    
    wave2_data = WaveCreate(
        name="Wave 2 - Dashboard Components",
        description="Migration of dashboard and reporting components",
        start_date=today + timedelta(days=31),
        end_date=today + timedelta(days=90),
        target_test_coverage=80.0,
        status="planned"
    )
    wave2 = create_wave(store, wave2_data)
    wave2_id = wave2["id"]
    
    wave3_data = WaveCreate(
        name="Wave 3 - Advanced Features",
        description="Migration of advanced features and integrations",
        start_date=today + timedelta(days=91),
        end_date=today + timedelta(days=150),
        target_test_coverage=80.0,
        status="planned"
    )
    wave3 = create_wave(store, wave3_data)
    wave3_id = wave3["id"]
    
    comp1_data = ComponentCreate(
        name="Button Component",
        description="Primary, secondary, and tertiary button variants",
        tier="tier_1",
        wave_id=wave1_id,
        priority=1,
        status="completed",
        angular_path="src/app/shared/components/button",
        react_path="src/components/ui/Button",
        estimated_hours=16,
        assignee="John Smith"
    )
    comp1 = create_component(store, comp1_data)
    comp1_id = comp1["id"]
    
    comp2_data = ComponentCreate(
        name="Form Input Component",
        description="Text input, textarea, and validation states",
        tier="tier_1",
        wave_id=wave1_id,
        priority=2,
        status="testing",
        angular_path="src/app/shared/components/form-input",
        react_path="src/components/ui/FormInput",
        estimated_hours=24,
        assignee="Jane Doe"
    )
    comp2 = create_component(store, comp2_data)
    comp2_id = comp2["id"]
    
    comp3_data = ComponentCreate(
        name="Navigation Bar",
        description="Main navigation component with responsive menu",
        tier="tier_1",
        wave_id=wave1_id,
        priority=3,
        status="in_progress",
        angular_path="src/app/core/components/navbar",
        react_path="src/components/layout/Navbar",
        estimated_hours=32,
        assignee="Bob Johnson"
    )
    comp3 = create_component(store, comp3_data)
    comp3_id = comp3["id"]
    
    comp4_data = ComponentCreate(
        name="Data Table",
        description="Sortable, filterable data table with pagination",
        tier="tier_2",
        wave_id=wave2_id,
        priority=1,
        status="pending",
        angular_path="src/app/shared/components/data-table",
        react_path="src/components/data/DataTable",
        estimated_hours=40,
        assignee="Alice Williams"
    )
    create_component(store, comp4_data)
    
    comp5_data = ComponentCreate(
        name="Chart Component",
        description="Line, bar, and pie chart visualizations",
        tier="tier_2",
        wave_id=wave2_id,
        priority=2,
        status="pending",
        angular_path="src/app/shared/components/charts",
        react_path="src/components/data/Charts",
        estimated_hours=48,
        assignee="Charlie Brown"
    )
    create_component(store, comp5_data)
    
    metric1_data = QualityMetricCreate(
        component_id=comp1_id,
        test_coverage=92.5,
        lcp_ms=1200,
        fid_ms=45,
        cls_score=0.02,
        bundle_size_kb=12,
        accessibility_score=98,
        notes="All tests passing, excellent performance metrics"
    )
    create_quality_metric(store, metric1_data)
    
    metric2_data = QualityMetricCreate(
        component_id=comp2_id,
        test_coverage=78.0,
        lcp_ms=1800,
        fid_ms=65,
        cls_score=0.05,
        bundle_size_kb=18,
        accessibility_score=96,
        notes="Test coverage needs improvement for validation edge cases"
    )
    create_quality_metric(store, metric2_data)
    
    metric3_data = QualityMetricCreate(
        component_id=comp3_id,
        test_coverage=65.0,
        lcp_ms=2200,
        fid_ms=85,
        cls_score=0.08,
        bundle_size_kb=45,
        accessibility_score=92,
        notes="In progress - focusing on responsive behavior tests"
    )
    create_quality_metric(store, metric3_data)
    
    metric4_data = QualityMetricCreate(
        component_id=comp2_id,
        test_coverage=85.0,
        lcp_ms=1600,
        fid_ms=55,
        cls_score=0.04,
        bundle_size_kb=16,
        accessibility_score=97,
        notes="Improved test coverage after code review"
    )
    create_quality_metric(store, metric4_data)