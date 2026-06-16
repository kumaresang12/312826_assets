import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    StudentCreate, StudentUpdate,
    CourseCreate, CourseUpdate,
    AttendanceCreate, AttendanceUpdate,
    EnrollmentCreate, EnrollmentUpdate
)
from src.database import get_store

_student_counter = 0


def _next_student_number(store: dict[str, Any]) -> str:
    global _student_counter
    _student_counter = max(_student_counter, len(store["students"]))
    _student_counter += 1
    return f"STU-{_student_counter:06d}"


def _get_enrolled_count(store: dict[str, Any], course_id: str) -> int:
    count = 0
    for enrollment in store["enrollments"].values():
        if enrollment["course_id"] == course_id and enrollment["status"] == "enrolled":
            count += 1
    return count


def _get_student_name(store: dict[str, Any], student_id: str) -> str:
    student = store["students"].get(student_id)
    if student:
        return f"{student['first_name']} {student['last_name']}"
    return "Unknown"


def _get_course_name(store: dict[str, Any], course_id: str) -> str:
    course = store["courses"].get(course_id)
    if course:
        return course["course_name"]
    return "Unknown"


# Student Functions
def create_student(store: dict[str, Any], data: StudentCreate) -> dict:
    # Check email uniqueness
    for student in store["students"].values():
        if student["email"].lower() == data.email.lower():
            return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    today = date.today()
    
    record = {
        "id": record_id,
        "student_number": _next_student_number(store),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "email": data.email,
        "phone": data.phone,
        "date_of_birth": data.date_of_birth,
        "grade_level": data.grade_level,
        "status": data.status,
        "address": data.address,
        "emergency_contact_name": data.emergency_contact_name,
        "emergency_contact_phone": data.emergency_contact_phone,
        "enrollment_date": today,
        "created_at": now,
        "updated_at": now,
    }
    store["students"][record_id] = record
    return record


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    return store["students"].get(student_id)


