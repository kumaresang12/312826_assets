import uuid
from datetime import datetime, date
from typing import Any, Optional

from src.schemas import (
    PhaseCreate, PhaseUpdate,
    TaskCreate, TaskUpdate,
    RiskCreate, RiskUpdate
)

PHASES_COLLECTION = "phases"
TASKS_COLLECTION = "tasks"
RISKS_COLLECTION = "risks"


def _next_task_number(store: dict[str, Any]) -> str:
    tasks = store[TASKS_COLLECTION].values()
    max_num = 0
    for task in tasks:
        task_num = task.get("task_number", "TASK-000")
        try:
            num = int(task_num.split("-")[1])
            if num > max_num:
                max_num = num
        except (IndexError, ValueError):
            pass
    return f"TASK-{max_num + 1:03d}"


def _next_risk_number(store: dict[str, Any]) -> str:
    risks = store[RISKS_COLLECTION].values()
    max_num = 0
    for risk in risks:
        risk_num = risk.get("risk_number", "RAID-000")
        try:
            num = int(risk_num.split("-")[1])
            if num > max_num:
                max_num = num
        except (IndexError, ValueError):
            pass
    return f"RAID-{max_num + 1:03d}"


def _compute_task_count(store: dict[str, Any], phase_id: str) -> int:
    return sum(1 for t in store[TASKS_COLLECTION].values() if t.get("phase_id") == phase_id)


def _compute_is_overdue(task: dict) -> bool:
    due_date = task.get("due_date")
    status = task.get("status")
    if due_date is None:
        return False
    if status in ["completed", "blocked"]:
        return False
    if isinstance(due_date, str):
        try:
            due_date = datetime.strptime(due_date, "%Y-%m-%d").date()
        except ValueError:
            return False
    if isinstance(due_date, datetime):
        due_date = due_date.date()
    return due_date < date.today()


def _get_phase_name(store: dict[str, Any], phase_id: str) -> str:
    phase = store[PHASES_COLLECTION].get(phase_id)
    return phase.get("name", "") if phase else ""


