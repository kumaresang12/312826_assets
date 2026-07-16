from fastapi import APIRouter, Depends, HTTPException, Query, Response
from typing import Any, List, Optional
from datetime import date
import io
import csv
from src.database import get_store
from src.services import core
from src.schemas import (
    LoginRequest, AuthResponse, StudentRequest, StudentResponse, PaginatedStudentResponse,
    ClassRequest, ClassResponse, PaginatedClassResponse, TeacherRequest, TeacherResponse, 
    PaginatedTeacherResponse, BulkAttendanceRequest, AttendanceUpdateRequest, AttendanceResponse,
    PaginatedAttendanceResponse, ExportRequest, TeacherDashboard, AdminDashboard
)

router = APIRouter()

# Health Check
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Authentication Routes
@router.post("/auth/login", response_model=AuthResponse)
def login_user(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    return core.authenticate_user(store, body.email, body.password)

@router.post("/auth/logout", status_code=204)
def logout_user(store: dict[str, Any] = Depends(get_store)):
    return Response(status_code=204)

# Dashboard Routes
@router.get("/dashboard/teacher", response_model=TeacherDashboard)
def get_teacher_dashboard(store: dict[str, Any] = Depends(get_store)):
    return core.get_teacher_dashboard(store)

@router.get("/dashboard/admin", response_model=AdminDashboard)
def get_admin_dashboard(store: dict[str, Any] = Depends(get_store)):
    return core.get_admin_dashboard(store)

# Class Routes
@router.get("/classes", response_model=PaginatedClassResponse)
def get_classes(
    teacher_id: Optional[str] = Query(None),
    grade_level: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_classes(store, teacher_id=teacher_id, grade_level=grade_level, page=page, page_size=page_size)

@router.post("/classes", response_model=ClassResponse, status_code=201)
def create_class(body: ClassRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_class(store, body)

@router.get("/classes/{id}", response_model=ClassResponse)
def get_class(id: str, store: dict[str, Any] = Depends(get_store)):
    class_obj = core.get_class(store, id)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
    return class_obj

@router.put("/classes/{id}", response_model=ClassResponse)
def update_class(id: str, body: ClassRequest, store: dict[str, Any] = Depends(get_store)):
    class_obj = core.update_class(store, id, body)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
    return class_obj

@router.get("/classes/{id}/students", response_model=List[StudentResponse])
def get_class_students(
    id: str,
    enrollment_status: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    students = core.get_class_students(store, id, enrollment_status)
    if students is None:
        raise HTTPException(status_code=404, detail="Class not found")
    return students

# Student Routes
@router.get("/students", response_model=PaginatedStudentResponse)
def get_students(
    grade_level: Optional[str] = Query(None),
    enrollment_status: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_students(
        store, 
        grade_level=grade_level,
        enrollment_status=enrollment_status,
        search=search,
        page=page,
        page_size=page_size
    )

@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(body: StudentRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_student(store, body)

@router.get("/students/{id}", response_model=StudentResponse)
def get_student(id: str, store: dict[str, Any] = Depends(get_store)):
    student = core.get_student(store, id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.put("/students/{id}", response_model=StudentResponse)
def update_student(id: str, body: StudentRequest, store: dict[str, Any] = Depends(get_store)):
    student = core.update_student(store, id, body)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

# Attendance Routes
@router.get("/attendance", response_model=PaginatedAttendanceResponse)
def get_attendance_records(
    class_id: Optional[str] = Query(None),
    student_id: Optional[str] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_records(
        store,
        class_id=class_id,
        student_id=student_id,
        date_from=date_from,
        date_to=date_to,
        status=status,
        page=page,
        page_size=page_size
    )

@router.post("/attendance/mark", response_model=List[AttendanceResponse], status_code=201)
def mark_attendance_bulk(body: BulkAttendanceRequest, store: dict[str, Any] = Depends(get_store)):
    return core.mark_attendance_bulk(store, body)

@router.patch("/attendance/{id}", response_model=AttendanceResponse)
def update_attendance_record(
    id: str,
    body: AttendanceUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    record = core.update_attendance_record(store, id, body)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record

# Export Routes
@router.post("/exports/attendance/csv")
def export_attendance_csv(body: ExportRequest, store: dict[str, Any] = Depends(get_store)):
    csv_data = core.export_attendance_csv(store, body)
    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=attendance_export.csv"}
    )

@router.post("/exports/attendance/pdf")
def export_attendance_pdf(body: ExportRequest, store: dict[str, Any] = Depends(get_store)):
    pdf_data = core.export_attendance_pdf(store, body)
    return Response(
        content=pdf_data,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=attendance_export.pdf"}
    )

# Admin Teacher Routes
@router.get("/admin/teachers", response_model=PaginatedTeacherResponse)
def get_teachers(
    department: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_teachers(store, department=department, page=page, page_size=page_size)

@router.post("/admin/teachers", response_model=TeacherResponse, status_code=201)
def create_teacher(body: TeacherRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_teacher(store, body)

@router.get("/admin/teachers/{id}", response_model=TeacherResponse)
def get_teacher(id: str, store: dict[str, Any] = Depends(get_store)):
    teacher = core.get_teacher(store, id)
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")
    return teacher

@router.put("/admin/teachers/{id}", response_model=TeacherResponse)
def update_teacher(id: str, body: TeacherRequest, store: dict[str, Any] = Depends(get_store)):
    teacher = core.update_teacher(store, id, body)
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")
    return teacher