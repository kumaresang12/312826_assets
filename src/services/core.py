import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Union

from src.schemas import (
    ComponentCreateRequest, ComponentUpdateRequest,
    WaveUpdateRequest,
    IssueCreateRequest, IssueUpdateRequest,
)
from src.database import get_store

_COMPONENTS = "components"
_WAVES = "waves"
_ISSUES = "issues"


# Component functions
def create_component(store: dict[str, Any], data: ComponentCreateRequest) -> Optional[dict]:
    # Check for unique name
    for comp in store[_COMPONENTS].values():
        if comp["name"].lower() == data.name.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "actual_hours": None,
        "migration_status": "pending",
        "test_coverage": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_COMPONENTS][record_id] = record
    return record


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    return store[_COMPONENTS].get(component_id)


def get_components(
    store: dict[str, Any],
    search: Optional[str] = None,
    migration_status: Optional[str] = None,
    wave: Optional[int] = None,
    component_type: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_COMPONENTS].values())

    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]

    # Filter by migration_status
    if migration_status:
        items = [i for i in items if i.get("migration_status") == migration_status]

    # Filter by wave
    if wave is not None:
        items = [i for i in items if i.get("wave") == wave]

    # Filter by component_type
    if component_type:
        items = [i for i in items if i.get("component_type") == component_type]

    # Sort
    reverse = order == "desc"
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else 0
        return val
    
    items.sort(key=sort_key, reverse=reverse)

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
    data: ComponentUpdateRequest
) -> Optional[Union[dict, str]]:
    record = store[_COMPONENTS].get(component_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for unique name if name is being updated
    if "name" in update_data and update_data["name"]:
        for comp_id, comp in store[_COMPONENTS].items():
            if comp_id != component_id and comp["name"].lower() == update_data["name"].lower():
                return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[_COMPONENTS]:
        return False
    
    # Set component_id to null for linked issues
    for issue in store[_ISSUES].values():
        if issue.get("component_id") == component_id:
            issue["component_id"] = None
            issue["updated_at"] = datetime.utcnow()
    
    del store[_COMPONENTS][component_id]
    return True


# Wave functions
def _get_wave_component_counts(store: dict[str, Any], wave_number: int) -> tuple[int, int]:
    components = list(store[_COMPONENTS].values())
    wave_components = [c for c in components if c.get("wave") == wave_number]
    total = len(wave_components)
    completed = len([c for c in wave_components if c.get("migration_status") in ("migrated", "tested", "deployed")])
    return total, completed


def get_waves(store: dict[str, Any]) -> dict:
    waves = list(store[_WAVES].values())
    waves.sort(key=lambda w: w.get("wave_number", 0))
    
    # Add computed fields
    for wave in waves:
        total, completed = _get_wave_component_counts(store, wave["wave_number"])
        wave["components_total"] = total
        wave["components_completed"] = completed
    
    return {
        "items": waves,
        "total": len(waves),
    }


def get_wave(store: dict[str, Any], wave_id: str) -> Optional[dict]:
    wave = store[_WAVES].get(wave_id)
    if not wave:
        return None
    
    total, completed = _get_wave_component_counts(store, wave["wave_number"])
    wave["components_total"] = total
    wave["components_completed"] = completed
    return wave


def update_wave(
    store: dict[str, Any],
    wave_id: str,
    data: WaveUpdateRequest
) -> Optional[dict]:
    record = store[_WAVES].get(wave_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Add computed fields
    total, completed = _get_wave_component_counts(store, record["wave_number"])
    record["components_total"] = total
    record["components_completed"] = completed
    
    return record


# Issue functions
def _next_issue_number(store: dict[str, Any]) -> str:
    count = len(store[_ISSUES])
    return f"ISS-{count + 1:03d}"


def _get_component_name(store: dict[str, Any], component_id: Optional[str]) -> Optional[str]:
    if not component_id:
        return None
    component = store[_COMPONENTS].get(component_id)
    return component.get("name") if component else None


def create_issue(store: dict[str, Any], data: IssueCreateRequest) -> Union[dict, str]:
    # Validate component_id if provided
    if data.component_id and data.component_id not in store[_COMPONENTS]:
        return "component_not_found"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "issue_number": _next_issue_number(store),
        **data.model_dump(),
        "status": "open",
        "resolution": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Add component_name
    record["component_name"] = _get_component_name(store, data.component_id)
    
    store[_ISSUES][record_id] = record
    return record


def get_issue(store: dict[str, Any], issue_id: str) -> Optional[dict]:
    issue = store[_ISSUES].get(issue_id)
    if not issue:
        return None
    
    # Update component_name in case component was updated
    issue["component_name"] = _get_component_name(store, issue.get("component_id"))
    return issue


def get_issues(
    store: dict[str, Any],
    search: Optional[str] = None,
    severity: Optional[str] = None,
    status: Optional[str] = None,
    component_id: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_ISSUES].values())

    # Update component_name for all items
    for item in items:
        item["component_name"] = _get_component_name(store, item.get("component_id"))

    # Search by title or description
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("title", "").lower()
            or search_lower in (i.get("description") or "").lower()
        ]

    # Filter by severity
    if severity:
        items = [i for i in items if i.get("severity") == severity]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by component_id
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]

    # Sort
    reverse = order == "desc"
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else 0
        return val
    
    items.sort(key=sort_key, reverse=reverse)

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


