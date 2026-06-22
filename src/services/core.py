import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    WaveCreate, WaveUpdate,
    ApplicationCreate, ApplicationUpdate,
    DeploymentCreate, DeploymentUpdate
)

_WAVES = "waves"
_APPLICATIONS = "applications"
_DEPLOYMENTS = "deployments"


# Helper functions
def _get_wave_counts(store: dict[str, Any], wave_id: str) -> tuple[int, int]:
    """Get application count and completed count for a wave."""
    apps = list(store[_APPLICATIONS].values())
    wave_apps = [a for a in apps if a.get("wave_id") == wave_id]
    app_count = len(wave_apps)
    completed_count = len([a for a in wave_apps if a.get("status") == "completed"])
    return app_count, completed_count


def _get_wave_name(store: dict[str, Any], wave_id: str) -> Optional[str]:
    """Get wave name by ID."""
    wave = store[_WAVES].get(wave_id)
    return wave.get("name") if wave else None


def _get_application_details(store: dict[str, Any], app_id: str) -> tuple[Optional[str], Optional[str]]:
    """Get application name and app_code by ID."""
    app = store[_APPLICATIONS].get(app_id)
    if app:
        return app.get("name"), app.get("app_code")
    return None, None


def _next_deployment_number(store: dict[str, Any]) -> str:
    """Generate next deployment number as DEP-NNNN."""
    count = len(store[_DEPLOYMENTS])
    return f"DEP-{count + 1:04d}"


def _calculate_duration_minutes(started_at: Optional[datetime], completed_at: Optional[datetime]) -> Optional[int]:
    """Calculate duration in minutes between started_at and completed_at."""
    if started_at and completed_at:
        delta = completed_at - started_at
        return int(delta.total_seconds() / 60)
    return None


# Wave functions
def create_wave(store: dict[str, Any], data: WaveCreate) -> dict:
    # Validate wave_number is unique
    for wave in store[_WAVES].values():
        if wave.get("wave_number") == data.wave_number:
            return {"error": "Wave number already exists", "status_code": 400}
    
    # Validate end_date >= start_date
    if data.end_date < data.start_date:
        return {"error": "end_date must be >= start_date", "status_code": 400}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "wave_number": data.wave_number,
        "name": data.name,
        "description": data.description,
        "start_date": data.start_date,
        "end_date": data.end_date,
        "status": data.status or "not_started",
        "created_at": now,
        "updated_at": now,
    }
    store[_WAVES][record_id] = record
    
    app_count, completed_count = _get_wave_counts(store, record_id)
    result = {**record, "application_count": app_count, "completed_count": completed_count}
    return result


def list_waves(store: dict[str, Any], status: str = None, sort_by: str = "wave_number", order: str = "asc") -> list:
    items = list(store[_WAVES].values())
    
    if status:
        items = [w for w in items if w.get("status") == status]
    
    reverse = (order == "desc")
    
    def sort_key(w):
        val = w.get(sort_by)
        if val is None:
            return ""
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    result = []
    for w in items:
        app_count, completed_count = _get_wave_counts(store, w["id"])
        result.append({**w, "application_count": app_count, "completed_count": completed_count})
    
    return result


def get_wave(store: dict[str, Any], wave_id: str) -> Optional[dict]:
    wave = store[_WAVES].get(wave_id)
    if not wave:
        return None
    app_count, completed_count = _get_wave_counts(store, wave_id)
    return {**wave, "application_count": app_count, "completed_count": completed_count}


