import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    WorkOrderCreate,
    WorkOrderUpdate,
    TestResultCreate,
    InspectionCreate,
    InspectionUpdate,
    DefectCreate,
    DefectUpdate,
    PackVerificationCreate,
    DefectCodeCreate,
    DefectCodeUpdate,
    ChecklistItem,
)
from src.database import get_store


# Default checklist items for inspections
DEFAULT_CHECKLIST = [
    {"item_number": 1, "description": "Visual inspection - no scratches or dents", "result": "pending", "photo_url": None, "notes": None},
    {"item_number": 2, "description": "Label placement and readability", "result": "pending", "photo_url": None, "notes": None},
    {"item_number": 3, "description": "Connector alignment and seating", "result": "pending", "photo_url": None, "notes": None},
    {"item_number": 4, "description": "LED indicator functionality", "result": "pending", "photo_url": None, "notes": None},
    {"item_number": 5, "description": "Enclosure seal integrity", "result": "pending", "photo_url": None, "notes": None},
    {"item_number": 6, "description": "Cable routing and strain relief", "result": "pending", "photo_url": None, "notes": None},
    {"item_number": 7, "description": "Mounting hardware present", "result": "pending", "photo_url": None, "notes": None},
    {"item_number": 8, "description": "Documentation included", "result": "pending", "photo_url": None, "notes": None},
]


def _next_defect_number(store: dict[str, Any]) -> str:
    count = len(store["defects"])
    return f"DEF-{count + 1:06d}"


# WorkOrder functions
def create_work_order(store: dict[str, Any], data: WorkOrderCreate) -> Optional[dict]:
    # Check unique wo_number
    for wo in store["work_orders"].values():
        if wo["wo_number"] == data.wo_number:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "wo_number": data.wo_number,
        "product_code": data.product_code,
        "product_name": data.product_name,
        "quantity": data.quantity,
        "completed_quantity": 0,
        "status": "pending",
        "current_station": "final_test",
        "priority": data.priority,
        "scheduled_date": data.scheduled_date,
        "started_at": None,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["work_orders"][record_id] = record
    return record


def list_work_orders(
    store: dict[str, Any],
    status: Optional[str] = None,
    station: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["work_orders"].values())
    
    if status:
        items = [i for i in items if i.get("status") == status]
    if station:
        items = [i for i in items if i.get("current_station") == station]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("wo_number", "")).lower() or search_lower in str(i.get("product_code", "")).lower()]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_work_order(store: dict[str, Any], work_order_id: str) -> Optional[dict]:
    return store["work_orders"].get(work_order_id)


