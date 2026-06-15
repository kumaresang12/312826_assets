import uuid
from datetime import datetime, timedelta, date
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    TestCaseCreate, TestCaseUpdate,
    PageObjectCreate, PageObjectUpdate,
    TestExecutionCreate,
    DefectCreate, DefectUpdate,
    ParityValidationCreate,
    TeamMemberCreate, TeamMemberUpdate,
    TrainingSessionCreate, TrainingSessionUpdate,
    DocumentationCreate, DocumentationUpdate,
    MeetingCreate, MeetingUpdate,
)


# Helper functions
def _next_test_case_number(store: dict[str, Any]) -> str:
    count = len(store["test_cases"])
    return f"TC-{count + 1:03d}"


def _next_defect_number(store: dict[str, Any]) -> str:
    count = len(store["defects"])
    return f"DEF-{count + 1:03d}"


def _compute_sla_due_at(severity: str, created_at: datetime) -> datetime:
    if severity == "p0":
        return created_at + timedelta(hours=4)
    elif severity == "p1":
        return created_at + timedelta(hours=24)
    else:
        return created_at + timedelta(hours=48)


def _is_sla_breached(defect: dict) -> bool:
    if defect["status"] in ["resolved", "closed", "wont_fix"]:
        return False
    return datetime.utcnow() > defect["sla_due_at"]


def _compute_reuse_count(store: dict[str, Any], page_object_id: str) -> int:
    count = 0
    for tc in store["test_cases"].values():
        if page_object_id in (tc.get("page_objects_used") or []):
            count += 1
    return count


def _compute_tests_migrated(store: dict[str, Any], member_name: str) -> int:
    count = 0
    for tc in store["test_cases"].values():
        if tc.get("assigned_to") == member_name and tc.get("migration_status") in ["migrated", "validated"]:
            count += 1
    return count


def _compute_defects_resolved(store: dict[str, Any], member_name: str) -> int:
    count = 0
    for d in store["defects"].values():
        if d.get("assigned_to") == member_name and d.get("status") == "resolved":
            count += 1
    return count


def _compute_training_sessions_completed(store: dict[str, Any], member_id: str) -> int:
    count = 0
    for ts in store["training_sessions"].values():
        if member_id in (ts.get("attendees") or []) and ts.get("status") == "completed":
            count += 1
    return count


def _validate_page_objects_exist(store: dict[str, Any], page_object_ids: list[str]) -> Optional[str]:
    for po_id in page_object_ids:
        if po_id not in store["page_objects"]:
            return f"Page object with id {po_id} not found"
    return None


def _validate_team_members_exist(store: dict[str, Any], member_ids: list[str]) -> Optional[str]:
    for m_id in member_ids:
        if m_id not in store["team_members"]:
            return f"Team member with id {m_id} not found"
    return None


def _check_circular_parent(store: dict[str, Any], page_object_id: str, parent_id: str) -> bool:
    visited = set()
    current = parent_id
    while current:
        if current == page_object_id:
            return True
        if current in visited:
            break
        visited.add(current)
        po = store["page_objects"].get(current)
        if not po:
            break
        current = po.get("parent_component_id")
    return False


# Test Case Functions
def create_test_case(store: dict[str, Any], data: TestCaseCreate) -> dict:
    page_objects_used = data.page_objects_used or []
    if page_objects_used:
        error = _validate_page_objects_exist(store, page_objects_used)
        if error:
            return {"error": error}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "test_id": _next_test_case_number(store),
        **data.model_dump(),
        "migration_status": data.migration_status or "pending",
        "page_objects_used": page_objects_used,
        "created_at": now,
        "updated_at": now,
    }
    store["test_cases"][record_id] = record
    return record


