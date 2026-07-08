import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import ServiceCreate, ServiceUpdate, ParallelRunCreate, ParallelRunUpdate, ComplianceCheckCreate, ComplianceCheckUpdate

_SERVICES_COLLECTION = "services"
_PARALLEL_RUNS_COLLECTION = "parallel_runs"
_COMPLIANCE_CHECKS_COLLECTION = "compliance_checks"

# Service functions
def create_service(store: dict[str, Any], data: ServiceCreate) -> dict:
    # Check name uniqueness
    existing_services = list(store[_SERVICES_COLLECTION].values())
    if any(s["name"] == data.name for s in existing_services):
        raise ValueError("Service name must be unique")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    # Set default test_coverage if not provided
    if record["test_coverage"] is None:
        record["test_coverage"] = 0.0
    
    store[_SERVICES_COLLECTION][record_id] = record
    return record

def get_services(store: dict[str, Any], status: str = None, technology: str = None, 
                search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_SERVICES_COLLECTION].values())
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by technology
    if technology:
        items = [i for i in items if i.get("technology") == technology]
    
    # Search in name and description
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in str(i.get("name", "")).lower() or
                search_lower in str(i.get("description", "")).lower()]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "services": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_service(store: dict[str, Any], service_id: str) -> Optional[dict]:
    return store[_SERVICES_COLLECTION].get(service_id)

