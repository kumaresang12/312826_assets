import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from src.schemas import (
    ClassCreateRequest, ClassUpdateRequest, StudentCreateRequest, StudentUpdateRequest,
    AttendanceMarkRequest, AttendanceUpdateRequest, DashboardStatsResponse,
    ClassListResponse, StudentListResponse, AttendanceListResponse, NotificationListResponse,
    ClassAttendanceResponse, StudentAttendanceResponse, AttendanceMarkResponse,
    ClassAttendanceStudent, AttendanceSummary, StudentAttendanceSummary, DashboardTrend
)
from src.database import get_store

# Collection keys
USERS_COLLECTION = "users"
CAMPUSES_COLLECTION = "campuses"
CLASSES_COLLECTION = "classes"
STUDENTS_COLLECTION = "students"
ENROLLMENTS_COLLECTION = "class_enrollments"
ATTENDANCE_COLLECTION = "attendance"
NOTIFICATIONS_COLLECTION = "notifications"

# Helper functions
def _next_student_number(store: dict[str, Any], campus_name: str) -> str:
    count = len(store[STUDENTS_COLLECTION])
    prefix = campus_name[:4].upper() if campus_name else "CAMP"
    return f"{prefix}-{count + 1:04d}"

def _get_campus_name(store: dict[str, Any], campus_id: str) -> Optional[str]:
    campus = store[CAMPUSES_COLLECTION].get(campus_id)
    return campus.get("name") if campus else None

def _get_teacher_name(store: dict[str, Any], teacher_id: str) -> Optional[str]:
    teacher = store[USERS_COLLECTION].get(teacher_id)
    if teacher:
        return f"{teacher.get('first_name', '')} {teacher.get('last_name', '')}".strip()
    return None

def _get_student_name(store: dict[str, Any], student_id: str) -> Optional[str]:
    student = store[STUDENTS_COLLECTION].get(student_id)
    if student:
        return f"{student.get('first_name', '')} {student.get('last_name', '')}".strip()
    return None

def _get_class_name(store: dict[str, Any], class_id: str) -> Optional[str]:
    class_record = store[CLASSES_COLLECTION].get(class_id)
    return class_record.get("name") if class_record else None

def _calculate_attendance_rate(store: dict[str, Any], student_id: str) -> float:
    attendance_records = [
        r for r in store[ATTENDANCE_COLLECTION].values()
        if r.get("student_id") == student_id
    ]
    if not attendance_records:
        return 0.0
    
    total = len(attendance_records)
    present_or_excused = sum(1 for r in attendance_records if r.get("status") in ["present", "excused"])
    return round((present_or_excused / total) * 100, 2)

def _get_enrolled_count(store: dict[str, Any], class_id: str) -> int:
    return sum(1 for e in store[ENROLLMENTS_COLLECTION].values()
               if e.get("class_id") == class_id and e.get("is_active"))

def _create_notification(store: dict[str, Any], student_id: str, message: str, recipient: str = None):
    student = store[STUDENTS_COLLECTION].get(student_id)
    if not student:
        return
    
    notification_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    notification = {
        "id": notification_id,
        "student_id": student_id,
        "type": "email",
        "status": "pending",
        "message": message,
        "recipient": recipient or student.get("parent_email", ""),
        "sent_at": None,
        "delivered_at": None,
        "error_message": None,
        "retry_count": 0,
        "created_at": now,
        "updated_at": now
    }
    
    store[NOTIFICATIONS_COLLECTION][notification_id] = notification

