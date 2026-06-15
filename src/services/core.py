import uuid
import base64
import hashlib
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    StudentCreate, StudentUpdate,
    DocumentCreate,
    ProgramCreate, ProgramUpdate,
    BatchCreate, BatchUpdate,
    CourseCreate, CourseUpdate,
    InstructorCreate, InstructorUpdate,
    ScheduleCreate, ScheduleUpdate,
    AttendanceSessionCreate, AttendanceSessionUpdate,
    AttendanceRecordCreate, AttendanceRecordUpdate, BulkAttendanceRecordCreate, QRCheckIn, BiometricCheckIn,
    LeaveRequestCreate, LeaveRequestUpdate,
    DepartmentCreate, DepartmentUpdate,
    RoomCreate, RoomUpdate,
    ReportCreate, ReportUpdate, ReportRunParameters,
    NotificationCreate, BulkNotificationCreate,
    EnrollmentCreate, EnrollmentUpdate, BulkEnrollmentCreate,
    UserCreate, UserUpdate,
    SystemSettingsUpdate,
)


def _next_student_id(store: dict[str, Any]) -> str:
    count = len(store["students"])
    return f"STU-{count + 1:05d}"


def _next_employee_id(store: dict[str, Any]) -> str:
    count = len(store["instructors"])
    return f"EMP-{count + 1:05d}"


def _next_leave_request_number(store: dict[str, Any]) -> str:
    count = len(store["leave_requests"])
    return f"LR-{count + 1:05d}"


def _paginate(items: list, page: int, page_size: int) -> dict:
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


# Student Functions
def create_student(store: dict[str, Any], data: StudentCreate) -> dict:
    for s in store["students"].values():
        if s["email"] == data.email:
            return {"error": "Email already exists"}
    
    if data.batch_id and data.batch_id not in store["batches"]:
        return {"error": "Batch not found"}
    if data.program_id and data.program_id not in store["programs"]:
        return {"error": "Program not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_id": _next_student_id(store),
        **data.model_dump(),
        "batch_name": store["batches"].get(data.batch_id, {}).get("name") if data.batch_id else None,
        "program_name": store["programs"].get(data.program_id, {}).get("name") if data.program_id else None,
        "created_at": now,
        "updated_at": now,
    }
    store["students"][record_id] = record
    return record


