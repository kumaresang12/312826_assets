"""Core business logic for Code Migration Tracker API."""
import uuid
import random
from datetime import datetime
from typing import Any, Optional

from src.schemas import (
    ModuleCreate, ModuleUpdate,
    ValidationCreate,
    BenchmarkCreate,
)

_MODULES = "modules"
_VALIDATIONS = "validations"
_BENCHMARKS = "benchmarks"


# Module Functions
def create_module(store: dict[str, Any], data: ModuleCreate) -> Optional[dict]:
    """Create a new module with default status and progress."""
    # Check for unique name (case-insensitive)
    name_lower = data.name.lower()
    for existing in store[_MODULES].values():
        if existing.get("name", "").lower() == name_lower:
            return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "progress_percent": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[_MODULES][record_id] = record
    return record


def get_module(store: dict[str, Any], module_id: str) -> Optional[dict]:
    """Return module by ID."""
    return store[_MODULES].get(module_id)


def get_modules(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    source_language: str = None,
    has_ai_features: bool = None,
    sort_by: str = "created_at",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List all modules with filtering, sorting, and pagination."""
    items = list(store[_MODULES].values())

    # Search by name or description
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by source_language
    if source_language:
        items = [i for i in items if i.get("source_language") == source_language]

    # Filter by has_ai_features
    if has_ai_features is not None:
        items = [i for i in items if i.get("has_ai_features") == has_ai_features]

    # Sort
    reverse = (order == "desc")
    if sort_by == "progress_percent":
        items.sort(key=lambda i: i.get("progress_percent", 0), reverse=reverse)
    elif sort_by == "priority":
        priority_order = {"critical": 4, "high": 3, "medium": 2, "low": 1}
        items.sort(key=lambda i: priority_order.get(i.get("priority", "medium"), 2), reverse=reverse)
    elif sort_by == "name":
        items.sort(key=lambda i: i.get("name", "").lower(), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)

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


def update_module(store: dict[str, Any], module_id: str, data: ModuleUpdate) -> Optional[dict]:
    """Partial update of a module. Name is immutable after creation."""
    record = store[_MODULES].get(module_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # Name is immutable after creation - ignore any name update
    update_data.pop("name", None)

    # Validate progress_percent if provided
    if "progress_percent" in update_data:
        progress = update_data["progress_percent"]
        if progress < 0 or progress > 100:
            update_data["progress_percent"] = max(0, min(100, progress))

    # If status changes to validated, set progress to 100
    if update_data.get("status") == "validated":
        update_data["progress_percent"] = 100

    for field, value in update_data.items():
        record[field] = value

    record["updated_at"] = datetime.utcnow()
    return record


def delete_module(store: dict[str, Any], module_id: str) -> bool:
    """Delete a module and cascade delete related validations and benchmarks."""
    if module_id not in store[_MODULES]:
        return False

    # Cascade delete validations
    validation_ids_to_delete = [
        vid for vid, v in store[_VALIDATIONS].items()
        if v.get("module_id") == module_id
    ]
    for vid in validation_ids_to_delete:
        del store[_VALIDATIONS][vid]

    # Cascade delete benchmarks
    benchmark_ids_to_delete = [
        bid for bid, b in store[_BENCHMARKS].items()
        if b.get("module_id") == module_id
    ]
    for bid in benchmark_ids_to_delete:
        del store[_BENCHMARKS][bid]

    del store[_MODULES][module_id]
    return True


# Validation Functions
def create_validation(store: dict[str, Any], data: ValidationCreate) -> Optional[dict]:
    """Create a new validation run. Verify module exists and simulate execution."""
    module = store[_MODULES].get(data.module_id)
    if not module:
        return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    # Simulate parallel execution with mock outputs
    java_output = f"Java result for input: {data.test_input[:50]}..."
    python_output = f"Python result for input: {data.test_input[:50]}..."

    # Randomly determine if outputs match
    outputs_match = random.choice([True, True, True, False])  # 75% pass rate
    status = "passed" if outputs_match else "failed"
    execution_time = random.randint(50, 500)

    difference_summary = None if outputs_match else "Output values differ in decimal precision"

    record = {
        "id": record_id,
        "module_id": data.module_id,
        "module_name": module.get("name"),
        "test_input": data.test_input,
        "java_output": java_output,
        "python_output": python_output,
        "status": status,
        "execution_time_ms": execution_time,
        "difference_summary": difference_summary,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store[_VALIDATIONS][record_id] = record
    return record


def get_validation(store: dict[str, Any], validation_id: str) -> Optional[dict]:
    """Return validation by ID with module_name."""
    validation = store[_VALIDATIONS].get(validation_id)
    if not validation:
        return None

    # Join module_name
    module = store[_MODULES].get(validation.get("module_id"))
    validation["module_name"] = module.get("name") if module else None
    return validation


def get_validations(
    store: dict[str, Any],
    module_id: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List all validations with filtering, sorting, and pagination."""
    items = list(store[_VALIDATIONS].values())

    # Join module_name for all items
    for item in items:
        module = store[_MODULES].get(item.get("module_id"))
        item["module_name"] = module.get("name") if module else None

    # Filter by module_id
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = (order == "desc")
    if sort_by == "execution_time_ms":
        items.sort(key=lambda i: i.get("execution_time_ms") or 0, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)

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


def delete_validation(store: dict[str, Any], validation_id: str) -> bool:
    """Remove validation record."""
    if validation_id not in store[_VALIDATIONS]:
        return False
    del store[_VALIDATIONS][validation_id]
    return True


# Benchmark Functions
def create_benchmark(store: dict[str, Any], data: BenchmarkCreate) -> Optional[dict]:
    """Create a new benchmark. Verify module exists and compute improvement_percent."""
    module = store[_MODULES].get(data.module_id)
    if not module:
        return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    # Compute improvement_percent: ((java_value - python_value) / java_value) * 100
    improvement_percent = None
    if data.java_value > 0:
        improvement_percent = round(((data.java_value - data.python_value) / data.java_value) * 100, 2)

    record = {
        "id": record_id,
        "module_id": data.module_id,
        "module_name": module.get("name"),
        "metric_type": data.metric_type,
        "java_value": data.java_value,
        "python_value": data.python_value,
        "unit": data.unit,
        "improvement_percent": improvement_percent,
        "test_iterations": data.test_iterations,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store[_BENCHMARKS][record_id] = record
    return record


def get_benchmark(store: dict[str, Any], benchmark_id: str) -> Optional[dict]:
    """Return benchmark by ID with module_name."""
    benchmark = store[_BENCHMARKS].get(benchmark_id)
    if not benchmark:
        return None

    # Join module_name
    module = store[_MODULES].get(benchmark.get("module_id"))
    benchmark["module_name"] = module.get("name") if module else None
    return benchmark


def get_benchmarks(
    store: dict[str, Any],
    module_id: str = None,
    metric_type: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List all benchmarks with filtering, sorting, and pagination."""
    items = list(store[_BENCHMARKS].values())

    # Join module_name for all items
    for item in items:
        module = store[_MODULES].get(item.get("module_id"))
        item["module_name"] = module.get("name") if module else None

    # Filter by module_id
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]

    # Filter by metric_type
    if metric_type:
        items = [i for i in items if i.get("metric_type") == metric_type]

    # Sort
    reverse = (order == "desc")
    if sort_by == "python_value":
        items.sort(key=lambda i: i.get("python_value") or 0, reverse=reverse)
    elif sort_by == "java_value":
        items.sort(key=lambda i: i.get("java_value") or 0, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)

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


def delete_benchmark(store: dict[str, Any], benchmark_id: str) -> bool:
    """Remove benchmark record."""
    if benchmark_id not in store[_BENCHMARKS]:
        return False
    del store[_BENCHMARKS][benchmark_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Aggregate statistics for the migration dashboard."""
    modules = list(store[_MODULES].values())
    validations = list(store[_VALIDATIONS].values())

    total_modules = len(modules)
    modules_pending = sum(1 for m in modules if m.get("status") == "pending")
    modules_in_progress = sum(1 for m in modules if m.get("status") == "in_progress")
    modules_completed = sum(1 for m in modules if m.get("status") == "completed")
    modules_validated = sum(1 for m in modules if m.get("status") == "validated")
    ai_enabled_modules = sum(1 for m in modules if m.get("has_ai_features"))

    total_validations = len(validations)
    validations_passed = sum(1 for v in validations if v.get("status") == "passed")
    validations_failed = sum(1 for v in validations if v.get("status") == "failed")

    total_progress = sum(m.get("progress_percent", 0) for m in modules)
    average_progress_percent = round(total_progress / total_modules, 2) if total_modules > 0 else 0.0

    return {
        "total_modules": total_modules,
        "modules_pending": modules_pending,
        "modules_in_progress": modules_in_progress,
        "modules_completed": modules_completed,
        "modules_validated": modules_validated,
        "ai_enabled_modules": ai_enabled_modules,
        "total_validations": total_validations,
        "validations_passed": validations_passed,
        "validations_failed": validations_failed,
        "average_progress_percent": average_progress_percent,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store

    store = get_store()

    # Check if already seeded
    if store[_MODULES]:
        return

    # Create sample modules
    module1_data = ModuleCreate(
        name="User Authentication Service",
        description="Core authentication and authorization module handling JWT tokens and session management",
        source_language="java",
        target_language="python",
        source_path="/java/src/auth",
        target_path="/python/src/auth",
        has_ai_features=True,
        ai_capabilities="Anomaly detection for login attempts, ML-based fraud detection",
        priority="critical",
    )
    module1 = create_module(store, module1_data)
    if module1:
        module1["status"] = "in_progress"
        module1["progress_percent"] = 65

    module2_data = ModuleCreate(
        name="Data Processing Pipeline",
        description="ETL pipeline for transforming and loading customer transaction data",
        source_language="java",
        target_language="python",
        source_path="/java/src/etl",
        target_path="/python/src/etl",
        has_ai_features=True,
        ai_capabilities="Predictive data quality scoring, automated data cleansing",
        priority="high",
    )
    module2 = create_module(store, module2_data)
    if module2:
        module2["status"] = "completed"
        module2["progress_percent"] = 100

    module3_data = ModuleCreate(
        name="Notification Service",
        description="Multi-channel notification dispatcher for email, SMS, and push notifications",
        source_language="java",
        target_language="python",
        source_path="/java/src/notifications",
        target_path="/python/src/notifications",
        has_ai_features=False,
        priority="medium",
    )
    module3 = create_module(store, module3_data)
    if module3:
        module3["status"] = "pending"
        module3["progress_percent"] = 0

    module4_data = ModuleCreate(
        name="Recommendation Engine",
        description="Product recommendation system using collaborative filtering and content-based methods",
        source_language="java",
        target_language="python",
        source_path="/java/src/recommendations",
        target_path="/python/src/recommendations",
        has_ai_features=True,
        ai_capabilities="Deep learning embeddings, real-time personalization, A/B testing framework",
        priority="high",
    )
    module4 = create_module(store, module4_data)
    if module4:
        module4["status"] = "validated"
        module4["progress_percent"] = 100

    module5_data = ModuleCreate(
        name="Logging Framework",
        description="Centralized logging and monitoring infrastructure",
        source_language="java",
        target_language="python",
        source_path="/java/src/logging",
        target_path="/python/src/logging",
        has_ai_features=False,
        priority="low",
    )
    module5 = create_module(store, module5_data)
    if module5:
        module5["status"] = "in_progress"
        module5["progress_percent"] = 30

    # Create sample validations
    if module1:
        validation1_data = ValidationCreate(
            module_id=module1["id"],
            test_input='{"username": "testuser", "password": "secure123", "action": "login"}',
            notes="Testing basic login flow",
        )
        create_validation(store, validation1_data)

    if module2:
        validation2_data = ValidationCreate(
            module_id=module2["id"],
            test_input='{"records": [{"id": 1, "amount": 100.50}, {"id": 2, "amount": 250.75}]}',
            notes="ETL transformation test with sample records",
        )
        create_validation(store, validation2_data)

    if module4:
        validation3_data = ValidationCreate(
            module_id=module4["id"],
            test_input='{"user_id": "u123", "product_history": ["p1", "p2", "p3"], "context": "homepage"}',
            notes="Recommendation accuracy test",
        )
        create_validation(store, validation3_data)

    # Create sample benchmarks
    if module1:
        benchmark1_data = BenchmarkCreate(
            module_id=module1["id"],
            metric_type="latency",
            java_value=45.5,
            python_value=38.2,
            unit="ms",
            test_iterations=10000,
            notes="Login endpoint latency comparison",
        )
        create_benchmark(store, benchmark1_data)

    if module2:
        benchmark2_data = BenchmarkCreate(
            module_id=module2["id"],
            metric_type="throughput",
            java_value=5000.0,
            python_value=5200.0,
            unit="records/sec",
            test_iterations=50000,
            notes="ETL pipeline throughput test",
        )
        create_benchmark(store, benchmark2_data)

        benchmark3_data = BenchmarkCreate(
            module_id=module2["id"],
            metric_type="memory",
            java_value=512.0,
            python_value=384.0,
            unit="MB",
            test_iterations=1000,
            notes="Peak memory usage during batch processing",
        )
        create_benchmark(store, benchmark3_data)

    if module4:
        benchmark4_data = BenchmarkCreate(
            module_id=module4["id"],
            metric_type="latency",
            java_value=120.0,
            python_value=85.5,
            unit="ms",
            test_iterations=5000,
            notes="Recommendation generation latency",
        )
        create_benchmark(store, benchmark4_data)

        benchmark5_data = BenchmarkCreate(
            module_id=module4["id"],
            metric_type="cpu",
            java_value=75.0,
            python_value=62.0,
            unit="%",
            test_iterations=1000,
            notes="CPU utilization under load",
        )
        create_benchmark(store, benchmark5_data)