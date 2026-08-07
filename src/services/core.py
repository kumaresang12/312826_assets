import uuid
import csv
import io
import re
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ProgramCreateRequest,
    ProgramUpdateRequest,
    EnrollmentTermCreateRequest,
    EnrollmentTermUpdateRequest,
    StudentUpdateRequest,
)

UPLOAD_BATCHES = "upload_batches"
STUDENTS = "students"
VALIDATIONS = "validations"
PROGRAMS = "programs"
ENROLLMENT_TERMS = "enrollment_terms"

REQUIRED_CSV_COLUMNS = [
    "student_id",
    "first_name",
    "last_name",
    "email",
    "date_of_birth",
    "citizenship_status",
    "program_code",
    "enrollment_term_code",
]

EMAIL_REGEX = re.compile(r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$")


def _now() -> datetime:
    return datetime.utcnow()


def _today() -> date:
    return date.today()


# ============== PROGRAM FUNCTIONS ==============


def create_program(store: dict[str, Any], data: ProgramCreateRequest) -> dict:
    for p in store[PROGRAMS].values():
        if p["code"] == data.code:
            return {"error": f"Program with code '{data.code}' already exists"}

    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "current_enrollment": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[PROGRAMS][record_id] = record
    return record


def get_program(store: dict[str, Any], program_id: str) -> Optional[dict]:
    program = store[PROGRAMS].get(program_id)
    if program:
        program["current_enrollment"] = _compute_current_enrollment(store, program_id)
    return program


def list_programs(
    store: dict[str, Any],
    is_active: Optional[bool] = None,
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[PROGRAMS].values())

    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]

    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in i.get("name", "").lower()
            or search_lower in i.get("code", "").lower()
        ]

    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)

    for item in items:
        item["current_enrollment"] = _compute_current_enrollment(store, item["id"])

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


def update_program(
    store: dict[str, Any], program_id: str, data: ProgramUpdateRequest
) -> Optional[dict]:
    record = store[PROGRAMS].get(program_id)
    if not record:
        return None

    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value

    record["updated_at"] = _now()
    record["current_enrollment"] = _compute_current_enrollment(store, program_id)
    return record


def delete_program(store: dict[str, Any], program_id: str) -> Optional[bool]:
    if program_id not in store[PROGRAMS]:
        return None

    for student in store[STUDENTS].values():
        if student.get("program_id") == program_id:
            return False

    del store[PROGRAMS][program_id]
    return True


def _compute_current_enrollment(store: dict[str, Any], program_id: str) -> int:
    count = 0
    for student in store[STUDENTS].values():
        if student.get("program_id") == program_id and student.get("status") in [
            "APPROVED",
            "EXPORTED",
        ]:
            count += 1
    return count


def _get_program_by_code(store: dict[str, Any], code: str) -> Optional[dict]:
    for p in store[PROGRAMS].values():
        if p["code"] == code:
            return p
    return None


# ============== ENROLLMENT TERM FUNCTIONS ==============


def create_enrollment_term(
    store: dict[str, Any], data: EnrollmentTermCreateRequest
) -> dict:
    for t in store[ENROLLMENT_TERMS].values():
        if t["code"] == data.code:
            return {"error": f"Enrollment term with code '{data.code}' already exists"}

    if data.end_date <= data.start_date:
        return {"error": "End date must be after start date"}

    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[ENROLLMENT_TERMS][record_id] = record
    return record


def get_enrollment_term(store: dict[str, Any], term_id: str) -> Optional[dict]:
    return store[ENROLLMENT_TERMS].get(term_id)


def list_enrollment_terms(
    store: dict[str, Any],
    is_active: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[ENROLLMENT_TERMS].values())

    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]

    items.sort(key=lambda i: i.get("start_date") or "", reverse=True)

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


