import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    StudentCreateRequest,
    StudentUpdateRequest,
    CourseCreateRequest,
    CourseUpdateRequest,
    AttendanceCreateRequest,
    AttendanceUpdateRequest,
    BulkAttendanceRequest,
)
from src.database import get_store


def _next_student_number(store: dict[str, Any]) -> str:
    """Generate next sequential student_id as STU-NNNNNN"""
    existing = store.get("students", {})
    if not existing:
        return "STU-000001"
    max_num = 0
    for student in existing.values():
        sid = student.get("student_id", "")
        if sid.startswith("STU-"):
            try:
                num = int(sid[4:])
                if num > max_num:
                    max_num = num
            except ValueError:
                pass
    return f"STU-{max_num + 1:06d}"


def _compute_student_attendance_percentage(store: dict[str, Any], student_id: str) -> float:
    """Compute attendance percentage for a student across all courses"""
    attendance_records = [
        a for a in store.get("attendance", {}).values()
        if a.get("student_id") == student_id
    ]
    if not attendance_records:
        return 100.0
    attended = sum(
        1 for a in attendance_records
        if a.get("status") in ["present", "late", "excused"]
    )
    return round((attended / len(attendance_records)) * 100, 2)


def _compute_enrollment_attendance_percentage(
    store: dict[str, Any], student_id: str, course_id: str
) -> float:
    """Compute attendance percentage for a student in a specific course"""
    attendance_records = [
        a for a in store.get("attendance", {}).values()
        if a.get("student_id") == student_id and a.get("course_id") == course_id
    ]
    if not attendance_records:
        return 100.0
    attended = sum(
        1 for a in attendance_records
        if a.get("status") in ["present", "late", "excused"]
    )
    return round((attended / len(attendance_records)) * 100, 2)


def _compute_enrolled_count(store: dict[str, Any], course_id: str) -> int:
    """Count enrollments for a course"""
    return sum(
        1 for e in store.get("enrollments", {}).values()
        if e.get("course_id") == course_id
    )


def _enrich_student(store: dict[str, Any], student: dict) -> dict:
    """Add computed fields to student"""
    result = dict(student)
    result["attendance_percentage"] = _compute_student_attendance_percentage(
        store, student["id"]
    )
    return result


def _enrich_course(store: dict[str, Any], course: dict) -> dict:
    """Add computed fields to course"""
    result = dict(course)
    result["enrolled_count"] = _compute_enrolled_count(store, course["id"])
    return result


def _get_student_details(store: dict[str, Any], student_id: str) -> tuple:
    """Get student name and number"""
    student = store.get("students", {}).get(student_id)
    if student:
        name = f"{student.get('first_name', '')} {student.get('last_name', '')}"
        number = student.get("student_id", "")
        return name, number
    return None, None


def _get_course_details(store: dict[str, Any], course_id: str) -> tuple:
    """Get course code and name"""
    course = store.get("courses", {}).get(course_id)
    if course:
        return course.get("course_code", ""), course.get("name", "")
    return None, None


