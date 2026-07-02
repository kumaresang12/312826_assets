import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from src.schemas import (
    StudentRequest, StudentUpdate,
    ClassRequest, ClassUpdate,
    AttendanceRecordRequest, AttendanceRecordUpdate,
    AlertRequest, AlertUpdate,
    LeaveRequestRequest, LeaveRequestUpdate,
    BulkAttendanceRecord
)
from src.database import get_store

# Collection constants
STUDENTS_COLLECTION = "students"
CLASSES_COLLECTION = "classes"
ATTENDANCE_RECORDS_COLLECTION = "attendance_records"
ALERTS_COLLECTION = "alerts"
LEAVE_REQUESTS_COLLECTION = "leave_requests"
USERS_COLLECTION = "users"

# Auto-increment helpers
def _next_student_number(store: dict[str, Any]) -> str:
    count = len(store[STUDENTS_COLLECTION])
    return f"STU-{count + 1:04d}"

def _next_class_number(store: dict[str, Any]) -> str:
    count = len(store[CLASSES_COLLECTION])
    return f"CLS-{count + 1:04d}"

def _next_alert_number(store: dict[str, Any]) -> str:
    count = len(store[ALERTS_COLLECTION])
    return f"ALT-{count + 1:04d}"

def _next_request_number(store: dict[str, Any]) -> str:
    count = len(store[LEAVE_REQUESTS_COLLECTION])
    return f"LRQ-{count + 1:04d}"

# Student functions
def create_student(store: dict[str, Any], data: StudentRequest) -> dict:
    # Check email uniqueness
    for student in store[STUDENTS_COLLECTION].values():
        if student["email"] == data.email:
            raise ValueError("Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_number": _next_student_number(store),
        **data.model_dump(),
        "attendance_rate": 0.0,
        "created_at": now,
        "updated_at": now,
    }
    store[STUDENTS_COLLECTION][record_id] = record
    return record

def get_students(store: dict[str, Any], search: str = None, status: str = None, program: str = None,
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[STUDENTS_COLLECTION].values())

    # Calculate attendance rates
    for item in items:
        item["attendance_rate"] = _calculate_attendance_rate(store, item["id"])

    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("first_name", "").lower() or
            search_lower in i.get("last_name", "").lower() or
            search_lower in i.get("email", "").lower()
        )]

    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]

    # Program filter
    if program:
        items = [i for i in items if i.get("program") == program]

    # Sort by last name, first name
    items.sort(key=lambda i: (i.get("last_name", ""), i.get("first_name", "")))

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "results": paginated,
        "count": total,
        "next": None,
        "previous": None
    }

def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    student = store[STUDENTS_COLLECTION].get(student_id)
    if student:
        student = student.copy()
        student["attendance_rate"] = _calculate_attendance_rate(store, student_id)
    return student

def update_student(store: dict[str, Any], student_id: str, data: StudentRequest) -> Optional[dict]:
    record = store[STUDENTS_COLLECTION].get(student_id)
    if not record:
        return None
    
    # Check email uniqueness if email is being changed
    if data.email != record["email"]:
        for other_student in store[STUDENTS_COLLECTION].values():
            if other_student["id"] != student_id and other_student["email"] == data.email:
                raise ValueError("Email already exists")
    
    # Update all fields except immutable ones
    update_data = data.model_dump()
    for field, value in update_data.items():
        if field not in ["student_number", "created_at"]:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["attendance_rate"] = _calculate_attendance_rate(store, student_id)
    return record

def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store[STUDENTS_COLLECTION]:
        return False
    # Soft delete by setting status to inactive
    store[STUDENTS_COLLECTION][student_id]["status"] = "inactive"
    store[STUDENTS_COLLECTION][student_id]["updated_at"] = datetime.utcnow()
    return True

def _calculate_attendance_rate(store: dict[str, Any], student_id: str) -> float:
    records = [r for r in store[ATTENDANCE_RECORDS_COLLECTION].values() if r["student_id"] == student_id]
    if not records:
        return 0.0
    
    present_count = sum(1 for r in records if r["status"] in ["present", "late"])
    return round((present_count / len(records)) * 100, 2)