def update_enrollment_term(
    store: dict[str, Any], term_id: str, data: EnrollmentTermUpdateRequest
) -> Optional[dict]:
    record = store[ENROLLMENT_TERMS].get(term_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    start_date = update_data.get("start_date", record["start_date"])
    end_date = update_data.get("end_date", record["end_date"])

    if end_date <= start_date:
        return {"error": "End date must be after start date"}

    for field, value in update_data.items():
        record[field] = value

    record["updated_at"] = _now()
    return record


def delete_enrollment_term(store: dict[str, Any], term_id: str) -> Optional[bool]:
    if term_id not in store[ENROLLMENT_TERMS]:
        return None

    for student in store[STUDENTS].values():
        if student.get("enrollment_term_id") == term_id:
            return False

    del store[ENROLLMENT_TERMS][term_id]
    return True


def _get_term_by_code(store: dict[str, Any], code: str) -> Optional[dict]:
    for t in store[ENROLLMENT_TERMS].values():
        if t["code"] == code:
            return t
    return None


# ============== UPLOAD BATCH FUNCTIONS ==============


async def create_upload_batch(
    store: dict[str, Any], file, uploaded_by: Optional[str]
) -> dict:
    if not file.filename.endswith(".csv"):
        return {"error": "File must be a CSV file"}

    content = await file.read()
    try:
        text = content.decode("utf-8")
    except UnicodeDecodeError:
        return {"error": "Invalid file encoding, must be UTF-8"}

    batch_id = str(uuid.uuid4())
    now = _now()

    batch = {
        "id": batch_id,
        "filename": file.filename,
        "status": "PROCESSING",
        "total_records": 0,
        "valid_records": 0,
        "invalid_records": 0,
        "uploaded_by": uploaded_by,
        "error_summary": None,
        "created_at": now,
        "updated_at": now,
    }
    store[UPLOAD_BATCHES][batch_id] = batch

    try:
        reader = csv.DictReader(io.StringIO(text))
        headers = reader.fieldnames or []

        missing_columns = [col for col in REQUIRED_CSV_COLUMNS if col not in headers]
        if missing_columns:
            batch["status"] = "FAILED"
            batch["error_summary"] = f"Missing required columns: {', '.join(missing_columns)}"
            batch["updated_at"] = _now()
            return batch

        rows = list(reader)
        batch["total_records"] = len(rows)

        valid_count = 0
        invalid_count = 0
        errors = []

        for row_num, row in enumerate(rows, start=1):
            result = _process_student_row(store, row, batch_id, row_num)
            if result.get("valid"):
                valid_count += 1
            else:
                invalid_count += 1
                if result.get("error"):
                    errors.append(f"Row {row_num}: {result['error']}")

        batch["valid_records"] = valid_count
        batch["invalid_records"] = invalid_count
        batch["status"] = "COMPLETED" if invalid_count == 0 else "COMPLETED"
        if errors:
            batch["error_summary"] = "; ".join(errors[:10])
            if len(errors) > 10:
                batch["error_summary"] += f"... and {len(errors) - 10} more errors"
        batch["updated_at"] = _now()

    except Exception as e:
        batch["status"] = "FAILED"
        batch["error_summary"] = str(e)
        batch["updated_at"] = _now()

    return batch


def _process_student_row(
    store: dict[str, Any], row: dict, batch_id: str, row_num: int
) -> dict:
    missing_fields = []
    for field in ["student_id", "first_name", "last_name", "email", "date_of_birth", "citizenship_status"]:
        if not row.get(field, "").strip():
            missing_fields.append(field)

    if missing_fields:
        return {"valid": False, "error": f"Missing required fields: {', '.join(missing_fields)}"}

    program_code = row.get("program_code", "").strip()
    term_code = row.get("enrollment_term_code", "").strip()

    program = _get_program_by_code(store, program_code)
    if not program:
        return {"valid": False, "error": f"Program code '{program_code}' not found"}

    term = _get_term_by_code(store, term_code)
    if not term:
        return {"valid": False, "error": f"Enrollment term code '{term_code}' not found"}

    try:
        dob = datetime.strptime(row["date_of_birth"].strip(), "%Y-%m-%d").date()
    except ValueError:
        return {"valid": False, "error": "Invalid date_of_birth format, expected YYYY-MM-DD"}

    student_id = str(uuid.uuid4())
    now = _now()

    student = {
        "id": student_id,
        "student_id": row["student_id"].strip(),
        "first_name": row["first_name"].strip(),
        "last_name": row["last_name"].strip(),
        "email": row["email"].strip(),
        "date_of_birth": dob,
        "phone": row.get("phone", "").strip() or None,
        "citizenship_status": row["citizenship_status"].strip(),
        "status": "PENDING",
        "program_id": program["id"],
        "enrollment_term_id": term["id"],
        "upload_batch_id": batch_id,
        "approval_notes": None,
        "approved_by": None,
        "approved_at": None,
        "rejection_reason": None,
        "rejected_by": None,
        "rejected_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[STUDENTS][student_id] = student

    _run_validations(store, student)

    return {"valid": True}


def get_upload_batch(store: dict[str, Any], batch_id: str) -> Optional[dict]:
    return store[UPLOAD_BATCHES].get(batch_id)


def list_upload_batches(
    store: dict[str, Any],
    status: Optional[str] = None,
    uploaded_by: Optional[str] = None,
    from_date: Optional[str] = None,
    to_date: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[UPLOAD_BATCHES].values())

    if status:
        items = [i for i in items if i.get("status") == status]

    if uploaded_by:
        items = [i for i in items if i.get("uploaded_by") == uploaded_by]

    if from_date:
        try:
            from_dt = datetime.strptime(from_date, "%Y-%m-%d")
            items = [i for i in items if i.get("created_at") and i["created_at"] >= from_dt]
        except ValueError:
            pass

    if to_date:
        try:
            to_dt = datetime.strptime(to_date, "%Y-%m-%d") + timedelta(days=1)
            items = [i for i in items if i.get("created_at") and i["created_at"] < to_dt]
        except ValueError:
            pass

    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)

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


def delete_upload_batch(store: dict[str, Any], batch_id: str) -> bool:
    if batch_id not in store[UPLOAD_BATCHES]:
        return False

    students_to_delete = [
        sid for sid, s in store[STUDENTS].items() if s.get("upload_batch_id") == batch_id
    ]
    for sid in students_to_delete:
        validations_to_delete = [
            vid for vid, v in store[VALIDATIONS].items() if v.get("student_id") == sid
        ]
        for vid in validations_to_delete:
            del store[VALIDATIONS][vid]
        del store[STUDENTS][sid]

    del store[UPLOAD_BATCHES][batch_id]
    return True


def reprocess_upload_batch(store: dict[str, Any], batch_id: str) -> Optional[dict]:
    batch = store[UPLOAD_BATCHES].get(batch_id)
    if not batch:
        return None

    if batch["status"] != "FAILED":
        return {"error": "Only failed batches can be reprocessed"}

    students = [s for s in store[STUDENTS].values() if s.get("upload_batch_id") == batch_id]
    for student in students:
        validations_to_delete = [
            vid for vid, v in store[VALIDATIONS].items() if v.get("student_id") == student["id"]
        ]
        for vid in validations_to_delete:
            del store[VALIDATIONS][vid]
        _run_validations(store, student)

    valid_count = 0
    invalid_count = 0
    for student in students:
        error_count = _get_validation_error_count(store, student["id"])
        if error_count == 0:
            valid_count += 1
        else:
            invalid_count += 1

    batch["valid_records"] = valid_count
    batch["invalid_records"] = invalid_count
    batch["status"] = "COMPLETED"
    batch["updated_at"] = _now()

    return batch


# ============== VALIDATION FUNCTIONS ==============


def _run_validations(store: dict[str, Any], student: dict) -> None:
    student_id = student["id"]

    _create_validation(
        store,
        student_id,
        "REQ_FIELD_CHECK",
        "DATA_QUALITY",
        _check_required_fields(student),
        is_overridable=False,
    )

    email_valid, email_error = _check_email_format(student["email"])
    _create_validation(
        store,
        student_id,
        "EMAIL_FORMAT",
        "DATA_QUALITY",
        (email_valid, email_error, "email", None, student["email"]),
        is_overridable=False,
    )

    dup_sid = _check_duplicate_student_id(store, student)
    _create_validation(
        store,
        student_id,
        "DUPLICATE_STUDENT_ID",
        "DATA_QUALITY",
        dup_sid,
        is_overridable=False,
    )

    dup_email = _check_duplicate_email(store, student)
    _create_validation(
        store,
        student_id,
        "DUPLICATE_EMAIL",
        "DATA_QUALITY",
        dup_email,
        is_overridable=False,
    )

    program = store[PROGRAMS].get(student["program_id"])
    if program:
        age_result = _check_age_requirement(student, program)
        _create_validation(
            store,
            student_id,
            "AGE_REQUIREMENT",
            "ELIGIBILITY",
            age_result,
            is_overridable=True,
        )

        citizenship_result = _check_citizenship_restriction(student, program)
        _create_validation(
            store,
            student_id,
            "CITIZENSHIP_RESTRICTION",
            "ELIGIBILITY",
            citizenship_result,
            is_overridable=True,
        )

        if program.get("min_gpa") is not None:
            _create_validation(
                store,
                student_id,
                "GPA_THRESHOLD",
                "ELIGIBILITY",
                (True, None, None, None, None),
                is_overridable=True,
            )

        capacity_result = _check_enrollment_capacity(store, student, program)
        _create_validation(
            store,
            student_id,
            "ENROLLMENT_CAPACITY",
            "ELIGIBILITY",
            capacity_result,
            is_overridable=False,
        )


def _create_validation(
    store: dict[str, Any],
    student_id: str,
    rule_code: str,
    checkpoint: str,
    result: tuple,
    is_overridable: bool,
) -> None:
    passed, error_message, field_name, expected_value, actual_value = result

    validation_id = str(uuid.uuid4())
    now = _now()

    validation = {
        "id": validation_id,
        "student_id": student_id,
        "rule_code": rule_code,
        "checkpoint": checkpoint,
        "status": "PASSED" if passed else "FAILED",
        "error_message": error_message,
        "field_name": field_name,
        "expected_value": str(expected_value) if expected_value is not None else None,
        "actual_value": str(actual_value) if actual_value is not None else None,
        "is_overridable": is_overridable if not passed else False,
        "overridden_by": None,
        "override_reason": None,
        "overridden_at": None,
        "created_at": now,
    }
    store[VALIDATIONS][validation_id] = validation


def _check_required_fields(student: dict) -> tuple:
    required = ["student_id", "first_name", "last_name", "email", "date_of_birth", "citizenship_status"]
    missing = [f for f in required if not student.get(f)]
    if missing:
        return (False, f"Missing required fields: {', '.join(missing)}", None, None, None)
    return (True, None, None, None, None)


def _check_email_format(email: str) -> tuple:
    if EMAIL_REGEX.match(email):
        return (True, None)
    return (False, "Invalid email format")


def _check_duplicate_student_id(store: dict[str, Any], student: dict) -> tuple:
    for s in store[STUDENTS].values():
        if s["id"] != student["id"] and s["student_id"] == student["student_id"]:
            return (False, f"Duplicate student_id: {student['student_id']}", "student_id", "unique", student["student_id"])
    return (True, None, None, None, None)


def _check_duplicate_email(store: dict[str, Any], student: dict) -> tuple:
    for s in store[STUDENTS].values():
        if s["id"] != student["id"] and s["email"].lower() == student["email"].lower():
            return (False, f"Duplicate email: {student['email']}", "email", "unique", student["email"])
    return (True, None, None, None, None)


def _check_age_requirement(student: dict, program: dict) -> tuple:
    dob = student["date_of_birth"]
    if isinstance(dob, str):
        dob = datetime.strptime(dob, "%Y-%m-%d").date()

    today = _today()
    age = today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))

    min_age = program.get("min_age")
    max_age = program.get("max_age")

    if min_age is not None and age < min_age:
        return (False, f"Student age {age} is below minimum age {min_age}", "date_of_birth", f">= {min_age}", str(age))

    if max_age is not None and age > max_age:
        return (False, f"Student age {age} exceeds maximum age {max_age}", "date_of_birth", f"<= {max_age}", str(age))

    return (True, None, None, None, None)


