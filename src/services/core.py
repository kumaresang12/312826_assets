import uuid
from datetime import datetime
from typing import Any, Optional

from src.schemas import (
    ComponentCreate, ComponentUpdate,
    QualityGateCreate,
    DefectCreate, DefectUpdate,
)
from src.database import get_store

_COMPONENTS = "components"
_QUALITY_GATES = "quality_gates"
_DEFECTS = "defects"


# Component functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> Optional[dict]:
    # Check for unique name (case-insensitive)
    name_lower = data.name.lower()
    for comp in store[_COMPONENTS].values():
        if comp.get("name", "").lower() == name_lower:
            return None  # Duplicate name

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "priority": data.priority,
        "status": data.status,
        "original_bundle_size_kb": data.original_bundle_size_kb,
        "target_bundle_size_kb": data.target_bundle_size_kb,
        "current_bundle_size_kb": None,
        "assigned_team": data.assigned_team,
        "rollout_percentage": data.rollout_percentage,
        "lighthouse_score": None,
        "test_coverage_percent": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_COMPONENTS][record_id] = record
    return _enrich_component(store, record)


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    record = store[_COMPONENTS].get(component_id)
    if not record:
        return None
    return _enrich_component(store, record)


def _enrich_component(store: dict[str, Any], record: dict) -> dict:
    component_id = record["id"]
    gates = [g for g in store[_QUALITY_GATES].values() if g.get("component_id") == component_id]
    passed = sum(1 for g in gates if g.get("passed"))
    return {
        **record,
        "quality_gates_passed": passed,
        "quality_gates_total": len(gates),
    }


