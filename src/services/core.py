import uuid
from datetime import datetime, timedelta, date
from typing import Any, Optional, List, Tuple

from src.database import get_store
from src.schemas import (
    PlaywrightTestCreate, PlaywrightTestUpdate,
    PageObjectCreate, PageObjectUpdate,
    SeleniumTestCreate, SeleniumTestUpdate,
    TestExecutionCreate,
    DefectCreate, DefectUpdate,
    ParityValidationCreate,
    TeamMemberCreate, TeamMemberUpdate,
    DocumentationCreate, DocumentationUpdate
)


# SLA hours by priority
SLA_HOURS = {"P0": 4, "P1": 24, "P2": 48, "P3": 72}


# ============ PlaywrightTest Functions ============

def create_playwright_test(store: dict[str, Any], data: PlaywrightTestCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "migration_status": "pending",
        "tags": data.tags or [],
        "created_at": now,
        "updated_at": now,
    }
    store["playwright_tests"][record_id] = record
    return record


def get_playwright_test(store: dict[str, Any], test_id: str) -> Optional[dict]:
    return store["playwright_tests"].get(test_id)


def get_playwright_tests(
    store: dict[str, Any],
    category: str = None,
    priority: str = None,
    migration_status: str = None,
    search: str = None,
    sort_by: str = None,
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["playwright_tests"].values())

    if category:
        items = [i for i in items if i.get("category") == category]
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    if migration_status:
        items = [i for i in items if i.get("migration_status") == migration_status]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or search_lower in str(i.get("description", "")).lower()]

    sort_key = sort_by or "created_at"
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_key) or "", reverse=reverse)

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


def update_playwright_test(store: dict[str, Any], test_id: str, data: PlaywrightTestUpdate) -> Optional[dict]:
    record = store["playwright_tests"].get(test_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_playwright_test(store: dict[str, Any], test_id: str) -> Tuple[bool, Optional[str]]:
    if test_id not in store["playwright_tests"]:
        return False, "not_found"
    
    # Check for linked Selenium tests
    for st in store["selenium_tests"].values():
        if st.get("playwright_test_id") == test_id:
            return False, "has_references"
    
    del store["playwright_tests"][test_id]
    return True, None


def import_playwright_tests_batch(store: dict[str, Any], tests: List[PlaywrightTestCreate]) -> dict:
    imported_count = 0
    failed_count = 0
    errors = []

    existing_paths = {t.get("source_file_path") for t in store["playwright_tests"].values()}

    for test in tests:
        if test.source_file_path in existing_paths:
            failed_count += 1
            errors.append(f"Duplicate source_file_path: {test.source_file_path}")
            continue
        try:
            create_playwright_test(store, test)
            existing_paths.add(test.source_file_path)
            imported_count += 1
        except Exception as e:
            failed_count += 1
            errors.append(str(e))

    return {
        "imported_count": imported_count,
        "failed_count": failed_count,
        "errors": errors
    }


# ============ PageObject Functions ============

def create_page_object(store: dict[str, Any], data: PageObjectCreate) -> Tuple[Optional[dict], Optional[str]]:
    # Validate dependencies exist
    if data.dependencies:
        for dep_id in data.dependencies:
            if dep_id not in store["page_objects"]:
                return None, f"Dependency page object not found: {dep_id}"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "draft",
        "reuse_count": 0,
        "locators": data.locators or {},
        "methods": data.methods or [],
        "dependencies": data.dependencies or [],
        "created_at": now,
        "updated_at": now,
    }
    store["page_objects"][record_id] = record
    return record, None


def get_page_object(store: dict[str, Any], obj_id: str) -> Optional[dict]:
    record = store["page_objects"].get(obj_id)
    if record:
        record["reuse_count"] = _calculate_reuse_count(store, obj_id)
    return record


def get_page_objects(
    store: dict[str, Any],
    component_type: str = None,
    status: str = None,
    search: str = None,
    sort_by: str = None,
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["page_objects"].values())

    if component_type:
        items = [i for i in items if i.get("component_type") == component_type]
    if status:
        items = [i for i in items if i.get("status") == status]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or search_lower in str(i.get("class_name", "")).lower()]

    # Update reuse counts
    for item in items:
        item["reuse_count"] = _calculate_reuse_count(store, item["id"])

    sort_key = sort_by or "created_at"
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_key) or "", reverse=reverse)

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


def update_page_object(store: dict[str, Any], obj_id: str, data: PageObjectUpdate) -> Tuple[Optional[dict], Optional[str]]:
    record = store["page_objects"].get(obj_id)
    if not record:
        return None, "not_found"

    update_data = data.model_dump(exclude_unset=True)
    
    # Validate dependencies if being updated
    if "dependencies" in update_data and update_data["dependencies"]:
        for dep_id in update_data["dependencies"]:
            if dep_id not in store["page_objects"]:
                return None, f"Dependency page object not found: {dep_id}"

    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["reuse_count"] = _calculate_reuse_count(store, obj_id)
    return record, None


