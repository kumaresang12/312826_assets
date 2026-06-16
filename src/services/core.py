import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List

from src.schemas import (
    StudentCreate, StudentUpdate,
    GuardianCreate, GuardianUpdate,
    ClassCreate, ClassUpdate,
    EnrollmentCreate, EnrollmentUpdate,
    AttendanceCreate, AttendanceUpdate, BulkAttendanceCreate
)
from src.database import get_store


# Collection names
STUDENTS = "students"
GUARDIANS = "guardians"
CLASSES = "classes"
ENROLLMENTS = "enrollments"
ATTENDANCE = "attendance"
ACTIVITY_LOGS = "activity_logs"


def _next_student_id_number(store: dict[str, Any]) -> str:
    count = len(store[STUDENTS])
    return f"STU-{count + 1:05d}"


def _log_activity(store: dict[str, Any], action: str, entity_type: str, 
                  entity_id: str, description: str, performed_by: Optional[str] = None) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "action": action,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "description": description,
        "performed_by": performed_by,
        "created_at": now
    }
    store[ACTIVITY_LOGS][record_id] = record
    return record


def _get_enrolled_count(store: dict[str, Any], class_id: str) -> int:
    active_statuses = ["Enrolled", "Active"]
    return sum(
        1 for e in store[ENROLLMENTS].values()
        if e["class_id"] == class_id and e["status"] in active_statuses
    )


# Student Functions
def create_student(store: dict[str, Any], data: StudentCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    student_id_number = data.student_id_number if data.student_id_number else _next_student_id_number(store)
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "student_id_number": student_id_number,
        "created_at": now,
        "updated_at": now,
    }
    store[STUDENTS][record_id] = record
    _log_activity(store, "created", "student", record_id, 
                  f"Created student: {data.first_name} {data.last_name}")
    return record


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    return store[STUDENTS].get(student_id)


def get_students(store: dict[str, Any], search: str = None, enrollment_status: str = None,
                 class_id: str = None, grade_level: str = None,
                 sort_by: str = "last_name", order: str = "asc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[STUDENTS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("first_name", "").lower() or
                 search_lower in i.get("last_name", "").lower() or
                 search_lower in i.get("student_id_number", "").lower()]
    
    if enrollment_status:
        items = [i for i in items if i.get("enrollment_status") == enrollment_status]
    
    if grade_level:
        items = [i for i in items if i.get("grade_level") == grade_level]
    
    if class_id:
        enrolled_student_ids = {
            e["student_id"] for e in store[ENROLLMENTS].values()
            if e["class_id"] == class_id
        }
        items = [i for i in items if i["id"] in enrolled_student_ids]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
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


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    record = store[STUDENTS].get(student_id)
    if not record:
        return None
    
    old_status = record.get("enrollment_status")
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    changes = []
    if data.enrollment_status and data.enrollment_status != old_status:
        changes.append(f"status changed to {data.enrollment_status}")
    
    _log_activity(store, "updated", "student", student_id,
                  f"Updated student: {record['first_name']} {record['last_name']}" + 
                  (f" ({', '.join(changes)})" if changes else ""))
    return record


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store[STUDENTS]:
        return False
    
    student = store[STUDENTS][student_id]
    
    # Delete guardians
    guardian_ids = [g["id"] for g in store[GUARDIANS].values() if g["student_id"] == student_id]
    for gid in guardian_ids:
        del store[GUARDIANS][gid]
    
    # Delete enrollments
    enrollment_ids = [e["id"] for e in store[ENROLLMENTS].values() if e["student_id"] == student_id]
    for eid in enrollment_ids:
        del store[ENROLLMENTS][eid]
    
    # Delete attendance
    attendance_ids = [a["id"] for a in store[ATTENDANCE].values() if a["student_id"] == student_id]
    for aid in attendance_ids:
        del store[ATTENDANCE][aid]
    
    del store[STUDENTS][student_id]
    _log_activity(store, "deleted", "student", student_id,
                  f"Deleted student: {student['first_name']} {student['last_name']}")
    return True