def get_components(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    priority: str = None,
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

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]

    # Sort
    reverse = (order == "desc")
    if sort_by == "priority":
        priority_order = {"P0": 0, "P1": 1, "P2": 2, "P3": 3}
        items.sort(key=lambda i: priority_order.get(i.get("priority"), 99), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    enriched = [_enrich_component(store, i) for i in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[dict]:
    record = store[_COMPONENTS].get(component_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    # Name is immutable after creation - ignore if provided
    update_data.pop("name", None)

    for field, value in update_data.items():
        record[field] = value

    record["updated_at"] = datetime.utcnow()
    return _enrich_component(store, record)


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[_COMPONENTS]:
        return False

    # Cascade delete quality gates
    gates_to_delete = [g_id for g_id, g in store[_QUALITY_GATES].items() if g.get("component_id") == component_id]
    for g_id in gates_to_delete:
        del store[_QUALITY_GATES][g_id]

    # Cascade delete defects
    defects_to_delete = [d_id for d_id, d in store[_DEFECTS].items() if d.get("component_id") == component_id]
    for d_id in defects_to_delete:
        del store[_DEFECTS][d_id]

    del store[_COMPONENTS][component_id]
    return True


def get_component_stats(store: dict[str, Any]) -> dict:
    items = list(store[_COMPONENTS].values())
    total = len(items)

    by_status = {"pending": 0, "in_progress": 0, "testing": 0, "deployed": 0, "completed": 0}
    by_priority = {"P0": 0, "P1": 0, "P2": 0, "P3": 0}

    test_coverages = []
    lighthouse_scores = []

    for item in items:
        status = item.get("status")
        if status in by_status:
            by_status[status] += 1

        priority = item.get("priority")
        if priority in by_priority:
            by_priority[priority] += 1

        tc = item.get("test_coverage_percent")
        if tc is not None:
            test_coverages.append(tc)

        ls = item.get("lighthouse_score")
        if ls is not None:
            lighthouse_scores.append(ls)

    avg_test_coverage = sum(test_coverages) / len(test_coverages) if test_coverages else None
    avg_lighthouse_score = sum(lighthouse_scores) / len(lighthouse_scores) if lighthouse_scores else None

    return {
        "total_components": total,
        "by_status": by_status,
        "by_priority": by_priority,
        "avg_test_coverage": avg_test_coverage,
        "avg_lighthouse_score": avg_lighthouse_score,
    }


# Quality Gate functions
def create_quality_gate(store: dict[str, Any], data: QualityGateCreate) -> Optional[dict]:
    # Verify component exists
    if data.component_id not in store[_COMPONENTS]:
        return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "component_id": data.component_id,
        "gate_type": data.gate_type,
        "score": data.score,
        "threshold": data.threshold,
        "passed": data.passed,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store[_QUALITY_GATES][record_id] = record
    return _enrich_quality_gate(store, record)


def get_quality_gate(store: dict[str, Any], gate_id: str) -> Optional[dict]:
    record = store[_QUALITY_GATES].get(gate_id)
    if not record:
        return None
    return _enrich_quality_gate(store, record)


def _enrich_quality_gate(store: dict[str, Any], record: dict) -> dict:
    component = store[_COMPONENTS].get(record.get("component_id"))
    component_name = component.get("name") if component else None
    return {
        **record,
        "component_name": component_name,
    }


def get_quality_gates(
    store: dict[str, Any],
    component_id: str = None,
    gate_type: str = None,
    passed: bool = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_QUALITY_GATES].values())

    # Filter by component_id
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]

    # Filter by gate_type
    if gate_type:
        items = [i for i in items if i.get("gate_type") == gate_type]

    # Filter by passed
    if passed is not None:
        items = [i for i in items if i.get("passed") == passed]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    enriched = [_enrich_quality_gate(store, i) for i in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def delete_quality_gate(store: dict[str, Any], gate_id: str) -> bool:
    if gate_id not in store[_QUALITY_GATES]:
        return False
    del store[_QUALITY_GATES][gate_id]
    return True


# Defect functions
def _next_defect_number(store: dict[str, Any]) -> str:
    count = len(store[_DEFECTS])
    return f"DEF-{count + 1:03d}"


def create_defect(store: dict[str, Any], data: DefectCreate) -> Optional[dict]:
    # Verify component exists
    if data.component_id not in store[_COMPONENTS]:
        return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "defect_number": _next_defect_number(store),
        "title": data.title,
        "description": data.description,
        "component_id": data.component_id,
        "severity": data.severity,
        "status": data.status,
        "reported_by": data.reported_by,
        "assigned_to": data.assigned_to,
        "resolution_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_DEFECTS][record_id] = record
    return _enrich_defect(store, record)


def get_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    record = store[_DEFECTS].get(defect_id)
    if not record:
        return None
    return _enrich_defect(store, record)


def _enrich_defect(store: dict[str, Any], record: dict) -> dict:
    component = store[_COMPONENTS].get(record.get("component_id"))
    component_name = component.get("name") if component else None
    return {
        **record,
        "component_name": component_name,
    }


def get_defects(
    store: dict[str, Any],
    search: str = None,
    component_id: str = None,
    severity: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_DEFECTS].values())

    # Search by title or description
    if search:
        search_lower = search.lower()
        items = [i for i in items if
                 search_lower in i.get("title", "").lower() or
                 search_lower in (i.get("description") or "").lower()]

    # Filter by component_id
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]

    # Filter by severity
    if severity:
        items = [i for i in items if i.get("severity") == severity]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = (order == "desc")
    if sort_by == "severity":
        severity_order = {"critical": 0, "major": 1, "minor": 2, "trivial": 3}
        items.sort(key=lambda i: severity_order.get(i.get("severity"), 99), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    enriched = [_enrich_defect(store, i) for i in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_defect(store: dict[str, Any], defect_id: str, data: DefectUpdate) -> Optional[dict]:
    record = store[_DEFECTS].get(defect_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    for field, value in update_data.items():
        record[field] = value

    record["updated_at"] = datetime.utcnow()
    return _enrich_defect(store, record)


def delete_defect(store: dict[str, Any], defect_id: str) -> bool:
    if defect_id not in store[_DEFECTS]:
        return False
    del store[_DEFECTS][defect_id]
    return True


def get_defect_stats(store: dict[str, Any]) -> dict:
    items = list(store[_DEFECTS].values())
    total = len(items)

    by_severity = {"critical": 0, "major": 0, "minor": 0, "trivial": 0}
    by_status = {"open": 0, "in_progress": 0, "resolved": 0, "closed": 0}

    open_count = 0
    deployed_defects = 0
    total_resolved_closed = 0

    for item in items:
        severity = item.get("severity")
        if severity in by_severity:
            by_severity[severity] += 1

        status = item.get("status")
        if status in by_status:
            by_status[status] += 1

        if status == "open":
            open_count += 1

        if status in ("resolved", "closed"):
            total_resolved_closed += 1
            # For escape rate: count defects found post-deploy
            # We check if the associated component is deployed or completed
            component = store[_COMPONENTS].get(item.get("component_id"))
            if component and component.get("status") in ("deployed", "completed"):
                deployed_defects += 1

    # Escape rate: defects found post-deploy / total resolved+closed defects
    escape_rate = (deployed_defects / total_resolved_closed * 100) if total_resolved_closed > 0 else 0.0

    return {
        "total_defects": total,
        "open_defects": open_count,
        "by_severity": by_severity,
        "by_status": by_status,
        "escape_rate_percent": round(escape_rate, 2),
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()

    if store[_COMPONENTS]:
        return  # Already seeded

    # Create sample components
    comp1_data = ComponentCreate(
        name="User Dashboard",
        description="Main user dashboard with analytics widgets",
        priority="P0",
        status="in_progress",
        original_bundle_size_kb=245.5,
        target_bundle_size_kb=180.0,
        assigned_team="Platform Team",
        rollout_percentage=25,
    )
    comp1 = create_component(store, comp1_data)

    comp2_data = ComponentCreate(
        name="Navigation Header",
        description="Global navigation header component",
        priority="P0",
        status="testing",
        original_bundle_size_kb=85.2,
        target_bundle_size_kb=60.0,
        assigned_team="Core UI Team",
        rollout_percentage=50,
    )
    comp2 = create_component(store, comp2_data)

    comp3_data = ComponentCreate(
        name="Search Module",
        description="Global search with autocomplete",
        priority="P1",
        status="pending",
        original_bundle_size_kb=120.0,
        target_bundle_size_kb=90.0,
        assigned_team="Search Team",
        rollout_percentage=0,
    )
    comp3 = create_component(store, comp3_data)

    comp4_data = ComponentCreate(
        name="Settings Panel",
        description="User settings and preferences panel",
        priority="P2",
        status="deployed",
        original_bundle_size_kb=95.0,
        target_bundle_size_kb=70.0,
        assigned_team="Platform Team",
        rollout_percentage=90,
    )
    comp4 = create_component(store, comp4_data)

    comp5_data = ComponentCreate(
        name="Notification Center",
        description="Real-time notification system",
        priority="P1",
        status="completed",
        original_bundle_size_kb=65.0,
        target_bundle_size_kb=50.0,
        assigned_team="Core UI Team",
        rollout_percentage=100,
    )
    comp5 = create_component(store, comp5_data)

    # Update some components with additional metrics
    if comp2:
        update_component(store, comp2["id"], ComponentUpdate(
            current_bundle_size_kb=62.5,
            lighthouse_score=92,
            test_coverage_percent=87.5,
        ))

    if comp4:
        update_component(store, comp4["id"], ComponentUpdate(
            current_bundle_size_kb=68.0,
            lighthouse_score=95,
            test_coverage_percent=91.2,
        ))

    if comp5:
        update_component(store, comp5["id"], ComponentUpdate(
            current_bundle_size_kb=48.0,
            lighthouse_score=98,
            test_coverage_percent=95.0,
        ))

    # Create sample quality gates
    if comp2:
        create_quality_gate(store, QualityGateCreate(
            component_id=comp2["id"],
            gate_type="test_coverage",
            score=87.5,
            threshold=80.0,
            passed=True,
            notes="All unit tests passing",
        ))
        create_quality_gate(store, QualityGateCreate(
            component_id=comp2["id"],
            gate_type="accessibility",
            score=95.0,
            threshold=90.0,
            passed=True,
            notes="WCAG 2.1 AA compliant",
        ))
        create_quality_gate(store, QualityGateCreate(
            component_id=comp2["id"],
            gate_type="performance",
            score=72.0,
            threshold=85.0,
            passed=False,
            notes="First contentful paint needs improvement",
        ))

    if comp4:
        create_quality_gate(store, QualityGateCreate(
            component_id=comp4["id"],
            gate_type="functional_parity",
            score=100.0,
            threshold=100.0,
            passed=True,
            notes="All Angular features replicated",
        ))
        create_quality_gate(store, QualityGateCreate(
            component_id=comp4["id"],
            gate_type="e2e_tests",
            score=98.0,
            threshold=95.0,
            passed=True,
            notes="All E2E scenarios covered",
        ))

    if comp5:
        create_quality_gate(store, QualityGateCreate(
            component_id=comp5["id"],
            gate_type="code_review",
            score=100.0,
            threshold=100.0,
            passed=True,
            notes="Approved by 2 senior engineers",
        ))
        create_quality_gate(store, QualityGateCreate(
            component_id=comp5["id"],
            gate_type="security",
            score=100.0,
            threshold=100.0,
            passed=True,
            notes="No vulnerabilities found",
        ))

    # Create sample defects
    if comp1:
        create_defect(store, DefectCreate(
            title="Memory leak in chart rendering",
            description="Charts not properly disposing when unmounting, causing memory growth over time",
            component_id=comp1["id"],
            severity="major",
            status="in_progress",
            reported_by="john.doe@example.com",
            assigned_to="jane.smith@example.com",
        ))

    if comp2:
        create_defect(store, DefectCreate(
            title="Dropdown menu z-index issue",
            description="Navigation dropdown appears behind modal overlays",
            component_id=comp2["id"],
            severity="minor",
            status="open",
            reported_by="qa.team@example.com",
        ))

    if comp4:
        create_defect(store, DefectCreate(
            title="Theme toggle not persisting",
            description="Dark mode preference resets on page refresh",
            component_id=comp4["id"],
            severity="minor",
            status="resolved",
            reported_by="user.feedback@example.com",
            assigned_to="dev.team@example.com",
        ))

    if comp5:
        create_defect(store, DefectCreate(
            title="Notification sound not playing on Safari",
            description="Audio notifications work on Chrome and Firefox but not Safari",
            component_id=comp5["id"],
            severity="trivial",
            status="closed",
            reported_by="support@example.com",
            assigned_to="dev.team@example.com",
        ))