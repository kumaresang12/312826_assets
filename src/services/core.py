"""Core business logic for the migration tracker."""
import uuid
from datetime import datetime, timedelta
from typing import Any, Optional

from src.schemas import (
    ServiceCreate, ServiceUpdate,
    BenchmarkCreate, BenchmarkUpdate,
    CutoverCreate, CutoverUpdate,
    ServicesByStatus
)
from src.database import get_store

_SERVICES = "services"
_BENCHMARKS = "benchmarks"
_CUTOVERS = "cutovers"


# Service Functions
def create_service(store: dict[str, Any], data: ServiceCreate) -> Optional[dict]:
    """Create a new service entry."""
    # Check for unique name (case-insensitive)
    name_lower = data.name.lower()
    for existing in store[_SERVICES].values():
        if existing.get("name", "").lower() == name_lower:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "python_lines_of_code": None,
        "conversion_progress": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[_SERVICES][record_id] = record
    return record


def get_service(store: dict[str, Any], service_id: str) -> Optional[dict]:
    """Get a service by ID."""
    return store[_SERVICES].get(service_id)


def get_services(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    team: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List services with filtering, sorting, and pagination."""
    items = list(store[_SERVICES].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by team
    if team:
        items = [i for i in items if i.get("team") == team]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(item.get("name"), str) else datetime.min
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def update_service(store: dict[str, Any], service_id: str, data: ServiceUpdate) -> Optional[dict]:
    """Update a service."""
    record = store[_SERVICES].get(service_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_service(store: dict[str, Any], service_id: str) -> bool:
    """Delete a service and cascade delete related benchmarks and cutovers."""
    if service_id not in store[_SERVICES]:
        return False
    
    # Cascade delete benchmarks
    benchmark_ids_to_delete = [
        bid for bid, b in store[_BENCHMARKS].items()
        if b.get("service_id") == service_id
    ]
    for bid in benchmark_ids_to_delete:
        del store[_BENCHMARKS][bid]
    
    # Cascade delete cutovers
    cutover_ids_to_delete = [
        cid for cid, c in store[_CUTOVERS].items()
        if c.get("service_id") == service_id
    ]
    for cid in cutover_ids_to_delete:
        del store[_CUTOVERS][cid]
    
    del store[_SERVICES][service_id]
    return True


# Benchmark Functions
def create_benchmark(store: dict[str, Any], data: BenchmarkCreate) -> dict:
    """Create a new benchmark."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Get service name
    service = store[_SERVICES].get(data.service_id)
    service_name = service.get("name") if service else None
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "service_name": service_name,
        "created_at": now,
        "updated_at": now,
    }
    store[_BENCHMARKS][record_id] = record
    return record


def get_benchmark(store: dict[str, Any], benchmark_id: str) -> Optional[dict]:
    """Get a benchmark by ID with service name."""
    benchmark = store[_BENCHMARKS].get(benchmark_id)
    if benchmark:
        service = store[_SERVICES].get(benchmark.get("service_id"))
        benchmark["service_name"] = service.get("name") if service else None
    return benchmark


