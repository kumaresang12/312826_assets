import uuid
from datetime import datetime, date
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    StudentCreate, StudentUpdate,
    CourseCreate, CourseUpdate,
    EnrollmentCreate,
    AttendanceCreate, AttendanceUpdate,
    BulkAttendanceCreate
)

_student_counter = 0


def _next_student_number(store: dict[str, Any]) -> str:
    global _student_counter
    _student_counter = max(_student_counter, len(store["students"]))
    _student_counter += 1
    return f"STU-{_student_counter:06d}"


def _calculate_attendance_percentage(store: dict[str, Any], student_id: str) -> Optional[float]:
    attendance_records = [a for a in store["attendance"].values() if a["student_id"] == student_id]
    if not attendance_records:
        return None
    attended = sum(1 for a in attendance_records if a["status"] in ["present", "late", "excused"])
    return round((attended / len(attendance_records)) * 100, 2)


def _get_enrolled_count(store: dict[str, Any], course_id: str) -> int:
    return sum(1 for e in store["enrollments"].values() 
               if e["course_id"] == course_id and e["status"] == "enrolled")


def _enrich_student(store: dict[str, Any], student: dict) -> dict:
    enriched = dict(student)
    enriched["attendance_percentage"] = _calculate_attendance_percentage(store, student["id"])
    return enriched


def _enrich_course(store: dict[str, Any], course: dict) -> dict:
    enriched = dict(course)
    enriched["enrolled_count"] = _get_enrolled_count(store, course["id"])
    return enriched


def _enrich_enrollment(store: dict[str, Any], enrollment: dict) -> dict:
    student = store["students"].get(enrollment["student_id"], {})
    course = store["courses"].get(enrollment["course_id"], {})
    enriched = dict(enrollment)
    enriched["student_name"] = f"{student.get('first_name', '')} {student.get('last_name', '')}"
    enriched["student_number"] = student.get("student_id", "")
    enriched["course_name"] = course.get("course_name", "")
    enriched["course_code"] = course.get("course_code", "")
    return enriched


def _enrich_attendance(store: dict[str, Any], attendance: dict) -> dict:
    student = store["students"].get(attendance["student_id"], {})
    course = store["courses"].get(attendance["course_id"], {})
    enriched = dict(attendance)
    enriched["student_name"] = f"{student.get('first_name', '')} {student.get('last_name', '')}"
    enriched["student_number"] = student.get("student_id", "")
    enriched["course_name"] = course.get("course_name", "")
    enriched["course_code"] = course.get("course_code", "")
    return enriched


# Student CRUD
def create_student(store: dict[str, Any], data: StudentCreate) -> dict:
    for s in store["students"].values():
        if s["email"].lower() == data.email.lower():
            return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_id": _next_student_number(store),
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    if isinstance(record.get("date_of_birth"), date):
        record["date_of_birth"] = record["date_of_birth"]
    store["students"][record_id] = record
    return _enrich_student(store, record)


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    record = store["students"].get(student_id)
    if record:
        return _enrich_student(store, record)
    return None


