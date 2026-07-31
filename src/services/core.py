import uuid
from datetime import datetime
from typing import Any, Optional

from src.schemas import (
    ApplicationCreate, ApplicationUpdate,
    DefectCreate, DefectUpdate,
    TestCaseCreate, TestCaseUpdate
)
from src.database import get_store

_APPLICATIONS = "applications"
_DEFECTS = "defects"
_TEST_CASES = "test_cases"


def _next_defect_number(store: dict[str, Any]) -> str:
    count = len(store[_DEFECTS])
    return f"DEF-{count + 1:04d}"


def _get_application_name(store: dict[str, Any], application_id: str) -> Optional[str]:
    app = store[_APPLICATIONS].get(application_id)
    return app["name"] if app else None


def _count_defects_for_app(store: dict[str, Any], application_id: str) -> int:
    return sum(1 for d in store[_DEFECTS].values() if d["application_id"] == application_id)


def _count_test_cases_for_app(store: dict[str, Any], application_id: str) -> int:
    return sum(1 for t in store[_TEST_CASES].values() if t["application_id"] == application_id)


def _is_name_unique(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    name_lower = name.lower()
    for app_id, app in store[_APPLICATIONS].items():
        if app["name"].lower() == name_lower and app_id != exclude_id:
            return False
    return True


# Application Functions
def create_application(store: dict[str, Any], data: ApplicationCreate) -> Optional[dict]:
    if not _is_name_unique(store, data.name):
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
    store[_APPLICATIONS][record_id] = record
    
    result = dict(record)
    result["defect_count"] = 0
    result["test_case_count"] = 0
    return result


def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store[_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    result = dict(record)
    result["defect_count"] = _count_defects_for_app(store, application_id)
    result["test_case_count"] = _count_test_cases_for_app(store, application_id)
    return result


def get_applications(
    store: dict[str, Any],
    search: Optional[str] = None,
    wave: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_APPLICATIONS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if wave:
        items = [i for i in items if i.get("wave") == wave]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result_items = []
    for item in paginated:
        result = dict(item)
        result["defect_count"] = _count_defects_for_app(store, item["id"])
        result["test_case_count"] = _count_test_cases_for_app(store, item["id"])
        result_items.append(result)
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_application(store: dict[str, Any], application_id: str, data: ApplicationUpdate) -> Optional[Any]:
    record = store[_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "name" in update_data and update_data["name"] != record["name"]:
        if not _is_name_unique(store, update_data["name"], application_id):
            return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    result = dict(record)
    result["defect_count"] = _count_defects_for_app(store, application_id)
    result["test_case_count"] = _count_test_cases_for_app(store, application_id)
    return result


def delete_application(store: dict[str, Any], application_id: str) -> bool:
    if application_id not in store[_APPLICATIONS]:
        return False
    
    defects_to_delete = [d_id for d_id, d in store[_DEFECTS].items() if d["application_id"] == application_id]
    for d_id in defects_to_delete:
        del store[_DEFECTS][d_id]
    
    test_cases_to_delete = [t_id for t_id, t in store[_TEST_CASES].items() if t["application_id"] == application_id]
    for t_id in test_cases_to_delete:
        del store[_TEST_CASES][t_id]
    
    del store[_APPLICATIONS][application_id]
    return True


# Defect Functions
def create_defect(store: dict[str, Any], data: DefectCreate) -> Optional[dict]:
    if data.application_id not in store[_APPLICATIONS]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "defect_number": _next_defect_number(store),
        **data.model_dump(),
        "status": "open",
        "assigned_to": None,
        "resolution_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_DEFECTS][record_id] = record
    
    result = dict(record)
    result["application_name"] = _get_application_name(store, data.application_id)
    return result


def get_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    record = store[_DEFECTS].get(defect_id)
    if not record:
        return None
    
    result = dict(record)
    result["application_name"] = _get_application_name(store, record["application_id"])
    return result


def get_defects(
    store: dict[str, Any],
    search: Optional[str] = None,
    application_id: Optional[str] = None,
    severity: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_DEFECTS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]
    
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result_items = []
    for item in paginated:
        result = dict(item)
        result["application_name"] = _get_application_name(store, item["application_id"])
        result_items.append(result)
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_defect(store: dict[str, Any], defect_id: str, data: DefectUpdate) -> Optional[dict]:
    record = store[_DEFECTS].get(defect_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    result = dict(record)
    result["application_name"] = _get_application_name(store, record["application_id"])
    return result


def delete_defect(store: dict[str, Any], defect_id: str) -> bool:
    if defect_id not in store[_DEFECTS]:
        return False
    del store[_DEFECTS][defect_id]
    return True


# Test Case Functions
def create_test_case(store: dict[str, Any], data: TestCaseCreate) -> Optional[dict]:
    if data.application_id not in store[_APPLICATIONS]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "result": "pending",
        "actual_result": None,
        "executed_by": None,
        "executed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_TEST_CASES][record_id] = record
    
    result = dict(record)
    result["application_name"] = _get_application_name(store, data.application_id)
    return result


def get_test_case(store: dict[str, Any], test_case_id: str) -> Optional[dict]:
    record = store[_TEST_CASES].get(test_case_id)
    if not record:
        return None
    
    result = dict(record)
    result["application_name"] = _get_application_name(store, record["application_id"])
    return result


def get_test_cases(
    store: dict[str, Any],
    search: Optional[str] = None,
    application_id: Optional[str] = None,
    test_type: Optional[str] = None,
    result: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_TEST_CASES].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    if test_type:
        items = [i for i in items if i.get("test_type") == test_type]
    
    if result:
        items = [i for i in items if i.get("result") == result]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result_items = []
    for item in paginated:
        res = dict(item)
        res["application_name"] = _get_application_name(store, item["application_id"])
        result_items.append(res)
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_test_case(store: dict[str, Any], test_case_id: str, data: TestCaseUpdate) -> Optional[dict]:
    record = store[_TEST_CASES].get(test_case_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "result" in update_data and update_data["result"] in ["passed", "failed"]:
        if "executed_at" not in update_data or update_data["executed_at"] is None:
            update_data["executed_at"] = datetime.utcnow()
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    result = dict(record)
    result["application_name"] = _get_application_name(store, record["application_id"])
    return result


def delete_test_case(store: dict[str, Any], test_case_id: str) -> bool:
    if test_case_id not in store[_TEST_CASES]:
        return False
    del store[_TEST_CASES][test_case_id]
    return True


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    applications = list(store[_APPLICATIONS].values())
    defects = list(store[_DEFECTS].values())
    test_cases = list(store[_TEST_CASES].values())
    
    apps_by_status = {
        "pending": 0,
        "in_progress": 0,
        "testing": 0,
        "hypercare": 0,
        "warranty": 0,
        "completed": 0
    }
    for app in applications:
        status = app.get("status", "pending")
        if status in apps_by_status:
            apps_by_status[status] += 1
    
    apps_by_wave = {
        "wave_1": 0,
        "wave_2": 0,
        "wave_3": 0
    }
    for app in applications:
        wave = app.get("wave")
        if wave in apps_by_wave:
            apps_by_wave[wave] += 1
    
    open_defects = sum(1 for d in defects if d.get("status") == "open")
    critical_defects = sum(1 for d in defects if d.get("severity") == "critical")
    
    passed_test_cases = sum(1 for t in test_cases if t.get("result") == "passed")
    failed_test_cases = sum(1 for t in test_cases if t.get("result") == "failed")
    
    return {
        "total_applications": len(applications),
        "applications_by_status": apps_by_status,
        "applications_by_wave": apps_by_wave,
        "total_defects": len(defects),
        "open_defects": open_defects,
        "critical_defects": critical_defects,
        "total_test_cases": len(test_cases),
        "passed_test_cases": passed_test_cases,
        "failed_test_cases": failed_test_cases
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_APPLICATIONS]:
        return
    
    from src.schemas import ApplicationCreate, DefectCreate, TestCaseCreate
    
    app1 = create_application(store, ApplicationCreate(
        name="Customer Portal",
        description="Main customer-facing web application for account management",
        wave="wave_1",
        owner="John Smith",
        repository_url="https://github.com/company/customer-portal"
    ))
    
    app2 = create_application(store, ApplicationCreate(
        name="Admin Dashboard",
        description="Internal administration dashboard for system management",
        wave="wave_1",
        owner="Jane Doe",
        repository_url="https://github.com/company/admin-dashboard"
    ))
    
    app3 = create_application(store, ApplicationCreate(
        name="Reporting Module",
        description="Business intelligence and reporting application",
        wave="wave_2",
        owner="Bob Johnson",
        repository_url="https://github.com/company/reporting-module"
    ))
    
    app4 = create_application(store, ApplicationCreate(
        name="Mobile Web App",
        description="Responsive mobile web application for on-the-go access",
        wave="wave_2",
        owner="Alice Williams",
        repository_url="https://github.com/company/mobile-web"
    ))
    
    app5 = create_application(store, ApplicationCreate(
        name="Analytics Platform",
        description="Data analytics and visualization platform",
        wave="wave_3",
        owner="Charlie Brown",
        repository_url="https://github.com/company/analytics-platform"
    ))
    
    if app1:
        store[_APPLICATIONS][app1["id"]]["status"] = "in_progress"
        store[_APPLICATIONS][app1["id"]]["progress_percent"] = 45
    
    if app2:
        store[_APPLICATIONS][app2["id"]]["status"] = "testing"
        store[_APPLICATIONS][app2["id"]]["progress_percent"] = 75
    
    if app1:
        create_defect(store, DefectCreate(
            title="Login button not responsive on mobile",
            description="The login button does not respond to touch events on iOS devices",
            application_id=app1["id"],
            severity="high",
            reported_by="QA Team",
            steps_to_reproduce="1. Open app on iOS device\n2. Navigate to login page\n3. Tap login button"
        ))
        
        create_defect(store, DefectCreate(
            title="Session timeout too short",
            description="Users are being logged out after 5 minutes of inactivity",
            application_id=app1["id"],
            severity="medium",
            reported_by="Support Team",
            steps_to_reproduce="1. Login to application\n2. Wait 5 minutes\n3. Try to navigate"
        ))
    
    if app2:
        create_defect(store, DefectCreate(
            title="Dashboard charts not loading",
            description="Charts on the main dashboard fail to render with large datasets",
            application_id=app2["id"],
            severity="critical",
            reported_by="Product Owner",
            steps_to_reproduce="1. Login as admin\n2. Navigate to dashboard\n3. Observe chart area"
        ))
    
    if app3:
        create_defect(store, DefectCreate(
            title="Export to PDF fails for reports over 100 pages",
            description="Large reports cannot be exported to PDF format",
            application_id=app3["id"],
            severity="low",
            reported_by="End User",
            steps_to_reproduce="1. Generate report with >100 pages\n2. Click Export PDF\n3. Observe error"
        ))
    
    if app1:
        create_test_case(store, TestCaseCreate(
            name="User Login Flow",
            description="Verify complete user login functionality",
            application_id=app1["id"],
            test_type="e2e",
            preconditions="Valid user account exists",
            test_steps="1. Navigate to login\n2. Enter credentials\n3. Click submit",
            expected_result="User is logged in and redirected to dashboard"
        ))
        
        create_test_case(store, TestCaseCreate(
            name="Password Validation",
            description="Verify password strength requirements",
            application_id=app1["id"],
            test_type="unit",
            preconditions="None",
            test_steps="1. Call password validator with various inputs",
            expected_result="Weak passwords are rejected, strong passwords accepted"
        ))
    
    if app2:
        tc = create_test_case(store, TestCaseCreate(
            name="Admin User Management",
            description="Verify admin can create and modify users",
            application_id=app2["id"],
            test_type="integration",
            preconditions="Admin account with full permissions",
            test_steps="1. Login as admin\n2. Create new user\n3. Modify user\n4. Delete user",
            expected_result="All CRUD operations complete successfully"
        ))
        if tc:
            store[_TEST_CASES][tc["id"]]["result"] = "passed"
            store[_TEST_CASES][tc["id"]]["executed_by"] = "QA Automation"
            store[_TEST_CASES][tc["id"]]["executed_at"] = datetime.utcnow()
            store[_TEST_CASES][tc["id"]]["actual_result"] = "All operations completed as expected"
    
    if app3:
        tc = create_test_case(store, TestCaseCreate(
            name="Report Generation Performance",
            description="Verify report generation time for large datasets",
            application_id=app3["id"],
            test_type="performance",
            preconditions="Database with 1M+ records",
            test_steps="1. Select large date range\n2. Generate report\n3. Measure time",
            expected_result="Report generates in under 30 seconds"
        ))
        if tc:
            store[_TEST_CASES][tc["id"]]["result"] = "failed"
            store[_TEST_CASES][tc["id"]]["executed_by"] = "Performance Team"
            store[_TEST_CASES][tc["id"]]["executed_at"] = datetime.utcnow()
            store[_TEST_CASES][tc["id"]]["actual_result"] = "Report generation took 2 minutes 15 seconds"