def update_wave(store: dict[str, Any], wave_id: str, data: WaveUpdate) -> Optional[dict]:
    record = store[_WAVES].get(wave_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Get current dates for validation
    new_start = update_data.get("start_date", record["start_date"])
    new_end = update_data.get("end_date", record["end_date"])
    
    if new_end < new_start:
        return {"error": "end_date must be >= start_date", "status_code": 400}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    app_count, completed_count = _get_wave_counts(store, wave_id)
    return {**record, "application_count": app_count, "completed_count": completed_count}


def delete_wave(store: dict[str, Any], wave_id: str) -> Optional[bool]:
    if wave_id not in store[_WAVES]:
        return None
    
    # Check if any applications reference this wave
    for app in store[_APPLICATIONS].values():
        if app.get("wave_id") == wave_id:
            return {"error": "Cannot delete wave with assigned applications", "status_code": 422}
    
    del store[_WAVES][wave_id]
    return True


# Application functions
def create_application(store: dict[str, Any], data: ApplicationCreate) -> dict:
    # Validate wave_id exists
    if data.wave_id not in store[_WAVES]:
        return {"error": "Wave not found", "status_code": 404}
    
    # Validate app_code is unique
    for app in store[_APPLICATIONS].values():
        if app.get("app_code") == data.app_code:
            return {"error": "app_code already exists", "status_code": 400}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "app_code": data.app_code,
        "name": data.name,
        "description": data.description,
        "database_type": data.database_type,
        "data_size_gb": data.data_size_gb,
        "complexity": data.complexity or "medium",
        "deployment_strategy": data.deployment_strategy or "blue_green",
        "dependencies": data.dependencies or [],
        "wave_id": data.wave_id,
        "status": data.status or "pending",
        "target_platform": data.target_platform or "azure",
        "rto_hours": data.rto_hours or 4,
        "rpo_minutes": data.rpo_minutes or 15,
        "last_deployment_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_APPLICATIONS][record_id] = record
    
    wave_name = _get_wave_name(store, data.wave_id)
    return {**record, "wave_name": wave_name}


def list_applications(
    store: dict[str, Any],
    wave_id: str = None,
    status: str = None,
    database_type: str = None,
    complexity: str = None,
    search: str = None,
    sort_by: str = "app_code",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_APPLICATIONS].values())
    
    if wave_id:
        items = [a for a in items if a.get("wave_id") == wave_id]
    
    if status:
        items = [a for a in items if a.get("status") == status]
    
    if database_type:
        items = [a for a in items if a.get("database_type") == database_type]
    
    if complexity:
        items = [a for a in items if a.get("complexity") == complexity]
    
    if search:
        search_lower = search.lower()
        items = [a for a in items if 
                 search_lower in str(a.get("app_code", "")).lower() or 
                 search_lower in str(a.get("name", "")).lower()]
    
    reverse = (order == "desc")
    
    def sort_key(a):
        val = a.get(sort_by)
        if val is None:
            return ""
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result_items = []
    for app in paginated:
        wave_name = _get_wave_name(store, app.get("wave_id"))
        result_items.append({**app, "wave_name": wave_name})
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    app = store[_APPLICATIONS].get(application_id)
    if not app:
        return None
    wave_name = _get_wave_name(store, app.get("wave_id"))
    return {**app, "wave_name": wave_name}


