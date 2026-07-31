import uuid
from datetime import datetime
from typing import Any, Optional

from src.schemas import (
    ApplicationCreate, ApplicationUpdate,
    DefectCreate, DefectUpdate,
    QualityGateCreate, QualityGateUpdate,
)

APPLICATIONS = "applications"
DEFECTS = "defects"
QUALITY_GATES = "quality_gates"


# Application Functions
def create_application(store: dict[str, Any], data: ApplicationCreate) -> Optional[dict]:
    # Check for unique name (case-insensitive)
    for app in store[APPLICATIONS].values():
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
    store[APPLICATIONS][record_id] = record
    return record


def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    return store[APPLICATIONS].get(application_id)


def get_applications(
    store: dict[str, Any],
    search: Optional[str] = None,
    wave: Optional[str] = None,
    status: Optional[str] = None,
    category: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[APPLICATIONS].values())

    # Search by name (case-insensitive)
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]

    # Filter by wave
    if wave:
        items = [i for i in items if i.get("wave") == wave]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by category
    if category:
        items = [i for i in items if i.get("category") == category]

    # Sort
    reverse = order == "desc"
    if sort_by == "progress_percentage":
        items.sort(key=lambda i: i.get(sort_by, 0) or 0, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def update_application(store: dict[str, Any], application_id: str, data: ApplicationUpdate) -> Optional[Any]:
    record = store[APPLICATIONS].get(application_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # Check for unique name if name is being updated
    if "name" in update_data:
        for app_id, app in store[APPLICATIONS].items():
            if app_id != application_id and app["name"].lower() == update_data["name"].lower():
                return "duplicate"

    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_application(store: dict[str, Any], application_id: str) -> bool:
    if application_id not in store[APPLICATIONS]:
        return False

    # Cascade delete related defects
    defects_to_delete = [
        defect_id for defect_id, defect in store[DEFECTS].items()
        if defect.get("application_id") == application_id
    ]
    for defect_id in defects_to_delete:
        del store[DEFECTS][defect_id]

    del store[APPLICATIONS][application_id]
    return True


# Defect Functions
def _next_defect_number(store: dict[str, Any]) -> str:
    count = len(store[DEFECTS])
    return f"DEF-{count + 1:03d}"


def create_defect(store: dict[str, Any], data: DefectCreate) -> Optional[dict]:
    # Verify application exists
    if data.application_id not in store[APPLICATIONS]:
        return None

    application = store[APPLICATIONS][data.application_id]
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "defect_number": _next_defect_number(store),
        **data.model_dump(),
        "application_name": application["name"],
        "created_at": now,
        "updated_at": now,
    }
    store[DEFECTS][record_id] = record
    return record


def get_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    defect = store[DEFECTS].get(defect_id)
    if defect:
        # Ensure application_name is current
        app = store[APPLICATIONS].get(defect.get("application_id"))
        if app:
            defect["application_name"] = app["name"]
    return defect


def get_defects(
    store: dict[str, Any],
    search: Optional[str] = None,
    application_id: Optional[str] = None,
    priority: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[DEFECTS].values())

    # Update application_name for each defect
    for item in items:
        app = store[APPLICATIONS].get(item.get("application_id"))
        if app:
            item["application_name"] = app["name"]

    # Search by title (case-insensitive)
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]

    # Filter by application_id
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]

    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def update_defect(store: dict[str, Any], defect_id: str, data: DefectUpdate) -> Optional[dict]:
    record = store[DEFECTS].get(defect_id)
    if not record:
        return None

    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()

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


# Quality Gate Functions
def create_quality_gate(store: dict[str, Any], data: QualityGateCreate) -> Optional[dict]:
    # Check for unique gate_number
    for gate in store[QUALITY_GATES].values():
        if gate["gate_number"] == data.gate_number:
            return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[QUALITY_GATES][record_id] = record
    return record


