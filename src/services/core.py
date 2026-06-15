import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    WaveCreateRequest, WaveUpdateRequest,
    ComponentCreateRequest, ComponentUpdateRequest,
    QualityGateCreateRequest, QualityGateUpdateRequest,
    TeamMemberCreateRequest, TeamMemberUpdateRequest,
    DefectCreateRequest, DefectUpdateRequest,
    PerformanceMetricCreateRequest,
    TestResultCreateRequest,
    RollbackCreateRequest, RollbackUpdateRequest,
    BudgetAllocationCreateRequest, BudgetAllocationUpdateRequest,
    EscalationCreateRequest, EscalationUpdateRequest,
)


# Dashboard Summary
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    waves = list(store["waves"].values())
    components = list(store["components"].values())
    defects = list(store["defects"].values())
    escalations = list(store["escalations"].values())
    budget_allocations = list(store["budget_allocations"].values())
    performance_metrics = list(store["performance_metrics"].values())
    test_results = list(store["test_results"].values())
    team_members = list(store["team_members"].values())

    total_components = len(components)
    migrated_components = sum(1 for c in components if c.get("status") == "verified")
    migration_percent = (migrated_components / total_components * 100) if total_components > 0 else 0.0

    # Find current wave (first in_progress or lowest not_started)
    in_progress_waves = [w for w in waves if w.get("status") == "in_progress"]
    current_wave = 1
    current_wave_progress = 0.0
    if in_progress_waves:
        current = min(in_progress_waves, key=lambda w: w.get("wave_number", 999))
        current_wave = current.get("wave_number", 1)
        current_wave_progress = current.get("progress_percent", 0.0)
    elif waves:
        not_started = [w for w in waves if w.get("status") == "not_started"]
        if not_started:
            current = min(not_started, key=lambda w: w.get("wave_number", 999))
            current_wave = current.get("wave_number", 1)

    # Performance metrics - get latest values
    bundle_size_kb = 0.0
    bundle_size_target_kb = 500.0
    fcp_seconds = 0.0
    fcp_target_seconds = 1.8
    tti_seconds = 0.0
    tti_target_seconds = 3.5

    bundle_metrics = [m for m in performance_metrics if m.get("metric_type") == "bundle_size"]
    if bundle_metrics:
        latest = max(bundle_metrics, key=lambda m: m.get("recorded_at", datetime.min))
        bundle_size_kb = latest.get("value", 0.0)
        if latest.get("target_value"):
            bundle_size_target_kb = latest.get("target_value")

    fcp_metrics = [m for m in performance_metrics if m.get("metric_type") == "fcp"]
    if fcp_metrics:
        latest = max(fcp_metrics, key=lambda m: m.get("recorded_at", datetime.min))
        fcp_seconds = latest.get("value", 0.0)
        if latest.get("target_value"):
            fcp_target_seconds = latest.get("target_value")

    tti_metrics = [m for m in performance_metrics if m.get("metric_type") == "tti"]
    if tti_metrics:
        latest = max(tti_metrics, key=lambda m: m.get("recorded_at", datetime.min))
        tti_seconds = latest.get("value", 0.0)
        if latest.get("target_value"):
            tti_target_seconds = latest.get("target_value")

    # Test pass rate
    test_pass_rate = 0.0
    test_pass_rate_target = 95.0
    if test_results:
        total_passed = sum(tr.get("passed_tests", 0) for tr in test_results)
        total_tests = sum(tr.get("total_tests", 0) for tr in test_results)
        test_pass_rate = (total_passed / total_tests * 100) if total_tests > 0 else 0.0

    # Technical debt score (simplified - based on blocked/critical components)
    blocked_count = sum(1 for c in components if c.get("status") == "blocked")
    critical_count = sum(1 for c in components if c.get("complexity") == "critical")
    technical_debt_score = min(100, (blocked_count * 10 + critical_count * 5))

    # Team React proficiency average
    active_members = [m for m in team_members if m.get("is_active", True)]
    team_react_proficiency = 0.0
    if active_members:
        team_react_proficiency = sum(m.get("react_proficiency", 0) for m in active_members) / len(active_members)

    # Defects
    open_defects = sum(1 for d in defects if d.get("status") in ["open", "in_progress"])
    critical_defects = sum(1 for d in defects if d.get("severity") == "critical" and d.get("status") in ["open", "in_progress"])

    # Active escalations
    active_escalations = sum(1 for e in escalations if e.get("status") in ["open", "acknowledged"])

    # Budget
    budget_total = sum(b.get("allocated_amount", 0) for b in budget_allocations)
    budget_utilized = sum(b.get("spent_amount", 0) for b in budget_allocations)

    # Days remaining (based on last wave end date)
    days_remaining = 0
    if waves:
        max_end_date = max((w.get("planned_end_date") for w in waves if w.get("planned_end_date")), default=None)
        if max_end_date:
            if isinstance(max_end_date, date):
                days_remaining = (max_end_date - date.today()).days
            else:
                days_remaining = 0

    return {
        "total_components": total_components,
        "migrated_components": migrated_components,
        "migration_percent": round(migration_percent, 2),
        "current_wave": current_wave,
        "current_wave_progress": round(current_wave_progress, 2),
        "bundle_size_kb": round(bundle_size_kb, 2),
        "bundle_size_target_kb": round(bundle_size_target_kb, 2),
        "fcp_seconds": round(fcp_seconds, 2),
        "fcp_target_seconds": round(fcp_target_seconds, 2),
        "tti_seconds": round(tti_seconds, 2),
        "tti_target_seconds": round(tti_target_seconds, 2),
        "test_pass_rate": round(test_pass_rate, 2),
        "test_pass_rate_target": round(test_pass_rate_target, 2),
        "technical_debt_score": round(technical_debt_score, 2),
        "team_react_proficiency": round(team_react_proficiency, 2),
        "open_defects": open_defects,
        "critical_defects": critical_defects,
        "active_escalations": active_escalations,
        "budget_utilized": round(budget_utilized, 2),
        "budget_total": round(budget_total, 2),
        "days_remaining": days_remaining,
    }


