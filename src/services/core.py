import uuid
from datetime import datetime, timedelta
from typing import Any, Optional

from src.schemas import (
    ComponentCreate, ComponentUpdate,
    TestSuiteCreate, TestSuiteUpdate,
    DeploymentCreate, DeploymentUpdate,
)


# Collection keys
COMPONENTS = "components"
TEST_SUITES = "test_suites"
DEPLOYMENTS = "deployments"


# ==================== COMPONENT FUNCTIONS ====================

def create_component(store: dict[str, Any], data: ComponentCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "angular_path": data.angular_path,
        "vue_path": data.vue_path,
        "wave": data.wave,
        "component_type": data.component_type,
        "status": "pending",
        "priority": data.priority,
        "dependencies": data.dependencies,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store[COMPONENTS][record_id] = record
    return record


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    return store[COMPONENTS].get(component_id)


def list_components(
    store: dict[str, Any],
    search: Optional[str] = None,
    wave: Optional[str] = None,
    status: Optional[str] = None,
    component_type: Optional[str] = None,
    sort_by: str = "priority",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[COMPONENTS].values())

    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]

    # Filter by wave
    if wave:
        items = [i for i in items if i.get("wave") == wave]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by component_type
    if component_type:
        items = [i for i in items if i.get("component_type") == component_type]

    # Sort
    reverse = order == "desc"
    if sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    elif sort_by == "priority":
        items.sort(key=lambda i: i.get("priority", 3), reverse=reverse)
    else:
        items.sort(key=lambda i: str(i.get(sort_by, "")).lower(), reverse=reverse)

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


def update_component(
    store: dict[str, Any],
    component_id: str,
    data: ComponentUpdate,
) -> Optional[dict]:
    record = store[COMPONENTS].get(component_id)
    if not record:
        return None

    # Check immutability rules
    current_status = record.get("status", "pending")
    immutable_statuses = ["in_progress", "testing", "completed", "blocked"]
    
    update_data = data.model_dump(exclude_unset=True)
    
    if current_status in immutable_statuses:
        immutable_fields = ["name", "angular_path", "vue_path"]
        for field in immutable_fields:
            if field in update_data and update_data[field] != record.get(field):
                return {"error": f"Cannot modify {field} after status moves to {current_status}"}

    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[COMPONENTS]:
        return False
    
    # Cascade delete associated test suites
    test_suites_to_delete = [
        ts_id for ts_id, ts in store[TEST_SUITES].items()
        if ts.get("component_id") == component_id
    ]
    for ts_id in test_suites_to_delete:
        del store[TEST_SUITES][ts_id]
    
    del store[COMPONENTS][component_id]
    return True


# ==================== TEST SUITE FUNCTIONS ====================

def create_test_suite(store: dict[str, Any], data: TestSuiteCreate) -> dict:
    # Validate component exists
    component = store[COMPONENTS].get(data.component_id)
    if not component:
        return {"error": f"Component with id {data.component_id} not found"}
    
    # Validate passing_count <= test_count
    if data.passing_count > data.test_count:
        return {"error": "passing_count cannot exceed test_count"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "component_id": data.component_id,
        "component_name": component.get("name", ""),
        "test_type": data.test_type,
        "test_count": data.test_count,
        "passing_count": data.passing_count,
        "failing_count": data.test_count - data.passing_count,
        "coverage_percent": data.coverage_percent,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store[TEST_SUITES][record_id] = record
    return record


def get_test_suite(store: dict[str, Any], test_suite_id: str) -> Optional[dict]:
    record = store[TEST_SUITES].get(test_suite_id)
    if not record:
        return None
    
    # Enrich with component_name
    component = store[COMPONENTS].get(record.get("component_id", ""))
    record["component_name"] = component.get("name", "") if component else ""
    record["failing_count"] = record.get("test_count", 0) - record.get("passing_count", 0)
    return record


def list_test_suites(
    store: dict[str, Any],
    search: Optional[str] = None,
    component_id: Optional[str] = None,
    test_type: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[TEST_SUITES].values())

    # Enrich with component_name and failing_count
    for item in items:
        component = store[COMPONENTS].get(item.get("component_id", ""))
        item["component_name"] = component.get("name", "") if component else ""
        item["failing_count"] = item.get("test_count", 0) - item.get("passing_count", 0)

    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]

    # Filter by component_id
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]

    # Filter by test_type
    if test_type:
        items = [i for i in items if i.get("test_type") == test_type]

    # Sort
    reverse = order == "desc"
    if sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    elif sort_by == "coverage_percent":
        items.sort(key=lambda i: i.get("coverage_percent", 0), reverse=reverse)
    else:
        items.sort(key=lambda i: str(i.get(sort_by, "")).lower(), reverse=reverse)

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


