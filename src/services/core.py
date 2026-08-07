import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    LearnerCreate,
    LearnerUpdate,
    CourseCreate,
    CourseUpdate,
    AssignmentCreate,
    AssignmentUpdate,
    AssignmentComplete,
    ExemptionCreate,
    ExemptionUpdate,
    NotificationCreate,
)
from src.database import get_store


def _get_learner_name(store: dict[str, Any], learner_id: str) -> str:
    learner = store["learners"].get(learner_id)
    if learner:
        return f"{learner['first_name']} {learner['last_name']}"
    return ""


def _get_course_name(store: dict[str, Any], course_id: str) -> str:
    course = store["courses"].get(course_id)
    if course:
        return course["name"]
    return ""


def _compute_days_overdue(assignment: dict) -> int:
    if assignment["status"] in ("completed", "exempted"):
        return 0
    today = date.today()
    due = assignment["due_date"]
    if isinstance(due, str):
        due = datetime.fromisoformat(due).date()
    if today > due:
        return (today - due).days
    return 0


def _enrich_assignment(store: dict[str, Any], assignment: dict) -> dict:
    enriched = assignment.copy()
    enriched["learner_name"] = _get_learner_name(store, assignment["learner_id"])
    enriched["course_name"] = _get_course_name(store, assignment["course_id"])
    enriched["days_overdue"] = _compute_days_overdue(assignment)
    return enriched


def _enrich_exemption(store: dict[str, Any], exemption: dict) -> dict:
    enriched = exemption.copy()
    enriched["learner_name"] = _get_learner_name(store, exemption["learner_id"])
    enriched["course_name"] = _get_course_name(store, exemption["course_id"])
    return enriched


def _enrich_notification(store: dict[str, Any], notification: dict) -> dict:
    enriched = notification.copy()
    enriched["learner_name"] = _get_learner_name(store, notification["learner_id"])
    return enriched


# Learner functions
def create_learner(store: dict[str, Any], data: LearnerCreate) -> dict:
    # Check employee_id uniqueness
    for learner in store["learners"].values():
        if learner["employee_id"] == data.employee_id:
            return {"error": "Employee ID already exists", "status_code": 400}
    # Check email uniqueness
    for learner in store["learners"].values():
        if learner["email"] == data.email:
            return {"error": "Email already exists", "status_code": 400}
    # Verify manager_id if provided
    if data.manager_id and data.manager_id not in store["learners"]:
        return {"error": "Manager not found", "status_code": 404}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["learners"][record_id] = record
    return record


def get_learners(
    store: dict[str, Any],
    search: Optional[str] = None,
    population: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: Optional[str] = None,
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["learners"].values())

    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in i.get("first_name", "").lower()
            or search_lower in i.get("last_name", "").lower()
            or search_lower in i.get("email", "").lower()
        ]

    # Population filter
    if population:
        items = [i for i in items if i.get("population") == population]

    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    if sort_by:
        reverse = order == "desc"
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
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


def get_learner(store: dict[str, Any], learner_id: str) -> Optional[dict]:
    return store["learners"].get(learner_id)