# Wave Functions
def create_wave(store: dict[str, Any], data: WaveCreateRequest) -> dict:
    # Validate wave_number uniqueness
    for w in store["waves"].values():
        if w.get("wave_number") == data.wave_number:
            return {"error": f"Wave number {data.wave_number} already exists"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "not_started",
        "actual_start_date": None,
        "actual_end_date": None,
        "migrated_component_count": 0,
        "progress_percent": 0.0,
        "actual_test_pass_rate": None,
        "notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store["waves"][record_id] = record
    return record


def get_waves(store: dict[str, Any], status: str = None, sort_by: str = "wave_number", order: str = "asc") -> dict:
    items = list(store["waves"].values())

    if status:
        items = [i for i in items if i.get("status") == status]

    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    return {"items": items, "total": len(items)}


def get_wave(store: dict[str, Any], wave_id: str) -> Optional[dict]:
    return store["waves"].get(wave_id)


def update_wave(store: dict[str, Any], wave_id: str, data: WaveUpdateRequest) -> Optional[dict]:
    record = store["waves"].get(wave_id)
    if not record:
        return None

    updates = data.model_dump(exclude_unset=True)
    for field, value in updates.items():
        record[field] = value

    # Recompute progress_percent
    target = record.get("target_component_count", 1)
    migrated = record.get("migrated_component_count", 0)
    record["progress_percent"] = round((migrated / target * 100) if target > 0 else 0, 2)

    record["updated_at"] = datetime.utcnow()
    return record


def delete_wave(store: dict[str, Any], wave_id: str) -> bool:
    if wave_id not in store["waves"]:
        return False

    # Cascade delete related entities
    store["components"] = {k: v for k, v in store["components"].items() if v.get("wave_id") != wave_id}
    store["quality_gates"] = {k: v for k, v in store["quality_gates"].items() if v.get("wave_id") != wave_id}
    store["test_results"] = {k: v for k, v in store["test_results"].items() if v.get("wave_id") != wave_id}
    store["performance_metrics"] = {k: v for k, v in store["performance_metrics"].items() if v.get("wave_id") != wave_id}

    del store["waves"][wave_id]
    return True


# Component Functions
def create_component(store: dict[str, Any], data: ComponentCreateRequest) -> dict:
    # Validate wave_id
    if data.wave_id not in store["waves"]:
        return {"error": "Wave not found"}

    # Validate assigned_to_id
    if data.assigned_to_id and data.assigned_to_id not in store["team_members"]:
        return {"error": "Team member not found"}

    # Validate dependencies
    if data.dependencies:
        for dep_id in data.dependencies:
            if dep_id not in store["components"]:
                return {"error": f"Dependency component {dep_id} not found"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    assigned_to_name = None
    if data.assigned_to_id:
        member = store["team_members"].get(data.assigned_to_id)
        if member:
            assigned_to_name = member.get("name")

    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "actual_hours": None,
        "dependencies": data.dependencies or [],
        "assigned_to_name": assigned_to_name,
        "created_at": now,
        "updated_at": now,
    }
    store["components"][record_id] = record
    return record


def get_components(store: dict[str, Any], search: str = None, wave_id: str = None,
                   module: str = None, status: str = None, complexity: str = None,
                   sort_by: str = "name", order: str = "asc",
                   page: int = 1, page_size: int = 20) -> dict:
    items = list(store["components"].values())

    # Enrich with assigned_to_name
    for item in items:
        if item.get("assigned_to_id"):
            member = store["team_members"].get(item["assigned_to_id"])
            item["assigned_to_name"] = member.get("name") if member else None
        else:
            item["assigned_to_name"] = None

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]

    if module:
        items = [i for i in items if i.get("module") == module]

    if status:
        items = [i for i in items if i.get("status") == status]

    if complexity:
        items = [i for i in items if i.get("complexity") == complexity]

    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    record = store["components"].get(component_id)
    if record:
        if record.get("assigned_to_id"):
            member = store["team_members"].get(record["assigned_to_id"])
            record["assigned_to_name"] = member.get("name") if member else None
        else:
            record["assigned_to_name"] = None
    return record


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdateRequest) -> Optional[dict]:
    record = store["components"].get(component_id)
    if not record:
        return None

    updates = data.model_dump(exclude_unset=True)

    # Validate assigned_to_id
    if "assigned_to_id" in updates and updates["assigned_to_id"]:
        if updates["assigned_to_id"] not in store["team_members"]:
            return {"error": "Team member not found"}

    # Validate dependencies
    if "dependencies" in updates and updates["dependencies"]:
        for dep_id in updates["dependencies"]:
            if dep_id not in store["components"]:
                return {"error": f"Dependency component {dep_id} not found"}
            if dep_id == component_id:
                return {"error": "Component cannot depend on itself"}

    old_status = record.get("status")

    for field, value in updates.items():
        record[field] = value

    # Update assigned_to_name
    if record.get("assigned_to_id"):
        member = store["team_members"].get(record["assigned_to_id"])
        record["assigned_to_name"] = member.get("name") if member else None
    else:
        record["assigned_to_name"] = None

    # Update wave migrated count if status changed to verified
    new_status = record.get("status")
    if old_status != "verified" and new_status == "verified":
        wave = store["waves"].get(record.get("wave_id"))
        if wave:
            wave["migrated_component_count"] = wave.get("migrated_component_count", 0) + 1
            target = wave.get("target_component_count", 1)
            wave["progress_percent"] = round((wave["migrated_component_count"] / target * 100), 2)
            wave["updated_at"] = datetime.utcnow()

    record["updated_at"] = datetime.utcnow()
    return record


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    record = store["components"].get(component_id)
    if not record:
        return False

    # Update wave count if was verified
    if record.get("status") == "verified":
        wave = store["waves"].get(record.get("wave_id"))
        if wave:
            wave["migrated_component_count"] = max(0, wave.get("migrated_component_count", 1) - 1)
            target = wave.get("target_component_count", 1)
            wave["progress_percent"] = round((wave["migrated_component_count"] / target * 100), 2)
            wave["updated_at"] = datetime.utcnow()

    del store["components"][component_id]
    return True


