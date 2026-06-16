import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    DepartmentCreate, DepartmentUpdate,
    StudentCreate, StudentUpdate,
    CourseCreate, CourseUpdate,
    EnrollmentCreate, EnrollmentUpdate,
    AttendanceCreate, AttendanceUpdate, BulkAttendanceCreate
)


def _next_student_number(store: dict[str, Any]) -> str:
    count = len(store["students"])
    return f"STU-{count + 1:06d}"


def _get_department_name(store: dict[str, Any], department_id: str) -> Optional[str]:
    dept = store["departments"].get(department_id)
    return dept["name"] if dept else None


def _get_student_info(store: dict[str, Any], student_id: str) -> dict:
    student = store["students"].get(student_id)
    if student:
        return {
            "student_number": student["student_number"],
            "student_name": f"{student['first_name']} {student['last_name']}"
        }
    return {"student_number": None, "student_name": None}


def _get_course_info(store: dict[str, Any], course_id: str) -> dict:
    course = store["courses"].get(course_id)
    if course:
        return {
            "course_code": course["course_code"],
            "course_name": course["name"]
        }
    return {"course_code": None, "course_name": None}


def _calculate_student_attendance_rate(store: dict[str, Any], student_id: str) -> Optional[float]:
    records = [a for a in store["attendance"].values() if a["student_id"] == student_id]
    if not records:
        return None
    present_late = sum(1 for r in records if r["status"] in ["present", "late"])
    return round((present_late / len(records)) * 100, 2)


def _calculate_enrollment_attendance_rate(store: dict[str, Any], student_id: str, course_id: str) -> Optional[float]:
    records = [a for a in store["attendance"].values() 
               if a["student_id"] == student_id and a["course_id"] == course_id]
    if not records:
        return None
    present_late = sum(1 for r in records if r["status"] in ["present", "late"])
    return round((present_late / len(records)) * 100, 2)


def _get_enrolled_count(store: dict[str, Any], course_id: str) -> int:
    return sum(1 for e in store["enrollments"].values() 
               if e["course_id"] == course_id and e["status"] == "enrolled")


def _calculate_course_avg_attendance(store: dict[str, Any], course_id: str) -> Optional[float]:
    records = [a for a in store["attendance"].values() if a["course_id"] == course_id]
    if not records:
        return None
    present_late = sum(1 for r in records if r["status"] in ["present", "late"])
    return round((present_late / len(records)) * 100, 2)


def _get_student_count(store: dict[str, Any], department_id: str) -> int:
    return sum(1 for s in store["students"].values() if s["department_id"] == department_id)


def _get_course_count(store: dict[str, Any], department_id: str) -> int:
    return sum(1 for c in store["courses"].values() if c["department_id"] == department_id)


def _is_student_enrolled(store: dict[str, Any], student_id: str, course_id: str) -> bool:
    return any(e["student_id"] == student_id and e["course_id"] == course_id 
               for e in store["enrollments"].values())


