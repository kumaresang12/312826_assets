import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    WaveCreate, WaveUpdate,
    ApplicationCreate, ApplicationUpdate,
    DeploymentCreate, DeploymentUpdate,
    ValidationCreate, ValidationUpdate
)


# Wave functions
def create_wave(store: dict[str, Any], data: WaveCreate) -> dict:
    # Validate unique wave_number
    for wave in store["waves"].values():
        if wave["wave_number"] == data.wave_number:
            return {"error": "duplicate_wave_number"}
    
    # Validate dates
    if data.end_date < data.start_date:
        return {"error": "invalid_dates"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["waves"][record_id] = record
    
    # Add computed field
    record["application_count"] = _get_wave_application_count(store, record_id)
    return record


def get_wave(store: dict[str, Any], wave_id: str) -> Optional[dict]:
    record = store["waves"].get(wave_id)
    if record:
        record = dict(record)
        record["application_count"] = _get_wave_application_count(store, wave_id)
    return record


def get_waves(
    store: dict[str, Any],
    status: str = None,
    sort_by: str = "wave_number",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["waves"].values())
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Add application_count to each item
    for item in items:
        item["application_count"] = _get_wave_application_count(store, item["id"])
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: (i.get(sort_by) is None, i.get(sort_by) or ""), reverse=reverse)
    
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


