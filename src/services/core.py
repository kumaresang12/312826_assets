import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    WaveCreate, WaveUpdate,
    ApplicationCreate, ApplicationUpdate,
    DeploymentCreate
)

WAVES_COLLECTION = "waves"
APPLICATIONS_COLLECTION = "applications"
DEPLOYMENTS_COLLECTION = "deployments"


def _next_deployment_number(store: dict[str, Any]) -> str:
    count = len(store[DEPLOYMENTS_COLLECTION])
    return f"DEP-{count + 1:03d}"


def _get_wave_computed_fields(store: dict[str, Any], wave_id: str) -> dict:
    apps = [a for a in store[APPLICATIONS_COLLECTION].values() if a.get("wave_id") == wave_id]
    app_count = len(apps)
    total_data = sum(a.get("data_size_gb", 0) for a in apps)
    migrated = sum(1 for a in apps if a.get("status") == "migrated")
    progress = int((migrated / app_count * 100)) if app_count > 0 else 0
    return {
        "application_count": app_count,
        "total_data_size_gb": total_data,
        "progress_percent": progress
    }


def _check_circular_dependencies(store: dict[str, Any], app_id: str, dependencies: list[str], visited: set = None) -> bool:
    if visited is None:
        visited = set()
    if app_id in visited:
        return True
    visited.add(app_id)
    for dep_id in dependencies:
        dep_app = store[APPLICATIONS_COLLECTION].get(dep_id)
        if dep_app:
            dep_deps = dep_app.get("dependencies", [])
            if app_id in dep_deps or _check_circular_dependencies(store, app_id, dep_deps, visited.copy()):
                return True
    return False


# Wave Functions
def create_wave(store: dict[str, Any], data: WaveCreate) -> dict:
    if data.end_date < data.start_date:
        return {"error": "end_date must be >= start_date", "status_code": 400}
    
    for wave in store[WAVES_COLLECTION].values():
        if wave["name"] == data.name:
            return {"error": "Wave name must be unique", "status_code": 400}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "start_date": data.start_date,
        "end_date": data.end_date,
        "priority": data.priority,
        "status": "planned",
        "created_at": now,
        "updated_at": now,
        "application_count": 0,
        "total_data_size_gb": 0.0,
        "progress_percent": 0
    }
    store[WAVES_COLLECTION][record_id] = record
    return record


def get_waves(store: dict[str, Any], status: str = None, sort_by: str = "start_date",
              order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[WAVES_COLLECTION].values())
    
    for item in items:
        computed = _get_wave_computed_fields(store, item["id"])
        item.update(computed)
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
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


def get_wave(store: dict[str, Any], wave_id: str) -> Optional[dict]:
    record = store[WAVES_COLLECTION].get(wave_id)
    if not record:
        return None
    computed = _get_wave_computed_fields(store, wave_id)
    record.update(computed)
    return record