def _check_citizenship_restriction(student: dict, program: dict) -> tuple:
    allowed = program.get("allowed_citizenship_statuses")
    if not allowed:
        return (True, None, None, None, None)

    allowed_list = [s.strip().lower() for s in allowed.split(",")]
    student_status = student["citizenship_status"].lower()

    if student_status not in allowed_list:
        return (
            False,
            f"Citizenship status '{student['citizenship_status']}' not allowed for this program",
            "citizenship_status",
            allowed,
            student["citizenship_status"],
        )

    return (True, None, None, None, None)


def _check_enrollment_capacity(store: dict[str, Any], student: dict, program: dict) -> tuple:
    capacity = program.get("capacity")
    if capacity is None:
        return (True, None, None, None, None)

    current = _compute_current_enrollment(store, program["id"])
    if current >= capacity:
        return (
            False,
            f"Program capacity ({capacity}) has been reached",
            "program_id",
            f"< {capacity}",
            str(current),
        )

    return (True, None, None, None, None)


def get_student_validations(store: dict[str, Any], student_id: str) -> Optional[dict]:
    if student_id not in store[STUDENTS]:
        return None

    validations = [v for v in store[VALIDATIONS].values() if v.get("student_id") == student_id]
    validations.sort(key=lambda v: v.get("created_at") or "")

    total_errors = sum(1 for v in validations if v["status"] == "FAILED")
    overridable_count = sum(1 for v in validations if v["status"] == "FAILED" and v["is_overridable"])

    return {
        "items": validations,
        "total_errors": total_errors,
        "overridable_count": overridable_count,
    }