# Student Functions
def create_student(store: dict[str, Any], data: StudentCreateRequest) -> dict:
    """Create a new student record"""
    # Check email uniqueness
    for student in store.get("students", {}).values():
        if student.get("email") == data.email:
            return {"error": "Email already exists"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    student_id = _next_student_number(store)

    record = {
        "id": record_id,
        "student_id": student_id,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "email": data.email,
        "phone": data.phone,
        "date_of_birth": data.date_of_birth,
        "address": data.address,
        "program": data.program,
        "status": data.status or "active",
        "emergency_contact_name": data.emergency_contact_name,
        "emergency_contact_phone": data.emergency_contact_phone,
        "created_at": now,
        "updated_at": now,
    }
    store["students"][record_id] = record
    return _enrich_student(store, record)


def list_students(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    program: str = None,
    sort_by: str = "last_name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List students with filtering and pagination"""
    items = list(store.get("students", {}).values())

    # Search by name or student_id
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("first_name", "").lower()
            or search_lower in i.get("last_name", "").lower()
            or search_lower in i.get("student_id", "").lower()
        ]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by program
    if program:
        items = [i for i in items if i.get("program") == program]

    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Enrich with attendance percentage
    items = [_enrich_student(store, i) for i in items]

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    """Get a student by ID"""
    student = store.get("students", {}).get(student_id)
    if student:
        return _enrich_student(store, student)
    return None


def update_student(
    store: dict[str, Any], student_id: str, data: StudentUpdateRequest
) -> Optional[dict]:
    """Update a student record"""
    student = store.get("students", {}).get(student_id)
    if not student:
        return None

    # Check email uniqueness if changed
    if data.email and data.email != student.get("email"):
        for s in store.get("students", {}).values():
            if s.get("email") == data.email and s.get("id") != student_id:
                return {"error": "Email already exists"}

    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            student[field] = value
    student["updated_at"] = datetime.utcnow()
    return _enrich_student(store, student)


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    """Delete a student and cascade to enrollments and attendance"""
    if student_id not in store.get("students", {}):
        return False

    # Cascade delete enrollments
    enrollments_to_delete = [
        e_id for e_id, e in store.get("enrollments", {}).items()
        if e.get("student_id") == student_id
    ]
    for e_id in enrollments_to_delete:
        del store["enrollments"][e_id]

    # Cascade delete attendance
    attendance_to_delete = [
        a_id for a_id, a in store.get("attendance", {}).items()
        if a.get("student_id") == student_id
    ]
    for a_id in attendance_to_delete:
        del store["attendance"][a_id]

    del store["students"][student_id]
    return True


# Course Functions
def create_course(store: dict[str, Any], data: CourseCreateRequest) -> dict:
    """Create a new course"""
    # Check course_code uniqueness
    for course in store.get("courses", {}).values():
        if course.get("course_code") == data.course_code:
            return {"error": "Course code already exists"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    record = {
        "id": record_id,
        "course_code": data.course_code,
        "name": data.name,
        "description": data.description,
        "department": data.department,
        "instructor_name": data.instructor_name,
        "semester": data.semester,
        "year": data.year,
        "credits": data.credits,
        "max_students": data.max_students,
        "status": data.status or "active",
        "created_at": now,
        "updated_at": now,
    }
    store["courses"][record_id] = record
    return _enrich_course(store, record)


def list_courses(
    store: dict[str, Any],
    search: str = None,
    department: str = None,
    semester: str = None,
    status: str = None,
    sort_by: str = "course_code",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List courses with filtering and pagination"""
    items = list(store.get("courses", {}).values())

    # Search by course_code or name
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("course_code", "").lower()
            or search_lower in i.get("name", "").lower()
        ]

    # Filter by department
    if department:
        items = [i for i in items if i.get("department") == department]

    # Filter by semester
    if semester:
        items = [i for i in items if i.get("semester") == semester]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Enrich with enrolled_count
    items = [_enrich_course(store, i) for i in items]

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_course(store: dict[str, Any], course_id: str) -> Optional[dict]:
    """Get a course by ID"""
    course = store.get("courses", {}).get(course_id)
    if course:
        return _enrich_course(store, course)
    return None


def update_course(
    store: dict[str, Any], course_id: str, data: CourseUpdateRequest
) -> Optional[dict]:
    """Update a course"""
    course = store.get("courses", {}).get(course_id)
    if not course:
        return None

    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            course[field] = value
    course["updated_at"] = datetime.utcnow()
    return _enrich_course(store, course)


def delete_course(store: dict[str, Any], course_id: str) -> bool:
    """Delete a course and cascade to enrollments and attendance"""
    if course_id not in store.get("courses", {}):
        return False

    # Cascade delete enrollments
    enrollments_to_delete = [
        e_id for e_id, e in store.get("enrollments", {}).items()
        if e.get("course_id") == course_id
    ]
    for e_id in enrollments_to_delete:
        del store["enrollments"][e_id]

    # Cascade delete attendance
    attendance_to_delete = [
        a_id for a_id, a in store.get("attendance", {}).items()
        if a.get("course_id") == course_id
    ]
    for a_id in attendance_to_delete:
        del store["attendance"][a_id]

    del store["courses"][course_id]
    return True


# Enrollment Functions
def list_course_enrollments(
    store: dict[str, Any],
    course_id: str,
    page: int = 1,
    page_size: int = 20,
) -> Optional[dict]:
    """List students enrolled in a course"""
    # Check course exists
    if course_id not in store.get("courses", {}):
        return None

    enrollments = [
        e for e in store.get("enrollments", {}).values()
        if e.get("course_id") == course_id
    ]

    # Enrich enrollments
    items = []
    for e in enrollments:
        student_name, student_number = _get_student_details(store, e.get("student_id"))
        course_code, course_name = _get_course_details(store, e.get("course_id"))
        attendance_pct = _compute_enrollment_attendance_percentage(
            store, e.get("student_id"), e.get("course_id")
        )
        items.append({
            "id": e.get("id"),
            "student_id": e.get("student_id"),
            "student_name": student_name,
            "student_number": student_number,
            "course_id": e.get("course_id"),
            "course_code": course_code,
            "course_name": course_name,
            "attendance_percentage": attendance_pct,
            "enrolled_at": e.get("enrolled_at"),
        })

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def enroll_student(
    store: dict[str, Any], course_id: str, student_id: str
) -> dict:
    """Enroll a student in a course"""
    # Check course exists
    if course_id not in store.get("courses", {}):
        return {"error": "Course not found"}

    # Check student exists
    if student_id not in store.get("students", {}):
        return {"error": "Student not found"}

    # Check for duplicate enrollment
    for e in store.get("enrollments", {}).values():
        if e.get("course_id") == course_id and e.get("student_id") == student_id:
            return {"error": "Student already enrolled in this course"}

    # Check course capacity
    course = store["courses"][course_id]
    if course.get("max_students"):
        enrolled_count = _compute_enrolled_count(store, course_id)
        if enrolled_count >= course["max_students"]:
            return {"error": "Course capacity exceeded"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    enrollment = {
        "id": record_id,
        "student_id": student_id,
        "course_id": course_id,
        "enrolled_at": now,
    }
    store["enrollments"][record_id] = enrollment

    # Enrich response
    student_name, student_number = _get_student_details(store, student_id)
    course_code, course_name = _get_course_details(store, course_id)

    return {
        "id": record_id,
        "student_id": student_id,
        "student_name": student_name,
        "student_number": student_number,
        "course_id": course_id,
        "course_code": course_code,
        "course_name": course_name,
        "attendance_percentage": 100.0,
        "enrolled_at": now,
    }


def remove_enrollment(store: dict[str, Any], enrollment_id: str) -> bool:
    """Remove an enrollment and cascade to attendance"""
    enrollment = store.get("enrollments", {}).get(enrollment_id)
    if not enrollment:
        return False

    student_id = enrollment.get("student_id")
    course_id = enrollment.get("course_id")

    # Cascade delete attendance for this student-course pair
    attendance_to_delete = [
        a_id for a_id, a in store.get("attendance", {}).items()
        if a.get("student_id") == student_id and a.get("course_id") == course_id
    ]
    for a_id in attendance_to_delete:
        del store["attendance"][a_id]

    del store["enrollments"][enrollment_id]
    return True


# Attendance Functions
def list_attendance_records(
    store: dict[str, Any],
    course_id: str = None,
    student_id: str = None,
    status: str = None,
    date_from: date = None,
    date_to: date = None,
    sort_by: str = "date",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List attendance records with filtering"""
    items = list(store.get("attendance", {}).values())

    # Filter by course_id
    if course_id:
        items = [i for i in items if i.get("course_id") == course_id]

    # Filter by student_id
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by date range
    if date_from:
        items = [i for i in items if i.get("date") and i["date"] >= date_from]
    if date_to:
        items = [i for i in items if i.get("date") and i["date"] <= date_to]

    # Enrich with student/course details
    enriched = []
    for a in items:
        student_name, student_number = _get_student_details(store, a.get("student_id"))
        course_code, course_name = _get_course_details(store, a.get("course_id"))
        enriched.append({
            **a,
            "student_name": student_name,
            "student_number": student_number,
            "course_code": course_code,
            "course_name": course_name,
        })

    # Sort
    reverse = order == "desc"
    if sort_by == "student_name":
        enriched.sort(key=lambda i: i.get("student_name") or "", reverse=reverse)
    elif sort_by == "course_code":
        enriched.sort(key=lambda i: i.get("course_code") or "", reverse=reverse)
    else:
        enriched.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(enriched)
    start = (page - 1) * page_size
    paginated = enriched[start: start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def record_attendance(store: dict[str, Any], data: AttendanceCreateRequest) -> dict:
    """Record attendance for a student"""
    # Check student exists
    if data.student_id not in store.get("students", {}):
        return {"error": "Student not found"}

    # Check course exists
    if data.course_id not in store.get("courses", {}):
        return {"error": "Course not found"}

    # Check enrollment exists
    enrolled = False
    for e in store.get("enrollments", {}).values():
        if e.get("student_id") == data.student_id and e.get("course_id") == data.course_id:
            enrolled = True
            break
    if not enrolled:
        return {"error": "Student not enrolled in this course"}

    # Check for duplicate (student_id, course_id, date)
    for a in store.get("attendance", {}).values():
        if (
            a.get("student_id") == data.student_id
            and a.get("course_id") == data.course_id
            and a.get("date") == data.date
        ):
            return {"error": "Attendance already recorded for this student, course, and date"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    record = {
        "id": record_id,
        "student_id": data.student_id,
        "course_id": data.course_id,
        "date": data.date,
        "status": data.status,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store["attendance"][record_id] = record

    # Enrich response
    student_name, student_number = _get_student_details(store, data.student_id)
    course_code, course_name = _get_course_details(store, data.course_id)

    return {
        **record,
        "student_name": student_name,
        "student_number": student_number,
        "course_code": course_code,
        "course_name": course_name,
    }


def get_attendance(store: dict[str, Any], attendance_id: str) -> Optional[dict]:
    """Get an attendance record by ID"""
    attendance = store.get("attendance", {}).get(attendance_id)
    if not attendance:
        return None

    student_name, student_number = _get_student_details(store, attendance.get("student_id"))
    course_code, course_name = _get_course_details(store, attendance.get("course_id"))

    return {
        **attendance,
        "student_name": student_name,
        "student_number": student_number,
        "course_code": course_code,
        "course_name": course_name,
    }


def update_attendance(
    store: dict[str, Any], attendance_id: str, data: AttendanceUpdateRequest
) -> Optional[dict]:
    """Update an attendance record"""
    attendance = store.get("attendance", {}).get(attendance_id)
    if not attendance:
        return None

    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            attendance[field] = value
    attendance["updated_at"] = datetime.utcnow()

    student_name, student_number = _get_student_details(store, attendance.get("student_id"))
    course_code, course_name = _get_course_details(store, attendance.get("course_id"))

    return {
        **attendance,
        "student_name": student_name,
        "student_number": student_number,
        "course_code": course_code,
        "course_name": course_name,
    }


def delete_attendance(store: dict[str, Any], attendance_id: str) -> bool:
    """Delete an attendance record"""
    if attendance_id not in store.get("attendance", {}):
        return False
    del store["attendance"][attendance_id]
    return True


def record_bulk_attendance(store: dict[str, Any], data: BulkAttendanceRequest) -> dict:
    """Record attendance for multiple students at once"""
    # Check course exists
    if data.course_id not in store.get("courses", {}):
        return {"error": "Course not found"}

    created_count = 0
    updated_count = 0
    records = []

    for record in data.records:
        # Check student exists
        if record.student_id not in store.get("students", {}):
            continue

        # Check enrollment exists
        enrolled = False
        for e in store.get("enrollments", {}).values():
            if e.get("student_id") == record.student_id and e.get("course_id") == data.course_id:
                enrolled = True
                break
        if not enrolled:
            continue

        # Check for existing record
        existing_id = None
        for a_id, a in store.get("attendance", {}).items():
            if (
                a.get("student_id") == record.student_id
                and a.get("course_id") == data.course_id
                and a.get("date") == data.date
            ):
                existing_id = a_id
                break

        now = datetime.utcnow()
        student_name, student_number = _get_student_details(store, record.student_id)
        course_code, course_name = _get_course_details(store, data.course_id)

        if existing_id:
            # Update existing
            store["attendance"][existing_id]["status"] = record.status
            store["attendance"][existing_id]["notes"] = record.notes
            store["attendance"][existing_id]["updated_at"] = now
            updated_count += 1
            records.append({
                **store["attendance"][existing_id],
                "student_name": student_name,
                "student_number": student_number,
                "course_code": course_code,
                "course_name": course_name,
            })
        else:
            # Create new
            record_id = str(uuid.uuid4())
            new_record = {
                "id": record_id,
                "student_id": record.student_id,
                "course_id": data.course_id,
                "date": data.date,
                "status": record.status,
                "notes": record.notes,
                "created_at": now,
                "updated_at": now,
            }
            store["attendance"][record_id] = new_record
            created_count += 1
            records.append({
                **new_record,
                "student_name": student_name,
                "student_number": student_number,
                "course_code": course_code,
                "course_name": course_name,
            })

    return {
        "created_count": created_count,
        "updated_count": updated_count,
        "records": records,
    }


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get dashboard statistics"""
    students = list(store.get("students", {}).values())
    courses = list(store.get("courses", {}).values())
    attendance = list(store.get("attendance", {}).values())

    total_students = len(students)
    active_students = sum(1 for s in students if s.get("status") == "active")

    total_courses = len(courses)
    active_courses = sum(1 for c in courses if c.get("status") == "active")

    # Overall attendance rate
    if attendance:
        attended = sum(
            1 for a in attendance
            if a.get("status") in ["present", "late", "excused"]
        )
        overall_attendance_rate = round((attended / len(attendance)) * 100, 2)
    else:
        overall_attendance_rate = 100.0

    # At-risk count (students with <75% attendance)
    at_risk_count = 0
    for student in students:
        pct = _compute_student_attendance_percentage(store, student["id"])
        if pct < 75:
            at_risk_count += 1

    # Today's attendance
    today = date.today()
    today_attendance = [a for a in attendance if a.get("date") == today]
    today_attendance_count = len(today_attendance)
    today_present_count = sum(
        1 for a in today_attendance
        if a.get("status") in ["present", "late"]
    )
    today_absent_count = sum(
        1 for a in today_attendance
        if a.get("status") in ["absent", "sick"]
    )

    return {
        "total_students": total_students,
        "active_students": active_students,
        "total_courses": total_courses,
        "active_courses": active_courses,
        "overall_attendance_rate": overall_attendance_rate,
        "at_risk_student_count": at_risk_count,
        "today_attendance_count": today_attendance_count,
        "today_present_count": today_present_count,
        "today_absent_count": today_absent_count,
    }


def get_at_risk_students(
    store: dict[str, Any],
    threshold: float = 75,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get students with attendance below threshold"""
    students = list(store.get("students", {}).values())
    at_risk = []

    for student in students:
        attendance_records = [
            a for a in store.get("attendance", {}).values()
            if a.get("student_id") == student["id"]
        ]
        total_classes = len(attendance_records)
        classes_attended = sum(
            1 for a in attendance_records
            if a.get("status") in ["present", "late", "excused"]
        )

        if total_classes > 0:
            pct = round((classes_attended / total_classes) * 100, 2)
        else:
            pct = 100.0

        if pct < threshold:
            at_risk.append({
                "id": student["id"],
                "student_id": student.get("student_id"),
                "first_name": student.get("first_name"),
                "last_name": student.get("last_name"),
                "email": student.get("email"),
                "program": student.get("program"),
                "attendance_percentage": pct,
                "total_classes": total_classes,
                "classes_attended": classes_attended,
            })

    # Sort by attendance percentage (lowest first)
    at_risk.sort(key=lambda x: x["attendance_percentage"])

    # Paginate
    total = len(at_risk)
    start = (page - 1) * page_size
    paginated = at_risk[start: start + page_size]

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
    if store.get("students"):
        return

    # Create students
    from src.schemas import StudentCreateRequest, CourseCreateRequest

    student_data = [
        StudentCreateRequest(
            first_name="John",
            last_name="Smith",
            email="john.smith@university.edu",
            phone="555-0101",
            date_of_birth=date(2000, 3, 15),
            address="123 Main St, Campus City",
            program="Computer Science",
            status="active",
            emergency_contact_name="Jane Smith",
            emergency_contact_phone="555-0102",
        ),
        StudentCreateRequest(
            first_name="Emily",
            last_name="Johnson",
            email="emily.johnson@university.edu",
            phone="555-0103",
            date_of_birth=date(2001, 7, 22),
            address="456 Oak Ave, Campus City",
            program="Data Science",
            status="active",
            emergency_contact_name="Robert Johnson",
            emergency_contact_phone="555-0104",
        ),
        StudentCreateRequest(
            first_name="Michael",
            last_name="Williams",
            email="michael.williams@university.edu",
            phone="555-0105",
            date_of_birth=date(1999, 11, 8),
            address="789 Pine Rd, Campus City",
            program="Computer Science",
            status="active",
            emergency_contact_name="Sarah Williams",
            emergency_contact_phone="555-0106",
        ),
        StudentCreateRequest(
            first_name="Sarah",
            last_name="Davis",
            email="sarah.davis@university.edu",
            phone="555-0107",
            date_of_birth=date(2000, 5, 30),
            address="321 Elm St, Campus City",
            program="Mathematics",
            status="active",
            emergency_contact_name="Thomas Davis",
            emergency_contact_phone="555-0108",
        ),
        StudentCreateRequest(
            first_name="David",
            last_name="Brown",
            email="david.brown@university.edu",
            phone="555-0109",
            date_of_birth=date(2001, 1, 12),
            address="654 Maple Dr, Campus City",
            program="Computer Science",
            status="inactive",
            emergency_contact_name="Linda Brown",
            emergency_contact_phone="555-0110",
        ),
    ]

    student_ids = []
    for data in student_data:
        result = create_student(store, data)
        student_ids.append(result["id"])

    # Create courses
    course_data = [
        CourseCreateRequest(
            course_code="CS101",
            name="Introduction to Programming",
            description="Fundamentals of programming using Python",
            department="Computer Science",
            instructor_name="Dr. Alan Turing",
            semester="fall",
            year=2024,
            credits=3,
            max_students=30,
            status="active",
        ),
        CourseCreateRequest(
            course_code="CS201",
            name="Data Structures and Algorithms",
            description="Advanced data structures and algorithm design",
            department="Computer Science",
            instructor_name="Dr. Grace Hopper",
            semester="fall",
            year=2024,
            credits=4,
            max_students=25,
            status="active",
        ),
        CourseCreateRequest(
            course_code="MATH201",
            name="Linear Algebra",
            description="Matrices, vectors, and linear transformations",
            department="Mathematics",
            instructor_name="Dr. Carl Gauss",
            semester="fall",
            year=2024,
            credits=3,
            max_students=35,
            status="active",
        ),
        CourseCreateRequest(
            course_code="DS101",
            name="Introduction to Data Science",
            description="Basics of data analysis and visualization",
            department="Data Science",
            instructor_name="Dr. Ada Lovelace",
            semester="spring",
            year=2024,
            credits=3,
            max_students=30,
            status="completed",
        ),
    ]

    course_ids = []
    for data in course_data:
        result = create_course(store, data)
        course_ids.append(result["id"])

    # Enroll students in courses
    enrollments = [
        (student_ids[0], course_ids[0]),  # John in CS101
        (student_ids[0], course_ids[1]),  # John in CS201
        (student_ids[1], course_ids[0]),  # Emily in CS101
        (student_ids[1], course_ids[2]),  # Emily in MATH201
        (student_ids[2], course_ids[0]),  # Michael in CS101
        (student_ids[2], course_ids[1]),  # Michael in CS201
        (student_ids[2], course_ids[2]),  # Michael in MATH201
        (student_ids[3], course_ids[2]),  # Sarah in MATH201
    ]

    enrollment_map = {}
    for student_id, course_id in enrollments:
        result = enroll_student(store, course_id, student_id)
        enrollment_map[(student_id, course_id)] = result

    # Create attendance records
    today = date.today()
    attendance_data = [
        # CS101 - Week 1
        (student_ids[0], course_ids[0], today - timedelta(days=7), "present"),
        (student_ids[1], course_ids[0], today - timedelta(days=7), "present"),
        (student_ids[2], course_ids[0], today - timedelta(days=7), "late"),
        # CS101 - Week 2
        (student_ids[0], course_ids[0], today - timedelta(days=5), "present"),
        (student_ids[1], course_ids[0], today - timedelta(days=5), "absent"),
        (student_ids[2], course_ids[0], today - timedelta(days=5), "present"),
        # CS201 - Week 1
        (student_ids[0], course_ids[1], today - timedelta(days=6), "present"),
        (student_ids[2], course_ids[1], today - timedelta(days=6), "absent"),
        # CS201 - Week 2
        (student_ids[0], course_ids[1], today - timedelta(days=4), "excused"),
        (student_ids[2], course_ids[1], today - timedelta(days=4), "absent"),
        # MATH201 - Week 1
        (student_ids[1], course_ids[2], today - timedelta(days=6), "present"),
        (student_ids[2], course_ids[2], today - timedelta(days=6), "sick"),
        (student_ids[3], course_ids[2], today - timedelta(days=6), "present"),
        # MATH201 - Week 2
        (student_ids[1], course_ids[2], today - timedelta(days=3), "present"),
        (student_ids[2], course_ids[2], today - timedelta(days=3), "absent"),
        (student_ids[3], course_ids[2], today - timedelta(days=3), "late"),
    ]

    for student_id, course_id, att_date, status in attendance_data:
        record_attendance(
            store,
            AttendanceCreateRequest(
                student_id=student_id,
                course_id=course_id,
                date=att_date,
                status=status,
                notes=None,
            ),
        )