# Dashboard
def get_dashboard_stats(store: dict[str, Any], campus_id: str = None, 
                       date_from: date = None, date_to: date = None) -> dict:
    today = date.today()
    
    # Filter students by campus if specified
    students = list(store[STUDENTS_COLLECTION].values())
    if campus_id:
        students = [s for s in students if s.get("campus_id") == campus_id]
    
    total_students = len([s for s in students if s.get("status") == "active"])
    
    # Today's attendance
    today_attendance = [
        a for a in store[ATTENDANCE_COLLECTION].values()
        if a.get("date") == today
    ]
    
    present_today = sum(1 for a in today_attendance if a.get("status") == "present")
    absent_today = sum(1 for a in today_attendance if a.get("status") == "absent")
    tardy_today = sum(1 for a in today_attendance if a.get("status") == "tardy")
    
    # Calculate overall attendance rate (last 30 days)
    thirty_days_ago = today - timedelta(days=30)
    recent_attendance = [
        a for a in store[ATTENDANCE_COLLECTION].values()
        if a.get("date") and a["date"] >= thirty_days_ago
    ]
    
    if recent_attendance:
        total_recent = len(recent_attendance)
        present_or_excused = sum(1 for a in recent_attendance if a.get("status") in ["present", "excused"])
        attendance_rate = round((present_or_excused / total_recent) * 100, 2)
    else:
        attendance_rate = 0.0
    
    # Chronic absenteeism (students with <90% attendance)
    chronic_students = 0
    for student in students:
        if student.get("status") == "active":
            student_rate = _calculate_attendance_rate(store, student["id"])
            if student_rate < 90:
                chronic_students += 1
    
    chronic_rate = round((chronic_students / total_students * 100) if total_students > 0 else 0, 2)
    
    # Recent trends (last 7 days)
    trends = []
    for i in range(6, -1, -1):
        trend_date = today - timedelta(days=i)
        day_attendance = [
            a for a in store[ATTENDANCE_COLLECTION].values()
            if a.get("date") == trend_date
        ]
        
        if day_attendance:
            day_total = len(day_attendance)
            day_present = sum(1 for a in day_attendance if a.get("status") in ["present", "excused"])
            day_rate = round((day_present / day_total) * 100, 2)
        else:
            day_rate = 0.0
        
        trends.append({
            "date": trend_date,
            "attendance_rate": day_rate
        })
    
    return {
        "total_students": total_students,
        "present_today": present_today,
        "absent_today": absent_today,
        "tardy_today": tardy_today,
        "attendance_rate": attendance_rate,
        "chronic_absenteeism_rate": chronic_rate,
        "recent_trends": trends
    }