# Quality Gate Functions
def create_quality_gate(store: dict[str, Any], data: QualityGateCreateRequest) -> dict:
    if data.wave_id not in store["waves"]:
        return {"error": "Wave not found"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "actual_value": None,
        "evaluated_by_id": None,
        "evaluated_by_name": None,
        "evaluated_at": None,
        "waiver_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    store["quality_gates"][record_id] = record
    return record


def get_quality_gates(store: dict[str, Any], wave_id: str = None, gate_type: str = None,
                      status: str = None, sort_by: str = "created_at", order: str = "desc",
                      page: int = 1, page_size: int = 20) -> dict:
    items = list(store["quality_gates"].values())

    # Enrich with evaluated_by_name
    for item in items:
        if item.get("evaluated_by_id"):
            member = store["team_members"].get(item["evaluated_by_id"])
            item["evaluated_by_name"] = member.get("name") if member else None
        else:
            item["evaluated_by_name"] = None

    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]

    if gate_type:
        items = [i for i in items if i.get("gate_type") == gate_type]

    if status:
        items = [i for i in items if i.get("status") == status]

    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def get_quality_gate(store: dict[str, Any], gate_id: str) -> Optional[dict]:
    record = store["quality_gates"].get(gate_id)
    if record and record.get("evaluated_by_id"):
        member = store["team_members"].get(record["evaluated_by_id"])
        record["evaluated_by_name"] = member.get("name") if member else None
    return record


def update_quality_gate(store: dict[str, Any], gate_id: str, data: QualityGateUpdateRequest) -> Optional[dict]:
    record = store["quality_gates"].get(gate_id)
    if not record:
        return None

    updates = data.model_dump(exclude_unset=True)
    old_status = record.get("status")

    for field, value in updates.items():
        record[field] = value

    # Set evaluated_at when status changes from pending
    new_status = record.get("status")
    if old_status == "pending" and new_status != "pending":
        record["evaluated_at"] = datetime.utcnow()

    # Update evaluated_by_name
    if record.get("evaluated_by_id"):
        member = store["team_members"].get(record["evaluated_by_id"])
        record["evaluated_by_name"] = member.get("name") if member else None

    record["updated_at"] = datetime.utcnow()
    return record


def delete_quality_gate(store: dict[str, Any], gate_id: str) -> bool:
    if gate_id not in store["quality_gates"]:
        return False
    del store["quality_gates"][gate_id]
    return True


# Team Member Functions
def create_team_member(store: dict[str, Any], data: TeamMemberCreateRequest) -> dict:
    # Check email uniqueness
    for m in store["team_members"].values():
        if m.get("email") == data.email:
            return {"error": "Email already exists"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "is_active": True,
        "assigned_component_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["team_members"][record_id] = record
    return record


def _compute_assigned_count(store: dict[str, Any], member_id: str) -> int:
    return sum(1 for c in store["components"].values() if c.get("assigned_to_id") == member_id)


def get_team_members(store: dict[str, Any], search: str = None, role: str = None,
                     sort_by: str = "name", order: str = "asc",
                     page: int = 1, page_size: int = 20) -> dict:
    items = list(store["team_members"].values())

    # Compute assigned_component_count
    for item in items:
        item["assigned_component_count"] = _compute_assigned_count(store, item["id"])

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or search_lower in str(i.get("email", "")).lower()]

    if role:
        items = [i for i in items if i.get("role") == role]

    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def get_team_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    record = store["team_members"].get(member_id)
    if record:
        record["assigned_component_count"] = _compute_assigned_count(store, member_id)
    return record


def update_team_member(store: dict[str, Any], member_id: str, data: TeamMemberUpdateRequest) -> Optional[dict]:
    record = store["team_members"].get(member_id)
    if not record:
        return None

    updates = data.model_dump(exclude_unset=True)
    for field, value in updates.items():
        record[field] = value

    record["assigned_component_count"] = _compute_assigned_count(store, member_id)
    record["updated_at"] = datetime.utcnow()
    return record


def delete_team_member(store: dict[str, Any], member_id: str) -> bool:
    record = store["team_members"].get(member_id)
    if not record:
        return False
    # Soft delete
    record["is_active"] = False
    record["updated_at"] = datetime.utcnow()
    return True


# Defect Functions
def _next_defect_number(store: dict[str, Any]) -> str:
    count = len(store["defects"])
    return f"DEF-{count + 1:03d}"


