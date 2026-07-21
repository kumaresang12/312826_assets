"""
API routes for the Student Records Management - Attendance Tracking System.
"""
from datetime import date
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    # User schemas
    User,
    UserCreate,
    UserUpdate,
    # Student schemas
    Student,
    StudentCreate,
    StudentUpdate,
    # Teacher schemas
    Teacher,
    TeacherCreate,
    TeacherUpdate,
    # Class schemas
    ClassOut,
    ClassCreate,
    ClassUpdate,
    ClassWithTeacher,
    # Attendance schemas
    Attendance,
    AttendanceCreate,
    AttendanceUpdate,
    AttendanceWithStudent,
    BulkAttendanceCreate,
    BulkAttendanceResponse,
    # Report schemas
    AttendanceSummary,
    StudentAttendanceReport,
    ClassAttendanceReport,
    DailyReport,
    # Enrollment
    Enrollment,
    EnrollmentCreate,
    # Enums
    AttendanceStatus,
)
from src.services import core

router = APIRouter()


# ============ Health Check ============

@router.get("/api/health")
def health_check():
    return {"status": "healthy", "service": "attendance-tracking"}


# ============ User Endpoints ============

@router.get("/api/users", response_model=list[User])
def list_users(role: Optional[str] = None):
    users = core.get_users(role=role)
    return users


@router.post("/api/users", response_model=User, status_code=201)
def create_user(data: UserCreate):
    user = core.create_user(data.model_dump())
    return user


@router.get("/api/users/{user_id}", response_model=User)
def get_user(user_id: str):
    user = core.get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.put("/api/users/{user_id}", response_model=User)
def update_user(user_id: str, data: UserUpdate):
    user = core.update_user(user_id, data.model_dump(exclude_unset=True))
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.delete("/api/users/{user_id}")
def delete_user(user_id: str):
    success = core.delete_user(user_id)
    if not success:
        raise HTTPException(status_code=404, detail="User not found")
    return {"success": True}


# ============ Student Endpoints ============

@router.get("/api/students", response_model=list[Student])
def list_students(
    status: Optional[str] = None,
    grade: Optional[str] = None,
    search: Optional[str] = None,
):
    return core.get_students(status=status, grade=grade, search=search)


@router.post("/api/students", response_model=Student, status_code=201)
def create_student(data: StudentCreate):
    student = core.create_student(data.model_dump())
    return student


