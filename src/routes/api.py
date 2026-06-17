from typing import Any, Optional, List
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    StudentCreate, StudentUpdate, StudentResponse, StudentListResponse,
    TeacherCreate, TeacherUpdate, TeacherResponse, TeacherListResponse,
    ClassSectionCreate, ClassSectionUpdate, ClassSectionResponse, ClassSectionListResponse,
    ClassSectionStudentsResponse,
    AttendanceCreate, AttendanceUpdate, AttendanceResponse, AttendanceListResponse,
    BulkAttendanceCreate, BulkAttendanceResponse, AttendanceSummary,
    DashboardStats, RecentAttendanceResponse, HealthResponse
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health", response_model=HealthResponse)
def health_check():
    return {"status": "healthy"}


# Students
@router.get("/students", response_model=StudentListResponse)
def list_students(
    search: Optional[str] = Query(default=None),
    class_name: Optional[str] = Query(default=None),
    section: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_students(
        store,
        search=search,
        class_name=class_name,
        section=section,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(body: StudentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_student(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/students/{student_id}", response_model=StudentResponse)
def get_student(student_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_student(store, student_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.put("/students/{student_id}", response_model=StudentResponse)
def update_student(student_id: str, body: StudentUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_student(store, student_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/students/{student_id}", status_code=204)
def delete_student(student_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_student(store, student_id)
    if not success:
        raise HTTPException(status_code=404, detail="Student not found")
    return None


# Teachers
@router.get("/teachers", response_model=TeacherListResponse)
def list_teachers(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_teachers(
        store,
        search=search,
        status=status,
        page=page,
        page_size=page_size,
    )


@router.post("/teachers", response_model=TeacherResponse, status_code=201)
def create_teacher(body: TeacherCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_teacher(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/teachers/{teacher_id}", response_model=TeacherResponse)
def get_teacher(teacher_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_teacher(store, teacher_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Teacher not found")
    return result


@router.put("/teachers/{teacher_id}", response_model=TeacherResponse)
def update_teacher(teacher_id: str, body: TeacherUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_teacher(store, teacher_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Teacher not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/teachers/{teacher_id}", status_code=204)
def delete_teacher(teacher_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_teacher(store, teacher_id)
    if not success:
        raise HTTPException(status_code=404, detail="Teacher not found")
    return None


# Class Sections
@router.get("/class-sections", response_model=ClassSectionListResponse)
def list_class_sections(
    class_name: Optional[str] = Query(default=None),
    section: Optional[str] = Query(default=None),
    academic_year: Optional[str] = Query(default=None),
    teacher_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="class_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_class_sections(
        store,
        class_name=class_name,
        section=section,
        academic_year=academic_year,
        teacher_id=teacher_id,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/class-sections", response_model=ClassSectionResponse, status_code=201)
def create_class_section(body: ClassSectionCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_class_section(store, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/class-sections/{class_section_id}", response_model=ClassSectionResponse)
def get_class_section(class_section_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_class_section(store, class_section_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Class section not found")
    return result


@router.put("/class-sections/{class_section_id}", response_model=ClassSectionResponse)
def update_class_section(class_section_id: str, body: ClassSectionUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_class_section(store, class_section_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Class section not found")
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/class-sections/{class_section_id}", status_code=204)
def delete_class_section(class_section_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_class_section(store, class_section_id)
    if not success:
        raise HTTPException(status_code=404, detail="Class section not found")
    return None


@router.get("/class-sections/{class_section_id}/students", response_model=ClassSectionStudentsResponse)
def list_class_section_students(class_section_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_class_section_students(store, class_section_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Class section not found")
    return result


# Attendance
@router.get("/attendance", response_model=AttendanceListResponse)
def list_attendance(
    class_section_id: Optional[str] = Query(default=None),
    student_id: Optional[str] = Query(default=None),
    date_param: Optional[date] = Query(default=None, alias="date"),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_attendance_list(
        store,
        class_section_id=class_section_id,
        student_id=student_id,
        date_param=date_param,
        date_from=date_from,
        date_to=date_to,
        status=status,
        page=page,
        page_size=page_size,
    )


@router.post("/attendance", response_model=AttendanceResponse, status_code=201)
def create_attendance(body: AttendanceCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_attendance(store, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.post("/attendance/bulk", response_model=BulkAttendanceResponse, status_code=201)
def create_bulk_attendance(body: BulkAttendanceCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_bulk_attendance(store, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/attendance/summary", response_model=AttendanceSummary)
def get_attendance_summary(
    class_section_id: Optional[str] = Query(default=None),
    date_from: date = Query(...),
    date_to: date = Query(...),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_attendance_summary(
        store,
        class_section_id=class_section_id,
        date_from=date_from,
        date_to=date_to,
    )


@router.get("/attendance/{attendance_id}", response_model=AttendanceResponse)
def get_attendance(attendance_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_attendance(store, attendance_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return result


@router.put("/attendance/{attendance_id}", response_model=AttendanceResponse)
def update_attendance(attendance_id: str, body: AttendanceUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_attendance(store, attendance_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Dashboard
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/recent-attendance", response_model=RecentAttendanceResponse)
def get_recent_attendance(
    limit: int = Query(default=10, ge=1, le=20),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_recent_attendance(store, limit=limit)