def override_validation(
    store: dict[str, Any],
    student_id: str,
    validation_id: str,
    overridden_by: str,
    reason: str,
) -> Optional[dict]:
    if student_id not in store[STUDENTS]:
        return None

    validation = store[VALIDATIONS].get(validation_id)
    if not validation or validation["student_id"] != student_id:
        return None

    if validation["status"] != "FAILED":
        return {"error": "Only failed validations can be overridden"}

    if not validation["is_overridable"]:
        return {"error": "This validation cannot be overridden"}

    validation["status"] = "OVERRIDDEN"
    validation["overridden_by"] = overridden_by
    validation["override_reason"] = reason
    validation["overridden_at"] = _now()

    return validation


def _get_validation_error_count(store: dict[str, Any], student_id: str) -> int:
    count = 0
    for v in store[VALIDATIONS].values():
        if v.get("student_id") == student_id and v["status"] == "FAILED":
            count += 1
    return count


# ============== STUDENT FUNCTIONS ==============


def _enrich_student_response(store: dict[str, Any], student: dict) -> dict:
    program = store[PROGRAMS].get(student["program_id"], {})
    term = store[ENROLLMENT_TERMS].get(student["enrollment_term_id"], {})

    student["program_name"] = program.get("name", "Unknown")
    student["enrollment_term_name"] = term.get("name", "Unknown")
    student["validation_error_count"] = _get_validation_error_count(store, student["id"])

    return student