# Class functions
def create_class(store: dict[str, Any], data: ClassRequest) -> dict:
    # Validate instructor exists
    if not store[USERS_COLLECTION].get(data.instructor_id):
        raise ValueError("Instructor not found")
    
    # Validate time constraints
    if data.end_time <= data.start_time:
        raise ValueError("End time must be after start time")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "class_number": _next_class_number(store),
        **data.model_dump(),
        "enrolled_count": 0,
        "attendance_taken": False,
        "created_at": now,
        "updated_at": now,
    }
    store[CLASSES_COLLECTION][record_id] = record
    
    # Add instructor name
    instructor = store[USERS_COLLECTION].get(data.instructor_id)
    if instructor:
        record["instructor_name"] = f"{instructor['first_name']} {instructor['last_name']}"
    
    return record

def get_classes(store: dict[str, Any], search: str = None, instructor_id: str = None, program: str = None,
               date_from: str = None, date_to: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[CLASSES_COLLECTION].values())

    # Add computed fields
    for item in items:
        item["enrolled_count"] = len([r for r in store[ATTENDANCE_RECORDS_COLLECTION].values() if r["class_id"] == item["id"]])
        item["attendance_taken"] = any(r["class_id"] == item["id"] for r in store[ATTENDANCE_RECORDS_COLLECTION].values())
        
        # Add instructor name
        instructor = store[USERS_COLLECTION].get(item["instructor_id"])
        if instructor:
            item["instructor_name"] = f"{instructor['first_name']} {instructor['last_name']}"

    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]

    # Instructor filter
    if instructor_id:
        items = [i for i in items if i.get("instructor_id") == instructor_id]

    # Program filter
    if program:
        items = [i for i in items if i.get("program") == program]

    # Date range filter
    if date_from:
        date_from_obj = datetime.strptime(date_from, "%Y-%m-%d").date()
        items = [i for i in items if i.get("date") and i["date"] >= date_from_obj]
    
    if date_to:
        date_to_obj = datetime.strptime(date_to, "%Y-%m-%d").date()
        items = [i for i in items if i.get("date") and i["date"] <= date_to_obj]

    # Sort by date, start_time
    items.sort(key=lambda i: (i.get("date", date.min), i.get("start_time", "")))

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "results": paginated,
        "count": total,
        "next": None,
        "previous": None
    }

def get_class(store: dict[str, Any], class_id: str) -> Optional[dict]:
    class_obj = store[CLASSES_COLLECTION].get(class_id)
    if class_obj:
        class_obj = class_obj.copy()
        class_obj["enrolled_count"] = len([r for r in store[ATTENDANCE_RECORDS_COLLECTION].values() if r["class_id"] == class_id])
        class_obj["attendance_taken"] = any(r["class_id"] == class_id for r in store[ATTENDANCE_RECORDS_COLLECTION].values())
        
        # Add instructor name
        instructor = store[USERS_COLLECTION].get(class_obj["instructor_id"])
        if instructor:
            class_obj["instructor_name"] = f"{instructor['first_name']} {instructor['last_name']}"
    
    return class_obj

def update_class(store: dict[str, Any], class_id: str, data: ClassRequest) -> Optional[dict]:
    record = store[CLASSES_COLLECTION].get(class_id)
    if not record:
        return None
    
    # Validate instructor exists
    if not store[USERS_COLLECTION].get(data.instructor_id):
        raise ValueError("Instructor not found")
    
    # Validate time constraints
    if data.end_time <= data.start_time:
        raise ValueError("End time must be after start time")
    
    # Update all fields except immutable ones
    update_data = data.model_dump()
    for field, value in update_data.items():
        if field not in ["class_number", "created_at"]:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Update instructor name
    instructor = store[USERS_COLLECTION].get(data.instructor_id)
    if instructor:
        record["instructor_name"] = f"{instructor['first_name']} {instructor['last_name']}"
    
    return record