# Phase Functions
def create_phase(store: dict[str, Any], data: PhaseCreate) -> Optional[dict]:
    existing_phase_numbers = [p.get("phase_number") for p in store[PHASES_COLLECTION].values()]
    if data.phase_number in existing_phase_numbers:
        return {"error": "Phase number already exists"}
    
    if data.end_month < data.start_month:
        return {"error": "end_month must be >= start_month"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "task_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[PHASES_COLLECTION][record_id] = record
    return record


def list_phases(
    store: dict[str, Any],
    status: Optional[str] = None,
    sort_by: str = "phase_number",
    order: str = "asc"
) -> list[dict]:
    items = list(store[PHASES_COLLECTION].values())
    
    for item in items:
        item["task_count"] = _compute_task_count(store, item["id"])
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    
    def get_sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        return val
    
    items.sort(key=get_sort_key, reverse=reverse)
    
    return items


def get_phase(store: dict[str, Any], phase_id: str) -> Optional[dict]:
    phase = store[PHASES_COLLECTION].get(phase_id)
    if phase:
        phase["task_count"] = _compute_task_count(store, phase_id)
    return phase


def update_phase(store: dict[str, Any], phase_id: str, data: PhaseUpdate) -> Optional[dict]:
    record = store[PHASES_COLLECTION].get(phase_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    start_month = update_data.get("start_month", record.get("start_month"))
    end_month = update_data.get("end_month", record.get("end_month"))
    if end_month < start_month:
        return {"error": "end_month must be >= start_month"}
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["task_count"] = _compute_task_count(store, phase_id)
    return record


def delete_phase(store: dict[str, Any], phase_id: str) -> bool:
    if phase_id not in store[PHASES_COLLECTION]:
        return False
    
    tasks_to_delete = [
        task_id for task_id, task in store[TASKS_COLLECTION].items()
        if task.get("phase_id") == phase_id
    ]
    for task_id in tasks_to_delete:
        del store[TASKS_COLLECTION][task_id]
    
    del store[PHASES_COLLECTION][phase_id]
    return True


# Task Functions
def create_task(store: dict[str, Any], data: TaskCreate) -> Optional[dict]:
    if data.phase_id not in store[PHASES_COLLECTION]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    task_number = _next_task_number(store)
    
    record = {
        "id": record_id,
        "task_number": task_number,
        **data.model_dump(),
        "phase_name": _get_phase_name(store, data.phase_id),
        "is_overdue": False,
        "created_at": now,
        "updated_at": now,
    }
    
    record["is_overdue"] = _compute_is_overdue(record)
    store[TASKS_COLLECTION][record_id] = record
    return record


def list_tasks(
    store: dict[str, Any],
    phase_id: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    assignee: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[TASKS_COLLECTION].values())
    
    for item in items:
        item["phase_name"] = _get_phase_name(store, item.get("phase_id", ""))
        item["is_overdue"] = _compute_is_overdue(item)
    
    if phase_id:
        items = [i for i in items if i.get("phase_id") == phase_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    if assignee:
        items = [i for i in items if i.get("assignee") == assignee]
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("title", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]
    
    reverse = (order == "desc")
    
    def get_sort_key(item):
        val = item.get(sort_by)
        if val is None:
            if sort_by in ["created_at", "updated_at", "due_date"]:
                return datetime.min if not reverse else datetime.max
            return "" if not reverse else "zzz"
        return val
    
    items.sort(key=get_sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store[TASKS_COLLECTION].get(task_id)
    if task:
        task["phase_name"] = _get_phase_name(store, task.get("phase_id", ""))
        task["is_overdue"] = _compute_is_overdue(task)
    return task


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[dict]:
    record = store[TASKS_COLLECTION].get(task_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "phase_id" in update_data:
        if update_data["phase_id"] not in store[PHASES_COLLECTION]:
            return {"error": "Phase not found"}
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["phase_name"] = _get_phase_name(store, record.get("phase_id", ""))
    record["is_overdue"] = _compute_is_overdue(record)
    return record


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[TASKS_COLLECTION]:
        return False
    del store[TASKS_COLLECTION][task_id]
    return True


# Risk Functions
def create_risk(store: dict[str, Any], data: RiskCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    risk_number = _next_risk_number(store)
    
    record = {
        "id": record_id,
        "risk_number": risk_number,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[RISKS_COLLECTION][record_id] = record
    return record


def list_risks(
    store: dict[str, Any],
    risk_type: Optional[str] = None,
    severity: Optional[str] = None,
    status: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[RISKS_COLLECTION].values())
    
    if risk_type:
        items = [i for i in items if i.get("type") == risk_type]
    
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("title", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]
    
    reverse = (order == "desc")
    
    def get_sort_key(item):
        val = item.get(sort_by)
        if val is None:
            if sort_by in ["created_at", "updated_at"]:
                return datetime.min if not reverse else datetime.max
            return "" if not reverse else "zzz"
        return val
    
    items.sort(key=get_sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


def get_risk(store: dict[str, Any], risk_id: str) -> Optional[dict]:
    return store[RISKS_COLLECTION].get(risk_id)


def update_risk(store: dict[str, Any], risk_id: str, data: RiskUpdate) -> Optional[dict]:
    record = store[RISKS_COLLECTION].get(risk_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_risk(store: dict[str, Any], risk_id: str) -> bool:
    if risk_id not in store[RISKS_COLLECTION]:
        return False
    del store[RISKS_COLLECTION][risk_id]
    return True


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    phases = list(store[PHASES_COLLECTION].values())
    tasks = list(store[TASKS_COLLECTION].values())
    risks = list(store[RISKS_COLLECTION].values())
    
    total_phases = len(phases)
    completed_phases = sum(1 for p in phases if p.get("status") == "completed")
    
    overall_progress = 0
    if total_phases > 0:
        overall_progress = sum(p.get("progress_percent", 0) for p in phases) // total_phases
    
    total_tasks = len(tasks)
    tasks_completed = sum(1 for t in tasks if t.get("status") == "completed")
    tasks_in_progress = sum(1 for t in tasks if t.get("status") == "in_progress")
    tasks_blocked = sum(1 for t in tasks if t.get("status") == "blocked")
    
    tasks_overdue = 0
    for task in tasks:
        if _compute_is_overdue(task):
            tasks_overdue += 1
    
    open_risks = sum(1 for r in risks if r.get("status") == "open")
    critical_risks = sum(
        1 for r in risks
        if r.get("severity") == "critical" and r.get("status") == "open"
    )
    
    current_phase_name = None
    current_phase_progress = None
    in_progress_phases = [p for p in phases if p.get("status") == "in_progress"]
    if in_progress_phases:
        in_progress_phases.sort(key=lambda p: p.get("phase_number", 0))
        current_phase = in_progress_phases[0]
        current_phase_name = current_phase.get("name")
        current_phase_progress = current_phase.get("progress_percent")
    
    return {
        "total_phases": total_phases,
        "completed_phases": completed_phases,
        "overall_progress_percent": overall_progress,
        "total_tasks": total_tasks,
        "tasks_completed": tasks_completed,
        "tasks_in_progress": tasks_in_progress,
        "tasks_blocked": tasks_blocked,
        "tasks_overdue": tasks_overdue,
        "open_risks": open_risks,
        "critical_risks": critical_risks,
        "current_phase_name": current_phase_name,
        "current_phase_progress": current_phase_progress
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    from datetime import timedelta
    
    store = get_store()
    
    if store[PHASES_COLLECTION]:
        return
    
    phase1_data = PhaseCreate(
        phase_number=1,
        name="Foundation & Setup",
        description="Set up React project structure, configure build tools, and establish coding standards",
        start_month=1,
        end_month=3,
        status="completed",
        progress_percent=100,
        objectives="Create React app skeleton, configure TypeScript, set up testing framework"
    )
    phase1 = create_phase(store, phase1_data)
    
    phase2_data = PhaseCreate(
        phase_number=2,
        name="Core Components Migration",
        description="Migrate shared components and establish React component library",
        start_month=3,
        end_month=6,
        status="in_progress",
        progress_percent=65,
        objectives="Convert Angular components to React, implement state management"
    )
    phase2 = create_phase(store, phase2_data)
    
    phase3_data = PhaseCreate(
        phase_number=3,
        name="Feature Modules Migration",
        description="Migrate major feature modules including dashboard, reports, and user management",
        start_month=6,
        end_month=12,
        status="not_started",
        progress_percent=0,
        objectives="Convert all feature modules, maintain feature parity"
    )
    phase3 = create_phase(store, phase3_data)
    
    phase4_data = PhaseCreate(
        phase_number=4,
        name="Testing & Integration",
        description="Comprehensive testing, performance optimization, and Angular decommissioning",
        start_month=12,
        end_month=15,
        status="not_started",
        progress_percent=0,
        objectives="Full regression testing, performance benchmarks, production deployment"
    )
    create_phase(store, phase4_data)
    
    today = date.today()
    
    task1_data = TaskCreate(
        title="Set up React project with Vite",
        description="Initialize React project using Vite with TypeScript template",
        phase_id=phase1["id"],
        status="completed",
        priority="high",
        assignee="John Smith",
        due_date=today - timedelta(days=60),
        estimated_hours=8.0,
        actual_hours=6.0,
        tags="setup,infrastructure"
    )
    create_task(store, task1_data)
    
    task2_data = TaskCreate(
        title="Migrate Button component",
        description="Convert Angular Button component to React with all variants",
        phase_id=phase2["id"],
        status="completed",
        priority="high",
        assignee="Jane Doe",
        due_date=today - timedelta(days=30),
        estimated_hours=4.0,
        actual_hours=5.0,
        tags="components,ui"
    )
    create_task(store, task2_data)
    
    task3_data = TaskCreate(
        title="Migrate Modal component",
        description="Convert Angular Modal/Dialog component to React",
        phase_id=phase2["id"],
        status="in_progress",
        priority="high",
        assignee="Jane Doe",
        due_date=today + timedelta(days=7),
        estimated_hours=6.0,
        actual_hours=3.0,
        tags="components,ui"
    )
    create_task(store, task3_data)
    
    task4_data = TaskCreate(
        title="Set up Redux Toolkit",
        description="Configure Redux Toolkit for state management with TypeScript",
        phase_id=phase2["id"],
        status="review",
        priority="critical",
        assignee="Bob Wilson",
        due_date=today - timedelta(days=5),
        estimated_hours=12.0,
        actual_hours=14.0,
        tags="state,infrastructure"
    )
    create_task(store, task4_data)
    
    task5_data = TaskCreate(
        title="Migrate Table component",
        description="Convert Angular Table component with sorting and pagination",
        phase_id=phase2["id"],
        status="todo",
        priority="medium",
        assignee="Alice Johnson",
        due_date=today + timedelta(days=14),
        estimated_hours=16.0,
        tags="components,ui,complex"
    )
    create_task(store, task5_data)
    
    risk1_data = RiskCreate(
        title="Team knowledge gap in React",
        description="Some team members have limited React experience which may slow migration",
        type="risk",
        severity="medium",
        status="mitigated",
        owner="Tech Lead",
        mitigation_plan="Conduct React training sessions, pair programming with experienced developers",
        impact="Potential 2-3 week delay in initial phases"
    )
    create_risk(store, risk1_data)
    
    risk2_data = RiskCreate(
        title="Third-party library compatibility",
        description="Some Angular-specific libraries may not have React equivalents",
        type="risk",
        severity="high",
        status="open",
        owner="Tech Lead",
        mitigation_plan="Identify all third-party dependencies early, research alternatives",
        impact="May require custom implementation of some features"
    )
    create_risk(store, risk2_data)
    
    risk3_data = RiskCreate(
        title="Legacy API dependencies",
        description="Backend APIs are tightly coupled with Angular service patterns",
        type="dependency",
        severity="medium",
        status="open",
        owner="Backend Team",
        mitigation_plan="Create adapter layer in React to handle API transformations",
        impact="Additional development time for API integration"
    )
    create_risk(store, risk3_data)
    
    risk4_data = RiskCreate(
        title="Feature freeze during migration",
        description="Business has agreed to feature freeze during core migration phases",
        type="assumption",
        severity="low",
        status="accepted",
        owner="Product Manager",
        impact="If violated, migration timeline will extend"
    )
    create_risk(store, risk4_data)
    
    risk5_data = RiskCreate(
        title="Performance regression in React",
        description="Initial React implementation showing 15% slower render times",
        type="issue",
        severity="high",
        status="open",
        owner="Performance Team",
        mitigation_plan="Profile components, implement React.memo, use virtualization for lists",
        impact="User experience degradation if not resolved"
    )
    create_risk(store, risk5_data)