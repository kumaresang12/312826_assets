import uuid
from datetime import datetime
from typing import Any, Optional

from src.schemas import (
    ApplicationCreate, ApplicationUpdate,
    DefectCreate, DefectUpdate,
    TestCaseCreate, TestCaseUpdate
)

_APPLICATIONS = "applications"
_DEFECTS = "defects"
_TEST_CASES = "test_cases"


# Application Functions
def create_application(store: dict[str, Any], data: ApplicationCreate) -> Optional[dict]:
    # Check for unique name (case-insensitive)
    name_lower = data.name.lower()
    for app in store[_APPLICATIONS].values():
        if app["name"].lower() == name_lower:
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
    store[_APPLICATIONS][record_id] = record
    return record


def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    return store[_APPLICATIONS].get(application_id)


def get_applications(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    wave: int = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_APPLICATIONS].values())

    # Search by name (case-insensitive)
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by wave
    if wave is not None:
        items = [i for i in items if i.get("wave") == wave]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    total_pages = (total + page_size - 1) // page_size if total > 0 else 0

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


def update_application(store: dict[str, Any], application_id: str, data: ApplicationUpdate) -> Optional[dict]:
    record = store[_APPLICATIONS].get(application_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    # Name is immutable after creation - remove if present
    update_data.pop("name", None)

    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_application(store: dict[str, Any], application_id: str) -> bool:
    if application_id not in store[_APPLICATIONS]:
        return False

    # Cascade delete defects
    defects_to_delete = [
        d_id for d_id, d in store[_DEFECTS].items()
        if d.get("application_id") == application_id
    ]
    for d_id in defects_to_delete:
        del store[_DEFECTS][d_id]

    # Cascade delete test cases
    test_cases_to_delete = [
        tc_id for tc_id, tc in store[_TEST_CASES].items()
        if tc.get("application_id") == application_id
    ]
    for tc_id in test_cases_to_delete:
        del store[_TEST_CASES][tc_id]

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

    application = store[_APPLICATIONS][data.application_id]
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "defect_number": _next_defect_number(store),
        **data.model_dump(),
        "application_name": application["name"],
        "status": "open",
        "assigned_to": None,
        "resolution_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_DEFECTS][record_id] = record
    return record


def get_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    defect = store[_DEFECTS].get(defect_id)
    if defect:
        # Update application_name in case it changed
        app = store[_APPLICATIONS].get(defect.get("application_id"))
        if app:
            defect["application_name"] = app["name"]
    return defect


def get_defects(
    store: dict[str, Any],
    search: str = None,
    application_id: str = None,
    severity: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_DEFECTS].values())

    # Update application_name for all items
    for item in items:
        app = store[_APPLICATIONS].get(item.get("application_id"))
        if app:
            item["application_name"] = app["name"]

    # Search by title or description (case-insensitive)
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("title", "").lower()
            or search_lower in (i.get("description") or "").lower()
        ]

    # Filter by application_id
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]

    # Filter by severity
    if severity:
        items = [i for i in items if i.get("severity") == severity]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    total_pages = (total + page_size - 1) // page_size if total > 0 else 0

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


def update_defect(store: dict[str, Any], defect_id: str, data: DefectUpdate) -> Optional[dict]:
    record = store[_DEFECTS].get(defect_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    # application_id and defect_number are immutable
    update_data.pop("application_id", None)
    update_data.pop("defect_number", None)

    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()

    # Update application_name
    app = store[_APPLICATIONS].get(record.get("application_id"))
    if app:
        record["application_name"] = app["name"]

    return record


def delete_defect(store: dict[str, Any], defect_id: str) -> bool:
    if defect_id not in store[_DEFECTS]:
        return False
    del store[_DEFECTS][defect_id]
    return True


# TestCase Functions
def create_test_case(store: dict[str, Any], data: TestCaseCreate) -> Optional[dict]:
    # Verify application exists
    if data.application_id not in store[_APPLICATIONS]:
        return None

    application = store[_APPLICATIONS][data.application_id]
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "application_name": application["name"],
        "result": "pending",
        "executed_by": None,
        "executed_at": None,
        "notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_TEST_CASES][record_id] = record
    return record


def get_test_case(store: dict[str, Any], test_case_id: str) -> Optional[dict]:
    test_case = store[_TEST_CASES].get(test_case_id)
    if test_case:
        # Update application_name in case it changed
        app = store[_APPLICATIONS].get(test_case.get("application_id"))
        if app:
            test_case["application_name"] = app["name"]
    return test_case


def get_test_cases(
    store: dict[str, Any],
    search: str = None,
    application_id: str = None,
    result: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_TEST_CASES].values())

    # Update application_name for all items
    for item in items:
        app = store[_APPLICATIONS].get(item.get("application_id"))
        if app:
            item["application_name"] = app["name"]

    # Search by name (case-insensitive)
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]

    # Filter by application_id
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]

    # Filter by result
    if result:
        items = [i for i in items if i.get("result") == result]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    total_pages = (total + page_size - 1) // page_size if total > 0 else 0

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


