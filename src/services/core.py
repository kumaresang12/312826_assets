"""Core business logic and CRUD operations using in-memory store."""
import uuid
from datetime import datetime, timedelta
from typing import Any, Optional
from src.schemas import (
    DeploymentCreate, DeploymentUpdate,
    IncidentCreate, IncidentUpdate,
    MetricCreate
)

_DEPLOYMENTS = "deployments"
_INCIDENTS = "incidents"
_METRICS = "metrics"

# Metric thresholds
TTI_TARGET = 3.0  # seconds
BUNDLE_SIZE_TARGET = 1.8  # MB
ERROR_RATE_TARGET = 0.01  # 1%


def _next_deployment_number(store: dict[str, Any]) -> str:
    """Generate next sequential deployment number."""
    count = len(store[_DEPLOYMENTS])
    return f"DEP-{count + 1:03d}"


def _next_incident_number(store: dict[str, Any]) -> str:
    """Generate next sequential incident number."""
    count = len(store[_INCIDENTS])
    return f"INC-{count + 1:03d}"


def _compute_meets_target(metric_type: str, value: float) -> bool:
    """Compute whether metric meets target threshold."""
    if metric_type == "tti":
        return value < TTI_TARGET
    elif metric_type == "bundle_size":
        return value < BUNDLE_SIZE_TARGET
    elif metric_type == "error_rate":
        return value < ERROR_RATE_TARGET
    elif metric_type == "traffic_percentage":
        return True
    return True


def _get_deployment_version(store: dict[str, Any], deployment_id: str) -> Optional[str]:
    """Get deployment version by ID."""
    deployment = store[_DEPLOYMENTS].get(deployment_id)
    return deployment["version"] if deployment else None


