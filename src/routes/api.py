from typing import Any, Optional, List
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query, Response

from src.database import get_store
from src.services import core
from src.schemas import (
    StudentCreate, StudentUpdate, StudentResponse, StudentListResponse,
    GuardianCreate, GuardianUpdate, GuardianResponse,
    ClassCreate, ClassUpdate, ClassResponse, ClassListResponse,
    EnrollmentCreate, EnrollmentUpdate, EnrollmentResponse, EnrollmentListResponse,
    AttendanceCreate, AttendanceUpdate, AttendanceResponse, AttendanceListResponse,
    BulkAttendanceCreate, BulkAttendanceResponse,
    DashboardStats, ClassAttendanceSummary, AttendanceReport
)

router = APIRouter()


# Student endpoints
@router.get("/students", response_model=StudentListResponse)
def list_students(
    search: Optional[str] = Query(default=None),
    enrollment_status: Optional[str] = Query(default=None),
    class_id: Optional[str] = Query(default=None),
    grade_level: Optional[str] = Query(default=None),
    sort_by: str = Query(default="last_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_students(
        store,
        search=search,
        enrollment_status=enrollment_status,
        class_id=class_id,
        grade_level=grade_level,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(
    body: StudentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_student(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Student ID already exists")
    return result


@router.get("/students/{student_id}", response_model=StudentResponse)
def get_student(
    student_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    student = core.get_student(store, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@router.put("/students/{student_id}", response_model=StudentResponse)
def update_student(
    student_id: str,
    body: StudentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    student = core.update_student(store, student_id, body)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@router.delete("/students/{student_id}", status_code=204)
def delete_student(
    student_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.delete_student(store, student_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Student not found")
    return Response(status_code=204)


# Guardian endpoints
@router.get("/students/{student_id}/guardians", response_model=List[GuardianResponse])
def list_student_guardians(
    student_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    student = core.get_student(store, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return core.list_student_guardians(store, student_id)


@router.post("/students/{student_id}/guardians", response_model=GuardianResponse, status_code=201)
def create_guardian(
    student_id: str,
    body: GuardianCreate,
    store: dict[str, Any] = Depends(get_store),
):
    student = core.get_student(store, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return core.create_guardian(store, student_id, body)


@router.put("/guardians/{guardian_id}", response_model=GuardianResponse)
def update_guardian(
    guardian_id: str,
    body: GuardianUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    guardian = core.update_guardian(store, guardian_id, body)
    if not guardian:
        raise HTTPException(status_code=404, detail="Guardian not found")
    return guardian


@router.delete("/guardians/{guardian_id}", status_code=204)
def delete_guardian(
    guardian_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.delete_guardian(store, guardian_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Guardian not found")
    return Response(status_code=204)


# Class endpoints
@router.get("/classes", response_model=ClassListResponse)
def list_classes(
    academic_year: Optional[str] = Query(default=None),
    grade_level: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_classes(
        store,
        academic_year=academic_year,
        grade_level=grade_level,
        is_active=is_active,
        page=page,
        page_size=page_size,
    )


@router.post("/classes", response_model=ClassResponse, status_code=201)
def create_class(
    body: ClassCreate,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_class(store, body)


@router.get("/classes/{class_id}", response_model=ClassResponse)
def get_class(
    class_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    class_obj = core.get_class(store, class_id)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
    return class_obj


@router.put("/classes/{class_id}", response_model=ClassResponse)
def update_class(
    class_id: str,
    body: ClassUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    class_obj = core.update_class(store, class_id, body)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
    return class_obj


@router.delete("/classes/{class_id}", status_code=204)
def delete_class(
    class_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_class(store, class_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Class not found")
    if result == "has_enrollments":
        raise HTTPException(status_code=422, detail="Cannot delete class with active enrollments")
    return Response(status_code=204)


# Enrollment endpoints
@router.get("/enrollments", response_model=EnrollmentListResponse)
def list_enrollments(
    student_id: Optional[str] = Query(default=None),
    class_id: Optional[str] = Query(default=None),
    academic_year: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_enrollments(
        store,
        student_id=student_id,
        class_id=class_id,
        academic_year=academic_year,
        status=status,
        page=page,
        page_size=page_size,
    )


@router.post("/enrollments", response_model=EnrollmentResponse, status_code=201)
def create_enrollment(
    body: EnrollmentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    student = core.get_student(store, body.student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    class_obj = core.get_class(store, body.class_id)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
    result = core.create_enrollment(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Duplicate enrollment exists")
    return result


@router.get("/enrollments/{enrollment_id}", response_model=EnrollmentResponse)
def get_enrollment(
    enrollment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    enrollment = core.get_enrollment(store, enrollment_id)
    if not enrollment:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return enrollment


@router.put("/enrollments/{enrollment_id}", response_model=EnrollmentResponse)
def update_enrollment(
    enrollment_id: str,
    body: EnrollmentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    if body.class_id:
        class_obj = core.get_class(store, body.class_id)
        if not class_obj:
            raise HTTPException(status_code=404, detail="Class not found")
    enrollment = core.update_enrollment(store, enrollment_id, body)
    if not enrollment:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return enrollment


@router.delete("/enrollments/{enrollment_id}", status_code=204)
def delete_enrollment(
    enrollment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.delete_enrollment(store, enrollment_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return Response(status_code=204)


# Attendance endpoints
@router.get("/attendance", response_model=AttendanceListResponse)
def list_attendance(
    student_id: Optional[str] = Query(default=None),
    class_id: Optional[str] = Query(default=None),
    date: Optional[date] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_attendance(
        store,
        student_id=student_id,
        class_id=class_id,
        date=date,
        date_from=date_from,
        date_to=date_to,
        status=status,
        page=page,
        page_size=page_size,
    )


@router.post("/attendance", response_model=AttendanceResponse, status_code=201)
def create_attendance(
    body: AttendanceCreate,
    store: dict[str, Any] = Depends(get_store),
):
    student = core.get_student(store, body.student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    class_obj = core.get_class(store, body.class_id)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
    result = core.create_attendance(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Duplicate attendance record exists")
    return result


@router.post("/attendance/bulk", response_model=BulkAttendanceResponse, status_code=201)
def create_bulk_attendance(
    body: BulkAttendanceCreate,
    store: dict[str, Any] = Depends(get_store),
):
    class_obj = core.get_class(store, body.class_id)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
    return core.create_bulk_attendance(store, body)


@router.put("/attendance/{attendance_id}", response_model=AttendanceResponse)
def update_attendance(
    attendance_id: str,
    body: AttendanceUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    attendance = core.update_attendance(store, attendance_id, body)
    if not attendance:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return attendance


@router.delete("/attendance/{attendance_id}", status_code=204)
def delete_attendance(
    attendance_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.delete_attendance(store, attendance_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return Response(status_code=204)


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    date: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store, date)


@router.get("/dashboard/attendance-summary", response_model=List[ClassAttendanceSummary])
def get_attendance_summary(
    date: Optional[date] = Query(default=None),
    class_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_attendance_summary(store, date, class_id)


# Report endpoints
@router.get("/reports/attendance", response_model=AttendanceReport)
def get_attendance_report(
    date_from: date = Query(...),
    date_to: date = Query(...),
    class_id: Optional[str] = Query(default=None),
    format: str = Query(default="json"),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_attendance_report(store, date_from, date_to, class_id, format)