def get_benchmarks(
    store: dict[str, Any],
    service_id: Optional[str] = None,
    result: Optional[str] = None,
    test_type: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List benchmarks with filtering, sorting, and pagination."""
    items = list(store[_BENCHMARKS].values())
    
    # Add service name to each item
    for item in items:
        service = store[_SERVICES].get(item.get("service_id"))
        item["service_name"] = service.get("name") if service else None
    
    # Filter by service_id
    if service_id:
        items = [i for i in items if i.get("service_id") == service_id]
    
    # Filter by result
    if result:
        items = [i for i in items if i.get("result") == result]
    
    # Filter by test_type
    if test_type:
        items = [i for i in items if i.get("test_type") == test_type]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if sort_by in ["test_type", "result"] else datetime.min
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def update_benchmark(store: dict[str, Any], benchmark_id: str, data: BenchmarkUpdate) -> Optional[dict]:
    """Update a benchmark."""
    record = store[_BENCHMARKS].get(benchmark_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Update service name
    service = store[_SERVICES].get(record.get("service_id"))
    record["service_name"] = service.get("name") if service else None
    
    return record


def delete_benchmark(store: dict[str, Any], benchmark_id: str) -> bool:
    """Delete a benchmark."""
    if benchmark_id not in store[_BENCHMARKS]:
        return False
    del store[_BENCHMARKS][benchmark_id]
    return True


# Cutover Functions
def create_cutover(store: dict[str, Any], data: CutoverCreate) -> dict:
    """Create a new cutover request."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Get service name
    service = store[_SERVICES].get(data.service_id)
    service_name = service.get("name") if service else None
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "service_name": service_name,
        "approval_status": "pending",
        "approved_by": None,
        "rejection_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_CUTOVERS][record_id] = record
    return record


def get_cutover(store: dict[str, Any], cutover_id: str) -> Optional[dict]:
    """Get a cutover by ID with service name."""
    cutover = store[_CUTOVERS].get(cutover_id)
    if cutover:
        service = store[_SERVICES].get(cutover.get("service_id"))
        cutover["service_name"] = service.get("name") if service else None
    return cutover


def get_cutovers(
    store: dict[str, Any],
    service_id: Optional[str] = None,
    approval_status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List cutovers with filtering, sorting, and pagination."""
    items = list(store[_CUTOVERS].values())
    
    # Add service name to each item
    for item in items:
        service = store[_SERVICES].get(item.get("service_id"))
        item["service_name"] = service.get("name") if service else None
    
    # Filter by service_id
    if service_id:
        items = [i for i in items if i.get("service_id") == service_id]
    
    # Filter by approval_status
    if approval_status:
        items = [i for i in items if i.get("approval_status") == approval_status]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if sort_by == "approval_status" else datetime.min
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def update_cutover(store: dict[str, Any], cutover_id: str, data: CutoverUpdate) -> Optional[dict]:
    """Update a cutover."""
    record = store[_CUTOVERS].get(cutover_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Update service name
    service = store[_SERVICES].get(record.get("service_id"))
    record["service_name"] = service.get("name") if service else None
    
    return record


def delete_cutover(store: dict[str, Any], cutover_id: str) -> bool:
    """Delete a cutover."""
    if cutover_id not in store[_CUTOVERS]:
        return False
    del store[_CUTOVERS][cutover_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get dashboard statistics."""
    services = list(store[_SERVICES].values())
    benchmarks = list(store[_BENCHMARKS].values())
    cutovers = list(store[_CUTOVERS].values())
    
    # Count services by status
    status_counts = {
        "pending": 0,
        "in_progress": 0,
        "converted": 0,
        "testing": 0,
        "approved": 0,
        "deployed": 0,
    }
    for service in services:
        status = service.get("status", "pending")
        if status in status_counts:
            status_counts[status] += 1
    
    # Count benchmarks
    benchmarks_passed = sum(1 for b in benchmarks if b.get("result") == "pass")
    benchmarks_failed = sum(1 for b in benchmarks if b.get("result") == "fail")
    
    # Count cutovers
    pending_cutovers = sum(1 for c in cutovers if c.get("approval_status") == "pending")
    approved_cutovers = sum(1 for c in cutovers if c.get("approval_status") == "approved")
    
    # Get 5 most recent services
    recent_services = sorted(services, key=lambda x: x.get("created_at", datetime.min), reverse=True)[:5]
    
    return {
        "total_services": len(services),
        "services_by_status": ServicesByStatus(**status_counts),
        "total_benchmarks": len(benchmarks),
        "benchmarks_passed": benchmarks_passed,
        "benchmarks_failed": benchmarks_failed,
        "pending_cutovers": pending_cutovers,
        "approved_cutovers": approved_cutovers,
        "recent_services": recent_services,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_SERVICES]:
        return  # Already seeded
    
    from src.schemas import ServiceCreate, BenchmarkCreate, CutoverCreate
    
    # Create sample services
    service1_data = ServiceCreate(
        name="User Authentication Service",
        description="Handles user login, registration, and token management",
        java_repository_url="https://github.com/company/auth-service-java",
        python_repository_url="https://github.com/company/auth-service-python",
        team="Platform Team",
        priority="critical",
        java_lines_of_code=15000,
        notes="High priority due to security requirements"
    )
    service1 = create_service(store, service1_data)
    if service1:
        service1["status"] = "in_progress"
        service1["conversion_progress"] = 65
        service1["python_lines_of_code"] = 8500
    
    service2_data = ServiceCreate(
        name="Payment Processing Service",
        description="Processes payments and handles transaction management",
        java_repository_url="https://github.com/company/payment-service-java",
        team="Payments Team",
        priority="critical",
        java_lines_of_code=22000,
        notes="PCI compliance required"
    )
    service2 = create_service(store, service2_data)
    if service2:
        service2["status"] = "pending"
        service2["conversion_progress"] = 0
    
    service3_data = ServiceCreate(
        name="Notification Service",
        description="Sends email, SMS, and push notifications",
        java_repository_url="https://github.com/company/notification-service-java",
        python_repository_url="https://github.com/company/notification-service-python",
        team="Communications Team",
        priority="medium",
        java_lines_of_code=8000,
        notes="Uses third-party APIs for SMS and push"
    )
    service3 = create_service(store, service3_data)
    if service3:
        service3["status"] = "testing"
        service3["conversion_progress"] = 90
        service3["python_lines_of_code"] = 5200
    
    service4_data = ServiceCreate(
        name="Inventory Management Service",
        description="Tracks product inventory and stock levels",
        java_repository_url="https://github.com/company/inventory-service-java",
        python_repository_url="https://github.com/company/inventory-service-python",
        team="Supply Chain Team",
        priority="high",
        java_lines_of_code=12000,
        notes="Integrates with warehouse management system"
    )
    service4 = create_service(store, service4_data)
    if service4:
        service4["status"] = "converted"
        service4["conversion_progress"] = 100
        service4["python_lines_of_code"] = 7800
    
    service5_data = ServiceCreate(
        name="Reporting Analytics Service",
        description="Generates business reports and analytics dashboards",
        java_repository_url="https://github.com/company/reporting-service-java",
        python_repository_url="https://github.com/company/reporting-service-python",
        team="Data Team",
        priority="low",
        java_lines_of_code=6000,
        notes="Uses data warehouse for queries"
    )
    service5 = create_service(store, service5_data)
    if service5:
        service5["status"] = "deployed"
        service5["conversion_progress"] = 100
        service5["python_lines_of_code"] = 4200
    
    # Create sample benchmarks
    if service1:
        benchmark1_data = BenchmarkCreate(
            service_id=service1["id"],
            test_type="latency",
            java_latency_ms=45.5,
            python_latency_ms=38.2,
            java_throughput_rps=1200.0,
            python_throughput_rps=1450.0,
            java_memory_mb=512.0,
            python_memory_mb=256.0,
            result="pass",
            notes="Python version shows 15% latency improvement"
        )
        create_benchmark(store, benchmark1_data)
    
    if service3:
        benchmark2_data = BenchmarkCreate(
            service_id=service3["id"],
            test_type="load",
            java_latency_ms=120.0,
            python_latency_ms=95.5,
            java_throughput_rps=800.0,
            python_throughput_rps=950.0,
            java_memory_mb=768.0,
            python_memory_mb=384.0,
            result="pass",
            notes="Load test with 1000 concurrent users"
        )
        create_benchmark(store, benchmark2_data)
    
    if service4:
        benchmark3_data = BenchmarkCreate(
            service_id=service4["id"],
            test_type="throughput",
            java_latency_ms=55.0,
            python_latency_ms=48.0,
            java_throughput_rps=2000.0,
            python_throughput_rps=2300.0,
            java_memory_mb=640.0,
            python_memory_mb=320.0,
            result="pass",
            notes="Throughput improved by 15%"
        )
        create_benchmark(store, benchmark3_data)
    
    if service4:
        benchmark4_data = BenchmarkCreate(
            service_id=service4["id"],
            test_type="stress",
            java_latency_ms=250.0,
            python_latency_ms=280.0,
            java_throughput_rps=500.0,
            python_throughput_rps=450.0,
            java_memory_mb=1024.0,
            python_memory_mb=896.0,
            result="fail",
            notes="Python version degrades faster under extreme load"
        )
        create_benchmark(store, benchmark4_data)
    
    # Create sample cutovers
    now = datetime.utcnow()
    
    if service4:
        cutover1_data = CutoverCreate(
            service_id=service4["id"],
            scheduled_date=now + timedelta(days=14),
            requested_by="John Smith",
            justification="All tests passed, ready for production",
            rollback_plan="Revert to Java service using blue-green deployment"
        )
        cutover1 = create_cutover(store, cutover1_data)
        if cutover1:
            cutover1["approval_status"] = "approved"
            cutover1["approved_by"] = "Sarah Johnson"
    
    if service3:
        cutover2_data = CutoverCreate(
            service_id=service3["id"],
            scheduled_date=now + timedelta(days=21),
            requested_by="Mike Davis",
            justification="Testing complete, pending final sign-off",
            rollback_plan="DNS failover to Java service"
        )
        create_cutover(store, cutover2_data)
    
    if service1:
        cutover3_data = CutoverCreate(
            service_id=service1["id"],
            scheduled_date=now + timedelta(days=30),
            requested_by="Emily Chen",
            justification="Critical security service - requires extended testing",
            rollback_plan="Kubernetes deployment rollback"
        )
        create_cutover(store, cutover3_data)