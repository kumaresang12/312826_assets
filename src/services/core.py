import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    WaveCreate, WaveUpdate,
    ComponentCreate, ComponentUpdate,
    QualityGateCreate, QualityGateUpdate
)
from src.database import get_store

WAVES_COLLECTION = "waves"
COMPONENTS_COLLECTION = "components"
QUALITY_GATES_COLLECTION = "quality_gates"


# Wave functions
def create_wave(store: dict[str, Any], data: WaveCreate) -> Optional[dict]:
    # Check wave_number is unique
    for wave in store[WAVES_COLLECTION].values():
        if wave["wave_number"] == data.wave_number:
            return None
    
    # Validate dates
    if data.end_date < data.start_date:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "wave_number": data.wave_number,
        "name": data.name,
        "description": data.description,
        "start_date": data.start_date,
        "end_date": data.end_date,
        "status": data.status,
        "target_coverage": data.target_coverage,
        "actual_coverage": None,
        "created_at": now,
        "updated_at": now,
    }
    store[WAVES_COLLECTION][record_id] = record
    result = dict(record)
    result["component_count"] = 0
    return result


def list_waves(store: dict[str, Any], status: str = None, sort_by: str = "wave_number", order: str = "asc") -> list:
    items = list(store[WAVES_COLLECTION].values())
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "wave_number":
        items.sort(key=lambda i: i.get("wave_number", 0), reverse=reverse)
    elif sort_by == "start_date":
        items.sort(key=lambda i: i.get("start_date") or date.min, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    
    # Add component_count
    result = []
    for item in items:
        item_copy = dict(item)
        item_copy["component_count"] = _count_components_for_wave(store, item["id"])
        result.append(item_copy)
    
    return result


def get_wave(store: dict[str, Any], wave_id: str) -> Optional[dict]:
    record = store[WAVES_COLLECTION].get(wave_id)
    if not record:
        return None
    result = dict(record)
    result["component_count"] = _count_components_for_wave(store, wave_id)
    return result


def update_wave(store: dict[str, Any], wave_id: str, data: WaveUpdate) -> Optional[Any]:
    record = store[WAVES_COLLECTION].get(wave_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate dates if provided
    new_start = update_data.get("start_date", record["start_date"])
    new_end = update_data.get("end_date", record["end_date"])
    if new_end < new_start:
        return "invalid_dates"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    result = dict(record)
    result["component_count"] = _count_components_for_wave(store, wave_id)
    return result


def delete_wave(store: dict[str, Any], wave_id: str) -> bool:
    if wave_id not in store[WAVES_COLLECTION]:
        return False
    
    # Cascade delete quality gates
    gates_to_delete = [gid for gid, g in store[QUALITY_GATES_COLLECTION].items() if g.get("wave_id") == wave_id]
    for gid in gates_to_delete:
        del store[QUALITY_GATES_COLLECTION][gid]
    
    # Set components wave_id to None
    for comp in store[COMPONENTS_COLLECTION].values():
        if comp.get("wave_id") == wave_id:
            comp["wave_id"] = None
    
    del store[WAVES_COLLECTION][wave_id]
    return True


def _count_components_for_wave(store: dict[str, Any], wave_id: str) -> int:
    return sum(1 for c in store[COMPONENTS_COLLECTION].values() if c.get("wave_id") == wave_id)


def _get_wave_name(store: dict[str, Any], wave_id: str) -> Optional[str]:
    wave = store[WAVES_COLLECTION].get(wave_id)
    return wave["name"] if wave else None


# Component functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> Any:
    # Verify wave exists if provided
    if data.wave_id and data.wave_id not in store[WAVES_COLLECTION]:
        return "wave_not_found"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "angular_path": data.angular_path,
        "react_path": data.react_path,
        "wave_id": data.wave_id,
        "complexity": data.complexity,
        "status": data.status,
        "priority_score": data.priority_score,
        "dependencies": data.dependencies,
        "test_coverage": data.test_coverage,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store[COMPONENTS_COLLECTION][record_id] = record
    
    result = dict(record)
    result["wave_name"] = _get_wave_name(store, data.wave_id) if data.wave_id else None
    return result


def list_components(
    store: dict[str, Any],
    search: str = None,
    wave_id: str = None,
    status: str = None,
    complexity: str = None,
    sort_by: str = "priority_score",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[COMPONENTS_COLLECTION].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or search_lower in str(i.get("description", "")).lower()]
    
    # Filter by wave_id
    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by complexity
    if complexity:
        items = [i for i in items if i.get("complexity") == complexity]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "name":
        items.sort(key=lambda i: i.get("name", "").lower(), reverse=reverse)
    elif sort_by == "priority_score":
        items.sort(key=lambda i: i.get("priority_score") or 0, reverse=reverse)
    elif sort_by == "complexity":
        complexity_order = {"low": 1, "medium": 2, "high": 3, "critical": 4}
        items.sort(key=lambda i: complexity_order.get(i.get("complexity"), 0), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add wave_name
    result_items = []
    for item in paginated:
        item_copy = dict(item)
        item_copy["wave_name"] = _get_wave_name(store, item.get("wave_id")) if item.get("wave_id") else None
        result_items.append(item_copy)
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    record = store[COMPONENTS_COLLECTION].get(component_id)
    if not record:
        return None
    result = dict(record)
    result["wave_name"] = _get_wave_name(store, record.get("wave_id")) if record.get("wave_id") else None
    return result


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Any:
    record = store[COMPONENTS_COLLECTION].get(component_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Verify new wave exists if wave_id is being changed
    if "wave_id" in update_data and update_data["wave_id"] is not None:
        if update_data["wave_id"] not in store[WAVES_COLLECTION]:
            return "wave_not_found"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    result = dict(record)
    result["wave_name"] = _get_wave_name(store, record.get("wave_id")) if record.get("wave_id") else None
    return result


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[COMPONENTS_COLLECTION]:
        return False
    del store[COMPONENTS_COLLECTION][component_id]
    return True


# Quality Gate functions
def create_quality_gate(store: dict[str, Any], data: QualityGateCreate) -> Any:
    # Verify wave exists
    if data.wave_id not in store[WAVES_COLLECTION]:
        return "wave_not_found"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Auto-compute status if current_value is provided
    status = data.status
    if data.current_value is not None:
        status = _compute_gate_status(data.metric_type, data.threshold, data.current_value)
    
    record = {
        "id": record_id,
        "wave_id": data.wave_id,
        "name": data.name,
        "description": data.description,
        "metric_type": data.metric_type,
        "threshold": data.threshold,
        "current_value": data.current_value,
        "status": status,
        "checked_at": now if data.current_value is not None else None,
        "created_at": now,
        "updated_at": now,
    }
    store[QUALITY_GATES_COLLECTION][record_id] = record
    
    result = dict(record)
    result["wave_name"] = _get_wave_name(store, data.wave_id)
    return result


def list_quality_gates(
    store: dict[str, Any],
    wave_id: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc"
) -> list:
    items = list(store[QUALITY_GATES_COLLECTION].values())
    
    # Filter by wave_id
    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "name":
        items.sort(key=lambda i: i.get("name", "").lower(), reverse=reverse)
    elif sort_by == "checked_at":
        items.sort(key=lambda i: i.get("checked_at") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    
    # Add wave_name
    result = []
    for item in items:
        item_copy = dict(item)
        item_copy["wave_name"] = _get_wave_name(store, item.get("wave_id"))
        result.append(item_copy)
    
    return result


def get_quality_gate(store: dict[str, Any], gate_id: str) -> Optional[dict]:
    record = store[QUALITY_GATES_COLLECTION].get(gate_id)
    if not record:
        return None
    result = dict(record)
    result["wave_name"] = _get_wave_name(store, record.get("wave_id"))
    return result


def update_quality_gate(store: dict[str, Any], gate_id: str, data: QualityGateUpdate) -> Optional[dict]:
    record = store[QUALITY_GATES_COLLECTION].get(gate_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    
    # Auto-set checked_at and compute status if current_value is updated
    if "current_value" in update_data and update_data["current_value"] is not None:
        record["checked_at"] = datetime.utcnow()
        metric_type = record.get("metric_type")
        threshold = record.get("threshold")
        current_value = record.get("current_value")
        record["status"] = _compute_gate_status(metric_type, threshold, current_value)
    
    record["updated_at"] = datetime.utcnow()
    
    result = dict(record)
    result["wave_name"] = _get_wave_name(store, record.get("wave_id"))
    return result


def delete_quality_gate(store: dict[str, Any], gate_id: str) -> bool:
    if gate_id not in store[QUALITY_GATES_COLLECTION]:
        return False
    del store[QUALITY_GATES_COLLECTION][gate_id]
    return True


def _compute_gate_status(metric_type: str, threshold: float, current_value: float) -> str:
    """Compute gate status based on metric type direction."""
    # For coverage and e2e_pass_rate: higher is better (current >= threshold = passed)
    # For lcp and bundle_size: lower is better (current <= threshold = passed)
    if metric_type in ("test_coverage", "e2e_pass_rate"):
        return "passed" if current_value >= threshold else "failed"
    else:  # performance_lcp, bundle_size
        return "passed" if current_value <= threshold else "failed"


# Dashboard stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    components = list(store[COMPONENTS_COLLECTION].values())
    waves = list(store[WAVES_COLLECTION].values())
    quality_gates = list(store[QUALITY_GATES_COLLECTION].values())
    
    total_components = len(components)
    migrated_components = sum(1 for c in components if c.get("status") == "migrated")
    verified_components = sum(1 for c in components if c.get("status") == "verified")
    in_progress_components = sum(1 for c in components if c.get("status") == "in_progress")
    pending_components = sum(1 for c in components if c.get("status") == "pending")
    
    # Calculate overall progress
    completed_count = migrated_components + verified_components
    overall_progress_percent = (completed_count / total_components * 100) if total_components > 0 else 0.0
    
    # Calculate average test coverage
    coverages = [c.get("test_coverage") for c in components if c.get("test_coverage") is not None]
    average_test_coverage = sum(coverages) / len(coverages) if coverages else 0.0
    
    # Find active wave (status = in_progress)
    active_wave = next((w for w in waves if w.get("status") == "in_progress"), None)
    active_wave_number = active_wave.get("wave_number") if active_wave else None
    active_wave_name = active_wave.get("name") if active_wave else None
    
    # Quality gates stats
    quality_gates_passed = sum(1 for g in quality_gates if g.get("status") == "passed")
    quality_gates_failed = sum(1 for g in quality_gates if g.get("status") == "failed")
    quality_gates_pending = sum(1 for g in quality_gates if g.get("status") == "pending")
    
    return {
        "total_components": total_components,
        "migrated_components": migrated_components,
        "in_progress_components": in_progress_components,
        "pending_components": pending_components,
        "overall_progress_percent": round(overall_progress_percent, 2),
        "average_test_coverage": round(average_test_coverage, 2),
        "active_wave_number": active_wave_number,
        "active_wave_name": active_wave_name,
        "quality_gates_passed": quality_gates_passed,
        "quality_gates_failed": quality_gates_failed,
        "quality_gates_pending": quality_gates_pending
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[WAVES_COLLECTION]:
        return  # Already seeded
    
    today = date.today()
    
    # Create waves
    wave1 = create_wave(store, WaveCreate(
        wave_number=1,
        name="Foundation Wave",
        description="Core infrastructure and shared components migration",
        start_date=today - timedelta(days=60),
        end_date=today - timedelta(days=30),
        status="completed",
        target_coverage=80.0
    ))
    
    wave2 = create_wave(store, WaveCreate(
        wave_number=2,
        name="User Management Wave",
        description="Authentication, authorization, and user profile components",
        start_date=today - timedelta(days=30),
        end_date=today + timedelta(days=30),
        status="in_progress",
        target_coverage=85.0
    ))
    
    wave3 = create_wave(store, WaveCreate(
        wave_number=3,
        name="Dashboard Wave",
        description="Analytics dashboards and reporting components",
        start_date=today + timedelta(days=30),
        end_date=today + timedelta(days=90),
        status="planned",
        target_coverage=90.0
    ))
    
    # Create components
    create_component(store, ComponentCreate(
        name="HeaderComponent",
        description="Main navigation header with user menu",
        angular_path="src/app/shared/header/header.component.ts",
        react_path="src/components/Header/Header.tsx",
        wave_id=wave1["id"],
        complexity="medium",
        status="verified",
        priority_score=95,
        dependencies="AuthService, NavigationService",
        test_coverage=92.5,
        notes="Successfully migrated with full feature parity"
    ))
    
    create_component(store, ComponentCreate(
        name="LoginForm",
        description="User authentication login form",
        angular_path="src/app/auth/login/login.component.ts",
        react_path="src/components/Auth/LoginForm.tsx",
        wave_id=wave2["id"],
        complexity="high",
        status="migrated",
        priority_score=90,
        dependencies="AuthService, ValidationService",
        test_coverage=88.0,
        notes="Migration complete, awaiting QA verification"
    ))
    
    create_component(store, ComponentCreate(
        name="UserProfileCard",
        description="Displays user profile information",
        angular_path="src/app/users/profile-card/profile-card.component.ts",
        wave_id=wave2["id"],
        complexity="low",
        status="in_progress",
        priority_score=75,
        dependencies="UserService",
        test_coverage=45.0,
        notes="Currently migrating template structure"
    ))
    
    create_component(store, ComponentCreate(
        name="AnalyticsDashboard",
        description="Main analytics overview dashboard",
        angular_path="src/app/analytics/dashboard/dashboard.component.ts",
        wave_id=wave3["id"],
        complexity="critical",
        status="pending",
        priority_score=85,
        dependencies="ChartService, DataService, FilterService",
        notes="Complex charts require careful migration planning"
    ))
    
    create_component(store, ComponentCreate(
        name="DataTable",
        description="Reusable data table with sorting and pagination",
        angular_path="src/app/shared/data-table/data-table.component.ts",
        react_path="src/components/DataTable/DataTable.tsx",
        wave_id=wave1["id"],
        complexity="high",
        status="verified",
        priority_score=98,
        dependencies="PaginationService, SortService",
        test_coverage=95.0,
        notes="Core component used across the application"
    ))
    
    # Create quality gates
    create_quality_gate(store, QualityGateCreate(
        wave_id=wave1["id"],
        name="Test Coverage Threshold",
        description="Minimum 80% test coverage required",
        metric_type="test_coverage",
        threshold=80.0,
        current_value=93.5,
        status="passed"
    ))
    
    create_quality_gate(store, QualityGateCreate(
        wave_id=wave2["id"],
        name="Test Coverage Threshold",
        description="Minimum 85% test coverage required",
        metric_type="test_coverage",
        threshold=85.0,
        current_value=66.5,
        status="failed"
    ))
    
    create_quality_gate(store, QualityGateCreate(
        wave_id=wave2["id"],
        name="Performance LCP",
        description="Largest Contentful Paint under 2.5s",
        metric_type="performance_lcp",
        threshold=2500.0,
        current_value=2100.0,
        status="passed"
    ))
    
    create_quality_gate(store, QualityGateCreate(
        wave_id=wave3["id"],
        name="Bundle Size Limit",
        description="Bundle size under 500KB",
        metric_type="bundle_size",
        threshold=500.0,
        status="pending"
    ))
    
    create_quality_gate(store, QualityGateCreate(
        wave_id=wave2["id"],
        name="E2E Pass Rate",
        description="95% E2E test pass rate required",
        metric_type="e2e_pass_rate",
        threshold=95.0,
        current_value=97.0,
        status="passed"
    ))