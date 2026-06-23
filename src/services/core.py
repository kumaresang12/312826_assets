import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ProjectCreate, ProjectUpdate,
    MigrationTaskCreate, MigrationTaskUpdate,
    TestRunCreate
)
from src.database import get_store

PROJECTS_COLLECTION = "projects"
TASKS_COLLECTION = "migration_tasks"
TEST_RUNS_COLLECTION = "test_runs"


def _compute_project_stats(store: dict[str, Any], project_id: str) -> dict:
    """Compute total_tasks, completed_tasks, and progress_percentage for a project."""
    tasks = [t for t in store[TASKS_COLLECTION].values() if t.get("project_id") == project_id]
    total_tasks = len(tasks)
    completed_tasks = sum(1 for t in tasks if t.get("status") == "completed")
    progress_percentage = round((completed_tasks / total_tasks * 100)) if total_tasks > 0 else 0
    return {
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "progress_percentage": progress_percentage
    }


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    """Add computed fields to a project."""
    stats = _compute_project_stats(store, project["id"])
    return {**project, **stats}


def _get_task_test_stats(store: dict[str, Any], task_id: str) -> dict:
    """Get test run count and last test result for a task."""
    test_runs = [tr for tr in store[TEST_RUNS_COLLECTION].values() if tr.get("task_id") == task_id]
    test_run_count = len(test_runs)
    last_test_result = None
    if test_runs:
        sorted_runs = sorted(test_runs, key=lambda x: x.get("executed_at", ""), reverse=True)
        last_test_result = sorted_runs[0].get("result")
    return {"test_run_count": test_run_count, "last_test_result": last_test_result}


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    """Add computed fields to a task."""
    project = store[PROJECTS_COLLECTION].get(task.get("project_id"))
    project_name = project.get("name") if project else None
    test_stats = _get_task_test_stats(store, task["id"])
    return {**task, "project_name": project_name, **test_stats}


def _enrich_test_run(store: dict[str, Any], test_run: dict) -> dict:
    """Add computed fields to a test run."""
    task = store[TASKS_COLLECTION].get(test_run.get("task_id"))
    task_name = task.get("name") if task else None
    project_id = task.get("project_id") if task else None
    project = store[PROJECTS_COLLECTION].get(project_id) if project_id else None
    project_name = project.get("name") if project else None
    return {
        **test_run,
        "task_name": task_name,
        "project_id": project_id,
        "project_name": project_name
    }


# Project CRUD functions
def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[PROJECTS_COLLECTION][record_id] = record
    return _enrich_project(store, record)


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store[PROJECTS_COLLECTION].get(project_id)
    if not project:
        return None
    return _enrich_project(store, project)


