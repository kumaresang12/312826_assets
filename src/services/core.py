import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    WaveCreate, WaveUpdate,
    ApplicationCreate, ApplicationUpdate,
    TestResultCreate,
)
from src.database import get_store


# Wave functions
def create_wave(store: dict[str, Any], data: WaveCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "complexity": data.complexity,
        "duration_months": data.duration_months,
        "start_date": data.start_date,
        "status": data.status,
        "progress_percent": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["waves"][record_id] = record
    return _enrich_wave(store, record)


def get_wave(store: dict[str, Any], wave_id: str) -> Optional[dict]:
    record = store["waves"].get(wave_id)
    if not record:
        return None
    return _enrich_wave(store, record)


def get_waves(
    store: dict[str, Any],
    status: Optional[str] = None,
    complexity: Optional[str] = None,
    sort_by: str = "start_date",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["waves"].values())

    if status:
        items = [i for i in items if i.get("status") == status]
    if complexity:
        items = [i for i in items if i.get("complexity") == complexity]

    reverse = order == "desc"
    
    def sort_key(i):
        val = i.get(sort_by)
        if val is None:
            if sort_by in ["start_date"]:
                return date.min if not reverse else date.max
            return "" if not reverse else "zzzzz"
        return val
    
    items.sort(key=sort_key, reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    enriched = [_enrich_wave(store, item) for item in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_wave(store: dict[str, Any], wave_id: str, data: WaveUpdate) -> Optional[dict]:
    record = store["waves"].get(wave_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    
    if data.status == "completed" and record.get("progress_percent", 0) != 100:
        record["progress_percent"] = 100
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_wave(store, record)


def delete_wave(store: dict[str, Any], wave_id: str) -> bool:
    if wave_id not in store["waves"]:
        return False
    
    app_ids_to_delete = [
        app_id for app_id, app in store["applications"].items()
        if app.get("wave_id") == wave_id
    ]
    for app_id in app_ids_to_delete:
        delete_application(store, app_id)
    
    del store["waves"][wave_id]
    return True


def _enrich_wave(store: dict[str, Any], wave: dict) -> dict:
    app_count = sum(
        1 for app in store["applications"].values()
        if app.get("wave_id") == wave["id"]
    )
    return {**wave, "application_count": app_count}


# Application functions
def create_application(store: dict[str, Any], data: ApplicationCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "wave_id": data.wave_id,
        "repository_url": data.repository_url,
        "status": "pending",
        "test_coverage": 0.0,
        "lighthouse_score": None,
        "bundle_size_kb": None,
        "target_bundle_size_kb": data.target_bundle_size_kb,
        "target_lighthouse_score": data.target_lighthouse_score,
        "rollout_percent": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["applications"][record_id] = record
    return _enrich_application(store, record)


def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store["applications"].get(application_id)
    if not record:
        return None
    return _enrich_application(store, record)


def get_applications(
    store: dict[str, Any],
    wave_id: Optional[str] = None,
    status: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["applications"].values())

    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    reverse = order == "desc"
    
    def sort_key(i):
        val = i.get(sort_by)
        if val is None:
            return "" if not reverse else "zzzzz"
        if isinstance(val, (int, float)):
            return val
        return str(val)
    
    items.sort(key=sort_key, reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    enriched = [_enrich_application(store, item) for item in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_application(store: dict[str, Any], application_id: str, data: ApplicationUpdate) -> Optional[dict]:
    record = store["applications"].get(application_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_application(store, record)


def delete_application(store: dict[str, Any], application_id: str) -> bool:
    if application_id not in store["applications"]:
        return False
    
    result_ids_to_delete = [
        result_id for result_id, result in store["test_results"].items()
        if result.get("application_id") == application_id
    ]
    for result_id in result_ids_to_delete:
        del store["test_results"][result_id]
    
    del store["applications"][application_id]
    return True


def _enrich_application(store: dict[str, Any], app: dict) -> dict:
    wave = store["waves"].get(app.get("wave_id"))
    wave_name = wave.get("name") if wave else None
    return {**app, "wave_name": wave_name}


# TestResult functions
def create_test_result(store: dict[str, Any], data: TestResultCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    tests_total = data.tests_passed + data.tests_failed
    pass_rate = (data.tests_passed / tests_total * 100) if tests_total > 0 else 0.0
    
    record = {
        "id": record_id,
        "application_id": data.application_id,
        "test_type": data.test_type,
        "tests_passed": data.tests_passed,
        "tests_failed": data.tests_failed,
        "tests_total": tests_total,
        "pass_rate": round(pass_rate, 2),
        "coverage_percent": data.coverage_percent,
        "run_duration_seconds": data.run_duration_seconds,
        "run_date": now,
        "notes": data.notes,
        "created_at": now,
    }
    store["test_results"][record_id] = record
    return _enrich_test_result(store, record)


def get_test_result(store: dict[str, Any], test_result_id: str) -> Optional[dict]:
    record = store["test_results"].get(test_result_id)
    if not record:
        return None
    return _enrich_test_result(store, record)


def get_test_results(
    store: dict[str, Any],
    application_id: Optional[str] = None,
    test_type: Optional[str] = None,
    passed: Optional[bool] = None,
    sort_by: str = "run_date",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["test_results"].values())

    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    if test_type:
        items = [i for i in items if i.get("test_type") == test_type]
    if passed is not None:
        if passed:
            items = [i for i in items if i.get("tests_failed", 0) == 0]
        else:
            items = [i for i in items if i.get("tests_failed", 0) > 0]

    reverse = order == "desc"
    
    def sort_key(i):
        val = i.get(sort_by)
        if val is None:
            if sort_by == "run_date":
                return datetime.min if not reverse else datetime.max
            return "" if not reverse else "zzzzz"
        return val
    
    items.sort(key=sort_key, reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    enriched = [_enrich_test_result(store, item) for item in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def delete_test_result(store: dict[str, Any], test_result_id: str) -> bool:
    if test_result_id not in store["test_results"]:
        return False
    del store["test_results"][test_result_id]
    return True


def _enrich_test_result(store: dict[str, Any], result: dict) -> dict:
    app = store["applications"].get(result.get("application_id"))
    app_name = app.get("name") if app else None
    return {**result, "application_name": app_name}


# Dashboard functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    waves = list(store["waves"].values())
    apps = list(store["applications"].values())
    results = list(store["test_results"].values())

    total_waves = len(waves)
    waves_completed = sum(1 for w in waves if w.get("status") == "completed")
    waves_in_progress = sum(1 for w in waves if w.get("status") == "in_progress")

    total_applications = len(apps)
    applications_deployed = sum(1 for a in apps if a.get("status") == "deployed")
    applications_testing = sum(1 for a in apps if a.get("status") == "testing")
    applications_migrating = sum(1 for a in apps if a.get("status") == "migrating")

    coverages = [a.get("test_coverage", 0) for a in apps if a.get("test_coverage") is not None]
    average_test_coverage = round(sum(coverages) / len(coverages), 2) if coverages else 0.0

    lighthouse_scores = [a.get("lighthouse_score") for a in apps if a.get("lighthouse_score") is not None]
    average_lighthouse_score = round(sum(lighthouse_scores) / len(lighthouse_scores), 2) if lighthouse_scores else 0.0

    sorted_results = sorted(results, key=lambda r: r.get("run_date", datetime.min), reverse=True)
    recent_results = [_enrich_test_result(store, r) for r in sorted_results[:5]]

    return {
        "total_waves": total_waves,
        "waves_completed": waves_completed,
        "waves_in_progress": waves_in_progress,
        "total_applications": total_applications,
        "applications_deployed": applications_deployed,
        "applications_testing": applications_testing,
        "applications_migrating": applications_migrating,
        "average_test_coverage": average_test_coverage,
        "average_lighthouse_score": average_lighthouse_score,
        "recent_test_results": recent_results,
    }


# Seed data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store["waves"]:
        return

    from src.schemas import WaveCreate, ApplicationCreate, TestResultCreate

    # Create waves
    wave1_data = WaveCreate(
        name="Wave 1 - Core Components",
        description="Migration of core UI components including buttons, forms, and modals",
        complexity="medium",
        duration_months=3,
        start_date=date.today() - timedelta(days=30),
        status="in_progress",
    )
    wave1 = create_wave(store, wave1_data)
    update_wave(store, wave1["id"], WaveUpdate(progress_percent=45))

    wave2_data = WaveCreate(
        name="Wave 2 - Dashboard Modules",
        description="Migration of analytics dashboards and reporting components",
        complexity="high",
        duration_months=4,
        start_date=date.today() + timedelta(days=60),
        status="not_started",
    )
    wave2 = create_wave(store, wave2_data)

    wave3_data = WaveCreate(
        name="Wave 3 - User Management",
        description="Migration of user authentication and profile management",
        complexity="critical",
        duration_months=2,
        start_date=date.today() - timedelta(days=90),
        status="completed",
    )
    wave3 = create_wave(store, wave3_data)

    wave4_data = WaveCreate(
        name="Wave 4 - Legacy Cleanup",
        description="Removal of deprecated Angular modules and code cleanup",
        complexity="low",
        duration_months=1,
        status="blocked",
    )
    wave4 = create_wave(store, wave4_data)

    # Create applications
    app1_data = ApplicationCreate(
        name="Button Library",
        description="Primary button components with various states",
        wave_id=wave1["id"],
        repository_url="https://github.com/company/button-lib",
        target_bundle_size_kb=50,
        target_lighthouse_score=95,
    )
    app1 = create_application(store, app1_data)
    update_application(store, app1["id"], ApplicationUpdate(
        status="testing",
        test_coverage=78.5,
        lighthouse_score=92,
        bundle_size_kb=45,
    ))

    app2_data = ApplicationCreate(
        name="Form Components",
        description="Input fields, validators, and form layout components",
        wave_id=wave1["id"],
        repository_url="https://github.com/company/form-components",
        target_bundle_size_kb=100,
        target_lighthouse_score=90,
    )
    app2 = create_application(store, app2_data)
    update_application(store, app2["id"], ApplicationUpdate(
        status="migrating",
        test_coverage=45.0,
    ))

    app3_data = ApplicationCreate(
        name="Modal System",
        description="Dialog and modal overlay components",
        wave_id=wave1["id"],
        repository_url="https://github.com/company/modal-system",
        target_bundle_size_kb=75,
        target_lighthouse_score=92,
    )
    app3 = create_application(store, app3_data)
    update_application(store, app3["id"], ApplicationUpdate(
        status="deployed",
        test_coverage=95.2,
        lighthouse_score=94,
        bundle_size_kb=68,
        rollout_percent=100,
    ))

    app4_data = ApplicationCreate(
        name="Analytics Dashboard",
        description="Main analytics dashboard with charts and graphs",
        wave_id=wave2["id"],
        repository_url="https://github.com/company/analytics-dashboard",
        target_bundle_size_kb=200,
        target_lighthouse_score=85,
    )
    app4 = create_application(store, app4_data)

    app5_data = ApplicationCreate(
        name="User Profile Module",
        description="User profile viewing and editing functionality",
        wave_id=wave3["id"],
        repository_url="https://github.com/company/user-profile",
        target_bundle_size_kb=80,
        target_lighthouse_score=90,
    )
    app5 = create_application(store, app5_data)
    update_application(store, app5["id"], ApplicationUpdate(
        status="deployed",
        test_coverage=98.0,
        lighthouse_score=96,
        bundle_size_kb=72,
        rollout_percent=100,
    ))

    # Create test results
    test1_data = TestResultCreate(
        application_id=app1["id"],
        test_type="unit",
        tests_passed=145,
        tests_failed=3,
        coverage_percent=78.5,
        run_duration_seconds=45,
        notes="Minor failures in edge cases for disabled state",
    )
    create_test_result(store, test1_data)

    test2_data = TestResultCreate(
        application_id=app1["id"],
        test_type="e2e",
        tests_passed=28,
        tests_failed=0,
        coverage_percent=85.0,
        run_duration_seconds=180,
        notes="All E2E scenarios passing",
    )
    create_test_result(store, test2_data)

    test3_data = TestResultCreate(
        application_id=app3["id"],
        test_type="unit",
        tests_passed=200,
        tests_failed=0,
        coverage_percent=95.2,
        run_duration_seconds=60,
    )
    create_test_result(store, test3_data)

    test4_data = TestResultCreate(
        application_id=app3["id"],
        test_type="accessibility",
        tests_passed=50,
        tests_failed=0,
        run_duration_seconds=30,
        notes="WCAG 2.1 AA compliant",
    )
    create_test_result(store, test4_data)

    test5_data = TestResultCreate(
        application_id=app5["id"],
        test_type="integration",
        tests_passed=75,
        tests_failed=0,
        coverage_percent=92.0,
        run_duration_seconds=120,
    )
    create_test_result(store, test5_data)

    test6_data = TestResultCreate(
        application_id=app2["id"],
        test_type="unit",
        tests_passed=89,
        tests_failed=12,
        coverage_percent=45.0,
        run_duration_seconds=35,
        notes="Several validation tests failing - needs attention",
    )
    create_test_result(store, test6_data)