def update_wave(store: dict[str, Any], wave_id: str, data: WaveUpdate) -> Optional[dict]:
    record = store[WAVES_COLLECTION].get(wave_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    start_date = update_data.get("start_date", record.get("start_date"))
    end_date = update_data.get("end_date", record.get("end_date"))
    if end_date < start_date:
        return {"error": "end_date must be >= start_date", "status_code": 400}
    
    if "name" in update_data and update_data["name"] != record["name"]:
        for wave in store[WAVES_COLLECTION].values():
            if wave["name"] == update_data["name"] and wave["id"] != wave_id:
                return {"error": "Wave name must be unique", "status_code": 400}
    
    if update_data.get("status") == "completed":
        apps = [a for a in store[APPLICATIONS_COLLECTION].values() if a.get("wave_id") == wave_id]
        non_migrated = [a for a in apps if a.get("status") != "migrated"]
        if non_migrated:
            return {"error": "Cannot complete wave with non-migrated applications", "status_code": 400}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    computed = _get_wave_computed_fields(store, wave_id)
    record.update(computed)
    return record


def delete_wave(store: dict[str, Any], wave_id: str) -> Optional[bool]:
    if wave_id not in store[WAVES_COLLECTION]:
        return None
    
    apps = [a for a in store[APPLICATIONS_COLLECTION].values() if a.get("wave_id") == wave_id]
    if apps:
        app_names = [a["name"] for a in apps[:5]]
        return {"error": f"Cannot delete wave with assigned applications: {', '.join(app_names)}", "status_code": 400}
    
    del store[WAVES_COLLECTION][wave_id]
    return True


# Application Functions
def create_application(store: dict[str, Any], data: ApplicationCreate) -> dict:
    for app in store[APPLICATIONS_COLLECTION].values():
        if app["code"] == data.code:
            return {"error": "Application code must be unique", "status_code": 400}
    
    if data.wave_id and data.wave_id not in store[WAVES_COLLECTION]:
        return {"error": "Wave not found", "status_code": 404}
    
    dependencies = data.dependencies or []
    for dep_id in dependencies:
        if dep_id not in store[APPLICATIONS_COLLECTION]:
            return {"error": f"Dependency application {dep_id} not found", "status_code": 404}
    
    record_id = str(uuid.uuid4())
    
    if dependencies and _check_circular_dependencies(store, record_id, dependencies):
        return {"error": "Circular dependency detected", "status_code": 400}
    
    now = datetime.utcnow()
    wave_name = None
    if data.wave_id:
        wave = store[WAVES_COLLECTION].get(data.wave_id)
        wave_name = wave["name"] if wave else None
    
    record = {
        "id": record_id,
        "code": data.code,
        "name": data.name,
        "description": data.description,
        "database_type": data.database_type,
        "data_size_gb": data.data_size_gb,
        "complexity": data.complexity,
        "wave_id": data.wave_id,
        "wave_name": wave_name,
        "status": "pending",
        "deployment_strategy": data.deployment_strategy,
        "zero_downtime_required": data.zero_downtime_required,
        "dependencies": dependencies,
        "last_deployment_at": None,
        "created_at": now,
        "updated_at": now
    }
    store[APPLICATIONS_COLLECTION][record_id] = record
    return record


def get_applications(store: dict[str, Any], search: str = None, wave_id: str = None,
                     status: str = None, database_type: str = None,
                     sort_by: str = "created_at", order: str = "desc",
                     page: int = 1, page_size: int = 20) -> dict:
    items = list(store[APPLICATIONS_COLLECTION].values())
    
    for item in items:
        if item.get("wave_id"):
            wave = store[WAVES_COLLECTION].get(item["wave_id"])
            item["wave_name"] = wave["name"] if wave else None
        else:
            item["wave_name"] = None
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or search_lower in i.get("code", "").lower()]
    
    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if database_type:
        items = [i for i in items if i.get("database_type") == database_type]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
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


def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store[APPLICATIONS_COLLECTION].get(application_id)
    if not record:
        return None
    
    if record.get("wave_id"):
        wave = store[WAVES_COLLECTION].get(record["wave_id"])
        record["wave_name"] = wave["name"] if wave else None
    else:
        record["wave_name"] = None
    return record


