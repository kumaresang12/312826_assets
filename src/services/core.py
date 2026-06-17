import uuid
from datetime import datetime
from typing import Any, Optional, Union
from src.schemas import (
    ComponentCreate, ComponentUpdate,
    MetricCreate,
    QualityGateCreate
)

_COMPONENTS = "components"
_METRICS = "metrics"
_QUALITY_GATES = "quality_gates"


# Component Functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> Optional[dict]:
    # Check for duplicate name
    for comp in store[_COMPONENTS].values():
        if comp["name"].lower() == data.name.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "actual_hours": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_COMPONENTS][record_id] = record
    return record


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    return store[_COMPONENTS].get(component_id)


def get_components(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_COMPONENTS].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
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


def update_component(
    store: dict[str, Any],
    component_id: str,
    data: ComponentUpdate
) -> Union[Optional[dict], str]:
    record = store[_COMPONENTS].get(component_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for duplicate name if name is being changed
    if "name" in update_data and update_data["name"].lower() != record["name"].lower():
        for comp in store[_COMPONENTS].values():
            if comp["id"] != component_id and comp["name"].lower() == update_data["name"].lower():
                return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[_COMPONENTS]:
        return False
    
    # Cascade delete metrics
    metrics_to_delete = [
        m_id for m_id, m in store[_METRICS].items()
        if m.get("component_id") == component_id
    ]
    for m_id in metrics_to_delete:
        del store[_METRICS][m_id]
    
    # Cascade delete quality gates
    gates_to_delete = [
        g_id for g_id, g in store[_QUALITY_GATES].items()
        if g.get("component_id") == component_id
    ]
    for g_id in gates_to_delete:
        del store[_QUALITY_GATES][g_id]
    
    del store[_COMPONENTS][component_id]
    return True


# Metric Functions
def _compute_meets_target(metric_type: str, value: float, target_value: Optional[float]) -> bool:
    if target_value is None:
        return True
    
    # Lower is better for: fcp, lcp, bundle_size
    if metric_type in ["fcp", "lcp", "bundle_size"]:
        return value <= target_value
    # Higher is better for: a11y_score, test_coverage
    elif metric_type in ["a11y_score", "test_coverage"]:
        return value >= target_value
    return True


def create_metric(store: dict[str, Any], data: MetricCreate) -> Optional[dict]:
    # Validate component exists
    component = store[_COMPONENTS].get(data.component_id)
    if not component:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    meets_target = _compute_meets_target(data.metric_type, data.value, data.target_value)
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "component_name": component["name"],
        "meets_target": meets_target,
        "recorded_at": now,
        "created_at": now,
    }
    store[_METRICS][record_id] = record
    return record


def get_metric(store: dict[str, Any], metric_id: str) -> Optional[dict]:
    metric = store[_METRICS].get(metric_id)
    if not metric:
        return None
    
    # Ensure component_name is current
    component = store[_COMPONENTS].get(metric.get("component_id"))
    if component:
        metric["component_name"] = component["name"]
    
    return metric


def get_metrics(
    store: dict[str, Any],
    component_id: Optional[str] = None,
    metric_type: Optional[str] = None,
    from_date: Optional[str] = None,
    to_date: Optional[str] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_METRICS].values())
    
    # Update component names
    for item in items:
        component = store[_COMPONENTS].get(item.get("component_id"))
        if component:
            item["component_name"] = component["name"]
    
    # Filter by component_id
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    
    # Filter by metric_type
    if metric_type:
        items = [i for i in items if i.get("metric_type") == metric_type]
    
    # Filter by date range
    if from_date:
        try:
            from_dt = datetime.fromisoformat(from_date)
            items = [i for i in items if i.get("recorded_at") and i["recorded_at"] >= from_dt]
        except ValueError:
            pass
    
    if to_date:
        try:
            to_dt = datetime.fromisoformat(to_date)
            # Include the entire day
            to_dt = to_dt.replace(hour=23, minute=59, second=59)
            items = [i for i in items if i.get("recorded_at") and i["recorded_at"] <= to_dt]
        except ValueError:
            pass
    
    # Sort by recorded_at descending
    items.sort(key=lambda i: i.get("recorded_at") or datetime.min, reverse=True)
    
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


def delete_metric(store: dict[str, Any], metric_id: str) -> bool:
    if metric_id not in store[_METRICS]:
        return False
    del store[_METRICS][metric_id]
    return True


# Quality Gate Functions
def create_quality_gate(store: dict[str, Any], data: QualityGateCreate) -> Optional[dict]:
    # Validate component exists
    component = store[_COMPONENTS].get(data.component_id)
    if not component:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "component_name": component["name"],
        "checked_at": now,
        "created_at": now,
    }
    store[_QUALITY_GATES][record_id] = record
    return record