def update_test_suite(
    store: dict[str, Any],
    test_suite_id: str,
    data: TestSuiteUpdate,
) -> Optional[dict]:
    record = store[TEST_SUITES].get(test_suite_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    
    # Calculate new test_count and passing_count for validation
    new_test_count = update_data.get("test_count", record.get("test_count", 0))
    new_passing_count = update_data.get("passing_count", record.get("passing_count", 0))
    
    if new_passing_count > new_test_count:
        return {"error": "passing_count cannot exceed test_count"}

    for field, value in update_data.items():
        record[field] = value
    
    record["failing_count"] = record.get("test_count", 0) - record.get("passing_count", 0)
    record["updated_at"] = datetime.utcnow()
    
    # Update component_name
    component = store[COMPONENTS].get(record.get("component_id", ""))
    record["component_name"] = component.get("name", "") if component else ""
    
    return record


def delete_test_suite(store: dict[str, Any], test_suite_id: str) -> bool:
    if test_suite_id not in store[TEST_SUITES]:
        return False
    del store[TEST_SUITES][test_suite_id]
    return True


# ==================== DEPLOYMENT FUNCTIONS ====================

def create_deployment(store: dict[str, Any], data: DeploymentCreate) -> dict:
    # Validate all component_ids exist
    if data.component_ids:
        missing_ids = [cid for cid in data.component_ids if cid not in store[COMPONENTS]]
        if missing_ids:
            return {"error": f"Components not found: {', '.join(missing_ids)}"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "version": data.version,
        "environment": data.environment,
        "status": "pending",
        "rollout_percentage": 0,
        "component_ids": data.component_ids,
        "release_notes": data.release_notes,
        "rollback_reason": None,
        "deployed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[DEPLOYMENTS][record_id] = record
    return record


def get_deployment(store: dict[str, Any], deployment_id: str) -> Optional[dict]:
    return store[DEPLOYMENTS].get(deployment_id)


def list_deployments(
    store: dict[str, Any],
    environment: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "deployed_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[DEPLOYMENTS].values())

    # Filter by environment
    if environment:
        items = [i for i in items if i.get("environment") == environment]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = order == "desc"
    if sort_by in ["deployed_at", "created_at"]:
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    elif sort_by == "rollout_percentage":
        items.sort(key=lambda i: i.get("rollout_percentage", 0), reverse=reverse)
    else:
        items.sort(key=lambda i: str(i.get(sort_by, "")).lower(), reverse=reverse)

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


def update_deployment(
    store: dict[str, Any],
    deployment_id: str,
    data: DeploymentUpdate,
) -> Optional[dict]:
    record = store[DEPLOYMENTS].get(deployment_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    
    # Set deployed_at when status changes to in_progress
    if "status" in update_data and update_data["status"] == "in_progress":
        if record.get("status") == "pending":
            record["deployed_at"] = datetime.utcnow()

    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_deployment(store: dict[str, Any], deployment_id: str) -> bool:
    if deployment_id not in store[DEPLOYMENTS]:
        return False
    del store[DEPLOYMENTS][deployment_id]
    return True


def rollback_deployment(
    store: dict[str, Any],
    deployment_id: str,
    reason: str,
) -> Optional[dict]:
    record = store[DEPLOYMENTS].get(deployment_id)
    if not record:
        return None

    current_status = record.get("status")
    allowed_rollback_statuses = ["in_progress", "canary", "rolling_out"]
    
    if current_status not in allowed_rollback_statuses:
        return {"error": f"Cannot rollback deployment with status '{current_status}'. Allowed statuses: {', '.join(allowed_rollback_statuses)}"}

    record["status"] = "rolled_back"
    record["rollback_reason"] = reason
    record["rollout_percentage"] = 0
    record["updated_at"] = datetime.utcnow()
    
    return record


# ==================== DASHBOARD FUNCTIONS ====================

def get_dashboard_summary(store: dict[str, Any]) -> dict:
    components = list(store[COMPONENTS].values())
    test_suites = list(store[TEST_SUITES].values())
    deployments = list(store[DEPLOYMENTS].values())

    total_components = len(components)
    completed_components = sum(1 for c in components if c.get("status") == "completed")
    in_progress_components = sum(1 for c in components if c.get("status") == "in_progress")
    blocked_components = sum(1 for c in components if c.get("status") == "blocked")

    # Overall progress
    overall_progress_percent = (completed_components / total_components * 100) if total_components > 0 else 0.0

    # Wave progress
    def wave_progress(wave_name: str) -> float:
        wave_components = [c for c in components if c.get("wave") == wave_name]
        if not wave_components:
            return 0.0
        completed_in_wave = sum(1 for c in wave_components if c.get("status") == "completed")
        return completed_in_wave / len(wave_components) * 100

    wave_1_progress = wave_progress("wave_1")
    wave_2_progress = wave_progress("wave_2")
    wave_3_progress = wave_progress("wave_3")

    # Test coverage
    total_test_suites = len(test_suites)
    coverage_values = [ts.get("coverage_percent", 0) for ts in test_suites]
    average_test_coverage = sum(coverage_values) / len(coverage_values) if coverage_values else 0.0

    # Passing test suites (all tests pass)
    passing_test_suites = sum(
        1 for ts in test_suites
        if ts.get("test_count", 0) > 0 and ts.get("passing_count", 0) == ts.get("test_count", 0)
    )

    # Recent deployments (last 5, sorted by created_at desc)
    sorted_deployments = sorted(
        deployments,
        key=lambda d: d.get("created_at") or datetime.min,
        reverse=True
    )[:5]

    return {
        "total_components": total_components,
        "completed_components": completed_components,
        "in_progress_components": in_progress_components,
        "blocked_components": blocked_components,
        "overall_progress_percent": round(overall_progress_percent, 2),
        "wave_1_progress": round(wave_1_progress, 2),
        "wave_2_progress": round(wave_2_progress, 2),
        "wave_3_progress": round(wave_3_progress, 2),
        "average_test_coverage": round(average_test_coverage, 2),
        "total_test_suites": total_test_suites,
        "passing_test_suites": passing_test_suites,
        "recent_deployments": sorted_deployments,
    }


# ==================== SEED DATA ====================

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    if store[COMPONENTS]:
        return  # Already seeded

    now = datetime.utcnow()

    # Create sample components
    component1_id = str(uuid.uuid4())
    store[COMPONENTS][component1_id] = {
        "id": component1_id,
        "name": "UserDashboard",
        "description": "Main user dashboard component displaying user statistics and recent activity",
        "angular_path": "src/app/components/user-dashboard/user-dashboard.component.ts",
        "vue_path": "src/components/UserDashboard/UserDashboard.vue",
        "wave": "wave_1",
        "component_type": "smart",
        "status": "completed",
        "priority": 1,
        "dependencies": [],
        "notes": "Migrated successfully with full feature parity",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=5),
    }

    component2_id = str(uuid.uuid4())
    store[COMPONENTS][component2_id] = {
        "id": component2_id,
        "name": "DataTable",
        "description": "Reusable data table component with sorting and pagination",
        "angular_path": "src/app/shared/components/data-table/data-table.component.ts",
        "vue_path": "src/components/shared/DataTable/DataTable.vue",
        "wave": "wave_1",
        "component_type": "presentational",
        "status": "testing",
        "priority": 2,
        "dependencies": [],
        "notes": "Performance testing in progress",
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=2),
    }

    component3_id = str(uuid.uuid4())
    store[COMPONENTS][component3_id] = {
        "id": component3_id,
        "name": "NavigationSidebar",
        "description": "Main navigation sidebar with collapsible menu items",
        "angular_path": "src/app/layout/navigation-sidebar/navigation-sidebar.component.ts",
        "vue_path": "src/components/layout/NavigationSidebar/NavigationSidebar.vue",
        "wave": "wave_2",
        "component_type": "layout",
        "status": "in_progress",
        "priority": 2,
        "dependencies": [component1_id],
        "notes": "Styling adjustments needed for mobile breakpoints",
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=1),
    }

    component4_id = str(uuid.uuid4())
    store[COMPONENTS][component4_id] = {
        "id": component4_id,
        "name": "FormValidator",
        "description": "Utility component for form validation logic",
        "angular_path": "src/app/utils/form-validator/form-validator.service.ts",
        "vue_path": "src/composables/useFormValidator.ts",
        "wave": "wave_2",
        "component_type": "utility",
        "status": "pending",
        "priority": 3,
        "dependencies": [],
        "notes": "Need to convert to Vue composition API",
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=15),
    }

    component5_id = str(uuid.uuid4())
    store[COMPONENTS][component5_id] = {
        "id": component5_id,
        "name": "ReportGenerator",
        "description": "Complex reporting component with charts and export functionality",
        "angular_path": "src/app/features/reports/report-generator/report-generator.component.ts",
        "vue_path": "src/views/Reports/ReportGenerator/ReportGenerator.vue",
        "wave": "wave_3",
        "component_type": "smart",
        "status": "blocked",
        "priority": 4,
        "dependencies": [component2_id, component4_id],
        "notes": "Blocked waiting for chart library Vue 3 compatibility",
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=3),
    }

    # Create sample test suites
    ts1_id = str(uuid.uuid4())
    store[TEST_SUITES][ts1_id] = {
        "id": ts1_id,
        "name": "UserDashboard Unit Tests",
        "component_id": component1_id,
        "component_name": "UserDashboard",
        "test_type": "unit",
        "test_count": 25,
        "passing_count": 25,
        "failing_count": 0,
        "coverage_percent": 92.5,
        "notes": "Full coverage achieved",
        "created_at": now - timedelta(days=28),
        "updated_at": now - timedelta(days=6),
    }

    ts2_id = str(uuid.uuid4())
    store[TEST_SUITES][ts2_id] = {
        "id": ts2_id,
        "name": "UserDashboard E2E Tests",
        "component_id": component1_id,
        "component_name": "UserDashboard",
        "test_type": "e2e",
        "test_count": 10,
        "passing_count": 10,
        "failing_count": 0,
        "coverage_percent": 85.0,
        "notes": "All critical user flows covered",
        "created_at": now - timedelta(days=27),
        "updated_at": now - timedelta(days=5),
    }

    ts3_id = str(uuid.uuid4())
    store[TEST_SUITES][ts3_id] = {
        "id": ts3_id,
        "name": "DataTable Unit Tests",
        "component_id": component2_id,
        "component_name": "DataTable",
        "test_type": "unit",
        "test_count": 30,
        "passing_count": 28,
        "failing_count": 2,
        "coverage_percent": 78.5,
        "notes": "Two edge cases failing in pagination",
        "created_at": now - timedelta(days=22),
        "updated_at": now - timedelta(days=2),
    }

    ts4_id = str(uuid.uuid4())
    store[TEST_SUITES][ts4_id] = {
        "id": ts4_id,
        "name": "NavigationSidebar Integration Tests",
        "component_id": component3_id,
        "component_name": "NavigationSidebar",
        "test_type": "integration",
        "test_count": 15,
        "passing_count": 12,
        "failing_count": 3,
        "coverage_percent": 65.0,
        "notes": "Mobile responsive tests pending",
        "created_at": now - timedelta(days=18),
        "updated_at": now - timedelta(days=1),
    }

    # Create sample deployments
    dep1_id = str(uuid.uuid4())
    store[DEPLOYMENTS][dep1_id] = {
        "id": dep1_id,
        "version": "v1.0.0",
        "environment": "production",
        "status": "completed",
        "rollout_percentage": 100,
        "component_ids": [component1_id],
        "release_notes": "Initial production release of UserDashboard Vue migration",
        "rollback_reason": None,
        "deployed_at": now - timedelta(days=5),
        "created_at": now - timedelta(days=6),
        "updated_at": now - timedelta(days=5),
    }

    dep2_id = str(uuid.uuid4())
    store[DEPLOYMENTS][dep2_id] = {
        "id": dep2_id,
        "version": "v1.1.0-beta",
        "environment": "staging",
        "status": "canary",
        "rollout_percentage": 25,
        "component_ids": [component1_id, component2_id],
        "release_notes": "DataTable component migration - canary testing phase",
        "rollback_reason": None,
        "deployed_at": now - timedelta(days=1),
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=1),
    }

    dep3_id = str(uuid.uuid4())
    store[DEPLOYMENTS][dep3_id] = {
        "id": dep3_id,
        "version": "v1.2.0-dev",
        "environment": "development",
        "status": "in_progress",
        "rollout_percentage": 100,
        "component_ids": [component1_id, component2_id, component3_id],
        "release_notes": "NavigationSidebar integration for development testing",
        "rollback_reason": None,
        "deployed_at": now,
        "created_at": now - timedelta(hours=6),
        "updated_at": now,
    }

    dep4_id = str(uuid.uuid4())
    store[DEPLOYMENTS][dep4_id] = {
        "id": dep4_id,
        "version": "v0.9.0-rc",
        "environment": "staging",
        "status": "rolled_back",
        "rollout_percentage": 0,
        "component_ids": [component1_id],
        "release_notes": "Release candidate for initial Vue migration",
        "rollback_reason": "Critical performance regression detected in staging",
        "deployed_at": now - timedelta(days=10),
        "created_at": now - timedelta(days=12),
        "updated_at": now - timedelta(days=9),
    }