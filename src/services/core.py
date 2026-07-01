"""Core business logic for the Migration Dashboard API using in-memory storage."""
import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ServiceCreate, ServiceUpdate,
    BenchmarkCreate,
    TaskCreate, TaskUpdate,
)
from src.database import get_store


# Collection keys
SERVICES = "services"
BENCHMARKS = "benchmarks"
TASKS = "tasks"


# Priority ordering for sorting
PRIORITY_ORDER = {"low": 0, "medium": 1, "high": 2, "critical": 3}


# Service Functions
def create_service(store: dict[str, Any], data: ServiceCreate) -> Optional[dict]:
    """Create a new service with default status 'pending'."""
    # Check for unique name
    for service in store[SERVICES].values():
        if service["name"].lower() == data.name.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "created_at": now,
        "updated_at": now,
    }
    store[SERVICES][record_id] = record
    return record


def get_service(store: dict[str, Any], service_id: str) -> Optional[dict]:
    """Get a single service by ID."""
    return store[SERVICES].get(service_id)


def get_services(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get paginated list of services with optional filters."""
    items = list(store[SERVICES].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "name":
        items.sort(key=lambda i: i.get("name", "").lower(), reverse=reverse)
    elif sort_by == "target_latency_ms":
        items.sort(key=lambda i: i.get("target_latency_ms", 0), reverse=reverse)
    else:  # created_at
        items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=reverse)
    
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


def update_service(
    store: dict[str, Any],
    service_id: str,
    data: ServiceUpdate,
) -> Optional[Any]:
    """Update a service. Returns None if not found, 'duplicate' if name conflict."""
    record = store[SERVICES].get(service_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for unique name if being updated
    if "name" in update_data:
        for sid, service in store[SERVICES].items():
            if sid != service_id and service["name"].lower() == update_data["name"].lower():
                return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_service(store: dict[str, Any], service_id: str) -> bool:
    """Delete a service and cascade to related benchmarks and tasks."""
    if service_id not in store[SERVICES]:
        return False
    
    # Cascade delete benchmarks
    benchmarks_to_delete = [
        bid for bid, b in store[BENCHMARKS].items()
        if b.get("service_id") == service_id
    ]
    for bid in benchmarks_to_delete:
        del store[BENCHMARKS][bid]
    
    # Cascade delete tasks
    tasks_to_delete = [
        tid for tid, t in store[TASKS].items()
        if t.get("service_id") == service_id
    ]
    for tid in tasks_to_delete:
        del store[TASKS][tid]
    
    del store[SERVICES][service_id]
    return True


# Benchmark Functions
def create_benchmark(store: dict[str, Any], data: BenchmarkCreate) -> Optional[dict]:
    """Create a new benchmark, verifying service exists."""
    service = store[SERVICES].get(data.service_id)
    if not service:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Compute passed field
    passed = data.p99_latency_ms <= service["target_latency_ms"]
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "service_name": service["name"],
        "passed": passed,
        "created_at": now,
    }
    store[BENCHMARKS][record_id] = record
    return record


def get_benchmark(store: dict[str, Any], benchmark_id: str) -> Optional[dict]:
    """Get a single benchmark by ID with service_name."""
    benchmark = store[BENCHMARKS].get(benchmark_id)
    if not benchmark:
        return None
    
    # Ensure service_name is current
    service = store[SERVICES].get(benchmark.get("service_id"))
    if service:
        benchmark["service_name"] = service["name"]
    
    return benchmark


def get_benchmarks(
    store: dict[str, Any],
    service_id: Optional[str] = None,
    passed: Optional[bool] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get paginated list of benchmarks with optional filters."""
    items = list(store[BENCHMARKS].values())
    
    # Update service_name for each benchmark
    for item in items:
        service = store[SERVICES].get(item.get("service_id"))
        if service:
            item["service_name"] = service["name"]
    
    # Filter by service_id
    if service_id:
        items = [i for i in items if i.get("service_id") == service_id]
    
    # Filter by passed
    if passed is not None:
        items = [i for i in items if i.get("passed") == passed]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "p99_latency_ms":
        items.sort(key=lambda i: i.get("p99_latency_ms", 0), reverse=reverse)
    else:  # created_at
        items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=reverse)
    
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


def delete_benchmark(store: dict[str, Any], benchmark_id: str) -> bool:
    """Delete a benchmark record."""
    if benchmark_id not in store[BENCHMARKS]:
        return False
    del store[BENCHMARKS][benchmark_id]
    return True


# Task Functions
def _compute_is_overdue(task: dict) -> bool:
    """Compute is_overdue for a task."""
    if task.get("status") == "done":
        return False
    due_date = task.get("due_date")
    if not due_date:
        return False
    if isinstance(due_date, datetime):
        due_date = due_date.date()
    return due_date < date.today()


