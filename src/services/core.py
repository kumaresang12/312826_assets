import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    StudentCreate, StudentUpdate,
    CourseCreate, CourseUpdate,
    AttendanceCreate, AttendanceUpdate, BulkAttendanceCreate
)
from src.database import get_store


def _next_student_number(store: dict[str, Any]) -> str:
    count = len(store["students"])
    return f"STU-{count + 1:05d}"


def _compute_attendance_percentage(store: dict[str, Any], student_id: str) -> float:
    records = [r for r in store["attendance"].values() if r["student_id"] == student_id]
    if not records:
        return 100.0
    attended = sum(1 for r in records if r["status"] in ["present", "late", "excused"])
    return round((attended / len(records)) * 100, 2)


def _get_enrolled_count(store: dict[str, Any], course_id: str) -> int:
    return sum(1 for e in store["enrollments"].values() if e["course_id"] == course_id)


def _get_student_name(store: dict[str, Any], student_id: str) -> str:
    student = store["students"].get(student_id)
    if student:
        return f"{student['first_name']} {student['last_name']}"
    return ""


def _get_student_code(store: dict[str, Any], student_id: str) -> str:
    student = store["students"].get(student_id)
    return student["student_id"] if student else ""


def _get_course_name(store: dict[str, Any], course_id: str) -> str:
    course = store["courses"].get(course_id)
    return course["course_name"] if course else ""


# Student Functions
def create_student(store: dict[str, Any], data: StudentCreate) -> dict:
    for s in store["students"].values():
        if s["email"] == data.email:
            return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    student_id = _next_student_number(store)
    enrollment_date = data.enrollment_date if data.enrollment_date else date.today()
    
    record = {
        "id": record_id,
        "student_id": student_id,
        **data.model_dump(exclude={"enrollment_date"}),
        "enrollment_date": enrollment_date,
        "created_at": now,
        "updated_at": now,
    }
    store["students"][record_id] = record
    
    result = {**record, "attendance_percentage": 100.0}
    return result


