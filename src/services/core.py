import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ApplicationCreate,
    ApplicationUpdate,
    TestCaseCreate,
    TestCaseUpdate,
    SupportTicketCreate,
    SupportTicketUpdate,
)
from src.database import get_store

_APPLICATIONS = "applications"
_TEST_CASES = "test_cases"
_SUPPORT_TICKETS = "support_tickets"


# Application functions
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
        "completion_percentage": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[_APPLICATIONS][record_id] = record
    return record


def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    return store[_APPLICATIONS].get(application_id)


def list_applications(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_APPLICATIONS].values())
    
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
    
    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Sort
    reverse = order == "desc"
    
    def get_sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, datetime):
            return val
        if isinstance(val, date):
            return val
        return str(val)
    
    items.sort(key=get_sort_key, reverse=reverse)
    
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


def update_application(store: dict[str, Any], application_id: str, data: ApplicationUpdate) -> Optional[dict]:
    record = store[_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    # Name is immutable - remove if present
    if "name" in update_data:
        del update_data["name"]
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_application(store: dict[str, Any], application_id: str) -> bool:
    if application_id not in store[_APPLICATIONS]:
        return False
    
    # Cascade delete test cases
    test_cases_to_delete = [
        tc_id for tc_id, tc in store[_TEST_CASES].items()
        if tc.get("application_id") == application_id
    ]
    for tc_id in test_cases_to_delete:
        del store[_TEST_CASES][tc_id]
    
    # Cascade delete support tickets
    tickets_to_delete = [
        t_id for t_id, t in store[_SUPPORT_TICKETS].items()
        if t.get("application_id") == application_id
    ]
    for t_id in tickets_to_delete:
        del store[_SUPPORT_TICKETS][t_id]
    
    del store[_APPLICATIONS][application_id]
    return True


# TestCase functions
def _get_application_name(store: dict[str, Any], application_id: str) -> str:
    app = store[_APPLICATIONS].get(application_id)
    return app["name"] if app else ""


def create_test_case(store: dict[str, Any], data: TestCaseCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "actual_result": None,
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


def list_test_cases(
    store: dict[str, Any],
    search: Optional[str] = None,
    application_id: Optional[str] = None,
    status: Optional[str] = None,
    test_type: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_TEST_CASES].values())
    
    # Search by title
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]
    
    # Filter by application_id
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by test_type
    if test_type:
        items = [i for i in items if i.get("test_type") == test_type]
    
    # Sort
    reverse = order == "desc"
    
    def get_sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, datetime):
            return val
        return str(val)
    
    items.sort(key=get_sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1
    
    # Add application_name to each item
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
        "total_pages": total_pages,
    }


def update_test_case(store: dict[str, Any], test_case_id: str, data: TestCaseUpdate) -> Optional[dict]:
    record = store[_TEST_CASES].get(test_case_id)
    if not record:
        return None
    
    old_status = record.get("status")
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    
    # Auto-set executed_at when status changes from pending
    new_status = record.get("status")
    if old_status == "pending" and new_status != "pending" and record.get("executed_at") is None:
        record["executed_at"] = datetime.utcnow()
    
    record["updated_at"] = datetime.utcnow()
    
    result = dict(record)
    result["application_name"] = _get_application_name(store, record["application_id"])
    return result


def delete_test_case(store: dict[str, Any], test_case_id: str) -> bool:
    if test_case_id not in store[_TEST_CASES]:
        return False
    del store[_TEST_CASES][test_case_id]
    return True


# SupportTicket functions
def _next_ticket_number(store: dict[str, Any]) -> str:
    count = len(store[_SUPPORT_TICKETS])
    return f"TKT-{count + 1:04d}"


def create_support_ticket(store: dict[str, Any], data: SupportTicketCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    ticket_number = _next_ticket_number(store)
    record = {
        "id": record_id,
        "ticket_number": ticket_number,
        **data.model_dump(),
        "status": "open",
        "assigned_to": None,
        "resolution_notes": None,
        "resolved_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_SUPPORT_TICKETS][record_id] = record
    
    result = dict(record)
    result["application_name"] = _get_application_name(store, data.application_id)
    return result


def get_support_ticket(store: dict[str, Any], ticket_id: str) -> Optional[dict]:
    record = store[_SUPPORT_TICKETS].get(ticket_id)
    if not record:
        return None
    result = dict(record)
    result["application_name"] = _get_application_name(store, record["application_id"])
    return result


def list_support_tickets(
    store: dict[str, Any],
    search: Optional[str] = None,
    application_id: Optional[str] = None,
    status: Optional[str] = None,
    severity: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_SUPPORT_TICKETS].values())
    
    # Search by title or ticket_number
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("title", "")).lower()
            or search_lower in str(i.get("ticket_number", "")).lower()
        ]
    
    # Filter by application_id
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by severity
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    
    # Sort
    reverse = order == "desc"
    
    def get_sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, datetime):
            return val
        return str(val)
    
    items.sort(key=get_sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1
    
    # Add application_name to each item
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
        "total_pages": total_pages,
    }


