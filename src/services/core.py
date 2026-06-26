import uuid
from datetime import datetime, timedelta
from typing import Any, Optional

from src.schemas import (
    ModuleCreate, ModuleUpdate,
    QualityCheckCreate,
    IssueCreate, IssueUpdate
)

_MODULES = "modules"
_QUALITY_CHECKS = "quality_checks"
_ISSUES = "issues"


# Issue number counter
_issue_counter = {"count": 0}


def _next_issue_number(store: dict[str, Any]) -> str:
    count = len(store[_ISSUES]) + 1
    return f"ISS-{count:03d}"


# Module Functions
def create_module(store: dict[str, Any], data: ModuleCreate) -> Optional[dict]:
    # Check for unique name (case-insensitive)
    name_lower = data.name.lower()
    for module in store[_MODULES].values():
        if module["name"].lower() == name_lower:
            return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "wave": data.wave,
        "complexity": data.complexity,
        "lines_of_code": data.lines_of_code,
        "status": "pending",
        "progress": 0,
        "smart_pointer_adoption": 0.0,
        "stl_adoption": 0.0,
        "test_coverage": 0.0,
        "dependencies": data.dependencies or [],
        "notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_MODULES][record_id] = record
    return record


def get_module(store: dict[str, Any], module_id: str) -> Optional[dict]:
    return store[_MODULES].get(module_id)


