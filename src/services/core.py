import uuid
import hashlib
import re
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    StudentCreate, StudentUpdate,
    ValidationErrorUpdate,
    ExportBatchCreate,
)

_STUDENTS = "students"
_VALIDATION_ERRORS = "validation_errors"
_EXPORT_BATCHES = "export_batches"

# Simple encryption simulation for SSN (in production, use proper encryption)
def _encrypt_ssn(ssn: str) -> str:
    return hashlib.sha256(ssn.encode()).hexdigest()[:32] + ssn[-4:]


def _mask_ssn(ssn: Optional[str]) -> Optional[str]:
    if ssn is None:
        return None
    # SSN stored as hash + last 4 digits
    if len(ssn) >= 4:
        return f"***-**-{ssn[-4:]}"
    return "***-**-****"


def _next_student_number(store: dict[str, Any]) -> str:
    count = len(store[_STUDENTS])
    return f"STU-{count + 1:06d}"


def _next_batch_number(store: dict[str, Any]) -> str:
    today = date.today()
    date_str = today.strftime("%Y%m%d")
    # Count batches created today
    daily_count = sum(
        1 for b in store[_EXPORT_BATCHES].values()
        if b.get("batch_number", "").startswith(f"BATCH-{date_str}")
    )
    return f"BATCH-{date_str}-{daily_count + 1:03d}"


def _calculate_age(dob: date) -> int:
    today = date.today()
    age = today.year - dob.year
    if (today.month, today.day) < (dob.month, dob.day):
        age -= 1
    return age


def _get_error_count(store: dict[str, Any], student_id: str) -> int:
    return sum(
        1 for e in store[_VALIDATION_ERRORS].values()
        if e.get("student_id") == student_id and not e.get("resolved", False)
    )


def _get_student_name(store: dict[str, Any], student_id: str) -> Optional[str]:
    student = store[_STUDENTS].get(student_id)
    if student:
        return f"{student.get('first_name', '')} {student.get('last_name', '')}".strip()
    return None


def _enrich_student_response(store: dict[str, Any], student: dict) -> dict:
    enriched = {**student}
    enriched["ssn_masked"] = _mask_ssn(student.get("ssn"))
    enriched["error_count"] = _get_error_count(store, student["id"])
    # Remove raw SSN from response
    if "ssn" in enriched:
        del enriched["ssn"]
    return enriched


def _enrich_validation_error_response(store: dict[str, Any], error: dict) -> dict:
    enriched = {**error}
    enriched["student_name"] = _get_student_name(store, error.get("student_id", ""))
    return enriched


# Student functions
def create_student(store: dict[str, Any], data: StudentCreate) -> dict:
    # Validate email uniqueness (case-insensitive)
    email_lower = data.email.lower()
    for existing in store[_STUDENTS].values():
        if existing.get("email", "").lower() == email_lower:
            return {"error": "Email already exists"}

    # Validate age >= 16
    age = _calculate_age(data.date_of_birth)
    if age < 16:
        return {"error": "Student must be at least 16 years old"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "student_number": _next_student_number(store),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "email": email_lower,
        "phone": data.phone,
        "ssn": _encrypt_ssn(data.ssn) if data.ssn else None,
        "date_of_birth": data.date_of_birth,
        "address_line1": data.address_line1,
        "address_line2": data.address_line2,
        "city": data.city,
        "state": data.state,
        "postal_code": data.postal_code,
        "country": data.country,
        "prior_education_level": data.prior_education_level,
        "gpa": data.gpa,
        "intended_program": data.intended_program,
        "status": "pending_validation",
        "intake_channel": data.intake_channel,
        "validation_passed": False,
        "created_at": now,
        "updated_at": now,
    }
    store[_STUDENTS][record_id] = record
    return _enrich_student_response(store, record)


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    student = store[_STUDENTS].get(student_id)
    if student:
        return _enrich_student_response(store, student)
    return None


