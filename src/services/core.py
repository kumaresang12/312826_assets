import uuid
from datetime import datetime, timedelta, date
from typing import Any, Optional

from src.schemas import (
    ServiceCreate, ServiceUpdate,
    ValidationCreate, ValidationUpdate,
    IncidentCreate, IncidentUpdate
)
from src.database import get_store

_SERVICES = "services"
_VALIDATIONS = "validations"
_INCIDENTS = "incidents"


# Service Functions
def create_service(store: dict[str, Any], data: ServiceCreate) -> Optional[dict]:
    # Check for duplicate name
    for service in store[_SERVICES].values():
        if service["name"].lower() == data.name.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "actual_savings_realized": 0.0,
        "actual_cutover_date": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_SERVICES][record_id] = record
    return record


def get_service(store: dict[str, Any], service_id: str) -> Optional[dict]:
    return store[_SERVICES].get(service_id)


def get_services(
    store: dict[str, Any],
    status: str = None,
    wave: int = None,
    search: str = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_SERVICES].values())
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by wave
    if wave:
        items = [i for i in items if i.get("wave") == wave]
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_service(store: dict[str, Any], service_id: str, data: ServiceUpdate) -> Optional[Any]:
    record = store[_SERVICES].get(service_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for duplicate name if name is being updated
    if "name" in update_data:
        for service in store[_SERVICES].values():
            if service["id"] != service_id and service["name"].lower() == update_data["name"].lower():
                return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_service(store: dict[str, Any], service_id: str) -> bool:
    if service_id not in store[_SERVICES]:
        return False
    
    # Cascade delete validations
    validation_ids_to_delete = [
        v_id for v_id, v in store[_VALIDATIONS].items()
        if v.get("service_id") == service_id
    ]
    for v_id in validation_ids_to_delete:
        del store[_VALIDATIONS][v_id]
    
    # Cascade delete incidents
    incident_ids_to_delete = [
        i_id for i_id, i in store[_INCIDENTS].items()
        if i.get("service_id") == service_id
    ]
    for i_id in incident_ids_to_delete:
        del store[_INCIDENTS][i_id]
    
    del store[_SERVICES][service_id]
    return True


# Validation Functions
def _compute_validation_result(record: dict) -> str:
    """Auto-compute result based on quality gates if all metrics provided."""
    pylint_score = record.get("pylint_score")
    test_coverage_unit = record.get("test_coverage_unit")
    test_coverage_integration = record.get("test_coverage_integration")
    contract_tests_passed = record.get("contract_tests_passed")
    security_vulns_critical = record.get("security_vulnerabilities_critical")
    security_vulns_high = record.get("security_vulnerabilities_high")
    
    # If any required field is None, cannot auto-compute
    if any(v is None for v in [
        pylint_score, test_coverage_unit, test_coverage_integration,
        contract_tests_passed, security_vulns_critical, security_vulns_high
    ]):
        return record.get("result", "in_progress")
    
    # Quality gates
    if (pylint_score >= 8.0 and
        test_coverage_unit >= 80 and
        test_coverage_integration >= 70 and
        contract_tests_passed is True and
        security_vulns_critical == 0 and
        security_vulns_high == 0):
        return "passed"
    return "failed"


def create_validation(store: dict[str, Any], data: ValidationCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "result": "in_progress",
        "created_at": now,
        "updated_at": now,
    }
    
    # Auto-compute result
    record["result"] = _compute_validation_result(record)
    
    # Add service_name
    service = store[_SERVICES].get(data.service_id)
    record["service_name"] = service["name"] if service else None
    
    store[_VALIDATIONS][record_id] = record
    return record


def get_validation(store: dict[str, Any], validation_id: str) -> Optional[dict]:
    record = store[_VALIDATIONS].get(validation_id)
    if record:
        service = store[_SERVICES].get(record.get("service_id"))
        record["service_name"] = service["name"] if service else None
    return record


def get_validations(
    store: dict[str, Any],
    service_id: str = None,
    result_filter: str = None,
    sort_by: str = "run_date",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_VALIDATIONS].values())
    
    # Add service_name to each item
    for item in items:
        service = store[_SERVICES].get(item.get("service_id"))
        item["service_name"] = service["name"] if service else None
    
    # Filter by service_id
    if service_id:
        items = [i for i in items if i.get("service_id") == service_id]
    
    # Filter by result
    if result_filter:
        items = [i for i in items if i.get("result") == result_filter]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_validation(store: dict[str, Any], validation_id: str, data: ValidationUpdate) -> Optional[dict]:
    record = store[_VALIDATIONS].get(validation_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    
    # Re-compute result if metrics changed and no explicit result was set
    if "result" not in update_data:
        record["result"] = _compute_validation_result(record)
    
    record["updated_at"] = datetime.utcnow()
    
    # Add service_name
    service = store[_SERVICES].get(record.get("service_id"))
    record["service_name"] = service["name"] if service else None
    
    return record


def delete_validation(store: dict[str, Any], validation_id: str) -> bool:
    if validation_id not in store[_VALIDATIONS]:
        return False
    del store[_VALIDATIONS][validation_id]
    return True


# Incident Functions
def _next_incident_number(store: dict[str, Any]) -> str:
    count = len(store[_INCIDENTS])
    return f"INC-{count + 1:03d}"


def create_incident(store: dict[str, Any], data: IncidentCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "incident_number": _next_incident_number(store),
        **data.model_dump(),
        "status": "open",
        "reported_at": now,
        "resolution_notes": None,
        "resolved_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Add service_name
    service = store[_SERVICES].get(data.service_id)
    record["service_name"] = service["name"] if service else None
    
    store[_INCIDENTS][record_id] = record
    return record


def get_incident(store: dict[str, Any], incident_id: str) -> Optional[dict]:
    record = store[_INCIDENTS].get(incident_id)
    if record:
        service = store[_SERVICES].get(record.get("service_id"))
        record["service_name"] = service["name"] if service else None
    return record


def get_incidents(
    store: dict[str, Any],
    service_id: str = None,
    severity: str = None,
    status: str = None,
    search: str = None,
    sort_by: str = "reported_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_INCIDENTS].values())
    
    # Add service_name to each item
    for item in items:
        service = store[_SERVICES].get(item.get("service_id"))
        item["service_name"] = service["name"] if service else None
    
    # Filter by service_id
    if service_id:
        items = [i for i in items if i.get("service_id") == service_id]
    
    # Filter by severity
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Search in title
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_incident(store: dict[str, Any], incident_id: str, data: IncidentUpdate) -> Optional[dict]:
    record = store[_INCIDENTS].get(incident_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check if status is changing to resolved or closed
    new_status = update_data.get("status")
    old_status = record.get("status")
    
    for field, value in update_data.items():
        record[field] = value
    
    # Auto-set resolved_at when status changes to resolved or closed
    if new_status in ["resolved", "closed"] and old_status not in ["resolved", "closed"]:
        if record.get("resolved_at") is None:
            record["resolved_at"] = datetime.utcnow()
    
    record["updated_at"] = datetime.utcnow()
    
    # Add service_name
    service = store[_SERVICES].get(record.get("service_id"))
    record["service_name"] = service["name"] if service else None
    
    return record


def delete_incident(store: dict[str, Any], incident_id: str) -> bool:
    if incident_id not in store[_INCIDENTS]:
        return False
    del store[_INCIDENTS][incident_id]
    return True


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    services = list(store[_SERVICES].values())
    validations = list(store[_VALIDATIONS].values())
    incidents = list(store[_INCIDENTS].values())
    
    # Total services
    total_services = len(services)
    
    # Services by status
    status_counts = {
        "pending": 0,
        "in_progress": 0,
        "parallel_running": 0,
        "cutover": 0,
        "completed": 0,
        "rolled_back": 0
    }
    for service in services:
        status = service.get("status", "pending")
        if status in status_counts:
            status_counts[status] += 1
    
    # Total licensing cost target
    total_licensing_cost = sum(
        service.get("licensing_cost_annual") or 0
        for service in services
    )
    
    # Total savings realized
    total_savings = sum(
        service.get("actual_savings_realized") or 0
        for service in services
    )
    
    # Open incidents count
    open_incidents = sum(
        1 for incident in incidents
        if incident.get("status") in ["open", "investigating"]
    )
    
    # Critical incidents count (open or investigating)
    critical_incidents = sum(
        1 for incident in incidents
        if incident.get("severity") == "critical" and incident.get("status") in ["open", "investigating"]
    )
    
    # Validations in last 7 days
    now = datetime.utcnow()
    week_ago = now - timedelta(days=7)
    
    validations_passed_this_week = 0
    validations_failed_this_week = 0
    
    for validation in validations:
        run_date = validation.get("run_date")
        if run_date:
            if isinstance(run_date, str):
                try:
                    run_date = datetime.fromisoformat(run_date.replace("Z", "+00:00").replace("+00:00", ""))
                except ValueError:
                    continue
            if run_date >= week_ago:
                if validation.get("result") == "passed":
                    validations_passed_this_week += 1
                elif validation.get("result") == "failed":
                    validations_failed_this_week += 1
    
    return {
        "total_services": total_services,
        "services_by_status": status_counts,
        "total_licensing_cost_target": total_licensing_cost,
        "total_savings_realized": total_savings,
        "open_incidents_count": open_incidents,
        "critical_incidents_count": critical_incidents,
        "validations_passed_this_week": validations_passed_this_week,
        "validations_failed_this_week": validations_failed_this_week
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_SERVICES]:
        return  # Already seeded
    
    # Create sample services
    from src.schemas import ServiceCreate, ValidationCreate, IncidentCreate
    
    service1_data = ServiceCreate(
        name="User Authentication Service",
        description="Handles user login, registration, and session management",
        wave=1,
        migration_lead="Alice Johnson",
        java_repo_url="https://github.com/company/auth-java",
        python_repo_url="https://github.com/company/auth-python",
        licensing_cost_annual=50000.00,
        target_cutover_date=date.today() + timedelta(days=30)
    )
    service1 = create_service(store, service1_data)
    
    service2_data = ServiceCreate(
        name="Payment Processing Service",
        description="Processes credit card and bank transfers",
        wave=2,
        migration_lead="Bob Smith",
        java_repo_url="https://github.com/company/payment-java",
        python_repo_url="https://github.com/company/payment-python",
        licensing_cost_annual=75000.00,
        target_cutover_date=date.today() + timedelta(days=60)
    )
    service2 = create_service(store, service2_data)
    
    service3_data = ServiceCreate(
        name="Notification Service",
        description="Sends email, SMS, and push notifications",
        wave=1,
        migration_lead="Carol Davis",
        java_repo_url="https://github.com/company/notification-java",
        python_repo_url="https://github.com/company/notification-python",
        licensing_cost_annual=25000.00,
        target_cutover_date=date.today() + timedelta(days=45)
    )
    service3 = create_service(store, service3_data)
    
    service4_data = ServiceCreate(
        name="Inventory Management Service",
        description="Tracks product inventory and warehouse operations",
        wave=3,
        migration_lead="David Wilson",
        java_repo_url="https://github.com/company/inventory-java",
        licensing_cost_annual=60000.00,
        target_cutover_date=date.today() + timedelta(days=90)
    )
    service4 = create_service(store, service4_data)
    
    # Update some service statuses
    update_service(store, service1["id"], ServiceUpdate(status="parallel_running", actual_savings_realized=15000.00))
    update_service(store, service3["id"], ServiceUpdate(status="in_progress"))
    
    # Create sample validations
    validation1_data = ValidationCreate(
        service_id=service1["id"],
        run_date=datetime.utcnow() - timedelta(days=2),
        pylint_score=8.5,
        test_coverage_unit=85.0,
        test_coverage_integration=75.0,
        contract_tests_passed=True,
        latency_p95_ms=45.5,
        throughput_rps=1500.0,
        memory_usage_mb=256.0,
        security_vulnerabilities_critical=0,
        security_vulnerabilities_high=0,
        notes="All quality gates passed"
    )
    create_validation(store, validation1_data)
    
    validation2_data = ValidationCreate(
        service_id=service1["id"],
        run_date=datetime.utcnow() - timedelta(days=5),
        pylint_score=7.2,
        test_coverage_unit=72.0,
        test_coverage_integration=65.0,
        contract_tests_passed=True,
        latency_p95_ms=52.0,
        throughput_rps=1400.0,
        memory_usage_mb=280.0,
        security_vulnerabilities_critical=0,
        security_vulnerabilities_high=1,
        notes="Failed due to low coverage"
    )
    create_validation(store, validation2_data)
    
    validation3_data = ValidationCreate(
        service_id=service3["id"],
        run_date=datetime.utcnow() - timedelta(days=1),
        pylint_score=9.0,
        test_coverage_unit=90.0,
        test_coverage_integration=80.0,
        contract_tests_passed=True,
        latency_p95_ms=25.0,
        throughput_rps=3000.0,
        memory_usage_mb=128.0,
        security_vulnerabilities_critical=0,
        security_vulnerabilities_high=0,
        notes="Excellent performance metrics"
    )
    create_validation(store, validation3_data)
    
    # Create sample incidents
    incident1_data = IncidentCreate(
        service_id=service1["id"],
        title="Session timeout causing user logouts",
        description="Users are being logged out unexpectedly after 5 minutes of inactivity",
        severity="high",
        reported_by="Support Team"
    )
    create_incident(store, incident1_data)
    
    incident2_data = IncidentCreate(
        service_id=service1["id"],
        title="Memory leak in connection pool",
        description="Memory usage growing over time, requiring periodic restarts",
        severity="medium",
        reported_by="DevOps Team"
    )
    incident2 = create_incident(store, incident2_data)
    update_incident(store, incident2["id"], IncidentUpdate(status="investigating"))
    
    incident3_data = IncidentCreate(
        service_id=service3["id"],
        title="Email delivery delays",
        description="Emails taking 10+ minutes to be delivered",
        severity="low",
        reported_by="QA Team"
    )
    incident3 = create_incident(store, incident3_data)
    update_incident(store, incident3["id"], IncidentUpdate(
        status="resolved",
        resolution_notes="Increased thread pool size for email workers"
    ))