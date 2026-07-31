import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Union
from src.schemas import (
    ApplicationCreate, ApplicationUpdate,
    TaskCreate, TaskUpdate,
    TestResultCreate,
    ApplicationsByStatus, TasksByStatus
)

_APPLICATIONS = "applications"
_TASKS = "tasks"
_TEST_RESULTS = "test_results"

_task_counter = 0


def _next_task_number(store: dict[str, Any]) -> str:
    global _task_counter
    _task_counter = max(_task_counter, len(store[_TASKS]))
    _task_counter += 1
    return f"TASK-{_task_counter:03d}"


def _check_application_name_unique(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    name_lower = name.lower()
    for app_id, app in store[_APPLICATIONS].items():
        if app_id != exclude_id and app.get("name", "").lower() == name_lower:
            return False
    return True


def _compute_is_overdue(task: dict) -> bool:
    due_date = task.get("due_date")
    status = task.get("status")
    if due_date is None:
        return False
    if status in ("completed", "cancelled"):
        return False
    if isinstance(due_date, str):
        due_date = date.fromisoformat(due_date)
    return due_date < date.today()


def _get_application_name(store: dict[str, Any], application_id: str) -> str:
    app = store[_APPLICATIONS].get(application_id)
    return app.get("name", "") if app else ""


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    enriched = dict(task)
    enriched["is_overdue"] = _compute_is_overdue(task)
    enriched["application_name"] = _get_application_name(store, task.get("application_id", ""))
    return enriched


def _enrich_test_result(store: dict[str, Any], result: dict) -> dict:
    enriched = dict(result)
    enriched["application_name"] = _get_application_name(store, result.get("application_id", ""))
    return enriched


# Application Functions
def create_application(store: dict[str, Any], data: ApplicationCreate) -> Optional[dict]:
    if not _check_application_name_unique(store, data.name):
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "not_started",
        "progress_percent": 0,
        "rollout_percentage": 0,
        "current_bundle_size_kb": None,
        "current_lighthouse_score": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_APPLICATIONS][record_id] = record
    return record


def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    return store[_APPLICATIONS].get(application_id)


