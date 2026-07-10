from typing import Any, Optional
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ClassCreate, ClassUpdate, ClassResponse, ClassListResponse,
    StudentCreate, StudentUpdate, StudentResponse, StudentListResponse,
    EnrollmentCreate, EnrollmentResponse, ClassRosterResponse,
    AttendanceSubmit, AttendanceSubmitResponse, AttendanceUpdate,
    AttendanceRecordResponse, ClassAttendanceResponse,
    AttendanceHistoryResponse, ClassAttendanceHistoryResponse
)
from src.services import core

router = APIRouter()


# Class endpoints
@router.get("/classes", response_model=ClassListResponse)
def list_classes(
    search: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    academic_year: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_classes(
        store,
        search=search,
        is_active=is_active,
        academic_year=academic_year,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/classes", response_model=ClassResponse, status_code=201)
def create_class(
    body: ClassCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_class(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/classes/{class_id}", response_model=ClassResponse)
def get_class(
    class_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_class(store, class_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Class not found")
    return result


@router.put("/classes/{class_id}", response_model=ClassResponse)
def update_class(
    class_id: str,
    body: ClassUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_class(store, class_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Class not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/classes/{class_id}", status_code=204)
def delete_class(
    class_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_class(store, class_id)
    if not success:
        raise HTTPException(status_code=404, detail="Class not found")
    return None


# Class roster endpoints
@router.get("/classes/{class_id}/students", response_model=ClassRosterResponse)
def get_class_roster(
    class_id: str,
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_class_roster(store, class_id, search=search, page=page, page_size=page_size)
    if result is None:
        raise HTTPException(status_code=404, detail="Class not found")
    return result


@router.post("/classes/{class_id}/students", response_model=EnrollmentResponse, status_code=201)
def enroll_student_in_class(
    class_id: str,
    body: EnrollmentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.enroll_student_in_class(store, class_id, body.student_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Class or student not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/classes/{class_id}/students/{student_id}", status_code=204)
def remove_student_from_class(
    class_id: str,
    student_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.remove_student_from_class(store, class_id, student_id)
    if not success:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return None


# Student endpoints
@router.get("/students", response_model=StudentListResponse)
def list_students(
    search: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="last_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_students(
        store,
        search=search,
        is_active=is_active,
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
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/students/{student_id}", response_model=StudentResponse)
def get_student(
    student_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_student(store, student_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.put("/students/{student_id}", response_model=StudentResponse)
def update_student(
    student_id: str,
    body: StudentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_student(store, student_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/students/{student_id}", status_code=204)
def delete_student(
    student_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_student(store, student_id)
    if not success:
        raise HTTPException(status_code=404, detail="Student not found")
    return None


@router.get("/students/{student_id}/attendance", response_model=AttendanceHistoryResponse)
def get_student_attendance_history(
    student_id: str,
    class_id: Optional[str] = Query(default=None),
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_student_attendance_history(
        store, student_id,
        class_id=class_id,
        start_date=start_date,
        end_date=end_date,
        page=page,
        page_size=page_size
    )
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


# Attendance endpoints
@router.get("/attendance/class/{class_id}", response_model=ClassAttendanceResponse)
def get_class_attendance(
    class_id: str,
    date_param: Optional[date] = Query(default=None, alias="date"),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_class_attendance(store, class_id, attendance_date=date_param)
    if result is None:
        raise HTTPException(status_code=404, detail="Class not found")
    return result


@router.post("/attendance/class/{class_id}", response_model=AttendanceSubmitResponse, status_code=201)
def submit_class_attendance(
    class_id: str,
    body: AttendanceSubmit,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.submit_class_attendance(store, class_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Class not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/attendance/class/{class_id}/history", response_model=ClassAttendanceHistoryResponse)
def get_class_attendance_history(
    class_id: str,
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=30, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_class_attendance_history(
        store, class_id,
        start_date=start_date,
        end_date=end_date,
        page=page,
        page_size=page_size
    )
    if result is None:
        raise HTTPException(status_code=404, detail="Class not found")
    return result


@router.put("/attendance/{attendance_id}", response_model=AttendanceRecordResponse)
def update_attendance_record(
    attendance_id: str,
    body: AttendanceUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_attendance_record(store, attendance_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result