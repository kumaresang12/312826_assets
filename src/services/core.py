import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ModuleCreate, ModuleUpdate,
    TaskCreate, TaskUpdate,
    QualityCheckCreate
)
from src.database import get_store

_MODULES = "modules"
_TASKS = "tasks"
_QUALITY_CHECKS = "quality_checks"


# Task number counter
_task_counter = {"value": 0}


def _next_task_number(store: dict[str, Any]) -> str:
    count = len(store[_TASKS]) + 1
    return f"TASK-{count:03d}"


def _check_module_name_unique(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    name_lower = name.lower()
    for module_id, module in store[_MODULES].items():
        if module_id != exclude_id and module.get("name", "").lower() == name_lower:
            return False
    return True


# Module Functions
def create_module(store: dict[str, Any], data: ModuleCreate) -> Optional[dict]:
    if not _check_module_name_unique(store, data.name):
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "complexity": data.complexity,
        "priority": data.priority,
        "status": "pending",
        "framework": "angular",
        "progress_percent": 0,
        "estimated_hours": data.estimated_hours,
        "actual_hours": None,
        "dependencies": data.dependencies or [],
        "created_at": now,
        "updated_at": now,
    }
    store[_MODULES][record_id] = record
    return record


def get_module(store: dict[str, Any], module_id: str) -> Optional[dict]:
    return store[_MODULES].get(module_id)


def get_modules(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    complexity: Optional[str] = None,
    framework: Optional[str] = None,
    sort_by: str = "priority",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_MODULES].values())

    # Search by name (case-insensitive)
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by complexity
    if complexity:
        items = [i for i in items if i.get("complexity") == complexity]

    # Filter by framework
    if framework:
        items = [i for i in items if i.get("framework") == framework]

    # Sort
    reverse = order == "desc"
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return (1, "")  # Nulls last
        if isinstance(val, datetime):
            return (0, val.isoformat())
        return (0, val)
    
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


def update_module(store: dict[str, Any], module_id: str, data: ModuleUpdate) -> Optional[dict]:
    record = store[_MODULES].get(module_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    
    # Name is immutable after creation
    if "name" in update_data:
        del update_data["name"]

    # Apply updates
    for field, value in update_data.items():
        record[field] = value

    # Business logic: when status changes to completed
    if record.get("status") == "completed":
        record["progress_percent"] = 100
        if record.get("framework") != "react":
            record["framework"] = "react"

    record["updated_at"] = datetime.utcnow()
    return record


def delete_module(store: dict[str, Any], module_id: str) -> bool:
    if module_id not in store[_MODULES]:
        return False
    
    # Cascade delete tasks
    tasks_to_delete = [tid for tid, t in store[_TASKS].items() if t.get("module_id") == module_id]
    for tid in tasks_to_delete:
        del store[_TASKS][tid]

    # Cascade delete quality checks
    checks_to_delete = [cid for cid, c in store[_QUALITY_CHECKS].items() if c.get("module_id") == module_id]
    for cid in checks_to_delete:
        del store[_QUALITY_CHECKS][cid]

    del store[_MODULES][module_id]
    return True


# Task Functions
def create_task(store: dict[str, Any], data: TaskCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    task_number = _next_task_number(store)
    
    module = store[_MODULES].get(data.module_id)
    module_name = module.get("name", "") if module else ""
    
    record = {
        "id": record_id,
        "task_number": task_number,
        "title": data.title,
        "description": data.description,
        "module_id": data.module_id,
        "module_name": module_name,
        "priority": data.priority,
        "status": "todo",
        "assignee": data.assignee,
        "due_date": data.due_date,
        "created_at": now,
        "updated_at": now,
    }
    
    # Compute is_overdue
    record["is_overdue"] = _compute_is_overdue(record)
    
    store[_TASKS][record_id] = record
    return record


def _compute_is_overdue(task: dict) -> bool:
    due_date = task.get("due_date")
    status = task.get("status")
    if due_date is None or status == "done":
        return False
    today = date.today()
    if isinstance(due_date, datetime):
        due_date = due_date.date()
    return due_date < today


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store[_TASKS].get(task_id)
    if not record:
        return None
    
    # Update module_name in case it changed
    module = store[_MODULES].get(record.get("module_id"))
    record["module_name"] = module.get("name", "") if module else ""
    record["is_overdue"] = _compute_is_overdue(record)
    
    return record


def get_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    module_id: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    sort_by: str = "due_date",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_TASKS].values())

    # Update computed fields
    for item in items:
        module = store[_MODULES].get(item.get("module_id"))
        item["module_name"] = module.get("name", "") if module else ""
        item["is_overdue"] = _compute_is_overdue(item)

    # Search by title
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]

    # Filter by module_id
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]

    # Sort
    reverse = order == "desc"
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return (1, "")
        if isinstance(val, (datetime, date)):
            return (0, val.isoformat() if hasattr(val, 'isoformat') else str(val))
        return (0, val)
    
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


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[dict]:
    record = store[_TASKS].get(task_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    
    # module_id and task_number are immutable
    update_data.pop("module_id", None)
    update_data.pop("task_number", None)

    for field, value in update_data.items():
        record[field] = value

    record["updated_at"] = datetime.utcnow()
    record["is_overdue"] = _compute_is_overdue(record)
    
    return record


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[_TASKS]:
        return False
    del store[_TASKS][task_id]
    return True


# Quality Check Functions
def create_quality_check(store: dict[str, Any], data: QualityCheckCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    module = store[_MODULES].get(data.module_id)
    module_name = module.get("name", "") if module else ""
    
    record = {
        "id": record_id,
        "module_id": data.module_id,
        "module_name": module_name,
        "check_type": data.check_type,
        "passed": data.passed,
        "coverage_percent": data.coverage_percent,
        "metric_value": data.metric_value,
        "metric_unit": data.metric_unit,
        "notes": data.notes,
        "created_at": now,
    }
    store[_QUALITY_CHECKS][record_id] = record
    return record


def get_quality_checks(
    store: dict[str, Any],
    module_id: Optional[str] = None,
    check_type: Optional[str] = None,
    passed: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_QUALITY_CHECKS].values())

    # Update module_name
    for item in items:
        module = store[_MODULES].get(item.get("module_id"))
        item["module_name"] = module.get("name", "") if module else ""

    # Filter by module_id
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]

    # Filter by check_type
    if check_type:
        items = [i for i in items if i.get("check_type") == check_type]

    # Filter by passed status
    if passed is not None:
        items = [i for i in items if i.get("passed") == passed]

    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)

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


