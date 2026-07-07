import uuid
import jwt
from datetime import datetime, date, time, timedelta
from typing import Any, Optional, Dict, List
from fastapi import HTTPException, UploadFile
from src.schemas import (
    LoginResponse, AttendanceListResponse, AttendanceRecordResponse,
    AttendanceSummary, AttendanceTrends, WeeklyData, TrendsComparison,
    ReportRequest, ReportResponse, NotificationPreferences,
    NotificationPreferencesRequest, ImportResponse, ImportJob
)
from src.database import get_store

# JWT Secret (in production, use environment variable)
JWT_SECRET = "your-secret-key-here"
JWT_ALGORITHM = "HS256"

# Collection names
_STUDENTS = "students"
_ATTENDANCE_RECORDS = "attendance_records"
_NOTIFICATION_PREFERENCES = "notification_preferences"
_IMPORT_JOBS = "import_jobs"
_AUTH_SESSIONS = "auth_sessions"

def authenticate_parent(store: dict[str, Any], access_code: str) -> LoginResponse:
    """Authenticate parent with access code and return JWT token."""
    # Find student by access code (case-insensitive)
    student = None
    for s in store[_STUDENTS].values():
        if s["access_code"].lower() == access_code.lower():
            student = s
            break
    
    if not student:
        raise HTTPException(status_code=401, detail="Invalid access code")
    
    # Create JWT token
    expires_at = datetime.utcnow() + timedelta(minutes=30)
    payload = {
        "student_id": student["id"],
        "exp": expires_at,
        "iat": datetime.utcnow()
    }
    token = jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)
    
    return LoginResponse(
        token=token,
        student_id=student["id"],
        expires_at=expires_at
    )

def get_student_attendance(
    store: dict[str, Any],
    student_id: str,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    status: Optional[str] = None,
    page: int = 1,
    page_size: int = 30
) -> AttendanceListResponse:
    """Get student attendance records with filtering and pagination."""
    # Verify student exists
    if student_id not in store[_STUDENTS]:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Get all attendance records for the student
    records = []
    for record in store[_ATTENDANCE_RECORDS].values():
        if record["student_id"] == student_id:
            records.append(record)
    
    # Apply filters
    if start_date:
        start = datetime.strptime(start_date, "%Y-%m-%d").date()
        records = [r for r in records if datetime.fromisoformat(r["date"]).date() >= start]
    
    if end_date:
        end = datetime.strptime(end_date, "%Y-%m-%d").date()
        records = [r for r in records if datetime.fromisoformat(r["date"]).date() <= end]
    
    if status:
        records = [r for r in records if r["status"] == status]
    
    # Sort by date (newest first)
    records.sort(key=lambda r: r["date"], reverse=True)
    
    # Paginate
    total = len(records)
    start_idx = (page - 1) * page_size
    paginated_records = records[start_idx:start_idx + page_size]
    
    # Convert to response format
    data = []
    for record in paginated_records:
        # Convert date string back to date object for response
        record_copy = record.copy()
        if isinstance(record_copy["date"], str):
            record_copy["date"] = datetime.fromisoformat(record_copy["date"]).date()
        if record_copy.get("arrival_time") and isinstance(record_copy["arrival_time"], str):
            record_copy["arrival_time"] = datetime.fromisoformat(f"2023-01-01T{record_copy['arrival_time']}").time()
        if record_copy.get("departure_time") and isinstance(record_copy["departure_time"], str):
            record_copy["departure_time"] = datetime.fromisoformat(f"2023-01-01T{record_copy['departure_time']}").time()
        data.append(AttendanceRecordResponse(**record_copy))
    
    return AttendanceListResponse(
        data=data,
        total=total,
        page=page,
        page_size=page_size
    )

def get_attendance_summary(store: dict[str, Any], student_id: str, period: str) -> AttendanceSummary:
    """Get attendance summary statistics for a period."""
    # Verify student exists
    if student_id not in store[_STUDENTS]:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Calculate date range based on period
    today = date.today()
    if period == "current_month":
        start_date = today.replace(day=1)
        end_date = today
    elif period == "last_30_days":
        start_date = today - timedelta(days=30)
        end_date = today
    elif period == "current_year":
        start_date = today.replace(month=1, day=1)
        end_date = today
    else:
        raise HTTPException(status_code=400, detail="Invalid period")
    
    # Get attendance records in the period
    records = []
    for record in store[_ATTENDANCE_RECORDS].values():
        if record["student_id"] == student_id:
            record_date = datetime.fromisoformat(record["date"]).date()
            if start_date <= record_date <= end_date:
                records.append(record)
    
    # Calculate summary statistics
    total_days = len(records)
    present_days = sum(1 for r in records if r["status"] in ["present", "late"])
    absent_days = sum(1 for r in records if r["status"] == "absent")
    late_days = sum(1 for r in records if r["status"] == "late")
    excused_days = sum(1 for r in records if r["status"] == "excused")
    early_departure_days = sum(1 for r in records if r["status"] == "early_departure")
    
    # Calculate rates
    if total_days > 0:
        attendance_rate = (present_days / total_days) * 100
        punctuality_rate = ((present_days - late_days) / present_days * 100) if present_days > 0 else 0
    else:
        attendance_rate = 0
        punctuality_rate = 0
    
    # Calculate average minutes late
    late_records = [r for r in records if r["status"] == "late" and r.get("minutes_late")]
    avg_minutes_late = sum(r["minutes_late"] for r in late_records) / len(late_records) if late_records else None
    
    return AttendanceSummary(
        total_days=total_days,
        present_days=present_days,
        absent_days=absent_days,
        late_days=late_days,
        excused_days=excused_days,
        early_departure_days=early_departure_days,
        attendance_rate=round(attendance_rate, 2),
        punctuality_rate=round(punctuality_rate, 2),
        avg_minutes_late=round(avg_minutes_late, 2) if avg_minutes_late else None
    )