def list_students(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    intake_channel: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_STUDENTS].values())

    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("first_name", "").lower()
            or search_lower in i.get("last_name", "").lower()
            or search_lower in i.get("email", "").lower()
        ]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by intake_channel
    if intake_channel:
        items = [i for i in items if i.get("intake_channel") == intake_channel]

    # Sort
    reverse = order == "desc"
    if sort_by == "last_name":
        items.sort(key=lambda i: i.get("last_name", "").lower(), reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda i: i.get("status", ""), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": [_enrich_student_response(store, s) for s in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    student = store[_STUDENTS].get(student_id)
    if not student:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # Validate email uniqueness if changed
    if "email" in update_data:
        email_lower = update_data["email"].lower()
        for sid, existing in store[_STUDENTS].items():
            if sid != student_id and existing.get("email", "").lower() == email_lower:
                return {"error": "Email already exists"}
        update_data["email"] = email_lower

    for field, value in update_data.items():
        student[field] = value

    student["updated_at"] = datetime.utcnow()
    return _enrich_student_response(store, student)


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store[_STUDENTS]:
        return False

    # Cascade delete validation errors
    errors_to_delete = [
        eid for eid, e in store[_VALIDATION_ERRORS].items()
        if e.get("student_id") == student_id
    ]
    for eid in errors_to_delete:
        del store[_VALIDATION_ERRORS][eid]

    del store[_STUDENTS][student_id]
    return True


def validate_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    student = store[_STUDENTS].get(student_id)
    if not student:
        return None

    # Clear existing unresolved errors for this student
    errors_to_delete = [
        eid for eid, e in store[_VALIDATION_ERRORS].items()
        if e.get("student_id") == student_id and not e.get("resolved", False)
    ]
    for eid in errors_to_delete:
        del store[_VALIDATION_ERRORS][eid]

    now = datetime.utcnow()
    errors = []

    # Validation rules
    # 1. Email format
    email = student.get("email", "")
    if not re.match(r"^[^@]+@[^@]+\.[^@]+$", email):
        errors.append({
            "field_name": "email",
            "error_code": "INVALID_EMAIL",
            "error_message": "Email format is invalid",
            "severity": "error",
        })

    # 2. Age validation
    dob = student.get("date_of_birth")
    if dob:
        age = _calculate_age(dob)
        if age < 16:
            errors.append({
                "field_name": "date_of_birth",
                "error_code": "UNDERAGE",
                "error_message": "Student must be at least 16 years old",
                "severity": "error",
            })

    # 3. Required fields
    if not student.get("first_name"):
        errors.append({
            "field_name": "first_name",
            "error_code": "REQUIRED_FIELD",
            "error_message": "First name is required",
            "severity": "error",
        })

    if not student.get("last_name"):
        errors.append({
            "field_name": "last_name",
            "error_code": "REQUIRED_FIELD",
            "error_message": "Last name is required",
            "severity": "error",
        })

    # 4. GPA range
    gpa = student.get("gpa")
    if gpa is not None and (gpa < 0 or gpa > 4):
        errors.append({
            "field_name": "gpa",
            "error_code": "INVALID_GPA",
            "error_message": "GPA must be between 0.00 and 4.00",
            "severity": "error",
        })

    # 5. Warning for missing optional fields
    if not student.get("phone"):
        errors.append({
            "field_name": "phone",
            "error_code": "MISSING_PHONE",
            "error_message": "Phone number is recommended",
            "severity": "warning",
        })

    if not student.get("intended_program"):
        errors.append({
            "field_name": "intended_program",
            "error_code": "MISSING_PROGRAM",
            "error_message": "Intended program is recommended",
            "severity": "info",
        })

    # Create validation error records
    created_errors = []
    for err in errors:
        error_id = str(uuid.uuid4())
        error_record = {
            "id": error_id,
            "student_id": student_id,
            "field_name": err["field_name"],
            "error_code": err["error_code"],
            "error_message": err["error_message"],
            "severity": err["severity"],
            "resolved": False,
            "resolved_at": None,
            "resolved_by": None,
            "created_at": now,
        }
        store[_VALIDATION_ERRORS][error_id] = error_record
        created_errors.append(_enrich_validation_error_response(store, error_record))

    # Check if validation passed (no errors with severity "error")
    has_errors = any(e["severity"] == "error" for e in errors)
    passed = not has_errors

    # Update student
    student["validation_passed"] = passed
    if passed:
        student["status"] = "validated"
    student["updated_at"] = now

    return {
        "student_id": student_id,
        "passed": passed,
        "errors": created_errors,
        "validated_at": now,
    }


# Validation Error functions
def list_validation_errors(
    store: dict[str, Any],
    student_id: Optional[str] = None,
    severity: Optional[str] = None,
    resolved: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_VALIDATION_ERRORS].values())

    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]

    if severity:
        items = [i for i in items if i.get("severity") == severity]

    if resolved is not None:
        items = [i for i in items if i.get("resolved") == resolved]

    # Sort by created_at descending
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": [_enrich_validation_error_response(store, e) for e in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def get_validation_error(store: dict[str, Any], error_id: str) -> Optional[dict]:
    error = store[_VALIDATION_ERRORS].get(error_id)
    if error:
        return _enrich_validation_error_response(store, error)
    return None


