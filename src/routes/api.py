from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import date

from src.database import get_store
from src.schemas import (
    ClassCreate,
    ClassUpdate,
    ClassResponse,
    ClassListResponse,
    StudentCreate,
    StudentUpdate,
    StudentResponse,
    StudentListResponse,
    StudentClassEnrollmentResponse,
    TeacherCreate,
    TeacherUpdate,
    TeacherResponse,
    TeacherListResponse,
    TeacherClassAssignmentResponse,
    AttendanceCreate,
    AttendanceUpdate,
    AttendanceResponse,
    AttendanceListResponse,
    BulkAttendanceCreate,
    AttendanceSummaryResponse,
    DashboardStatsResponse,
    TodayAttendanceStatusResponse,
    TeacherAssignRequest,
    StudentClassAssignRequest,
)
from src.services import core

router = APIRouter()


# ==================== CLASS ENDPOINTS ====================
@router.get("/classes", response_model=ClassListResponse)
def list_classes(
    search: Optional[str] = Query(default=None, max_length=100),
    grade_level: Optional[str] = Query(default=None, max_length=20),
    status: Optional[str] = Query(default=None),
    teacher_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_classes(
        store,
        search=search,
        grade_level=grade_level,
        status=status,
        teacher_id=teacher_id,
        page=page,
        page_size=page_size,
    )


@router.post("/classes", response_model=ClassResponse, status_code=201)
def create_class(body: ClassCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_class(store, body)


@router.get("/classes/{class_id}", response_model=ClassResponse)
def get_class(class_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_class(store, class_id)
    if not result:
        raise HTTPException(status_code=404, detail="Class not found")
    return result


@router.put("/classes/{class_id}", response_model=ClassResponse)
def update_class(
    class_id: str, body: ClassUpdate, store: dict[str, Any] = Depends(get_store)
):
    result = core.update_class(store, class_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Class not found")
    return result


@router.delete("/classes/{class_id}", status_code=204)
def delete_class(class_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_class(store, class_id):
        raise HTTPException(status_code=404, detail="Class not found")
    return None


@router.get("/classes/{class_id}/students")
def get_class_students(class_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_class_students(store, class_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Class not found")
    return result


@router.get("/classes/{class_id}/teachers")
def get_class_teachers(class_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_class_teachers(store, class_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Class not found")
    return result


@router.post(
    "/classes/{class_id}/teachers",
    response_model=TeacherClassAssignmentResponse,
    status_code=201,
)
def assign_teacher_to_class(
    class_id: str,
    body: TeacherAssignRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.assign_teacher_to_class(store, body.teacher_id, class_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Teacher or class not found")
    if result == "already_assigned":
        raise HTTPException(
            status_code=422, detail="Teacher is already assigned to this class"
        )
    return result


@router.delete("/classes/{class_id}/teachers/{teacher_id}", status_code=204)
def remove_teacher_from_class(
    class_id: str, teacher_id: str, store: dict[str, Any] = Depends(get_store)
):
    result = core.remove_teacher_from_class(store, teacher_id, class_id)
    if not result:
        raise HTTPException(status_code=404, detail="Assignment not found")
    return None


# ==================== STUDENT ENDPOINTS ====================
@router.get("/students", response_model=StudentListResponse)
def list_students(
    search: Optional[str] = Query(default=None, max_length=100),
    grade_level: Optional[str] = Query(default=None, max_length=20),
    enrollment_status: Optional[str] = Query(default=None),
    class_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_students(
        store,
        search=search,
        grade_level=grade_level,
        enrollment_status=enrollment_status,
        class_id=class_id,
        page=page,
        page_size=page_size,
    )


@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(body: StudentCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_student(store, body)


@router.get("/students/{student_id}", response_model=StudentResponse)
def get_student(student_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_student(store, student_id)
    if not result:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.put("/students/{student_id}", response_model=StudentResponse)
def update_student(
    student_id: str, body: StudentUpdate, store: dict[str, Any] = Depends(get_store)
):
    result = core.update_student(store, student_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.delete("/students/{student_id}", status_code=204)
def delete_student(student_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_student(store, student_id):
        raise HTTPException(status_code=404, detail="Student not found")
    return None


@router.post(
    "/students/{student_id}/classes",
    response_model=StudentClassEnrollmentResponse,
    status_code=201,
)
def assign_student_to_class(
    student_id: str,
    body: StudentClassAssignRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.assign_student_to_class(store, student_id, body.class_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Student or class not found")
    if result == "already_enrolled":
        raise HTTPException(
            status_code=422, detail="Student is already enrolled in this class"
        )
    return result


@router.delete("/students/{student_id}/classes/{class_id}", status_code=204)
def remove_student_from_class(
    student_id: str, class_id: str, store: dict[str, Any] = Depends(get_store)
):
    result = core.remove_student_from_class(store, student_id, class_id)
    if not result:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return None


# ==================== TEACHER ENDPOINTS ====================
@router.get("/teachers", response_model=TeacherListResponse)
def list_teachers(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_teachers(
        store, search=search, status=status, page=page, page_size=page_size
    )


@router.post("/teachers", response_model=TeacherResponse, status_code=201)
def create_teacher(body: TeacherCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_teacher(store, body)
    if result == "email_exists":
        raise HTTPException(status_code=422, detail="Email already exists")
    return result


@router.get("/teachers/{teacher_id}", response_model=TeacherResponse)
def get_teacher(teacher_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_teacher(store, teacher_id)
    if not result:
        raise HTTPException(status_code=404, detail="Teacher not found")
    return result


@router.put("/teachers/{teacher_id}", response_model=TeacherResponse)
def update_teacher(
    teacher_id: str, body: TeacherUpdate, store: dict[str, Any] = Depends(get_store)
):
    result = core.update_teacher(store, teacher_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Teacher not found")
    if result == "email_exists":
        raise HTTPException(status_code=422, detail="Email already exists")
    return result


@router.delete("/teachers/{teacher_id}", status_code=204)
def delete_teacher(teacher_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_teacher(store, teacher_id):
        raise HTTPException(status_code=404, detail="Teacher not found")
    return None


@router.get("/teachers/{teacher_id}/classes")
def get_teacher_classes(teacher_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_teacher_classes(store, teacher_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Teacher not found")
    return result


# ==================== ATTENDANCE ENDPOINTS ====================
@router.get("/attendance", response_model=AttendanceListResponse)
def list_attendance_records(
    class_id: str = Query(...),
    date: Optional[date] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    student_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_attendance_records(
        store,
        class_id=class_id,
        date=date,
        date_from=date_from,
        date_to=date_to,
        student_id=student_id,
        status=status,
        page=page,
        page_size=page_size,
    )


@router.post("/attendance", response_model=AttendanceResponse, status_code=201)
def create_attendance_record(
    body: AttendanceCreate, store: dict[str, Any] = Depends(get_store)
):
    result = core.create_attendance_record(store, body)
    if result == "student_not_found":
        raise HTTPException(status_code=404, detail="Student not found")
    if result == "class_not_found":
        raise HTTPException(status_code=404, detail="Class not found")
    if result == "student_not_enrolled":
        raise HTTPException(
            status_code=422, detail="Student is not enrolled in this class"
        )
    if result == "record_exists":
        raise HTTPException(
            status_code=422,
            detail="Attendance record already exists for this student, class, and date",
        )
    return result


@router.post("/attendance/bulk", status_code=201)
def create_bulk_attendance(
    body: BulkAttendanceCreate, store: dict[str, Any] = Depends(get_store)
):
    result = core.create_bulk_attendance(store, body)
    if result == "class_not_found":
        raise HTTPException(status_code=404, detail="Class not found")
    if isinstance(result, dict) and result.get("error") == "validation_error":
        raise HTTPException(status_code=422, detail=result.get("message"))
    return result


@router.get("/attendance/{attendance_id}", response_model=AttendanceResponse)
def get_attendance_record(
    attendance_id: str, store: dict[str, Any] = Depends(get_store)
):
    result = core.get_attendance_record(store, attendance_id)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return result


@router.put("/attendance/{attendance_id}", response_model=AttendanceResponse)
def update_attendance_record(
    attendance_id: str,
    body: AttendanceUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_attendance_record(store, attendance_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return result


@router.get("/attendance/summary", response_model=AttendanceSummaryResponse)
def get_attendance_summary(
    date_from: date = Query(...),
    date_to: date = Query(...),
    class_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_attendance_summary(
        store, class_id=class_id, date_from=date_from, date_to=date_to
    )


# ==================== DASHBOARD ENDPOINTS ====================
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/today-attendance", response_model=TodayAttendanceStatusResponse)
def get_today_attendance_status(store: dict[str, Any] = Depends(get_store)):
    return core.get_today_attendance_status(store)