def create_task(store: dict[str, Any], data: TaskCreate) -> Optional[dict]:
    """Create a new task, verifying service exists."""
    service = store[SERVICES].get(data.service_id)
    if not service:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "service_name": service["name"],
        "status": "todo",
        "created_at": now,
        "updated_at": now,
    }
    record["is_overdue"] = _compute_is_overdue(record)
    store[TASKS][record_id] = record
    return record


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    """Get a single task by ID with service_name and is_overdue."""
    task = store[TASKS].get(task_id)
    if not task:
        return None
    
    # Ensure service_name is current
    service = store[SERVICES].get(task.get("service_id"))
    if service:
        task["service_name"] = service["name"]
    
    task["is_overdue"] = _compute_is_overdue(task)
    return task


def get_tasks(
    store: dict[str, Any],
    service_id: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get paginated list of tasks with optional filters."""
    items = list(store[TASKS].values())
    
    # Update service_name and is_overdue for each task
    for item in items:
        service = store[SERVICES].get(item.get("service_id"))
        if service:
            item["service_name"] = service["name"]
        item["is_overdue"] = _compute_is_overdue(item)
    
    # Filter by service_id
    if service_id:
        items = [i for i in items if i.get("service_id") == service_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Search by title
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "priority":
        items.sort(key=lambda i: PRIORITY_ORDER.get(i.get("priority", "low"), 0), reverse=reverse)
    elif sort_by == "due_date":
        def due_date_key(i):
            dd = i.get("due_date")
            if dd is None:
                return date.max if reverse else date.min
            if isinstance(dd, datetime):
                return dd.date()
            return dd
        items.sort(key=due_date_key, reverse=reverse)
    else:  # created_at
        items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=reverse)
    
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


def update_task(
    store: dict[str, Any],
    task_id: str,
    data: TaskUpdate,
) -> Optional[dict]:
    """Update a task."""
    record = store[TASKS].get(task_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["is_overdue"] = _compute_is_overdue(record)
    
    # Update service_name
    service = store[SERVICES].get(record.get("service_id"))
    if service:
        record["service_name"] = service["name"]
    
    return record


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    """Delete a task."""
    if task_id not in store[TASKS]:
        return False
    del store[TASKS][task_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get aggregated dashboard statistics."""
    services = list(store[SERVICES].values())
    tasks = list(store[TASKS].values())
    benchmarks = list(store[BENCHMARKS].values())
    
    # Services by status
    services_by_status = {
        "pending": 0,
        "in_progress": 0,
        "testing": 0,
        "deployed": 0,
        "rolled_back": 0,
    }
    for service in services:
        status = service.get("status", "pending")
        if status in services_by_status:
            services_by_status[status] += 1
    
    # Tasks by status
    tasks_by_status = {
        "todo": 0,
        "in_progress": 0,
        "review": 0,
        "done": 0,
    }
    overdue_tasks = 0
    for task in tasks:
        status = task.get("status", "todo")
        if status in tasks_by_status:
            tasks_by_status[status] += 1
        if _compute_is_overdue(task):
            overdue_tasks += 1
    
    # Recent benchmarks (last 30 days)
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    recent_benchmarks = [
        b for b in benchmarks
        if b.get("created_at") and b["created_at"] >= thirty_days_ago
    ]
    recent_passed = sum(1 for b in recent_benchmarks if b.get("passed", False))
    recent_failed = sum(1 for b in recent_benchmarks if not b.get("passed", True))
    
    # Average p99 latency
    avg_p99 = None
    if benchmarks:
        total_p99 = sum(b.get("p99_latency_ms", 0) for b in benchmarks)
        avg_p99 = round(total_p99 / len(benchmarks), 2)
    
    return {
        "total_services": len(services),
        "services_by_status": services_by_status,
        "total_tasks": len(tasks),
        "tasks_by_status": tasks_by_status,
        "overdue_tasks": overdue_tasks,
        "recent_benchmarks_passed": recent_passed,
        "recent_benchmarks_failed": recent_failed,
        "avg_p99_latency_ms": avg_p99,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[SERVICES]:
        return  # Already seeded
    
    # Create sample services
    service1_id = str(uuid.uuid4())
    service2_id = str(uuid.uuid4())
    service3_id = str(uuid.uuid4())
    service4_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    store[SERVICES][service1_id] = {
        "id": service1_id,
        "name": "Payment Processing Service",
        "description": "Core payment processing engine handling credit card transactions",
        "target_latency_ms": 50,
        "status": "in_progress",
        "repository_url": "https://github.com/company/payment-service",
        "owner": "Alice Chen",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=5),
    }
    
    store[SERVICES][service2_id] = {
        "id": service2_id,
        "name": "User Authentication Service",
        "description": "OAuth2 and JWT token management service",
        "target_latency_ms": 100,
        "status": "testing",
        "repository_url": "https://github.com/company/auth-service",
        "owner": "Bob Martinez",
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=2),
    }
    
    store[SERVICES][service3_id] = {
        "id": service3_id,
        "name": "Order Management Service",
        "description": "Order lifecycle management and tracking",
        "target_latency_ms": 75,
        "status": "pending",
        "repository_url": "https://github.com/company/order-service",
        "owner": "Carol Davis",
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=15),
    }
    
    store[SERVICES][service4_id] = {
        "id": service4_id,
        "name": "Notification Service",
        "description": "Email and push notification dispatch service",
        "target_latency_ms": 200,
        "status": "deployed",
        "repository_url": "https://github.com/company/notification-service",
        "owner": "David Kim",
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=1),
    }
    
    # Create sample benchmarks
    benchmark1_id = str(uuid.uuid4())
    benchmark2_id = str(uuid.uuid4())
    benchmark3_id = str(uuid.uuid4())
    benchmark4_id = str(uuid.uuid4())
    benchmark5_id = str(uuid.uuid4())
    
    store[BENCHMARKS][benchmark1_id] = {
        "id": benchmark1_id,
        "service_id": service1_id,
        "service_name": "Payment Processing Service",
        "p99_latency_ms": 45.5,
        "p95_latency_ms": 38.2,
        "p50_latency_ms": 22.1,
        "requests_per_second": 5000,
        "error_rate": 0.02,
        "passed": True,
        "notes": "Initial benchmark after core migration",
        "created_at": now - timedelta(days=10),
    }
    
    store[BENCHMARKS][benchmark2_id] = {
        "id": benchmark2_id,
        "service_id": service1_id,
        "service_name": "Payment Processing Service",
        "p99_latency_ms": 62.3,
        "p95_latency_ms": 48.7,
        "p50_latency_ms": 28.5,
        "requests_per_second": 4800,
        "error_rate": 0.15,
        "passed": False,
        "notes": "Regression after adding new payment method",
        "created_at": now - timedelta(days=5),
    }
    
    store[BENCHMARKS][benchmark3_id] = {
        "id": benchmark3_id,
        "service_id": service2_id,
        "service_name": "User Authentication Service",
        "p99_latency_ms": 85.2,
        "p95_latency_ms": 72.4,
        "p50_latency_ms": 45.8,
        "requests_per_second": 8000,
        "error_rate": 0.01,
        "passed": True,
        "notes": "Load test with 10k concurrent users",
        "created_at": now - timedelta(days=3),
    }
    
    store[BENCHMARKS][benchmark4_id] = {
        "id": benchmark4_id,
        "service_id": service4_id,
        "service_name": "Notification Service",
        "p99_latency_ms": 150.5,
        "p95_latency_ms": 120.3,
        "p50_latency_ms": 80.2,
        "requests_per_second": 15000,
        "error_rate": 0.005,
        "passed": True,
        "notes": "Production deployment benchmark",
        "created_at": now - timedelta(days=1),
    }
    
    store[BENCHMARKS][benchmark5_id] = {
        "id": benchmark5_id,
        "service_id": service3_id,
        "service_name": "Order Management Service",
        "p99_latency_ms": 95.8,
        "p95_latency_ms": 78.2,
        "p50_latency_ms": 52.3,
        "requests_per_second": 3000,
        "error_rate": 0.08,
        "passed": False,
        "notes": "Baseline benchmark before migration",
        "created_at": now - timedelta(days=12),
    }
    
    # Create sample tasks
    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())
    task5_id = str(uuid.uuid4())
    
    store[TASKS][task1_id] = {
        "id": task1_id,
        "service_id": service1_id,
        "service_name": "Payment Processing Service",
        "title": "Migrate credit card validation module",
        "description": "Convert C++ credit card validation logic to Python using Luhn algorithm",
        "status": "in_progress",
        "priority": "critical",
        "assignee": "Alice Chen",
        "due_date": date.today() + timedelta(days=7),
        "is_overdue": False,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=1),
    }
    
    store[TASKS][task2_id] = {
        "id": task2_id,
        "service_id": service1_id,
        "service_name": "Payment Processing Service",
        "title": "Update payment gateway integration",
        "description": "Refactor payment gateway SDK from C++ to Python async client",
        "status": "todo",
        "priority": "high",
        "assignee": "Alice Chen",
        "due_date": date.today() - timedelta(days=2),
        "is_overdue": True,
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=15),
    }
    
    store[TASKS][task3_id] = {
        "id": task3_id,
        "service_id": service2_id,
        "service_name": "User Authentication Service",
        "title": "Implement JWT token refresh mechanism",
        "description": "Add token refresh endpoint with sliding expiration",
        "status": "review",
        "priority": "high",
        "assignee": "Bob Martinez",
        "due_date": date.today() + timedelta(days=3),
        "is_overdue": False,
        "created_at": now - timedelta(days=8),
        "updated_at": now - timedelta(days=2),
    }
    
    store[TASKS][task4_id] = {
        "id": task4_id,
        "service_id": service3_id,
        "service_name": "Order Management Service",
        "title": "Design Python data models",
        "description": "Create Pydantic models for order entities",
        "status": "todo",
        "priority": "medium",
        "assignee": "Carol Davis",
        "due_date": date.today() + timedelta(days=14),
        "is_overdue": False,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }
    
    store[TASKS][task5_id] = {
        "id": task5_id,
        "service_id": service4_id,
        "service_name": "Notification Service",
        "title": "Write migration documentation",
        "description": "Document lessons learned and best practices from migration",
        "status": "done",
        "priority": "low",
        "assignee": "David Kim",
        "due_date": date.today() - timedelta(days=5),
        "is_overdue": False,
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=3),
    }