def update_work_order(store: dict[str, Any], work_order_id: str, data: WorkOrderUpdate) -> Optional[dict]:
    record = store["work_orders"].get(work_order_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field not in ["wo_number", "product_code"]:  # Immutable fields
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    if record.get("status") == "completed" and not record.get("completed_at"):
        record["completed_at"] = datetime.utcnow()
    
    return record


def start_work_order_test(store: dict[str, Any], work_order_id: str, operator_id: str, serial_number: str) -> Optional[dict]:
    record = store["work_orders"].get(work_order_id)
    if not record:
        return None
    
    now = datetime.utcnow()
    record["status"] = "in_progress"
    record["started_at"] = now
    record["updated_at"] = now
    
    # Create SerialNumber record if not exists
    existing_serial = None
    for sn in store["serial_numbers"].values():
        if sn["serial_number"] == serial_number:
            existing_serial = sn
            break
    
    if not existing_serial:
        serial_id = str(uuid.uuid4())
        serial_record = {
            "id": serial_id,
            "serial_number": serial_number,
            "work_order_id": work_order_id,
            "product_code": record["product_code"],
            "status": "testing",
            "is_quarantined": False,
            "quarantine_reason": None,
            "quarantined_at": None,
            "quarantined_by": None,
            "released_at": None,
            "released_by": None,
            "container_barcode": None,
            "created_at": now,
            "updated_at": now,
        }
        store["serial_numbers"][serial_id] = serial_record
    else:
        existing_serial["status"] = "testing"
        existing_serial["updated_at"] = now
    
    return record


# TestResult functions
def create_test_result(store: dict[str, Any], data: TestResultCreate) -> Optional[dict]:
    # Verify work_order_id exists
    if data.work_order_id not in store["work_orders"]:
        return None
    
    work_order = store["work_orders"][data.work_order_id]
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Calculate result based on limits
    result = "pass"
    if data.voltage_min is not None and data.voltage < data.voltage_min:
        result = "fail"
    if data.voltage_max is not None and data.voltage > data.voltage_max:
        result = "fail"
    if data.current_min is not None and data.current < data.current_min:
        result = "fail"
    if data.current_max is not None and data.current > data.current_max:
        result = "fail"
    if data.resistance_min is not None and data.resistance < data.resistance_min:
        result = "fail"
    if data.resistance_max is not None and data.resistance > data.resistance_max:
        result = "fail"
    
    record = {
        "id": record_id,
        "work_order_id": data.work_order_id,
        "serial_number": data.serial_number,
        "voltage": data.voltage,
        "voltage_min": data.voltage_min,
        "voltage_max": data.voltage_max,
        "current": data.current,
        "current_min": data.current_min,
        "current_max": data.current_max,
        "resistance": data.resistance,
        "resistance_min": data.resistance_min,
        "resistance_max": data.resistance_max,
        "result": result,
        "test_equipment_id": data.test_equipment_id,
        "operator_id": data.operator_id,
        "tested_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store["test_results"][record_id] = record
    
    # Update SerialNumber status
    for sn in store["serial_numbers"].values():
        if sn["serial_number"] == data.serial_number:
            sn["status"] = "passed" if result == "pass" else "failed"
            sn["updated_at"] = now
            break
    
    # Update work order completed_quantity if passed
    if result == "pass":
        work_order["completed_quantity"] = work_order.get("completed_quantity", 0) + 1
        if work_order["completed_quantity"] >= work_order["quantity"]:
            work_order["status"] = "completed"
            work_order["completed_at"] = now
        work_order["updated_at"] = now
    
    return record


def list_test_results(
    store: dict[str, Any],
    work_order_id: Optional[str] = None,
    serial_number: Optional[str] = None,
    result: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["test_results"].values())
    
    if work_order_id:
        items = [i for i in items if i.get("work_order_id") == work_order_id]
    if serial_number:
        items = [i for i in items if i.get("serial_number") == serial_number]
    if result:
        items = [i for i in items if i.get("result") == result]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_test_result(store: dict[str, Any], test_result_id: str) -> Optional[dict]:
    return store["test_results"].get(test_result_id)


# Inspection functions
def create_inspection(store: dict[str, Any], data: InspectionCreate) -> Optional[dict]:
    # Verify work_order_id exists
    if data.work_order_id not in store["work_orders"]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "work_order_id": data.work_order_id,
        "serial_number": data.serial_number,
        "status": "pending",
        "checklist_items": [item.copy() for item in DEFAULT_CHECKLIST],
        "overall_result": None,
        "operator_id": data.operator_id,
        "signature_timestamp": None,
        "signature_meaning": None,
        "notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store["inspections"][record_id] = record
    return record


def list_inspections(
    store: dict[str, Any],
    work_order_id: Optional[str] = None,
    serial_number: Optional[str] = None,
    status: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["inspections"].values())
    
    if work_order_id:
        items = [i for i in items if i.get("work_order_id") == work_order_id]
    if serial_number:
        items = [i for i in items if i.get("serial_number") == serial_number]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_inspection(store: dict[str, Any], inspection_id: str) -> Optional[dict]:
    return store["inspections"].get(inspection_id)


def update_inspection(store: dict[str, Any], inspection_id: str, data: InspectionUpdate):
    record = store["inspections"].get(inspection_id)
    if not record:
        return None
    
    if record.get("status") == "completed":
        return "completed"
    
    if data.checklist_items is not None:
        record["checklist_items"] = [item.model_dump() if hasattr(item, 'model_dump') else item for item in data.checklist_items]
        record["status"] = "in_progress"
    
    if data.notes is not None:
        record["notes"] = data.notes
    
    record["updated_at"] = datetime.utcnow()
    return record


def complete_inspection(store: dict[str, Any], inspection_id: str, operator_id: str, password: str, signature_meaning: str):
    record = store["inspections"].get(inspection_id)
    if not record:
        return None
    
    if record.get("status") == "completed":
        return "already_completed"
    
    # Validate credentials (placeholder - always succeeds if password is non-empty)
    if not password:
        return "invalid_credentials"
    
    # Check all checklist items are completed
    for item in record.get("checklist_items", []):
        if item.get("result") == "pending":
            return "pending_items"
    
    # Calculate overall result
    has_fail = any(item.get("result") == "fail" for item in record.get("checklist_items", []))
    record["overall_result"] = "fail" if has_fail else "pass"
    
    now = datetime.utcnow()
    record["status"] = "completed"
    record["signature_timestamp"] = now
    record["signature_meaning"] = signature_meaning
    record["operator_id"] = operator_id
    record["updated_at"] = now
    
    return record


# Defect functions
def create_defect(store: dict[str, Any], data: DefectCreate):
    # Verify work_order_id exists
    if data.work_order_id not in store["work_orders"]:
        return "work_order_not_found"
    
    # Verify defect_code exists
    code_exists = any(dc.get("code") == data.defect_code and dc.get("is_active", True) for dc in store["defect_codes"].values())
    if not code_exists:
        return "defect_code_not_found"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    defect_number = _next_defect_number(store)
    
    status = "open"
    # Auto-quarantine for critical defects
    if data.severity == "critical":
        status = "contained"
        # Auto-quarantine the serial number
        for sn in store["serial_numbers"].values():
            if sn["serial_number"] == data.serial_number:
                sn["is_quarantined"] = True
                sn["status"] = "on_hold"
                sn["quarantine_reason"] = f"Critical defect: {data.defect_code}"
                sn["quarantined_at"] = now
                sn["quarantined_by"] = data.reported_by
                sn["updated_at"] = now
                break
    
    record = {
        "id": record_id,
        "defect_number": defect_number,
        "work_order_id": data.work_order_id,
        "serial_number": data.serial_number,
        "defect_code": data.defect_code,
        "defect_description": data.defect_description,
        "severity": data.severity,
        "status": status,
        "disposition": None,
        "containment_action": None,
        "photo_url": data.photo_url,
        "reported_by": data.reported_by,
        "approved_by": None,
        "approval_timestamp": None,
        "created_at": now,
        "updated_at": now,
    }
    store["defects"][record_id] = record
    return record


def list_defects(
    store: dict[str, Any],
    work_order_id: Optional[str] = None,
    serial_number: Optional[str] = None,
    severity: Optional[str] = None,
    status: Optional[str] = None,
    defect_code: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["defects"].values())
    
    if work_order_id:
        items = [i for i in items if i.get("work_order_id") == work_order_id]
    if serial_number:
        items = [i for i in items if i.get("serial_number") == serial_number]
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    if status:
        items = [i for i in items if i.get("status") == status]
    if defect_code:
        items = [i for i in items if i.get("defect_code") == defect_code]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    return store["defects"].get(defect_id)


def update_defect(store: dict[str, Any], defect_id: str, data: DefectUpdate) -> Optional[dict]:
    record = store["defects"].get(defect_id)
    if not record:
        return None
    
    # Only update allowed fields
    if data.defect_description is not None:
        record["defect_description"] = data.defect_description
    if data.containment_action is not None:
        record["containment_action"] = data.containment_action
    if data.photo_url is not None:
        record["photo_url"] = data.photo_url
    
    record["updated_at"] = datetime.utcnow()
    return record


def disposition_defect(store: dict[str, Any], defect_id: str, disposition: str, approved_by: str, password: str, notes: Optional[str]):
    record = store["defects"].get(defect_id)
    if not record:
        return None
    
    # Validate supervisor credentials (placeholder)
    if not password:
        return "invalid_credentials"
    
    now = datetime.utcnow()
    record["disposition"] = disposition
    record["approved_by"] = approved_by
    record["approval_timestamp"] = now
    record["status"] = "resolved"
    record["updated_at"] = now
    
    if notes:
        record["containment_action"] = notes
    
    # Update serial number based on disposition
    for sn in store["serial_numbers"].values():
        if sn["serial_number"] == record["serial_number"]:
            if disposition == "use_as_is":
                sn["is_quarantined"] = False
                sn["status"] = "passed"
                sn["released_at"] = now
                sn["released_by"] = approved_by
            elif disposition == "scrap":
                sn["status"] = "failed"
            # rework: keep on_hold
            sn["updated_at"] = now
            break
    
    return record


# SerialNumber functions
def list_serial_numbers(
    store: dict[str, Any],
    work_order_id: Optional[str] = None,
    search: Optional[str] = None,
    status: Optional[str] = None,
    is_quarantined: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["serial_numbers"].values())
    
    if work_order_id:
        items = [i for i in items if i.get("work_order_id") == work_order_id]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("serial_number", "")).lower()]
    if status:
        items = [i for i in items if i.get("status") == status]
    if is_quarantined is not None:
        items = [i for i in items if i.get("is_quarantined") == is_quarantined]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_serial_number(store: dict[str, Any], serial_id: str) -> Optional[dict]:
    return store["serial_numbers"].get(serial_id)