@router.get("/api/students/{student_id}", response_model=Student)
def get_student(student_id: str):
    student = core.get_student(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@router.put("/api/students/{student_id}", response_model=Student)
def update_student(student_id: str, data: StudentUpdate):
    student = core.update_student(student_id, data.model_dump(exclude_unset=True))
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@router.delete("/api/students/{student_id}")
def delete_student(student_id: str):
    success = core.delete_student(student_id)
    if not success:
        raise HTTPException(status_code=404, detail="Student not found")
    return {"success": True}


@router.get("/api/students/{student_id}/attendance", response_model=list[Attendance])
def get_student_attendance(
    student_id: str,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
):
    student = core.get_student(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return core.get_attendance_records(
        student_id=student_id,
        date_from=date_from,
        date_to=date_to,
    )


# ============ Teacher Endpoints ============

@router.get("/api/teachers", response_model=list[Teacher])
def list_teachers():
    return core.get_teachers()


@router.post("/api/teachers", response_model=Teacher, status_code=201)
def create_teacher(data: TeacherCreate):
    teacher = core.create_teacher(data.model_dump())
    return teacher


@router.get("/api/teachers/{teacher_id}", response_model=Teacher)
def get_teacher(teacher_id: str):
    teacher = core.get_teacher(teacher_id)
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")
    return teacher


@router.put("/api/teachers/{teacher_id}", response_model=Teacher)
def update_teacher(teacher_id: str, data: TeacherUpdate):
    teacher = core.update_teacher(teacher_id, data.model_dump(exclude_unset=True))
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")
    return teacher


# ============ Class Endpoints ============

@router.get("/api/classes", response_model=list[ClassWithTeacher])
def list_classes(
    teacher_id: Optional[str] = None,
    is_active: Optional[bool] = None,
):
    classes = core.get_classes(teacher_id=teacher_id, is_active=is_active)
    result = []
    for cls in classes:
        teacher = None
        if cls.get("teacher_id"):
            teacher = core.get_teacher(cls["teacher_id"])
        result.append({**cls, "teacher": teacher})
    return result


@router.post("/api/classes", response_model=ClassOut, status_code=201)
def create_class(data: ClassCreate):
    cls = core.create_class(data.model_dump())
    return cls


@router.get("/api/classes/{class_id}", response_model=ClassWithTeacher)
def get_class(class_id: str):
    cls = core.get_class(class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    teacher = None
    if cls.get("teacher_id"):
        teacher = core.get_teacher(cls["teacher_id"])
    return {**cls, "teacher": teacher}


@router.put("/api/classes/{class_id}", response_model=ClassOut)
def update_class(class_id: str, data: ClassUpdate):
    cls = core.update_class(class_id, data.model_dump(exclude_unset=True))
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    return cls


@router.delete("/api/classes/{class_id}")
def delete_class(class_id: str):
    success = core.delete_class(class_id)
    if not success:
        raise HTTPException(status_code=404, detail="Class not found")
    return {"success": True}


@router.get("/api/classes/{class_id}/students", response_model=list[Student])
def get_class_students(class_id: str):
    cls = core.get_class(class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    return core.get_students_in_class(class_id)


@router.post("/api/classes/{class_id}/students", response_model=Enrollment)
def enroll_student(class_id: str, data: EnrollmentCreate):
    cls = core.get_class(class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    student = core.get_student(data.student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    enrollment = core.create_enrollment(data.student_id, class_id)
    return enrollment


@router.delete("/api/classes/{class_id}/students/{student_id}")
def remove_student_from_class(class_id: str, student_id: str):
    success = core.remove_student_from_class(class_id, student_id)
    if not success:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return {"success": True}


@router.get("/api/classes/{class_id}/attendance", response_model=list[AttendanceWithStudent])
def get_class_attendance(
    class_id: str,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
):
    cls = core.get_class(class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    records = core.get_attendance_records(
        class_id=class_id,
        date_from=date_from,
        date_to=date_to,
    )
    result = []
    for record in records:
        student = core.get_student(record["student_id"])
        result.append({**record, "student": student})
    return result


# ============ Attendance Endpoints ============

@router.get("/api/attendance", response_model=list[Attendance])
def list_attendance(
    class_id: Optional[str] = None,
    student_id: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    status: Optional[str] = None,
):
    return core.get_attendance_records(
        class_id=class_id,
        student_id=student_id,
        date_from=date_from,
        date_to=date_to,
        status=status,
    )


@router.post("/api/attendance", response_model=Attendance, status_code=201)
def create_attendance(data: AttendanceCreate):
    # Check for duplicate
    existing = core.find_existing_attendance(
        data.student_id, data.class_id, data.date
    )
    if existing:
        raise HTTPException(
            status_code=400,
            detail="Attendance already marked for this student/class/date"
        )
    
    # For demo, use a default marker ID
    marker_id = list(core._store["users"].values())[0]["id"]
    attendance = core.create_attendance(data.model_dump(), marked_by=marker_id)
    return attendance


@router.get("/api/attendance/{attendance_id}", response_model=Attendance)
def get_attendance(attendance_id: str):
    attendance = core.get_attendance(attendance_id)
    if not attendance:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return attendance


@router.put("/api/attendance/{attendance_id}", response_model=Attendance)
def update_attendance(attendance_id: str, data: AttendanceUpdate):
    # For demo, use a default updater ID
    updater_id = list(core._store["users"].values())[0]["id"]
    attendance = core.update_attendance(
        attendance_id,
        data.model_dump(exclude_unset=True),
        updated_by=updater_id
    )
    if not attendance:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return attendance


@router.post("/api/attendance/bulk", response_model=BulkAttendanceResponse)
def bulk_create_attendance(data: BulkAttendanceCreate):
    cls = core.get_class(data.class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    # For demo, use a default marker ID
    marker_id = list(core._store["users"].values())[0]["id"]
    
    records = []
    for record_input in data.records:
        # Check if attendance already exists
        existing = core.find_existing_attendance(
            record_input.student_id, data.class_id, data.date
        )
        if existing:
            # Update existing record
            updated = core.update_attendance(
                existing["id"],
                {
                    "status": record_input.status,
                    "arrival_time": record_input.arrival_time,
                    "notes": record_input.notes,
                },
                updated_by=marker_id
            )
            records.append(updated)
        else:
            # Create new record
            attendance = core.create_attendance(
                {
                    "student_id": record_input.student_id,
                    "class_id": data.class_id,
                    "date": data.date,
                    "status": record_input.status,
                    "arrival_time": record_input.arrival_time,
                    "notes": record_input.notes,
                },
                marked_by=marker_id
            )
            records.append(attendance)
    
    # Calculate summary
    total = len(records)
    present = sum(1 for r in records if r["status"] == AttendanceStatus.PRESENT.value)
    absent = sum(1 for r in records if r["status"] == AttendanceStatus.ABSENT.value)
    late = sum(1 for r in records if r["status"] == AttendanceStatus.LATE.value)
    excused = sum(1 for r in records if r["status"] == AttendanceStatus.EXCUSED.value)
    attendance_rate = ((present + late) / total * 100) if total > 0 else 0.0
    
    return {
        "success": True,
        "class_id": data.class_id,
        "date": data.date,
        "total_students": total,
        "present": present,
        "absent": absent,
        "late": late,
        "excused": excused,
        "attendance_rate": round(attendance_rate, 2),
        "records": records,
    }


@router.get("/api/attendance/summary", response_model=AttendanceSummary)
def get_attendance_summary(
    class_id: Optional[str] = None,
    student_id: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
):
    records = core.get_attendance_records(
        class_id=class_id,
        student_id=student_id,
        date_from=date_from,
        date_to=date_to,
    )
    return core.calculate_attendance_summary(records)


# ============ Report Endpoints ============

@router.get("/api/reports/daily", response_model=DailyReport)
def get_daily_report(report_date: date = Query(default=None)):
    if report_date is None:
        report_date = date.today()
    
    classes = core.get_classes(is_active=True)
    by_class = []
    
    total_students = 0
    total_present = 0
    total_absent = 0
    total_late = 0
    total_excused = 0
    
    for cls in classes:
        records = core.get_attendance_by_class_date(cls["id"], report_date)
        students = core.get_students_in_class(cls["id"])
        
        records_with_students = []
        for record in records:
            student = core.get_student(record["student_id"])
            records_with_students.append({**record, "student": student})
        
        present = sum(1 for r in records if r["status"] == AttendanceStatus.PRESENT.value)
        absent = sum(1 for r in records if r["status"] == AttendanceStatus.ABSENT.value)
        late = sum(1 for r in records if r["status"] == AttendanceStatus.LATE.value)
        excused = sum(1 for r in records if r["status"] == AttendanceStatus.EXCUSED.value)
        class_total = len(students)
        rate = ((present + late) / class_total * 100) if class_total > 0 else 0.0
        
        by_class.append({
            "class_info": cls,
            "date": report_date,
            "total_students": class_total,
            "present": present,
            "absent": absent,
            "late": late,
            "excused": excused,
            "attendance_rate": round(rate, 2),
            "records": records_with_students,
        })
        
        total_students += class_total
        total_present += present
        total_absent += absent
        total_late += late
        total_excused += excused
    
    overall_rate = ((total_present + total_late) / total_students * 100) if total_students > 0 else 0.0
    
    return {
        "date": report_date,
        "total_students": total_students,
        "present": total_present,
        "absent": total_absent,
        "late": total_late,
        "excused": total_excused,
        "attendance_rate": round(overall_rate, 2),
        "by_class": by_class,
    }


@router.get("/api/reports/student/{student_id}", response_model=StudentAttendanceReport)
def get_student_report(
    student_id: str,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
):
    student = core.get_student(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    records = core.get_attendance_records(
        student_id=student_id,
        date_from=date_from,
        date_to=date_to,
    )
    summary = core.calculate_attendance_summary(records)
    
    return {
        "student": student,
        "summary": summary,
        "records": records,
    }


@router.get("/api/reports/class/{class_id}", response_model=ClassAttendanceReport)
def get_class_report(
    class_id: str,
    report_date: Optional[date] = None,
):
    cls = core.get_class(class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    
    if report_date is None:
        report_date = date.today()
    
    records = core.get_attendance_by_class_date(class_id, report_date)
    students = core.get_students_in_class(class_id)
    
    records_with_students = []
    for record in records:
        student = core.get_student(record["student_id"])
        records_with_students.append({**record, "student": student})
    
    present = sum(1 for r in records if r["status"] == AttendanceStatus.PRESENT.value)
    absent = sum(1 for r in records if r["status"] == AttendanceStatus.ABSENT.value)
    late = sum(1 for r in records if r["status"] == AttendanceStatus.LATE.value)
    excused = sum(1 for r in records if r["status"] == AttendanceStatus.EXCUSED.value)
    total = len(students)
    rate = ((present + late) / total * 100) if total > 0 else 0.0
    
    return {
        "class_info": cls,
        "date": report_date,
        "total_students": total,
        "present": present,
        "absent": absent,
        "late": late,
        "excused": excused,
        "attendance_rate": round(rate, 2),
        "records": records_with_students,
    }


@router.get("/api/reports/at-risk")
def get_at_risk_students(threshold: float = Query(default=85.0)):
    """Get students with attendance rate below threshold."""
    at_risk = core.get_students_below_threshold(threshold)
    return {"threshold": threshold, "students": at_risk}