def get_quality_gate(store: dict[str, Any], gate_id: str) -> Optional[dict]:
    gate = store[_QUALITY_GATES].get(gate_id)
    if not gate:
        return None
    
    # Ensure component_name is current
    component = store[_COMPONENTS].get(gate.get("component_id"))
    if component:
        gate["component_name"] = component["name"]
    
    return gate


def get_quality_gates(
    store: dict[str, Any],
    component_id: Optional[str] = None,
    gate_type: Optional[str] = None,
    passed: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_QUALITY_GATES].values())
    
    # Update component names
    for item in items:
        component = store[_COMPONENTS].get(item.get("component_id"))
        if component:
            item["component_name"] = component["name"]
    
    # Filter by component_id
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    
    # Filter by gate_type
    if gate_type:
        items = [i for i in items if i.get("gate_type") == gate_type]
    
    # Filter by passed
    if passed is not None:
        items = [i for i in items if i.get("passed") == passed]
    
    # Sort by checked_at descending
    items.sort(key=lambda i: i.get("checked_at") or datetime.min, reverse=True)
    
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


def delete_quality_gate(store: dict[str, Any], gate_id: str) -> bool:
    if gate_id not in store[_QUALITY_GATES]:
        return False
    del store[_QUALITY_GATES][gate_id]
    return True


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    components = list(store[_COMPONENTS].values())
    metrics = list(store[_METRICS].values())
    quality_gates = list(store[_QUALITY_GATES].values())
    
    total_components = len(components)
    pending_count = sum(1 for c in components if c.get("status") == "pending")
    in_progress_count = sum(1 for c in components if c.get("status") == "in_progress")
    migrated_count = sum(1 for c in components if c.get("status") == "migrated")
    verified_count = sum(1 for c in components if c.get("status") == "verified")
    
    completion_percentage = (verified_count / total_components * 100) if total_components > 0 else 0.0
    
    quality_gates_passed = sum(1 for g in quality_gates if g.get("passed") is True)
    quality_gates_failed = sum(1 for g in quality_gates if g.get("passed") is False)
    
    # Calculate average metrics - get latest metric per component per type
    def get_latest_metrics_by_type(metric_type: str) -> list:
        component_metrics = {}
        type_metrics = [m for m in metrics if m.get("metric_type") == metric_type]
        for m in type_metrics:
            comp_id = m.get("component_id")
            if comp_id not in component_metrics or m.get("recorded_at", datetime.min) > component_metrics[comp_id].get("recorded_at", datetime.min):
                component_metrics[comp_id] = m
        return list(component_metrics.values())
    
    def calc_avg(metric_type: str) -> Optional[float]:
        latest = get_latest_metrics_by_type(metric_type)
        if not latest:
            return None
        values = [m.get("value") for m in latest if m.get("value") is not None]
        return sum(values) / len(values) if values else None
    
    return {
        "total_components": total_components,
        "pending_count": pending_count,
        "in_progress_count": in_progress_count,
        "migrated_count": migrated_count,
        "verified_count": verified_count,
        "completion_percentage": round(completion_percentage, 2),
        "quality_gates_passed": quality_gates_passed,
        "quality_gates_failed": quality_gates_failed,
        "avg_fcp": round(calc_avg("fcp"), 2) if calc_avg("fcp") is not None else None,
        "avg_lcp": round(calc_avg("lcp"), 2) if calc_avg("lcp") is not None else None,
        "avg_bundle_size": round(calc_avg("bundle_size"), 2) if calc_avg("bundle_size") is not None else None,
        "avg_a11y_score": round(calc_avg("a11y_score"), 2) if calc_avg("a11y_score") is not None else None,
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[_COMPONENTS]:
        return  # Already seeded
    
    # Create sample components
    from src.schemas import ComponentCreate, MetricCreate, QualityGateCreate
    
    component1 = create_component(store, ComponentCreate(
        name="UserProfile",
        react_path="src/components/UserProfile/UserProfile.tsx",
        angular_path="src/app/components/user-profile/user-profile.component.ts",
        priority="critical",
        status="verified",
        description="User profile display component with avatar and stats",
        estimated_hours=8.0,
        assigned_to="Alice Chen"
    ))
    
    component2 = create_component(store, ComponentCreate(
        name="NavigationBar",
        react_path="src/components/NavBar/NavBar.tsx",
        angular_path="src/app/components/nav-bar/nav-bar.component.ts",
        priority="high",
        status="migrated",
        description="Main navigation bar with dropdown menus",
        estimated_hours=12.0,
        assigned_to="Bob Smith"
    ))
    
    component3 = create_component(store, ComponentCreate(
        name="DataTable",
        react_path="src/components/DataTable/DataTable.tsx",
        priority="high",
        status="in_progress",
        description="Reusable data table with sorting and pagination",
        estimated_hours=16.0,
        assigned_to="Carol Davis"
    ))
    
    component4 = create_component(store, ComponentCreate(
        name="SearchFilter",
        react_path="src/components/SearchFilter/SearchFilter.tsx",
        priority="medium",
        status="pending",
        description="Search and filter component for lists",
        estimated_hours=6.0,
        assigned_to="David Lee"
    ))
    
    component5 = create_component(store, ComponentCreate(
        name="ModalDialog",
        react_path="src/components/Modal/ModalDialog.tsx",
        priority="low",
        status="pending",
        description="Generic modal dialog component",
        estimated_hours=4.0
    ))
    
    # Create sample metrics
    if component1:
        create_metric(store, MetricCreate(
            component_id=component1["id"],
            metric_type="fcp",
            value=1.2,
            target_value=2.0,
            unit="ms",
            notes="Excellent first contentful paint"
        ))
        create_metric(store, MetricCreate(
            component_id=component1["id"],
            metric_type="lcp",
            value=2.1,
            target_value=2.5,
            unit="ms"
        ))
        create_metric(store, MetricCreate(
            component_id=component1["id"],
            metric_type="bundle_size",
            value=45.5,
            target_value=50.0,
            unit="KB"
        ))
        create_metric(store, MetricCreate(
            component_id=component1["id"],
            metric_type="a11y_score",
            value=98.0,
            target_value=95.0,
            unit="%"
        ))
        create_metric(store, MetricCreate(
            component_id=component1["id"],
            metric_type="test_coverage",
            value=92.0,
            target_value=80.0,
            unit="%"
        ))
    
    if component2:
        create_metric(store, MetricCreate(
            component_id=component2["id"],
            metric_type="fcp",
            value=1.5,
            target_value=2.0,
            unit="ms"
        ))
        create_metric(store, MetricCreate(
            component_id=component2["id"],
            metric_type="bundle_size",
            value=62.3,
            target_value=60.0,
            unit="KB",
            notes="Slightly over target, needs optimization"
        ))
        create_metric(store, MetricCreate(
            component_id=component2["id"],
            metric_type="a11y_score",
            value=89.0,
            target_value=95.0,
            unit="%",
            notes="Needs keyboard navigation improvements"
        ))
    
    if component3:
        create_metric(store, MetricCreate(
            component_id=component3["id"],
            metric_type="lcp",
            value=3.2,
            target_value=2.5,
            unit="ms",
            notes="Work in progress - optimizing render"
        ))
    
    # Create sample quality gates
    if component1:
        create_quality_gate(store, QualityGateCreate(
            component_id=component1["id"],
            gate_type="performance",
            passed=True,
            threshold=2.0,
            actual_value=1.2,
            checked_by="QA Team"
        ))
        create_quality_gate(store, QualityGateCreate(
            component_id=component1["id"],
            gate_type="accessibility",
            passed=True,
            threshold=95.0,
            actual_value=98.0,
            checked_by="A11y Auditor"
        ))
        create_quality_gate(store, QualityGateCreate(
            component_id=component1["id"],
            gate_type="test_coverage",
            passed=True,
            threshold=80.0,
            actual_value=92.0,
            checked_by="CI Pipeline"
        ))
        create_quality_gate(store, QualityGateCreate(
            component_id=component1["id"],
            gate_type="bundle_size",
            passed=True,
            threshold=50.0,
            actual_value=45.5,
            checked_by="Build System"
        ))
    
    if component2:
        create_quality_gate(store, QualityGateCreate(
            component_id=component2["id"],
            gate_type="performance",
            passed=True,
            threshold=2.0,
            actual_value=1.5,
            checked_by="QA Team"
        ))
        create_quality_gate(store, QualityGateCreate(
            component_id=component2["id"],
            gate_type="accessibility",
            passed=False,
            threshold=95.0,
            actual_value=89.0,
            failure_reason="Keyboard navigation incomplete for dropdown menus",
            checked_by="A11y Auditor"
        ))
        create_quality_gate(store, QualityGateCreate(
            component_id=component2["id"],
            gate_type="bundle_size",
            passed=False,
            threshold=60.0,
            actual_value=62.3,
            failure_reason="Bundle size exceeds target by 2.3KB",
            checked_by="Build System"
        ))