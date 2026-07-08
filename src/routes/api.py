from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from fastapi.responses import Response, FileResponse
from src.database import get_store
from src.services import core
from src.schemas import (
    LoginRequest, AuthResponse, ResetPasswordRequest,
    StudentDashboard, GradesList, Transcript,
    StudentsList, Student, UpdateStudentRequest,
    UploadResult, Upload, UploadsList, PublishUploadRequest,
    AdminDashboard, PublicationReport
)

router = APIRouter()

# Auth endpoints
@router.post("/auth/login", response_model=AuthResponse)
def login(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    return core.login(store, body.identifier, body.password)

@router.post("/auth/logout", status_code=204)
def logout(store: dict[str, Any] = Depends(get_store)):
    return Response(status_code=204)

@router.post("/auth/reset-password")
def reset_password(body: ResetPasswordRequest, store: dict[str, Any] = Depends(get_store)):
    return core.reset_password(store, body.email)

# Student endpoints
@router.get("/students/dashboard", response_model=StudentDashboard)
def get_student_dashboard(store: dict[str, Any] = Depends(get_store)):
    return core.get_student_dashboard(store)

@router.get("/students/grades", response_model=GradesList)
def get_student_grades(
    semester: Optional[str] = None,
    course_code: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_student_grades(store, semester, course_code, page, page_size)

@router.get("/students/transcript", response_model=Transcript)
def get_student_transcript(store: dict[str, Any] = Depends(get_store)):
    return core.get_student_transcript(store)

@router.get("/students/transcript/download")
def download_transcript_pdf(store: dict[str, Any] = Depends(get_store)):
    return core.download_transcript_pdf(store)

# Admin student management
@router.get("/admin/students", response_model=StudentsList)
def get_admin_students(
    search: Optional[str] = None,
    department: Optional[str] = None,
    status: Optional[str] = Query(None, regex="^(active|inactive)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_admin_students(store, search, department, status, page, page_size)

@router.get("/admin/students/{id}", response_model=Student)
def get_admin_student_detail(id: str, store: dict[str, Any] = Depends(get_store)):
    student = core.get_admin_student_detail(store, id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.put("/admin/students/{id}", response_model=Student)
def update_admin_student(
    id: str,
    body: UpdateStudentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    student = core.update_admin_student(store, id, body)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.post("/admin/students/{id}/reset-password")
def admin_reset_student_password(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.admin_reset_student_password(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Student not found")
    return result

# Admin uploads
@router.post("/admin/uploads", response_model=UploadResult, status_code=201)
def upload_results_file(
    file: UploadFile = File(...),
    semester: str = Form(...),
    academic_year: str = Form(...),
    store: dict[str, Any] = Depends(get_store)
):
    return core.upload_results_file(store, file, semester, academic_year)

@router.get("/admin/uploads", response_model=UploadsList)
def get_upload_history(
    status: Optional[str] = Query(None, regex="^(draft|published|scheduled|failed)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_upload_history(store, status, page, page_size)

@router.get("/admin/uploads/{id}", response_model=Upload)
def get_upload_detail(id: str, store: dict[str, Any] = Depends(get_store)):
    upload = core.get_upload_detail(store, id)
    if not upload:
        raise HTTPException(status_code=404, detail="Upload not found")
    return upload

@router.post("/admin/uploads/{id}/publish", response_model=Upload)
def publish_upload(
    id: str,
    body: PublishUploadRequest,
    store: dict[str, Any] = Depends(get_store)
):
    upload = core.publish_upload(store, id, body)
    if not upload:
        raise HTTPException(status_code=404, detail="Upload not found")
    return upload

# Admin dashboard and reports
@router.get("/admin/dashboard", response_model=AdminDashboard)
def get_admin_dashboard(store: dict[str, Any] = Depends(get_store)):
    return core.get_admin_dashboard(store)

@router.get("/admin/reports/publication-history", response_model=PublicationReport)
def get_publication_history_report(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_publication_history_report(store, start_date, end_date)