def delete_class(store: dict[str, Any], class_id: str) -> bool:
    if class_id not in store[CLASSES_COLLECTION]:
        return False
    
    # Delete associated attendance records
    to_delete = [r_id for r_id, r in store[ATTENDANCE_RECORDS_COLLECTION].items() if r["class_id"] == class_id]
    for r_id in to_delete:
        del store[ATTENDANCE_RECORDS_COLLECTION][r_id]
    
    del store[CLASSES_COLLECTION][class_id]
    return True

# Attendance Record functions
def create_attendance_record(store: dict[str, Any], data: AttendanceRecordRequest) -> dict:
    # Validate student and class exist
    if not store[STUDENTS_COLLECTION].get(data.student_id):
        raise ValueError("Student not found")
    if not store[CLASSES_COLLECTION].get(data.class_id):
        raise ValueError("Class not found")
    
    # Check for duplicate (student_id, class_id)
    for record in store[ATTENDANCE_RECORDS_COLLECTION].values():
        if record["student_id"] == data.student_id and record["class_id"] == data.class_id:
            raise ValueError("Attendance record already exists for this student in this class")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "recorded_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store[ATTENDANCE_RECORDS_COLLECTION][record_id] = record
    
    # Add student and class names
    student = store[STUDENTS_COLLECTION].get(data.student_id)
    if student:
        record["student_name"] = f"{student['first_name']} {student['last_name']}"
    
    class_obj = store[CLASSES_COLLECTION].get(data.class_id)
    if class_obj:
        record["class_name"] = class_obj["name"]
    
    return record

def bulk_create_attendance(store: dict[str, Any], class_id: str, records: List[BulkAttendanceRecord]) -> dict:
    # Validate class exists
    if not store[CLASSES_COLLECTION].get(class_id):
        raise ValueError("Class not found")
    
    created_records = []
    for record_data in records:
        # Validate student exists
        if not store[STUDENTS_COLLECTION].get(record_data.student_id):
            continue
        
        # Check for duplicate
        duplicate = any(
            r["student_id"] == record_data.student_id and r["class_id"] == class_id
            for r in store[ATTENDANCE_RECORDS_COLLECTION].values()
        )
        if duplicate:
            continue
        
        record_id = str(uuid.uuid4())
        now = datetime.utcnow()
        record = {
            "id": record_id,
            "student_id": record_data.student_id,
            "class_id": class_id,
            "status": record_data.status,
            "notes": record_data.notes,
            "recorded_at": now,
            "method": "manual",
            "created_at": now,
            "updated_at": now,
        }
        
        # Add student and class names
        student = store[STUDENTS_COLLECTION].get(record_data.student_id)
        if student:
            record["student_name"] = f"{student['first_name']} {student['last_name']}"
        
        class_obj = store[CLASSES_COLLECTION].get(class_id)
        if class_obj:
            record["class_name"] = class_obj["name"]
        
        store[ATTENDANCE_RECORDS_COLLECTION][record_id] = record
        created_records.append(record)
    
    return {
        "created_count": len(created_records),
        "records": created_records
    }

def get_attendance_records(store: dict[str, Any], student_id: str = None, class_id: str = None, status: str = None,
                          date_from: str = None, date_to: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[ATTENDANCE_RECORDS_COLLECTION].values())

    # Add student and class names
    for item in items:
        student = store[STUDENTS_COLLECTION].get(item["student_id"])
        if student:
            item["student_name"] = f"{student['first_name']} {student['last_name']}"
        
        class_obj = store[CLASSES_COLLECTION].get(item["class_id"])
        if class_obj:
            item["class_name"] = class_obj["name"]

    # Filters
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if class_id:
        items = [i for i in items if i.get("class_id") == class_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if date_from:
        date_from_obj = datetime.strptime(date_from, "%Y-%m-%d")
        items = [i for i in items if i.get("recorded_at") and i["recorded_at"] >= date_from_obj]
    
    if date_to:
        date_to_obj = datetime.strptime(date_to, "%Y-%m-%d") + timedelta(days=1)
        items = [i for i in items if i.get("recorded_at") and i["recorded_at"] < date_to_obj]

    # Sort by recorded_at desc
    items.sort(key=lambda i: i.get("recorded_at", datetime.min), reverse=True)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "results": paginated,
        "count": total,
        "next": None,
        "previous": None
    }

