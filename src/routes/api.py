from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    PolicyholderCreate, PolicyholderUpdate, PolicyholderResponse, PaginatedPolicyholderResponse,
    ClaimCreate, ClaimUpdate, ClaimResponse, PaginatedClaimResponse, ClaimAssign,
    AssessmentCreate, AssessmentUpdate, AssessmentResponse, PaginatedAssessmentResponse,
    AssessmentApprove, AssessmentDeny,
    SettlementCreate, SettlementUpdate, SettlementResponse, PaginatedSettlementResponse,
    DocumentCreate, DocumentResponse, PaginatedDocumentResponse,
    UserCreate, UserUpdate, UserResponse, PaginatedUserResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Policyholder endpoints
@router.get("/policyholders", response_model=PaginatedPolicyholderResponse)
def list_policyholders(
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_policyholders(store, search=search, page=page, page_size=page_size)


@router.post("/policyholders", response_model=PolicyholderResponse, status_code=201)
def create_policyholder(body: PolicyholderCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_policyholder(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/policyholders/{policyholder_id}", response_model=PolicyholderResponse)
def get_policyholder(policyholder_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_policyholder(store, policyholder_id)
    if not result:
        raise HTTPException(status_code=404, detail="Policyholder not found")
    return result


@router.put("/policyholders/{policyholder_id}", response_model=PolicyholderResponse)
def update_policyholder(policyholder_id: str, body: PolicyholderUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_policyholder(store, policyholder_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Policyholder not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/policyholders/{policyholder_id}", status_code=204)
def delete_policyholder(policyholder_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_policyholder(store, policyholder_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Policyholder not found")
    if result is False:
        raise HTTPException(status_code=422, detail="Cannot delete policyholder with existing claims")
    return None


# Claim endpoints
@router.get("/claims", response_model=PaginatedClaimResponse)
def list_claims(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    policyholder_id: Optional[str] = Query(default=None),
    assigned_to_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_claims(
        store, search=search, status=status, policyholder_id=policyholder_id,
        assigned_to_id=assigned_to_id, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/claims", response_model=ClaimResponse, status_code=201)
def create_claim(body: ClaimCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_claim(store, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/claims/{claim_id}", response_model=ClaimResponse)
def get_claim(claim_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_claim(store, claim_id)
    if not result:
        raise HTTPException(status_code=404, detail="Claim not found")
    return result


@router.put("/claims/{claim_id}", response_model=ClaimResponse)
def update_claim(claim_id: str, body: ClaimUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_claim(store, claim_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Claim not found")
    return result


@router.delete("/claims/{claim_id}", status_code=204)
def delete_claim(claim_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_claim(store, claim_id)
    if not result:
        raise HTTPException(status_code=404, detail="Claim not found")
    return None


@router.post("/claims/{claim_id}/assign", response_model=ClaimResponse)
def assign_claim(claim_id: str, body: ClaimAssign, store: dict[str, Any] = Depends(get_store)):
    result = core.assign_claim(store, claim_id, body.assigned_to_id)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/claims/{claim_id}/submit", response_model=ClaimResponse)
def submit_claim(claim_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.submit_claim(store, claim_id)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Assessment endpoints
@router.get("/assessments", response_model=PaginatedAssessmentResponse)
def list_assessments(
    claim_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    assessor_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_assessments(
        store, claim_id=claim_id, status=status, assessor_id=assessor_id,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/assessments", response_model=AssessmentResponse, status_code=201)
def create_assessment(body: AssessmentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_assessment(store, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/assessments/{assessment_id}", response_model=AssessmentResponse)
def get_assessment(assessment_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_assessment(store, assessment_id)
    if not result:
        raise HTTPException(status_code=404, detail="Assessment not found")
    return result


@router.put("/assessments/{assessment_id}", response_model=AssessmentResponse)
def update_assessment(assessment_id: str, body: AssessmentUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_assessment(store, assessment_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Assessment not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/assessments/{assessment_id}", status_code=204)
def delete_assessment(assessment_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_assessment(store, assessment_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Assessment not found")
    if result is False:
        raise HTTPException(status_code=422, detail="Only pending assessments can be deleted")
    return None


@router.post("/assessments/{assessment_id}/approve", response_model=AssessmentResponse)
def approve_assessment(assessment_id: str, body: Optional[AssessmentApprove] = None, store: dict[str, Any] = Depends(get_store)):
    approval_notes = body.approval_notes if body else None
    result = core.approve_assessment(store, assessment_id, approval_notes)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/assessments/{assessment_id}/deny", response_model=AssessmentResponse)
def deny_assessment(assessment_id: str, body: AssessmentDeny, store: dict[str, Any] = Depends(get_store)):
    result = core.deny_assessment(store, assessment_id, body.denial_reason)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Settlement endpoints
@router.get("/settlements", response_model=PaginatedSettlementResponse)
def list_settlements(
    claim_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    payment_method: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_settlements(
        store, claim_id=claim_id, status=status, payment_method=payment_method,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/settlements", response_model=SettlementResponse, status_code=201)
def create_settlement(body: SettlementCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_settlement(store, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/settlements/{settlement_id}", response_model=SettlementResponse)
def get_settlement(settlement_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_settlement(store, settlement_id)
    if not result:
        raise HTTPException(status_code=404, detail="Settlement not found")
    return result


@router.put("/settlements/{settlement_id}", response_model=SettlementResponse)
def update_settlement(settlement_id: str, body: SettlementUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_settlement(store, settlement_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Settlement not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/settlements/{settlement_id}", status_code=204)
def delete_settlement(settlement_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_settlement(store, settlement_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Settlement not found")
    if result is False:
        raise HTTPException(status_code=422, detail="Only pending settlements can be deleted")
    return None


@router.post("/settlements/{settlement_id}/approve", response_model=SettlementResponse)
def approve_settlement(settlement_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.approve_settlement(store, settlement_id)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/settlements/{settlement_id}/process-payment", response_model=SettlementResponse)
def process_settlement_payment(settlement_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.process_settlement_payment(store, settlement_id)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Document endpoints
@router.get("/documents", response_model=PaginatedDocumentResponse)
def list_documents(
    claim_id: Optional[str] = Query(default=None),
    document_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_documents(store, claim_id=claim_id, document_type=document_type, page=page, page_size=page_size)


@router.post("/documents", response_model=DocumentResponse, status_code=201)
def create_document(body: DocumentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_document(store, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/documents/{document_id}", response_model=DocumentResponse)
def get_document(document_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_document(store, document_id)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.delete("/documents/{document_id}", status_code=204)
def delete_document(document_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_document(store, document_id)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    return None


# User endpoints
@router.get("/users", response_model=PaginatedUserResponse)
def list_users(
    search: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_users(store, search=search, role=role, is_active=is_active, page=page, page_size=page_size)


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: UserCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_user(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_user(store, user_id)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.put("/users/{user_id}", response_model=UserResponse)
def update_user(user_id: str, body: UserUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_user(store, user_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.delete("/users/{user_id}", status_code=204)
def delete_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_user(store, user_id)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return None


# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)