def get_applications(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    wave: Optional[int] = None,
    sort_by: str = "wave",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_APPLICATIONS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if wave is not None:
        items = [i for i in items if i.get("wave") == wave]
    
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(sort_by, str) else 0
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_application(store: dict[str, Any], application_id: str, data: ApplicationUpdate) -> Optional[Union[dict, str]]:
    record = store[_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "name" in update_data and update_data["name"] != record.get("name"):
        if not _check_application_name_unique(store, update_data["name"], exclude_id=application_id):
            return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_application(store: dict[str, Any], application_id: str) -> bool:
    if application_id not in store[_APPLICATIONS]:
        return False
    
    del store[_APPLICATIONS][application_id]
    
    tasks_to_delete = [tid for tid, task in store[_TASKS].items() if task.get("application_id") == application_id]
    for tid in tasks_to_delete:
        del store[_TASKS][tid]
    
    results_to_delete = [rid for rid, result in store[_TEST_RESULTS].items() if result.get("application_id") == application_id]
    for rid in results_to_delete:
        del store[_TEST_RESULTS][rid]
    
    return True


# Task Functions
def create_task(store: dict[str, Any], data: TaskCreate) -> Optional[dict]:
    if data.application_id not in store[_APPLICATIONS]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    task_number = _next_task_number(store)
    
    record = {
        "id": record_id,
        "task_number": task_number,
        "application_id": data.application_id,
        "title": data.title,
        "description": data.description,
        "status": "pending",
        "priority": data.priority or "medium",
        "assignee": data.assignee,
        "due_date": data.due_date,
        "notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_TASKS][record_id] = record
    return _enrich_task(store, record)


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store[_TASKS].get(task_id)
    if task is None:
        return None
    return _enrich_task(store, task)


def get_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    application_id: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    assignee: Optional[str] = None,
    sort_by: str = "due_date",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_TASKS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]
    
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    if assignee:
        items = [i for i in items if i.get("assignee") == assignee]
    
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            if sort_by == "due_date":
                return date.max if not reverse else date.min
            return "" if isinstance(sort_by, str) else 0
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]
    
    enriched = [_enrich_task(store, task) for task in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[dict]:
    record = store[_TASKS].get(task_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_task(store, record)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[_TASKS]:
        return False
    del store[_TASKS][task_id]
    return True


# TestResult Functions
def create_test_result(store: dict[str, Any], data: TestResultCreate) -> Optional[Union[dict, str]]:
    if data.application_id not in store[_APPLICATIONS]:
        return None
    
    if data.passed_tests + data.failed_tests + data.skipped_tests > data.total_tests:
        return "validation_error"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "executed_at": now,
        "created_at": now,
    }
    store[_TEST_RESULTS][record_id] = record
    return _enrich_test_result(store, record)


def get_test_result(store: dict[str, Any], test_result_id: str) -> Optional[dict]:
    result = store[_TEST_RESULTS].get(test_result_id)
    if result is None:
        return None
    return _enrich_test_result(store, result)


def get_test_results(
    store: dict[str, Any],
    application_id: Optional[str] = None,
    test_type: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "executed_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_TEST_RESULTS].values())
    
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    if test_type:
        items = [i for i in items if i.get("test_type") == test_type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    
    def sort_key(item):
        if sort_by == "coverage":
            val = item.get("coverage_percent")
        else:
            val = item.get(sort_by)
        if val is None:
            return datetime.min if sort_by in ("executed_at", "created_at") else 0
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]
    
    enriched = [_enrich_test_result(store, result) for result in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def delete_test_result(store: dict[str, Any], test_result_id: str) -> bool:
    if test_result_id not in store[_TEST_RESULTS]:
        return False
    del store[_TEST_RESULTS][test_result_id]
    return True


# Dashboard Function
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    applications = list(store[_APPLICATIONS].values())
    tasks = list(store[_TASKS].values())
    test_results = list(store[_TEST_RESULTS].values())
    
    total_applications = len(applications)
    
    apps_by_status = {
        "not_started": 0,
        "in_progress": 0,
        "testing": 0,
        "deployed": 0,
        "completed": 0,
    }
    for app in applications:
        status = app.get("status", "not_started")
        if status in apps_by_status:
            apps_by_status[status] += 1
    
    total_tasks = len(tasks)
    
    tasks_by_status = {
        "pending": 0,
        "in_progress": 0,
        "blocked": 0,
        "completed": 0,
        "cancelled": 0,
    }
    overdue_count = 0
    for task in tasks:
        status = task.get("status", "pending")
        if status in tasks_by_status:
            tasks_by_status[status] += 1
        if _compute_is_overdue(task):
            overdue_count += 1
    
    if applications:
        total_progress = sum(app.get("progress_percent", 0) for app in applications)
        average_progress = total_progress / len(applications)
    else:
        average_progress = 0.0
    
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    recent_results = [
        r for r in test_results
        if r.get("executed_at") and r.get("executed_at") >= thirty_days_ago
    ]
    
    if recent_results:
        total_passed = sum(r.get("passed_tests", 0) for r in recent_results)
        total_failed = sum(r.get("failed_tests", 0) for r in recent_results)
        if total_passed + total_failed > 0:
            recent_test_pass_rate = (total_passed / (total_passed + total_failed)) * 100
        else:
            recent_test_pass_rate = None
    else:
        recent_test_pass_rate = None
    
    return {
        "total_applications": total_applications,
        "applications_by_status": ApplicationsByStatus(**apps_by_status),
        "total_tasks": total_tasks,
        "tasks_by_status": TasksByStatus(**tasks_by_status),
        "overdue_tasks": overdue_count,
        "average_progress_percent": round(average_progress, 2),
        "recent_test_pass_rate": round(recent_test_pass_rate, 2) if recent_test_pass_rate is not None else None,
    }


# Seed Data
def seed_data() -> None:
    from src.database import get_store
    store = get_store()
    
    if store[_APPLICATIONS]:
        return
    
    global _task_counter
    _task_counter = 0
    
    app1_id = str(uuid.uuid4())
    app2_id = str(uuid.uuid4())
    app3_id = str(uuid.uuid4())
    
    now = datetime.utcnow()
    
    store[_APPLICATIONS][app1_id] = {
        "id": app1_id,
        "name": "Customer Portal",
        "description": "Main customer-facing web application for account management and service requests",
        "wave": 1,
        "status": "in_progress",
        "tech_lead": "Sarah Chen",
        "progress_percent": 65,
        "target_bundle_size_kb": 500,
        "target_lighthouse_score": 90,
        "current_bundle_size_kb": 720,
        "current_lighthouse_score": 75,
        "rollout_percentage": 25,
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=2),
    }
    
    store[_APPLICATIONS][app2_id] = {
        "id": app2_id,
        "name": "Admin Dashboard",
        "description": "Internal administration panel for managing users and system configuration",
        "wave": 2,
        "status": "testing",
        "tech_lead": "Marcus Johnson",
        "progress_percent": 85,
        "target_bundle_size_kb": 400,
        "target_lighthouse_score": 85,
        "current_bundle_size_kb": 450,
        "current_lighthouse_score": 82,
        "rollout_percentage": 50,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=1),
    }
    
    store[_APPLICATIONS][app3_id] = {
        "id": app3_id,
        "name": "Reporting Module",
        "description": "Analytics and reporting interface for business intelligence",
        "wave": 3,
        "status": "not_started",
        "tech_lead": "Emily Rodriguez",
        "progress_percent": 0,
        "target_bundle_size_kb": 600,
        "target_lighthouse_score": 80,
        "current_bundle_size_kb": None,
        "current_lighthouse_score": None,
        "rollout_percentage": 0,
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=15),
    }
    
    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())
    task5_id = str(uuid.uuid4())
    
    _task_counter = 0
    
    store[_TASKS][task1_id] = {
        "id": task1_id,
        "task_number": "TASK-001",
        "application_id": app1_id,
        "title": "Migrate authentication module to React",
        "description": "Convert Angular authentication components including login, logout, and session management",
        "status": "completed",
        "priority": "critical",
        "assignee": "David Kim",
        "due_date": date.today() - timedelta(days=5),
        "notes": "Successfully migrated with full test coverage",
        "created_at": now - timedelta(days=40),
        "updated_at": now - timedelta(days=5),
    }
    
    store[_TASKS][task2_id] = {
        "id": task2_id,
        "task_number": "TASK-002",
        "application_id": app1_id,
        "title": "Convert dashboard widgets to React components",
        "description": "Migrate all dashboard widget components including charts, metrics, and alerts",
        "status": "in_progress",
        "priority": "high",
        "assignee": "Lisa Wang",
        "due_date": date.today() + timedelta(days=7),
        "notes": None,
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=1),
    }
    
    store[_TASKS][task3_id] = {
        "id": task3_id,
        "task_number": "TASK-003",
        "application_id": app1_id,
        "title": "Update state management to Redux Toolkit",
        "description": "Replace NgRx with Redux Toolkit for global state management",
        "status": "blocked",
        "priority": "high",
        "assignee": "James Wilson",
        "due_date": date.today() - timedelta(days=3),
        "notes": "Blocked waiting for authentication module completion",
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=2),
    }
    
    store[_TASKS][task4_id] = {
        "id": task4_id,
        "task_number": "TASK-004",
        "application_id": app2_id,
        "title": "Performance optimization for admin tables",
        "description": "Implement virtualization for large data tables in admin panel",
        "status": "in_progress",
        "priority": "medium",
        "assignee": "Anna Martinez",
        "due_date": date.today() + timedelta(days=14),
        "notes": None,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=3),
    }
    
    store[_TASKS][task5_id] = {
        "id": task5_id,
        "task_number": "TASK-005",
        "application_id": app2_id,
        "title": "Accessibility audit and fixes",
        "description": "Complete WCAG 2.1 AA compliance review and implement necessary fixes",
        "status": "pending",
        "priority": "medium",
        "assignee": None,
        "due_date": date.today() + timedelta(days=21),
        "notes": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }
    
    _task_counter = 5
    
    test1_id = str(uuid.uuid4())
    test2_id = str(uuid.uuid4())
    test3_id = str(uuid.uuid4())
    test4_id = str(uuid.uuid4())
    
    store[_TEST_RESULTS][test1_id] = {
        "id": test1_id,
        "application_id": app1_id,
        "test_type": "unit",
        "status": "passed",
        "total_tests": 245,
        "passed_tests": 240,
        "failed_tests": 3,
        "skipped_tests": 2,
        "coverage_percent": 87.5,
        "execution_time_seconds": 45,
        "notes": "Minor failures in edge cases for date formatting",
        "executed_at": now - timedelta(days=2),
        "created_at": now - timedelta(days=2),
    }
    
    store[_TEST_RESULTS][test2_id] = {
        "id": test2_id,
        "application_id": app1_id,
        "test_type": "integration",
        "status": "passed",
        "total_tests": 78,
        "passed_tests": 78,
        "failed_tests": 0,
        "skipped_tests": 0,
        "coverage_percent": 92.0,
        "execution_time_seconds": 180,
        "notes": None,
        "executed_at": now - timedelta(days=1),
        "created_at": now - timedelta(days=1),
    }
    
    store[_TEST_RESULTS][test3_id] = {
        "id": test3_id,
        "application_id": app2_id,
        "test_type": "e2e",
        "status": "failed",
        "total_tests": 52,
        "passed_tests": 48,
        "failed_tests": 4,
        "skipped_tests": 0,
        "coverage_percent": None,
        "execution_time_seconds": 420,
        "notes": "Failures in user permission flow tests",
        "executed_at": now - timedelta(hours=12),
        "created_at": now - timedelta(hours=12),
    }
    
    store[_TEST_RESULTS][test4_id] = {
        "id": test4_id,
        "application_id": app2_id,
        "test_type": "accessibility",
        "status": "passed",
        "total_tests": 35,
        "passed_tests": 33,
        "failed_tests": 2,
        "skipped_tests": 0,
        "coverage_percent": None,
        "execution_time_seconds": 60,
        "notes": "Two contrast ratio issues flagged for review",
        "executed_at": now - timedelta(days=3),
        "created_at": now - timedelta(days=3),
    }