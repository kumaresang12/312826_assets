import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    WorkOrderCreate, WorkOrderUpdate,
    StationSignoffCreate, StationSignoffUpdate,
    QualityCheckCreate, QualityCheckUpdate,
    MaterialIssueCreate, MaterialIssueUpdate,
    DefectCodeCreate, DefectCodeUpdate
)


# --- Work Order Functions ---

def _compute_progress(wo: dict) -> float:
    if wo["quantity_ordered"] <= 0:
        return 0.0
    return round((wo["quantity_produced"] / wo["quantity_ordered"]) * 100, 2)


def _enrich_work_order(wo: dict) -> dict:
    return {**wo, "progress_percent": _compute_progress(wo)}


def create_work_order(store: dict[str, Any], data: WorkOrderCreate) -> dict:
    # Check wo_number uniqueness
    for existing in store["work_orders"].values():
        if existing["wo_number"] == data.wo_number:
            return {"error": f"Work order number '{data.wo_number}' already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "quantity_produced": 0,
        "quantity_scrapped": 0,
        "status": "Queued",
        "actual_start": None,
        "actual_end": None,
        "supervisor_id": None,
        "hold_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    store["work_orders"][record_id] = record
    return _enrich_work_order(record)


def get_work_orders(
    store: dict[str, Any],
    status: Optional[str] = None,
    priority: Optional[int] = None,
    line_id: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "priority",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["work_orders"].values())
    
    if status:
        items = [i for i in items if i.get("status") == status]
    if priority is not None:
        items = [i for i in items if i.get("priority") == priority]
    if line_id:
        items = [i for i in items if i.get("line_id") == line_id]
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("wo_number", "")).lower() or
            search_lower in str(i.get("part_number", "")).lower() or
            search_lower in str(i.get("part_description", "")).lower()
        )]
    
    reverse = (order == "desc")
    
    def get_sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else 0
        return val
    
    items.sort(key=get_sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_enrich_work_order(i) for i in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_work_order(store: dict[str, Any], work_order_id: str) -> Optional[dict]:
    wo = store["work_orders"].get(work_order_id)
    if wo:
        return _enrich_work_order(wo)
    return None


def update_work_order(store: dict[str, Any], work_order_id: str, data: WorkOrderUpdate) -> Optional[dict]:
    record = store["work_orders"].get(work_order_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_work_order(record)


def delete_work_order(store: dict[str, Any], work_order_id: str) -> bool:
    if work_order_id not in store["work_orders"]:
        return False
    
    # Cascade delete station signoffs
    signoff_ids = [s_id for s_id, s in store["station_signoffs"].items() if s["work_order_id"] == work_order_id]
    for s_id in signoff_ids:
        del store["station_signoffs"][s_id]
    
    # Cascade delete quality checks
    qc_ids = [q_id for q_id, q in store["quality_checks"].items() if q["work_order_id"] == work_order_id]
    for q_id in qc_ids:
        del store["quality_checks"][q_id]
    
    # Cascade delete material issues
    mi_ids = [m_id for m_id, m in store["material_issues"].items() if m["work_order_id"] == work_order_id]
    for m_id in mi_ids:
        del store["material_issues"][m_id]
    
    del store["work_orders"][work_order_id]
    return True


def start_work_order(store: dict[str, Any], work_order_id: str, operator_id: str) -> dict:
    record = store["work_orders"].get(work_order_id)
    if not record:
        return {"error": "Work order not found", "code": 404}
    if record["status"] != "Queued":
        return {"error": f"Cannot start work order with status '{record['status']}'. Must be 'Queued'."}
    
    record["status"] = "Active"
    record["actual_start"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    return _enrich_work_order(record)


def complete_work_order(
    store: dict[str, Any],
    work_order_id: str,
    operator_id: str,
    quantity_good: int,
    quantity_scrap: int
) -> dict:
    record = store["work_orders"].get(work_order_id)
    if not record:
        return {"error": "Work order not found", "code": 404}
    if record["status"] != "Active":
        return {"error": f"Cannot complete work order with status '{record['status']}'. Must be 'Active'."}
    
    record["status"] = "Complete"
    record["actual_end"] = datetime.utcnow()
    record["quantity_produced"] = quantity_good
    record["quantity_scrapped"] = quantity_scrap
    record["updated_at"] = datetime.utcnow()
    return _enrich_work_order(record)


def hold_work_order(store: dict[str, Any], work_order_id: str, supervisor_id: str, hold_reason: str) -> dict:
    record = store["work_orders"].get(work_order_id)
    if not record:
        return {"error": "Work order not found", "code": 404}
    if record["status"] != "Active":
        return {"error": f"Cannot hold work order with status '{record['status']}'. Must be 'Active'."}
    
    record["status"] = "On Hold"
    record["supervisor_id"] = supervisor_id
    record["hold_reason"] = hold_reason
    record["updated_at"] = datetime.utcnow()
    return _enrich_work_order(record)


def resume_work_order(store: dict[str, Any], work_order_id: str, supervisor_id: str) -> dict:
    record = store["work_orders"].get(work_order_id)
    if not record:
        return {"error": "Work order not found", "code": 404}
    if record["status"] != "On Hold":
        return {"error": f"Cannot resume work order with status '{record['status']}'. Must be 'On Hold'."}
    
    record["status"] = "Active"
    record["hold_reason"] = None
    record["updated_at"] = datetime.utcnow()
    return _enrich_work_order(record)


# --- Station Signoff Functions ---

def _enrich_station_signoff(store: dict[str, Any], signoff: dict) -> dict:
    wo = store["work_orders"].get(signoff["work_order_id"], {})
    return {**signoff, "wo_number": wo.get("wo_number", "")}


def create_station_signoff(store: dict[str, Any], data: StationSignoffCreate) -> dict:
    wo = store["work_orders"].get(data.work_order_id)
    if not wo:
        return {"error": "Work order not found", "code": 404}
    if wo["status"] != "Active":
        return {"error": f"Cannot create signoff for work order with status '{wo['status']}'. Must be 'Active'."}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "timestamp": now,
        "status": "Complete",
        "created_at": now,
        "updated_at": now,
    }
    store["station_signoffs"][record_id] = record
    return _enrich_station_signoff(store, record)


def get_station_signoffs(
    store: dict[str, Any],
    work_order_id: Optional[str] = None,
    station_id: Optional[str] = None,
    operator_id: Optional[str] = None,
    status: Optional[str] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["station_signoffs"].values())
    
    if work_order_id:
        items = [i for i in items if i.get("work_order_id") == work_order_id]
    if station_id:
        items = [i for i in items if i.get("station_id") == station_id]
    if operator_id:
        items = [i for i in items if i.get("operator_id") == operator_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_enrich_station_signoff(store, i) for i in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_station_signoff(store: dict[str, Any], signoff_id: str) -> Optional[dict]:
    signoff = store["station_signoffs"].get(signoff_id)
    if signoff:
        return _enrich_station_signoff(store, signoff)
    return None


def update_station_signoff(store: dict[str, Any], signoff_id: str, data: StationSignoffUpdate) -> Optional[dict]:
    record = store["station_signoffs"].get(signoff_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_station_signoff(store, record)


def delete_station_signoff(store: dict[str, Any], signoff_id: str) -> bool:
    if signoff_id not in store["station_signoffs"]:
        return False
    del store["station_signoffs"][signoff_id]
    return True


# --- Quality Check Functions ---

def _enrich_quality_check(store: dict[str, Any], qc: dict) -> dict:
    wo = store["work_orders"].get(qc["work_order_id"], {})
    defect_code = None
    defect_description = None
    if qc.get("defect_code_id"):
        dc = store["defect_codes"].get(qc["defect_code_id"])
        if dc:
            defect_code = dc.get("code")
            defect_description = dc.get("description")
    return {
        **qc,
        "wo_number": wo.get("wo_number", ""),
        "defect_code": defect_code,
        "defect_description": defect_description
    }


def create_quality_check(store: dict[str, Any], data: QualityCheckCreate) -> dict:
    wo = store["work_orders"].get(data.work_order_id)
    if not wo:
        return {"error": "Work order not found", "code": 404}
    
    if data.defect_code_id:
        dc = store["defect_codes"].get(data.defect_code_id)
        if not dc:
            return {"error": "Defect code not found", "code": 404}
    
    if data.result == "Fail":
        if not data.defect_code_id or not data.disposition:
            return {"error": "Fail result requires defect_code_id and disposition", "code": 422}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "timestamp": now,
        "created_at": now,
        "updated_at": now,
    }
    store["quality_checks"][record_id] = record
    return _enrich_quality_check(store, record)


def get_quality_checks(
    store: dict[str, Any],
    work_order_id: Optional[str] = None,
    result: Optional[str] = None,
    defect_severity: Optional[str] = None,
    disposition: Optional[str] = None,
    inspector_id: Optional[str] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["quality_checks"].values())
    
    if work_order_id:
        items = [i for i in items if i.get("work_order_id") == work_order_id]
    if result:
        items = [i for i in items if i.get("result") == result]
    if defect_severity:
        items = [i for i in items if i.get("defect_severity") == defect_severity]
    if disposition:
        items = [i for i in items if i.get("disposition") == disposition]
    if inspector_id:
        items = [i for i in items if i.get("inspector_id") == inspector_id]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_enrich_quality_check(store, i) for i in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_quality_check(store: dict[str, Any], quality_check_id: str) -> Optional[dict]:
    qc = store["quality_checks"].get(quality_check_id)
    if qc:
        return _enrich_quality_check(store, qc)
    return None


def update_quality_check(store: dict[str, Any], quality_check_id: str, data: QualityCheckUpdate) -> Optional[dict]:
    record = store["quality_checks"].get(quality_check_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    new_result = update_data.get("result", record.get("result"))
    new_defect_code_id = update_data.get("defect_code_id", record.get("defect_code_id"))
    new_disposition = update_data.get("disposition", record.get("disposition"))
    
    if new_result == "Fail":
        if not new_defect_code_id or not new_disposition:
            return {"error": "Fail result requires defect_code_id and disposition"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_quality_check(store, record)


def delete_quality_check(store: dict[str, Any], quality_check_id: str) -> bool:
    if quality_check_id not in store["quality_checks"]:
        return False
    del store["quality_checks"][quality_check_id]
    return True


# --- Material Issue Functions ---

def _compute_age_hours(reported_time: datetime) -> float:
    now = datetime.utcnow()
    diff = now - reported_time
    return round(diff.total_seconds() / 3600, 2)


def _enrich_material_issue(store: dict[str, Any], issue: dict) -> dict:
    wo = store["work_orders"].get(issue["work_order_id"], {})
    return {
        **issue,
        "wo_number": wo.get("wo_number", ""),
        "age_hours": _compute_age_hours(issue["reported_time"])
    }


def create_material_issue(store: dict[str, Any], data: MaterialIssueCreate) -> dict:
    wo = store["work_orders"].get(data.work_order_id)
    if not wo:
        return {"error": "Work order not found", "code": 404}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "reported_time": now,
        "status": "Open",
        "assigned_to": None,
        "resolved_time": None,
        "resolution_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store["material_issues"][record_id] = record
    return _enrich_material_issue(store, record)


def get_material_issues(
    store: dict[str, Any],
    work_order_id: Optional[str] = None,
    status: Optional[str] = None,
    issue_type: Optional[str] = None,
    station_id: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["material_issues"].values())
    
    if work_order_id:
        items = [i for i in items if i.get("work_order_id") == work_order_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if issue_type:
        items = [i for i in items if i.get("issue_type") == issue_type]
    if station_id:
        items = [i for i in items if i.get("station_id") == station_id]
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("part_number", "")).lower() or
            search_lower in str(i.get("notes", "")).lower()
        )]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_enrich_material_issue(store, i) for i in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_material_issue(store: dict[str, Any], issue_id: str) -> Optional[dict]:
    issue = store["material_issues"].get(issue_id)
    if issue:
        return _enrich_material_issue(store, issue)
    return None


def update_material_issue(store: dict[str, Any], issue_id: str, data: MaterialIssueUpdate) -> Optional[dict]:
    record = store["material_issues"].get(issue_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_material_issue(store, record)


def delete_material_issue(store: dict[str, Any], issue_id: str) -> bool:
    if issue_id not in store["material_issues"]:
        return False
    del store["material_issues"][issue_id]
    return True


def resolve_material_issue(store: dict[str, Any], issue_id: str, resolved_by: str, resolution_notes: str) -> dict:
    record = store["material_issues"].get(issue_id)
    if not record:
        return {"error": "Material issue not found", "code": 404}
    if record["status"] not in ["Open", "Assigned"]:
        return {"error": f"Cannot resolve issue with status '{record['status']}'. Must be 'Open' or 'Assigned'."}
    
    record["status"] = "Resolved"
    record["resolved_time"] = datetime.utcnow()
    record["resolution_notes"] = resolution_notes
    record["updated_at"] = datetime.utcnow()
    return _enrich_material_issue(store, record)


# --- Defect Code Functions ---

def create_defect_code(store: dict[str, Any], data: DefectCodeCreate) -> dict:
    # Check code uniqueness
    for existing in store["defect_codes"].values():
        if existing["code"] == data.code:
            return {"error": f"Defect code '{data.code}' already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["defect_codes"][record_id] = record
    return record


def get_defect_codes(
    store: dict[str, Any],
    category: Optional[str] = None,
    is_active: Optional[bool] = None,
    page: int = 1,
    page_size: int = 50
) -> dict:
    items = list(store["defect_codes"].values())
    
    if category:
        items = [i for i in items if i.get("category") == category]
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    items.sort(key=lambda i: i.get("code", ""))
    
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


def get_defect_code(store: dict[str, Any], defect_code_id: str) -> Optional[dict]:
    return store["defect_codes"].get(defect_code_id)


def update_defect_code(store: dict[str, Any], defect_code_id: str, data: DefectCodeUpdate) -> Optional[dict]:
    record = store["defect_codes"].get(defect_code_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_defect_code(store: dict[str, Any], defect_code_id: str) -> bool:
    if defect_code_id not in store["defect_codes"]:
        return False
    
    # Set QualityCheck.defect_code_id to NULL for referencing records
    for qc in store["quality_checks"].values():
        if qc.get("defect_code_id") == defect_code_id:
            qc["defect_code_id"] = None
    
    del store["defect_codes"][defect_code_id]
    return True


# --- Dashboard Functions ---

def get_dashboard_summary(store: dict[str, Any]) -> dict:
    work_orders = list(store["work_orders"].values())
    quality_checks = list(store["quality_checks"].values())
    material_issues = list(store["material_issues"].values())
    
    today = date.today()
    
    active_count = sum(1 for wo in work_orders if wo.get("status") == "Active")
    queued_count = sum(1 for wo in work_orders if wo.get("status") == "Queued")
    on_hold_count = sum(1 for wo in work_orders if wo.get("status") == "On Hold")
    
    completed_today = sum(
        1 for wo in work_orders
        if wo.get("status") == "Complete"
        and wo.get("actual_end")
        and wo["actual_end"].date() == today
    )
    
    units_produced_today = sum(
        wo.get("quantity_produced", 0) for wo in work_orders
        if wo.get("status") == "Complete"
        and wo.get("actual_end")
        and wo["actual_end"].date() == today
    )
    
    units_scrapped_today = sum(
        wo.get("quantity_scrapped", 0) for wo in work_orders
        if wo.get("status") == "Complete"
        and wo.get("actual_end")
        and wo["actual_end"].date() == today
    )
    
    open_material_issues = sum(
        1 for mi in material_issues
        if mi.get("status") in ["Open", "Assigned"]
    )
    
    # Open quality holds: result=Fail with disposition that needs action (not already processed)
    open_quality_holds = sum(
        1 for qc in quality_checks
        if qc.get("result") == "Fail"
    )
    
    # First pass yield: Pass / Total checks today
    checks_today = [
        qc for qc in quality_checks
        if qc.get("timestamp") and qc["timestamp"].date() == today
    ]
    total_checks_today = len(checks_today)
    pass_checks_today = sum(1 for qc in checks_today if qc.get("result") == "Pass")
    
    first_pass_yield = 0.0
    if total_checks_today > 0:
        first_pass_yield = round((pass_checks_today / total_checks_today) * 100, 2)
    
    return {
        "active_work_orders": active_count,
        "queued_work_orders": queued_count,
        "on_hold_work_orders": on_hold_count,
        "completed_today": completed_today,
        "units_produced_today": units_produced_today,
        "units_scrapped_today": units_scrapped_today,
        "open_material_issues": open_material_issues,
        "open_quality_holds": open_quality_holds,
        "first_pass_yield_percent": first_pass_yield
    }


# --- Seed Data ---

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store.get("work_orders"):
        return  # Already seeded
    
    # Create defect codes first
    from src.schemas import DefectCodeCreate
    dc1 = create_defect_code(store, DefectCodeCreate(
        code="ASM-001",
        description="Improper torque on fastener",
        category="Assembly",
        is_active=True
    ))
    dc2 = create_defect_code(store, DefectCodeCreate(
        code="MAT-001",
        description="Component out of specification",
        category="Material",
        is_active=True
    ))
    dc3 = create_defect_code(store, DefectCodeCreate(
        code="COS-001",
        description="Surface scratch",
        category="Cosmetic",
        is_active=True
    ))
    dc4 = create_defect_code(store, DefectCodeCreate(
        code="ASM-002",
        description="Missing component",
        category="Assembly",
        is_active=True
    ))
    dc5 = create_defect_code(store, DefectCodeCreate(
        code="MAT-002",
        description="Material contamination",
        category="Material",
        is_active=False
    ))
    
    # Create work orders
    from src.schemas import WorkOrderCreate
    now = datetime.utcnow()
    
    wo1 = create_work_order(store, WorkOrderCreate(
        wo_number="WO-2024-001",
        part_number="MOTOR-ASY-100",
        part_description="Electric Motor Assembly - 100W",
        quantity_ordered=50,
        priority=1,
        scheduled_start=now - timedelta(hours=4),
        scheduled_end=now + timedelta(hours=4),
        line_id="LINE-A",
        bom_revision="REV-B",
        routing="RT-MOTOR-01"
    ))
    wo1_id = wo1["id"]
    
    wo2 = create_work_order(store, WorkOrderCreate(
        wo_number="WO-2024-002",
        part_number="PUMP-ASY-200",
        part_description="Hydraulic Pump Assembly",
        quantity_ordered=25,
        priority=2,
        scheduled_start=now + timedelta(hours=2),
        scheduled_end=now + timedelta(hours=10),
        line_id="LINE-B",
        bom_revision="REV-A",
        routing="RT-PUMP-01"
    ))
    wo2_id = wo2["id"]
    
    wo3 = create_work_order(store, WorkOrderCreate(
        wo_number="WO-2024-003",
        part_number="CTRL-PCB-300",
        part_description="Controller PCB Assembly",
        quantity_ordered=100,
        priority=3,
        scheduled_start=now + timedelta(days=1),
        scheduled_end=now + timedelta(days=1, hours=8),
        line_id="LINE-A",
        bom_revision="REV-C",
        routing="RT-PCB-01"
    ))
    wo3_id = wo3["id"]
    
    wo4 = create_work_order(store, WorkOrderCreate(
        wo_number="WO-2024-004",
        part_number="SENSOR-ASY-400",
        part_description="Temperature Sensor Module",
        quantity_ordered=200,
        priority=4,
        scheduled_start=now + timedelta(days=2),
        scheduled_end=now + timedelta(days=2, hours=6),
        line_id="LINE-C",
        bom_revision="REV-A",
        routing="RT-SENS-01"
    ))
    wo4_id = wo4["id"]
    
    # Start WO1 so we can add signoffs
    start_work_order(store, wo1_id, "OP-001")
    
    # Create station signoffs for WO1
    from src.schemas import StationSignoffCreate
    create_station_signoff(store, StationSignoffCreate(
        work_order_id=wo1_id,
        station_id="STN-A01",
        sequence_number=1,
        operator_id="OP-001",
        duration_minutes=45
    ))
    create_station_signoff(store, StationSignoffCreate(
        work_order_id=wo1_id,
        station_id="STN-A02",
        sequence_number=2,
        operator_id="OP-001",
        duration_minutes=30
    ))
    create_station_signoff(store, StationSignoffCreate(
        work_order_id=wo1_id,
        station_id="STN-A03",
        sequence_number=3,
        operator_id="OP-002",
        duration_minutes=60
    ))
    
    # Create quality checks for WO1
    from src.schemas import QualityCheckCreate
    create_quality_check(store, QualityCheckCreate(
        work_order_id=wo1_id,
        inspector_id="QC-001",
        checkpoint_id="CP-01",
        result="Pass",
        notes="Visual inspection passed"
    ))
    create_quality_check(store, QualityCheckCreate(
        work_order_id=wo1_id,
        inspector_id="QC-001",
        checkpoint_id="CP-02",
        result="Pass",
        notes="Dimensional check within tolerance"
    ))
    create_quality_check(store, QualityCheckCreate(
        work_order_id=wo1_id,
        inspector_id="QC-002",
        checkpoint_id="CP-03",
        result="Fail",
        defect_code_id=dc1["id"],
        defect_severity="Minor",
        disposition="Rework",
        notes="Fastener torque below spec on unit 15"
    ))
    
    # Create material issues for WO1
    from src.schemas import MaterialIssueCreate
    create_material_issue(store, MaterialIssueCreate(
        work_order_id=wo1_id,
        part_number="BOLT-M8-25",
        station_id="STN-A02",
        reported_by="OP-001",
        issue_type="Shortage",
        notes="Running low on M8x25 bolts, need 50 more"
    ))
    create_material_issue(store, MaterialIssueCreate(
        work_order_id=wo1_id,
        part_number="BEARING-6205",
        station_id="STN-A03",
        reported_by="OP-002",
        issue_type="Defect",
        notes="Bearing shows signs of rust, batch QC needed"
    ))
    
    # Start WO2 and put it on hold
    start_work_order(store, wo2_id, "OP-003")
    hold_work_order(store, wo2_id, "SUP-001", "Material Shortage")
    
    # Create a material issue for WO2
    create_material_issue(store, MaterialIssueCreate(
        work_order_id=wo2_id,
        part_number="SEAL-HYD-50",
        station_id="STN-B01",
        reported_by="OP-003",
        issue_type="Shortage",
        notes="Hydraulic seals not delivered yet"
    ))