def quarantine_serial_number(store: dict[str, Any], serial_id: str, reason: str, quarantined_by: str) -> Optional[dict]:
    record = store["serial_numbers"].get(serial_id)
    if not record:
        return None
    
    now = datetime.utcnow()
    record["is_quarantined"] = True
    record["status"] = "on_hold"
    record["quarantine_reason"] = reason
    record["quarantined_at"] = now
    record["quarantined_by"] = quarantined_by
    record["updated_at"] = now
    
    return record


def release_serial_number(store: dict[str, Any], serial_id: str, released_by: str, password: str, notes: Optional[str]):
    record = store["serial_numbers"].get(serial_id)
    if not record:
        return None
    
    # Validate quality credentials (placeholder)
    if not password:
        return "invalid_credentials"
    
    now = datetime.utcnow()
    record["is_quarantined"] = False
    
    # Check if unit passed test
    has_passed_test = any(
        tr.get("serial_number") == record["serial_number"] and tr.get("result") == "pass"
        for tr in store["test_results"].values()
    )
    record["status"] = "passed" if has_passed_test else "pending"
    
    record["released_at"] = now
    record["released_by"] = released_by
    record["updated_at"] = now
    
    return record


# PackVerification functions
def create_pack_verification(store: dict[str, Any], data: PackVerificationCreate):
    # Find serial number
    serial_record = None
    for sn in store["serial_numbers"].values():
        if sn["serial_number"] == data.serial_number:
            serial_record = sn
            break
    
    if not serial_record:
        return "serial_not_found"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Validate serial is passed and not quarantined
    rejection_reason = None
    status = "verified"
    
    if serial_record.get("is_quarantined"):
        status = "rejected"
        rejection_reason = "Serial number is quarantined"
    elif serial_record.get("status") != "passed":
        status = "rejected"
        rejection_reason = f"Serial number status is {serial_record.get('status')}, must be passed"
    
    record = {
        "id": record_id,
        "serial_number_id": serial_record["id"],
        "serial_number": data.serial_number,
        "work_order_id": serial_record["work_order_id"],
        "container_barcode": data.container_barcode,
        "status": status,
        "rejection_reason": rejection_reason,
        "operator_id": data.operator_id,
        "verified_at": now,
        "created_at": now,
    }
    store["pack_verifications"][record_id] = record
    
    # Update serial number if verified
    if status == "verified":
        serial_record["status"] = "packed"
        serial_record["container_barcode"] = data.container_barcode
        serial_record["updated_at"] = now
    
    return record


