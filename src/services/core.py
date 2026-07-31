import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    WaveCreate, WaveUpdate,
    ComponentCreate, ComponentUpdate,
    QualityMetricCreate
)

WAVES_COLLECTION = "waves"
COMPONENTS_COLLECTION = "components"
QUALITY_METRICS_COLLECTION = "quality_metrics"

MIGRATED_STATUSES = ['migrated', 'testing', 'verified']


# Helper functions
def _get_migrated_component_count(store: dict[str, Any], wave_id: str) -> int:
    components = store[COMPONENTS_COLLECTION].values()
    return sum(1 for c in components if c.get("wave_id") == wave_id and c.get("status") in MIGRATED_STATUSES)


def _compute_progress_percent(migrated_count: int, target_count: int) -> float:
    if target_count <= 0:
        return 0.0
    return round((migrated_count / target_count) * 100, 2)


def _enrich_wave(store: dict[str, Any], wave: dict) -> dict:
    migrated_count = _get_migrated_component_count(store, wave["id"])
    wave["migrated_component_count"] = migrated_count
    wave["progress_percent"] = _compute_progress_percent(migrated_count, wave.get("target_component_count", 0))
    return wave


def _get_wave_name(store: dict[str, Any], wave_id: str) -> Optional[str]:
    wave = store[WAVES_COLLECTION].get(wave_id)
    return wave.get("name") if wave else None


def _enrich_component(store: dict[str, Any], component: dict) -> dict:
    component["wave_name"] = _get_wave_name(store, component["wave_id"]) or ""
    return component


def _enrich_quality_metric(store: dict[str, Any], metric: dict) -> dict:
    metric["wave_name"] = _get_wave_name(store, metric["wave_id"]) or ""
    metric["meets_target"] = metric["value"] >= metric["target_value"]
    return metric


# Wave Functions
def create_wave(store: dict[str, Any], data: WaveCreate) -> dict:
    # Validate wave_number uniqueness
    existing_wave_numbers = [w.get("wave_number") for w in store[WAVES_COLLECTION].values()]
    if data.wave_number in existing_wave_numbers:
        return {"error": f"Wave number {data.wave_number} already exists", "status_code": 422}
    
    # Validate estimated_hours_max >= estimated_hours_min
    if data.estimated_hours_max < data.estimated_hours_min:
        return {"error": "estimated_hours_max must be >= estimated_hours_min", "status_code": 422}
    
    # Validate target_end_date >= start_date when both provided
    if data.start_date and data.target_end_date and data.target_end_date < data.start_date:
        return {"error": "target_end_date must be >= start_date", "status_code": 422}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "not_started",
        "actual_end_date": None,
        "created_at": now,
        "updated_at": now,
    }
    store[WAVES_COLLECTION][record_id] = record
    return _enrich_wave(store, record.copy())


def list_waves(store: dict[str, Any], status: Optional[str] = None,
               sort_by: str = "wave_number", order: str = "asc") -> list:
    waves = list(store[WAVES_COLLECTION].values())
    
    # Filter by status
    if status:
        waves = [w for w in waves if w.get("status") == status]
    
    # Enrich with computed fields
    enriched_waves = [_enrich_wave(store, w.copy()) for w in waves]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "progress_percent":
        enriched_waves.sort(key=lambda w: w.get("progress_percent", 0), reverse=reverse)
    elif sort_by == "start_date":
        enriched_waves.sort(key=lambda w: w.get("start_date") or date.min, reverse=reverse)
    else:
        enriched_waves.sort(key=lambda w: w.get(sort_by) or 0, reverse=reverse)
    
    return enriched_waves


def get_wave(store: dict[str, Any], wave_id: str) -> Optional[dict]:
    wave = store[WAVES_COLLECTION].get(wave_id)
    if wave is None:
        return None
    return _enrich_wave(store, wave.copy())


def update_wave(store: dict[str, Any], wave_id: str, data: WaveUpdate) -> Optional[dict]:
    wave = store[WAVES_COLLECTION].get(wave_id)
    if wave is None:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate estimated_hours_max >= estimated_hours_min
    new_max = update_data.get("estimated_hours_max", wave.get("estimated_hours_max"))
    new_min = update_data.get("estimated_hours_min", wave.get("estimated_hours_min"))
    if new_max < new_min:
        return {"error": "estimated_hours_max must be >= estimated_hours_min", "status_code": 422}
    
    # Validate target_end_date >= start_date when both provided
    new_start = update_data.get("start_date", wave.get("start_date"))
    new_target_end = update_data.get("target_end_date", wave.get("target_end_date"))
    if new_start and new_target_end and new_target_end < new_start:
        return {"error": "target_end_date must be >= start_date", "status_code": 422}
    
    for field, value in update_data.items():
        wave[field] = value
    wave["updated_at"] = datetime.utcnow()
    
    return _enrich_wave(store, wave.copy())