def _enrich_student_detail(store: dict[str, Any], student: dict) -> dict:
    program = store[PROGRAMS].get(student["program_id"], {})
    term = store[ENROLLMENT_TERMS].get(student["enrollment_term_id"], {})
    batch = store[UPLOAD_BATCHES].get(student["upload_batch_id"], {})

    student["program_name"] = program.get("name", "Unknown")
    student["program_code"] = program.get("code", "Unknown")
    student["enrollment_term_name"] = term.get("name", "Unknown")
    student["upload_batch_filename"] = batch.get("filename", "Unknown")

    validations = [v for v in store[VALIDATIONS].values() if v.get("student_id") == student["id"]]
    validations.sort(key=lambda v: v.get("created_at") or "")
    student["validations"] = validations

    return student


def list_students(
    store: dict[str, Any],
    status: Optional[str] = None,
    program_id: Optional[str] = None,
    enrollment_term_id: Optional[str] = None,
    search: Optional[str] = None,
    has_validation_errors: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[STUDENTS].values())

    if status:
        items = [i for i in items if i.get("status") == status]

    if program_id:
        items = [i for i in items if i.get("program_id") == program_id]

    if enrollment_term_id:
        items = [i for i in items if i.get("enrollment_term_id") == enrollment_term_id]

    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in i.get("first_name", "").lower()
            or search_lower in i.get("last_name", "").lower()
            or search_lower in i.get("email", "").lower()
            or search_lower in i.get("student_id", "").lower()
        ]

    enriched_items = [_enrich_student_response(store, dict(i)) for i in items]

    if has_validation_errors is not None:
        if has_validation_errors:
            enriched_items = [i for i in enriched_items if i["validation_error_count"] > 0]
        else:
            enriched_items = [i for i in enriched_items if i["validation_error_count"] == 0]

    enriched_items.sort(key=lambda i: i.get("created_at") or "", reverse=True)

    total = len(enriched_items)
    start = (page - 1) * page_size
    paginated = enriched_items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    student = store[STUDENTS].get(student_id)
    if not student:
        return None
    return _enrich_student_detail(store, dict(student))