# Department CRUD
def create_department(store: dict[str, Any], data: DepartmentCreate) -> dict:
    # Check unique name
    for dept in store["departments"].values():
        if dept["name"].lower() == data.name.lower():
            return {"error": "Department name already exists"}
        if dept["code"].upper() == data.code.upper():
            return {"error": "Department code already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["departments"][record_id] = record
    return {**record, "student_count": 0, "course_count": 0}


def get_departments(store: dict[str, Any], search: str = None,
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store["departments"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() 
                 or search_lower in i.get("code", "").lower()]
    
    items.sort(key=lambda i: i.get("name", ""))
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result_items = []
    for item in paginated:
        result_items.append({
            **item,
            "student_count": _get_student_count(store, item["id"]),
            "course_count": _get_course_count(store, item["id"])
        })
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_department(store: dict[str, Any], department_id: str) -> Optional[dict]:
    record = store["departments"].get(department_id)
    if not record:
        return None
    return {
        **record,
        "student_count": _get_student_count(store, department_id),
        "course_count": _get_course_count(store, department_id)
    }


def update_department(store: dict[str, Any], department_id: str, data: DepartmentUpdate) -> Optional[dict]:
    record = store["departments"].get(department_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Code is immutable
    if "code" in update_data:
        del update_data["code"]
    
    # Check unique name if updating
    if "name" in update_data:
        for dept in store["departments"].values():
            if dept["id"] != department_id and dept["name"].lower() == update_data["name"].lower():
                return {"error": "Department name already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return {
        **record,
        "student_count": _get_student_count(store, department_id),
        "course_count": _get_course_count(store, department_id)
    }


def delete_department(store: dict[str, Any], department_id: str) -> Any:
    if department_id not in store["departments"]:
        return False
    
    # Check if any students reference this department
    if _get_student_count(store, department_id) > 0:
        return {"error": "Cannot delete department with students"}
    
    # Check if any courses reference this department
    if _get_course_count(store, department_id) > 0:
        return {"error": "Cannot delete department with courses"}
    
    del store["departments"][department_id]
    return True


# Student CRUD
def create_student(store: dict[str, Any], data: StudentCreate) -> dict:
    # Validate department exists
    if data.department_id not in store["departments"]:
        return {"error": "Department not found"}
    
    # Check unique email
    for student in store["students"].values():
        if student["email"].lower() == data.email.lower():
            return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    today = date.today()
    
    record = {
        "id": record_id,
        "student_number": _next_student_number(store),
        **data.model_dump(),
        "gpa": None,
        "enrollment_date": today,
        "created_at": now,
        "updated_at": now,
    }
    store["students"][record_id] = record
    
    return {
        **record,
        "full_name": f"{record['first_name']} {record['last_name']}",
        "department_name": _get_department_name(store, record["department_id"]),
        "attendance_rate": None
    }


def get_students(store: dict[str, Any], search: str = None, status: str = None,
                 department_id: str = None, academic_standing: str = None,
                 sort_by: str = "last_name", order: str = "asc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["students"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("first_name", "").lower() or
                 search_lower in i.get("last_name", "").lower() or
                 search_lower in i.get("email", "").lower() or
                 search_lower in i.get("student_number", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if department_id:
        items = [i for i in items if i.get("department_id") == department_id]
    
    if academic_standing:
        items = [i for i in items if i.get("academic_standing") == academic_standing]
    
    reverse = (order == "desc")
    if sort_by == "gpa":
        items.sort(key=lambda i: i.get("gpa") or 0, reverse=reverse)
    elif sort_by == "enrollment_date":
        items.sort(key=lambda i: str(i.get("enrollment_date", "")), reverse=reverse)
    elif sort_by == "student_id":
        items.sort(key=lambda i: i.get("student_number", ""), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("last_name", "").lower(), reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result_items = []
    for item in paginated:
        result_items.append({
            **item,
            "full_name": f"{item['first_name']} {item['last_name']}",
            "department_name": _get_department_name(store, item["department_id"]),
            "attendance_rate": _calculate_student_attendance_rate(store, item["id"])
        })
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    record = store["students"].get(student_id)
    if not record:
        return None
    return {
        **record,
        "full_name": f"{record['first_name']} {record['last_name']}",
        "department_name": _get_department_name(store, record["department_id"]),
        "attendance_rate": _calculate_student_attendance_rate(store, student_id)
    }


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    record = store["students"].get(student_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check unique email if updating
    if "email" in update_data:
        for student in store["students"].values():
            if student["id"] != student_id and student["email"].lower() == update_data["email"].lower():
                return {"error": "Email already exists"}
    
    # Validate department if updating
    if "department_id" in update_data:
        if update_data["department_id"] not in store["departments"]:
            return {"error": "Department not found"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return {
        **record,
        "full_name": f"{record['first_name']} {record['last_name']}",
        "department_name": _get_department_name(store, record["department_id"]),
        "attendance_rate": _calculate_student_attendance_rate(store, student_id)
    }


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store["students"]:
        return False
    
    # Cascade delete enrollments
    enrollment_ids = [e_id for e_id, e in store["enrollments"].items() if e["student_id"] == student_id]
    for e_id in enrollment_ids:
        del store["enrollments"][e_id]
    
    # Cascade delete attendance
    attendance_ids = [a_id for a_id, a in store["attendance"].items() if a["student_id"] == student_id]
    for a_id in attendance_ids:
        del store["attendance"][a_id]
    
    del store["students"][student_id]
    return True


# Course CRUD
def create_course(store: dict[str, Any], data: CourseCreate) -> dict:
    # Validate department exists
    if data.department_id not in store["departments"]:
        return {"error": "Department not found"}
    
    # Check unique course_code within same semester/year
    for course in store["courses"].values():
        if (course["course_code"].upper() == data.course_code.upper() and
            course["semester"] == data.semester and
            course["year"] == data.year):
            return {"error": "Course code already exists for this semester/year"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store["courses"][record_id] = record
    
    return {
        **record,
        "department_name": _get_department_name(store, record["department_id"]),
        "enrolled_count": 0,
        "average_attendance_rate": None
    }


def get_courses(store: dict[str, Any], search: str = None, department_id: str = None,
                semester: str = None, year: int = None, status: str = None,
                sort_by: str = "course_code", order: str = "asc",
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store["courses"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("name", "").lower() or
                 search_lower in i.get("course_code", "").lower()]
    
    if department_id:
        items = [i for i in items if i.get("department_id") == department_id]
    
    if semester:
        items = [i for i in items if i.get("semester") == semester]
    
    if year:
        items = [i for i in items if i.get("year") == year]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    if sort_by == "name":
        items.sort(key=lambda i: i.get("name", "").lower(), reverse=reverse)
    elif sort_by == "start_date":
        items.sort(key=lambda i: str(i.get("start_date", "") or ""), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("course_code", "").lower(), reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result_items = []
    for item in paginated:
        result_items.append({
            **item,
            "department_name": _get_department_name(store, item["department_id"]),
            "enrolled_count": _get_enrolled_count(store, item["id"]),
            "average_attendance_rate": _calculate_course_avg_attendance(store, item["id"])
        })
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_course(store: dict[str, Any], course_id: str) -> Optional[dict]:
    record = store["courses"].get(course_id)
    if not record:
        return None
    return {
        **record,
        "department_name": _get_department_name(store, record["department_id"]),
        "enrolled_count": _get_enrolled_count(store, course_id),
        "average_attendance_rate": _calculate_course_avg_attendance(store, course_id)
    }


def update_course(store: dict[str, Any], course_id: str, data: CourseUpdate) -> Optional[dict]:
    record = store["courses"].get(course_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate end_date >= start_date
    start_date = update_data.get("start_date", record.get("start_date"))
    end_date = update_data.get("end_date", record.get("end_date"))
    if start_date and end_date and end_date < start_date:
        return {"error": "End date must be after start date"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return {
        **record,
        "department_name": _get_department_name(store, record["department_id"]),
        "enrolled_count": _get_enrolled_count(store, course_id),
        "average_attendance_rate": _calculate_course_avg_attendance(store, course_id)
    }


def delete_course(store: dict[str, Any], course_id: str) -> bool:
    if course_id not in store["courses"]:
        return False
    
    # Cascade delete enrollments
    enrollment_ids = [e_id for e_id, e in store["enrollments"].items() if e["course_id"] == course_id]
    for e_id in enrollment_ids:
        del store["enrollments"][e_id]
    
    # Cascade delete attendance
    attendance_ids = [a_id for a_id, a in store["attendance"].items() if a["course_id"] == course_id]
    for a_id in attendance_ids:
        del store["attendance"][a_id]
    
    del store["courses"][course_id]
    return True


# Enrollment CRUD
def enroll_student(store: dict[str, Any], course_id: str, data: EnrollmentCreate) -> dict:
    # Validate course exists
    course = store["courses"].get(course_id)
    if not course:
        return {"error": "Course not found"}
    
    # Validate student exists
    student = store["students"].get(data.student_id)
    if not student:
        return {"error": "Student not found"}
    
    # Check for duplicate enrollment
    if _is_student_enrolled(store, data.student_id, course_id):
        return {"error": "Student already enrolled in this course"}
    
    # Check capacity
    enrolled_count = _get_enrolled_count(store, course_id)
    if enrolled_count >= course.get("max_students", 50):
        return {"error": "Course is at maximum capacity"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    today = date.today()
    
    record = {
        "id": record_id,
        "student_id": data.student_id,
        "course_id": course_id,
        "enrollment_date": today,
        "grade": None,
        "status": "enrolled",
        "created_at": now,
        "updated_at": now,
    }
    store["enrollments"][record_id] = record
    
    student_info = _get_student_info(store, data.student_id)
    course_info = _get_course_info(store, course_id)
    
    return {
        **record,
        **student_info,
        **course_info,
        "attendance_rate": None
    }


def list_course_enrollments(store: dict[str, Any], course_id: str,
                            page: int = 1, page_size: int = 20) -> dict:
    if course_id not in store["courses"]:
        return {"error": "Course not found"}
    
    items = [e for e in store["enrollments"].values() if e["course_id"] == course_id]
    items.sort(key=lambda i: i.get("enrollment_date", ""), reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result_items = []
    for item in paginated:
        student_info = _get_student_info(store, item["student_id"])
        course_info = _get_course_info(store, item["course_id"])
        result_items.append({
            **item,
            **student_info,
            **course_info,
            "attendance_rate": _calculate_enrollment_attendance_rate(store, item["student_id"], item["course_id"])
        })
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def update_enrollment(store: dict[str, Any], enrollment_id: str, data: EnrollmentUpdate) -> Optional[dict]:
    record = store["enrollments"].get(enrollment_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    student_info = _get_student_info(store, record["student_id"])
    course_info = _get_course_info(store, record["course_id"])
    
    return {
        **record,
        **student_info,
        **course_info,
        "attendance_rate": _calculate_enrollment_attendance_rate(store, record["student_id"], record["course_id"])
    }


def delete_enrollment(store: dict[str, Any], enrollment_id: str) -> bool:
    record = store["enrollments"].get(enrollment_id)
    if not record:
        return False
    
    # Cascade delete related attendance records
    attendance_ids = [a_id for a_id, a in store["attendance"].items() 
                      if a["student_id"] == record["student_id"] and a["course_id"] == record["course_id"]]
    for a_id in attendance_ids:
        del store["attendance"][a_id]
    
    del store["enrollments"][enrollment_id]
    return True


# Attendance CRUD
def create_attendance_record(store: dict[str, Any], data: AttendanceCreate) -> dict:
    # Validate student exists
    if data.student_id not in store["students"]:
        return {"error": "Student not found"}
    
    # Validate course exists
    if data.course_id not in store["courses"]:
        return {"error": "Course not found"}
    
    # Validate student is enrolled
    if not _is_student_enrolled(store, data.student_id, data.course_id):
        return {"error": "Student is not enrolled in this course"}
    
    # Check for duplicate attendance
    for att in store["attendance"].values():
        if (att["student_id"] == data.student_id and 
            att["course_id"] == data.course_id and 
            att["date"] == data.date):
            return {"error": "Attendance record already exists for this student, course, and date"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    check_in_time = data.check_in_time
    if data.status in ["present", "late"] and not check_in_time:
        check_in_time = now.strftime("%H:%M:%S")
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "check_in_time": check_in_time,
        "created_at": now,
        "updated_at": now,
    }
    store["attendance"][record_id] = record
    
    student_info = _get_student_info(store, data.student_id)
    course_info = _get_course_info(store, data.course_id)
    
    return {
        **record,
        **student_info,
        **course_info
    }


def bulk_create_attendance(store: dict[str, Any], data: BulkAttendanceCreate) -> dict:
    # Validate course exists
    if data.course_id not in store["courses"]:
        return {"error": "Course not found"}
    
    created_records = []
    now = datetime.utcnow()
    
    for record_data in data.records:
        # Validate student exists
        if record_data.student_id not in store["students"]:
            continue
        
        # Validate student is enrolled
        if not _is_student_enrolled(store, record_data.student_id, data.course_id):
            continue
        
        # Skip duplicates
        duplicate = False
        for att in store["attendance"].values():
            if (att["student_id"] == record_data.student_id and 
                att["course_id"] == data.course_id and 
                att["date"] == data.date):
                duplicate = True
                break
        
        if duplicate:
            continue
        
        record_id = str(uuid.uuid4())
        
        check_in_time = None
        if record_data.status in ["present", "late"]:
            check_in_time = now.strftime("%H:%M:%S")
        
        record = {
            "id": record_id,
            "student_id": record_data.student_id,
            "course_id": data.course_id,
            "date": data.date,
            "status": record_data.status,
            "check_in_time": check_in_time,
            "notes": record_data.notes,
            "created_at": now,
            "updated_at": now,
        }
        store["attendance"][record_id] = record
        
        student_info = _get_student_info(store, record_data.student_id)
        course_info = _get_course_info(store, data.course_id)
        
        created_records.append({
            **record,
            **student_info,
            **course_info
        })
    
    return {
        "created_count": len(created_records),
        "records": created_records
    }


def list_attendance_records(store: dict[str, Any], student_id: str = None,
                            course_id: str = None, status: str = None,
                            date_from: str = None, date_to: str = None,
                            sort_by: str = "date", order: str = "desc",
                            page: int = 1, page_size: int = 20) -> dict:
    items = list(store["attendance"].values())
    
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if course_id:
        items = [i for i in items if i.get("course_id") == course_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if date_from:
        try:
            date_from_parsed = date.fromisoformat(date_from)
            items = [i for i in items if i.get("date") and i["date"] >= date_from_parsed]
        except ValueError:
            pass
    
    if date_to:
        try:
            date_to_parsed = date.fromisoformat(date_to)
            items = [i for i in items if i.get("date") and i["date"] <= date_to_parsed]
        except ValueError:
            pass
    
    reverse = (order == "desc")
    if sort_by == "student_name":
        def get_student_name(i):
            student = store["students"].get(i.get("student_id"))
            return student.get("last_name", "").lower() if student else ""
        items.sort(key=get_student_name, reverse=reverse)
    elif sort_by == "course_name":
        def get_course_name(i):
            course = store["courses"].get(i.get("course_id"))
            return course.get("name", "").lower() if course else ""
        items.sort(key=get_course_name, reverse=reverse)
    else:
        items.sort(key=lambda i: str(i.get("date", "")), reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result_items = []
    for item in paginated:
        student_info = _get_student_info(store, item["student_id"])
        course_info = _get_course_info(store, item["course_id"])
        result_items.append({
            **item,
            **student_info,
            **course_info
        })
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_attendance_record(store: dict[str, Any], attendance_id: str) -> Optional[dict]:
    record = store["attendance"].get(attendance_id)
    if not record:
        return None
    
    student_info = _get_student_info(store, record["student_id"])
    course_info = _get_course_info(store, record["course_id"])
    
    return {
        **record,
        **student_info,
        **course_info
    }


def update_attendance_record(store: dict[str, Any], attendance_id: str, data: AttendanceUpdate) -> Optional[dict]:
    record = store["attendance"].get(attendance_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    student_info = _get_student_info(store, record["student_id"])
    course_info = _get_course_info(store, record["course_id"])
    
    return {
        **record,
        **student_info,
        **course_info
    }


def delete_attendance_record(store: dict[str, Any], attendance_id: str) -> bool:
    if attendance_id not in store["attendance"]:
        return False
    del store["attendance"][attendance_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    students = list(store["students"].values())
    courses = list(store["courses"].values())
    departments = list(store["departments"].values())
    attendance = list(store["attendance"].values())
    
    total_students = len(students)
    active_students = sum(1 for s in students if s.get("status") == "active")
    total_courses = len(courses)
    active_courses = sum(1 for c in courses if c.get("status") == "active")
    total_departments = len(departments)
    
    # Overall attendance rate
    if attendance:
        present_late = sum(1 for a in attendance if a["status"] in ["present", "late"])
        overall_attendance_rate = round((present_late / len(attendance)) * 100, 2)
    else:
        overall_attendance_rate = 0.0
    
    # At-risk students (attendance < 75%)
    at_risk_count = 0
    for student in students:
        rate = _calculate_student_attendance_rate(store, student["id"])
        if rate is not None and rate < 75:
            at_risk_count += 1
    
    # Today's attendance
    today = date.today()
    todays_records = [a for a in attendance if a.get("date") == today]
    todays_attendance = {
        "present": sum(1 for a in todays_records if a["status"] == "present"),
        "absent": sum(1 for a in todays_records if a["status"] == "absent"),
        "late": sum(1 for a in todays_records if a["status"] == "late"),
        "excused": sum(1 for a in todays_records if a["status"] == "excused"),
    }
    
    return {
        "total_students": total_students,
        "active_students": active_students,
        "total_courses": total_courses,
        "active_courses": active_courses,
        "total_departments": total_departments,
        "overall_attendance_rate": overall_attendance_rate,
        "at_risk_students_count": at_risk_count,
        "todays_attendance": todays_attendance
    }


def get_attendance_trends(store: dict[str, Any], period: str = "month",
                          course_id: str = None, department_id: str = None) -> dict:
    today = date.today()
    
    if period == "week":
        start_date = today - timedelta(days=7)
    elif period == "semester":
        start_date = today - timedelta(days=120)
    else:  # month
        start_date = today - timedelta(days=30)
    
    attendance = list(store["attendance"].values())
    
    # Filter by course
    if course_id:
        attendance = [a for a in attendance if a.get("course_id") == course_id]
    
    # Filter by department (through courses)
    if department_id:
        dept_courses = {c["id"] for c in store["courses"].values() if c.get("department_id") == department_id}
        attendance = [a for a in attendance if a.get("course_id") in dept_courses]
    
    # Filter by date range
    attendance = [a for a in attendance if a.get("date") and a["date"] >= start_date]
    
    # Group by date
    by_date = {}
    for a in attendance:
        d = a["date"]
        if d not in by_date:
            by_date[d] = {"present": 0, "absent": 0, "late": 0, "excused": 0, "total": 0}
        by_date[d][a["status"]] += 1
        by_date[d]["total"] += 1
    
    data_points = []
    for d in sorted(by_date.keys()):
        counts = by_date[d]
        total = counts["total"]
        if total > 0:
            data_points.append({
                "date": d,
                "present_rate": round((counts["present"] / total) * 100, 2),
                "absent_rate": round((counts["absent"] / total) * 100, 2),
                "late_rate": round((counts["late"] / total) * 100, 2),
                "excused_rate": round((counts["excused"] / total) * 100, 2),
            })
    
    return {
        "period": period,
        "data_points": data_points
    }


def get_at_risk_students(store: dict[str, Any], course_id: str = None, threshold: float = 75) -> dict:
    at_risk = []
    
    if course_id:
        # Get students enrolled in this course
        enrollments = [e for e in store["enrollments"].values() if e["course_id"] == course_id]
        course = store["courses"].get(course_id)
        course_name = course["name"] if course else None
        
        for enrollment in enrollments:
            student = store["students"].get(enrollment["student_id"])
            if not student:
                continue
            
            rate = _calculate_enrollment_attendance_rate(store, enrollment["student_id"], course_id)
            if rate is not None and rate < threshold:
                absences = sum(1 for a in store["attendance"].values() 
                              if a["student_id"] == enrollment["student_id"] 
                              and a["course_id"] == course_id 
                              and a["status"] == "absent")
                at_risk.append({
                    "student_id": student["id"],
                    "student_number": student["student_number"],
                    "full_name": f"{student['first_name']} {student['last_name']}",
                    "attendance_rate": rate,
                    "absences_count": absences,
                    "course_name": course_name
                })
    else:
        # All students across all courses
        for student in store["students"].values():
            rate = _calculate_student_attendance_rate(store, student["id"])
            if rate is not None and rate < threshold:
                absences = sum(1 for a in store["attendance"].values() 
                              if a["student_id"] == student["id"] and a["status"] == "absent")
                at_risk.append({
                    "student_id": student["id"],
                    "student_number": student["student_number"],
                    "full_name": f"{student['first_name']} {student['last_name']}",
                    "attendance_rate": rate,
                    "absences_count": absences,
                    "course_name": None
                })
    
    at_risk.sort(key=lambda x: x["attendance_rate"])
    
    return {
        "items": at_risk,
        "total": len(at_risk)
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store["departments"]:
        return
    
    # Create departments
    dept1 = create_department(store, DepartmentCreate(
        name="Computer Science",
        code="CS",
        head_name="Dr. Sarah Johnson",
        description="Department of Computer Science and Engineering"
    ))
    
    dept2 = create_department(store, DepartmentCreate(
        name="Mathematics",
        code="MATH",
        head_name="Dr. Robert Chen",
        description="Department of Mathematical Sciences"
    ))
    
    dept3 = create_department(store, DepartmentCreate(
        name="Physics",
        code="PHYS",
        head_name="Dr. Emily Thompson",
        description="Department of Physics and Astronomy"
    ))
    
    # Create students
    student1 = create_student(store, StudentCreate(
        first_name="John",
        last_name="Smith",
        email="john.smith@university.edu",
        phone="+1-555-0101",
        date_of_birth=date(2002, 5, 15),
        address="123 College Ave, University City, CA 90210",
        department_id=dept1["id"],
        status="active",
        academic_standing="good"
    ))
    
    student2 = create_student(store, StudentCreate(
        first_name="Emily",
        last_name="Davis",
        email="emily.davis@university.edu",
        phone="+1-555-0102",
        date_of_birth=date(2001, 8, 22),
        address="456 Scholar St, University City, CA 90210",
        department_id=dept1["id"],
        status="active",
        academic_standing="good"
    ))
    
    student3 = create_student(store, StudentCreate(
        first_name="Michael",
        last_name="Brown",
        email="michael.brown@university.edu",
        phone="+1-555-0103",
        date_of_birth=date(2003, 1, 10),
        address="789 Academic Blvd, University City, CA 90210",
        department_id=dept2["id"],
        status="active",
        academic_standing="probation"
    ))
    
    student4 = create_student(store, StudentCreate(
        first_name="Jessica",
        last_name="Wilson",
        email="jessica.wilson@university.edu",
        phone="+1-555-0104",
        date_of_birth=date(2002, 11, 3),
        address="321 Campus Dr, University City, CA 90210",
        department_id=dept3["id"],
        status="active",
        academic_standing="good"
    ))
    
    # Update GPAs
    update_student(store, student1["id"], StudentUpdate(gpa=3.75))
    update_student(store, student2["id"], StudentUpdate(gpa=3.85))
    update_student(store, student3["id"], StudentUpdate(gpa=2.45))
    update_student(store, student4["id"], StudentUpdate(gpa=3.60))
    
    # Create courses
    today = date.today()
    course1 = create_course(store, CourseCreate(
        name="Introduction to Programming",
        course_code="CS101",
        description="Fundamentals of programming using Python",
        department_id=dept1["id"],
        instructor_name="Dr. Alan Turing",
        credits=3,
        semester="fall",
        year=2024,
        max_students=30,
        start_date=today - timedelta(days=30),
        end_date=today + timedelta(days=90),
        schedule="MWF 9:00-10:00",
        room="Tech 101"
    ))
    
    course2 = create_course(store, CourseCreate(
        name="Data Structures",
        course_code="CS201",
        description="Advanced data structures and algorithms",
        department_id=dept1["id"],
        instructor_name="Dr. Grace Hopper",
        credits=4,
        semester="fall",
        year=2024,
        max_students=25,
        start_date=today - timedelta(days=30),
        end_date=today + timedelta(days=90),
        schedule="TTh 10:30-12:00",
        room="Tech 203"
    ))
    
    course3 = create_course(store, CourseCreate(
        name="Calculus I",
        course_code="MATH101",
        description="Introduction to differential calculus",
        department_id=dept2["id"],
        instructor_name="Dr. Isaac Newton",
        credits=4,
        semester="fall",
        year=2024,
        max_students=35,
        start_date=today - timedelta(days=30),
        end_date=today + timedelta(days=90),
        schedule="MWF 11:00-12:00",
        room="Science 301"
    ))
    
    course4 = create_course(store, CourseCreate(
        name="Physics I",
        course_code="PHYS101",
        description="Introduction to mechanics and thermodynamics",
        department_id=dept3["id"],
        instructor_name="Dr. Albert Einstein",
        credits=4,
        semester="fall",
        year=2024,
        max_students=30,
        start_date=today - timedelta(days=30),
        end_date=today + timedelta(days=90),
        schedule="TTh 2:00-3:30",
        room="Physics 102"
    ))
    
    # Enroll students
    enroll_student(store, course1["id"], EnrollmentCreate(student_id=student1["id"]))
    enroll_student(store, course1["id"], EnrollmentCreate(student_id=student2["id"]))
    enroll_student(store, course1["id"], EnrollmentCreate(student_id=student3["id"]))
    enroll_student(store, course2["id"], EnrollmentCreate(student_id=student1["id"]))
    enroll_student(store, course2["id"], EnrollmentCreate(student_id=student2["id"]))
    enroll_student(store, course3["id"], EnrollmentCreate(student_id=student3["id"]))
    enroll_student(store, course3["id"], EnrollmentCreate(student_id=student4["id"]))
    enroll_student(store, course4["id"], EnrollmentCreate(student_id=student4["id"]))
    enroll_student(store, course4["id"], EnrollmentCreate(student_id=student1["id"]))
    
    # Create attendance records for the past week
    for day_offset in range(7):
        record_date = today - timedelta(days=day_offset)
        if record_date.weekday() >= 5:  # Skip weekends
            continue
        
        # Course 1 attendance
        create_attendance_record(store, AttendanceCreate(
            student_id=student1["id"], course_id=course1["id"],
            date=record_date, status="present"
        ))
        create_attendance_record(store, AttendanceCreate(
            student_id=student2["id"], course_id=course1["id"],
            date=record_date, status="present" if day_offset != 2 else "late"
        ))
        create_attendance_record(store, AttendanceCreate(
            student_id=student3["id"], course_id=course1["id"],
            date=record_date, status="absent" if day_offset % 2 == 0 else "present"
        ))
        
        # Course 2 attendance
        create_attendance_record(store, AttendanceCreate(
            student_id=student1["id"], course_id=course2["id"],
            date=record_date, status="present"
        ))
        create_attendance_record(store, AttendanceCreate(
            student_id=student2["id"], course_id=course2["id"],
            date=record_date, status="present"
        ))
        
        # Course 3 attendance
        create_attendance_record(store, AttendanceCreate(
            student_id=student3["id"], course_id=course3["id"],
            date=record_date, status="absent" if day_offset < 3 else "excused"
        ))
        create_attendance_record(store, AttendanceCreate(
            student_id=student4["id"], course_id=course3["id"],
            date=record_date, status="present"
        ))
        
        # Course 4 attendance
        create_attendance_record(store, AttendanceCreate(
            student_id=student4["id"], course_id=course4["id"],
            date=record_date, status="present"
        ))
        create_attendance_record(store, AttendanceCreate(
            student_id=student1["id"], course_id=course4["id"],
            date=record_date, status="present" if day_offset != 1 else "late"
        ))