def delete_page_object(store: dict[str, Any], obj_id: str) -> Tuple[bool, Optional[str]]:
    if obj_id not in store["page_objects"]:
        return False, "not_found"
    
    # Check if in use
    for st in store["selenium_tests"].values():
        if obj_id in (st.get("page_objects_used") or []):
            return False, "in_use"
    
    del store["page_objects"][obj_id]
    return True, None


def _calculate_reuse_count(store: dict[str, Any], page_object_id: str) -> int:
    count = 0
    for st in store["selenium_tests"].values():
        if page_object_id in (st.get("page_objects_used") or []):
            count += 1
    return count


# ============ SeleniumTest Functions ============

def create_selenium_test(store: dict[str, Any], data: SeleniumTestCreate) -> Tuple[Optional[dict], Optional[str]]:
    # Verify playwright_test_id exists
    playwright_test = store["playwright_tests"].get(data.playwright_test_id)
    if not playwright_test:
        return None, f"Playwright test not found: {data.playwright_test_id}"

    # Verify page_objects_used exist
    if data.page_objects_used:
        for po_id in data.page_objects_used:
            if po_id not in store["page_objects"]:
                return None, f"Page object not found: {po_id}"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "draft",
        "execution_time_ms": None,
        "page_objects_used": data.page_objects_used or [],
        "playwright_test_name": playwright_test["name"],
        "created_at": now,
        "updated_at": now,
    }
    store["selenium_tests"][record_id] = record

    # Update playwright test status to in_progress
    if playwright_test["migration_status"] == "pending":
        playwright_test["migration_status"] = "in_progress"
        playwright_test["updated_at"] = now

    return record, None


def get_selenium_test(store: dict[str, Any], test_id: str) -> Optional[dict]:
    record = store["selenium_tests"].get(test_id)
    if record:
        playwright_test = store["playwright_tests"].get(record["playwright_test_id"])
        record["playwright_test_name"] = playwright_test["name"] if playwright_test else "Unknown"
    return record


def get_selenium_tests(
    store: dict[str, Any],
    category: str = None,
    status: str = None,
    playwright_test_id: str = None,
    search: str = None,
    sort_by: str = None,
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["selenium_tests"].values())

    # Add playwright_test_name
    for item in items:
        playwright_test = store["playwright_tests"].get(item.get("playwright_test_id"))
        item["playwright_test_name"] = playwright_test["name"] if playwright_test else "Unknown"

    if category:
        items = [i for i in items if i.get("category") == category]
    if status:
        items = [i for i in items if i.get("status") == status]
    if playwright_test_id:
        items = [i for i in items if i.get("playwright_test_id") == playwright_test_id]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or search_lower in str(i.get("description", "")).lower()]

    sort_key = sort_by or "created_at"
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_key) or "", reverse=reverse)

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


def update_selenium_test(store: dict[str, Any], test_id: str, data: SeleniumTestUpdate) -> Tuple[Optional[dict], Optional[str]]:
    record = store["selenium_tests"].get(test_id)
    if not record:
        return None, "not_found"

    update_data = data.model_dump(exclude_unset=True)

    # Verify page_objects_used if being updated
    if "page_objects_used" in update_data and update_data["page_objects_used"]:
        for po_id in update_data["page_objects_used"]:
            if po_id not in store["page_objects"]:
                return None, f"Page object not found: {po_id}"

    old_status = record.get("status")
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()

    # Update playwright test status if selenium test is validated
    new_status = record.get("status")
    if new_status == "validated" and old_status != "validated":
        playwright_test = store["playwright_tests"].get(record["playwright_test_id"])
        if playwright_test:
            playwright_test["migration_status"] = "validated"
            playwright_test["updated_at"] = datetime.utcnow()

    # Update playwright_test_name
    playwright_test = store["playwright_tests"].get(record["playwright_test_id"])
    record["playwright_test_name"] = playwright_test["name"] if playwright_test else "Unknown"

    return record, None


