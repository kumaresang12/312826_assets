import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.database import get_store
from src.schemas import (
    StudentRequest, AttendanceRequest, DisputeRequest, NotificationPreferenceRequest
)

# Collection names
STUDENTS_COLLECTION = "students"
ATTENDANCE_COLLECTION = "attendance"
DISPUTES_COLLECTION = "disputes"
NOTIFICATION_PREFERENCES_COLLECTION = "notification_preferences"

# Student operations
def create_student(store: dict[str, Any], data: StudentRequest) -> dict:
    # Check for duplicate student_number
    for student in store[STUDENTS_COLLECTION].values():
        if student.get("student_number") == data.student_number:
            from fastapi import HTTPException
            raise HTTPException(status_code=400, detail="Student number already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[STUDENTS_COLLECTION][record_id] = record
    return record

def get_students(store: dict[str, Any], school_id: str = None, grade: str = None, 
                status: str = None, search: str = None, page: int = 1, page_size: int = 25) -> dict:
    items = list(store[STUDENTS_COLLECTION].values())
    
    # Apply filters
    if school_id:
        items = [i for i in items if i.get("school_id") == school_id]
    if grade:
        items = [i for i in items if i.get("grade") == grade]
    if status:
        items = [i for i in items if i.get("status") == status]
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in str(i.get("first_name", "")).lower() or
                search_lower in str(i.get("last_name", "")).lower()]
    
    # Sort by last name
    items.sort(key=lambda i: i.get("last_name", ""))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "students": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    return store[STUDENTS_COLLECTION].get(student_id)

def update_student(store: dict[str, Any], student_id: str, data: StudentRequest) -> Optional[dict]:
    record = store[STUDENTS_COLLECTION].get(student_id)
    if not record:
        return None
    
    # Student number should be immutable after creation - allow update but check for duplicates
    if data.student_number != record.get("student_number"):
        for other_id, student in store[STUDENTS_COLLECTION].items():
            if other_id != student_id and student.get("student_number") == data.student_number:
                from fastapi import HTTPException
                raise HTTPException(status_code=400, detail="Student number already exists")
    
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

# Attendance operations
def create_attendance(store: dict[str, Any], data: AttendanceRequest) -> dict:
    # Verify student exists
    if not store[STUDENTS_COLLECTION].get(data.student_id):
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Check for duplicate record (same student/date/period)
    for attendance in store[ATTENDANCE_COLLECTION].values():
        if (attendance.get("student_id") == data.student_id and
            str(attendance.get("date")) == str(data.date) and
            attendance.get("period") == data.period):
            from fastapi import HTTPException
            raise HTTPException(status_code=400, detail="Attendance record already exists for this student, date, and period")
    
    # Validate date is not in future
    if data.date > date.today():
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail="Attendance date cannot be in the future")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[ATTENDANCE_COLLECTION][record_id] = record
    return record