def update_validation_error(store: dict[str, Any], error_id: str, data: ValidationErrorUpdate) -> Optional[dict]:
    error = store[_VALIDATION_ERRORS].get(error_id)
    if not error:
        return None

    update_data = data.model_dump(exclude_unset=True)

    if "resolved" in update_data and update_data["resolved"]:
        error["resolved"] = True
        error["resolved_at"] = datetime.utcnow()
        if "resolved_by" in update_data:
            error["resolved_by"] = update_data["resolved_by"]
    elif "resolved" in update_data and not update_data["resolved"]:
        error["resolved"] = False
        error["resolved_at"] = None
        error["resolved_by"] = None

    return _enrich_validation_error_response(store, error)


# Export Batch functions
def create_export_batch(store: dict[str, Any], data: Optional[ExportBatchCreate] = None) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    # Count validated students for export
    validated_students = [
        s for s in store[_STUDENTS].values()
        if s.get("status") == "validated"
    ]
    record_count = len(validated_students)

    record = {
        "id": record_id,
        "batch_number": _next_batch_number(store),
        "status": "pending",
        "filename": None,
        "record_count": record_count,
        "success_count": 0,
        "failed_count": 0,
        "md5_checksum": None,
        "retry_count": 0,
        "notes": data.notes if data else None,
        "error_message": None,
        "exported_at": None,
        "confirmed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_EXPORT_BATCHES][record_id] = record

    # Simulate processing - mark as completed immediately for demo
    if record_count > 0:
        record["status"] = "completed"
        record["success_count"] = record_count
        record["exported_at"] = now
        record["filename"] = f"export_{record['batch_number']}.csv"
        record["md5_checksum"] = hashlib.md5(record_id.encode()).hexdigest()

        # Update students to exported status
        for student in validated_students:
            student["status"] = "exported"
            student["updated_at"] = now

    return record


def list_export_batches(
    store: dict[str, Any],
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_EXPORT_BATCHES].values())

    if status:
        items = [i for i in items if i.get("status") == status]

    reverse = order == "desc"
    if sort_by == "exported_at":
        items.sort(key=lambda i: i.get("exported_at") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)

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


def get_export_batch(store: dict[str, Any], batch_id: str) -> Optional[dict]:
    return store[_EXPORT_BATCHES].get(batch_id)