def update_student(
    store: dict[str, Any], student_id: str, data: StudentUpdateRequest
) -> Optional[dict]:
    student = store[STUDENTS].get(student_id)
    if not student:
        return None

    update_data = data.model_dump(exclude_unset=True)

    if "program_id" in update_data:
        if update_data["program_id"] not in store[PROGRAMS]:
            return {"error": "Program not found"}

    if "enrollment_term_id" in update_data:
        if update_data["enrollment_term_id"] not in store[ENROLLMENT_TERMS]:
            return {"error": "Enrollment term not found"}

    for field, value in update_data.items():
        student[field] = value

    student["updated_at"] = _now()

    validations_to_delete = [
        vid for vid, v in store[VALIDATIONS].items() if v.get("student_id") == student_id
    ]
    for vid in validations_to_delete:
        del store[VALIDATIONS][vid]

    _run_validations(store, student)

    return _enrich_student_detail(store, dict(student))


def approve_student(
    store: dict[str, Any],
    student_id: str,
    approved_by: str,
    notes: Optional[str],
) -> Optional[dict]:
    student = store[STUDENTS].get(student_id)
    if not student:
        return None

    if student["status"] != "PENDING":
        return {"error": "Only pending students can be approved"}

    failed_validations = [
        v
        for v in store[VALIDATIONS].values()
        if v.get("student_id") == student_id and v["status"] == "FAILED"
    ]

    if failed_validations:
        return {"error": "Cannot approve student with unresolved validation errors"}

    now = _now()
    student["status"] = "APPROVED"
    student["approved_by"] = approved_by
    student["approval_notes"] = notes
    student["approved_at"] = now
    student["updated_at"] = now

    return _enrich_student_detail(store, dict(student))


def reject_student(
    store: dict[str, Any],
    student_id: str,
    rejected_by: str,
    reason: str,
) -> Optional[dict]:
    student = store[STUDENTS].get(student_id)
    if not student:
        return None

    if student["status"] != "PENDING":
        return {"error": "Only pending students can be rejected"}

    now = _now()
    student["status"] = "REJECTED"
    student["rejected_by"] = rejected_by
    student["rejection_reason"] = reason
    student["rejected_at"] = now
    student["updated_at"] = now

    return _enrich_student_detail(store, dict(student))


# ============== DASHBOARD FUNCTIONS ==============


def get_dashboard_stats(store: dict[str, Any]) -> dict:
    students = list(store[STUDENTS].values())
    batches = list(store[UPLOAD_BATCHES].values())
    validations = list(store[VALIDATIONS].values())

    total_students = len(students)
    pending_review = sum(1 for s in students if s.get("status") == "PENDING")

    today = _today()
    today_start = datetime.combine(today, datetime.min.time())
    today_end = datetime.combine(today + timedelta(days=1), datetime.min.time())

    approved_today = sum(
        1
        for s in students
        if s.get("approved_at")
        and today_start <= s["approved_at"] < today_end
    )

    rejected_today = sum(
        1
        for s in students
        if s.get("rejected_at")
        and today_start <= s["rejected_at"] < today_end
    )

    exported_today = sum(
        1
        for s in students
        if s.get("status") == "EXPORTED"
        and s.get("updated_at")
        and today_start <= s["updated_at"] < today_end
    )

    week_ago = today - timedelta(days=7)
    week_start = datetime.combine(week_ago, datetime.min.time())

    uploads_this_week = sum(
        1
        for b in batches
        if b.get("created_at") and b["created_at"] >= week_start
    )

    validation_errors_pending = sum(
        1
        for v in validations
        if v.get("status") == "FAILED"
    )

    return {
        "total_students": total_students,
        "pending_review": pending_review,
        "approved_today": approved_today,
        "rejected_today": rejected_today,
        "exported_today": exported_today,
        "uploads_this_week": uploads_this_week,
        "validation_errors_pending": validation_errors_pending,
    }


def get_recent_uploads(store: dict[str, Any], limit: int) -> dict:
    batches = list(store[UPLOAD_BATCHES].values())
    batches.sort(key=lambda b: b.get("created_at") or "", reverse=True)
    return {"items": batches[:limit]}


def get_pending_reviews(store: dict[str, Any], limit: int) -> dict:
    students = [s for s in store[STUDENTS].values() if s.get("status") == "PENDING"]
    students.sort(key=lambda s: s.get("created_at") or "")

    enriched = [_enrich_student_response(store, dict(s)) for s in students[:limit]]
    return {"items": enriched}


# ============== SEED DATA ==============


