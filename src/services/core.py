import uuid
from datetime import datetime
from typing import Any, Optional, Union

from src.schemas import (
    ModuleCreate, ModuleUpdate,
    QualityMetricCreate, QualityMetricUpdate,
    IncidentCreate, IncidentUpdate
)
from src.database import get_store

_MODULES = "modules"
_QUALITY_METRICS = "quality_metrics"
_INCIDENTS = "incidents"


# Module Functions
def create_module(store: dict[str, Any], data: ModuleCreate) -> Optional[dict]:
    # Check for unique name
    for module in store[_MODULES].values():
        if module["name"].lower() == data.name.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "actual_hours": 0,
        "react_components_count": 0,
        "rollout_percentage": 0,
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
    wave: int = None,
    sort_by: str = "priority",
    order: str = "asc",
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
    
    # Filter by wave
    if wave:
        items = [i for i in items if i.get("wave") == wave]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return (1, "")  # Nulls last
        if isinstance(val, datetime):
            return (0, val)
        return (0, val)
    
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_module(store: dict[str, Any], module_id: str, data: ModuleUpdate) -> Optional[Union[dict, str]]:
    record = store[_MODULES].get(module_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check unique name if being updated
    if "name" in update_data:
        for mid, module in store[_MODULES].items():
            if mid != module_id and module["name"].lower() == update_data["name"].lower():
                return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_module(store: dict[str, Any], module_id: str) -> bool:
    if module_id not in store[_MODULES]:
        return False
    
    # Cascade delete quality metrics
    metrics_to_delete = [
        mid for mid, metric in store[_QUALITY_METRICS].items()
        if metric.get("module_id") == module_id
    ]
    for mid in metrics_to_delete:
        del store[_QUALITY_METRICS][mid]
    
    # Set incident module_id to null
    for incident in store[_INCIDENTS].values():
        if incident.get("module_id") == module_id:
            incident["module_id"] = None
    
    del store[_MODULES][module_id]
    return True


# Quality Metric Functions
def _get_module_name(store: dict[str, Any], module_id: str) -> Optional[str]:
    module = store[_MODULES].get(module_id)
    return module["name"] if module else None


def create_quality_metric(store: dict[str, Any], data: QualityMetricCreate) -> Optional[dict]:
    # Verify module exists
    if data.module_id not in store[_MODULES]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "recorded_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store[_QUALITY_METRICS][record_id] = record
    
    # Add computed fields for response
    response = dict(record)
    response["module_name"] = _get_module_name(store, data.module_id)
    response["meets_target"] = _compute_meets_target(response)
    return response


def _compute_meets_target(metric: dict) -> Optional[bool]:
    if metric.get("target_value") is not None:
        return metric.get("value", 0) >= metric["target_value"]
    return None


def get_quality_metric(store: dict[str, Any], metric_id: str) -> Optional[dict]:
    metric = store[_QUALITY_METRICS].get(metric_id)
    if not metric:
        return None
    
    response = dict(metric)
    response["module_name"] = _get_module_name(store, metric.get("module_id"))
    response["meets_target"] = _compute_meets_target(response)
    return response


def get_quality_metrics(
    store: dict[str, Any],
    module_id: str = None,
    metric_type: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_QUALITY_METRICS].values())
    
    # Filter by module_id
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]
    
    # Filter by metric_type
    if metric_type:
        items = [i for i in items if i.get("metric_type") == metric_type]
    
    # Sort by recorded_at desc
    items.sort(key=lambda i: i.get("recorded_at", datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add computed fields
    response_items = []
    for item in paginated:
        response = dict(item)
        response["module_name"] = _get_module_name(store, item.get("module_id"))
        response["meets_target"] = _compute_meets_target(response)
        response_items.append(response)
    
    return {
        "items": response_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_quality_metric(store: dict[str, Any], metric_id: str, data: QualityMetricUpdate) -> Optional[dict]:
    record = store[_QUALITY_METRICS].get(metric_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    response = dict(record)
    response["module_name"] = _get_module_name(store, record.get("module_id"))
    response["meets_target"] = _compute_meets_target(response)
    return response


def delete_quality_metric(store: dict[str, Any], metric_id: str) -> bool:
    if metric_id not in store[_QUALITY_METRICS]:
        return False
    del store[_QUALITY_METRICS][metric_id]
    return True


# Incident Functions
def _next_incident_number(store: dict[str, Any]) -> str:
    count = len(store[_INCIDENTS])
    return f"INC-{count + 1:03d}"


def create_incident(store: dict[str, Any], data: IncidentCreate) -> Optional[dict]:
    # Verify module exists if provided
    if data.module_id and data.module_id not in store[_MODULES]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "incident_number": _next_incident_number(store),
        **data.model_dump(),
        "status": "open",
        "resolution_notes": None,
        "resolved_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_INCIDENTS][record_id] = record
    
    response = dict(record)
    response["module_name"] = _get_module_name(store, data.module_id) if data.module_id else None
    return response


def get_incident(store: dict[str, Any], incident_id: str) -> Optional[dict]:
    incident = store[_INCIDENTS].get(incident_id)
    if not incident:
        return None
    
    response = dict(incident)
    response["module_name"] = _get_module_name(store, incident.get("module_id")) if incident.get("module_id") else None
    return response


def get_incidents(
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
    items = list(store[_INCIDENTS].values())
    
    # Search by title or description
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("title", "").lower()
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
    reverse = (order == "desc")
    
    # Priority ordering for sorting
    priority_order = {"P0": 0, "P1": 1, "P2": 2, "P3": 3}
    status_order = {"open": 0, "investigating": 1, "resolved": 2, "closed": 3}
    
    def sort_key(item):
        val = item.get(sort_by)
        if sort_by == "priority":
            return priority_order.get(val, 999)
        if sort_by == "status":
            return status_order.get(val, 999)
        if val is None:
            return (1, "")
        if isinstance(val, datetime):
            return (0, val)
        return (0, val)
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add computed fields
    response_items = []
    for item in paginated:
        response = dict(item)
        response["module_name"] = _get_module_name(store, item.get("module_id")) if item.get("module_id") else None
        response_items.append(response)
    
    return {
        "items": response_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_incident(store: dict[str, Any], incident_id: str, data: IncidentUpdate) -> Optional[Union[dict, str]]:
    record = store[_INCIDENTS].get(incident_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Verify module exists if being updated
    if "module_id" in update_data and update_data["module_id"]:
        if update_data["module_id"] not in store[_MODULES]:
            return "module_not_found"
    
    # Check if status is changing to resolved or closed
    new_status = update_data.get("status")
    old_status = record.get("status")
    if new_status in ("resolved", "closed") and old_status not in ("resolved", "closed"):
        record["resolved_at"] = datetime.utcnow()
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    response = dict(record)
    response["module_name"] = _get_module_name(store, record.get("module_id")) if record.get("module_id") else None
    return response


def delete_incident(store: dict[str, Any], incident_id: str) -> bool:
    if incident_id not in store[_INCIDENTS]:
        return False
    del store[_INCIDENTS][incident_id]
    return True


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    modules = list(store[_MODULES].values())
    quality_metrics = list(store[_QUALITY_METRICS].values())
    incidents = list(store[_INCIDENTS].values())
    
    total_modules = len(modules)
    
    # Modules by status
    status_counts = {
        "pending": 0,
        "in_progress": 0,
        "testing": 0,
        "completed": 0,
        "blocked": 0
    }
    for module in modules:
        status = module.get("status", "pending")
        if status in status_counts:
            status_counts[status] += 1
    
    # Modules by wave
    wave_counts = {
        "wave_1": 0,
        "wave_2": 0,
        "wave_3": 0,
        "wave_4": 0
    }
    for module in modules:
        wave = module.get("wave")
        if wave:
            wave_key = f"wave_{wave}"
            if wave_key in wave_counts:
                wave_counts[wave_key] += 1
    
    # Overall progress
    completed_count = status_counts["completed"]
    overall_progress = (completed_count / total_modules * 100) if total_modules > 0 else 0.0
    
    # Average test coverage
    test_coverage_metrics = [m for m in quality_metrics if m.get("metric_type") == "test_coverage"]
    avg_test_coverage = None
    if test_coverage_metrics:
        avg_test_coverage = sum(m.get("value", 0) for m in test_coverage_metrics) / len(test_coverage_metrics)
    
    # Average performance score
    performance_metrics = [m for m in quality_metrics if m.get("metric_type") == "performance"]
    avg_performance = None
    if performance_metrics:
        avg_performance = sum(m.get("value", 0) for m in performance_metrics) / len(performance_metrics)
    
    # Open incidents count
    open_incidents = sum(1 for i in incidents if i.get("status") in ("open", "investigating"))
    
    # P0 incidents count
    p0_incidents = sum(1 for i in incidents if i.get("priority") == "P0" and i.get("status") in ("open", "investigating"))
    
    return {
        "total_modules": total_modules,
        "modules_by_status": status_counts,
        "modules_by_wave": wave_counts,
        "overall_progress_percent": round(overall_progress, 2),
        "avg_test_coverage": round(avg_test_coverage, 2) if avg_test_coverage is not None else None,
        "avg_performance_score": round(avg_performance, 2) if avg_performance is not None else None,
        "open_incidents_count": open_incidents,
        "p0_incidents_count": p0_incidents
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_MODULES]:
        return  # Already seeded
    
    # Create sample modules
    module1_data = ModuleCreate(
        name="User Authentication",
        description="Core authentication module handling login, logout, and session management",
        wave=1,
        priority=1,
        estimated_hours=120,
        assigned_engineer="Sarah Chen",
        angular_components_count=15,
        notes="Critical path - must complete first"
    )
    module1 = create_module(store, module1_data)
    
    module2_data = ModuleCreate(
        name="Dashboard Analytics",
        description="Main dashboard with charts, graphs, and real-time analytics display",
        wave=1,
        priority=2,
        estimated_hours=200,
        assigned_engineer="James Wilson",
        angular_components_count=25,
        notes="Complex charts require careful migration"
    )
    module2 = create_module(store, module2_data)
    
    module3_data = ModuleCreate(
        name="User Settings",
        description="User preferences, profile management, and notification settings",
        wave=2,
        priority=3,
        estimated_hours=80,
        assigned_engineer="Maria Garcia",
        angular_components_count=12,
        notes="Straightforward migration expected"
    )
    module3 = create_module(store, module3_data)
    
    module4_data = ModuleCreate(
        name="Report Generator",
        description="PDF and Excel report generation module with custom templates",
        wave=3,
        priority=5,
        estimated_hours=150,
        assigned_engineer="Alex Thompson",
        angular_components_count=18,
        notes="Dependencies on third-party libraries need evaluation"
    )
    module4 = create_module(store, module4_data)
    
    module5_data = ModuleCreate(
        name="Admin Panel",
        description="Administrative controls, user management, and system configuration",
        wave=4,
        priority=4,
        estimated_hours=180,
        assigned_engineer="Emily Rodriguez",
        angular_components_count=30,
        notes="Low traffic module - scheduled for last wave"
    )
    module5 = create_module(store, module5_data)
    
    # Update some modules to different statuses
    if module1:
        update_module(store, module1["id"], ModuleUpdate(
            status="in_progress",
            actual_hours=45,
            react_components_count=8,
            rollout_percentage=30
        ))
    
    if module2:
        update_module(store, module2["id"], ModuleUpdate(
            status="testing",
            actual_hours=180,
            react_components_count=24,
            rollout_percentage=80
        ))
    
    # Create sample quality metrics
    if module1:
        create_quality_metric(store, QualityMetricCreate(
            module_id=module1["id"],
            metric_type="test_coverage",
            value=78.5,
            target_value=80.0,
            notes="Approaching target coverage"
        ))
        create_quality_metric(store, QualityMetricCreate(
            module_id=module1["id"],
            metric_type="performance",
            value=92.0,
            target_value=90.0,
            notes="Exceeds performance target"
        ))
    
    if module2:
        create_quality_metric(store, QualityMetricCreate(
            module_id=module2["id"],
            metric_type="test_coverage",
            value=85.2,
            target_value=80.0,
            notes="Good test coverage achieved"
        ))
        create_quality_metric(store, QualityMetricCreate(
            module_id=module2["id"],
            metric_type="bundle_size",
            value=245.5,
            target_value=300.0,
            notes="Bundle size well within limits"
        ))
        create_quality_metric(store, QualityMetricCreate(
            module_id=module2["id"],
            metric_type="accessibility",
            value=95.0,
            target_value=90.0,
            notes="Excellent accessibility score"
        ))
    
    # Create sample incidents
    if module1:
        create_incident(store, IncidentCreate(
            title="Authentication token refresh failing intermittently",
            description="Users report being logged out unexpectedly during active sessions. Issue appears to be related to token refresh timing.",
            module_id=module1["id"],
            priority="P1",
            reported_by="John Smith",
            assigned_to="Sarah Chen"
        ))
    
    if module2:
        create_incident(store, IncidentCreate(
            title="Chart rendering performance degradation",
            description="Large datasets causing slow rendering in the React implementation. Need to implement virtualization.",
            module_id=module2["id"],
            priority="P2",
            reported_by="Lisa Park",
            assigned_to="James Wilson"
        ))
    
    create_incident(store, IncidentCreate(
        title="General CSS styling inconsistencies",
        description="Multiple modules showing slight visual differences between Angular and React versions. Need design review.",
        module_id=None,
        priority="P3",
        reported_by="Design Team",
        assigned_to=None
    ))
    
    # Create a P0 incident
    if module1:
        create_incident(store, IncidentCreate(
            title="Critical: Login failure on production",
            description="Complete login failure affecting 15% of users on production environment. Immediate attention required.",
            module_id=module1["id"],
            priority="P0",
            reported_by="Operations Team",
            assigned_to="Sarah Chen"
        ))