def update_learner(
    store: dict[str, Any], learner_id: str, data: LearnerUpdate
) -> Optional[dict]:
    record = store["learners"].get(learner_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # Check email uniqueness if changing email
    if "email" in update_data and update_data["email"] != record["email"]:
        for learner in store["learners"].values():
            if learner["id"] != learner_id and learner["email"] == update_data["email"]:
                return {"error": "Email already exists", "status_code": 400}

    # Verify manager_id if changing
    if "manager_id" in update_data and update_data["manager_id"]:
        if update_data["manager_id"] not in store["learners"]:
            return {"error": "Manager not found", "status_code": 404}

    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_learner(store: dict[str, Any], learner_id: str) -> bool:
    if learner_id not in store["learners"]:
        return False

    # Cascade delete assignments
    assignments_to_delete = [
        aid
        for aid, a in store["assignments"].items()
        if a["learner_id"] == learner_id
    ]
    for aid in assignments_to_delete:
        del store["assignments"][aid]

    # Cascade delete exemptions
    exemptions_to_delete = [
        eid
        for eid, e in store["exemptions"].items()
        if e["learner_id"] == learner_id
    ]
    for eid in exemptions_to_delete:
        del store["exemptions"][eid]

    # Cascade delete notifications
    notifications_to_delete = [
        nid
        for nid, n in store["notifications"].items()
        if n["learner_id"] == learner_id
    ]
    for nid in notifications_to_delete:
        del store["notifications"][nid]

    del store["learners"][learner_id]
    return True


# Course functions
def create_course(store: dict[str, Any], data: CourseCreate) -> dict:
    # Check code uniqueness
    for course in store["courses"].values():
        if course["code"] == data.code:
            return {"error": "Course code already exists", "status_code": 400}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["courses"][record_id] = record
    return record


def get_courses(
    store: dict[str, Any],
    search: Optional[str] = None,
    category: Optional[str] = None,
    is_active: Optional[bool] = None,
    sort_by: Optional[str] = None,
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["courses"].values())

    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in i.get("name", "").lower()
            or search_lower in i.get("code", "").lower()
        ]

    # Category filter
    if category:
        items = [i for i in items if i.get("category") == category]

    # is_active filter
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]

    # Sort
    if sort_by:
        reverse = order == "desc"
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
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


def get_course(store: dict[str, Any], course_id: str) -> Optional[dict]:
    return store["courses"].get(course_id)


def update_course(
    store: dict[str, Any], course_id: str, data: CourseUpdate
) -> Optional[dict]:
    record = store["courses"].get(course_id)
    if not record:
        return None

    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_course(store: dict[str, Any], course_id: str) -> bool:
    if course_id not in store["courses"]:
        return False

    # Cascade delete assignments
    assignments_to_delete = [
        aid for aid, a in store["assignments"].items() if a["course_id"] == course_id
    ]
    for aid in assignments_to_delete:
        del store["assignments"][aid]

    # Cascade delete exemptions
    exemptions_to_delete = [
        eid for eid, e in store["exemptions"].items() if e["course_id"] == course_id
    ]
    for eid in exemptions_to_delete:
        del store["exemptions"][eid]

    del store["courses"][course_id]
    return True


# Assignment functions
def create_assignment(store: dict[str, Any], data: AssignmentCreate) -> dict:
    # Verify learner exists
    if data.learner_id not in store["learners"]:
        return {"error": "Learner not found", "status_code": 404}

    # Verify course exists
    if data.course_id not in store["courses"]:
        return {"error": "Course not found", "status_code": 404}

    # Check for duplicate pending/in_progress assignment
    for assignment in store["assignments"].values():
        if (
            assignment["learner_id"] == data.learner_id
            and assignment["course_id"] == data.course_id
            and assignment["status"] in ("pending", "in_progress")
        ):
            return {
                "error": "Duplicate assignment exists for this learner and course",
                "status_code": 400,
            }

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "learner_id": data.learner_id,
        "course_id": data.course_id,
        "status": "pending",
        "assigned_at": now,
        "due_date": data.due_date,
        "completed_at": None,
        "score": None,
        "progress_percent": 0,
        "trigger_type": data.trigger_type,
        "reminder_stage": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["assignments"][record_id] = record
    return _enrich_assignment(store, record)