def get_students(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    grade_level: str = None,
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
            or search_lower in i.get("email", "").lower()
            or search_lower in i.get("student_number", "").lower()
        ]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Grade level filter
    if grade_level:
        items = [i for i in items if i.get("grade_level") == grade_level]
    
    # Sort
    reverse = order == "desc"
    sort_key = sort_by if sort_by != "student_id" else "student_number"
    items.sort(key=lambda i: i.get(sort_key) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    record = store["students"].get(student_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if changing email
    if "email" in update_data:
        for student in store["students"].values():
            if student["id"] != student_id and student["email"].lower() == update_data["email"].lower():
                return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        if field not in ["student_number", "enrollment_date"]:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store["students"]:
        return False
    
    # Cascade delete attendance records
    attendance_to_delete = [
        aid for aid, a in store["attendance"].items()
        if a["student_id"] == student_id
    ]
    for aid in attendance_to_delete:
        del store["attendance"][aid]
    
    # Cascade delete enrollment records
    enrollments_to_delete = [
        eid for eid, e in store["enrollments"].items()
        if e["student_id"] == student_id
    ]
    for eid in enrollments_to_delete:
        del store["enrollments"][eid]
    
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
        "course_code": data.course_code,
        "course_name": data.course_name,
        "description": data.description,
        "credits": data.credits,
        "semester": data.semester,
        "academic_year": data.academic_year,
        "instructor_name": data.instructor_name,
        "max_capacity": data.max_capacity,
        "schedule": data.schedule,
        "location": data.location,
        "status": data.status,
        "created_at": now,
        "updated_at": now,
    }
    store["courses"][record_id] = record
    return {**record, "enrolled_count": 0}


def get_course(store: dict[str, Any], course_id: str) -> Optional[dict]:
    course = store["courses"].get(course_id)
    if course:
        return {**course, "enrolled_count": _get_enrolled_count(store, course_id)}
    return None


def get_courses(
    store: dict[str, Any],
    search: str = None,
    semester: str = None,
    status: str = None,
    sort_by: str = "course_name",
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
            if search_lower in i.get("course_name", "").lower()
            or search_lower in i.get("course_code", "").lower()
        ]
    
    # Semester filter
    if semester:
        items = [i for i in items if i.get("semester") == semester]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Add enrolled_count to each item
    items_with_count = [
        {**item, "enrolled_count": _get_enrolled_count(store, item["id"])}
        for item in items
    ]
    
    # Paginate
    total = len(items_with_count)
    start = (page - 1) * page_size
    paginated = items_with_count[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


def update_course(store: dict[str, Any], course_id: str, data: CourseUpdate) -> Optional[dict]:
    record = store["courses"].get(course_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        if field != "course_code":
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return {**record, "enrolled_count": _get_enrolled_count(store, course_id)}


def delete_course(store: dict[str, Any], course_id: str) -> bool:
    if course_id not in store["courses"]:
        return False
    
    # Cascade delete attendance records
    attendance_to_delete = [
        aid for aid, a in store["attendance"].items()
        if a["course_id"] == course_id
    ]
    for aid in attendance_to_delete:
        del store["attendance"][aid]
    
    # Cascade delete enrollment records
    enrollments_to_delete = [
        eid for eid, e in store["enrollments"].items()
        if e["course_id"] == course_id
    ]
    for eid in enrollments_to_delete:
        del store["enrollments"][eid]
    
    del store["courses"][course_id]
    return True


# Attendance Functions
def create_attendance_record(store: dict[str, Any], data: AttendanceCreate) -> dict:
    # Validate student exists
    if data.student_id not in store["students"]:
        return {"error": "Student not found"}
    
    # Validate course exists
    if data.course_id not in store["courses"]:
        return {"error": "Course not found"}
    
    # Validate student is enrolled in course
    is_enrolled = False
    for enrollment in store["enrollments"].values():
        if (enrollment["student_id"] == data.student_id and 
            enrollment["course_id"] == data.course_id and
            enrollment["status"] == "enrolled"):
            is_enrolled = True
            break
    
    if not is_enrolled:
        return {"error": "Student not enrolled in course"}
    
    # Check for duplicate attendance record
    for attendance in store["attendance"].values():
        if (attendance["student_id"] == data.student_id and
            attendance["course_id"] == data.course_id and
            attendance["attendance_date"] == data.attendance_date):
            return {"error": "Attendance record already exists for this date"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "student_id": data.student_id,
        "course_id": data.course_id,
        "attendance_date": data.attendance_date,
        "status": data.status,
        "check_in_time": data.check_in_time,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store["attendance"][record_id] = record
    
    return {
        **record,
        "student_name": _get_student_name(store, data.student_id),
        "course_name": _get_course_name(store, data.course_id)
    }


def get_attendance_record(store: dict[str, Any], attendance_id: str) -> Optional[dict]:
    record = store["attendance"].get(attendance_id)
    if record:
        return {
            **record,
            "student_name": _get_student_name(store, record["student_id"]),
            "course_name": _get_course_name(store, record["course_id"])
        }
    return None


def get_attendance_records(
    store: dict[str, Any],
    student_id: str = None,
    course_id: str = None,
    status: str = None,
    date_from: str = None,
    date_to: str = None,
    sort_by: str = "attendance_date",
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
    
    # Date range filters
    if date_from:
        from_date = date.fromisoformat(date_from)
        items = [i for i in items if i.get("attendance_date") and i["attendance_date"] >= from_date]
    
    if date_to:
        to_date = date.fromisoformat(date_to)
        items = [i for i in items if i.get("attendance_date") and i["attendance_date"] <= to_date]
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Add joined fields
    items_with_names = [
        {
            **item,
            "student_name": _get_student_name(store, item["student_id"]),
            "course_name": _get_course_name(store, item["course_id"])
        }
        for item in items
    ]
    
    # Paginate
    total = len(items_with_names)
    start = (page - 1) * page_size
    paginated = items_with_names[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


def update_attendance_record(store: dict[str, Any], attendance_id: str, data: AttendanceUpdate) -> Optional[dict]:
    record = store["attendance"].get(attendance_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        if field not in ["student_id", "course_id", "attendance_date"]:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    return {
        **record,
        "student_name": _get_student_name(store, record["student_id"]),
        "course_name": _get_course_name(store, record["course_id"])
    }


def delete_attendance_record(store: dict[str, Any], attendance_id: str) -> bool:
    if attendance_id not in store["attendance"]:
        return False
    del store["attendance"][attendance_id]
    return True


# Enrollment Functions
def create_enrollment(store: dict[str, Any], data: EnrollmentCreate) -> dict:
    # Validate student exists
    if data.student_id not in store["students"]:
        return {"error": "Student not found"}
    
    # Validate course exists
    course = store["courses"].get(data.course_id)
    if not course:
        return {"error": "Course not found"}
    
    # Check for duplicate enrollment
    for enrollment in store["enrollments"].values():
        if (enrollment["student_id"] == data.student_id and
            enrollment["course_id"] == data.course_id):
            return {"error": "Student is already enrolled in this course"}
    
    # Check course capacity
    enrolled_count = _get_enrolled_count(store, data.course_id)
    if enrolled_count >= course["max_capacity"]:
        return {"error": "Course is at maximum capacity"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    today = date.today()
    
    record = {
        "id": record_id,
        "student_id": data.student_id,
        "course_id": data.course_id,
        "status": data.status,
        "enrollment_date": today,
        "created_at": now,
        "updated_at": now,
    }
    store["enrollments"][record_id] = record
    
    return {
        **record,
        "student_name": _get_student_name(store, data.student_id),
        "course_name": _get_course_name(store, data.course_id)
    }


def get_enrollment(store: dict[str, Any], enrollment_id: str) -> Optional[dict]:
    record = store["enrollments"].get(enrollment_id)
    if record:
        return {
            **record,
            "student_name": _get_student_name(store, record["student_id"]),
            "course_name": _get_course_name(store, record["course_id"])
        }
    return None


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
    
    # Add joined fields
    items_with_names = [
        {
            **item,
            "student_name": _get_student_name(store, item["student_id"]),
            "course_name": _get_course_name(store, item["course_id"])
        }
        for item in items
    ]
    
    # Paginate
    total = len(items_with_names)
    start = (page - 1) * page_size
    paginated = items_with_names[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


def update_enrollment(store: dict[str, Any], enrollment_id: str, data: EnrollmentUpdate) -> Optional[dict]:
    record = store["enrollments"].get(enrollment_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        if field == "status":
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    return {
        **record,
        "student_name": _get_student_name(store, record["student_id"]),
        "course_name": _get_course_name(store, record["course_id"])
    }


def delete_enrollment(store: dict[str, Any], enrollment_id: str) -> bool:
    if enrollment_id not in store["enrollments"]:
        return False
    del store["enrollments"][enrollment_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    students = list(store["students"].values())
    courses = list(store["courses"].values())
    enrollments = list(store["enrollments"].values())
    attendance_records = list(store["attendance"].values())
    
    total_students = len(students)
    active_students = sum(1 for s in students if s.get("status") == "active")
    total_courses = len(courses)
    active_courses = sum(1 for c in courses if c.get("status") == "active")
    total_enrollments = sum(1 for e in enrollments if e.get("status") == "enrolled")
    
    # Today's attendance rate
    today = date.today()
    today_records = [a for a in attendance_records if a.get("attendance_date") == today]
    if today_records:
        today_present = sum(1 for a in today_records if a.get("status") in ["present", "late"])
        today_attendance_rate = (today_present / len(today_records)) * 100
    else:
        today_attendance_rate = 0.0
    
    # Week's attendance rate
    week_ago = today - timedelta(days=7)
    week_records = [
        a for a in attendance_records
        if a.get("attendance_date") and a["attendance_date"] >= week_ago
    ]
    if week_records:
        week_present = sum(1 for a in week_records if a.get("status") in ["present", "late"])
        week_attendance_rate = (week_present / len(week_records)) * 100
    else:
        week_attendance_rate = 0.0
    
    # At-risk students count (below 80% attendance)
    at_risk_count = 0
    for student in students:
        if student.get("status") != "active":
            continue
        student_attendance = [a for a in attendance_records if a.get("student_id") == student["id"]]
        if student_attendance:
            present_count = sum(1 for a in student_attendance if a.get("status") in ["present", "late"])
            attendance_pct = (present_count / len(student_attendance)) * 100
            if attendance_pct < 80:
                at_risk_count += 1
    
    return {
        "total_students": total_students,
        "active_students": active_students,
        "total_courses": total_courses,
        "active_courses": active_courses,
        "today_attendance_rate": round(today_attendance_rate, 2),
        "week_attendance_rate": round(week_attendance_rate, 2),
        "at_risk_student_count": at_risk_count,
        "total_enrollments": total_enrollments
    }


def get_at_risk_students(store: dict[str, Any], threshold: float = 80.0) -> dict:
    students = list(store["students"].values())
    attendance_records = list(store["attendance"].values())
    
    at_risk = []
    
    for student in students:
        student_attendance = [a for a in attendance_records if a.get("student_id") == student["id"]]
        
        if student_attendance:
            present_count = sum(1 for a in student_attendance if a.get("status") in ["present", "late"])
            absences_count = sum(1 for a in student_attendance if a.get("status") == "absent")
            total_count = len(student_attendance)
            attendance_pct = (present_count / total_count) * 100
            
            if attendance_pct < threshold:
                at_risk.append({
                    "student_id": student["id"],
                    "student_number": student["student_number"],
                    "student_name": f"{student['first_name']} {student['last_name']}",
                    "grade_level": student["grade_level"],
                    "attendance_percentage": round(attendance_pct, 2),
                    "absences_count": absences_count
                })
    
    # Sort by attendance percentage ascending (worst first)
    at_risk.sort(key=lambda x: x["attendance_percentage"])
    
    return {
        "items": at_risk,
        "total": len(at_risk)
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["students"]:
        return
    
    # Create students
    students_data = [
        StudentCreate(
            first_name="John",
            last_name="Smith",
            email="john.smith@university.edu",
            phone="555-0101",
            date_of_birth=date(2002, 3, 15),
            grade_level="junior",
            status="active",
            address="123 Oak Street, Springfield",
            emergency_contact_name="Jane Smith",
            emergency_contact_phone="555-0102"
        ),
        StudentCreate(
            first_name="Emily",
            last_name="Johnson",
            email="emily.johnson@university.edu",
            phone="555-0201",
            date_of_birth=date(2003, 7, 22),
            grade_level="sophomore",
            status="active",
            address="456 Maple Avenue, Springfield",
            emergency_contact_name="Robert Johnson",
            emergency_contact_phone="555-0202"
        ),
        StudentCreate(
            first_name="Michael",
            last_name="Williams",
            email="michael.williams@university.edu",
            phone="555-0301",
            date_of_birth=date(2001, 11, 8),
            grade_level="senior",
            status="active",
            address="789 Pine Road, Springfield",
            emergency_contact_name="Susan Williams",
            emergency_contact_phone="555-0302"
        ),
        StudentCreate(
            first_name="Sarah",
            last_name="Brown",
            email="sarah.brown@university.edu",
            phone="555-0401",
            date_of_birth=date(2004, 1, 30),
            grade_level="freshman",
            status="active",
            address="321 Elm Street, Springfield",
            emergency_contact_name="David Brown",
            emergency_contact_phone="555-0402"
        ),
        StudentCreate(
            first_name="David",
            last_name="Davis",
            email="david.davis@university.edu",
            phone="555-0501",
            date_of_birth=date(2002, 9, 12),
            grade_level="junior",
            status="inactive",
            address="654 Cedar Lane, Springfield",
            emergency_contact_name="Mary Davis",
            emergency_contact_phone="555-0502"
        ),
    ]
    
    created_students = []
    for student_data in students_data:
        student = create_student(store, student_data)
        created_students.append(student)
    
    # Create courses
    courses_data = [
        CourseCreate(
            course_code="CS101",
            course_name="Introduction to Computer Science",
            description="Fundamentals of programming and computational thinking",
            credits=3,
            semester="fall",
            academic_year="2024-2025",
            instructor_name="Dr. Alan Turing",
            max_capacity=30,
            schedule="MWF 9:00-10:00 AM",
            location="Science Building 101",
            status="active"
        ),
        CourseCreate(
            course_code="MATH201",
            course_name="Calculus II",
            description="Integration techniques, series, and differential equations",
            credits=4,
            semester="fall",
            academic_year="2024-2025",
            instructor_name="Dr. Katherine Johnson",
            max_capacity=25,
            schedule="TTH 10:30-12:00 PM",
            location="Math Building 205",
            status="active"
        ),
        CourseCreate(
            course_code="ENG102",
            course_name="English Composition",
            description="Academic writing and critical analysis",
            credits=3,
            semester="fall",
            academic_year="2024-2025",
            instructor_name="Prof. Maya Angelou",
            max_capacity=20,
            schedule="MWF 1:00-2:00 PM",
            location="Humanities Building 301",
            status="active"
        ),
        CourseCreate(
            course_code="PHY101",
            course_name="Physics I",
            description="Mechanics, thermodynamics, and waves",
            credits=4,
            semester="fall",
            academic_year="2024-2025",
            instructor_name="Dr. Richard Feynman",
            max_capacity=30,
            schedule="TTH 2:00-3:30 PM",
            location="Science Building 202",
            status="active"
        ),
    ]
    
    created_courses = []
    for course_data in courses_data:
        course = create_course(store, course_data)
        created_courses.append(course)
    
    # Create enrollments
    enrollments_to_create = [
        (0, 0), (0, 1), (0, 2),  # John: CS101, MATH201, ENG102
        (1, 0), (1, 2), (1, 3),  # Emily: CS101, ENG102, PHY101
        (2, 1), (2, 3),          # Michael: MATH201, PHY101
        (3, 0), (3, 2),          # Sarah: CS101, ENG102
    ]
    
    created_enrollments = []
    for student_idx, course_idx in enrollments_to_create:
        enrollment_data = EnrollmentCreate(
            student_id=created_students[student_idx]["id"],
            course_id=created_courses[course_idx]["id"],
            status="enrolled"
        )
        enrollment = create_enrollment(store, enrollment_data)
        created_enrollments.append(enrollment)
    
    # Create attendance records
    today = date.today()
    attendance_dates = [
        today - timedelta(days=7),
        today - timedelta(days=5),
        today - timedelta(days=3),
        today - timedelta(days=1),
        today
    ]
    
    attendance_statuses = [
        ["present", "present", "present", "late", "present"],     # John - good
        ["present", "absent", "present", "present", "present"],   # Emily - good
        ["absent", "absent", "present", "absent", "late"],        # Michael - at risk
        ["present", "present", "late", "present", "present"],     # Sarah - good
    ]
    
    for enroll_idx, enrollment in enumerate(created_enrollments[:4]):
        student_id = enrollment["student_id"]
        course_id = enrollment["course_id"]
        statuses = attendance_statuses[enroll_idx % 4]
        
        for date_idx, att_date in enumerate(attendance_dates):
            status_idx = date_idx % len(statuses)
            attendance_data = AttendanceCreate(
                student_id=student_id,
                course_id=course_id,
                attendance_date=att_date,
                status=statuses[status_idx],
                check_in_time="09:00" if statuses[status_idx] == "present" else ("09:15" if statuses[status_idx] == "late" else None),
                notes=None
            )
            create_attendance_record(store, attendance_data)