def list_pack_verifications(
    store: dict[str, Any],
    work_order_id: Optional[str] = None,
    container_barcode: Optional[str] = None,
    status: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["pack_verifications"].values())
    
    if work_order_id:
        items = [i for i in items if i.get("work_order_id") == work_order_id]
    if container_barcode:
        items = [i for i in items if i.get("container_barcode") == container_barcode]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


# DefectCode functions
def create_defect_code(store: dict[str, Any], data: DefectCodeCreate) -> Optional[dict]:
    # Check unique code
    for dc in store["defect_codes"].values():
        if dc["code"] == data.code:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "code": data.code,
        "description": data.description,
        "severity": data.severity,
        "category": data.category,
        "is_active": data.is_active,
        "created_at": now,
        "updated_at": now,
    }
    store["defect_codes"][record_id] = record
    return record


def list_defect_codes(
    store: dict[str, Any],
    severity: Optional[str] = None,
    is_active: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["defect_codes"].values())
    
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_defect_code(store: dict[str, Any], defect_code_id: str) -> Optional[dict]:
    return store["defect_codes"].get(defect_code_id)


def update_defect_code(store: dict[str, Any], defect_code_id: str, data: DefectCodeUpdate) -> Optional[dict]:
    record = store["defect_codes"].get(defect_code_id)
    if not record:
        return None
    
    # Code is immutable
    if data.description is not None:
        record["description"] = data.description
    if data.severity is not None:
        record["severity"] = data.severity
    if data.category is not None:
        record["category"] = data.category
    if data.is_active is not None:
        record["is_active"] = data.is_active
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_defect_code(store: dict[str, Any], defect_code_id: str) -> bool:
    if defect_code_id not in store["defect_codes"]:
        return False
    
    # Check if any defects reference this code
    code = store["defect_codes"][defect_code_id]["code"]
    has_references = any(d.get("defect_code") == code for d in store["defects"].values())
    
    if has_references:
        # Soft delete
        store["defect_codes"][defect_code_id]["is_active"] = False
        store["defect_codes"][defect_code_id]["updated_at"] = datetime.utcnow()
    else:
        # Hard delete
        del store["defect_codes"][defect_code_id]
    
    return True