def get_attendance_record(store: dict[str, Any], record_id: str) -> Optional[dict]:
    record = store[ATTENDANCE_RECORDS_COLLECTION].get(record_id)
    if record:
        record = record.copy()
        # Add student and class names
        student = store[STUDENTS_COLLECTION].get(record["student_id"])
        if student:
            record["student_name"] = f"{student['first_name']} {student['last_name']}"
        
        class_obj = store[CLASSES_COLLECTION].get(record["class_id"])
        if class_obj:
            record["class_name"] = class_obj["name"]
    
    return record

def update_attendance_record(store: dict[str, Any], record_id: str, data: AttendanceRecordRequest) -> Optional[dict]:
    record = store[ATTENDANCE_RECORDS_COLLECTION].get(record_id)
    if not record:
        return None
    
    # Update fields except immutable ones
    update_data = data.model_dump()
    for field, value in update_data.items():
        if field not in ["student_id", "class_id", "created_at"]:
            record[field] = value
    
    record["recorded_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    
    # Update student and class names
    student = store[STUDENTS_COLLECTION].get(record["student_id"])
    if student:
        record["student_name"] = f"{student['first_name']} {student['last_name']}"
    
    class_obj = store[CLASSES_COLLECTION].get(record["class_id"])
    if class_obj:
        record["class_name"] = class_obj["name"]
    
    return record

def delete_attendance_record(store: dict[str, Any], record_id: str) -> bool:
    if record_id not in store[ATTENDANCE_RECORDS_COLLECTION]:
        return False
    del store[ATTENDANCE_RECORDS_COLLECTION][record_id]
    return True

# Alert functions
def create_alert(store: dict[str, Any], data: AlertRequest) -> dict:
    # Validate student exists
    if not store[STUDENTS_COLLECTION].get(data.student_id):
        raise ValueError("Student not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "alert_number": _next_alert_number(store),
        **data.model_dump(),
        "triggered_at": now,
        "resolved_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[ALERTS_COLLECTION][record_id] = record
    
    # Add student name
    student = store[STUDENTS_COLLECTION].get(data.student_id)
    if student:
        record["student_name"] = f"{student['first_name']} {student['last_name']}"
    
    # Add assigned_to name
    if data.assigned_to:
        user = store[USERS_COLLECTION].get(data.assigned_to)
        if user:
            record["assigned_to_name"] = f"{user['first_name']} {user['last_name']}"
    
    return record

def get_alerts(store: dict[str, Any], status: str = None, priority: str = None, rule_type: str = None,
              student_id: str = None, assigned_to: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[ALERTS_COLLECTION].values())

    # Add student and assigned_to names
    for item in items:
        student = store[STUDENTS_COLLECTION].get(item["student_id"])
        if student:
            item["student_name"] = f"{student['first_name']} {student['last_name']}"
        
        if item.get("assigned_to"):
            user = store[USERS_COLLECTION].get(item["assigned_to"])
            if user:
                item["assigned_to_name"] = f"{user['first_name']} {user['last_name']}"

    # Filters
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    if rule_type:
        items = [i for i in items if i.get("rule_type") == rule_type]
    
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if assigned_to:
        items = [i for i in items if i.get("assigned_to") == assigned_to]

    # Sort by triggered_at desc
    items.sort(key=lambda i: i.get("triggered_at", datetime.min), reverse=True)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "results": paginated,
        "count": total,
        "next": None,
        "previous": None
    }

def get_alert(store: dict[str, Any], alert_id: str) -> Optional[dict]:
    alert = store[ALERTS_COLLECTION].get(alert_id)
    if alert:
        alert = alert.copy()
        # Add student and assigned_to names
        student = store[STUDENTS_COLLECTION].get(alert["student_id"])
        if student:
            alert["student_name"] = f"{student['first_name']} {student['last_name']}"
        
        if alert.get("assigned_to"):
            user = store[USERS_COLLECTION].get(alert["assigned_to"])
            if user:
                alert["assigned_to_name"] = f"{user['first_name']} {user['last_name']}"
    
    return alert

def update_alert(store: dict[str, Any], alert_id: str, data: AlertRequest) -> Optional[dict]:
    record = store[ALERTS_COLLECTION].get(alert_id)
    if not record:
        return None
    
    # Update fields except immutable ones
    update_data = data.model_dump()
    old_status = record.get("status")
    
    for field, value in update_data.items():
        if field not in ["alert_number", "student_id", "triggered_at", "created_at"]:
            record[field] = value
    
    # Set resolved_at when status changes to resolved
    if old_status != "resolved" and record.get("status") == "resolved":
        record["resolved_at"] = datetime.utcnow()
    
    record["updated_at"] = datetime.utcnow()
    
    # Update student and assigned_to names
    student = store[STUDENTS_COLLECTION].get(record["student_id"])
    if student:
        record["student_name"] = f"{student['first_name']} {student['last_name']}"
    
    if record.get("assigned_to"):
        user = store[USERS_COLLECTION].get(record["assigned_to"])
        if user:
            record["assigned_to_name"] = f"{user['first_name']} {user['last_name']}"
    
    return record

# Leave Request functions
def create_leave_request(store: dict[str, Any], data: LeaveRequestRequest) -> dict:
    # Validate student exists
    if not store[STUDENTS_COLLECTION].get(data.student_id):
        raise ValueError("Student not found")
    
    # Validate date range
    if data.end_date < data.start_date:
        raise ValueError("End date must be >= start date")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    days_requested = (data.end_date - data.start_date).days + 1
    
    record = {
        "id": record_id,
        "request_number": _next_request_number(store),
        **data.model_dump(),
        "status": "pending",
        "reviewed_by": None,
        "reviewed_at": None,
        "reviewer_notes": None,
        "days_requested": days_requested,
        "created_at": now,
        "updated_at": now,
    }
    store[LEAVE_REQUESTS_COLLECTION][record_id] = record
    
    # Add student name
    student = store[STUDENTS_COLLECTION].get(data.student_id)
    if student:
        record["student_name"] = f"{student['first_name']} {student['last_name']}"
    
    return record

def get_leave_requests(store: dict[str, Any], student_id: str = None, status: str = None,
                      date_from: str = None, date_to: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[LEAVE_REQUESTS_COLLECTION].values())

    # Add student and reviewer names
    for item in items:
        student = store[STUDENTS_COLLECTION].get(item["student_id"])
        if student:
            item["student_name"] = f"{student['first_name']} {student['last_name']}"
        
        if item.get("reviewed_by"):
            user = store[USERS_COLLECTION].get(item["reviewed_by"])
            if user:
                item["reviewed_by_name"] = f"{user['first_name']} {user['last_name']}"

    # Filters
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if date_from:
        date_from_obj = datetime.strptime(date_from, "%Y-%m-%d").date()
        items = [i for i in items if i.get("start_date") and i["start_date"] >= date_from_obj]
    
    if date_to:
        date_to_obj = datetime.strptime(date_to, "%Y-%m-%d").date()
        items = [i for i in items if i.get("end_date") and i["end_date"] <= date_to_obj]

    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "results": paginated,
        "count": total,
        "next": None,
        "previous": None
    }

