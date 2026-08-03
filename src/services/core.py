"""Core business logic and in-memory CRUD operations."""
import uuid
from datetime import datetime
from typing import Any, Optional, Union

from src.schemas import (
    ModuleCreate, ModuleUpdate,
    DeploymentCreate, DeploymentUpdate,
    QualityMetricCreate,
)
from src.database import get_store

_MODULES = "modules"
_DEPLOYMENTS = "deployments"
_QUALITY_METRICS = "quality_metrics"

# Valid status transitions for modules
_MODULE_STATUS_ORDER = ["pending", "in_progress", "testing", "deployed", "stable"]

# Terminal deployment statuses
_TERMINAL_DEPLOYMENT_STATUSES = ["completed", "rolled_back", "failed"]


def _is_valid_module_status_transition(current: str, new: str) -> bool:
    """Check if module status transition is valid."""
    if current == new:
        return True
    current_idx = _MODULE_STATUS_ORDER.index(current)
    new_idx = _MODULE_STATUS_ORDER.index(new)
    # Can move forward, or from stable back to deployed
    if new_idx > current_idx:
        return True
    if current == "stable" and new == "deployed":
        return True
    return False


# Module functions
def create_module(store: dict[str, Any], data: ModuleCreate) -> Optional[dict]:
    """Create a new module. Returns None if name already exists."""
    # Check for duplicate name
    for module in store[_MODULES].values():
        if module["name"].lower() == data.name.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "wave": data.wave,
        "description": data.description,
        "status": "pending",
        "target_bundle_size_kb": data.target_bundle_size_kb,
        "target_lcp_seconds": data.target_lcp_seconds,
        "target_test_coverage": data.target_test_coverage,
        "created_at": now,
        "updated_at": now,
    }
    store[_MODULES][record_id] = record
    return record


def get_module(store: dict[str, Any], module_id: str) -> Optional[dict]:
    """Get a module by ID."""
    return store[_MODULES].get(module_id)