# Dashboard functions
def get_dashboard_metrics(store: dict[str, Any], shift: Optional[str] = None) -> dict:
    shift_name = shift or "current"
    
    test_results = list(store["test_results"].values())
    serial_numbers = list(store["serial_numbers"].values())
    defects = list(store["defects"].values())
    
    units_tested = len(test_results)
    units_passed = sum(1 for tr in test_results if tr.get("result") == "pass")
    units_failed = sum(1 for tr in test_results if tr.get("result") == "fail")
    
    first_pass_yield = (units_passed / units_tested * 100) if units_tested > 0 else 0.0
    
    defect_count = len(defects)
    units_packed = sum(1 for sn in serial_numbers if sn.get("status") == "packed")
    units_on_hold = sum(1 for sn in serial_numbers if sn.get("is_quarantined") or sn.get("status") == "on_hold")
    
    return {
        "shift": shift_name,
        "units_tested": units_tested,
        "units_passed": units_passed,
        "units_failed": units_failed,
        "first_pass_yield": round(first_pass_yield, 2),
        "defect_count": defect_count,
        "units_packed": units_packed,
        "units_on_hold": units_on_hold,
        "last_updated": datetime.utcnow(),
    }


def get_defect_summary(store: dict[str, Any], shift: Optional[str] = None) -> dict:
    shift_name = shift or "current"
    
    defects = list(store["defects"].values())
    defect_codes = {dc["code"]: dc for dc in store["defect_codes"].values()}
    
    total_defects = len(defects)
    
    # Count by code
    code_counts: dict[str, int] = {}
    for d in defects:
        code = d.get("defect_code", "UNKNOWN")
        code_counts[code] = code_counts.get(code, 0) + 1
    
    # Top 3 defects
    sorted_codes = sorted(code_counts.items(), key=lambda x: x[1], reverse=True)[:3]
    top_defects = []
    for code, count in sorted_codes:
        dc = defect_codes.get(code, {})
        top_defects.append({
            "defect_code": code,
            "description": dc.get("description", "Unknown"),
            "count": count,
            "severity": dc.get("severity", "unknown"),
        })
    
    # Count by severity
    by_severity = {"critical": 0, "major": 0, "minor": 0}
    for d in defects:
        severity = d.get("severity", "minor")
        if severity in by_severity:
            by_severity[severity] += 1
    
    return {
        "shift": shift_name,
        "total_defects": total_defects,
        "top_defects": top_defects,
        "defects_by_severity": by_severity,
        "last_updated": datetime.utcnow(),
    }


# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["work_orders"]:
        return  # Already seeded
    
    now = datetime.utcnow()
    today = date.today()
    
    # Create defect codes first
    defect_codes_data = [
        {"code": "VIS-001", "description": "Surface scratch or dent", "severity": "minor", "category": "Visual"},
        {"code": "VIS-002", "description": "Label misalignment", "severity": "minor", "category": "Visual"},
        {"code": "ELE-001", "description": "Voltage out of specification", "severity": "major", "category": "Electrical"},
        {"code": "ELE-002", "description": "Current leakage detected", "severity": "critical", "category": "Electrical"},
        {"code": "MEC-001", "description": "Connector damaged", "severity": "major", "category": "Mechanical"},
    ]
    
    from src.schemas import DefectCodeCreate
    for dc_data in defect_codes_data:
        create_defect_code(store, DefectCodeCreate(**dc_data))
    
    # Create work orders
    work_orders_data = [
        {
            "wo_number": "WO-2024-001",
            "product_code": "PWR-MOD-100",
            "product_name": "Power Module 100W",
            "quantity": 50,
            "priority": "high",
            "scheduled_date": today,
        },
        {
            "wo_number": "WO-2024-002",
            "product_code": "PWR-MOD-200",
            "product_name": "Power Module 200W",
            "quantity": 30,
            "priority": "normal",
            "scheduled_date": today + timedelta(days=1),
        },
        {
            "wo_number": "WO-2024-003",
            "product_code": "CTRL-UNIT-A",
            "product_name": "Control Unit Type A",
            "quantity": 100,
            "priority": "urgent",
            "scheduled_date": today - timedelta(days=1),
        },
        {
            "wo_number": "WO-2024-004",
            "product_code": "SENS-TEMP-01",
            "product_name": "Temperature Sensor Module",
            "quantity": 200,
            "priority": "low",
            "scheduled_date": today + timedelta(days=3),
        },
    ]
    
    from src.schemas import WorkOrderCreate
    wo_ids = []
    for wo_data in work_orders_data:
        result = create_work_order(store, WorkOrderCreate(**wo_data))
        if result:
            wo_ids.append(result["id"])
    
    # Start test on first work order and create serial numbers
    if wo_ids:
        from src.schemas import TestResultCreate
        
        # Start first work order
        start_work_order_test(store, wo_ids[0], "OP-001", "SN-PM100-0001")
        start_work_order_test(store, wo_ids[0], "OP-001", "SN-PM100-0002")
        start_work_order_test(store, wo_ids[0], "OP-002", "SN-PM100-0003")
        
        # Create test results
        test_results_data = [
            {
                "work_order_id": wo_ids[0],
                "serial_number": "SN-PM100-0001",
                "voltage": 12.05,
                "voltage_min": 11.5,
                "voltage_max": 12.5,
                "current": 8.3,
                "current_min": 7.5,
                "current_max": 8.5,
                "resistance": 1.45,
                "resistance_min": 1.0,
                "resistance_max": 2.0,
                "operator_id": "OP-001",
                "test_equipment_id": "TEST-EQ-001",
            },
            {
                "work_order_id": wo_ids[0],
                "serial_number": "SN-PM100-0002",
                "voltage": 12.80,  # Out of spec - will fail
                "voltage_min": 11.5,
                "voltage_max": 12.5,
                "current": 8.1,
                "current_min": 7.5,
                "current_max": 8.5,
                "resistance": 1.55,
                "resistance_min": 1.0,
                "resistance_max": 2.0,
                "operator_id": "OP-001",
                "test_equipment_id": "TEST-EQ-001",
            },
            {
                "work_order_id": wo_ids[0],
                "serial_number": "SN-PM100-0003",
                "voltage": 12.10,
                "voltage_min": 11.5,
                "voltage_max": 12.5,
                "current": 8.2,
                "current_min": 7.5,
                "current_max": 8.5,
                "resistance": 1.50,
                "resistance_min": 1.0,
                "resistance_max": 2.0,
                "operator_id": "OP-002",
                "test_equipment_id": "TEST-EQ-002",
            },
        ]
        
        for tr_data in test_results_data:
            create_test_result(store, TestResultCreate(**tr_data))
        
        # Create inspections
        from src.schemas import InspectionCreate
        insp1 = create_inspection(store, InspectionCreate(
            work_order_id=wo_ids[0],
            serial_number="SN-PM100-0001",
            operator_id="OP-001"
        ))
        
        # Update inspection with some results
        if insp1:
            from src.schemas import InspectionUpdate
            updated_items = [
                {"item_number": 1, "description": "Visual inspection - no scratches or dents", "result": "pass", "photo_url": None, "notes": None},
                {"item_number": 2, "description": "Label placement and readability", "result": "pass", "photo_url": None, "notes": None},
                {"item_number": 3, "description": "Connector alignment and seating", "result": "pass", "photo_url": None, "notes": None},
                {"item_number": 4, "description": "LED indicator functionality", "result": "pass", "photo_url": None, "notes": None},
                {"item_number": 5, "description": "Enclosure seal integrity", "result": "pass", "photo_url": None, "notes": None},
                {"item_number": 6, "description": "Cable routing and strain relief", "result": "pass", "photo_url": None, "notes": None},
                {"item_number": 7, "description": "Mounting hardware present", "result": "pass", "photo_url": None, "notes": None},
                {"item_number": 8, "description": "Documentation included", "result": "pass", "photo_url": None, "notes": None},
            ]
            update_inspection(store, insp1["id"], InspectionUpdate(checklist_items=updated_items))
            complete_inspection(store, insp1["id"], "OP-001", "password123", "I verify all checks complete")
        
        # Create a defect for the failed unit
        from src.schemas import DefectCreate
        create_defect(store, DefectCreate(
            work_order_id=wo_ids[0],
            serial_number="SN-PM100-0002",
            defect_code="ELE-001",
            severity="major",
            defect_description="Voltage reading 12.80V exceeds maximum spec of 12.5V",
            reported_by="OP-001"
        ))
        
        # Pack verification for passed unit
        from src.schemas import PackVerificationCreate
        create_pack_verification(store, PackVerificationCreate(
            serial_number="SN-PM100-0001",
            container_barcode="BOX-2024-001",
            operator_id="OP-003"
        ))