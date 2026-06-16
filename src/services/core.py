import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    StudentCreateRequest, StudentUpdateRequest,
    CourseCreateRequest, CourseUpdateRequest,
    AttendanceCreateRequest, AttendanceUpdateRequest,
    BulkAttendanceCreateRequest
)


# Helper function to compute attendance percentage for a student
def _compute_attendance_percentage(store: dict[str, Any], student_id: str) -> Optional[float]:
    attendance_records = [
        r for r in store["attendance"].values()
        if r["student_id"] == student_id
    ]
    if not attendance_records:
        return None
    attended = sum(1 for r in attendance_records if r["status"] in ["present", "late"])
    return round((attended / len(attendance_records)) * 100, 2)


# Helper function to compute enrolled count for a course
def _compute_enrolled_count(store: dict[str, Any], course_id: str) -> int:
    return sum(1 for e in store["enrollments"].values() if e["course_id"] == course_id)


# Helper to enrich student record with attendance percentage
def _enrich_student(store: dict[str, Any], student: dict) -> dict:
    enriched = {**student}
    enriched["attendance_percentage"] = _compute_attendance_percentage(store, student["id"])
    return enriched


# Helper to enrich course record with enrolled count
def _enrich_course(store: dict[str, Any], course: dict) -> dict:
    enriched = {**course}
    enriched["enrolled_count"] = _compute_enrolled_count(store, course["id"])
    return enriched


# Helper to enrich attendance record with student and course details
def _enrich_attendance(store: dict[str, Any], record: dict) -> dict:
    enriched = {**record}
    student = store["students"].get(record["student_id"])
    course = store["courses"].get(record["course_id"])
    enriched["student_name"] = f"{student['first_name']} {student['last_name']}" if student else "Unknown"
    enriched["student_id_number"] = student["student_id_number"] if student else "Unknown"
    enriched["course_name"] = course["name"] if course else "Unknown"
    enriched["course_code"] = course["course_code"] if course else "Unknown"
    return enriched


# Student Functions
def create_student(store: dict[str, Any], data: StudentCreateRequest) -> dict:
    # Check unique student_id_number
    for s in store["students"].values():
        if s["student_id_number"] == data.student_id_number:
            return {"error": "Student ID number already exists"}
    # Check unique email
    for s in store["students"].values():
        if s["email"].lower() == data.email.lower():
            return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["students"][record_id] = record
    return _enrich_student(store, record)


