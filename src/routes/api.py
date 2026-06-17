from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.services import core
from src.schemas import (
    PolicyholderCreate, PolicyholderUpdate, PolicyholderResponse, PolicyholderListResponse,
    ClaimCreate, ClaimUpdate, ClaimResponse, ClaimListResponse, ClaimAssignRequest, ClaimStatusUpdateRequest,
    AssessmentCreate, AssessmentUpdate, AssessmentResponse, AssessmentListResponse, AssessmentApproveRequest, AssessmentRejectRequest,
    SettlementCreate, SettlementUpdate, SettlementResponse, SettlementListResponse, SettlementApproveRequest, SettlementPaymentRequest,
    DocumentCreate, DocumentResponse, DocumentListResponse,
    UserCreate, UserUpdate, UserResponse, UserListResponse,
    DashboardStats, HealthResponse,
    ClaimType, ClaimStatus, AssessmentStatus, SettlementStatus, DocumentType, UserRole
)

router = APIRouter()


# Health check
@router.get("/health", response_model=HealthResponse)
def get_health():
    return {"status": "healthy"}


# Policyholder endpoints
@router.get("/policyholders", response_model=PolicyholderListResponse)
def list_policyholders(
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_policyholders(store, search=search, page=page, page_size=page_size)


@router.post("/policyholders", response_model=PolicyholderResponse, status_code=201)
def create_policyholder(
    body: PolicyholderCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_policyholder(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/policyholders/{policyholder_id}", response_model=PolicyholderResponse)
def get_policyholder(
    policyholder_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_policyholder(store, policyholder_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Policyholder not found")
    return result


@router.put("/policyholders/{policyholder_id}", response_model=PolicyholderResponse)
def update_policyholder(
    policyholder_id: str,
    body: PolicyholderUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_policyholder(store, policyholder_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Policyholder not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/policyholders/{policyholder_id}", status_code=204)
def delete_policyholder(
    policyholder_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_policyholder(store, policyholder_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Policyholder not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return None


# Claim endpoints
@router.get("/claims", response_model=ClaimListResponse)
def list_claims(
    search: Optional[str] = Query(default=None),
    status: Optional[ClaimStatus] = Query(default=None),
    policyholder_id: Optional[str] = Query(default=None),
    assigned_to_id: Optional[str] = Query(default=None),
    claim_type: Optional[ClaimType] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_claims(
        store,
        search=search,
        status=status,
        policyholder_id=policyholder_id,
        assigned_to_id=assigned_to_id,
        claim_type=claim_type,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/claims", response_model=ClaimResponse, status_code=201)
def create_claim(
    body: ClaimCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_claim(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/claims/{claim_id}", response_model=ClaimResponse)
def get_claim(
    claim_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_claim(store, claim_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Claim not found")
    return result


@router.put("/claims/{claim_id}", response_model=ClaimResponse)
def update_claim(
    claim_id: str,
    body: ClaimUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_claim(store, claim_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Claim not found")
    return result


@router.delete("/claims/{claim_id}", status_code=204)
def delete_claim(
    claim_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_claim(store, claim_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Claim not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return None


@router.post("/claims/{claim_id}/assign", response_model=ClaimResponse)
def assign_claim(
    claim_id: str,
    body: ClaimAssignRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.assign_claim(store, claim_id, body.assigned_to_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Claim not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.patch("/claims/{claim_id}/status", response_model=ClaimResponse)
def update_claim_status(
    claim_id: str,
    body: ClaimStatusUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_claim_status(store, claim_id, body.status, body.notes)
    if result is None:
        raise HTTPException(status_code=404, detail="Claim not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Assessment endpoints
@router.get("/assessments", response_model=AssessmentListResponse)
def list_assessments(
    claim_id: Optional[str] = Query(default=None),
    status: Optional[AssessmentStatus] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_assessments(store, claim_id=claim_id, status=status, page=page, page_size=page_size)


@router.post("/assessments", response_model=AssessmentResponse, status_code=201)
def create_assessment(
    body: AssessmentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_assessment(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/assessments/{assessment_id}", response_model=AssessmentResponse)
def get_assessment(
    assessment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_assessment(store, assessment_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Assessment not found")
    return result


@router.put("/assessments/{assessment_id}", response_model=AssessmentResponse)
def update_assessment(
    assessment_id: str,
    body: AssessmentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_assessment(store, assessment_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Assessment not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/assessments/{assessment_id}", status_code=204)
def delete_assessment(
    assessment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_assessment(store, assessment_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Assessment not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return None


@router.post("/assessments/{assessment_id}/approve", response_model=AssessmentResponse)
def approve_assessment(
    assessment_id: str,
    body: AssessmentApproveRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.approve_assessment(store, assessment_id, body.approval_notes)
    if result is None:
        raise HTTPException(status_code=404, detail="Assessment not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/assessments/{assessment_id}/reject", response_model=AssessmentResponse)
def reject_assessment(
    assessment_id: str,
    body: AssessmentRejectRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.reject_assessment(store, assessment_id, body.rejection_reason)
    if result is None:
        raise HTTPException(status_code=404, detail="Assessment not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Settlement endpoints
@router.get("/settlements", response_model=SettlementListResponse)
def list_settlements(
    claim_id: Optional[str] = Query(default=None),
    status: Optional[SettlementStatus] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_settlements(store, claim_id=claim_id, status=status, page=page, page_size=page_size)


@router.post("/settlements", response_model=SettlementResponse, status_code=201)
def create_settlement(
    body: SettlementCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_settlement(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/settlements/{settlement_id}", response_model=SettlementResponse)
def get_settlement(
    settlement_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_settlement(store, settlement_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Settlement not found")
    return result


@router.put("/settlements/{settlement_id}", response_model=SettlementResponse)
def update_settlement(
    settlement_id: str,
    body: SettlementUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_settlement(store, settlement_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Settlement not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/settlements/{settlement_id}", status_code=204)
def delete_settlement(
    settlement_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_settlement(store, settlement_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Settlement not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return None


@router.post("/settlements/{settlement_id}/approve", response_model=SettlementResponse)
def approve_settlement(
    settlement_id: str,
    body: SettlementApproveRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.approve_settlement(store, settlement_id, body.approval_notes)
    if result is None:
        raise HTTPException(status_code=404, detail="Settlement not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/settlements/{settlement_id}/process-payment", response_model=SettlementResponse)
def process_settlement_payment(
    settlement_id: str,
    body: SettlementPaymentRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.process_settlement_payment(store, settlement_id, body.payment_method, body.payment_reference)
    if result is None:
        raise HTTPException(status_code=404, detail="Settlement not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Document endpoints
@router.get("/documents", response_model=DocumentListResponse)
def list_documents(
    claim_id: Optional[str] = Query(default=None),
    document_type: Optional[DocumentType] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_documents(store, claim_id=claim_id, document_type=document_type, page=page, page_size=page_size)


@router.post("/documents", response_model=DocumentResponse, status_code=201)
def create_document(
    body: DocumentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_document(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/documents/{document_id}", response_model=DocumentResponse)
def get_document(
    document_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_document(store, document_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.delete("/documents/{document_id}", status_code=204)
def delete_document(
    document_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_document(store, document_id)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    return None


# User endpoints
@router.get("/users", response_model=UserListResponse)
def list_users(
    search: Optional[str] = Query(default=None),
    role: Optional[UserRole] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_users(store, search=search, role=role, is_active=is_active, page=page, page_size=page_size)


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(
    body: UserCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_user(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(
    user_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_user(store, user_id)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.put("/users/{user_id}", response_model=UserResponse)
def update_user(
    user_id: str,
    body: UserUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_user(store, user_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.delete("/users/{user_id}", status_code=204)
def delete_user(
    user_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_user(store, user_id)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return None


# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)