def delete_wave(store: dict[str, Any], wave_id: str) -> bool:
    if wave_id not in store[WAVES_COLLECTION]:
        return False
    
    # Cascade delete components
    components_to_delete = [c_id for c_id, c in store[COMPONENTS_COLLECTION].items() if c.get("wave_id") == wave_id]
    for c_id in components_to_delete:
        del store[COMPONENTS_COLLECTION][c_id]
    
    # Cascade delete quality metrics
    metrics_to_delete = [m_id for m_id, m in store[QUALITY_METRICS_COLLECTION].items() if m.get("wave_id") == wave_id]
    for m_id in metrics_to_delete:
        del store[QUALITY_METRICS_COLLECTION][m_id]
    
    del store[WAVES_COLLECTION][wave_id]
    return True


# Component Functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> dict:
    # Verify wave_id exists
    if data.wave_id not in store[WAVES_COLLECTION]:
        return {"error": "Wave not found", "status_code": 404}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[COMPONENTS_COLLECTION][record_id] = record
    return _enrich_component(store, record.copy())


def list_components(store: dict[str, Any], wave_id: Optional[str] = None,
                    status: Optional[str] = None, complexity: Optional[str] = None,
                    search: Optional[str] = None, sort_by: str = "name",
                    order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    components = list(store[COMPONENTS_COLLECTION].values())
    
    # Filter by wave_id
    if wave_id:
        components = [c for c in components if c.get("wave_id") == wave_id]
    
    # Filter by status
    if status:
        components = [c for c in components if c.get("status") == status]
    
    # Filter by complexity
    if complexity:
        components = [c for c in components if c.get("complexity") == complexity]
    
    # Search (case-insensitive contains on name)
    if search:
        search_lower = search.lower()
        components = [c for c in components if search_lower in c.get("name", "").lower()]
    
    # Enrich with wave_name
    enriched_components = [_enrich_component(store, c.copy()) for c in components]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "complexity":
        complexity_order = {"low": 1, "medium": 2, "high": 3}
        enriched_components.sort(key=lambda c: complexity_order.get(c.get("complexity"), 0), reverse=reverse)
    elif sort_by == "status":
        status_order = {"pending": 1, "in_progress": 2, "migrated": 3, "testing": 4, "verified": 5}
        enriched_components.sort(key=lambda c: status_order.get(c.get("status"), 0), reverse=reverse)
    elif sort_by == "created_at":
        enriched_components.sort(key=lambda c: c.get("created_at") or datetime.min, reverse=reverse)
    else:
        enriched_components.sort(key=lambda c: c.get(sort_by, "").lower() if isinstance(c.get(sort_by), str) else c.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(enriched_components)
    start = (page - 1) * page_size
    paginated = enriched_components[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    component = store[COMPONENTS_COLLECTION].get(component_id)
    if component is None:
        return None
    return _enrich_component(store, component.copy())


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[dict]:
    component = store[COMPONENTS_COLLECTION].get(component_id)
    if component is None:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # If wave_id provided, verify it exists
    if "wave_id" in update_data and update_data["wave_id"] not in store[WAVES_COLLECTION]:
        return {"error": "Wave not found", "status_code": 404}
    
    for field, value in update_data.items():
        component[field] = value
    component["updated_at"] = datetime.utcnow()
    
    return _enrich_component(store, component.copy())


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[COMPONENTS_COLLECTION]:
        return False
    del store[COMPONENTS_COLLECTION][component_id]
    return True


# Quality Metric Functions
def create_quality_metric(store: dict[str, Any], data: QualityMetricCreate) -> dict:
    # Verify wave_id exists
    if data.wave_id not in store[WAVES_COLLECTION]:
        return {"error": "Wave not found", "status_code": 404}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "recorded_at": now,
        "created_at": now,
    }
    store[QUALITY_METRICS_COLLECTION][record_id] = record
    return _enrich_quality_metric(store, record.copy())


def list_quality_metrics(store: dict[str, Any], wave_id: Optional[str] = None,
                         metric_type: Optional[str] = None, sort_by: str = "recorded_at",
                         order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    metrics = list(store[QUALITY_METRICS_COLLECTION].values())
    
    # Filter by wave_id
    if wave_id:
        metrics = [m for m in metrics if m.get("wave_id") == wave_id]
    
    # Filter by metric_type
    if metric_type:
        metrics = [m for m in metrics if m.get("metric_type") == metric_type]
    
    # Enrich with wave_name and meets_target
    enriched_metrics = [_enrich_quality_metric(store, m.copy()) for m in metrics]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "recorded_at":
        enriched_metrics.sort(key=lambda m: m.get("recorded_at") or datetime.min, reverse=reverse)
    elif sort_by == "value":
        enriched_metrics.sort(key=lambda m: m.get("value", 0), reverse=reverse)
    else:
        enriched_metrics.sort(key=lambda m: m.get(sort_by, ""), reverse=reverse)
    
    # Paginate
    total = len(enriched_metrics)
    start = (page - 1) * page_size
    paginated = enriched_metrics[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


def get_quality_metric(store: dict[str, Any], metric_id: str) -> Optional[dict]:
    metric = store[QUALITY_METRICS_COLLECTION].get(metric_id)
    if metric is None:
        return None
    return _enrich_quality_metric(store, metric.copy())


def delete_quality_metric(store: dict[str, Any], metric_id: str) -> bool:
    if metric_id not in store[QUALITY_METRICS_COLLECTION]:
        return False
    del store[QUALITY_METRICS_COLLECTION][metric_id]
    return True


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    components = list(store[COMPONENTS_COLLECTION].values())
    waves = list(store[WAVES_COLLECTION].values())
    metrics = list(store[QUALITY_METRICS_COLLECTION].values())
    
    total_components = len(components)
    migrated_components = sum(1 for c in components if c.get("status") in MIGRATED_STATUSES)
    overall_progress_percent = _compute_progress_percent(migrated_components, total_components) if total_components > 0 else 0.0
    
    # Waves summary
    waves_summary = []
    for wave in sorted(waves, key=lambda w: w.get("wave_number", 0)):
        wave_components = [c for c in components if c.get("wave_id") == wave["id"]]
        migrated_count = sum(1 for c in wave_components if c.get("status") in MIGRATED_STATUSES)
        progress = _compute_progress_percent(migrated_count, wave.get("target_component_count", 0))
        waves_summary.append({
            "wave_id": wave["id"],
            "wave_name": wave.get("name", ""),
            "wave_number": wave.get("wave_number", 0),
            "status": wave.get("status", "not_started"),
            "progress_percent": progress,
            "component_count": len(wave_components)
        })
    
    # Components by status
    components_by_status = {
        "pending": 0,
        "in_progress": 0,
        "migrated": 0,
        "testing": 0,
        "verified": 0
    }
    for component in components:
        status = component.get("status", "pending")
        if status in components_by_status:
            components_by_status[status] += 1
    
    # Latest metrics (most recent value per metric_type)
    latest_metrics = {
        "unit_coverage": None,
        "integration_coverage": None,
        "e2e_coverage": None,
        "performance": None,
        "accessibility": None
    }
    
    metric_types = ['unit_coverage', 'integration_coverage', 'e2e_coverage', 'performance', 'accessibility']
    for metric_type in metric_types:
        type_metrics = [m for m in metrics if m.get("metric_type") == metric_type]
        if type_metrics:
            type_metrics.sort(key=lambda m: m.get("recorded_at") or datetime.min, reverse=True)
            latest_metrics[metric_type] = type_metrics[0].get("value")
    
    return {
        "total_components": total_components,
        "migrated_components": migrated_components,
        "overall_progress_percent": overall_progress_percent,
        "waves_summary": waves_summary,
        "components_by_status": components_by_status,
        "latest_metrics": latest_metrics
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[WAVES_COLLECTION]:
        return  # Already seeded
    
    # Create waves
    wave1_data = WaveCreate(
        name="Foundation Wave",
        wave_number=1,
        description="Core infrastructure and shared components migration",
        target_component_count=15,
        estimated_hours_min=80,
        estimated_hours_max=120,
        start_date=date.today() - timedelta(days=30),
        target_end_date=date.today() + timedelta(days=30)
    )
    wave1 = create_wave(store, wave1_data)
    wave1_id = wave1["id"]
    
    wave2_data = WaveCreate(
        name="User Management Wave",
        wave_number=2,
        description="User authentication, profiles, and permissions components",
        target_component_count=12,
        estimated_hours_min=60,
        estimated_hours_max=90,
        start_date=date.today() + timedelta(days=31),
        target_end_date=date.today() + timedelta(days=75)
    )
    wave2 = create_wave(store, wave2_data)
    wave2_id = wave2["id"]
    
    wave3_data = WaveCreate(
        name="Dashboard Wave",
        wave_number=3,
        description="Analytics dashboards and reporting components",
        target_component_count=10,
        estimated_hours_min=50,
        estimated_hours_max=80,
        start_date=date.today() + timedelta(days=76),
        target_end_date=date.today() + timedelta(days=120)
    )
    wave3 = create_wave(store, wave3_data)
    wave3_id = wave3["id"]
    
    # Update wave1 status to in_progress
    update_wave(store, wave1_id, WaveUpdate(status="in_progress"))
    
    # Create components for wave 1
    components_wave1 = [
        ComponentCreate(name="HeaderComponent", wave_id=wave1_id, complexity="medium", angular_path="src/app/shared/header/header.component.ts", react_path="src/components/Header/Header.tsx", assignee="John Smith"),
        ComponentCreate(name="FooterComponent", wave_id=wave1_id, complexity="low", angular_path="src/app/shared/footer/footer.component.ts", react_path="src/components/Footer/Footer.tsx", assignee="Jane Doe"),
        ComponentCreate(name="NavigationComponent", wave_id=wave1_id, complexity="high", angular_path="src/app/shared/navigation/navigation.component.ts", assignee="John Smith"),
        ComponentCreate(name="ButtonComponent", wave_id=wave1_id, complexity="low", angular_path="src/app/shared/button/button.component.ts", react_path="src/components/Button/Button.tsx", assignee="Jane Doe"),
        ComponentCreate(name="ModalComponent", wave_id=wave1_id, complexity="medium", angular_path="src/app/shared/modal/modal.component.ts", assignee="Mike Johnson"),
    ]
    
    for i, comp_data in enumerate(components_wave1):
        comp = create_component(store, comp_data)
        if i == 0:
            update_component(store, comp["id"], ComponentUpdate(status="verified"))
        elif i == 1:
            update_component(store, comp["id"], ComponentUpdate(status="migrated"))
        elif i == 2:
            update_component(store, comp["id"], ComponentUpdate(status="in_progress"))
        elif i == 3:
            update_component(store, comp["id"], ComponentUpdate(status="testing"))
    
    # Create components for wave 2
    components_wave2 = [
        ComponentCreate(name="LoginComponent", wave_id=wave2_id, complexity="high", angular_path="src/app/auth/login/login.component.ts", assignee="Sarah Wilson"),
        ComponentCreate(name="UserProfileComponent", wave_id=wave2_id, complexity="medium", angular_path="src/app/users/profile/profile.component.ts", assignee="Tom Brown"),
        ComponentCreate(name="PermissionsComponent", wave_id=wave2_id, complexity="high", angular_path="src/app/auth/permissions/permissions.component.ts", assignee="Sarah Wilson"),
    ]
    
    for comp_data in components_wave2:
        create_component(store, comp_data)
    
    # Create components for wave 3
    components_wave3 = [
        ComponentCreate(name="ChartComponent", wave_id=wave3_id, complexity="high", angular_path="src/app/dashboard/chart/chart.component.ts", assignee="Alex Chen"),
        ComponentCreate(name="DataTableComponent", wave_id=wave3_id, complexity="medium", angular_path="src/app/dashboard/data-table/data-table.component.ts", assignee="Emily Davis"),
    ]
    
    for comp_data in components_wave3:
        create_component(store, comp_data)
    
    # Create quality metrics
    metrics_data = [
        QualityMetricCreate(wave_id=wave1_id, metric_type="unit_coverage", value=78.5, target_value=80.0, notes="Initial unit test coverage for wave 1"),
        QualityMetricCreate(wave_id=wave1_id, metric_type="integration_coverage", value=65.0, target_value=70.0, notes="Integration tests in progress"),
        QualityMetricCreate(wave_id=wave1_id, metric_type="e2e_coverage", value=45.0, target_value=60.0, notes="E2E tests planned for next sprint"),
        QualityMetricCreate(wave_id=wave1_id, metric_type="performance", value=92.0, target_value=90.0, notes="Lighthouse performance score"),
        QualityMetricCreate(wave_id=wave1_id, metric_type="accessibility", value=88.0, target_value=95.0, notes="WCAG 2.1 AA compliance check"),
        QualityMetricCreate(wave_id=wave2_id, metric_type="unit_coverage", value=0.0, target_value=80.0, notes="Wave 2 not started yet"),
    ]
    
    for metric_data in metrics_data:
        create_quality_metric(store, metric_data)