def update_application(store: dict[str, Any], application_id: str, data: ApplicationUpdate) -> Optional[dict]:
    record = store[_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate wave_id if being changed
    if "wave_id" in update_data:
        if update_data["wave_id"] not in store[_WAVES]:
            return {"error": "Wave not found", "status_code": 404}
    
    old_status = record.get("status")
    new_status = update_data.get("status", old_status)
    
    for field, value in update_data.items():
        record[field] = value
    
    # Update last_deployment_at when status changes to "migrating"
    if old_status != new_status and new_status == "migrating":
        record["last_deployment_at"] = datetime.utcnow()
    
    record["updated_at"] = datetime.utcnow()
    
    wave_name = _get_wave_name(store, record.get("wave_id"))
    return {**record, "wave_name": wave_name}


def delete_application(store: dict[str, Any], application_id: str) -> Optional[bool]:
    if application_id not in store[_APPLICATIONS]:
        return None
    
    # Check for running deployments
    for dep in store[_DEPLOYMENTS].values():
        if dep.get("application_id") == application_id and dep.get("status") == "running":
            return {"error": "Cannot delete application with running deployments", "status_code": 422}
    
    # Cascade delete deployments
    to_delete = [dep_id for dep_id, dep in store[_DEPLOYMENTS].items() 
                 if dep.get("application_id") == application_id]
    for dep_id in to_delete:
        del store[_DEPLOYMENTS][dep_id]
    
    del store[_APPLICATIONS][application_id]
    return True


# Deployment functions
def create_deployment(store: dict[str, Any], data: DeploymentCreate) -> dict:
    # Validate application_id exists
    if data.application_id not in store[_APPLICATIONS]:
        return {"error": "Application not found", "status_code": 404}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    deployment_number = _next_deployment_number(store)
    
    record = {
        "id": record_id,
        "deployment_number": deployment_number,
        "application_id": data.application_id,
        "deployment_type": data.deployment_type,
        "environment": data.environment,
        "version": data.version,
        "status": "pending",
        "notes": data.notes,
        "error_message": None,
        "started_at": None,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_DEPLOYMENTS][record_id] = record
    
    app_name, app_code = _get_application_details(store, data.application_id)
    duration = _calculate_duration_minutes(record.get("started_at"), record.get("completed_at"))
    return {**record, "application_name": app_name, "app_code": app_code, "duration_minutes": duration}


def list_deployments(
    store: dict[str, Any],
    application_id: str = None,
    status: str = None,
    deployment_type: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_DEPLOYMENTS].values())
    
    if application_id:
        items = [d for d in items if d.get("application_id") == application_id]
    
    if status:
        items = [d for d in items if d.get("status") == status]
    
    if deployment_type:
        items = [d for d in items if d.get("deployment_type") == deployment_type]
    
    reverse = (order == "desc")
    
    def sort_key(d):
        val = d.get(sort_by)
        if val is None:
            return ""
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result_items = []
    for dep in paginated:
        app_name, app_code = _get_application_details(store, dep.get("application_id"))
        duration = _calculate_duration_minutes(dep.get("started_at"), dep.get("completed_at"))
        result_items.append({**dep, "application_name": app_name, "app_code": app_code, "duration_minutes": duration})
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_deployment(store: dict[str, Any], deployment_id: str) -> Optional[dict]:
    dep = store[_DEPLOYMENTS].get(deployment_id)
    if not dep:
        return None
    app_name, app_code = _get_application_details(store, dep.get("application_id"))
    duration = _calculate_duration_minutes(dep.get("started_at"), dep.get("completed_at"))
    return {**dep, "application_name": app_name, "app_code": app_code, "duration_minutes": duration}