def get_attendance_trends(store: dict[str, Any], student_id: str, weeks: int) -> AttendanceTrends:
    """Get attendance trend data for charts."""
    # Verify student exists
    if student_id not in store[_STUDENTS]:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Calculate date range (last N weeks)
    today = date.today()
    start_date = today - timedelta(weeks=weeks)
    
    # Get attendance records in the period
    records = []
    for record in store[_ATTENDANCE_RECORDS].values():
        if record["student_id"] == student_id:
            record_date = datetime.fromisoformat(record["date"]).date()
            if start_date <= record_date <= today:
                records.append(record)
    
    # Group records by week
    weekly_data = []
    current_week_start = start_date
    
    while current_week_start <= today:
        week_end = current_week_start + timedelta(days=6)
        week_records = [
            r for r in records
            if current_week_start <= datetime.fromisoformat(r["date"]).date() <= week_end
        ]
        
        if week_records:
            present_count = sum(1 for r in week_records if r["status"] in ["present", "late"])
            total_count = len(week_records)
            attendance_rate = (present_count / total_count * 100) if total_count > 0 else 0
            late_count = sum(1 for r in week_records if r["status"] == "late")
        else:
            attendance_rate = 0
            late_count = 0
        
        weekly_data.append(WeeklyData(
            week_start=current_week_start,
            attendance_rate=round(attendance_rate, 2),
            late_count=late_count
        ))
        
        current_week_start += timedelta(weeks=1)
    
    # Calculate punctuality index (percentage of on-time arrivals)
    present_records = [r for r in records if r["status"] in ["present", "late"]]
    on_time_records = [r for r in present_records if r["status"] == "present"]
    punctuality_index = (len(on_time_records) / len(present_records) * 100) if present_records else 0
    
    # Calculate comparisons (simplified for demo)
    current_week_vs_previous = 5.2 if len(weekly_data) >= 2 else 0
    current_month_vs_previous = -2.1 if len(weekly_data) >= 4 else 0
    
    return AttendanceTrends(
        weekly_data=weekly_data,
        punctuality_index=round(punctuality_index, 2),
        comparison=TrendsComparison(
            current_week_vs_previous=current_week_vs_previous,
            current_month_vs_previous=current_month_vs_previous
        )
    )

def generate_report(store: dict[str, Any], student_id: str, request: ReportRequest) -> ReportResponse:
    """Generate attendance report."""
    # Verify student exists
    if student_id not in store[_STUDENTS]:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Generate report (simplified for demo)
    report_id = str(uuid.uuid4())
    download_url = f"/api/v1/reports/{report_id}/download"
    expires_at = datetime.utcnow() + timedelta(hours=24)
    
    return ReportResponse(
        id=report_id,
        download_url=download_url,
        expires_at=expires_at
    )

def get_notification_preferences(store: dict[str, Any], student_id: str) -> NotificationPreferences:
    """Get notification preferences for a student."""
    # Verify student exists
    if student_id not in store[_STUDENTS]:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Find preferences for this student
    prefs = None
    for p in store[_NOTIFICATION_PREFERENCES].values():
        if p["student_id"] == student_id:
            prefs = p
            break
    
    if not prefs:
        raise HTTPException(status_code=404, detail="Notification preferences not found")
    
    return NotificationPreferences(**prefs)

def update_notification_preferences(
    store: dict[str, Any],
    student_id: str,
    data: NotificationPreferencesRequest
) -> NotificationPreferences:
    """Update notification preferences for a student."""
    # Verify student exists
    if student_id not in store[_STUDENTS]:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Find existing preferences
    prefs = None
    for p in store[_NOTIFICATION_PREFERENCES].values():
        if p["student_id"] == student_id:
            prefs = p
            break
    
    if not prefs:
        raise HTTPException(status_code=404, detail="Notification preferences not found")
    
    # Update preferences
    for field, value in data.model_dump().items():
        prefs[field] = value
    prefs["updated_at"] = datetime.utcnow()
    
    return NotificationPreferences(**prefs)

