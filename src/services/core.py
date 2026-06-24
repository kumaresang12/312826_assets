import uuid
from datetime import datetime
from typing import Any, Optional

from src.schemas import (
    ApplicationCreate, ApplicationUpdate,
    IssueCreate, IssueUpdate,
    TestRunCreate, TestRunUpdate,
)

APPLICATIONS_COLLECTION = "applications"
ISSUES_COLLECTION = "issues"
TEST_RUNS_COLLECTION = "test_runs"


# Application Functions
def create_application(store: dict[str, Any], data: ApplicationCreate) -> Optional[dict]:
    # Check for duplicate name (case-insensitive)
    for app in store[APPLICATIONS_COLLECTION].values():
        if app["name"].lower() == data.name.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[APPLICATIONS_COLLECTION][record_id] = record
    return record


def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    return store[APPLICATIONS_COLLECTION].get(application_id)


def get_applications(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[APPLICATIONS_COLLECTION].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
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


def update_application(store: dict[str, Any], application_id: str, data: ApplicationUpdate) -> Optional[Any]:
    record = store[APPLICATIONS_COLLECTION].get(application_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for duplicate name if name is being updated
    if "name" in update_data:
        for app_id, app in store[APPLICATIONS_COLLECTION].items():
            if app_id != application_id and app["name"].lower() == update_data["name"].lower():
                return "duplicate"
    
    # If status is being set to deployed, set progress to 100
    if update_data.get("status") == "deployed" and record.get("progress_percent", 0) < 100:
        update_data["progress_percent"] = 100
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return record


def delete_application(store: dict[str, Any], application_id: str) -> bool:
    if application_id not in store[APPLICATIONS_COLLECTION]:
        return False
    
    # CASCADE delete related issues
    issues_to_delete = [
        issue_id for issue_id, issue in store[ISSUES_COLLECTION].items()
        if issue.get("application_id") == application_id
    ]
    for issue_id in issues_to_delete:
        del store[ISSUES_COLLECTION][issue_id]
    
    # CASCADE delete related test runs
    test_runs_to_delete = [
        tr_id for tr_id, tr in store[TEST_RUNS_COLLECTION].items()
        if tr.get("application_id") == application_id
    ]
    for tr_id in test_runs_to_delete:
        del store[TEST_RUNS_COLLECTION][tr_id]
    
    del store[APPLICATIONS_COLLECTION][application_id]
    return True


# Issue Functions
def _next_issue_number(store: dict[str, Any]) -> str:
    count = len(store[ISSUES_COLLECTION])
    return f"ISS-{count + 1:03d}"


def create_issue(store: dict[str, Any], data: IssueCreate) -> Optional[dict]:
    # Validate application exists
    application = store[APPLICATIONS_COLLECTION].get(data.application_id)
    if not application:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "issue_number": _next_issue_number(store),
        **data.model_dump(),
        "application_name": application["name"],
        "created_at": now,
        "updated_at": now,
    }
    store[ISSUES_COLLECTION][record_id] = record
    return record


def get_issue(store: dict[str, Any], issue_id: str) -> Optional[dict]:
    issue = store[ISSUES_COLLECTION].get(issue_id)
    if not issue:
        return None
    
    # Join application_name
    application = store[APPLICATIONS_COLLECTION].get(issue.get("application_id"))
    if application:
        issue["application_name"] = application["name"]
    
    return issue


def get_issues(
    store: dict[str, Any],
    search: Optional[str] = None,
    application_id: Optional[str] = None,
    severity: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[ISSUES_COLLECTION].values())
    
    # Join application_name for all items
    for item in items:
        application = store[APPLICATIONS_COLLECTION].get(item.get("application_id"))
        if application:
            item["application_name"] = application["name"]
    
    # Search by title or description
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("title", "").lower()
            or search_lower in str(i.get("description", "")).lower()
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
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_issue(store: dict[str, Any], issue_id: str, data: IssueUpdate) -> Optional[dict]:
    record = store[ISSUES_COLLECTION].get(issue_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Update application_name
    application = store[APPLICATIONS_COLLECTION].get(record.get("application_id"))
    if application:
        record["application_name"] = application["name"]
    
    return record


def delete_issue(store: dict[str, Any], issue_id: str) -> bool:
    if issue_id not in store[ISSUES_COLLECTION]:
        return False
    del store[ISSUES_COLLECTION][issue_id]
    return True


# TestRun Functions
def create_test_run(store: dict[str, Any], data: TestRunCreate) -> Optional[dict]:
    # Validate application exists
    application = store[APPLICATIONS_COLLECTION].get(data.application_id)
    if not application:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "application_name": application["name"],
        "created_at": now,
        "updated_at": now,
    }
    store[TEST_RUNS_COLLECTION][record_id] = record
    return record


def get_test_run(store: dict[str, Any], test_run_id: str) -> Optional[dict]:
    test_run = store[TEST_RUNS_COLLECTION].get(test_run_id)
    if not test_run:
        return None
    
    # Join application_name
    application = store[APPLICATIONS_COLLECTION].get(test_run.get("application_id"))
    if application:
        test_run["application_name"] = application["name"]
    
    return test_run


def get_test_runs(
    store: dict[str, Any],
    application_id: Optional[str] = None,
    test_type: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[TEST_RUNS_COLLECTION].values())
    
    # Join application_name for all items
    for item in items:
        application = store[APPLICATIONS_COLLECTION].get(item.get("application_id"))
        if application:
            item["application_name"] = application["name"]
    
    # Filter by application_id
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    # Filter by test_type
    if test_type:
        items = [i for i in items if i.get("test_type") == test_type]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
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


def update_test_run(store: dict[str, Any], test_run_id: str, data: TestRunUpdate) -> Optional[dict]:
    record = store[TEST_RUNS_COLLECTION].get(test_run_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Update application_name
    application = store[APPLICATIONS_COLLECTION].get(record.get("application_id"))
    if application:
        record["application_name"] = application["name"]
    
    return record


def delete_test_run(store: dict[str, Any], test_run_id: str) -> bool:
    if test_run_id not in store[TEST_RUNS_COLLECTION]:
        return False
    del store[TEST_RUNS_COLLECTION][test_run_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    applications = list(store[APPLICATIONS_COLLECTION].values())
    issues = list(store[ISSUES_COLLECTION].values())
    test_runs = list(store[TEST_RUNS_COLLECTION].values())
    
    # Applications by status
    applications_by_status = {
        "pending": 0,
        "in_progress": 0,
        "testing": 0,
        "deployed": 0,
        "decommissioned": 0,
    }
    for app in applications:
        status = app.get("status", "pending")
        if status in applications_by_status:
            applications_by_status[status] += 1
    
    # Total and migrated lines of code
    total_loc = sum(app.get("lines_of_code", 0) for app in applications)
    migrated_loc = sum(
        int(app.get("lines_of_code", 0) * app.get("progress_percent", 0) / 100)
        for app in applications
    )
    
    # Issues stats
    total_issues = len(issues)
    open_issues = sum(1 for issue in issues if issue.get("status") in ["open", "in_progress"])
    critical_issues = sum(1 for issue in issues if issue.get("severity") == "critical")
    
    # Average coverage from test runs
    coverage_values = [
        tr.get("coverage_percent")
        for tr in test_runs
        if tr.get("coverage_percent") is not None
    ]
    average_coverage = sum(coverage_values) / len(coverage_values) if coverage_values else None
    
    # Latest 5 test runs
    sorted_test_runs = sorted(
        test_runs,
        key=lambda tr: tr.get("created_at") or datetime.min,
        reverse=True
    )
    latest_test_runs = sorted_test_runs[:5]
    
    # Join application_name for latest test runs
    for tr in latest_test_runs:
        application = store[APPLICATIONS_COLLECTION].get(tr.get("application_id"))
        if application:
            tr["application_name"] = application["name"]
    
    return {
        "total_applications": len(applications),
        "applications_by_status": applications_by_status,
        "total_lines_of_code": total_loc,
        "migrated_lines_of_code": migrated_loc,
        "total_issues": total_issues,
        "open_issues": open_issues,
        "critical_issues": critical_issues,
        "average_coverage_percent": round(average_coverage, 2) if average_coverage else None,
        "latest_test_runs": latest_test_runs,
    }


# Seed Data Function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    if store[APPLICATIONS_COLLECTION]:
        return  # Already seeded
    
    # Create sample applications
    app1 = create_application(store, ApplicationCreate(
        name="E-Commerce Platform",
        description="Main customer-facing e-commerce application built with Laravel",
        php_framework="laravel",
        python_framework="fastapi",
        lines_of_code=45000,
        database_tables=32,
        external_apis=5,
        status="in_progress",
        progress_percent=35,
    ))
    
    app2 = create_application(store, ApplicationCreate(
        name="Inventory Management System",
        description="Internal inventory tracking and warehouse management",
        php_framework="symfony",
        python_framework="django",
        lines_of_code=28000,
        database_tables=18,
        external_apis=3,
        status="testing",
        progress_percent=75,
    ))
    
    app3 = create_application(store, ApplicationCreate(
        name="Customer Portal API",
        description="REST API for customer self-service portal",
        php_framework="slim",
        python_framework="fastapi",
        lines_of_code=12000,
        database_tables=8,
        external_apis=2,
        status="deployed",
        progress_percent=100,
    ))
    
    app4 = create_application(store, ApplicationCreate(
        name="Reporting Dashboard",
        description="Analytics and reporting dashboard for business intelligence",
        php_framework="custom",
        python_framework="flask",
        lines_of_code=18500,
        database_tables=12,
        external_apis=4,
        status="pending",
        progress_percent=0,
    ))
    
    # Create sample issues
    if app1:
        create_issue(store, IssueCreate(
            title="Session management incompatibility",
            description="Laravel session handling does not map directly to FastAPI. Need to implement custom session middleware.",
            application_id=app1["id"],
            severity="high",
            status="in_progress",
            assigned_to="John Smith",
        ))
        
        create_issue(store, IssueCreate(
            title="Eloquent ORM to SQLAlchemy migration",
            description="Complex query builder patterns need refactoring for SQLAlchemy compatibility",
            application_id=app1["id"],
            severity="critical",
            status="open",
            assigned_to="Jane Doe",
        ))
    
    if app2:
        create_issue(store, IssueCreate(
            title="Background job processing",
            description="Symfony Messenger component needs equivalent in Celery/RQ",
            application_id=app2["id"],
            severity="medium",
            status="resolved",
            assigned_to="Mike Johnson",
            resolution_notes="Implemented Celery workers with Redis broker",
        ))
    
    if app3:
        create_issue(store, IssueCreate(
            title="Authentication token format change",
            description="JWT structure differs between old and new implementation",
            application_id=app3["id"],
            severity="low",
            status="closed",
            assigned_to="Sarah Wilson",
            resolution_notes="Backward compatible token validation added",
        ))
    
    # Create sample test runs
    if app1:
        create_test_run(store, TestRunCreate(
            application_id=app1["id"],
            test_type="unit",
            status="passed",
            tests_total=245,
            tests_passed=230,
            tests_failed=15,
            coverage_percent=68.5,
            execution_time_seconds=180,
            notes="Good progress on unit test migration",
        ))
    
    if app2:
        create_test_run(store, TestRunCreate(
            application_id=app2["id"],
            test_type="integration",
            status="passed",
            tests_total=89,
            tests_passed=85,
            tests_failed=4,
            coverage_percent=72.3,
            execution_time_seconds=420,
        ))
        
        create_test_run(store, TestRunCreate(
            application_id=app2["id"],
            test_type="e2e",
            status="running",
            tests_total=45,
            tests_passed=32,
            tests_failed=0,
            coverage_percent=None,
            execution_time_seconds=None,
            notes="E2E test suite in progress",
        ))
    
    if app3:
        create_test_run(store, TestRunCreate(
            application_id=app3["id"],
            test_type="security",
            status="passed",
            tests_total=28,
            tests_passed=28,
            tests_failed=0,
            coverage_percent=95.0,
            execution_time_seconds=90,
            notes="All security tests passed",
        ))
        
        create_test_run(store, TestRunCreate(
            application_id=app3["id"],
            test_type="load",
            status="passed",
            tests_total=12,
            tests_passed=12,
            tests_failed=0,
            coverage_percent=None,
            execution_time_seconds=600,
            notes="Load testing completed - 10k concurrent users supported",
        ))