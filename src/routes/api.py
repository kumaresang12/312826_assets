from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List

from src.database import get_store
from src.schemas import (
    PolicyholderCreate, PolicyholderUpdate, PolicyholderResponse, PolicyholderListResponse,
    ClaimCreate, ClaimUpdate, ClaimResponse, ClaimListResponse,
    DocumentCreate, DocumentResponse, DocumentListResponse,
    ApprovalCreate, ApprovalUpdate, ApprovalResponse, ApprovalListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Policyholder endpoints
@router.get("/policyholders", response_model=PolicyholderListResponse)
def list_policyholders(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_policyholders(
        store,
        search=search,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/policyholders", response_model=PolicyholderResponse, status_code=201)
def create_policyholder(
    body: PolicyholderCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_policyholder(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/policyholders/{policyholder_id}", response_model=PolicyholderResponse)
def get_policyholder(
    policyholder_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_policyholder(store, policyholder_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Policyholder not found")
    return result


@router.put("/policyholders/{policyholder_id}", response_model=PolicyholderResponse)
def update_policyholder(
    policyholder_id: str,
    body: PolicyholderUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_policyholder(store, policyholder_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Policyholder not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/policyholders/{policyholder_id}", status_code=204)
def delete_policyholder(
    policyholder_id: str,
    store: dict[str, Any] = Depends(get_store)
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
    status: Optional[str] = Query(default=None),
    policyholder_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_claims(
        store,
        search=search,
        status=status,
        policyholder_id=policyholder_id,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/claims", response_model=ClaimResponse, status_code=201)
def create_claim(
    body: ClaimCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_claim(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/claims/{claim_id}", response_model=ClaimResponse)
def get_claim(
    claim_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_claim(store, claim_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Claim not found")
    return result


@router.put("/claims/{claim_id}", response_model=ClaimResponse)
def update_claim(
    claim_id: str,
    body: ClaimUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_claim(store, claim_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Claim not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/claims/{claim_id}", status_code=204)
def delete_claim(
    claim_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_claim(store, claim_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Claim not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return None


@router.post("/claims/{claim_id}/submit", response_model=ClaimResponse)
def submit_claim(
    claim_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.submit_claim(store, claim_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Claim not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Document endpoints
@router.get("/documents", response_model=DocumentListResponse)
def list_documents(
    claim_id: Optional[str] = Query(default=None),
    document_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_documents(
        store,
        claim_id=claim_id,
        document_type=document_type,
        page=page,
        page_size=page_size
    )


@router.post("/documents", response_model=DocumentResponse, status_code=201)
def create_document(
    body: DocumentCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_document(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/documents/{document_id}", response_model=DocumentResponse)
def get_document(
    document_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_document(store, document_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.delete("/documents/{document_id}", status_code=204)
def delete_document(
    document_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_document(store, document_id)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    return None


# Approval endpoints
@router.get("/approvals", response_model=ApprovalListResponse)
def list_approvals(
    claim_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    approver_level: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_approvals(
        store,
        claim_id=claim_id,
        status=status,
        approver_level=approver_level,
        page=page,
        page_size=page_size
    )


@router.post("/approvals", response_model=ApprovalResponse, status_code=201)
def create_approval(
    body: ApprovalCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_approval(store, body)
    if isinstance(result, dict) and "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/approvals/{approval_id}", response_model=ApprovalResponse)
def get_approval(
    approval_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_approval(store, approval_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Approval not found")
    return result


@router.put("/approvals/{approval_id}", response_model=ApprovalResponse)
def update_approval(
    approval_id: str,
    body: ApprovalUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_approval(store, approval_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Approval not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store)