def get_assignments(
    store: dict[str, Any],
    learner_id: Optional[str] = None,
    course_id: Optional[str] = None,
    status: Optional[str] = None,
    is_overdue: Optional[bool] = None,
    sort_by: Optional[str] = None,
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["assignments"].values())

    # Learner filter
    if learner_id:
        items = [i for i in items if i.get("learner_id") == learner_id]

    # Course filter
    if course_id:
        items = [i for i in items if i.get("course_id") == course_id]

    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]

    # Overdue filter
    if is_overdue is not None:
        today = date.today()
        if is_overdue:
            items = [
                i
                for i in items
                if i.get("status") not in ("completed", "exempted")
                and (
                    isinstance(i.get("due_date"), date)
                    and i["due_date"] < today
                    or isinstance(i.get("due_date"), str)
                    and datetime.fromisoformat(i["due_date"]).date() < today
                )
            ]
        else:
            items = [
                i
                for i in items
                if not (
                    i.get("status") not in ("completed", "exempted")
                    and (
                        isinstance(i.get("due_date"), date)
                        and i["due_date"] < today
                        or isinstance(i.get("due_date"), str)
                        and datetime.fromisoformat(i["due_date"]).date() < today
                    )
                )
            ]

    # Enrich with computed fields
    items = [_enrich_assignment(store, i) for i in items]

    # Sort
    if sort_by:
        reverse = order == "desc"
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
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


def get_assignment(store: dict[str, Any], assignment_id: str) -> Optional[dict]:
    record = store["assignments"].get(assignment_id)
    if record is None:
        return None
    return _enrich_assignment(store, record)


def update_assignment(
    store: dict[str, Any], assignment_id: str, data: AssignmentUpdate
) -> Optional[dict]:
    record = store["assignments"].get(assignment_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # If status changes to completed, set completed_at
    if (
        "status" in update_data
        and update_data["status"] == "completed"
        and record.get("completed_at") is None
    ):
        record["completed_at"] = datetime.utcnow()

    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_assignment(store, record)


def delete_assignment(store: dict[str, Any], assignment_id: str) -> bool:
    if assignment_id not in store["assignments"]:
        return False

    # Set assignment_id to None for related notifications
    for notification in store["notifications"].values():
        if notification.get("assignment_id") == assignment_id:
            notification["assignment_id"] = None

    del store["assignments"][assignment_id]
    return True


def complete_assignment(
    store: dict[str, Any], assignment_id: str, data: AssignmentComplete
) -> Optional[dict]:
    record = store["assignments"].get(assignment_id)
    if not record:
        return None

    if record["status"] == "completed":
        return {"error": "Assignment already completed", "status_code": 422}

    record["status"] = "completed"
    record["score"] = data.score
    record["progress_percent"] = 100
    record["completed_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    return _enrich_assignment(store, record)


# Exemption functions
def create_exemption(store: dict[str, Any], data: ExemptionCreate) -> dict:
    # Verify learner exists
    if data.learner_id not in store["learners"]:
        return {"error": "Learner not found", "status_code": 404}

    # Verify course exists
    if data.course_id not in store["courses"]:
        return {"error": "Course not found", "status_code": 404}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "learner_id": data.learner_id,
        "course_id": data.course_id,
        "exemption_type": data.exemption_type,
        "reason": data.reason,
        "status": "pending",
        "requested_at": now,
        "reviewed_at": None,
        "reviewed_by": None,
        "expiry_date": data.expiry_date,
        "review_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store["exemptions"][record_id] = record
    return _enrich_exemption(store, record)


def get_exemptions(
    store: dict[str, Any],
    learner_id: Optional[str] = None,
    course_id: Optional[str] = None,
    exemption_type: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: Optional[str] = None,
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["exemptions"].values())

    # Learner filter
    if learner_id:
        items = [i for i in items if i.get("learner_id") == learner_id]

    # Course filter
    if course_id:
        items = [i for i in items if i.get("course_id") == course_id]

    # Exemption type filter
    if exemption_type:
        items = [i for i in items if i.get("exemption_type") == exemption_type]

    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]

    # Enrich
    items = [_enrich_exemption(store, i) for i in items]

    # Sort
    if sort_by:
        reverse = order == "desc"
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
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


def get_exemption(store: dict[str, Any], exemption_id: str) -> Optional[dict]:
    record = store["exemptions"].get(exemption_id)
    if record is None:
        return None
    return _enrich_exemption(store, record)


def update_exemption(
    store: dict[str, Any], exemption_id: str, data: ExemptionUpdate
) -> Optional[dict]:
    record = store["exemptions"].get(exemption_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # If status changes to approved or rejected, set reviewed_at
    if "status" in update_data and update_data["status"] in ("approved", "rejected"):
        record["reviewed_at"] = datetime.utcnow()

        # If approved, update related assignments to exempted
        if update_data["status"] == "approved":
            for assignment in store["assignments"].values():
                if (
                    assignment["learner_id"] == record["learner_id"]
                    and assignment["course_id"] == record["course_id"]
                    and assignment["status"] in ("pending", "in_progress")
                ):
                    assignment["status"] = "exempted"
                    assignment["updated_at"] = datetime.utcnow()

    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_exemption(store, record)


def delete_exemption(store: dict[str, Any], exemption_id: str) -> bool:
    if exemption_id not in store["exemptions"]:
        return False
    del store["exemptions"][exemption_id]
    return True


# Notification functions
def create_notification(store: dict[str, Any], data: NotificationCreate) -> dict:
    # Verify learner exists
    if data.learner_id not in store["learners"]:
        return {"error": "Learner not found", "status_code": 404}

    # Verify assignment exists if provided
    if data.assignment_id and data.assignment_id not in store["assignments"]:
        return {"error": "Assignment not found", "status_code": 404}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "learner_id": data.learner_id,
        "assignment_id": data.assignment_id,
        "channel": data.channel,
        "template_type": data.template_type,
        "subject": data.subject,
        "content": data.content,
        "status": "pending",
        "sent_at": None,
        "delivered_at": None,
        "failure_reason": None,
        "created_at": now,
    }
    store["notifications"][record_id] = record
    return _enrich_notification(store, record)


def get_notifications(
    store: dict[str, Any],
    learner_id: Optional[str] = None,
    assignment_id: Optional[str] = None,
    channel: Optional[str] = None,
    status: Optional[str] = None,
    template_type: Optional[str] = None,
    sort_by: Optional[str] = None,
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["notifications"].values())

    # Learner filter
    if learner_id:
        items = [i for i in items if i.get("learner_id") == learner_id]

    # Assignment filter
    if assignment_id:
        items = [i for i in items if i.get("assignment_id") == assignment_id]

    # Channel filter
    if channel:
        items = [i for i in items if i.get("channel") == channel]

    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]

    # Template type filter
    if template_type:
        items = [i for i in items if i.get("template_type") == template_type]

    # Enrich
    items = [_enrich_notification(store, i) for i in items]

    # Sort
    if sort_by:
        reverse = order == "desc"
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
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