def get_students(store: dict[str, Any], search: str = None, status: str = None,
                 program: str = None, sort_by: str = "last_name", order: str = "asc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["students"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("first_name", "").lower()
                 or search_lower in i.get("last_name", "").lower()
                 or search_lower in i.get("student_id", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if program:
        items = [i for i in items if i.get("program") == program]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    for item in paginated:
        item["attendance_percentage"] = _compute_attendance_percentage(store, item["id"])
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    record = store["students"].get(student_id)
    if record:
        record = {**record, "attendance_percentage": _compute_attendance_percentage(store, student_id)}
    return record


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    record = store["students"].get(student_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data and update_data["email"] != record["email"]:
        for s in store["students"].values():
            if s["email"] == update_data["email"] and s["id"] != student_id:
                return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    record["attendance_percentage"] = _compute_attendance_percentage(store, student_id)
    return record


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store["students"]:
        return False
    
    del store["students"][student_id]
    
    enrollments_to_delete = [e_id for e_id, e in store["enrollments"].items() if e["student_id"] == student_id]
    for e_id in enrollments_to_delete:
        del store["enrollments"][e_id]
    
    attendance_to_delete = [a_id for a_id, a in store["attendance"].items() if a["student_id"] == student_id]
    for a_id in attendance_to_delete:
        del store["attendance"][a_id]
    
    return True


# Course Functions
def create_course(store: dict[str, Any], data: CourseCreate) -> dict:
    for c in store["courses"].values():
        if c["course_code"] == data.course_code:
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
    
    result = {**record, "enrolled_count": 0}
    return result


def get_courses(store: dict[str, Any], search: str = None, department: str = None,
                semester: str = None, status: str = None, sort_by: str = "course_name",
                order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["courses"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("course_name", "").lower()
                 or search_lower in i.get("course_code", "").lower()]
    
    if department:
        items = [i for i in items if i.get("department") == department]
    
    if semester:
        items = [i for i in items if i.get("semester") == semester]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    for item in paginated:
        item["enrolled_count"] = _get_enrolled_count(store, item["id"])
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_course(store: dict[str, Any], course_id: str) -> Optional[dict]:
    record = store["courses"].get(course_id)
    if record:
        record = {**record, "enrolled_count": _get_enrolled_count(store, course_id)}
    return record


def update_course(store: dict[str, Any], course_id: str, data: CourseUpdate) -> Optional[dict]:
    record = store["courses"].get(course_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    record["enrolled_count"] = _get_enrolled_count(store, course_id)
    return record


def delete_course(store: dict[str, Any], course_id: str) -> bool:
    if course_id not in store["courses"]:
        return False
    
    del store["courses"][course_id]
    
    enrollments_to_delete = [e_id for e_id, e in store["enrollments"].items() if e["course_id"] == course_id]
    for e_id in enrollments_to_delete:
        del store["enrollments"][e_id]
    
    attendance_to_delete = [a_id for a_id, a in store["attendance"].items() if a["course_id"] == course_id]
    for a_id in attendance_to_delete:
        del store["attendance"][a_id]
    
    return True


# Enrollment Functions
def list_course_enrollments(store: dict[str, Any], course_id: str, page: int = 1, page_size: int = 20) -> dict:
    if course_id not in store["courses"]:
        return {"error": "Course not found"}
    
    items = [e for e in store["enrollments"].values() if e["course_id"] == course_id]
    
    for item in items:
        item["student_name"] = _get_student_name(store, item["student_id"])
        item["student_code"] = _get_student_code(store, item["student_id"])
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def enroll_student(store: dict[str, Any], course_id: str, student_id: str) -> dict:
    if course_id not in store["courses"]:
        return {"error": "Course not found"}
    
    if student_id not in store["students"]:
        return {"error": "Student not found"}
    
    for e in store["enrollments"].values():
        if e["course_id"] == course_id and e["student_id"] == student_id:
            return {"error": "Student already enrolled in this course"}
    
    course = store["courses"][course_id]
    enrolled_count = _get_enrolled_count(store, course_id)
    if enrolled_count >= course["max_students"]:
        return {"error": "Course is at maximum capacity"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "student_id": student_id,
        "course_id": course_id,
        "enrolled_at": now,
    }
    store["enrollments"][record_id] = record
    
    result = {
        **record,
        "student_name": _get_student_name(store, student_id),
        "student_code": _get_student_code(store, student_id)
    }
    return result


def remove_enrollment(store: dict[str, Any], enrollment_id: str) -> bool:
    if enrollment_id not in store["enrollments"]:
        return False
    del store["enrollments"][enrollment_id]
    return True


# Attendance Functions
def record_attendance(store: dict[str, Any], data: AttendanceCreate) -> dict:
    if data.student_id not in store["students"]:
        return {"error": "Student not found"}
    
    if data.course_id not in store["courses"]:
        return {"error": "Course not found"}
    
    enrolled = any(e["student_id"] == data.student_id and e["course_id"] == data.course_id
                   for e in store["enrollments"].values())
    if not enrolled:
        return {"error": "Student not enrolled in course"}
    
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
    
    result = {
        **record,
        "student_name": _get_student_name(store, data.student_id),
        "course_name": _get_course_name(store, data.course_id)
    }
    return result


def bulk_record_attendance(store: dict[str, Any], data: BulkAttendanceCreate) -> dict:
    if data.course_id not in store["courses"]:
        return {"error": "Course not found"}
    
    for rec in data.records:
        if rec.student_id not in store["students"]:
            return {"error": f"Student {rec.student_id} not found"}
        
        enrolled = any(e["student_id"] == rec.student_id and e["course_id"] == data.course_id
                       for e in store["enrollments"].values())
        if not enrolled:
            return {"error": f"Student {rec.student_id} not enrolled in course"}
    
    created_records = []
    now = datetime.utcnow()
    
    for rec in data.records:
        existing = any(a["student_id"] == rec.student_id and
                       a["course_id"] == data.course_id and
                       a["attendance_date"] == data.attendance_date
                       for a in store["attendance"].values())
        if existing:
            continue
        
        record_id = str(uuid.uuid4())
        record = {
            "id": record_id,
            "student_id": rec.student_id,
            "course_id": data.course_id,
            "attendance_date": data.attendance_date,
            "status": rec.status,
            "notes": rec.notes,
            "created_at": now,
            "updated_at": now,
        }
        store["attendance"][record_id] = record
        
        result = {
            **record,
            "student_name": _get_student_name(store, rec.student_id),
            "course_name": _get_course_name(store, data.course_id)
        }
        created_records.append(result)
    
    return {
        "created_count": len(created_records),
        "records": created_records
    }


def get_attendance_records(store: dict[str, Any], course_id: str = None, student_id: str = None,
                           date_from: date = None, date_to: date = None, status: str = None,
                           sort_by: str = "attendance_date", order: str = "desc",
                           page: int = 1, page_size: int = 20) -> dict:
    items = list(store["attendance"].values())
    
    if course_id:
        items = [i for i in items if i.get("course_id") == course_id]
    
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if date_from:
        items = [i for i in items if i.get("attendance_date") and i["attendance_date"] >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("attendance_date") and i["attendance_date"] <= date_to]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    for item in paginated:
        item["student_name"] = _get_student_name(store, item["student_id"])
        item["course_name"] = _get_course_name(store, item["course_id"])
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_attendance(store: dict[str, Any], attendance_id: str) -> Optional[dict]:
    record = store["attendance"].get(attendance_id)
    if record:
        record = {
            **record,
            "student_name": _get_student_name(store, record["student_id"]),
            "course_name": _get_course_name(store, record["course_id"])
        }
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


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    students = list(store["students"].values())
    courses = list(store["courses"].values())
    attendance_records = list(store["attendance"].values())
    
    total_students = len(students)
    active_students = sum(1 for s in students if s.get("status") == "active")
    total_courses = len(courses)
    active_courses = sum(1 for c in courses if c.get("status") == "active")
    
    if attendance_records:
        attended = sum(1 for a in attendance_records if a.get("status") in ["present", "late", "excused"])
        overall_attendance_rate = round((attended / len(attendance_records)) * 100, 2)
    else:
        overall_attendance_rate = 100.0
    
    at_risk_count = 0
    for student in students:
        pct = _compute_attendance_percentage(store, student["id"])
        if pct < 75.0:
            at_risk_count += 1
    
    today = date.today()
    todays_records = [a for a in attendance_records if a.get("attendance_date") == today]
    todays_attendance_recorded = len(todays_records)
    
    total_enrollments = len(store["enrollments"])
    active_course_ids = [c["id"] for c in courses if c.get("status") == "active"]
    active_enrollments = sum(1 for e in store["enrollments"].values() if e["course_id"] in active_course_ids)
    todays_attendance_pending = max(0, active_enrollments - todays_attendance_recorded)
    
    return {
        "total_students": total_students,
        "active_students": active_students,
        "total_courses": total_courses,
        "active_courses": active_courses,
        "overall_attendance_rate": overall_attendance_rate,
        "at_risk_student_count": at_risk_count,
        "todays_attendance_recorded": todays_attendance_recorded,
        "todays_attendance_pending": todays_attendance_pending
    }


def get_at_risk_students(store: dict[str, Any], threshold: float = 75.0,
                         page: int = 1, page_size: int = 20) -> dict:
    students = list(store["students"].values())
    at_risk = []
    
    for student in students:
        records = [a for a in store["attendance"].values() if a["student_id"] == student["id"]]
        total_classes = len(records)
        
        if total_classes == 0:
            continue
        
        classes_attended = sum(1 for r in records if r["status"] in ["present", "late", "excused"])
        classes_missed = total_classes - classes_attended
        attendance_pct = round((classes_attended / total_classes) * 100, 2)
        
        if attendance_pct < threshold:
            at_risk.append({
                "student_id": student["id"],
                "student_code": student["student_id"],
                "student_name": f"{student['first_name']} {student['last_name']}",
                "program": student["program"],
                "attendance_percentage": attendance_pct,
                "total_classes": total_classes,
                "classes_attended": classes_attended,
                "classes_missed": classes_missed
            })
    
    at_risk.sort(key=lambda x: x["attendance_percentage"])
    
    total = len(at_risk)
    start = (page - 1) * page_size
    paginated = at_risk[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_course_attendance_summary(store: dict[str, Any]) -> list:
    courses = list(store["courses"].values())
    summaries = []
    
    for course in courses:
        course_id = course["id"]
        enrolled_count = _get_enrolled_count(store, course_id)
        
        course_attendance = [a for a in store["attendance"].values() if a["course_id"] == course_id]
        
        unique_dates = set(a["attendance_date"] for a in course_attendance)
        total_sessions = len(unique_dates)
        
        if course_attendance:
            attended = sum(1 for a in course_attendance if a["status"] in ["present", "late", "excused"])
            average_attendance_rate = round((attended / len(course_attendance)) * 100, 2)
        else:
            average_attendance_rate = 100.0
        
        summaries.append({
            "course_id": course_id,
            "course_code": course["course_code"],
            "course_name": course["course_name"],
            "enrolled_count": enrolled_count,
            "average_attendance_rate": average_attendance_rate,
            "total_sessions": total_sessions
        })
    
    return summaries


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["students"]:
        return
    
    from src.schemas import StudentCreate, CourseCreate
    
    students_data = [
        StudentCreate(
            first_name="Emma",
            last_name="Johnson",
            email="emma.johnson@university.edu",
            phone="555-0101",
            date_of_birth=date(2002, 3, 15),
            address="123 Campus Drive, Suite 101",
            program="Computer Science",
            enrollment_date=date(2023, 9, 1),
            status="active",
            emergency_contact_name="Robert Johnson",
            emergency_contact_phone="555-0102"
        ),
        StudentCreate(
            first_name="Michael",
            last_name="Smith",
            email="michael.smith@university.edu",
            phone="555-0201",
            date_of_birth=date(2001, 7, 22),
            address="456 University Ave, Apt 202",
            program="Mathematics",
            enrollment_date=date(2022, 9, 1),
            status="active",
            emergency_contact_name="Sarah Smith",
            emergency_contact_phone="555-0202"
        ),
        StudentCreate(
            first_name="Sophia",
            last_name="Williams",
            email="sophia.williams@university.edu",
            phone="555-0301",
            date_of_birth=date(2003, 1, 10),
            address="789 Scholar Lane",
            program="Computer Science",
            enrollment_date=date(2024, 1, 15),
            status="active",
            emergency_contact_name="James Williams",
            emergency_contact_phone="555-0302"
        ),
        StudentCreate(
            first_name="David",
            last_name="Brown",
            email="david.brown@university.edu",
            phone="555-0401",
            date_of_birth=date(2000, 11, 5),
            address="321 Academic Blvd",
            program="Physics",
            enrollment_date=date(2021, 9, 1),
            status="graduated",
            emergency_contact_name="Linda Brown",
            emergency_contact_phone="555-0402"
        ),
        StudentCreate(
            first_name="Olivia",
            last_name="Davis",
            email="olivia.davis@university.edu",
            phone="555-0501",
            date_of_birth=date(2002, 6, 18),
            address="654 Learning Way",
            program="Mathematics",
            enrollment_date=date(2023, 9, 1),
            status="active",
            emergency_contact_name="Mark Davis",
            emergency_contact_phone="555-0502"
        )
    ]
    
    created_students = []
    for student_data in students_data:
        result = create_student(store, student_data)
        created_students.append(result)
    
    courses_data = [
        CourseCreate(
            course_code="CS101",
            course_name="Introduction to Programming",
            description="Fundamentals of programming using Python",
            department="Computer Science",
            credits=3,
            semester="fall",
            year=2024,
            instructor_name="Dr. Alan Turing",
            max_students=50,
            status="active"
        ),
        CourseCreate(
            course_code="MATH201",
            course_name="Calculus II",
            description="Advanced calculus topics including integration techniques",
            department="Mathematics",
            credits=4,
            semester="fall",
            year=2024,
            instructor_name="Dr. Katherine Johnson",
            max_students=40,
            status="active"
        ),
        CourseCreate(
            course_code="CS201",
            course_name="Data Structures",
            description="Study of fundamental data structures and algorithms",
            department="Computer Science",
            credits=3,
            semester="spring",
            year=2024,
            instructor_name="Dr. Grace Hopper",
            max_students=45,
            status="active"
        ),
        CourseCreate(
            course_code="PHYS101",
            course_name="Physics I",
            description="Mechanics, thermodynamics, and waves",
            department="Physics",
            credits=4,
            semester="fall",
            year=2024,
            instructor_name="Dr. Richard Feynman",
            max_students=60,
            status="active"
        )
    ]
    
    created_courses = []
    for course_data in courses_data:
        result = create_course(store, course_data)
        created_courses.append(result)
    
    enrollments = [
        (created_students[0]["id"], created_courses[0]["id"]),
        (created_students[0]["id"], created_courses[2]["id"]),
        (created_students[1]["id"], created_courses[1]["id"]),
        (created_students[2]["id"], created_courses[0]["id"]),
        (created_students[2]["id"], created_courses[2]["id"]),
        (created_students[4]["id"], created_courses[1]["id"]),
        (created_students[4]["id"], created_courses[0]["id"]),
    ]
    
    for student_id, course_id in enrollments:
        enroll_student(store, course_id, student_id)
    
    today = date.today()
    attendance_data = [
        (created_students[0]["id"], created_courses[0]["id"], today - timedelta(days=7), "present"),
        (created_students[0]["id"], created_courses[0]["id"], today - timedelta(days=5), "present"),
        (created_students[0]["id"], created_courses[0]["id"], today - timedelta(days=3), "late"),
        (created_students[0]["id"], created_courses[2]["id"], today - timedelta(days=6), "present"),
        (created_students[1]["id"], created_courses[1]["id"], today - timedelta(days=7), "present"),
        (created_students[1]["id"], created_courses[1]["id"], today - timedelta(days=5), "absent"),
        (created_students[1]["id"], created_courses[1]["id"], today - timedelta(days=3), "present"),
        (created_students[2]["id"], created_courses[0]["id"], today - timedelta(days=7), "absent"),
        (created_students[2]["id"], created_courses[0]["id"], today - timedelta(days=5), "absent"),
        (created_students[2]["id"], created_courses[0]["id"], today - timedelta(days=3), "excused"),
        (created_students[4]["id"], created_courses[1]["id"], today - timedelta(days=7), "present"),
        (created_students[4]["id"], created_courses[1]["id"], today - timedelta(days=5), "present"),
        (created_students[4]["id"], created_courses[0]["id"], today - timedelta(days=7), "sick"),
    ]
    
    for student_id, course_id, att_date, status in attendance_data:
        record_attendance(store, AttendanceCreate(
            student_id=student_id,
            course_id=course_id,
            attendance_date=att_date,
            status=status,
            notes=None
        ))