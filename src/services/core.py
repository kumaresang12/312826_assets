import uuid
import random
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    MigrationTaskCreate, MigrationTaskUpdate,
    InfrastructureComponentCreate, InfrastructureComponentUpdate,
    ValidationCheckCreate, ValidationCheckUpdate,
    TasksByStatus, TasksByPhase, ComponentsByStatus, ValidationSummary, DashboardSummary
)
from src.database import get_store

_MIGRATION_TASKS = "migration_tasks"
_INFRASTRUCTURE_COMPONENTS = "infrastructure_components"
_VALIDATION_CHECKS = "validation_checks"


def _next_task_number(store: dict[str, Any]) -> str:
    count = len(store[_MIGRATION_TASKS])
    return f"MIG-{count + 1:03d}"


def _compute_is_overdue(task: dict) -> bool:
    if task.get("status") in ("completed", "failed"):
        return False
    due_date = task.get("due_date")
    if due_date is None:
        return False
    if isinstance(due_date, str):
        due_date = date.fromisoformat(due_date)
    return due_date < date.today()


def _enrich_task(task: dict) -> dict:
    enriched = dict(task)
    enriched["is_overdue"] = _compute_is_overdue(task)
    return enriched


# Migration Task CRUD
def create_migration_task(store: dict[str, Any], data: MigrationTaskCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "task_number": _next_task_number(store),
        **data.model_dump(),
        "status": "pending",
        "actual_hours": None,
        "completion_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_MIGRATION_TASKS][record_id] = record
    return _enrich_task(record)


def get_migration_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store[_MIGRATION_TASKS].get(task_id)
    if task is None:
        return None
    return _enrich_task(task)


def get_migration_tasks(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    phase: str = None,
    priority: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_MIGRATION_TASKS].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    if status:
        items = [i for i in items if i.get("status") == status]

    if phase:
        items = [i for i in items if i.get("phase") == phase]

    if priority:
        items = [i for i in items if i.get("priority") == priority]

    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, datetime):
            return val.isoformat()
        if isinstance(val, date):
            return val.isoformat()
        return str(val)

    reverse = (order == "desc")
    items.sort(key=sort_key, reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    enriched = [_enrich_task(t) for t in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_migration_task(store: dict[str, Any], task_id: str, data: MigrationTaskUpdate) -> Optional[dict]:
    record = store[_MIGRATION_TASKS].get(task_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "task_number":
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_task(record)


def delete_migration_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[_MIGRATION_TASKS]:
        return False
    del store[_MIGRATION_TASKS][task_id]
    checks_to_delete = [
        cid for cid, c in store[_VALIDATION_CHECKS].items()
        if c.get("migration_task_id") == task_id
    ]
    for cid in checks_to_delete:
        del store[_VALIDATION_CHECKS][cid]
    return True


# Infrastructure Component CRUD
def create_infrastructure_component(store: dict[str, Any], data: InfrastructureComponentCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    data_dict = data.model_dump()
    if data_dict.get("region") is None:
        data_dict["region"] = "us-east-1"
    record = {
        "id": record_id,
        **data_dict,
        "status": "planned",
        "resource_arn": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_INFRASTRUCTURE_COMPONENTS][record_id] = record
    return record


def get_infrastructure_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    return store[_INFRASTRUCTURE_COMPONENTS].get(component_id)


def get_infrastructure_components(
    store: dict[str, Any],
    search: str = None,
    component_type: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_INFRASTRUCTURE_COMPONENTS].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    if component_type:
        items = [i for i in items if i.get("component_type") == component_type]

    if status:
        items = [i for i in items if i.get("status") == status]

    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, datetime):
            return val.isoformat()
        return str(val)

    reverse = (order == "desc")
    items.sort(key=sort_key, reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_infrastructure_component(store: dict[str, Any], component_id: str, data: InfrastructureComponentUpdate) -> Optional[dict]:
    record = store[_INFRASTRUCTURE_COMPONENTS].get(component_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_infrastructure_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[_INFRASTRUCTURE_COMPONENTS]:
        return False
    del store[_INFRASTRUCTURE_COMPONENTS][component_id]
    return True


# Validation Check CRUD
def create_validation_check(store: dict[str, Any], data: ValidationCheckCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    task = store[_MIGRATION_TASKS].get(data.migration_task_id)
    task_name = task.get("name") if task else None
    record = {
        "id": record_id,
        **data.model_dump(),
        "result": "pending",
        "actual_result": None,
        "error_message": None,
        "executed_at": None,
        "migration_task_name": task_name,
        "created_at": now,
        "updated_at": now,
    }
    store[_VALIDATION_CHECKS][record_id] = record
    return record


def get_validation_check(store: dict[str, Any], check_id: str) -> Optional[dict]:
    check = store[_VALIDATION_CHECKS].get(check_id)
    if check is None:
        return None
    task = store[_MIGRATION_TASKS].get(check.get("migration_task_id"))
    check["migration_task_name"] = task.get("name") if task else None
    return check


def get_validation_checks(
    store: dict[str, Any],
    search: str = None,
    check_type: str = None,
    result: str = None,
    migration_task_id: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_VALIDATION_CHECKS].values())

    for item in items:
        task = store[_MIGRATION_TASKS].get(item.get("migration_task_id"))
        item["migration_task_name"] = task.get("name") if task else None

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    if check_type:
        items = [i for i in items if i.get("check_type") == check_type]

    if result:
        items = [i for i in items if i.get("result") == result]

    if migration_task_id:
        items = [i for i in items if i.get("migration_task_id") == migration_task_id]

    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, datetime):
            return val.isoformat()
        return str(val)

    reverse = (order == "desc")
    items.sort(key=sort_key, reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_validation_check(store: dict[str, Any], check_id: str, data: ValidationCheckUpdate) -> Optional[dict]:
    record = store[_VALIDATION_CHECKS].get(check_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    task = store[_MIGRATION_TASKS].get(record.get("migration_task_id"))
    record["migration_task_name"] = task.get("name") if task else None
    return record


def delete_validation_check(store: dict[str, Any], check_id: str) -> bool:
    if check_id not in store[_VALIDATION_CHECKS]:
        return False
    del store[_VALIDATION_CHECKS][check_id]
    return True


def execute_validation_check(store: dict[str, Any], check_id: str) -> Optional[dict]:
    record = store[_VALIDATION_CHECKS].get(check_id)
    if not record:
        return None
    now = datetime.utcnow()
    record["executed_at"] = now
    record["updated_at"] = now
    result_choices = ["passed", "failed", "warning"]
    chosen_result = random.choice(result_choices)
    record["result"] = chosen_result
    if chosen_result == "passed":
        record["actual_result"] = record.get("expected_result") or "Check passed successfully"
        record["error_message"] = None
    elif chosen_result == "failed":
        record["actual_result"] = "Check failed"
        record["error_message"] = "Simulated failure during validation check execution"
    else:
        record["actual_result"] = "Check completed with warnings"
        record["error_message"] = "Simulated warning: minor issues detected"
    task = store[_MIGRATION_TASKS].get(record.get("migration_task_id"))
    record["migration_task_name"] = task.get("name") if task else None
    return record


# Dashboard
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    tasks = list(store[_MIGRATION_TASKS].values())
    components = list(store[_INFRASTRUCTURE_COMPONENTS].values())
    checks = list(store[_VALIDATION_CHECKS].values())

    tasks_by_status = {"pending": 0, "in_progress": 0, "completed": 0, "failed": 0, "blocked": 0}
    tasks_by_phase = {"security_hardening": 0, "operational_readiness": 0, "dependency_decoupling": 0, "production_cutover": 0}
    overdue_count = 0
    for task in tasks:
        status = task.get("status", "pending")
        if status in tasks_by_status:
            tasks_by_status[status] += 1
        phase = task.get("phase")
        if phase in tasks_by_phase:
            tasks_by_phase[phase] += 1
        if _compute_is_overdue(task):
            overdue_count += 1

    components_by_status = {"planned": 0, "provisioning": 0, "active": 0, "degraded": 0, "decommissioned": 0}
    total_monthly_cost = 0.0
    for component in components:
        status = component.get("status", "planned")
        if status in components_by_status:
            components_by_status[status] += 1
        cost = component.get("monthly_cost")
        if cost is not None:
            total_monthly_cost += cost

    validation_summary = {"total_checks": len(checks), "passed": 0, "failed": 0, "warning": 0, "pending": 0}
    for check in checks:
        result = check.get("result", "pending")
        if result in validation_summary:
            validation_summary[result] += 1

    return {
        "total_tasks": len(tasks),
        "tasks_by_status": TasksByStatus(**tasks_by_status),
        "tasks_by_phase": TasksByPhase(**tasks_by_phase),
        "total_components": len(components),
        "components_by_status": ComponentsByStatus(**components_by_status),
        "total_monthly_cost": total_monthly_cost,
        "validation_summary": ValidationSummary(**validation_summary),
        "overdue_tasks_count": overdue_count
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_MIGRATION_TASKS]:
        return

    today = date.today()

    task1 = create_migration_task(store, MigrationTaskCreate(
        name="Enable VPC Flow Logs",
        description="Configure VPC flow logs for all production subnets to capture network traffic metadata",
        phase="security_hardening",
        priority="high",
        assigned_to="Security Team",
        due_date=today + timedelta(days=7),
        estimated_hours=16.0
    ))

    task2 = create_migration_task(store, MigrationTaskCreate(
        name="Configure CloudWatch Alarms",
        description="Set up comprehensive CloudWatch alarms for critical application metrics and resource utilization",
        phase="operational_readiness",
        priority="critical",
        assigned_to="DevOps Team",
        due_date=today + timedelta(days=14),
        estimated_hours=24.0
    ))

    task3 = create_migration_task(store, MigrationTaskCreate(
        name="Migrate Legacy Database Connections",
        description="Update application configuration to use new RDS endpoints and deprecate on-premises database connections",
        phase="dependency_decoupling",
        priority="critical",
        assigned_to="Database Team",
        due_date=today + timedelta(days=21),
        estimated_hours=40.0
    ))

    task4 = create_migration_task(store, MigrationTaskCreate(
        name="DNS Cutover Planning",
        description="Document and test Route 53 DNS cutover procedures for production domains",
        phase="production_cutover",
        priority="medium",
        assigned_to="Infrastructure Team",
        due_date=today + timedelta(days=30),
        estimated_hours=12.0
    ))

    task5 = create_migration_task(store, MigrationTaskCreate(
        name="Implement IAM Least Privilege",
        description="Review and restrict IAM policies to follow least privilege principle for all service accounts",
        phase="security_hardening",
        priority="high",
        assigned_to="Security Team",
        due_date=today - timedelta(days=3),
        estimated_hours=20.0
    ))

    create_infrastructure_component(store, InfrastructureComponentCreate(
        name="Production Web Cluster",
        component_type="compute",
        aws_service="Amazon ECS",
        configuration="Fargate launch type, 4 vCPU, 8GB memory per task",
        region="us-east-1",
        availability_zones="us-east-1a, us-east-1b, us-east-1c",
        monthly_cost=1250.00
    ))

    create_infrastructure_component(store, InfrastructureComponentCreate(
        name="Primary Database",
        component_type="database",
        aws_service="Amazon RDS PostgreSQL",
        configuration="db.r6g.xlarge, Multi-AZ, 500GB gp3 storage",
        region="us-east-1",
        availability_zones="us-east-1a, us-east-1b",
        monthly_cost=850.00
    ))

    create_infrastructure_component(store, InfrastructureComponentCreate(
        name="Session Cache",
        component_type="cache",
        aws_service="Amazon ElastiCache Redis",
        configuration="cache.r6g.large, 2 node cluster mode enabled",
        region="us-east-1",
        availability_zones="us-east-1a, us-east-1b",
        monthly_cost=320.00
    ))

    create_infrastructure_component(store, InfrastructureComponentCreate(
        name="Application Load Balancer",
        component_type="network",
        aws_service="Application Load Balancer",
        configuration="Internet-facing, HTTPS listeners, WAF enabled",
        region="us-east-1",
        availability_zones="us-east-1a, us-east-1b, us-east-1c",
        monthly_cost=125.00
    ))

    create_infrastructure_component(store, InfrastructureComponentCreate(
        name="Static Assets Bucket",
        component_type="storage",
        aws_service="Amazon S3",
        configuration="Standard storage class, CloudFront distribution enabled",
        region="us-east-1",
        monthly_cost=45.00
    ))

    create_validation_check(store, ValidationCheckCreate(
        name="Database Connection Test",
        check_type="connectivity",
        description="Verify application can establish connections to the new RDS endpoint",
        expected_result="Connection established within 100ms",
        migration_task_id=task3["id"]
    ))

    create_validation_check(store, ValidationCheckCreate(
        name="Data Integrity Verification",
        check_type="data_integrity",
        description="Compare record counts and checksums between source and target databases",
        expected_result="All table row counts match, checksums identical",
        migration_task_id=task3["id"]
    ))

    create_validation_check(store, ValidationCheckCreate(
        name="IAM Policy Validation",
        check_type="security",
        description="Verify IAM policies grant minimum required permissions",
        expected_result="No wildcard permissions, all actions explicitly defined",
        migration_task_id=task5["id"]
    ))

    create_validation_check(store, ValidationCheckCreate(
        name="CloudWatch Alarm Response Test",
        check_type="functional",
        description="Trigger test alarms and verify SNS notifications are received",
        expected_result="All alarms trigger notifications within 60 seconds",
        migration_task_id=task2["id"]
    ))

    create_validation_check(store, ValidationCheckCreate(
        name="Load Test Performance Baseline",
        check_type="performance",
        description="Execute load test to establish performance baseline on new infrastructure",
        expected_result="P99 latency under 200ms at 1000 RPS",
        migration_task_id=task1["id"]
    ))