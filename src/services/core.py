import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ApplicationCreate, ApplicationUpdate,
    WaveCreate, WaveUpdate,
    DeploymentCreate
)

_APPLICATIONS = "applications"
_WAVES = "waves"
_DEPLOYMENTS = "deployments"


def _get_wave_name(store: dict[str, Any], wave_id: Optional[str]) -> Optional[str]:
    if not wave_id:
        return None
    wave = store[_WAVES].get(wave_id)
    return wave["name"] if wave else None


def _get_application_name(store: dict[str, Any], application_id: str) -> Optional[str]:
    app = store[_APPLICATIONS].get(application_id)
    return app["name"] if app else None


def _get_application_count(store: dict[str, Any], wave_id: str) -> int:
    return sum(1 for app in store[_APPLICATIONS].values() if app.get("wave_id") == wave_id)


def _check_name_unique(store: dict[str, Any], collection: str, name: str, exclude_id: Optional[str] = None) -> bool:
    name_lower = name.lower()
    for record_id, record in store[collection].items():
        if record_id == exclude_id:
            continue
        if record.get("name", "").lower() == name_lower:
            return False
    return True


# Application Functions
def create_application(store: dict[str, Any], data: ApplicationCreate) -> dict:
    if not _check_name_unique(store, _APPLICATIONS, data.name):
        return {"error": "duplicate_name"}
    
    if data.wave_id and data.wave_id not in store[_WAVES]:
        return {"error": "wave_not_found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "ecr_repository": None,
        "helm_chart_path": None,
        "created_at": now,
        "updated_at": now,
    }
    record["wave_name"] = _get_wave_name(store, data.wave_id)
    store[_APPLICATIONS][record_id] = record
    return record


def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store[_APPLICATIONS].get(application_id)
    if not record:
        return None
    record["wave_name"] = _get_wave_name(store, record.get("wave_id"))
    return record


def get_applications(
    store: dict[str, Any],
    search: Optional[str] = None,
    wave_id: Optional[str] = None,
    status: Optional[str] = None,
    criticality: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_APPLICATIONS].values())
    
    # Add wave_name to each item
    for item in items:
        item["wave_name"] = _get_wave_name(store, item.get("wave_id"))
    
    # Search
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "") or "").lower()
        ]
    
    # Filters
    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if criticality:
        items = [i for i in items if i.get("criticality") == criticality]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, datetime):
            return val.isoformat()
        return str(val)
    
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


def update_application(store: dict[str, Any], application_id: str, data: ApplicationUpdate) -> Optional[dict]:
    record = store[_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Verify wave_id if changing
    if "wave_id" in update_data and update_data["wave_id"]:
        if update_data["wave_id"] not in store[_WAVES]:
            return {"error": "wave_not_found"}
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["wave_name"] = _get_wave_name(store, record.get("wave_id"))
    return record


def delete_application(store: dict[str, Any], application_id: str) -> bool:
    if application_id not in store[_APPLICATIONS]:
        return False
    
    # Cascade delete all deployments for this application
    deployment_ids_to_delete = [
        dep_id for dep_id, dep in store[_DEPLOYMENTS].items()
        if dep.get("application_id") == application_id
    ]
    for dep_id in deployment_ids_to_delete:
        del store[_DEPLOYMENTS][dep_id]
    
    del store[_APPLICATIONS][application_id]
    return True


# Wave Functions
def create_wave(store: dict[str, Any], data: WaveCreate) -> dict:
    if not _check_name_unique(store, _WAVES, data.name):
        return {"error": "duplicate_name"}
    
    if data.end_date < data.start_date:
        return {"error": "invalid_dates"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "planned",
        "created_at": now,
        "updated_at": now,
    }
    record["application_count"] = 0
    store[_WAVES][record_id] = record
    return record


def get_wave(store: dict[str, Any], wave_id: str) -> Optional[dict]:
    record = store[_WAVES].get(wave_id)
    if not record:
        return None
    
    # Get applications assigned to this wave
    applications = [
        {**app, "wave_name": record["name"]}
        for app in store[_APPLICATIONS].values()
        if app.get("wave_id") == wave_id
    ]
    
    result = {**record}
    result["applications"] = applications
    result["application_count"] = len(applications)
    return result


def get_waves(
    store: dict[str, Any],
    status: Optional[str] = None,
    sort_by: str = "start_date",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_WAVES].values())
    
    # Add application_count to each item
    for item in items:
        item["application_count"] = _get_application_count(store, item["id"])
    
    # Filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, (datetime, date)):
            return val.isoformat() if hasattr(val, 'isoformat') else str(val)
        return str(val)
    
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


