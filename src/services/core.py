import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    OnboardingCreate,
    OnboardingUpdate,
    TaskCreate,
    TaskUpdate,
    ExceptionCreate,
    ExceptionUpdate,
)
from src.database import get_store

_ONBOARDINGS = "onboardings"
_TASKS = "tasks"
_EXCEPTIONS = "exceptions"


def _next_onboarding_number(store: dict[str, Any]) -> str:
    count = len(store[_ONBOARDINGS])
    return f"ONB-{count + 1:04d}"


def _next_exception_number(store: dict[str, Any]) -> str:
    count = len(store[_EXCEPTIONS])
    return f"EXC-{count + 1:04d}"


def _compute_onboarding_stats(store: dict[str, Any], onboarding_id: str) -> dict:
    tasks = [t for t in store[_TASKS].values() if t.get("onboarding_id") == onboarding_id]
    tasks_total = len(tasks)
    tasks_completed = sum(1 for t in tasks if t.get("status") == "completed")
    progress_percent = int((tasks_completed / tasks_total) * 100) if tasks_total > 0 else 0
    
    exceptions = [e for e in store[_EXCEPTIONS].values() 
                  if e.get("onboarding_id") == onboarding_id and e.get("status") != "resolved"]
    exceptions_count = len(exceptions)
    
    return {
        "tasks_total": tasks_total,
        "tasks_completed": tasks_completed,
        "progress_percent": progress_percent,
        "exceptions_count": exceptions_count,
    }


def _is_task_overdue(task: dict) -> bool:
    if task.get("status") in ("completed", "skipped"):
        return False
    due_date = task.get("due_date")
    if due_date:
        if isinstance(due_date, str):
            due_date = date.fromisoformat(due_date)
        return due_date < date.today()
    return False


def _get_employee_name(store: dict[str, Any], onboarding_id: str) -> Optional[str]:
    onboarding = store[_ONBOARDINGS].get(onboarding_id)
    return onboarding.get("employee_name") if onboarding else None


# Onboarding CRUD
def create_onboarding(store: dict[str, Any], data: OnboardingCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "onboarding_number": _next_onboarding_number(store),
        **data.model_dump(),
        "status": "pending",
        "created_at": now,
        "updated_at": now,
    }
    store[_ONBOARDINGS][record_id] = record
    
    # Add computed stats
    result = {**record, **_compute_onboarding_stats(store, record_id)}
    return result


def get_onboarding(store: dict[str, Any], onboarding_id: str) -> Optional[dict]:
    record = store[_ONBOARDINGS].get(onboarding_id)
    if not record:
        return None
    return {**record, **_compute_onboarding_stats(store, onboarding_id)}