def import_attendance_data(store: dict[str, Any], file: UploadFile, import_strategy: str) -> ImportResponse:
    """Import attendance data from CSV/Excel file."""
    # Create import job
    job_id = str(uuid.uuid4())
    job = {
        "id": job_id,
        "filename": file.filename,
        "status": "queued",
        "import_strategy": import_strategy,
        "total_records": 0,
        "processed_records": 0,
        "error_count": 0,
        "error_details": None,
        "completed_at": None,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    
    store[_IMPORT_JOBS][job_id] = job
    
    # In a real implementation, this would queue the job for background processing
    # For demo, we'll mark it as processing
    job["status"] = "processing"
    
    return ImportResponse(
        job_id=job_id,
        status="processing"
    )

def get_import_status(store: dict[str, Any], job_id: str) -> ImportJob:
    """Get import job status."""
    if job_id not in store[_IMPORT_JOBS]:
        raise HTTPException(status_code=404, detail="Import job not found")
    
    job = store[_IMPORT_JOBS][job_id]
    return ImportJob(**job)

def create_student(store: dict[str, Any], data: Dict[str, Any]) -> Dict[str, Any]:
    """Create a new student record."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data,
        "created_at": now,
        "updated_at": now,
    }
    store[_STUDENTS][record_id] = record
    return record

def create_attendance_record(store: dict[str, Any], data: Dict[str, Any]) -> Dict[str, Any]:
    """Create a new attendance record."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Convert date and time objects to ISO strings for storage
    if isinstance(data.get("date"), date):
        data["date"] = data["date"].isoformat()
    if isinstance(data.get("arrival_time"), time):
        data["arrival_time"] = data["arrival_time"].isoformat()
    if isinstance(data.get("departure_time"), time):
        data["departure_time"] = data["departure_time"].isoformat()
    
    record = {
        "id": record_id,
        **data,
        "created_at": now,
        "updated_at": now,
    }
    store[_ATTENDANCE_RECORDS][record_id] = record
    return record

def create_notification_preferences(store: dict[str, Any], data: Dict[str, Any]) -> Dict[str, Any]:
    """Create notification preferences for a student."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data,
        "created_at": now,
        "updated_at": now,
    }
    store[_NOTIFICATION_PREFERENCES][record_id] = record
    return record

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed students
    if not store[_STUDENTS]:
        students_data = [
            {
                "student_number": "STU-001",
                "first_name": "Emma",
                "last_name": "Johnson",
                "access_code": "EMJ2024",
                "grade_level": "Grade 5"
            },
            {
                "student_number": "STU-002",
                "first_name": "Liam",
                "last_name": "Smith",
                "access_code": "LIS2024",
                "grade_level": "Grade 4"
            },
            {
                "student_number": "STU-003",
                "first_name": "Olivia",
                "last_name": "Brown",
                "access_code": "OLB2024",
                "grade_level": "Grade 6"
            }
        ]
        
        for student_data in students_data:
            student = create_student(store, student_data)
            
            # Create notification preferences for each student
            prefs_data = {
                "student_id": student["id"],
                "email": f"{student['first_name'].lower()}.{student['last_name'].lower()}@parent.com",
                "phone": "+1234567890",
                "absence_alerts": True,
                "late_alerts": True,
                "trend_warnings": True,
                "email_enabled": True,
                "sms_enabled": False
            }
            create_notification_preferences(store, prefs_data)
    
    # Seed attendance records
    if not store[_ATTENDANCE_RECORDS]:
        students = list(store[_STUDENTS].values())
        today = date.today()
        
        for student in students:
            # Create attendance records for the last 30 days
            for i in range(30):
                record_date = today - timedelta(days=i)
                
                # Skip weekends
                if record_date.weekday() >= 5:
                    continue
                
                # Random attendance status (mostly present)
                import random
                statuses = ["present"] * 7 + ["late"] * 2 + ["absent"] * 1
                status = random.choice(statuses)
                
                arrival_time = None
                minutes_late = None
                
                if status in ["present", "late"]:
                    if status == "late":
                        minutes_late = random.randint(5, 45)
                        arrival_time = time(8, 30 + minutes_late // 60, minutes_late % 60)
                    else:
                        arrival_time = time(8, random.randint(15, 29))
                
                attendance_data = {
                    "student_id": student["id"],
                    "date": record_date,
                    "status": status,
                    "arrival_time": arrival_time,
                    "departure_time": time(15, 30) if status in ["present", "late"] else None,
                    "notes": "Dentist appointment" if status == "absent" and random.random() < 0.3 else None,
                    "minutes_late": minutes_late
                }
                
                create_attendance_record(store, attendance_data)