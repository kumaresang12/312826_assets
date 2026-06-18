"""Core business logic with in-memory CRUD operations."""
import uuid
from datetime import datetime
from typing import Any, Optional

from src.schemas import (
    DeploymentCreate, DeploymentUpdate,
    EnvironmentCreate, EnvironmentUpdate,
    ValidationReportCreate, ValidationReportUpdate,
    RollbackRequest
)

_DEPLOYMENTS = "deployments"
_ENVIRONMENTS = "environments"
_VALIDATION_REPORTS = "validation_reports"

# Valid status transitions for deployments
VALID_TRANSITIONS = {
    "pending": ["in_progress"],
    "in_progress": ["completed", "failed", "rolled_back"],
    "completed": ["rolled_back"],
    "failed": [],
    "rolled_back": [],
}


def _next_deployment_number(store: dict[str, Any]) -> str:
    count = len(store[_DEPLOYMENTS])
    return f"DEP-{count + 1:03d}"


def _next_report_number(store: dict[str, Any]) -> str:
    count = len(store[_VALIDATION_REPORTS])
    return f"VR-{count + 1:03d}"


def _get_environment_name(store: dict[str, Any], environment_id: str) -> Optional[str]:
    env = store[_ENVIRONMENTS].get(environment_id)
    return env["name"] if env else None


def _get_deployment_name(store: dict[str, Any], deployment_id: str) -> Optional[str]:
    dep = store[_DEPLOYMENTS].get(deployment_id)
    return dep["name"] if dep else None


def _enrich_deployment(store: dict[str, Any], deployment: dict) -> dict:
    deployment["environment_name"] = _get_environment_name(store, deployment["environment_id"])
    return deployment


def _enrich_validation_report(store: dict[str, Any], report: dict) -> dict:
    report["deployment_name"] = _get_deployment_name(store, report["deployment_id"])
    return report


# Environment Functions
def create_environment(store: dict[str, Any], data: EnvironmentCreate) -> dict:
    # Check for unique name
    for env in store[_ENVIRONMENTS].values():
        if env["name"].lower() == data.name.lower():
            return {"error": "Environment name must be unique"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "healthy",
        "last_deployment_at": None,
        "uptime_percentage": 99.9,
        "avg_response_time_ms": 150,
        "error_rate_percentage": 0.1,
        "created_at": now,
        "updated_at": now,
    }
    store[_ENVIRONMENTS][record_id] = record
    return record


def get_environment(store: dict[str, Any], environment_id: str) -> Optional[dict]:
    return store[_ENVIRONMENTS].get(environment_id)


def list_environments(store: dict[str, Any], status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_ENVIRONMENTS].values())
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by type priority (production first)
    type_priority = {"production": 0, "staging": 1, "development": 2}
    items.sort(key=lambda i: type_priority.get(i.get("type"), 3))
    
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