# Deployment Functions
def create_deployment(store: dict[str, Any], data: DeploymentCreate) -> dict:
    """Create a new deployment."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "deployment_number": _next_deployment_number(store),
        "version": data.version,
        "environment": data.environment,
        "status": "pending",
        "description": data.description,
        "scheduled_at": data.scheduled_at,
        "completed_at": None,
        "traffic_percentage": data.traffic_percentage,
        "feature_flags": data.feature_flags,
        "rollback_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_DEPLOYMENTS][record_id] = record
    return record


def get_deployment(store: dict[str, Any], deployment_id: str) -> Optional[dict]:
    """Get deployment by ID."""
    return store[_DEPLOYMENTS].get(deployment_id)


def get_deployments(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    environment: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    """List deployments with filtering, sorting, and pagination."""
    items = list(store[_DEPLOYMENTS].values())
    
    # Search by version or deployment_number
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("version", "")).lower()
            or search_lower in str(i.get("deployment_number", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by environment
    if environment:
        items = [i for i in items if i.get("environment") == environment]
    
    # Sort
    reverse = order == "desc"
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_deployment(store: dict[str, Any], deployment_id: str, data: DeploymentUpdate) -> Optional[dict]:
    """Update deployment."""
    record = store[_DEPLOYMENTS].get(deployment_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate status transitions
    if "status" in update_data:
        current_status = record.get("status")
        new_status = update_data["status"]
        
        # Cannot go from completed back to pending
        if current_status == "completed" and new_status == "pending":
            return {"error": "Cannot change status from completed to pending"}
        
        # Cannot go from rolled_back to any status except itself
        if current_status == "rolled_back" and new_status != "rolled_back":
            return {"error": "Cannot change status of rolled back deployment"}
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_deployment(store: dict[str, Any], deployment_id: str) -> bool:
    """Delete deployment and cascade to related incidents and metrics."""
    if deployment_id not in store[_DEPLOYMENTS]:
        return False
    
    # Cascade delete incidents
    incident_ids_to_delete = [
        iid for iid, inc in store[_INCIDENTS].items()
        if inc.get("deployment_id") == deployment_id
    ]
    for iid in incident_ids_to_delete:
        del store[_INCIDENTS][iid]
    
    # Cascade delete metrics
    metric_ids_to_delete = [
        mid for mid, met in store[_METRICS].items()
        if met.get("deployment_id") == deployment_id
    ]
    for mid in metric_ids_to_delete:
        del store[_METRICS][mid]
    
    del store[_DEPLOYMENTS][deployment_id]
    return True


def rollback_deployment(store: dict[str, Any], deployment_id: str, reason: str) -> Optional[dict]:
    """Rollback a deployment."""
    record = store[_DEPLOYMENTS].get(deployment_id)
    if not record:
        return None
    
    current_status = record.get("status")
    if current_status not in ["in_progress", "completed"]:
        return {"error": f"Cannot rollback deployment with status '{current_status}'. Rollback only allowed for 'in_progress' or 'completed' deployments."}
    
    record["status"] = "rolled_back"
    record["rollback_reason"] = reason
    record["completed_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    
    return record


# Incident Functions
def create_incident(store: dict[str, Any], data: IncidentCreate) -> dict:
    """Create a new incident."""
    # Verify deployment exists
    if data.deployment_id not in store[_DEPLOYMENTS]:
        return {"error": "Deployment not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    deployment_version = _get_deployment_version(store, data.deployment_id)
    
    record = {
        "id": record_id,
        "incident_number": _next_incident_number(store),
        "title": data.title,
        "description": data.description,
        "severity": data.severity,
        "status": "open",
        "deployment_id": data.deployment_id,
        "deployment_version": deployment_version,
        "assignee": data.assignee,
        "resolution_notes": None,
        "resolved_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_INCIDENTS][record_id] = record
    return record


def get_incident(store: dict[str, Any], incident_id: str) -> Optional[dict]:
    """Get incident by ID with deployment version."""
    record = store[_INCIDENTS].get(incident_id)
    if record:
        record["deployment_version"] = _get_deployment_version(store, record.get("deployment_id", ""))
    return record


def get_incidents(
    store: dict[str, Any],
    search: str = None,
    severity: str = None,
    status: str = None,
    deployment_id: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    """List incidents with filtering, sorting, and pagination."""
    items = list(store[_INCIDENTS].values())
    
    # Add deployment_version to each item
    for item in items:
        item["deployment_version"] = _get_deployment_version(store, item.get("deployment_id", ""))
    
    # Search by title or incident_number
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("title", "")).lower()
            or search_lower in str(i.get("incident_number", "")).lower()
        ]
    
    # Filter by severity
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by deployment_id
    if deployment_id:
        items = [i for i in items if i.get("deployment_id") == deployment_id]
    
    # Sort
    reverse = order == "desc"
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_incident(store: dict[str, Any], incident_id: str, data: IncidentUpdate) -> Optional[dict]:
    """Update incident."""
    record = store[_INCIDENTS].get(incident_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Auto-set resolved_at when status changes to resolved or closed
    if "status" in update_data and update_data["status"] in ["resolved", "closed"]:
        if "resolved_at" not in update_data or update_data["resolved_at"] is None:
            update_data["resolved_at"] = datetime.utcnow()
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["deployment_version"] = _get_deployment_version(store, record.get("deployment_id", ""))
    
    return record


def delete_incident(store: dict[str, Any], incident_id: str) -> bool:
    """Delete incident."""
    if incident_id not in store[_INCIDENTS]:
        return False
    del store[_INCIDENTS][incident_id]
    return True


# Metric Functions
def create_metric(store: dict[str, Any], data: MetricCreate) -> dict:
    """Record a new metric."""
    # Verify deployment exists
    if data.deployment_id not in store[_DEPLOYMENTS]:
        return {"error": "Deployment not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    recorded_at = data.recorded_at if data.recorded_at else now
    deployment_version = _get_deployment_version(store, data.deployment_id)
    meets_target = _compute_meets_target(data.metric_type, data.value)
    
    record = {
        "id": record_id,
        "deployment_id": data.deployment_id,
        "deployment_version": deployment_version,
        "metric_type": data.metric_type,
        "value": data.value,
        "unit": data.unit,
        "recorded_at": recorded_at,
        "meets_target": meets_target,
        "created_at": now,
    }
    store[_METRICS][record_id] = record
    return record


def get_metric(store: dict[str, Any], metric_id: str) -> Optional[dict]:
    """Get metric by ID with computed meets_target."""
    record = store[_METRICS].get(metric_id)
    if record:
        record["deployment_version"] = _get_deployment_version(store, record.get("deployment_id", ""))
        record["meets_target"] = _compute_meets_target(record.get("metric_type", ""), record.get("value", 0))
    return record


def get_metrics(
    store: dict[str, Any],
    deployment_id: str = None,
    metric_type: str = None,
    from_date: str = None,
    to_date: str = None,
    sort_by: str = "recorded_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    """List metrics with filtering, sorting, and pagination."""
    items = list(store[_METRICS].values())
    
    # Add deployment_version and compute meets_target for each item
    for item in items:
        item["deployment_version"] = _get_deployment_version(store, item.get("deployment_id", ""))
        item["meets_target"] = _compute_meets_target(item.get("metric_type", ""), item.get("value", 0))
    
    # Filter by deployment_id
    if deployment_id:
        items = [i for i in items if i.get("deployment_id") == deployment_id]
    
    # Filter by metric_type
    if metric_type:
        items = [i for i in items if i.get("metric_type") == metric_type]
    
    # Filter by date range
    if from_date:
        try:
            from_dt = datetime.fromisoformat(from_date.replace("Z", "+00:00"))
            items = [i for i in items if i.get("recorded_at") and i["recorded_at"] >= from_dt]
        except (ValueError, TypeError):
            pass
    
    if to_date:
        try:
            to_dt = datetime.fromisoformat(to_date.replace("Z", "+00:00"))
            items = [i for i in items if i.get("recorded_at") and i["recorded_at"] <= to_dt]
        except (ValueError, TypeError):
            pass
    
    # Sort
    reverse = order == "desc"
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def delete_metric(store: dict[str, Any], metric_id: str) -> bool:
    """Delete metric."""
    if metric_id not in store[_METRICS]:
        return False
    del store[_METRICS][metric_id]
    return True


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    """Get dashboard summary statistics."""
    deployments = list(store[_DEPLOYMENTS].values())
    incidents = list(store[_INCIDENTS].values())
    metrics = list(store[_METRICS].values())
    
    # Deployment counts
    total_deployments = len(deployments)
    active_deployments = len([d for d in deployments if d.get("status") == "in_progress"])
    completed_deployments = len([d for d in deployments if d.get("status") == "completed"])
    failed_deployments = len([d for d in deployments if d.get("status") == "failed"])
    
    # Incident counts
    open_statuses = ["open", "investigating", "mitigated"]
    open_incidents = len([i for i in incidents if i.get("status") in open_statuses])
    p0_incidents = len([i for i in incidents if i.get("severity") == "P0" and i.get("status") in open_statuses])
    p1_incidents = len([i for i in incidents if i.get("severity") == "P1" and i.get("status") in open_statuses])
    
    # Get current traffic percentage from most recent production deployment
    production_deployments = [d for d in deployments if d.get("environment") == "production"]
    production_deployments.sort(key=lambda d: d.get("created_at") or "", reverse=True)
    current_traffic_percentage = production_deployments[0].get("traffic_percentage", 0) if production_deployments else 0
    
    # Get latest metrics for production deployment
    latest_tti = None
    latest_bundle_size = None
    latest_error_rate = None
    
    if production_deployments:
        prod_deployment_id = production_deployments[0].get("id")
        prod_metrics = [m for m in metrics if m.get("deployment_id") == prod_deployment_id]
        
        # Get latest TTI
        tti_metrics = [m for m in prod_metrics if m.get("metric_type") == "tti"]
        tti_metrics.sort(key=lambda m: m.get("recorded_at") or "", reverse=True)
        if tti_metrics:
            latest_tti = tti_metrics[0].get("value")
        
        # Get latest bundle_size
        bundle_metrics = [m for m in prod_metrics if m.get("metric_type") == "bundle_size"]
        bundle_metrics.sort(key=lambda m: m.get("recorded_at") or "", reverse=True)
        if bundle_metrics:
            latest_bundle_size = bundle_metrics[0].get("value")
        
        # Get latest error_rate
        error_metrics = [m for m in prod_metrics if m.get("metric_type") == "error_rate"]
        error_metrics.sort(key=lambda m: m.get("recorded_at") or "", reverse=True)
        if error_metrics:
            latest_error_rate = error_metrics[0].get("value")
    
    return {
        "total_deployments": total_deployments,
        "active_deployments": active_deployments,
        "completed_deployments": completed_deployments,
        "failed_deployments": failed_deployments,
        "open_incidents": open_incidents,
        "p0_incidents": p0_incidents,
        "p1_incidents": p1_incidents,
        "current_traffic_percentage": current_traffic_percentage,
        "latest_tti": latest_tti,
        "latest_bundle_size": latest_bundle_size,
        "latest_error_rate": latest_error_rate,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[_DEPLOYMENTS]:
        return  # Already seeded
    
    now = datetime.utcnow()
    
    # Create sample deployments
    dep1_id = str(uuid.uuid4())
    store[_DEPLOYMENTS][dep1_id] = {
        "id": dep1_id,
        "deployment_number": "DEP-001",
        "version": "v2.0.0-react-alpha",
        "environment": "production",
        "status": "in_progress",
        "description": "Initial React migration rollout - header and navigation components",
        "scheduled_at": now - timedelta(days=2),
        "completed_at": None,
        "traffic_percentage": 25,
        "feature_flags": "react-header,react-nav",
        "rollback_reason": None,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(hours=6),
    }
    
    dep2_id = str(uuid.uuid4())
    store[_DEPLOYMENTS][dep2_id] = {
        "id": dep2_id,
        "deployment_number": "DEP-002",
        "version": "v2.0.1-react-beta",
        "environment": "staging",
        "status": "completed",
        "description": "React migration - dashboard components",
        "scheduled_at": now - timedelta(days=5),
        "completed_at": now - timedelta(days=4),
        "traffic_percentage": 100,
        "feature_flags": "react-dashboard,react-charts",
        "rollback_reason": None,
        "created_at": now - timedelta(days=6),
        "updated_at": now - timedelta(days=4),
    }
    
    dep3_id = str(uuid.uuid4())
    store[_DEPLOYMENTS][dep3_id] = {
        "id": dep3_id,
        "deployment_number": "DEP-003",
        "version": "v1.9.5-angular-fix",
        "environment": "production",
        "status": "rolled_back",
        "description": "Emergency Angular hotfix - memory leak",
        "scheduled_at": now - timedelta(days=10),
        "completed_at": now - timedelta(days=9),
        "traffic_percentage": 50,
        "feature_flags": None,
        "rollback_reason": "Memory leak not fully resolved, causing increased error rates",
        "created_at": now - timedelta(days=11),
        "updated_at": now - timedelta(days=9),
    }
    
    dep4_id = str(uuid.uuid4())
    store[_DEPLOYMENTS][dep4_id] = {
        "id": dep4_id,
        "deployment_number": "DEP-004",
        "version": "v2.1.0-react-forms",
        "environment": "development",
        "status": "pending",
        "description": "React migration - form components and validation",
        "scheduled_at": now + timedelta(days=3),
        "completed_at": None,
        "traffic_percentage": 10,
        "feature_flags": "react-forms,react-validation",
        "rollback_reason": None,
        "created_at": now - timedelta(hours=12),
        "updated_at": now - timedelta(hours=12),
    }
    
    # Create sample incidents
    inc1_id = str(uuid.uuid4())
    store[_INCIDENTS][inc1_id] = {
        "id": inc1_id,
        "incident_number": "INC-001",
        "title": "React header causing layout shift on mobile",
        "description": "Users on mobile devices experiencing significant layout shift when React header loads, impacting Core Web Vitals",
        "severity": "P2",
        "status": "investigating",
        "deployment_id": dep1_id,
        "deployment_version": "v2.0.0-react-alpha",
        "assignee": "Sarah Chen",
        "resolution_notes": None,
        "resolved_at": None,
        "created_at": now - timedelta(hours=18),
        "updated_at": now - timedelta(hours=2),
    }
    
    inc2_id = str(uuid.uuid4())
    store[_INCIDENTS][inc2_id] = {
        "id": inc2_id,
        "incident_number": "INC-002",
        "title": "Authentication state lost during React/Angular boundary crossing",
        "description": "Critical: Users losing authentication when navigating from React components back to Angular routes",
        "severity": "P0",
        "status": "mitigated",
        "deployment_id": dep1_id,
        "deployment_version": "v2.0.0-react-alpha",
        "assignee": "Marcus Johnson",
        "resolution_notes": "Implemented shared state management via localStorage as temporary fix",
        "resolved_at": None,
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(hours=4),
    }
    
    inc3_id = str(uuid.uuid4())
    store[_INCIDENTS][inc3_id] = {
        "id": inc3_id,
        "incident_number": "INC-003",
        "title": "Memory leak in Angular dashboard after React sidebar integration",
        "description": "Memory usage steadily increasing when React sidebar is rendered alongside Angular dashboard",
        "severity": "P1",
        "status": "resolved",
        "deployment_id": dep3_id,
        "deployment_version": "v1.9.5-angular-fix",
        "assignee": "Emily Rodriguez",
        "resolution_notes": "Fixed cleanup in useEffect, properly unmounting React components on Angular route change",
        "resolved_at": now - timedelta(days=8),
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=8),
    }
    
    # Create sample metrics
    met1_id = str(uuid.uuid4())
    store[_METRICS][met1_id] = {
        "id": met1_id,
        "deployment_id": dep1_id,
        "deployment_version": "v2.0.0-react-alpha",
        "metric_type": "tti",
        "value": 2.8,
        "unit": "seconds",
        "recorded_at": now - timedelta(hours=1),
        "meets_target": True,
        "created_at": now - timedelta(hours=1),
    }
    
    met2_id = str(uuid.uuid4())
    store[_METRICS][met2_id] = {
        "id": met2_id,
        "deployment_id": dep1_id,
        "deployment_version": "v2.0.0-react-alpha",
        "metric_type": "bundle_size",
        "value": 1.65,
        "unit": "MB",
        "recorded_at": now - timedelta(hours=1),
        "meets_target": True,
        "created_at": now - timedelta(hours=1),
    }
    
    met3_id = str(uuid.uuid4())
    store[_METRICS][met3_id] = {
        "id": met3_id,
        "deployment_id": dep1_id,
        "deployment_version": "v2.0.0-react-alpha",
        "metric_type": "error_rate",
        "value": 0.008,
        "unit": "percentage",
        "recorded_at": now - timedelta(hours=1),
        "meets_target": True,
        "created_at": now - timedelta(hours=1),
    }
    
    met4_id = str(uuid.uuid4())
    store[_METRICS][met4_id] = {
        "id": met4_id,
        "deployment_id": dep1_id,
        "deployment_version": "v2.0.0-react-alpha",
        "metric_type": "traffic_percentage",
        "value": 25.0,
        "unit": "percentage",
        "recorded_at": now - timedelta(hours=1),
        "meets_target": True,
        "created_at": now - timedelta(hours=1),
    }
    
    met5_id = str(uuid.uuid4())
    store[_METRICS][met5_id] = {
        "id": met5_id,
        "deployment_id": dep2_id,
        "deployment_version": "v2.0.1-react-beta",
        "metric_type": "tti",
        "value": 3.2,
        "unit": "seconds",
        "recorded_at": now - timedelta(days=4),
        "meets_target": False,
        "created_at": now - timedelta(days=4),
    }