def create_defect(store: dict[str, Any], data: DefectCreateRequest) -> dict:
    # Validate references
    if data.component_id and data.component_id not in store["components"]:
        return {"error": "Component not found"}
    if data.wave_id and data.wave_id not in store["waves"]:
        return {"error": "Wave not found"}
    if data.assigned_to_id and data.assigned_to_id not in store["team_members"]:
        return {"error": "Assigned team member not found"}
    if data.reported_by_id and data.reported_by_id not in store["team_members"]:
        return {"error": "Reporter team member not found"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    component_name = None
    if data.component_id:
        comp = store["components"].get(data.component_id)
        component_name = comp.get("name") if comp else None

    assigned_to_name = None
    if data.assigned_to_id:
        member = store["team_members"].get(data.assigned_to_id)
        assigned_to_name = member.get("name") if member else None

    reported_by_name = None
    if data.reported_by_id:
        member = store["team_members"].get(data.reported_by_id)
        reported_by_name = member.get("name") if member else None

    record = {
        "id": record_id,
        "defect_number": _next_defect_number(store),
        **data.model_dump(),
        "component_name": component_name,
        "assigned_to_name": assigned_to_name,
        "reported_by_name": reported_by_name,
        "status": "open",
        "resolution": None,
        "resolved_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["defects"][record_id] = record
    return record


def get_defects(store: dict[str, Any], search: str = None, component_id: str = None,
                wave_id: str = None, severity: str = None, status: str = None,
                sort_by: str = "created_at", order: str = "desc",
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store["defects"].values())

    # Enrich names
    for item in items:
        if item.get("component_id"):
            comp = store["components"].get(item["component_id"])
            item["component_name"] = comp.get("name") if comp else None
        if item.get("assigned_to_id"):
            member = store["team_members"].get(item["assigned_to_id"])
            item["assigned_to_name"] = member.get("name") if member else None
        if item.get("reported_by_id"):
            member = store["team_members"].get(item["reported_by_id"])
            item["reported_by_name"] = member.get("name") if member else None

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]

    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]

    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]

    if severity:
        items = [i for i in items if i.get("severity") == severity]

    if status:
        items = [i for i in items if i.get("status") == status]

    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def get_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    record = store["defects"].get(defect_id)
    if record:
        if record.get("component_id"):
            comp = store["components"].get(record["component_id"])
            record["component_name"] = comp.get("name") if comp else None
        if record.get("assigned_to_id"):
            member = store["team_members"].get(record["assigned_to_id"])
            record["assigned_to_name"] = member.get("name") if member else None
        if record.get("reported_by_id"):
            member = store["team_members"].get(record["reported_by_id"])
            record["reported_by_name"] = member.get("name") if member else None
    return record


def update_defect(store: dict[str, Any], defect_id: str, data: DefectUpdateRequest) -> Optional[dict]:
    record = store["defects"].get(defect_id)
    if not record:
        return None

    updates = data.model_dump(exclude_unset=True)
    old_status = record.get("status")

    if "assigned_to_id" in updates and updates["assigned_to_id"]:
        if updates["assigned_to_id"] not in store["team_members"]:
            return {"error": "Team member not found"}

    for field, value in updates.items():
        record[field] = value

    # Set resolved_at on first transition to resolved/closed
    new_status = record.get("status")
    if old_status not in ["resolved", "closed"] and new_status in ["resolved", "closed"]:
        if not record.get("resolved_at"):
            record["resolved_at"] = datetime.utcnow()

    # Update names
    if record.get("assigned_to_id"):
        member = store["team_members"].get(record["assigned_to_id"])
        record["assigned_to_name"] = member.get("name") if member else None

    record["updated_at"] = datetime.utcnow()
    return record


def delete_defect(store: dict[str, Any], defect_id: str) -> bool:
    if defect_id not in store["defects"]:
        return False
    del store["defects"][defect_id]
    return True


# Performance Metric Functions
def _compute_is_target_met(metric_type: str, value: float, target_value: Optional[float]) -> bool:
    if target_value is None:
        return True
    # Lower is better for most metrics except throughput
    if metric_type == "event_bus_throughput":
        return value >= target_value
    else:
        return value <= target_value


def create_performance_metric(store: dict[str, Any], data: PerformanceMetricCreateRequest) -> dict:
    if data.wave_id and data.wave_id not in store["waves"]:
        return {"error": "Wave not found"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    is_target_met = _compute_is_target_met(data.metric_type, data.value, data.target_value)

    record = {
        "id": record_id,
        **data.model_dump(),
        "is_target_met": is_target_met,
        "created_at": now,
    }
    store["performance_metrics"][record_id] = record
    return record


def get_performance_metrics(store: dict[str, Any], wave_id: str = None, metric_type: str = None,
                            sort_by: str = "recorded_at", order: str = "desc",
                            page: int = 1, page_size: int = 20) -> dict:
    items = list(store["performance_metrics"].values())

    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]

    if metric_type:
        items = [i for i in items if i.get("metric_type") == metric_type]

    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def get_performance_metric(store: dict[str, Any], metric_id: str) -> Optional[dict]:
    return store["performance_metrics"].get(metric_id)


def delete_performance_metric(store: dict[str, Any], metric_id: str) -> bool:
    if metric_id not in store["performance_metrics"]:
        return False
    del store["performance_metrics"][metric_id]
    return True