# Guardian Functions
def list_student_guardians(store: dict[str, Any], student_id: str) -> List[dict]:
    return [g for g in store[GUARDIANS].values() if g["student_id"] == student_id]


def add_guardian(store: dict[str, Any], student_id: str, data: GuardianCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    if data.is_primary:
        for g in store[GUARDIANS].values():
            if g["student_id"] == student_id:
                g["is_primary"] = False
    
    record = {
        "id": record_id,
        "student_id": student_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[GUARDIANS][record_id] = record
    _log_activity(store, "created", "guardian", record_id,
                  f"Added guardian: {data.first_name} {data.last_name}")
    return record


def update_guardian(store: dict[str, Any], guardian_id: str, data: GuardianUpdate) -> Optional[dict]:
    record = store[GUARDIANS].get(guardian_id)
    if not record:
        return None
    
    if data.is_primary:
        for g in store[GUARDIANS].values():
            if g["student_id"] == record["student_id"] and g["id"] != guardian_id:
                g["is_primary"] = False
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    _log_activity(store, "updated", "guardian", guardian_id,
                  f"Updated guardian: {record['first_name']} {record['last_name']}")
    return record


def delete_guardian(store: dict[str, Any], guardian_id: str) -> bool:
    if guardian_id not in store[GUARDIANS]:
        return False
    
    guardian = store[GUARDIANS][guardian_id]
    del store[GUARDIANS][guardian_id]
    _log_activity(store, "deleted", "guardian", guardian_id,
                  f"Deleted guardian: {guardian['first_name']} {guardian['last_name']}")
    return True


# Class Functions
def create_class(store: dict[str, Any], data: ClassCreate) -> dict:
    # Check unique name + academic_year
    for c in store[CLASSES].values():
        if c["name"] == data.name and c["academic_year"] == data.academic_year:
            return {"error": "Class with this name and academic year already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "enrolled_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[CLASSES][record_id] = record
    _log_activity(store, "created", "class", record_id, f"Created class: {data.name}")
    return record


def get_class(store: dict[str, Any], class_id: str) -> Optional[dict]:
    record = store[CLASSES].get(class_id)
    if record:
        record["enrolled_count"] = _get_enrolled_count(store, class_id)
    return record


def get_classes(store: dict[str, Any], academic_year: str = None, grade_level: str = None,
                search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[CLASSES].values())
    
    if academic_year:
        items = [i for i in items if i.get("academic_year") == academic_year]
    
    if grade_level:
        items = [i for i in items if i.get("grade_level") == grade_level]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    for item in items:
        item["enrolled_count"] = _get_enrolled_count(store, item["id"])
    
    items.sort(key=lambda i: i.get("name") or "")
    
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


def update_class(store: dict[str, Any], class_id: str, data: ClassUpdate) -> Optional[dict]:
    record = store[CLASSES].get(class_id)
    if not record:
        return None
    
    enrolled_count = _get_enrolled_count(store, class_id)
    if data.capacity is not None and data.capacity < enrolled_count:
        return {"error": f"Capacity cannot be less than current enrolled count ({enrolled_count})"}
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["enrolled_count"] = enrolled_count
    
    _log_activity(store, "updated", "class", class_id, f"Updated class: {record['name']}")
    return record


def delete_class(store: dict[str, Any], class_id: str) -> Optional[bool]:
    if class_id not in store[CLASSES]:
        return None
    
    active_enrollments = [
        e for e in store[ENROLLMENTS].values()
        if e["class_id"] == class_id and e["status"] in ["Enrolled", "Active"]
    ]
    if active_enrollments:
        return {"error": "Cannot delete class with active enrollments"}
    
    cls = store[CLASSES][class_id]
    del store[CLASSES][class_id]
    _log_activity(store, "deleted", "class", class_id, f"Deleted class: {cls['name']}")
    return True


def get_class_roster(store: dict[str, Any], class_id: str, enrollment_status: str = None) -> List[dict]:
    enrollments = [e for e in store[ENROLLMENTS].values() if e["class_id"] == class_id]
    
    if enrollment_status:
        enrollments = [e for e in enrollments if e["status"] == enrollment_status]
    
    result = []
    for e in enrollments:
        student = store[STUDENTS].get(e["student_id"])
        if student:
            result.append({
                "id": e["id"],
                "student_id": e["student_id"],
                "student_name": f"{student['first_name']} {student['last_name']}",
                "student_id_number": student["student_id_number"],
                "class_id": e["class_id"],
                "status": e["status"],
                "enrollment_date": e["enrollment_date"]
            })
    
    return result


# Enrollment Functions
def create_enrollment(store: dict[str, Any], data: EnrollmentCreate) -> dict:
    if data.student_id not in store[STUDENTS]:
        return {"error": "Student not found"}
    
    if data.class_id not in store[CLASSES]:
        return {"error": "Class not found"}
    
    # Check for duplicate
    for e in store[ENROLLMENTS].values():
        if (e["student_id"] == data.student_id and 
            e["class_id"] == data.class_id and 
            e["academic_year"] == data.academic_year):
            return {"error": "Enrollment already exists for this student, class, and academic year"}
    
    cls = store[CLASSES][data.class_id]
    enrolled_count = _get_enrolled_count(store, data.class_id)
    if enrolled_count >= cls["capacity"]:
        return {"error": "Class is at full capacity"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "withdrawal_date": None,
        "created_at": now,
        "updated_at": now,
    }
    store[ENROLLMENTS][record_id] = record
    
    student = store[STUDENTS][data.student_id]
    _log_activity(store, "created", "enrollment", record_id,
                  f"Enrolled {student['first_name']} {student['last_name']} in {cls['name']}")
    return record


def get_enrollment(store: dict[str, Any], enrollment_id: str) -> Optional[dict]:
    return store[ENROLLMENTS].get(enrollment_id)


def get_enrollments(store: dict[str, Any], student_id: str = None, class_id: str = None,
                    academic_year: str = None, status: str = None,
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store[ENROLLMENTS].values())
    
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if class_id:
        items = [i for i in items if i.get("class_id") == class_id]
    
    if academic_year:
        items = [i for i in items if i.get("academic_year") == academic_year]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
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


def update_enrollment(store: dict[str, Any], enrollment_id: str, data: EnrollmentUpdate) -> Optional[dict]:
    record = store[ENROLLMENTS].get(enrollment_id)
    if not record:
        return None
    
    if data.class_id and data.class_id != record["class_id"]:
        if data.class_id not in store[CLASSES]:
            return {"error": "Class not found"}
        new_class = store[CLASSES][data.class_id]
        enrolled_count = _get_enrolled_count(store, data.class_id)
        if enrolled_count >= new_class["capacity"]:
            return {"error": "New class is at full capacity"}
    
    old_status = record.get("status")
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    if data.status and data.status in ["Transferred", "Graduated", "Inactive"]:
        if old_status not in ["Transferred", "Graduated", "Inactive"]:
            record["withdrawal_date"] = date.today()
    
    record["updated_at"] = datetime.utcnow()
    
    _log_activity(store, "updated", "enrollment", enrollment_id,
                  f"Updated enrollment status to {record['status']}")
    return record


def delete_enrollment(store: dict[str, Any], enrollment_id: str) -> bool:
    if enrollment_id not in store[ENROLLMENTS]:
        return False
    
    enrollment = store[ENROLLMENTS][enrollment_id]
    
    # Delete related attendance
    attendance_ids = [
        a["id"] for a in store[ATTENDANCE].values()
        if a["student_id"] == enrollment["student_id"] and a["class_id"] == enrollment["class_id"]
    ]
    for aid in attendance_ids:
        del store[ATTENDANCE][aid]
    
    del store[ENROLLMENTS][enrollment_id]
    _log_activity(store, "deleted", "enrollment", enrollment_id, "Deleted enrollment")
    return True


# Attendance Functions
def _is_student_enrolled_in_class(store: dict[str, Any], student_id: str, class_id: str) -> bool:
    for e in store[ENROLLMENTS].values():
        if e["student_id"] == student_id and e["class_id"] == class_id:
            if e["status"] in ["Enrolled", "Active"]:
                return True
    return False


def create_attendance(store: dict[str, Any], data: AttendanceCreate) -> dict:
    if data.student_id not in store[STUDENTS]:
        return {"error": "Student not found"}
    
    if data.class_id not in store[CLASSES]:
        return {"error": "Class not found"}
    
    if not _is_student_enrolled_in_class(store, data.student_id, data.class_id):
        return {"error": "Student is not enrolled in this class"}
    
    # Check for duplicate
    for a in store[ATTENDANCE].values():
        if (a["student_id"] == data.student_id and
            a["class_id"] == data.class_id and
            a["date"] == data.date):
            return {"error": "Attendance record already exists for this student, class, and date"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[ATTENDANCE][record_id] = record
    
    student = store[STUDENTS][data.student_id]
    _log_activity(store, "created", "attendance", record_id,
                  f"Recorded attendance for {student['first_name']} {student['last_name']}: {data.status}")
    return record


def bulk_create_attendance(store: dict[str, Any], data: BulkAttendanceCreate) -> dict:
    if data.class_id not in store[CLASSES]:
        return {"error": "Class not found"}
    
    records = []
    for rec in data.records:
        if rec.student_id not in store[STUDENTS]:
            return {"error": f"Student {rec.student_id} not found"}
        
        if not _is_student_enrolled_in_class(store, rec.student_id, data.class_id):
            student = store[STUDENTS][rec.student_id]
            return {"error": f"Student {student['first_name']} {student['last_name']} is not enrolled in this class"}
        
        # Check for existing and upsert
        existing = None
        for a in store[ATTENDANCE].values():
            if (a["student_id"] == rec.student_id and
                a["class_id"] == data.class_id and
                a["date"] == data.date):
                existing = a
                break
        
        now = datetime.utcnow()
        if existing:
            existing["status"] = rec.status
            existing["notes"] = rec.notes
            existing["recorded_by"] = data.recorded_by
            existing["updated_at"] = now
            records.append(existing)
        else:
            record_id = str(uuid.uuid4())
            record = {
                "id": record_id,
                "student_id": rec.student_id,
                "class_id": data.class_id,
                "date": data.date,
                "status": rec.status,
                "notes": rec.notes,
                "recorded_by": data.recorded_by,
                "created_at": now,
                "updated_at": now,
            }
            store[ATTENDANCE][record_id] = record
            records.append(record)
    
    _log_activity(store, "created", "attendance", data.class_id,
                  f"Bulk attendance recorded for {len(records)} students")
    
    return {
        "created_count": len(records),
        "records": records
    }


def list_attendance(store: dict[str, Any], class_id: str = None, student_id: str = None,
                    date_filter: date = None, date_from: date = None, date_to: date = None,
                    status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[ATTENDANCE].values())
    
    if class_id:
        items = [i for i in items if i.get("class_id") == class_id]
    
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if date_filter:
        items = [i for i in items if i.get("date") == date_filter]
    
    if date_from:
        items = [i for i in items if i.get("date") and i["date"] >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("date") and i["date"] <= date_to]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: (i.get("date") or date.min, i.get("created_at") or datetime.min), reverse=True)
    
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


def update_attendance(store: dict[str, Any], attendance_id: str, data: AttendanceUpdate) -> Optional[dict]:
    record = store[ATTENDANCE].get(attendance_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    _log_activity(store, "updated", "attendance", attendance_id,
                  f"Updated attendance record to {record['status']}")
    return record


def delete_attendance(store: dict[str, Any], attendance_id: str) -> bool:
    if attendance_id not in store[ATTENDANCE]:
        return False
    
    del store[ATTENDANCE][attendance_id]
    _log_activity(store, "deleted", "attendance", attendance_id, "Deleted attendance record")
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any], date_filter: date = None) -> dict:
    today = date_filter or date.today()
    
    students = list(store[STUDENTS].values())
    total_students = len(students)
    active_students = sum(1 for s in students if s.get("enrollment_status") == "Active")
    
    classes = list(store[CLASSES].values())
    total_classes = sum(1 for c in classes if c.get("is_active"))
    
    enrollments = list(store[ENROLLMENTS].values())
    pending_enrollments = sum(1 for e in enrollments if e.get("status") == "Prospective")
    
    attendance_today = [a for a in store[ATTENDANCE].values() if a.get("date") == today]
    total_attendance = len(attendance_today)
    present_count = sum(1 for a in attendance_today if a.get("status") in ["Present", "Late"])
    absent_today = sum(1 for a in attendance_today if a.get("status") == "Absent")
    late_today = sum(1 for a in attendance_today if a.get("status") == "Late")
    
    attendance_rate = (present_count / total_attendance * 100) if total_attendance > 0 else 0.0
    
    return {
        "total_students": total_students,
        "active_students": active_students,
        "total_classes": total_classes,
        "todays_attendance_rate": round(attendance_rate, 2),
        "absent_today": absent_today,
        "late_today": late_today,
        "pending_enrollments": pending_enrollments
    }


def get_attendance_summary(store: dict[str, Any], date_filter: date = None, class_id: str = None) -> List[dict]:
    today = date_filter or date.today()
    
    classes = list(store[CLASSES].values())
    if class_id:
        classes = [c for c in classes if c["id"] == class_id]
    
    result = []
    for cls in classes:
        enrolled_students = [
            e["student_id"] for e in store[ENROLLMENTS].values()
            if e["class_id"] == cls["id"] and e["status"] in ["Enrolled", "Active"]
        ]
        total_students = len(enrolled_students)
        
        attendance_records = [
            a for a in store[ATTENDANCE].values()
            if a["class_id"] == cls["id"] and a["date"] == today
        ]
        
        present_count = sum(1 for a in attendance_records if a["status"] == "Present")
        absent_count = sum(1 for a in attendance_records if a["status"] == "Absent")
        late_count = sum(1 for a in attendance_records if a["status"] == "Late")
        leave_count = sum(1 for a in attendance_records if a["status"] == "Leave")
        
        attendance_rate = 0.0
        if total_students > 0:
            attendance_rate = ((present_count + late_count) / total_students) * 100
        
        result.append({
            "class_id": cls["id"],
            "class_name": cls["name"],
            "total_students": total_students,
            "present_count": present_count,
            "absent_count": absent_count,
            "late_count": late_count,
            "leave_count": leave_count,
            "attendance_rate": round(attendance_rate, 2)
        })
    
    return result


def get_recent_activity(store: dict[str, Any], limit: int = 10) -> List[dict]:
    activities = list(store[ACTIVITY_LOGS].values())
    activities.sort(key=lambda a: a.get("created_at") or datetime.min, reverse=True)
    return activities[:limit]


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[STUDENTS]:
        return
    
    today = date.today()
    
    # Create students
    student1_id = str(uuid.uuid4())
    student2_id = str(uuid.uuid4())
    student3_id = str(uuid.uuid4())
    student4_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    store[STUDENTS][student1_id] = {
        "id": student1_id,
        "student_id_number": "STU-00001",
        "first_name": "Emma",
        "last_name": "Johnson",
        "date_of_birth": date(2015, 3, 15),
        "gender": "Female",
        "email": "emma.johnson@school.edu",
        "phone": "555-0101",
        "address": "123 Oak Street, Springfield",
        "enrollment_status": "Active",
        "grade_level": "Grade 3",
        "notes": "Excellent student, participates actively in class",
        "created_at": now,
        "updated_at": now
    }
    
    store[STUDENTS][student2_id] = {
        "id": student2_id,
        "student_id_number": "STU-00002",
        "first_name": "Liam",
        "last_name": "Williams",
        "date_of_birth": date(2014, 7, 22),
        "gender": "Male",
        "email": "liam.williams@school.edu",
        "phone": "555-0102",
        "address": "456 Maple Avenue, Springfield",
        "enrollment_status": "Active",
        "grade_level": "Grade 4",
        "notes": None,
        "created_at": now,
        "updated_at": now
    }
    
    store[STUDENTS][student3_id] = {
        "id": student3_id,
        "student_id_number": "STU-00003",
        "first_name": "Sophia",
        "last_name": "Brown",
        "date_of_birth": date(2015, 11, 8),
        "gender": "Female",
        "email": None,
        "phone": "555-0103",
        "address": "789 Pine Road, Springfield",
        "enrollment_status": "Active",
        "grade_level": "Grade 3",
        "notes": "New student, transferred from Lincoln Elementary",
        "created_at": now,
        "updated_at": now
    }
    
    store[STUDENTS][student4_id] = {
        "id": student4_id,
        "student_id_number": "STU-00004",
        "first_name": "Noah",
        "last_name": "Davis",
        "date_of_birth": date(2016, 5, 30),
        "gender": "Male",
        "email": None,
        "phone": "555-0104",
        "address": "321 Elm Street, Springfield",
        "enrollment_status": "Prospective",
        "grade_level": "Grade 2",
        "notes": "Pending enrollment for next semester",
        "created_at": now,
        "updated_at": now
    }
    
    # Create guardians
    guardian1_id = str(uuid.uuid4())
    guardian2_id = str(uuid.uuid4())
    guardian3_id = str(uuid.uuid4())
    
    store[GUARDIANS][guardian1_id] = {
        "id": guardian1_id,
        "student_id": student1_id,
        "first_name": "Michael",
        "last_name": "Johnson",
        "relationship": "Father",
        "email": "michael.johnson@email.com",
        "phone": "555-1001",
        "is_primary": True,
        "is_emergency_contact": True,
        "created_at": now,
        "updated_at": now
    }
    
    store[GUARDIANS][guardian2_id] = {
        "id": guardian2_id,
        "student_id": student1_id,
        "first_name": "Sarah",
        "last_name": "Johnson",
        "relationship": "Mother",
        "email": "sarah.johnson@email.com",
        "phone": "555-1002",
        "is_primary": False,
        "is_emergency_contact": True,
        "created_at": now,
        "updated_at": now
    }
    
    store[GUARDIANS][guardian3_id] = {
        "id": guardian3_id,
        "student_id": student2_id,
        "first_name": "Jennifer",
        "last_name": "Williams",
        "relationship": "Mother",
        "email": "jennifer.williams@email.com",
        "phone": "555-1003",
        "is_primary": True,
        "is_emergency_contact": True,
        "created_at": now,
        "updated_at": now
    }
    
    # Create classes
    class1_id = str(uuid.uuid4())
    class2_id = str(uuid.uuid4())
    class3_id = str(uuid.uuid4())
    
    store[CLASSES][class1_id] = {
        "id": class1_id,
        "name": "Math 3A",
        "grade_level": "Grade 3",
        "academic_year": "2024-2025",
        "teacher_name": "Mrs. Anderson",
        "room_number": "101",
        "capacity": 25,
        "is_active": True,
        "enrolled_count": 0,
        "created_at": now,
        "updated_at": now
    }
    
    store[CLASSES][class2_id] = {
        "id": class2_id,
        "name": "Science 4B",
        "grade_level": "Grade 4",
        "academic_year": "2024-2025",
        "teacher_name": "Mr. Thompson",
        "room_number": "205",
        "capacity": 30,
        "is_active": True,
        "enrolled_count": 0,
        "created_at": now,
        "updated_at": now
    }
    
    store[CLASSES][class3_id] = {
        "id": class3_id,
        "name": "English 3B",
        "grade_level": "Grade 3",
        "academic_year": "2024-2025",
        "teacher_name": "Ms. Garcia",
        "room_number": "102",
        "capacity": 25,
        "is_active": True,
        "enrolled_count": 0,
        "created_at": now,
        "updated_at": now
    }
    
    # Create enrollments
    enrollment1_id = str(uuid.uuid4())
    enrollment2_id = str(uuid.uuid4())
    enrollment3_id = str(uuid.uuid4())
    enrollment4_id = str(uuid.uuid4())
    
    store[ENROLLMENTS][enrollment1_id] = {
        "id": enrollment1_id,
        "student_id": student1_id,
        "class_id": class1_id,
        "academic_year": "2024-2025",
        "status": "Active",
        "enrollment_date": today - timedelta(days=60),
        "withdrawal_date": None,
        "notes": None,
        "created_at": now,
        "updated_at": now
    }
    
    store[ENROLLMENTS][enrollment2_id] = {
        "id": enrollment2_id,
        "student_id": student1_id,
        "class_id": class3_id,
        "academic_year": "2024-2025",
        "status": "Active",
        "enrollment_date": today - timedelta(days=60),
        "withdrawal_date": None,
        "notes": None,
        "created_at": now,
        "updated_at": now
    }
    
    store[ENROLLMENTS][enrollment3_id] = {
        "id": enrollment3_id,
        "student_id": student2_id,
        "class_id": class2_id,
        "academic_year": "2024-2025",
        "status": "Active",
        "enrollment_date": today - timedelta(days=45),
        "withdrawal_date": None,
        "notes": None,
        "created_at": now,
        "updated_at": now
    }
    
    store[ENROLLMENTS][enrollment4_id] = {
        "id": enrollment4_id,
        "student_id": student3_id,
        "class_id": class1_id,
        "academic_year": "2024-2025",
        "status": "Active",
        "enrollment_date": today - timedelta(days=30),
        "withdrawal_date": None,
        "notes": "Late enrollment",
        "created_at": now,
        "updated_at": now
    }
    
    # Create attendance records
    attendance1_id = str(uuid.uuid4())
    attendance2_id = str(uuid.uuid4())
    attendance3_id = str(uuid.uuid4())
    attendance4_id = str(uuid.uuid4())
    
    store[ATTENDANCE][attendance1_id] = {
        "id": attendance1_id,
        "student_id": student1_id,
        "class_id": class1_id,
        "date": today,
        "status": "Present",
        "notes": None,
        "recorded_by": "Mrs. Anderson",
        "created_at": now,
        "updated_at": now
    }
    
    store[ATTENDANCE][attendance2_id] = {
        "id": attendance2_id,
        "student_id": student2_id,
        "class_id": class2_id,
        "date": today,
        "status": "Late",
        "notes": "Arrived 10 minutes late",
        "recorded_by": "Mr. Thompson",
        "created_at": now,
        "updated_at": now
    }
    
    store[ATTENDANCE][attendance3_id] = {
        "id": attendance3_id,
        "student_id": student3_id,
        "class_id": class1_id,
        "date": today,
        "status": "Absent",
        "notes": "Parent called in sick",
        "recorded_by": "Mrs. Anderson",
        "created_at": now,
        "updated_at": now
    }
    
    store[ATTENDANCE][attendance4_id] = {
        "id": attendance4_id,
        "student_id": student1_id,
        "class_id": class1_id,
        "date": today - timedelta(days=1),
        "status": "Present",
        "notes": None,
        "recorded_by": "Mrs. Anderson",
        "created_at": now,
        "updated_at": now
    }
    
    # Create activity logs
    activity1_id = str(uuid.uuid4())
    activity2_id = str(uuid.uuid4())
    activity3_id = str(uuid.uuid4())
    
    store[ACTIVITY_LOGS][activity1_id] = {
        "id": activity1_id,
        "action": "created",
        "entity_type": "student",
        "entity_id": student1_id,
        "description": "Created student: Emma Johnson",
        "performed_by": "System",
        "created_at": now - timedelta(hours=2)
    }
    
    store[ACTIVITY_LOGS][activity2_id] = {
        "id": activity2_id,
        "action": "created",
        "entity_type": "enrollment",
        "entity_id": enrollment1_id,
        "description": "Enrolled Emma Johnson in Math 3A",
        "performed_by": "System",
        "created_at": now - timedelta(hours=1)
    }
    
    store[ACTIVITY_LOGS][activity3_id] = {
        "id": activity3_id,
        "action": "created",
        "entity_type": "attendance",
        "entity_id": attendance1_id,
        "description": "Recorded attendance for Emma Johnson: Present",
        "performed_by": "Mrs. Anderson",
        "created_at": now
    }