def get_test_cases(
    store: dict[str, Any],
    search: str = None,
    category: str = None,
    migration_status: str = None,
    priority: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["test_cases"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or search_lower in str(i.get("description", "")).lower()]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    if migration_status:
        items = [i for i in items if i.get("migration_status") == migration_status]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_test_case(store: dict[str, Any], entity_id: str) -> Optional[dict]:
    return store["test_cases"].get(entity_id)


def update_test_case(store: dict[str, Any], entity_id: str, data: TestCaseUpdate) -> Optional[dict]:
    record = store["test_cases"].get(entity_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "page_objects_used" in update_data and update_data["page_objects_used"]:
        error = _validate_page_objects_exist(store, update_data["page_objects_used"])
        if error:
            return {"error": error}
    
    for field, value in update_data.items():
        if field not in ["test_id"]:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_test_case(store: dict[str, Any], entity_id: str) -> bool:
    if entity_id not in store["test_cases"]:
        return False
    
    # Cascade delete test executions
    exec_to_delete = [eid for eid, ex in store["test_executions"].items() if ex.get("test_case_id") == entity_id]
    for eid in exec_to_delete:
        del store["test_executions"][eid]
    
    # Cascade delete parity validations
    pv_to_delete = [pid for pid, pv in store["parity_validations"].items() if pv.get("test_case_id") == entity_id]
    for pid in pv_to_delete:
        del store["parity_validations"][pid]
    
    del store["test_cases"][entity_id]
    return True


# Page Object Functions
def create_page_object(store: dict[str, Any], data: PageObjectCreate) -> dict:
    if data.parent_component_id and data.parent_component_id not in store["page_objects"]:
        return {"error": f"Parent component with id {data.parent_component_id} not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": data.status or "draft",
        "reuse_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["page_objects"][record_id] = record
    return record


def get_page_objects(
    store: dict[str, Any],
    search: str = None,
    component_type: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["page_objects"].values())
    
    for item in items:
        item["reuse_count"] = _compute_reuse_count(store, item["id"])
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or search_lower in str(i.get("class_name", "")).lower()]
    
    if component_type:
        items = [i for i in items if i.get("component_type") == component_type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = order == "desc"
    if sort_by == "reuse_count":
        items.sort(key=lambda i: i.get("reuse_count", 0), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_page_object(store: dict[str, Any], entity_id: str) -> Optional[dict]:
    record = store["page_objects"].get(entity_id)
    if record:
        record["reuse_count"] = _compute_reuse_count(store, entity_id)
    return record


def update_page_object(store: dict[str, Any], entity_id: str, data: PageObjectUpdate) -> Optional[dict]:
    record = store["page_objects"].get(entity_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "parent_component_id" in update_data:
        parent_id = update_data["parent_component_id"]
        if parent_id:
            if parent_id not in store["page_objects"]:
                return {"error": f"Parent component with id {parent_id} not found"}
            if _check_circular_parent(store, entity_id, parent_id):
                return {"error": "Circular parent reference detected"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["reuse_count"] = _compute_reuse_count(store, entity_id)
    return record


def delete_page_object(store: dict[str, Any], entity_id: str) -> bool:
    if entity_id not in store["page_objects"]:
        return False
    
    # Remove references from TestCase page_objects_used arrays
    for tc in store["test_cases"].values():
        if entity_id in (tc.get("page_objects_used") or []):
            tc["page_objects_used"].remove(entity_id)
    
    del store["page_objects"][entity_id]
    return True


# Test Execution Functions
def create_test_execution(store: dict[str, Any], data: TestExecutionCreate) -> dict:
    if data.test_case_id not in store["test_cases"]:
        return {"error": f"Test case with id {data.test_case_id} not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
    }
    store["test_executions"][record_id] = record
    return record


def get_test_executions(
    store: dict[str, Any],
    test_case_id: str = None,
    framework: str = None,
    result: str = None,
    browser: str = None,
    execution_mode: str = None,
    date_from: date = None,
    date_to: date = None,
    sort_by: str = "executed_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["test_executions"].values())
    
    if test_case_id:
        items = [i for i in items if i.get("test_case_id") == test_case_id]
    
    if framework:
        items = [i for i in items if i.get("framework") == framework]
    
    if result:
        items = [i for i in items if i.get("result") == result]
    
    if browser:
        items = [i for i in items if i.get("browser") == browser]
    
    if execution_mode:
        items = [i for i in items if i.get("execution_mode") == execution_mode]
    
    if date_from:
        items = [i for i in items if i.get("executed_at") and i["executed_at"].date() >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("executed_at") and i["executed_at"].date() <= date_to]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_test_execution(store: dict[str, Any], entity_id: str) -> Optional[dict]:
    return store["test_executions"].get(entity_id)


def delete_test_execution(store: dict[str, Any], entity_id: str) -> bool:
    if entity_id not in store["test_executions"]:
        return False
    
    # Cascade delete related parity validations
    pv_to_delete = [pid for pid, pv in store["parity_validations"].items() 
                    if pv.get("playwright_execution_id") == entity_id or pv.get("selenium_execution_id") == entity_id]
    for pid in pv_to_delete:
        del store["parity_validations"][pid]
    
    del store["test_executions"][entity_id]
    return True


# Defect Functions
def create_defect(store: dict[str, Any], data: DefectCreate) -> dict:
    if data.test_case_id and data.test_case_id not in store["test_cases"]:
        return {"error": f"Test case with id {data.test_case_id} not found"}
    
    if data.test_execution_id and data.test_execution_id not in store["test_executions"]:
        return {"error": f"Test execution with id {data.test_execution_id} not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    sla_due_at = _compute_sla_due_at(data.severity, now)
    
    record = {
        "id": record_id,
        "defect_id": _next_defect_number(store),
        **data.model_dump(),
        "status": data.status or "open",
        "resolution_notes": None,
        "sla_due_at": sla_due_at,
        "is_sla_breached": False,
        "resolved_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["defects"][record_id] = record
    return record


def get_defects(
    store: dict[str, Any],
    search: str = None,
    severity: str = None,
    status: str = None,
    defect_type: str = None,
    test_case_id: str = None,
    assigned_to: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["defects"].values())
    
    for item in items:
        item["is_sla_breached"] = _is_sla_breached(item)
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower() or search_lower in str(i.get("description", "")).lower()]
    
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if defect_type:
        items = [i for i in items if i.get("defect_type") == defect_type]
    
    if test_case_id:
        items = [i for i in items if i.get("test_case_id") == test_case_id]
    
    if assigned_to:
        items = [i for i in items if i.get("assigned_to") == assigned_to]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_defect(store: dict[str, Any], entity_id: str) -> Optional[dict]:
    record = store["defects"].get(entity_id)
    if record:
        record["is_sla_breached"] = _is_sla_breached(record)
    return record


def update_defect(store: dict[str, Any], entity_id: str, data: DefectUpdate) -> Optional[dict]:
    record = store["defects"].get(entity_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        if field not in ["defect_id"]:
            record[field] = value
    
    # Auto-set resolved_at when status changes to resolved/closed
    if "status" in update_data and update_data["status"] in ["resolved", "closed"] and not record.get("resolved_at"):
        record["resolved_at"] = datetime.utcnow()
    
    record["updated_at"] = datetime.utcnow()
    record["is_sla_breached"] = _is_sla_breached(record)
    return record


def delete_defect(store: dict[str, Any], entity_id: str) -> bool:
    if entity_id not in store["defects"]:
        return False
    del store["defects"][entity_id]
    return True


# Parity Validation Functions
def create_parity_validation(store: dict[str, Any], data: ParityValidationCreate) -> dict:
    if data.test_case_id not in store["test_cases"]:
        return {"error": f"Test case with id {data.test_case_id} not found"}
    
    if data.playwright_execution_id not in store["test_executions"]:
        return {"error": f"Playwright execution with id {data.playwright_execution_id} not found"}
    
    if data.selenium_execution_id not in store["test_executions"]:
        return {"error": f"Selenium execution with id {data.selenium_execution_id} not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Compute execution time diff percent
    pw_duration = data.playwright_duration_ms
    se_duration = data.selenium_duration_ms
    if pw_duration > 0:
        execution_time_diff_percent = ((se_duration - pw_duration) / pw_duration) * 100
    else:
        execution_time_diff_percent = 0.0
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "execution_time_diff_percent": round(execution_time_diff_percent, 2),
        "created_at": now,
    }
    store["parity_validations"][record_id] = record
    return record


def get_parity_validations(
    store: dict[str, Any],
    test_case_id: str = None,
    validation_result: str = None,
    date_from: date = None,
    date_to: date = None,
    sort_by: str = "validated_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["parity_validations"].values())
    
    if test_case_id:
        items = [i for i in items if i.get("test_case_id") == test_case_id]
    
    if validation_result:
        items = [i for i in items if i.get("validation_result") == validation_result]
    
    if date_from:
        items = [i for i in items if i.get("validated_at") and i["validated_at"].date() >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("validated_at") and i["validated_at"].date() <= date_to]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_parity_validation(store: dict[str, Any], entity_id: str) -> Optional[dict]:
    return store["parity_validations"].get(entity_id)


def delete_parity_validation(store: dict[str, Any], entity_id: str) -> bool:
    if entity_id not in store["parity_validations"]:
        return False
    del store["parity_validations"][entity_id]
    return True


def get_parity_summary(store: dict[str, Any]) -> dict:
    items = list(store["parity_validations"].values())
    total = len(items)
    
    match_count = sum(1 for i in items if i.get("validation_result") == "match")
    mismatch_count = sum(1 for i in items if i.get("validation_result") == "mismatch")
    pending_count = sum(1 for i in items if i.get("validation_result") == "pending")
    
    parity_rate_percent = (match_count / total * 100) if total > 0 else 0.0
    
    time_diffs = [i.get("execution_time_diff_percent", 0) for i in items]
    avg_execution_time_diff_percent = sum(time_diffs) / len(time_diffs) if time_diffs else 0.0
    
    within_threshold = sum(1 for d in time_diffs if -15 <= d <= 15)
    exceeding_threshold = total - within_threshold
    
    return {
        "total_validations": total,
        "match_count": match_count,
        "mismatch_count": mismatch_count,
        "pending_count": pending_count,
        "parity_rate_percent": round(parity_rate_percent, 2),
        "avg_execution_time_diff_percent": round(avg_execution_time_diff_percent, 2),
        "tests_within_15_percent_threshold": within_threshold,
        "tests_exceeding_threshold": exceeding_threshold,
    }


# Team Member Functions
def create_team_member(store: dict[str, Any], data: TeamMemberCreate) -> dict:
    # Validate email uniqueness
    for member in store["team_members"].values():
        if member.get("email") == data.email:
            return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "proficiency_level": data.proficiency_level or "foundational",
        "tests_migrated": 0,
        "defects_resolved": 0,
        "training_sessions_completed": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["team_members"][record_id] = record
    return record


def get_team_members(
    store: dict[str, Any],
    search: str = None,
    role: str = None,
    proficiency_level: str = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["team_members"].values())
    
    for item in items:
        item["tests_migrated"] = _compute_tests_migrated(store, item["name"])
        item["defects_resolved"] = _compute_defects_resolved(store, item["name"])
        item["training_sessions_completed"] = _compute_training_sessions_completed(store, item["id"])
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or search_lower in str(i.get("email", "")).lower()]
    
    if role:
        items = [i for i in items if i.get("role") == role]
    
    if proficiency_level:
        items = [i for i in items if i.get("proficiency_level") == proficiency_level]
    
    reverse = order == "desc"
    if sort_by == "tests_migrated":
        items.sort(key=lambda i: i.get("tests_migrated", 0), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_team_member(store: dict[str, Any], entity_id: str) -> Optional[dict]:
    record = store["team_members"].get(entity_id)
    if record:
        record["tests_migrated"] = _compute_tests_migrated(store, record["name"])
        record["defects_resolved"] = _compute_defects_resolved(store, record["name"])
        record["training_sessions_completed"] = _compute_training_sessions_completed(store, entity_id)
    return record


def update_team_member(store: dict[str, Any], entity_id: str, data: TeamMemberUpdate) -> Optional[dict]:
    record = store["team_members"].get(entity_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate email uniqueness if changed
    if "email" in update_data and update_data["email"] != record.get("email"):
        for member in store["team_members"].values():
            if member["id"] != entity_id and member.get("email") == update_data["email"]:
                return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["tests_migrated"] = _compute_tests_migrated(store, record["name"])
    record["defects_resolved"] = _compute_defects_resolved(store, record["name"])
    record["training_sessions_completed"] = _compute_training_sessions_completed(store, entity_id)
    return record


def delete_team_member(store: dict[str, Any], entity_id: str) -> bool:
    if entity_id not in store["team_members"]:
        return False
    
    # Remove from training session attendees
    for ts in store["training_sessions"].values():
        if entity_id in (ts.get("attendees") or []):
            ts["attendees"].remove(entity_id)
    
    # Remove from meeting attendees
    for meeting in store["meetings"].values():
        if entity_id in (meeting.get("attendees") or []):
            meeting["attendees"].remove(entity_id)
    
    del store["team_members"][entity_id]
    return True


# Training Session Functions
def create_training_session(store: dict[str, Any], data: TrainingSessionCreate) -> dict:
    attendees = data.attendees or []
    if attendees:
        error = _validate_team_members_exist(store, attendees)
        if error:
            return {"error": error}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": data.status or "scheduled",
        "attendees": attendees,
        "created_at": now,
        "updated_at": now,
    }
    store["training_sessions"][record_id] = record
    return record


def get_training_sessions(
    store: dict[str, Any],
    search: str = None,
    session_type: str = None,
    status: str = None,
    date_from: date = None,
    date_to: date = None,
    sort_by: str = "scheduled_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["training_sessions"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower() or search_lower in str(i.get("description", "")).lower()]
    
    if session_type:
        items = [i for i in items if i.get("session_type") == session_type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if date_from:
        items = [i for i in items if i.get("scheduled_at") and i["scheduled_at"].date() >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("scheduled_at") and i["scheduled_at"].date() <= date_to]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_training_session(store: dict[str, Any], entity_id: str) -> Optional[dict]:
    return store["training_sessions"].get(entity_id)


def update_training_session(store: dict[str, Any], entity_id: str, data: TrainingSessionUpdate) -> Optional[dict]:
    record = store["training_sessions"].get(entity_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "attendees" in update_data and update_data["attendees"]:
        error = _validate_team_members_exist(store, update_data["attendees"])
        if error:
            return {"error": error}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_training_session(store: dict[str, Any], entity_id: str) -> bool:
    if entity_id not in store["training_sessions"]:
        return False
    del store["training_sessions"][entity_id]
    return True


# Documentation Functions
def create_documentation(store: dict[str, Any], data: DocumentationCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": data.status or "draft",
        "tags": data.tags or [],
        "created_at": now,
        "updated_at": now,
    }
    store["documentation"][record_id] = record
    return record


def get_documentation_list(
    store: dict[str, Any],
    search: str = None,
    doc_type: str = None,
    status: str = None,
    sort_by: str = "updated_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["documentation"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower() or search_lower in str(i.get("content", "")).lower()]
    
    if doc_type:
        items = [i for i in items if i.get("doc_type") == doc_type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_documentation_item(store: dict[str, Any], entity_id: str) -> Optional[dict]:
    return store["documentation"].get(entity_id)


def update_documentation(store: dict[str, Any], entity_id: str, data: DocumentationUpdate) -> Optional[dict]:
    record = store["documentation"].get(entity_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_documentation(store: dict[str, Any], entity_id: str) -> bool:
    if entity_id not in store["documentation"]:
        return False
    del store["documentation"][entity_id]
    return True


# Meeting Functions
def create_meeting(store: dict[str, Any], data: MeetingCreate) -> dict:
    attendees = data.attendees or []
    if attendees:
        error = _validate_team_members_exist(store, attendees)
        if error:
            return {"error": error}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": data.status or "scheduled",
        "attendees": attendees,
        "meeting_notes": None,
        "action_items": [],
        "created_at": now,
        "updated_at": now,
    }
    store["meetings"][record_id] = record
    return record


def get_meetings(
    store: dict[str, Any],
    search: str = None,
    meeting_type: str = None,
    status: str = None,
    date_from: date = None,
    date_to: date = None,
    sort_by: str = "scheduled_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["meetings"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower() or search_lower in str(i.get("description", "")).lower()]
    
    if meeting_type:
        items = [i for i in items if i.get("meeting_type") == meeting_type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if date_from:
        items = [i for i in items if i.get("scheduled_at") and i["scheduled_at"].date() >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("scheduled_at") and i["scheduled_at"].date() <= date_to]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_meeting(store: dict[str, Any], entity_id: str) -> Optional[dict]:
    return store["meetings"].get(entity_id)


def update_meeting(store: dict[str, Any], entity_id: str, data: MeetingUpdate) -> Optional[dict]:
    record = store["meetings"].get(entity_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "attendees" in update_data and update_data["attendees"]:
        error = _validate_team_members_exist(store, update_data["attendees"])
        if error:
            return {"error": error}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_meeting(store: dict[str, Any], entity_id: str) -> bool:
    if entity_id not in store["meetings"]:
        return False
    del store["meetings"][entity_id]
    return True


# Dashboard Stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    test_cases = list(store["test_cases"].values())
    page_objects = list(store["page_objects"].values())
    defects = list(store["defects"].values())
    parity_validations = list(store["parity_validations"].values())
    test_executions = list(store["test_executions"].values())
    team_members = list(store["team_members"].values())
    
    total_tests = len(test_cases)
    migrated_tests = sum(1 for tc in test_cases if tc.get("migration_status") in ["migrated", "validated"])
    validated_tests = sum(1 for tc in test_cases if tc.get("migration_status") == "validated")
    pending_tests = sum(1 for tc in test_cases if tc.get("migration_status") == "pending")
    
    migration_progress_percent = (migrated_tests / total_tests * 100) if total_tests > 0 else 0.0
    
    # Parity pass rate
    parity_matches = sum(1 for pv in parity_validations if pv.get("validation_result") == "match")
    parity_pass_rate = (parity_matches / len(parity_validations) * 100) if parity_validations else 0.0
    
    # Open defects by severity
    open_defects_p0 = sum(1 for d in defects if d.get("severity") == "p0" and d.get("status") not in ["resolved", "closed", "wont_fix"])
    open_defects_p1 = sum(1 for d in defects if d.get("severity") == "p1" and d.get("status") not in ["resolved", "closed", "wont_fix"])
    open_defects_p2 = sum(1 for d in defects if d.get("severity") == "p2" and d.get("status") not in ["resolved", "closed", "wont_fix"])
    
    # Page objects implemented
    page_objects_implemented = sum(1 for po in page_objects if po.get("status") in ["implemented", "tested"])
    
    # Component reuse percent
    if page_objects:
        total_reuse = sum(_compute_reuse_count(store, po["id"]) for po in page_objects)
        avg_reuse = total_reuse / len(page_objects)
        component_reuse_percent = min(avg_reuse * 10, 100)  # Normalize
    else:
        component_reuse_percent = 0.0
    
    # Avg execution time diff
    time_diffs = [pv.get("execution_time_diff_percent", 0) for pv in parity_validations]
    avg_execution_time_diff_percent = sum(time_diffs) / len(time_diffs) if time_diffs else 0.0
    
    # Flakiness rate
    if test_executions:
        error_executions = sum(1 for ex in test_executions if ex.get("result") in ["error", "failed"])
        flakiness_rate = (error_executions / len(test_executions) * 100)
    else:
        flakiness_rate = 0.0
    
    # Team proficiency
    if team_members:
        foundational_count = sum(1 for m in team_members if m.get("proficiency_level") == "foundational")
        intermediate_count = sum(1 for m in team_members if m.get("proficiency_level") == "intermediate")
        team_foundational_proficiency = foundational_count / len(team_members) * 100
        team_intermediate_proficiency = intermediate_count / len(team_members) * 100
    else:
        team_foundational_proficiency = 0.0
        team_intermediate_proficiency = 0.0
    
    return {
        "total_tests": total_tests,
        "migrated_tests": migrated_tests,
        "validated_tests": validated_tests,
        "pending_tests": pending_tests,
        "migration_progress_percent": round(migration_progress_percent, 2),
        "parity_pass_rate": round(parity_pass_rate, 2),
        "open_defects_p0": open_defects_p0,
        "open_defects_p1": open_defects_p1,
        "open_defects_p2": open_defects_p2,
        "page_objects_implemented": page_objects_implemented,
        "component_reuse_percent": round(component_reuse_percent, 2),
        "avg_execution_time_diff_percent": round(avg_execution_time_diff_percent, 2),
        "flakiness_rate": round(flakiness_rate, 2),
        "team_foundational_proficiency": round(team_foundational_proficiency, 2),
        "team_intermediate_proficiency": round(team_intermediate_proficiency, 2),
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["team_members"]:
        return
    
    # Create team members
    tm1 = create_team_member(store, TeamMemberCreate(
        name="Sarah Chen",
        email="sarah.chen@example.com",
        role="lead",
        proficiency_level="advanced",
        notes="Migration project lead with 8 years of experience"
    ))
    
    tm2 = create_team_member(store, TeamMemberCreate(
        name="Marcus Johnson",
        email="marcus.johnson@example.com",
        role="senior_developer",
        proficiency_level="advanced",
        notes="Selenium expert, previously led automation at TechCorp"
    ))
    
    tm3 = create_team_member(store, TeamMemberCreate(
        name="Emily Rodriguez",
        email="emily.rodriguez@example.com",
        role="developer",
        proficiency_level="intermediate",
        notes="Full stack developer transitioning to test automation"
    ))
    
    tm4 = create_team_member(store, TeamMemberCreate(
        name="James Wilson",
        email="james.wilson@example.com",
        role="tester",
        proficiency_level="foundational",
        notes="Manual tester learning automation skills"
    ))
    
    # Create page objects
    po1 = create_page_object(store, PageObjectCreate(
        name="Login Page",
        class_name="LoginPage",
        description="Page object for user authentication flow",
        component_type="base_page",
        file_path="src/pages/LoginPage.java",
        status="implemented",
        locators={"username": "#username", "password": "#password", "submit": "#login-btn"},
        methods=["login", "getErrorMessage", "clearForm"],
        wait_strategies=["waitForLoginForm", "waitForDashboard"]
    ))
    
    po2 = create_page_object(store, PageObjectCreate(
        name="Navigation Menu",
        class_name="NavigationComponent",
        description="Reusable navigation component for main menu",
        component_type="navigation_component",
        file_path="src/components/NavigationComponent.java",
        status="implemented",
        locators={"menu": "#main-nav", "logout": "#logout-link"},
        methods=["navigateTo", "getCurrentPage", "logout"]
    ))
    
    po3 = create_page_object(store, PageObjectCreate(
        name="User Form",
        class_name="UserFormComponent",
        description="Form component for user data entry and validation",
        component_type="form_component",
        file_path="src/components/UserFormComponent.java",
        status="tested",
        locators={"firstName": "#first-name", "lastName": "#last-name", "email": "#email"},
        methods=["fillForm", "submitForm", "validateRequired", "getValidationErrors"]
    ))
    
    po4 = create_page_object(store, PageObjectCreate(
        name="Data Table",
        class_name="DataTableComponent",
        description="Generic data table with sorting and filtering",
        component_type="table_component",
        file_path="src/components/DataTableComponent.java",
        status="draft",
        locators={"table": ".data-table", "header": ".table-header", "rows": ".table-row"},
        methods=["getRowCount", "sortByColumn", "filterByValue", "getRowData"]
    ))
    
    # Create test cases
    tc1 = create_test_case(store, TestCaseCreate(
        name="User Login with Valid Credentials",
        description="Verify user can login with valid username and password",
        category="authentication",
        priority="p0",
        migration_status="validated",
        playwright_file_path="tests/auth/login.spec.ts",
        selenium_file_path="tests/auth/LoginTest.java",
        assigned_to="Sarah Chen",
        page_objects_used=[po1["id"], po2["id"]],
        estimated_effort_hours=2.0,
        actual_effort_hours=1.5
    ))
    
    tc2 = create_test_case(store, TestCaseCreate(
        name="User Login with Invalid Password",
        description="Verify appropriate error message for invalid password",
        category="authentication",
        priority="p1",
        migration_status="migrated",
        playwright_file_path="tests/auth/login-invalid.spec.ts",
        selenium_file_path="tests/auth/LoginInvalidTest.java",
        assigned_to="Marcus Johnson",
        page_objects_used=[po1["id"]],
        estimated_effort_hours=1.5,
        actual_effort_hours=1.0
    ))
    
    tc3 = create_test_case(store, TestCaseCreate(
        name="Create New User Profile",
        description="Verify user can create new profile with all required fields",
        category="core_workflow",
        priority="p0",
        migration_status="in_progress",
        playwright_file_path="tests/user/create-profile.spec.ts",
        assigned_to="Emily Rodriguez",
        page_objects_used=[po2["id"], po3["id"]],
        estimated_effort_hours=4.0
    ))
    
    tc4 = create_test_case(store, TestCaseCreate(
        name="Form Validation - Required Fields",
        description="Verify form shows validation errors for missing required fields",
        category="data_entry_validation",
        priority="p1",
        migration_status="pending",
        playwright_file_path="tests/validation/required-fields.spec.ts",
        page_objects_used=[po3["id"]],
        estimated_effort_hours=2.5
    ))
    
    tc5 = create_test_case(store, TestCaseCreate(
        name="Search Users by Name",
        description="Verify search functionality returns correct results",
        category="search_filtering",
        priority="p2",
        migration_status="pending",
        playwright_file_path="tests/search/user-search.spec.ts",
        page_objects_used=[po4["id"]],
        estimated_effort_hours=3.0
    ))
    
    # Create test executions
    now = datetime.utcnow()
    
    ex1 = create_test_execution(store, TestExecutionCreate(
        test_case_id=tc1["id"],
        framework="playwright",
        result="passed",
        browser="chrome",
        execution_mode="headless",
        duration_ms=2500,
        executed_by="Sarah Chen",
        executed_at=now - timedelta(days=2)
    ))
    
    ex2 = create_test_execution(store, TestExecutionCreate(
        test_case_id=tc1["id"],
        framework="selenium",
        result="passed",
        browser="chrome",
        execution_mode="headless",
        duration_ms=2800,
        executed_by="Sarah Chen",
        executed_at=now - timedelta(days=2)
    ))
    
    ex3 = create_test_execution(store, TestExecutionCreate(
        test_case_id=tc2["id"],
        framework="playwright",
        result="passed",
        browser="firefox",
        execution_mode="headless",
        duration_ms=1800,
        executed_by="Marcus Johnson",
        executed_at=now - timedelta(days=1)
    ))
    
    ex4 = create_test_execution(store, TestExecutionCreate(
        test_case_id=tc2["id"],
        framework="selenium",
        result="failed",
        browser="firefox",
        execution_mode="headless",
        duration_ms=2100,
        error_message="Element not found: #error-message",
        stack_trace="org.openqa.selenium.NoSuchElementException...",
        executed_by="Marcus Johnson",
        executed_at=now - timedelta(days=1)
    ))
    
    # Create parity validations
    create_parity_validation(store, ParityValidationCreate(
        test_case_id=tc1["id"],
        playwright_execution_id=ex1["id"],
        selenium_execution_id=ex2["id"],
        validation_result="match",
        playwright_result="passed",
        selenium_result="passed",
        playwright_duration_ms=2500,
        selenium_duration_ms=2800,
        validated_by="Sarah Chen",
        validated_at=now - timedelta(days=2)
    ))
    
    create_parity_validation(store, ParityValidationCreate(
        test_case_id=tc2["id"],
        playwright_execution_id=ex3["id"],
        selenium_execution_id=ex4["id"],
        validation_result="mismatch",
        playwright_result="passed",
        selenium_result="failed",
        playwright_duration_ms=1800,
        selenium_duration_ms=2100,
        mismatch_details="Playwright passes but Selenium fails due to locator issue",
        validated_by="Marcus Johnson",
        validated_at=now - timedelta(days=1)
    ))
    
    # Create defects
    create_defect(store, DefectCreate(
        title="Selenium locator mismatch for error message",
        description="The #error-message locator works in Playwright but fails in Selenium. Need to investigate timing or element visibility differences.",
        severity="p1",
        status="open",
        defect_type="locator_issue",
        test_case_id=tc2["id"],
        test_execution_id=ex4["id"],
        assigned_to="Marcus Johnson",
        reported_by="Marcus Johnson"
    ))
    
    create_defect(store, DefectCreate(
        title="Flaky timeout on navigation after login",
        description="Intermittent timeout when waiting for dashboard to load after successful login in Selenium tests.",
        severity="p2",
        status="in_progress",
        defect_type="timing_issue",
        test_case_id=tc1["id"],
        assigned_to="Emily Rodriguez",
        reported_by="Sarah Chen"
    ))
    
    # Create training sessions
    create_training_session(store, TrainingSessionCreate(
        title="Selenium WebDriver Fundamentals",
        description="Introduction to Selenium WebDriver architecture and basic usage",
        session_type="walkthrough",
        status="completed",
        scheduled_at=now - timedelta(days=7),
        duration_minutes=120,
        presenter="Marcus Johnson",
        attendees=[tm3["id"], tm4["id"]],
        recording_url="https://recordings.example.com/selenium-fundamentals",
        materials_url="https://docs.example.com/selenium-training"
    ))
    
    create_training_session(store, TrainingSessionCreate(
        title="Page Object Model Best Practices",
        description="Hands-on session covering POM design patterns and implementation",
        session_type="hands_on",
        status="scheduled",
        scheduled_at=now + timedelta(days=3),
        duration_minutes=90,
        presenter="Sarah Chen",
        attendees=[tm2["id"], tm3["id"], tm4["id"]]
    ))
    
    # Create documentation
    create_documentation(store, DocumentationCreate(
        title="Selenium Framework Architecture Guide",
        doc_type="framework_architecture",
        status="published",
        content="# Selenium Framework Architecture\n\n## Overview\nThis document describes the architecture of our Selenium test framework...",
        file_path="docs/architecture/selenium-framework.md",
        version="1.0.0",
        author="Sarah Chen",
        reviewer="Marcus Johnson",
        tags=["selenium", "architecture", "framework"]
    ))
    
    create_documentation(store, DocumentationCreate(
        title="Page Object Implementation Guide",
        doc_type="page_object_guide",
        status="review",
        content="# Page Object Implementation\n\n## Introduction\nThis guide covers best practices for implementing page objects...",
        file_path="docs/guides/page-objects.md",
        version="0.9.0",
        author="Marcus Johnson",
        tags=["page-object", "best-practices"]
    ))
    
    # Create meetings
    create_meeting(store, MeetingCreate(
        title="Weekly Migration Status Review",
        description="Review migration progress, blockers, and upcoming tasks",
        meeting_type="status_review",
        status="scheduled",
        scheduled_at=now + timedelta(days=1),
        duration_minutes=60,
        organizer="Sarah Chen",
        attendees=[tm1["id"], tm2["id"], tm3["id"], tm4["id"]],
        agenda="1. Progress update\n2. Blocker discussion\n3. Next week planning",
        meeting_link="https://meet.example.com/migration-weekly"
    ))
    
    create_meeting(store, MeetingCreate(
        title="Defect Triage Session",
        description="Review and prioritize open defects from migration testing",
        meeting_type="defect_triage",
        status="completed",
        scheduled_at=now - timedelta(days=3),
        duration_minutes=45,
        organizer="Marcus Johnson",
        attendees=[tm1["id"], tm2["id"]],
        agenda="1. Review P0 defects\n2. Assign owners\n3. Set resolution timeline",
        meeting_notes="Reviewed 3 P0 defects, all assigned with target resolution dates.",
        action_items=["Marcus to fix locator issue by Friday", "Emily to investigate timing issue"]
    ))