def update_test_case(store: dict[str, Any], test_case_id: str, data: TestCaseUpdate) -> Optional[dict]:
    record = store[_TEST_CASES].get(test_case_id)
    if not record:
        return None

    old_result = record.get("result")
    update_data = data.model_dump(exclude_unset=True)
    # application_id is immutable
    update_data.pop("application_id", None)

    for field, value in update_data.items():
        record[field] = value

    # Auto-set executed_at if result changes from pending
    new_result = update_data.get("result")
    if new_result and old_result == "pending" and new_result != "pending":
        record["executed_at"] = datetime.utcnow()

    record["updated_at"] = datetime.utcnow()

    # Update application_name
    app = store[_APPLICATIONS].get(record.get("application_id"))
    if app:
        record["application_name"] = app["name"]

    return record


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

    # Applications by status
    apps_by_status = {
        "pending": 0,
        "in_progress": 0,
        "testing": 0,
        "completed": 0,
        "warranty": 0
    }
    for app in applications:
        status = app.get("status", "pending")
        if status in apps_by_status:
            apps_by_status[status] += 1

    # Defect counts
    open_defects = sum(1 for d in defects if d.get("status") == "open")
    critical_defects = sum(1 for d in defects if d.get("severity") == "critical")

    # Test cases by result
    tests_by_result = {
        "pending": 0,
        "passed": 0,
        "failed": 0,
        "skipped": 0
    }
    for tc in test_cases:
        result = tc.get("result", "pending")
        if result in tests_by_result:
            tests_by_result[result] += 1

    return {
        "total_applications": len(applications),
        "applications_by_status": apps_by_status,
        "total_defects": len(defects),
        "open_defects": open_defects,
        "critical_defects": critical_defects,
        "total_test_cases": len(test_cases),
        "test_cases_by_result": tests_by_result
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()

    if store[_APPLICATIONS]:
        return  # Already seeded

    # Create sample applications
    app1_data = ApplicationCreate(
        name="Customer Portal",
        description="Main customer-facing portal application built in AngularJS",
        wave=1,
        owner="John Smith",
        repository_url="https://github.com/company/customer-portal"
    )
    app1 = create_application(store, app1_data)

    app2_data = ApplicationCreate(
        name="Admin Dashboard",
        description="Internal administration dashboard for managing system settings",
        wave=1,
        owner="Sarah Johnson",
        repository_url="https://github.com/company/admin-dashboard"
    )
    app2 = create_application(store, app2_data)

    app3_data = ApplicationCreate(
        name="Reporting Module",
        description="Financial and operational reporting application",
        wave=2,
        owner="Mike Davis",
        repository_url="https://github.com/company/reporting-module"
    )
    app3 = create_application(store, app3_data)

    app4_data = ApplicationCreate(
        name="Inventory Management",
        description="Stock and inventory tracking system",
        wave=2,
        owner="Emily Chen",
        repository_url="https://github.com/company/inventory-mgmt"
    )
    app4 = create_application(store, app4_data)

    # Update some application statuses
    update_application(store, app1["id"], ApplicationUpdate(status="in_progress"))
    update_application(store, app2["id"], ApplicationUpdate(status="testing"))

    # Create sample defects
    defect1_data = DefectCreate(
        application_id=app1["id"],
        title="Login button not responsive on mobile",
        description="The login button does not respond to tap events on iOS Safari",
        severity="high",
        reported_by="QA Team"
    )
    create_defect(store, defect1_data)

    defect2_data = DefectCreate(
        application_id=app1["id"],
        title="Memory leak in dashboard component",
        description="Dashboard component does not properly clean up subscriptions leading to memory growth",
        severity="critical",
        reported_by="Performance Team"
    )
    create_defect(store, defect2_data)

    defect3_data = DefectCreate(
        application_id=app2["id"],
        title="Date picker shows wrong timezone",
        description="Date picker component displays dates in UTC instead of local timezone",
        severity="medium",
        reported_by="Beta User"
    )
    create_defect(store, defect3_data)

    defect4_data = DefectCreate(
        application_id=app3["id"],
        title="Export button styling inconsistent",
        description="Export button has different styling compared to design specs",
        severity="low",
        reported_by="Design Team"
    )
    create_defect(store, defect4_data)

    # Create sample test cases
    tc1_data = TestCaseCreate(
        application_id=app1["id"],
        name="User Login Flow",
        description="Verify complete user login workflow",
        steps="1. Navigate to login page\n2. Enter valid credentials\n3. Click login button\n4. Verify redirect to dashboard",
        expected_result="User should be logged in and redirected to main dashboard"
    )
    tc1 = create_test_case(store, tc1_data)

    tc2_data = TestCaseCreate(
        application_id=app1["id"],
        name="Password Reset",
        description="Verify password reset functionality",
        steps="1. Click forgot password\n2. Enter email address\n3. Submit request\n4. Check email\n5. Follow reset link",
        expected_result="User should receive reset email and be able to set new password"
    )
    tc2 = create_test_case(store, tc2_data)

    tc3_data = TestCaseCreate(
        application_id=app2["id"],
        name="User Management CRUD",
        description="Verify admin can create, read, update, delete users",
        steps="1. Navigate to user management\n2. Create new user\n3. View user details\n4. Edit user\n5. Delete user",
        expected_result="All CRUD operations should complete successfully"
    )
    tc3 = create_test_case(store, tc3_data)

    tc4_data = TestCaseCreate(
        application_id=app2["id"],
        name="Role Assignment",
        description="Verify role assignment to users",
        steps="1. Select user\n2. Assign new role\n3. Save changes\n4. Verify role applied",
        expected_result="User should have new role with appropriate permissions"
    )
    create_test_case(store, tc4_data)

    # Update some test case results
    update_test_case(store, tc1["id"], TestCaseUpdate(result="passed", executed_by="QA Automation"))
    update_test_case(store, tc2["id"], TestCaseUpdate(result="failed", executed_by="Manual QA", notes="Reset link expires too quickly"))
    update_test_case(store, tc3["id"], TestCaseUpdate(result="passed", executed_by="QA Automation"))