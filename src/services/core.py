import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    StudentCreate, StudentUpdate,
    CourseCreate, CourseUpdate,
    EnrollmentCreate, EnrollmentUpdate,
    AttendanceCreate, AttendanceUpdate,
    BulkAttendanceCreate
)
from src.database import get_store


def _next_student_number(store: dict[str, Any]) -> str:
    count = len(store["students"])
    return f"STU-{count + 1:04d}"


def _compute_attendance_percentage(store: dict[str, Any], student_id: str) -> Optional[float]:
    attendance_records = [
        a for a in store["attendance"].values()
        if a["student_id"] == student_id
    ]
    if not attendance_records:
        return None
    present_or_late = sum(1 for a in attendance_records if a["status"] in ["present", "late"])
    return round((present_or_late / len(attendance_records)) * 100, 2)


def _compute_current_enrollment(store: dict[str, Any], course_id: str) -> int:
    return sum(
        1 for e in store["enrollments"].values()
        if e["course_id"] == course_id and e["status"] == "enrolled"
    )


def _get_student_name(store: dict[str, Any], student_id: str) -> Optional[str]:
    student = store["students"].get(student_id)
    if student:
        return f"{student['first_name']} {student['last_name']}"
    return None


def _get_course_name(store: dict[str, Any], course_id: str) -> Optional[str]:
    course = store["courses"].get(course_id)
    if course:
        return course["name"]
    return None


# Student Functions
def create_student(store: dict[str, Any], data: StudentCreate) -> dict:
    # Check email uniqueness
    for student in store["students"].values():
        if student["email"].lower() == data.email.lower():
            return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    student_id = _next_student_number(store)
    
    record = {
        "id": record_id,
        "student_id": student_id,
        **data.model_dump(),
        "attendance_percentage": None,
        "created_at": now,
        "updated_at": now,
    }
    store["students"][record_id] = record
    return record