def seed_data() -> None:
    from src.database import get_store

    store = get_store()

    if store[PROGRAMS]:
        return

    now = _now()
    today = _today()

    program1_id = str(uuid.uuid4())
    program2_id = str(uuid.uuid4())
    program3_id = str(uuid.uuid4())

    store[PROGRAMS][program1_id] = {
        "id": program1_id,
        "code": "CS-BS",
        "name": "Bachelor of Science in Computer Science",
        "description": "A comprehensive program covering algorithms, software engineering, and systems design",
        "min_age": 17,
        "max_age": 35,
        "min_gpa": 3.0,
        "capacity": 100,
        "current_enrollment": 0,
        "allowed_citizenship_statuses": "US Citizen,Permanent Resident,International",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }

    store[PROGRAMS][program2_id] = {
        "id": program2_id,
        "code": "MBA",
        "name": "Master of Business Administration",
        "description": "Executive MBA program for working professionals",
        "min_age": 25,
        "max_age": 55,
        "min_gpa": 3.2,
        "capacity": 50,
        "current_enrollment": 0,
        "allowed_citizenship_statuses": "US Citizen,Permanent Resident",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }

    store[PROGRAMS][program3_id] = {
        "id": program3_id,
        "code": "ENG-PHD",
        "name": "PhD in Engineering",
        "description": "Research-focused doctoral program in various engineering disciplines",
        "min_age": 22,
        "max_age": None,
        "min_gpa": 3.5,
        "capacity": 20,
        "current_enrollment": 0,
        "allowed_citizenship_statuses": None,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }

    term1_id = str(uuid.uuid4())
    term2_id = str(uuid.uuid4())
    term3_id = str(uuid.uuid4())

    store[ENROLLMENT_TERMS][term1_id] = {
        "id": term1_id,
        "code": "FALL-2024",
        "name": "Fall 2024",
        "start_date": date(2024, 9, 1),
        "end_date": date(2024, 12, 15),
        "registration_deadline": date(2024, 8, 15),
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }

    store[ENROLLMENT_TERMS][term2_id] = {
        "id": term2_id,
        "code": "SPRING-2025",
        "name": "Spring 2025",
        "start_date": date(2025, 1, 15),
        "end_date": date(2025, 5, 15),
        "registration_deadline": date(2025, 1, 5),
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }

    store[ENROLLMENT_TERMS][term3_id] = {
        "id": term3_id,
        "code": "SUMMER-2025",
        "name": "Summer 2025",
        "start_date": date(2025, 6, 1),
        "end_date": date(2025, 8, 15),
        "registration_deadline": date(2025, 5, 20),
        "is_active": False,
        "created_at": now,
        "updated_at": now,
    }

    batch1_id = str(uuid.uuid4())
    store[UPLOAD_BATCHES][batch1_id] = {
        "id": batch1_id,
        "filename": "fall_2024_applicants.csv",
        "status": "COMPLETED",
        "total_records": 3,
        "valid_records": 2,
        "invalid_records": 1,
        "uploaded_by": "admin@university.edu",
        "error_summary": "Row 3: Age below minimum requirement",
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=2),
    }

    student1_id = str(uuid.uuid4())
    store[STUDENTS][student1_id] = {
        "id": student1_id,
        "student_id": "STU-2024-001",
        "first_name": "Emily",
        "last_name": "Chen",
        "email": "emily.chen@example.com",
        "date_of_birth": date(2000, 5, 15),
        "phone": "555-0101",
        "citizenship_status": "US Citizen",
        "status": "PENDING",
        "program_id": program1_id,
        "enrollment_term_id": term1_id,
        "upload_batch_id": batch1_id,
        "approval_notes": None,
        "approved_by": None,
        "approved_at": None,
        "rejection_reason": None,
        "rejected_by": None,
        "rejected_at": None,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=2),
    }

    val1_id = str(uuid.uuid4())
    store[VALIDATIONS][val1_id] = {
        "id": val1_id,
        "student_id": student1_id,
        "rule_code": "REQ_FIELD_CHECK",
        "checkpoint": "DATA_QUALITY",
        "status": "PASSED",
        "error_message": None,
        "field_name": None,
        "expected_value": None,
        "actual_value": None,
        "is_overridable": False,
        "overridden_by": None,
        "override_reason": None,
        "overridden_at": None,
        "created_at": now - timedelta(days=2),
    }

    val2_id = str(uuid.uuid4())
    store[VALIDATIONS][val2_id] = {
        "id": val2_id,
        "student_id": student1_id,
        "rule_code": "EMAIL_FORMAT",
        "checkpoint": "DATA_QUALITY",
        "status": "PASSED",
        "error_message": None,
        "field_name": None,
        "expected_value": None,
        "actual_value": None,
        "is_overridable": False,
        "overridden_by": None,
        "override_reason": None,
        "overridden_at": None,
        "created_at": now - timedelta(days=2),
    }

    student2_id = str(uuid.uuid4())
    store[STUDENTS][student2_id] = {
        "id": student2_id,
        "student_id": "STU-2024-002",
        "first_name": "Marcus",
        "last_name": "Johnson",
        "email": "marcus.j@example.com",
        "date_of_birth": date(1985, 11, 20),
        "phone": "555-0102",
        "citizenship_status": "Permanent Resident",
        "status": "APPROVED",
        "program_id": program2_id,
        "enrollment_term_id": term1_id,
        "upload_batch_id": batch1_id,
        "approval_notes": "Strong candidate with executive experience",
        "approved_by": "dean@university.edu",
        "approved_at": now - timedelta(days=1),
        "rejection_reason": None,
        "rejected_by": None,
        "rejected_at": None,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=1),
    }

    val3_id = str(uuid.uuid4())
    store[VALIDATIONS][val3_id] = {
        "id": val3_id,
        "student_id": student2_id,
        "rule_code": "REQ_FIELD_CHECK",
        "checkpoint": "DATA_QUALITY",
        "status": "PASSED",
        "error_message": None,
        "field_name": None,
        "expected_value": None,
        "actual_value": None,
        "is_overridable": False,
        "overridden_by": None,
        "override_reason": None,
        "overridden_at": None,
        "created_at": now - timedelta(days=2),
    }

    student3_id = str(uuid.uuid4())
    store[STUDENTS][student3_id] = {
        "id": student3_id,
        "student_id": "STU-2024-003",
        "first_name": "Sophia",
        "last_name": "Martinez",
        "email": "sophia.m@example.com",
        "date_of_birth": date(2010, 3, 10),
        "phone": "555-0103",
        "citizenship_status": "International",
        "status": "PENDING",
        "program_id": program1_id,
        "enrollment_term_id": term1_id,
        "upload_batch_id": batch1_id,
        "approval_notes": None,
        "approved_by": None,
        "approved_at": None,
        "rejection_reason": None,
        "rejected_by": None,
        "rejected_at": None,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=2),
    }

    val4_id = str(uuid.uuid4())
    store[VALIDATIONS][val4_id] = {
        "id": val4_id,
        "student_id": student3_id,
        "rule_code": "AGE_REQUIREMENT",
        "checkpoint": "ELIGIBILITY",
        "status": "FAILED",
        "error_message": "Student age 14 is below minimum age 17",
        "field_name": "date_of_birth",
        "expected_value": ">= 17",
        "actual_value": "14",
        "is_overridable": True,
        "overridden_by": None,
        "override_reason": None,
        "overridden_at": None,
        "created_at": now - timedelta(days=2),
    }

    student4_id = str(uuid.uuid4())
    store[STUDENTS][student4_id] = {
        "id": student4_id,
        "student_id": "STU-2024-004",
        "first_name": "David",
        "last_name": "Kim",
        "email": "david.kim@example.com",
        "date_of_birth": date(1995, 8, 25),
        "phone": "555-0104",
        "citizenship_status": "US Citizen",
        "status": "REJECTED",
        "program_id": program3_id,
        "enrollment_term_id": term2_id,
        "upload_batch_id": batch1_id,
        "approval_notes": None,
        "approved_by": None,
        "approved_at": None,
        "rejection_reason": "Incomplete application materials",
        "rejected_by": "admissions@university.edu",
        "rejected_at": now - timedelta(hours=6),
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(hours=6),
    }

    val5_id = str(uuid.uuid4())
    store[VALIDATIONS][val5_id] = {
        "id": val5_id,
        "student_id": student4_id,
        "rule_code": "REQ_FIELD_CHECK",
        "checkpoint": "DATA_QUALITY",
        "status": "PASSED",
        "error_message": None,
        "field_name": None,
        "expected_value": None,
        "actual_value": None,
        "is_overridable": False,
        "overridden_by": None,
        "override_reason": None,
        "overridden_at": None,
        "created_at": now - timedelta(days=1),
    }