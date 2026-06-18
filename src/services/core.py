"""Core business logic for the Migration Tracker API."""
import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ApplicationCreate, ApplicationUpdate,
    WaveCreate, WaveUpdate,
    IssueCreate, IssueUpdate,
)

APPLICATIONS_COLLECTION = "applications"
WAVES_COLLECTION = "waves"
ISSUES_COLLECTION = "issues"


# Helper functions
def _get_wave_name(store: dict[str, Any], wave_id: Optional[str]) -> Optional[str]:
    """Get wave name by ID."""
    if not wave_id:
        return None
    wave = store[WAVES_COLLECTION].get(wave_id)
    return wave["name"] if wave else None


def _get_application_name(store: dict[str, Any], application_id: str) -> str:
    """Get application name by ID."""
    app = store[APPLICATIONS_COLLECTION].get(application_id)
    return app["name"] if app else "Unknown"


def _get_open_issues_count(store: dict[str, Any], application_id: str) -> int:
    """Count open issues for an application."""
    count = 0
    for issue in store[ISSUES_COLLECTION].values():
        if issue["application_id"] == application_id and issue["status"] in ["open", "in_progress"]:
            count += 1
    return count


def _get_application_count(store: dict[str, Any], wave_id: str) -> int:
    """Count applications assigned to a wave."""
    count = 0
    for app in store[APPLICATIONS_COLLECTION].values():
        if app.get("wave_id") == wave_id:
            count += 1
    return count


def _get_completed_count(store: dict[str, Any], wave_id: str) -> int:
    """Count completed applications in a wave."""
    count = 0
    for app in store[APPLICATIONS_COLLECTION].values():
        if app.get("wave_id") == wave_id and app["status"] == "completed":
            count += 1
    return count