def update_service(store: dict[str, Any], service_id: str, data: ServiceUpdate) -> Optional[dict]:
    record = store[_SERVICES_COLLECTION].get(service_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check name uniqueness if name is being updated
    if "name" in update_data:
        existing_services = list(store[_SERVICES_COLLECTION].values())
        if any(s["name"] == update_data["name"] and s["id"] != service_id for s in existing_services):
            raise ValueError("Service name must be unique")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_service(store: dict[str, Any], service_id: str) -> bool:
    if service_id not in store[_SERVICES_COLLECTION]:
        return False
    
    # Cascade delete related parallel runs and compliance checks
    parallel_runs_to_delete = [r_id for r_id, run in store[_PARALLEL_RUNS_COLLECTION].items() 
                              if run["service_id"] == service_id]
    for run_id in parallel_runs_to_delete:
        del store[_PARALLEL_RUNS_COLLECTION][run_id]
    
    checks_to_delete = [c_id for c_id, check in store[_COMPLIANCE_CHECKS_COLLECTION].items()
                       if check["service_id"] == service_id]
    for check_id in checks_to_delete:
        del store[_COMPLIANCE_CHECKS_COLLECTION][check_id]
    
    del store[_SERVICES_COLLECTION][service_id]
    return True

# Parallel run functions
def create_parallel_run(store: dict[str, Any], data: ParallelRunCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record_data = data.model_dump()
    
    # Auto-generate name if not provided
    if not record_data.get("name"):
        timestamp = now.strftime("%Y%m%d-%H%M%S")
        record_data["name"] = f"Run-{timestamp}"
    
    record = {
        "id": record_id,
        **record_data,
        "status": "pending",
        "success_rate": None,
        "avg_latency_ms": None,
        "data_consistency_score": None,
        "started_at": None,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_PARALLEL_RUNS_COLLECTION][record_id] = record
    return record

def get_parallel_runs(store: dict[str, Any], status: str = None, service_id: str = None,
                     page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_PARALLEL_RUNS_COLLECTION].values())
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by service_id
    if service_id:
        items = [i for i in items if i.get("service_id") == service_id]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "runs": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_parallel_run(store: dict[str, Any], run_id: str) -> Optional[dict]:
    return store[_PARALLEL_RUNS_COLLECTION].get(run_id)

def update_parallel_run(store: dict[str, Any], run_id: str, data: ParallelRunUpdate) -> Optional[dict]:
    record = store[_PARALLEL_RUNS_COLLECTION].get(run_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

# Compliance check functions
def create_compliance_check(store: dict[str, Any], data: ComplianceCheckCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "completed_date": None,
        "evidence_url": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_COMPLIANCE_CHECKS_COLLECTION][record_id] = record
    return record

def get_compliance_checks(store: dict[str, Any], status: str = None, check_type: str = None,
                         service_id: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_COMPLIANCE_CHECKS_COLLECTION].values())
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by check_type
    if check_type:
        items = [i for i in items if i.get("check_type") == check_type]
    
    # Filter by service_id
    if service_id:
        items = [i for i in items if i.get("service_id") == service_id]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "checks": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_compliance_check(store: dict[str, Any], check_id: str) -> Optional[dict]:
    return store[_COMPLIANCE_CHECKS_COLLECTION].get(check_id)

def update_compliance_check(store: dict[str, Any], check_id: str, data: ComplianceCheckUpdate) -> Optional[dict]:
    record = store[_COMPLIANCE_CHECKS_COLLECTION].get(check_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Auto-set completed_date when status changes to passed/failed/waived
    if "status" in update_data and update_data["status"] in ["passed", "failed", "waived"]:
        update_data["completed_date"] = date.today()
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

# Dashboard stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    services = list(store[_SERVICES_COLLECTION].values())
    parallel_runs = list(store[_PARALLEL_RUNS_COLLECTION].values())
    compliance_checks = list(store[_COMPLIANCE_CHECKS_COLLECTION].values())
    
    total_services = len(services)
    services_in_migration = len([s for s in services if s.get("status") in ["development", "testing", "parallel_run"]])
    active_parallel_runs = len([r for r in parallel_runs if r.get("status") == "running"])
    pending_compliance_checks = len([c for c in compliance_checks if c.get("status") == "pending"])
    
    production_services = len([s for s in services if s.get("status") == "production"])
    migration_completion_rate = (production_services / total_services * 100) if total_services > 0 else 0
    
    # Calculate average test coverage
    services_with_coverage = [s for s in services if s.get("test_coverage") is not None]
    avg_test_coverage = sum(s["test_coverage"] for s in services_with_coverage) / len(services_with_coverage) if services_with_coverage else 0
    
    return {
        "total_services": total_services,
        "services_in_migration": services_in_migration,
        "active_parallel_runs": active_parallel_runs,
        "pending_compliance_checks": pending_compliance_checks,
        "migration_completion_rate": round(migration_completion_rate, 2),
        "avg_test_coverage": round(avg_test_coverage, 2)
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    # Seed services
    if not store[_SERVICES_COLLECTION]:
        services = [
            ServiceCreate(
                name="User Management Service",
                description="Handles user authentication and profile management",
                technology="java",
                status="parallel_run",
                repository_url="https://github.com/company/user-service-java",
                test_coverage=85.5
            ),
            ServiceCreate(
                name="Payment Processing Service", 
                description="Processes payments and handles billing",
                technology="go",
                status="production",
                repository_url="https://github.com/company/payment-service-go",
                test_coverage=92.3
            ),
            ServiceCreate(
                name="Inventory Service",
                description="Manages product inventory and stock levels", 
                technology="java",
                status="testing",
                repository_url="https://github.com/company/inventory-service-java",
                test_coverage=78.2
            ),
            ServiceCreate(
                name="Notification Service",
                description="Sends email and SMS notifications",
                technology="go",
                status="development",
                repository_url="https://github.com/company/notification-service-go",
                test_coverage=65.8
            )
        ]
        
        service_ids = []
        for service_data in services:
            service = create_service(store, service_data)
            service_ids.append(service["id"])
    
    # Seed parallel runs
    if not store[_PARALLEL_RUNS_COLLECTION]:
        service_ids = list(store[_SERVICES_COLLECTION].keys())
        if service_ids:
            parallel_runs = [
                ParallelRunCreate(
                    service_id=service_ids[0],
                    name="User Service Load Test",
                    java_endpoint="https://java-api.company.com/users",
                    go_endpoint="https://go-api.company.com/users",
                    test_data_size=5000,
                    timeout_seconds=600
                ),
                ParallelRunCreate(
                    service_id=service_ids[2],
                    java_endpoint="https://java-api.company.com/inventory",
                    go_endpoint="https://go-api.company.com/inventory",
                    test_data_size=2000,
                    timeout_seconds=300
                )
            ]
            
            for run_data in parallel_runs:
                create_parallel_run(store, run_data)
    
    # Seed compliance checks
    if not store[_COMPLIANCE_CHECKS_COLLECTION]:
        service_ids = list(store[_SERVICES_COLLECTION].keys())
        if service_ids:
            today = date.today()
            compliance_checks = [
                ComplianceCheckCreate(
                    service_id=service_ids[0],
                    check_type="security",
                    assignee="security-team@company.com",
                    due_date=today + timedelta(days=7),
                    notes="Security audit required before go-live"
                ),
                ComplianceCheckCreate(
                    service_id=service_ids[0],
                    check_type="performance",
                    assignee="performance-team@company.com", 
                    due_date=today + timedelta(days=14),
                    notes="Load testing to validate performance requirements"
                ),
                ComplianceCheckCreate(
                    service_id=service_ids[1],
                    check_type="business_signoff",
                    assignee="product-owner@company.com",
                    due_date=today + timedelta(days=3),
                    notes="Final business approval for migration"
                ),
                ComplianceCheckCreate(
                    service_id=service_ids[2],
                    check_type="code_review",
                    assignee="senior-dev@company.com",
                    due_date=today + timedelta(days=5),
                    notes="Peer review of migrated codebase"
                )
            ]
            
            for check_data in compliance_checks:
                create_compliance_check(store, check_data)