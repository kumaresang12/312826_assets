import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    WaveCreate, WaveUpdate,
    ApplicationCreate, ApplicationUpdate,
    ExecutionCreate, ExecutionUpdate,
)

WAVES_COLLECTION = "waves"
APPLICATIONS_COLLECTION = "applications"
EXECUTIONS_COLLECTION = "executions"


# Wave Functions
def _get_next_app_code(store: dict[str, Any]) -> str:
    count = len(store[APPLICATIONS_COLLECTION])
    return f"APP-{count + 1:03d}"


def _get_next_execution_number(store: dict[str, Any]) -> str:
    count = len(store[EXECUTIONS_COLLECTION])
    return f"EXE-{count + 1:03d}"


def _compute_wave_stats(store: dict[str, Any], wave_id: str) -> tuple[int, int]:
    apps = list(store[APPLICATIONS_COLLECTION].values())
    total = sum(1 for a in apps if a.get("wave_id") == wave_id)
    completed = sum(1 for a in apps if a.get("wave_id") == wave_id and a.get("status") == "completed")
    return total, completed


def _enrich_wave(store: dict[str, Any], wave: dict) -> dict:
    total, completed = _compute_wave_stats(store, wave["id"])
    wave["total_applications"] = total
    wave["completed_applications"] = completed
    return wave


def create_wave(store: dict[str, Any], data: WaveCreate) -> dict:
    # Validate wave_number uniqueness
    for w in store[WAVES_COLLECTION].values():
        if w["wave_number"] == data.wave_number:
            return {"error": "Wave number already exists", "status_code": 422}
    
    # Validate dates
    if data.end_date < data.start_date:
        return {"error": "end_date must be >= start_date", "status_code": 422}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "planned",
        "created_at": now,
        "updated_at": now,
    }
    store[WAVES_COLLECTION][record_id] = record
    return _enrich_wave(store, record)


def get_waves(store: dict[str, Any], status: str = None, sort_by: str = "wave_number", order: str = "asc") -> dict:
    items = list(store[WAVES_COLLECTION].values())
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    enriched = [_enrich_wave(store, i.copy()) for i in items]
    return {"items": enriched, "total": len(enriched)}


def get_wave(store: dict[str, Any], wave_id: str) -> Optional[dict]:
    wave = store[WAVES_COLLECTION].get(wave_id)
    if not wave:
        return None
    return _enrich_wave(store, wave.copy())