def retry_export_batch(store: dict[str, Any], batch_id: str) -> Optional[dict]:
    batch = store[_EXPORT_BATCHES].get(batch_id)
    if not batch:
        return None

    if batch.get("status") != "failed":
        return {"error": "Only failed batches can be retried"}

    if batch.get("retry_count", 0) >= 3:
        return {"error": "Maximum retry count (3) exceeded"}

    batch["retry_count"] = batch.get("retry_count", 0) + 1
    batch["status"] = "pending"
    batch["error_message"] = None
    batch["updated_at"] = datetime.utcnow()

    return batch


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    students = list(store[_STUDENTS].values())
    total_students = len(students)

    # Count by status
    status_counts = {
        "pending_validation": 0,
        "validated": 0,
        "pending_export": 0,
        "exported": 0,
        "confirmed": 0,
        "failed": 0,
    }
    for student in students:
        status = student.get("status")
        if status in status_counts:
            status_counts[status] += 1

    # Count unresolved errors
    unresolved_errors = sum(
        1 for e in store[_VALIDATION_ERRORS].values()
        if not e.get("resolved", False)
    )

    # Recent batches (last 5)
    batches = list(store[_EXPORT_BATCHES].values())
    batches.sort(key=lambda b: b.get("created_at") or datetime.min, reverse=True)
    recent_batches = batches[:5]

    # Intake by channel
    intake_by_channel = {"web": 0, "admin": 0, "bulk": 0, "api": 0}
    for student in students:
        channel = student.get("intake_channel")
        if channel in intake_by_channel:
            intake_by_channel[channel] += 1

    return {
        "total_students": total_students,
        "pending_validation": status_counts["pending_validation"],
        "validated": status_counts["validated"],
        "pending_export": status_counts["pending_export"],
        "exported": status_counts["exported"],
        "confirmed": status_counts["confirmed"],
        "failed": status_counts["failed"],
        "unresolved_errors": unresolved_errors,
        "recent_batches": recent_batches,
        "intake_by_channel": intake_by_channel,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()

    if store[_STUDENTS]:
        return  # Already seeded

    now = datetime.utcnow()

    # Create sample students
    students_data = [
        {
            "first_name": "Emily",
            "last_name": "Johnson",
            "email": "emily.johnson@email.com",
            "phone": "555-0101",
            "ssn": "123-45-6789",
            "date_of_birth": date(2000, 3, 15),
            "address_line1": "123 Main Street",
            "city": "Springfield",
            "state": "IL",
            "postal_code": "62701",
            "country": "USA",
            "prior_education_level": "high_school",
            "gpa": 3.8,
            "intended_program": "Computer Science",
            "intake_channel": "web",
        },
        {
            "first_name": "Michael",
            "last_name": "Chen",
            "email": "michael.chen@email.com",
            "phone": "555-0102",
            "ssn": "234-56-7890",
            "date_of_birth": date(1999, 7, 22),
            "address_line1": "456 Oak Avenue",
            "city": "Chicago",
            "state": "IL",
            "postal_code": "60601",
            "country": "USA",
            "prior_education_level": "associate",
            "gpa": 3.5,
            "intended_program": "Business Administration",
            "intake_channel": "admin",
        },
        {
            "first_name": "Sarah",
            "last_name": "Williams",
            "email": "sarah.williams@email.com",
            "phone": "555-0103",
            "ssn": "345-67-8901",
            "date_of_birth": date(2001, 11, 8),
            "address_line1": "789 Pine Road",
            "city": "Naperville",
            "state": "IL",
            "postal_code": "60540",
            "country": "USA",
            "prior_education_level": "high_school",
            "gpa": 3.9,
            "intended_program": "Biology",
            "intake_channel": "bulk",
        },
        {
            "first_name": "James",
            "last_name": "Rodriguez",
            "email": "james.rodriguez@email.com",
            "phone": None,
            "ssn": None,
            "date_of_birth": date(1998, 5, 30),
            "address_line1": "321 Elm Street",
            "city": "Aurora",
            "state": "IL",
            "postal_code": "60502",
            "country": "USA",
            "prior_education_level": "bachelor",
            "gpa": 3.2,
            "intended_program": "Engineering",
            "intake_channel": "api",
        },
        {
            "first_name": "Amanda",
            "last_name": "Thompson",
            "email": "amanda.thompson@email.com",
            "phone": "555-0105",
            "ssn": "567-89-0123",
            "date_of_birth": date(2002, 1, 17),
            "address_line1": "654 Maple Lane",
            "city": "Evanston",
            "state": "IL",
            "postal_code": "60201",
            "country": "USA",
            "prior_education_level": "high_school",
            "gpa": 3.6,
            "intended_program": "Psychology",
            "intake_channel": "web",
        },
    ]

    created_students = []
    for i, data in enumerate(students_data):
        student_id = str(uuid.uuid4())
        student_number = f"STU-{i + 1:06d}"

        student = {
            "id": student_id,
            "student_number": student_number,
            "first_name": data["first_name"],
            "last_name": data["last_name"],
            "email": data["email"],
            "phone": data["phone"],
            "ssn": _encrypt_ssn(data["ssn"]) if data["ssn"] else None,
            "date_of_birth": data["date_of_birth"],
            "address_line1": data["address_line1"],
            "address_line2": None,
            "city": data["city"],
            "state": data["state"],
            "postal_code": data["postal_code"],
            "country": data["country"],
            "prior_education_level": data["prior_education_level"],
            "gpa": data["gpa"],
            "intended_program": data["intended_program"],
            "status": "pending_validation",
            "intake_channel": data["intake_channel"],
            "validation_passed": False,
            "created_at": now - timedelta(days=5 - i),
            "updated_at": now - timedelta(days=5 - i),
        }
        store[_STUDENTS][student_id] = student
        created_students.append(student)

    # Validate some students
    validate_student(store, created_students[0]["id"])
    validate_student(store, created_students[1]["id"])
    validate_student(store, created_students[2]["id"])

    # Create a sample export batch
    batch_id = str(uuid.uuid4())
    batch = {
        "id": batch_id,
        "batch_number": f"BATCH-{date.today().strftime('%Y%m%d')}-001",
        "status": "completed",
        "filename": "export_batch_001.csv",
        "record_count": 2,
        "success_count": 2,
        "failed_count": 0,
        "md5_checksum": hashlib.md5(batch_id.encode()).hexdigest(),
        "retry_count": 0,
        "notes": "Initial test batch",
        "error_message": None,
        "exported_at": now - timedelta(hours=2),
        "confirmed_at": None,
        "created_at": now - timedelta(hours=3),
        "updated_at": now - timedelta(hours=2),
    }
    store[_EXPORT_BATCHES][batch_id] = batch