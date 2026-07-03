import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Dict

from src.schemas import (
    StudentCreate, StudentUpdate,
    AttendanceRecordCreate, AttendanceRecordUpdate,
    AttendanceDisputeCreate, AttendanceDisputeUpdate,
    NotificationPreferencesUpdate
)

# Collection names
STUDENTS_COLLECTION = "students"
ATTENDANCE_RECORDS_COLLECTION = "attendance_records"
DISPUTES_COLLECTION = "attendance_disputes"
NOTIFICATIONS_COLLECTION = "notifications"
PREFERENCES_COLLECTION = "notification_preferences"

# Student functions
def create_student(store: dict[str, Any], data: StudentCreate) -> dict:
    # Check for duplicate student_number within the same school
    existing_students = store[STUDENTS_COLLECTION].values()
    for student in existing_students:
        if (student.get("school_id") == data.school_id and 
            student.get("student_number") == data.student_number):
            raise ValueError("Student number already exists for this school")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[STUDENTS_COLLECTION][record_id] = record
    
    # Auto-create notification preferences
    create_notification_preferences(store, record_id)
    
    return record

def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    return store[STUDENTS_COLLECTION].get(student_id)

def get_students(store: dict[str, Any], school_id: str = None, grade_level: str = None,
                status: str = None, search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[STUDENTS_COLLECTION].values())
    
    # Apply filters
    if school_id:
        items = [i for i in items if i.get("school_id") == school_id]
    if grade_level:
        items = [i for i in items if i.get("grade_level") == grade_level]
    if status:
        items = [i for i in items if i.get("status") == status]
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("first_name", "")).lower() or
            search_lower in str(i.get("last_name", "")).lower() or
            search_lower in str(i.get("student_number", "")).lower()
        )]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "students": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    record = store[STUDENTS_COLLECTION].get(student_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

# Attendance Record functions
def create_attendance_record(store: dict[str, Any], data: AttendanceRecordCreate) -> dict:
    # Verify student exists
    if not get_student(store, data.student_id):
        raise ValueError("Student not found")
    
    # Check for duplicate record for same student on same date
    existing_records = store[ATTENDANCE_RECORDS_COLLECTION].values()
    for record in existing_records:
        if (record.get("student_id") == data.student_id and 
            record.get("date") == data.date):
            raise ValueError("Attendance record already exists for this student on this date")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "date": data.date.isoformat(),  # Store as ISO string
        "check_in_time": data.check_in_time.isoformat() if data.check_in_time else None,
        "created_at": now,
        "updated_at": now,
    }
    store[ATTENDANCE_RECORDS_COLLECTION][record_id] = record
    
    # Trigger notifications for absence or tardy
    if data.status in ["absent", "tardy"]:
        trigger_attendance_notification(store, data.student_id, data.status)
    
    return record

def get_attendance_record(store: dict[str, Any], record_id: str) -> Optional[dict]:
    return store[ATTENDANCE_RECORDS_COLLECTION].get(record_id)

