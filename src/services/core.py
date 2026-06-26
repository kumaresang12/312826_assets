import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    ModuleCreate, ModuleUpdate,
    AuditCreate, AuditUpdate,
    TaskCreate, TaskUpdate,
)
from src.database import get_store

_MODULES = "modules"
_AUDITS = "audits"
_TASKS = "tasks"


# Module functions
def create_module(store: dict[str, Any], data: ModuleCreate) -> Optional[dict]:
    # Check name uniqueness (case-insensitive)
    name_lower = data.name.lower()
    for existing in store[_MODULES].values():
        if existing["name"].lower() == name_lower:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "not_started",
        "progress_percent": 0,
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
    wave: Optional[int] = None,
    status: Optional[str] = None,
    sort_by: str = "wave",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_MODULES].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Filter by wave
    if wave is not None:
        items = [i for i in items if i.get("wave") == wave]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = order == "desc"
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else 0
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_module(store: dict[str, Any], module_id: str, data: ModuleUpdate) -> Optional[Any]:
    record = store[_MODULES].get(module_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check name uniqueness if name is being updated
    if "name" in update_data:
        name_lower = update_data["name"].lower()
        for existing_id, existing in store[_MODULES].items():
            if existing_id != module_id and existing["name"].lower() == name_lower:
                return "name_conflict"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_module(store: dict[str, Any], module_id: str) -> bool:
    if module_id not in store[_MODULES]:
        return False
    
    # Cascade delete audits
    audits_to_delete = [aid for aid, a in store[_AUDITS].items() if a.get("module_id") == module_id]
    for aid in audits_to_delete:
        del store[_AUDITS][aid]
    
    # Cascade delete tasks
    tasks_to_delete = [tid for tid, t in store[_TASKS].items() if t.get("module_id") == module_id]
    for tid in tasks_to_delete:
        del store[_TASKS][tid]
    
    del store[_MODULES][module_id]
    return True


# Audit functions
def create_audit(store: dict[str, Any], data: AuditCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    audit_data = data.model_dump()
    if audit_data.get("result") is None:
        audit_data["result"] = "pending"
    
    module = store[_MODULES].get(data.module_id)
    module_name = module["name"] if module else None
    
    record = {
        "id": record_id,
        **audit_data,
        "module_name": module_name,
        "created_at": now,
        "updated_at": now,
    }
    store[_AUDITS][record_id] = record
    return record


def get_audit(store: dict[str, Any], audit_id: str) -> Optional[dict]:
    audit = store[_AUDITS].get(audit_id)
    if audit:
        module = store[_MODULES].get(audit.get("module_id"))
        audit["module_name"] = module["name"] if module else None
    return audit


def get_audits(
    store: dict[str, Any],
    module_id: Optional[str] = None,
    audit_type: Optional[str] = None,
    result: Optional[str] = None,
    sort_by: str = "audit_date",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_AUDITS].values())
    
    # Enrich with module_name
    for item in items:
        module = store[_MODULES].get(item.get("module_id"))
        item["module_name"] = module["name"] if module else None
    
    # Filter by module_id
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]
    
    # Filter by audit_type
    if audit_type:
        items = [i for i in items if i.get("audit_type") == audit_type]
    
    # Filter by result
    if result:
        items = [i for i in items if i.get("result") == result]
    
    # Sort
    reverse = order == "desc"
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            if sort_by in ["audit_date", "created_at", "updated_at"]:
                return datetime.min if not reverse else datetime.max
            return ""
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_audit(store: dict[str, Any], audit_id: str, data: AuditUpdate) -> Optional[dict]:
    record = store[_AUDITS].get(audit_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Update module_name
    module = store[_MODULES].get(record.get("module_id"))
    record["module_name"] = module["name"] if module else None
    
    return record


def delete_audit(store: dict[str, Any], audit_id: str) -> bool:
    if audit_id not in store[_AUDITS]:
        return False
    del store[_AUDITS][audit_id]
    return True


# Task functions
def create_task(store: dict[str, Any], data: TaskCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    task_data = data.model_dump()
    
    module = store[_MODULES].get(data.module_id)
    module_name = module["name"] if module else None
    
    record = {
        "id": record_id,
        **task_data,
        "status": "todo",
        "module_name": module_name,
        "is_overdue": _compute_is_overdue(task_data.get("due_date"), "todo"),
        "created_at": now,
        "updated_at": now,
    }
    store[_TASKS][record_id] = record
    return record


def _compute_is_overdue(due_date: Optional[date], status: str) -> bool:
    if due_date is None:
        return False
    if status == "done":
        return False
    today = date.today()
    if isinstance(due_date, datetime):
        due_date = due_date.date()
    return due_date < today


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store[_TASKS].get(task_id)
    if task:
        module = store[_MODULES].get(task.get("module_id"))
        task["module_name"] = module["name"] if module else None
        task["is_overdue"] = _compute_is_overdue(task.get("due_date"), task.get("status", "todo"))
    return task


def get_tasks(
    store: dict[str, Any],
    module_id: Optional[str] = None,
    search: Optional[str] = None,
    priority: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "due_date",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_TASKS].values())
    
    # Enrich with module_name and compute is_overdue
    for item in items:
        module = store[_MODULES].get(item.get("module_id"))
        item["module_name"] = module["name"] if module else None
        item["is_overdue"] = _compute_is_overdue(item.get("due_date"), item.get("status", "todo"))
    
    # Filter by module_id
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]
    
    # Search by title
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]
    
    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = order == "desc"
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            if sort_by in ["due_date", "created_at", "updated_at"]:
                return date.max if not reverse else date.min
            return ""
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[dict]:
    record = store[_TASKS].get(task_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Update module_name and is_overdue
    module = store[_MODULES].get(record.get("module_id"))
    record["module_name"] = module["name"] if module else None
    record["is_overdue"] = _compute_is_overdue(record.get("due_date"), record.get("status", "todo"))
    
    return record


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[_TASKS]:
        return False
    del store[_TASKS][task_id]
    return True


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    modules = list(store[_MODULES].values())
    tasks = list(store[_TASKS].values())
    audits = list(store[_AUDITS].values())
    
    total_modules = len(modules)
    modules_completed = sum(1 for m in modules if m.get("status") == "deployed")
    modules_in_progress = sum(1 for m in modules if m.get("status") == "in_progress")
    
    # Calculate overall progress percent
    if total_modules > 0:
        overall_progress_percent = sum(m.get("progress_percent", 0) for m in modules) // total_modules
    else:
        overall_progress_percent = 0
    
    total_tasks = len(tasks)
    tasks_done = sum(1 for t in tasks if t.get("status") == "done")
    tasks_overdue = sum(1 for t in tasks if _compute_is_overdue(t.get("due_date"), t.get("status", "todo")))
    
    audits_passed = sum(1 for a in audits if a.get("result") == "passed")
    audits_failed = sum(1 for a in audits if a.get("result") == "failed")
    audits_pending = sum(1 for a in audits if a.get("result") == "pending")
    
    return {
        "total_modules": total_modules,
        "modules_completed": modules_completed,
        "modules_in_progress": modules_in_progress,
        "overall_progress_percent": overall_progress_percent,
        "total_tasks": total_tasks,
        "tasks_done": tasks_done,
        "tasks_overdue": tasks_overdue,
        "audits_passed": audits_passed,
        "audits_failed": audits_failed,
        "audits_pending": audits_pending,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_MODULES]:
        return  # Already seeded
    
    today = date.today()
    
    # Create modules
    module1_id = str(uuid.uuid4())
    module2_id = str(uuid.uuid4())
    module3_id = str(uuid.uuid4())
    module4_id = str(uuid.uuid4())
    
    now = datetime.utcnow()
    
    store[_MODULES][module1_id] = {
        "id": module1_id,
        "name": "User Authentication",
        "wave": 1,
        "description": "Migration of user authentication and authorization components",
        "status": "deployed",
        "progress_percent": 100,
        "traffic_percent": 100,
        "target_load_time_ms": 200,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_MODULES][module2_id] = {
        "id": module2_id,
        "name": "Dashboard Components",
        "wave": 2,
        "description": "Main dashboard widgets and charts migration",
        "status": "in_progress",
        "progress_percent": 65,
        "traffic_percent": 30,
        "target_load_time_ms": 500,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_MODULES][module3_id] = {
        "id": module3_id,
        "name": "Reporting Module",
        "wave": 3,
        "description": "Report generation and export functionality",
        "status": "testing",
        "progress_percent": 85,
        "traffic_percent": 10,
        "target_load_time_ms": 1000,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_MODULES][module4_id] = {
        "id": module4_id,
        "name": "Settings Panel",
        "wave": 4,
        "description": "User and system settings configuration",
        "status": "not_started",
        "progress_percent": 0,
        "traffic_percent": None,
        "target_load_time_ms": 300,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create audits
    audit1_id = str(uuid.uuid4())
    audit2_id = str(uuid.uuid4())
    audit3_id = str(uuid.uuid4())
    
    store[_AUDITS][audit1_id] = {
        "id": audit1_id,
        "module_id": module1_id,
        "module_name": "User Authentication",
        "audit_type": "security_scan",
        "audit_date": today + timedelta(days=-14),
        "result": "passed",
        "findings": "No critical vulnerabilities found. Minor recommendations for CSP headers.",
        "auditor_name": "Security Team",
        "created_at": now,
        "updated_at": now,
    }
    
    store[_AUDITS][audit2_id] = {
        "id": audit2_id,
        "module_id": module2_id,
        "module_name": "Dashboard Components",
        "audit_type": "performance_test",
        "audit_date": today + timedelta(days=-7),
        "result": "pending",
        "findings": "Load testing scheduled for next sprint.",
        "auditor_name": "QA Team",
        "created_at": now,
        "updated_at": now,
    }
    
    store[_AUDITS][audit3_id] = {
        "id": audit3_id,
        "module_id": module3_id,
        "module_name": "Reporting Module",
        "audit_type": "code_review",
        "audit_date": today + timedelta(days=-3),
        "result": "failed",
        "findings": "Memory leak detected in chart rendering. Needs refactoring.",
        "auditor_name": "Lead Developer",
        "created_at": now,
        "updated_at": now,
    }
    
    # Create tasks
    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())
    task5_id = str(uuid.uuid4())
    
    store[_TASKS][task1_id] = {
        "id": task1_id,
        "module_id": module2_id,
        "module_name": "Dashboard Components",
        "title": "Migrate chart library to Recharts",
        "description": "Replace ng2-charts with Recharts for React compatibility",
        "priority": "high",
        "status": "in_progress",
        "due_date": today + timedelta(days=7),
        "assignee": "John Smith",
        "is_overdue": False,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_TASKS][task2_id] = {
        "id": task2_id,
        "module_id": module2_id,
        "module_name": "Dashboard Components",
        "title": "Convert widget grid to CSS Grid",
        "description": "Replace Angular Flex Layout with modern CSS Grid",
        "priority": "medium",
        "status": "todo",
        "due_date": today + timedelta(days=14),
        "assignee": "Jane Doe",
        "is_overdue": False,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_TASKS][task3_id] = {
        "id": task3_id,
        "module_id": module3_id,
        "module_name": "Reporting Module",
        "title": "Fix memory leak in chart rendering",
        "description": "Address issues found in code review audit",
        "priority": "critical",
        "status": "blocked",
        "due_date": today + timedelta(days=-2),
        "assignee": "Bob Wilson",
        "is_overdue": True,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_TASKS][task4_id] = {
        "id": task4_id,
        "module_id": module1_id,
        "module_name": "User Authentication",
        "title": "Document OAuth2 flow changes",
        "description": "Update technical documentation for the migrated auth module",
        "priority": "low",
        "status": "done",
        "due_date": today + timedelta(days=-5),
        "assignee": "Alice Johnson",
        "is_overdue": False,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_TASKS][task5_id] = {
        "id": task5_id,
        "module_id": module4_id,
        "module_name": "Settings Panel",
        "title": "Design React component architecture",
        "description": "Create component hierarchy and state management plan",
        "priority": "medium",
        "status": "todo",
        "due_date": today + timedelta(days=30),
        "assignee": None,
        "is_overdue": False,
        "created_at": now,
        "updated_at": now,
    }