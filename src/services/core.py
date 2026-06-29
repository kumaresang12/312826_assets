import uuid
import hashlib
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from src.schemas import (
    StudentCreate, StudentUpdate, AttendanceRecordCreate,
    AttendanceMarkRequest, BulkAttendanceRequest,
    LoginResponse, TeacherResponse, DashboardResponse, AttendanceSummary,
    ClassResponse, ClassListResponse, RosterResponse,
    AttendanceRecordResponse, AttendanceDetailResponse, AttendanceRecordListResponse,
    AttendanceMarkResponse, BulkAttendanceResponse,
    DailySummaryResponse, ClassSummary, StudentAttendanceReportResponse,
    DateRange, AttendanceRecord
)
from fastapi import HTTPException
from src.database import get_store

# Authentication
def login_teacher(store: dict[str, Any], username: str, password: str) -> LoginResponse:
    teachers = store["teachers"]
    teacher = None
    for t in teachers.values():
        if t["username"] == username:
            teacher = t
            break
    
    if not teacher or not _verify_password(password, teacher["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Generate simple token (in production, use JWT)
    token = f"token_{teacher['id']}"
    
    return LoginResponse(
        teacher=TeacherResponse(**teacher),
        token=token
    )

def _hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

def _verify_password(password: str, password_hash: str) -> bool:
    return hashlib.sha256(password.encode()).hexdigest() == password_hash

# Dashboard
def get_dashboard(store: dict[str, Any]) -> DashboardResponse:
    classes = list(store["classes"].values())
    today = date.today()
    
    # Count classes with attendance records for today
    attendance_records = store["attendance_records"]
    marked_today = 0
    pending_today = 0
    
    for class_obj in classes:
        class_id = class_obj["id"]
        has_record_today = any(
            record["class_id"] == class_id and record["date"] == today
            for record in attendance_records.values()
        )
        
        if has_record_today:
            record = next(
                record for record in attendance_records.values()
                if record["class_id"] == class_id and record["date"] == today
            )
            if record["submitted"]:
                marked_today += 1
            else:
                pending_today += 1
        else:
            pending_today += 1
    
    # Get recent classes with attendance status
    recent_classes = []
    for class_obj in classes[:5]:  # Limit to 5 recent classes
        class_resp = _build_class_response(store, class_obj)
        recent_classes.append(class_resp)
    
    return DashboardResponse(
        classes_today=len(classes),
        attendance_summary=AttendanceSummary(
            marked=marked_today,
            pending=pending_today
        ),
        recent_classes=recent_classes
    )

# Classes
def get_classes(store: dict[str, Any], page: int = 1, page_size: int = 20) -> ClassListResponse:
    classes = list(store["classes"].values())
    
    # Sort by created_at descending
    classes.sort(key=lambda x: x["created_at"], reverse=True)
    
    # Paginate
    total = len(classes)
    start = (page - 1) * page_size
    paginated = classes[start:start + page_size]
    
    # Build response objects
    items = [_build_class_response(store, class_obj) for class_obj in paginated]
    
    return ClassListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        has_more=start + page_size < total
    )

def get_class(store: dict[str, Any], class_id: str) -> Optional[ClassResponse]:
    class_obj = store["classes"].get(class_id)
    if not class_obj:
        return None
    return _build_class_response(store, class_obj)

def _build_class_response(store: dict[str, Any], class_obj: dict) -> ClassResponse:
    # Count enrolled students
    enrollments = store["enrollments"]
    student_count = sum(
        1 for enrollment in enrollments.values()
        if enrollment["class_id"] == class_obj["id"] and enrollment["active"]
    )
    
    # Check if attendance marked today
    today = date.today()
    attendance_records = store["attendance_records"]
    attendance_marked_today = any(
        record["class_id"] == class_obj["id"] and 
        record["date"] == today and 
        record["submitted"]
        for record in attendance_records.values()
    )
    
    return ClassResponse(
        id=class_obj["id"],
        name=class_obj["name"],
        grade=class_obj["grade"],
        section=class_obj["section"],
        subject=class_obj["subject"],
        student_count=student_count,
        attendance_marked_today=attendance_marked_today,
        created_at=class_obj["created_at"],
        updated_at=class_obj["updated_at"]
    )

# Class roster
def get_class_roster(store: dict[str, Any], class_id: str, search: Optional[str] = None,
                    status: Optional[str] = None, page: int = 1, page_size: int = 20) -> RosterResponse:
    # Verify class exists
    if class_id not in store["classes"]:
        raise HTTPException(status_code=404, detail="Class not found")
    
    # Get enrolled students
    enrollments = store["enrollments"]
    enrolled_student_ids = [
        enrollment["student_id"] for enrollment in enrollments.values()
        if enrollment["class_id"] == class_id and enrollment["active"]
    ]
    
    students = [
        student for student in store["students"].values()
        if student["id"] in enrolled_student_ids
    ]
    
    # Apply filters
    if search:
        search_lower = search.lower()
        students = [
            s for s in students 
            if search_lower in s["first_name"].lower() or 
               search_lower in s["last_name"].lower() or
               search_lower in s["student_number"].lower()
        ]
    
    if status:
        students = [s for s in students if s["status"] == status]
    
    # Sort by last name, first name
    students.sort(key=lambda s: (s["last_name"], s["first_name"]))
    
    # Paginate
    total = len(students)
    start = (page - 1) * page_size
    paginated = students[start:start + page_size]
    
    return RosterResponse(
        items=paginated,
        total=total,
        page=page,
        page_size=page_size,
        has_more=start + page_size < total
    )

# Students
def create_student(store: dict[str, Any], data: StudentCreate) -> dict:
    # Check for duplicate student number
    students = store["students"]
    if any(s["student_number"] == data.student_number for s in students.values()):
        raise HTTPException(status_code=400, detail="Student number already exists")
    
    student_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    student = {
        "id": student_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    
    students[student_id] = student
    return student

def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    students = store["students"]
    student = students.get(student_id)
    if not student:
        return None
    
    # Apply updates
    for field, value in data.model_dump(exclude_unset=True).items():
        student[field] = value
    
    student["updated_at"] = datetime.utcnow()
    return student

def delete_student(store: dict[str, Any], student_id: str) -> bool:
    students = store["students"]
    if student_id not in students:
        return False
    
    # Soft delete by setting status to transferred
    students[student_id]["status"] = "transferred"
    students[student_id]["updated_at"] = datetime.utcnow()
    
    # Deactivate enrollments
    enrollments = store["enrollments"]
    for enrollment in enrollments.values():
        if enrollment["student_id"] == student_id:
            enrollment["active"] = False
            enrollment["updated_at"] = datetime.utcnow()
    
    return True

# Attendance Records
def create_attendance_record(store: dict[str, Any], data: AttendanceRecordCreate) -> dict:
    # Verify class exists
    if data.class_id not in store["classes"]:
        raise HTTPException(status_code=404, detail="Class not found")
    
    # Validate date constraints
    today = date.today()
    if data.date > today:
        raise HTTPException(status_code=400, detail="Cannot create attendance record for future dates")
    
    if data.date < today - timedelta(days=30):
        raise HTTPException(status_code=400, detail="Cannot create attendance record for dates older than 30 days")
    
    # Check for existing record
    attendance_records = store["attendance_records"]
    existing = any(
        record["class_id"] == data.class_id and record["date"] == data.date
        for record in attendance_records.values()
    )
    if existing:
        raise HTTPException(status_code=400, detail="Attendance record already exists for this class and date")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Get first teacher (in real app, use authenticated teacher)
    teachers = list(store["teachers"].values())
    teacher_id = teachers[0]["id"] if teachers else str(uuid.uuid4())
    
    record = {
        "id": record_id,
        "class_id": data.class_id,
        "teacher_id": teacher_id,
        "date": data.date,
        "submitted": False,
        "submitted_at": None,
        "created_at": now,
        "updated_at": now
    }
    
    attendance_records[record_id] = record
    
    # Create attendance details for all enrolled students
    enrollments = store["enrollments"]
    enrolled_student_ids = [
        enrollment["student_id"] for enrollment in enrollments.values()
        if enrollment["class_id"] == data.class_id and enrollment["active"]
    ]
    
    attendance_details = store["attendance_details"]
    for student_id in enrolled_student_ids:
        detail_id = str(uuid.uuid4())
        detail = {
            "id": detail_id,
            "attendance_record_id": record_id,
            "student_id": student_id,
            "status": "not_marked",
            "notes": None,
            "created_at": now,
            "updated_at": now
        }
        attendance_details[detail_id] = detail
    
    return _build_attendance_record_response(store, record)

def get_attendance_record(store: dict[str, Any], record_id: str) -> Optional[dict]:
    record = store["attendance_records"].get(record_id)
    if not record:
        return None
    return _build_attendance_record_response(store, record)

def get_attendance_records(store: dict[str, Any], class_id: Optional[str] = None,
                          student_id: Optional[str] = None, date_from: Optional[date] = None,
                          date_to: Optional[date] = None, status: Optional[str] = None,
                          page: int = 1, page_size: int = 20) -> AttendanceRecordListResponse:
    records = list(store["attendance_records"].values())
    
    # Apply filters
    if class_id:
        records = [r for r in records if r["class_id"] == class_id]
    
    if date_from:
        records = [r for r in records if r["date"] >= date_from]
    
    if date_to:
        records = [r for r in records if r["date"] <= date_to]
    
    if student_id or status:
        # Filter by attendance details
        filtered_record_ids = set()
        attendance_details = store["attendance_details"]
        
        for detail in attendance_details.values():
            if student_id and detail["student_id"] != student_id:
                continue
            if status and detail["status"] != status:
                continue
            filtered_record_ids.add(detail["attendance_record_id"])
        
        records = [r for r in records if r["id"] in filtered_record_ids]
    
    # Sort by date descending
    records.sort(key=lambda r: r["date"], reverse=True)
    
    # Paginate
    total = len(records)
    start = (page - 1) * page_size
    paginated = records[start:start + page_size]
    
    # Build response objects
    items = [_build_attendance_record_response(store, record) for record in paginated]
    
    return AttendanceRecordListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        has_more=start + page_size < total
    )

def _build_attendance_record_response(store: dict[str, Any], record: dict) -> AttendanceRecordResponse:
    # Get attendance details for this record
    attendance_details = store["attendance_details"]
    details = [
        detail for detail in attendance_details.values()
        if detail["attendance_record_id"] == record["id"]
    ]
    
    # Build detail responses with student info
    detail_responses = []
    students = store["students"]
    for detail in details:
        student = students.get(detail["student_id"])
        detail_response = AttendanceDetailResponse(
            id=detail["id"],
            student_id=detail["student_id"],
            status=detail["status"],
            notes=detail["notes"],
            student=student,
            created_at=detail["created_at"],
            updated_at=detail["updated_at"]
        )
        detail_responses.append(detail_response)
    
    return AttendanceRecordResponse(
        id=record["id"],
        class_id=record["class_id"],
        date=record["date"],
        submitted=record["submitted"],
        submitted_at=record["submitted_at"],
        attendance_details=detail_responses,
        created_at=record["created_at"],
        updated_at=record["updated_at"]
    )

# Mark Attendance
def mark_attendance(store: dict[str, Any], request: AttendanceMarkRequest) -> AttendanceMarkResponse:
    # Get attendance record
    attendance_records = store["attendance_records"]
    record = attendance_records.get(request.record_id)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    
    # Check if already submitted
    if record["submitted"]:
        raise HTTPException(status_code=400, detail="Cannot modify submitted attendance record")
    
    # Validate date constraint (not older than 30 days)
    if record["date"] < date.today() - timedelta(days=30):
        raise HTTPException(status_code=400, detail="Cannot mark attendance for records older than 30 days")
    
    attendance_details = store["attendance_details"]
    marked_count = 0
    total_students = 0
    
    # Count total students for this record
    total_students = sum(
        1 for detail in attendance_details.values()
        if detail["attendance_record_id"] == request.record_id
    )
    
    # Update attendance marks
    for mark in request.attendance_marks:
        # Find corresponding detail
        detail = next(
            (d for d in attendance_details.values() 
             if d["attendance_record_id"] == request.record_id and d["student_id"] == mark.student_id),
            None
        )
        
        if not detail:
            raise HTTPException(status_code=404, detail=f"Student {mark.student_id} not found in this class")
        
        # Update the detail
        detail["status"] = mark.status
        detail["notes"] = mark.notes
        detail["updated_at"] = datetime.utcnow()
        
        if mark.status != "not_marked":
            marked_count += 1
    
    # Check if all students are marked and auto-submit
    all_marked = all(
        detail["status"] != "not_marked"
        for detail in attendance_details.values()
        if detail["attendance_record_id"] == request.record_id
    )
    
    if all_marked:
        record["submitted"] = True
        record["submitted_at"] = datetime.utcnow()
        record["updated_at"] = datetime.utcnow()
    
    return AttendanceMarkResponse(
        record_id=request.record_id,
        marked_count=marked_count,
        total_students=total_students,
        message="Attendance marked successfully" + (" and submitted" if all_marked else "")
    )

# Bulk Actions
def bulk_attendance_actions(store: dict[str, Any], request: BulkAttendanceRequest) -> BulkAttendanceResponse:
    # Get attendance record
    attendance_records = store["attendance_records"]
    record = attendance_records.get(request.record_id)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    
    # Check if already submitted
    if record["submitted"]:
        raise HTTPException(status_code=400, detail="Cannot modify submitted attendance record")
    
    attendance_details = store["attendance_details"]
    details = [
        detail for detail in attendance_details.values()
        if detail["attendance_record_id"] == request.record_id
    ]
    
    # If student_ids specified, filter to those students
    if request.student_ids:
        details = [d for d in details if d["student_id"] in request.student_ids]
    
    affected_count = 0
    now = datetime.utcnow()
    
    if request.action == "mark_all_present":
        for detail in details:
            detail["status"] = "present"
            detail["updated_at"] = now
            affected_count += 1
        message = f"Marked {affected_count} students as present"
    
    elif request.action == "mark_all_absent":
        for detail in details:
            detail["status"] = "absent"
            detail["updated_at"] = now
            affected_count += 1
        message = f"Marked {affected_count} students as absent"
    
    elif request.action == "clear_all":
        for detail in details:
            detail["status"] = "not_marked"
            detail["notes"] = None
            detail["updated_at"] = now
            affected_count += 1
        message = f"Cleared attendance for {affected_count} students"
    
    elif request.action == "undo_last":
        # Simple implementation - clear all (in real app, maintain change history)
        for detail in details:
            detail["status"] = "not_marked"
            detail["notes"] = None
            detail["updated_at"] = now
            affected_count += 1
        message = f"Undid last changes for {affected_count} students"
    
    else:
        raise HTTPException(status_code=400, detail="Invalid bulk action")
    
    # Update record status
    record["submitted"] = False
    record["submitted_at"] = None
    record["updated_at"] = now
    
    return BulkAttendanceResponse(
        affected_count=affected_count,
        message=message
    )

# Reports
def get_daily_summary(store: dict[str, Any], report_date: date, class_id: Optional[str] = None) -> DailySummaryResponse:
    attendance_details = store["attendance_details"]
    attendance_records = store["attendance_records"]
    
    # Get all attendance records for the date
    records_for_date = [
        record for record in attendance_records.values()
        if record["date"] == report_date
    ]
    
    if class_id:
        records_for_date = [r for r in records_for_date if r["class_id"] == class_id]
    
    # Get all attendance details for these records
    record_ids = [r["id"] for r in records_for_date]
    details_for_date = [
        detail for detail in attendance_details.values()
        if detail["attendance_record_id"] in record_ids
    ]
    
    # Count by status
    status_counts = {
        "present": 0,
        "absent": 0,
        "tardy": 0,
        "excused": 0,
        "not_marked": 0
    }
    
    for detail in details_for_date:
        status = detail["status"]
        if status in status_counts:
            status_counts[status] += 1
    
    total_students = len(details_for_date)
    
    # Build class summary
    classes = store["classes"]
    class_summaries = []
    for record in records_for_date:
        class_obj = classes.get(record["class_id"])
        if class_obj:
            class_summaries.append(ClassSummary(
                class_id=record["class_id"],
                class_name=class_obj["name"],
                submitted=record["submitted"]
            ))
    
    return DailySummaryResponse(
        date=report_date,
        total_students=total_students,
        present=status_counts["present"],
        absent=status_counts["absent"],
        tardy=status_counts["tardy"],
        excused=status_counts["excused"],
        not_marked=status_counts["not_marked"],
        classes=class_summaries
    )

def get_student_attendance_report(store: dict[str, Any], student_id: str, 
                                date_from: date, date_to: date) -> StudentAttendanceReportResponse:
    # Verify student exists
    students = store["students"]
    student = students.get(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Get attendance details for this student in date range
    attendance_details = store["attendance_details"]
    attendance_records = store["attendance_records"]
    
    student_details = [
        detail for detail in attendance_details.values()
        if detail["student_id"] == student_id
    ]
    
    # Filter by date range
    records_in_range = []
    for detail in student_details:
        record = attendance_records.get(detail["attendance_record_id"])
        if record and date_from <= record["date"] <= date_to:
            records_in_range.append({
                "date": record["date"],
                "status": detail["status"],
                "notes": detail["notes"]
            })
    
    # Sort by date
    records_in_range.sort(key=lambda x: x["date"])
    
    # Calculate statistics
    total_days = len(records_in_range)
    present_days = sum(1 for r in records_in_range if r["status"] == "present")
    absent_days = sum(1 for r in records_in_range if r["status"] == "absent")
    tardy_days = sum(1 for r in records_in_range if r["status"] == "tardy")
    excused_days = sum(1 for r in records_in_range if r["status"] == "excused")
    
    # Calculate attendance rate (present + excused / total)
    attendance_rate = 0.0
    if total_days > 0:
        attendance_rate = ((present_days + excused_days) / total_days) * 100
    
    # Build attendance records
    attendance_records_list = [
        AttendanceRecord(
            date=r["date"],
            status=r["status"],
            notes=r["notes"]
        )
        for r in records_in_range
    ]
    
    return StudentAttendanceReportResponse(
        student=student,
        date_range=DateRange(from_date=date_from, to_date=date_to),
        total_days=total_days,
        present_days=present_days,
        absent_days=absent_days,
        tardy_days=tardy_days,
        excused_days=excused_days,
        attendance_rate=attendance_rate,
        records=attendance_records_list
    )

# Seed data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed teachers
    if not store["teachers"]:
        teachers_data = [
            {
                "username": "jsmith",
                "password": "password123",
                "first_name": "John",
                "last_name": "Smith",
                "email": "john.smith@school.edu",
                "role": "teacher"
            },
            {
                "username": "mjohnson",
                "password": "password123", 
                "first_name": "Mary",
                "last_name": "Johnson",
                "email": "mary.johnson@school.edu",
                "role": "teacher"
            },
            {
                "username": "admin",
                "password": "admin123",
                "first_name": "Admin",
                "last_name": "User",
                "email": "admin@school.edu",
                "role": "administrator"
            }
        ]
        
        for teacher_data in teachers_data:
            teacher_id = str(uuid.uuid4())
            now = datetime.utcnow()
            teacher = {
                "id": teacher_id,
                "username": teacher_data["username"],
                "password_hash": _hash_password(teacher_data["password"]),
                "first_name": teacher_data["first_name"],
                "last_name": teacher_data["last_name"],
                "email": teacher_data["email"],
                "role": teacher_data["role"],
                "active": True,
                "created_at": now,
                "updated_at": now
            }
            store["teachers"][teacher_id] = teacher
    
    # Seed classes
    if not store["classes"]:
        teacher_ids = list(store["teachers"].keys())
        classes_data = [
            {"name": "Mathematics 101", "grade": "9", "section": "A", "subject": "Mathematics"},
            {"name": "English Literature", "grade": "10", "section": "B", "subject": "English"},
            {"name": "Biology Basics", "grade": "9", "section": "A", "subject": "Science"},
            {"name": "World History", "grade": "11", "section": "C", "subject": "History"}
        ]
        
        for i, class_data in enumerate(classes_data):
            class_id = str(uuid.uuid4())
            now = datetime.utcnow()
            class_obj = {
                "id": class_id,
                "name": class_data["name"],
                "grade": class_data["grade"],
                "section": class_data["section"],
                "subject": class_data["subject"],
                "teacher_id": teacher_ids[i % len(teacher_ids)],
                "active": True,
                "created_at": now,
                "updated_at": now
            }
            store["classes"][class_id] = class_obj
    
    # Seed students
    if not store["students"]:
        students_data = [
            {"student_number": "2024001", "first_name": "Alice", "last_name": "Brown", "grade": "9", "section": "A"},
            {"student_number": "2024002", "first_name": "Bob", "last_name": "Wilson", "grade": "9", "section": "A"},
            {"student_number": "2024003", "first_name": "Carol", "last_name": "Davis", "grade": "10", "section": "B"},
            {"student_number": "2024004", "first_name": "David", "last_name": "Miller", "grade": "10", "section": "B"},
            {"student_number": "2024005", "first_name": "Eva", "last_name": "Garcia", "grade": "11", "section": "C"},
            {"student_number": "2024006", "first_name": "Frank", "last_name": "Rodriguez", "grade": "9", "section": "A"},
            {"student_number": "2024007", "first_name": "Grace", "last_name": "Martinez", "grade": "10", "section": "B"}
        ]
        
        enrollment_date = date.today() - timedelta(days=30)
        
        for student_data in students_data:
            student_id = str(uuid.uuid4())
            now = datetime.utcnow()
            student = {
                "id": student_id,
                "student_number": student_data["student_number"],
                "first_name": student_data["first_name"],
                "last_name": student_data["last_name"],
                "grade": student_data["grade"],
                "section": student_data["section"],
                "status": "active",
                "enrollment_date": enrollment_date,
                "created_at": now,
                "updated_at": now
            }
            store["students"][student_id] = student
    
    # Seed enrollments
    if not store["enrollments"]:
        students = list(store["students"].values())
        classes = list(store["classes"].values())
        
        # Enroll students in classes based on grade and section
        for student in students:
            matching_classes = [
                c for c in classes 
                if c["grade"] == student["grade"] and c["section"] == student["section"]
            ]
            
            for class_obj in matching_classes:
                enrollment_id = str(uuid.uuid4())
                now = datetime.utcnow()
                enrollment = {
                    "id": enrollment_id,
                    "student_id": student["id"],
                    "class_id": class_obj["id"],
                    "enrolled_at": date.today() - timedelta(days=25),
                    "active": True,
                    "created_at": now,
                    "updated_at": now
                }
                store["enrollments"][enrollment_id] = enrollment
    
    # Seed some attendance records for the last few days
    if not store["attendance_records"]:
        classes = list(store["classes"].values())
        today = date.today()
        
        for days_ago in range(1, 4):  # Last 3 days
            record_date = today - timedelta(days=days_ago)
            
            for class_obj in classes[:2]:  # First 2 classes only
                record_id = str(uuid.uuid4())
                now = datetime.utcnow()
                
                # Get first teacher
                teachers = list(store["teachers"].values())
                teacher_id = teachers[0]["id"] if teachers else str(uuid.uuid4())
                
                record = {
                    "id": record_id,
                    "class_id": class_obj["id"],
                    "teacher_id": teacher_id,
                    "date": record_date,
                    "submitted": days_ago > 1,  # Only today's records are not submitted
                    "submitted_at": now if days_ago > 1 else None,
                    "created_at": now,
                    "updated_at": now
                }
                store["attendance_records"][record_id] = record
                
                # Create attendance details
                enrollments = store["enrollments"]
                enrolled_student_ids = [
                    e["student_id"] for e in enrollments.values()
                    if e["class_id"] == class_obj["id"] and e["active"]
                ]
                
                for student_id in enrolled_student_ids:
                    detail_id = str(uuid.uuid4())
                    # Simulate some attendance patterns
                    import random
                    statuses = ["present", "present", "present", "absent", "tardy"]  # Mostly present
                    status = random.choice(statuses) if days_ago > 1 else "not_marked"
                    
                    detail = {
                        "id": detail_id,
                        "attendance_record_id": record_id,
                        "student_id": student_id,
                        "status": status,
                        "notes": "Late due to bus delay" if status == "tardy" else None,
                        "created_at": now,
                        "updated_at": now
                    }
                    store["attendance_details"][detail_id] = detail