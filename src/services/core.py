import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Union

from src.schemas import (
    ApplicationCreate, ApplicationUpdate,
    ComponentCreate, ComponentUpdate,
    DefectCreate, DefectUpdate
)
from src.database import get_store

APPLICATIONS = "applications"
COMPONENTS = "components"
DEFECTS = "defects"


def _now() -> datetime:
    return datetime.utcnow()


# ==================== APPLICATION FUNCTIONS ====================

def create_application(store: dict[str, Any], data: ApplicationCreate) -> Optional[dict]:
    # Check for duplicate name (case-insensitive)
    name_lower = data.name.lower()
    for app in store[APPLICATIONS].values():
        if app["name"].lower() == name_lower:
            return None

    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "app_type": data.app_type,
        "status": "not_started",
        "angular_version": data.angular_version,
        "total_components": data.total_components,
        "migrated_components": 0,
        "progress_percentage": 0,
        "target_completion_date": data.target_completion_date,
        "tech_lead": data.tech_lead,
        "created_at": now,
        "updated_at": now,
    }
    store[APPLICATIONS][record_id] = record
    return record


def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    return store[APPLICATIONS].get(application_id)


def get_applications(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    app_type: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[APPLICATIONS].values())

    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]

    # App type filter
    if app_type:
        items = [i for i in items if i.get("app_type") == app_type]

    # Sorting
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else 0
        return val
    
    items.sort(key=sort_key, reverse=reverse)

    # Pagination
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


def update_application(
    store: dict[str, Any],
    application_id: str,
    data: ApplicationUpdate
) -> Optional[Union[dict, str]]:
    record = store[APPLICATIONS].get(application_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    
    # Check for duplicate name (case-insensitive)
    if "name" in update_data:
        name_lower = update_data["name"].lower()
        for app_id, app in store[APPLICATIONS].items():
            if app_id != application_id and app["name"].lower() == name_lower:
                return "duplicate"

    for field, value in update_data.items():
        record[field] = value

    # Recalculate progress if migrated_components changed
    if record["total_components"] > 0:
        record["progress_percentage"] = int(
            (record["migrated_components"] / record["total_components"]) * 100
        )
    else:
        record["progress_percentage"] = 0

    record["updated_at"] = _now()
    return record


def delete_application(store: dict[str, Any], application_id: str) -> bool:
    if application_id not in store[APPLICATIONS]:
        return False

    # Cascade delete components
    component_ids_to_delete = [
        cid for cid, comp in store[COMPONENTS].items()
        if comp.get("application_id") == application_id
    ]
    for cid in component_ids_to_delete:
        del store[COMPONENTS][cid]

    # Cascade delete defects
    defect_ids_to_delete = [
        did for did, defect in store[DEFECTS].items()
        if defect.get("application_id") == application_id
    ]
    for did in defect_ids_to_delete:
        del store[DEFECTS][did]

    del store[APPLICATIONS][application_id]
    return True


def _recalculate_application_progress(store: dict[str, Any], application_id: str) -> None:
    """Recalculate application progress based on components."""
    app = store[APPLICATIONS].get(application_id)
    if not app:
        return

    components = [c for c in store[COMPONENTS].values() if c.get("application_id") == application_id]
    total = len(components)
    migrated = sum(1 for c in components if c.get("status") == "completed")

    app["total_components"] = total
    app["migrated_components"] = migrated
    app["progress_percentage"] = int((migrated / total) * 100) if total > 0 else 0
    app["updated_at"] = _now()


# ==================== COMPONENT FUNCTIONS ====================

def create_component(store: dict[str, Any], data: ComponentCreate) -> Optional[dict]:
    # Verify application exists
    if data.application_id not in store[APPLICATIONS]:
        return None

    record_id = str(uuid.uuid4())
    now = _now()
    
    app = store[APPLICATIONS][data.application_id]
    
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "application_id": data.application_id,
        "application_name": app["name"],
        "angular_path": data.angular_path,
        "react_path": data.react_path,
        "complexity": data.complexity,
        "status": "pending",
        "phase": data.phase,
        "estimated_hours": data.estimated_hours,
        "actual_hours": None,
        "test_coverage": None,
        "assigned_to": data.assigned_to,
        "created_at": now,
        "updated_at": now,
    }
    store[COMPONENTS][record_id] = record

    # Update application's total_components
    _recalculate_application_progress(store, data.application_id)

    return record


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    component = store[COMPONENTS].get(component_id)
    if component:
        # Update application_name in case it changed
        app = store[APPLICATIONS].get(component.get("application_id"))
        if app:
            component["application_name"] = app["name"]
    return component


