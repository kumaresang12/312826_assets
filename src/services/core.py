import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Union

from src.schemas import (
    ModuleCreate, ModuleUpdate,
    QualityMetricCreate,
    IssueCreate, IssueUpdate
)
from src.database import get_store

MODULES_COLLECTION = "modules"
QUALITY_METRICS_COLLECTION = "quality_metrics"
ISSUES_COLLECTION = "issues"

# Issue number counter
_issue_counter = 0


def _next_issue_number(store: dict[str, Any]) -> str:
    global _issue_counter
    _issue_counter += 1
    return f"ISS-{_issue_counter:03d}"


def _compute_passes_quality_gate(metric: dict) -> bool:
    return (
        metric.get("lighthouse_score", 0) >= 90 and
        metric.get("test_coverage", 0) >= 80 and
        metric.get("bundle_size_kb", 999999) <= 400 and
        metric.get("tti_ms", 999999) <= 2500 and
        metric.get("accessibility_violations", 1) == 0 and
        metric.get("security_vulnerabilities", 1) == 0
    )


def _get_module_name(store: dict[str, Any], module_id: Optional[str]) -> Optional[str]:
    if not module_id:
        return None
    module = store[MODULES_COLLECTION].get(module_id)
    return module.get("name") if module else None


def _is_duplicate_module_name(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    name_lower = name.lower()
    for mod_id, module in store[MODULES_COLLECTION].items():
        if mod_id != exclude_id and module.get("name", "").lower() == name_lower:
            return True
    return False


# Module CRUD
def create_module(store: dict[str, Any], data: ModuleCreate) -> Optional[dict]:
    if _is_duplicate_module_name(store, data.name):
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "not_started",
        "progress_percent": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[MODULES_COLLECTION][record_id] = record
    return record


def get_module(store: dict[str, Any], module_id: str) -> Optional[dict]:
    return store[MODULES_COLLECTION].get(module_id)


def get_modules(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    wave: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[MODULES_COLLECTION].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Wave filter
    if wave:
        items = [i for i in items if i.get("wave") == wave]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(sort_by, str) else 0
        if isinstance(val, date) and not isinstance(val, datetime):
            return datetime.combine(val, datetime.min.time())
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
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


def update_module(store: dict[str, Any], module_id: str, data: ModuleUpdate) -> Optional[Union[dict, str]]:
    record = store[MODULES_COLLECTION].get(module_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for duplicate name if name is being updated
    if "name" in update_data and update_data["name"] != record.get("name"):
        if _is_duplicate_module_name(store, update_data["name"], exclude_id=module_id):
            return "duplicate"
    
    # Validate status and progress_percent consistency
    if "status" in update_data and update_data["status"] == "completed":
        update_data["progress_percent"] = 100
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_module(store: dict[str, Any], module_id: str) -> bool:
    if module_id not in store[MODULES_COLLECTION]:
        return False
    
    # Cascade delete quality metrics
    metrics_to_delete = [
        mid for mid, m in store[QUALITY_METRICS_COLLECTION].items()
        if m.get("module_id") == module_id
    ]
    for mid in metrics_to_delete:
        del store[QUALITY_METRICS_COLLECTION][mid]
    
    # Set module_id to null for related issues
    for issue in store[ISSUES_COLLECTION].values():
        if issue.get("module_id") == module_id:
            issue["module_id"] = None
    
    del store[MODULES_COLLECTION][module_id]
    return True


# Quality Metric CRUD
def create_quality_metric(store: dict[str, Any], data: QualityMetricCreate) -> Optional[dict]:
    # Verify module exists
    if not store[MODULES_COLLECTION].get(data.module_id):
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "recorded_at": now,
        "created_at": now,
        "updated_at": now,
    }
    
    # Add computed fields
    record["passes_quality_gate"] = _compute_passes_quality_gate(record)
    record["module_name"] = _get_module_name(store, data.module_id)
    
    store[QUALITY_METRICS_COLLECTION][record_id] = record
    return record


def get_quality_metric(store: dict[str, Any], metric_id: str) -> Optional[dict]:
    record = store[QUALITY_METRICS_COLLECTION].get(metric_id)
    if not record:
        return None
    
    # Compute derived fields
    record["passes_quality_gate"] = _compute_passes_quality_gate(record)
    record["module_name"] = _get_module_name(store, record.get("module_id"))
    return record


def get_quality_metrics(
    store: dict[str, Any],
    module_id: Optional[str] = None,
    passing_only: Optional[bool] = None,
    sort_by: str = "recorded_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[QUALITY_METRICS_COLLECTION].values())
    
    # Add computed fields
    for item in items:
        item["passes_quality_gate"] = _compute_passes_quality_gate(item)
        item["module_name"] = _get_module_name(store, item.get("module_id"))
    
    # Module filter
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]
    
    # Passing only filter
    if passing_only is True:
        items = [i for i in items if i.get("passes_quality_gate") is True]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return datetime.min if sort_by == "recorded_at" else 0
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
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


def delete_quality_metric(store: dict[str, Any], metric_id: str) -> bool:
    if metric_id not in store[QUALITY_METRICS_COLLECTION]:
        return False
    del store[QUALITY_METRICS_COLLECTION][metric_id]
    return True


# Issue CRUD
def create_issue(store: dict[str, Any], data: IssueCreate) -> Optional[dict]:
    # Verify module exists if provided
    if data.module_id and not store[MODULES_COLLECTION].get(data.module_id):
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "issue_number": _next_issue_number(store),
        **data.model_dump(),
        "status": "open",
        "resolution_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Add computed field
    record["module_name"] = _get_module_name(store, data.module_id)
    
    store[ISSUES_COLLECTION][record_id] = record
    return record


def get_issue(store: dict[str, Any], issue_id: str) -> Optional[dict]:
    record = store[ISSUES_COLLECTION].get(issue_id)
    if not record:
        return None
    
    # Add computed field
    record["module_name"] = _get_module_name(store, record.get("module_id"))
    return record


def get_issues(
    store: dict[str, Any],
    search: Optional[str] = None,
    module_id: Optional[str] = None,
    priority: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[ISSUES_COLLECTION].values())
    
    # Add computed fields
    for item in items:
        item["module_name"] = _get_module_name(store, item.get("module_id"))
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("title", "")).lower() or
               search_lower in str(i.get("description", "")).lower()
        ]
    
    # Module filter
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]
    
    # Priority filter
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return datetime.min if sort_by == "created_at" else ""
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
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


