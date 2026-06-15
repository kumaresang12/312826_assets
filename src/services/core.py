import uuid
from datetime import datetime, timedelta
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    TestCaseCreate,
    TestCaseUpdate,
    PageObjectCreate,
    PageObjectUpdate,
    LocatorCreate,
    LocatorUpdate,
    TestExecutionCreate,
    ParityValidationCreate,
    DefectCreate,
    DefectUpdate,
    MilestoneCreate,
    MilestoneUpdate,
    TeamMemberCreate,
    TeamMemberUpdate,
    ReportExportRequest,
)


# ============ TestCase Functions ============
def _next_test_id(store: dict[str, Any]) -> str:
    count = len(store["test_cases"])
    return f"TC-{count + 1:04d}"


def create_test_case(store: dict[str, Any], data: TestCaseCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "test_id": _next_test_id(store),
        **data.model_dump(),
        "migration_status": "pending",
        "selenium_file_path": None,
        "created_at": now,
        "updated_at": now,
    }
    store["test_cases"][record_id] = record
    return record


def get_test_case(store: dict[str, Any], entity_id: str) -> Optional[dict]:
    return store["test_cases"].get(entity_id)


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
        items = [
            i
            for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]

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
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_test_case(
    store: dict[str, Any], entity_id: str, data: TestCaseUpdate
) -> Optional[dict]:
    record = store["test_cases"].get(entity_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field not in ["test_id", "playwright_file_path"]:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_test_case(store: dict[str, Any], entity_id: str) -> bool:
    if entity_id not in store["test_cases"]:
        return False

    del store["test_cases"][entity_id]

    executions_to_delete = [
        eid
        for eid, ex in store["test_executions"].items()
        if ex.get("test_case_id") == entity_id
    ]
    for eid in executions_to_delete:
        del store["test_executions"][eid]

    validations_to_delete = [
        vid
        for vid, pv in store["parity_validations"].items()
        if pv.get("test_case_id") == entity_id
    ]
    for vid in validations_to_delete:
        del store["parity_validations"][vid]

    return True


# ============ PageObject Functions ============
def create_page_object(store: dict[str, Any], data: PageObjectCreate) -> dict:
    for po in store["page_objects"].values():
        if po.get("name") == data.name:
            return {"error": "Page object name must be unique"}
        if po.get("class_name") == data.class_name:
            return {"error": "Page object class_name must be unique"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "draft",
        "locator_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["page_objects"][record_id] = record
    return record


def get_page_object(store: dict[str, Any], entity_id: str) -> Optional[dict]:
    record = store["page_objects"].get(entity_id)
    if record:
        locator_count = sum(
            1
            for loc in store["locators"].values()
            if loc.get("page_object_id") == entity_id
        )
        record["locator_count"] = locator_count
    return record


def get_page_objects(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["page_objects"].values())

    for item in items:
        item["locator_count"] = sum(
            1
            for loc in store["locators"].values()
            if loc.get("page_object_id") == item["id"]
        )

    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("class_name", "")).lower()
        ]

    if status:
        items = [i for i in items if i.get("status") == status]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_page_object(
    store: dict[str, Any], entity_id: str, data: PageObjectUpdate
) -> Optional[dict]:
    record = store["page_objects"].get(entity_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    if "class_name" in update_data:
        for po in store["page_objects"].values():
            if (
                po.get("class_name") == update_data["class_name"]
                and po["id"] != entity_id
            ):
                return {"error": "Page object class_name must be unique"}

    if "name" in update_data:
        for po in store["page_objects"].values():
            if po.get("name") == update_data["name"] and po["id"] != entity_id:
                return {"error": "Page object name must be unique"}

    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["locator_count"] = sum(
        1
        for loc in store["locators"].values()
        if loc.get("page_object_id") == entity_id
    )
    return record


def delete_page_object(store: dict[str, Any], entity_id: str) -> bool:
    if entity_id not in store["page_objects"]:
        return False

    del store["page_objects"][entity_id]

    locators_to_delete = [
        lid
        for lid, loc in store["locators"].items()
        if loc.get("page_object_id") == entity_id
    ]
    for lid in locators_to_delete:
        del store["locators"][lid]

    return True


# ============ Locator Functions ============
def create_locator(store: dict[str, Any], data: LocatorCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "stability_status": "needs_review",
        "last_validated_at": None,
        "failure_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["locators"][record_id] = record
    return record


def get_locator(store: dict[str, Any], entity_id: str) -> Optional[dict]:
    return store["locators"].get(entity_id)


def get_locators(
    store: dict[str, Any],
    search: str = None,
    page_object_id: str = None,
    locator_type: str = None,
    stability_status: str = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["locators"].values())

    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("element_description", "")).lower()
        ]

    if page_object_id:
        items = [i for i in items if i.get("page_object_id") == page_object_id]

    if locator_type:
        items = [i for i in items if i.get("locator_type") == locator_type]

    if stability_status:
        items = [i for i in items if i.get("stability_status") == stability_status]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_locator(
    store: dict[str, Any], entity_id: str, data: LocatorUpdate
) -> Optional[dict]:
    record = store["locators"].get(entity_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    old_status = record.get("stability_status")
    for field, value in update_data.items():
        if field != "page_object_id":
            record[field] = value

    if (
        "stability_status" in update_data
        and update_data["stability_status"] == "stable"
        and old_status != "stable"
    ):
        record["last_validated_at"] = datetime.utcnow()

    record["updated_at"] = datetime.utcnow()
    return record


def delete_locator(store: dict[str, Any], entity_id: str) -> bool:
    if entity_id not in store["locators"]:
        return False
    del store["locators"][entity_id]
    return True


# ============ TestExecution Functions ============
def _next_execution_number(store: dict[str, Any]) -> str:
    count = len(store["test_executions"])
    return f"EX-{count + 1:06d}"


def create_test_execution(store: dict[str, Any], data: TestExecutionCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "execution_number": _next_execution_number(store),
        **data.model_dump(),
        "created_at": now,
    }
    store["test_executions"][record_id] = record
    return record


def get_test_execution(store: dict[str, Any], entity_id: str) -> Optional[dict]:
    return store["test_executions"].get(entity_id)


def get_test_executions(
    store: dict[str, Any],
    test_case_id: str = None,
    framework: str = None,
    status: str = None,
    browser: str = None,
    execution_mode: str = None,
    from_date: datetime = None,
    to_date: datetime = None,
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

    if status:
        items = [i for i in items if i.get("status") == status]

    if browser:
        items = [i for i in items if i.get("browser") == browser]

    if execution_mode:
        items = [i for i in items if i.get("execution_mode") == execution_mode]

    if from_date:
        items = [
            i for i in items if i.get("executed_at") and i["executed_at"] >= from_date
        ]

    if to_date:
        items = [
            i for i in items if i.get("executed_at") and i["executed_at"] <= to_date
        ]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def delete_test_execution(store: dict[str, Any], entity_id: str) -> bool:
    if entity_id not in store["test_executions"]:
        return False
    del store["test_executions"][entity_id]
    return True


# ============ ParityValidation Functions ============
def create_parity_validation(
    store: dict[str, Any],
    data: ParityValidationCreate,
    playwright_exec: dict,
    selenium_exec: dict,
) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    status_match = playwright_exec.get("status") == selenium_exec.get("status")
    assertion_match = playwright_exec.get("assertion_results") == selenium_exec.get(
        "assertion_results"
    )

    pw_duration = playwright_exec.get("duration_ms", 1)
    se_duration = selenium_exec.get("duration_ms", 1)
    if pw_duration == 0:
        pw_duration = 1
    duration_variance_percent = abs((se_duration - pw_duration) / pw_duration * 100)
    duration_within_tolerance = duration_variance_percent <= 15

    if status_match and assertion_match:
        parity_status = "matched"
    else:
        parity_status = "mismatched"

    record = {
        "id": record_id,
        "test_case_id": data.test_case_id,
        "playwright_execution_id": data.playwright_execution_id,
        "selenium_execution_id": data.selenium_execution_id,
        "parity_status": parity_status,
        "status_match": status_match,
        "assertion_match": assertion_match,
        "duration_variance_percent": round(duration_variance_percent, 2),
        "duration_within_tolerance": duration_within_tolerance,
        "mismatch_details": data.mismatch_details,
        "validated_at": now,
        "validated_by": data.validated_by,
        "created_at": now,
    }
    store["parity_validations"][record_id] = record
    return record


def get_parity_validation(store: dict[str, Any], entity_id: str) -> Optional[dict]:
    return store["parity_validations"].get(entity_id)


def get_parity_validations(
    store: dict[str, Any],
    test_case_id: str = None,
    parity_status: str = None,
    from_date: datetime = None,
    to_date: datetime = None,
    sort_by: str = "validated_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["parity_validations"].values())

    if test_case_id:
        items = [i for i in items if i.get("test_case_id") == test_case_id]

    if parity_status:
        items = [i for i in items if i.get("parity_status") == parity_status]

    if from_date:
        items = [
            i for i in items if i.get("validated_at") and i["validated_at"] >= from_date
        ]

    if to_date:
        items = [
            i for i in items if i.get("validated_at") and i["validated_at"] <= to_date
        ]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def delete_parity_validation(store: dict[str, Any], entity_id: str) -> bool:
    if entity_id not in store["parity_validations"]:
        return False
    del store["parity_validations"][entity_id]
    return True


# ============ Defect Functions ============
def _next_defect_number(store: dict[str, Any]) -> str:
    count = len(store["defects"])
    return f"DEF-{count + 1:04d}"


def create_defect(store: dict[str, Any], data: DefectCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    sla_due_at = None
    if data.severity == "p0":
        sla_due_at = now + timedelta(hours=4)
    elif data.severity == "p1":
        sla_due_at = now + timedelta(hours=24)

    record = {
        "id": record_id,
        "defect_number": _next_defect_number(store),
        **data.model_dump(),
        "status": "open",
        "root_cause": None,
        "resolution": None,
        "resolved_at": None,
        "sla_due_at": sla_due_at,
        "is_overdue": False,
        "created_at": now,
        "updated_at": now,
    }
    store["defects"][record_id] = record
    return record


def get_defect(store: dict[str, Any], entity_id: str) -> Optional[dict]:
    record = store["defects"].get(entity_id)
    if record:
        record["is_overdue"] = _compute_is_overdue(record)
    return record


def _compute_is_overdue(defect: dict) -> bool:
    if defect.get("status") not in ["open", "in_progress"]:
        return False
    sla = defect.get("sla_due_at")
    if not sla:
        return False
    return datetime.utcnow() > sla


def get_defects(
    store: dict[str, Any],
    search: str = None,
    test_case_id: str = None,
    severity: str = None,
    status: str = None,
    defect_type: str = None,
    assigned_to: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["defects"].values())

    for item in items:
        item["is_overdue"] = _compute_is_overdue(item)

    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in str(i.get("title", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]

    if test_case_id:
        items = [i for i in items if i.get("test_case_id") == test_case_id]

    if severity:
        items = [i for i in items if i.get("severity") == severity]

    if status:
        items = [i for i in items if i.get("status") == status]

    if defect_type:
        items = [i for i in items if i.get("defect_type") == defect_type]

    if assigned_to:
        items = [i for i in items if i.get("assigned_to") == assigned_to]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_defect(
    store: dict[str, Any], entity_id: str, data: DefectUpdate
) -> Optional[dict]:
    record = store["defects"].get(entity_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    old_status = record.get("status")

    for field, value in update_data.items():
        if field != "defect_number":
            record[field] = value

    new_status = record.get("status")
    if new_status in ["resolved", "closed"] and old_status not in [
        "resolved",
        "closed",
    ]:
        record["resolved_at"] = datetime.utcnow()

    record["updated_at"] = datetime.utcnow()
    record["is_overdue"] = _compute_is_overdue(record)
    return record


def delete_defect(store: dict[str, Any], entity_id: str) -> bool:
    if entity_id not in store["defects"]:
        return False
    del store["defects"][entity_id]
    return True


# ============ Milestone Functions ============
def create_milestone(store: dict[str, Any], data: MilestoneCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "not_started",
        "completion_percentage": 0,
        "blockers": None,
        "created_at": now,
        "updated_at": now,
    }
    store["milestones"][record_id] = record
    return record


def get_milestone(store: dict[str, Any], entity_id: str) -> Optional[dict]:
    return store["milestones"].get(entity_id)


def get_milestones(
    store: dict[str, Any],
    week_number: int = None,
    status: str = None,
    sort_by: str = "week_number",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["milestones"].values())

    if week_number is not None:
        items = [i for i in items if i.get("week_number") == week_number]

    if status:
        items = [i for i in items if i.get("status") == status]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_milestone(
    store: dict[str, Any], entity_id: str, data: MilestoneUpdate
) -> Optional[dict]:
    record = store["milestones"].get(entity_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value

    if record.get("status") == "completed":
        record["completion_percentage"] = 100

    record["updated_at"] = datetime.utcnow()
    return record


def delete_milestone(store: dict[str, Any], entity_id: str) -> bool:
    if entity_id not in store["milestones"]:
        return False
    del store["milestones"][entity_id]
    return True


# ============ TeamMember Functions ============
def create_team_member(store: dict[str, Any], data: TeamMemberCreate) -> dict:
    for tm in store["team_members"].values():
        if tm.get("email") == data.email:
            return {"error": "Team member email must be unique"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "training_completed": False,
        "training_completed_at": None,
        "assigned_test_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["team_members"][record_id] = record
    return record


def get_team_member(store: dict[str, Any], entity_id: str) -> Optional[dict]:
    record = store["team_members"].get(entity_id)
    if record:
        assigned_count = sum(
            1
            for d in store["defects"].values()
            if d.get("assigned_to") == record.get("name")
        )
        record["assigned_test_count"] = assigned_count
    return record


def get_team_members(
    store: dict[str, Any],
    search: str = None,
    role: str = None,
    competency_level: str = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["team_members"].values())

    for item in items:
        item["assigned_test_count"] = sum(
            1
            for d in store["defects"].values()
            if d.get("assigned_to") == item.get("name")
        )

    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("email", "")).lower()
        ]

    if role:
        items = [i for i in items if i.get("role") == role]

    if competency_level:
        items = [i for i in items if i.get("competency_level") == competency_level]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_team_member(
    store: dict[str, Any], entity_id: str, data: TeamMemberUpdate
) -> Optional[dict]:
    record = store["team_members"].get(entity_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    if "email" in update_data:
        for tm in store["team_members"].values():
            if tm.get("email") == update_data["email"] and tm["id"] != entity_id:
                return {"error": "Team member email must be unique"}

    old_training = record.get("training_completed", False)

    for field, value in update_data.items():
        record[field] = value

    new_training = record.get("training_completed", False)
    if new_training and not old_training:
        record["training_completed_at"] = datetime.utcnow()

    record["updated_at"] = datetime.utcnow()
    record["assigned_test_count"] = sum(
        1
        for d in store["defects"].values()
        if d.get("assigned_to") == record.get("name")
    )
    return record


def delete_team_member(store: dict[str, Any], entity_id: str) -> bool:
    if entity_id not in store["team_members"]:
        return False
    del store["team_members"][entity_id]
    return True


# ============ Dashboard Functions ============
def get_migration_stats(store: dict[str, Any]) -> dict:
    test_cases = list(store["test_cases"].values())
    total = len(test_cases)

    pending_count = sum(1 for tc in test_cases if tc.get("migration_status") == "pending")
    in_progress_count = sum(
        1 for tc in test_cases if tc.get("migration_status") == "in_progress"
    )
    migrated_count = sum(
        1 for tc in test_cases if tc.get("migration_status") == "migrated"
    )
    validated_count = sum(
        1 for tc in test_cases if tc.get("migration_status") == "validated"
    )
    failed_count = sum(1 for tc in test_cases if tc.get("migration_status") == "failed")

    migrated_total = migrated_count + validated_count
    migration_percentage = (migrated_total / total * 100) if total > 0 else 0
    validation_percentage = (validated_count / total * 100) if total > 0 else 0

    categories = [
        "login_authentication",
        "core_workflow",
        "data_entry_validation",
        "search_filtering",
        "error_handling",
        "reporting_export",
        "third_party_integrations",
    ]
    by_category = []
    for cat in categories:
        cat_tests = [tc for tc in test_cases if tc.get("category") == cat]
        cat_total = len(cat_tests)
        cat_migrated = sum(
            1
            for tc in cat_tests
            if tc.get("migration_status") in ["migrated", "validated"]
        )
        cat_validated = sum(
            1 for tc in cat_tests if tc.get("migration_status") == "validated"
        )
        by_category.append(
            {
                "category": cat,
                "total": cat_total,
                "migrated": cat_migrated,
                "validated": cat_validated,
            }
        )

    return {
        "total_tests": total,
        "pending_count": pending_count,
        "in_progress_count": in_progress_count,
        "migrated_count": migrated_count,
        "validated_count": validated_count,
        "failed_count": failed_count,
        "migration_percentage": round(migration_percentage, 2),
        "validation_percentage": round(validation_percentage, 2),
        "by_category": by_category,
    }


def get_parity_summary(store: dict[str, Any]) -> dict:
    validations = list(store["parity_validations"].values())
    total = len(validations)

    matched_count = sum(1 for v in validations if v.get("parity_status") == "matched")
    mismatched_count = sum(
        1 for v in validations if v.get("parity_status") == "mismatched"
    )
    pending_count = sum(1 for v in validations if v.get("parity_status") == "pending")

    parity_rate = (matched_count / total * 100) if total > 0 else 0

    variances = [v.get("duration_variance_percent", 0) for v in validations]
    avg_variance = sum(variances) / len(variances) if variances else 0

    within_tolerance_count = sum(
        1 for v in validations if v.get("duration_within_tolerance", False)
    )

    return {
        "total_validations": total,
        "matched_count": matched_count,
        "mismatched_count": mismatched_count,
        "pending_count": pending_count,
        "parity_rate": round(parity_rate, 2),
        "avg_duration_variance_percent": round(avg_variance, 2),
        "within_tolerance_count": within_tolerance_count,
    }


def get_defect_summary(store: dict[str, Any]) -> dict:
    defects = list(store["defects"].values())
    total = len(defects)

    open_count = sum(1 for d in defects if d.get("status") == "open")
    in_progress_count = sum(1 for d in defects if d.get("status") == "in_progress")
    resolved_count = sum(1 for d in defects if d.get("status") == "resolved")

    severities = ["p0", "p1", "p2", "p3"]
    by_severity = []
    for sev in severities:
        count = sum(1 for d in defects if d.get("severity") == sev)
        by_severity.append({"severity": sev, "count": count})

    types = ["timing", "locator", "data", "environment", "logic", "flaky"]
    by_type = []
    for t in types:
        count = sum(1 for d in defects if d.get("defect_type") == t)
        by_type.append({"type": t, "count": count})

    overdue_count = sum(1 for d in defects if _compute_is_overdue(d))

    return {
        "total_defects": total,
        "open_count": open_count,
        "in_progress_count": in_progress_count,
        "resolved_count": resolved_count,
        "by_severity": by_severity,
        "by_type": by_type,
        "overdue_count": overdue_count,
    }


# ============ Report Functions ============
def get_parity_report(
    store: dict[str, Any],
    from_date: datetime = None,
    to_date: datetime = None,
    category: str = None,
) -> dict:
    validations = list(store["parity_validations"].values())

    if from_date:
        validations = [
            v for v in validations if v.get("validated_at") and v["validated_at"] >= from_date
        ]

    if to_date:
        validations = [
            v for v in validations if v.get("validated_at") and v["validated_at"] <= to_date
        ]

    test_results = []
    for v in validations:
        test_case = store["test_cases"].get(v.get("test_case_id"))
        if not test_case:
            continue

        if category and test_case.get("category") != category:
            continue

        pw_exec = store["test_executions"].get(v.get("playwright_execution_id"))
        se_exec = store["test_executions"].get(v.get("selenium_execution_id"))

        if not pw_exec or not se_exec:
            continue

        test_results.append(
            {
                "test_case_id": v.get("test_case_id"),
                "test_name": test_case.get("name", ""),
                "category": test_case.get("category", ""),
                "parity_status": v.get("parity_status", ""),
                "playwright_status": pw_exec.get("status", ""),
                "selenium_status": se_exec.get("status", ""),
                "playwright_duration_ms": pw_exec.get("duration_ms", 0),
                "selenium_duration_ms": se_exec.get("duration_ms", 0),
                "duration_variance_percent": v.get("duration_variance_percent", 0),
            }
        )

    summary = get_parity_summary(store)

    return {
        "generated_at": datetime.utcnow(),
        "date_range": {"from": from_date, "to": to_date},
        "summary": summary,
        "test_results": test_results,
    }


def get_execution_performance_report(
    store: dict[str, Any],
    from_date: datetime = None,
    to_date: datetime = None,
) -> dict:
    executions = list(store["test_executions"].values())

    if from_date:
        executions = [
            e for e in executions if e.get("executed_at") and e["executed_at"] >= from_date
        ]

    if to_date:
        executions = [
            e for e in executions if e.get("executed_at") and e["executed_at"] <= to_date
        ]

    pw_execs = [e for e in executions if e.get("framework") == "playwright"]
    se_execs = [e for e in executions if e.get("framework") == "selenium"]

    def calc_stats(execs: list) -> dict:
        if not execs:
            return {
                "total_executions": 0,
                "pass_rate": 0,
                "avg_duration_ms": 0,
                "min_duration_ms": 0,
                "max_duration_ms": 0,
            }
        total = len(execs)
        passed = sum(1 for e in execs if e.get("status") == "passed")
        pass_rate = (passed / total * 100) if total > 0 else 0
        durations = [e.get("duration_ms", 0) for e in execs]
        avg_duration = sum(durations) // len(durations) if durations else 0
        min_duration = min(durations) if durations else 0
        max_duration = max(durations) if durations else 0
        return {
            "total_executions": total,
            "pass_rate": round(pass_rate, 2),
            "avg_duration_ms": avg_duration,
            "min_duration_ms": min_duration,
            "max_duration_ms": max_duration,
        }

    pw_stats = calc_stats(pw_execs)
    se_stats = calc_stats(se_execs)

    pw_avg = pw_stats["avg_duration_ms"]
    se_avg = se_stats["avg_duration_ms"]
    if pw_avg == 0:
        pw_avg = 1
    avg_duration_diff_percent = ((se_avg - pw_avg) / pw_avg * 100)
    pass_rate_diff = se_stats["pass_rate"] - pw_stats["pass_rate"]
    within_tolerance = abs(avg_duration_diff_percent) <= 15

    return {
        "generated_at": datetime.utcnow(),
        "date_range": {"from": from_date, "to": to_date},
        "playwright_stats": pw_stats,
        "selenium_stats": se_stats,
        "comparison": {
            "avg_duration_diff_percent": round(avg_duration_diff_percent, 2),
            "pass_rate_diff": round(pass_rate_diff, 2),
            "within_tolerance": within_tolerance,
        },
    }


def export_report(store: dict[str, Any], data: ReportExportRequest) -> dict:
    export_id = str(uuid.uuid4())
    now = datetime.utcnow()
    expires_at = now + timedelta(hours=1)

    file_name = f"{data.report_type}_report_{now.strftime('%Y%m%d_%H%M%S')}.{data.format}"
    download_url = f"/api/v1/reports/download/{export_id}/{file_name}"

    return {
        "export_id": export_id,
        "download_url": download_url,
        "expires_at": expires_at,
        "file_name": file_name,
    }


# ============ Seed Data ============
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()

    if store["test_cases"]:
        return

    from datetime import date

    # Create team members
    tm1_data = TeamMemberCreate(
        name="John Smith",
        email="john.smith@company.com",
        role="tech_lead",
        competency_level="advanced",
    )
    tm1 = create_team_member(store, tm1_data)

    tm2_data = TeamMemberCreate(
        name="Sarah Johnson",
        email="sarah.johnson@company.com",
        role="qa_engineer",
        competency_level="intermediate",
    )
    tm2 = create_team_member(store, tm2_data)

    tm3_data = TeamMemberCreate(
        name="Michael Chen",
        email="michael.chen@company.com",
        role="qa_engineer",
        competency_level="foundational",
    )
    create_team_member(store, tm3_data)

    # Create test cases
    tc1_data = TestCaseCreate(
        name="User Login with Valid Credentials",
        description="Verify user can login with valid username and password",
        category="login_authentication",
        priority="p0",
        playwright_file_path="tests/login/test_valid_login.spec.ts",
        assertion_count=5,
        tags=["login", "smoke", "critical"],
    )
    tc1 = create_test_case(store, tc1_data)

    tc2_data = TestCaseCreate(
        name="Create New Order Workflow",
        description="Verify complete order creation process from cart to confirmation",
        category="core_workflow",
        priority="p1",
        playwright_file_path="tests/orders/test_create_order.spec.ts",
        assertion_count=12,
        tags=["orders", "workflow", "e2e"],
    )
    tc2 = create_test_case(store, tc2_data)

    tc3_data = TestCaseCreate(
        name="Search Products by Category",
        description="Verify product search and filtering by category works correctly",
        category="search_filtering",
        priority="p1",
        playwright_file_path="tests/search/test_category_filter.spec.ts",
        assertion_count=8,
        tags=["search", "filtering"],
    )
    tc3 = create_test_case(store, tc3_data)

    tc4_data = TestCaseCreate(
        name="Export Report to PDF",
        description="Verify reports can be exported to PDF format",
        category="reporting_export",
        priority="p2",
        playwright_file_path="tests/reports/test_pdf_export.spec.ts",
        assertion_count=6,
        tags=["reports", "export"],
    )
    create_test_case(store, tc4_data)

    # Create page objects
    po1_data = PageObjectCreate(
        name="Login Page",
        class_name="LoginPage",
        description="Page object for login functionality",
        page_url_pattern="/login",
        extends_base_page=True,
        method_count=5,
        file_path="pages/LoginPage.java",
    )
    po1 = create_page_object(store, po1_data)

    po2_data = PageObjectCreate(
        name="Dashboard Page",
        class_name="DashboardPage",
        description="Page object for main dashboard",
        page_url_pattern="/dashboard",
        extends_base_page=True,
        method_count=8,
        file_path="pages/DashboardPage.java",
    )
    po2 = create_page_object(store, po2_data)

    po3_data = PageObjectCreate(
        name="Search Results Page",
        class_name="SearchResultsPage",
        description="Page object for search results display",
        page_url_pattern="/search*",
        extends_base_page=True,
        method_count=6,
        file_path="pages/SearchResultsPage.java",
    )
    create_page_object(store, po3_data)

    # Create locators
    loc1_data = LocatorCreate(
        page_object_id=po1["id"],
        name="usernameInput",
        locator_type="id",
        locator_value="username",
        element_description="Username input field",
    )
    create_locator(store, loc1_data)

    loc2_data = LocatorCreate(
        page_object_id=po1["id"],
        name="passwordInput",
        locator_type="id",
        locator_value="password",
        element_description="Password input field",
    )
    create_locator(store, loc2_data)

    loc3_data = LocatorCreate(
        page_object_id=po1["id"],
        name="loginButton",
        locator_type="css",
        locator_value="button[type='submit']",
        element_description="Login submit button",
    )
    create_locator(store, loc3_data)

    loc4_data = LocatorCreate(
        page_object_id=po2["id"],
        name="welcomeMessage",
        locator_type="test_id",
        locator_value="welcome-msg",
        element_description="Welcome message on dashboard",
    )
    create_locator(store, loc4_data)

    # Create test executions
    now = datetime.utcnow()

    exec1_data = TestExecutionCreate(
        test_case_id=tc1["id"],
        framework="playwright",
        status="passed",
        browser="chrome",
        browser_version="120.0.0",
        execution_mode="headless",
        duration_ms=2500,
        assertion_results=5,
        executed_at=now - timedelta(hours=2),
        executed_by="Sarah Johnson",
    )
    exec1 = create_test_execution(store, exec1_data)

    exec2_data = TestExecutionCreate(
        test_case_id=tc1["id"],
        framework="selenium",
        status="passed",
        browser="chrome",
        browser_version="120.0.0",
        execution_mode="headless",
        duration_ms=2800,
        assertion_results=5,
        executed_at=now - timedelta(hours=1),
        executed_by="Sarah Johnson",
    )
    exec2 = create_test_execution(store, exec2_data)

    exec3_data = TestExecutionCreate(
        test_case_id=tc2["id"],
        framework="playwright",
        status="passed",
        browser="chrome",
        browser_version="120.0.0",
        execution_mode="headless",
        duration_ms=8500,
        assertion_results=12,
        executed_at=now - timedelta(hours=3),
        executed_by="Michael Chen",
    )
    exec3 = create_test_execution(store, exec3_data)

    exec4_data = TestExecutionCreate(
        test_case_id=tc2["id"],
        framework="selenium",
        status="failed",
        browser="chrome",
        browser_version="120.0.0",
        execution_mode="headless",
        duration_ms=9200,
        assertion_results=10,
        error_message="Element not found: order-confirm-button",
        executed_at=now - timedelta(hours=2),
        executed_by="Michael Chen",
    )
    exec4 = create_test_execution(store, exec4_data)

    # Create parity validations
    pv1_data = ParityValidationCreate(
        test_case_id=tc1["id"],
        playwright_execution_id=exec1["id"],
        selenium_execution_id=exec2["id"],
        validated_by="John Smith",
    )
    create_parity_validation(store, pv1_data, exec1, exec2)

    pv2_data = ParityValidationCreate(
        test_case_id=tc2["id"],
        playwright_execution_id=exec3["id"],
        selenium_execution_id=exec4["id"],
        mismatch_details="Selenium test failed - locator issue with order confirmation button",
        validated_by="John Smith",
    )
    create_parity_validation(store, pv2_data, exec3, exec4)

    # Create defects
    def1_data = DefectCreate(
        title="Selenium locator failure on order confirmation",
        description="The order confirmation button locator fails intermittently in Selenium tests. Need to update to a more stable selector.",
        test_case_id=tc2["id"],
        severity="p1",
        defect_type="locator",
        assigned_to="Sarah Johnson",
        reported_by="Michael Chen",
    )
    create_defect(store, def1_data)

    def2_data = DefectCreate(
        title="Timing issue in search filter tests",
        description="Search results take longer to load in Selenium compared to Playwright, causing flaky test failures.",
        test_case_id=tc3["id"],
        severity="p2",
        defect_type="timing",
        assigned_to="Sarah Johnson",
        reported_by="John Smith",
    )
    create_defect(store, def2_data)

    def3_data = DefectCreate(
        title="Data cleanup not working in test teardown",
        description="Test data created during order workflow tests is not being properly cleaned up.",
        severity="p2",
        defect_type="data",
        reported_by="Michael Chen",
    )
    create_defect(store, def3_data)

    # Create milestones
    today = date.today()

    ms1_data = MilestoneCreate(
        name="Week 1: Framework Setup & Training",
        description="Complete Selenium WebDriver setup and team training",
        week_number=1,
        due_date=today + timedelta(days=7),
        deliverables=[
            "Selenium WebDriver configured",
            "Base page object implemented",
            "Team training completed",
        ],
    )
    ms1 = create_milestone(store, ms1_data)
    update_milestone(
        store,
        ms1["id"],
        MilestoneUpdate(status="in_progress", completion_percentage=75),
    )

    ms2_data = MilestoneCreate(
        name="Week 2: Login & Core Workflow Migration",
        description="Migrate all login and core workflow test cases",
        week_number=2,
        due_date=today + timedelta(days=14),
        deliverables=[
            "Login tests migrated",
            "Order workflow tests migrated",
            "Initial parity validation complete",
        ],
    )
    create_milestone(store, ms2_data)

    ms3_data = MilestoneCreate(
        name="Week 3: Search & Reporting Migration",
        description="Migrate search, filtering, and reporting test cases",
        week_number=3,
        due_date=today + timedelta(days=21),
        deliverables=[
            "Search tests migrated",
            "Filter tests migrated",
            "Report export tests migrated",
        ],
    )
    create_milestone(store, ms3_data)

    ms4_data = MilestoneCreate(
        name="Week 4: Validation & Handoff",
        description="Complete parity validation and project handoff",
        week_number=4,
        due_date=today + timedelta(days=28),
        deliverables=[
            "All tests validated for parity",
            "Documentation complete",
            "CI/CD integration verified",
        ],
    )
    create_milestone(store, ms4_data)