def get_components(
    store: dict[str, Any],
    search: str = None,
    application_id: str = None,
    status: str = None,
    complexity: str = None,
    phase: int = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[COMPONENTS].values())

    # Update application_name for each component
    for item in items:
        app = store[APPLICATIONS].get(item.get("application_id"))
        if app:
            item["application_name"] = app["name"]

    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    # Application ID filter
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]

    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]

    # Complexity filter
    if complexity:
        items = [i for i in items if i.get("complexity") == complexity]

    # Phase filter
    if phase is not None:
        items = [i for i in items if i.get("phase") == phase]

    # Sorting
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else 0
        return val
    
    items.sort(key=sort_key, reverse=reverse)

    # Pagination
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


def update_component(
    store: dict[str, Any],
    component_id: str,
    data: ComponentUpdate
) -> Optional[dict]:
    record = store[COMPONENTS].get(component_id)
    if not record:
        return None

    old_status = record.get("status")
    update_data = data.model_dump(exclude_unset=True)

    for field, value in update_data.items():
        record[field] = value

    record["updated_at"] = _now()

    # Check if status changed to/from completed
    new_status = record.get("status")
    if old_status != new_status:
        _recalculate_application_progress(store, record["application_id"])

    # Update application_name
    app = store[APPLICATIONS].get(record.get("application_id"))
    if app:
        record["application_name"] = app["name"]

    return record


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    component = store[COMPONENTS].get(component_id)
    if not component:
        return False

    application_id = component.get("application_id")

    # Set component_id to None for related defects
    for defect in store[DEFECTS].values():
        if defect.get("component_id") == component_id:
            defect["component_id"] = None
            defect["component_name"] = None
            defect["updated_at"] = _now()

    del store[COMPONENTS][component_id]

    # Update application's component counts
    _recalculate_application_progress(store, application_id)

    return True


# ==================== DEFECT FUNCTIONS ====================

def _next_defect_number(store: dict[str, Any]) -> str:
    count = len(store[DEFECTS])
    return f"DEF-{count + 1:03d}"


def create_defect(store: dict[str, Any], data: DefectCreate) -> Union[dict, str]:
    # Verify application exists
    if data.application_id not in store[APPLICATIONS]:
        return "app_not_found"

    # Verify component if provided
    if data.component_id:
        component = store[COMPONENTS].get(data.component_id)
        if not component:
            return "component_not_found"
        if component.get("application_id") != data.application_id:
            return "component_app_mismatch"

    app = store[APPLICATIONS][data.application_id]
    component_name = None
    if data.component_id:
        component = store[COMPONENTS].get(data.component_id)
        if component:
            component_name = component.get("name")

    record_id = str(uuid.uuid4())
    now = _now()
    
    record = {
        "id": record_id,
        "defect_number": _next_defect_number(store),
        "title": data.title,
        "description": data.description,
        "application_id": data.application_id,
        "application_name": app["name"],
        "component_id": data.component_id,
        "component_name": component_name,
        "severity": data.severity,
        "status": "open",
        "reported_by": data.reported_by,
        "assigned_to": data.assigned_to,
        "resolution_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[DEFECTS][record_id] = record
    return record


def get_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    defect = store[DEFECTS].get(defect_id)
    if defect:
        # Update names in case they changed
        app = store[APPLICATIONS].get(defect.get("application_id"))
        if app:
            defect["application_name"] = app["name"]
        if defect.get("component_id"):
            component = store[COMPONENTS].get(defect["component_id"])
            if component:
                defect["component_name"] = component["name"]
    return defect


def get_defects(
    store: dict[str, Any],
    search: str = None,
    application_id: str = None,
    component_id: str = None,
    severity: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[DEFECTS].values())

    # Update names for each defect
    for item in items:
        app = store[APPLICATIONS].get(item.get("application_id"))
        if app:
            item["application_name"] = app["name"]
        if item.get("component_id"):
            component = store[COMPONENTS].get(item["component_id"])
            if component:
                item["component_name"] = component["name"]

    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]

    # Application ID filter
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]

    # Component ID filter
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]

    # Severity filter
    if severity:
        items = [i for i in items if i.get("severity") == severity]

    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sorting
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else 0
        return val
    
    items.sort(key=sort_key, reverse=reverse)

    # Pagination
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