def delete_selenium_test(store: dict[str, Any], test_id: str) -> bool:
    record = store["selenium_tests"].get(test_id)
    if not record:
        return False

    playwright_test_id = record.get("playwright_test_id")

    # Delete related test executions
    exec_ids_to_delete = [eid for eid, e in store["test_executions"].items() if e.get("selenium_test_id") == test_id]
    for eid in exec_ids_to_delete:
        del store["test_executions"][eid]

    # Update defects pointing to this test
    for defect in store["defects"].values():
        if defect.get("selenium_test_id") == test_id:
            defect["selenium_test_id"] = None
            defect["selenium_test_name"] = None

    del store["selenium_tests"][test_id]

    # Check if playwright test should revert to pending
    if playwright_test_id:
        has_other_selenium_tests = any(
            st.get("playwright_test_id") == playwright_test_id
            for st in store["selenium_tests"].values()
        )
        if not has_other_selenium_tests:
            playwright_test = store["playwright_tests"].get(playwright_test_id)
            if playwright_test:
                playwright_test["migration_status"] = "pending"
                playwright_test["updated_at"] = datetime.utcnow()

    return True


# ============ TestExecution Functions ============

def create_test_execution(store: dict[str, Any], data: TestExecutionCreate) -> Tuple[Optional[dict], Optional[str]]:
    selenium_test = store["selenium_tests"].get(data.selenium_test_id)
    if not selenium_test:
        return None, f"Selenium test not found: {data.selenium_test_id}"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "selenium_test_name": selenium_test["name"],
        "executed_at": now,
    }
    store["test_executions"][record_id] = record

    # Update selenium test execution_time_ms
    if data.duration_ms is not None:
        selenium_test["execution_time_ms"] = data.duration_ms
        selenium_test["updated_at"] = now

    return record, None


def get_test_execution(store: dict[str, Any], exec_id: str) -> Optional[dict]:
    record = store["test_executions"].get(exec_id)
    if record:
        selenium_test = store["selenium_tests"].get(record["selenium_test_id"])
        record["selenium_test_name"] = selenium_test["name"] if selenium_test else "Unknown"
    return record


def get_test_executions(
    store: dict[str, Any],
    selenium_test_id: str = None,
    browser: str = None,
    execution_mode: str = None,
    result: str = None,
    date_from: date = None,
    date_to: date = None,
    sort_by: str = None,
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["test_executions"].values())

    # Add selenium_test_name
    for item in items:
        selenium_test = store["selenium_tests"].get(item.get("selenium_test_id"))
        item["selenium_test_name"] = selenium_test["name"] if selenium_test else "Unknown"

    if selenium_test_id:
        items = [i for i in items if i.get("selenium_test_id") == selenium_test_id]
    if browser:
        items = [i for i in items if i.get("browser") == browser]
    if execution_mode:
        items = [i for i in items if i.get("execution_mode") == execution_mode]
    if result:
        items = [i for i in items if i.get("result") == result]
    if date_from:
        items = [i for i in items if i.get("executed_at") and i["executed_at"].date() >= date_from]
    if date_to:
        items = [i for i in items if i.get("executed_at") and i["executed_at"].date() <= date_to]

    sort_key = sort_by or "executed_at"
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_key) or "", reverse=reverse)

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


def delete_test_execution(store: dict[str, Any], exec_id: str) -> bool:
    if exec_id not in store["test_executions"]:
        return False

    # Update defects pointing to this execution
    for defect in store["defects"].values():
        if defect.get("test_execution_id") == exec_id:
            defect["test_execution_id"] = None

    del store["test_executions"][exec_id]
    return True


# ============ Defect Functions ============

def _next_defect_number(store: dict[str, Any]) -> str:
    count = len(store["defects"])
    return f"DEF-{count + 1:03d}"


def create_defect(store: dict[str, Any], data: DefectCreate) -> Tuple[Optional[dict], Optional[str]]:
    # Verify selenium_test_id if provided
    selenium_test_name = None
    if data.selenium_test_id:
        selenium_test = store["selenium_tests"].get(data.selenium_test_id)
        if not selenium_test:
            return None, f"Selenium test not found: {data.selenium_test_id}"
        selenium_test_name = selenium_test["name"]

    # Verify test_execution_id if provided
    if data.test_execution_id:
        if data.test_execution_id not in store["test_executions"]:
            return None, f"Test execution not found: {data.test_execution_id}"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    sla_hours = SLA_HOURS.get(data.priority, 72)
    sla_due_at = now + timedelta(hours=sla_hours)

    record = {
        "id": record_id,
        "defect_number": _next_defect_number(store),
        **data.model_dump(),
        "status": "open",
        "selenium_test_name": selenium_test_name,
        "sla_due_at": sla_due_at,
        "sla_breached": False,
        "resolved_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["defects"][record_id] = record
    return record, None


def get_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    record = store["defects"].get(defect_id)
    if record:
        record["sla_breached"] = _is_sla_breached(record)
        if record.get("selenium_test_id"):
            selenium_test = store["selenium_tests"].get(record["selenium_test_id"])
            record["selenium_test_name"] = selenium_test["name"] if selenium_test else None
    return record


def get_defects(
    store: dict[str, Any],
    priority: str = None,
    status: str = None,
    defect_type: str = None,
    selenium_test_id: str = None,
    assigned_to: str = None,
    search: str = None,
    sort_by: str = None,
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["defects"].values())

    # Update computed fields
    for item in items:
        item["sla_breached"] = _is_sla_breached(item)
        if item.get("selenium_test_id"):
            selenium_test = store["selenium_tests"].get(item["selenium_test_id"])
            item["selenium_test_name"] = selenium_test["name"] if selenium_test else None

    if priority:
        items = [i for i in items if i.get("priority") == priority]
    if status:
        items = [i for i in items if i.get("status") == status]
    if defect_type:
        items = [i for i in items if i.get("defect_type") == defect_type]
    if selenium_test_id:
        items = [i for i in items if i.get("selenium_test_id") == selenium_test_id]
    if assigned_to:
        items = [i for i in items if i.get("assigned_to") == assigned_to]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower() or search_lower in str(i.get("description", "")).lower()]

    sort_key = sort_by or "created_at"
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_key) or "", reverse=reverse)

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