def get_quality_gate(store: dict[str, Any], quality_gate_id: str) -> Optional[dict]:
    return store[QUALITY_GATES].get(quality_gate_id)


def get_quality_gates(
    store: dict[str, Any],
    status: Optional[str] = None,
    sort_by: str = "gate_number",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[QUALITY_GATES].values())

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = order == "desc"
    if sort_by == "gate_number" or sort_by == "target_month":
        items.sort(key=lambda i: i.get(sort_by, 0) or 0, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def update_quality_gate(store: dict[str, Any], quality_gate_id: str, data: QualityGateUpdate) -> Optional[dict]:
    record = store[QUALITY_GATES].get(quality_gate_id)
    if not record:
        return None

    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_quality_gate(store: dict[str, Any], quality_gate_id: str) -> bool:
    if quality_gate_id not in store[QUALITY_GATES]:
        return False
    del store[QUALITY_GATES][quality_gate_id]
    return True


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    applications = list(store[APPLICATIONS].values())
    defects = list(store[DEFECTS].values())
    quality_gates = list(store[QUALITY_GATES].values())

    total_applications = len(applications)
    completed_applications = sum(1 for a in applications if a.get("status") == "completed")
    in_progress_applications = sum(1 for a in applications if a.get("status") == "in_progress")

    # Calculate overall progress percentage
    if total_applications > 0:
        overall_progress = sum(a.get("progress_percentage", 0) for a in applications) / total_applications
    else:
        overall_progress = 0.0

    # Defects stats
    open_defects = sum(1 for d in defects if d.get("status") in ["open", "in_progress"])
    critical_defects = sum(1 for d in defects if d.get("priority") == "p0_critical" and d.get("status") in ["open", "in_progress"])

    # Quality gates stats
    total_quality_gates = len(quality_gates)
    passed_quality_gates = sum(1 for g in quality_gates if g.get("status") == "passed")

    # Calculate average test coverages
    unit_coverages = [a.get("unit_test_coverage") for a in applications if a.get("unit_test_coverage") is not None]
    integration_coverages = [a.get("integration_test_coverage") for a in applications if a.get("integration_test_coverage") is not None]
    e2e_coverages = [a.get("e2e_test_coverage") for a in applications if a.get("e2e_test_coverage") is not None]

    avg_unit_test_coverage = sum(unit_coverages) / len(unit_coverages) if unit_coverages else None
    avg_integration_test_coverage = sum(integration_coverages) / len(integration_coverages) if integration_coverages else None
    avg_e2e_test_coverage = sum(e2e_coverages) / len(e2e_coverages) if e2e_coverages else None

    return {
        "total_applications": total_applications,
        "completed_applications": completed_applications,
        "in_progress_applications": in_progress_applications,
        "overall_progress_percentage": round(overall_progress, 2),
        "open_defects": open_defects,
        "critical_defects": critical_defects,
        "passed_quality_gates": passed_quality_gates,
        "total_quality_gates": total_quality_gates,
        "avg_unit_test_coverage": round(avg_unit_test_coverage, 2) if avg_unit_test_coverage is not None else None,
        "avg_integration_test_coverage": round(avg_integration_test_coverage, 2) if avg_integration_test_coverage is not None else None,
        "avg_e2e_test_coverage": round(avg_e2e_test_coverage, 2) if avg_e2e_test_coverage is not None else None,
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()

    if store[APPLICATIONS]:
        return  # Already seeded

    # Create applications
    app1 = create_application(store, ApplicationCreate(
        name="Customer Dashboard",
        description="Main customer-facing dashboard for account management",
        wave="wave_1",
        category="customer_portal",
        status="in_progress",
        progress_percentage=65,
        unit_test_coverage=78.5,
        integration_test_coverage=45.2,
        e2e_test_coverage=30.0,
        bundle_size_kb=1250,
        tech_lead="Sarah Chen",
    ))

    app2 = create_application(store, ApplicationCreate(
        name="Admin Console",
        description="Internal administration and configuration tool",
        wave="wave_1",
        category="admin_dashboard",
        status="completed",
        progress_percentage=100,
        unit_test_coverage=92.0,
        integration_test_coverage=85.5,
        e2e_test_coverage=70.0,
        bundle_size_kb=890,
        tech_lead="Mike Johnson",
    ))

    app3 = create_application(store, ApplicationCreate(
        name="Reporting Tool",
        description="Analytics and reporting internal application",
        wave="wave_2",
        category="internal_tool",
        status="in_progress",
        progress_percentage=35,
        unit_test_coverage=55.0,
        integration_test_coverage=20.0,
        bundle_size_kb=1500,
        tech_lead="Emily Rodriguez",
    ))

    app4 = create_application(store, ApplicationCreate(
        name="Legacy CRM Integration",
        description="Integration layer for legacy CRM system",
        wave="wave_3",
        category="legacy",
        status="not_started",
        progress_percentage=0,
        tech_lead="David Kim",
    ))

    app5 = create_application(store, ApplicationCreate(
        name="Self-Service Portal",
        description="Customer self-service and support portal",
        wave="wave_2",
        category="customer_portal",
        status="testing",
        progress_percentage=85,
        unit_test_coverage=88.0,
        integration_test_coverage=72.0,
        e2e_test_coverage=55.0,
        bundle_size_kb=1100,
        tech_lead="Lisa Wang",
    ))

    # Create defects
    if app1:
        create_defect(store, DefectCreate(
            title="State management causing memory leaks",
            description="Redux store not properly cleaning up subscriptions on component unmount",
            application_id=app1["id"],
            priority="p1_high",
            status="open",
            assigned_to="John Developer",
        ))

        create_defect(store, DefectCreate(
            title="Form validation not working on mobile",
            description="Input validation messages not displaying correctly on mobile devices",
            application_id=app1["id"],
            priority="p2_medium",
            status="in_progress",
            assigned_to="Jane Engineer",
        ))

    if app3:
        create_defect(store, DefectCreate(
            title="Chart rendering performance issue",
            description="Large datasets causing chart component to freeze",
            application_id=app3["id"],
            priority="p0_critical",
            status="open",
            assigned_to="Mike Johnson",
        ))

    if app5:
        create_defect(store, DefectCreate(
            title="Authentication token refresh failing",
            description="Token refresh logic not working correctly after migration",
            application_id=app5["id"],
            priority="p1_high",
            status="resolved",
            assigned_to="Sarah Chen",
            resolution_notes="Fixed by implementing proper token refresh interceptor",
        ))

    # Create quality gates
    create_quality_gate(store, QualityGateCreate(
        gate_number=1,
        name="Code Review Complete",
        description="All code changes reviewed and approved by senior developers",
        target_month=3,
        status="passed",
        criteria="100% of PRs reviewed, no critical comments unresolved",
    ))

    create_quality_gate(store, QualityGateCreate(
        gate_number=2,
        name="Unit Test Coverage",
        description="Minimum unit test coverage threshold met",
        target_month=6,
        status="passed",
        criteria="Minimum 80% unit test coverage across all migrated components",
    ))

    create_quality_gate(store, QualityGateCreate(
        gate_number=3,
        name="Integration Testing",
        description="All integration tests passing",
        target_month=9,
        status="pending",
        criteria="All API integration tests passing, no P0/P1 defects open",
    ))

    create_quality_gate(store, QualityGateCreate(
        gate_number=4,
        name="Performance Baseline",
        description="Performance metrics meet or exceed Angular version",
        target_month=12,
        status="pending",
        criteria="LCP < 2.5s, FID < 100ms, CLS < 0.1",
    ))

    create_quality_gate(store, QualityGateCreate(
        gate_number=5,
        name="Production Readiness",
        description="Final production deployment approval",
        target_month=15,
        status="pending",
        criteria="All previous gates passed, stakeholder sign-off obtained",
    ))