# Test Result Functions
def create_test_result(store: dict[str, Any], data: TestResultCreateRequest) -> dict:
    if data.wave_id and data.wave_id not in store["waves"]:
        return {"error": "Wave not found"}
    if data.component_id and data.component_id not in store["components"]:
        return {"error": "Component not found"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    total = data.total_tests if data.total_tests > 0 else 1
    pass_rate = round((data.passed_tests / total * 100), 2)
    status = "passed" if data.failed_tests == 0 else "failed"
    if data.total_tests == data.skipped_tests:
        status = "skipped"

    component_name = None
    if data.component_id:
        comp = store["components"].get(data.component_id)
        component_name = comp.get("name") if comp else None

    record = {
        "id": record_id,
        **data.model_dump(),
        "component_name": component_name,
        "pass_rate": pass_rate,
        "status": status,
        "created_at": now,
    }
    store["test_results"][record_id] = record
    return record


def get_test_results(store: dict[str, Any], wave_id: str = None, component_id: str = None,
                     test_type: str = None, status: str = None,
                     sort_by: str = "executed_at", order: str = "desc",
                     page: int = 1, page_size: int = 20) -> dict:
    items = list(store["test_results"].values())

    # Enrich component_name
    for item in items:
        if item.get("component_id"):
            comp = store["components"].get(item["component_id"])
            item["component_name"] = comp.get("name") if comp else None

    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]

    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]

    if test_type:
        items = [i for i in items if i.get("test_type") == test_type]

    if status:
        items = [i for i in items if i.get("status") == status]

    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def get_test_result(store: dict[str, Any], result_id: str) -> Optional[dict]:
    record = store["test_results"].get(result_id)
    if record and record.get("component_id"):
        comp = store["components"].get(record["component_id"])
        record["component_name"] = comp.get("name") if comp else None
    return record


def delete_test_result(store: dict[str, Any], result_id: str) -> bool:
    if result_id not in store["test_results"]:
        return False
    del store["test_results"][result_id]
    return True


# Rollback Functions
def create_rollback(store: dict[str, Any], data: RollbackCreateRequest) -> dict:
    if data.wave_id not in store["waves"]:
        return {"error": "Wave not found"}
    if data.component_id and data.component_id not in store["components"]:
        return {"error": "Component not found"}
    if data.initiated_by_id not in store["team_members"]:
        return {"error": "Initiator team member not found"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    component_name = None
    if data.component_id:
        comp = store["components"].get(data.component_id)
        component_name = comp.get("name") if comp else None

    member = store["team_members"].get(data.initiated_by_id)
    initiated_by_name = member.get("name") if member else ""

    record = {
        "id": record_id,
        **data.model_dump(),
        "component_name": component_name,
        "initiated_by_name": initiated_by_name,
        "status": "initiated",
        "initiated_at": now,
        "completed_at": None,
        "duration_minutes": None,
        "created_at": now,
        "updated_at": now,
    }
    store["rollbacks"][record_id] = record
    return record


def get_rollbacks(store: dict[str, Any], wave_id: str = None, component_id: str = None,
                  status: str = None, sort_by: str = "initiated_at", order: str = "desc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store["rollbacks"].values())

    # Enrich names
    for item in items:
        if item.get("component_id"):
            comp = store["components"].get(item["component_id"])
            item["component_name"] = comp.get("name") if comp else None
        if item.get("initiated_by_id"):
            member = store["team_members"].get(item["initiated_by_id"])
            item["initiated_by_name"] = member.get("name") if member else ""

    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]

    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]

    if status:
        items = [i for i in items if i.get("status") == status]

    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def get_rollback(store: dict[str, Any], rollback_id: str) -> Optional[dict]:
    record = store["rollbacks"].get(rollback_id)
    if record:
        if record.get("component_id"):
            comp = store["components"].get(record["component_id"])
            record["component_name"] = comp.get("name") if comp else None
        if record.get("initiated_by_id"):
            member = store["team_members"].get(record["initiated_by_id"])
            record["initiated_by_name"] = member.get("name") if member else ""
    return record


def update_rollback(store: dict[str, Any], rollback_id: str, data: RollbackUpdateRequest) -> Optional[dict]:
    record = store["rollbacks"].get(rollback_id)
    if not record:
        return None

    updates = data.model_dump(exclude_unset=True)
    old_status = record.get("status")

    for field, value in updates.items():
        record[field] = value

    new_status = record.get("status")
    if old_status not in ["completed", "failed"] and new_status in ["completed", "failed"]:
        record["completed_at"] = datetime.utcnow()
        initiated_at = record.get("initiated_at")
        if initiated_at and record["completed_at"]:
            delta = record["completed_at"] - initiated_at
            record["duration_minutes"] = round(delta.total_seconds() / 60, 2)

    record["updated_at"] = datetime.utcnow()
    return record


# Budget Allocation Functions
def create_budget_allocation(store: dict[str, Any], data: BudgetAllocationCreateRequest) -> dict:
    if data.wave_id and data.wave_id not in store["waves"]:
        return {"error": "Wave not found"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    allocated = data.allocated_amount
    spent = 0.0
    remaining = allocated - spent
    utilization = 0.0

    record = {
        "id": record_id,
        **data.model_dump(),
        "spent_amount": spent,
        "remaining_amount": remaining,
        "utilization_percent": utilization,
        "created_at": now,
        "updated_at": now,
    }
    store["budget_allocations"][record_id] = record
    return record


def get_budget_allocations(store: dict[str, Any], wave_id: str = None, category: str = None,
                           sort_by: str = "created_at", order: str = "desc",
                           page: int = 1, page_size: int = 20) -> dict:
    items = list(store["budget_allocations"].values())

    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]

    if category:
        items = [i for i in items if i.get("category") == category]

    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def get_budget_allocation(store: dict[str, Any], allocation_id: str) -> Optional[dict]:
    return store["budget_allocations"].get(allocation_id)