def get_projects(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[PROJECTS_COLLECTION].values())
    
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
    
    # Enrich with computed fields for sorting
    enriched_items = [_enrich_project(store, i) for i in items]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "progress_percentage":
        enriched_items.sort(key=lambda i: i.get("progress_percentage", 0), reverse=reverse)
    elif sort_by == "target_date":
        enriched_items.sort(key=lambda i: i.get("target_date") or date.max, reverse=reverse)
    else:
        enriched_items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(enriched_items)
    start = (page - 1) * page_size
    paginated = enriched_items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    record = store[PROJECTS_COLLECTION].get(project_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_project(store, record)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store[PROJECTS_COLLECTION]:
        return False
    
    # Cascade delete tasks and their test runs
    tasks_to_delete = [t["id"] for t in store[TASKS_COLLECTION].values() if t.get("project_id") == project_id]
    for task_id in tasks_to_delete:
        # Delete test runs for this task
        test_runs_to_delete = [tr["id"] for tr in store[TEST_RUNS_COLLECTION].values() if tr.get("task_id") == task_id]
        for tr_id in test_runs_to_delete:
            del store[TEST_RUNS_COLLECTION][tr_id]
        del store[TASKS_COLLECTION][task_id]
    
    del store[PROJECTS_COLLECTION][project_id]
    return True


def get_project_stats(store: dict[str, Any], project_id: str) -> dict:
    tasks = [t for t in store[TASKS_COLLECTION].values() if t.get("project_id") == project_id]
    task_ids = [t["id"] for t in tasks]
    test_runs = [tr for tr in store[TEST_RUNS_COLLECTION].values() if tr.get("task_id") in task_ids]
    
    # Tasks by status
    tasks_by_status = {}
    for task in tasks:
        status = task.get("status", "pending")
        tasks_by_status[status] = tasks_by_status.get(status, 0) + 1
    
    # Tasks by priority
    tasks_by_priority = {}
    for task in tasks:
        priority = task.get("priority", "medium")
        tasks_by_priority[priority] = tasks_by_priority.get(priority, 0) + 1
    
    # Test runs by type
    test_runs_by_type = {}
    for tr in test_runs:
        test_type = tr.get("test_type")
        test_runs_by_type[test_type] = test_runs_by_type.get(test_type, 0) + 1
    
    # Test runs by result
    test_runs_by_result = {}
    for tr in test_runs:
        result = tr.get("result")
        test_runs_by_result[result] = test_runs_by_result.get(result, 0) + 1
    
    # Overall pass rate
    total_test_runs = len(test_runs)
    passed_count = test_runs_by_result.get("passed", 0)
    overall_pass_rate = round((passed_count / total_test_runs * 100), 2) if total_test_runs > 0 else 0.0
    
    return {
        "project_id": project_id,
        "total_tasks": len(tasks),
        "tasks_by_status": tasks_by_status,
        "tasks_by_priority": tasks_by_priority,
        "total_test_runs": total_test_runs,
        "test_runs_by_type": test_runs_by_type,
        "test_runs_by_result": test_runs_by_result,
        "overall_pass_rate": overall_pass_rate
    }


# Migration Task CRUD functions
def create_migration_task(store: dict[str, Any], data: MigrationTaskCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[TASKS_COLLECTION][record_id] = record
    return _enrich_task(store, record)


def get_migration_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store[TASKS_COLLECTION].get(task_id)
    if not task:
        return None
    return _enrich_task(store, task)


def get_migration_tasks(
    store: dict[str, Any],
    project_id: str = None,
    status: str = None,
    priority: str = None,
    search: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[TASKS_COLLECTION].values())
    
    # Filter by project_id
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Search by name or source_file_path
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("source_file_path", "")).lower()
        ]
    
    # Enrich items
    enriched_items = [_enrich_task(store, i) for i in items]
    
    # Sort
    reverse = (order == "desc")
    priority_order = {"critical": 4, "high": 3, "medium": 2, "low": 1}
    status_order = {"blocked": 6, "testing": 5, "code_review": 4, "in_progress": 3, "pending": 2, "completed": 1}
    
    if sort_by == "priority":
        enriched_items.sort(key=lambda i: priority_order.get(i.get("priority", "medium"), 2), reverse=reverse)
    elif sort_by == "status":
        enriched_items.sort(key=lambda i: status_order.get(i.get("status", "pending"), 2), reverse=reverse)
    else:
        enriched_items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(enriched_items)
    start = (page - 1) * page_size
    paginated = enriched_items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_migration_task(store: dict[str, Any], task_id: str, data: MigrationTaskUpdate) -> Optional[dict]:
    record = store[TASKS_COLLECTION].get(task_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_task(store, record)


def delete_migration_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[TASKS_COLLECTION]:
        return False
    
    # Cascade delete test runs
    test_runs_to_delete = [tr["id"] for tr in store[TEST_RUNS_COLLECTION].values() if tr.get("task_id") == task_id]
    for tr_id in test_runs_to_delete:
        del store[TEST_RUNS_COLLECTION][tr_id]
    
    del store[TASKS_COLLECTION][task_id]
    return True


# Test Run CRUD functions
def create_test_run(store: dict[str, Any], data: TestRunCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "executed_at": now,
        "created_at": now,
    }
    store[TEST_RUNS_COLLECTION][record_id] = record
    return _enrich_test_run(store, record)


def get_test_run(store: dict[str, Any], test_run_id: str) -> Optional[dict]:
    test_run = store[TEST_RUNS_COLLECTION].get(test_run_id)
    if not test_run:
        return None
    return _enrich_test_run(store, test_run)


def get_test_runs(
    store: dict[str, Any],
    project_id: str = None,
    task_id: str = None,
    test_type: str = None,
    result: str = None,
    sort_by: str = "executed_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[TEST_RUNS_COLLECTION].values())
    
    # Filter by task_id
    if task_id:
        items = [i for i in items if i.get("task_id") == task_id]
    
    # Filter by project_id (via task join)
    if project_id:
        task_ids_in_project = [t["id"] for t in store[TASKS_COLLECTION].values() if t.get("project_id") == project_id]
        items = [i for i in items if i.get("task_id") in task_ids_in_project]
    
    # Filter by test_type
    if test_type:
        items = [i for i in items if i.get("test_type") == test_type]
    
    # Filter by result
    if result:
        items = [i for i in items if i.get("result") == result]
    
    # Enrich items
    enriched_items = [_enrich_test_run(store, i) for i in items]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "duration_seconds":
        enriched_items.sort(key=lambda i: i.get("duration_seconds") or 0, reverse=reverse)
    else:
        enriched_items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(enriched_items)
    start = (page - 1) * page_size
    paginated = enriched_items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def delete_test_run(store: dict[str, Any], test_run_id: str) -> bool:
    if test_run_id not in store[TEST_RUNS_COLLECTION]:
        return False
    del store[TEST_RUNS_COLLECTION][test_run_id]
    return True


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[PROJECTS_COLLECTION]:
        return  # Already seeded
    
    # Create sample projects
    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    project3_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    store[PROJECTS_COLLECTION][project1_id] = {
        "id": project1_id,
        "name": "E-Commerce Platform Migration",
        "description": "Migrating the legacy Java Spring Boot e-commerce backend to Python FastAPI",
        "source_repository": "https://github.com/company/ecommerce-java",
        "target_repository": "https://github.com/company/ecommerce-python",
        "target_date": (date.today() + timedelta(days=90)),
        "status": "in_progress",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=2),
    }
    
    store[PROJECTS_COLLECTION][project2_id] = {
        "id": project2_id,
        "name": "Payment Gateway Service",
        "description": "Converting payment processing microservice from Java to Python",
        "source_repository": "https://github.com/company/payment-gateway-java",
        "target_repository": "https://github.com/company/payment-gateway-python",
        "target_date": (date.today() + timedelta(days=60)),
        "status": "planning",
        "created_at": now - timedelta(days=14),
        "updated_at": now - timedelta(days=14),
    }
    
    store[PROJECTS_COLLECTION][project3_id] = {
        "id": project3_id,
        "name": "Inventory Management System",
        "description": "Full migration of inventory tracking and warehouse management system",
        "source_repository": "https://github.com/company/inventory-java",
        "target_repository": "https://github.com/company/inventory-python",
        "target_date": (date.today() + timedelta(days=120)),
        "status": "testing",
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=1),
    }
    
    # Create sample migration tasks
    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())
    task5_id = str(uuid.uuid4())
    
    store[TASKS_COLLECTION][task1_id] = {
        "id": task1_id,
        "project_id": project1_id,
        "name": "User Authentication Service",
        "description": "Migrate JWT-based authentication from Spring Security to FastAPI",
        "source_file_path": "src/main/java/com/company/auth/AuthService.java",
        "target_file_path": "src/services/auth_service.py",
        "priority": "critical",
        "status": "completed",
        "assignee": "Alice Johnson",
        "notes": "Completed ahead of schedule. All unit tests passing.",
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=5),
    }
    
    store[TASKS_COLLECTION][task2_id] = {
        "id": task2_id,
        "project_id": project1_id,
        "name": "Product Catalog API",
        "description": "Convert product CRUD operations and search functionality",
        "source_file_path": "src/main/java/com/company/catalog/ProductController.java",
        "target_file_path": "src/routes/products.py",
        "priority": "high",
        "status": "in_progress",
        "assignee": "Bob Smith",
        "notes": "Working on search optimization",
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=1),
    }
    
    store[TASKS_COLLECTION][task3_id] = {
        "id": task3_id,
        "project_id": project1_id,
        "name": "Order Processing Service",
        "description": "Migrate order creation, validation, and fulfillment logic",
        "source_file_path": "src/main/java/com/company/orders/OrderService.java",
        "target_file_path": "src/services/order_service.py",
        "priority": "high",
        "status": "code_review",
        "assignee": "Carol Davis",
        "notes": "Awaiting review from senior developer",
        "created_at": now - timedelta(days=18),
        "updated_at": now - timedelta(days=2),
    }
    
    store[TASKS_COLLECTION][task4_id] = {
        "id": task4_id,
        "project_id": project3_id,
        "name": "Stock Level Tracker",
        "description": "Real-time inventory tracking and alert system",
        "source_file_path": "src/main/java/com/company/inventory/StockTracker.java",
        "target_file_path": "src/services/stock_tracker.py",
        "priority": "medium",
        "status": "testing",
        "assignee": "David Wilson",
        "notes": "Integration tests in progress",
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=3),
    }
    
    store[TASKS_COLLECTION][task5_id] = {
        "id": task5_id,
        "project_id": project3_id,
        "name": "Warehouse Location Service",
        "description": "Warehouse and bin location management",
        "source_file_path": "src/main/java/com/company/inventory/WarehouseService.java",
        "target_file_path": "src/services/warehouse_service.py",
        "priority": "low",
        "status": "pending",
        "assignee": None,
        "notes": None,
        "created_at": now - timedelta(days=40),
        "updated_at": now - timedelta(days=40),
    }
    
    # Create sample test runs
    test_run1_id = str(uuid.uuid4())
    test_run2_id = str(uuid.uuid4())
    test_run3_id = str(uuid.uuid4())
    test_run4_id = str(uuid.uuid4())
    test_run5_id = str(uuid.uuid4())
    
    store[TEST_RUNS_COLLECTION][test_run1_id] = {
        "id": test_run1_id,
        "task_id": task1_id,
        "test_type": "unit",
        "result": "passed",
        "total_tests": 45,
        "passed_tests": 45,
        "failed_tests": 0,
        "duration_seconds": 12.5,
        "output_log": "All 45 unit tests passed successfully.",
        "error_message": None,
        "executed_at": now - timedelta(days=6),
        "created_at": now - timedelta(days=6),
    }
    
    store[TEST_RUNS_COLLECTION][test_run2_id] = {
        "id": test_run2_id,
        "task_id": task1_id,
        "test_type": "integration",
        "result": "passed",
        "total_tests": 20,
        "passed_tests": 20,
        "failed_tests": 0,
        "duration_seconds": 45.2,
        "output_log": "Integration tests completed. All authentication flows verified.",
        "error_message": None,
        "executed_at": now - timedelta(days=5),
        "created_at": now - timedelta(days=5),
    }
    
    store[TEST_RUNS_COLLECTION][test_run3_id] = {
        "id": test_run3_id,
        "task_id": task2_id,
        "test_type": "unit",
        "result": "failed",
        "total_tests": 30,
        "passed_tests": 27,
        "failed_tests": 3,
        "duration_seconds": 8.7,
        "output_log": "27/30 tests passed. 3 failures in search functionality.",
        "error_message": "AssertionError: Expected 10 results, got 8 in test_fuzzy_search",
        "executed_at": now - timedelta(days=2),
        "created_at": now - timedelta(days=2),
    }
    
    store[TEST_RUNS_COLLECTION][test_run4_id] = {
        "id": test_run4_id,
        "task_id": task4_id,
        "test_type": "integration",
        "result": "passed",
        "total_tests": 15,
        "passed_tests": 15,
        "failed_tests": 0,
        "duration_seconds": 32.1,
        "output_log": "All stock tracking integration tests passed.",
        "error_message": None,
        "executed_at": now - timedelta(days=4),
        "created_at": now - timedelta(days=4),
    }
    
    store[TEST_RUNS_COLLECTION][test_run5_id] = {
        "id": test_run5_id,
        "task_id": task4_id,
        "test_type": "regression",
        "result": "error",
        "total_tests": 25,
        "passed_tests": 18,
        "failed_tests": 2,
        "duration_seconds": 55.8,
        "output_log": "Regression test suite encountered errors.",
        "error_message": "ConnectionError: Database connection timeout during batch test",
        "executed_at": now - timedelta(days=3),
        "created_at": now - timedelta(days=3),
    }