def get_students(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    program: str = None,
    sort_by: str = "last_name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["students"].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("first_name", "").lower()
            or search_lower in i.get("last_name", "").lower()
            or search_lower in i.get("student_id", "").lower()
            or search_lower in i.get("email", "").lower()
        ]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Program filter
    if program:
        items = [i for i in items if i.get("program") == program]
    
    # Compute attendance percentage for each student
    for item in items:
        item["attendance_percentage"] = _compute_attendance_percentage(store, item["id"])
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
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


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    record = store["students"].get(student_id)
    if record:
        record["attendance_percentage"] = _compute_attendance_percentage(store, student_id)
    return record


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    record = store["students"].get(student_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if changed
    if "email" in update_data:
        for s in store["students"].values():
            if s["id"] != student_id and s["email"].lower() == update_data["email"].lower():
                return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["attendance_percentage"] = _compute_attendance_percentage(store, student_id)
    return record


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store["students"]:
        return False
    
    # Cascade delete enrollments
    enrollment_ids_to_delete = [
        e_id for e_id, e in store["enrollments"].items()
        if e["student_id"] == student_id
    ]
    for e_id in enrollment_ids_to_delete:
        del store["enrollments"][e_id]
    
    # Cascade delete attendance
    attendance_ids_to_delete = [
        a_id for a_id, a in store["attendance"].items()
        if a["student_id"] == student_id
    ]
    for a_id in attendance_ids_to_delete:
        del store["attendance"][a_id]
    
    del store["students"][student_id]
    return True


# Course Functions
def create_course(store: dict[str, Any], data: CourseCreate) -> dict:
    # Check course_code uniqueness
    for course in store["courses"].values():
        if course["course_code"].lower() == data.course_code.lower():
            return {"error": "Course code already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "current_enrollment": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["courses"][record_id] = record
    return record


def get_courses(
    store: dict[str, Any],
    search: str = None,
    department: str = None,
    semester: str = None,
    status: str = None,
    sort_by: str = "course_code",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["courses"].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("course_code", "").lower()
            or search_lower in i.get("name", "").lower()
        ]
    
    # Department filter
    if department:
        items = [i for i in items if i.get("department") == department]
    
    # Semester filter
    if semester:
        items = [i for i in items if i.get("semester") == semester]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Compute current enrollment for each course
    for item in items:
        item["current_enrollment"] = _compute_current_enrollment(store, item["id"])
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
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


def get_course(store: dict[str, Any], course_id: str) -> Optional[dict]:
    record = store["courses"].get(course_id)
    if record:
        record["current_enrollment"] = _compute_current_enrollment(store, course_id)
    return record


def update_course(store: dict[str, Any], course_id: str, data: CourseUpdate) -> Optional[dict]:
    record = store["courses"].get(course_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["current_enrollment"] = _compute_current_enrollment(store, course_id)
    return record


def delete_course(store: dict[str, Any], course_id: str) -> bool:
    if course_id not in store["courses"]:
        return False
    
    # Cascade delete enrollments
    enrollment_ids_to_delete = [
        e_id for e_id, e in store["enrollments"].items()
        if e["course_id"] == course_id
    ]
    for e_id in enrollment_ids_to_delete:
        del store["enrollments"][e_id]
    
    # Cascade delete attendance
    attendance_ids_to_delete = [
        a_id for a_id, a in store["attendance"].items()
        if a["course_id"] == course_id
    ]
    for a_id in attendance_ids_to_delete:
        del store["attendance"][a_id]
    
    del store["courses"][course_id]
    return True


# Enrollment Functions
def create_enrollment(store: dict[str, Any], data: EnrollmentCreate) -> dict:
    # Verify student exists
    if data.student_id not in store["students"]:
        return {"error": "Student not found"}
    
    # Verify course exists
    if data.course_id not in store["courses"]:
        return {"error": "Course not found"}
    
    # Check for duplicate enrollment
    for enrollment in store["enrollments"].values():
        if enrollment["student_id"] == data.student_id and enrollment["course_id"] == data.course_id:
            return {"error": "Student is already enrolled in this course"}
    
    # Check max enrollment limit
    course = store["courses"][data.course_id]
    current_enrollment = _compute_current_enrollment(store, data.course_id)
    if current_enrollment >= course["max_enrollment"]:
        return {"error": "Course has reached maximum enrollment"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "student_name": _get_student_name(store, data.student_id),
        "course_name": _get_course_name(store, data.course_id),
        "created_at": now,
        "updated_at": now,
    }
    store["enrollments"][record_id] = record
    return record


def get_enrollments(
    store: dict[str, Any],
    student_id: str = None,
    course_id: str = None,
    status: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["enrollments"].values())
    
    # Student filter
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    # Course filter
    if course_id:
        items = [i for i in items if i.get("course_id") == course_id]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Add student and course names
    for item in items:
        item["student_name"] = _get_student_name(store, item["student_id"])
        item["course_name"] = _get_course_name(store, item["course_id"])
    
    # Paginate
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


def get_enrollment(store: dict[str, Any], enrollment_id: str) -> Optional[dict]:
    record = store["enrollments"].get(enrollment_id)
    if record:
        record["student_name"] = _get_student_name(store, record["student_id"])
        record["course_name"] = _get_course_name(store, record["course_id"])
    return record


def update_enrollment(store: dict[str, Any], enrollment_id: str, data: EnrollmentUpdate) -> Optional[dict]:
    record = store["enrollments"].get(enrollment_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["student_name"] = _get_student_name(store, record["student_id"])
    record["course_name"] = _get_course_name(store, record["course_id"])
    return record


def delete_enrollment(store: dict[str, Any], enrollment_id: str) -> bool:
    if enrollment_id not in store["enrollments"]:
        return False
    del store["enrollments"][enrollment_id]
    return True


# Attendance Functions
def create_attendance(store: dict[str, Any], data: AttendanceCreate) -> dict:
    # Verify student exists
    if data.student_id not in store["students"]:
        return {"error": "Student not found"}
    
    # Verify course exists
    if data.course_id not in store["courses"]:
        return {"error": "Course not found"}
    
    # Verify student is enrolled in the course
    enrolled = any(
        e["student_id"] == data.student_id and e["course_id"] == data.course_id
        for e in store["enrollments"].values()
    )
    if not enrolled:
        return {"error": "Student is not enrolled in this course"}
    
    # Check for duplicate attendance
    for attendance in store["attendance"].values():
        if (attendance["student_id"] == data.student_id and
            attendance["course_id"] == data.course_id and
            attendance["date"] == data.date):
            return {"error": "Attendance record already exists for this student-course-date"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "student_name": _get_student_name(store, data.student_id),
        "course_name": _get_course_name(store, data.course_id),
        "created_at": now,
        "updated_at": now,
    }
    store["attendance"][record_id] = record
    return record


def get_attendance_list(
    store: dict[str, Any],
    student_id: str = None,
    course_id: str = None,
    status: str = None,
    date_from: date = None,
    date_to: date = None,
    sort_by: str = "date",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["attendance"].values())
    
    # Student filter
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    # Course filter
    if course_id:
        items = [i for i in items if i.get("course_id") == course_id]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Date range filter
    if date_from:
        items = [i for i in items if i.get("date") and i["date"] >= date_from]
    if date_to:
        items = [i for i in items if i.get("date") and i["date"] <= date_to]
    
    # Add student and course names
    for item in items:
        item["student_name"] = _get_student_name(store, item["student_id"])
        item["course_name"] = _get_course_name(store, item["course_id"])
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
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


def get_attendance_record(store: dict[str, Any], attendance_id: str) -> Optional[dict]:
    record = store["attendance"].get(attendance_id)
    if record:
        record["student_name"] = _get_student_name(store, record["student_id"])
        record["course_name"] = _get_course_name(store, record["course_id"])
    return record


def update_attendance(store: dict[str, Any], attendance_id: str, data: AttendanceUpdate) -> Optional[dict]:
    record = store["attendance"].get(attendance_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["student_name"] = _get_student_name(store, record["student_id"])
    record["course_name"] = _get_course_name(store, record["course_id"])
    return record


def delete_attendance(store: dict[str, Any], attendance_id: str) -> bool:
    if attendance_id not in store["attendance"]:
        return False
    del store["attendance"][attendance_id]
    return True


def bulk_create_attendance(store: dict[str, Any], data: BulkAttendanceCreate) -> dict:
    # Verify course exists
    if data.course_id not in store["courses"]:
        return {"error": "Course not found"}
    
    # Verify all students exist and are enrolled
    for record in data.records:
        if record.student_id not in store["students"]:
            return {"error": f"Student {record.student_id} not found"}
        
        enrolled = any(
            e["student_id"] == record.student_id and e["course_id"] == data.course_id
            for e in store["enrollments"].values()
        )
        if not enrolled:
            return {"error": f"Student {record.student_id} is not enrolled in this course"}
        
        # Check for duplicate
        for attendance in store["attendance"].values():
            if (attendance["student_id"] == record.student_id and
                attendance["course_id"] == data.course_id and
                attendance["date"] == data.date):
                return {"error": f"Attendance record already exists for student {record.student_id} on {data.date}"}
    
    created_records = []
    now = datetime.utcnow()
    
    for record in data.records:
        record_id = str(uuid.uuid4())
        attendance_record = {
            "id": record_id,
            "student_id": record.student_id,
            "course_id": data.course_id,
            "date": data.date,
            "status": record.status,
            "notes": record.notes,
            "recorded_by": data.recorded_by,
            "student_name": _get_student_name(store, record.student_id),
            "course_name": _get_course_name(store, data.course_id),
            "created_at": now,
            "updated_at": now,
        }
        store["attendance"][record_id] = attendance_record
        created_records.append(attendance_record)
    
    return {
        "created_count": len(created_records),
        "records": created_records
    }


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    students = list(store["students"].values())
    courses = list(store["courses"].values())
    attendance_records = list(store["attendance"].values())
    
    total_students = len(students)
    active_students = sum(1 for s in students if s.get("status") == "active")
    total_courses = len(courses)
    active_courses = sum(1 for c in courses if c.get("status") == "active")
    
    # Overall attendance rate
    if attendance_records:
        present_or_late = sum(1 for a in attendance_records if a.get("status") in ["present", "late"])
        overall_attendance_rate = round((present_or_late / len(attendance_records)) * 100, 2)
    else:
        overall_attendance_rate = 0.0
    
    # At-risk student count (below 75%)
    at_risk_count = 0
    for student in students:
        percentage = _compute_attendance_percentage(store, student["id"])
        if percentage is not None and percentage < 75.0:
            at_risk_count += 1
    
    # Today's attendance count
    today = date.today()
    todays_attendance_count = sum(1 for a in attendance_records if a.get("date") == today)
    
    # Attendance by status
    attendance_by_status = {
        "present": 0,
        "absent": 0,
        "late": 0,
        "excused": 0,
        "sick": 0
    }
    for a in attendance_records:
        status = a.get("status")
        if status in attendance_by_status:
            attendance_by_status[status] += 1
    
    return {
        "total_students": total_students,
        "active_students": active_students,
        "total_courses": total_courses,
        "active_courses": active_courses,
        "overall_attendance_rate": overall_attendance_rate,
        "at_risk_student_count": at_risk_count,
        "todays_attendance_count": todays_attendance_count,
        "attendance_by_status": attendance_by_status
    }


def get_at_risk_students(
    store: dict[str, Any],
    threshold: float = 75.0,
    page: int = 1,
    page_size: int = 20
) -> dict:
    at_risk_students = []
    
    for student in store["students"].values():
        student_attendance = [
            a for a in store["attendance"].values()
            if a["student_id"] == student["id"]
        ]
        
        total_classes = len(student_attendance)
        if total_classes == 0:
            continue
        
        classes_attended = sum(1 for a in student_attendance if a.get("status") in ["present", "late"])
        percentage = round((classes_attended / total_classes) * 100, 2)
        
        if percentage < threshold:
            at_risk_students.append({
                "id": student["id"],
                "student_id": student["student_id"],
                "first_name": student["first_name"],
                "last_name": student["last_name"],
                "email": student["email"],
                "program": student["program"],
                "attendance_percentage": percentage,
                "total_classes": total_classes,
                "classes_attended": classes_attended,
                "status": student["status"]
            })
    
    # Sort by attendance percentage ascending (worst first)
    at_risk_students.sort(key=lambda x: x["attendance_percentage"])
    
    # Paginate
    total = len(at_risk_students)
    start = (page - 1) * page_size
    paginated = at_risk_students[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store["students"]:
        return
    
    today = date.today()
    
    # Create students
    students_data = [
        StudentCreate(
            first_name="Alice",
            last_name="Johnson",
            email="alice.johnson@university.edu",
            phone="+1-555-0101",
            date_of_birth=date(2002, 3, 15),
            status="active",
            program="Computer Science",
            enrollment_date=today - timedelta(days=365),
            emergency_contact_name="Robert Johnson",
            emergency_contact_phone="+1-555-0102",
            address="123 Campus Drive, Apt 4B"
        ),
        StudentCreate(
            first_name="Bob",
            last_name="Smith",
            email="bob.smith@university.edu",
            phone="+1-555-0201",
            date_of_birth=date(2001, 7, 22),
            status="active",
            program="Mathematics",
            enrollment_date=today - timedelta(days=730),
            emergency_contact_name="Mary Smith",
            emergency_contact_phone="+1-555-0202",
            address="456 University Ave"
        ),
        StudentCreate(
            first_name="Carol",
            last_name="Williams",
            email="carol.williams@university.edu",
            phone="+1-555-0301",
            date_of_birth=date(2003, 1, 10),
            status="active",
            program="Computer Science",
            enrollment_date=today - timedelta(days=180),
            emergency_contact_name="David Williams",
            emergency_contact_phone="+1-555-0302",
            address="789 College Blvd"
        ),
        StudentCreate(
            first_name="Daniel",
            last_name="Brown",
            email="daniel.brown@university.edu",
            date_of_birth=date(2000, 11, 5),
            status="inactive",
            program="Physics",
            enrollment_date=today - timedelta(days=1095)
        ),
    ]
    
    student_ids = []
    for data in students_data:
        result = create_student(store, data)
        student_ids.append(result["id"])
    
    # Create courses
    courses_data = [
        CourseCreate(
            course_code="CS101",
            name="Introduction to Programming",
            description="Fundamentals of programming using Python",
            department="Computer Science",
            credits=3,
            semester="fall",
            year=2024,
            instructor_name="Dr. Sarah Miller",
            max_enrollment=30,
            status="active",
            schedule="MWF 9:00-10:00",
            location="Room 201"
        ),
        CourseCreate(
            course_code="MATH201",
            name="Calculus II",
            description="Advanced calculus concepts",
            department="Mathematics",
            credits=4,
            semester="fall",
            year=2024,
            instructor_name="Prof. James Wilson",
            max_enrollment=25,
            status="active",
            schedule="TTh 11:00-12:30",
            location="Room 305"
        ),
        CourseCreate(
            course_code="CS201",
            name="Data Structures",
            description="Fundamental data structures and algorithms",
            department="Computer Science",
            credits=3,
            semester="spring",
            year=2024,
            instructor_name="Dr. Sarah Miller",
            max_enrollment=25,
            status="completed",
            schedule="MWF 10:00-11:00",
            location="Room 202"
        ),
    ]
    
    course_ids = []
    for data in courses_data:
        result = create_course(store, data)
        course_ids.append(result["id"])
    
    # Create enrollments
    enrollments_data = [
        EnrollmentCreate(
            student_id=student_ids[0],
            course_id=course_ids[0],
            status="enrolled",
            enrollment_date=today - timedelta(days=30)
        ),
        EnrollmentCreate(
            student_id=student_ids[0],
            course_id=course_ids[1],
            status="enrolled",
            enrollment_date=today - timedelta(days=30)
        ),
        EnrollmentCreate(
            student_id=student_ids[1],
            course_id=course_ids[0],
            status="enrolled",
            enrollment_date=today - timedelta(days=30)
        ),
        EnrollmentCreate(
            student_id=student_ids[1],
            course_id=course_ids[1],
            status="enrolled",
            enrollment_date=today - timedelta(days=30)
        ),
        EnrollmentCreate(
            student_id=student_ids[2],
            course_id=course_ids[0],
            status="enrolled",
            enrollment_date=today - timedelta(days=25)
        ),
    ]
    
    for data in enrollments_data:
        create_enrollment(store, data)
    
    # Create attendance records
    attendance_data = [
        AttendanceCreate(
            student_id=student_ids[0],
            course_id=course_ids[0],
            date=today - timedelta(days=7),
            status="present",
            recorded_by="Dr. Sarah Miller"
        ),
        AttendanceCreate(
            student_id=student_ids[0],
            course_id=course_ids[0],
            date=today - timedelta(days=5),
            status="present",
            recorded_by="Dr. Sarah Miller"
        ),
        AttendanceCreate(
            student_id=student_ids[0],
            course_id=course_ids[0],
            date=today - timedelta(days=3),
            status="late",
            notes="Arrived 10 minutes late",
            recorded_by="Dr. Sarah Miller"
        ),
        AttendanceCreate(
            student_id=student_ids[1],
            course_id=course_ids[0],
            date=today - timedelta(days=7),
            status="present",
            recorded_by="Dr. Sarah Miller"
        ),
        AttendanceCreate(
            student_id=student_ids[1],
            course_id=course_ids[0],
            date=today - timedelta(days=5),
            status="absent",
            notes="No notification received",
            recorded_by="Dr. Sarah Miller"
        ),
        AttendanceCreate(
            student_id=student_ids[1],
            course_id=course_ids[0],
            date=today - timedelta(days=3),
            status="absent",
            recorded_by="Dr. Sarah Miller"
        ),
        AttendanceCreate(
            student_id=student_ids[2],
            course_id=course_ids[0],
            date=today - timedelta(days=7),
            status="present",
            recorded_by="Dr. Sarah Miller"
        ),
        AttendanceCreate(
            student_id=student_ids[2],
            course_id=course_ids[0],
            date=today - timedelta(days=5),
            status="sick",
            notes="Medical certificate provided",
            recorded_by="Dr. Sarah Miller"
        ),
        AttendanceCreate(
            student_id=student_ids[0],
            course_id=course_ids[1],
            date=today - timedelta(days=6),
            status="present",
            recorded_by="Prof. James Wilson"
        ),
        AttendanceCreate(
            student_id=student_ids[1],
            course_id=course_ids[1],
            date=today - timedelta(days=6),
            status="excused",
            notes="Family emergency",
            recorded_by="Prof. James Wilson"
        ),
    ]
    
    for data in attendance_data:
        create_attendance(store, data)