def update_issue(
    store: dict[str, Any],
    issue_id: str,
    data: IssueUpdateRequest
) -> Optional[Union[dict, str]]:
    record = store[_ISSUES].get(issue_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate component_id if provided
    if "component_id" in update_data and update_data["component_id"]:
        if update_data["component_id"] not in store[_COMPONENTS]:
            return "component_not_found"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Update component_name
    record["component_name"] = _get_component_name(store, record.get("component_id"))
    
    return record


def delete_issue(store: dict[str, Any], issue_id: str) -> bool:
    if issue_id not in store[_ISSUES]:
        return False
    del store[_ISSUES][issue_id]
    return True


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    components = list(store[_COMPONENTS].values())
    issues = list(store[_ISSUES].values())
    waves = list(store[_WAVES].values())
    
    total_components = len(components)
    
    # Count by migration status
    components_pending = len([c for c in components if c.get("migration_status") == "pending"])
    components_in_progress = len([c for c in components if c.get("migration_status") == "in_progress"])
    components_migrated = len([c for c in components if c.get("migration_status") in ("migrated", "tested", "deployed")])
    
    # Overall progress percent
    if total_components > 0:
        overall_progress_percent = round((components_migrated / total_components) * 100, 2)
    else:
        overall_progress_percent = 0.0
    
    # Average test coverage
    coverages = [c.get("test_coverage") for c in components if c.get("test_coverage") is not None]
    average_test_coverage = round(sum(coverages) / len(coverages), 2) if coverages else 0.0
    
    # Total hours
    total_estimated_hours = sum(c.get("estimated_hours") or 0 for c in components)
    total_actual_hours = sum(c.get("actual_hours") or 0 for c in components)
    
    # Issue counts
    open_issues_count = len([i for i in issues if i.get("status") in ("open", "in_progress")])
    p1_issues_count = len([i for i in issues if i.get("severity") == "p1" and i.get("status") in ("open", "in_progress")])
    
    # Current wave (wave with status='in_progress')
    current_wave = 1
    current_traffic_percentage = 0
    
    for wave in waves:
        if wave.get("status") == "in_progress":
            current_wave = wave.get("wave_number", 1)
            current_traffic_percentage = wave.get("traffic_percentage", 0)
            break
    
    return {
        "total_components": total_components,
        "components_migrated": components_migrated,
        "components_in_progress": components_in_progress,
        "components_pending": components_pending,
        "overall_progress_percent": overall_progress_percent,
        "average_test_coverage": average_test_coverage,
        "total_estimated_hours": total_estimated_hours,
        "total_actual_hours": total_actual_hours,
        "open_issues_count": open_issues_count,
        "p1_issues_count": p1_issues_count,
        "current_wave": current_wave,
        "current_traffic_percentage": current_traffic_percentage,
    }


# Seed data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed waves first (always 3 waves)
    if not store[_WAVES]:
        today = date.today()
        
        wave1_id = str(uuid.uuid4())
        wave2_id = str(uuid.uuid4())
        wave3_id = str(uuid.uuid4())
        now = datetime.utcnow()
        
        store[_WAVES][wave1_id] = {
            "id": wave1_id,
            "wave_number": 1,
            "name": "Wave 1 - Foundational Components",
            "description": "Primitive UI components and design system migration",
            "status": "in_progress",
            "planned_hours": 240,
            "actual_hours": 120,
            "start_date": today - timedelta(days=30),
            "target_end_date": today + timedelta(days=30),
            "actual_end_date": None,
            "traffic_percentage": 25,
            "created_at": now,
            "updated_at": now,
        }
        
        store[_WAVES][wave2_id] = {
            "id": wave2_id,
            "wave_number": 2,
            "name": "Wave 2 - Core Features",
            "description": "Compound components and main feature modules",
            "status": "not_started",
            "planned_hours": 480,
            "actual_hours": 0,
            "start_date": today + timedelta(days=31),
            "target_end_date": today + timedelta(days=120),
            "actual_end_date": None,
            "traffic_percentage": 0,
            "created_at": now,
            "updated_at": now,
        }
        
        store[_WAVES][wave3_id] = {
            "id": wave3_id,
            "wave_number": 3,
            "name": "Wave 3 - Full Migration",
            "description": "Page components and final migration completion",
            "status": "not_started",
            "planned_hours": 320,
            "actual_hours": 0,
            "start_date": today + timedelta(days=121),
            "target_end_date": today + timedelta(days=180),
            "actual_end_date": None,
            "traffic_percentage": 0,
            "created_at": now,
            "updated_at": now,
        }
    
    # Seed components
    if not store[_COMPONENTS]:
        now = datetime.utcnow()
        
        comp1_id = str(uuid.uuid4())
        store[_COMPONENTS][comp1_id] = {
            "id": comp1_id,
            "name": "Button",
            "description": "Primary button component with variants",
            "component_type": "primitive",
            "wave": 1,
            "angular_path": "src/app/shared/components/button/button.component.ts",
            "react_path": "src/components/ui/Button/Button.tsx",
            "priority": 1,
            "estimated_hours": 8.0,
            "actual_hours": 6.5,
            "migration_status": "deployed",
            "test_coverage": 95.0,
            "assignee": "Alice Chen",
            "created_at": now - timedelta(days=20),
            "updated_at": now - timedelta(days=5),
        }
        
        comp2_id = str(uuid.uuid4())
        store[_COMPONENTS][comp2_id] = {
            "id": comp2_id,
            "name": "Input",
            "description": "Text input field with validation support",
            "component_type": "primitive",
            "wave": 1,
            "angular_path": "src/app/shared/components/input/input.component.ts",
            "react_path": "src/components/ui/Input/Input.tsx",
            "priority": 1,
            "estimated_hours": 12.0,
            "actual_hours": 10.0,
            "migration_status": "tested",
            "test_coverage": 88.5,
            "assignee": "Bob Williams",
            "created_at": now - timedelta(days=18),
            "updated_at": now - timedelta(days=2),
        }
        
        comp3_id = str(uuid.uuid4())
        store[_COMPONENTS][comp3_id] = {
            "id": comp3_id,
            "name": "DataTable",
            "description": "Sortable data table with pagination",
            "component_type": "compound",
            "wave": 1,
            "angular_path": "src/app/shared/components/data-table/data-table.component.ts",
            "react_path": "src/components/DataTable/DataTable.tsx",
            "priority": 2,
            "estimated_hours": 24.0,
            "actual_hours": 18.0,
            "migration_status": "in_progress",
            "test_coverage": 45.0,
            "assignee": "Carol Davis",
            "created_at": now - timedelta(days=15),
            "updated_at": now - timedelta(days=1),
        }
        
        comp4_id = str(uuid.uuid4())
        store[_COMPONENTS][comp4_id] = {
            "id": comp4_id,
            "name": "UserProfileCard",
            "description": "User profile display with avatar and stats",
            "component_type": "compound",
            "wave": 2,
            "angular_path": "src/app/features/user/user-profile-card/user-profile-card.component.ts",
            "react_path": None,
            "priority": 3,
            "estimated_hours": 16.0,
            "actual_hours": None,
            "migration_status": "pending",
            "test_coverage": None,
            "assignee": None,
            "created_at": now - timedelta(days=10),
            "updated_at": now - timedelta(days=10),
        }
        
        comp5_id = str(uuid.uuid4())
        store[_COMPONENTS][comp5_id] = {
            "id": comp5_id,
            "name": "DashboardPage",
            "description": "Main dashboard page with analytics widgets",
            "component_type": "page",
            "wave": 3,
            "angular_path": "src/app/pages/dashboard/dashboard.page.ts",
            "react_path": None,
            "priority": 2,
            "estimated_hours": 40.0,
            "actual_hours": None,
            "migration_status": "pending",
            "test_coverage": None,
            "assignee": None,
            "created_at": now - timedelta(days=8),
            "updated_at": now - timedelta(days=8),
        }
        
        # Seed issues
        issue1_id = str(uuid.uuid4())
        store[_ISSUES][issue1_id] = {
            "id": issue1_id,
            "issue_number": "ISS-001",
            "title": "Button hover state differs from design spec",
            "description": "The hover state transition timing is 200ms in React but was 150ms in Angular. Need to align with design system.",
            "severity": "p3",
            "status": "resolved",
            "component_id": comp1_id,
            "component_name": "Button",
            "assignee": "Alice Chen",
            "steps_to_reproduce": "1. Hover over any primary button\n2. Observe transition timing\n3. Compare with Angular version",
            "resolution": "Updated transition timing to 150ms in Button.tsx",
            "created_at": now - timedelta(days=10),
            "updated_at": now - timedelta(days=3),
        }
        
        issue2_id = str(uuid.uuid4())
        store[_ISSUES][issue2_id] = {
            "id": issue2_id,
            "issue_number": "ISS-002",
            "title": "DataTable pagination breaks with large datasets",
            "description": "When dataset exceeds 10,000 rows, pagination becomes unresponsive. Virtual scrolling may be needed.",
            "severity": "p1",
            "status": "in_progress",
            "component_id": comp3_id,
            "component_name": "DataTable",
            "assignee": "Carol Davis",
            "steps_to_reproduce": "1. Load DataTable with 15,000 rows\n2. Try to navigate pages\n3. Observe slow response",
            "resolution": None,
            "created_at": now - timedelta(days=5),
            "updated_at": now - timedelta(days=1),
        }
        
        issue3_id = str(uuid.uuid4())
        store[_ISSUES][issue3_id] = {
            "id": issue3_id,
            "issue_number": "ISS-003",
            "title": "Input validation messages not accessible",
            "description": "Error messages are not announced by screen readers. Need to add aria-live regions.",
            "severity": "p2",
            "status": "open",
            "component_id": comp2_id,
            "component_name": "Input",
            "assignee": "Bob Williams",
            "steps_to_reproduce": "1. Use screen reader (NVDA/JAWS)\n2. Submit form with invalid input\n3. Notice error message not announced",
            "resolution": None,
            "created_at": now - timedelta(days=3),
            "updated_at": now - timedelta(days=3),
        }
        
        issue4_id = str(uuid.uuid4())
        store[_ISSUES][issue4_id] = {
            "id": issue4_id,
            "issue_number": "ISS-004",
            "title": "General: Migration documentation needs update",
            "description": "The migration guide has outdated information about state management patterns.",
            "severity": "p4",
            "status": "open",
            "component_id": None,
            "component_name": None,
            "assignee": None,
            "steps_to_reproduce": None,
            "resolution": None,
            "created_at": now - timedelta(days=2),
            "updated_at": now - timedelta(days=2),
        }