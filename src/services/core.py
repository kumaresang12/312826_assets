"""Core business logic and CRUD operations."""
import uuid
from datetime import datetime
from typing import Any, Optional

from src.schemas import (
    ComponentCreate, ComponentUpdate,
    QualityMetricCreate,
    FeatureFlagCreate, FeatureFlagUpdate,
)
from src.database import get_store

_COMPONENTS = "components"
_QUALITY_METRICS = "quality_metrics"
_FEATURE_FLAGS = "feature_flags"

# Quality gate thresholds for is_passing calculation
_METRIC_THRESHOLDS = {
    "error_rate": lambda v: v <= 0.5,
    "response_time": lambda v: v <= 2000,
    "test_coverage": lambda v: v >= 80,
    "lighthouse_score": lambda v: v >= 90,
    "bundle_size": lambda v: v <= 680,
}


# Component Functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> Optional[dict]:
    """Create a new migration component."""
    # Check for unique name
    for component in store[_COMPONENTS].values():
        if component["name"].lower() == data.name.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "test_coverage": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_COMPONENTS][record_id] = record
    return record


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    """Get a component by ID."""
    return store[_COMPONENTS].get(component_id)


def get_components(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    wave: Optional[int] = None,
    complexity: Optional[str] = None,
    sort_by: str = "wave",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List all components with filtering, sorting, and pagination."""
    items = list(store[_COMPONENTS].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by wave
    if wave is not None:
        items = [i for i in items if i.get("wave") == wave]
    
    # Filter by complexity
    if complexity:
        items = [i for i in items if i.get("complexity") == complexity]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else 0
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[Any]:
    """Update a component."""
    record = store[_COMPONENTS].get(component_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for unique name if name is being updated
    if "name" in update_data and update_data["name"]:
        for comp_id, comp in store[_COMPONENTS].items():
            if comp_id != component_id and comp["name"].lower() == update_data["name"].lower():
                return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    """Delete a component and cascade to related records."""
    if component_id not in store[_COMPONENTS]:
        return False
    
    # Cascade delete quality metrics
    metrics_to_delete = [
        m_id for m_id, m in store[_QUALITY_METRICS].items()
        if m.get("component_id") == component_id
    ]
    for m_id in metrics_to_delete:
        del store[_QUALITY_METRICS][m_id]
    
    # Cascade delete feature flags
    flags_to_delete = [
        f_id for f_id, f in store[_FEATURE_FLAGS].items()
        if f.get("component_id") == component_id
    ]
    for f_id in flags_to_delete:
        del store[_FEATURE_FLAGS][f_id]
    
    del store[_COMPONENTS][component_id]
    return True


# Quality Metric Functions
def _compute_is_passing(metric_type: str, value: float) -> bool:
    """Compute if a metric passes based on thresholds."""
    threshold_fn = _METRIC_THRESHOLDS.get(metric_type)
    if threshold_fn:
        return threshold_fn(value)
    return True


def create_quality_metric(store: dict[str, Any], data: QualityMetricCreate) -> Optional[dict]:
    """Create a new quality metric."""
    # Verify component exists
    component = store[_COMPONENTS].get(data.component_id)
    if not component:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "component_name": component["name"],
        "is_passing": _compute_is_passing(data.metric_type, data.value),
        "recorded_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store[_QUALITY_METRICS][record_id] = record
    return record


def get_quality_metric(store: dict[str, Any], metric_id: str) -> Optional[dict]:
    """Get a quality metric by ID."""
    metric = store[_QUALITY_METRICS].get(metric_id)
    if metric:
        # Refresh component name
        component = store[_COMPONENTS].get(metric.get("component_id"))
        metric["component_name"] = component["name"] if component else None
        metric["is_passing"] = _compute_is_passing(metric["metric_type"], metric["value"])
    return metric


def get_quality_metrics(
    store: dict[str, Any],
    component_id: Optional[str] = None,
    metric_type: Optional[str] = None,
    sort_by: str = "recorded_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List all quality metrics with filtering, sorting, and pagination."""
    items = list(store[_QUALITY_METRICS].values())
    
    # Enrich with component names and compute is_passing
    for item in items:
        component = store[_COMPONENTS].get(item.get("component_id"))
        item["component_name"] = component["name"] if component else None
        item["is_passing"] = _compute_is_passing(item["metric_type"], item["value"])
    
    # Filter by component_id
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    
    # Filter by metric_type
    if metric_type:
        items = [i for i in items if i.get("metric_type") == metric_type]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else 0
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def delete_quality_metric(store: dict[str, Any], metric_id: str) -> bool:
    """Delete a quality metric."""
    if metric_id not in store[_QUALITY_METRICS]:
        return False
    del store[_QUALITY_METRICS][metric_id]
    return True


# Feature Flag Functions
def create_feature_flag(store: dict[str, Any], data: FeatureFlagCreate) -> Optional[Any]:
    """Create a new feature flag."""
    # Verify component exists
    component = store[_COMPONENTS].get(data.component_id)
    if not component:
        return None
    
    # Check for unique name
    for flag in store[_FEATURE_FLAGS].values():
        if flag["name"].lower() == data.name.lower():
            return "duplicate"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "component_name": component["name"],
        "created_at": now,
        "updated_at": now,
    }
    store[_FEATURE_FLAGS][record_id] = record
    return record