def delete_quality_check(store: dict[str, Any], check_id: str) -> bool:
    if check_id not in store[_QUALITY_CHECKS]:
        return False
    del store[_QUALITY_CHECKS][check_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    modules = list(store[_MODULES].values())
    tasks = list(store[_TASKS].values())
    quality_checks = list(store[_QUALITY_CHECKS].values())

    total_modules = len(modules)
    modules_completed = sum(1 for m in modules if m.get("status") == "completed")
    modules_in_progress = sum(1 for m in modules if m.get("status") == "in_progress")
    modules_pending = sum(1 for m in modules if m.get("status") == "pending")
    modules_blocked = sum(1 for m in modules if m.get("status") == "blocked")

    # Overall progress percent
    if total_modules > 0:
        overall_progress_percent = sum(m.get("progress_percent", 0) for m in modules) / total_modules
    else:
        overall_progress_percent = 0.0

    total_tasks = len(tasks)
    tasks_completed = sum(1 for t in tasks if t.get("status") == "done")
    
    # Tasks overdue
    today = date.today()
    tasks_overdue = 0
    for t in tasks:
        due_date = t.get("due_date")
        if due_date and t.get("status") != "done":
            if isinstance(due_date, datetime):
                due_date = due_date.date()
            if due_date < today:
                tasks_overdue += 1

    # Average test coverage from test-related quality checks
    test_types = {"unit_test", "integration_test", "e2e_test"}
    test_checks = [qc for qc in quality_checks if qc.get("check_type") in test_types and qc.get("coverage_percent") is not None]
    if test_checks:
        average_test_coverage = sum(qc.get("coverage_percent", 0) for qc in test_checks) / len(test_checks)
    else:
        average_test_coverage = 0.0

    # Quality gates passed/failed
    quality_gates_passed = sum(1 for qc in quality_checks if qc.get("passed") is True)
    quality_gates_failed = sum(1 for qc in quality_checks if qc.get("passed") is False)

    return {
        "total_modules": total_modules,
        "modules_completed": modules_completed,
        "modules_in_progress": modules_in_progress,
        "modules_pending": modules_pending,
        "modules_blocked": modules_blocked,
        "overall_progress_percent": round(overall_progress_percent, 2),
        "total_tasks": total_tasks,
        "tasks_completed": tasks_completed,
        "tasks_overdue": tasks_overdue,
        "average_test_coverage": round(average_test_coverage, 2),
        "quality_gates_passed": quality_gates_passed,
        "quality_gates_failed": quality_gates_failed,
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_MODULES]:
        return  # Already seeded

    # Create sample modules
    from src.schemas import ModuleCreate, TaskCreate, QualityCheckCreate
    
    # Module 1: User Authentication
    auth_module = create_module(store, ModuleCreate(
        name="User Authentication",
        description="Login, logout, session management, and OAuth integration",
        complexity="high",
        priority=1,
        estimated_hours=120,
        dependencies=[]
    ))
    
    # Module 2: Dashboard
    dashboard_module = create_module(store, ModuleCreate(
        name="Dashboard",
        description="Main dashboard with analytics widgets and charts",
        complexity="medium",
        priority=2,
        estimated_hours=80,
        dependencies=["User Authentication"]
    ))
    
    # Module 3: Settings Panel
    settings_module = create_module(store, ModuleCreate(
        name="Settings Panel",
        description="User preferences, notifications, and account settings",
        complexity="low",
        priority=3,
        estimated_hours=40,
        dependencies=["User Authentication"]
    ))
    
    # Module 4: Report Generator
    report_module = create_module(store, ModuleCreate(
        name="Report Generator",
        description="PDF and Excel report generation with customizable templates",
        complexity="high",
        priority=4,
        estimated_hours=100,
        dependencies=["Dashboard"]
    ))
    
    # Module 5: Notification System
    notification_module = create_module(store, ModuleCreate(
        name="Notification System",
        description="Push notifications, email alerts, and in-app messages",
        complexity="medium",
        priority=5,
        estimated_hours=60,
        dependencies=["User Authentication", "Settings Panel"]
    ))

    # Update some modules to show progress
    if auth_module:
        update_module(store, auth_module["id"], ModuleUpdate(
            status="in_progress",
            framework="hybrid",
            progress_percent=65,
            actual_hours=78
        ))
    
    if dashboard_module:
        update_module(store, dashboard_module["id"], ModuleUpdate(
            status="in_progress",
            progress_percent=30,
            actual_hours=24
        ))

    if settings_module:
        update_module(store, settings_module["id"], ModuleUpdate(
            status="completed",
            framework="react",
            progress_percent=100,
            actual_hours=35
        ))

    # Create sample tasks
    today = date.today()
    
    if auth_module:
        create_task(store, TaskCreate(
            title="Migrate login form to React",
            description="Convert Angular login component to React with hooks",
            module_id=auth_module["id"],
            priority="high",
            assignee="John Smith",
            due_date=today + timedelta(days=7)
        ))
        
        create_task(store, TaskCreate(
            title="Implement OAuth2 flow",
            description="Set up Google and GitHub OAuth providers",
            module_id=auth_module["id"],
            priority="critical",
            assignee="Jane Doe",
            due_date=today + timedelta(days=14)
        ))

        # Overdue task
        overdue_task = create_task(store, TaskCreate(
            title="Write unit tests for auth service",
            description="Cover all auth service functions with Jest tests",
            module_id=auth_module["id"],
            priority="medium",
            assignee="Bob Wilson",
            due_date=today - timedelta(days=3)
        ))

    if dashboard_module:
        create_task(store, TaskCreate(
            title="Convert chart components",
            description="Migrate D3.js charts from Angular to React",
            module_id=dashboard_module["id"],
            priority="high",
            assignee="Alice Brown",
            due_date=today + timedelta(days=21)
        ))

    if notification_module:
        create_task(store, TaskCreate(
            title="Design notification API",
            description="Create REST API endpoints for notification management",
            module_id=notification_module["id"],
            priority="low",
            assignee=None,
            due_date=today + timedelta(days=30)
        ))

    # Create sample quality checks
    if auth_module:
        create_quality_check(store, QualityCheckCreate(
            module_id=auth_module["id"],
            check_type="unit_test",
            passed=True,
            coverage_percent=78.5,
            notes="All core authentication functions covered"
        ))
        
        create_quality_check(store, QualityCheckCreate(
            module_id=auth_module["id"],
            check_type="integration_test",
            passed=True,
            coverage_percent=65.0,
            notes="OAuth flows tested with mock providers"
        ))
        
        create_quality_check(store, QualityCheckCreate(
            module_id=auth_module["id"],
            check_type="performance",
            passed=True,
            metric_value=120.5,
            metric_unit="ms",
            notes="Login response time under threshold"
        ))

    if settings_module:
        create_quality_check(store, QualityCheckCreate(
            module_id=settings_module["id"],
            check_type="unit_test",
            passed=True,
            coverage_percent=92.3,
            notes="Excellent test coverage"
        ))
        
        create_quality_check(store, QualityCheckCreate(
            module_id=settings_module["id"],
            check_type="e2e_test",
            passed=True,
            coverage_percent=85.0,
            notes="All user flows validated"
        ))
        
        create_quality_check(store, QualityCheckCreate(
            module_id=settings_module["id"],
            check_type="accessibility",
            passed=True,
            notes="WCAG 2.1 AA compliant"
        ))

    if dashboard_module:
        create_quality_check(store, QualityCheckCreate(
            module_id=dashboard_module["id"],
            check_type="unit_test",
            passed=False,
            coverage_percent=45.2,
            notes="Need more tests for chart rendering logic"
        ))
        
        create_quality_check(store, QualityCheckCreate(
            module_id=dashboard_module["id"],
            check_type="performance",
            passed=False,
            metric_value=2500.0,
            metric_unit="ms",
            notes="Dashboard load time exceeds 2s threshold"
        ))