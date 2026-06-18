import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ApplicationCreate, ApplicationUpdate,
    MilestoneCreate, MilestoneUpdate,
    TeamMemberCreate, TeamMemberUpdate,
    TestResultCreate, TestResultUpdate,
)
from src.database import get_store


# Application CRUD
def create_application(store: dict[str, Any], data: ApplicationCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "migration_progress": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["applications"][record_id] = record
    return record


def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    return store["applications"].get(application_id)


def get_applications(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["applications"].values())

    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]

    if status:
        items = [i for i in items if i.get("status") == status]

    if priority:
        items = [i for i in items if i.get("priority") == priority]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_application(store: dict[str, Any], application_id: str, data: ApplicationUpdate) -> Optional[dict]:
    record = store["applications"].get(application_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field not in ("id", "created_at"):
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_application(store: dict[str, Any], application_id: str) -> bool:
    if application_id not in store["applications"]:
        return False
    del store["applications"][application_id]
    milestones_to_delete = [
        mid for mid, m in store["milestones"].items()
        if m.get("application_id") == application_id
    ]
    for mid in milestones_to_delete:
        del store["milestones"][mid]
    test_results_to_delete = [
        tid for tid, t in store["test_results"].items()
        if t.get("application_id") == application_id
    ]
    for tid in test_results_to_delete:
        del store["test_results"][tid]
    return True


# Milestone CRUD
def create_milestone(store: dict[str, Any], application_id: str, data: MilestoneCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    today = date.today()
    initial_status = "pending"
    if data.due_date < today:
        initial_status = "overdue"
    record = {
        "id": record_id,
        "application_id": application_id,
        **data.model_dump(),
        "status": initial_status,
        "created_at": now,
        "updated_at": now,
    }
    store["milestones"][record_id] = record
    return record


def list_application_milestones(store: dict[str, Any], application_id: str) -> dict:
    items = [
        m for m in store["milestones"].values()
        if m.get("application_id") == application_id
    ]
    today = date.today()
    for item in items:
        if item.get("due_date") and item["due_date"] < today and item.get("status") in ("pending", "in_progress"):
            item["status"] = "overdue"
    return {"items": items}


def get_milestone(store: dict[str, Any], milestone_id: str) -> Optional[dict]:
    return store["milestones"].get(milestone_id)


def update_milestone(store: dict[str, Any], milestone_id: str, data: MilestoneUpdate) -> Optional[dict]:
    record = store["milestones"].get(milestone_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field not in ("id", "application_id", "created_at"):
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    today = date.today()
    if record.get("due_date") and record["due_date"] < today and record.get("status") in ("pending", "in_progress"):
        record["status"] = "overdue"
    return record


def delete_milestone(store: dict[str, Any], milestone_id: str) -> bool:
    if milestone_id not in store["milestones"]:
        return False
    del store["milestones"][milestone_id]
    return True


# Team Member CRUD
def create_team_member(store: dict[str, Any], data: TeamMemberCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "training_status": "not_started",
        "training_progress": 0,
        "modules_completed": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["team_members"][record_id] = record
    return record


def get_team_member(store: dict[str, Any], team_member_id: str) -> Optional[dict]:
    return store["team_members"].get(team_member_id)


def find_team_member_by_email(store: dict[str, Any], email: str) -> Optional[dict]:
    for member in store["team_members"].values():
        if member.get("email", "").lower() == email.lower():
            return member
    return None


def get_team_members(
    store: dict[str, Any],
    search: Optional[str] = None,
    role: Optional[str] = None,
    training_status: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["team_members"].values())

    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("email", "")).lower()
        ]

    if role:
        items = [i for i in items if i.get("role") == role]

    if training_status:
        items = [i for i in items if i.get("training_status") == training_status]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_team_member(store: dict[str, Any], team_member_id: str, data: TeamMemberUpdate) -> Optional[dict]:
    record = store["team_members"].get(team_member_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field not in ("id", "created_at"):
            record[field] = value
    progress = record.get("training_progress", 0)
    if progress == 0:
        record["training_status"] = "not_started"
    elif progress >= 100:
        record["training_status"] = "completed"
    else:
        record["training_status"] = "in_progress"
    record["updated_at"] = datetime.utcnow()
    return record


def delete_team_member(store: dict[str, Any], team_member_id: str) -> bool:
    if team_member_id not in store["team_members"]:
        return False
    del store["team_members"][team_member_id]
    return True


# Test Result CRUD
def _calculate_pass_rate(total: int, passed: int) -> float:
    if total == 0:
        return 0.0
    return round((passed / total) * 100, 2)


def _determine_result(passed: int, failed: int, blocked: int) -> str:
    if failed > 0:
        return "failed"
    if blocked > 0:
        return "blocked"
    if passed > 0 and failed == 0 and blocked == 0:
        return "passed"
    return "in_progress"


def create_test_result(store: dict[str, Any], data: TestResultCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    pass_rate = _calculate_pass_rate(data.total_tests, data.passed_tests)
    result = _determine_result(data.passed_tests, data.failed_tests, data.blocked_tests)
    app = store["applications"].get(data.application_id)
    app_name = app.get("name", "") if app else ""
    record = {
        "id": record_id,
        **data.model_dump(),
        "application_name": app_name,
        "pass_rate": pass_rate,
        "result": result,
        "executed_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store["test_results"][record_id] = record
    return record


def get_test_result(store: dict[str, Any], test_result_id: str) -> Optional[dict]:
    record = store["test_results"].get(test_result_id)
    if not record:
        return None
    app = store["applications"].get(record.get("application_id", ""))
    record["application_name"] = app.get("name", "") if app else ""
    return record


def get_test_results(
    store: dict[str, Any],
    application_id: Optional[str] = None,
    test_type: Optional[str] = None,
    result: Optional[str] = None,
    sort_by: str = "executed_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["test_results"].values())

    for item in items:
        app = store["applications"].get(item.get("application_id", ""))
        item["application_name"] = app.get("name", "") if app else ""

    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]

    if test_type:
        items = [i for i in items if i.get("test_type") == test_type]

    if result:
        items = [i for i in items if i.get("result") == result]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_test_result(store: dict[str, Any], test_result_id: str, data: TestResultUpdate) -> Optional[dict]:
    record = store["test_results"].get(test_result_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field not in ("id", "application_id", "created_at", "executed_at"):
            record[field] = value
    total = record.get("total_tests", 0)
    passed = record.get("passed_tests", 0)
    failed = record.get("failed_tests", 0)
    blocked = record.get("blocked_tests", 0)
    record["pass_rate"] = _calculate_pass_rate(total, passed)
    if "result" not in data.model_dump(exclude_unset=True):
        record["result"] = _determine_result(passed, failed, blocked)
    record["updated_at"] = datetime.utcnow()
    app = store["applications"].get(record.get("application_id", ""))
    record["application_name"] = app.get("name", "") if app else ""
    return record


def delete_test_result(store: dict[str, Any], test_result_id: str) -> bool:
    if test_result_id not in store["test_results"]:
        return False
    del store["test_results"][test_result_id]
    return True


# Dashboard Stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    applications = list(store["applications"].values())
    team_members = list(store["team_members"].values())
    test_results = list(store["test_results"].values())

    total_applications = len(applications)

    applications_by_status = {}
    for app in applications:
        status = app.get("status", "pending")
        applications_by_status[status] = applications_by_status.get(status, 0) + 1

    applications_by_priority = {}
    for app in applications:
        priority = app.get("priority", "core")
        applications_by_priority[priority] = applications_by_priority.get(priority, 0) + 1

    overall_migration_progress = 0.0
    if applications:
        total_progress = sum(app.get("migration_progress", 0) for app in applications)
        overall_migration_progress = round(total_progress / len(applications), 2)

    total_team_members = len(team_members)

    training_completion_rate = 0.0
    if team_members:
        completed = sum(1 for m in team_members if m.get("training_status") == "completed")
        training_completion_rate = round((completed / len(team_members)) * 100, 2)

    uat_results = [t for t in test_results if t.get("test_type") == "uat"]
    average_uat_pass_rate = 0.0
    if uat_results:
        total_pass_rate = sum(t.get("pass_rate", 0) for t in uat_results)
        average_uat_pass_rate = round(total_pass_rate / len(uat_results), 2)

    today = date.today()
    risk_threshold = today + timedelta(days=30)
    applications_at_risk = 0
    for app in applications:
        target = app.get("target_date")
        status = app.get("status", "pending")
        if target and status not in ("migrated", "rolled_back"):
            if target <= risk_threshold:
                applications_at_risk += 1

    return {
        "total_applications": total_applications,
        "applications_by_status": applications_by_status,
        "applications_by_priority": applications_by_priority,
        "overall_migration_progress": overall_migration_progress,
        "total_team_members": total_team_members,
        "training_completion_rate": training_completion_rate,
        "average_uat_pass_rate": average_uat_pass_rate,
        "applications_at_risk": applications_at_risk,
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store["applications"]:
        return

    today = date.today()

    # Create sample applications
    app1_data = ApplicationCreate(
        name="Payment Gateway Service",
        description="Core payment processing system handling credit card and ACH transactions",
        priority="pilot",
        java_version="Java 8",
        target_python_version="3.11",
        estimated_loc=45000,
        team_size=6,
        target_date=today + timedelta(days=60),
        owner_name="Sarah Johnson",
        owner_email="sarah.johnson@company.com",
    )
    app1 = create_application(store, app1_data)
    update_application(store, app1["id"], ApplicationUpdate(status="in_progress", migration_progress=35))

    app2_data = ApplicationCreate(
        name="Customer Portal Backend",
        description="REST API backend for customer-facing web portal",
        priority="core",
        java_version="Java 11",
        target_python_version="3.11",
        estimated_loc=32000,
        team_size=4,
        target_date=today + timedelta(days=90),
        owner_name="Michael Chen",
        owner_email="michael.chen@company.com",
    )
    app2 = create_application(store, app2_data)
    update_application(store, app2["id"], ApplicationUpdate(status="testing", migration_progress=75))

    app3_data = ApplicationCreate(
        name="Inventory Management System",
        description="Enterprise inventory tracking and warehouse management",
        priority="enterprise",
        java_version="Java 17",
        target_python_version="3.11",
        estimated_loc=78000,
        team_size=8,
        target_date=today + timedelta(days=180),
        owner_name="Emily Rodriguez",
        owner_email="emily.rodriguez@company.com",
    )
    app3 = create_application(store, app3_data)

    app4_data = ApplicationCreate(
        name="Reporting Dashboard",
        description="Analytics and reporting service for business intelligence",
        priority="core",
        java_version="Java 11",
        target_python_version="3.11",
        estimated_loc=18000,
        team_size=3,
        target_date=today + timedelta(days=45),
        owner_name="David Kim",
        owner_email="david.kim@company.com",
    )
    app4 = create_application(store, app4_data)
    update_application(store, app4["id"], ApplicationUpdate(status="parallel_run", migration_progress=90))

    # Create sample milestones
    create_milestone(store, app1["id"], MilestoneCreate(
        name="Code Analysis Complete",
        description="Complete static analysis of Java codebase",
        due_date=today - timedelta(days=5),
    ))
    update_milestone(store, list(store["milestones"].keys())[0], MilestoneUpdate(status="completed"))

    create_milestone(store, app1["id"], MilestoneCreate(
        name="Core Services Migrated",
        description="Migrate core business logic services",
        due_date=today + timedelta(days=30),
    ))

    create_milestone(store, app2["id"], MilestoneCreate(
        name="API Endpoints Complete",
        description="All REST endpoints implemented in FastAPI",
        due_date=today + timedelta(days=15),
    ))
    update_milestone(store, list(store["milestones"].keys())[2], MilestoneUpdate(status="in_progress"))

    create_milestone(store, app4["id"], MilestoneCreate(
        name="Production Deployment",
        description="Deploy to production environment",
        due_date=today + timedelta(days=20),
    ))

    # Create sample team members
    tm1 = create_team_member(store, TeamMemberCreate(
        name="Alice Thompson",
        email="alice.thompson@company.com",
        role="tech_lead",
        java_experience_years=12,
        python_experience_years=5,
    ))
    update_team_member(store, tm1["id"], TeamMemberUpdate(training_progress=100, modules_completed=10))

    tm2 = create_team_member(store, TeamMemberCreate(
        name="Bob Martinez",
        email="bob.martinez@company.com",
        role="developer",
        java_experience_years=8,
        python_experience_years=2,
    ))
    update_team_member(store, tm2["id"], TeamMemberUpdate(training_progress=65, modules_completed=6))

    tm3 = create_team_member(store, TeamMemberCreate(
        name="Carol White",
        email="carol.white@company.com",
        role="architect",
        java_experience_years=15,
        python_experience_years=7,
    ))
    update_team_member(store, tm3["id"], TeamMemberUpdate(training_progress=100, modules_completed=10))

    tm4 = create_team_member(store, TeamMemberCreate(
        name="Daniel Lee",
        email="daniel.lee@company.com",
        role="qa",
        java_experience_years=5,
        python_experience_years=1,
    ))
    update_team_member(store, tm4["id"], TeamMemberUpdate(training_progress=40, modules_completed=4))

    tm5 = create_team_member(store, TeamMemberCreate(
        name="Eva Garcia",
        email="eva.garcia@company.com",
        role="devops",
        java_experience_years=6,
        python_experience_years=4,
    ))
    update_team_member(store, tm5["id"], TeamMemberUpdate(training_progress=85, modules_completed=8))

    # Create sample test results
    create_test_result(store, TestResultCreate(
        application_id=app1["id"],
        test_type="unit",
        test_suite_name="Payment Service Unit Tests",
        total_tests=250,
        passed_tests=235,
        failed_tests=10,
        blocked_tests=5,
        notes="Some edge cases failing in currency conversion",
    ))

    create_test_result(store, TestResultCreate(
        application_id=app2["id"],
        test_type="integration",
        test_suite_name="API Integration Tests",
        total_tests=120,
        passed_tests=118,
        failed_tests=2,
        blocked_tests=0,
        notes="Two endpoints have timeout issues",
    ))

    create_test_result(store, TestResultCreate(
        application_id=app2["id"],
        test_type="uat",
        test_suite_name="Customer Portal UAT",
        total_tests=80,
        passed_tests=76,
        failed_tests=3,
        blocked_tests=1,
        notes="Minor UI issues reported by QA team",
    ))

    create_test_result(store, TestResultCreate(
        application_id=app4["id"],
        test_type="regression",
        test_suite_name="Dashboard Regression Suite",
        total_tests=150,
        passed_tests=150,
        failed_tests=0,
        blocked_tests=0,
        notes="All regression tests passing",
    ))

    create_test_result(store, TestResultCreate(
        application_id=app4["id"],
        test_type="performance",
        test_suite_name="Load Testing Suite",
        total_tests=25,
        passed_tests=23,
        failed_tests=2,
        blocked_tests=0,
        notes="Performance degradation under 10K concurrent users",
    ))