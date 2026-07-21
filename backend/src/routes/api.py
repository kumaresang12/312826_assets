from datetime import date
from typing import Optional, List
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from src.schemas import (
    UserRole, AttendanceStatus, StudentStatus,
    StudentCreate, StudentUpdate, Student,
    ClassCreate, ClassUpdate, Class,
    EnrollmentCreate, Enrollment, EnrolledStudent,
    AttendanceCreate, AttendanceUpdate, AttendanceRecord, BulkAttendanceResponse,
    AttendanceSummary, DashboardStats,
    PaginatedResponse
)
from src.services import core

router = APIRouter()


# ============ HEALTH CHECK ============

@router.get("/api/health")
def health_check():
    return {"status": "healthy", "service": "attendance-tracking"}


# ============ STUDENTS ============

@router.get("/api/students", response_model=PaginatedResponse)
def list_students(
    status: Optional[StudentStatus] = None,
    grade: Optional[str] = None,
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100)
):
    students, total = core.get_students(
        status=status,
        grade=grade,
        search=search,
        page=page,
        page_size=page_size
    )
    total_pages = (total + page_size - 1) // page_size
    return {
        "items": students,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


@router.post("/api/students", response_model=Student, status_code=201)
def create_student(data: StudentCreate):
    # Check for duplicate student_id
    existing = core.get_student_by_student_id(data.student_id)
    if existing:
        raise HTTPException(status_code=400, detail="Student ID already exists")
    
    student = core.create_student(
        student_id=data.student_id,
        first_name=data.first_name,
        last_name=data.last_name,
        email=data.email,
        phone=data.phone,
        grade=data.grade,
        date_of_birth=data.date_of_birth,
        enrollment_date=data.enrollment_date
    )
    return student


@router.get("/api/students/{id}", response_model=Student)
def get_student(id: str):
    student = core.get_student(id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@router.put("/api/students/{id}", response_model=Student)
def update_student(id: str, data: StudentUpdate):
    student = core.update_student(id, data.model_dump(exclude_unset=True))
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@router.delete("/api/students/{id}")
def delete_student(id: str):
    if not core.delete_student(id):
        raise HTTPException(status_code=404, detail="Student not found")
    return {"message": "Student deleted successfully"}


@router.get("/api/students/{id}/attendance")
def get_student_attendance(
    id: str,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100)
):
    student = core.get_student(id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    records, total = core.get_attendance_records(
        student_id=id,
        date_from=date_from,
        date_to=date_to,
        page=page,
        page_size=page_size
    )
    total_pages = (total + page_size - 1) // page_size
    return {
        "items": records,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


# ============ CLASSES ============

@router.get("/api/classes", response_model=PaginatedResponse)
def list_classes(
    teacher_id: Optional[str] = None,
    is_active: Optional[bool] = None,
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100)
):
    classes, total = core.get_classes(
        teacher_id=teacher_id,
        is_active=is_active,
        search=search,
        page=page,
        page_size=page_size
    )
    total_pages = (total + page_size - 1) // page_size
    return {
        "items": classes,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


@router.post("/api/classes", response_model=Class, status_code=201)
def create_class(data: ClassCreate):
    # Check for duplicate class_code
    existing = core.get_class_by_code(data.class_code)
    if existing:
        raise HTTPException(status_code=400, detail="Class code already exists")
    
    cls = core.create_class(
        class_code=data.class_code,
        name=data.name,
        subject=data.subject,
        description=data.description,
        room=data.room,
        teacher_id=data.teacher_id,
        schedule=data.schedule.model_dump() if data.schedule else None,
        max_students=data.max_students
    )
    return cls


@router.get("/api/classes/{id}", response_model=Class)
def get_class(id: str):
    cls = core.get_class(id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    # Add teacher name and enrolled count
    cls["enrolled_count"] = len(core.get_enrollments_by_class(id))
    if cls["teacher_id"]:
        teacher = core.get_user(cls["teacher_id"])
        cls["teacher_name"] = f"{teacher['first_name']} {teacher['last_name']}" if teacher else None
    else:
        cls["teacher_name"] = None
    
    return cls


@router.put("/api/classes/{id}", response_model=Class)
def update_class(id: str, data: ClassUpdate):
    updates = data.model_dump(exclude_unset=True)
    if "schedule" in updates and updates["schedule"]:
        updates["schedule"] = updates["schedule"]
    
    cls = core.update_class(id, updates)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    return cls


@router.delete("/api/classes/{id}")
def delete_class(id: str):
    if not core.delete_class(id):
        raise HTTPException(status_code=404, detail="Class not found")
    return {"message": "Class deleted successfully"}


@router.get("/api/classes/{id}/students", response_model=List[EnrolledStudent])
def get_class_students(id: str):
    cls = core.get_class(id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    return core.get_enrollments_by_class(id)


@router.post("/api/classes/{id}/students", status_code=201)
def enroll_student(id: str, data: EnrollmentCreate):
    cls = core.get_class(id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    student = core.get_student(data.student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    enrollment = core.create_enrollment(data.student_id, id)
    if not enrollment:
        raise HTTPException(status_code=400, detail="Student already enrolled in this class")
    
    return enrollment


@router.delete("/api/classes/{class_id}/students/{student_id}")
def remove_student_from_class(class_id: str, student_id: str):
    if not core.remove_enrollment(student_id, class_id):
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return {"message": "Student removed from class successfully"}


@router.get("/api/classes/{id}/attendance")
def get_class_attendance(
    id: str,
    date_val: Optional[date] = Query(None, alias="date"),
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100)
):
    cls = core.get_class(id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    # If specific date, use it for both from and to
    if date_val:
        date_from = date_val
        date_to = date_val
    
    records, total = core.get_attendance_records(
        class_id=id,
        date_from=date_from,
        date_to=date_to,
        page=page,
        page_size=page_size
    )
    total_pages = (total + page_size - 1) // page_size
    return {
        "items": records,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


# ============ ATTENDANCE ============

@router.get("/api/attendance", response_model=PaginatedResponse)
def list_attendance(
    class_id: Optional[str] = None,
    student_id: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    status: Optional[AttendanceStatus] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100)
):
    records, total = core.get_attendance_records(
        class_id=class_id,
        student_id=student_id,
        date_from=date_from,
        date_to=date_to,
        status=status,
        page=page,
        page_size=page_size
    )
    total_pages = (total + page_size - 1) // page_size
    return {
        "items": records,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


@router.post("/api/attendance/bulk", response_model=BulkAttendanceResponse)
def bulk_create_attendance(data: AttendanceCreate):
    cls = core.get_class(data.class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    # Default marked_by to the system user for now
    # In production, this would come from the authenticated user
    marked_by = "system"
    
    # Find a teacher user to use as marked_by
    users = core.get_users(role=UserRole.TEACHER)
    if users:
        marked_by = users[0]["id"]
    
    records_data = [r.model_dump() for r in data.records]
    result = core.bulk_create_attendance(
        class_id=data.class_id,
        date_val=data.date,
        records=records_data,
        marked_by=marked_by
    )
    return result


@router.get("/api/attendance/{id}", response_model=AttendanceRecord)
def get_attendance(id: str):
    record = core.get_attendance(id)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record


@router.put("/api/attendance/{id}", response_model=AttendanceRecord)
def update_attendance(id: str, data: AttendanceUpdate):
    # Default updated_by to system
    updated_by = "system"
    users = core.get_users(role=UserRole.TEACHER)
    if users:
        updated_by = users[0]["id"]
    
    record = core.update_attendance(id, data.model_dump(exclude_unset=True), updated_by)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record


@router.get("/api/attendance/summary")
def get_attendance_summary(
    student_id: Optional[str] = None,
    class_id: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None
):
    return core.get_attendance_summary(
        student_id=student_id,
        class_id=class_id,
        date_from=date_from,
        date_to=date_to
    )


# ============ REPORTS ============

@router.get("/api/reports/daily")
def get_daily_report(report_date: Optional[date] = Query(None, alias="date")):
    if not report_date:
        report_date = date.today()
    return core.get_daily_report(report_date)


@router.get("/api/reports/student/{id}")
def get_student_report(
    id: str,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None
):
    report = core.get_student_report(id, date_from, date_to)
    if not report:
        raise HTTPException(status_code=404, detail="Student not found")
    return report


@router.get("/api/reports/class/{id}")
def get_class_report(
    id: str,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None
):
    report = core.get_class_report(id, date_from, date_to)
    if not report:
        raise HTTPException(status_code=404, detail="Class not found")
    return report


# ============ DASHBOARD ============

@router.get("/api/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats():
    return core.get_dashboard_stats()


@router.get("/api/dashboard/teacher/{id}")
def get_teacher_dashboard(id: str):
    dashboard = core.get_teacher_dashboard(id)
    if not dashboard:
        raise HTTPException(status_code=404, detail="Teacher not found")
    return dashboard


@router.get("/api/dashboard/student/{id}")
def get_student_dashboard_data(id: str):
    dashboard = core.get_student_dashboard(id)
    if not dashboard:
        raise HTTPException(status_code=404, detail="Student not found")
    return dashboard


# ============ USERS (for teachers list) ============

@router.get("/api/users")
def list_users(role: Optional[UserRole] = None):
    users = core.get_users(role=role)
    # Remove password from response
    return [
        {k: v for k, v in u.items() if k != "password_hash"}
        for u in users
    ]


@router.get("/api/users/{id}")
def get_user(id: str):
    user = core.get_user(id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return {k: v for k, v in user.items() if k != "password_hash"}


# ============ GRADES LIST ============

@router.get("/api/grades")
def list_grades():
    """Get list of unique grades from students"""
    students, _ = core.get_students(page_size=10000)
    grades = sorted(set(s["grade"] for s in students if s["grade"]))
    return grades
