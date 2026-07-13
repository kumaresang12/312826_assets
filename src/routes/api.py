from fastapi import APIRouter, Depends, HTTPException, Query, Request
from typing import Any, Optional, List, Literal
from src.database import get_store
from src.schemas import (
    StudentCreate, StudentResponse, StudentDetailResponse, StudentListResponse,
    EmailVerificationRequest, ResendVerificationResponse,
    StudentApprovalRequest, StudentRejectionRequest,
    DashboardStatsResponse, InstitutionResponse, HealthResponse
)
from src.services import core

router = APIRouter()

@router.get("/health", response_model=HealthResponse)
async def health_check():
    return {"status": "healthy"}

@router.post("/students/register", response_model=StudentResponse, status_code=201)
def register_student(
    body: StudentCreate,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    client_ip = request.client.host if request.client else "127.0.0.1"
    return core.register_student(store, body, client_ip)

@router.post("/students/{id}/verify", response_model=StudentResponse)
def verify_student_email(
    id: str,
    body: EmailVerificationRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    client_ip = request.client.host if request.client else "127.0.0.1"
    result = core.verify_student_email(store, id, body.token, client_ip)
    if not result:
        raise HTTPException(status_code=400, detail="Invalid or expired verification token")
    return result

@router.post("/students/{id}/resend-verification", response_model=ResendVerificationResponse)
def resend_verification_email(
    id: str,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    client_ip = request.client.host if request.client else "127.0.0.1"
    success = core.resend_verification_email(store, id, client_ip)
    if not success:
        raise HTTPException(status_code=404, detail="Student not found")
    return {"message": "Verification email sent"}

@router.get("/admin/students", response_model=StudentListResponse)
def get_students_for_review(
    status: Optional[Literal['pending', 'verified', 'approved', 'rejected']] = None,
    institution: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: Literal['created_at', 'full_name', 'institution'] = 'created_at',
    order: Literal['asc', 'desc'] = 'desc',
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_students_for_review(
        store, status, institution, search, sort_by, order, page, page_size
    )

@router.get("/admin/students/{id}", response_model=StudentDetailResponse)
def get_student_detail(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_student_detail(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Student not found")
    return result

@router.post("/admin/students/{id}/approve", response_model=StudentResponse)
def approve_student(
    id: str,
    body: StudentApprovalRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    client_ip = request.client.host if request.client else "127.0.0.1"
    admin_id = "admin_user"  # In real app, extract from JWT/session
    result = core.approve_student(store, id, body.admin_notes, admin_id, client_ip)
    if not result:
        raise HTTPException(status_code=404, detail="Student not found")
    return result

@router.post("/admin/students/{id}/reject", response_model=StudentResponse)
def reject_student(
    id: str,
    body: StudentRejectionRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    client_ip = request.client.host if request.client else "127.0.0.1"
    admin_id = "admin_user"  # In real app, extract from JWT/session
    result = core.reject_student(store, id, body.rejection_reason, body.admin_notes, admin_id, client_ip)
    if not result:
        raise HTTPException(status_code=404, detail="Student not found")
    return result

@router.get("/admin/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)

@router.get("/institutions", response_model=List[InstitutionResponse])
def get_institutions(store: dict[str, Any] = Depends(get_store)):
    return core.get_institutions(store)