def get_students(store: dict[str, Any], search: str = None, batch_id: str = None, program_id: str = None,
                 status: str = None, enrollment_year: int = None, sort_by: str = "created_at",
                 order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["students"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("first_name", "").lower()
                 or search_lower in i.get("last_name", "").lower()
                 or search_lower in i.get("email", "").lower()
                 or search_lower in i.get("student_id", "").lower()]
    
    if batch_id:
        items = [i for i in items if i.get("batch_id") == batch_id]
    if program_id:
        items = [i for i in items if i.get("program_id") == program_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if enrollment_year:
        items = [i for i in items if i.get("enrollment_date") and i["enrollment_date"].year == enrollment_year]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    meta = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"data": items[start:start + page_size], "meta": meta}


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    record = store["students"].get(student_id)
    if record:
        record["batch_name"] = store["batches"].get(record.get("batch_id"), {}).get("name")
        record["program_name"] = store["programs"].get(record.get("program_id"), {}).get("name")
    return record


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    record = store["students"].get(student_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    if "email" in update_data and update_data["email"] != record["email"]:
        for s in store["students"].values():
            if s["id"] != student_id and s["email"] == update_data["email"]:
                return {"error": "Email already exists"}
    
    if "batch_id" in update_data and update_data["batch_id"] and update_data["batch_id"] not in store["batches"]:
        return {"error": "Batch not found"}
    if "program_id" in update_data and update_data["program_id"] and update_data["program_id"] not in store["programs"]:
        return {"error": "Program not found"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["batch_name"] = store["batches"].get(record.get("batch_id"), {}).get("name")
    record["program_name"] = store["programs"].get(record.get("program_id"), {}).get("name")
    return record


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store["students"]:
        return False
    del store["students"][student_id]
    store["documents"] = {k: v for k, v in store["documents"].items() if v.get("student_id") != student_id}
    store["enrollments"] = {k: v for k, v in store["enrollments"].items() if v.get("student_id") != student_id}
    return True


# Document Functions
def create_document(store: dict[str, Any], student_id: str, data: DocumentCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_id": student_id,
        **data.model_dump(),
        "uploaded_by": None,
        "created_at": now,
        "updated_at": now,
    }
    store["documents"][record_id] = record
    return record


def list_student_documents(store: dict[str, Any], student_id: str, document_type: str = None,
                           page: int = 1, page_size: int = 20) -> dict:
    items = [d for d in store["documents"].values() if d.get("student_id") == student_id]
    if document_type:
        items = [d for d in items if d.get("document_type") == document_type]
    
    meta = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"data": items[start:start + page_size], "meta": meta}


def get_student_attendance_summary(store: dict[str, Any], student_id: str, start_date: str = None,
                                   end_date: str = None, course_id: str = None) -> dict:
    student = store["students"].get(student_id)
    records = [r for r in store["attendance_records"].values() if r.get("student_id") == student_id]
    
    if start_date or end_date or course_id:
        filtered_records = []
        for r in records:
            session = store["attendance_sessions"].get(r.get("session_id"), {})
            session_date = session.get("session_date")
            if start_date and session_date and str(session_date) < start_date:
                continue
            if end_date and session_date and str(session_date) > end_date:
                continue
            if course_id and session.get("course_id") != course_id:
                continue
            filtered_records.append(r)
        records = filtered_records
    
    total_sessions = len(records)
    present_count = sum(1 for r in records if r.get("status") in ["present", "late"])
    absent_count = sum(1 for r in records if r.get("status") == "absent")
    late_count = sum(1 for r in records if r.get("status") == "late")
    excused_count = sum(1 for r in records if r.get("status") == "excused")
    
    attendance_rate = (present_count / total_sessions * 100) if total_sessions > 0 else 0.0
    
    by_course = []
    course_records = {}
    for r in records:
        session = store["attendance_sessions"].get(r.get("session_id"), {})
        cid = session.get("course_id")
        if cid:
            if cid not in course_records:
                course_records[cid] = []
            course_records[cid].append(r)
    
    for cid, recs in course_records.items():
        course = store["courses"].get(cid, {})
        total = len(recs)
        present = sum(1 for r in recs if r.get("status") in ["present", "late"])
        by_course.append({
            "course_id": cid,
            "course_name": course.get("name", ""),
            "total_sessions": total,
            "present_count": present,
            "attendance_rate": (present / total * 100) if total > 0 else 0.0
        })
    
    return {
        "student_id": student_id,
        "student_name": f"{student.get('first_name', '')} {student.get('last_name', '')}",
        "total_sessions": total_sessions,
        "present_count": present_count,
        "absent_count": absent_count,
        "late_count": late_count,
        "excused_count": excused_count,
        "attendance_rate": attendance_rate,
        "by_course": by_course
    }


# Program Functions
def create_program(store: dict[str, Any], data: ProgramCreate) -> dict:
    for p in store["programs"].values():
        if p["code"] == data.code:
            return {"error": "Program code already exists"}
    
    if data.department_id and data.department_id not in store["departments"]:
        return {"error": "Department not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "department_name": store["departments"].get(data.department_id, {}).get("name") if data.department_id else None,
        "created_at": now,
        "updated_at": now,
    }
    store["programs"][record_id] = record
    return record


def get_programs(store: dict[str, Any], search: str = None, status: str = None, department_id: str = None,
                 sort_by: str = "name", order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["programs"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or search_lower in i.get("code", "").lower()]
    if status:
        items = [i for i in items if i.get("status") == status]
    if department_id:
        items = [i for i in items if i.get("department_id") == department_id]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    meta = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"data": items[start:start + page_size], "meta": meta}


def get_program(store: dict[str, Any], program_id: str) -> Optional[dict]:
    record = store["programs"].get(program_id)
    if record:
        record["department_name"] = store["departments"].get(record.get("department_id"), {}).get("name")
    return record


def update_program(store: dict[str, Any], program_id: str, data: ProgramUpdate) -> Optional[dict]:
    record = store["programs"].get(program_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    if "code" in update_data and update_data["code"] != record["code"]:
        for p in store["programs"].values():
            if p["id"] != program_id and p["code"] == update_data["code"]:
                return {"error": "Program code already exists"}
    
    if "department_id" in update_data and update_data["department_id"] and update_data["department_id"] not in store["departments"]:
        return {"error": "Department not found"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["department_name"] = store["departments"].get(record.get("department_id"), {}).get("name")
    return record


def delete_program(store: dict[str, Any], program_id: str):
    if program_id not in store["programs"]:
        return None
    
    for b in store["batches"].values():
        if b.get("program_id") == program_id and b.get("status") in ["upcoming", "active"]:
            return False
    for c in store["courses"].values():
        if c.get("program_id") == program_id and c.get("status") == "active":
            return False
    
    del store["programs"][program_id]
    return True


# Batch Functions
def create_batch(store: dict[str, Any], data: BatchCreate) -> dict:
    if data.program_id not in store["programs"]:
        return {"error": "Program not found"}
    
    for b in store["batches"].values():
        if b["code"] == data.code:
            return {"error": "Batch code already exists"}
    
    if data.end_date < data.start_date:
        return {"error": "End date must be after start date"}
    
    if data.coordinator_id and data.coordinator_id not in store["users"]:
        return {"error": "Coordinator not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "enrolled_count": 0,
        "program_name": store["programs"].get(data.program_id, {}).get("name"),
        "coordinator_name": None,
        "created_at": now,
        "updated_at": now,
    }
    if data.coordinator_id:
        user = store["users"].get(data.coordinator_id)
        if user:
            record["coordinator_name"] = f"{user.get('first_name', '')} {user.get('last_name', '')}"
    store["batches"][record_id] = record
    return record


def get_batches(store: dict[str, Any], search: str = None, program_id: str = None, status: str = None,
                start_date_from: str = None, start_date_to: str = None, sort_by: str = "start_date",
                order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["batches"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or search_lower in i.get("code", "").lower()]
    if program_id:
        items = [i for i in items if i.get("program_id") == program_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if start_date_from:
        items = [i for i in items if str(i.get("start_date", "")) >= start_date_from]
    if start_date_to:
        items = [i for i in items if str(i.get("start_date", "")) <= start_date_to]
    
    for item in items:
        item["enrolled_count"] = sum(1 for e in store["enrollments"].values()
                                     if e.get("batch_id") == item["id"] and e.get("status") == "active")
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    meta = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"data": items[start:start + page_size], "meta": meta}


def get_batch(store: dict[str, Any], batch_id: str) -> Optional[dict]:
    record = store["batches"].get(batch_id)
    if record:
        record["program_name"] = store["programs"].get(record.get("program_id"), {}).get("name")
        record["enrolled_count"] = sum(1 for e in store["enrollments"].values()
                                       if e.get("batch_id") == batch_id and e.get("status") == "active")
        if record.get("coordinator_id"):
            user = store["users"].get(record["coordinator_id"])
            if user:
                record["coordinator_name"] = f"{user.get('first_name', '')} {user.get('last_name', '')}"
    return record


def update_batch(store: dict[str, Any], batch_id: str, data: BatchUpdate) -> Optional[dict]:
    record = store["batches"].get(batch_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    if "code" in update_data and update_data["code"] != record["code"]:
        for b in store["batches"].values():
            if b["id"] != batch_id and b["code"] == update_data["code"]:
                return {"error": "Batch code already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return get_batch(store, batch_id)


def delete_batch(store: dict[str, Any], batch_id: str):
    if batch_id not in store["batches"]:
        return None
    
    for e in store["enrollments"].values():
        if e.get("batch_id") == batch_id and e.get("status") == "active":
            return False
    
    del store["batches"][batch_id]
    return True


# Course Functions
def create_course(store: dict[str, Any], data: CourseCreate) -> dict:
    for c in store["courses"].values():
        if c["code"] == data.code:
            return {"error": "Course code already exists"}
    
    if data.program_id and data.program_id not in store["programs"]:
        return {"error": "Program not found"}
    if data.instructor_id and data.instructor_id not in store["instructors"]:
        return {"error": "Instructor not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "program_name": store["programs"].get(data.program_id, {}).get("name") if data.program_id else None,
        "instructor_name": None,
        "created_at": now,
        "updated_at": now,
    }
    if data.instructor_id:
        inst = store["instructors"].get(data.instructor_id)
        if inst:
            record["instructor_name"] = f"{inst.get('first_name', '')} {inst.get('last_name', '')}"
    store["courses"][record_id] = record
    return record


def get_courses(store: dict[str, Any], search: str = None, program_id: str = None, instructor_id: str = None,
                status: str = None, sort_by: str = "name", order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["courses"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or search_lower in i.get("code", "").lower()]
    if program_id:
        items = [i for i in items if i.get("program_id") == program_id]
    if instructor_id:
        items = [i for i in items if i.get("instructor_id") == instructor_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    meta = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"data": items[start:start + page_size], "meta": meta}


def get_course(store: dict[str, Any], course_id: str) -> Optional[dict]:
    record = store["courses"].get(course_id)
    if record:
        record["program_name"] = store["programs"].get(record.get("program_id"), {}).get("name")
        if record.get("instructor_id"):
            inst = store["instructors"].get(record["instructor_id"])
            if inst:
                record["instructor_name"] = f"{inst.get('first_name', '')} {inst.get('last_name', '')}"
    return record


def update_course(store: dict[str, Any], course_id: str, data: CourseUpdate) -> Optional[dict]:
    record = store["courses"].get(course_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    if "code" in update_data and update_data["code"] != record["code"]:
        for c in store["courses"].values():
            if c["id"] != course_id and c["code"] == update_data["code"]:
                return {"error": "Course code already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return get_course(store, course_id)


def delete_course(store: dict[str, Any], course_id: str):
    if course_id not in store["courses"]:
        return None
    
    for s in store["schedules"].values():
        if s.get("course_id") == course_id:
            return False
    
    del store["courses"][course_id]
    return True


# Instructor Functions
def create_instructor(store: dict[str, Any], data: InstructorCreate) -> dict:
    for i in store["instructors"].values():
        if i["email"] == data.email:
            return {"error": "Email already exists"}
    
    if data.department_id and data.department_id not in store["departments"]:
        return {"error": "Department not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "employee_id": _next_employee_id(store),
        **data.model_dump(),
        "department_name": store["departments"].get(data.department_id, {}).get("name") if data.department_id else None,
        "created_at": now,
        "updated_at": now,
    }
    store["instructors"][record_id] = record
    return record


def get_instructors(store: dict[str, Any], search: str = None, department_id: str = None, status: str = None,
                    sort_by: str = "last_name", order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["instructors"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("first_name", "").lower()
                 or search_lower in i.get("last_name", "").lower()
                 or search_lower in i.get("email", "").lower()
                 or search_lower in i.get("employee_id", "").lower()]
    if department_id:
        items = [i for i in items if i.get("department_id") == department_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    meta = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"data": items[start:start + page_size], "meta": meta}


def get_instructor(store: dict[str, Any], instructor_id: str) -> Optional[dict]:
    record = store["instructors"].get(instructor_id)
    if record:
        record["department_name"] = store["departments"].get(record.get("department_id"), {}).get("name")
    return record


def update_instructor(store: dict[str, Any], instructor_id: str, data: InstructorUpdate) -> Optional[dict]:
    record = store["instructors"].get(instructor_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    if "email" in update_data and update_data["email"] != record["email"]:
        for i in store["instructors"].values():
            if i["id"] != instructor_id and i["email"] == update_data["email"]:
                return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return get_instructor(store, instructor_id)


def delete_instructor(store: dict[str, Any], instructor_id: str):
    if instructor_id not in store["instructors"]:
        return None
    
    for c in store["courses"].values():
        if c.get("instructor_id") == instructor_id and c.get("status") == "active":
            return False
    
    del store["instructors"][instructor_id]
    return True


# Schedule Functions
def create_schedule(store: dict[str, Any], data: ScheduleCreate) -> dict:
    if data.course_id not in store["courses"]:
        return {"error": "Course not found"}
    if data.batch_id not in store["batches"]:
        return {"error": "Batch not found"}
    if data.instructor_id not in store["instructors"]:
        return {"error": "Instructor not found"}
    if data.room_id and data.room_id not in store["rooms"]:
        return {"error": "Room not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "course_name": store["courses"].get(data.course_id, {}).get("name"),
        "batch_name": store["batches"].get(data.batch_id, {}).get("name"),
        "instructor_name": None,
        "room_name": store["rooms"].get(data.room_id, {}).get("name") if data.room_id else None,
        "created_at": now,
        "updated_at": now,
    }
    inst = store["instructors"].get(data.instructor_id)
    if inst:
        record["instructor_name"] = f"{inst.get('first_name', '')} {inst.get('last_name', '')}"
    store["schedules"][record_id] = record
    return record


def get_schedules(store: dict[str, Any], course_id: str = None, batch_id: str = None, instructor_id: str = None,
                  room_id: str = None, date_from: str = None, date_to: str = None, day_of_week: str = None,
                  sort_by: str = "start_time", order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["schedules"].values())
    
    if course_id:
        items = [i for i in items if i.get("course_id") == course_id]
    if batch_id:
        items = [i for i in items if i.get("batch_id") == batch_id]
    if instructor_id:
        items = [i for i in items if i.get("instructor_id") == instructor_id]
    if room_id:
        items = [i for i in items if i.get("room_id") == room_id]
    if day_of_week:
        items = [i for i in items if i.get("day_of_week") == day_of_week]
    if date_from:
        items = [i for i in items if str(i.get("effective_from", "")) >= date_from]
    if date_to:
        items = [i for i in items if not i.get("effective_to") or str(i.get("effective_to", "")) <= date_to]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    meta = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"data": items[start:start + page_size], "meta": meta}


def get_schedule(store: dict[str, Any], schedule_id: str) -> Optional[dict]:
    record = store["schedules"].get(schedule_id)
    if record:
        record["course_name"] = store["courses"].get(record.get("course_id"), {}).get("name")
        record["batch_name"] = store["batches"].get(record.get("batch_id"), {}).get("name")
        record["room_name"] = store["rooms"].get(record.get("room_id"), {}).get("name") if record.get("room_id") else None
        inst = store["instructors"].get(record.get("instructor_id"))
        if inst:
            record["instructor_name"] = f"{inst.get('first_name', '')} {inst.get('last_name', '')}"
    return record


def update_schedule(store: dict[str, Any], schedule_id: str, data: ScheduleUpdate) -> Optional[dict]:
    record = store["schedules"].get(schedule_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    if "instructor_id" in update_data and update_data["instructor_id"] not in store["instructors"]:
        return {"error": "Instructor not found"}
    if "room_id" in update_data and update_data["room_id"] and update_data["room_id"] not in store["rooms"]:
        return {"error": "Room not found"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return get_schedule(store, schedule_id)


def delete_schedule(store: dict[str, Any], schedule_id: str) -> bool:
    if schedule_id not in store["schedules"]:
        return False
    del store["schedules"][schedule_id]
    return True


# Attendance Session Functions
def create_attendance_session(store: dict[str, Any], data: AttendanceSessionCreate) -> dict:
    if data.course_id not in store["courses"]:
        return {"error": "Course not found"}
    if data.batch_id not in store["batches"]:
        return {"error": "Batch not found"}
    if data.instructor_id not in store["instructors"]:
        return {"error": "Instructor not found"}
    if data.room_id and data.room_id not in store["rooms"]:
        return {"error": "Room not found"}
    if data.schedule_id and data.schedule_id not in store["schedules"]:
        return {"error": "Schedule not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "scheduled",
        "end_time": None,
        "qr_code_token": None,
        "qr_code_expires_at": None,
        "total_students": 0,
        "present_count": 0,
        "absent_count": 0,
        "late_count": 0,
        "course_name": store["courses"].get(data.course_id, {}).get("name"),
        "batch_name": store["batches"].get(data.batch_id, {}).get("name"),
        "instructor_name": None,
        "room_name": store["rooms"].get(data.room_id, {}).get("name") if data.room_id else None,
        "created_at": now,
        "updated_at": now,
    }
    inst = store["instructors"].get(data.instructor_id)
    if inst:
        record["instructor_name"] = f"{inst.get('first_name', '')} {inst.get('last_name', '')}"
    
    record["total_students"] = sum(1 for e in store["enrollments"].values()
                                   if e.get("batch_id") == data.batch_id and e.get("status") == "active")
    
    store["attendance_sessions"][record_id] = record
    return record


def _compute_session_counts(store: dict[str, Any], session_id: str, record: dict) -> dict:
    records = [r for r in store["attendance_records"].values() if r.get("session_id") == session_id]
    record["present_count"] = sum(1 for r in records if r.get("status") == "present")
    record["absent_count"] = sum(1 for r in records if r.get("status") == "absent")
    record["late_count"] = sum(1 for r in records if r.get("status") == "late")
    record["total_students"] = sum(1 for e in store["enrollments"].values()
                                   if e.get("batch_id") == record.get("batch_id") and e.get("status") == "active")
    return record


def get_attendance_sessions(store: dict[str, Any], schedule_id: str = None, course_id: str = None,
                            batch_id: str = None, instructor_id: str = None, date_from: str = None,
                            date_to: str = None, status: str = None, sort_by: str = "session_date",
                            order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["attendance_sessions"].values())
    
    if schedule_id:
        items = [i for i in items if i.get("schedule_id") == schedule_id]
    if course_id:
        items = [i for i in items if i.get("course_id") == course_id]
    if batch_id:
        items = [i for i in items if i.get("batch_id") == batch_id]
    if instructor_id:
        items = [i for i in items if i.get("instructor_id") == instructor_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if date_from:
        items = [i for i in items if str(i.get("session_date", "")) >= date_from]
    if date_to:
        items = [i for i in items if str(i.get("session_date", "")) <= date_to]
    
    for item in items:
        _compute_session_counts(store, item["id"], item)
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    meta = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"data": items[start:start + page_size], "meta": meta}


def get_attendance_session(store: dict[str, Any], session_id: str) -> Optional[dict]:
    record = store["attendance_sessions"].get(session_id)
    if record:
        record["course_name"] = store["courses"].get(record.get("course_id"), {}).get("name")
        record["batch_name"] = store["batches"].get(record.get("batch_id"), {}).get("name")
        record["room_name"] = store["rooms"].get(record.get("room_id"), {}).get("name") if record.get("room_id") else None
        inst = store["instructors"].get(record.get("instructor_id"))
        if inst:
            record["instructor_name"] = f"{inst.get('first_name', '')} {inst.get('last_name', '')}"
        _compute_session_counts(store, session_id, record)
    return record


def update_attendance_session(store: dict[str, Any], session_id: str, data: AttendanceSessionUpdate) -> Optional[dict]:
    record = store["attendance_sessions"].get(session_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return get_attendance_session(store, session_id)


def start_attendance_session(store: dict[str, Any], session_id: str) -> Optional[dict]:
    record = store["attendance_sessions"].get(session_id)
    if not record:
        return None
    
    if record.get("status") not in ["scheduled"]:
        return {"error": "Session cannot be started"}
    
    now = datetime.utcnow()
    record["status"] = "in_progress"
    record["start_time"] = now
    record["qr_code_token"] = str(uuid.uuid4())[:8]
    record["qr_code_expires_at"] = now + timedelta(minutes=5)
    record["updated_at"] = now
    return get_attendance_session(store, session_id)


def end_attendance_session(store: dict[str, Any], session_id: str) -> Optional[dict]:
    record = store["attendance_sessions"].get(session_id)
    if not record:
        return None
    
    if record.get("status") != "in_progress":
        return {"error": "Session is not in progress"}
    
    now = datetime.utcnow()
    record["status"] = "completed"
    record["end_time"] = now
    record["updated_at"] = now
    
    enrolled_students = [e.get("student_id") for e in store["enrollments"].values()
                        if e.get("batch_id") == record.get("batch_id") and e.get("status") == "active"]
    recorded_students = [r.get("student_id") for r in store["attendance_records"].values()
                        if r.get("session_id") == session_id]
    
    for student_id in enrolled_students:
        if student_id not in recorded_students:
            rec_id = str(uuid.uuid4())
            store["attendance_records"][rec_id] = {
                "id": rec_id,
                "session_id": session_id,
                "student_id": student_id,
                "status": "absent",
                "check_in_time": None,
                "check_out_time": None,
                "check_in_method": "auto",
                "location_lat": None,
                "location_lng": None,
                "device_info": None,
                "remarks": "Auto-marked absent at session end",
                "marked_by": None,
                "student_name": None,
                "student_code": None,
                "created_at": now,
                "updated_at": now,
            }
    
    return get_attendance_session(store, session_id)


def get_session_qr_code(store: dict[str, Any], session_id: str) -> Optional[dict]:
    record = store["attendance_sessions"].get(session_id)
    if not record:
        return None
    
    now = datetime.utcnow()
    if not record.get("qr_code_token") or (record.get("qr_code_expires_at") and record["qr_code_expires_at"] < now):
        record["qr_code_token"] = str(uuid.uuid4())[:8]
        record["qr_code_expires_at"] = now + timedelta(minutes=5)
        record["updated_at"] = now
    
    qr_data = f"attendance:{session_id}:{record['qr_code_token']}"
    qr_code_data = base64.b64encode(qr_data.encode()).decode()
    
    return {
        "session_id": session_id,
        "qr_code_token": record["qr_code_token"],
        "qr_code_data": qr_code_data,
        "expires_at": record["qr_code_expires_at"]
    }


# Attendance Record Functions
def create_attendance_record(store: dict[str, Any], data: AttendanceRecordCreate) -> dict:
    if data.session_id not in store["attendance_sessions"]:
        return {"error": "Session not found"}
    if data.student_id not in store["students"]:
        return {"error": "Student not found"}
    
    for r in store["attendance_records"].values():
        if r.get("session_id") == data.session_id and r.get("student_id") == data.student_id:
            return {"error": "Attendance record already exists for this student and session"}
    
    student = store["students"].get(data.student_id)
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "check_out_time": None,
        "location_lat": None,
        "location_lng": None,
        "device_info": None,
        "marked_by": None,
        "student_name": f"{student.get('first_name', '')} {student.get('last_name', '')}" if student else None,
        "student_code": student.get("student_id") if student else None,
        "created_at": now,
        "updated_at": now,
    }
    store["attendance_records"][record_id] = record
    return record


def get_attendance_records(store: dict[str, Any], session_id: str = None, student_id: str = None,
                           course_id: str = None, batch_id: str = None, status: str = None,
                           check_in_method: str = None, date_from: str = None, date_to: str = None,
                           sort_by: str = "check_in_time", order: str = "desc",
                           page: int = 1, page_size: int = 20) -> dict:
    items = list(store["attendance_records"].values())
    
    if session_id:
        items = [i for i in items if i.get("session_id") == session_id]
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if check_in_method:
        items = [i for i in items if i.get("check_in_method") == check_in_method]
    
    if course_id or batch_id or date_from or date_to:
        filtered = []
        for item in items:
            session = store["attendance_sessions"].get(item.get("session_id"), {})
            if course_id and session.get("course_id") != course_id:
                continue
            if batch_id and session.get("batch_id") != batch_id:
                continue
            if date_from and str(session.get("session_date", "")) < date_from:
                continue
            if date_to and str(session.get("session_date", "")) > date_to:
                continue
            filtered.append(item)
        items = filtered
    
    for item in items:
        student = store["students"].get(item.get("student_id"))
        if student:
            item["student_name"] = f"{student.get('first_name', '')} {student.get('last_name', '')}"
            item["student_code"] = student.get("student_id")
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    meta = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"data": items[start:start + page_size], "meta": meta}


def get_attendance_record(store: dict[str, Any], record_id: str) -> Optional[dict]:
    record = store["attendance_records"].get(record_id)
    if record:
        student = store["students"].get(record.get("student_id"))
        if student:
            record["student_name"] = f"{student.get('first_name', '')} {student.get('last_name', '')}"
            record["student_code"] = student.get("student_id")
    return record


def update_attendance_record(store: dict[str, Any], record_id: str, data: AttendanceRecordUpdate) -> Optional[dict]:
    record = store["attendance_records"].get(record_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return get_attendance_record(store, record_id)


def bulk_create_attendance_records(store: dict[str, Any], data: BulkAttendanceRecordCreate) -> dict:
    if data.session_id not in store["attendance_sessions"]:
        return {"error": "Session not found"}
    
    success_count = 0
    error_count = 0
    records = []
    errors = []
    now = datetime.utcnow()
    
    for item in data.records:
        if item.student_id not in store["students"]:
            errors.append({"student_id": item.student_id, "error": "Student not found"})
            error_count += 1
            continue
        
        exists = any(r.get("session_id") == data.session_id and r.get("student_id") == item.student_id
                    for r in store["attendance_records"].values())
        if exists:
            errors.append({"student_id": item.student_id, "error": "Record already exists"})
            error_count += 1
            continue
        
        student = store["students"].get(item.student_id)
        record_id = str(uuid.uuid4())
        record = {
            "id": record_id,
            "session_id": data.session_id,
            "student_id": item.student_id,
            "status": item.status,
            "check_in_time": now if item.status in ["present", "late"] else None,
            "check_out_time": None,
            "check_in_method": "manual",
            "location_lat": None,
            "location_lng": None,
            "device_info": None,
            "remarks": item.remarks,
            "marked_by": None,
            "student_name": f"{student.get('first_name', '')} {student.get('last_name', '')}" if student else None,
            "student_code": student.get("student_id") if student else None,
            "created_at": now,
            "updated_at": now,
        }
        store["attendance_records"][record_id] = record
        records.append(record)
        success_count += 1
    
    return {
        "success_count": success_count,
        "error_count": error_count,
        "records": records,
        "errors": errors
    }


def check_in_via_qr(store: dict[str, Any], data: QRCheckIn) -> dict:
    session = None
    for s in store["attendance_sessions"].values():
        if s.get("qr_code_token") == data.qr_token:
            session = s
            break
    
    if not session:
        return {"error": "Invalid QR token"}
    
    if session.get("qr_code_expires_at") and session["qr_code_expires_at"] < datetime.utcnow():
        return {"error": "QR code expired"}
    
    if data.student_id not in store["students"]:
        return {"error": "Student not found"}
    
    for r in store["attendance_records"].values():
        if r.get("session_id") == session["id"] and r.get("student_id") == data.student_id:
            return {"error": "Already checked in"}
    
    student = store["students"].get(data.student_id)
    now = datetime.utcnow()
    record_id = str(uuid.uuid4())
    
    status = "present"
    if session.get("start_time"):
        settings = get_settings(store)
        threshold = settings.get("attendance_late_threshold_minutes", 15)
        if (now - session["start_time"]).total_seconds() > threshold * 60:
            status = "late"
    
    record = {
        "id": record_id,
        "session_id": session["id"],
        "student_id": data.student_id,
        "status": status,
        "check_in_time": now,
        "check_out_time": None,
        "check_in_method": "qr_code",
        "location_lat": data.location_lat,
        "location_lng": data.location_lng,
        "device_info": data.device_info,
        "remarks": None,
        "marked_by": None,
        "student_name": f"{student.get('first_name', '')} {student.get('last_name', '')}" if student else None,
        "student_code": student.get("student_id") if student else None,
        "created_at": now,
        "updated_at": now,
    }
    store["attendance_records"][record_id] = record
    return record


def check_in_via_biometric(store: dict[str, Any], data: BiometricCheckIn) -> dict:
    if data.session_id not in store["attendance_sessions"]:
        return {"error": "Session not found"}
    
    student = None
    for s in store["students"].values():
        if s.get("biometric_id") == data.biometric_id:
            student = s
            break
    
    if not student:
        return {"error": "Student not found for biometric ID"}
    
    for r in store["attendance_records"].values():
        if r.get("session_id") == data.session_id and r.get("student_id") == student["id"]:
            return {"error": "Already checked in"}
    
    session = store["attendance_sessions"].get(data.session_id)
    now = datetime.utcnow()
    record_id = str(uuid.uuid4())
    
    status = "present"
    if session.get("start_time"):
        settings = get_settings(store)
        threshold = settings.get("attendance_late_threshold_minutes", 15)
        if (now - session["start_time"]).total_seconds() > threshold * 60:
            status = "late"
    
    record = {
        "id": record_id,
        "session_id": data.session_id,
        "student_id": student["id"],
        "status": status,
        "check_in_time": now,
        "check_out_time": None,
        "check_in_method": "biometric",
        "location_lat": None,
        "location_lng": None,
        "device_info": data.device_id,
        "remarks": None,
        "marked_by": None,
        "student_name": f"{student.get('first_name', '')} {student.get('last_name', '')}",
        "student_code": student.get("student_id"),
        "created_at": now,
        "updated_at": now,
    }
    store["attendance_records"][record_id] = record
    return record


# Leave Request Functions
def create_leave_request(store: dict[str, Any], data: LeaveRequestCreate) -> dict:
    if data.student_id not in store["students"]:
        return {"error": "Student not found"}
    
    if data.end_date < data.start_date:
        return {"error": "End date must be after start date"}
    
    student = store["students"].get(data.student_id)
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "request_number": _next_leave_request_number(store),
        **data.model_dump(),
        "status": "pending",
        "reviewed_by": None,
        "reviewer_name": None,
        "reviewed_at": None,
        "review_comments": None,
        "student_name": f"{student.get('first_name', '')} {student.get('last_name', '')}" if student else None,
        "created_at": now,
        "updated_at": now,
    }
    store["leave_requests"][record_id] = record
    return record


def get_leave_requests(store: dict[str, Any], student_id: str = None, status: str = None, leave_type: str = None,
                       date_from: str = None, date_to: str = None, sort_by: str = "created_at",
                       order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["leave_requests"].values())
    
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if leave_type:
        items = [i for i in items if i.get("leave_type") == leave_type]
    if date_from:
        items = [i for i in items if str(i.get("start_date", "")) >= date_from]
    if date_to:
        items = [i for i in items if str(i.get("end_date", "")) <= date_to]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    meta = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"data": items[start:start + page_size], "meta": meta}


def get_leave_request(store: dict[str, Any], request_id: str) -> Optional[dict]:
    record = store["leave_requests"].get(request_id)
    if record:
        student = store["students"].get(record.get("student_id"))
        if student:
            record["student_name"] = f"{student.get('first_name', '')} {student.get('last_name', '')}"
        if record.get("reviewed_by"):
            reviewer = store["users"].get(record["reviewed_by"])
            if reviewer:
                record["reviewer_name"] = f"{reviewer.get('first_name', '')} {reviewer.get('last_name', '')}"
    return record


def update_leave_request(store: dict[str, Any], request_id: str, data: LeaveRequestUpdate) -> Optional[dict]:
    record = store["leave_requests"].get(request_id)
    if not record:
        return None
    
    if record.get("status") != "pending":
        return {"error": "Only pending requests can be updated"}
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return get_leave_request(store, request_id)


def delete_leave_request(store: dict[str, Any], request_id: str):
    record = store["leave_requests"].get(request_id)
    if not record:
        return None
    
    if record.get("status") != "pending":
        return False
    
    record["status"] = "cancelled"
    record["updated_at"] = datetime.utcnow()
    return True


def approve_leave_request(store: dict[str, Any], request_id: str, comments: str = None) -> Optional[dict]:
    record = store["leave_requests"].get(request_id)
    if not record:
        return None
    
    if record.get("status") != "pending":
        return {"error": "Only pending requests can be approved"}
    
    now = datetime.utcnow()
    record["status"] = "approved"
    record["reviewed_at"] = now
    record["review_comments"] = comments
    record["updated_at"] = now
    
    return get_leave_request(store, request_id)


def reject_leave_request(store: dict[str, Any], request_id: str, reason: str) -> Optional[dict]:
    record = store["leave_requests"].get(request_id)
    if not record:
        return None
    
    if record.get("status") != "pending":
        return {"error": "Only pending requests can be rejected"}
    
    now = datetime.utcnow()
    record["status"] = "rejected"
    record["reviewed_at"] = now
    record["review_comments"] = reason
    record["updated_at"] = now
    
    return get_leave_request(store, request_id)


# Department Functions
def create_department(store: dict[str, Any], data: DepartmentCreate) -> dict:
    for d in store["departments"].values():
        if d["code"] == data.code:
            return {"error": "Department code already exists"}
    
    if data.head_id and data.head_id not in store["users"]:
        return {"error": "Head user not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "head_name": None,
        "created_at": now,
        "updated_at": now,
    }
    if data.head_id:
        user = store["users"].get(data.head_id)
        if user:
            record["head_name"] = f"{user.get('first_name', '')} {user.get('last_name', '')}"
    store["departments"][record_id] = record
    return record


def get_departments(store: dict[str, Any], search: str = None, status: str = None, sort_by: str = "name",
                    order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["departments"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or search_lower in i.get("code", "").lower()]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    meta = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"data": items[start:start + page_size], "meta": meta}


def get_department(store: dict[str, Any], department_id: str) -> Optional[dict]:
    record = store["departments"].get(department_id)
    if record and record.get("head_id"):
        user = store["users"].get(record["head_id"])
        if user:
            record["head_name"] = f"{user.get('first_name', '')} {user.get('last_name', '')}"
    return record


def update_department(store: dict[str, Any], department_id: str, data: DepartmentUpdate) -> Optional[dict]:
    record = store["departments"].get(department_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    if "code" in update_data and update_data["code"] != record["code"]:
        for d in store["departments"].values():
            if d["id"] != department_id and d["code"] == update_data["code"]:
                return {"error": "Department code already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return get_department(store, department_id)


def delete_department(store: dict[str, Any], department_id: str):
    if department_id not in store["departments"]:
        return None
    
    for p in store["programs"].values():
        if p.get("department_id") == department_id:
            return False
    for i in store["instructors"].values():
        if i.get("department_id") == department_id:
            return False
    
    del store["departments"][department_id]
    return True


# Room Functions
def create_room(store: dict[str, Any], data: RoomCreate) -> dict:
    for r in store["rooms"].values():
        if r["code"] == data.code:
            return {"error": "Room code already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "facilities": data.facilities or [],
        "created_at": now,
        "updated_at": now,
    }
    store["rooms"][record_id] = record
    return record


def get_rooms(store: dict[str, Any], search: str = None, building: str = None, room_type: str = None,
              min_capacity: int = None, status: str = None, sort_by: str = "name", order: str = "asc",
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store["rooms"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or search_lower in i.get("code", "").lower()]
    if building:
        items = [i for i in items if i.get("building") == building]
    if room_type:
        items = [i for i in items if i.get("room_type") == room_type]
    if min_capacity:
        items = [i for i in items if i.get("capacity", 0) >= min_capacity]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    meta = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"data": items[start:start + page_size], "meta": meta}


def get_room(store: dict[str, Any], room_id: str) -> Optional[dict]:
    return store["rooms"].get(room_id)


def update_room(store: dict[str, Any], room_id: str, data: RoomUpdate) -> Optional[dict]:
    record = store["rooms"].get(room_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    if "code" in update_data and update_data["code"] != record["code"]:
        for r in store["rooms"].values():
            if r["id"] != room_id and r["code"] == update_data["code"]:
                return {"error": "Room code already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_room(store: dict[str, Any], room_id: str):
    if room_id not in store["rooms"]:
        return None
    
    for s in store["schedules"].values():
        if s.get("room_id") == room_id:
            return False
    
    del store["rooms"][room_id]
    return True


# Report Functions
def create_report(store: dict[str, Any], data: ReportCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    users = list(store["users"].values())
    created_by = users[0]["id"] if users else str(uuid.uuid4())
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_by": created_by,
        "creator_name": None,
        "last_run_at": None,
        "created_at": now,
        "updated_at": now,
    }
    if users:
        record["creator_name"] = f"{users[0].get('first_name', '')} {users[0].get('last_name', '')}"
    store["reports"][record_id] = record
    return record


def get_reports(store: dict[str, Any], search: str = None, report_type: str = None, created_by: str = None,
                sort_by: str = "created_at", order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["reports"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    if report_type:
        items = [i for i in items if i.get("report_type") == report_type]
    if created_by:
        items = [i for i in items if i.get("created_by") == created_by]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    meta = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"data": items[start:start + page_size], "meta": meta}


def get_report(store: dict[str, Any], report_id: str) -> Optional[dict]:
    record = store["reports"].get(report_id)
    if record and record.get("created_by"):
        user = store["users"].get(record["created_by"])
        if user:
            record["creator_name"] = f"{user.get('first_name', '')} {user.get('last_name', '')}"
    return record


def update_report(store: dict[str, Any], report_id: str, data: ReportUpdate) -> Optional[dict]:
    record = store["reports"].get(report_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_report(store: dict[str, Any], report_id: str) -> bool:
    if report_id not in store["reports"]:
        return False
    del store["reports"][report_id]
    return True


def run_report(store: dict[str, Any], report_id: str, params: ReportRunParameters = None) -> Optional[dict]:
    report = store["reports"].get(report_id)
    if not report:
        return None
    
    now = datetime.utcnow()
    report["last_run_at"] = now
    
    data = []
    summary = {}
    
    if report.get("report_type") == "attendance_summary":
        records = list(store["attendance_records"].values())
        total = len(records)
        present = sum(1 for r in records if r.get("status") == "present")
        absent = sum(1 for r in records if r.get("status") == "absent")
        late = sum(1 for r in records if r.get("status") == "late")
        
        summary = {
            "total_records": total,
            "present": present,
            "absent": absent,
            "late": late,
            "attendance_rate": (present + late) / total * 100 if total > 0 else 0
        }
    
    return {
        "report_id": report_id,
        "report_name": report.get("name", ""),
        "generated_at": now,
        "parameters": params.model_dump() if params else {},
        "summary": summary,
        "data": data,
        "charts": []
    }


def export_report(store: dict[str, Any], report_id: str, format: str) -> Optional[dict]:
    report = store["reports"].get(report_id)
    if not report:
        return None
    
    now = datetime.utcnow()
    return {
        "download_url": f"/api/v1/reports/{report_id}/download.{format}",
        "file_name": f"{report.get('name', 'report')}_{now.strftime('%Y%m%d')}.{format}",
        "expires_at": now + timedelta(hours=1)
    }


# Dashboard Functions
def get_dashboard_overview(store: dict[str, Any], role: str = None, date_from: str = None, date_to: str = None) -> dict:
    total_students = len(store["students"])
    active_students = sum(1 for s in store["students"].values() if s.get("status") == "active")
    total_instructors = len(store["instructors"])
    active_batches = sum(1 for b in store["batches"].values() if b.get("status") == "active")
    active_courses = sum(1 for c in store["courses"].values() if c.get("status") == "active")
    
    today = date.today()
    todays_sessions = sum(1 for s in store["attendance_sessions"].values()
                         if s.get("session_date") == today)
    sessions_in_progress = sum(1 for s in store["attendance_sessions"].values()
                              if s.get("status") == "in_progress")
    
    records = list(store["attendance_records"].values())
    total_records = len(records)
    present_count = sum(1 for r in records if r.get("status") in ["present", "late"])
    overall_attendance_rate = (present_count / total_records * 100) if total_records > 0 else 0.0
    
    pending_leave_requests = sum(1 for lr in store["leave_requests"].values()
                                if lr.get("status") == "pending")
    recent_alerts_count = sum(1 for a in store["alerts"].values()
                             if not a.get("is_acknowledged"))
    
    attendance_by_status = {
        "present": sum(1 for r in records if r.get("status") == "present"),
        "absent": sum(1 for r in records if r.get("status") == "absent"),
        "late": sum(1 for r in records if r.get("status") == "late"),
        "excused": sum(1 for r in records if r.get("status") == "excused")
    }
    
    return {
        "total_students": total_students,
        "active_students": active_students,
        "total_instructors": total_instructors,
        "active_batches": active_batches,
        "active_courses": active_courses,
        "todays_sessions": todays_sessions,
        "sessions_in_progress": sessions_in_progress,
        "overall_attendance_rate": overall_attendance_rate,
        "pending_leave_requests": pending_leave_requests,
        "recent_alerts_count": recent_alerts_count,
        "attendance_by_status": attendance_by_status
    }


def get_attendance_trends(store: dict[str, Any], period: str = "daily", date_from: str = None,
                          date_to: str = None, batch_id: str = None, course_id: str = None) -> dict:
    sessions = list(store["attendance_sessions"].values())
    
    if batch_id:
        sessions = [s for s in sessions if s.get("batch_id") == batch_id]
    if course_id:
        sessions = [s for s in sessions if s.get("course_id") == course_id]
    
    data_points = []
    date_groups = {}
    
    for session in sessions:
        session_date = session.get("session_date")
        if not session_date:
            continue
        
        date_key = str(session_date)
        if date_key not in date_groups:
            date_groups[date_key] = {"sessions": [], "records": []}
        date_groups[date_key]["sessions"].append(session)
    
    for session in sessions:
        date_key = str(session.get("session_date"))
        if date_key in date_groups:
            records = [r for r in store["attendance_records"].values()
                      if r.get("session_id") == session["id"]]
            date_groups[date_key]["records"].extend(records)
    
    for date_key in sorted(date_groups.keys()):
        group = date_groups[date_key]
        total_records = len(group["records"])
        present = sum(1 for r in group["records"] if r.get("status") in ["present", "late"])
        absent = sum(1 for r in group["records"] if r.get("status") == "absent")
        
        data_points.append({
            "date": date_key,
            "attendance_rate": (present / total_records * 100) if total_records > 0 else 0.0,
            "present_count": present,
            "absent_count": absent,
            "total_sessions": len(group["sessions"])
        })
    
    return {
        "period": period,
        "data_points": data_points[-30:]
    }


def get_real_time_stats(store: dict[str, Any]) -> dict:
    now = datetime.utcnow()
    today = date.today()
    
    active_sessions = sum(1 for s in store["attendance_sessions"].values()
                         if s.get("status") == "in_progress")
    
    students_checked_in_today = len(set(
        r.get("student_id") for r in store["attendance_records"].values()
        if r.get("check_in_time") and r["check_in_time"].date() == today
    ))
    
    todays_records = [r for r in store["attendance_records"].values()
                     if r.get("check_in_time") and r["check_in_time"].date() == today]
    present = sum(1 for r in todays_records if r.get("status") in ["present", "late"])
    current_hour_attendance_rate = (present / len(todays_records) * 100) if todays_records else 0.0
    
    live_sessions = []
    for session in store["attendance_sessions"].values():
        if session.get("status") == "in_progress":
            course = store["courses"].get(session.get("course_id"), {})
            batch = store["batches"].get(session.get("batch_id"), {})
            inst = store["instructors"].get(session.get("instructor_id"), {})
            
            session_records = [r for r in store["attendance_records"].values()
                              if r.get("session_id") == session["id"]]
            present_count = sum(1 for r in session_records if r.get("status") in ["present", "late"])
            
            total_students = sum(1 for e in store["enrollments"].values()
                                if e.get("batch_id") == session.get("batch_id") and e.get("status") == "active")
            
            live_sessions.append({
                "session_id": session["id"],
                "course_name": course.get("name", ""),
                "batch_name": batch.get("name", ""),
                "instructor_name": f"{inst.get('first_name', '')} {inst.get('last_name', '')}",
                "present_count": present_count,
                "total_students": total_students,
                "started_at": session.get("start_time", now)
            })
    
    return {
        "timestamp": now,
        "active_sessions": active_sessions,
        "students_checked_in_today": students_checked_in_today,
        "current_hour_attendance_rate": current_hour_attendance_rate,
        "live_sessions": live_sessions
    }


# Alert Functions
def get_alerts(store: dict[str, Any], severity: str = None, acknowledged: bool = None,
               page: int = 1, page_size: int = 10) -> dict:
    items = list(store["alerts"].values())
    
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    if acknowledged is not None:
        items = [i for i in items if i.get("is_acknowledged") == acknowledged]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    meta = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"data": items[start:start + page_size], "meta": meta}


def acknowledge_alert(store: dict[str, Any], alert_id: str) -> Optional[dict]:
    record = store["alerts"].get(alert_id)
    if not record:
        return None
    
    record["is_acknowledged"] = True
    record["acknowledged_at"] = datetime.utcnow()
    return record


# Notification Functions
def create_notification(store: dict[str, Any], data: NotificationCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "recipient_email": None,
        "status": "pending",
        "sent_at": None,
        "error_message": None,
        "created_at": now,
    }
    store["notifications"][record_id] = record
    return record


def get_notifications(store: dict[str, Any], recipient_type: str = None, status: str = None,
                      channel: str = None, date_from: str = None, date_to: str = None,
                      sort_by: str = "created_at", order: str = "desc",
                      page: int = 1, page_size: int = 20) -> dict:
    items = list(store["notifications"].values())
    
    if recipient_type:
        items = [i for i in items if i.get("recipient_type") == recipient_type]
    if status:
        items = [i for i in items if i.get("status") == status]
    if channel:
        items = [i for i in items if i.get("channel") == channel]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    meta = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"data": items[start:start + page_size], "meta": meta}


def get_notification(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    return store["notifications"].get(notification_id)


def send_bulk_notifications(store: dict[str, Any], data: BulkNotificationCreate) -> dict:
    notification_ids = []
    now = datetime.utcnow()
    
    for recipient_id in data.recipient_ids:
        record_id = str(uuid.uuid4())
        record = {
            "id": record_id,
            "title": data.title,
            "message": data.message,
            "notification_type": data.notification_type,
            "channel": data.channel,
            "recipient_type": data.recipient_type,
            "recipient_id": recipient_id,
            "recipient_email": None,
            "status": "pending",
            "sent_at": None,
            "error_message": None,
            "created_at": now,
        }
        store["notifications"][record_id] = record
        notification_ids.append(record_id)
    
    return {
        "queued_count": len(notification_ids),
        "notification_ids": notification_ids
    }


# Enrollment Functions
def create_enrollment(store: dict[str, Any], data: EnrollmentCreate) -> dict:
    if data.student_id not in store["students"]:
        return {"error": "Student not found"}
    if data.batch_id not in store["batches"]:
        return {"error": "Batch not found"}
    if data.course_id and data.course_id not in store["courses"]:
        return {"error": "Course not found"}
    
    for e in store["enrollments"].values():
        if (e.get("student_id") == data.student_id and
            e.get("batch_id") == data.batch_id and
            e.get("course_id") == data.course_id):
            return {"error": "Enrollment already exists"}
    
    batch = store["batches"].get(data.batch_id)
    enrolled_count = sum(1 for e in store["enrollments"].values()
                        if e.get("batch_id") == data.batch_id and e.get("status") == "active")
    if enrolled_count >= batch.get("capacity", 0):
        return {"error": "Batch capacity exceeded"}
    
    student = store["students"].get(data.student_id)
    course = store["courses"].get(data.course_id) if data.course_id else None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "completion_date": None,
        "grade": None,
        "student_name": f"{student.get('first_name', '')} {student.get('last_name', '')}" if student else None,
        "student_code": student.get("student_id") if student else None,
        "batch_name": batch.get("name") if batch else None,
        "course_name": course.get("name") if course else None,
        "created_at": now,
        "updated_at": now,
    }
    store["enrollments"][record_id] = record
    return record


def get_enrollments(store: dict[str, Any], student_id: str = None, batch_id: str = None,
                    course_id: str = None, status: str = None, enrollment_date_from: str = None,
                    enrollment_date_to: str = None, sort_by: str = "enrollment_date",
                    order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["enrollments"].values())
    
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    if batch_id:
        items = [i for i in items if i.get("batch_id") == batch_id]
    if course_id:
        items = [i for i in items if i.get("course_id") == course_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if enrollment_date_from:
        items = [i for i in items if str(i.get("enrollment_date", "")) >= enrollment_date_from]
    if enrollment_date_to:
        items = [i for i in items if str(i.get("enrollment_date", "")) <= enrollment_date_to]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    meta = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"data": items[start:start + page_size], "meta": meta}


def get_enrollment(store: dict[str, Any], enrollment_id: str) -> Optional[dict]:
    record = store["enrollments"].get(enrollment_id)
    if record:
        student = store["students"].get(record.get("student_id"))
        batch = store["batches"].get(record.get("batch_id"))
        course = store["courses"].get(record.get("course_id")) if record.get("course_id") else None
        if student:
            record["student_name"] = f"{student.get('first_name', '')} {student.get('last_name', '')}"
            record["student_code"] = student.get("student_id")
        if batch:
            record["batch_name"] = batch.get("name")
        if course:
            record["course_name"] = course.get("name")
    return record


def update_enrollment(store: dict[str, Any], enrollment_id: str, data: EnrollmentUpdate) -> Optional[dict]:
    record = store["enrollments"].get(enrollment_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return get_enrollment(store, enrollment_id)


def delete_enrollment(store: dict[str, Any], enrollment_id: str) -> bool:
    if enrollment_id not in store["enrollments"]:
        return False
    del store["enrollments"][enrollment_id]
    return True


def bulk_create_enrollments(store: dict[str, Any], data: BulkEnrollmentCreate) -> dict:
    if data.batch_id not in store["batches"]:
        return {"error": "Batch not found"}
    
    batch = store["batches"].get(data.batch_id)
    enrolled_count = sum(1 for e in store["enrollments"].values()
                        if e.get("batch_id") == data.batch_id and e.get("status") == "active")
    
    success_count = 0
    error_count = 0
    enrollments = []
    errors = []
    now = datetime.utcnow()
    
    for student_id in data.student_ids:
        if student_id not in store["students"]:
            errors.append({"student_id": student_id, "error": "Student not found"})
            error_count += 1
            continue
        
        exists = any(e.get("student_id") == student_id and e.get("batch_id") == data.batch_id
                    for e in store["enrollments"].values())
        if exists:
            errors.append({"student_id": student_id, "error": "Already enrolled"})
            error_count += 1
            continue
        
        if enrolled_count + success_count >= batch.get("capacity", 0):
            errors.append({"student_id": student_id, "error": "Batch capacity exceeded"})
            error_count += 1
            continue
        
        student = store["students"].get(student_id)
        course = store["courses"].get(data.course_id) if data.course_id else None
        
        record_id = str(uuid.uuid4())
        record = {
            "id": record_id,
            "student_id": student_id,
            "batch_id": data.batch_id,
            "course_id": data.course_id,
            "enrollment_date": data.enrollment_date,
            "status": "active",
            "completion_date": None,
            "grade": None,
            "notes": None,
            "student_name": f"{student.get('first_name', '')} {student.get('last_name', '')}" if student else None,
            "student_code": student.get("student_id") if student else None,
            "batch_name": batch.get("name"),
            "course_name": course.get("name") if course else None,
            "created_at": now,
            "updated_at": now,
        }
        store["enrollments"][record_id] = record
        enrollments.append(record)
        success_count += 1
    
    return {
        "success_count": success_count,
        "error_count": error_count,
        "enrollments": enrollments,
        "errors": errors
    }


# User Functions
def create_user(store: dict[str, Any], data: UserCreate) -> dict:
    for u in store["users"].values():
        if u["username"] == data.username:
            return {"error": "Username already exists"}
        if u["email"] == data.email:
            return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    password_hash = hashlib.sha256(data.password.encode()).hexdigest()
    
    record = {
        "id": record_id,
        "username": data.username,
        "email": data.email,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "role": data.role,
        "status": data.status,
        "avatar_url": data.avatar_url,
        "password_hash": password_hash,
        "last_login": None,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][record_id] = record
    
    response = {k: v for k, v in record.items() if k != "password_hash"}
    return response


def get_users(store: dict[str, Any], search: str = None, role: str = None, status: str = None,
              sort_by: str = "created_at", order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = [{k: v for k, v in u.items() if k != "password_hash"} for u in store["users"].values()]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("username", "").lower()
                 or search_lower in i.get("email", "").lower()
                 or search_lower in i.get("first_name", "").lower()
                 or search_lower in i.get("last_name", "").lower()]
    if role:
        items = [i for i in items if i.get("role") == role]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    meta = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"data": items[start:start + page_size], "meta": meta}


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    record = store["users"].get(user_id)
    if record:
        return {k: v for k, v in record.items() if k != "password_hash"}
    return None


def update_user(store: dict[str, Any], user_id: str, data: UserUpdate) -> Optional[dict]:
    record = store["users"].get(user_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    if "email" in update_data and update_data["email"] != record["email"]:
        for u in store["users"].values():
            if u["id"] != user_id and u["email"] == update_data["email"]:
                return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return {k: v for k, v in record.items() if k != "password_hash"}


def delete_user(store: dict[str, Any], user_id: str) -> bool:
    if user_id not in store["users"]:
        return False
    store["users"][user_id]["status"] = "inactive"
    store["users"][user_id]["updated_at"] = datetime.utcnow()
    return True


# System Settings Functions
def get_settings(store: dict[str, Any]) -> dict:
    if not store["system_settings"]:
        now = datetime.utcnow()
        default_settings = {
            "id": str(uuid.uuid4()),
            "institution_name": "Default Institution",
            "institution_logo_url": None,
            "timezone": "UTC",
            "date_format": "YYYY-MM-DD",
            "time_format": "24h",
            "attendance_late_threshold_minutes": 15,
            "qr_code_validity_minutes": 5,
            "low_attendance_alert_threshold": 75.00,
            "absent_streak_alert_days": 3,
            "email_notifications_enabled": True,
            "sms_notifications_enabled": False,
            "push_notifications_enabled": True,
            "biometric_enabled": True,
            "qr_code_enabled": True,
            "geolocation_required": False,
            "updated_at": now,
        }
        store["system_settings"]["default"] = default_settings
    
    return list(store["system_settings"].values())[0]


def update_settings(store: dict[str, Any], data: SystemSettingsUpdate) -> dict:
    settings = get_settings(store)
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        settings[field] = value
    settings["updated_at"] = datetime.utcnow()
    
    return settings


# Audit Log Functions
def get_audit_logs(store: dict[str, Any], user_id: str = None, action: str = None,
                   entity_type: str = None, entity_id: str = None, date_from: str = None,
                   date_to: str = None, sort_by: str = "timestamp", order: str = "desc",
                   page: int = 1, page_size: int = 20) -> dict:
    items = list(store["audit_logs"].values())
    
    if user_id:
        items = [i for i in items if i.get("user_id") == user_id]
    if action:
        items = [i for i in items if i.get("action") == action]
    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]
    if entity_id:
        items = [i for i in items if i.get("entity_id") == entity_id]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    meta = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"data": items[start:start + page_size], "meta": meta}


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["users"]:
        return
    
    now = datetime.utcnow()
    today = date.today()
    
    # Create users
    admin_id = str(uuid.uuid4())
    store["users"][admin_id] = {
        "id": admin_id,
        "username": "admin",
        "email": "admin@school.edu",
        "first_name": "System",
        "last_name": "Administrator",
        "role": "admin",
        "status": "active",
        "avatar_url": None,
        "password_hash": hashlib.sha256("password123".encode()).hexdigest(),
        "last_login": None,
        "created_at": now,
        "updated_at": now,
    }
    
    coordinator_id = str(uuid.uuid4())
    store["users"][coordinator_id] = {
        "id": coordinator_id,
        "username": "jsmith",
        "email": "jsmith@school.edu",
        "first_name": "John",
        "last_name": "Smith",
        "role": "coordinator",
        "status": "active",
        "avatar_url": None,
        "password_hash": hashlib.sha256("password123".encode()).hexdigest(),
        "last_login": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create departments
    cs_dept_id = str(uuid.uuid4())
    store["departments"][cs_dept_id] = {
        "id": cs_dept_id,
        "code": "CS",
        "name": "Computer Science",
        "description": "Department of Computer Science and Engineering",
        "head_id": None,
        "head_name": None,
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    
    eng_dept_id = str(uuid.uuid4())
    store["departments"][eng_dept_id] = {
        "id": eng_dept_id,
        "code": "ENG",
        "name": "Engineering",
        "description": "Department of Engineering",
        "head_id": None,
        "head_name": None,
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    
    # Create programs
    bcs_prog_id = str(uuid.uuid4())
    store["programs"][bcs_prog_id] = {
        "id": bcs_prog_id,
        "code": "BCS",
        "name": "Bachelor of Computer Science",
        "description": "4-year undergraduate program in Computer Science",
        "department_id": cs_dept_id,
        "department_name": "Computer Science",
        "duration_months": 48,
        "total_credits": 120,
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    
    mcs_prog_id = str(uuid.uuid4())
    store["programs"][mcs_prog_id] = {
        "id": mcs_prog_id,
        "code": "MCS",
        "name": "Master of Computer Science",
        "description": "2-year graduate program in Computer Science",
        "department_id": cs_dept_id,
        "department_name": "Computer Science",
        "duration_months": 24,
        "total_credits": 60,
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    
    # Create instructors
    instructor1_id = str(uuid.uuid4())
    store["instructors"][instructor1_id] = {
        "id": instructor1_id,
        "employee_id": "EMP-00001",
        "first_name": "Dr. Sarah",
        "last_name": "Johnson",
        "email": "sjohnson@school.edu",
        "phone": "+1234567890",
        "department_id": cs_dept_id,
        "department_name": "Computer Science",
        "specialization": "Machine Learning",
        "qualification": "Ph.D. in Computer Science",
        "photo_url": None,
        "hire_date": today - timedelta(days=365),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    
    instructor2_id = str(uuid.uuid4())
    store["instructors"][instructor2_id] = {
        "id": instructor2_id,
        "employee_id": "EMP-00002",
        "first_name": "Prof. Michael",
        "last_name": "Brown",
        "email": "mbrown@school.edu",
        "phone": "+1234567891",
        "department_id": cs_dept_id,
        "department_name": "Computer Science",
        "specialization": "Software Engineering",
        "qualification": "Ph.D. in Software Engineering",
        "photo_url": None,
        "hire_date": today - timedelta(days=730),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    
    # Create rooms
    room1_id = str(uuid.uuid4())
    store["rooms"][room1_id] = {
        "id": room1_id,
        "name": "Lecture Hall A",
        "code": "LH-A",
        "building": "Main Building",
        "floor": 1,
        "capacity": 100,
        "room_type": "lecture_hall",
        "facilities": ["projector", "whiteboard", "microphone"],
        "status": "available",
        "created_at": now,
        "updated_at": now,
    }
    
    room2_id = str(uuid.uuid4())
    store["rooms"][room2_id] = {
        "id": room2_id,
        "name": "Computer Lab 1",
        "code": "CL-1",
        "building": "Science Building",
        "floor": 2,
        "capacity": 40,
        "room_type": "lab",
        "facilities": ["computers", "projector", "