def update_deployment(store: dict[str, Any], deployment_id: str, data: DeploymentUpdate) -> Optional[dict]:
    record = store[_DEPLOYMENTS].get(deployment_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    old_status = record.get("status")
    new_status = update_data.get("status", old_status)
    
    for field, value in update_data.items():
        record[field] = value
    
    now = datetime.utcnow()
    
    # Set started_at when status changes to running
    if old_status != new_status and new_status == "running":
        record["started_at"] = now
    
    # Set completed_at when status changes to success/failed/rolled_back
    if old_status != new_status and new_status in ["success", "failed", "rolled_back"]:
        record["completed_at"] = now
        
        # Update application status based on deployment result
        app_id = record.get("application_id")
        if app_id in store[_APPLICATIONS]:
            app = store[_APPLICATIONS][app_id]
            if new_status == "success":
                current_app_status = app.get("status")
                if current_app_status in ["pending", "migrating"]:
                    app["status"] = "validating"
                elif current_app_status == "validating":
                    app["status"] = "completed"
            elif new_status == "failed":
                app["status"] = "failed"
            app["last_deployment_at"] = now
            app["updated_at"] = now
    
    record["updated_at"] = now
    
    app_name, app_code = _get_application_details(store, record.get("application_id"))
    duration = _calculate_duration_minutes(record.get("started_at"), record.get("completed_at"))
    return {**record, "application_name": app_name, "app_code": app_code, "duration_minutes": duration}


def delete_deployment(store: dict[str, Any], deployment_id: str) -> bool:
    if deployment_id not in store[_DEPLOYMENTS]:
        return False
    del store[_DEPLOYMENTS][deployment_id]
    return True


def rollback_deployment(store: dict[str, Any], deployment_id: str, reason: str) -> Optional[dict]:
    record = store[_DEPLOYMENTS].get(deployment_id)
    if not record:
        return None
    
    current_status = record.get("status")
    if current_status not in ["success", "failed"]:
        return {"error": f"Cannot rollback deployment with status '{current_status}'", "status_code": 422}
    
    now = datetime.utcnow()
    record["status"] = "rolled_back"
    record["notes"] = reason
    record["completed_at"] = now
    record["updated_at"] = now
    
    # Update application status
    app_id = record.get("application_id")
    if app_id in store[_APPLICATIONS]:
        app = store[_APPLICATIONS][app_id]
        app["status"] = "rolled_back"
        app["updated_at"] = now
    
    app_name, app_code = _get_application_details(store, record.get("application_id"))
    duration = _calculate_duration_minutes(record.get("started_at"), record.get("completed_at"))
    return {**record, "application_name": app_name, "app_code": app_code, "duration_minutes": duration}


# Dashboard functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    apps = list(store[_APPLICATIONS].values())
    deployments = list(store[_DEPLOYMENTS].values())
    waves = list(store[_WAVES].values())
    
    total_applications = len(apps)
    completed_migrations = len([a for a in apps if a.get("status") == "completed"])
    in_progress_migrations = len([a for a in apps if a.get("status") in ["migrating", "validating"]])
    pending_migrations = len([a for a in apps if a.get("status") == "pending"])
    failed_migrations = len([a for a in apps if a.get("status") in ["failed", "rolled_back"]])
    
    total_data_size_gb = sum(a.get("data_size_gb", 0) for a in apps)
    migrated_data_size_gb = sum(a.get("data_size_gb", 0) for a in apps if a.get("status") == "completed")
    
    active_deployments = len([d for d in deployments if d.get("status") == "running"])
    
    waves_summary = []
    for wave in waves:
        wave_id = wave["id"]
        app_count, completed_count = _get_wave_counts(store, wave_id)
        progress_percent = (completed_count / app_count * 100) if app_count > 0 else 0.0
        waves_summary.append({
            "wave_id": wave_id,
            "wave_number": wave.get("wave_number"),
            "wave_name": wave.get("name"),
            "status": wave.get("status"),
            "application_count": app_count,
            "completed_count": completed_count,
            "progress_percent": round(progress_percent, 2)
        })
    
    return {
        "total_applications": total_applications,
        "completed_migrations": completed_migrations,
        "in_progress_migrations": in_progress_migrations,
        "pending_migrations": pending_migrations,
        "failed_migrations": failed_migrations,
        "total_data_size_gb": round(total_data_size_gb, 2),
        "migrated_data_size_gb": round(migrated_data_size_gb, 2),
        "active_deployments": active_deployments,
        "waves_summary": waves_summary
    }


# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[_WAVES]:
        return  # Already seeded
    
    today = date.today()
    
    # Create waves
    wave1_data = WaveCreate(
        wave_number=1,
        name="Foundation Wave",
        description="Initial migration wave for core infrastructure applications",
        start_date=today,
        end_date=today + timedelta(days=30),
        status="in_progress"
    )
    wave1 = create_wave(store, wave1_data)
    
    wave2_data = WaveCreate(
        wave_number=2,
        name="Customer Systems Wave",
        description="Migration of customer-facing applications",
        start_date=today + timedelta(days=31),
        end_date=today + timedelta(days=60),
        status="not_started"
    )
    wave2 = create_wave(store, wave2_data)
    
    wave3_data = WaveCreate(
        wave_number=3,
        name="Analytics Wave",
        description="Data analytics and reporting systems migration",
        start_date=today + timedelta(days=61),
        end_date=today + timedelta(days=90),
        status="not_started"
    )
    wave3 = create_wave(store, wave3_data)
    
    # Create applications for wave 1
    app1_data = ApplicationCreate(
        app_code="CRM-001",
        name="Customer Relationship Management",
        description="Core CRM system for sales and support",
        database_type="oracle",
        data_size_gb=250.5,
        complexity="high",
        deployment_strategy="blue_green",
        dependencies=[],
        wave_id=wave1["id"],
        target_platform="azure",
        rto_hours=2,
        rpo_minutes=15,
        status="migrating"
    )
    app1 = create_application(store, app1_data)
    
    app2_data = ApplicationCreate(
        app_code="ERP-001",
        name="Enterprise Resource Planning",
        description="Financial and HR management system",
        database_type="sql_server",
        data_size_gb=500.0,
        complexity="very_high",
        deployment_strategy="canary",
        dependencies=["CRM-001"],
        wave_id=wave1["id"],
        target_platform="azure",
        rto_hours=1,
        rpo_minutes=5,
        status="pending"
    )
    app2 = create_application(store, app2_data)
    
    app3_data = ApplicationCreate(
        app_code="INV-001",
        name="Inventory Management System",
        description="Warehouse and inventory tracking",
        database_type="postgresql",
        data_size_gb=75.25,
        complexity="medium",
        deployment_strategy="rolling",
        dependencies=[],
        wave_id=wave1["id"],
        target_platform="aws",
        rto_hours=4,
        rpo_minutes=30,
        status="completed"
    )
    app3 = create_application(store, app3_data)
    
    # Create applications for wave 2
    app4_data = ApplicationCreate(
        app_code="WEB-001",
        name="Customer Portal",
        description="Self-service web portal for customers",
        database_type="mysql",
        data_size_gb=50.0,
        complexity="medium",
        deployment_strategy="blue_green",
        dependencies=["CRM-001"],
        wave_id=wave2["id"],
        target_platform="azure",
        rto_hours=2,
        rpo_minutes=15,
        status="pending"
    )
    app4 = create_application(store, app4_data)
    
    app5_data = ApplicationCreate(
        app_code="MOB-001",
        name="Mobile Banking App Backend",
        description="API backend for mobile banking application",
        database_type="mongodb",
        data_size_gb=120.0,
        complexity="high",
        deployment_strategy="canary",
        dependencies=["CRM-001", "ERP-001"],
        wave_id=wave2["id"],
        target_platform="azure",
        rto_hours=1,
        rpo_minutes=5,
        status="pending"
    )
    app5 = create_application(store, app5_data)
    
    # Create deployments
    dep1_data = DeploymentCreate(
        application_id=app1["id"],
        deployment_type="blue_green",
        environment="staging",
        version="1.2.0",
        notes="Initial staging deployment"
    )
    dep1 = create_deployment(store, dep1_data)
    
    # Update deployment status to running
    update_deployment(store, dep1["id"], DeploymentUpdate(status="running"))
    
    dep2_data = DeploymentCreate(
        application_id=app3["id"],
        deployment_type="rolling",
        environment="production",
        version="2.0.1",
        notes="Production release after validation"
    )
    dep2 = create_deployment(store, dep2_data)
    
    # Update deployment to success
    update_deployment(store, dep2["id"], DeploymentUpdate(status="running"))
    update_deployment(store, dep2["id"], DeploymentUpdate(status="success"))
    
    dep3_data = DeploymentCreate(
        application_id=app1["id"],
        deployment_type="blue_green",
        environment="development",
        version="1.1.5",
        notes="Development environment setup"
    )
    dep3 = create_deployment(store, dep3_data)
    update_deployment(store, dep3["id"], DeploymentUpdate(status="running"))
    update_deployment(store, dep3["id"], DeploymentUpdate(status="success"))