def update_issue(store: dict[str, Any], issue_id: str, data: IssueUpdate) -> Optional[Union[dict, str]]:
    record = store[ISSUES_COLLECTION].get(issue_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Verify module exists if being updated
    if "module_id" in update_data and update_data["module_id"]:
        if not store[MODULES_COLLECTION].get(update_data["module_id"]):
            return "module_not_found"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["module_name"] = _get_module_name(store, record.get("module_id"))
    return record


def delete_issue(store: dict[str, Any], issue_id: str) -> bool:
    if issue_id not in store[ISSUES_COLLECTION]:
        return False
    del store[ISSUES_COLLECTION][issue_id]
    return True


# Dashboard
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    modules = list(store[MODULES_COLLECTION].values())
    metrics = list(store[QUALITY_METRICS_COLLECTION].values())
    issues = list(store[ISSUES_COLLECTION].values())
    
    total_modules = len(modules)
    completed_modules = sum(1 for m in modules if m.get("status") == "completed")
    in_progress_modules = sum(1 for m in modules if m.get("status") == "in_progress")
    
    # Calculate overall progress weighted by component_count
    total_components = sum(m.get("component_count", 0) for m in modules)
    if total_components > 0:
        weighted_progress = sum(
            m.get("progress_percent", 0) * m.get("component_count", 0)
            for m in modules
        )
        overall_progress_percent = int(weighted_progress / total_components)
    else:
        overall_progress_percent = 0
    
    # Issues stats
    open_issues = sum(1 for i in issues if i.get("status") == "open")
    p0_issues = sum(1 for i in issues if i.get("priority") == "p0" and i.get("status") in ["open", "in_progress"])
    
    # Quality metrics stats
    if metrics:
        avg_lighthouse_score = sum(m.get("lighthouse_score", 0) for m in metrics) / len(metrics)
        avg_test_coverage = sum(m.get("test_coverage", 0) for m in metrics) / len(metrics)
    else:
        avg_lighthouse_score = None
        avg_test_coverage = None
    
    # Modules passing quality gate (check latest metric per module)
    module_latest_metrics = {}
    for metric in metrics:
        mod_id = metric.get("module_id")
        recorded_at = metric.get("recorded_at")
        if mod_id not in module_latest_metrics or recorded_at > module_latest_metrics[mod_id].get("recorded_at"):
            module_latest_metrics[mod_id] = metric
    
    modules_passing_quality_gate = sum(
        1 for m in module_latest_metrics.values()
        if _compute_passes_quality_gate(m)
    )
    
    return {
        "total_modules": total_modules,
        "completed_modules": completed_modules,
        "in_progress_modules": in_progress_modules,
        "overall_progress_percent": overall_progress_percent,
        "total_components": total_components,
        "open_issues": open_issues,
        "p0_issues": p0_issues,
        "avg_lighthouse_score": round(avg_lighthouse_score, 2) if avg_lighthouse_score is not None else None,
        "avg_test_coverage": round(avg_test_coverage, 2) if avg_test_coverage is not None else None,
        "modules_passing_quality_gate": modules_passing_quality_gate,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    global _issue_counter
    store = get_store()
    
    if store[MODULES_COLLECTION]:
        return  # Already seeded
    
    # Create sample modules
    module1 = create_module(store, ModuleCreate(
        name="User Authentication",
        description="Login, registration, and password reset flows",
        wave="pilot",
        component_count=12,
        target_date=date.today() + timedelta(days=30),
        assigned_engineer="Sarah Chen"
    ))
    
    module2 = create_module(store, ModuleCreate(
        name="Dashboard",
        description="Main dashboard with analytics and charts",
        wave="2a",
        component_count=8,
        target_date=date.today() + timedelta(days=60),
        assigned_engineer="Mike Johnson"
    ))
    
    module3 = create_module(store, ModuleCreate(
        name="Settings Panel",
        description="User preferences and account settings",
        wave="2a",
        component_count=15,
        target_date=date.today() + timedelta(days=75),
        assigned_engineer="Emily Rodriguez"
    ))
    
    module4 = create_module(store, ModuleCreate(
        name="Reporting Module",
        description="PDF and CSV report generation",
        wave="2b",
        component_count=6,
        target_date=date.today() + timedelta(days=90),
        assigned_engineer="David Kim"
    ))
    
    module5 = create_module(store, ModuleCreate(
        name="Admin Console",
        description="Administrative tools and user management",
        wave="final",
        component_count=20,
        target_date=date.today() + timedelta(days=120),
        assigned_engineer="Sarah Chen"
    ))
    
    # Update some modules with progress
    if module1:
        update_module(store, module1["id"], ModuleUpdate(
            status="in_progress",
            progress_percent=75
        ))
    
    if module2:
        update_module(store, module2["id"], ModuleUpdate(
            status="testing",
            progress_percent=90
        ))
    
    # Create quality metrics
    if module1:
        create_quality_metric(store, QualityMetricCreate(
            module_id=module1["id"],
            lighthouse_score=92,
            test_coverage=85.5,
            bundle_size_kb=350,
            tti_ms=2200,
            accessibility_violations=0,
            security_vulnerabilities=0,
            notes="Initial migration completed, all tests passing"
        ))
    
    if module2:
        create_quality_metric(store, QualityMetricCreate(
            module_id=module2["id"],
            lighthouse_score=88,
            test_coverage=78.2,
            bundle_size_kb=420,
            tti_ms=2800,
            accessibility_violations=2,
            security_vulnerabilities=0,
            notes="Bundle size needs optimization"
        ))
    
    if module3:
        create_quality_metric(store, QualityMetricCreate(
            module_id=module3["id"],
            lighthouse_score=95,
            test_coverage=92.0,
            bundle_size_kb=280,
            tti_ms=1800,
            accessibility_violations=0,
            security_vulnerabilities=0,
            notes="Excellent performance metrics"
        ))
    
    # Create issues
    if module1:
        create_issue(store, IssueCreate(
            title="OAuth callback URL mismatch",
            description="The OAuth callback URL is not properly configured for the React version",
            module_id=module1["id"],
            priority="p1",
            assigned_to="Sarah Chen"
        ))
    
    if module2:
        create_issue(store, IssueCreate(
            title="Chart rendering performance",
            description="Charts take too long to render with large datasets",
            module_id=module2["id"],
            priority="p2",
            assigned_to="Mike Johnson"
        ))
    
    create_issue(store, IssueCreate(
        title="Global CSS conflicts",
        description="Some Angular CSS classes are conflicting with React components",
        module_id=None,
        priority="p0",
        assigned_to="Emily Rodriguez"
    ))
    
    if module4:
        create_issue(store, IssueCreate(
            title="PDF export fonts missing",
            description="Custom fonts are not being embedded in PDF exports",
            module_id=module4["id"],
            priority="p2",
            assigned_to="David Kim"
        ))
    
    create_issue(store, IssueCreate(
        title="Build pipeline optimization",
        description="CI/CD pipeline needs optimization for faster builds",
        module_id=None,
        priority="p3",
        assigned_to="Mike Johnson"
    ))