# Classes
def create_class(store: dict[str, Any], data: ClassCreateRequest) -> dict:
    # Verify campus and teacher exist
    if not store[CAMPUSES_COLLECTION].get(data.campus_id):
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Campus not found")
    
    if not store[USERS_COLLECTION].get(data.teacher_id):
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Teacher not found")
    
    class_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    class_record = {
        "id": class_id,
        **data.model_dump(),
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    
    store[CLASSES_COLLECTION][class_id] = class_record
    
    # Add computed fields for response
    class_record["teacher_name"] = _get_teacher_name(store, data.teacher_id)
    class_record["campus_name"] = _get_campus_name(store, data.campus_id)
    class_record["enrolled_count"] = 0
    
    return class_record

def get_classes(store: dict[str, Any], campus_id: str = None, teacher_id: str = None,
                grade_level: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = [c for c in store[CLASSES_COLLECTION].values() if c.get("is_active")]
    
    # Apply filters
    if campus_id:
        items = [c for c in items if c.get("campus_id") == campus_id]
    if teacher_id:
        items = [c for c in items if c.get("teacher_id") == teacher_id]
    if grade_level:
        items = [c for c in items if c.get("grade_level") == grade_level]
    
    # Add computed fields
    for item in items:
        item["teacher_name"] = _get_teacher_name(store, item.get("teacher_id"))
        item["campus_name"] = _get_campus_name(store, item.get("campus_id"))
        item["enrolled_count"] = _get_enrolled_count(store, item["id"])
    
    # Sort by name
    items.sort(key=lambda c: c.get("name", ""))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_class(store: dict[str, Any], class_id: str) -> Optional[dict]:
    class_record = store[CLASSES_COLLECTION].get(class_id)
    if not class_record or not class_record.get("is_active"):
        return None
    
    # Add computed fields
    class_record["teacher_name"] = _get_teacher_name(store, class_record.get("teacher_id"))
    class_record["campus_name"] = _get_campus_name(store, class_record.get("campus_id"))
    class_record["enrolled_count"] = _get_enrolled_count(store, class_id)
    
    return class_record

def update_class(store: dict[str, Any], class_id: str, data: ClassUpdateRequest) -> Optional[dict]:
    class_record = store[CLASSES_COLLECTION].get(class_id)
    if not class_record or not class_record.get("is_active"):
        return None
    
    # Update fields
    for field, value in data.model_dump(exclude_unset=True).items():
        class_record[field] = value
    
    class_record["updated_at"] = datetime.utcnow()
    
    # Add computed fields
    class_record["teacher_name"] = _get_teacher_name(store, class_record.get("teacher_id"))
    class_record["campus_name"] = _get_campus_name(store, class_record.get("campus_id"))
    class_record["enrolled_count"] = _get_enrolled_count(store, class_id)
    
    return class_record

def delete_class(store: dict[str, Any], class_id: str) -> bool:
    class_record = store[CLASSES_COLLECTION].get(class_id)
    if not class_record:
        return False
    
    class_record["is_active"] = False
    class_record["updated_at"] = datetime.utcnow()
    
    # Deactivate enrollments
    for enrollment in store[ENROLLMENTS_COLLECTION].values():
        if enrollment.get("class_id") == class_id and enrollment.get("is_active"):
            enrollment["is_active"] = False
            enrollment["dropped_at"] = datetime.utcnow()
            enrollment["updated_at"] = datetime.utcnow()
    
    return True

# Students
def create_student(store: dict[str, Any], data: StudentCreateRequest) -> dict:
    # Verify campus exists
    campus = store[CAMPUSES_COLLECTION].get(data.campus_id)
    if not campus:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Campus not found")
    
    student_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    student_record = {
        "id": student_id,
        **data.model_dump(),
        "status": "active",
        "created_at": now,
        "updated_at": now
    }
    
    store[STUDENTS_COLLECTION][student_id] = student_record
    
    # Add computed fields
    student_record["full_name"] = f"{data.first_name} {data.last_name}".strip()
    student_record["campus_name"] = campus.get("name")
    student_record["attendance_rate"] = 0.0
    
    return student_record

def get_students(store: dict[str, Any], campus_id: str = None, class_id: str = None,
                grade_level: str = None, search: str = None, status: str = None,
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[STUDENTS_COLLECTION].values())
    
    # Apply filters
    if campus_id:
        items = [s for s in items if s.get("campus_id") == campus_id]
    if grade_level:
        items = [s for s in items if s.get("grade_level") == grade_level]
    if status:
        items = [s for s in items if s.get("status") == status]
    if search:
        search_lower = search.lower()
        items = [s for s in items if (
            search_lower in s.get("first_name", "").lower() or
            search_lower in s.get("last_name", "").lower() or
            search_lower in s.get("student_number", "").lower()
        )]
    if class_id:
        enrolled_students = [
            e.get("student_id") for e in store[ENROLLMENTS_COLLECTION].values()
            if e.get("class_id") == class_id and e.get("is_active")
        ]
        items = [s for s in items if s["id"] in enrolled_students]
    
    # Add computed fields
    for item in items:
        item["full_name"] = f"{item.get('first_name', '')} {item.get('last_name', '')}".strip()
        item["campus_name"] = _get_campus_name(store, item.get("campus_id"))
        item["attendance_rate"] = _calculate_attendance_rate(store, item["id"])
    
    # Sort by last name
    items.sort(key=lambda s: s.get("last_name", ""))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    student = store[STUDENTS_COLLECTION].get(student_id)
    if not student:
        return None
    
    # Add computed fields
    student["full_name"] = f"{student.get('first_name', '')} {student.get('last_name', '')}".strip()
    student["campus_name"] = _get_campus_name(store, student.get("campus_id"))
    student["attendance_rate"] = _calculate_attendance_rate(store, student_id)
    
    return student

def update_student(store: dict[str, Any], student_id: str, data: StudentUpdateRequest) -> Optional[dict]:
    student = store[STUDENTS_COLLECTION].get(student_id)
    if not student:
        return None
    
    # Update fields
    for field, value in data.model_dump(exclude_unset=True).items():
        student[field] = value
    
    student["updated_at"] = datetime.utcnow()
    
    # Add computed fields
    student["full_name"] = f"{student.get('first_name', '')} {student.get('last_name', '')}".strip()
    student["campus_name"] = _get_campus_name(store, student.get("campus_id"))
    student["attendance_rate"] = _calculate_attendance_rate(store, student_id)
    
    return student

def delete_student(store: dict[str, Any], student_id: str) -> bool:
    student = store[STUDENTS_COLLECTION].get(student_id)
    if not student:
        return False
    
    student["status"] = "inactive"
    student["updated_at"] = datetime.utcnow()
    
    # Deactivate enrollments
    for enrollment in store[ENROLLMENTS_COLLECTION].values():
        if enrollment.get("student_id") == student_id and enrollment.get("is_active"):
            enrollment["is_active"] = False
            enrollment["dropped_at"] = datetime.utcnow()
            enrollment["updated_at"] = datetime.utcnow()
    
    return True

# Attendance
def mark_class_attendance(store: dict[str, Any], class_id: str, data: AttendanceMarkRequest) -> Optional[dict]:
    # Verify class exists
    class_record = store[CLASSES_COLLECTION].get(class_id)
    if not class_record or not class_record.get("is_active"):
        return None
    
    marked_records = []
    teacher_id = class_record.get("teacher_id")
    now = datetime.utcnow()
    
    for record_data in data.records:
        # Verify student exists
        student = store[STUDENTS_COLLECTION].get(record_data.student_id)
        if not student:
            continue
        
        # Create or update attendance record
        attendance_key = f"{record_data.student_id}_{class_id}_{data.date}"
        existing_records = [
            a for a in store[ATTENDANCE_COLLECTION].values()
            if (a.get("student_id") == record_data.student_id and 
                a.get("class_id") == class_id and 
                a.get("date") == data.date)
        ]
        
        if existing_records:
            # Update existing record
            attendance_record = existing_records[0]
            attendance_record["status"] = record_data.status
            attendance_record["notes"] = record_data.notes
            attendance_record["updated_at"] = now
        else:
            # Create new record
            attendance_id = str(uuid.uuid4())
            attendance_record = {
                "id": attendance_id,
                "student_id": record_data.student_id,
                "class_id": class_id,
                "date": data.date,
                "status": record_data.status,
                "notes": record_data.notes,
                "marked_by": teacher_id,
                "marked_at": now,
                "is_synced": False,
                "created_at": now,
                "updated_at": now
            }
            store[ATTENDANCE_COLLECTION][attendance_id] = attendance_record
        
        # Add computed fields for response
        attendance_record["student_name"] = _get_student_name(store, record_data.student_id)
        attendance_record["class_name"] = class_record.get("name")
        attendance_record["marked_by_name"] = _get_teacher_name(store, teacher_id)
        
        marked_records.append(attendance_record)
        
        # Create notification for absences
        if record_data.status == "absent" and student.get("parent_email"):
            message = f"Your child {student.get('first_name')} {student.get('last_name')} was marked absent in {class_record.get('name')} on {data.date}"
            _create_notification(store, record_data.student_id, message, student.get("parent_email"))
    
    return {
        "marked_count": len(marked_records),
        "records": marked_records
    }

def get_class_attendance(store: dict[str, Any], class_id: str, attendance_date: date = None) -> Optional[dict]:
    # Verify class exists
    class_record = store[CLASSES_COLLECTION].get(class_id)
    if not class_record or not class_record.get("is_active"):
        return None
    
    if not attendance_date:
        attendance_date = date.today()
    
    # Get enrolled students
    enrolled_students = []
    for enrollment in store[ENROLLMENTS_COLLECTION].values():
        if enrollment.get("class_id") == class_id and enrollment.get("is_active"):
            student = store[STUDENTS_COLLECTION].get(enrollment.get("student_id"))
            if student:
                enrolled_students.append(student)
    
    # Get attendance records for the date
    attendance_records = {
        a.get("student_id"): a for a in store[ATTENDANCE_COLLECTION].values()
        if (a.get("class_id") == class_id and a.get("date") == attendance_date)
    }
    
    students_data = []
    summary = {"total_students": 0, "present": 0, "absent": 0, "tardy": 0, "excused": 0}
    
    for student in enrolled_students:
        attendance_record = attendance_records.get(student["id"])
        status = attendance_record.get("status") if attendance_record else "absent"
        
        student_data = {
            "student_id": student["id"],
            "student_name": f"{student.get('first_name', '')} {student.get('last_name', '')}".strip(),
            "student_number": student.get("student_number"),
            "status": status,
            "notes": attendance_record.get("notes") if attendance_record else None,
            "attendance_id": attendance_record.get("id") if attendance_record else None
        }
        
        students_data.append(student_data)
        summary["total_students"] += 1
        summary[status] = summary.get(status, 0) + 1
    
    return {
        "class_id": class_id,
        "class_name": class_record.get("name"),
        "date": attendance_date,
        "students": students_data,
        "summary": summary
    }

def get_student_attendance(store: dict[str, Any], student_id: str, date_from: date = None,
                          date_to: date = None, status: str = None) -> Optional[dict]:
    # Verify student exists
    student = store[STUDENTS_COLLECTION].get(student_id)
    if not student:
        return None
    
    # Get attendance records
    records = [
        a for a in store[ATTENDANCE_COLLECTION].values()
        if a.get("student_id") == student_id
    ]
    
    # Apply filters
    if date_from:
        records = [r for r in records if r.get("date") and r["date"] >= date_from]
    if date_to:
        records = [r for r in records if r.get("date") and r["date"] <= date_to]
    if status:
        records = [r for r in records if r.get("status") == status]
    
    # Add computed fields
    for record in records:
        record["student_name"] = _get_student_name(store, student_id)
        record["class_name"] = _get_class_name(store, record.get("class_id"))
        record["marked_by_name"] = _get_teacher_name(store, record.get("marked_by"))
    
    # Sort by date descending
    records.sort(key=lambda r: r.get("date") or date.min, reverse=True)
    
    # Calculate summary
    total_days = len(records)
    summary_counts = {"present": 0, "absent": 0, "tardy": 0, "excused": 0}
    
    for record in records:
        record_status = record.get("status")
        if record_status in summary_counts:
            summary_counts[record_status] += 1
    
    attendance_rate = 0.0
    if total_days > 0:
        present_or_excused = summary_counts["present"] + summary_counts["excused"]
        attendance_rate = round((present_or_excused / total_days) * 100, 2)
    
    summary = {
        "total_days": total_days,
        **summary_counts,
        "attendance_rate": attendance_rate
    }
    
    return {
        "student_id": student_id,
        "student_name": f"{student.get('first_name', '')} {student.get('last_name', '')}".strip(),
        "records": records,
        "summary": summary
    }

def get_attendance_records(store: dict[str, Any], campus_id: str = None, class_id: str = None,
                          student_id: str = None, date_from: date = None, date_to: date = None,
                          status: str = None, page: int = 1, page_size: int = 50) -> dict:
    items = list(store[ATTENDANCE_COLLECTION].values())
    
    # Apply filters
    if student_id:
        items = [a for a in items if a.get("student_id") == student_id]
    if class_id:
        items = [a for a in items if a.get("class_id") == class_id]
    if status:
        items = [a for a in items if a.get("status") == status]
    if date_from:
        items = [a for a in items if a.get("date") and a["date"] >= date_from]
    if date_to:
        items = [a for a in items if a.get("date") and a["date"] <= date_to]
    if campus_id:
        # Filter by campus through class relationship
        campus_classes = [
            c["id"] for c in store[CLASSES_COLLECTION].values()
            if c.get("campus_id") == campus_id
        ]
        items = [a for a in items if a.get("class_id") in campus_classes]
    
    # Add computed fields
    for item in items:
        item["student_name"] = _get_student_name(store, item.get("student_id"))
        item["class_name"] = _get_class_name(store, item.get("class_id"))
        item["marked_by_name"] = _get_teacher_name(store, item.get("marked_by"))
    
    # Sort by date descending
    items.sort(key=lambda a: a.get("date") or date.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_attendance(store: dict[str, Any], attendance_id: str, data: AttendanceUpdateRequest) -> Optional[dict]:
    attendance_record = store[ATTENDANCE_COLLECTION].get(attendance_id)
    if not attendance_record:
        return None
    
    # Update fields
    for field, value in data.model_dump(exclude_unset=True).items():
        attendance_record[field] = value
    
    attendance_record["updated_at"] = datetime.utcnow()
    
    # Add computed fields
    attendance_record["student_name"] = _get_student_name(store, attendance_record.get("student_id"))
    attendance_record["class_name"] = _get_class_name(store, attendance_record.get("class_id"))
    attendance_record["marked_by_name"] = _get_teacher_name(store, attendance_record.get("marked_by"))
    
    # Create notification if changed to absent
    if data.status == "absent":
        student = store[STUDENTS_COLLECTION].get(attendance_record.get("student_id"))
        if student and student.get("parent_email"):
            class_name = _get_class_name(store, attendance_record.get("class_id"))
            message = f"Your child {student.get('first_name')} {student.get('last_name')} was marked absent in {class_name} on {attendance_record.get('date')}"
            _create_notification(store, attendance_record.get("student_id"), message, student.get("parent_email"))
    
    return attendance_record

# Notifications
def get_notifications(store: dict[str, Any], student_id: str = None, type: str = None,
                     status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[NOTIFICATIONS_COLLECTION].values())
    
    # Apply filters
    if student_id:
        items = [n for n in items if n.get("student_id") == student_id]
    if type:
        items = [n for n in items if n.get("type") == type]
    if status:
        items = [n for n in items if n.get("status") == status]
    
    # Add computed fields
    for item in items:
        item["student_name"] = _get_student_name(store, item.get("student_id"))
    
    # Sort by created_at descending
    items.sort(key=lambda n: n.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Check if already seeded
    if store[CAMPUSES_COLLECTION]:
        return
    
    # Create campuses
    campuses_data = [
        {"name": "Lincoln Elementary", "address": "123 Oak Street", "phone": "(555) 123-4567", "principal_name": "Dr. Sarah Johnson", "district_code": "DIST001"},
        {"name": "Washington Middle School", "address": "456 Pine Avenue", "phone": "(555) 234-5678", "principal_name": "Mr. Robert Chen", "district_code": "DIST001"},
        {"name": "Roosevelt High School", "address": "789 Maple Drive", "phone": "(555) 345-6789", "principal_name": "Ms. Maria Rodriguez", "district_code": "DIST001"}
    ]
    
    campus_ids = []
    for campus_data in campuses_data:
        campus_id = str(uuid.uuid4())
        now = datetime.utcnow()
        campus = {
            "id": campus_id,
            **campus_data,
            "timezone": "UTC",
            "is_active": True,
            "created_at": now,
            "updated_at": now
        }
        store[CAMPUSES_COLLECTION][campus_id] = campus
        campus_ids.append(campus_id)
    
    # Create teachers
    teachers_data = [
        {"email": "jane.smith@school.edu", "first_name": "Jane", "last_name": "Smith", "campus_id": campus_ids[0], "phone": "(555) 111-2222"},
        {"email": "mike.davis@school.edu", "first_name": "Mike", "last_name": "Davis", "campus_id": campus_ids[1], "phone": "(555) 333-4444"},
        {"email": "lisa.wilson@school.edu", "first_name": "Lisa", "last_name": "Wilson", "campus_id": campus_ids[2], "phone": "(555) 555-6666"}
    ]
    
    teacher_ids = []
    for teacher_data in teachers_data:
        teacher_id = str(uuid.uuid4())
        now = datetime.utcnow()
        teacher = {
            "id": teacher_id,
            **teacher_data,
            "password_hash": "hashed_password",
            "role": "teacher",
            "is_active": True,
            "last_login": None,
            "created_at": now,
            "updated_at": now
        }
        store[USERS_COLLECTION][teacher_id] = teacher
        teacher_ids.append(teacher_id)
    
    # Create classes
    classes_data = [
        {"name": "3rd Grade Math", "grade_level": "3", "subject": "Mathematics", "room_number": "101", "capacity": 25, "schedule": "Mon-Fri 9:00-10:00 AM"},
        {"name": "6th Grade Science", "grade_level": "6", "subject": "Science", "room_number": "201", "capacity": 30, "schedule": "Mon-Fri 10:00-11:00 AM"},
        {"name": "9th Grade English", "grade_level": "9", "subject": "English", "room_number": "301", "capacity": 28, "schedule": "Mon-Fri 1:00-2:00 PM"}
    ]
    
    class_ids = []
    for i, class_data in enumerate(classes_data):
        class_id = str(uuid.uuid4())
        now = datetime.utcnow()
        class_record = {
            "id": class_id,
            **class_data,
            "campus_id": campus_ids[i],
            "teacher_id": teacher_ids[i],
            "is_active": True,
            "created_at": now,
            "updated_at": now
        }
        store[CLASSES_COLLECTION][class_id] = class_record
        class_ids.append(class_id)
    
    # Create students
    students_data = [
        {"student_number": "LINC-0001", "first_name": "Emily", "last_name": "Johnson", "grade_level": "3", "parent_email": "parent1@email.com", "parent_phone": "(555) 101-1001"},
        {"student_number": "LINC-0002", "first_name": "Michael", "last_name": "Brown", "grade_level": "3", "parent_email": "parent2@email.com", "parent_phone": "(555) 102-1002"},
        {"student_number": "WASH-0001", "first_name": "Sarah", "last_name": "Davis", "grade_level": "6", "parent_email": "parent3@email.com", "parent_phone": "(555) 103-1003"},
        {"student_number": "WASH-0002", "first_name": "David", "last_name": "Wilson", "grade_level": "6", "parent_email": "parent4@email.com", "parent_phone": "(555) 104-1004"},
        {"student_number": "ROOS-0001", "first_name": "Ashley", "last_name": "Miller", "grade_level": "9", "parent_email": "parent5@email.com", "parent_phone": "(555) 105-1005"}
    ]
    
    student_ids = []
    campus_mapping = [0, 0, 1, 1, 2]  # Map students to campuses
    
    for i, student_data in enumerate(students_data):
        student_id = str(uuid.uuid4())
        now = datetime.utcnow()
        student = {
            "id": student_id,
            **student_data,
            "middle_name": None,
            "date_of_birth": date(2010, 1, 1) + timedelta(days=i * 30),
            "gender": "M" if i % 2 == 0 else "F",
            "campus_id": campus_ids[campus_mapping[i]],
            "status": "active",
            "emergency_contact": f"Emergency Contact {i+1}",
            "created_at": now,
            "updated_at": now
        }
        store[STUDENTS_COLLECTION][student_id] = student
        student_ids.append(student_id)
    
    # Create enrollments
    enrollment_mapping = [(0, 0), (1, 0), (2, 1), (3, 1), (4, 2)]  # (student_index, class_index)
    
    for student_idx, class_idx in enrollment_mapping:
        enrollment_id = str(uuid.uuid4())
        now = datetime.utcnow()
        enrollment = {
            "id": enrollment_id,
            "class_id": class_ids[class_idx],
            "student_id": student_ids[student_idx],
            "enrolled_at": now,
            "dropped_at": None,
            "is_active": True,
            "created_at": now,
            "updated_at": now
        }
        store[ENROLLMENTS_COLLECTION][enrollment_id] = enrollment
    
    # Create sample attendance records (last 7 days)
    today = date.today()
    statuses = ["present", "absent", "tardy", "excused"]
    
    for days_back in range(7):
        attendance_date = today - timedelta(days=days_back)
        
        for student_idx, class_idx in enrollment_mapping:
            attendance_id = str(uuid.uuid4())
            now = datetime.utcnow()
            
            # Most students are present most days
            status = "present" if (student_idx + days_back) % 5 != 0 else statuses[student_idx % len(statuses)]
            
            attendance = {
                "id": attendance_id,
                "student_id": student_ids[student_idx],
                "class_id": class_ids[class_idx],
                "date": attendance_date,
                "status": status,
                "notes": "Sample attendance record" if status != "present" else None,
                "marked_by": teacher_ids[class_idx],
                "marked_at": now,
                "is_synced": True,
                "created_at": now,
                "updated_at": now
            }
            store[ATTENDANCE_COLLECTION][attendance_id] = attendance