def get_modules(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    wave: Optional[int] = None,
    complexity: Optional[str] = None,
    sort_by: str = "wave",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_MODULES].values())

    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by wave
    if wave is not None:
        items = [i for i in items if i.get("wave") == wave]

    # Filter by complexity
    if complexity:
        items = [i for i in items if i.get("complexity") == complexity]

    # Sort
    reverse = (order == "desc")
    if sort_by == "name":
        items.sort(key=lambda i: i.get("name", "").lower(), reverse=reverse)
    elif sort_by == "wave":
        items.sort(key=lambda i: i.get("wave", 0), reverse=reverse)
    elif sort_by == "complexity":
        complexity_order = {"low": 1, "medium": 2, "high": 3}
        items.sort(key=lambda i: complexity_order.get(i.get("complexity", "low"), 0), reverse=reverse)
    elif sort_by == "progress":
        items.sort(key=lambda i: i.get("progress", 0), reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_module(store: dict[str, Any], module_id: str, data: ModuleUpdate) -> Optional[dict]:
    record = store[_MODULES].get(module_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value

    # Business rule: if status is validated, progress should be 100
    if record.get("status") == "validated":
        record["progress"] = 100

    record["updated_at"] = datetime.utcnow()
    return record


def delete_module(store: dict[str, Any], module_id: str) -> bool:
    if module_id not in store[_MODULES]:
        return False

    # Cascade delete quality checks
    checks_to_delete = [
        cid for cid, check in store[_QUALITY_CHECKS].items()
        if check.get("module_id") == module_id
    ]
    for cid in checks_to_delete:
        del store[_QUALITY_CHECKS][cid]

    # Cascade delete issues
    issues_to_delete = [
        iid for iid, issue in store[_ISSUES].items()
        if issue.get("module_id") == module_id
    ]
    for iid in issues_to_delete:
        del store[_ISSUES][iid]

    del store[_MODULES][module_id]
    return True


# Quality Check Functions
def create_quality_check(store: dict[str, Any], data: QualityCheckCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    # Get module name for denormalization
    module = store[_MODULES].get(data.module_id, {})
    module_name = module.get("name", "Unknown")

    record = {
        "id": record_id,
        "module_id": data.module_id,
        "module_name": module_name,
        "check_type": data.check_type,
        "passed": data.passed,
        "metric_value": data.metric_value,
        "threshold": data.threshold,
        "details": data.details,
        "executed_at": now,
        "created_at": now,
    }
    store[_QUALITY_CHECKS][record_id] = record
    return record


def get_quality_check(store: dict[str, Any], check_id: str) -> Optional[dict]:
    check = store[_QUALITY_CHECKS].get(check_id)
    if check:
        # Update module_name in case it changed
        module = store[_MODULES].get(check.get("module_id"), {})
        check["module_name"] = module.get("name", "Unknown")
    return check


def get_quality_checks(
    store: dict[str, Any],
    module_id: Optional[str] = None,
    check_type: Optional[str] = None,
    passed: Optional[bool] = None,
    sort_by: str = "executed_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_QUALITY_CHECKS].values())

    # Update module names
    for item in items:
        module = store[_MODULES].get(item.get("module_id"), {})
        item["module_name"] = module.get("name", "Unknown")

    # Filter by module_id
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]

    # Filter by check_type
    if check_type:
        items = [i for i in items if i.get("check_type") == check_type]

    # Filter by passed
    if passed is not None:
        items = [i for i in items if i.get("passed") == passed]

    # Sort
    reverse = (order == "desc")
    if sort_by == "executed_at":
        items.sort(key=lambda i: i.get("executed_at", datetime.min), reverse=reverse)
    elif sort_by == "check_type":
        items.sort(key=lambda i: i.get("check_type", ""), reverse=reverse)
    elif sort_by == "passed":
        items.sort(key=lambda i: i.get("passed", False), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def delete_quality_check(store: dict[str, Any], check_id: str) -> bool:
    if check_id not in store[_QUALITY_CHECKS]:
        return False
    del store[_QUALITY_CHECKS][check_id]
    return True


# Issue Functions
def create_issue(store: dict[str, Any], data: IssueCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    # Get module name for denormalization
    module = store[_MODULES].get(data.module_id, {})
    module_name = module.get("name", "Unknown")

    # Generate issue number
    issue_number = _next_issue_number(store)

    record = {
        "id": record_id,
        "issue_number": issue_number,
        "module_id": data.module_id,
        "module_name": module_name,
        "title": data.title,
        "description": data.description,
        "severity": data.severity,
        "issue_type": data.issue_type,
        "status": "open",
        "resolution": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_ISSUES][record_id] = record
    return record


def get_issue(store: dict[str, Any], issue_id: str) -> Optional[dict]:
    issue = store[_ISSUES].get(issue_id)
    if issue:
        # Update module_name in case it changed
        module = store[_MODULES].get(issue.get("module_id"), {})
        issue["module_name"] = module.get("name", "Unknown")
    return issue


def get_issues(
    store: dict[str, Any],
    search: Optional[str] = None,
    module_id: Optional[str] = None,
    severity: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_ISSUES].values())

    # Update module names
    for item in items:
        module = store[_MODULES].get(item.get("module_id"), {})
        item["module_name"] = module.get("name", "Unknown")

    # Search by title or description
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("title", "").lower()
            or search_lower in (i.get("description") or "").lower()
        ]

    # Filter by module_id
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]

    # Filter by severity
    if severity:
        items = [i for i in items if i.get("severity") == severity]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = (order == "desc")
    if sort_by == "title":
        items.sort(key=lambda i: i.get("title", "").lower(), reverse=reverse)
    elif sort_by == "severity":
        severity_order = {"critical": 3, "major": 2, "minor": 1}
        items.sort(key=lambda i: severity_order.get(i.get("severity", "minor"), 0), reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda i: i.get("status", ""), reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_issue(store: dict[str, Any], issue_id: str, data: IssueUpdate) -> Optional[dict]:
    record = store[_ISSUES].get(issue_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value

    record["updated_at"] = datetime.utcnow()
    return record


def delete_issue(store: dict[str, Any], issue_id: str) -> bool:
    if issue_id not in store[_ISSUES]:
        return False
    del store[_ISSUES][issue_id]
    return True


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    modules = list(store[_MODULES].values())
    issues = list(store[_ISSUES].values())
    quality_checks = list(store[_QUALITY_CHECKS].values())

    total_modules = len(modules)

    # Count modules by status
    modules_pending = sum(1 for m in modules if m.get("status") == "pending")
    modules_in_progress = sum(1 for m in modules if m.get("status") == "in_progress")
    modules_migrated = sum(1 for m in modules if m.get("status") == "migrated")
    modules_validated = sum(1 for m in modules if m.get("status") == "validated")

    # Calculate averages
    overall_progress = sum(m.get("progress", 0) for m in modules) / total_modules if total_modules > 0 else 0.0
    avg_smart_pointer = sum(m.get("smart_pointer_adoption", 0) for m in modules) / total_modules if total_modules > 0 else 0.0
    avg_stl = sum(m.get("stl_adoption", 0) for m in modules) / total_modules if total_modules > 0 else 0.0
    avg_test_coverage = sum(m.get("test_coverage", 0) for m in modules) / total_modules if total_modules > 0 else 0.0

    # Count issues
    open_issues = sum(1 for i in issues if i.get("status") in ["open", "in_progress"])
    critical_issues = sum(1 for i in issues if i.get("severity") == "critical" and i.get("status") in ["open", "in_progress"])

    # Recent quality checks (last 7 days)
    seven_days_ago = datetime.utcnow() - timedelta(days=7)
    recent_checks = [
        qc for qc in quality_checks
        if qc.get("executed_at") and qc.get("executed_at") >= seven_days_ago
    ]
    recent_passed = sum(1 for qc in recent_checks if qc.get("passed") is True)
    recent_failed = sum(1 for qc in recent_checks if qc.get("passed") is False)

    return {
        "total_modules": total_modules,
        "modules_pending": modules_pending,
        "modules_in_progress": modules_in_progress,
        "modules_migrated": modules_migrated,
        "modules_validated": modules_validated,
        "overall_progress": round(overall_progress, 2),
        "avg_smart_pointer_adoption": round(avg_smart_pointer, 2),
        "avg_stl_adoption": round(avg_stl, 2),
        "avg_test_coverage": round(avg_test_coverage, 2),
        "open_issues": open_issues,
        "critical_issues": critical_issues,
        "recent_quality_checks_passed": recent_passed,
        "recent_quality_checks_failed": recent_failed,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store

    store = get_store()

    if store[_MODULES]:
        return  # Already seeded

    # Create sample modules
    modules_data = [
        ModuleCreate(
            name="Core Memory Manager",
            description="Low-level memory allocation and deallocation routines",
            wave=1,
            complexity="high",
            lines_of_code=15000,
            dependencies=[]
        ),
        ModuleCreate(
            name="String Utilities",
            description="String manipulation functions and character encoding",
            wave=1,
            complexity="medium",
            lines_of_code=5000,
            dependencies=["Core Memory Manager"]
        ),
        ModuleCreate(
            name="Network Socket Layer",
            description="TCP/UDP socket handling and connection management",
            wave=2,
            complexity="high",
            lines_of_code=20000,
            dependencies=["Core Memory Manager", "String Utilities"]
        ),
        ModuleCreate(
            name="File I/O Handler",
            description="File system operations and buffered I/O",
            wave=2,
            complexity="medium",
            lines_of_code=8000,
            dependencies=["Core Memory Manager"]
        ),
        ModuleCreate(
            name="Configuration Parser",
            description="INI and JSON configuration file parser",
            wave=3,
            complexity="low",
            lines_of_code=3000,
            dependencies=["String Utilities", "File I/O Handler"]
        ),
    ]

    module_ids = []
    for mod_data in modules_data:
        result = create_module(store, mod_data)
        if result:
            module_ids.append(result["id"])

    # Update some modules with progress
    if len(module_ids) >= 2:
        update_module(store, module_ids[0], ModuleUpdate(
            status="in_progress",
            progress=75,
            smart_pointer_adoption=85.5,
            stl_adoption=60.0,
            test_coverage=80.0,
            notes="Major refactoring in progress"
        ))
        update_module(store, module_ids[1], ModuleUpdate(
            status="migrated",
            progress=100,
            smart_pointer_adoption=95.0,
            stl_adoption=90.0,
            test_coverage=92.5
        ))

    # Create sample quality checks
    if module_ids:
        quality_checks_data = [
            QualityCheckCreate(
                module_id=module_ids[0],
                check_type="compilation",
                passed=True,
                details="Successfully compiled with g++ 12.2"
            ),
            QualityCheckCreate(
                module_id=module_ids[0],
                check_type="memory_leak",
                passed=True,
                metric_value=0.0,
                threshold=0.0,
                details="Valgrind reported no memory leaks"
            ),
            QualityCheckCreate(
                module_id=module_ids[0],
                check_type="test_coverage",
                passed=True,
                metric_value=80.0,
                threshold=75.0,
                details="Code coverage meets threshold"
            ),
            QualityCheckCreate(
                module_id=module_ids[1],
                check_type="smart_pointer",
                passed=True,
                metric_value=95.0,
                threshold=80.0,
                details="Smart pointer adoption exceeds target"
            ),
            QualityCheckCreate(
                module_id=module_ids[2],
                check_type="compilation",
                passed=False,
                details="Template instantiation errors in socket_handler.cpp"
            ),
        ]

        for qc_data in quality_checks_data:
            create_quality_check(store, qc_data)

    # Create sample issues
    if module_ids:
        issues_data = [
            IssueCreate(
                module_id=module_ids[0],
                title="Memory alignment issue with custom allocator",
                description="The custom allocator does not properly align memory for SIMD operations on ARM64",
                severity="critical",
                issue_type="memory_leak"
            ),
            IssueCreate(
                module_id=module_ids[2],
                title="Template compilation error in socket handler",
                description="The socket handler template fails to compile with MSVC due to two-phase lookup issues",
                severity="major",
                issue_type="compilation"
            ),
            IssueCreate(
                module_id=module_ids[1],
                title="Unicode string handling regression",
                description="UTF-8 strings with combining characters are not properly handled after migration",
                severity="major",
                issue_type="regression"
            ),
            IssueCreate(
                module_id=module_ids[3],
                title="File handle leak in error path",
                description="When file open fails, the file handle is not properly released in certain error conditions",
                severity="minor",
                issue_type="wrapper_issue"
            ),
        ]

        for issue_data in issues_data:
            create_issue(store, issue_data)

        # Update one issue to in_progress
        issue_ids = list(store[_ISSUES].keys())
        if issue_ids:
            update_issue(store, issue_ids[0], IssueUpdate(
                status="in_progress"
            ))