def get_feature_flag(store: dict[str, Any], flag_id: str) -> Optional[dict]:
    """Get a feature flag by ID."""
    flag = store[_FEATURE_FLAGS].get(flag_id)
    if flag:
        # Refresh component name
        component = store[_COMPONENTS].get(flag.get("component_id"))
        flag["component_name"] = component["name"] if component else None
    return flag


def get_feature_flags(
    store: dict[str, Any],
    search: Optional[str] = None,
    is_enabled: Optional[bool] = None,
    component_id: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List all feature flags with filtering, sorting, and pagination."""
    items = list(store[_FEATURE_FLAGS].values())
    
    # Enrich with component names
    for item in items:
        component = store[_COMPONENTS].get(item.get("component_id"))
        item["component_name"] = component["name"] if component else None
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Filter by is_enabled
    if is_enabled is not None:
        items = [i for i in items if i.get("is_enabled") == is_enabled]
    
    # Filter by component_id
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else 0
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_feature_flag(store: dict[str, Any], flag_id: str, data: FeatureFlagUpdate) -> Optional[Any]:
    """Update a feature flag."""
    record = store[_FEATURE_FLAGS].get(flag_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for unique name if name is being updated
    if "name" in update_data and update_data["name"]:
        for f_id, flag in store[_FEATURE_FLAGS].items():
            if f_id != flag_id and flag["name"].lower() == update_data["name"].lower():
                return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Refresh component name
    component = store[_COMPONENTS].get(record.get("component_id"))
    record["component_name"] = component["name"] if component else None
    
    return record


def delete_feature_flag(store: dict[str, Any], flag_id: str) -> bool:
    """Delete a feature flag."""
    if flag_id not in store[_FEATURE_FLAGS]:
        return False
    del store[_FEATURE_FLAGS][flag_id]
    return True


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    """Get dashboard summary statistics."""
    components = list(store[_COMPONENTS].values())
    metrics = list(store[_QUALITY_METRICS].values())
    flags = list(store[_FEATURE_FLAGS].values())
    
    total_components = len(components)
    
    # Components by status
    status_counts = {
        "pending": 0,
        "in_progress": 0,
        "migrated": 0,
        "verified": 0,
        "rolled_back": 0,
    }
    for comp in components:
        status = comp.get("status", "pending")
        if status in status_counts:
            status_counts[status] += 1
    
    # Components by wave
    wave_counts = {
        "wave_1": 0,
        "wave_2": 0,
        "wave_3": 0,
        "wave_4": 0,
    }
    for comp in components:
        wave = comp.get("wave")
        if wave:
            wave_key = f"wave_{wave}"
            if wave_key in wave_counts:
                wave_counts[wave_key] += 1
    
    # Active feature flags
    active_feature_flags = sum(1 for f in flags if f.get("is_enabled", False))
    
    # Average test coverage
    coverage_values = [
        comp.get("test_coverage") for comp in components
        if comp.get("test_coverage") is not None
    ]
    average_test_coverage = (
        sum(coverage_values) / len(coverage_values) if coverage_values else 0.0
    )
    
    # Quality gate pass rate
    passing_metrics = sum(
        1 for m in metrics
        if _compute_is_passing(m["metric_type"], m["value"])
    )
    quality_gate_pass_rate = (
        (passing_metrics / len(metrics) * 100) if metrics else 0.0
    )
    
    return {
        "total_components": total_components,
        "components_by_status": status_counts,
        "components_by_wave": wave_counts,
        "active_feature_flags": active_feature_flags,
        "average_test_coverage": round(average_test_coverage, 2),
        "quality_gate_pass_rate": round(quality_gate_pass_rate, 2),
    }


# Seed Data Function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_COMPONENTS]:
        return  # Already seeded
    
    # Create sample components
    from src.schemas import ComponentCreate
    
    components_data = [
        ComponentCreate(
            name="User Dashboard",
            description="Main user dashboard component with analytics widgets",
            angular_path="src/app/dashboard/user-dashboard.component.ts",
            react_path="src/components/Dashboard/UserDashboard.tsx",
            wave=1,
            complexity="medium",
            dependencies=["auth-service", "analytics-service"],
            notes="High priority - used by 80% of users",
        ),
        ComponentCreate(
            name="Navigation Header",
            description="Global navigation header with user menu",
            angular_path="src/app/shared/header/header.component.ts",
            react_path="src/components/Layout/Header.tsx",
            wave=1,
            complexity="low",
            dependencies=["auth-service"],
            notes="Foundation component - migrate first",
        ),
        ComponentCreate(
            name="Data Grid",
            description="Complex data table with sorting, filtering, and pagination",
            angular_path="src/app/shared/data-grid/data-grid.component.ts",
            wave=2,
            complexity="high",
            dependencies=["pagination-service", "filter-service", "export-service"],
            notes="Critical business component with complex state management",
        ),
        ComponentCreate(
            name="Authentication Modal",
            description="Login and registration modal dialogs",
            angular_path="src/app/auth/auth-modal/auth-modal.component.ts",
            react_path="src/components/Auth/AuthModal.tsx",
            wave=1,
            complexity="medium",
            dependencies=["auth-service", "validation-service"],
            notes="Security-critical - requires thorough testing",
        ),
        ComponentCreate(
            name="Report Generator",
            description="PDF and Excel report generation component",
            angular_path="src/app/reports/report-generator/report-generator.component.ts",
            wave=3,
            complexity="high",
            dependencies=["pdf-service", "excel-service", "chart-service"],
            notes="Batch processing - consider web worker implementation",
        ),
    ]
    
    created_components = []
    for comp_data in components_data:
        comp = create_component(store, comp_data)
        if comp:
            created_components.append(comp)
    
    # Update some components with different statuses
    if len(created_components) >= 4:
        update_component(store, created_components[0]["id"], ComponentUpdate(
            status="in_progress",
            test_coverage=65.5,
        ))
        update_component(store, created_components[1]["id"], ComponentUpdate(
            status="migrated",
            test_coverage=92.0,
        ))
        update_component(store, created_components[3]["id"], ComponentUpdate(
            status="verified",
            test_coverage=88.5,
        ))
    
    # Create sample quality metrics
    if created_components:
        metrics_data = [
            QualityMetricCreate(
                component_id=created_components[0]["id"],
                metric_type="test_coverage",
                value=65.5,
                target_value=80.0,
                unit="%",
                notes="Improving coverage for user dashboard",
            ),
            QualityMetricCreate(
                component_id=created_components[0]["id"],
                metric_type="lighthouse_score",
                value=78.0,
                target_value=90.0,
                notes="Performance optimization needed",
            ),
            QualityMetricCreate(
                component_id=created_components[1]["id"],
                metric_type="test_coverage",
                value=92.0,
                target_value=80.0,
                unit="%",
                notes="Exceeds coverage target",
            ),
            QualityMetricCreate(
                component_id=created_components[1]["id"],
                metric_type="bundle_size",
                value=45.2,
                target_value=680.0,
                unit="KB",
                notes="Well optimized bundle",
            ),
            QualityMetricCreate(
                component_id=created_components[3]["id"],
                metric_type="error_rate",
                value=0.2,
                target_value=0.5,
                unit="%",
                notes="Error rate within acceptable range",
            ),
        ]
        
        for metric_data in metrics_data:
            create_quality_metric(store, metric_data)
    
    # Create sample feature flags
    if created_components:
        flags_data = [
            FeatureFlagCreate(
                name="enable-react-dashboard",
                description="Enable React version of user dashboard",
                component_id=created_components[0]["id"],
                is_enabled=True,
                rollout_percentage=50,
                targeting_rules="user.role in ['beta_tester', 'internal']",
            ),
            FeatureFlagCreate(
                name="enable-react-header",
                description="Enable React version of navigation header",
                component_id=created_components[1]["id"],
                is_enabled=True,
                rollout_percentage=100,
                targeting_rules=None,
            ),
            FeatureFlagCreate(
                name="enable-react-auth-modal",
                description="Enable React version of authentication modal",
                component_id=created_components[3]["id"],
                is_enabled=True,
                rollout_percentage=100,
                targeting_rules=None,
            ),
            FeatureFlagCreate(
                name="enable-react-data-grid",
                description="Enable React version of data grid",
                component_id=created_components[2]["id"],
                is_enabled=False,
                rollout_percentage=0,
                targeting_rules="user.id in internal_testers",
            ),
        ]
        
        for flag_data in flags_data:
            create_feature_flag(store, flag_data)