def get_leave_request(store: dict[str, Any], request_id: str) -> Optional[dict]:
    leave_request = store[LEAVE_REQUESTS_COLLECTION].get(request_id)
    if leave_request:
        leave_request = leave_request.copy()
        # Add student and reviewer names
        student = store[STUDENTS_COLLECTION].get(leave_request["student_id"])
        if student:
            leave_request["student_name"] = f"{student['first_name']} {student['last_name']}"
        
        if leave_request.get("reviewed_by"):
            user = store[USERS_COLLECTION].get(leave_request["reviewed_by"])
            if user:
                leave_request["reviewed_by_name"] = f"{user['first_name']} {user['last_name']}"
    
    return leave_request

def update_leave_request_status(store: dict[str, Any], request_id: str, data: LeaveRequestUpdate) -> Optional[dict]:
    record = store[LEAVE_REQUESTS_COLLECTION].get(request_id)
    if not record:
        return None
    
    old_status = record.get("status")
    record["status"] = data.status
    if data.reviewer_notes:
        record["reviewer_notes"] = data.reviewer_notes
    
    # Set reviewed_at and reviewed_by when status changes from pending
    if old_status == "pending" and data.status != "pending":
        record["reviewed_at"] = datetime.utcnow()
        # In a real app, this would be the current user ID
        record["reviewed_by"] = "admin-user-id"
    
    record["updated_at"] = datetime.utcnow()
    
    # Update student and reviewer names
    student = store[STUDENTS_COLLECTION].get(record["student_id"])
    if student:
        record["student_name"] = f"{student['first_name']} {student['last_name']}"
    
    if record.get("reviewed_by"):
        user = store[USERS_COLLECTION].get(record["reviewed_by"])
        if user:
            record["reviewed_by_name"] = f"{user['first_name']} {user['last_name']}"
    
    return record