def get_students(store: dict[str, Any], search: str = None, status: str = None,
                 program: str = None, sort_by: str = "last_name", order: str = "asc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["students"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("first_name", "").lower() or
            search_lower in i.get("last_name", "").lower() or
            search_lower in i.get("student_id", "").lower() or
            search_lower in i.get("email", "").lower()
        )]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if program:
        items = [i for i in items if i.get("program") == program]
    
    reverse = (order == "desc")
    if sort_by == "enrollment_date":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: str(i.get(sort_by) or "").lower(), reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_student(store, i) for i in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    record = store["students"].get(student_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    if "email" in update_data:
        for s in store["students"].values():
            if s["id"] != student_id and s["email"].lower() == update_data["email"].lower():
                return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_student(store, record)


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store["students"]:
        return False
    
    enrollments_to_delete = [e_id for e_id, e in store["enrollments"].items() 
                            if e["student_id"] == student_id]
    for e_id in enrollments_to_delete:
        del store["enrollments"][e_id]
    
    attendance_to_delete = [a_id for a_id, a in store["attendance"].items() 
                           if a["student_id"] == student_id]
    for a_id in attendance_to_delete:
        del store["attendance"][a_id]
    
    del store["students"][student_id]
    return True


# Course CRUD
def create_course(store: dict[str, Any], data: CourseCreate) -> dict:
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


def get_course(store: dict[str, Any], course_id: str) -> Optional[dict]:
    record = store["courses"].get(course_id)
    if record:
        return _enrich_course(store, record)
    return None


def get_courses(store: dict[str, Any], search: str = None, department: str = None,
                semester: str = None, status: str = None, sort_by: str = "course_name",
                order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["courses"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("course_name", "").lower() or
            search_lower in i.get("course_code", "").lower()
        )]
    
    if department:
        items = [i for i in items if i.get("department") == department]
    
    if semester:
        items = [i for i in items if i.get("semester") == semester]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: str(i.get(sort_by) or "").lower(), reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_course(store, i) for i in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_course(store: dict[str, Any], course_id: str, data: CourseUpdate) -> Optional[dict]:
    record = store["courses"].get(course_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_course(store, record)


def delete_course(store: dict[str, Any], course_id: str) -> bool:
    if course_id not in store["courses"]:
        return False
    
    enrollments_to_delete = [e_id for e_id, e in store["enrollments"].items() 
                            if e["course_id"] == course_id]
    for e_id in enrollments_to_delete:
        del store["enrollments"][e_id]
    
    attendance_to_delete = [a_id for a_id, a in store["attendance"].items() 
                           if a["course_id"] == course_id]
    for a_id in attendance_to_delete:
        del store["attendance"][a_id]
    
    del store["courses"][course_id]
    return True


# Enrollment CRUD
def create_enrollment(store: dict[str, Any], data: EnrollmentCreate) -> dict:
    if data.student_id not in store["students"]:
        return {"error": "Student not found", "code": 404}
    
    if data.course_id not in store["courses"]:
        return {"error": "Course not found", "code": 404}
    
    for e in store["enrollments"].values():
        if e["student_id"] == data.student_id and e["course_id"] == data.course_id:
            return {"error": "Student is already enrolled in this course", "code": 422}
    
    course = store["courses"][data.course_id]
    enrolled_count = _get_enrolled_count(store, data.course_id)
    if enrolled_count >= course.get("max_capacity", 30):
        return {"error": "Course is at maximum capacity", "code": 422}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_id": data.student_id,
        "course_id": data.course_id,
        "status": "enrolled",
        "enrollment_date": date.today(),
        "created_at": now,
        "updated_at": now,
    }
    store["enrollments"][record_id] = record
    return _enrich_enrollment(store, record)


def get_enrollments(store: dict[str, Any], student_id: str = None, course_id: str = None,
                    status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["enrollments"].values())
    
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if course_id:
        items = [i for i in items if i.get("course_id") == course_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_enrollment(store, i) for i in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def delete_enrollment(store: dict[str, Any], enrollment_id: str) -> bool:
    if enrollment_id not in store["enrollments"]:
        return False
    
    enrollment = store["enrollments"][enrollment_id]
    attendance_to_delete = [a_id for a_id, a in store["attendance"].items() 
                           if a["student_id"] == enrollment["student_id"] and 
                              a["course_id"] == enrollment["course_id"]]
    for a_id in attendance_to_delete:
        del store["attendance"][a_id]
    
    del store["enrollments"][enrollment_id]
    return True


# Attendance CRUD
def create_attendance_record(store: dict[str, Any], data: AttendanceCreate) -> dict:
    if data.student_id not in store["students"]:
        return {"error": "Student not found", "code": 404}
    
    if data.course_id not in store["courses"]:
        return {"error": "Course not found", "code": 404}
    
    enrolled = any(e["student_id"] == data.student_id and e["course_id"] == data.course_id 
                   and e["status"] == "enrolled"
                   for e in store["enrollments"].values())
    if not enrolled:
        return {"error": "Student is not enrolled in this course", "code": 422}
    
    for a in store["attendance"].values():
        if (a["student_id"] == data.student_id and 
            a["course_id"] == data.course_id and 
            a["attendance_date"] == data.attendance_date):
            return {"error": "Attendance record already exists for this date", "code": 422}
    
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
    if record:
        return _enrich_attendance(store, record)
    return None


def get_attendance_records(store: dict[str, Any], student_id: str = None, course_id: str = None,
                          date_from: date = None, date_to: date = None, status: str = None,
                          sort_by: str = "attendance_date", order: str = "desc",
                          page: int = 1, page_size: int = 20) -> dict:
    items = list(store["attendance"].values())
    
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if course_id:
        items = [i for i in items if i.get("course_id") == course_id]
    
    if date_from:
        items = [i for i in items if i.get("attendance_date") and i["attendance_date"] >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("attendance_date") and i["attendance_date"] <= date_to]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    if sort_by == "student_name":
        def get_student_name(item):
            student = store["students"].get(item["student_id"], {})
            return f"{student.get('last_name', '')} {student.get('first_name', '')}".lower()
        items.sort(key=get_student_name, reverse=reverse)
    elif sort_by == "course_name":
        def get_course_name(item):
            course = store["courses"].get(item["course_id"], {})
            return course.get("course_name", "").lower()
        items.sort(key=get_course_name, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or date.min, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_attendance(store, i) for i in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_attendance_record(store: dict[str, Any], attendance_id: str, data: AttendanceUpdate) -> Optional[dict]:
    record = store["attendance"].get(attendance_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_attendance(store, record)


def delete_attendance_record(store: dict[str, Any], attendance_id: str) -> bool:
    if attendance_id not in store["attendance"]:
        return False
    del store["attendance"][attendance_id]
    return True


def create_bulk_attendance(store: dict[str, Any], data: BulkAttendanceCreate) -> dict:
    if data.course_id not in store["courses"]:
        return {"error": "Course not found", "code": 404}
    
    for record in data.records:
        if record.student_id not in store["students"]:
            return {"error": f"Student {record.student_id} not found", "code": 404}
        
        enrolled = any(e["student_id"] == record.student_id and e["course_id"] == data.course_id 
                       and e["status"] == "enrolled"
                       for e in store["enrollments"].values())
        if not enrolled:
            return {"error": f"Student {record.student_id} is not enrolled in this course", "code": 422}
    
    created_records = []
    for record in data.records:
        existing = any(a["student_id"] == record.student_id and 
                      a["course_id"] == data.course_id and 
                      a["attendance_date"] == data.attendance_date
                      for a in store["attendance"].values())
        if existing:
            continue
        
        record_id = str(uuid.uuid4())
        now = datetime.utcnow()
        attendance_record = {
            "id": record_id,
            "student_id": record.student_id,
            "course_id": data.course_id,
            "attendance_date": data.attendance_date,
            "status": record.status,
            "notes": record.notes,
            "created_at": now,
            "updated_at": now,
        }
        store["attendance"][record_id] = attendance_record
        created_records.append(_enrich_attendance(store, attendance_record))
    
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
    
    today = date.today()
    todays_attendance = [a for a in attendance_records if a.get("attendance_date") == today]
    todays_attendance_count = len(todays_attendance)
    todays_absent_count = sum(1 for a in todays_attendance if a.get("status") == "absent")
    
    if attendance_records:
        attended = sum(1 for a in attendance_records if a.get("status") in ["present", "late", "excused"])
        overall_attendance_rate = round((attended / len(attendance_records)) * 100, 2)
    else:
        overall_attendance_rate = 0.0
    
    at_risk_count = 0
    for student in students:
        pct = _calculate_attendance_percentage(store, student["id"])
        if pct is not None and pct < 75:
            at_risk_count += 1
    
    return {
        "total_students": total_students,
        "active_students": active_students,
        "total_courses": total_courses,
        "active_courses": active_courses,
        "overall_attendance_rate": overall_attendance_rate,
        "at_risk_student_count": at_risk_count,
        "todays_attendance_count": todays_attendance_count,
        "todays_absent_count": todays_absent_count
    }


def get_at_risk_students(store: dict[str, Any], threshold: float = 75,
                         page: int = 1, page_size: int = 20) -> dict:
    at_risk = []
    
    for student in store["students"].values():
        student_attendance = [a for a in store["attendance"].values() 
                             if a["student_id"] == student["id"]]
        total_classes = len(student_attendance)
        
        if total_classes == 0:
            continue
        
        attended = sum(1 for a in student_attendance if a.get("status") in ["present", "late", "excused"])
        missed = total_classes - attended
        pct = round((attended / total_classes) * 100, 2)
        
        if pct < threshold:
            at_risk.append({
                "student_id": student["id"],
                "student_number": student["student_id"],
                "student_name": f"{student['first_name']} {student['last_name']}",
                "email": student["email"],
                "program": student.get("program"),
                "attendance_percentage": pct,
                "total_classes": total_classes,
                "classes_attended": attended,
                "classes_missed": missed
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_attendance_summary_report(store: dict[str, Any], course_id: str = None,
                                  date_from: date = None, date_to: date = None) -> list:
    courses_to_report = []
    if course_id:
        if course_id in store["courses"]:
            courses_to_report = [store["courses"][course_id]]
    else:
        courses_to_report = list(store["courses"].values())
    
    summaries = []
    for course in courses_to_report:
        course_attendance = [a for a in store["attendance"].values() 
                            if a["course_id"] == course["id"]]
        
        if date_from:
            course_attendance = [a for a in course_attendance 
                                if a.get("attendance_date") and a["attendance_date"] >= date_from]
        if date_to:
            course_attendance = [a for a in course_attendance 
                                if a.get("attendance_date") and a["attendance_date"] <= date_to]
        
        unique_dates = set(a["attendance_date"] for a in course_attendance if a.get("attendance_date"))
        total_sessions = len(unique_dates)
        
        present_count = sum(1 for a in course_attendance if a.get("status") == "present")
        absent_count = sum(1 for a in course_attendance if a.get("status") == "absent")
        late_count = sum(1 for a in course_attendance if a.get("status") == "late")
        excused_count = sum(1 for a in course_attendance if a.get("status") == "excused")
        sick_count = sum(1 for a in course_attendance if a.get("status") == "sick")
        
        total_records = len(course_attendance)
        if total_records > 0:
            attended = present_count + late_count + excused_count
            avg_rate = round((attended / total_records) * 100, 2)
        else:
            avg_rate = 0.0
        
        summaries.append({
            "course_id": course["id"],
            "course_code": course["course_code"],
            "course_name": course["course_name"],
            "total_sessions": total_sessions,
            "average_attendance_rate": avg_rate,
            "present_count": present_count,
            "absent_count": absent_count,
            "late_count": late_count,
            "excused_count": excused_count,
            "sick_count": sick_count
        })
    
    return summaries


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["students"]:
        return
    
    from datetime import timedelta
    
    # Create students
    students_data = [
        StudentCreate(
            first_name="John",
            last_name="Smith",
            email="john.smith@university.edu",
            phone="555-0101",
            date_of_birth=date(2000, 3, 15),
            address="123 College Ave, Boston, MA",
            program="Computer Science",
            status="active",
            emergency_contact_name="Mary Smith",
            emergency_contact_phone="555-0102"
        ),
        StudentCreate(
            first_name="Emily",
            last_name="Johnson",
            email="emily.johnson@university.edu",
            phone="555-0103",
            date_of_birth=date(2001, 7, 22),
            address="456 University St, Boston, MA",
            program="Data Science",
            status="active",
            emergency_contact_name="Robert Johnson",
            emergency_contact_phone="555-0104"
        ),
        StudentCreate(
            first_name="Michael",
            last_name="Williams",
            email="michael.williams@university.edu",
            phone="555-0105",
            date_of_birth=date(1999, 11, 8),
            address="789 Academic Rd, Boston, MA",
            program="Computer Science",
            status="active",
            emergency_contact_name="Sarah Williams",
            emergency_contact_phone="555-0106"
        ),
        StudentCreate(
            first_name="Sarah",
            last_name="Davis",
            email="sarah.davis@university.edu",
            phone="555-0107",
            date_of_birth=date(2000, 5, 30),
            address="321 Scholar Lane, Boston, MA",
            program="Mathematics",
            status="active",
            emergency_contact_name="James Davis",
            emergency_contact_phone="555-0108"
        ),
        StudentCreate(
            first_name="David",
            last_name="Brown",
            email="david.brown@university.edu",
            phone="555-0109",
            date_of_birth=date(2001, 1, 12),
            address="654 Learning Way, Boston, MA",
            program="Data Science",
            status="inactive",
            emergency_contact_name="Linda Brown",
            emergency_contact_phone="555-0110"
        )
    ]
    
    created_students = []
    for student_data in students_data:
        result = create_student(store, student_data)
        created_students.append(result)
    
    # Create courses
    courses_data = [
        CourseCreate(
            course_code="CS101",
            course_name="Introduction to Programming",
            department="Computer Science",
            semester="fall",
            year=2024,
            instructor_name="Dr. Alan Turing",
            schedule="Mon/Wed 9:00-10:30",
            room="Room 101",
            max_capacity=30,
            status="active"
        ),
        CourseCreate(
            course_code="CS201",
            course_name="Data Structures and Algorithms",
            department="Computer Science",
            semester="fall",
            year=2024,
            instructor_name="Dr. Grace Hopper",
            schedule="Tue/Thu 11:00-12:30",
            room="Room 205",
            max_capacity=25,
            status="active"
        ),
        CourseCreate(
            course_code="DS101",
            course_name="Introduction to Data Science",
            department="Data Science",
            semester="fall",
            year=2024,
            instructor_name="Dr. Ada Lovelace",
            schedule="Mon/Wed 14:00-15:30",
            room="Room 302",
            max_capacity=35,
            status="active"
        ),
        CourseCreate(
            course_code="MATH201",
            course_name="Linear Algebra",
            department="Mathematics",
            semester="fall",
            year=2024,
            instructor_name="Dr. Leonhard Euler",
            schedule="Tue/Thu 9:00-10:30",
            room="Room 150",
            max_capacity=40,
            status="active"
        )
    ]
    
    created_courses = []
    for course_data in courses_data:
        result = create_course(store, course_data)
        created_courses.append(result)
    
    # Create enrollments
    enrollment_pairs = [
        (0, 0), (0, 1), (0, 3),
        (1, 0), (1, 2),
        (2, 0), (2, 1),
        (3, 2), (3, 3),
    ]
    
    created_enrollments = []
    for student_idx, course_idx in enrollment_pairs:
        enrollment_data = EnrollmentCreate(
            student_id=created_students[student_idx]["id"],
            course_id=created_courses[course_idx]["id"]
        )
        result = create_enrollment(store, enrollment_data)
        created_enrollments.append(result)
    
    # Create attendance records
    today = date.today()
    attendance_dates = [today - timedelta(days=i) for i in range(14, 0, -1)]
    
    for enrollment in created_enrollments:
        student_id = enrollment["student_id"]
        course_id = enrollment["course_id"]
        
        for i, att_date in enumerate(attendance_dates):
            if i % 2 == 0:
                if student_id == created_students[2]["id"]:
                    statuses = ["present", "absent", "absent", "late", "present", "absent", "present"]
                    status = statuses[i % len(statuses)]
                else:
                    status = "present" if i % 7 != 0 else "late"
            else:
                continue
            
            attendance_data = AttendanceCreate(
                student_id=student_id,
                course_id=course_id,
                attendance_date=att_date,
                status=status,
                notes=None if status == "present" else "Auto-generated sample data"
            )
            create_attendance_record(store, attendance_data)