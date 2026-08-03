import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ApplicationCreate, ApplicationUpdate,
    DefectCreate, DefectUpdate,
    TestRunCreate, TestRunUpdate,
)

_APPLICATIONS = "applications"
_DEFECTS = "defects"
_TEST_RUNS = "test_runs"


# Application Functions
def create_application(store: dict[str, Any], data: ApplicationCreate) -> dict:
    # Check for duplicate name
    for app in store[_APPLICATIONS].values():
        if app["name"].lower() == data.name.lower():
            return {"error": "Application with this name already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_APPLICATIONS][record_id] = record
    return record


def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    return store[_APPLICATIONS].get(application_id)


def get_applications(
    store: dict[str, Any],
    search: str = None,
    wave: int = None,
    status: str = None,
    sort_by: str = "wave",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_APPLICATIONS].values())
    
    # Search by name (case-insensitive)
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
    reverse = (order == "desc")
    if sort_by == "name":
        items.sort(key=lambda i: i.get("name", "").lower(), reverse=reverse)
    elif sort_by == "wave":
        items.sort(key=lambda i: i.get("wave", 0), reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda i: i.get("status", ""), reverse=reverse)
    elif sort_by == "progress":
        items.sort(key=lambda i: i.get("progress", 0), reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def update_application(store: dict[str, Any], application_id: str, data: ApplicationUpdate) -> Optional[dict]:
    record = store[_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for duplicate name if name is being updated
    if "name" in update_data:
        for app_id, app in store[_APPLICATIONS].items():
            if app_id != application_id and app["name"].lower() == update_data["name"].lower():
                return {"error": "Application with this name already exists"}
    
    # Validate progress/status consistency
    new_status = update_data.get("status", record.get("status"))
    new_progress = update_data.get("progress", record.get("progress"))
    if new_status == "completed" and new_progress != 100:
        update_data["progress"] = 100
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_application(store: dict[str, Any], application_id: str) -> bool:
    if application_id not in store[_APPLICATIONS]:
        return False
    
    # Cascade delete defects
    defects_to_delete = [d_id for d_id, d in store[_DEFECTS].items() if d.get("application_id") == application_id]
    for d_id in defects_to_delete:
        del store[_DEFECTS][d_id]
    
    # Cascade delete test runs
    runs_to_delete = [r_id for r_id, r in store[_TEST_RUNS].items() if r.get("application_id") == application_id]
    for r_id in runs_to_delete:
        del store[_TEST_RUNS][r_id]
    
    del store[_APPLICATIONS][application_id]
    return True


# Defect Functions
def _next_defect_number(store: dict[str, Any]) -> str:
    count = len(store[_DEFECTS])
    return f"DEF-{count + 1:03d}"


def create_defect(store: dict[str, Any], data: DefectCreate) -> Optional[dict]:
    # Verify application exists
    if data.application_id not in store[_APPLICATIONS]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    defect_number = _next_defect_number(store)
    application = store[_APPLICATIONS][data.application_id]
    
    record = {
        "id": record_id,
        "defect_number": defect_number,
        **data.model_dump(),
        "application_name": application.get("name"),
        "created_at": now,
        "updated_at": now,
    }
    store[_DEFECTS][record_id] = record
    return record


def get_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    defect = store[_DEFECTS].get(defect_id)
    if defect:
        app = store[_APPLICATIONS].get(defect.get("application_id"))
        defect["application_name"] = app.get("name") if app else None
    return defect


def get_defects(
    store: dict[str, Any],
    search: str = None,
    application_id: str = None,
    priority: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_DEFECTS].values())
    
    # Populate application_name
    for item in items:
        app = store[_APPLICATIONS].get(item.get("application_id"))
        item["application_name"] = app.get("name") if app else None
    
    # Search by title
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]
    
    # Filter by application_id
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "title":
        items.sort(key=lambda i: i.get("title", "").lower(), reverse=reverse)
    elif sort_by == "priority":
        priority_order = {"p0": 0, "p1": 1, "p2": 2, "p3": 3}
        items.sort(key=lambda i: priority_order.get(i.get("priority"), 99), reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda i: i.get("status", ""), reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def update_defect(store: dict[str, Any], defect_id: str, data: DefectUpdate) -> Optional[dict]:
    record = store[_DEFECTS].get(defect_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Update application_name
    app = store[_APPLICATIONS].get(record.get("application_id"))
    record["application_name"] = app.get("name") if app else None
    return record


def delete_defect(store: dict[str, Any], defect_id: str) -> bool:
    if defect_id not in store[_DEFECTS]:
        return False
    del store[_DEFECTS][defect_id]
    return True


# TestRun Functions
def create_test_run(store: dict[str, Any], data: TestRunCreate) -> Optional[dict]:
    # Verify application exists
    if data.application_id not in store[_APPLICATIONS]:
        return None
    
    # Validate passed + failed <= total
    if data.passed_tests + data.failed_tests > data.total_tests:
        return {"error": "passed_tests + failed_tests cannot exceed total_tests"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    application = store[_APPLICATIONS][data.application_id]
    
    data_dict = data.model_dump()
    if data_dict.get("run_date") is None:
        data_dict["run_date"] = now
    
    record = {
        "id": record_id,
        **data_dict,
        "application_name": application.get("name"),
        "created_at": now,
        "updated_at": now,
    }
    store[_TEST_RUNS][record_id] = record
    return record


def get_test_run(store: dict[str, Any], test_run_id: str) -> Optional[dict]:
    test_run = store[_TEST_RUNS].get(test_run_id)
    if test_run:
        app = store[_APPLICATIONS].get(test_run.get("application_id"))
        test_run["application_name"] = app.get("name") if app else None
    return test_run


def get_test_runs(
    store: dict[str, Any],
    application_id: str = None,
    test_type: str = None,
    result: str = None,
    sort_by: str = "run_date",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_TEST_RUNS].values())
    
    # Populate application_name
    for item in items:
        app = store[_APPLICATIONS].get(item.get("application_id"))
        item["application_name"] = app.get("name") if app else None
    
    # Filter by application_id
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    # Filter by test_type
    if test_type:
        items = [i for i in items if i.get("test_type") == test_type]
    
    # Filter by result
    if result:
        items = [i for i in items if i.get("result") == result]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "run_date":
        items.sort(key=lambda i: i.get("run_date", datetime.min), reverse=reverse)
    elif sort_by == "test_type":
        items.sort(key=lambda i: i.get("test_type", ""), reverse=reverse)
    elif sort_by == "coverage_percentage":
        items.sort(key=lambda i: i.get("coverage_percentage") or 0, reverse=reverse)
    elif sort_by == "result":
        items.sort(key=lambda i: i.get("result", ""), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def update_test_run(store: dict[str, Any], test_run_id: str, data: TestRunUpdate) -> Optional[dict]:
    record = store[_TEST_RUNS].get(test_run_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Calculate new values for validation
    new_total = update_data.get("total_tests", record.get("total_tests", 0))
    new_passed = update_data.get("passed_tests", record.get("passed_tests", 0))
    new_failed = update_data.get("failed_tests", record.get("failed_tests", 0))
    
    if new_passed + new_failed > new_total:
        return {"error": "passed_tests + failed_tests cannot exceed total_tests"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Update application_name
    app = store[_APPLICATIONS].get(record.get("application_id"))
    record["application_name"] = app.get("name") if app else None
    return record


def delete_test_run(store: dict[str, Any], test_run_id: str) -> bool:
    if test_run_id not in store[_TEST_RUNS]:
        return False
    del store[_TEST_RUNS][test_run_id]
    return True


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    applications = list(store[_APPLICATIONS].values())
    defects = list(store[_DEFECTS].values())
    test_runs = list(store[_TEST_RUNS].values())
    
    total_applications = len(applications)
    
    # Applications by status
    status_counts = {
        "not_started": 0,
        "in_progress": 0,
        "testing": 0,
        "deployed": 0,
        "completed": 0,
    }
    for app in applications:
        status = app.get("status", "not_started")
        if status in status_counts:
            status_counts[status] += 1
    
    # Applications by wave
    wave_counts = {"wave_1": 0, "wave_2": 0, "wave_3": 0, "wave_4": 0}
    for app in applications:
        wave = app.get("wave")
        if wave in [1, 2, 3, 4]:
            wave_counts[f"wave_{wave}"] += 1
    
    # Open defects count
    open_defects = sum(1 for d in defects if d.get("status") in ["open", "in_progress"])
    
    # Defects by priority (only open/in_progress defects)
    priority_counts = {"p0": 0, "p1": 0, "p2": 0, "p3": 0}
    for d in defects:
        if d.get("status") in ["open", "in_progress"]:
            priority = d.get("priority")
            if priority in priority_counts:
                priority_counts[priority] += 1
    
    # Average test coverage (latest run per application)
    latest_runs = {}
    for run in test_runs:
        app_id = run.get("application_id")
        run_date = run.get("run_date")
        if app_id not in latest_runs or run_date > latest_runs[app_id].get("run_date"):
            latest_runs[app_id] = run
    
    coverages = [r.get("coverage_percentage") for r in latest_runs.values() if r.get("coverage_percentage") is not None]
    average_coverage = sum(coverages) / len(coverages) if coverages else 0.0
    
    # Overall progress (weighted average of application progress)
    total_progress = sum(app.get("progress", 0) for app in applications)
    overall_progress = int(total_progress / len(applications)) if applications else 0
    
    return {
        "total_applications": total_applications,
        "applications_by_status": status_counts,
        "applications_by_wave": wave_counts,
        "open_defects": open_defects,
        "defects_by_priority": priority_counts,
        "average_test_coverage": round(average_coverage, 2),
        "overall_progress": overall_progress,
    }


# Seed Data Function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[_APPLICATIONS]:
        return  # Already seeded
    
    # Create sample applications
    app1 = create_application(store, ApplicationCreate(
        name="Customer Portal",
        description="Main customer-facing web application for account management and billing",
        wave=1,
        status="in_progress",
        progress=65,
        owner="Sarah Chen",
        target_date=date.today() + timedelta(days=30),
    ))
    
    app2 = create_application(store, ApplicationCreate(
        name="Admin Dashboard",
        description="Internal administration panel for managing users and content",
        wave=1,
        status="testing",
        progress=85,
        owner="Michael Torres",
        target_date=date.today() + timedelta(days=14),
    ))
    
    app3 = create_application(store, ApplicationCreate(
        name="Reporting Module",
        description="Analytics and reporting engine with data visualization capabilities",
        wave=2,
        status="not_started",
        progress=0,
        owner="Emily Watson",
        target_date=date.today() + timedelta(days=90),
    ))
    
    app4 = create_application(store, ApplicationCreate(
        name="Inventory Management",
        description="Real-time inventory tracking and warehouse management system",
        wave=2,
        status="in_progress",
        progress=35,
        owner="David Kim",
        target_date=date.today() + timedelta(days=60),
    ))
    
    app5 = create_application(store, ApplicationCreate(
        name="Mobile API Gateway",
        description="Backend API services for mobile applications",
        wave=3,
        status="not_started",
        progress=0,
        owner="Lisa Park",
        target_date=date.today() + timedelta(days=120),
    ))
    
    # Create sample defects
    create_defect(store, DefectCreate(
        application_id=app1["id"],
        title="Login form validation fails on special characters",
        description="Users cannot log in if their password contains special characters like & or <",
        priority="p1",
        status="open",
        assignee="John Smith",
    ))
    
    create_defect(store, DefectCreate(
        application_id=app1["id"],
        title="Dashboard charts not rendering on Safari",
        description="SVG-based charts fail to render correctly on Safari 15+",
        priority="p2",
        status="in_progress",
        assignee="Sarah Chen",
    ))
    
    create_defect(store, DefectCreate(
        application_id=app2["id"],
        title="Memory leak in user list component",
        description="User list component causes memory leak when rapidly switching pages",
        priority="p0",
        status="open",
        assignee="Michael Torres",
    ))
    
    create_defect(store, DefectCreate(
        application_id=app4["id"],
        title="Inventory count mismatch after bulk update",
        description="Bulk inventory updates occasionally result in incorrect totals",
        priority="p1",
        status="resolved",
        assignee="David Kim",
        resolution_notes="Fixed race condition in batch processing logic",
    ))
    
    # Create sample test runs
    create_test_run(store, TestRunCreate(
        application_id=app1["id"],
        test_type="unit",
        run_date=datetime.utcnow() - timedelta(days=1),
        total_tests=450,
        passed_tests=432,
        failed_tests=18,
        coverage_percentage=78.5,
        result="passed",
        notes="Good coverage, need to address failing auth module tests",
    ))
    
    create_test_run(store, TestRunCreate(
        application_id=app1["id"],
        test_type="e2e",
        run_date=datetime.utcnow() - timedelta(hours=6),
        total_tests=85,
        passed_tests=79,
        failed_tests=6,
        coverage_percentage=65.2,
        result="failed",
        notes="Safari compatibility issues causing failures",
    ))
    
    create_test_run(store, TestRunCreate(
        application_id=app2["id"],
        test_type="unit",
        run_date=datetime.utcnow() - timedelta(days=2),
        total_tests=320,
        passed_tests=315,
        failed_tests=5,
        coverage_percentage=92.3,
        result="passed",
    ))
    
    create_test_run(store, TestRunCreate(
        application_id=app2["id"],
        test_type="integration",
        run_date=datetime.utcnow() - timedelta(hours=12),
        total_tests=45,
        passed_tests=45,
        failed_tests=0,
        coverage_percentage=88.0,
        result="passed",
        notes="All integration tests passing",
    ))
    
    create_test_run(store, TestRunCreate(
        application_id=app4["id"],
        test_type="unit",
        run_date=datetime.utcnow() - timedelta(days=3),
        total_tests=180,
        passed_tests=165,
        failed_tests=15,
        coverage_percentage=54.8,
        result="failed",
        notes="Need to improve coverage on inventory sync module",
    ))