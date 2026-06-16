from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response

from src.database import get_store
from src.schemas import (
    CustomerCreateRequest, CustomerUpdateRequest, CustomerResponse, CustomerListResponse,
    KYCInitiateRequest, KYCUpdateRequest,
    LoanApplicationCreateRequest, LoanApplicationUpdateRequest, LoanApplicationResponse, LoanApplicationListResponse,
    LoanApprovalRequest, LoanRejectionRequest,
    DocumentCreateRequest, DocumentResponse, DocumentListResponse, DocumentVerificationRequest,
    DashboardStatsResponse
)
from src.services import core

router = APIRouter()


# Customer endpoints
@router.get("/customers", response_model=CustomerListResponse)
def list_customers(
    search: Optional[str] = Query(default=None),
    kyc_status: Optional[str] = Query(default=None),
    risk_category: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_customers(
        store,
        search=search,
        kyc_status=kyc_status,
        risk_category=risk_category,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/customers", response_model=CustomerResponse, status_code=201)
def create_customer(
    body: CustomerCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_customer(store, body)
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/customers/{id}", response_model=CustomerResponse)
def get_customer(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_customer(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Customer not found")
    return result


@router.put("/customers/{id}", response_model=CustomerResponse)
def update_customer(
    id: str,
    body: CustomerUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_customer(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Customer not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/customers/{id}", status_code=204)
def delete_customer(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_customer(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Customer not found")
    if result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return Response(status_code=204)


@router.post("/customers/{id}/kyc", response_model=CustomerResponse, status_code=201)
def initiate_kyc(
    id: str,
    body: KYCInitiateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.initiate_kyc(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Customer not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.put("/customers/{id}/kyc", response_model=CustomerResponse)
def update_kyc_status(
    id: str,
    body: KYCUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_kyc_status(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Customer not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Loan Application endpoints
@router.get("/loan-applications", response_model=LoanApplicationListResponse)
def list_loan_applications(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    loan_type: Optional[str] = Query(default=None),
    customer_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_loan_applications(
        store,
        search=search,
        status=status,
        loan_type=loan_type,
        customer_id=customer_id,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/loan-applications", response_model=LoanApplicationResponse, status_code=201)
def create_loan_application(
    body: LoanApplicationCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_loan_application(store, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/loan-applications/{id}", response_model=LoanApplicationResponse)
def get_loan_application(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_loan_application(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Loan application not found")
    return result


@router.put("/loan-applications/{id}", response_model=LoanApplicationResponse)
def update_loan_application(
    id: str,
    body: LoanApplicationUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_loan_application(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Loan application not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/loan-applications/{id}", status_code=204)
def delete_loan_application(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_loan_application(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Loan application not found")
    if result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return Response(status_code=204)


@router.post("/loan-applications/{id}/submit", response_model=LoanApplicationResponse)
def submit_loan_application(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.submit_loan_application(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Loan application not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/loan-applications/{id}/approve", response_model=LoanApplicationResponse)
def approve_loan_application(
    id: str,
    body: LoanApprovalRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.approve_loan_application(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Loan application not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/loan-applications/{id}/reject", response_model=LoanApplicationResponse)
def reject_loan_application(
    id: str,
    body: LoanRejectionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.reject_loan_application(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Loan application not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Document endpoints
@router.get("/documents", response_model=DocumentListResponse)
def list_documents(
    customer_id: Optional[str] = Query(default=None),
    loan_application_id: Optional[str] = Query(default=None),
    document_type: Optional[str] = Query(default=None),
    verification_status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_documents(
        store,
        customer_id=customer_id,
        loan_application_id=loan_application_id,
        document_type=document_type,
        verification_status=verification_status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/documents", response_model=DocumentResponse, status_code=201)
def create_document(
    body: DocumentCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_document(store, body)
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/documents/{id}", response_model=DocumentResponse)
def get_document(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_document(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.delete("/documents/{id}", status_code=204)
def delete_document(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_document(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Document not found")
    if result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return Response(status_code=204)


@router.post("/documents/{id}/verify", response_model=DocumentResponse)
def verify_document(
    id: str,
    body: DocumentVerificationRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.verify_document(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Document not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store)