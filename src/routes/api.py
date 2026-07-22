from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    StudentRequest, StudentResponse, StudentListResponse,
    ClassRequest, ClassResponse, ClassListResponse,
    AttendanceRequest, AttendanceResponse, AttendanceListResponse,
    BulkAttendanceRequest, BulkAttendanceResponse,
    StaffRequest, StaffResponse, StaffListResponse,
    ApplicationRequest, ApplicationResponse, ApplicationListResponse
)
from src.services import core

router = APIRouter()

# Student endpoints
@router.get("/students", response_model=StudentListResponse)
def get_students(
    search: Optional[str] = None,
    class_id: Optional[str] = None,
    status: Optional[str] = Query(None, regex="^(active|inactive|graduated)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_students(store, search=search, class_id=class_id, status=status, page=page, page_size=page_size)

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

@router.delete("/students/{id}", status_code=204)
def delete_student(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_student(store, id):
        raise HTTPException(status_code=404, detail="Student not found")

# Class endpoints
@router.get("/classes", response_model=ClassListResponse)
def get_classes(
    academic_year: Optional[str] = None,
    grade: Optional[str] = None,
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_classes(store, academic_year=academic_year, grade=grade)

@router.post("/classes", response_model=ClassResponse, status_code=201)
def create_class(body: ClassRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_class(store, body)

@router.get("/classes/{id}", response_model=ClassResponse)
def get_class(id: str, store: dict[str, Any] = Depends(get_store)):
    class_obj = core.get_class(store, id)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
    return class_obj

# Attendance endpoints
@router.get("/attendance", response_model=AttendanceListResponse)
def get_attendance(
    class_id: Optional[str] = None,
    student_id: Optional[str] = None,
    date: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance(
        store, class_id=class_id, student_id=student_id, date=date,
        date_from=date_from, date_to=date_to, page=page, page_size=page_size
    )

@router.post("/attendance", response_model=AttendanceResponse, status_code=201)
def create_attendance(body: AttendanceRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_attendance(store, body)

@router.post("/attendance/bulk", response_model=BulkAttendanceResponse, status_code=201)
def mark_class_attendance(body: BulkAttendanceRequest, store: dict[str, Any] = Depends(get_store)):
    return core.mark_class_attendance(store, body)

# Staff endpoints
@router.get("/staff", response_model=StaffListResponse)
def get_staff(
    search: Optional[str] = None,
    role: Optional[str] = Query(None, regex="^(admin|principal|admissions_officer|teacher)$"),
    active: Optional[bool] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_staff(store, search=search, role=role, active=active, page=page, page_size=page_size)

@router.post("/staff", response_model=StaffResponse, status_code=201)
def create_staff(body: StaffRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_staff(store, body)

@router.get("/staff/{id}", response_model=StaffResponse)
def get_staff_member(id: str, store: dict[str, Any] = Depends(get_store)):
    staff = core.get_staff_member(store, id)
    if not staff:
        raise HTTPException(status_code=404, detail="Staff member not found")
    return staff

@router.put("/staff/{id}", response_model=StaffResponse)
def update_staff(id: str, body: StaffRequest, store: dict[str, Any] = Depends(get_store)):
    staff = core.update_staff(store, id, body)
    if not staff:
        raise HTTPException(status_code=404, detail="Staff member not found")
    return staff

# Application endpoints
@router.get("/applications", response_model=ApplicationListResponse)
def get_applications(
    search: Optional[str] = None,
    status: Optional[str] = Query(None, regex="^(pending|under_review|interview_scheduled|approved|rejected)$"),
    grade: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_applications(store, search=search, status=status, grade=grade, page=page, page_size=page_size)

@router.post("/applications", response_model=ApplicationResponse, status_code=201)
def create_application(body: ApplicationRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_application(store, body)

@router.get("/applications/{id}", response_model=ApplicationResponse)
def get_application(id: str, store: dict[str, Any] = Depends(get_store)):
    application = core.get_application(store, id)
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    return application

@router.put("/applications/{id}", response_model=ApplicationResponse)
def update_application(id: str, body: ApplicationRequest, store: dict[str, Any] = Depends(get_store)):
    application = core.update_application(store, id, body)
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    return application