def _check_duplicate_application_name(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    """Check if application name already exists (case-insensitive)."""
    name_lower = name.lower()
    for app_id, app in store[APPLICATIONS_COLLECTION].items():
        if app["name"].lower() == name_lower and app_id != exclude_id:
            return True
    return False


def _check_duplicate_wave_name(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    """Check if wave name already exists (case-insensitive)."""
    name_lower = name.lower()
    for wave_id, wave in store[WAVES_COLLECTION].items():
        if wave["name"].lower() == name_lower and wave_id != exclude_id:
            return True
    return False


def _next_issue_number(store: dict[str, Any]) -> str:
    """Generate the next issue number."""
    count = len(store[ISSUES_COLLECTION])
    return f"ISS-{count + 1:03d}"


def _enrich_application(store: dict[str, Any], app: dict) -> dict:
    """Add computed fields to an application record."""
    return {
        **app,
        "wave_name": _get_wave_name(store, app.get("wave_id")),
        "open_issues_count": _get_open_issues_count(store, app["id"]),
    }


def _enrich_wave(store: dict[str, Any], wave: dict) -> dict:
    """Add computed fields to a wave record."""
    return {
        **wave,
        "application_count": _get_application_count(store, wave["id"]),
        "completed_count": _get_completed_count(store, wave["id"]),
    }


def _enrich_issue(store: dict[str, Any], issue: dict) -> dict:
    """Add computed fields to an issue record."""
    return {
        **issue,
        "application_name": _get_application_name(store, issue["application_id"]),
    }


# Application functions
def create_application(store: dict[str, Any], data: ApplicationCreate) -> dict:
    """Create a new application."""
    # Check for duplicate name
    if _check_duplicate_application_name(store, data.name):
        return {"error": "duplicate_name"}
    
    # Verify wave exists if provided
    if data.wave_id and data.wave_id not in store[WAVES_COLLECTION]:
        return {"error": "wave_not_found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "repository_url": data.repository_url,
        "priority": data.priority,
        "status": "pending",
        "wave_id": data.wave_id,
        "target_date": data.target_date,
        "owner_name": data.owner_name,
        "notes": data.notes,
        "completion_percentage": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[APPLICATIONS_COLLECTION][record_id] = record
    return _enrich_application(store, record)


def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    """Get an application by ID."""
    record = store[APPLICATIONS_COLLECTION].get(application_id)
    if record is None:
        return None
    return _enrich_application(store, record)


def get_applications(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    wave_id: Optional[str] = None,
    priority: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List applications with filtering, sorting, and pagination."""
    items = list(store[APPLICATIONS_COLLECTION].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i["name"].lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i["status"] == status]
    
    # Filter by wave_id
    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]
    
    # Filter by priority
    if priority:
        items = [i for i in items if i["priority"] == priority]
    
    # Sort
    reverse = order == "desc"
    
    def get_sort_key(item):
        value = item.get(sort_by)
        if value is None:
            return "" if isinstance(item.get("name"), str) else datetime.min
        return value
    
    items.sort(key=get_sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with computed fields
    enriched = [_enrich_application(store, item) for item in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_application(store: dict[str, Any], application_id: str, data: ApplicationUpdate) -> Optional[dict]:
    """Update an application."""
    record = store[APPLICATIONS_COLLECTION].get(application_id)
    if record is None:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for duplicate name if being updated
    if "name" in update_data:
        if _check_duplicate_application_name(store, update_data["name"], exclude_id=application_id):
            return {"error": "duplicate_name"}
    
    # Verify wave exists if provided
    if "wave_id" in update_data and update_data["wave_id"] is not None:
        if update_data["wave_id"] not in store[WAVES_COLLECTION]:
            return {"error": "wave_not_found"}
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_application(store, record)


def delete_application(store: dict[str, Any], application_id: str) -> bool:
    """Delete an application and its related issues."""
    if application_id not in store[APPLICATIONS_COLLECTION]:
        return False
    
    # Delete related issues (cascade)
    issue_ids_to_delete = [
        issue_id for issue_id, issue in store[ISSUES_COLLECTION].items()
        if issue["application_id"] == application_id
    ]
    for issue_id in issue_ids_to_delete:
        del store[ISSUES_COLLECTION][issue_id]
    
    del store[APPLICATIONS_COLLECTION][application_id]
    return True


# Wave functions
def create_wave(store: dict[str, Any], data: WaveCreate) -> dict:
    """Create a new wave."""
    # Validate dates
    if data.end_date < data.start_date:
        return {"error": "invalid_dates"}
    
    # Check for duplicate name
    if _check_duplicate_wave_name(store, data.name):
        return {"error": "duplicate_name"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "start_date": data.start_date,
        "end_date": data.end_date,
        "status": "planned",
        "created_at": now,
        "updated_at": now,
    }
    store[WAVES_COLLECTION][record_id] = record
    return _enrich_wave(store, record)


def get_wave(store: dict[str, Any], wave_id: str) -> Optional[dict]:
    """Get a wave by ID."""
    record = store[WAVES_COLLECTION].get(wave_id)
    if record is None:
        return None
    return _enrich_wave(store, record)


def get_waves(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "start_date",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List waves with filtering, sorting, and pagination."""
    items = list(store[WAVES_COLLECTION].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i["name"].lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i["status"] == status]
    
    # Sort
    reverse = order == "desc"
    
    def get_sort_key(item):
        value = item.get(sort_by)
        if value is None:
            return "" if isinstance(item.get("name"), str) else datetime.min
        return value
    
    items.sort(key=get_sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with computed fields
    enriched = [_enrich_wave(store, item) for item in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_wave(store: dict[str, Any], wave_id: str, data: WaveUpdate) -> Optional[dict]:
    """Update a wave."""
    record = store[WAVES_COLLECTION].get(wave_id)
    if record is None:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for duplicate name if being updated
    if "name" in update_data:
        if _check_duplicate_wave_name(store, update_data["name"], exclude_id=wave_id):
            return {"error": "duplicate_name"}
    
    # Validate dates
    start_date = update_data.get("start_date", record["start_date"])
    end_date = update_data.get("end_date", record["end_date"])
    if end_date < start_date:
        return {"error": "invalid_dates"}
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_wave(store, record)


def delete_wave(store: dict[str, Any], wave_id: str) -> Optional[Any]:
    """Delete a wave (only if no applications assigned)."""
    if wave_id not in store[WAVES_COLLECTION]:
        return None
    
    # Check if any applications are assigned
    if _get_application_count(store, wave_id) > 0:
        return {"error": "has_applications"}
    
    del store[WAVES_COLLECTION][wave_id]
    return True


# Issue functions
def create_issue(store: dict[str, Any], data: IssueCreate) -> dict:
    """Create a new issue."""
    # Verify application exists
    if data.application_id not in store[APPLICATIONS_COLLECTION]:
        return {"error": "application_not_found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "issue_number": _next_issue_number(store),
        "title": data.title,
        "description": data.description,
        "application_id": data.application_id,
        "severity": data.severity,
        "status": "open",
        "reported_by": data.reported_by,
        "assigned_to": data.assigned_to,
        "resolution_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[ISSUES_COLLECTION][record_id] = record
    return _enrich_issue(store, record)


def get_issue(store: dict[str, Any], issue_id: str) -> Optional[dict]:
    """Get an issue by ID."""
    record = store[ISSUES_COLLECTION].get(issue_id)
    if record is None:
        return None
    return _enrich_issue(store, record)


def get_issues(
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
    """List issues with filtering, sorting, and pagination."""
    items = list(store[ISSUES_COLLECTION].values())
    
    # Search by title or description
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i["title"].lower() or search_lower in i["description"].lower()
        ]
    
    # Filter by application_id
    if application_id:
        items = [i for i in items if i["application_id"] == application_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i["status"] == status]
    
    # Filter by severity
    if severity:
        items = [i for i in items if i["severity"] == severity]
    
    # Sort
    reverse = order == "desc"
    
    def get_sort_key(item):
        value = item.get(sort_by)
        if value is None:
            return "" if isinstance(item.get("title"), str) else datetime.min
        return value
    
    items.sort(key=get_sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with computed fields
    enriched = [_enrich_issue(store, item) for item in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_issue(store: dict[str, Any], issue_id: str, data: IssueUpdate) -> Optional[dict]:
    """Update an issue."""
    record = store[ISSUES_COLLECTION].get(issue_id)
    if record is None:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # application_id is immutable - remove if present
    update_data.pop("application_id", None)
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_issue(store, record)


def delete_issue(store: dict[str, Any], issue_id: str) -> bool:
    """Delete an issue."""
    if issue_id not in store[ISSUES_COLLECTION]:
        return False
    del store[ISSUES_COLLECTION][issue_id]
    return True


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get dashboard statistics."""
    applications = list(store[APPLICATIONS_COLLECTION].values())
    waves = list(store[WAVES_COLLECTION].values())
    issues = list(store[ISSUES_COLLECTION].values())
    
    # Application counts by status
    status_counts = {
        "pending": 0,
        "in_progress": 0,
        "testing": 0,
        "completed": 0,
        "rollback": 0,
    }
    for app in applications:
        status = app["status"]
        if status in status_counts:
            status_counts[status] += 1
    
    # Wave counts
    active_waves = sum(1 for wave in waves if wave["status"] == "active")
    
    # Issue counts
    open_issues = sum(1 for issue in issues if issue["status"] == "open")
    critical_issues = sum(
        1 for issue in issues
        if issue["severity"] == "critical" and issue["status"] in ["open", "in_progress"]
    )
    
    return {
        "total_applications": len(applications),
        "applications_pending": status_counts["pending"],
        "applications_in_progress": status_counts["in_progress"],
        "applications_testing": status_counts["testing"],
        "applications_completed": status_counts["completed"],
        "applications_rollback": status_counts["rollback"],
        "total_waves": len(waves),
        "active_waves": active_waves,
        "total_issues": len(issues),
        "open_issues": open_issues,
        "critical_issues": critical_issues,
    }


# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    # Check if already seeded
    if store[APPLICATIONS_COLLECTION]:
        return
    
    today = date.today()
    
    # Create waves
    wave1_id = str(uuid.uuid4())
    wave2_id = str(uuid.uuid4())
    wave3_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    store[WAVES_COLLECTION][wave1_id] = {
        "id": wave1_id,
        "name": "Wave 1 - Core Applications",
        "description": "Migration of core business applications with high user impact",
        "start_date": today + timedelta(days=-30),
        "end_date": today + timedelta(days=30),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    
    store[WAVES_COLLECTION][wave2_id] = {
        "id": wave2_id,
        "name": "Wave 2 - Support Applications",
        "description": "Migration of internal support and administrative applications",
        "start_date": today + timedelta(days=30),
        "end_date": today + timedelta(days=90),
        "status": "planned",
        "created_at": now,
        "updated_at": now,
    }
    
    store[WAVES_COLLECTION][wave3_id] = {
        "id": wave3_id,
        "name": "Wave 3 - Legacy Systems",
        "description": "Migration of legacy systems with complex dependencies",
        "start_date": today + timedelta(days=90),
        "end_date": today + timedelta(days=180),
        "status": "planned",
        "created_at": now,
        "updated_at": now,
    }
    
    # Create applications
    app1_id = str(uuid.uuid4())
    app2_id = str(uuid.uuid4())
    app3_id = str(uuid.uuid4())
    app4_id = str(uuid.uuid4())
    app5_id = str(uuid.uuid4())
    
    store[APPLICATIONS_COLLECTION][app1_id] = {
        "id": app1_id,
        "name": "Customer Portal",
        "description": "Main customer-facing web application for account management and transactions",
        "repository_url": "https://github.com/company/customer-portal",
        "priority": "critical",
        "status": "in_progress",
        "wave_id": wave1_id,
        "target_date": today + timedelta(days=15),
        "owner_name": "Sarah Johnson",
        "notes": "High traffic application, needs careful rollout strategy",
        "completion_percentage": 45,
        "created_at": now,
        "updated_at": now,
    }
    
    store[APPLICATIONS_COLLECTION][app2_id] = {
        "id": app2_id,
        "name": "Employee Dashboard",
        "description": "Internal dashboard for employee productivity and HR functions",
        "repository_url": "https://github.com/company/employee-dashboard",
        "priority": "high",
        "status": "testing",
        "wave_id": wave1_id,
        "target_date": today + timedelta(days=7),
        "owner_name": "Michael Chen",
        "notes": "Integration with HR systems complete",
        "completion_percentage": 80,
        "created_at": now,
        "updated_at": now,
    }
    
    store[APPLICATIONS_COLLECTION][app3_id] = {
        "id": app3_id,
        "name": "Analytics Platform",
        "description": "Business intelligence and reporting application",
        "repository_url": "https://github.com/company/analytics-platform",
        "priority": "medium",
        "status": "pending",
        "wave_id": wave2_id,
        "target_date": today + timedelta(days=60),
        "owner_name": "Emily Rodriguez",
        "notes": "Complex charting library migration required",
        "completion_percentage": 0,
        "created_at": now,
        "updated_at": now,
    }
    
    store[APPLICATIONS_COLLECTION][app4_id] = {
        "id": app4_id,
        "name": "Inventory Management",
        "description": "Warehouse and inventory tracking system",
        "repository_url": "https://github.com/company/inventory-mgmt",
        "priority": "high",
        "status": "in_progress",
        "wave_id": wave1_id,
        "target_date": today + timedelta(days=20),
        "owner_name": "David Kim",
        "notes": "Barcode scanner integration needs testing",
        "completion_percentage": 30,
        "created_at": now,
        "updated_at": now,
    }
    
    store[APPLICATIONS_COLLECTION][app5_id] = {
        "id": app5_id,
        "name": "Legacy CRM",
        "description": "Customer relationship management system from 2015",
        "repository_url": "https://github.com/company/legacy-crm",
        "priority": "low",
        "status": "pending",
        "wave_id": wave3_id,
        "target_date": today + timedelta(days=150),
        "owner_name": "Lisa Wang",
        "notes": "Extensive technical debt, consider partial rewrite",
        "completion_percentage": 0,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create issues
    issue1_id = str(uuid.uuid4())
    issue2_id = str(uuid.uuid4())
    issue3_id = str(uuid.uuid4())
    issue4_id = str(uuid.uuid4())
    
    store[ISSUES_COLLECTION][issue1_id] = {
        "id": issue1_id,
        "issue_number": "ISS-001",
        "title": "State management migration causing performance issues",
        "description": "After migrating from NgRx to Redux, certain list views are experiencing slow rendering times of 3+ seconds on initial load.",
        "application_id": app1_id,
        "severity": "high",
        "status": "in_progress",
        "reported_by": "QA Team",
        "assigned_to": "John Developer",
        "resolution_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[ISSUES_COLLECTION][issue2_id] = {
        "id": issue2_id,
        "issue_number": "ISS-002",
        "title": "Form validation messages not displaying correctly",
        "description": "React Hook Form validation errors are appearing in wrong positions compared to original Angular Reactive Forms implementation.",
        "application_id": app1_id,
        "severity": "medium",
        "status": "open",
        "reported_by": "Sarah Johnson",
        "assigned_to": None,
        "resolution_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[ISSUES_COLLECTION][issue3_id] = {
        "id": issue3_id,
        "issue_number": "ISS-003",
        "title": "Critical: Authentication token refresh failing",
        "description": "Users are being logged out unexpectedly when token refresh mechanism fails silently. This affects all authenticated routes.",
        "application_id": app2_id,
        "severity": "critical",
        "status": "open",
        "reported_by": "Security Team",
        "assigned_to": "Alice Security",
        "resolution_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[ISSUES_COLLECTION][issue4_id] = {
        "id": issue4_id,
        "issue_number": "ISS-004",
        "title": "Date picker component styling inconsistency",
        "description": "The migrated date picker has slightly different styling that doesn't match the design system specifications.",
        "application_id": app4_id,
        "severity": "low",
        "status": "resolved",
        "reported_by": "UX Team",
        "assigned_to": "Bob Designer",
        "resolution_notes": "Applied correct CSS variables from design tokens",
        "created_at": now,
        "updated_at": now,
    }