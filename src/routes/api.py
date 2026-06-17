from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List
from src.database import get_store
from src.schemas import (
    CustomerCreate, CustomerUpdate, CustomerResponse, CustomerListResponse,
    LoanApplicationCreate, LoanApplicationUpdate, LoanApplicationResponse, LoanApplicationListResponse,
    LoanApprovalRequest, LoanRejectionRequest,
    LoanResponse, LoanListResponse, DisbursementRequest,
    RepaymentResponse, RepaymentListResponse, PaymentRecordRequest,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Customer endpoints
@router.get("/customers", response_model=CustomerListResponse)
def list_customers(
    search: Optional[str] = Query(default=None),
    kyc_status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_customers(
        store,
        search=search,
        kyc_status=kyc_status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/customers", response_model=CustomerResponse, status_code=201)
def create_customer(
    body: CustomerCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_customer(store, body)
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/customers/{customer_id}", response_model=CustomerResponse)
def get_customer(
    customer_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_customer(store, customer_id)
    if not result:
        raise HTTPException(status_code=404, detail="Customer not found")
    return result


@router.put("/customers/{customer_id}", response_model=CustomerResponse)
def update_customer(
    customer_id: str,
    body: CustomerUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_customer(store, customer_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Customer not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/customers/{customer_id}", status_code=204)
def delete_customer(
    customer_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_customer(store, customer_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Customer not found")
    if result is False:
        raise HTTPException(status_code=422, detail="Cannot delete customer with existing loan applications")
    return None


# Loan Application endpoints
@router.get("/loan-applications", response_model=LoanApplicationListResponse)
def list_loan_applications(
    search: Optional[str] = Query(default=None),
    customer_id: Optional[str] = Query(default=None),
    loan_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_loan_applications(
        store,
        search=search,
        customer_id=customer_id,
        loan_type=loan_type,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/loan-applications", response_model=LoanApplicationResponse, status_code=201)
def create_loan_application(
    body: LoanApplicationCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_loan_application(store, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/loan-applications/{application_id}", response_model=LoanApplicationResponse)
def get_loan_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_loan_application(store, application_id)
    if not result:
        raise HTTPException(status_code=404, detail="Loan application not found")
    return result


@router.put("/loan-applications/{application_id}", response_model=LoanApplicationResponse)
def update_loan_application(
    application_id: str,
    body: LoanApplicationUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_loan_application(store, application_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Loan application not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/loan-applications/{application_id}", status_code=204)
def delete_loan_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_loan_application(store, application_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Loan application not found")
    if result is False:
        raise HTTPException(status_code=422, detail="Can only delete applications in draft or submitted status")
    return None


@router.post("/loan-applications/{application_id}/approve", response_model=LoanApplicationResponse)
def approve_loan_application(
    application_id: str,
    body: LoanApprovalRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.approve_loan_application(store, application_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Loan application not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/loan-applications/{application_id}/reject", response_model=LoanApplicationResponse)
def reject_loan_application(
    application_id: str,
    body: LoanRejectionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.reject_loan_application(store, application_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Loan application not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Loan endpoints
@router.get("/loans", response_model=LoanListResponse)
def list_loans(
    search: Optional[str] = Query(default=None),
    customer_id: Optional[str] = Query(default=None),
    loan_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_loans(
        store,
        search=search,
        customer_id=customer_id,
        loan_type=loan_type,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.get("/loans/{loan_id}", response_model=LoanResponse)
def get_loan(
    loan_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_loan(store, loan_id)
    if not result:
        raise HTTPException(status_code=404, detail="Loan not found")
    return result


@router.post("/loans/{loan_id}/disburse", response_model=LoanResponse)
def disburse_loan(
    loan_id: str,
    body: DisbursementRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.disburse_loan(store, loan_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Loan not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Repayment endpoints
@router.get("/repayments", response_model=RepaymentListResponse)
def list_repayments(
    loan_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    due_date_from: Optional[str] = Query(default=None),
    due_date_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="due_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_repayments(
        store,
        loan_id=loan_id,
        status=status,
        due_date_from=due_date_from,
        due_date_to=due_date_to,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.get("/repayments/{repayment_id}", response_model=RepaymentResponse)
def get_repayment(
    repayment_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_repayment(store, repayment_id)
    if not result:
        raise HTTPException(status_code=404, detail="Repayment not found")
    return result


@router.post("/repayments/{repayment_id}/record-payment", response_model=RepaymentResponse)
def record_payment(
    repayment_id: str,
    body: PaymentRecordRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.record_payment(store, repayment_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Repayment not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store)