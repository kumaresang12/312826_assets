from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from datetime import date
from src.database import get_store
from src.schemas import (
    StudentRequest, StudentResponse, StudentListResponse,
    InstructorRequest, InstructorResponse, InstructorListResponse,
    ClassRequest, ClassResponse, ClassListResponse,
    AttendanceRequest, AttendanceUpdateRequest, AttendanceResponse, AttendanceListResponse,
    ErrorResponse
)
from src.services import core

router = APIRouter()

# Health endpoint is handled in main.py

# Student endpoints
@router.get("/students", response_model=StudentListResponse)
def get_students(
    search: Optional[str] = Query(default=None),
    department: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_students(
        store, search=search, department=department, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )
    return StudentListResponse(
        items=result["students"],
        total=result["pagination"]["total_items"],
        page=result["pagination"]["page"],
        page_size=result["pagination"]["page_size"]
    )

@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(
    body: StudentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_student(store, body)

@router.get("/students/{id}", response_model=StudentResponse)
def get_student(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    student = core.get_student(store, id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.put("/students/{id}", response_model=StudentResponse)
def update_student(
    id: str,
    body: StudentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    student = core.update_student(store, id, body)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.delete("/students/{id}", status_code=204)
def delete_student(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_student(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Student not found")

# Instructor endpoints
@router.get("/instructors", response_model=InstructorListResponse)
def get_instructors(
    search: Optional[str] = Query(default=None),
    department: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_instructors(
        store, search=search, department=department, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )
    return InstructorListResponse(
        items=result["instructors"],
        total=result["pagination"]["total_items"],
        page=result["pagination"]["page"],
        page_size=result["pagination"]["page_size"]
    )

@router.post("/instructors", response_model=InstructorResponse, status_code=201)
def create_instructor(
    body: InstructorRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_instructor(store, body)

@router.get("/instructors/{id}", response_model=InstructorResponse)
def get_instructor(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    instructor = core.get_instructor(store, id)
    if not instructor:
        raise HTTPException(status_code=404, detail="Instructor not found")
    return instructor

@router.put("/instructors/{id}", response_model=InstructorResponse)
def update_instructor(
    id: str,
    body: InstructorRequest,
    store: dict[str, Any] = Depends(get_store)
):
    instructor = core.update_instructor(store, id, body)
    if not instructor:
        raise HTTPException(status_code=404, detail="Instructor not found")
    return instructor

@router.delete("/instructors/{id}", status_code=204)
def delete_instructor(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_instructor(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Instructor not found")

# Class endpoints
@router.get("/classes", response_model=ClassListResponse)
def get_classes(
    search: Optional[str] = Query(default=None),
    instructor_id: Optional[str] = Query(default=None),
    department: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_classes(
        store, search=search, instructor_id=instructor_id, department=department, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )
    return ClassListResponse(
        items=result["classes"],
        total=result["pagination"]["total_items"],
        page=result["pagination"]["page"],
        page_size=result["pagination"]["page_size"]
    )

@router.post("/classes", response_model=ClassResponse, status_code=201)
def create_class(
    body: ClassRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_class(store, body)

@router.get("/classes/{id}", response_model=ClassResponse)
def get_class(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    class_obj = core.get_class(store, id)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
    return class_obj

@router.put("/classes/{id}", response_model=ClassResponse)
def update_class(
    id: str,
    body: ClassRequest,
    store: dict[str, Any] = Depends(get_store)
):
    class_obj = core.update_class(store, id, body)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
    return class_obj

@router.delete("/classes/{id}", status_code=204)
def delete_class(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_class(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Class not found")

# Attendance endpoints
@router.get("/attendance", response_model=AttendanceListResponse)
def get_attendance_records(
    student_id: Optional[str] = Query(default=None),
    class_id: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    status: Optional[str] = Query(default=None),
    recording_method: Optional[str] = Query(default=None),
    sort_by: str = Query(default="recorded_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_attendance_records(
        store, student_id=student_id, class_id=class_id, date_from=date_from, date_to=date_to,
        status=status, recording_method=recording_method,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )
    return AttendanceListResponse(
        items=result["attendance_records"],
        total=result["pagination"]["total_items"],
        page=result["pagination"]["page"],
        page_size=result["pagination"]["page_size"]
    )

@router.post("/attendance", response_model=AttendanceResponse, status_code=201)
def create_attendance_record(
    body: AttendanceRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_attendance_record(store, body)

@router.get("/attendance/{id}", response_model=AttendanceResponse)
def get_attendance_record(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    record = core.get_attendance_record(store, id)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record

@router.put("/attendance/{id}", response_model=AttendanceResponse)
def update_attendance_record(
    id: str,
    body: AttendanceUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    record = core.update_attendance_record(store, id, body)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record