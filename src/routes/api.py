from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from fastapi.responses import StreamingResponse
from typing import Any, List, Optional
from datetime import date
from src.database import get_store
from src.schemas import (
    StudentRegistrationRequest, StudentResponse,
    DocumentResponse, ChecklistResponse, SubmissionResponse,
    AdminLoginRequest, RefreshTokenRequest, AuthResponse,
    SubmissionsListResponse, SubmissionDetailResponse,
    ReviewSubmissionRequest, DashboardStatsResponse
)
from src.services import core
import io

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

@router.post("/students/register", response_model=StudentResponse, status_code=201)
def register_student(body: StudentRegistrationRequest, store: dict[str, Any] = Depends(get_store)):
    return core.register_student(store, body)

@router.post("/submissions/{studentId}/upload", response_model=DocumentResponse, status_code=201)
def upload_document(
    studentId: str,
    file: UploadFile = File(...),
    document_type: str = Form(...),
    store: dict[str, Any] = Depends(get_store)
):
    return core.upload_document(store, studentId, file, document_type)

@router.get("/submissions/{studentId}/checklist", response_model=ChecklistResponse)
def get_submission_checklist(studentId: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_submission_checklist(store, studentId)
    if not result:
        raise HTTPException(status_code=404, detail="Student not found")
    return result

@router.post("/submissions/{studentId}/finalize", response_model=SubmissionResponse)
def finalize_submission(studentId: str, store: dict[str, Any] = Depends(get_store)):
    result = core.finalize_submission(store, studentId)
    if not result:
        raise HTTPException(status_code=404, detail="Student not found")
    return result

@router.post("/auth/login", response_model=AuthResponse)
def admin_login(body: AdminLoginRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.admin_login(store, body)
    if not result:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return result

@router.post("/auth/refresh", response_model=AuthResponse)
def refresh_token(body: RefreshTokenRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.refresh_token(store, body)
    if not result:
        raise HTTPException(status_code=401, detail="Invalid refresh token")
    return result

@router.get("/admin/submissions", response_model=SubmissionsListResponse)
def get_submissions(
    status: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="submission_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_submissions(
        store, status=status, date_from=date_from, date_to=date_to,
        search=search, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )

@router.get("/admin/submissions/{submissionId}", response_model=SubmissionDetailResponse)
def get_submission_details(submissionId: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_submission_details(store, submissionId)
    if not result:
        raise HTTPException(status_code=404, detail="Submission not found")
    return result

@router.post("/admin/submissions/{submissionId}/review", response_model=SubmissionResponse)
def submit_review(
    submissionId: str,
    body: ReviewSubmissionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.submit_review(store, submissionId, body)
    if not result:
        raise HTTPException(status_code=404, detail="Submission not found")
    return result

@router.get("/admin/documents/{documentId}/download")
def download_document(documentId: str, store: dict[str, Any] = Depends(get_store)):
    result = core.download_document(store, documentId)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    
    file_data, filename, mime_type = result
    return StreamingResponse(
        io.BytesIO(file_data),
        media_type=mime_type,
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )

@router.get("/admin/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)