def get_onboardings(
    store: dict[str, Any],
    status: Optional[str] = None,
    department: Optional[str] = None,
    assignee_id: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_ONBOARDINGS].values())
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by department
    if department:
        items = [i for i in items if i.get("department") == department]
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("employee_name", "")).lower() or
            search_lower in str(i.get("employee_email", "")).lower()
        )]
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Add computed stats to each item
    items_with_stats = [{**item, **_compute_onboarding_stats(store, item["id"])} for item in items]
    
    # Paginate
    total = len(items_with_stats)
    start = (page - 1) * page_size
    paginated = items_with_stats[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_onboarding(store: dict[str, Any], onboarding_id: str, data: OnboardingUpdate) -> Optional[dict]:
    record = store[_ONBOARDINGS].get(onboarding_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    # Immutable fields
    update_data.pop("employee_name", None)
    update_data.pop("employee_email", None)
    update_data.pop("onboarding_number", None)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return {**record, **_compute_onboarding_stats(store, onboarding_id)}


def delete_onboarding(store: dict[str, Any], onboarding_id: str) -> bool:
    if onboarding_id not in store[_ONBOARDINGS]:
        return False
    
    # Cascade delete tasks
    tasks_to_delete = [tid for tid, t in store[_TASKS].items() if t.get("onboarding_id") == onboarding_id]
    for tid in tasks_to_delete:
        del store[_TASKS][tid]
    
    # Cascade delete exceptions
    exceptions_to_delete = [eid for eid, e in store[_EXCEPTIONS].items() if e.get("onboarding_id") == onboarding_id]
    for eid in exceptions_to_delete:
        del store[_EXCEPTIONS][eid]
    
    del store[_ONBOARDINGS][onboarding_id]
    return True


# Task CRUD
def create_task(store: dict[str, Any], data: TaskCreate) -> Optional[dict]:
    # Verify onboarding exists
    if data.onboarding_id not in store[_ONBOARDINGS]:
        return None
    
    # Verify depends_on_task_id if provided
    if data.depends_on_task_id:
        dep_task = store[_TASKS].get(data.depends_on_task_id)
        if not dep_task:
            return {"error": "depends_on_task_not_found"}
        if dep_task.get("onboarding_id") != data.onboarding_id:
            return {"error": "depends_on_task_not_found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "completed_at": None,
        "completion_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_TASKS][record_id] = record
    
    # Add computed fields
    employee_name = _get_employee_name(store, data.onboarding_id)
    return {**record, "employee_name": employee_name, "is_overdue": _is_task_overdue(record)}


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store[_TASKS].get(task_id)
    if not record:
        return None
    employee_name = _get_employee_name(store, record.get("onboarding_id"))
    return {**record, "employee_name": employee_name, "is_overdue": _is_task_overdue(record)}


def get_tasks(
    store: dict[str, Any],
    onboarding_id: Optional[str] = None,
    status: Optional[str] = None,
    owner_type: Optional[str] = None,
    priority: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "due_date",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_TASKS].values())
    
    # Filter by onboarding_id
    if onboarding_id:
        items = [i for i in items if i.get("onboarding_id") == onboarding_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by owner_type
    if owner_type:
        items = [i for i in items if i.get("owner_type") == owner_type]
    
    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]
    
    # Sort
    reverse = order == "desc"
    
    def sort_key(item):
        val = item.get(sort_by)
        if sort_by == "priority":
            priority_order = {"critical": 0, "high": 1, "medium": 2, "low": 3}
            return priority_order.get(val, 4)
        return val or ""
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Add computed fields
    items_with_computed = []
    for item in items:
        employee_name = _get_employee_name(store, item.get("onboarding_id"))
        items_with_computed.append({
            **item,
            "employee_name": employee_name,
            "is_overdue": _is_task_overdue(item),
        })
    
    # Paginate
    total = len(items_with_computed)
    start = (page - 1) * page_size
    paginated = items_with_computed[start:start + page_size]
    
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
    
    update_data = data.model_dump(exclude_unset=True)
    # Immutable fields
    update_data.pop("onboarding_id", None)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    employee_name = _get_employee_name(store, record.get("onboarding_id"))
    return {**record, "employee_name": employee_name, "is_overdue": _is_task_overdue(record)}


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[_TASKS]:
        return False
    
    # Set depends_on_task_id to None for dependent tasks
    for t in store[_TASKS].values():
        if t.get("depends_on_task_id") == task_id:
            t["depends_on_task_id"] = None
    
    del store[_TASKS][task_id]
    return True


def complete_task(store: dict[str, Any], task_id: str, completion_notes: Optional[str] = None) -> Optional[dict]:
    record = store[_TASKS].get(task_id)
    if not record:
        return None
    
    if record.get("status") in ("completed", "skipped"):
        return {"error": "invalid_state"}
    
    record["status"] = "completed"
    record["completed_at"] = datetime.utcnow()
    record["completion_notes"] = completion_notes
    record["updated_at"] = datetime.utcnow()
    
    employee_name = _get_employee_name(store, record.get("onboarding_id"))
    return {**record, "employee_name": employee_name, "is_overdue": False}


# Exception CRUD
def create_exception(store: dict[str, Any], data: ExceptionCreate) -> Optional[dict]:
    # Verify onboarding exists
    if data.onboarding_id not in store[_ONBOARDINGS]:
        return None
    
    # Verify task_id if provided
    if data.task_id:
        task = store[_TASKS].get(data.task_id)
        if not task:
            return {"error": "task_not_found"}
        if task.get("onboarding_id") != data.onboarding_id:
            return {"error": "task_not_found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "exception_number": _next_exception_number(store),
        **data.model_dump(),
        "status": "open",
        "resolution_notes": None,
        "escalation_reason": None,
        "escalated_to": None,
        "resolved_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_EXCEPTIONS][record_id] = record
    
    employee_name = _get_employee_name(store, data.onboarding_id)
    return {**record, "employee_name": employee_name}


def get_exception(store: dict[str, Any], exception_id: str) -> Optional[dict]:
    record = store[_EXCEPTIONS].get(exception_id)
    if not record:
        return None
    employee_name = _get_employee_name(store, record.get("onboarding_id"))
    return {**record, "employee_name": employee_name}


def get_exceptions(
    store: dict[str, Any],
    onboarding_id: Optional[str] = None,
    severity: Optional[str] = None,
    status: Optional[str] = None,
    category: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_EXCEPTIONS].values())
    
    # Filter by onboarding_id
    if onboarding_id:
        items = [i for i in items if i.get("onboarding_id") == onboarding_id]
    
    # Filter by severity
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by category
    if category:
        items = [i for i in items if i.get("category") == category]
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]
    
    # Sort
    reverse = order == "desc"
    
    def sort_key(item):
        val = item.get(sort_by)
        if sort_by == "severity":
            severity_order = {"P1": 0, "P2": 1, "P3": 2, "P4": 3, "P5": 4}
            return severity_order.get(val, 5)
        if sort_by == "status":
            status_order = {"open": 0, "investigating": 1, "escalated": 2, "resolved": 3}
            return status_order.get(val, 4)
        return val or ""
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Add computed fields
    items_with_computed = []
    for item in items:
        employee_name = _get_employee_name(store, item.get("onboarding_id"))
        items_with_computed.append({**item, "employee_name": employee_name})
    
    # Paginate
    total = len(items_with_computed)
    start = (page - 1) * page_size
    paginated = items_with_computed[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_exception(store: dict[str, Any], exception_id: str, data: ExceptionUpdate) -> Optional[dict]:
    record = store[_EXCEPTIONS].get(exception_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    # Immutable fields
    update_data.pop("onboarding_id", None)
    update_data.pop("task_id", None)
    update_data.pop("exception_number", None)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    employee_name = _get_employee_name(store, record.get("onboarding_id"))
    return {**record, "employee_name": employee_name}


def delete_exception(store: dict[str, Any], exception_id: str) -> bool:
    if exception_id not in store[_EXCEPTIONS]:
        return False
    del store[_EXCEPTIONS][exception_id]
    return True


def resolve_exception(store: dict[str, Any], exception_id: str, resolution_notes: str) -> Optional[dict]:
    record = store[_EXCEPTIONS].get(exception_id)
    if not record:
        return None
    
    if record.get("status") == "resolved":
        return {"error": "invalid_state"}
    
    record["status"] = "resolved"
    record["resolution_notes"] = resolution_notes
    record["resolved_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    
    employee_name = _get_employee_name(store, record.get("onboarding_id"))
    return {**record, "employee_name": employee_name}


def escalate_exception(
    store: dict[str, Any],
    exception_id: str,
    escalation_reason: str,
    escalate_to: Optional[str] = None,
) -> Optional[dict]:
    record = store[_EXCEPTIONS].get(exception_id)
    if not record:
        return None
    
    if record.get("status") == "resolved":
        return {"error": "invalid_state"}
    
    record["status"] = "escalated"
    record["escalation_reason"] = escalation_reason
    record["escalated_to"] = escalate_to
    record["updated_at"] = datetime.utcnow()
    
    employee_name = _get_employee_name(store, record.get("onboarding_id"))
    return {**record, "employee_name": employee_name}


# Dashboard Stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    onboardings = list(store[_ONBOARDINGS].values())
    tasks = list(store[_TASKS].values())
    exceptions = list(store[_EXCEPTIONS].values())
    
    today = date.today()
    seven_days_from_now = today + timedelta(days=7)
    
    # Onboarding counts by status
    total_onboardings = len(onboardings)
    pending_onboardings = sum(1 for o in onboardings if o.get("status") == "pending")
    in_progress_onboardings = sum(1 for o in onboardings if o.get("status") == "in_progress")
    completed_onboardings = sum(1 for o in onboardings if o.get("status") == "completed")
    blocked_onboardings = sum(1 for o in onboardings if o.get("status") == "blocked")
    
    # Task counts
    total_tasks = len(tasks)
    pending_tasks = sum(1 for t in tasks if t.get("status") == "pending")
    overdue_tasks = sum(1 for t in tasks if _is_task_overdue(t))
    
    # Exception counts
    open_exceptions = sum(1 for e in exceptions if e.get("status") == "open")
    p1_exceptions = sum(1 for e in exceptions if e.get("severity") == "P1" and e.get("status") != "resolved")
    p2_exceptions = sum(1 for e in exceptions if e.get("severity") == "P2" and e.get("status") != "resolved")
    
    # Upcoming start dates (next 7 days)
    upcoming_start_dates = 0
    for o in onboardings:
        start_date = o.get("start_date")
        if start_date:
            if isinstance(start_date, str):
                start_date = date.fromisoformat(start_date)
            if today <= start_date <= seven_days_from_now:
                upcoming_start_dates += 1
    
    return {
        "total_onboardings": total_onboardings,
        "pending_onboardings": pending_onboardings,
        "in_progress_onboardings": in_progress_onboardings,
        "completed_onboardings": completed_onboardings,
        "blocked_onboardings": blocked_onboardings,
        "total_tasks": total_tasks,
        "pending_tasks": pending_tasks,
        "overdue_tasks": overdue_tasks,
        "open_exceptions": open_exceptions,
        "p1_exceptions": p1_exceptions,
        "p2_exceptions": p2_exceptions,
        "upcoming_start_dates": upcoming_start_dates,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_ONBOARDINGS]:
        return  # Already seeded
    
    from src.schemas import OnboardingCreate, TaskCreate, ExceptionCreate
    
    today = date.today()
    
    # Create onboardings
    onboarding1_data = OnboardingCreate(
        employee_name="Sarah Johnson",
        employee_email="sarah.johnson@company.com",
        department="Engineering",
        job_title="Senior Software Engineer",
        job_family="Technology",
        start_date=today + timedelta(days=7),
        location="San Francisco, CA",
        manager_name="Michael Chen",
        manager_email="michael.chen@company.com",
        notes="Remote worker, needs VPN access",
    )
    onboarding1 = create_onboarding(store, onboarding1_data)
    
    onboarding2_data = OnboardingCreate(
        employee_name="James Williams",
        employee_email="james.williams@company.com",
        department="Marketing",
        job_title="Marketing Manager",
        job_family="Marketing",
        start_date=today + timedelta(days=14),
        location="New York, NY",
        manager_name="Emily Davis",
        manager_email="emily.davis@company.com",
        notes="Transferring from London office",
    )
    onboarding2 = create_onboarding(store, onboarding2_data)
    
    onboarding3_data = OnboardingCreate(
        employee_name="Maria Garcia",
        employee_email="maria.garcia@company.com",
        department="Finance",
        job_title="Financial Analyst",
        job_family="Finance",
        start_date=today + timedelta(days=3),
        location="Chicago, IL",
        manager_name="Robert Taylor",
        manager_email="robert.taylor@company.com",
    )
    onboarding3 = create_onboarding(store, onboarding3_data)
    
    onboarding4_data = OnboardingCreate(
        employee_name="David Lee",
        employee_email="david.lee@company.com",
        department="Human Resources",
        job_title="HR Coordinator",
        job_family="Human Resources",
        start_date=today - timedelta(days=5),
        location="Austin, TX",
        manager_name="Lisa Brown",
        manager_email="lisa.brown@company.com",
    )
    onboarding4 = create_onboarding(store, onboarding4_data)
    # Update to in_progress
    update_onboarding(store, onboarding4["id"], OnboardingUpdate(status="in_progress"))
    
    # Create tasks for onboarding1
    task1_data = TaskCreate(
        onboarding_id=onboarding1["id"],
        title="Complete background check",
        description="Submit background check documentation and wait for approval",
        owner_type="HR",
        assignee_name="HR Team",
        assignee_email="hr@company.com",
        priority="high",
        due_date=today + timedelta(days=5),
        is_blocking=True,
    )
    task1 = create_task(store, task1_data)
    
    task2_data = TaskCreate(
        onboarding_id=onboarding1["id"],
        title="Set up laptop and equipment",
        description="Configure laptop, monitors, and other necessary equipment",
        owner_type="IT",
        assignee_name="IT Support",
        assignee_email="it.support@company.com",
        priority="high",
        due_date=today + timedelta(days=6),
    )
    create_task(store, task2_data)
    
    task3_data = TaskCreate(
        onboarding_id=onboarding1["id"],
        title="Create email and system accounts",
        description="Set up email, Slack, and other system access",
        owner_type="IT",
        assignee_name="IT Support",
        assignee_email="it.support@company.com",
        priority="critical",
        due_date=today + timedelta(days=4),
        depends_on_task_id=task1["id"],
    )
    create_task(store, task3_data)
    
    # Create tasks for onboarding2
    task4_data = TaskCreate(
        onboarding_id=onboarding2["id"],
        title="Prepare workstation",
        description="Set up desk, chair, and office supplies",
        owner_type="Facilities",
        assignee_name="Facilities Team",
        assignee_email="facilities@company.com",
        priority="medium",
        due_date=today + timedelta(days=12),
    )
    create_task(store, task4_data)
    
    task5_data = TaskCreate(
        onboarding_id=onboarding2["id"],
        title="Complete I-9 verification",
        description="Verify employment eligibility documentation",
        owner_type="Compliance",
        assignee_name="Compliance Team",
        assignee_email="compliance@company.com",
        priority="high",
        due_date=today + timedelta(days=10),
        is_blocking=True,
    )
    create_task(store, task5_data)
    
    # Create tasks for onboarding3 (some overdue)
    task6_data = TaskCreate(
        onboarding_id=onboarding3["id"],
        title="Complete tax forms",
        description="Fill out W-4 and state tax withholding forms",
        owner_type="HR",
        assignee_name="HR Team",
        assignee_email="hr@company.com",
        priority="high",
        due_date=today - timedelta(days=1),  # Overdue
    )
    create_task(store, task6_data)
    
    task7_data = TaskCreate(
        onboarding_id=onboarding3["id"],
        title="Schedule orientation meeting",
        description="Book meeting room and send calendar invite for orientation",
        owner_type="Manager",
        assignee_name="Robert Taylor",
        assignee_email="robert.taylor@company.com",
        priority="medium",
        due_date=today + timedelta(days=2),
    )
    create_task(store, task7_data)
    
    # Create tasks for onboarding4
    task8_data = TaskCreate(
        onboarding_id=onboarding4["id"],
        title="Complete safety training",
        description="Complete online safety and compliance training modules",
        owner_type="Compliance",
        priority="medium",
        due_date=today - timedelta(days=3),
    )
    task8 = create_task(store, task8_data)
    complete_task(store, task8["id"], "Training completed successfully")
    
    task9_data = TaskCreate(
        onboarding_id=onboarding4["id"],
        title="Set up benefits enrollment",
        description="Enroll in health insurance and 401k",
        owner_type="HR",
        assignee_name="Benefits Team",
        assignee_email="benefits@company.com",
        priority="high",
        due_date=today + timedelta(days=10),
    )
    create_task(store, task9_data)
    
    # Create exceptions
    exception1_data = ExceptionCreate(
        onboarding_id=onboarding1["id"],
        title="Background check delayed",
        description="Background check vendor experiencing delays, expected 2-3 additional business days",
        category="background_check",
        severity="P2",
        assigned_to_name="HR Team",
        assigned_to_email="hr@company.com",
    )
    create_exception(store, exception1_data)
    
    exception2_data = ExceptionCreate(
        onboarding_id=onboarding3["id"],
        task_id=task6["id"],
        title="Missing tax document",
        description="Employee did not provide state ID for tax verification",
        category="document",
        severity="P3",
        assigned_to_name="HR Team",
        assigned_to_email="hr@company.com",
    )
    create_exception(store, exception2_data)
    
    exception3_data = ExceptionCreate(
        onboarding_id=onboarding4["id"],
        title="Badge access issue",
        description="Building access badge not working properly",
        category="access",
        severity="P1",
        assigned_to_name="Facilities Team",
        assigned_to_email="facilities@company.com",
    )
    exc3 = create_exception(store, exception3_data)
    escalate_exception(store, exc3["id"], "Critical issue - employee cannot enter building", "Security Manager")
    
    exception4_data = ExceptionCreate(
        onboarding_id=onboarding2["id"],
        title="Equipment delivery delayed",
        description="Laptop shipment delayed due to supply chain issues",
        category="equipment",
        severity="P3",
        assigned_to_name="IT Procurement",
        assigned_to_email="it.procurement@company.com",
    )
    create_exception(store, exception4_data)