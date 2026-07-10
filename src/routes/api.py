from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    RegistrationCreateRequest, RegistrationUpdateRequest, RegistrationResponse,
    ProgramCreateRequest, ProgramUpdateRequest, ProgramResponse,
    DocumentResponse, ApprovalRequest, RejectionRequest,
    DuplicateCheckRequest, DuplicateCheckResponse, RecommendationRequest, RecommendationResponse,
    AdminDashboardResponse, PaginationResponse
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Registration endpoints
@router.get("/registrations")
def get_registrations(
    status: Optional[str] = Query(None),
    program_id: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_registrations(
        store,
        status=status,
        program_id=program_id,
        search=search,
        page=page,
        page_size=page_size,
        sort_by=sort_by,
        order=order
    )
    return {
        "data": result["registrations"],
        "pagination": result["pagination"]
    }

@router.post("/registrations", response_model=RegistrationResponse, status_code=201)
def create_registration(
    body: RegistrationCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_registration(store, body)

@router.get("/registrations/{id}", response_model=RegistrationResponse)
def get_registration(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    registration = core.get_registration(store, id)
    if not registration:
        raise HTTPException(status_code=404, detail="Registration not found")
    return registration

@router.put("/registrations/{id}", response_model=RegistrationResponse)
def update_registration(
    id: str,
    body: RegistrationUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    registration = core.update_registration(store, id, body)
    if not registration:
        raise HTTPException(status_code=404, detail="Registration not found")
    return registration

@router.post("/registrations/{id}/approve", response_model=RegistrationResponse)
def approve_registration(
    id: str,
    body: ApprovalRequest,
    store: dict[str, Any] = Depends(get_store)
):
    registration = core.approve_registration(store, id, body.notes)
    if not registration:
        raise HTTPException(status_code=404, detail="Registration not found")
    return registration

@router.post("/registrations/{id}/reject", response_model=RegistrationResponse)
def reject_registration(
    id: str,
    body: RejectionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    registration = core.reject_registration(store, id, body.reason, body.notes)
    if not registration:
        raise HTTPException(status_code=404, detail="Registration not found")
    return registration

@router.post("/registrations/check-duplicate", response_model=DuplicateCheckResponse)
def check_duplicate_registration(
    body: DuplicateCheckRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.check_duplicate_registration(store, body.email, body.first_name, body.last_name)

# Program endpoints
@router.get("/programs")
def get_programs(
    active: Optional[bool] = Query(None),
    category: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    programs = core.get_programs(store, active=active, category=category, search=search)
    return {"data": programs}

@router.post("/programs", response_model=ProgramResponse, status_code=201)
def create_program(
    body: ProgramCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_program(store, body)

@router.get("/programs/{id}", response_model=ProgramResponse)
def get_program(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    program = core.get_program(store, id)
    if not program:
        raise HTTPException(status_code=404, detail="Program not found")
    return program

@router.put("/programs/{id}", response_model=ProgramResponse)
def update_program(
    id: str,
    body: ProgramUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    program = core.update_program(store, id, body)
    if not program:
        raise HTTPException(status_code=404, detail="Program not found")
    return program

@router.delete("/programs/{id}", status_code=204)
def delete_program(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_program(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Program not found")

@router.post("/programs/recommend", response_model=RecommendationResponse)
def recommend_programs(
    body: RecommendationRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.recommend_programs(store, body)

# Document endpoints
@router.post("/documents", response_model=DocumentResponse, status_code=201)
def upload_document(
    file: UploadFile = File(...),
    document_type: str = Form(...),
    registration_id: str = Form(...),
    store: dict[str, Any] = Depends(get_store)
):
    return core.upload_document(store, file, document_type, registration_id)

@router.delete("/documents/{id}", status_code=204)
def delete_document(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_document(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Document not found")

# Admin endpoint
@router.get("/admin/dashboard", response_model=AdminDashboardResponse)
def get_admin_dashboard(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_admin_dashboard(store)