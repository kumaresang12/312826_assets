import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    BundleCreate, BundleUpdate,
    ComponentCreate, ComponentUpdate,
    MetricCreate
)
from src.database import get_store

BUNDLES_COLLECTION = "bundles"
COMPONENTS_COLLECTION = "components"
METRICS_COLLECTION = "metrics"

# Unit mapping for metrics
METRIC_UNITS = {
    "render_count": "count",
    "state_latency": "ms",
    "memory_usage": "MB",
    "bundle_size": "KB",
    "load_time": "s"
}


# Bundle functions
def create_bundle(store: dict[str, Any], data: BundleCreate) -> dict:
    # Check name uniqueness (case-insensitive)
    for bundle in store[BUNDLES_COLLECTION].values():
        if bundle["name"].lower() == data.name.lower():
            return {"error": "Bundle name must be unique"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[BUNDLES_COLLECTION][record_id] = record
    return _enrich_bundle(store, record)


def get_bundle(store: dict[str, Any], bundle_id: str) -> Optional[dict]:
    bundle = store[BUNDLES_COLLECTION].get(bundle_id)
    if not bundle:
        return None
    return _enrich_bundle(store, bundle)


def get_bundles(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    sort_by: str = "priority",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[BUNDLES_COLLECTION].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with computed fields
    enriched = [_enrich_bundle(store, b) for b in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_bundle(store: dict[str, Any], bundle_id: str, data: BundleUpdate) -> Optional[dict]:
    record = store[BUNDLES_COLLECTION].get(bundle_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check name uniqueness if name is being changed
    if "name" in update_data and update_data["name"].lower() != record["name"].lower():
        for bundle in store[BUNDLES_COLLECTION].values():
            if bundle["id"] != bundle_id and bundle["name"].lower() == update_data["name"].lower():
                return {"error": "Bundle name must be unique"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_bundle(store, record)


def delete_bundle(store: dict[str, Any], bundle_id: str) -> Any:
    if bundle_id not in store[BUNDLES_COLLECTION]:
        return None
    
    # Check if any components are assigned to this bundle
    component_ids = [
        c["id"] for c in store[COMPONENTS_COLLECTION].values()
        if c.get("bundle_id") == bundle_id
    ]
    if component_ids:
        return {
            "error": "Cannot delete bundle with assigned components",
            "error_type": "validation_error",
            "message": "Cannot delete bundle with assigned components",
            "status_code": 422,
            "details": {"component_ids": component_ids}
        }
    
    del store[BUNDLES_COLLECTION][bundle_id]
    return True


def _enrich_bundle(store: dict[str, Any], bundle: dict) -> dict:
    bundle_id = bundle["id"]
    components = [c for c in store[COMPONENTS_COLLECTION].values() if c.get("bundle_id") == bundle_id]
    component_count = len(components)
    migrated_count = sum(1 for c in components if c.get("status") in ("migrated", "verified"))
    
    return {
        **bundle,
        "component_count": component_count,
        "migrated_count": migrated_count
    }


# Component functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> dict:
    # Verify bundle exists if provided
    if data.bundle_id:
        if data.bundle_id not in store[BUNDLES_COLLECTION]:
            return {"error": "Bundle not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[COMPONENTS_COLLECTION][record_id] = record
    return _enrich_component(store, record)


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    component = store[COMPONENTS_COLLECTION].get(component_id)
    if not component:
        return None
    return _enrich_component(store, component)


def get_components(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    bundle_id: str = None,
    complexity: str = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[COMPONENTS_COLLECTION].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by bundle_id
    if bundle_id:
        items = [i for i in items if i.get("bundle_id") == bundle_id]
    
    # Filter by complexity
    if complexity:
        items = [i for i in items if i.get("complexity") == complexity]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with computed fields
    enriched = [_enrich_component(store, c) for c in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[dict]:
    record = store[COMPONENTS_COLLECTION].get(component_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Verify bundle exists if being changed
    if "bundle_id" in update_data and update_data["bundle_id"]:
        if update_data["bundle_id"] not in store[BUNDLES_COLLECTION]:
            return {"error": "Bundle not found"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_component(store, record)


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[COMPONENTS_COLLECTION]:
        return False
    
    # Cascade delete associated metrics
    metrics_to_delete = [
        m_id for m_id, m in store[METRICS_COLLECTION].items()
        if m.get("component_id") == component_id
    ]
    for m_id in metrics_to_delete:
        del store[METRICS_COLLECTION][m_id]
    
    del store[COMPONENTS_COLLECTION][component_id]
    return True


def _enrich_component(store: dict[str, Any], component: dict) -> dict:
    bundle_name = None
    if component.get("bundle_id"):
        bundle = store[BUNDLES_COLLECTION].get(component["bundle_id"])
        if bundle:
            bundle_name = bundle["name"]
    
    return {
        **component,
        "bundle_name": bundle_name
    }


# Metric functions
def create_metric(store: dict[str, Any], data: MetricCreate) -> dict:
    # Verify component exists
    if data.component_id not in store[COMPONENTS_COLLECTION]:
        return {"error": "Component not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Set recorded_at to current time if not provided
    recorded_at = data.recorded_at if data.recorded_at else now
    
    # Derive unit from metric_type if not specified
    unit = data.unit if data.unit else METRIC_UNITS.get(data.metric_type, "")
    
    record = {
        "id": record_id,
        "component_id": data.component_id,
        "metric_type": data.metric_type,
        "value": data.value,
        "unit": unit,
        "recorded_at": recorded_at,
        "created_at": now,
    }
    store[METRICS_COLLECTION][record_id] = record
    return _enrich_metric(store, record)


def get_metric(store: dict[str, Any], metric_id: str) -> Optional[dict]:
    metric = store[METRICS_COLLECTION].get(metric_id)
    if not metric:
        return None
    return _enrich_metric(store, metric)


def get_metrics(
    store: dict[str, Any],
    component_id: str = None,
    metric_type: str = None,
    recorded_after: datetime = None,
    sort_by: str = "recorded_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[METRICS_COLLECTION].values())
    
    # Filter by component_id
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    
    # Filter by metric_type
    if metric_type:
        items = [i for i in items if i.get("metric_type") == metric_type]
    
    # Filter by recorded_after
    if recorded_after:
        items = [i for i in items if i.get("recorded_at") and i["recorded_at"] >= recorded_after]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with computed fields
    enriched = [_enrich_metric(store, m) for m in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def delete_metric(store: dict[str, Any], metric_id: str) -> bool:
    if metric_id not in store[METRICS_COLLECTION]:
        return False
    del store[METRICS_COLLECTION][metric_id]
    return True


def _enrich_metric(store: dict[str, Any], metric: dict) -> dict:
    component_name = None
    component = store[COMPONENTS_COLLECTION].get(metric.get("component_id"))
    if component:
        component_name = component["name"]
    
    return {
        **metric,
        "component_name": component_name
    }


# Dashboard functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    components = list(store[COMPONENTS_COLLECTION].values())
    bundles = list(store[BUNDLES_COLLECTION].values())
    
    total_components = len(components)
    pending_count = sum(1 for c in components if c.get("status") == "pending")
    in_progress_count = sum(1 for c in components if c.get("status") == "in_progress")
    migrated_count = sum(1 for c in components if c.get("status") == "migrated")
    verified_count = sum(1 for c in components if c.get("status") == "verified")
    
    total_bundles = len(bundles)
    active_bundles = sum(1 for b in bundles if b.get("status") == "active")
    completed_bundles = sum(1 for b in bundles if b.get("status") == "completed")
    
    components_with_memory_leaks = sum(1 for c in components if c.get("has_memory_leak"))
    total_orphaned_listeners = sum(c.get("orphaned_listeners", 0) for c in components)
    
    migration_progress_percent = 0.0
    if total_components > 0:
        migration_progress_percent = ((migrated_count + verified_count) / total_components) * 100
    
    return {
        "total_components": total_components,
        "pending_count": pending_count,
        "in_progress_count": in_progress_count,
        "migrated_count": migrated_count,
        "verified_count": verified_count,
        "total_bundles": total_bundles,
        "active_bundles": active_bundles,
        "completed_bundles": completed_bundles,
        "components_with_memory_leaks": components_with_memory_leaks,
        "total_orphaned_listeners": total_orphaned_listeners,
        "migration_progress_percent": round(migration_progress_percent, 2)
    }


# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[BUNDLES_COLLECTION]:
        return  # Already seeded
    
    # Create bundles
    bundle1_data = BundleCreate(
        name="Core UI Components",
        description="Essential UI components used across the application",
        priority=1,
        status="active",
        target_completion_date=date.today() + timedelta(days=30)
    )
    bundle1 = create_bundle(store, bundle1_data)
    
    bundle2_data = BundleCreate(
        name="Dashboard Widgets",
        description="Dashboard and analytics components",
        priority=2,
        status="planned",
        target_completion_date=date.today() + timedelta(days=60)
    )
    bundle2 = create_bundle(store, bundle2_data)
    
    bundle3_data = BundleCreate(
        name="Form Components",
        description="Form inputs and validation components",
        priority=3,
        status="active",
        target_completion_date=date.today() + timedelta(days=45)
    )
    bundle3 = create_bundle(store, bundle3_data)
    
    # Create components
    component1_data = ComponentCreate(
        name="Button",
        description="Primary button component with variants",
        original_path="src/components/Button/Button.tsx",
        target_path="src/app/shared/button/button.component.ts",
        complexity="low",
        status="migrated",
        bundle_id=bundle1["id"],
        has_memory_leak=False,
        orphaned_listeners=0,
        notes="Migration completed, awaiting verification"
    )
    component1 = create_component(store, component1_data)
    
    component2_data = ComponentCreate(
        name="DataTable",
        description="Advanced data table with sorting and filtering",
        original_path="src/components/DataTable/DataTable.tsx",
        target_path="src/app/shared/data-table/data-table.component.ts",
        complexity="high",
        status="in_progress",
        bundle_id=bundle1["id"],
        has_memory_leak=True,
        orphaned_listeners=3,
        notes="Memory leak detected in virtual scrolling"
    )
    component2 = create_component(store, component2_data)
    
    component3_data = ComponentCreate(
        name="ChartWidget",
        description="Interactive chart visualization component",
        original_path="src/components/ChartWidget/ChartWidget.tsx",
        target_path="src/app/dashboard/chart-widget/chart-widget.component.ts",
        complexity="high",
        status="pending",
        bundle_id=bundle2["id"],
        has_memory_leak=False,
        orphaned_listeners=0
    )
    component3 = create_component(store, component3_data)
    
    component4_data = ComponentCreate(
        name="TextInput",
        description="Text input field with validation",
        original_path="src/components/TextInput/TextInput.tsx",
        target_path="src/app/shared/text-input/text-input.component.ts",
        complexity="low",
        status="verified",
        bundle_id=bundle3["id"],
        has_memory_leak=False,
        orphaned_listeners=0,
        notes="Fully migrated and tested"
    )
    component4 = create_component(store, component4_data)
    
    component5_data = ComponentCreate(
        name="Modal",
        description="Modal dialog component",
        original_path="src/components/Modal/Modal.tsx",
        target_path="src/app/shared/modal/modal.component.ts",
        complexity="medium",
        status="in_progress",
        bundle_id=bundle1["id"],
        has_memory_leak=False,
        orphaned_listeners=2,
        notes="Event listener cleanup needed"
    )
    component5 = create_component(store, component5_data)
    
    # Create metrics
    metric1_data = MetricCreate(
        component_id=component1["id"],
        metric_type="render_count",
        value=150.0,
        recorded_at=datetime.utcnow() - timedelta(days=1)
    )
    create_metric(store, metric1_data)
    
    metric2_data = MetricCreate(
        component_id=component1["id"],
        metric_type="bundle_size",
        value=12.5,
        recorded_at=datetime.utcnow() - timedelta(days=1)
    )
    create_metric(store, metric2_data)
    
    metric3_data = MetricCreate(
        component_id=component2["id"],
        metric_type="memory_usage",
        value=45.8,
        recorded_at=datetime.utcnow() - timedelta(hours=6)
    )
    create_metric(store, metric3_data)
    
    metric4_data = MetricCreate(
        component_id=component2["id"],
        metric_type="state_latency",
        value=120.0,
        recorded_at=datetime.utcnow() - timedelta(hours=6)
    )
    create_metric(store, metric4_data)
    
    metric5_data = MetricCreate(
        component_id=component4["id"],
        metric_type="load_time",
        value=0.25,
        recorded_at=datetime.utcnow() - timedelta(days=2)
    )
    create_metric(store, metric5_data)