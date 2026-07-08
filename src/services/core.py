import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from fastapi import HTTPException
from src.database import get_store
from src.schemas import (
    StudentRequest, StudentUpdate, ClassRequest, ClassUpdate,
    AttendanceRequest, AttendanceUpdate, CheckInRequest,
    StudentResponse, ClassResponse, AttendanceResponse, CheckInResponse,
    RosterStudentStatus, ClassRosterResponse, AttendanceReportResponse,
    AttendanceReportSummary, StudentAttendanceSummary
)

# Collection keys
STUDENTS = "students"
TEACHERS = "teachers"
CLASSES = "classes"
ENROLLMENTS = "enrollments"
ATTENDANCE = "attendance"

# Student functions
def create_student(store: dict[str, Any], data: StudentRequest) -> dict:
    # Check for unique student_id and email
    for student in store[STUDENTS].values():
        if student["student_id"] == data.student_id:
            raise HTTPException(status_code=422, detail="Student ID already exists")
        if student["email"] == data.email:
            raise HTTPException(status_code=422, detail="Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[STUDENTS][record_id] = record
    return record

def get_students(store: dict[str, Any], class_id: str = None, status: str = None, 
                search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[STUDENTS].values())
    
    # Filter by class enrollment
    if class_id:
        enrolled_student_ids = {e["student_id"] for e in store[ENROLLMENTS].values() 
                              if e["class_id"] == class_id and e["status"] == "active"}
        items = [s for s in items if s["id"] in enrolled_student_ids]
    
    # Filter by status
    if status:
        items = [s for s in items if s["status"] == status]
    
    # Search by name, email, or student_id
    if search:
        search_lower = search.lower()
        items = [s for s in items if (
            search_lower in f"{s['first_name']} {s['last_name']}".lower() or
            search_lower in s["email"].lower() or
            search_lower in s["student_id"]
        )]
    
    # Sort by name
    items.sort(key=lambda s: f"{s['last_name']}, {s['first_name']}")
    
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

def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    return store[STUDENTS].get(student_id)

def update_student(store: dict[str, Any], student_id: str, data: StudentRequest) -> Optional[dict]:
    record = store[STUDENTS].get(student_id)
    if not record:
        return None
    
    # Check for unique student_id and email (excluding current record)
    for sid, student in store[STUDENTS].items():
        if sid != student_id:
            if student["student_id"] == data.student_id:
                raise HTTPException(status_code=422, detail="Student ID already exists")
            if student["email"] == data.email:
                raise HTTPException(status_code=422, detail="Email already exists")
    
    # Update fields
    update_data = data.model_dump()
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store[STUDENTS]:
        return False
    
    # Soft delete by setting status to inactive
    store[STUDENTS][student_id]["status"] = "inactive"
    store[STUDENTS][student_id]["updated_at"] = datetime.utcnow()
    
    # Set enrollments to dropped
    for enrollment in store[ENROLLMENTS].values():
        if enrollment["student_id"] == student_id:
            enrollment["status"] = "dropped"
            enrollment["updated_at"] = datetime.utcnow()
    
    return True

# Teacher helper functions
def get_teacher(store: dict[str, Any], teacher_id: str) -> Optional[dict]:
    return store[TEACHERS].get(teacher_id)

def get_teacher_name(store: dict[str, Any], teacher_id: str) -> str:
    teacher = get_teacher(store, teacher_id)
    if teacher:
        return f"{teacher['first_name']} {teacher['last_name']}"
    return "Unknown Teacher"

# Class functions
def create_class(store: dict[str, Any], data: ClassRequest) -> dict:
    # Verify teacher exists
    if not get_teacher(store, data.teacher_id):
        raise HTTPException(status_code=404, detail="Teacher not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[CLASSES][record_id] = record
    
    # Add computed fields
    record["teacher_name"] = get_teacher_name(store, data.teacher_id)
    record["enrollment_count"] = 0
    
    return record

def get_classes(store: dict[str, Any], teacher_id: str = None, search: str = None,
               page: int = 1, page_size: int = 20) -> dict:
    items = list(store[CLASSES].values())
    
    # Filter by teacher
    if teacher_id:
        items = [c for c in items if c["teacher_id"] == teacher_id]
    
    # Search by name or description
    if search:
        search_lower = search.lower()
        items = [c for c in items if (
            search_lower in c["name"].lower() or
            search_lower in (c.get("description") or "").lower()
        )]
    
    # Add computed fields
    for item in items:
        item["teacher_name"] = get_teacher_name(store, item["teacher_id"])
        item["enrollment_count"] = len([e for e in store[ENROLLMENTS].values() 
                                      if e["class_id"] == item["id"] and e["status"] == "active"])
    
    # Sort by name
    items.sort(key=lambda c: c["name"])
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "classes": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_class(store: dict[str, Any], class_id: str) -> Optional[dict]:
    class_obj = store[CLASSES].get(class_id)
    if class_obj:
        # Add computed fields
        class_obj = dict(class_obj)
        class_obj["teacher_name"] = get_teacher_name(store, class_obj["teacher_id"])
        class_obj["enrollment_count"] = len([e for e in store[ENROLLMENTS].values() 
                                           if e["class_id"] == class_id and e["status"] == "active"])
    return class_obj

def update_class(store: dict[str, Any], class_id: str, data: ClassRequest) -> Optional[dict]:
    record = store[CLASSES].get(class_id)
    if not record:
        return None
    
    # Verify teacher exists
    if not get_teacher(store, data.teacher_id):
        raise HTTPException(status_code=404, detail="Teacher not found")
    
    # Update fields
    update_data = data.model_dump()
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Add computed fields
    record["teacher_name"] = get_teacher_name(store, data.teacher_id)
    record["enrollment_count"] = len([e for e in store[ENROLLMENTS].values() 
                                    if e["class_id"] == class_id and e["status"] == "active"])
    
    return record

def get_class_roster(store: dict[str, Any], class_id: str, roster_date: Optional[date] = None) -> Optional[dict]:
    class_obj = get_class(store, class_id)
    if not class_obj:
        return None
    
    if roster_date is None:
        roster_date = date.today()
    
    # Get enrolled students
    enrolled_student_ids = [e["student_id"] for e in store[ENROLLMENTS].values() 
                           if e["class_id"] == class_id and e["status"] == "active"]
    
    students_with_status = []
    for student_id in enrolled_student_ids:
        student = get_student(store, student_id)
        if not student:
            continue
        
        # Find attendance record for this date
        attendance_record = None
        for att in store[ATTENDANCE].values():
            if (att["student_id"] == student_id and 
                att["class_id"] == class_id and 
                att["date"] == roster_date.isoformat()):
                attendance_record = att
                break
        
        if attendance_record:
            status = attendance_record["status"]
            check_in_time = attendance_record.get("check_in_time")
        else:
            status = "absent"
            check_in_time = None
        
        students_with_status.append({
            "student": student,
            "attendance_status": status,
            "check_in_time": check_in_time
        })
    
    students_with_status.sort(key=lambda s: f"{s['student']['last_name']}, {s['student']['first_name']}")
    
    return {
        "class": class_obj,
        "students": students_with_status
    }

# Attendance functions
def create_attendance_record(store: dict[str, Any], data: AttendanceRequest) -> dict:
    # Verify student and class exist
    if not get_student(store, data.student_id):
        raise HTTPException(status_code=404, detail="Student not found")
    if not get_class(store, data.class_id):
        raise HTTPException(status_code=404, detail="Class not found")
    
    # Check if student is enrolled in class
    enrolled = any(e["student_id"] == data.student_id and e["class_id"] == data.class_id and e["status"] == "active"
                  for e in store[ENROLLMENTS].values())
    if not enrolled:
        raise HTTPException(status_code=422, detail="Student not enrolled in this class")
    
    # Prevent duplicate records for same date
    date_str = data.date.isoformat()
    for att in store[ATTENDANCE].values():
        if (att["student_id"] == data.student_id and 
            att["class_id"] == data.class_id and 
            att["date"] == date_str):
            raise HTTPException(status_code=422, detail="Attendance record already exists for this date")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "date": date_str,
        "check_in_method": "manual",
        "created_at": now,
        "updated_at": now,
    }
    
    # Convert datetime to ISO string if present
    if record.get("check_in_time"):
        record["check_in_time"] = record["check_in_time"].isoformat() + "Z"
    
    store[ATTENDANCE][record_id] = record
    
    # Add computed fields for response
    student = get_student(store, data.student_id)
    class_obj = get_class(store, data.class_id)
    record["student_name"] = f"{student['first_name']} {student['last_name']}" if student else None
    record["class_name"] = class_obj["name"] if class_obj else None
    
    return record

def get_attendance_records(store: dict[str, Any], class_id: str = None, student_id: str = None,
                          date_from: Optional[date] = None, date_to: Optional[date] = None,
                          status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[ATTENDANCE].values())
    
    # Apply filters
    if class_id:
        items = [a for a in items if a["class_id"] == class_id]
    
    if student_id:
        items = [a for a in items if a["student_id"] == student_id]
    
    if date_from:
        date_from_str = date_from.isoformat()
        items = [a for a in items if a["date"] >= date_from_str]
    
    if date_to:
        date_to_str = date_to.isoformat()
        items = [a for a in items if a["date"] <= date_to_str]
    
    if status:
        items = [a for a in items if a["status"] == status]
    
    # Add computed fields
    for item in items:
        student = get_student(store, item["student_id"])
        class_obj = get_class(store, item["class_id"])
        item["student_name"] = f"{student['first_name']} {student['last_name']}" if student else None
        item["class_name"] = class_obj["name"] if class_obj else None
    
    # Sort by date desc, then by student name
    items.sort(key=lambda a: (a["date"], a.get("student_name", "")), reverse=True)
    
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

def update_attendance_record(store: dict[str, Any], attendance_id: str, data: AttendanceRequest) -> Optional[dict]:
    record = store[ATTENDANCE].get(attendance_id)
    if not record:
        return None
    
    # Verify student and class exist if they're being changed
    if data.student_id != record["student_id"] and not get_student(store, data.student_id):
        raise HTTPException(status_code=404, detail="Student not found")
    if data.class_id != record["class_id"] and not get_class(store, data.class_id):
        raise HTTPException(status_code=404, detail="Class not found")
    
    # Update fields
    update_data = data.model_dump()
    update_data["date"] = data.date.isoformat()
    if update_data.get("check_in_time"):
        update_data["check_in_time"] = update_data["check_in_time"].isoformat() + "Z"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Add computed fields
    student = get_student(store, record["student_id"])
    class_obj = get_class(store, record["class_id"])
    record["student_name"] = f"{student['first_name']} {student['last_name']}" if student else None
    record["class_name"] = class_obj["name"] if class_obj else None
    
    return record

def student_check_in(store: dict[str, Any], data: CheckInRequest) -> dict:
    # Find student by method
    student = None
    if data.method == "student_id" and data.student_id:
        for s in store[STUDENTS].values():
            if s["student_id"] == data.student_id and s["status"] == "active":
                student = s
                break
    elif data.method == "qr_code" and data.qr_code:
        # Assume QR code contains student ID
        for s in store[STUDENTS].values():
            if s["student_id"] == data.qr_code and s["status"] == "active":
                student = s
                break
    
    if not student:
        raise HTTPException(status_code=404, detail="Student not found or inactive")
    
    # Determine class - use provided class_id or find current class
    class_id = data.class_id
    if not class_id:
        # For simplicity, use the first enrolled class
        for enrollment in store[ENROLLMENTS].values():
            if enrollment["student_id"] == student["id"] and enrollment["status"] == "active":
                class_id = enrollment["class_id"]
                break
    
    if not class_id or not get_class(store, class_id):
        raise HTTPException(status_code=422, detail="No valid class found for check-in")
    
    # Check if already checked in today
    today = date.today().isoformat()
    existing_attendance = None
    for att in store[ATTENDANCE].values():
        if (att["student_id"] == student["id"] and 
            att["class_id"] == class_id and 
            att["date"] == today):
            existing_attendance = att
            break
    
    now = datetime.utcnow()
    
    # Check for duplicate check-ins within 5 minutes
    if existing_attendance and existing_attendance.get("check_in_time"):
        last_checkin = datetime.fromisoformat(existing_attendance["check_in_time"].replace("Z", ""))
        if (now - last_checkin).total_seconds() < 300:  # 5 minutes
            raise HTTPException(status_code=422, detail="Duplicate check-in within 5 minutes")
    
    # Determine if late (assuming class starts at 9:00 AM for simplicity)
    class_obj = get_class(store, class_id)
    start_time_str = class_obj["schedule"]["start_time"]  # e.g., "09:00"
    start_hour, start_minute = map(int, start_time_str.split(":"))
    
    class_start = now.replace(hour=start_hour, minute=start_minute, second=0, microsecond=0)
    late_threshold = class_start + timedelta(minutes=15)
    
    status = "late" if now > late_threshold else "present"
    
    if existing_attendance:
        # Update existing record
        existing_attendance["status"] = status
        existing_attendance["check_in_time"] = now.isoformat() + "Z"
        existing_attendance["check_in_method"] = data.method
        existing_attendance["updated_at"] = now
        attendance_record = existing_attendance
    else:
        # Create new record
        record_id = str(uuid.uuid4())
        attendance_record = {
            "id": record_id,
            "student_id": student["id"],
            "class_id": class_id,
            "date": today,
            "status": status,
            "check_in_time": now.isoformat() + "Z",
            "check_in_method": data.method,
            "notes": None,
            "created_at": now,
            "updated_at": now,
        }
        store[ATTENDANCE][record_id] = attendance_record
    
    # Add computed fields
    attendance_record["student_name"] = f"{student['first_name']} {student['last_name']}"
    attendance_record["class_name"] = class_obj["name"]
    
    message = f"Successfully checked in as {'late' if status == 'late' else 'present'}"
    
    return {
        "success": True,
        "student": student,
        "attendance": attendance_record,
        "message": message
    }

def get_attendance_report(store: dict[str, Any], class_id: str = None, 
                         date_from: date = None, date_to: date = None, format: str = "json") -> dict:
    if not date_from or not date_to:
        raise HTTPException(status_code=422, detail="Both date_from and date_to are required")
    
    if (date_to - date_from).days > 90:
        raise HTTPException(status_code=422, detail="Date range cannot exceed 90 days")
    
    # Get attendance records in date range
    date_from_str = date_from.isoformat()
    date_to_str = date_to.isoformat()
    
    attendance_records = [
        a for a in store[ATTENDANCE].values()
        if date_from_str <= a["date"] <= date_to_str and
        (not class_id or a["class_id"] == class_id)
    ]
    
    # Get all students involved
    student_ids = set(a["student_id"] for a in attendance_records)
    students = [get_student(store, sid) for sid in student_ids if get_student(store, sid)]
    
    # Calculate summary statistics
    total_students = len(students)
    total_days = (date_to - date_from).days + 1
    
    status_counts = {"present": 0, "late": 0, "absent": 0, "excused": 0}
    for record in attendance_records:
        status_counts[record["status"]] += 1
    
    total_records = sum(status_counts.values())
    attendance_rate = (status_counts["present"] + status_counts["late"]) / max(total_records, 1) * 100
    
    # Calculate per-student statistics
    student_summaries = []
    for student in students:
        student_records = [a for a in attendance_records if a["student_id"] == student["id"]]
        
        student_status_counts = {"present": 0, "late": 0, "absent": 0, "excused": 0}
        for record in student_records:
            student_status_counts[record["status"]] += 1
        
        total_student_records = len(student_records)
        attendance_percentage = (student_status_counts["present"] + student_status_counts["late"]) / max(total_student_records, 1) * 100
        
        student_summaries.append({
            "student": student,
            "attendance_percentage": round(attendance_percentage, 2),
            "present_days": student_status_counts["present"],
            "late_days": student_status_counts["late"], 
            "absent_days": student_status_counts["absent"],
            "excused_days": student_status_counts["excused"]
        })
    
    # Sort by attendance percentage desc
    student_summaries.sort(key=lambda s: s["attendance_percentage"], reverse=True)
    
    return {
        "report_date": datetime.utcnow(),
        "date_range": {"from": date_from, "to": date_to},
        "summary": {
            "total_students": total_students,
            "total_days": total_days,
            "present_count": status_counts["present"],
            "late_count": status_counts["late"],
            "absent_count": status_counts["absent"],
            "excused_count": status_counts["excused"],
            "attendance_rate": round(attendance_rate, 2)
        },
        "students": student_summaries
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed teachers first
    if not store[TEACHERS]:
        teachers_data = [
            {"first_name": "Sarah", "last_name": "Johnson", "email": "sarah.johnson@school.edu", "employee_id": "EMP001"},
            {"first_name": "Michael", "last_name": "Chen", "email": "michael.chen@school.edu", "employee_id": "EMP002"},
            {"first_name": "Emily", "last_name": "Rodriguez", "email": "emily.rodriguez@school.edu", "employee_id": "EMP003"},
        ]
        
        for teacher_data in teachers_data:
            teacher_id = str(uuid.uuid4())
            now = datetime.utcnow()
            teacher = {
                "id": teacher_id,
                **teacher_data,
                "created_at": now,
                "updated_at": now,
            }
            store[TEACHERS][teacher_id] = teacher
    
    # Seed students
    if not store[STUDENTS]:
        students_data = [
            {"first_name": "Alice", "last_name": "Smith", "student_id": "STU001234", "email": "alice.smith@student.edu", "grade_level": "10", "status": "active"},
            {"first_name": "Bob", "last_name": "Wilson", "student_id": "STU001235", "email": "bob.wilson@student.edu", "grade_level": "11", "status": "active"},
            {"first_name": "Carol", "last_name": "Davis", "student_id": "STU001236", "email": "carol.davis@student.edu", "grade_level": "10", "status": "active"},
            {"first_name": "David", "last_name": "Brown", "student_id": "STU001237", "email": "david.brown@student.edu", "grade_level": "11", "status": "active"},
            {"first_name": "Emma", "last_name": "Garcia", "student_id": "STU001238", "email": "emma.garcia@student.edu", "grade_level": "12", "status": "active"},
        ]
        
        for student_data in students_data:
            student_id = str(uuid.uuid4())
            now = datetime.utcnow()
            student = {
                "id": student_id,
                **student_data,
                "created_at": now,
                "updated_at": now,
            }
            store[STUDENTS][student_id] = student
    
    # Seed classes
    if not store[CLASSES]:
        teacher_ids = list(store[TEACHERS].keys())
        classes_data = [
            {
                "name": "Advanced Mathematics", 
                "description": "Calculus and advanced algebra",
                "teacher_id": teacher_ids[0],
                "schedule": {"days": ["monday", "wednesday", "friday"], "start_time": "09:00", "end_time": "10:30"},
                "room": "Math-101"
            },
            {
                "name": "English Literature",
                "description": "Classic and modern literature analysis", 
                "teacher_id": teacher_ids[1],
                "schedule": {"days": ["tuesday", "thursday"], "start_time": "11:00", "end_time": "12:30"},
                "room": "Eng-205"
            },
            {
                "name": "World History",
                "description": "Comprehensive world history from ancient to modern times",
                "teacher_id": teacher_ids[2], 
                "schedule": {"days": ["monday", "tuesday", "wednesday", "thursday", "friday"], "start_time": "14:00", "end_time": "15:00"},
                "room": "Hist-150"
            },
        ]
        
        for class_data in classes_data:
            class_id = str(uuid.uuid4())
            now = datetime.utcnow()
            class_obj = {
                "id": class_id,
                **class_data,
                "created_at": now,
                "updated_at": now,
            }
            store[CLASSES][class_id] = class_obj
    
    # Seed enrollments
    if not store[ENROLLMENTS]:
        student_ids = list(store[STUDENTS].keys())
        class_ids = list(store[CLASSES].keys())
        
        # Enroll each student in 2-3 classes
        enrollments = []
        for i, student_id in enumerate(student_ids):
            # Each student gets enrolled in different classes
            for j in range(2):  # 2 classes per student
                class_index = (i + j) % len(class_ids)
                enrollments.append({
                    "student_id": student_id,
                    "class_id": class_ids[class_index],
                    "status": "active"
                })
        
        for enrollment_data in enrollments:
            enrollment_id = str(uuid.uuid4())
            now = datetime.utcnow()
            enrollment = {
                "id": enrollment_id,
                **enrollment_data,
                "enrolled_at": now,
                "created_at": now,
                "updated_at": now,
            }
            store[ENROLLMENTS][enrollment_id] = enrollment
    
    # Seed attendance records for the past week
    if not store[ATTENDANCE]:
        today = date.today()
        
        # Create attendance for last 5 school days
        for day_offset in range(5):
            attendance_date = today - timedelta(days=day_offset)
            if attendance_date.weekday() >= 5:  # Skip weekends
                continue
                
            # Create attendance for each enrollment
            for enrollment in store[ENROLLMENTS].values():
                if enrollment["status"] != "active":
                    continue
                
                # 80% chance of being present, 15% late, 5% absent
                import random
                rand = random.random()
                if rand < 0.8:
                    status = "present"
                    check_in_time = datetime.combine(attendance_date, datetime.min.time().replace(hour=9, minute=random.randint(0, 10)))
                elif rand < 0.95:
                    status = "late"  
                    check_in_time = datetime.combine(attendance_date, datetime.min.time().replace(hour=9, minute=random.randint(20, 45)))
                else:
                    status = "absent"
                    check_in_time = None
                
                attendance_id = str(uuid.uuid4())
                now = datetime.utcnow()
                attendance = {
                    "id": attendance_id,
                    "student_id": enrollment["student_id"],
                    "class_id": enrollment["class_id"],
                    "date": attendance_date.isoformat(),
                    "status": status,
                    "check_in_time": check_in_time.isoformat() + "Z" if check_in_time else None,
                    "check_in_method": "manual",
                    "notes": None,
                    "created_at": now,
                    "updated_at": now,
                }
                store[ATTENDANCE][attendance_id] = attendance