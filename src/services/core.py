import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    ProjectCreate, ProjectUpdate,
    ComponentCreate, ComponentUpdate,
    TestResultCreate
)

_PROJECTS = "projects"
_COMPONENTS = "components"
_TEST_RESULTS = "test_results"


def _compute_project_stats(store: dict[str, Any], project_id: str) -> tuple[int, int, int]:
    """Compute total_components, migrated_components, and progress_percent for a project."""
    components = [c for c in store[_COMPONENTS].values() if c.get("project_id") == project_id]
    total = len(components)
    migrated = sum(1 for c in components if c.get("status") in ("migrated", "tested", "verified"))
    progress = int((migrated / total * 100) if total > 0 else 0)
    return total, migrated, progress


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    """Add computed fields to a project."""
    total, migrated, progress = _compute_project_stats(store, project["id"])
    project["total_components"] = total
    project["migrated_components"] = migrated
    project["progress_percent"] = progress
    return project


# Project functions
def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "planning",
        "progress_percent": 0,
        "notes": None,
        "total_components": 0,
        "migrated_components": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[_PROJECTS][record_id] = record
    return record


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store[_PROJECTS].get(project_id)
    if project:
        return _enrich_project(store, project.copy())
    return None


def get_projects(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = [_enrich_project(store, p.copy()) for p in store[_PROJECTS].values()]

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    if status:
        items = [i for i in items if i.get("status") == status]

    reverse = (order == "desc")
    
    def get_sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, (datetime, date)):
            return val.isoformat()
        return val
    
    items.sort(key=get_sort_key, reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    record = store[_PROJECTS].get(project_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_project(store, record.copy())


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store[_PROJECTS]:
        return False
    
    # Cascade delete components
    components_to_delete = [c_id for c_id, c in store[_COMPONENTS].items() if c.get("project_id") == project_id]
    for c_id in components_to_delete:
        del store[_COMPONENTS][c_id]
    
    # Cascade delete test results
    results_to_delete = [r_id for r_id, r in store[_TEST_RESULTS].items() if r.get("project_id") == project_id]
    for r_id in results_to_delete:
        del store[_TEST_RESULTS][r_id]
    
    del store[_PROJECTS][project_id]
    return True


# Component functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    project = store[_PROJECTS].get(data.project_id)
    project_name = project["name"] if project else ""
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "assigned_to": None,
        "project_name": project_name,
        "created_at": now,
        "updated_at": now,
    }
    store[_COMPONENTS][record_id] = record
    return record


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    component = store[_COMPONENTS].get(component_id)
    if component:
        result = component.copy()
        project = store[_PROJECTS].get(component.get("project_id"))
        result["project_name"] = project["name"] if project else ""
        return result
    return None


def get_components(
    store: dict[str, Any],
    search: str = None,
    project_id: str = None,
    status: str = None,
    component_type: str = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = []
    for c in store[_COMPONENTS].values():
        result = c.copy()
        project = store[_PROJECTS].get(c.get("project_id"))
        result["project_name"] = project["name"] if project else ""
        items.append(result)

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]

    if status:
        items = [i for i in items if i.get("status") == status]

    if component_type:
        items = [i for i in items if i.get("component_type") == component_type]

    reverse = (order == "desc")
    
    def get_sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, (datetime, date)):
            return val.isoformat()
        return val
    
    items.sort(key=get_sort_key, reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[dict]:
    record = store[_COMPONENTS].get(component_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    result = record.copy()
    project = store[_PROJECTS].get(record.get("project_id"))
    result["project_name"] = project["name"] if project else ""
    return result


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[_COMPONENTS]:
        return False
    
    # Set component_id to None on related test results
    for tr in store[_TEST_RESULTS].values():
        if tr.get("component_id") == component_id:
            tr["component_id"] = None
            tr["component_name"] = None
    
    del store[_COMPONENTS][component_id]
    return True


# Test Result functions
def create_test_result(store: dict[str, Any], data: TestResultCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    project = store[_PROJECTS].get(data.project_id)
    project_name = project["name"] if project else ""
    
    component_name = None
    if data.component_id:
        component = store[_COMPONENTS].get(data.component_id)
        component_name = component["name"] if component else None
    
    failed_tests = data.failed_tests
    if failed_tests is None:
        failed_tests = data.total_tests - data.passed_tests
    
    passed = (failed_tests == 0)
    
    record = {
        "id": record_id,
        "project_id": data.project_id,
        "project_name": project_name,
        "component_id": data.component_id,
        "component_name": component_name,
        "test_type": data.test_type,
        "total_tests": data.total_tests,
        "passed_tests": data.passed_tests,
        "failed_tests": failed_tests,
        "coverage_percent": data.coverage_percent,
        "duration_seconds": data.duration_seconds,
        "passed": passed,
        "error_log": data.error_log,
        "run_at": now,
        "created_at": now,
    }
    store[_TEST_RESULTS][record_id] = record
    return record


def get_test_result(store: dict[str, Any], test_result_id: str) -> Optional[dict]:
    test_result = store[_TEST_RESULTS].get(test_result_id)
    if test_result:
        result = test_result.copy()
        project = store[_PROJECTS].get(test_result.get("project_id"))
        result["project_name"] = project["name"] if project else ""
        if test_result.get("component_id"):
            component = store[_COMPONENTS].get(test_result.get("component_id"))
            result["component_name"] = component["name"] if component else None
        return result
    return None


def get_test_results(
    store: dict[str, Any],
    project_id: str = None,
    component_id: str = None,
    test_type: str = None,
    passed: bool = None,
    sort_by: str = "run_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = []
    for tr in store[_TEST_RESULTS].values():
        result = tr.copy()
        project = store[_PROJECTS].get(tr.get("project_id"))
        result["project_name"] = project["name"] if project else ""
        if tr.get("component_id"):
            component = store[_COMPONENTS].get(tr.get("component_id"))
            result["component_name"] = component["name"] if component else None
        items.append(result)

    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]

    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]

    if test_type:
        items = [i for i in items if i.get("test_type") == test_type]

    if passed is not None:
        items = [i for i in items if i.get("passed") == passed]

    reverse = (order == "desc")
    
    def get_sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, (datetime, date)):
            return val.isoformat()
        return val
    
    items.sort(key=get_sort_key, reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def delete_test_result(store: dict[str, Any], test_result_id: str) -> bool:
    if test_result_id not in store[_TEST_RESULTS]:
        return False
    del store[_TEST_RESULTS][test_result_id]
    return True


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    projects = list(store[_PROJECTS].values())
    components = list(store[_COMPONENTS].values())
    test_results = list(store[_TEST_RESULTS].values())
    
    total_projects = len(projects)
    active_projects = sum(1 for p in projects if p.get("status") in ("in_progress", "testing"))
    completed_projects = sum(1 for p in projects if p.get("status") == "completed")
    
    total_components = len(components)
    migrated_components = sum(1 for c in components if c.get("status") in ("migrated", "tested", "verified"))
    pending_components = sum(1 for c in components if c.get("status") in ("pending", "in_progress"))
    
    # Calculate average coverage from latest test results per project
    coverage_values = []
    project_latest_results = {}
    for tr in test_results:
        pid = tr.get("project_id")
        run_at = tr.get("run_at")
        if pid not in project_latest_results or run_at > project_latest_results[pid].get("run_at"):
            project_latest_results[pid] = tr
    
    for tr in project_latest_results.values():
        if tr.get("coverage_percent") is not None:
            coverage_values.append(tr["coverage_percent"])
    
    average_coverage = sum(coverage_values) / len(coverage_values) if coverage_values else 0.0
    
    # Get recent test results (last 5)
    sorted_results = sorted(test_results, key=lambda x: x.get("run_at") or datetime.min, reverse=True)
    recent_results = []
    for tr in sorted_results[:5]:
        result = tr.copy()
        project = store[_PROJECTS].get(tr.get("project_id"))
        result["project_name"] = project["name"] if project else ""
        if tr.get("component_id"):
            component = store[_COMPONENTS].get(tr.get("component_id"))
            result["component_name"] = component["name"] if component else None
        recent_results.append(result)
    
    return {
        "total_projects": total_projects,
        "active_projects": active_projects,
        "completed_projects": completed_projects,
        "total_components": total_components,
        "migrated_components": migrated_components,
        "pending_components": pending_components,
        "average_coverage": round(average_coverage, 2),
        "recent_test_results": recent_results
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[_PROJECTS]:
        return
    
    today = date.today()
    
    # Create projects
    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    project3_id = str(uuid.uuid4())
    
    now = datetime.utcnow()
    
    store[_PROJECTS][project1_id] = {
        "id": project1_id,
        "name": "Customer Portal Migration",
        "description": "Migrating the main customer-facing portal from Angular 12 to Vue 3",
        "angular_version": "12.2.0",
        "vue_version": "3.3.4",
        "status": "in_progress",
        "progress_percent": 0,
        "target_date": today + timedelta(days=90),
        "repository_url": "https://github.com/acme/customer-portal-vue",
        "notes": "Priority project for Q1 release",
        "total_components": 0,
        "migrated_components": 0,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=2),
    }
    
    store[_PROJECTS][project2_id] = {
        "id": project2_id,
        "name": "Admin Dashboard Migration",
        "description": "Internal admin tools migration from Angular 14 to Vue 3 with Composition API",
        "angular_version": "14.0.0",
        "vue_version": "3.4.0",
        "status": "planning",
        "progress_percent": 0,
        "target_date": today + timedelta(days=180),
        "repository_url": "https://github.com/acme/admin-dashboard-vue",
        "notes": None,
        "total_components": 0,
        "migrated_components": 0,
        "created_at": now - timedelta(days=14),
        "updated_at": now - timedelta(days=14),
    }
    
    store[_PROJECTS][project3_id] = {
        "id": project3_id,
        "name": "Reporting Module Migration",
        "description": "Analytics and reporting module migration",
        "angular_version": "11.0.0",
        "vue_version": "3.2.0",
        "status": "testing",
        "progress_percent": 0,
        "target_date": today + timedelta(days=30),
        "repository_url": "https://github.com/acme/reporting-vue",
        "notes": "Final testing phase before production deployment",
        "total_components": 0,
        "migrated_components": 0,
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=1),
    }
    
    # Create components
    comp1_id = str(uuid.uuid4())
    comp2_id = str(uuid.uuid4())
    comp3_id = str(uuid.uuid4())
    comp4_id = str(uuid.uuid4())
    comp5_id = str(uuid.uuid4())
    
    store[_COMPONENTS][comp1_id] = {
        "id": comp1_id,
        "project_id": project1_id,
        "project_name": "Customer Portal Migration",
        "name": "UserProfileComponent",
        "component_type": "component",
        "angular_path": "src/app/users/user-profile/user-profile.component.ts",
        "vue_path": "src/components/users/UserProfile.vue",
        "status": "migrated",
        "complexity": "medium",
        "dependencies": "UserService, AuthService",
        "notes": "Completed with Composition API",
        "assigned_to": "Sarah Chen",
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=5),
    }
    
    store[_COMPONENTS][comp2_id] = {
        "id": comp2_id,
        "project_id": project1_id,
        "project_name": "Customer Portal Migration",
        "name": "DashboardPage",
        "component_type": "page",
        "angular_path": "src/app/pages/dashboard/dashboard.page.ts",
        "vue_path": "src/views/Dashboard.vue",
        "status": "in_progress",
        "complexity": "high",
        "dependencies": "ChartService, DataService, UserService",
        "notes": "Working on chart migration",
        "assigned_to": "Mike Johnson",
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=1),
    }
    
    store[_COMPONENTS][comp3_id] = {
        "id": comp3_id,
        "project_id": project1_id,
        "project_name": "Customer Portal Migration",
        "name": "AuthService",
        "component_type": "service",
        "angular_path": "src/app/core/services/auth.service.ts",
        "vue_path": "src/services/auth.ts",
        "status": "verified",
        "complexity": "high",
        "dependencies": "HttpClient, TokenService",
        "notes": "Fully migrated and tested",
        "assigned_to": "Sarah Chen",
        "created_at": now - timedelta(days=28),
        "updated_at": now - timedelta(days=10),
    }
    
    store[_COMPONENTS][comp4_id] = {
        "id": comp4_id,
        "project_id": project3_id,
        "project_name": "Reporting Module Migration",
        "name": "ChartDirective",
        "component_type": "directive",
        "angular_path": "src/app/shared/directives/chart.directive.ts",
        "vue_path": "src/directives/chart.ts",
        "status": "tested",
        "complexity": "medium",
        "dependencies": "Chart.js",
        "notes": "Converted to Vue directive",
        "assigned_to": "Alex Rivera",
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=3),
    }
    
    store[_COMPONENTS][comp5_id] = {
        "id": comp5_id,
        "project_id": project3_id,
        "project_name": "Reporting Module Migration",
        "name": "CurrencyPipe",
        "component_type": "pipe",
        "angular_path": "src/app/shared/pipes/currency.pipe.ts",
        "vue_path": "src/filters/currency.ts",
        "status": "verified",
        "complexity": "low",
        "dependencies": None,
        "notes": "Simple filter conversion",
        "assigned_to": "Alex Rivera",
        "created_at": now - timedelta(days=50),
        "updated_at": now - timedelta(days=15),
    }
    
    # Create test results
    tr1_id = str(uuid.uuid4())
    tr2_id = str(uuid.uuid4())
    tr3_id = str(uuid.uuid4())
    tr4_id = str(uuid.uuid4())
    
    store[_TEST_RESULTS][tr1_id] = {
        "id": tr1_id,
        "project_id": project1_id,
        "project_name": "Customer Portal Migration",
        "component_id": comp1_id,
        "component_name": "UserProfileComponent",
        "test_type": "unit",
        "total_tests": 25,
        "passed_tests": 25,
        "failed_tests": 0,
        "coverage_percent": 92.5,
        "duration_seconds": 45,
        "passed": True,
        "error_log": None,
        "run_at": now - timedelta(days=5),
        "created_at": now - timedelta(days=5),
    }
    
    store[_TEST_RESULTS][tr2_id] = {
        "id": tr2_id,
        "project_id": project1_id,
        "project_name": "Customer Portal Migration",
        "component_id": comp3_id,
        "component_name": "AuthService",
        "test_type": "integration",
        "total_tests": 18,
        "passed_tests": 18,
        "failed_tests": 0,
        "coverage_percent": 88.0,
        "duration_seconds": 120,
        "passed": True,
        "error_log": None,
        "run_at": now - timedelta(days=10),
        "created_at": now - timedelta(days=10),
    }
    
    store[_TEST_RESULTS][tr3_id] = {
        "id": tr3_id,
        "project_id": project3_id,
        "project_name": "Reporting Module Migration",
        "component_id": None,
        "component_name": None,
        "test_type": "e2e",
        "total_tests": 50,
        "passed_tests": 48,
        "failed_tests": 2,
        "coverage_percent": 75.0,
        "duration_seconds": 300,
        "passed": False,
        "error_log": "2 tests failed:\n- test_chart_rendering: timeout exceeded\n- test_export_pdf: assertion error",
        "run_at": now - timedelta(days=1),
        "created_at": now - timedelta(days=1),
    }
    
    store[_TEST_RESULTS][tr4_id] = {
        "id": tr4_id,
        "project_id": project3_id,
        "project_name": "Reporting Module Migration",
        "component_id": comp4_id,
        "component_name": "ChartDirective",
        "test_type": "visual_regression",
        "total_tests": 15,
        "passed_tests": 15,
        "failed_tests": 0,
        "coverage_percent": None,
        "duration_seconds": 180,
        "passed": True,
        "error_log": None,
        "run_at": now - timedelta(days=3),
        "created_at": now - timedelta(days=3),
    }