def update_environment(store: dict[str, Any], environment_id: str, data: EnvironmentUpdate) -> Optional[dict]:
    record = store[_ENVIRONMENTS].get(environment_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check name uniqueness if name is being changed
    if "name" in update_data and update_data["name"].lower() != record["name"].lower():
        for env in store[_ENVIRONMENTS].values():
            if env["id"] != environment_id and env["name"].lower() == update_data["name"].lower():
                return {"error": "Environment name must be unique"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_environment(store: dict[str, Any], environment_id: str) -> Optional[bool]:
    if environment_id not in store[_ENVIRONMENTS]:
        return None
    
    # Check for existing deployments
    for dep in store[_DEPLOYMENTS].values():
        if dep["environment_id"] == environment_id:
            return {"error": "Cannot delete environment with existing deployments"}
    
    del store[_ENVIRONMENTS][environment_id]
    return True


# Deployment Functions
def create_deployment(store: dict[str, Any], data: DeploymentCreate) -> Optional[dict]:
    # Validate environment_id exists
    if data.environment_id not in store[_ENVIRONMENTS]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "deployment_number": _next_deployment_number(store),
        **data.model_dump(),
        "status": "pending",
        "rollback_reason": None,
        "started_at": None,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_DEPLOYMENTS][record_id] = record
    
    # Update environment's last_deployment_at
    store[_ENVIRONMENTS][data.environment_id]["last_deployment_at"] = now
    store[_ENVIRONMENTS][data.environment_id]["updated_at"] = now
    
    return _enrich_deployment(store, record)


def get_deployment(store: dict[str, Any], deployment_id: str) -> Optional[dict]:
    record = store[_DEPLOYMENTS].get(deployment_id)
    if not record:
        return None
    return _enrich_deployment(store, record.copy())


def list_deployments(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    environment: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_DEPLOYMENTS].values())
    
    # Search by name or branch
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("branch", "")).lower()
        ]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by environment type
    if environment:
        env_ids = [
            env_id for env_id, env in store[_ENVIRONMENTS].items()
            if env.get("type") == environment
        ]
        items = [i for i in items if i.get("environment_id") in env_ids]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with environment names
    enriched = [_enrich_deployment(store, i.copy()) for i in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_deployment(store: dict[str, Any], deployment_id: str, data: DeploymentUpdate) -> Optional[dict]:
    record = store[_DEPLOYMENTS].get(deployment_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    now = datetime.utcnow()
    
    # Validate status transitions
    if "status" in update_data:
        new_status = update_data["status"]
        current_status = record["status"]
        if new_status != current_status and new_status not in VALID_TRANSITIONS.get(current_status, []):
            return {"error": f"Invalid status transition from {current_status} to {new_status}"}
        
        # Set timestamps based on status changes
        if new_status == "in_progress" and not record.get("started_at"):
            record["started_at"] = now
        elif new_status in ["completed", "failed"]:
            record["completed_at"] = now
    
    # Validate traffic_percentage can only increase (except on rollback)
    if "traffic_percentage" in update_data:
        new_percentage = update_data["traffic_percentage"]
        current_percentage = record.get("traffic_percentage", 0)
        if new_percentage < current_percentage and record["status"] != "rolled_back":
            return {"error": "Traffic percentage can only be increased for progressive rollout"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = now
    
    return _enrich_deployment(store, record.copy())


def delete_deployment(store: dict[str, Any], deployment_id: str) -> Optional[bool]:
    record = store[_DEPLOYMENTS].get(deployment_id)
    if not record:
        return None
    
    # Only allow deletion of pending or failed deployments
    if record["status"] not in ["pending", "failed"]:
        return {"error": "Only pending or failed deployments can be deleted"}
    
    # Cascade delete validation reports
    report_ids_to_delete = [
        r_id for r_id, r in store[_VALIDATION_REPORTS].items()
        if r["deployment_id"] == deployment_id
    ]
    for r_id in report_ids_to_delete:
        del store[_VALIDATION_REPORTS][r_id]
    
    del store[_DEPLOYMENTS][deployment_id]
    return True


def rollback_deployment(store: dict[str, Any], deployment_id: str, data: RollbackRequest) -> Optional[dict]:
    record = store[_DEPLOYMENTS].get(deployment_id)
    if not record:
        return None
    
    current_status = record["status"]
    if current_status not in ["in_progress", "completed"]:
        return {"error": f"Cannot rollback deployment with status {current_status}"}
    
    now = datetime.utcnow()
    record["status"] = "rolled_back"
    record["rollback_reason"] = data.reason
    record["traffic_percentage"] = 0
    record["completed_at"] = now
    record["updated_at"] = now
    
    return _enrich_deployment(store, record.copy())


# Validation Report Functions
def create_validation_report(store: dict[str, Any], data: ValidationReportCreate) -> Optional[dict]:
    # Validate deployment_id exists
    if data.deployment_id not in store[_DEPLOYMENTS]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "report_number": _next_report_number(store),
        **data.model_dump(),
        "status": "pending",
        "total_tests": None,
        "passed_tests": None,
        "failed_tests": None,
        "skipped_tests": None,
        "coverage_percentage": None,
        "duration_seconds": None,
        "summary": None,
        "error_details": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_VALIDATION_REPORTS][record_id] = record
    
    return _enrich_validation_report(store, record.copy())


def get_validation_report(store: dict[str, Any], report_id: str) -> Optional[dict]:
    record = store[_VALIDATION_REPORTS].get(report_id)
    if not record:
        return None
    return _enrich_validation_report(store, record.copy())


def list_validation_reports(
    store: dict[str, Any],
    deployment_id: str = None,
    report_type: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_VALIDATION_REPORTS].values())
    
    if deployment_id:
        items = [i for i in items if i.get("deployment_id") == deployment_id]
    
    if report_type:
        items = [i for i in items if i.get("report_type") == report_type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with deployment names
    enriched = [_enrich_validation_report(store, i.copy()) for i in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_validation_report(store: dict[str, Any], report_id: str, data: ValidationReportUpdate) -> Optional[dict]:
    record = store[_VALIDATION_REPORTS].get(report_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate test counts consistency
    total_tests = update_data.get("total_tests", record.get("total_tests"))
    passed_tests = update_data.get("passed_tests", record.get("passed_tests")) or 0
    failed_tests = update_data.get("failed_tests", record.get("failed_tests")) or 0
    skipped_tests = update_data.get("skipped_tests", record.get("skipped_tests")) or 0
    
    if total_tests is not None:
        if passed_tests + failed_tests + skipped_tests > total_tests:
            return {"error": "Sum of passed, failed, and skipped tests cannot exceed total tests"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_validation_report(store, record.copy())


def delete_validation_report(store: dict[str, Any], report_id: str) -> bool:
    if report_id not in store[_VALIDATION_REPORTS]:
        return False
    del store[_VALIDATION_REPORTS][report_id]
    return True


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    deployments = list(store[_DEPLOYMENTS].values())
    environments = list(store[_ENVIRONMENTS].values())
    validation_reports = list(store[_VALIDATION_REPORTS].values())
    
    total_deployments = len(deployments)
    active_deployments = len([d for d in deployments if d["status"] == "in_progress"])
    completed_deployments = len([d for d in deployments if d["status"] == "completed"])
    failed_deployments = len([d for d in deployments if d["status"] == "failed"])
    
    total_environments = len(environments)
    healthy_environments = len([e for e in environments if e["status"] == "healthy"])
    
    # Calculate validation pass rate
    completed_reports = [r for r in validation_reports if r["status"] in ["passed", "failed"]]
    passed_reports = [r for r in completed_reports if r["status"] == "passed"]
    validation_pass_rate = (len(passed_reports) / len(completed_reports) * 100) if completed_reports else 0.0
    
    # Calculate average deployment time
    completed_with_times = [
        d for d in deployments
        if d["status"] == "completed" and d.get("started_at") and d.get("completed_at")
    ]
    if completed_with_times:
        total_minutes = sum(
            (d["completed_at"] - d["started_at"]).total_seconds() / 60
            for d in completed_with_times
        )
        avg_deployment_time_minutes = int(total_minutes / len(completed_with_times))
    else:
        avg_deployment_time_minutes = 0
    
    # Get recent deployments (last 5)
    sorted_deployments = sorted(deployments, key=lambda d: d["created_at"], reverse=True)[:5]
    recent_deployments = [_enrich_deployment(store, d.copy()) for d in sorted_deployments]
    
    return {
        "total_deployments": total_deployments,
        "active_deployments": active_deployments,
        "completed_deployments": completed_deployments,
        "failed_deployments": failed_deployments,
        "total_environments": total_environments,
        "healthy_environments": healthy_environments,
        "validation_pass_rate": round(validation_pass_rate, 2),
        "avg_deployment_time_minutes": avg_deployment_time_minutes,
        "recent_deployments": recent_deployments,
        "environment_health": environments,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[_ENVIRONMENTS]:
        return  # Already seeded
    
    # Create environments
    env_dev = create_environment(store, EnvironmentCreate(
        name="Development",
        type="development",
        description="Development environment for feature testing",
        amplify_app_id="d1234567890abcdef",
        amplify_branch="develop",
        cloudfront_distribution_id="E1ABCDEFGHIJ",
        domain_url="https://dev.myapp.example.com"
    ))
    
    env_staging = create_environment(store, EnvironmentCreate(
        name="Staging",
        type="staging",
        description="Staging environment for pre-production testing",
        amplify_app_id="d1234567890staging",
        amplify_branch="staging",
        cloudfront_distribution_id="E2KLMNOPQRST",
        domain_url="https://staging.myapp.example.com"
    ))
    
    env_prod = create_environment(store, EnvironmentCreate(
        name="Production",
        type="production",
        description="Production environment serving live traffic",
        amplify_app_id="d1234567890produc",
        amplify_branch="main",
        cloudfront_distribution_id="E3UVWXYZ12345",
        domain_url="https://myapp.example.com"
    ))
    
    # Create deployments
    dep1 = create_deployment(store, DeploymentCreate(
        name="Feature: User Authentication v2",
        description="Implementing OAuth2 with social login providers",
        environment_id=env_dev["id"],
        branch="feature/auth-v2",
        commit_sha="abc123def456789012345678901234567890",
        traffic_percentage=100
    ))
    
    dep2 = create_deployment(store, DeploymentCreate(
        name="Release: v2.1.0 Performance Update",
        description="Performance improvements and bug fixes",
        environment_id=env_staging["id"],
        branch="release/v2.1.0",
        commit_sha="def456789012345678901234567890abc123",
        traffic_percentage=50
    ))
    
    dep3 = create_deployment(store, DeploymentCreate(
        name="Hotfix: Security Patch",
        description="Critical security vulnerability fix",
        environment_id=env_prod["id"],
        branch="hotfix/security-patch",
        commit_sha="789012345678901234567890abc123def456",
        traffic_percentage=25
    ))
    
    # Update deployment statuses
    update_deployment(store, dep1["id"], DeploymentUpdate(status="in_progress"))
    update_deployment(store, dep1["id"], DeploymentUpdate(status="completed"))
    
    update_deployment(store, dep2["id"], DeploymentUpdate(status="in_progress"))
    
    # Create validation reports
    create_validation_report(store, ValidationReportCreate(
        deployment_id=dep1["id"],
        report_type="unit_test",
        description="Unit tests for authentication module"
    ))
    
    report1 = get_validation_report(store, list(store[_VALIDATION_REPORTS].values())[0]["id"])
    update_validation_report(store, report1["id"], ValidationReportUpdate(
        status="passed",
        total_tests=150,
        passed_tests=148,
        failed_tests=0,
        skipped_tests=2,
        coverage_percentage=87.5,
        duration_seconds=45,
        summary="All critical tests passed. 2 tests skipped due to environment constraints."
    ))
    
    create_validation_report(store, ValidationReportCreate(
        deployment_id=dep1["id"],
        report_type="integration_test",
        description="Integration tests for OAuth providers"
    ))
    
    report2_id = list(store[_VALIDATION_REPORTS].values())[1]["id"]
    update_validation_report(store, report2_id, ValidationReportUpdate(
        status="passed",
        total_tests=45,
        passed_tests=45,
        failed_tests=0,
        skipped_tests=0,
        coverage_percentage=92.3,
        duration_seconds=120,
        summary="All OAuth provider integrations verified."
    ))
    
    create_validation_report(store, ValidationReportCreate(
        deployment_id=dep2["id"],
        report_type="load_test",
        description="Load testing for performance update"
    ))
    
    report3_id = list(store[_VALIDATION_REPORTS].values())[2]["id"]
    update_validation_report(store, report3_id, ValidationReportUpdate(
        status="running",
        total_tests=10,
        passed_tests=6,
        failed_tests=0,
        skipped_tests=0,
        summary="Load test in progress - 6 of 10 scenarios completed."
    ))
    
    create_validation_report(store, ValidationReportCreate(
        deployment_id=dep3["id"],
        report_type="security_scan",
        description="Security vulnerability scan"
    ))
    
    report4_id = list(store[_VALIDATION_REPORTS].values())[3]["id"]
    update_validation_report(store, report4_id, ValidationReportUpdate(
        status="passed",
        total_tests=1,
        passed_tests=1,
        failed_tests=0,
        skipped_tests=0,
        duration_seconds=300,
        summary="No critical vulnerabilities detected. Security patch verified."
    ))