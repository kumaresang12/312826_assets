from typing import Any, List
from fastapi import APIRouter, Depends, HTTPException, Query, File, UploadFile, Form
from src.database import get_store
from src.services import core
from src.schemas import (
    CandidateCreate, CandidateUpdate, CandidateResponse, CandidateListResponse,
    DocumentResponse, DocumentListResponse, DocumentValidation,
    ApprovalResponse, ApprovalListResponse, ApprovalApprove, ApprovalReject,
    AssetCreate, AssetUpdate, AssetResponse, AssetListResponse, AssetAllocate
)

router = APIRouter()

# Health check endpoint
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Candidate endpoints
@router.get("/candidates", response_model=CandidateListResponse)
def get_candidates(
    search: str = Query(default=None),
    status: List[str] = Query(default=[]),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_candidates(
        store,
        search=search,
        status=status or None,
        page=page,
        page_size=page_size
    )

@router.post("/candidates", response_model=CandidateResponse, status_code=201)
def create_candidate(
    body: CandidateCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_candidate(store, body)

@router.get("/candidates/{id}", response_model=CandidateResponse)
def get_candidate(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    candidate = core.get_candidate(store, id)
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    return candidate

@router.put("/candidates/{id}", response_model=CandidateResponse)
def update_candidate(
    id: str,
    body: CandidateUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    candidate = core.update_candidate(store, id, body)
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    return candidate

# Document endpoints
@router.get("/documents", response_model=DocumentListResponse)
def get_documents(
    candidate_id: str = Query(default=None),
    validation_status: List[str] = Query(default=[]),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_documents(
        store,
        candidate_id=candidate_id,
        validation_status=validation_status or None,
        page=page,
        page_size=page_size
    )

@router.post("/documents", response_model=DocumentResponse, status_code=201)
def upload_document(
    file: UploadFile = File(...),
    candidate_id: str = Form(...),
    document_type: str = Form(...),
    store: dict[str, Any] = Depends(get_store)
):
    return core.upload_document(store, file, candidate_id, document_type)

@router.get("/documents/{id}", response_model=DocumentResponse)
def get_document(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    document = core.get_document(store, id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    return document

@router.post("/documents/{id}/validate", response_model=DocumentResponse)
def validate_document(
    id: str,
    body: DocumentValidation,
    store: dict[str, Any] = Depends(get_store)
):
    document = core.validate_document(store, id, body)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    return document

# Approval endpoints
@router.get("/approvals", response_model=ApprovalListResponse)
def get_approvals(
    candidate_id: str = Query(default=None),
    status: List[str] = Query(default=[]),
    assigned_to: str = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_approvals(
        store,
        candidate_id=candidate_id,
        status=status or None,
        assigned_to=assigned_to,
        page=page,
        page_size=page_size
    )

@router.post("/approvals/{id}/approve", response_model=ApprovalResponse)
def approve_workflow(
    id: str,
    body: ApprovalApprove,
    store: dict[str, Any] = Depends(get_store)
):
    approval = core.approve_workflow(store, id, body)
    if not approval:
        raise HTTPException(status_code=404, detail="Approval workflow not found")
    return approval

@router.post("/approvals/{id}/reject", response_model=ApprovalResponse)
def reject_workflow(
    id: str,
    body: ApprovalReject,
    store: dict[str, Any] = Depends(get_store)
):
    approval = core.reject_workflow(store, id, body)
    if not approval:
        raise HTTPException(status_code=404, detail="Approval workflow not found")
    return approval

# Asset endpoints
@router.get("/assets", response_model=AssetListResponse)
def get_assets(
    asset_type: List[str] = Query(default=[]),
    status: List[str] = Query(default=[]),
    assigned_to: str = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_assets(
        store,
        asset_type=asset_type or None,
        status=status or None,
        assigned_to=assigned_to,
        page=page,
        page_size=page_size
    )

@router.post("/assets", response_model=AssetResponse, status_code=201)
def create_asset(
    body: AssetCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_asset(store, body)

@router.get("/assets/{id}", response_model=AssetResponse)
def get_asset(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    asset = core.get_asset(store, id)
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    return asset

@router.put("/assets/{id}", response_model=AssetResponse)
def update_asset(
    id: str,
    body: AssetUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    asset = core.update_asset(store, id, body)
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    return asset

@router.post("/assets/{id}/allocate", response_model=AssetResponse)
def allocate_asset(
    id: str,
    body: AssetAllocate,
    store: dict[str, Any] = Depends(get_store)
):
    asset = core.allocate_asset(store, id, body)
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    return asset