def update_wave(store: dict[str, Any], wave_id: str, data: WaveUpdate) -> Optional[dict]:
    record = store[WAVES_COLLECTION].get(wave_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate dates if updating
    start = update_data.get("start_date", record["start_date"])
    end = update_data.get("end_date", record["end_date"])
    if end < start:
        return {"error": "end_date must be >= start_date", "status_code": 422}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_wave(store, record)


def delete_wave(store: dict[str, Any], wave_id: str) -> bool:
    if wave_id not in store[WAVES_COLLECTION]:
        return False
    
    # Set wave_id to None on related applications
    for app in store[APPLICATIONS_COLLECTION].values():
        if app.get("wave_id") == wave_id:
            app["wave_id"] = None
    
    # Set wave_id to None on related executions
    for exe in store[EXECUTIONS_COLLECTION].values():
        if exe.get("wave_id") == wave_id:
            exe["wave_id"] = None
    
    del store[WAVES_COLLECTION][wave_id]
    return True


# Application Functions
def _get_wave_name(store: dict[str, Any], wave_id: Optional[str]) -> Optional[str]:
    if not wave_id:
        return None
    wave = store[WAVES_COLLECTION].get(wave_id)
    return wave["name"] if wave else None


def _enrich_application(store: dict[str, Any], app: dict) -> dict:
    app["wave_name"] = _get_wave_name(store, app.get("wave_id"))
    return app


def create_application(store: dict[str, Any], data: ApplicationCreate) -> dict:
    # Validate wave_id if provided
    if data.wave_id and data.wave_id not in store[WAVES_COLLECTION]:
        return {"error": "Wave not found", "status_code": 404}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "app_code": _get_next_app_code(store),
        **data.model_dump(),
        "status": "pending",
        "actual_downtime_minutes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[APPLICATIONS_COLLECTION][record_id] = record
    return _enrich_application(store, record.copy())


def get_applications(
    store: dict[str, Any],
    search: str = None,
    migration_pattern: str = None,
    status: str = None,
    wave_id: str = None,
    criticality: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[APPLICATIONS_COLLECTION].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or search_lower in str(i.get("description", "")).lower()]
    
    if migration_pattern:
        items = [i for i in items if i.get("migration_pattern") == migration_pattern]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]
    
    if criticality:
        items = [i for i in items if i.get("criticality") == criticality]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "criticality":
        crit_order = {"low": 0, "medium": 1, "high": 2, "critical": 3}
        items.sort(key=lambda i: crit_order.get(i.get("criticality", "low"), 0), reverse=reverse)
    elif sort_by == "status":
        status_order = {"pending": 0, "in_progress": 1, "completed": 2, "failed": 3, "rollback": 4}
        items.sort(key=lambda i: status_order.get(i.get("status", "pending"), 0), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_application(store, i.copy()) for i in paginated]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def get_application(store: dict[str, Any], app_id: str) -> Optional[dict]:
    app = store[APPLICATIONS_COLLECTION].get(app_id)
    if not app:
        return None
    return _enrich_application(store, app.copy())


def update_application(store: dict[str, Any], app_id: str, data: ApplicationUpdate) -> Optional[dict]:
    record = store[APPLICATIONS_COLLECTION].get(app_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate wave_id if provided
    if "wave_id" in update_data and update_data["wave_id"] and update_data["wave_id"] not in store[WAVES_COLLECTION]:
        return {"error": "Wave not found", "status_code": 404}
    
    # Check status transition to completed
    if update_data.get("status") == "completed":
        executions = [e for e in store[EXECUTIONS_COLLECTION].values() if e.get("application_id") == app_id]
        has_running_or_failed = any(e.get("status") in ("failed", "running") for e in executions)
        if has_running_or_failed:
            return {"error": "Cannot complete application with running or failed executions", "status_code": 422}
    
    for field, value in update_data.items():
        if field != "app_code":  # app_code is immutable
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_application(store, record.copy())


def delete_application(store: dict[str, Any], app_id: str) -> bool:
    if app_id not in store[APPLICATIONS_COLLECTION]:
        return False
    
    # Delete related executions
    to_delete = [eid for eid, e in store[EXECUTIONS_COLLECTION].items() if e.get("application_id") == app_id]
    for eid in to_delete:
        del store[EXECUTIONS_COLLECTION][eid]
    
    del store[APPLICATIONS_COLLECTION][app_id]
    return True


# Execution Functions
def _enrich_execution(store: dict[str, Any], exe: dict) -> dict:
    app = store[APPLICATIONS_COLLECTION].get(exe.get("application_id"))
    exe["application_name"] = app["name"] if app else "Unknown"
    exe["wave_name"] = _get_wave_name(store, exe.get("wave_id"))
    return exe


def create_execution(store: dict[str, Any], data: ExecutionCreate) -> dict:
    # Validate application_id
    app = store[APPLICATIONS_COLLECTION].get(data.application_id)
    if not app:
        return {"error": "Application not found", "status_code": 404}
    
    # Validate wave_id if provided
    wave_id = data.wave_id
    if wave_id and wave_id not in store[WAVES_COLLECTION]:
        return {"error": "Wave not found", "status_code": 404}
    
    # Inherit wave_id from application if not explicitly set
    if not wave_id:
        wave_id = app.get("wave_id")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "execution_number": _get_next_execution_number(store),
        "application_id": data.application_id,
        "wave_id": wave_id,
        "status": "scheduled",
        "scheduled_start": data.scheduled_start,
        "actual_start": None,
        "actual_end": None,
        "downtime_minutes": None,
        "rollback_performed": False,
        "validation_passed": None,
        "notes": data.notes,
        "configuration_doc_url": None,
        "created_at": now,
        "updated_at": now,
    }
    store[EXECUTIONS_COLLECTION][record_id] = record
    return _enrich_execution(store, record.copy())


