from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import date

from src.database import get_store
from src.schemas import (
    ClaimRequest, ClaimResponse, ClaimUpdateRequest, ClaimListResponse,
    PolicyRequest, PolicyResponse, PolicyListResponse,
    AuditLogResponse, AuditLogListResponse
)
from src.services import core

router = APIRouter()

# Health check
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Claims endpoints
@router.get("/claims", response_model=ClaimListResponse)
def get_claims(
    status: Optional[str] = Query(None, regex="^(pending|approved|rejected|under_review|requires_documents)$"),
    claim_type: Optional[str] = Query(None, regex="^(health|life)$"),
    policy_number: Optional[str] = None,
    claimant_name: Optional[str] = None,
    sort_by: str = Query("created_at", regex="^(created_at|claim_amount|status)$"),
    order: str = Query("desc", regex="^(asc|desc)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_claims(
        store, status=status, claim_type=claim_type, policy_number=policy_number,
        claimant_name=claimant_name, sort_by=sort_by, order=order, 
        page=page, page_size=page_size
    )

@router.post("/claims", response_model=ClaimResponse, status_code=201)
def create_claim(
    body: ClaimRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_claim(store, body)

@router.get("/claims/{id}", response_model=ClaimResponse)
def get_claim(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    claim = core.get_claim(store, id)
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")
    return claim

@router.put("/claims/{id}", response_model=ClaimResponse)
def update_claim(
    id: str,
    body: ClaimUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    claim = core.update_claim(store, id, body)
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")
    return claim

@router.post("/claims/{id}/process", response_model=ClaimResponse)
def process_claim(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    claim = core.process_claim(store, id)
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")
    return claim

# Policy endpoints
@router.get("/policies", response_model=PolicyListResponse)
def get_policies(
    policy_number: Optional[str] = None,
    policy_type: Optional[str] = Query(None, regex="^(health|life)$"),
    status: Optional[str] = Query(None, regex="^(active|expired|cancelled)$"),
    holder_name: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_policies(
        store, policy_number=policy_number, policy_type=policy_type,
        status=status, holder_name=holder_name, page=page, page_size=page_size
    )

@router.post("/policies", response_model=PolicyResponse, status_code=201)
def create_policy(
    body: PolicyRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_policy(store, body)

@router.get("/policies/{id}", response_model=PolicyResponse)
def get_policy(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    policy = core.get_policy(store, id)
    if not policy:
        raise HTTPException(status_code=404, detail="Policy not found")
    return policy

# Audit logs endpoint
@router.get("/audit-logs", response_model=AuditLogListResponse)
def get_audit_logs(
    claim_id: Optional[str] = None,
    event_type: Optional[str] = Query(None, regex="^(claim_created|validation_completed|routed_to_specialist|approved|rejected)$"),
    user_id: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_audit_logs(
        store, claim_id=claim_id, event_type=event_type, user_id=user_id,
        date_from=date_from, date_to=date_to, page=page, page_size=page_size
    )