def update_wave(store: dict[str, Any], wave_id: str, data: WaveUpdate) -> Optional[dict]:
    record = store[_WAVES].get(wave_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check date validity
    start_date = update_data.get("start_date", record.get("start_date"))
    end_date = update_data.get("end_date", record.get("end_date"))
    if end_date < start_date:
        return {"error": "invalid_dates"}
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["application_count"] = _get_application_count(store, wave_id)
    return record


def delete_wave(store: dict[str, Any], wave_id: str) -> Optional[Any]:
    if wave_id not in store[_WAVES]:
        return None
    
    # Check if any applications are assigned to this wave
    app_count = _get_application_count(store, wave_id)
    if app_count > 0:
        return {"error": "has_applications"}
    
    del store[_WAVES][wave_id]
    return True


# Deployment Functions
def create_deployment(store: dict[str, Any], data: DeploymentCreate) -> dict:
    if data.application_id not in store[_APPLICATIONS]:
        return {"error": "application_not_found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "pipeline_execution_id": None,
        "build_logs_url": None,
        "started_at": now,
        "completed_at": None,
        "error_message": None,
        "created_at": now,
        "updated_at": now,
    }
    record["application_name"] = _get_application_name(store, data.application_id)
    store[_DEPLOYMENTS][record_id] = record
    return record


def get_deployment(store: dict[str, Any], deployment_id: str) -> Optional[dict]:
    record = store[_DEPLOYMENTS].get(deployment_id)
    if not record:
        return None
    record["application_name"] = _get_application_name(store, record.get("application_id"))
    return record


def get_deployments(
    store: dict[str, Any],
    application_id: Optional[str] = None,
    status: Optional[str] = None,
    environment: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_DEPLOYMENTS].values())
    
    # Add application_name to each item
    for item in items:
        item["application_name"] = _get_application_name(store, item.get("application_id"))
    
    # Filters
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if environment:
        items = [i for i in items if i.get("environment") == environment]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, datetime):
            return val.isoformat()
        return str(val)
    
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