def get_executions(
    store: dict[str, Any],
    application_id: str = None,
    wave_id: str = None,
    status: str = None,
    sort_by: str = "scheduled_start",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[EXECUTIONS_COLLECTION].values())
    
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    if sort_by == "status":
        status_order = {"scheduled": 0, "running": 1, "paused": 2, "completed": 3, "failed": 4, "rolled_back": 5}
        items.sort(key=lambda i: status_order.get(i.get("status", "scheduled"), 0), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_execution(store, i.copy()) for i in paginated]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def get_execution(store: dict[str, Any], exe_id: str) -> Optional[dict]:
    exe = store[EXECUTIONS_COLLECTION].get(exe_id)
    if not exe:
        return None
    return _enrich_execution(store, exe.copy())


def update_execution(store: dict[str, Any], exe_id: str, data: ExecutionUpdate) -> Optional[dict]:
    record = store[EXECUTIONS_COLLECTION].get(exe_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        if field not in ("execution_number", "application_id"):  # immutable fields
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # When status changes to completed and validation_passed is true, update parent application
    if record.get("status") == "completed" and record.get("validation_passed") is True:
        app = store[APPLICATIONS_COLLECTION].get(record.get("application_id"))
        if app:
            app["status"] = "completed"
            if record.get("downtime_minutes") is not None:
                app["actual_downtime_minutes"] = record["downtime_minutes"]
            app["updated_at"] = datetime.utcnow()
    
    return _enrich_execution(store, record.copy())


def delete_execution(store: dict[str, Any], exe_id: str) -> bool:
    if exe_id not in store[EXECUTIONS_COLLECTION]:
        return False
    del store[EXECUTIONS_COLLECTION][exe_id]
    return True


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    apps = list(store[APPLICATIONS_COLLECTION].values())
    waves = list(store[WAVES_COLLECTION].values())
    executions = list(store[EXECUTIONS_COLLECTION].values())
    
    total_applications = len(apps)
    
    apps_by_status = {
        "pending": 0,
        "in_progress": 0,
        "completed": 0,
        "failed": 0,
        "rollback": 0,
    }
    for app in apps:
        s = app.get("status", "pending")
        if s in apps_by_status:
            apps_by_status[s] += 1
    
    total_waves = len(waves)
    active_waves = sum(1 for w in waves if w.get("status") == "in_progress")
    
    total_executions = len(executions)
    
    # Executions this week
    today = datetime.utcnow()
    week_ago = today - timedelta(days=7)
    executions_this_week = 0
    for e in executions:
        scheduled = e.get("scheduled_start")
        if scheduled:
            if isinstance(scheduled, str):
                try:
                    scheduled = datetime.fromisoformat(scheduled.replace("Z", "+00:00"))
                except ValueError:
                    continue
            if scheduled >= week_ago:
                executions_this_week += 1
    
    # Downtime stats
    total_downtime = 0
    downtime_count = 0
    for e in executions:
        if e.get("downtime_minutes") is not None:
            total_downtime += e["downtime_minutes"]
            downtime_count += 1
    
    avg_downtime = total_downtime / downtime_count if downtime_count > 0 else 0.0
    
    # Success rate
    completed_count = sum(1 for e in executions if e.get("status") == "completed")
    failed_count = sum(1 for e in executions if e.get("status") == "failed")
    total_terminal = completed_count + failed_count
    success_rate = (completed_count / total_terminal * 100) if total_terminal > 0 else 0.0
    
    return {
        "total_applications": total_applications,
        "applications_by_status": apps_by_status,
        "total_waves": total_waves,
        "active_waves": active_waves,
        "total_executions": total_executions,
        "executions_this_week": executions_this_week,
        "total_downtime_minutes": total_downtime,
        "average_downtime_minutes": round(avg_downtime, 2),
        "success_rate_percent": round(success_rate, 2),
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[WAVES_COLLECTION]:
        return
    
    # Create waves
    wave1_id = str(uuid.uuid4())
    wave2_id = str(uuid.uuid4())
    wave3_id = str(uuid.uuid4())
    now = datetime.utcnow()
    today = date.today()
    
    store[WAVES_COLLECTION][wave1_id] = {
        "id": wave1_id,
        "wave_number": 1,
        "name": "Foundation Wave",
        "description": "Initial migration of core infrastructure services",
        "status": "completed",
        "start_date": today - timedelta(days=60),
        "end_date": today - timedelta(days=30),
        "created_at": now,
        "updated_at": now,
    }
    
    store[WAVES_COLLECTION][wave2_id] = {
        "id": wave2_id,
        "wave_number": 2,
        "name": "Business Services Wave",
        "description": "Migration of primary business applications",
        "status": "in_progress",
        "start_date": today - timedelta(days=14),
        "end_date": today + timedelta(days=30),
        "created_at": now,
        "updated_at": now,
    }
    
    store[WAVES_COLLECTION][wave3_id] = {
        "id": wave3_id,
        "wave_number": 3,
        "name": "Analytics Wave",
        "description": "Migration of analytics and reporting systems",
        "status": "planned",
        "start_date": today + timedelta(days=45),
        "end_date": today + timedelta(days=90),
        "created_at": now,
        "updated_at": now,
    }
    
    # Create applications
    app1_id = str(uuid.uuid4())
    app2_id = str(uuid.uuid4())
    app3_id = str(uuid.uuid4())
    app4_id = str(uuid.uuid4())
    app5_id = str(uuid.uuid4())
    
    store[APPLICATIONS_COLLECTION][app1_id] = {
        "id": app1_id,
        "app_code": "APP-001",
        "name": "Customer Portal",
        "description": "Main customer-facing web application",
        "migration_pattern": "replatform",
        "status": "completed",
        "criticality": "critical",
        "current_infrastructure": "On-premises VMware cluster",
        "target_infrastructure": "AWS ECS Fargate",
        "estimated_downtime_minutes": 120,
        "actual_downtime_minutes": 95,
        "dependencies": "Authentication Service, Database Cluster",
        "wave_id": wave1_id,
        "created_at": now,
        "updated_at": now,
    }
    
    store[APPLICATIONS_COLLECTION][app2_id] = {
        "id": app2_id,
        "app_code": "APP-002",
        "name": "Order Management System",
        "description": "Backend order processing and fulfillment",
        "migration_pattern": "refactor",
        "status": "in_progress",
        "criticality": "high",
        "current_infrastructure": "Physical servers in DC1",
        "target_infrastructure": "AWS Lambda + DynamoDB",
        "estimated_downtime_minutes": 60,
        "actual_downtime_minutes": None,
        "dependencies": "Inventory Service, Payment Gateway",
        "wave_id": wave2_id,
        "created_at": now,
        "updated_at": now,
    }
    
    store[APPLICATIONS_COLLECTION][app3_id] = {
        "id": app3_id,
        "app_code": "APP-003",
        "name": "HR Self-Service Portal",
        "description": "Internal HR management application",
        "migration_pattern": "rehost",
        "status": "pending",
        "criticality": "medium",
        "current_infrastructure": "Legacy Windows Server 2012",
        "target_infrastructure": "AWS EC2 instances",
        "estimated_downtime_minutes": 30,
        "actual_downtime_minutes": None,
        "dependencies": "Active Directory, Email Service",
        "wave_id": wave2_id,
        "created_at": now,
        "updated_at": now,
    }
    
    store[APPLICATIONS_COLLECTION][app4_id] = {
        "id": app4_id,
        "app_code": "APP-004",
        "name": "Data Warehouse",
        "description": "Enterprise data warehouse for reporting",
        "migration_pattern": "refactor",
        "status": "pending",
        "criticality": "high",
        "current_infrastructure": "Oracle Exadata",
        "target_infrastructure": "AWS Redshift Serverless",
        "estimated_downtime_minutes": 240,
        "actual_downtime_minutes": None,
        "dependencies": "ETL Pipeline, BI Platform",
        "wave_id": wave3_id,
        "created_at": now,
        "updated_at": now,
    }
    
    store[APPLICATIONS_COLLECTION][app5_id] = {
        "id": app5_id,
        "app_code": "APP-005",
        "name": "Legacy Monitoring Tool",
        "description": "Old infrastructure monitoring system",
        "migration_pattern": "rehost",
        "status": "failed",
        "criticality": "low",
        "current_infrastructure": "Single physical server",
        "target_infrastructure": "AWS EC2 t3.medium",
        "estimated_downtime_minutes": 15,
        "actual_downtime_minutes": None,
        "dependencies": None,
        "wave_id": wave1_id,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create executions
    exe1_id = str(uuid.uuid4())
    exe2_id = str(uuid.uuid4())
    exe3_id = str(uuid.uuid4())
    exe4_id = str(uuid.uuid4())
    
    store[EXECUTIONS_COLLECTION][exe1_id] = {
        "id": exe1_id,
        "execution_number": "EXE-001",
        "application_id": app1_id,
        "wave_id": wave1_id,
        "status": "completed",
        "scheduled_start": now - timedelta(days=45),
        "actual_start": now - timedelta(days=45),
        "actual_end": now - timedelta(days=45) + timedelta(hours=2),
        "downtime_minutes": 95,
        "rollback_performed": False,
        "validation_passed": True,
        "notes": "Migration completed successfully with minimal issues",
        "configuration_doc_url": "https://docs.example.com/migrations/app-001",
        "created_at": now,
        "updated_at": now,
    }
    
    store[EXECUTIONS_COLLECTION][exe2_id] = {
        "id": exe2_id,
        "execution_number": "EXE-002",
        "application_id": app2_id,
        "wave_id": wave2_id,
        "status": "running",
        "scheduled_start": now - timedelta(hours=2),
        "actual_start": now - timedelta(hours=1),
        "actual_end": None,
        "downtime_minutes": None,
        "rollback_performed": False,
        "validation_passed": None,
        "notes": "Currently migrating order processing components",
        "configuration_doc_url": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[EXECUTIONS_COLLECTION][exe3_id] = {
        "id": exe3_id,
        "execution_number": "EXE-003",
        "application_id": app5_id,
        "wave_id": wave1_id,
        "status": "failed",
        "scheduled_start": now - timedelta(days=50),
        "actual_start": now - timedelta(days=50),
        "actual_end": now - timedelta(days=50) + timedelta(minutes=45),
        "downtime_minutes": 45,
        "rollback_performed": True,
        "validation_passed": False,
        "notes": "Migration failed due to incompatible monitoring agent version",
        "configuration_doc_url": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[EXECUTIONS_COLLECTION][exe4_id] = {
        "id": exe4_id,
        "execution_number": "EXE-004",
        "application_id": app3_id,
        "wave_id": wave2_id,
        "status": "scheduled",
        "scheduled_start": now + timedelta(days=7),
        "actual_start": None,
        "actual_end": None,
        "downtime_minutes": None,
        "rollback_performed": False,
        "validation_passed": None,
        "notes": "Scheduled for next maintenance window",
        "configuration_doc_url": None,
        "created_at": now,
        "updated_at": now,
    }