# Dashboard and Reports
def get_dashboard_stats(store: dict[str, Any], date_from: str = None, date_to: str = None, program: str = None) -> dict:
    students = list(store[STUDENTS_COLLECTION].values())
    attendance_records = list(store[ATTENDANCE_RECORDS_COLLECTION].values())
    alerts = list(store[ALERTS_COLLECTION].values())
    classes = list(store[CLASSES_COLLECTION].values())

    # Filter by program if specified
    if program:
        students = [s for s in students if s.get("program") == program]
        classes = [c for c in classes if c.get("program") == program]

    # Filter attendance records by date range
    filtered_attendance = attendance_records
    if date_from:
        date_from_obj = datetime.strptime(date_from, "%Y-%m-%d")
        filtered_attendance = [r for r in filtered_attendance if r.get("recorded_at") and r["recorded_at"] >= date_from_obj]
    if date_to:
        date_to_obj = datetime.strptime(date_to, "%Y-%m-%d") + timedelta(days=1)
        filtered_attendance = [r for r in filtered_attendance if r.get("recorded_at") and r["recorded_at"] < date_to_obj]

    total_students = len(students)
    active_students = len([s for s in students if s.get("status") == "active"])
    
    # Calculate attendance rate
    if filtered_attendance:
        present_count = sum(1 for r in filtered_attendance if r.get("status") in ["present", "late"])
        attendance_rate = (present_count / len(filtered_attendance)) * 100
    else:
        attendance_rate = 0.0

    active_alerts = len([a for a in alerts if a.get("status") == "active"])
    
    # Classes today
    today = date.today()
    classes_today = len([c for c in classes if c.get("date") == today])
    
    chronic_absenteeism_count = len([a for a in alerts if a.get("rule_type") == "chronic_absenteeism" and a.get("status") == "active"])
    certification_risk_count = len([a for a in alerts if a.get("rule_type") == "certification_risk" and a.get("status") == "active"])
    
    # Compliance rate (percentage of students without active alerts)
    students_with_alerts = set(a["student_id"] for a in alerts if a.get("status") == "active")
    compliant_students = active_students - len(students_with_alerts)
    compliance_rate = (compliant_students / active_students * 100) if active_students > 0 else 100.0
    
    # Average daily attendance
    average_daily_attendance = attendance_rate

    return {
        "total_students": total_students,
        "active_students": active_students,
        "attendance_rate": round(attendance_rate, 2),
        "active_alerts": active_alerts,
        "classes_today": classes_today,
        "chronic_absenteeism_count": chronic_absenteeism_count,
        "certification_risk_count": certification_risk_count,
        "compliance_rate": round(compliance_rate, 2),
        "average_daily_attendance": round(average_daily_attendance, 2)
    }