def rollback_deployment(store: dict[str, Any], deployment_id: str) -> Optional[Any]:
    record = store[_DEPLOYMENTS].get(deployment_id)
    if not record:
        return None
    
    # Only allow rollback for terminal states
    if record.get("status") not in ["succeeded", "failed"]:
        return {"error": "invalid_state"}
    
    record["status"] = "rolled_back"
    record["updated_at"] = datetime.utcnow()
    record["application_name"] = _get_application_name(store, record.get("application_id"))
    return record


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    applications = list(store[_APPLICATIONS].values())
    waves = list(store[_WAVES].values())
    deployments = list(store[_DEPLOYMENTS].values())
    
    # Application stats
    total_applications = len(applications)
    migrated_applications = sum(1 for a in applications if a.get("status") == "migrated")
    in_progress_applications = sum(1 for a in applications if a.get("status") == "in_progress")
    pending_applications = sum(1 for a in applications if a.get("status") == "pending")
    failed_applications = sum(1 for a in applications if a.get("status") == "failed")
    
    # Wave stats
    total_waves = len(waves)
    active_waves = sum(1 for w in waves if w.get("status") == "in_progress")
    completed_waves = sum(1 for w in waves if w.get("status") == "completed")
    
    # Deployment stats
    total_deployments = len(deployments)
    successful_deployments = sum(1 for d in deployments if d.get("status") == "succeeded")
    failed_deployments = sum(1 for d in deployments if d.get("status") == "failed")
    
    # Recent deployments (5 most recent)
    sorted_deployments = sorted(
        deployments,
        key=lambda d: d.get("created_at") or datetime.min,
        reverse=True
    )[:5]
    
    for dep in sorted_deployments:
        dep["application_name"] = _get_application_name(store, dep.get("application_id"))
    
    return {
        "total_applications": total_applications,
        "migrated_applications": migrated_applications,
        "in_progress_applications": in_progress_applications,
        "pending_applications": pending_applications,
        "failed_applications": failed_applications,
        "total_waves": total_waves,
        "active_waves": active_waves,
        "completed_waves": completed_waves,
        "total_deployments": total_deployments,
        "successful_deployments": successful_deployments,
        "failed_deployments": failed_deployments,
        "recent_deployments": sorted_deployments,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    if store[_WAVES]:
        return  # Already seeded
    
    # Create waves
    wave1_data = WaveCreate(
        name="Wave 1 - Core Services",
        description="Migration of core backend services to EKS",
        start_date=date.today(),
        end_date=date.today() + timedelta(days=30),
    )
    wave1 = create_wave(store, wave1_data)
    
    wave2_data = WaveCreate(
        name="Wave 2 - Frontend Apps",
        description="Migration of frontend applications and BFFs",
        start_date=date.today() + timedelta(days=31),
        end_date=date.today() + timedelta(days=60),
    )
    wave2 = create_wave(store, wave2_data)
    
    wave3_data = WaveCreate(
        name="Wave 3 - Data Services",
        description="Migration of data processing and analytics services",
        start_date=date.today() + timedelta(days=61),
        end_date=date.today() + timedelta(days=90),
    )
    wave3 = create_wave(store, wave3_data)
    
    # Update wave1 to in_progress
    update_wave(store, wave1["id"], WaveUpdate(status="in_progress"))
    
    # Create applications
    app1_data = ApplicationCreate(
        name="User Authentication Service",
        description="OAuth2/OIDC authentication service handling user sessions",
        criticality="critical",
        source_environment="on-premise-dc1",
        repository_url="https://github.com/company/auth-service",
        wave_id=wave1["id"],
        team_owner="Platform Team",
        tech_stack="Java Spring Boot",
    )
    app1 = create_application(store, app1_data)
    update_application(store, app1["id"], ApplicationUpdate(
        status="in_progress",
        ecr_repository="123456789.dkr.ecr.us-east-1.amazonaws.com/auth-service",
        helm_chart_path="charts/auth-service",
    ))
    
    app2_data = ApplicationCreate(
        name="Payment Gateway",
        description="Payment processing and transaction management service",
        criticality="critical",
        source_environment="on-premise-dc1",
        repository_url="https://github.com/company/payment-gateway",
        wave_id=wave1["id"],
        team_owner="Payments Team",
        tech_stack="Python FastAPI",
    )
    app2 = create_application(store, app2_data)
    update_application(store, app2["id"], ApplicationUpdate(status="migrated"))
    
    app3_data = ApplicationCreate(
        name="Customer Portal",
        description="React-based customer self-service portal",
        criticality="high",
        source_environment="on-premise-dc2",
        repository_url="https://github.com/company/customer-portal",
        wave_id=wave2["id"],
        team_owner="Frontend Team",
        tech_stack="React TypeScript",
    )
    create_application(store, app3_data)
    
    app4_data = ApplicationCreate(
        name="Analytics Dashboard",
        description="Internal analytics and reporting dashboard",
        criticality="medium",
        source_environment="on-premise-dc2",
        repository_url="https://github.com/company/analytics-dashboard",
        wave_id=wave3["id"],
        team_owner="Data Team",
        tech_stack="Python Dash",
    )
    create_application(store, app4_data)
    
    app5_data = ApplicationCreate(
        name="Legacy Inventory System",
        description="Inventory management system pending modernization",
        criticality="low",
        source_environment="on-premise-dc1",
        team_owner="Operations Team",
        tech_stack="Java EE",
    )
    create_application(store, app5_data)
    
    # Create deployments
    dep1_data = DeploymentCreate(
        application_id=app1["id"],
        environment="staging",
        image_tag="v1.2.3",
        commit_sha="abc123def456789012345678901234567890",
        deployment_strategy="blue_green",
    )
    dep1 = create_deployment(store, dep1_data)
    store[_DEPLOYMENTS][dep1["id"]]["status"] = "succeeded"
    store[_DEPLOYMENTS][dep1["id"]]["completed_at"] = datetime.utcnow()
    
    dep2_data = DeploymentCreate(
        application_id=app1["id"],
        environment="production",
        image_tag="v1.2.3",
        commit_sha="abc123def456789012345678901234567890",
        deployment_strategy="canary",
    )
    dep2 = create_deployment(store, dep2_data)
    store[_DEPLOYMENTS][dep2["id"]]["status"] = "deploying"
    
    dep3_data = DeploymentCreate(
        application_id=app2["id"],
        environment="production",
        image_tag="v2.0.0",
        commit_sha="def456abc789012345678901234567890123",
        deployment_strategy="rolling",
    )
    dep3 = create_deployment(store, dep3_data)
    store[_DEPLOYMENTS][dep3["id"]]["status"] = "succeeded"
    store[_DEPLOYMENTS][dep3["id"]]["completed_at"] = datetime.utcnow()
    
    dep4_data = DeploymentCreate(
        application_id=app2["id"],
        environment="dev",
        image_tag="v2.1.0-beta",
        commit_sha="789abc012def345678901234567890123456",
        deployment_strategy="rolling",
    )
    dep4 = create_deployment(store, dep4_data)
    store[_DEPLOYMENTS][dep4["id"]]["status"] = "failed"
    store[_DEPLOYMENTS][dep4["id"]]["error_message"] = "Health check failed after deployment"
    store[_DEPLOYMENTS][dep4["id"]]["completed_at"] = datetime.utcnow()