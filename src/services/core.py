import uuid
from datetime import datetime, date
from typing import Any, Optional, Union

from src.schemas import (
    ServiceCreate, ServiceUpdate,
    DeploymentCreate,
    HealthCheckCreate,
)

_SERVICES = "services"
_DEPLOYMENTS = "deployments"
_HEALTH_CHECKS = "health_checks"


# Service Functions
def create_service(store: dict[str, Any], data: ServiceCreate) -> Optional[dict]:
    # Validate name uniqueness
    for service in store[_SERVICES].values():
        if service["name"].lower() == data.name.lower():
            return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    availability_zones = data.availability_zones if data.availability_zones else ["us-east-1a", "us-east-1b", "us-east-1c"]

    record = {
        "id": record_id,
        "name": data.name,
        "cluster_arn": data.cluster_arn,
        "task_definition_arn": data.task_definition_arn,
        "desired_count": data.desired_count,
        "running_count": 0,
        "min_tasks": data.min_tasks,
        "max_tasks": data.max_tasks,
        "cpu_threshold": data.cpu_threshold,
        "memory_threshold": data.memory_threshold,
        "health_check_path": data.health_check_path,
        "port": data.port,
        "status": "stopped",
        "availability_zones": availability_zones,
        "last_deployment_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_SERVICES][record_id] = record
    return record


def get_service(store: dict[str, Any], service_id: str) -> Optional[dict]:
    return store[_SERVICES].get(service_id)


def get_services(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    availability_zone: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_SERVICES].values())

    # Filter by search (name)
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by availability_zone
    if availability_zone:
        items = [i for i in items if availability_zone in i.get("availability_zones", [])]

    # Sort
    reverse = (order == "desc")
    if sort_by == "task_count":
        items.sort(key=lambda i: i.get("desired_count", 0), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_service(store: dict[str, Any], service_id: str, data: ServiceUpdate) -> Optional[Union[dict, str]]:
    record = store[_SERVICES].get(service_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # Validate min_tasks <= max_tasks
    new_min = update_data.get("min_tasks", record["min_tasks"])
    new_max = update_data.get("max_tasks", record["max_tasks"])
    if new_min > new_max:
        return "validation_error"

    for field, value in update_data.items():
        record[field] = value

    record["updated_at"] = datetime.utcnow()
    return record


def delete_service(store: dict[str, Any], service_id: str) -> bool:
    if service_id not in store[_SERVICES]:
        return False

    # Cascade delete deployments
    deployments_to_delete = [
        d_id for d_id, d in store[_DEPLOYMENTS].items()
        if d.get("service_id") == service_id
    ]
    for d_id in deployments_to_delete:
        del store[_DEPLOYMENTS][d_id]

    # Cascade delete health checks
    health_checks_to_delete = [
        h_id for h_id, h in store[_HEALTH_CHECKS].items()
        if h.get("service_id") == service_id
    ]
    for h_id in health_checks_to_delete:
        del store[_HEALTH_CHECKS][h_id]

    del store[_SERVICES][service_id]
    return True


# Deployment Functions
def create_deployment(store: dict[str, Any], data: DeploymentCreate) -> Union[dict, str]:
    # Verify service exists
    service = store[_SERVICES].get(data.service_id)
    if not service:
        return "service_not_found"

    # Validate canary_weight for canary deployments
    if data.deployment_type == "canary" and data.canary_weight is None:
        return "canary_weight_required"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    canary_weight = data.canary_weight if data.deployment_type == "canary" else None

    record = {
        "id": record_id,
        "service_id": data.service_id,
        "service_name": service["name"],
        "image_tag": data.image_tag,
        "deployment_type": data.deployment_type,
        "canary_weight": canary_weight,
        "status": "pending",
        "description": data.description,
        "error_rate": None,
        "latency_p99_ms": None,
        "started_at": None,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_DEPLOYMENTS][record_id] = record

    # Update service last_deployment_at
    service["last_deployment_at"] = now
    service["updated_at"] = now

    return record


def get_deployment(store: dict[str, Any], deployment_id: str) -> Optional[dict]:
    deployment = store[_DEPLOYMENTS].get(deployment_id)
    if deployment:
        service = store[_SERVICES].get(deployment["service_id"])
        deployment["service_name"] = service["name"] if service else "Unknown"
    return deployment


def get_deployments(
    store: dict[str, Any],
    service_id: Optional[str] = None,
    status: Optional[str] = None,
    deployment_type: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_DEPLOYMENTS].values())

    # Add service_name to each item
    for item in items:
        service = store[_SERVICES].get(item["service_id"])
        item["service_name"] = service["name"] if service else "Unknown"

    # Filter by service_id
    if service_id:
        items = [i for i in items if i.get("service_id") == service_id]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by deployment_type
    if deployment_type:
        items = [i for i in items if i.get("deployment_type") == deployment_type]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def rollback_deployment(store: dict[str, Any], deployment_id: str) -> Optional[Union[dict, str]]:
    deployment = store[_DEPLOYMENTS].get(deployment_id)
    if not deployment:
        return None

    valid_statuses = ["canary", "stable", "in_progress"]
    if deployment["status"] not in valid_statuses:
        return "invalid_status"

    now = datetime.utcnow()
    deployment["status"] = "rolled_back"
    deployment["completed_at"] = now
    deployment["updated_at"] = now

    # Add service_name
    service = store[_SERVICES].get(deployment["service_id"])
    deployment["service_name"] = service["name"] if service else "Unknown"

    return deployment


def promote_deployment(store: dict[str, Any], deployment_id: str) -> Optional[Union[dict, str]]:
    deployment = store[_DEPLOYMENTS].get(deployment_id)
    if not deployment:
        return None

    if deployment["status"] != "canary":
        return "invalid_status"

    now = datetime.utcnow()
    deployment["status"] = "stable"
    deployment["canary_weight"] = None
    deployment["completed_at"] = now
    deployment["updated_at"] = now

    # Add service_name
    service = store[_SERVICES].get(deployment["service_id"])
    deployment["service_name"] = service["name"] if service else "Unknown"

    return deployment


# Health Check Functions
def create_health_check(store: dict[str, Any], data: HealthCheckCreate) -> Union[dict, str]:
    # Verify service exists
    service = store[_SERVICES].get(data.service_id)
    if not service:
        return "service_not_found"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    record = {
        "id": record_id,
        "service_id": data.service_id,
        "service_name": service["name"],
        "status": data.status,
        "response_time_ms": data.response_time_ms,
        "http_status_code": data.http_status_code,
        "error_message": data.error_message,
        "checked_at": now,
        "created_at": now,
    }
    store[_HEALTH_CHECKS][record_id] = record
    return record


def get_health_check(store: dict[str, Any], health_check_id: str) -> Optional[dict]:
    health_check = store[_HEALTH_CHECKS].get(health_check_id)
    if health_check:
        service = store[_SERVICES].get(health_check["service_id"])
        health_check["service_name"] = service["name"] if service else "Unknown"
    return health_check


def get_health_checks(
    store: dict[str, Any],
    service_id: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "checked_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_HEALTH_CHECKS].values())

    # Add service_name to each item
    for item in items:
        service = store[_SERVICES].get(item["service_id"])
        item["service_name"] = service["name"] if service else "Unknown"

    # Filter by service_id
    if service_id:
        items = [i for i in items if i.get("service_id") == service_id]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def delete_health_check(store: dict[str, Any], health_check_id: str) -> bool:
    if health_check_id not in store[_HEALTH_CHECKS]:
        return False
    del store[_HEALTH_CHECKS][health_check_id]
    return True


# Dashboard Stats Function
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    services = list(store[_SERVICES].values())
    deployments = list(store[_DEPLOYMENTS].values())
    health_checks = list(store[_HEALTH_CHECKS].values())

    total_services = len(services)
    running_services = sum(1 for s in services if s.get("status") == "running")

    # Deployments today
    today = date.today()
    deployments_today = [
        d for d in deployments
        if d.get("created_at") and d["created_at"].date() == today
    ]
    total_deployments_today = len(deployments_today)
    failed_deployments_today = sum(1 for d in deployments_today if d.get("status") == "failed")

    # Active canary deployments
    active_canary_deployments = sum(1 for d in deployments if d.get("status") == "canary")

    # Healthy/unhealthy services based on latest health check per service
    latest_health_by_service = {}
    for hc in health_checks:
        sid = hc.get("service_id")
        if sid not in latest_health_by_service:
            latest_health_by_service[sid] = hc
        elif hc.get("checked_at", datetime.min) > latest_health_by_service[sid].get("checked_at", datetime.min):
            latest_health_by_service[sid] = hc

    healthy_services = sum(1 for hc in latest_health_by_service.values() if hc.get("status") == "healthy")
    unhealthy_services = sum(1 for hc in latest_health_by_service.values() if hc.get("status") == "unhealthy")

    return {
        "total_services": total_services,
        "running_services": running_services,
        "total_deployments_today": total_deployments_today,
        "failed_deployments_today": failed_deployments_today,
        "healthy_services": healthy_services,
        "unhealthy_services": unhealthy_services,
        "active_canary_deployments": active_canary_deployments,
    }


# Seed Data Function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()

    if store[_SERVICES]:
        return  # Already seeded

    from src.schemas import ServiceCreate, DeploymentCreate, HealthCheckCreate
    from datetime import timedelta

    # Create sample services
    service1_data = ServiceCreate(
        name="api-gateway",
        cluster_arn="arn:aws:ecs:us-east-1:123456789012:cluster/production",
        task_definition_arn="arn:aws:ecs:us-east-1:123456789012:task-definition/api-gateway:15",
        desired_count=3,
        min_tasks=2,
        max_tasks=10,
        cpu_threshold=70,
        memory_threshold=80,
        health_check_path="/health",
        port=8080,
        availability_zones=["us-east-1a", "us-east-1b"],
    )
    service1 = create_service(store, service1_data)
    # Set to running
    store[_SERVICES][service1["id"]]["status"] = "running"
    store[_SERVICES][service1["id"]]["running_count"] = 3

    service2_data = ServiceCreate(
        name="auth-service",
        cluster_arn="arn:aws:ecs:us-east-1:123456789012:cluster/production",
        task_definition_arn="arn:aws:ecs:us-east-1:123456789012:task-definition/auth-service:8",
        desired_count=2,
        min_tasks=2,
        max_tasks=6,
        cpu_threshold=65,
        memory_threshold=75,
        health_check_path="/api/health",
        port=3000,
        availability_zones=["us-east-1a", "us-east-1b", "us-east-1c"],
    )
    service2 = create_service(store, service2_data)
    store[_SERVICES][service2["id"]]["status"] = "running"
    store[_SERVICES][service2["id"]]["running_count"] = 2

    service3_data = ServiceCreate(
        name="payment-processor",
        cluster_arn="arn:aws:ecs:us-east-1:123456789012:cluster/production",
        task_definition_arn="arn:aws:ecs:us-east-1:123456789012:task-definition/payment-processor:12",
        desired_count=4,
        min_tasks=3,
        max_tasks=12,
        cpu_threshold=60,
        memory_threshold=70,
        health_check_path="/healthz",
        port=8443,
        availability_zones=["us-east-1a", "us-east-1c"],
    )
    service3 = create_service(store, service3_data)
    store[_SERVICES][service3["id"]]["status"] = "deploying"
    store[_SERVICES][service3["id"]]["running_count"] = 3

    service4_data = ServiceCreate(
        name="notification-worker",
        cluster_arn="arn:aws:ecs:us-east-1:123456789012:cluster/production",
        task_definition_arn="arn:aws:ecs:us-east-1:123456789012:task-definition/notification-worker:5",
        desired_count=2,
        min_tasks=1,
        max_tasks=5,
        cpu_threshold=80,
        memory_threshold=85,
        health_check_path="/health",
        port=9000,
        availability_zones=["us-east-1b"],
    )
    service4 = create_service(store, service4_data)
    store[_SERVICES][service4["id"]]["status"] = "stopped"
    store[_SERVICES][service4["id"]]["running_count"] = 0

    # Create sample deployments
    now = datetime.utcnow()

    deployment1_data = DeploymentCreate(
        service_id=service1["id"],
        image_tag="v2.5.0",
        deployment_type="standard",
        description="Upgraded API gateway to v2.5.0 with performance improvements",
    )
    deployment1 = create_deployment(store, deployment1_data)
    store[_DEPLOYMENTS][deployment1["id"]]["status"] = "stable"
    store[_DEPLOYMENTS][deployment1["id"]]["started_at"] = now - timedelta(hours=2)
    store[_DEPLOYMENTS][deployment1["id"]]["completed_at"] = now - timedelta(hours=1, minutes=45)

    deployment2_data = DeploymentCreate(
        service_id=service2["id"],
        image_tag="v1.8.3",
        deployment_type="canary",
        canary_weight=15,
        description="Testing new OAuth2 flow with canary deployment",
    )
    deployment2 = create_deployment(store, deployment2_data)
    store[_DEPLOYMENTS][deployment2["id"]]["status"] = "canary"
    store[_DEPLOYMENTS][deployment2["id"]]["started_at"] = now - timedelta(minutes=30)
    store[_DEPLOYMENTS][deployment2["id"]]["error_rate"] = 0.0012
    store[_DEPLOYMENTS][deployment2["id"]]["latency_p99_ms"] = 145

    deployment3_data = DeploymentCreate(
        service_id=service3["id"],
        image_tag="v3.2.1",
        deployment_type="blue_green",
        description="Major update to payment processing engine",
    )
    deployment3 = create_deployment(store, deployment3_data)
    store[_DEPLOYMENTS][deployment3["id"]]["status"] = "in_progress"
    store[_DEPLOYMENTS][deployment3["id"]]["started_at"] = now - timedelta(minutes=10)

    deployment4_data = DeploymentCreate(
        service_id=service1["id"],
        image_tag="v2.4.9",
        deployment_type="standard",
        description="Previous stable release",
    )
    deployment4 = create_deployment(store, deployment4_data)
    store[_DEPLOYMENTS][deployment4["id"]]["status"] = "rolled_back"
    store[_DEPLOYMENTS][deployment4["id"]]["started_at"] = now - timedelta(days=1)
    store[_DEPLOYMENTS][deployment4["id"]]["completed_at"] = now - timedelta(days=1) + timedelta(minutes=15)
    store[_DEPLOYMENTS][deployment4["id"]]["created_at"] = now - timedelta(days=1)

    # Create sample health checks
    health1_data = HealthCheckCreate(
        service_id=service1["id"],
        status="healthy",
        response_time_ms=45,
        http_status_code=200,
    )
    create_health_check(store, health1_data)

    health2_data = HealthCheckCreate(
        service_id=service2["id"],
        status="healthy",
        response_time_ms=78,
        http_status_code=200,
    )
    create_health_check(store, health2_data)

    health3_data = HealthCheckCreate(
        service_id=service3["id"],
        status="unhealthy",
        response_time_ms=5200,
        http_status_code=503,
        error_message="Service unavailable during deployment",
    )
    create_health_check(store, health3_data)

    health4_data = HealthCheckCreate(
        service_id=service4["id"],
        status="unknown",
        error_message="Service is stopped",
    )
    create_health_check(store, health4_data)

    health5_data = HealthCheckCreate(
        service_id=service1["id"],
        status="healthy",
        response_time_ms=42,
        http_status_code=200,
    )
    create_health_check(store, health5_data)