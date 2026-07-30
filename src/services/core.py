import uuid
import csv
import io
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    StudentRegistrationRequest,
    StudentUpdateRequest,
    StudentStatusUpdateRequest,
)

_STUDENTS = "students"
_ACTIVITY_LOGS = "activity_logs"


def _calculate_age(dob: date) -> int:
    today = date.today()
    return today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))


def _next_student_number(store: dict[str, Any]) -> str:
    count = len(store[_STUDENTS])
    return f"STU-{count + 1:03d}"


def _is_email_taken(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    email_lower = email.lower()
    for sid, student in store[_STUDENTS].items():
        if sid != exclude_id and student.get("email", "").lower() == email_lower:
            return True
    return False


def _create_activity_log(
    store: dict[str, Any],
    entity_type: str,
    entity_id: str,
    entity_name: str,
    action: str,
    changes: Optional[dict[str, Any]] = None,
) -> dict:
    log_id = str(uuid.uuid4())
    now = datetime.utcnow()
    log = {
        "id": log_id,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "entity_name": entity_name,
        "action": action,
        "changes": changes,
        "created_at": now,
    }
    store[_ACTIVITY_LOGS][log_id] = log
    return log


def _enrich_student(student: dict) -> dict:
    enriched = dict(student)
    dob = student.get("date_of_birth")
    if isinstance(dob, date):
        enriched["age"] = _calculate_age(dob)
    else:
        enriched["age"] = 0
    return enriched


def register_student(store: dict[str, Any], data: StudentRegistrationRequest) -> Optional[dict]:
    if _is_email_taken(store, data.email):
        return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    student_number = _next_student_number(store)

    record = {
        "id": record_id,
        "student_number": student_number,
        "name": data.name,
        "email": data.email.lower(),
        "phone": data.phone,
        "date_of_birth": data.date_of_birth,
        "status": "pending",
        "status_reason": None,
        "notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_STUDENTS][record_id] = record

    _create_activity_log(
        store,
        entity_type="student",
        entity_id=record_id,
        entity_name=data.name,
        action="created",
        changes=None,
    )

    return _enrich_student(record)


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    student = store[_STUDENTS].get(student_id)
    if student is None:
        return None
    return _enrich_student(student)


def list_students(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_STUDENTS].values())

    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in i.get("name", "").lower()
            or search_lower in i.get("email", "").lower()
        ]

    if status:
        items = [i for i in items if i.get("status") == status]

    if date_from:
        items = [
            i
            for i in items
            if i.get("created_at") and i["created_at"].date() >= date_from
        ]

    if date_to:
        items = [
            i
            for i in items
            if i.get("created_at") and i["created_at"].date() <= date_to
        ]

    reverse = order == "desc"

    def sort_key(i):
        val = i.get(sort_by)
        if val is None:
            return ""
        return val

    items.sort(key=sort_key, reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    enriched_items = [_enrich_student(s) for s in paginated]

    return {
        "items": enriched_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_student(
    store: dict[str, Any], student_id: str, data: StudentUpdateRequest
) -> Optional[Any]:
    record = store[_STUDENTS].get(student_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    if "email" in update_data and update_data["email"]:
        new_email = update_data["email"].lower()
        if _is_email_taken(store, new_email, exclude_id=student_id):
            return "email_conflict"
        update_data["email"] = new_email

    changes = {}
    for field, value in update_data.items():
        if field in record and record[field] != value:
            changes[field] = {"old": record[field], "new": value}
        record[field] = value

    record["updated_at"] = datetime.utcnow()

    if changes:
        _create_activity_log(
            store,
            entity_type="student",
            entity_id=student_id,
            entity_name=record["name"],
            action="updated",
            changes=changes,
        )

    return _enrich_student(record)


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    record = store[_STUDENTS].get(student_id)
    if not record:
        return False

    entity_name = record.get("name", "Unknown")

    del store[_STUDENTS][student_id]

    _create_activity_log(
        store,
        entity_type="student",
        entity_id=student_id,
        entity_name=entity_name,
        action="deleted",
        changes=None,
    )

    return True


def update_student_status(
    store: dict[str, Any], student_id: str, data: StudentStatusUpdateRequest
) -> Optional[dict]:
    record = store[_STUDENTS].get(student_id)
    if not record:
        return None

    old_status = record.get("status")
    new_status = data.status

    record["status"] = new_status
    record["status_reason"] = data.status_reason
    record["updated_at"] = datetime.utcnow()

    _create_activity_log(
        store,
        entity_type="student",
        entity_id=student_id,
        entity_name=record["name"],
        action="status_changed",
        changes={"status": {"old": old_status, "new": new_status}},
    )

    return _enrich_student(record)


def get_dashboard_stats(store: dict[str, Any]) -> dict:
    students = list(store[_STUDENTS].values())
    total = len(students)

    pending_count = sum(1 for s in students if s.get("status") == "pending")
    approved_count = sum(1 for s in students if s.get("status") == "approved")
    rejected_count = sum(1 for s in students if s.get("status") == "rejected")

    today = date.today()
    week_ago = today - timedelta(days=7)
    month_ago = today - timedelta(days=30)

    registrations_today = sum(
        1 for s in students if s.get("created_at") and s["created_at"].date() == today
    )

    registrations_this_week = sum(
        1 for s in students if s.get("created_at") and s["created_at"].date() >= week_ago
    )

    registrations_this_month = sum(
        1 for s in students if s.get("created_at") and s["created_at"].date() >= month_ago
    )

    return {
        "total_students": total,
        "pending_count": pending_count,
        "approved_count": approved_count,
        "rejected_count": rejected_count,
        "registrations_today": registrations_today,
        "registrations_this_week": registrations_this_week,
        "registrations_this_month": registrations_this_month,
    }


def export_students(
    store: dict[str, Any],
    status: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
) -> str:
    students = list(store[_STUDENTS].values())

    if status:
        students = [s for s in students if s.get("status") == status]

    if date_from:
        students = [
            s for s in students if s.get("created_at") and s["created_at"].date() >= date_from
        ]

    if date_to:
        students = [
            s for s in students if s.get("created_at") and s["created_at"].date() <= date_to
        ]

    output = io.StringIO()
    writer = csv.writer(output)

    writer.writerow(
        ["student_number", "name", "email", "phone", "date_of_birth", "status", "created_at"]
    )

    for s in students:
        dob = s.get("date_of_birth")
        dob_str = dob.isoformat() if isinstance(dob, date) else str(dob) if dob else ""

        created_at = s.get("created_at")
        created_str = created_at.isoformat() if created_at else ""

        writer.writerow(
            [
                s.get("student_number", ""),
                s.get("name", ""),
                s.get("email", ""),
                s.get("phone", ""),
                dob_str,
                s.get("status", ""),
                created_str,
            ]
        )

    return output.getvalue()


def list_activity_logs(
    store: dict[str, Any],
    entity_type: Optional[str] = None,
    action: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_ACTIVITY_LOGS].values())

    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]

    if action:
        items = [i for i in items if i.get("action") == action]

    if date_from:
        items = [
            i for i in items if i.get("created_at") and i["created_at"].date() >= date_from
        ]

    if date_to:
        items = [
            i for i in items if i.get("created_at") and i["created_at"].date() <= date_to
        ]

    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)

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


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()

    if store[_STUDENTS]:
        return

    today = date.today()

    sample_students = [
        {
            "name": "Alice Johnson",
            "email": "alice.johnson@email.com",
            "phone": "+12025551234",
            "date_of_birth": date(2005, 3, 15),
            "status": "approved",
        },
        {
            "name": "Bob Williams",
            "email": "bob.williams@email.com",
            "phone": "2025552345",
            "date_of_birth": date(2004, 7, 22),
            "status": "pending",
        },
        {
            "name": "Carol Martinez",
            "email": "carol.martinez@email.com",
            "phone": "+12025553456",
            "date_of_birth": date(2006, 11, 8),
            "status": "pending",
        },
        {
            "name": "David Brown",
            "email": "david.brown@email.com",
            "phone": "2025554567",
            "date_of_birth": date(2003, 1, 30),
            "status": "rejected",
        },
        {
            "name": "Emma Davis",
            "email": "emma.davis@email.com",
            "phone": "+12025555678",
            "date_of_birth": date(2005, 9, 12),
            "status": "approved",
        },
    ]

    for i, student_data in enumerate(sample_students):
        record_id = str(uuid.uuid4())
        now = datetime.utcnow() - timedelta(days=len(sample_students) - i)
        student_number = f"STU-{i + 1:03d}"

        record = {
            "id": record_id,
            "student_number": student_number,
            "name": student_data["name"],
            "email": student_data["email"].lower(),
            "phone": student_data["phone"],
            "date_of_birth": student_data["date_of_birth"],
            "status": student_data["status"],
            "status_reason": None,
            "notes": None,
            "created_at": now,
            "updated_at": now,
        }
        store[_STUDENTS][record_id] = record

        _create_activity_log(
            store,
            entity_type="student",
            entity_id=record_id,
            entity_name=student_data["name"],
            action="created",
            changes=None,
        )

        if student_data["status"] != "pending":
            _create_activity_log(
                store,
                entity_type="student",
                entity_id=record_id,
                entity_name=student_data["name"],
                action="status_changed",
                changes={"status": {"old": "pending", "new": student_data["status"]}},
            )