def get_students(store: dict[str, Any], search: str = None, status: str = None,
                 program: str = None, sort_by: str = "last_name", order: str = "asc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["students"].values())
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by program
    if program:
        items = [i for i in items if i.get("program") and program.lower() in i.get("program", "").lower()]
    
    # Search across first_name, last_name, email, student_id_number
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("first_name", "").lower() or
            search_lower in i.get("last_name", "").lower() or
            search_lower in i.get("email", "").lower() or
            search_lower in i.get("student_id_number", "").lower()
        )]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "last_name":
        items.sort(key=lambda i: i.get("last_name", "").lower(), reverse=reverse)
    elif sort_by == "first_name":
        items.sort(key=lambda i: i.get("first_name", "").lower(), reverse=reverse)
    elif sort_by == "student_id":
        items.sort(key=lambda i: i.get("student_id_number", ""), reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with attendance percentage
    enriched = [_enrich_student(store, s) for s in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    student = store["students"].get(student_id)
    if not student:
        return None
    return _enrich_student(store, student)


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdateRequest) -> Optional[dict]:
    student = store["students"].get(student_id)
    if not student:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check unique email if changed
    if "email" in update_data and update_data["email"].lower() != student["email"].lower():
        for s in store["students"].values():
            if s["id"] != student_id and s["email"].lower() == update_data["email"].lower():
                return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        student[field] = value
    student["updated_at"] = datetime.utcnow()
    
    return _enrich_student(store, student)


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store["students"]:
        return False
    
    # Cascade delete enrollments
    enrollment_ids_to_delete = [e["id"] for e in store["enrollments"].values() if e["student_id"] == student_id]
    for eid in enrollment_ids_to_delete:
        del store["enrollments"][eid]
    
    # Cascade delete attendance records
    attendance_ids_to_delete = [a["id"] for a in store["attendance"].values() if a["student_id"] == student_id]
    for aid in attendance_ids_to_delete:
        del store["attendance"][aid]
    
    del store["students"][student_id]
    return True


# Course Functions
def create_course(store: dict[str, Any], data: CourseCreateRequest) -> dict:
    # Check unique course_code
    for c in store["courses"].values():
        if c["course_code"].lower() == data.course_code.lower():
            return {"error": "Course code already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["courses"][record_id] = record
    return _enrich_course(store, record)


def get_courses(store: dict[str, Any], search: str = None, department: str = None,
                semester: str = None, status: str = None, sort_by: str = "course_code",
                order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["courses"].values())
    
    # Filter by department
    if department:
        items = [i for i in items if i.get("department", "").lower() == department.lower()]
    
    # Filter by semester
    if semester:
        items = [i for i in items if i.get("semester") == semester]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Search across course_code and name
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("course_code", "").lower() or
            search_lower in i.get("name", "").lower()
        )]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "course_code":
        items.sort(key=lambda i: i.get("course_code", "").lower(), reverse=reverse)
    elif sort_by == "name":
        items.sort(key=lambda i: i.get("name", "").lower(), reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with enrolled count
    enriched = [_enrich_course(store, c) for c in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_course(store: dict[str, Any], course_id: str) -> Optional[dict]:
    course = store["courses"].get(course_id)
    if not course:
        return None
    return _enrich_course(store, course)


def update_course(store: dict[str, Any], course_id: str, data: CourseUpdateRequest) -> Optional[dict]:
    course = store["courses"].get(course_id)
    if not course:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        course[field] = value
    course["updated_at"] = datetime.utcnow()
    
    return _enrich_course(store, course)


def delete_course(store: dict[str, Any], course_id: str) -> bool:
    if course_id not in store["courses"]:
        return False
    
    # Cascade delete enrollments
    enrollment_ids_to_delete = [e["id"] for e in store["enrollments"].values() if e["course_id"] == course_id]
    for eid in enrollment_ids_to_delete:
        del store["enrollments"][eid]
    
    # Cascade delete attendance records
    attendance_ids_to_delete = [a["id"] for a in store["attendance"].values() if a["course_id"] == course_id]
    for aid in attendance_ids_to_delete:
        del store["attendance"][aid]
    
    del store["courses"][course_id]
    return True


# Enrollment Functions
def list_course_enrollments(store: dict[str, Any], course_id: str, page: int = 1, page_size: int = 20) -> dict:
    # Verify course exists
    if course_id not in store["courses"]:
        return {"error": "Course not found"}
    
    items = [e for e in store["enrollments"].values() if e["course_id"] == course_id]
    
    # Enrich with student details
    enriched = []
    for e in items:
        student = store["students"].get(e["student_id"])
        enriched.append({
            **e,
            "student_name": f"{student['first_name']} {student['last_name']}" if student else "Unknown",
            "student_id_number": student["student_id_number"] if student else "Unknown"
        })
    
    # Paginate
    total = len(enriched)
    start = (page - 1) * page_size
    paginated = enriched[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def enroll_student(store: dict[str, Any], course_id: str, student_id: str) -> dict:
    # Verify course exists
    course = store["courses"].get(course_id)
    if not course:
        return {"error": "Course not found"}
    
    # Verify student exists
    student = store["students"].get(student_id)
    if not student:
        return {"error": "Student not found"}
    
    # Check course capacity
    enrolled_count = _compute_enrolled_count(store, course_id)
    if enrolled_count >= course["max_capacity"]:
        return {"error": "Course is at maximum capacity"}
    
    # Check no duplicate enrollment
    for e in store["enrollments"].values():
        if e["course_id"] == course_id and e["student_id"] == student_id:
            return {"error": "Student is already enrolled in this course"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_id": student_id,
        "course_id": course_id,
        "enrolled_at": now,
    }
    store["enrollments"][record_id] = record
    
    return {
        **record,
        "student_name": f"{student['first_name']} {student['last_name']}",
        "student_id_number": student["student_id_number"]
    }


def unenroll_student(store: dict[str, Any], enrollment_id: str) -> bool:
    if enrollment_id not in store["enrollments"]:
        return False
    del store["enrollments"][enrollment_id]
    return True


# Attendance Functions
def list_attendance_records(store: dict[str, Any], course_id: str = None, student_id: str = None,
                            status: str = None, date_from: date = None, date_to: date = None,
                            sort_by: str = "attendance_date", order: str = "desc",
                            page: int = 1, page_size: int = 20) -> dict:
    items = list(store["attendance"].values())
    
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
        items = [i for i in items if i.get("attendance_date") >= date_from]
    if date_to:
        items = [i for i in items if i.get("attendance_date") <= date_to]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "attendance_date":
        items.sort(key=lambda i: i.get("attendance_date") or date.min, reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with student and course details
    enriched = [_enrich_attendance(store, a) for a in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def create_attendance_record(store: dict[str, Any], data: AttendanceCreateRequest) -> dict:
    # Verify student exists
    student = store["students"].get(data.student_id)
    if not student:
        return {"error": "Student not found"}
    
    # Verify course exists
    course = store["courses"].get(data.course_id)
    if not course:
        return {"error": "Course not found"}
    
    # Verify student is enrolled in course
    enrolled = any(e["student_id"] == data.student_id and e["course_id"] == data.course_id
                   for e in store["enrollments"].values())
    if not enrolled:
        return {"error": "Student is not enrolled in this course"}
    
    # Check no duplicate attendance (same student, course, date)
    for a in store["attendance"].values():
        if (a["student_id"] == data.student_id and 
            a["course_id"] == data.course_id and 
            a["attendance_date"] == data.attendance_date):
            return {"error": "Attendance record already exists for this student, course, and date"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["attendance"][record_id] = record
    return _enrich_attendance(store, record)


def get_attendance_record(store: dict[str, Any], attendance_id: str) -> Optional[dict]:
    record = store["attendance"].get(attendance_id)
    if not record:
        return None
    return _enrich_attendance(store, record)


def update_attendance_record(store: dict[str, Any], attendance_id: str, data: AttendanceUpdateRequest) -> Optional[dict]:
    record = store["attendance"].get(attendance_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_attendance(store, record)


def delete_attendance_record(store: dict[str, Any], attendance_id: str) -> bool:
    if attendance_id not in store["attendance"]:
        return False
    del store["attendance"][attendance_id]
    return True


def bulk_create_attendance(store: dict[str, Any], data: BulkAttendanceCreateRequest) -> dict:
    # Verify course exists
    course = store["courses"].get(data.course_id)
    if not course:
        return {"error": "Course not found"}
    
    created_records = []
    
    for record_data in data.records:
        # Verify student exists
        student = store["students"].get(record_data.student_id)
        if not student:
            continue  # Skip invalid students
        
        # Verify student is enrolled in course
        enrolled = any(e["student_id"] == record_data.student_id and e["course_id"] == data.course_id
                       for e in store["enrollments"].values())
        if not enrolled:
            continue  # Skip students not enrolled
        
        # Check for existing attendance record
        existing = None
        for a in store["attendance"].values():
            if (a["student_id"] == record_data.student_id and 
                a["course_id"] == data.course_id and 
                a["attendance_date"] == data.attendance_date):
                existing = a
                break
        
        if existing:
            # Update existing record
            existing["status"] = record_data.status
            if record_data.notes is not None:
                existing["notes"] = record_data.notes
            existing["updated_at"] = datetime.utcnow()
            created_records.append(_enrich_attendance(store, existing))
        else:
            # Create new record
            record_id = str(uuid.uuid4())
            now = datetime.utcnow()
            record = {
                "id": record_id,
                "student_id": record_data.student_id,
                "course_id": data.course_id,
                "attendance_date": data.attendance_date,
                "status": record_data.status,
                "notes": record_data.notes,
                "created_at": now,
                "updated_at": now,
            }
            store["attendance"][record_id] = record
            created_records.append(_enrich_attendance(store, record))
    
    return {
        "created_count": len(created_records),
        "records": created_records
    }


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    students = list(store["students"].values())
    courses = list(store["courses"].values())
    attendance = list(store["attendance"].values())
    
    total_students = len(students)
    active_students = sum(1 for s in students if s.get("status") == "active")
    total_courses = len(courses)
    active_courses = sum(1 for c in courses if c.get("status") == "active")
    
    # Calculate overall attendance rate
    if attendance:
        attended = sum(1 for a in attendance if a.get("status") in ["present", "late"])
        overall_attendance_rate = round((attended / len(attendance)) * 100, 2)
    else:
        overall_attendance_rate = 0.0
    
    # Count at-risk students (attendance < 75%)
    at_risk_count = 0
    for student in students:
        pct = _compute_attendance_percentage(store, student["id"])
        if pct is not None and pct < 75:
            at_risk_count += 1
    
    # Today's attendance count
    today = date.today()
    todays_attendance_count = sum(1 for a in attendance if a.get("attendance_date") == today)
    
    # Recent attendance records (last 5)
    sorted_attendance = sorted(attendance, key=lambda a: a.get("created_at") or datetime.min, reverse=True)
    recent = [_enrich_attendance(store, a) for a in sorted_attendance[:5]]
    
    return {
        "total_students": total_students,
        "active_students": active_students,
        "total_courses": total_courses,
        "active_courses": active_courses,
        "overall_attendance_rate": overall_attendance_rate,
        "at_risk_student_count": at_risk_count,
        "todays_attendance_count": todays_attendance_count,
        "recent_attendance_records": recent
    }


def get_at_risk_students(store: dict[str, Any], threshold: float = 75,
                         page: int = 1, page_size: int = 20) -> dict:
    at_risk = []
    
    for student in store["students"].values():
        student_attendance = [a for a in store["attendance"].values() if a["student_id"] == student["id"]]
        total_classes = len(student_attendance)
        
        if total_classes == 0:
            continue  # Skip students with no attendance records
        
        classes_attended = sum(1 for a in student_attendance if a["status"] in ["present", "late"])
        attendance_pct = round((classes_attended / total_classes) * 100, 2)
        
        if attendance_pct < threshold:
            at_risk.append({
                "id": student["id"],
                "student_id_number": student["student_id_number"],
                "first_name": student["first_name"],
                "last_name": student["last_name"],
                "email": student["email"],
                "program": student.get("program"),
                "attendance_percentage": attendance_pct,
                "total_classes": total_classes,
                "classes_attended": classes_attended
            })
    
    # Sort by attendance percentage ascending (worst first)
    at_risk.sort(key=lambda s: s["attendance_percentage"])
    
    # Paginate
    total = len(at_risk)
    start = (page - 1) * page_size
    paginated = at_risk[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store["students"]:
        return  # Already seeded
    
    # Create sample students
    students_data = [
        StudentCreateRequest(
            student_id_number="STU-001",
            first_name="John",
            last_name="Smith",
            email="john.smith@university.edu",
            phone="555-0101",
            date_of_birth=date(2000, 5, 15),
            status="active",
            program="Computer Science",
            major="Software Engineering",
            emergency_contact_name="Jane Smith",
            emergency_contact_phone="555-0102"
        ),
        StudentCreateRequest(
            student_id_number="STU-002",
            first_name="Emily",
            last_name="Johnson",
            email="emily.johnson@university.edu",
            phone="555-0103",
            date_of_birth=date(2001, 3, 22),
            status="active",
            program="Computer Science",
            major="Data Science",
            emergency_contact_name="Robert Johnson",
            emergency_contact_phone="555-0104"
        ),
        StudentCreateRequest(
            student_id_number="STU-003",
            first_name="Michael",
            last_name="Williams",
            email="michael.williams@university.edu",
            phone="555-0105",
            date_of_birth=date(1999, 11, 8),
            status="active",
            program="Mathematics",
            major="Applied Mathematics",
            emergency_contact_name="Sarah Williams",
            emergency_contact_phone="555-0106"
        ),
        StudentCreateRequest(
            student_id_number="STU-004",
            first_name="Sarah",
            last_name="Brown",
            email="sarah.brown@university.edu",
            phone="555-0107",
            date_of_birth=date(2000, 7, 30),
            status="active",
            program="Computer Science",
            major="Cybersecurity",
            emergency_contact_name="David Brown",
            emergency_contact_phone="555-0108"
        ),
        StudentCreateRequest(
            student_id_number="STU-005",
            first_name="David",
            last_name="Davis",
            email="david.davis@university.edu",
            phone="555-0109",
            date_of_birth=date(2001, 1, 12),
            status="inactive",
            program="Physics",
            major="Theoretical Physics",
            emergency_contact_name="Lisa Davis",
            emergency_contact_phone="555-0110"
        ),
    ]
    
    student_ids = []
    for data in students_data:
        result = create_student(store, data)
        student_ids.append(result["id"])
    
    # Create sample courses
    courses_data = [
        CourseCreateRequest(
            course_code="CS101",
            name="Introduction to Programming",
            description="Fundamentals of programming using Python",
            department="Computer Science",
            semester="fall",
            year=2024,
            instructor_name="Dr. Alan Turing",
            max_capacity=30,
            status="active"
        ),
        CourseCreateRequest(
            course_code="CS201",
            name="Data Structures and Algorithms",
            description="Advanced data structures and algorithm design",
            department="Computer Science",
            semester="fall",
            year=2024,
            instructor_name="Dr. Grace Hopper",
            max_capacity=25,
            status="active"
        ),
        CourseCreateRequest(
            course_code="MATH101",
            name="Calculus I",
            description="Introduction to differential and integral calculus",
            department="Mathematics",
            semester="fall",
            year=2024,
            instructor_name="Dr. Isaac Newton",
            max_capacity=35,
            status="active"
        ),
        CourseCreateRequest(
            course_code="CS301",
            name="Database Systems",
            description="Relational databases and SQL",
            department="Computer Science",
            semester="spring",
            year=2024,
            instructor_name="Dr. Edgar Codd",
            max_capacity=20,
            status="completed"
        ),
    ]
    
    course_ids = []
    for data in courses_data:
        result = create_course(store, data)
        course_ids.append(result["id"])
    
    # Create sample enrollments
    # Enroll first 4 students in CS101
    for i in range(4):
        enroll_student(store, course_ids[0], student_ids[i])
    
    # Enroll first 3 students in CS201
    for i in range(3):
        enroll_student(store, course_ids[1], student_ids[i])
    
    # Enroll students 2 and 3 in MATH101
    enroll_student(store, course_ids[2], student_ids[2])
    enroll_student(store, course_ids[2], student_ids[3])
    
    # Create sample attendance records
    today = date.today()
    attendance_data = [
        # CS101 attendance for yesterday
        AttendanceCreateRequest(student_id=student_ids[0], course_id=course_ids[0],
                                attendance_date=today - timedelta(days=1), status="present", notes=None),
        AttendanceCreateRequest(student_id=student_ids[1], course_id=course_ids[0],
                                attendance_date=today - timedelta(days=1), status="present", notes=None),
        AttendanceCreateRequest(student_id=student_ids[2], course_id=course_ids[0],
                                attendance_date=today - timedelta(days=1), status="late", notes="Arrived 10 minutes late"),
        AttendanceCreateRequest(student_id=student_ids[3], course_id=course_ids[0],
                                attendance_date=today - timedelta(days=1), status="absent", notes=None),
        # CS101 attendance for 3 days ago
        AttendanceCreateRequest(student_id=student_ids[0], course_id=course_ids[0],
                                attendance_date=today - timedelta(days=3), status="present", notes=None),
        AttendanceCreateRequest(student_id=student_ids[1], course_id=course_ids[0],
                                attendance_date=today - timedelta(days=3), status="absent", notes=None),
        AttendanceCreateRequest(student_id=student_ids[2], course_id=course_ids[0],
                                attendance_date=today - timedelta(days=3), status="present", notes=None),
        AttendanceCreateRequest(student_id=student_ids[3], course_id=course_ids[0],
                                attendance_date=today - timedelta(days=3), status="absent", notes=None),
        # CS201 attendance for yesterday
        AttendanceCreateRequest(student_id=student_ids[0], course_id=course_ids[1],
                                attendance_date=today - timedelta(days=1), status="present", notes=None),
        AttendanceCreateRequest(student_id=student_ids[1], course_id=course_ids[1],
                                attendance_date=today - timedelta(days=1), status="excused", notes="Medical appointment"),
        AttendanceCreateRequest(student_id=student_ids[2], course_id=course_ids[1],
                                attendance_date=today - timedelta(days=1), status="present", notes=None),
        # MATH101 attendance for yesterday
        AttendanceCreateRequest(student_id=student_ids[2], course_id=course_ids[2],
                                attendance_date=today - timedelta(days=1), status="present", notes=None),
        AttendanceCreateRequest(student_id=student_ids[3], course_id=course_ids[2],
                                attendance_date=today - timedelta(days=1), status="sick", notes="Flu"),
    ]
    
    for data in attendance_data:
        create_attendance_record(store, data)