def update_defect(
    store: dict[str, Any],
    defect_id: str,
    data: DefectUpdate
) -> Optional[Union[dict, str]]:
    record = store[DEFECTS].get(defect_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # Verify component if being changed
    if "component_id" in update_data and update_data["component_id"]:
        component = store[COMPONENTS].get(update_data["component_id"])
        if not component:
            return "component_not_found"
        if component.get("application_id") != record["application_id"]:
            return "component_app_mismatch"
        record["component_name"] = component["name"]
    elif "component_id" in update_data and update_data["component_id"] is None:
        record["component_name"] = None

    for field, value in update_data.items():
        record[field] = value

    record["updated_at"] = _now()

    # Update application_name
    app = store[APPLICATIONS].get(record.get("application_id"))
    if app:
        record["application_name"] = app["name"]

    return record


def delete_defect(store: dict[str, Any], defect_id: str) -> bool:
    if defect_id not in store[DEFECTS]:
        return False
    del store[DEFECTS][defect_id]
    return True


# ==================== DASHBOARD FUNCTIONS ====================

def get_dashboard_stats(store: dict[str, Any]) -> dict:
    applications = list(store[APPLICATIONS].values())
    components = list(store[COMPONENTS].values())
    defects = list(store[DEFECTS].values())

    total_applications = len(applications)
    completed_applications = sum(1 for a in applications if a.get("status") == "completed")

    total_components = len(components)
    migrated_components = sum(1 for c in components if c.get("status") == "completed")

    # Overall progress (average of all application progress_percentages)
    if total_applications > 0:
        overall_progress_percentage = int(
            sum(a.get("progress_percentage", 0) for a in applications) / total_applications
        )
    else:
        overall_progress_percentage = 0

    # Open defects
    open_defects = sum(1 for d in defects if d.get("status") in ["open", "in_progress"])
    p0_defects = sum(1 for d in defects if d.get("severity") == "P0" and d.get("status") in ["open", "in_progress"])
    p1_defects = sum(1 for d in defects if d.get("severity") == "P1" and d.get("status") in ["open", "in_progress"])

    # Average test coverage
    coverage_values = [c.get("test_coverage") for c in components if c.get("test_coverage") is not None]
    avg_test_coverage = int(sum(coverage_values) / len(coverage_values)) if coverage_values else 0

    # Applications by status
    status_counts = {}
    for app in applications:
        status = app.get("status", "not_started")
        status_counts[status] = status_counts.get(status, 0) + 1
    applications_by_status = [{"status": s, "count": c} for s, c in status_counts.items()]

    # Defects by severity
    severity_counts = {}
    for defect in defects:
        severity = defect.get("severity", "P3")
        severity_counts[severity] = severity_counts.get(severity, 0) + 1
    defects_by_severity = [{"severity": s, "count": c} for s, c in severity_counts.items()]

    return {
        "total_applications": total_applications,
        "completed_applications": completed_applications,
        "total_components": total_components,
        "migrated_components": migrated_components,
        "overall_progress_percentage": overall_progress_percentage,
        "open_defects": open_defects,
        "p0_defects": p0_defects,
        "p1_defects": p1_defects,
        "avg_test_coverage": avg_test_coverage,
        "applications_by_status": applications_by_status,
        "defects_by_severity": defects_by_severity
    }


# ==================== SEED DATA ====================

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[APPLICATIONS]:
        return  # Already seeded

    from src.schemas import ApplicationCreate, ComponentCreate, DefectCreate

    # Create applications
    app1_data = ApplicationCreate(
        name="Customer Portal",
        description="Main customer-facing web application",
        app_type="customer_portal",
        angular_version="14.2.0",
        total_components=25,
        target_completion_date=date.today() + timedelta(days=90),
        tech_lead="John Smith"
    )
    app1 = create_application(store, app1_data)

    app2_data = ApplicationCreate(
        name="Admin Dashboard",
        description="Internal administration panel",
        app_type="admin_dashboard",
        angular_version="12.0.0",
        total_components=15,
        target_completion_date=date.today() + timedelta(days=60),
        tech_lead="Jane Doe"
    )
    app2 = create_application(store, app2_data)

    app3_data = ApplicationCreate(
        name="Reporting Tool",
        description="Analytics and reporting internal tool",
        app_type="internal_tool",
        angular_version="13.1.0",
        total_components=10,
        target_completion_date=date.today() + timedelta(days=120),
        tech_lead="Mike Johnson"
    )
    app3 = create_application(store, app3_data)

    # Update app statuses
    store[APPLICATIONS][app1["id"]]["status"] = "in_progress"
    store[APPLICATIONS][app2["id"]]["status"] = "testing"
    store[APPLICATIONS][app3["id"]]["status"] = "not_started"

    # Create components for app1
    comp1_data = ComponentCreate(
        name="LoginForm",
        description="User authentication form component",
        application_id=app1["id"],
        angular_path="src/app/auth/login-form",
        react_path="src/components/auth/LoginForm",
        complexity="medium",
        phase=2,
        estimated_hours=16,
        assigned_to="Alice Brown"
    )
    comp1 = create_component(store, comp1_data)
    store[COMPONENTS][comp1["id"]]["status"] = "completed"
    store[COMPONENTS][comp1["id"]]["actual_hours"] = 18
    store[COMPONENTS][comp1["id"]]["test_coverage"] = 85

    comp2_data = ComponentCreate(
        name="Dashboard",
        description="Main dashboard view component",
        application_id=app1["id"],
        angular_path="src/app/dashboard",
        react_path="src/components/Dashboard",
        complexity="high",
        phase=3,
        estimated_hours=40,
        assigned_to="Bob Wilson"
    )
    comp2 = create_component(store, comp2_data)
    store[COMPONENTS][comp2["id"]]["status"] = "in_progress"
    store[COMPONENTS][comp2["id"]]["test_coverage"] = 45

    comp3_data = ComponentCreate(
        name="UserProfile",
        description="User profile management component",
        application_id=app1["id"],
        angular_path="src/app/user/profile",
        react_path="src/components/user/Profile",
        complexity="low",
        phase=1,
        estimated_hours=8,
        assigned_to="Charlie Davis"
    )
    comp3 = create_component(store, comp3_data)
    store[COMPONENTS][comp3["id"]]["status"] = "pending"

    # Create components for app2
    comp4_data = ComponentCreate(
        name="UserManagement",
        description="Admin user management panel",
        application_id=app2["id"],
        angular_path="src/app/admin/users",
        react_path="src/components/admin/UserManagement",
        complexity="high",
        phase=4,
        estimated_hours=32,
        assigned_to="Diana Evans"
    )
    comp4 = create_component(store, comp4_data)
    store[COMPONENTS][comp4["id"]]["status"] = "testing"
    store[COMPONENTS][comp4["id"]]["actual_hours"] = 35
    store[COMPONENTS][comp4["id"]]["test_coverage"] = 92

    comp5_data = ComponentCreate(
        name="SettingsPanel",
        description="System settings configuration panel",
        application_id=app2["id"],
        angular_path="src/app/admin/settings",
        react_path="src/components/admin/Settings",
        complexity="medium",
        phase=3,
        estimated_hours=24,
        assigned_to="Eve Foster"
    )
    comp5 = create_component(store, comp5_data)
    store[COMPONENTS][comp5["id"]]["status"] = "code_review"
    store[COMPONENTS][comp5["id"]]["actual_hours"] = 22
    store[COMPONENTS][comp5["id"]]["test_coverage"] = 78

    # Recalculate progress for all apps
    _recalculate_application_progress(store, app1["id"])
    _recalculate_application_progress(store, app2["id"])
    _recalculate_application_progress(store, app3["id"])

    # Create defects
    defect1_data = DefectCreate(
        title="Login form validation not working",
        description="Email validation allows invalid formats",
        application_id=app1["id"],
        component_id=comp1["id"],
        severity="P1",
        reported_by="QA Team",
        assigned_to="Alice Brown"
    )
    defect1 = create_defect(store, defect1_data)
    store[DEFECTS][defect1["id"]]["status"] = "in_progress"

    defect2_data = DefectCreate(
        title="Dashboard performance issue",
        description="Dashboard takes too long to load with large datasets",
        application_id=app1["id"],
        component_id=comp2["id"],
        severity="P2",
        reported_by="Support Team",
        assigned_to="Bob Wilson"
    )
    create_defect(store, defect2_data)

    defect3_data = DefectCreate(
        title="Critical security vulnerability in user management",
        description="XSS vulnerability found in user name field",
        application_id=app2["id"],
        component_id=comp4["id"],
        severity="P0",
        reported_by="Security Team",
        assigned_to="Diana Evans"
    )
    create_defect(store, defect3_data)

    defect4_data = DefectCreate(
        title="Settings not persisting",
        description="User settings reset after browser refresh",
        application_id=app2["id"],
        component_id=comp5["id"],
        severity="P2",
        reported_by="QA Team",
        assigned_to="Eve Foster"
    )
    defect4 = create_defect(store, defect4_data)
    store[DEFECTS][defect4["id"]]["status"] = "resolved"
    store[DEFECTS][defect4["id"]]["resolution_notes"] = "Fixed localStorage implementation"

    defect5_data = DefectCreate(
        title="Migration documentation incomplete",
        description="Component migration guide missing error handling section",
        application_id=app1["id"],
        severity="P3",
        reported_by="Dev Team"
    )
    defect5 = create_defect(store, defect5_data)
    store[DEFECTS][defect5["id"]]["status"] = "closed"