def update_application(store: dict[str, Any], application_id: str, data: ApplicationUpdate) -> Optional[dict]:
    record = store[APPLICATIONS_COLLECTION].get(application_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "wave_id" in update_data and update_data["wave_id"]:
        if update_data["wave_id"] not in store[WAVES_COLLECTION]:
            return {"error": "Wave not found", "status_code": 404}
    
    if "dependencies" in update_data:
        dependencies = update_data["dependencies"] or []
        for dep_id in dependencies:
            if dep_id not in store[APPLICATIONS_COLLECTION]:
                return {"error": f"Dependency application {dep_id} not found", "status_code": 404}
        if _check_circular_dependencies(store, application_id, dependencies):
            return {"error": "Circular dependency detected", "status_code": 400}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    if record.get("wave_id"):
        wave = store[WAVES_COLLECTION].get(record["wave_id"])
        record["wave_name"] = wave["name"] if wave else None
    else:
        record["wave_name"] = None
    
    return record


def delete_application(store: dict[str, Any], application_id: str) -> Optional[bool]:
    if application_id not in store[APPLICATIONS_COLLECTION]:
        return None
    
    for app in store[APPLICATIONS_COLLECTION].values():
        if application_id in app.get("dependencies", []):
            return {"error": f"Application is a dependency of {app['name']}", "status_code": 400}
    
    active_deployments = [d for d in store[DEPLOYMENTS_COLLECTION].values()
                         if d.get("application_id") == application_id and d.get("status") == "running"]
    if active_deployments:
        return {"error": "Cannot delete application with active deployments", "status_code": 400}
    
    del store[APPLICATIONS_COLLECTION][application_id]
    return True


# Deployment Functions
def create_deployment(store: dict[str, Any], data: DeploymentCreate) -> dict:
    app = store[APPLICATIONS_COLLECTION].get(data.application_id)
    if not app:
        return {"error": "Application not found", "status_code": 404}
    
    running_deployments = [d for d in store[DEPLOYMENTS_COLLECTION].values()
                          if d.get("application_id") == data.application_id and d.get("status") == "running"]
    if running_deployments:
        return {"error": "Application already has a running deployment", "status_code": 400}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    wave_id = app.get("wave_id")
    wave_name = None
    if wave_id:
        wave = store[WAVES_COLLECTION].get(wave_id)
        wave_name = wave["name"] if wave else None
    
    record = {
        "id": record_id,
        "deployment_number": _next_deployment_number(store),
        "application_id": data.application_id,
        "application_name": app["name"],
        "application_code": app["code"],
        "wave_id": wave_id,
        "wave_name": wave_name,
        "deployment_type": data.deployment_type,
        "status": "queued",
        "started_at": None,
        "completed_at": None,
        "duration_seconds": None,
        "notes": data.notes,
        "rollback_reason": None,
        "created_at": now,
        "updated_at": now
    }
    store[DEPLOYMENTS_COLLECTION][record_id] = record
    return record


def get_deployments(store: dict[str, Any], application_id: str = None, wave_id: str = None,
                    status: str = None, deployment_type: str = None,
                    sort_by: str = "created_at", order: str = "desc",
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store[DEPLOYMENTS_COLLECTION].values())
    
    for item in items:
        app = store[APPLICATIONS_COLLECTION].get(item.get("application_id"))
        if app:
            item["application_name"] = app["name"]
            item["application_code"] = app["code"]
            item["wave_id"] = app.get("wave_id")
            if app.get("wave_id"):
                wave = store[WAVES_COLLECTION].get(app["wave_id"])
                item["wave_name"] = wave["name"] if wave else None
            else:
                item["wave_name"] = None
        
        if item.get("started_at") and item.get("completed_at"):
            started = item["started_at"]
            completed = item["completed_at"]
            if isinstance(started, datetime) and isinstance(completed, datetime):
                item["duration_seconds"] = int((completed - started).total_seconds())
    
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if deployment_type:
        items = [i for i in items if i.get("deployment_type") == deployment_type]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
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


def get_deployment(store: dict[str, Any], deployment_id: str) -> Optional[dict]:
    record = store[DEPLOYMENTS_COLLECTION].get(deployment_id)
    if not record:
        return None
    
    app = store[APPLICATIONS_COLLECTION].get(record.get("application_id"))
    if app:
        record["application_name"] = app["name"]
        record["application_code"] = app["code"]
        record["wave_id"] = app.get("wave_id")
        if app.get("wave_id"):
            wave = store[WAVES_COLLECTION].get(app["wave_id"])
            record["wave_name"] = wave["name"] if wave else None
        else:
            record["wave_name"] = None
    
    if record.get("started_at") and record.get("completed_at"):
        started = record["started_at"]
        completed = record["completed_at"]
        if isinstance(started, datetime) and isinstance(completed, datetime):
            record["duration_seconds"] = int((completed - started).total_seconds())
    
    return record


def delete_deployment(store: dict[str, Any], deployment_id: str) -> Optional[bool]:
    record = store[DEPLOYMENTS_COLLECTION].get(deployment_id)
    if not record:
        return None
    
    if record.get("status") == "running":
        return {"error": "Cannot delete running deployment", "status_code": 400}
    
    del store[DEPLOYMENTS_COLLECTION][deployment_id]
    return True


def rollback_deployment(store: dict[str, Any], deployment_id: str, reason: str = None) -> Optional[dict]:
    record = store[DEPLOYMENTS_COLLECTION].get(deployment_id)
    if not record:
        return None
    
    if record.get("status") not in ["success", "running"]:
        return {"error": "Can only rollback deployments with status 'success' or 'running'", "status_code": 400}
    
    now = datetime.utcnow()
    record["status"] = "rolled_back"
    record["rollback_reason"] = reason
    record["completed_at"] = now
    record["updated_at"] = now
    
    if record.get("started_at"):
        started = record["started_at"]
        if isinstance(started, datetime):
            record["duration_seconds"] = int((now - started).total_seconds())
    
    app = store[APPLICATIONS_COLLECTION].get(record.get("application_id"))
    if app:
        app["status"] = "rollback"
        app["updated_at"] = now
    
    return record


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    apps = list(store[APPLICATIONS_COLLECTION].values())
    waves = list(store[WAVES_COLLECTION].values())
    deployments = list(store[DEPLOYMENTS_COLLECTION].values())
    
    total_apps = len(apps)
    migrated_apps = sum(1 for a in apps if a.get("status") == "migrated")
    in_progress_apps = sum(1 for a in apps if a.get("status") == "in_progress")
    pending_apps = sum(1 for a in apps if a.get("status") == "pending")
    failed_apps = sum(1 for a in apps if a.get("status") == "failed")
    
    total_data = sum(a.get("data_size_gb", 0) for a in apps)
    migrated_data = sum(a.get("data_size_gb", 0) for a in apps if a.get("status") == "migrated")
    
    total_waves = len(waves)
    completed_waves = sum(1 for w in waves if w.get("status") == "completed")
    active_waves = sum(1 for w in waves if w.get("status") == "in_progress")
    
    deployments.sort(key=lambda d: d.get("created_at") or "", reverse=True)
    recent_deps = deployments[:5]
    
    for dep in recent_deps:
        app = store[APPLICATIONS_COLLECTION].get(dep.get("application_id"))
        if app:
            dep["application_name"] = app["name"]
            dep["application_code"] = app["code"]
            dep["wave_id"] = app.get("wave_id")
            if app.get("wave_id"):
                wave = store[WAVES_COLLECTION].get(app["wave_id"])
                dep["wave_name"] = wave["name"] if wave else None
            else:
                dep["wave_name"] = None
        
        if dep.get("started_at") and dep.get("completed_at"):
            started = dep["started_at"]
            completed = dep["completed_at"]
            if isinstance(started, datetime) and isinstance(completed, datetime):
                dep["duration_seconds"] = int((completed - started).total_seconds())
    
    overall_progress = int((migrated_apps / total_apps * 100)) if total_apps > 0 else 0
    
    return {
        "total_applications": total_apps,
        "migrated_applications": migrated_apps,
        "in_progress_applications": in_progress_apps,
        "pending_applications": pending_apps,
        "failed_applications": failed_apps,
        "total_data_size_gb": total_data,
        "migrated_data_size_gb": migrated_data,
        "total_waves": total_waves,
        "completed_waves": completed_waves,
        "active_waves": active_waves,
        "recent_deployments": recent_deps,
        "overall_progress_percent": overall_progress
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[WAVES_COLLECTION]:
        return
    
    today = date.today()
    
    wave1_data = WaveCreate(
        name="Wave 1 - Core Systems",
        description="Migration of core business applications",
        start_date=today,
        end_date=today + timedelta(days=30),
        priority=10
    )
    wave1 = create_wave(store, wave1_data)
    
    wave2_data = WaveCreate(
        name="Wave 2 - Support Systems",
        description="Migration of support and analytics systems",
        start_date=today + timedelta(days=31),
        end_date=today + timedelta(days=60),
        priority=7
    )
    wave2 = create_wave(store, wave2_data)
    
    wave3_data = WaveCreate(
        name="Wave 3 - Legacy Applications",
        description="Migration of legacy applications requiring modernization",
        start_date=today + timedelta(days=61),
        end_date=today + timedelta(days=90),
        priority=5
    )
    wave3 = create_wave(store, wave3_data)
    
    app1_data = ApplicationCreate(
        code="CRM-001",
        name="Customer Relationship Management",
        description="Main CRM system for sales and customer support",
        database_type="oracle",
        data_size_gb=250.5,
        complexity="high",
        wave_id=wave1["id"],
        deployment_strategy="blue_green",
        zero_downtime_required=True,
        dependencies=[]
    )
    app1 = create_application(store, app1_data)
    
    app2_data = ApplicationCreate(
        code="ERP-001",
        name="Enterprise Resource Planning",
        description="Core ERP system for finance and operations",
        database_type="sql_server",
        data_size_gb=500.0,
        complexity="very_high",
        wave_id=wave1["id"],
        deployment_strategy="canary",
        zero_downtime_required=True,
        dependencies=[]
    )
    app2 = create_application(store, app2_data)
    
    app3_data = ApplicationCreate(
        code="HRM-001",
        name="Human Resources Management",
        description="HR system for employee management and payroll",
        database_type="postgresql",
        data_size_gb=75.2,
        complexity="medium",
        wave_id=wave2["id"],
        deployment_strategy="rolling",
        zero_downtime_required=False,
        dependencies=[app2["id"]]
    )
    app3 = create_application(store, app3_data)
    
    app4_data = ApplicationCreate(
        code="ANL-001",
        name="Analytics Platform",
        description="Business intelligence and reporting platform",
        database_type="mongodb",
        data_size_gb=1200.0,
        complexity="high",
        wave_id=wave2["id"],
        deployment_strategy="blue_green",
        zero_downtime_required=True,
        dependencies=[app1["id"], app2["id"]]
    )
    app4 = create_application(store, app4_data)
    
    app5_data = ApplicationCreate(
        code="INV-001",
        name="Inventory Management",
        description="Warehouse and inventory tracking system",
        database_type="mysql",
        data_size_gb=45.8,
        complexity="low",
        wave_id=wave3["id"],
        deployment_strategy="recreate",
        zero_downtime_required=False,
        dependencies=[]
    )
    app5 = create_application(store, app5_data)
    
    dep1_data = DeploymentCreate(
        application_id=app1["id"],
        deployment_type="blue_green",
        notes="Initial migration attempt for CRM system"
    )
    dep1 = create_deployment(store, dep1_data)
    dep1["status"] = "success"
    dep1["started_at"] = datetime.utcnow() - timedelta(hours=5)
    dep1["completed_at"] = datetime.utcnow() - timedelta(hours=3)
    dep1["duration_seconds"] = 7200
    store[APPLICATIONS_COLLECTION][app1["id"]]["status"] = "migrated"
    store[APPLICATIONS_COLLECTION][app1["id"]]["last_deployment_at"] = dep1["completed_at"]
    
    dep2_data = DeploymentCreate(
        application_id=app2["id"],
        deployment_type="canary",
        notes="ERP migration with canary deployment"
    )
    dep2 = create_deployment(store, dep2_data)
    dep2["status"] = "running"
    dep2["started_at"] = datetime.utcnow() - timedelta(hours=1)
    store[APPLICATIONS_COLLECTION][app2["id"]]["status"] = "in_progress"
    
    dep3_data = DeploymentCreate(
        application_id=app3["id"],
        deployment_type="rolling",
        notes="HR system deployment"
    )
    dep3 = create_deployment(store, dep3_data)
    dep3["status"] = "queued"
    
    store[WAVES_COLLECTION][wave1["id"]]["status"] = "in_progress"