def update_budget_allocation(store: dict[str, Any], allocation_id: str, data: BudgetAllocationUpdateRequest) -> Optional[dict]:
    record = store["budget_allocations"].get(allocation_id)
    if not record:
        return None

    updates = data.model_dump(exclude_unset=True)
    for field, value in updates.items():
        record[field] = value

    # Recompute derived fields
    allocated = record.get("allocated_amount", 0)
    spent = record.get("spent_amount", 0)
    record["remaining_amount"] = allocated - spent
    record["utilization_percent"] = round((spent / allocated * 100), 2) if allocated > 0 else 0

    record["updated_at"] = datetime.utcnow()
    return record


def delete_budget_allocation(store: dict[str, Any], allocation_id: str) -> bool:
    if allocation_id not in store["budget_allocations"]:
        return False
    del store["budget_allocations"][allocation_id]
    return True


# Escalation Functions
def _next_escalation_number(store: dict[str, Any]) -> str:
    count = len(store["escalations"])
    return f"ESC-{count + 1:03d}"


def create_escalation(store: dict[str, Any], data: EscalationCreateRequest) -> dict:
    if data.wave_id and data.wave_id not in store["waves"]:
        return {"error": "Wave not found"}
    if data.raised_by_id not in store["team_members"]:
        return {"error": "Raiser team member not found"}
    if data.assigned_to_id and data.assigned_to_id not in store["team_members"]:
        return {"error": "Assigned team member not found"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    raised_by = store["team_members"].get(data.raised_by_id)
    raised_by_name = raised_by.get("name") if raised_by else ""

    assigned_to_name = None
    if data.assigned_to_id:
        assigned_to = store["team_members"].get(data.assigned_to_id)
        assigned_to_name = assigned_to.get("name") if assigned_to else None

    record = {
        "id": record_id,
        "escalation_number": _next_escalation_number(store),
        **data.model_dump(),
        "raised_by_name": raised_by_name,
        "assigned_to_name": assigned_to_name,
        "status": "open",
        "resolution": None,
        "resolved_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["escalations"][record_id] = record
    return record


def get_escalations(store: dict[str, Any], wave_id: str = None, escalation_type: str = None,
                    status: str = None, sort_by: str = "created_at", order: str = "desc",
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store["escalations"].values())

    # Enrich names
    for item in items:
        if item.get("raised_by_id"):
            member = store["team_members"].get(item["raised_by_id"])
            item["raised_by_name"] = member.get("name") if member else ""
        if item.get("assigned_to_id"):
            member = store["team_members"].get(item["assigned_to_id"])
            item["assigned_to_name"] = member.get("name") if member else None

    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]

    if escalation_type:
        items = [i for i in items if i.get("escalation_type") == escalation_type]

    if status:
        items = [i for i in items if i.get("status") == status]

    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def get_escalation(store: dict[str, Any], escalation_id: str) -> Optional[dict]:
    record = store["escalations"].get(escalation_id)
    if record:
        if record.get("raised_by_id"):
            member = store["team_members"].get(record["raised_by_id"])
            record["raised_by_name"] = member.get("name") if member else ""
        if record.get("assigned_to_id"):
            member = store["team_members"].get(record["assigned_to_id"])
            record["assigned_to_name"] = member.get("name") if member else None
    return record


def update_escalation(store: dict[str, Any], escalation_id: str, data: EscalationUpdateRequest) -> Optional[dict]:
    record = store["escalations"].get(escalation_id)
    if not record:
        return None

    updates = data.model_dump(exclude_unset=True)
    old_status = record.get("status")

    if "assigned_to_id" in updates and updates["assigned_to_id"]:
        if updates["assigned_to_id"] not in store["team_members"]:
            return {"error": "Team member not found"}

    for field, value in updates.items():
        record[field] = value

    new_status = record.get("status")
    if old_status not in ["resolved", "closed"] and new_status in ["resolved", "closed"]:
        if not record.get("resolved_at"):
            record["resolved_at"] = datetime.utcnow()

    # Update assigned_to_name
    if record.get("assigned_to_id"):
        member = store["team_members"].get(record["assigned_to_id"])
        record["assigned_to_name"] = member.get("name") if member else None

    record["updated_at"] = datetime.utcnow()
    return record


def delete_escalation(store: dict[str, Any], escalation_id: str) -> bool:
    if escalation_id not in store["escalations"]:
        return False
    del store["escalations"][escalation_id]
    return True


# Seed Data
def seed_data() -> None:
    from src.database import get_store
    store = get_store()

    if store["waves"]:
        return

    # Create team members first
    from src.schemas import TeamMemberCreateRequest
    members_data = [
        TeamMemberCreateRequest(
            name="Sarah Chen", email="sarah.chen@company.com", role="migration_director",
            react_proficiency=4.5, angular_proficiency=4.0, availability_percent=100,
            notes="Leading the migration initiative"
        ),
        TeamMemberCreateRequest(
            name="Michael Torres", email="michael.torres@company.com", role="react_platform_lead",
            react_proficiency=5.0, angular_proficiency=3.5, availability_percent=100,
            notes="React architecture expert"
        ),
        TeamMemberCreateRequest(
            name="Emily Watson", email="emily.watson@company.com", role="angular_sme",
            react_proficiency=3.0, angular_proficiency=5.0, availability_percent=80,
            notes="Deep knowledge of legacy Angular codebase"
        ),
        TeamMemberCreateRequest(
            name="David Kim", email="david.kim@company.com", role="qa_lead",
            react_proficiency=3.5, angular_proficiency=4.0, availability_percent=100,
            notes="Responsible for test strategy"
        ),
        TeamMemberCreateRequest(
            name="Alex Rivera", email="alex.rivera@company.com", role="migration_engineer",
            react_proficiency=4.0, angular_proficiency=3.5, availability_percent=100,
            notes="Core migration team member"
        ),
    ]

    member_ids = []
    for m_data in members_data:
        result = create_team_member(store, m_data)
        member_ids.append(result["id"])

    # Create waves
    from src.schemas import WaveCreateRequest
    today = date.today()
    waves_data = [
        WaveCreateRequest(
            wave_number=1, name="Settings Module Migration", module_name="settings",
            description="Migrate all settings-related components",
            planned_start_date=today - timedelta(days=60),
            planned_end_date=today - timedelta(days=30),
            target_component_count=15, target_test_pass_rate=95.0
        ),
        WaveCreateRequest(
            wave_number=2, name="Search Module Migration", module_name="search",
            description="Migrate search functionality and related components",
            planned_start_date=today - timedelta(days=30),
            planned_end_date=today + timedelta(days=15),
            target_component_count=20, target_test_pass_rate=95.0
        ),
        WaveCreateRequest(
            wave_number=3, name="Dashboard Module Migration", module_name="dashboard",
            description="Migrate main dashboard components",
            planned_start_date=today + timedelta(days=15),
            planned_end_date=today + timedelta(days=60),
            target_component_count=25, target_test_pass_rate=95.0
        ),
        WaveCreateRequest(
            wave_number=4, name="Reports Module Migration", module_name="reports",
            description="Migrate reporting and analytics components",
            planned_start_date=today + timedelta(days=60),
            planned_end_date=today + timedelta(days=105),
            target_component_count=18, target_test_pass_rate=95.0
        ),
    ]

    wave_ids = []
    for w_data in waves_data:
        result = create_wave(store, w_data)
        wave_ids.append(result["id"])

    # Update wave 1 as completed
    from src.schemas import WaveUpdateRequest
    update_wave(store, wave_ids[0], WaveUpdateRequest(
        status="completed",
        actual_start_date=today - timedelta(days=60),
        actual_end_date=today - timedelta(days=32),
        migrated_component_count=15,
        actual_test_pass_rate=96.5,
        notes="Completed ahead of schedule"
    ))

    # Update wave 2 as in progress
    update_wave(store, wave_ids[1], WaveUpdateRequest(
        status="in_progress",
        actual_start_date=today - timedelta(days=28),
        migrated_component_count=12,
        actual_test_pass_rate=94.2
    ))

    # Create components
    from src.schemas import ComponentCreateRequest
    components_data = [
        ComponentCreateRequest(
            wave_id=wave_ids[1], name="SearchBar", angular_path="src/app/search/search-bar.component.ts",
            react_path="src/components/search/SearchBar.tsx", module="search", complexity="medium",
            estimated_hours=16, assigned_to_id=member_ids[4], has_websocket=False, has_redux_bridge=True
        ),
        ComponentCreateRequest(
            wave_id=wave_ids[1], name="SearchResults", angular_path="src/app/search/search-results.component.ts",
            react_path="src/components/search/SearchResults.tsx", module="search", complexity="high",
            estimated_hours=24, assigned_to_id=member_ids[4], has_websocket=True, has_redux_bridge=True
        ),
        ComponentCreateRequest(
            wave_id=wave_ids[1], name="SearchFilters", angular_path="src/app/search/filters.component.ts",
            module="search", complexity="medium", estimated_hours=12, assigned_to_id=member_ids[1]
        ),
        ComponentCreateRequest(
            wave_id=wave_ids[2], name="DashboardMain", angular_path="src/app/dashboard/main.component.ts",
            module="dashboard", complexity="critical", estimated_hours=40, has_websocket=True, has_redux_bridge=True
        ),
        ComponentCreateRequest(
            wave_id=wave_ids[2], name="DashboardWidgets", angular_path="src/app/dashboard/widgets.component.ts",
            module="dashboard", complexity="high", estimated_hours=32, has_redux_bridge=True
        ),
    ]

    component_ids = []
    for c_data in components_data:
        result = create_component(store, c_data)
        component_ids.append(result["id"])

    # Update component statuses
    from src.schemas import ComponentUpdateRequest
    update_component(store, component_ids[0], ComponentUpdateRequest(status="verified", actual_hours=14))
    update_component(store, component_ids[1], ComponentUpdateRequest(status="testing", actual_hours=22))
    update_component(store, component_ids[2], ComponentUpdateRequest(status="in_progress", actual_hours=6))

    # Create quality gates
    from src.schemas import QualityGateCreateRequest
    quality_gates_data = [
        QualityGateCreateRequest(
            wave_id=wave_ids[1], gate_type="test_coverage", threshold_value=90.0,
            notes="Minimum test coverage requirement"
        ),
        QualityGateCreateRequest(
            wave_id=wave_ids[1], gate_type="performance", threshold_value=3.5,
            notes="TTI must be under 3.5 seconds"
        ),
        QualityGateCreateRequest(
            wave_id=wave_ids[1], gate_type="security", threshold_value=0,
            notes="Zero critical security vulnerabilities"
        ),
    ]

    gate_ids = []
    for g_data in quality_gates_data:
        result = create_quality_gate(store, g_data)
        gate_ids.append(result["id"])

    # Update quality gate statuses
    from src.schemas import QualityGateUpdateRequest
    update_quality_gate(store, gate_ids[0], QualityGateUpdateRequest(
        status="passed", actual_value=92.5, evaluated_by_id=member_ids[3]
    ))

    # Create defects
    from src.schemas import DefectCreateRequest
    defects_data = [
        DefectCreateRequest(
            component_id=component_ids[1], wave_id=wave_ids[1],
            title="SearchResults pagination breaks with large datasets",
            description="When search returns more than 1000 results, pagination component throws error",
            severity="high", assigned_to_id=member_ids[4], reported_by_id=member_ids[3]
        ),
        DefectCreateRequest(
            wave_id=wave_ids[1],
            title="Memory leak in search autocomplete",
            description="Memory usage increases continuously when using autocomplete feature",
            severity="critical", assigned_to_id=member_ids[1], reported_by_id=member_ids[2]
        ),
        DefectCreateRequest(
            component_id=component_ids[0], wave_id=wave_ids[1],
            title="SearchBar accessibility issues",
            description="Screen reader does not announce search suggestions properly",
            severity="medium", reported_by_id=member_ids[3]
        ),
    ]

    for d_data in defects_data:
        create_defect(store, d_data)

    # Create performance metrics
    from src.schemas import PerformanceMetricCreateRequest
    metrics_data = [
        PerformanceMetricCreateRequest(
            wave_id=wave_ids[1], metric_type="bundle_size", value=485.5, unit="KB",
            target_value=500.0, recorded_at=datetime.utcnow() - timedelta(days=1)
        ),
        PerformanceMetricCreateRequest(
            wave_id=wave_ids[1], metric_type="fcp", value=1.6, unit="seconds",
            target_value=1.8, recorded_at=datetime.utcnow() - timedelta(days=1)
        ),
        PerformanceMetricCreateRequest(
            wave_id=wave_ids[1], metric_type="tti", value=3.2, unit="seconds",
            target_value=3.5, recorded_at=datetime.utcnow() - timedelta(days=1)
        ),
        PerformanceMetricCreateRequest(
            metric_type="memory_usage", value=128.5, unit="MB",
            target_value=150.0, recorded_at=datetime.utcnow()
        ),
    ]

    for m_data in metrics_data:
        create_performance_metric(store, m_data)

    # Create test results
    from src.schemas import TestResultCreateRequest
    test_results_data = [
        TestResultCreateRequest(
            wave_id=wave_ids[1], component_id=component_ids[0], test_type="unit",
            test_suite_name="SearchBar Unit Tests", total_tests=45, passed_tests=44,
            failed_tests=1, skipped_tests=0, duration_seconds=12.5,
            executed_at=datetime.utcnow() - timedelta(hours=2),
            failure_summary="testSearchClearButton: Expected button to be visible"
        ),
        TestResultCreateRequest(
            wave_id=wave_ids[1], test_type="integration",
            test_suite_name="Search Module Integration", total_tests=28, passed_tests=26,
            failed_tests=2, skipped_tests=0, duration_seconds=45.2,
            executed_at=datetime.utcnow() - timedelta(hours=1)
        ),
        TestResultCreateRequest(
            wave_id=wave_ids[1], test_type="e2e",
            test_suite_name="Search E2E Flow", total_tests=15, passed_tests=15,
            failed_tests=0, skipped_tests=0, duration_seconds=120.8,
            executed_at=datetime.utcnow()
        ),
    ]

    for t_data in test_results_data:
        create_test_result(store, t_data)

    # Create budget allocations
    from src.schemas import BudgetAllocationCreateRequest
    budget_data = [
        BudgetAllocationCreateRequest(
            wave_id=wave_ids[1], category="personnel",
            description="Developer salaries for Wave 2", allocated_amount=150000.0
        ),
        BudgetAllocationCreateRequest(
            category="infrastructure",
            description="Cloud infrastructure and CI/CD", allocated_amount=25000.0
        ),
        BudgetAllocationCreateRequest(
            category="tools",
            description="Development tools and licenses", allocated_amount=10000.0
        ),
        BudgetAllocationCreateRequest(
            category="training",
            description="React training for team", allocated_amount=15000.0
        ),
    ]

    budget_ids = []
    for b_data in budget_data:
        result = create_budget_allocation(store, b_data)
        budget_ids.append(result["id"])

    # Update budget spent amounts
    from src.schemas import BudgetAllocationUpdateRequest
    update_budget_allocation(store, budget_ids[0], BudgetAllocationUpdateRequest(spent_amount=85000.0))
    update_budget_allocation(store, budget_ids[1], BudgetAllocationUpdateRequest(spent_amount=18500.0))
    update_budget_allocation(store, budget_ids[2], BudgetAllocationUpdateRequest(spent_amount=8200.0))
    update_budget_allocation(store, budget_ids[3], BudgetAllocationUpdateRequest(spent_amount=12000.0))

    # Create escalations
    from src.schemas import EscalationCreateRequest
    escalations_data = [
        EscalationCreateRequest(
            wave_id=wave_ids[1], escalation_type="critical_defect",
            title="Critical memory leak affecting production",
            description="Memory leak in search autocomplete is causing browser crashes for users",
            threshold_breached="Zero critical defects in production",
            actual_value="1 critical defect", raised_by_id=member_ids[3],
            assigned_to_id=member_ids[0]
        ),
        EscalationCreateRequest(
            wave_id=wave_ids[1], escalation_type="timeline",
            title="Wave 2 at risk of delay",
            description="Current velocity suggests wave completion may be delayed by 1 week",
            threshold_breached="On-time delivery",
            actual_value="7 days behind schedule", raised_by_id=member_ids[0]
        ),
    ]

    for e_data in escalations_data:
        create_escalation(store, e_data)