from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import *
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Auth endpoints
@router.post("/auth/register", response_model=UserResponse, status_code=201)
def register_user(body: UserRegistrationRequest, store: dict[str, Any] = Depends(get_store)):
    return core.register_user(store, body)

@router.post("/auth/login", response_model=LoginResponse)
def login_user(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    return core.login_user(store, body)

@router.post("/auth/verify-email")
def verify_email(body: EmailVerificationRequest, store: dict[str, Any] = Depends(get_store)):
    core.verify_email(store, body.token)
    return {"message": "Email verified successfully"}

# Student profile endpoints
@router.get("/students/profile", response_model=StudentProfileResponse)
def get_student_profile(store: dict[str, Any] = Depends(get_store)):
    # Mock current user - in real implementation would get from JWT token
    current_user_id = "mock-student-id"
    profile = core.get_student_profile(store, current_user_id)
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return profile

@router.post("/students/profile", response_model=StudentProfileResponse, status_code=201)
def create_student_profile(body: StudentProfileRequest, store: dict[str, Any] = Depends(get_store)):
    # Mock current user - in real implementation would get from JWT token
    current_user_id = "mock-student-id"
    return core.create_student_profile(store, current_user_id, body)

@router.put("/students/profile", response_model=StudentProfileResponse)
def update_student_profile(body: StudentProfileRequest, store: dict[str, Any] = Depends(get_store)):
    # Mock current user - in real implementation would get from JWT token
    current_user_id = "mock-student-id"
    profile = core.update_student_profile(store, current_user_id, body)
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return profile

# Application endpoints
@router.get("/students/applications", response_model=List[ApplicationResponse])
def get_student_applications(
    status: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    # Mock current user - in real implementation would get from JWT token
    current_user_id = "mock-student-id"
    return core.get_student_applications(store, current_user_id, status)

@router.post("/students/applications", response_model=ApplicationResponse, status_code=201)
def create_application(body: ApplicationRequest, store: dict[str, Any] = Depends(get_store)):
    # Mock current user - in real implementation would get from JWT token
    current_user_id = "mock-student-id"
    return core.create_application(store, current_user_id, body)

@router.get("/students/applications/{id}", response_model=ApplicationResponse)
def get_application(id: str, store: dict[str, Any] = Depends(get_store)):
    # Mock current user - in real implementation would get from JWT token
    current_user_id = "mock-student-id"
    application = core.get_application(store, id, current_user_id)
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    return application

@router.put("/students/applications/{id}", response_model=ApplicationResponse)
def update_application(id: str, body: ApplicationRequest, store: dict[str, Any] = Depends(get_store)):
    # Mock current user - in real implementation would get from JWT token
    current_user_id = "mock-student-id"
    application = core.update_application(store, id, current_user_id, body)
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    return application

@router.post("/students/applications/{id}/submit", response_model=ApplicationResponse)
def submit_application(id: str, store: dict[str, Any] = Depends(get_store)):
    # Mock current user - in real implementation would get from JWT token
    current_user_id = "mock-student-id"
    application = core.submit_application(store, id, current_user_id)
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    return application

# Document endpoints
@router.get("/students/documents", response_model=List[DocumentResponse])
def get_student_documents(store: dict[str, Any] = Depends(get_store)):
    # Mock current user - in real implementation would get from JWT token
    current_user_id = "mock-student-id"
    return core.get_student_documents(store, current_user_id)

@router.post("/students/documents", response_model=DocumentResponse, status_code=201)
def upload_document(
    file: UploadFile = File(...),
    document_type: str = Form(...),
    store: dict[str, Any] = Depends(get_store)
):
    # Mock current user - in real implementation would get from JWT token
    current_user_id = "mock-student-id"
    return core.upload_document(store, current_user_id, file, document_type)

@router.delete("/students/documents/{id}", status_code=204)
def delete_document(id: str, store: dict[str, Any] = Depends(get_store)):
    # Mock current user - in real implementation would get from JWT token
    current_user_id = "mock-student-id"
    success = core.delete_document(store, id, current_user_id)
    if not success:
        raise HTTPException(status_code=404, detail="Document not found")

# Program endpoints
@router.get("/programs", response_model=List[ProgramResponse])
def get_programs(
    category: Optional[str] = Query(None),
    duration_months: Optional[int] = Query(None),
    search: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_programs(store, category, duration_months, search)

@router.get("/programs/{id}", response_model=ProgramResponse)
def get_program(id: str, store: dict[str, Any] = Depends(get_store)):
    program = core.get_program(store, id)
    if not program:
        raise HTTPException(status_code=404, detail="Program not found")
    return program

# Admin endpoints
@router.get("/admin/applications", response_model=ApplicationListResponse)
def get_admin_applications(
    status: Optional[str] = Query(None),
    program_id: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=10, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_admin_applications(store, status, program_id, page, page_size)

@router.get("/admin/applications/{id}", response_model=AdminApplicationResponse)
def get_admin_application(id: str, store: dict[str, Any] = Depends(get_store)):
    application = core.get_admin_application(store, id)
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    return application

@router.post("/admin/applications/{id}/decision", response_model=ApplicationResponse)
def make_application_decision(
    id: str,
    body: ApplicationDecisionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    # Mock current admin - in real implementation would get from JWT token
    current_admin_id = "mock-admin-id"
    application = core.make_application_decision(store, id, body, current_admin_id)
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    return application

@router.get("/admin/programs", response_model=List[ProgramResponse])
def get_admin_programs(store: dict[str, Any] = Depends(get_store)):
    return core.get_admin_programs(store)

@router.post("/admin/programs", response_model=ProgramResponse, status_code=201)
def create_program(body: ProgramRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_program(store, body)

@router.put("/admin/programs/{id}", response_model=ProgramResponse)
def update_program(id: str, body: ProgramRequest, store: dict[str, Any] = Depends(get_store)):
    program = core.update_program(store, id, body)
    if not program:
        raise HTTPException(status_code=404, detail="Program not found")
    return program

@router.delete("/admin/programs/{id}", status_code=204)
def delete_program(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_program(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Program not found")

@router.get("/admin/analytics", response_model=AnalyticsResponse)
def get_analytics(
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_analytics(store, start_date, end_date)