def generate_attendance_report(store: dict[str, Any], format: str, date_from: str, date_to: str,
                             student_id: str = None, program: str = None, instructor_id: str = None) -> dict:
    report_id = str(uuid.uuid4())
    expires_at = datetime.utcnow() + timedelta(hours=24)
    
    return {
        "report_id": report_id,
        "download_url": f"/reports/download/{report_id}",
        "expires_at": expires_at
    }

# Seed data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed users first
    if not store[USERS_COLLECTION]:
        users_data = [
            {
                "username": "john.instructor",
                "email": "john@example.com",
                "first_name": "John",
                "last_name": "Smith",
                "role": "instructor"
            },
            {
                "username": "jane.coordinator",
                "email": "jane@example.com",
                "first_name": "Jane",
                "last_name": "Doe",
                "role": "coordinator"
            },
            {
                "username": "admin",
                "email": "admin@example.com",
                "first_name": "Admin",
                "last_name": "User",
                "role": "admin"
            }
        ]
        
        for user_data in users_data:
            user_id = str(uuid.uuid4())
            now = datetime.utcnow()
            user = {
                "id": user_id,
                **user_data,
                "is_active": True,
                "created_at": now,
                "updated_at": now
            }
            store[USERS_COLLECTION][user_id] = user
    
    # Seed students
    if not store[STUDENTS_COLLECTION]:
        instructor_ids = list(store[USERS_COLLECTION].keys())[:2]  # Get first 2 users as instructors
        
        students_data = [
            {
                "first_name": "Alice",
                "last_name": "Johnson",
                "email": "alice.johnson@student.edu",
                "phone": "555-0101",
                "program": "Welding Certification",
                "status": "active",
                "enrollment_date": date.today() - timedelta(days=60),
                "graduation_date": None
            },
            {
                "first_name": "Bob",
                "last_name": "Williams",
                "email": "bob.williams@student.edu",
                "phone": "555-0102",
                "program": "HVAC Technology",
                "status": "active",
                "enrollment_date": date.today() - timedelta(days=45),
                "graduation_date": None
            },
            {
                "first_name": "Carol",
                "last_name": "Davis",
                "email": "carol.davis@student.edu",
                "phone": "555-0103",
                "program": "Electrical Systems",
                "status": "active",
                "enrollment_date": date.today() - timedelta(days=75),
                "graduation_date": None
            },
            {
                "first_name": "David",
                "last_name": "Miller",
                "email": "david.miller@student.edu",
                "phone": "555-0104",
                "program": "Automotive Repair",
                "status": "graduated",
                "enrollment_date": date.today() - timedelta(days=180),
                "graduation_date": date.today() - timedelta(days=10)
            }
        ]
        
        for student_data in students_data:
            student_id = str(uuid.uuid4())
            now = datetime.utcnow()
            student = {
                "id": student_id,
                "student_number": _next_student_number(store),
                **student_data,
                "attendance_rate": 0.0,
                "created_at": now,
                "updated_at": now
            }
            store[STUDENTS_COLLECTION][student_id] = student
    
    # Seed classes
    if not store[CLASSES_COLLECTION] and store[USERS_COLLECTION]:
        instructor_ids = list(store[USERS_COLLECTION].keys())
        
        classes_data = [
            {
                "name": "Introduction to Welding",
                "instructor_id": instructor_ids[0],
                "program": "Welding Certification",
                "date": date.today(),
                "start_time": "09:00:00",
                "end_time": "12:00:00",
                "location": "Workshop A",
                "description": "Basic welding techniques and safety",
                "max_students": 15
            },
            {
                "name": "HVAC Systems Overview",
                "instructor_id": instructor_ids[1] if len(instructor_ids) > 1 else instructor_ids[0],
                "program": "HVAC Technology",
                "date": date.today() + timedelta(days=1),
                "start_time": "13:00:00",
                "end_time": "16:00:00",