def update_wave(store: dict[str, Any], wave_id: str, data: WaveUpdate) -> Optional[dict]:
    record = store["waves"].get(wave_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate dates if either is updated
    new_start = update_data.get("start_date", record["start_date"])
    new_end = update_data.get("end_date", record["end_date"])
    if new_end < new_start:
        return {"error": "invalid_dates"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Add computed field
    record["application_count"] = _get_wave_application_count(store, wave_id)
    return record


def delete_wave(store: dict[str, Any], wave_id: str) -> Optional[bool]:
    if wave_id not in store["waves"]:
        return None
    
    # Check if any applications are assigned to this wave
    for app in store["applications"].values():
        if app.get("wave_id") == wave_id:
            return {"error": "has_applications"}
    
    del store["waves"][wave_id]
    return True


def _get_wave_application_count(store: dict[str, Any], wave_id: str) -> int:
    return sum(1 for app in store["applications"].values() if app.get("wave_id") == wave_id)


# Application functions
def create_application(store: dict[str, Any], data: ApplicationCreate) -> dict:
    # Validate unique app_code
    for app in store["applications"].values():
        if app["app_code"] == data.app_code:
            return {"error": "duplicate_app_code"}
    
    # Validate wave_id if provided
    if data.wave_id and data.wave_id not in store["waves"]:
        return {"error": "wave_not_found"}
    
    # Validate dependencies
    if data.dependencies:
        for dep_id in data.dependencies:
            if dep_id not in store["applications"]:
                return {"error": "invalid_dependencies"}
    
    record_id = str(uuid.uuid4())
    
    # Check for self-dependency after ID is generated
    if record_id in data.dependencies:
        return {"error": "self_dependency"}
    
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["applications"][record_id] = record
    
    # Add computed field
    record["wave_name"] = _get_wave_name(store, record.get("wave_id"))
    return record


def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store["applications"].get(application_id)
    if record:
        record = dict(record)
        record["wave_name"] = _get_wave_name(store, record.get("wave_id"))
    return record


def get_applications(
    store: dict[str, Any],
    search: str = None,
    wave_id: str = None,
    status: str = None,
    complexity: str = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["applications"].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or search_lower in str(i.get("app_code", "")).lower()]
    
    # Filter by wave_id
    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by complexity
    if complexity:
        items = [i for i in items if i.get("complexity") == complexity]
    
    # Add wave_name to each item
    for item in items:
        item["wave_name"] = _get_wave_name(store, item.get("wave_id"))
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: (i.get(sort_by) is None, i.get(sort_by) if not isinstance(i.get(sort_by), str) else i.get(sort_by, "").lower()), reverse=reverse)
    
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


def update_application(store: dict[str, Any], application_id: str, data: ApplicationUpdate) -> Optional[dict]:
    record = store["applications"].get(application_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate wave_id if provided
    if "wave_id" in update_data and update_data["wave_id"] and update_data["wave_id"] not in store["waves"]:
        return {"error": "wave_not_found"}
    
    # Validate dependencies if provided
    if "dependencies" in update_data and update_data["dependencies"]:
        for dep_id in update_data["dependencies"]:
            if dep_id not in store["applications"]:
                return {"error": "invalid_dependencies"}
            if dep_id == application_id:
                return {"error": "self_dependency"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Add computed field
    record["wave_name"] = _get_wave_name(store, record.get("wave_id"))
    return record


def delete_application(store: dict[str, Any], application_id: str) -> bool:
    if application_id not in store["applications"]:
        return False
    
    # Cascade delete deployments
    deployment_ids_to_delete = [d["id"] for d in store["deployments"].values() if d.get("application_id") == application_id]
    for dep_id in deployment_ids_to_delete:
        del store["deployments"][dep_id]
    
    # Cascade delete validations
    validation_ids_to_delete = [v["id"] for v in store["validations"].values() if v.get("application_id") == application_id]
    for val_id in validation_ids_to_delete:
        del store["validations"][val_id]
    
    # Remove from other applications' dependencies
    for app in store["applications"].values():
        if application_id in app.get("dependencies", []):
            app["dependencies"].remove(application_id)
    
    del store["applications"][application_id]
    return True


def _get_wave_name(store: dict[str, Any], wave_id: Optional[str]) -> Optional[str]:
    if not wave_id:
        return None
    wave = store["waves"].get(wave_id)
    return wave["name"] if wave else None


# Deployment functions
def create_deployment(store: dict[str, Any], data: DeploymentCreate) -> dict:
    # Validate application_id
    if data.application_id not in store["applications"]:
        return {"error": "application_not_found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "queued",
        "started_at": now,
        "completed_at": None,
        "rollback_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    store["deployments"][record_id] = record
    
    # Add computed field
    record["application_name"] = _get_application_name(store, record["application_id"])
    return record


def get_deployment(store: dict[str, Any], deployment_id: str) -> Optional[dict]:
    record = store["deployments"].get(deployment_id)
    if record:
        record = dict(record)
        record["application_name"] = _get_application_name(store, record["application_id"])
    return record


def get_deployments(
    store: dict[str, Any],
    application_id: str = None,
    status: str = None,
    deployment_type: str = None,
    sort_by: str = "started_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["deployments"].values())
    
    # Filter by application_id
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by deployment_type
    if deployment_type:
        items = [i for i in items if i.get("deployment_type") == deployment_type]
    
    # Add application_name to each item
    for item in items:
        item["application_name"] = _get_application_name(store, item["application_id"])
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: (i.get(sort_by) is None, i.get(sort_by) or ""), reverse=reverse)
    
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


def update_deployment(store: dict[str, Any], deployment_id: str, data: DeploymentUpdate) -> Optional[dict]:
    record = store["deployments"].get(deployment_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Auto-set completed_at if status changed to terminal state
    if "status" in update_data and update_data["status"] in ["succeeded", "failed", "rolled_back"]:
        if "completed_at" not in update_data or update_data["completed_at"] is None:
            update_data["completed_at"] = datetime.utcnow()
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Add computed field
    record["application_name"] = _get_application_name(store, record["application_id"])
    return record


def delete_deployment(store: dict[str, Any], deployment_id: str) -> bool:
    if deployment_id not in store["deployments"]:
        return False
    
    # Update validations referencing this deployment to null deployment_id
    for validation in store["validations"].values():
        if validation.get("deployment_id") == deployment_id:
            validation["deployment_id"] = None
    
    del store["deployments"][deployment_id]
    return True


def rollback_deployment(store: dict[str, Any], deployment_id: str, reason: str) -> Optional[dict]:
    record = store["deployments"].get(deployment_id)
    if not record:
        return None
    
    # Check if deployment can be rolled back
    if record["status"] not in ["running", "succeeded"]:
        return {"error": "invalid_status"}
    
    record["status"] = "rolled_back"
    record["rollback_reason"] = reason
    record["completed_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    
    # Add computed field
    record["application_name"] = _get_application_name(store, record["application_id"])
    return record


def _get_application_name(store: dict[str, Any], application_id: str) -> str:
    app = store["applications"].get(application_id)
    return app["name"] if app else "Unknown"


# Validation functions
def create_validation(store: dict[str, Any], data: ValidationCreate) -> dict:
    # Validate application_id
    if data.application_id not in store["applications"]:
        return {"error": "application_not_found"}
    
    # Validate deployment_id if provided
    if data.deployment_id:
        deployment = store["deployments"].get(data.deployment_id)
        if not deployment:
            return {"error": "deployment_not_found"}
        if deployment["application_id"] != data.application_id:
            return {"error": "deployment_app_mismatch"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "result_details": None,
        "executed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["validations"][record_id] = record
    
    # Add computed field
    record["application_name"] = _get_application_name(store, record["application_id"])
    return record


def get_validation(store: dict[str, Any], validation_id: str) -> Optional[dict]:
    record = store["validations"].get(validation_id)
    if record:
        record = dict(record)
        record["application_name"] = _get_application_name(store, record["application_id"])
    return record


def get_validations(
    store: dict[str, Any],
    application_id: str = None,
    deployment_id: str = None,
    status: str = None,
    validation_type: str = None,
    sort_by: str = "executed_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["validations"].values())
    
    # Filter by application_id
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    # Filter by deployment_id
    if deployment_id:
        items = [i for i in items if i.get("deployment_id") == deployment_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by validation_type
    if validation_type:
        items = [i for i in items if i.get("validation_type") == validation_type]
    
    # Add application_name to each item
    for item in items:
        item["application_name"] = _get_application_name(store, item["application_id"])
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: (i.get(sort_by) is None, i.get(sort_by) or ""), reverse=reverse)
    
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


def update_validation(store: dict[str, Any], validation_id: str, data: ValidationUpdate) -> Optional[dict]:
    record = store["validations"].get(validation_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Auto-set executed_at if status changed to terminal state
    if "status" in update_data and update_data["status"] in ["passed", "failed"]:
        if "executed_at" not in update_data or update_data["executed_at"] is None:
            update_data["executed_at"] = datetime.utcnow()
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Add computed field
    record["application_name"] = _get_application_name(store, record["application_id"])
    return record


def delete_validation(store: dict[str, Any], validation_id: str) -> bool:
    if validation_id not in store["validations"]:
        return False
    del store["validations"][validation_id]
    return True


# Dashboard functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    applications = list(store["applications"].values())
    waves = list(store["waves"].values())
    deployments = list(store["deployments"].values())
    validations = list(store["validations"].values())
    
    # Applications by status
    apps_by_status = {
        "pending": 0,
        "in_progress": 0,
        "migrated": 0,
        "validated": 0,
        "failed": 0
    }
    for app in applications:
        status = app.get("status", "pending")
        if status in apps_by_status:
            apps_by_status[status] += 1
    
    # Waves by status
    waves_by_status = {
        "planned": 0,
        "in_progress": 0,
        "completed": 0,
        "on_hold": 0
    }
    for wave in waves:
        status = wave.get("status", "planned")
        if status in waves_by_status:
            waves_by_status[status] += 1
    
    # Total data volume
    total_data_volume = sum(app.get("data_volume_gb", 0) for app in applications)
    
    # Recent deployments (5 most recent)
    sorted_deployments = sorted(deployments, key=lambda d: d.get("created_at") or datetime.min, reverse=True)[:5]
    for dep in sorted_deployments:
        dep["application_name"] = _get_application_name(store, dep["application_id"])
    
    # Recent validations (5 most recent)
    sorted_validations = sorted(validations, key=lambda v: v.get("created_at") or datetime.min, reverse=True)[:5]
    for val in sorted_validations:
        val["application_name"] = _get_application_name(store, val["application_id"])
    
    return {
        "total_applications": len(applications),
        "applications_by_status": apps_by_status,
        "total_waves": len(waves),
        "waves_by_status": waves_by_status,
        "total_data_volume_gb": total_data_volume,
        "recent_deployments": sorted_deployments,
        "recent_validations": sorted_validations
    }


# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store["waves"]:
        return  # Already seeded
    
    today = date.today()
    
    # Create waves
    wave1_data = WaveCreate(
        name="Foundation Wave",
        description="Initial migration of core infrastructure applications",
        wave_number=1,
        start_date=today,
        end_date=today + timedelta(days=60),
        status="in_progress"
    )
    wave1 = create_wave(store, wave1_data)
    wave1_id = wave1["id"]
    
    wave2_data = WaveCreate(
        name="Business Applications Wave",
        description="Migration of primary business applications",
        wave_number=2,
        start_date=today + timedelta(days=61),
        end_date=today + timedelta(days=120),
        status="planned"
    )
    wave2 = create_wave(store, wave2_data)
    wave2_id = wave2["id"]
    
    wave3_data = WaveCreate(
        name="Analytics Wave",
        description="Migration of analytics and reporting systems",
        wave_number=3,
        start_date=today + timedelta(days=121),
        end_date=today + timedelta(days=180),
        status="planned"
    )
    create_wave(store, wave3_data)
    
    # Create applications
    app1_data = ApplicationCreate(
        app_code="CORE-001",
        name="Customer Database",
        description="Primary customer data store with Oracle backend",
        database_type="oracle",
        data_volume_gb=250.5,
        complexity="high",
        wave_id=wave1_id,
        deployment_strategy="blue_green",
        requires_zero_downtime=True,
        status="in_progress"
    )
    app1 = create_application(store, app1_data)
    app1_id = app1["id"]
    
    app2_data = ApplicationCreate(
        app_code="CORE-002",
        name="Order Management System",
        description="Order processing and fulfillment system",
        database_type="sql_server",
        data_volume_gb=150.0,
        complexity="medium",
        wave_id=wave1_id,
        deployment_strategy="rolling",
        requires_zero_downtime=True,
        dependencies=[app1_id],
        status="pending"
    )
    app2 = create_application(store, app2_data)
    app2_id = app2["id"]
    
    app3_data = ApplicationCreate(
        app_code="BIZ-001",
        name="Inventory Service",
        description="Real-time inventory tracking microservice",
        database_type="postgresql",
        data_volume_gb=75.25,
        complexity="low",
        wave_id=wave2_id,
        deployment_strategy="canary",
        requires_zero_downtime=False,
        status="pending"
    )
    app3 = create_application(store, app3_data)
    app3_id = app3["id"]
    
    app4_data = ApplicationCreate(
        app_code="BIZ-002",
        name="Payment Gateway",
        description="Payment processing and integration service",
        database_type="postgresql",
        data_volume_gb=50.0,
        complexity="very_high",
        wave_id=wave2_id,
        deployment_strategy="blue_green",
        requires_zero_downtime=True,
        dependencies=[app1_id, app2_id],
        status="pending"
    )
    create_application(store, app4_data)
    
    app5_data = ApplicationCreate(
        app_code="ANLYT-001",
        name="Analytics Dashboard",
        description="Business intelligence and reporting platform",
        database_type="mongodb",
        data_volume_gb=500.0,
        complexity="medium",
        deployment_strategy="recreate",
        requires_zero_downtime=False,
        status="pending"
    )
    create_application(store, app5_data)
    
    # Create deployments
    dep1_data = DeploymentCreate(
        application_id=app1_id,
        deployment_type="blue_green",
        target_environment="staging",
        version="1.2.0",
        notes="Initial staging deployment for testing"
    )
    dep1 = create_deployment(store, dep1_data)
    dep1_id = dep1["id"]
    
    # Update deployment to running
    update_deployment(store, dep1_id, DeploymentUpdate(status="running"))
    
    dep2_data = DeploymentCreate(
        application_id=app2_id,
        deployment_type="rolling",
        target_environment="staging",
        version="2.0.1",
        notes="Pre-production validation"
    )
    dep2 = create_deployment(store, dep2_data)
    dep2_id = dep2["id"]
    
    # Update deployment to succeeded
    update_deployment(store, dep2_id, DeploymentUpdate(status="succeeded"))
    
    dep3_data = DeploymentCreate(
        application_id=app3_id,
        deployment_type="canary",
        target_environment="production",
        version="3.1.0",
        notes="Canary release to 10% of traffic"
    )
    create_deployment(store, dep3_data)
    
    # Create validations
    val1_data = ValidationCreate(
        application_id=app1_id,
        deployment_id=dep1_id,
        validation_type="data_consistency",
        notes="Verify data migration integrity"
    )
    val1 = create_validation(store, val1_data)
    val1_id = val1["id"]
    
    # Update validation to running
    update_validation(store, val1_id, ValidationUpdate(status="running"))
    
    val2_data = ValidationCreate(
        application_id=app2_id,
        deployment_id=dep2_id,
        validation_type="performance",
        notes="Load testing with 1000 concurrent users"
    )
    val2 = create_validation(store, val2_data)
    val2_id = val2["id"]
    
    # Update validation to passed
    update_validation(store, val2_id, ValidationUpdate(
        status="passed",
        result_details="Performance targets met: avg response time 45ms, p99 120ms"
    ))
    
    val3_data = ValidationCreate(
        application_id=app1_id,
        validation_type="security",
        notes="Security audit and penetration testing"
    )
    create_validation(store, val3_data)
    
    val4_data = ValidationCreate(
        application_id=app3_id,
        validation_type="integration",
        notes="End-to-end integration testing with dependent services"
    )
    create_validation(store, val4_data)