def update_support_ticket(store: dict[str, Any], ticket_id: str, data: SupportTicketUpdate) -> Optional[dict]:
    record = store[_SUPPORT_TICKETS].get(ticket_id)
    if not record:
        return None
    
    old_status = record.get("status")
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    
    # Auto-set resolved_at when status changes to resolved or closed
    new_status = record.get("status")
    if old_status not in ("resolved", "closed") and new_status in ("resolved", "closed"):
        if record.get("resolved_at") is None:
            record["resolved_at"] = datetime.utcnow()
    
    record["updated_at"] = datetime.utcnow()
    
    result = dict(record)
    result["application_name"] = _get_application_name(store, record["application_id"])
    return result


def delete_support_ticket(store: dict[str, Any], ticket_id: str) -> bool:
    if ticket_id not in store[_SUPPORT_TICKETS]:
        return False
    del store[_SUPPORT_TICKETS][ticket_id]
    return True


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    applications = list(store[_APPLICATIONS].values())
    test_cases = list(store[_TEST_CASES].values())
    support_tickets = list(store[_SUPPORT_TICKETS].values())
    
    # Applications by status
    apps_by_status = {
        "pending": 0,
        "in_progress": 0,
        "testing": 0,
        "hypercare": 0,
        "completed": 0,
    }
    for app in applications:
        status = app.get("status", "pending")
        if status in apps_by_status:
            apps_by_status[status] += 1
    
    # Test cases by status
    tests_by_status = {
        "pending": 0,
        "passed": 0,
        "failed": 0,
        "blocked": 0,
    }
    for tc in test_cases:
        status = tc.get("status", "pending")
        if status in tests_by_status:
            tests_by_status[status] += 1
    
    # Support tickets stats
    open_tickets = sum(1 for t in support_tickets if t.get("status") == "open")
    critical_tickets = sum(1 for t in support_tickets if t.get("severity") == "critical")
    
    return {
        "total_applications": len(applications),
        "applications_by_status": apps_by_status,
        "total_test_cases": len(test_cases),
        "test_cases_by_status": tests_by_status,
        "total_support_tickets": len(support_tickets),
        "open_tickets": open_tickets,
        "critical_tickets": critical_tickets,
    }


# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_APPLICATIONS]:
        return  # Already seeded
    
    today = date.today()
    
    # Create sample applications
    app1_data = ApplicationCreate(
        name="Customer Portal",
        description="Legacy Angular customer-facing portal migrating to React 18",
        legacy_tech_stack="Angular 1.x, jQuery, Bootstrap 3",
        priority="critical",
        target_date=today + timedelta(days=30),
        owner_name="Sarah Chen",
    )
    app1 = create_application(store, app1_data)
    if app1:
        app1["status"] = "in_progress"
        app1["completion_percentage"] = 45
    
    app2_data = ApplicationCreate(
        name="Admin Dashboard",
        description="Internal admin panel built with Backbone.js",
        legacy_tech_stack="Backbone.js, Handlebars, Less",
        priority="high",
        target_date=today + timedelta(days=60),
        owner_name="Mike Johnson",
    )
    app2 = create_application(store, app2_data)
    if app2:
        app2["status"] = "testing"
        app2["completion_percentage"] = 75
    
    app3_data = ApplicationCreate(
        name="Reporting Module",
        description="Data visualization and reporting tool",
        legacy_tech_stack="ExtJS 4, D3.js v3",
        priority="medium",
        target_date=today + timedelta(days=90),
        owner_name="Lisa Park",
    )
    app3 = create_application(store, app3_data)
    if app3:
        app3["status"] = "pending"
        app3["completion_percentage"] = 0
    
    app4_data = ApplicationCreate(
        name="User Management",
        description="User authentication and authorization system",
        legacy_tech_stack="AngularJS, Bootstrap 4",
        priority="high",
        target_date=today + timedelta(days=15),
        owner_name="David Kim",
    )
    app4 = create_application(store, app4_data)
    if app4:
        app4["status"] = "hypercare"
        app4["completion_percentage"] = 95
    
    # Create sample test cases
    if app1:
        tc1_data = TestCaseCreate(
            application_id=app1["id"],
            title="User login flow validation",
            description="Verify complete login flow including SSO integration",
            test_type="e2e",
            preconditions="Valid user credentials available",
            test_steps="1. Navigate to login page\n2. Enter credentials\n3. Click login\n4. Verify dashboard loads",
            expected_result="User successfully authenticated and redirected to dashboard",
        )
        tc1 = create_test_case(store, tc1_data)
        if tc1:
            store[_TEST_CASES][tc1["id"]]["status"] = "passed"
            store[_TEST_CASES][tc1["id"]]["actual_result"] = "Login successful, dashboard displayed correctly"
            store[_TEST_CASES][tc1["id"]]["executed_at"] = datetime.utcnow() - timedelta(days=2)
        
        tc2_data = TestCaseCreate(
            application_id=app1["id"],
            title="Form validation unit tests",
            description="Unit tests for all form validation logic",
            test_type="unit",
            expected_result="All validation rules pass with correct error messages",
        )
        tc2 = create_test_case(store, tc2_data)
        if tc2:
            store[_TEST_CASES][tc2["id"]]["status"] = "failed"
            store[_TEST_CASES][tc2["id"]]["actual_result"] = "Email validation regex not matching all valid formats"
            store[_TEST_CASES][tc2["id"]]["executed_at"] = datetime.utcnow() - timedelta(days=1)
    
    if app2:
        tc3_data = TestCaseCreate(
            application_id=app2["id"],
            title="Admin role permissions check",
            description="Verify admin users have correct permissions",
            test_type="integration",
            preconditions="Admin user account exists",
            test_steps="1. Login as admin\n2. Access all admin sections\n3. Verify CRUD operations",
            expected_result="Admin can access all protected routes and perform all operations",
        )
        tc3 = create_test_case(store, tc3_data)
        if tc3:
            store[_TEST_CASES][tc3["id"]]["status"] = "passed"
            store[_TEST_CASES][tc3["id"]]["executed_at"] = datetime.utcnow() - timedelta(hours=5)
    
    if app4:
        tc4_data = TestCaseCreate(
            application_id=app4["id"],
            title="Password reset smoke test",
            description="Basic smoke test for password reset functionality",
            test_type="smoke",
            expected_result="Password reset email sent and link works",
        )
        create_test_case(store, tc4_data)
    
    # Create sample support tickets
    if app1:
        ticket1_data = SupportTicketCreate(
            application_id=app1["id"],
            title="Search functionality returning incorrect results",
            description="When searching for customers by name, the search is case-sensitive and doesn't find partial matches",
            severity="high",
            reported_by="John Smith",
        )
        t1 = create_support_ticket(store, ticket1_data)
        if t1:
            store[_SUPPORT_TICKETS][t1["id"]]["status"] = "in_progress"
            store[_SUPPORT_TICKETS][t1["id"]]["assigned_to"] = "Sarah Chen"
    
    if app2:
        ticket2_data = SupportTicketCreate(
            application_id=app2["id"],
            title="Dashboard charts not loading on Firefox",
            description="Chart.js components fail to render on Firefox 115+. Console shows canvas context error.",
            severity="medium",
            reported_by="Emily Davis",
        )
        t2 = create_support_ticket(store, ticket2_data)
        if t2:
            store[_SUPPORT_TICKETS][t2["id"]]["status"] = "resolved"
            store[_SUPPORT_TICKETS][t2["id"]]["assigned_to"] = "Mike Johnson"
            store[_SUPPORT_TICKETS][t2["id"]]["resolution_notes"] = "Updated Chart.js to v4.4 which fixed Firefox compatibility"
            store[_SUPPORT_TICKETS][t2["id"]]["resolved_at"] = datetime.utcnow() - timedelta(hours=3)
    
    if app4:
        ticket3_data = SupportTicketCreate(
            application_id=app4["id"],
            title="Session timeout not respecting configuration",
            description="Users are being logged out after 5 minutes regardless of the 30-minute timeout setting",
            severity="critical",
            reported_by="Robert Wilson",
        )
        create_support_ticket(store, ticket3_data)
        
        ticket4_data = SupportTicketCreate(
            application_id=app4["id"],
            title="MFA code validation too slow",
            description="MFA validation taking 8-10 seconds, users complaining about poor experience",
            severity="low",
            reported_by="Jennifer Lee",
        )
        create_support_ticket(store, ticket4_data)