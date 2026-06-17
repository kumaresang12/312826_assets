from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.services import core
from src.schemas import (
    PolicyholderCreate, PolicyholderUpdate, PolicyholderResponse, PolicyholderListResponse,
    ClaimCreate, ClaimUpdate, ClaimResponse, ClaimListResponse,
    AssessmentCreate, AssessmentUpdate, AssessmentResponse, AssessmentListResponse,
    DocumentCreate, DocumentResponse, DocumentListResponse,
    SettlementCreate, SettlementUpdate, SettlementResponse, SettlementListResponse,
    UserCreate, UserUpdate, UserResponse, UserListResponse,
    DashboardStats,
    AssignClaimRequest, UpdateClaimStatusRequest, ApproveAssessmentRequest, ApproveSettlementRequest
)

router = APIRouter()


# Health endpoint
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# Policyholder endpoints
@router.get("/policyholders", response_model=PolicyholderListResponse)
def list_policyholders(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_policyholders(store, search=search, status=status, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/policyholders", response_model=PolicyholderResponse, status_code=201)
def create_policyholder(
    body: PolicyholderCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_policyholder(store, body)
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/policyholders/{id}", response_model=PolicyholderResponse)
def get_policyholder(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_policyholder(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Policyholder not found")
    return result


@router.put("/policyholders/{id}", response_model=PolicyholderResponse)
def update_policyholder(
    id: str,
    body: PolicyholderUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_policyholder(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Policyholder not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/policyholders/{id}", status_code=204)
def delete_policyholder(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_policyholder(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Policyholder not found")
    if result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return None


# Claim endpoints
@router.get("/claims", response_model=ClaimListResponse)
def list_claims(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    claim_type: Optional[str] = Query(default=None),
    policyholder_id: Optional[str] = Query(default=None),
    assigned_to_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_claims(
        store, search=search, status=status, claim_type=claim_type,
        policyholder_id=policyholder_id, assigned_to_id=assigned_to_id,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/claims", response_model=ClaimResponse, status_code=201)
def create_claim(
    body: ClaimCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_claim(store, body)
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/claims/{id}", response_model=ClaimResponse)
def get_claim(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_claim(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Claim not found")
    return result


@router.put("/claims/{id}", response_model=ClaimResponse)
def update_claim(
    id: str,
    body: ClaimUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_claim(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Claim not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/claims/{id}", status_code=204)
def delete_claim(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_claim(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Claim not found")
    if result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return None


@router.post("/claims/{id}/assign", response_model=ClaimResponse)
def assign_claim(
    id: str,
    body: AssignClaimRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.assign_claim(store, id, body.assigned_to_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Claim not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.patch("/claims/{id}/status", response_model=ClaimResponse)
def update_claim_status(
    id: str,
    body: UpdateClaimStatusRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_claim_status(store, id, body.status, body.notes)
    if result is None:
        raise HTTPException(status_code=404, detail="Claim not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Assessment endpoints
@router.get("/assessments", response_model=AssessmentListResponse)
def list_assessments(
    claim_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    assessor_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_assessments(
        store, claim_id=claim_id, status=status, assessor_id=assessor_id,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/assessments", response_model=AssessmentResponse, status_code=201)
def create_assessment(
    body: AssessmentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_assessment(store, body)
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/assessments/{id}", response_model=AssessmentResponse)
def get_assessment(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_assessment(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Assessment not found")
    return result


@router.put("/assessments/{id}", response_model=AssessmentResponse)
def update_assessment(
    id: str,
    body: AssessmentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_assessment(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Assessment not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/assessments/{id}", status_code=204)
def delete_assessment(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_assessment(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Assessment not found")
    if result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return None


@router.post("/assessments/{id}/approve", response_model=AssessmentResponse)
def approve_assessment(
    id: str,
    body: ApproveAssessmentRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.approve_assessment(store, id, body.decision, body.approved_amount, body.notes)
    if result is None:
        raise HTTPException(status_code=404, detail="Assessment not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Document endpoints
@router.get("/documents", response_model=DocumentListResponse)
def list_documents(
    claim_id: Optional[str] = Query(default=None),
    document_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_documents(
        store, claim_id=claim_id, document_type=document_type,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/documents", response_model=DocumentResponse, status_code=201)
def upload_document(
    body: DocumentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_document(store, body)
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/documents/{id}", response_model=DocumentResponse)
def get_document(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_document(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.delete("/documents/{id}", status_code=204)
def delete_document(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_document(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    return None


# Settlement endpoints
@router.get("/settlements", response_model=SettlementListResponse)
def list_settlements(
    claim_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    payment_method: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_settlements(
        store, claim_id=claim_id, status=status, payment_method=payment_method,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/settlements", response_model=SettlementResponse, status_code=201)
def create_settlement(
    body: SettlementCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_settlement(store, body)
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/settlements/{id}", response_model=SettlementResponse)
def get_settlement(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_settlement(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Settlement not found")
    return result


@router.put("/settlements/{id}", response_model=SettlementResponse)
def update_settlement(
    id: str,
    body: SettlementUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_settlement(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Settlement not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/settlements/{id}", status_code=204)
def delete_settlement(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_settlement(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Settlement not found")
    if result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return None


@router.post("/settlements/{id}/approve", response_model=SettlementResponse)
def approve_settlement(
    id: str,
    body: ApproveSettlementRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.approve_settlement(store, id, body.decision, body.notes)
    if result is None:
        raise HTTPException(status_code=404, detail="Settlement not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/settlements/{id}/process-payment", response_model=SettlementResponse)
def process_settlement_payment(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.process_settlement_payment(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Settlement not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# User endpoints
@router.get("/users", response_model=UserListResponse)
def list_users(
    search: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_users(
        store, search=search, role=role, is_active=is_active,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(
    body: UserCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_user(store, body)
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/users/{id}", response_model=UserResponse)
def get_user(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_user(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.put("/users/{id}", response_model=UserResponse)
def update_user(
    id: str,
    body: UserUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_user(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/users/{id}", status_code=204)
def delete_user(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_user(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return None


# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)