def get_modules(
    store: dict[str, Any],
    search: Optional[str] = None,
    wave: Optional[int] = None,
    status: Optional[str] = None,
    sort_by: str = "wave",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get modules with filtering, sorting, and pagination."""
    items = list(store[_MODULES].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Filter by wave
    if wave is not None:
        items = [i for i in items if i.get("wave") == wave]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "name":
        items.sort(key=lambda i: i.get("name", "").lower(), reverse=reverse)
    elif sort_by == "wave":
        items.sort(key=lambda i: i.get("wave", 0), reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda i: _MODULE_STATUS_ORDER.index(i.get("status", "pending")), reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    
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


def update_module(
    store: dict[str, Any],
    module_id: str,
    data: ModuleUpdate,
) -> Optional[Union[dict, str]]:
    """Update a module. Returns None if not found, 'duplicate_name' if name conflict, 'invalid_status_transition' if invalid status change."""
    record = store[_MODULES].get(module_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for duplicate name if name is being updated
    if "name" in update_data:
        for mod in store[_MODULES].values():
            if mod["id"] != module_id and mod["name"].lower() == update_data["name"].lower():
                return "duplicate_name"
    
    # Validate status transition
    if "status" in update_data:
        if not _is_valid_module_status_transition(record["status"], update_data["status"]):
            return "invalid_status_transition"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return record


def delete_module(store: dict[str, Any], module_id: str) -> bool:
    """Delete a module and cascade to related deployments and quality metrics."""
    if module_id not in store[_MODULES]:
        return False
    
    # Cascade delete deployments
    deployments_to_delete = [
        d_id for d_id, d in store[_DEPLOYMENTS].items()
        if d.get("module_id") == module_id
    ]
    for d_id in deployments_to_delete:
        # Set quality_metrics deployment_id to None before deleting deployment
        for qm in store[_QUALITY_METRICS].values():
            if qm.get("deployment_id") == d_id:
                qm["deployment_id"] = None
        del store[_DEPLOYMENTS][d_id]
    
    # Cascade delete quality metrics
    metrics_to_delete = [
        m_id for m_id, m in store[_QUALITY_METRICS].items()
        if m.get("module_id") == module_id
    ]
    for m_id in metrics_to_delete:
        del store[_QUALITY_METRICS][m_id]
    
    del store[_MODULES][module_id]
    return True


# Deployment functions
def create_deployment(store: dict[str, Any], data: DeploymentCreate) -> Optional[dict]:
    """Create a new deployment. Returns None if module not found."""
    module = store[_MODULES].get(data.module_id)
    if not module:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "module_id": data.module_id,
        "module_name": module["name"],
        "environment": data.environment,
        "version": data.version,
        "status": "pending",
        "rollout_percentage": data.rollout_percentage,
        "error_rate": None,
        "notes": data.notes,
        "deployed_at": now,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_DEPLOYMENTS][record_id] = record
    return record


def get_deployment(store: dict[str, Any], deployment_id: str) -> Optional[dict]:
    """Get a deployment by ID."""
    deployment = store[_DEPLOYMENTS].get(deployment_id)
    if not deployment:
        return None
    
    # Ensure module_name is up to date
    module = store[_MODULES].get(deployment["module_id"])
    if module:
        deployment["module_name"] = module["name"]
    
    return deployment


def get_deployments(
    store: dict[str, Any],
    module_id: Optional[str] = None,
    status: Optional[str] = None,
    environment: Optional[str] = None,
    sort_by: str = "deployed_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get deployments with filtering, sorting, and pagination."""
    items = list(store[_DEPLOYMENTS].values())
    
    # Update module names
    for item in items:
        module = store[_MODULES].get(item["module_id"])
        if module:
            item["module_name"] = module["name"]
    
    # Filter by module_id
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by environment
    if environment:
        items = [i for i in items if i.get("environment") == environment]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "deployed_at":
        items.sort(key=lambda i: i.get("deployed_at") or datetime.min, reverse=reverse)
    elif sort_by == "rollout_percentage":
        items.sort(key=lambda i: i.get("rollout_percentage", 0), reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda i: i.get("status", ""), reverse=reverse)
    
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


def update_deployment(
    store: dict[str, Any],
    deployment_id: str,
    data: DeploymentUpdate,
) -> Optional[dict]:
    """Update a deployment."""
    record = store[_DEPLOYMENTS].get(deployment_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Set completed_at when transitioning to terminal status
    if "status" in update_data:
        new_status = update_data["status"]
        if new_status in _TERMINAL_DEPLOYMENT_STATUSES and record["status"] not in _TERMINAL_DEPLOYMENT_STATUSES:
            if "completed_at" not in update_data or update_data["completed_at"] is None:
                update_data["completed_at"] = datetime.utcnow()
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Update module_name
    module = store[_MODULES].get(record["module_id"])
    if module:
        record["module_name"] = module["name"]
    
    return record


def delete_deployment(store: dict[str, Any], deployment_id: str) -> bool:
    """Delete a deployment and set related quality_metrics deployment_id to None."""
    if deployment_id not in store[_DEPLOYMENTS]:
        return False
    
    # Set quality_metrics deployment_id to None
    for qm in store[_QUALITY_METRICS].values():
        if qm.get("deployment_id") == deployment_id:
            qm["deployment_id"] = None
    
    del store[_DEPLOYMENTS][deployment_id]
    return True


def rollback_deployment(
    store: dict[str, Any],
    deployment_id: str,
    reason: str,
) -> Optional[Union[dict, str]]:
    """Rollback a deployment. Returns None if not found, 'invalid_state' if cannot rollback."""
    record = store[_DEPLOYMENTS].get(deployment_id)
    if not record:
        return None
    
    # Can only rollback from rolling_out or validating
    if record["status"] not in ["rolling_out", "validating"]:
        return "invalid_state"
    
    now = datetime.utcnow()
    record["status"] = "rolled_back"
    record["completed_at"] = now
    record["updated_at"] = now
    
    # Append reason to notes
    if record["notes"]:
        record["notes"] = f"{record['notes']}\n\nRollback reason: {reason}"
    else:
        record["notes"] = f"Rollback reason: {reason}"
    
    # Update module_name
    module = store[_MODULES].get(record["module_id"])
    if module:
        record["module_name"] = module["name"]
    
    return record


# Quality Metric functions
def create_quality_metric(
    store: dict[str, Any],
    data: QualityMetricCreate,
) -> Union[dict, str]:
    """Create a quality metric. Returns 'module_not_found' or 'deployment_not_found' on error."""
    module = store[_MODULES].get(data.module_id)
    if not module:
        return "module_not_found"
    
    if data.deployment_id:
        deployment = store[_DEPLOYMENTS].get(data.deployment_id)
        if not deployment:
            return "deployment_not_found"
    
    # Compute passes_threshold
    passes_threshold = (
        data.test_coverage >= module["target_test_coverage"] and
        data.bundle_size_kb <= module["target_bundle_size_kb"] and
        data.lcp_seconds <= module["target_lcp_seconds"]
    )
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "module_id": data.module_id,
        "module_name": module["name"],
        "deployment_id": data.deployment_id,
        "test_coverage": data.test_coverage,
        "bundle_size_kb": data.bundle_size_kb,
        "lcp_seconds": data.lcp_seconds,
        "fid_ms": data.fid_ms,
        "cls_score": data.cls_score,
        "lighthouse_score": data.lighthouse_score,
        "passes_threshold": passes_threshold,
        "recorded_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store[_QUALITY_METRICS][record_id] = record
    return record


def get_quality_metric(store: dict[str, Any], metric_id: str) -> Optional[dict]:
    """Get a quality metric by ID."""
    metric = store[_QUALITY_METRICS].get(metric_id)
    if not metric:
        return None
    
    # Ensure module_name is up to date
    module = store[_MODULES].get(metric["module_id"])
    if module:
        metric["module_name"] = module["name"]
    
    return metric


def get_quality_metrics(
    store: dict[str, Any],
    module_id: Optional[str] = None,
    deployment_id: Optional[str] = None,
    passes_threshold: Optional[bool] = None,
    sort_by: str = "recorded_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get quality metrics with filtering, sorting, and pagination."""
    items = list(store[_QUALITY_METRICS].values())
    
    # Update module names
    for item in items:
        module = store[_MODULES].get(item["module_id"])
        if module:
            item["module_name"] = module["name"]
    
    # Filter by module_id
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]
    
    # Filter by deployment_id
    if deployment_id:
        items = [i for i in items if i.get("deployment_id") == deployment_id]
    
    # Filter by passes_threshold
    if passes_threshold is not None:
        items = [i for i in items if i.get("passes_threshold") == passes_threshold]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "recorded_at":
        items.sort(key=lambda i: i.get("recorded_at") or datetime.min, reverse=reverse)
    elif sort_by == "test_coverage":
        items.sort(key=lambda i: i.get("test_coverage", 0), reverse=reverse)
    elif sort_by == "bundle_size_kb":
        items.sort(key=lambda i: i.get("bundle_size_kb", 0), reverse=reverse)
    elif sort_by == "lcp_seconds":
        items.sort(key=lambda i: i.get("lcp_seconds", 0), reverse=reverse)
    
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


# Dashboard functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    """Get dashboard summary statistics."""
    modules = list(store[_MODULES].values())
    deployments = list(store[_DEPLOYMENTS].values())
    quality_metrics = list(store[_QUALITY_METRICS].values())
    
    # Total modules
    total_modules = len(modules)
    
    # Modules by status
    modules_by_status = {
        "pending": 0,
        "in_progress": 0,
        "testing": 0,
        "deployed": 0,
        "stable": 0,
    }
    for module in modules:
        status = module.get("status", "pending")
        if status in modules_by_status:
            modules_by_status[status] += 1
    
    # Deployment stats
    active_deployments = sum(
        1 for d in deployments
        if d.get("status") in ["pending", "rolling_out", "validating"]
    )
    completed_deployments = sum(
        1 for d in deployments
        if d.get("status") == "completed"
    )
    failed_deployments = sum(
        1 for d in deployments
        if d.get("status") in ["failed", "rolled_back"]
    )
    
    # Quality metric averages
    if quality_metrics:
        avg_test_coverage = sum(m.get("test_coverage", 0) for m in quality_metrics) / len(quality_metrics)
        avg_bundle_size = sum(m.get("bundle_size_kb", 0) for m in quality_metrics) / len(quality_metrics)
        avg_lcp = sum(m.get("lcp_seconds", 0) for m in quality_metrics) / len(quality_metrics)
        passing = sum(1 for m in quality_metrics if m.get("passes_threshold", False))
        quality_pass_rate = (passing / len(quality_metrics)) * 100
    else:
        avg_test_coverage = 0.0
        avg_bundle_size = 0.0
        avg_lcp = 0.0
        quality_pass_rate = 0.0
    
    return {
        "total_modules": total_modules,
        "modules_by_status": modules_by_status,
        "active_deployments": active_deployments,
        "completed_deployments": completed_deployments,
        "failed_deployments": failed_deployments,
        "average_test_coverage": round(avg_test_coverage, 2),
        "average_bundle_size_kb": round(avg_bundle_size, 2),
        "average_lcp_seconds": round(avg_lcp, 2),
        "quality_pass_rate": round(quality_pass_rate, 2),
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_MODULES]:
        return  # Already seeded
    
    # Create sample modules
    from src.schemas import ModuleCreate, DeploymentCreate, QualityMetricCreate
    
    module1 = create_module(store, ModuleCreate(
        name="User Dashboard",
        wave=1,
        description="Main user dashboard with analytics widgets",
        target_bundle_size_kb=180,
        target_lcp_seconds=1.8,
        target_test_coverage=90,
    ))
    
    module2 = create_module(store, ModuleCreate(
        name="Authentication Module",
        wave=0,
        description="Login, registration, and password reset flows",
        target_bundle_size_kb=120,
        target_lcp_seconds=1.5,
        target_test_coverage=95,
    ))
    
    module3 = create_module(store, ModuleCreate(
        name="Settings Panel",
        wave=2,
        description="User and application settings management",
        target_bundle_size_kb=150,
        target_lcp_seconds=2.0,
        target_test_coverage=85,
    ))
    
    module4 = create_module(store, ModuleCreate(
        name="Notification Center",
        wave=3,
        description="Real-time notifications and alerts",
        target_bundle_size_kb=100,
        target_lcp_seconds=1.2,
        target_test_coverage=88,
    ))
    
    module5 = create_module(store, ModuleCreate(
        name="Report Generator",
        wave=4,
        description="PDF and Excel report generation",
        target_bundle_size_kb=250,
        target_lcp_seconds=2.5,
        target_test_coverage=80,
    ))
    
    # Update some module statuses
    from src.schemas import ModuleUpdate
    update_module(store, module2["id"], ModuleUpdate(status="in_progress"))
    update_module(store, module2["id"], ModuleUpdate(status="testing"))
    update_module(store, module2["id"], ModuleUpdate(status="deployed"))
    update_module(store, module2["id"], ModuleUpdate(status="stable"))
    
    update_module(store, module1["id"], ModuleUpdate(status="in_progress"))
    update_module(store, module1["id"], ModuleUpdate(status="testing"))
    
    # Create sample deployments
    deployment1 = create_deployment(store, DeploymentCreate(
        module_id=module2["id"],
        environment="production",
        version="1.0.0",
        rollout_percentage=100,
        notes="Initial production deployment",
    ))
    update_deployment(store, deployment1["id"], DeploymentUpdate(status="completed"))
    
    deployment2 = create_deployment(store, DeploymentCreate(
        module_id=module1["id"],
        environment="staging",
        version="0.9.0",
        rollout_percentage=50,
        notes="Staging deployment for testing",
    ))
    update_deployment(store, deployment2["id"], DeploymentUpdate(status="validating"))
    
    deployment3 = create_deployment(store, DeploymentCreate(
        module_id=module3["id"],
        environment="staging",
        version="0.5.0",
        rollout_percentage=10,
        notes="Early staging deployment",
    ))
    update_deployment(store, deployment3["id"], DeploymentUpdate(status="rolling_out"))
    
    # Create sample quality metrics
    create_quality_metric(store, QualityMetricCreate(
        module_id=module2["id"],
        deployment_id=deployment1["id"],
        test_coverage=96,
        bundle_size_kb=115,
        lcp_seconds=1.3,
        fid_ms=50,
        cls_score=0.05,
        lighthouse_score=95,
    ))
    
    create_quality_metric(store, QualityMetricCreate(
        module_id=module1["id"],
        deployment_id=deployment2["id"],
        test_coverage=88,
        bundle_size_kb=175,
        lcp_seconds=1.9,
        fid_ms=75,
        cls_score=0.08,
        lighthouse_score=88,
    ))
    
    create_quality_metric(store, QualityMetricCreate(
        module_id=module3["id"],
        test_coverage=72,
        bundle_size_kb=160,
        lcp_seconds=2.3,
        fid_ms=90,
        cls_score=0.12,
        lighthouse_score=78,
    ))
    
    create_quality_metric(store, QualityMetricCreate(
        module_id=module4["id"],
        test_coverage=85,
        bundle_size_kb=95,
        lcp_seconds=1.1,
        fid_ms=40,
        cls_score=0.03,
        lighthouse_score=92,
    ))