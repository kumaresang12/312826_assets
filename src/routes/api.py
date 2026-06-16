from typing import Any, List, Optional
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query, Response

from src.database import get_store
from src.services import core
from src.schemas import (
    StudentCreate, StudentUpdate, StudentResponse, StudentListResponse,
    GuardianCreate, GuardianUpdate, GuardianResponse,
    ClassCreate, ClassUpdate, ClassResponse, ClassListResponse,
    EnrollmentCreate, EnrollmentUpdate, EnrollmentResponse, EnrollmentListResponse,
    EnrollmentWithStudentResponse,
    AttendanceCreate, AttendanceUpdate, AttendanceResponse, AttendanceListResponse,
    BulkAttendanceCreate, BulkAttendanceResponse,
    DashboardStats, ClassAttendanceSummary, ActivityLog
)

router = APIRouter()


# Health Check
@router.get("/health")
def health_check():
    return {"status": "healthy"}


# Student Endpoints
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
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_students(
        store, search=search, enrollment_status=enrollment_status,
        class_id=class_id, grade_level=grade_level,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(body: StudentCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_student(store, body)


@router.get("/students/{student_id}", response_model=StudentResponse)
def get_student(student_id: str, store: dict[str, Any] = Depends(get_store)):
    student = core.get_student(store, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@router.put("/students/{student_id}", response_model=StudentResponse)
def update_student(student_id: str, body: StudentUpdate, store: dict[str, Any] = Depends(get_store)):
    student = core.update_student(store, student_id, body)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@router.delete("/students/{student_id}", status_code=204)
def delete_student(student_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_student(store, student_id)
    if not success:
        raise HTTPException(status_code=404, detail="Student not found")
    return Response(status_code=204)


# Guardian Endpoints
@router.get("/students/{student_id}/guardians", response_model=List[GuardianResponse])
def list_student_guardians(student_id: str, store: dict[str, Any] = Depends(get_store)):
    student = core.get_student(store, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return core.list_student_guardians(store, student_id)


@router.post("/students/{student_id}/guardians", response_model=GuardianResponse, status_code=201)
def add_guardian(student_id: str, body: GuardianCreate, store: dict[str, Any] = Depends(get_store)):
    student = core.get_student(store, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return core.add_guardian(store, student_id, body)


@router.put("/guardians/{guardian_id}", response_model=GuardianResponse)
def update_guardian(guardian_id: str, body: GuardianUpdate, store: dict[str, Any] = Depends(get_store)):
    guardian = core.update_guardian(store, guardian_id, body)
    if not guardian:
        raise HTTPException(status_code=404, detail="Guardian not found")
    return guardian


@router.delete("/guardians/{guardian_id}", status_code=204)
def delete_guardian(guardian_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_guardian(store, guardian_id)
    if not success:
        raise HTTPException(status_code=404, detail="Guardian not found")
    return Response(status_code=204)


# Class Endpoints
@router.get("/classes", response_model=ClassListResponse)
def list_classes(
    academic_year: Optional[str] = Query(default=None),
    grade_level: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_classes(
        store, academic_year=academic_year, grade_level=grade_level,
        search=search, page=page, page_size=page_size
    )


@router.post("/classes", response_model=ClassResponse, status_code=201)
def create_class(body: ClassCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_class(store, body)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/classes/{class_id}", response_model=ClassResponse)
def get_class(class_id: str, store: dict[str, Any] = Depends(get_store)):
    cls = core.get_class(store, class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    return cls


@router.put("/classes/{class_id}", response_model=ClassResponse)
def update_class(class_id: str, body: ClassUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_class(store, class_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Class not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/classes/{class_id}", status_code=204)
def delete_class(class_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_class(store, class_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Class not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return Response(status_code=204)


@router.get("/classes/{class_id}/roster", response_model=List[EnrollmentWithStudentResponse])
def get_class_roster(
    class_id: str,
    enrollment_status: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    cls = core.get_class(store, class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    return core.get_class_roster(store, class_id, enrollment_status)


# Enrollment Endpoints
@router.get("/enrollments", response_model=EnrollmentListResponse)
def list_enrollments(
    student_id: Optional[str] = Query(default=None),
    class_id: Optional[str] = Query(default=None),
    academic_year: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_enrollments(
        store, student_id=student_id, class_id=class_id,
        academic_year=academic_year, status=status,
        page=page, page_size=page_size
    )


@router.post("/enrollments", response_model=EnrollmentResponse, status_code=201)
def create_enrollment(body: EnrollmentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_enrollment(store, body)
    if isinstance(result, dict) and result.get("error"):
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/enrollments/{enrollment_id}", response_model=EnrollmentResponse)
def get_enrollment(enrollment_id: str, store: dict[str, Any] = Depends(get_store)):
    enrollment = core.get_enrollment(store, enrollment_id)
    if not enrollment:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return enrollment


@router.put("/enrollments/{enrollment_id}", response_model=EnrollmentResponse)
def update_enrollment(enrollment_id: str, body: EnrollmentUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_enrollment(store, enrollment_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/enrollments/{enrollment_id}", status_code=204)
def delete_enrollment(enrollment_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_enrollment(store, enrollment_id)
    if not success:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return Response(status_code=204)


# Attendance Endpoints
@router.get("/attendance", response_model=AttendanceListResponse)
def list_attendance(
    class_id: Optional[str] = Query(default=None),
    student_id: Optional[str] = Query(default=None),
    date: Optional[date] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_attendance(
        store, class_id=class_id, student_id=student_id,
        date_filter=date, date_from=date_from, date_to=date_to,
        status=status, page=page, page_size=page_size
    )


@router.post("/attendance", response_model=AttendanceResponse, status_code=201)
def create_attendance(body: AttendanceCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_attendance(store, body)
    if isinstance(result, dict) and result.get("error"):
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.post("/attendance/bulk", response_model=BulkAttendanceResponse, status_code=201)
def bulk_create_attendance(body: BulkAttendanceCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.bulk_create_attendance(store, body)
    if isinstance(result, dict) and result.get("error"):
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.put("/attendance/{attendance_id}", response_model=AttendanceResponse)
def update_attendance(attendance_id: str, body: AttendanceUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_attendance(store, attendance_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return result


@router.delete("/attendance/{attendance_id}", status_code=204)
def delete_attendance(attendance_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_attendance(store, attendance_id)
    if not success:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return Response(status_code=204)


# Dashboard Endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    date: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store, date_filter=date)


@router.get("/dashboard/attendance-summary", response_model=List[ClassAttendanceSummary])
def get_attendance_summary(
    date: Optional[date] = Query(default=None),
    class_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_summary(store, date_filter=date, class_id=class_id)


@router.get("/dashboard/recent-activity", response_model=List[ActivityLog])
def get_recent_activity(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_recent_activity(store, limit=limit)