def update_defect(store: dict[str, Any], defect_id: str, data: DefectUpdate) -> Optional[dict]:
    record = store["defects"].get(defect_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    old_status = record.get("status")

    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()

    new_status = record.get("status")
    if new_status in ["resolved", "closed"] and old_status not in ["resolved", "closed"]:
        record["resolved_at"] = datetime.utcnow()

    record["sla_breached"] = _is_sla_breached(record)

    if record.get("selenium_test_id"):
        selenium_test = store["selenium_tests"].get(record["selenium_test_id"])
        record["selenium_test_name"] = selenium_test["name"] if selenium_test else None

    return record


def delete_defect(store: dict[str, Any], defect_id: str) -> bool:
    if defect_id not in store["defects"]:
        return False
    del store["defects"][defect_id]
    return True


def _is_sla_breached(defect: dict) -> bool:
    if defect.get("status") in ["resolved", "closed", "deferred"]:
        return False
    sla_due_at = defect.get("sla_due_at")
    if not sla_due_at:
        return False
    return datetime.utcnow() > sla_due_at


# ============ ParityValidation Functions ============

def create_parity_validation(store: dict[str, Any], data: ParityValidationCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    playwright_pass_rate = (data.playwright_tests_passed / data.playwright_tests_run * 100) if data.playwright_tests_run > 0 else 0
    selenium_pass_rate = (data.selenium_tests_passed / data.selenium_tests_run * 100) if data.selenium_tests_run > 0 else 0
    parity_percentage = min(playwright_pass_rate, selenium_pass_rate)

    if parity_percentage >= 98:
        validation_result = "matched"
    elif parity_percentage >= 90:
        validation_result = "partial"
    else:
        validation_result = "mismatched"

    record = {
        "id": record_id,
        **data.model_dump(),
        "playwright_pass_rate": round(playwright_pass_rate, 2),
        "selenium_pass_rate": round(selenium_pass_rate, 2),
        "parity_percentage": round(parity_percentage, 2),
        "validation_result": validation_result,
        "mismatched_tests": data.mismatched_tests or [],
        "validated_at": now,
    }
    store["parity_validations"][record_id] = record
    return record


def get_parity_validation(store: dict[str, Any], validation_id: str) -> Optional[dict]:
    return store["parity_validations"].get(validation_id)


def get_parity_validations(
    store: dict[str, Any],
    validation_result: str = None,
    date_from: date = None,
    date_to: date = None,
    sort_by: str = None,
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["parity_validations"].values())

    if validation_result:
        items = [i for i in items if i.get("validation_result") == validation_result]
    if date_from:
        items = [i for i in items if i.get("validated_at") and i["validated_at"].date() >= date_from]
    if date_to:
        items = [i for i in items if i.get("validated_at") and i["validated_at"].date() <= date_to]

    sort_key = sort_by or "validated_at"
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_key) or "", reverse=reverse)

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


def delete_parity_validation(store: dict[str, Any], validation_id: str) -> bool:
    if validation_id not in store["parity_validations"]:
        return False
    del store["parity_validations"][validation_id]
    return True


# ============ TeamMember Functions ============

def create_team_member(store: dict[str, Any], data: TeamMemberCreate) -> Tuple[Optional[dict], Optional[str]]:
    # Check email uniqueness
    for member in store["team_members"].values():
        if member.get("email") == data.email:
            return None, f"Email already exists: {data.email}"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "tests_migrated": 0,
        "specializations": data.specializations or [],
        "created_at": now,
        "updated_at": now,
    }
    store["team_members"][record_id] = record
    return record, None