def get_attendance_records(store: dict[str, Any], school_id: str = None, student_id: str = None,
                          date: date = None, status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[ATTENDANCE_RECORDS_COLLECTION].values())
    
    # Apply filters
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    if date:
        date_str = date.isoformat()
        items = [i for i in items if i.get("date") == date_str]
    if status:
        items = [i for i in items if i.get("status") == status]
    if school_id:
        # Need to join with students to filter by school_id
        student_ids = [s["id"] for s in store[STUDENTS_COLLECTION].values() 
                      if s.get("school_id") == school_id]
        items = [i for i in items if i.get("student_id") in student_ids]
    
    # Sort by date desc
    items.sort(key=lambda i: i.get("date") or "", reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "records": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_student_attendance(store: dict[str, Any], student_id: str, start_date: date = None,
                          end_date: date = None, page: int = 1, page_size: int = 20) -> dict:
    items = [r for r in store[ATTENDANCE_RECORDS_COLLECTION].values() 
             if r.get("student_id") == student_id]
    
    # Apply date filters
    if start_date:
        start_str = start_date.isoformat()
        items = [i for i in items if i.get("date", "") >= start_str]
    if end_date:
        end_str = end_date.isoformat()
        items = [i for i in items if i.get("date", "") <= end_str]
    
    # Sort by date desc
    items.sort(key=lambda i: i.get("date") or "", reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "attendance": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_attendance_record(store: dict[str, Any], record_id: str, data: AttendanceRecordUpdate) -> Optional[dict]:
    record = store[ATTENDANCE_RECORDS_COLLECTION].get(record_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field == "check_in_time" and value:
            record[field] = value.isoformat()
        else:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

# Dispute functions
def create_dispute(store: dict[str, Any], data: AttendanceDisputeCreate) -> dict:
    # Verify attendance record exists
    if not get_attendance_record(store, data.attendance_record_id):
        raise ValueError("Attendance record not found")
    
    # Verify student exists
    if not get_student(store, data.student_id):
        raise ValueError("Student not found")
    
    # Check for existing dispute for this attendance record
    existing_disputes = store[DISPUTES_COLLECTION].values()
    for dispute in existing_disputes:
        if dispute.get("attendance_record_id") == data.attendance_record_id:
            raise ValueError("Dispute already exists for this attendance record")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "resolved_at": None,
        "resolved_by": None,
        "resolution_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[DISPUTES_COLLECTION][record_id] = record
    return record

def get_dispute(store: dict[str, Any], dispute_id: str) -> Optional[dict]:
    return store[DISPUTES_COLLECTION].get(dispute_id)

def get_disputes(store: dict[str, Any], school_id: str = None, student_id: str = None,
                status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[DISPUTES_COLLECTION].values())
    
    # Apply filters
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if school_id:
        # Need to join with students to filter by school_id
        student_ids = [s["id"] for s in store[STUDENTS_COLLECTION].values() 
                      if s.get("school_id") == school_id]
        items = [i for i in items if i.get("student_id") in student_ids]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "disputes": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_dispute(store: dict[str, Any], dispute_id: str, data: AttendanceDisputeUpdate) -> Optional[dict]:
    record = store[DISPUTES_COLLECTION].get(dispute_id)
    if not record:
        return None
    
    now = datetime.utcnow()
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    # Auto-set resolved_at if status is being changed to approved/rejected
    if data.status in ["approved", "rejected"]:
        record["resolved_at"] = now
        
        # If approved, update the original attendance record
        if data.status == "approved" and record.get("requested_status"):
            attendance_record = get_attendance_record(store, record["attendance_record_id"])
            if attendance_record:
                attendance_record["status"] = record["requested_status"]
                attendance_record["updated_at"] = now
                if record.get("resolution_notes"):
                    attendance_record["notes"] = (attendance_record.get("notes", "") + 
                                                " [Dispute resolved: " + record["resolution_notes"] + "]").strip()
    
    record["updated_at"] = now
    return record

# Notification functions
def get_notifications(store: dict[str, Any], student_id: str = None, type: str = None,
                     status: str = None, channel: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[NOTIFICATIONS_COLLECTION].values())
    
    # Apply filters
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    if type:
        items = [i for i in items if i.get("type") == type]
    if status:
        items = [i for i in items if i.get("status") == status]
    if channel:
        items = [i for i in items if i.get("channel") == channel]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "notifications": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_notification(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    return store[NOTIFICATIONS_COLLECTION].get(notification_id)

def trigger_attendance_notification(store: dict[str, Any], student_id: str, attendance_status: str) -> None:
    """Create notifications based on attendance status and student preferences."""
    student = get_student(store, student_id)
    if not student:
        return
    
    preferences = get_notification_preferences(store, student_id)
    if not preferences:
        return
    
    notification_type = "absence_alert" if attendance_status == "absent" else "tardy_alert"
    
    # Check if this type of notification is enabled
    enabled_key = f"{notification_type.split('_')[0]}_alerts_enabled"
    channel_key = f"{notification_type.split('_')[0]}_alert_channel"
    
    if not preferences.get(enabled_key, True):
        return
    
    channels = []
    channel_pref = preferences.get(channel_key, "both")
    if channel_pref == "both":
        channels = ["email", "sms"]
    else:
        channels = [channel_pref]
    
    # Create notification records
    for channel in channels:
        recipient = student.get("parent_email") if channel == "email" else student.get("parent_phone")
        if not recipient:
            recipient = student.get("email") if channel == "email" else student.get("phone")
        
        if recipient:
            notification_id = str(uuid.uuid4())
            now = datetime.utcnow()
            
            subject = f"Attendance Alert - {student.get('first_name', '')} {student.get('last_name', '')}"
            message = f"Your child {student.get('first_name', '')} {student.get('last_name', '')} was marked as {attendance_status} today."
            
            notification = {
                "id": notification_id,
                "student_id": student_id,
                "type": notification_type,
                "channel": channel,
                "recipient": recipient,
                "subject": subject if channel == "email" else None,
                "message": message,
                "status": "pending",
                "sent_at": None,
                "delivered_at": None,
                "error_message": None,
                "created_at": now,
                "updated_at": now,
            }
            store[NOTIFICATIONS_COLLECTION][notification_id] = notification

# Notification Preferences functions
def create_notification_preferences(store: dict[str, Any], student_id: str) -> dict:
    """Create default notification preferences for a student."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_id": student_id,
        "absence_alerts_enabled": True,
        "absence_alert_channel": "both",
        "tardy_alerts_enabled": True,
        "tardy_alert_channel": "sms",
        "weekly_summary_enabled": True,
        "weekly_summary_channel": "email",
        "created_at": now,
        "updated_at": now,
    }
    store[PREFERENCES_COLLECTION][record_id] = record
    return record

def get_notification_preferences(store: dict[str, Any], student_id: str) -> Optional[dict]:
    # Verify student exists first
    if not get_student(store, student_id):
        return None
    
    # Find preferences by student_id
    for prefs in store[PREFERENCES_COLLECTION].values():
        if prefs.get("student_id") == student_id:
            return prefs
    
    # Auto-create if not found
    return create_notification_preferences(store, student_id)

def update_notification_preferences(store: dict[str, Any], student_id: str, 
                                  data: NotificationPreferencesUpdate) -> Optional[dict]:
    # Verify student exists
    if not get_student(store, student_id):
        return None
    
    preferences = get_notification_preferences(store, student_id)
    if not preferences:
        preferences = create_notification_preferences(store, student_id)
    
    for field, value in data.model_dump(exclude_unset=True).items():
        preferences[field] = value
    preferences["updated_at"] = datetime.utcnow()
    
    return preferences

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    # Check if already seeded
    if store[STUDENTS_COLLECTION]:
        return
    
    # Create sample schools (we'll use these IDs for students)
    school_ids = [
        "550e8400-e29b-41d4-a716-446655440001",
        "550e8400-e29b-41d4-a716-446655440002"
    ]
    
    today = date.today()
    
    # Create sample students
    students_data = [
        {
            "school_id": school_ids[0],
            "student_number": "2024001",
            "first_name": "Emma",
            "last_name": "Johnson",
            "grade_level": "9",
            "email": "emma.johnson@student.school.edu",
            "phone": "+1-555-0101",
            "parent_email": "parent.johnson@email.com",
            "parent_phone": "+1-555-0102",
            "status": "active"
        },
        {
            "school_id": school_ids[0],
            "student_number": "2024002",
            "first_name": "Liam",
            "last_name": "Williams",
            "grade_level": "10",
            "email": "liam.williams@student.school.edu",
            "phone": "+1-555-0201",
            "parent_email": "parent.williams@email.com",
            "parent_phone": "+1-555-0202",
            "status": "active"
        },
        {
            "school_id": school_ids[0],
            "student_number": "2024003",
            "first_name": "Sophia",
            "last_name": "Brown",
            "grade_level": "11",
            "email": "sophia.brown@student.school.edu",
            "parent_email": "parent.brown@email.com",
            "parent_phone": "+1-555-0302",
            "status": "active"
        },
        {
            "school_id": school_ids[1],
            "student_number": "2024001",
            "first_name": "Noah",
            "last_name": "Davis",
            "grade_level": "9",
            "email": "noah.davis@student.school.edu",
            "phone": "+1-555-0401",
            "parent_email": "parent.davis@email.com",
            "parent_phone": "+1-555-0402",
            "status": "active"
        },
        {
            "school_id": school_ids[1],
            "student_number": "2024002",
            "first_name": "Isabella",
            "last_name": "Miller",
            "grade_level": "12",
            "phone": "+1-555-0501",
            "parent_email": "parent.miller@email.com",
            "parent_phone": "+1-555-0502",
            "status": "inactive"
        }
    ]
    
    student_ids = []
    for student_data in students_data:
        from src.schemas import StudentCreate
        student = create_student(store, StudentCreate(**student_data))
        student_ids.append(student["id"])
    
    # Create sample attendance records
    attendance_data = [
        {
            "student_id": student_ids[0],
            "date": today - timedelta(days=2),
            "status": "present",
            "check_in_time": "08:15:00"
        },
        {
            "student_id": student_ids[0],
            "date": today - timedelta(days=1),
            "status": "tardy",
            "check_in_time": "08:45:00",
            "notes": "Traffic delay"
        },
        {
            "student_id": student_ids[1],
            "date": today - timedelta(days=2),
            "status": "absent",
            "notes": "Sick"
        },
        {
            "student_id": student_ids[1],
            "date": today - timedelta(days=1),
            "status": "excused",
            "notes": "Medical appointment"
        },
        {
            "student_id": student_ids[2],
            "date": today - timedelta(days=1),
            "status": "present",
            "check_in_time": "08:05:00"
        }
    ]
    
    attendance_ids = []
    for record_data in attendance_data:
        from src.schemas import AttendanceRecordCreate
        # Convert time string to time object
        if record_data.get("check_in_time"):
            from datetime import time
            time_parts = record_data["check_in_time"].split(":")
            record_data["check_in_time"] = time(int(time_parts[0]), int(time_parts[1]), int(time_parts[2]))
        
        record = create_attendance_record(store, AttendanceRecordCreate(**record_data))
        attendance_ids.append(record["id"])
    
    # Create sample disputes
    disputes_data = [
        {
            "attendance_record_id": attendance_ids[2],  # Liam's absent record
            "student_id": student_ids[1],
            "dispute_reason": "Student was present but not marked correctly. He was in the nurse's office during roll call.",
            "requested_status": "present"
        },
        {
            "attendance_record_id": attendance_ids[1],  # Emma's tardy record
            "student_id": student_ids[0],
            "dispute_reason": "Bus breakdown caused the delay. Should be excused absence.",
            "requested_status": "excused"
        }
    ]
    
    for dispute_data in disputes_data:
        from src.schemas import AttendanceDisputeCreate
        create_dispute(store, AttendanceDisputeCreate(**dispute_data))