def get_attendance(store: dict[str, Any], school_id: str = None, student_id: str = None,
                  attendance_date: date = None, status: str = None, 
                  page: int = 1, page_size: int = 50) -> dict:
    items = list(store[ATTENDANCE_COLLECTION].values())
    
    # Apply filters
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    if attendance_date:
        items = [i for i in items if str(i.get("date")) == str(attendance_date)]
    if status:
        items = [i for i in items if i.get("status") == status]
    if school_id:
        # Filter by school_id through student relationship
        student_ids = [s["id"] for s in store[STUDENTS_COLLECTION].values() 
                      if s.get("school_id") == school_id]
        items = [i for i in items if i.get("student_id") in student_ids]
    
    # Sort by date descending
    items.sort(key=lambda i: i.get("date") or date.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "attendance": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_attendance_record(store: dict[str, Any], attendance_id: str) -> Optional[dict]:
    return store[ATTENDANCE_COLLECTION].get(attendance_id)

def update_attendance(store: dict[str, Any], attendance_id: str, data: AttendanceRequest) -> Optional[dict]:
    record = store[ATTENDANCE_COLLECTION].get(attendance_id)
    if not record:
        return None
    
    # Verify student exists if changing student_id
    if data.student_id != record.get("student_id"):
        if not store[STUDENTS_COLLECTION].get(data.student_id):
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Student not found")
    
    # Validate date is not in future
    if data.date > date.today():
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail="Attendance date cannot be in the future")
    
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def get_student_attendance(store: dict[str, Any], student_id: str, start_date: date = None,
                          end_date: date = None, status: str = None,
                          page: int = 1, page_size: int = 50) -> dict:
    items = [i for i in store[ATTENDANCE_COLLECTION].values() 
             if i.get("student_id") == student_id]
    
    # Apply date range filters
    if start_date:
        items = [i for i in items if i.get("date") and i["date"] >= start_date]
    if end_date:
        items = [i for i in items if i.get("date") and i["date"] <= end_date]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by date descending
    items.sort(key=lambda i: i.get("date") or date.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "attendance": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

# Dispute operations
def create_dispute(store: dict[str, Any], data: DisputeRequest) -> dict:
    # Verify attendance record exists
    if not store[ATTENDANCE_COLLECTION].get(data.attendance_id):
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Attendance record not found")
    
    # Verify student exists
    if not store[STUDENTS_COLLECTION].get(data.student_id):
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Check for duplicate dispute for same attendance record
    for dispute in store[DISPUTES_COLLECTION].values():
        if dispute.get("attendance_id") == data.attendance_id:
            from fastapi import HTTPException
            raise HTTPException(status_code=400, detail="Dispute already exists for this attendance record")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "resolution_notes": None,
        "resolved_by": None,
        "resolved_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[DISPUTES_COLLECTION][record_id] = record
    return record

def get_disputes(store: dict[str, Any], student_id: str = None, status: str = None,
                page: int = 1, page_size: int = 25) -> dict:
    items = list(store[DISPUTES_COLLECTION].values())
    
    # Apply filters
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at descending
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "disputes": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_dispute(store: dict[str, Any], dispute_id: str) -> Optional[dict]:
    return store[DISPUTES_COLLECTION].get(dispute_id)

def update_dispute_status(store: dict[str, Any], dispute_id: str, status: str, resolution_notes: str) -> Optional[dict]:
    record = store[DISPUTES_COLLECTION].get(dispute_id)
    if not record:
        return None
    
    record["status"] = status
    record["resolution_notes"] = resolution_notes
    record["updated_at"] = datetime.utcnow()
    
    # Set resolved_at timestamp for final states
    if status in ["approved", "rejected", "closed"]:
        record["resolved_at"] = datetime.utcnow()
        record["resolved_by"] = "system"  # In real app, this would be the current user
    
    return record

# Notification preference operations
def create_notification_preference(store: dict[str, Any], data: NotificationPreferenceRequest) -> dict:
    # Verify student exists
    if not store[STUDENTS_COLLECTION].get(data.student_id):
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Check for duplicate preference for same student/type combination
    for pref in store[NOTIFICATION_PREFERENCES_COLLECTION].values():
        if (pref.get("student_id") == data.student_id and 
            pref.get("notification_type") == data.notification_type):
            from fastapi import HTTPException
            raise HTTPException(status_code=400, detail="Notification preference already exists for this student and notification type")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[NOTIFICATION_PREFERENCES_COLLECTION][record_id] = record
    return record

def get_notification_preferences(store: dict[str, Any], student_id: str = None,
                               page: int = 1, page_size: int = 25) -> dict:
    items = list(store[NOTIFICATION_PREFERENCES_COLLECTION].values())
    
    # Apply filters
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    # Sort by created_at descending
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "preferences": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_notification_preference(store: dict[str, Any], preference_id: str) -> Optional[dict]:
    return store[NOTIFICATION_PREFERENCES_COLLECTION].get(preference_id)

def update_notification_preference(store: dict[str, Any], preference_id: str, data: NotificationPreferenceRequest) -> Optional[dict]:
    record = store[NOTIFICATION_PREFERENCES_COLLECTION].get(preference_id)
    if not record:
        return None
    
    # Verify student exists if changing student_id
    if data.student_id != record.get("student_id"):
        if not store[STUDENTS_COLLECTION].get(data.student_id):
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Student not found")
    
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_notification_preference(store: dict[str, Any], preference_id: str) -> bool:
    if preference_id not in store[NOTIFICATION_PREFERENCES_COLLECTION]:
        return False
    del store[NOTIFICATION_PREFERENCES_COLLECTION][preference_id]
    return True

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[STUDENTS_COLLECTION]:
        return  # Already seeded
    
    # Create sample schools (we'll use UUIDs as school_ids)
    school_ids = [
        "550e8400-e29b-41d4-a716-446655440001",
        "550e8400-e29b-41d4-a716-446655440002"
    ]
    
    # Create sample students
    sample_students = [
        {
            "first_name": "Emma", "last_name": "Johnson", "student_number": "ST001", "grade": "9",
            "school_id": school_ids[0], "email": "emma.johnson@email.com", "phone": "555-0101",
            "emergency_contact_name": "Sarah Johnson", "emergency_contact_phone": "555-0102",
            "emergency_contact_email": "sarah.johnson@email.com", "status": "active"
        },
        {
            "first_name": "Michael", "last_name": "Chen", "student_number": "ST002", "grade": "10",
            "school_id": school_ids[0], "email": "michael.chen@email.com", "phone": "555-0201",
            "emergency_contact_name": "Lisa Chen", "emergency_contact_phone": "555-0202",
            "emergency_contact_email": "lisa.chen@email.com", "status": "active"
        },
        {
            "first_name": "Sofia", "last_name": "Rodriguez", "student_number": "ST003", "grade": "11",
            "school_id": school_ids[1], "email": "sofia.rodriguez@email.com", "phone": "555-0301",
            "emergency_contact_name": "Maria Rodriguez", "emergency_contact_phone": "555-0302",
            "emergency_contact_email": "maria.rodriguez@email.com", "status": "active"
        },
        {
            "first_name": "James", "last_name": "Wilson", "student_number": "ST004", "grade": "12",
            "school_id": school_ids[1], "email": "james.wilson@email.com", "phone": "555-0401",
            "emergency_contact_name": "Robert Wilson", "emergency_contact_phone": "555-0402",
            "emergency_contact_email": "robert.wilson@email.com", "status": "active"
        }
    ]
    
    student_ids = []
    for student_data in sample_students:
        from src.schemas import StudentRequest
        student = create_student(store, StudentRequest(**student_data))
        student_ids.append(student["id"])
    
    # Create sample attendance records
    today = date.today()
    for i, student_id in enumerate(student_ids):
        # Create attendance for last 5 days
        for days_back in range(5):
            attendance_date = today - timedelta(days=days_back)
            status = "present" if days_back != 2 else ("absent" if i % 2 == 0 else "tardy")
            
            from src.schemas import AttendanceRequest
            create_attendance(store, AttendanceRequest(
                student_id=student_id,
                date=attendance_date,
                status=status,
                period="Period 1",
                notes=f"Attendance recorded for {attendance_date}",
                recorded_by="Teacher Smith"
            ))
    
    # Create sample disputes for some absent records
    absent_records = [r for r in store[ATTENDANCE_COLLECTION].values() if r.get("status") == "absent"]
    if absent_records:
        from src.schemas import DisputeRequest
        create_dispute(store, DisputeRequest(
            attendance_id=absent_records[0]["id"],
            student_id=absent_records[0]["student_id"],
            reason="Student was present but missed during roll call due to nurse visit",
            evidence_description="Nurse visit slip and witness statement from classmate"
        ))
    
    # Create sample notification preferences
    notification_types = ["absence_alert", "tardy_alert", "attendance_confirmation", "weekly_summary"]
    for student_id in student_ids[:2]:  # Only for first 2 students
        for notification_type in notification_types[:2]:  # Only first 2 types
            from src.schemas import NotificationPreferenceRequest
            create_notification_preference(store, NotificationPreferenceRequest(
                student_id=student_id,
                notification_type=notification_type,
                channel="both",
                enabled=True,
                quiet_hours_start="22:00",
                quiet_hours_end="07:00",
                delay_minutes=15
            ))