def get_team_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    return store["team_members"].get(member_id)


def get_team_members(
    store: dict[str, Any],
    role: str = None,
    proficiency_level: str = None,
    search: str = None,
    sort_by: str = None,
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["team_members"].values())

    if role:
        items = [i for i in items if i.get("role") == role]
    if proficiency_level:
        items = [i for i in items if i.get("proficiency_level") == proficiency_level]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or search_lower in str(i.get("email", "")).lower()]

    sort_key = sort_by or "created_at"
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_key) or "", reverse=reverse)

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


def update_team_member(store: dict[str, Any], member_id: str, data: TeamMemberUpdate) -> Tuple[Optional[dict], Optional[str]]:
    record = store["team_members"].get(member_id)
    if not record:
        return None, "not_found"

    update_data = data.model_dump(exclude_unset=True)

    # Check email uniqueness if being updated
    if "email" in update_data and update_data["email"] != record.get("email"):
        for member in store["team_members"].values():
            if member.get("email") == update_data["email"]:
                return None, f"Email already exists: {update_data['email']}"

    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record, None


def delete_team_member(store: dict[str, Any], member_id: str) -> Tuple[bool, Optional[str]]:
    if member_id not in store["team_members"]:
        return False, "not_found"

    member = store["team_members"][member_id]
    # Check if has assigned defects
    for defect in store["defects"].values():
        if defect.get("assigned_to") == member.get("name"):
            return False, "has_assignments"

    del store["team_members"][member_id]
    return True, None


# ============ Documentation Functions ============

def create_documentation(store: dict[str, Any], data: DocumentationCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "tags": data.tags or [],
        "created_at": now,
        "updated_at": now,
    }
    store["documentation"][record_id] = record
    return record


def get_documentation(store: dict[str, Any], doc_id: str) -> Optional[dict]:
    return store["documentation"].get(doc_id)


def get_documentation_list(
    store: dict[str, Any],
    doc_type: str = None,
    search: str = None,
    sort_by: str = None,
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["documentation"].values())

    if doc_type:
        items = [i for i in items if i.get("doc_type") == doc_type]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower() or search_lower in str(i.get("content", "")).lower()]

    sort_key = sort_by or "created_at"
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_key) or "", reverse=reverse)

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