def get_notification(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    record = store["notifications"].get(notification_id)
    if record is None:
        return None
    return _enrich_notification(store, record)


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    learners = list(store["learners"].values())
    assignments = list(store["assignments"].values())
    exemptions = list(store["exemptions"].values())
    notifications = list(store["notifications"].values())

    total_learners = len(learners)
    active_learners = sum(1 for l in learners if l.get("status") == "active")

    total_assignments = len(assignments)
    pending_assignments = sum(1 for a in assignments if a.get("status") == "pending")
    in_progress_assignments = sum(
        1 for a in assignments if a.get("status") == "in_progress"
    )
    completed_assignments = sum(
        1 for a in assignments if a.get("status") == "completed"
    )
    overdue_assignments = sum(1 for a in assignments if a.get("status") == "overdue")

    # Also count those that are pending/in_progress but past due date
    today = date.today()
    for a in assignments:
        if a.get("status") in ("pending", "in_progress"):
            due = a.get("due_date")
            if isinstance(due, str):
                due = datetime.fromisoformat(due).date()
            if due and due < today:
                overdue_assignments += 1

    # Completion rate
    completion_rate = 0.0
    if total_assignments > 0:
        completion_rate = round((completed_assignments / total_assignments) * 100, 2)

    # On-time completion rate
    completed = [a for a in assignments if a.get("status") == "completed"]
    on_time_count = 0
    for a in completed:
        completed_at = a.get("completed_at")
        due = a.get("due_date")
        if completed_at and due:
            if isinstance(completed_at, str):
                completed_at = datetime.fromisoformat(completed_at)
            if isinstance(due, str):
                due = datetime.fromisoformat(due).date()
            if isinstance(due, date) and not isinstance(due, datetime):
                due_dt = datetime.combine(due, datetime.max.time())
            else:
                due_dt = due
            if completed_at <= due_dt:
                on_time_count += 1

    on_time_completion_rate = 0.0
    if len(completed) > 0:
        on_time_completion_rate = round((on_time_count / len(completed)) * 100, 2)

    # Average days to complete
    total_days = 0
    count_completed = 0
    for a in completed:
        assigned_at = a.get("assigned_at")
        completed_at = a.get("completed_at")
        if assigned_at and completed_at:
            if isinstance(assigned_at, str):
                assigned_at = datetime.fromisoformat(assigned_at)
            if isinstance(completed_at, str):
                completed_at = datetime.fromisoformat(completed_at)
            days = (completed_at - assigned_at).days
            total_days += days
            count_completed += 1

    average_days_to_complete = 0.0
    if count_completed > 0:
        average_days_to_complete = round(total_days / count_completed, 2)

    # Pending exemptions
    pending_exemptions = sum(1 for e in exemptions if e.get("status") == "pending")

    # Notifications sent today
    today_start = datetime.combine(date.today(), datetime.min.time())
    notifications_sent_today = 0
    for n in notifications:
        sent_at = n.get("sent_at")
        if sent_at:
            if isinstance(sent_at, str):
                sent_at = datetime.fromisoformat(sent_at)
            if sent_at >= today_start:
                notifications_sent_today += 1

    return {
        "total_learners": total_learners,
        "active_learners": active_learners,
        "total_assignments": total_assignments,
        "pending_assignments": pending_assignments,
        "in_progress_assignments": in_progress_assignments,
        "completed_assignments": completed_assignments,
        "overdue_assignments": overdue_assignments,
        "completion_rate": completion_rate,
        "on_time_completion_rate": on_time_completion_rate,
        "average_days_to_complete": average_days_to_complete,
        "pending_exemptions": pending_exemptions,
        "notifications_sent_today": notifications_sent_today,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()

    if store["learners"]:
        return  # Already seeded

    # Create learners
    learner1_id = str(uuid.uuid4())
    learner2_id = str(uuid.uuid4())
    learner3_id = str(uuid.uuid4())
    learner4_id = str(uuid.uuid4())

    now = datetime.utcnow()
    today = date.today()

    store["learners"][learner1_id] = {
        "id": learner1_id,
        "employee_id": "EMP001",
        "first_name": "Sarah",
        "last_name": "Johnson",
        "email": "sarah.johnson@company.com",
        "phone": "+1-555-0101",
        "department": "Engineering",
        "job_title": "Senior Software Engineer",
        "manager_id": None,
        "population": "general_employee",
        "status": "active",
        "hire_date": today - timedelta(days=365),
        "timezone": "America/New_York",
        "created_at": now,
        "updated_at": now,
    }

    store["learners"][learner2_id] = {
        "id": learner2_id,
        "employee_id": "EMP002",
        "first_name": "Michael",
        "last_name": "Chen",
        "email": "michael.chen@company.com",
        "phone": "+1-555-0102",
        "department": "Finance",
        "job_title": "Financial Analyst",
        "manager_id": None,
        "population": "finance_accounting",
        "status": "active",
        "hire_date": today - timedelta(days=180),
        "timezone": "America/Chicago",
        "created_at": now,
        "updated_at": now,
    }

    store["learners"][learner3_id] = {
        "id": learner3_id,
        "employee_id": "EMP003",
        "first_name": "Emily",
        "last_name": "Rodriguez",
        "email": "emily.rodriguez@company.com",
        "phone": "+1-555-0103",
        "department": "IT Security",
        "job_title": "Security Analyst",
        "manager_id": None,
        "population": "it_security",
        "status": "active",
        "hire_date": today - timedelta(days=90),
        "timezone": "America/Los_Angeles",
        "created_at": now,
        "updated_at": now,
    }

    store["learners"][learner4_id] = {
        "id": learner4_id,
        "employee_id": "EMP004",
        "first_name": "James",
        "last_name": "Wilson",
        "email": "james.wilson@company.com",
        "phone": "+1-555-0104",
        "department": "Sales",
        "job_title": "Sales Manager",
        "manager_id": None,
        "population": "people_manager",
        "status": "active",
        "hire_date": today - timedelta(days=30),
        "timezone": "America/Denver",
        "created_at": now,
        "updated_at": now,
    }

    # Create courses
    course1_id = str(uuid.uuid4())
    course2_id = str(uuid.uuid4())
    course3_id = str(uuid.uuid4())
    course4_id = str(uuid.uuid4())

    store["courses"][course1_id] = {
        "id": course1_id,
        "code": "SEC101",
        "name": "Information Security Fundamentals",
        "description": "Learn the basics of information security and data protection",
        "category": "security",
        "duration_minutes": 60,
        "recurrence_days": 365,
        "is_mandatory": True,
        "is_active": True,
        "target_populations": ["general_employee", "it_security", "finance_accounting"],
        "created_at": now,
        "updated_at": now,
    }

    store["courses"][course2_id] = {
        "id": course2_id,
        "code": "PRV201",
        "name": "Data Privacy and GDPR Compliance",
        "description": "Understanding data privacy regulations and GDPR requirements",
        "category": "privacy",
        "duration_minutes": 45,
        "recurrence_days": 365,
        "is_mandatory": True,
        "is_active": True,
        "target_populations": ["general_employee", "sales_customer_facing"],
        "created_at": now,
        "updated_at": now,
    }

    store["courses"][course3_id] = {
        "id": course3_id,
        "code": "ETH101",
        "name": "Code of Conduct and Ethics",
        "description": "Company ethics guidelines and code of conduct training",
        "category": "ethics",
        "duration_minutes": 30,
        "recurrence_days": 365,
        "is_mandatory": True,
        "is_active": True,
        "target_populations": [
            "general_employee",
            "people_manager",
            "contractor_vendor",
        ],
        "created_at": now,
        "updated_at": now,
    }

    store["courses"][course4_id] = {
        "id": course4_id,
        "code": "MGR301",
        "name": "Manager Compliance Training",
        "description": "Compliance requirements specific to people managers",
        "category": "hr_policy",
        "duration_minutes": 90,
        "recurrence_days": 365,
        "is_mandatory": True,
        "is_active": True,
        "target_populations": ["people_manager"],
        "created_at": now,
        "updated_at": now,
    }

    # Create assignments
    assignment1_id = str(uuid.uuid4())
    assignment2_id = str(uuid.uuid4())
    assignment3_id = str(uuid.uuid4())
    assignment4_id = str(uuid.uuid4())

    store["assignments"][assignment1_id] = {
        "id": assignment1_id,
        "learner_id": learner1_id,
        "course_id": course1_id,
        "status": "in_progress",
        "assigned_at": now - timedelta(days=7),
        "due_date": today + timedelta(days=23),
        "completed_at": None,
        "score": None,
        "progress_percent": 45,
        "trigger_type": "annual_recert",
        "reminder_stage": 0,
        "created_at": now - timedelta(days=7),
        "updated_at": now,
    }

    store["assignments"][assignment2_id] = {
        "id": assignment2_id,
        "learner_id": learner2_id,
        "course_id": course2_id,
        "status": "completed",
        "assigned_at": now - timedelta(days=14),
        "due_date": today - timedelta(days=1),
        "completed_at": now - timedelta(days=3),
        "score": 92.5,
        "progress_percent": 100,
        "trigger_type": "new_hire",
        "reminder_stage": 2,
        "created_at": now - timedelta(days=14),
        "updated_at": now - timedelta(days=3),
    }

    store["assignments"][assignment3_id] = {
        "id": assignment3_id,
        "learner_id": learner3_id,
        "course_id": course1_id,
        "status": "pending",
        "assigned_at": now - timedelta(days=2),
        "due_date": today + timedelta(days=28),
        "completed_at": None,
        "score": None,
        "progress_percent": 0,
        "trigger_type": "new_hire",
        "reminder_stage": 0,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=2),
    }

    store["assignments"][assignment4_id] = {
        "id": assignment4_id,
        "learner_id": learner4_id,
        "course_id": course4_id,
        "status": "overdue",
        "assigned_at": now - timedelta(days=40),
        "due_date": today - timedelta(days=10),
        "completed_at": None,
        "score": None,
        "progress_percent": 20,
        "trigger_type": "manager_promotion",
        "reminder_stage": 5,
        "created_at": now - timedelta(days=40),
        "updated_at": now,
    }

    # Create exemptions
    exemption1_id = str(uuid.uuid4())
    exemption2_id = str(uuid.uuid4())

    store["exemptions"][exemption1_id] = {
        "id": exemption1_id,
        "learner_id": learner1_id,
        "course_id": course3_id,
        "exemption_type": "role_based",
        "reason": "Employee has equivalent certification from previous employer",
        "status": "approved",
        "requested_at": now - timedelta(days=30),
        "reviewed_at": now - timedelta(days=28),
        "reviewed_by": "HR Manager",
        "expiry_date": today + timedelta(days=180),
        "review_notes": "Verified external certification",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=28),
    }

    store["exemptions"][exemption2_id] = {
        "id": exemption2_id,
        "learner_id": learner4_id,
        "course_id": course1_id,
        "exemption_type": "extended_leave",
        "reason": "Employee on medical leave",
        "status": "pending",
        "requested_at": now - timedelta(days=2),
        "reviewed_at": None,
        "reviewed_by": None,
        "expiry_date": today + timedelta(days=90),
        "review_notes": None,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=2),
    }

    # Create notifications
    notification1_id = str(uuid.uuid4())
    notification2_id = str(uuid.uuid4())
    notification3_id = str(uuid.uuid4())

    store["notifications"][notification1_id] = {
        "id": notification1_id,
        "learner_id": learner1_id,
        "assignment_id": assignment1_id,
        "channel": "email",
        "template_type": "initial_assignment",
        "subject": "New Training Assignment: Information Security Fundamentals",
        "content": "You have been assigned a new compliance training course. Please complete it by the due date.",
        "status": "delivered",
        "sent_at": now - timedelta(days=7),
        "delivered_at": now - timedelta(days=7),
        "failure_reason": None,
        "created_at": now - timedelta(days=7),
    }

    store["notifications"][notification2_id] = {
        "id": notification2_id,
        "learner_id": learner4_id,
        "assignment_id": assignment4_id,
        "channel": "email",
        "template_type": "manager_notification",
        "subject": "Overdue Training Alert: Manager Compliance Training",
        "content": "Your assigned training is now overdue. Please complete it immediately to maintain compliance.",
        "status": "sent",
        "sent_at": now - timedelta(days=1),
        "delivered_at": None,
        "failure_reason": None,
        "created_at": now - timedelta(days=1),
    }

    store["notifications"][notification3_id] = {
        "id": notification3_id,
        "learner_id": learner2_id,
        "assignment_id": assignment2_id,
        "channel": "email",
        "template_type": "completion_confirmation",
        "subject": "Training Completed: Data Privacy and GDPR Compliance",
        "content": "Congratulations! You have successfully completed the training course with a score of 92.5%.",
        "status": "delivered",
        "sent_at": now - timedelta(days=3),
        "delivered_at": now - timedelta(days=3),
        "failure_reason": None,
        "created_at": now - timedelta(days=3),
    }