def update_documentation(store: dict[str, Any], doc_id: str, data: DocumentationUpdate) -> Optional[dict]:
    record = store["documentation"].get(doc_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # Increment version if content changes
    if "content" in update_data and update_data["content"] != record.get("content"):
        current_version = record.get("version", "1.0")
        try:
            major, minor = current_version.split(".")
            new_version = f"{major}.{int(minor) + 1}"
            update_data["version"] = new_version
        except:
            pass

    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_documentation(store: dict[str, Any], doc_id: str) -> bool:
    if doc_id not in store["documentation"]:
        return False
    del store["documentation"][doc_id]
    return True


# ============ Dashboard Functions ============

def get_dashboard_stats(store: dict[str, Any]) -> dict:
    playwright_tests = list(store["playwright_tests"].values())
    selenium_tests = list(store["selenium_tests"].values())
    page_objects = list(store["page_objects"].values())
    defects = list(store["defects"].values())
    test_executions = list(store["test_executions"].values())
    parity_validations = list(store["parity_validations"].values())
    team_members = list(store["team_members"].values())

    total_playwright = len(playwright_tests)
    total_selenium = len(selenium_tests)

    tests_pending = sum(1 for t in playwright_tests if t.get("migration_status") == "pending")
    tests_in_progress = sum(1 for t in playwright_tests if t.get("migration_status") == "in_progress")
    tests_migrated = sum(1 for t in playwright_tests if t.get("migration_status") == "migrated")
    tests_validated = sum(1 for t in playwright_tests if t.get("migration_status") == "validated")

    migration_percentage = ((tests_migrated + tests_validated) / total_playwright * 100) if total_playwright > 0 else 0

    # Component reuse percentage
    total_page_objects = len(page_objects)
    if total_page_objects > 0 and total_selenium > 0:
        total_page_objects_used = sum(len(st.get("page_objects_used") or []) for st in selenium_tests)
        component_reuse_percentage = (total_page_objects_used / (total_selenium * total_page_objects) * 100)
    else:
        component_reuse_percentage = 0

    open_defects = [d for d in defects if d.get("status") in ["open", "in_progress"]]
    p0_defects = [d for d in defects if d.get("priority") == "P0" and d.get("status") in ["open", "in_progress"]]

    # Latest parity percentage
    latest_parity = None
    if parity_validations:
        sorted_validations = sorted(parity_validations, key=lambda x: x.get("validated_at"), reverse=True)
        latest_parity = sorted_validations[0].get("parity_percentage")

    # Average execution time
    execution_times = [e.get("duration_ms") for e in test_executions if e.get("duration_ms") is not None]
    avg_execution_time = int(sum(execution_times) / len(execution_times)) if execution_times else None

    # Flakiness rate (failed executions / total * 100)
    total_executions = len(test_executions)
    failed_executions = sum(1 for e in test_executions if e.get("result") in ["failed", "error"])
    flakiness_rate = (failed_executions / total_executions * 100) if total_executions > 0 else 0

    team_members_trained = sum(1 for m in team_members if m.get("training_completed"))
    team_members_total = len(team_members)

    return {
        "total_playwright_tests": total_playwright,
        "total_selenium_tests": total_selenium,
        "migration_percentage": round(migration_percentage, 2),
        "tests_pending": tests_pending,
        "tests_in_progress": tests_in_progress,
        "tests_migrated": tests_migrated,
        "tests_validated": tests_validated,
        "page_objects_count": total_page_objects,
        "component_reuse_percentage": round(component_reuse_percentage, 2),
        "open_defects_count": len(open_defects),
        "p0_defects_count": len(p0_defects),
        "latest_parity_percentage": latest_parity,
        "average_execution_time_ms": avg_execution_time,
        "flakiness_rate": round(flakiness_rate, 2),
        "team_members_trained": team_members_trained,
        "team_members_total": team_members_total
    }


def get_migration_progress(store: dict[str, Any]) -> dict:
    playwright_tests = list(store["playwright_tests"].values())

    categories = ["authentication", "core_workflow", "data_entry", "search_filtering", "error_handling"]
    progress = []

    for category in categories:
        cat_tests = [t for t in playwright_tests if t.get("category") == category]
        total = len(cat_tests)
        migrated = sum(1 for t in cat_tests if t.get("migration_status") in ["migrated", "validated"])
        validated = sum(1 for t in cat_tests if t.get("migration_status") == "validated")
        progress_percentage = (migrated / total * 100) if total > 0 else 0

        progress.append({
            "category": category,
            "total_tests": total,
            "migrated_tests": migrated,
            "validated_tests": validated,
            "progress_percentage": round(progress_percentage, 2)
        })

    return {"categories": progress}


def get_quality_metrics(store: dict[str, Any], days: int = 30) -> dict:
    test_executions = list(store["test_executions"].values())
    defects = list(store["defects"].values())

    today = date.today()
    start_date = today - timedelta(days=days)

    pass_rate_trend = []
    flakiness_trend = []
    execution_time_trend = []
    defects_trend = []

    for i in range(days):
        current_date = start_date + timedelta(days=i)
        
        # Filter executions for this day
        day_executions = [
            e for e in test_executions
            if e.get("executed_at") and e["executed_at"].date() == current_date
        ]
        
        # Pass rate
        if day_executions:
            passed = sum(1 for e in day_executions if e.get("result") == "passed")
            pass_rate = passed / len(day_executions) * 100
        else:
            pass_rate = 0
        
        pass_rate_trend.append({"date": current_date, "value": round(pass_rate, 2)})

        # Flakiness (failed + error)
        if day_executions:
            flaky = sum(1 for e in day_executions if e.get("result") in ["failed", "error"])
            flakiness = flaky / len(day_executions) * 100
        else:
            flakiness = 0
        
        flakiness_trend.append({"date": current_date, "value": round(flakiness, 2)})

        # Execution time
        day_times = [e.get("duration_ms") for e in day_executions if e.get("duration_ms") is not None]
        avg_time = sum(day_times) / len(day_times) if day_times else 0
        
        execution_time_trend.append({"date": current_date, "value": round(avg_time, 2)})

        # Defects created on this day
        day_defects = sum(
            1 for d in defects
            if d.get("created_at") and d["created_at"].date() == current_date
        )
        
        defects_trend.append({"date": current_date, "value": float(day_defects)})

    return {
        "pass_rate_trend": pass_rate_trend,
        "flakiness_trend": flakiness_trend,
        "execution_time_trend": execution_time_trend,
        "defects_trend": defects_trend
    }


# ============ Seed Data Function ============

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["playwright_tests"]:
        return  # Already seeded

    # Create Playwright Tests
    pw_test1 = create_playwright_test(store, PlaywrightTestCreate(
        name="Login Authentication Test",
        description="Validates user login functionality with valid credentials",
        category="authentication",
        priority="high",
        source_file_path="tests/auth/login.spec.ts",
        source_code="test('user can login', async ({ page }) => { await page.goto('/login'); });",
        assertions_count=5,
        has_async_await=True,
        estimated_complexity="simple",
        tags=["auth", "login", "smoke"]
    ))

    pw_test2 = create_playwright_test(store, PlaywrightTestCreate(
        name="Create New Order Workflow",
        description="Tests the complete order creation process from cart to checkout",
        category="core_workflow",
        priority="high",
        source_file_path="tests/orders/create-order.spec.ts",
        source_code="test('create order', async ({ page }) => { await page.click('#add-to-cart'); });",
        assertions_count=12,
        has_async_await=True,
        estimated_complexity="complex",
        tags=["orders", "checkout", "e2e"]
    ))

    pw_test3 = create_playwright_test(store, PlaywrightTestCreate(
        name="User Registration Form",
        description="Validates form validation and submission for new user registration",
        category="data_entry",
        priority="medium",
        source_file_path="tests/registration/signup.spec.ts",
        source_code="test('register user', async ({ page }) => { await page.fill('#email', 'test@example.com'); });",
        assertions_count=8,
        has_async_await=True,
        estimated_complexity="moderate",
        tags=["registration", "form", "validation"]
    ))

    pw_test4 = create_playwright_test(store, PlaywrightTestCreate(
        name="Product Search Functionality",
        description="Tests product search with various filters and sorting options",
        category="search_filtering",
        priority="medium",
        source_file_path="tests/search/product-search.spec.ts",
        source_code="test('search products', async ({ page }) => { await page.fill('#search', 'laptop'); });",
        assertions_count=6,
        has_async_await=True,
        estimated_complexity="moderate",
        tags=["search", "products", "filter"]
    ))

    pw_test5 = create_playwright_test(store, PlaywrightTestCreate(
        name="Error Message Display",
        description="Verifies proper error handling and message display for invalid inputs",
        category="error_handling",
        priority="low",
        source_file_path="tests/errors/error-display.spec.ts",
        source_code="test('show error', async ({ page }) => { await expect(page.locator('.error')).toBeVisible(); });",
        assertions_count=4,
        has_async_await=True,
        estimated_complexity="simple",
        tags=["errors", "validation", "ui"]
    ))

    # Create Page Objects
    po1, _ = create_page_object(store, PageObjectCreate(
        name="Login Page",
        description="Page object for login functionality",
        component_type="form",
        class_name="LoginPage",
        package_path="com.test.pages.auth",
        source_code="public class LoginPage { WebDriver driver; }",
        locators={"username": "#username", "password": "#password", "submitBtn": "#login-btn"},
        methods=["login", "getErrorMessage", "isLoggedIn"]
    ))

    po2, _ = create_page_object(store, PageObjectCreate(
        name="Navigation Header",
        description="Common navigation header component",
        component_type="navigation",
        class_name="NavigationHeader",
        package_path="com.test.pages.common",
        source_code="public class NavigationHeader { WebDriver driver; }",
        locators={"homeLink": "#home", "cartIcon": "#cart", "userMenu": "#user-menu"},
        methods=["navigateToHome", "openCart", "logout"]
    ))

    po3, _ = create_page_object(store, PageObjectCreate(
        name="Product Table",
        description="Product listing table component",
        component_type="table",
        class_name="ProductTable",
        package_path="com.test.pages.products",
        source_code="public class ProductTable { WebDriver driver; }",
        locators={"tableRows": ".product-row", "sortHeader": ".sort-header"},
        methods=["getProducts", "sortBy", "filterByCategory"]
    ))

    # Update page object statuses
    update_page_object(store, po1["id"], PageObjectUpdate(status="implemented"))
    update_page_object(store, po2["id"], PageObjectUpdate(status="tested"))

    # Create Selenium Tests
    st1, _ = create_selenium_test(store, SeleniumTestCreate(
        name="Selenium Login Test",
        description="Migrated login test using Selenium WebDriver",
        category="authentication",
        class_name="LoginTest",
        method_name="testUserLogin",
        package_path="com.test.selenium.auth",
        source_code="@Test public void testUserLogin() { loginPage.login('user', 'pass'); }",
        playwright_test_id=pw_test1["id"],
        page_objects_used=[po1["id"], po2["id"]],
        wait_strategy="explicit",
        retry_enabled=True
    ))

    st2, _ = create_selenium_test(store, SeleniumTestCreate(
        name="Selenium Order Creation Test",
        description="Migrated order workflow test",
        category="core_workflow",
        class_name="OrderTest",
        method_name="testCreateOrder",
        package_path="com.test.selenium.orders",
        source_code="@Test public void testCreateOrder() { orderPage.addToCart(); }",
        playwright_test_id=pw_test2["id"],
        page_objects_used=[po2["id"], po3["id"]],
        wait_strategy="fluent",
        retry_enabled=True
    ))

    # Update Selenium test status
    update_selenium_test(store, st1["id"], SeleniumTestUpdate(status="passing", execution_time_ms=2500))

    # Create Test Executions
    create_test_execution(store, TestExecutionCreate(
        selenium_test_id=st1["id"],
        browser="chrome",
        execution_mode="headless",
        result="passed",
        duration_ms=2450,
        logs="Test completed successfully"
    ))

    create_test_execution(store, TestExecutionCreate(
        selenium_test_id=st1["id"],
        browser="firefox",
        execution_mode="headless",
        result="passed",
        duration_ms=2680
    ))

    create_test_execution(store, TestExecutionCreate(
        selenium_test_id=st2["id"],
        browser="chrome",
        execution_mode="headed",
        result="failed",
        duration_ms=5200,
        error_message="Element not found: #checkout-btn",
        stack_trace="NoSuchElementException at OrderTest.java:45"
    ))

    # Create Defects
    create_defect(store, DefectCreate(
        title="Checkout button locator mismatch",
        description="The checkout button ID changed from #checkout to #checkout-btn in the new UI",
        priority="P1",
        defect_type="locator_issue",
        selenium_test_id=st2["id"],
        assigned_to="John Smith",
        root_cause="UI refactoring changed element IDs"
    ))

    create_defect(store, DefectCreate(
        title="Intermittent timeout on product load",
        description="Product table sometimes takes longer than expected to load",
        priority="P2",
        defect_type="timing_issue",
        selenium_test_id=st2["id"],
        assigned_to="Jane Doe"
    ))

    create_defect(store, DefectCreate(
        title="Framework compatibility issue with Edge browser",
        description="Edge browser throws unexpected errors during test execution",
        priority="P3",
        defect_type="framework_bug"
    ))

    # Create Parity Validations
    create_parity_validation(store, ParityValidationCreate(
        playwright_tests_run=50,
        playwright_tests_passed=48,
        selenium_tests_run=45,
        selenium_tests_passed=42,
        notes="Initial migration batch validation"
    ))

    create_parity_validation(store, ParityValidationCreate(
        playwright_tests_run=50,
        playwright_tests_passed=49,
        selenium_tests_run=50,
        selenium_tests_passed=47,
        notes="Second validation after fixes"
    ))

    # Create Team Members
    create_team_member(store, TeamMemberCreate(
        name="John Smith",
        email="john.smith@company.com",
        role="qa_engineer",
        proficiency_level="advanced",
        training_completed=True,
        specializations=["Selenium", "TestNG", "Page Objects"]
    ))

    create_team_member(store, TeamMemberCreate(
        name="Jane Doe",
        email="jane.doe@company.com",
        role="developer",
        proficiency_level="intermediate",
        training_completed=True,
        specializations=["Java", "Spring", "WebDriver"]
    ))

    create_team_member(store, TeamMemberCreate(
        name="Mike Johnson",
        email="mike.johnson@company.com",
        role="tech_lead",
        proficiency_level="advanced",
        training_completed=True,
        specializations=["Architecture", "CI/CD", "Test Frameworks"]
    ))

    create_team_member(store, TeamMemberCreate(
        name="Sarah Wilson",
        email="sarah.wilson@company.com",
        role="qa_engineer",
        proficiency_level="foundational",
        training_completed=False,
        specializations=["Manual Testing"]
    ))

    # Create Documentation
    create_documentation(store, DocumentationCreate(
        title="Selenium Framework Architecture Guide",
        doc_type="framework_architecture",
        content="# Framework Architecture\n\nThis document describes the Selenium test framework architecture...",
        version="1.0",
        author="Mike Johnson",
        tags=["architecture", "selenium", "framework"]
    ))

    create_documentation(store, DocumentationCreate(
        title="Page Object Model Implementation Guide",
        doc_type="page_object_guide",
        content="# Page Object Model\n\nThis guide explains how to implement page objects in our framework...",
        version="2.1",
        author="John Smith",
        tags=["page-objects", "best-practices", "patterns"]
    ))

    create_documentation(store, DocumentationCreate(
        title="Test Execution Guide",
        doc_type="execution_guide",
        content="# Running Tests\n\n## Prerequisites\n- Java 11+\n- Maven 3.8+\n\n## Execution Commands...",
        version="1.5",
        author="Jane Doe",
        tags=["execution", "maven", "ci-cd"]
    ))

    create_documentation(store, DocumentationCreate(
        title="Selenium WebDriver Training Module",
        doc_type="training_material",
        content="# Selenium Training\n\n## Module 1: WebDriver Basics\n\nLearn the fundamentals of Selenium WebDriver...",
        version="1.0",
        author="Mike Johnson",
        tags=["training", "beginner", "webdriver"]
    ))