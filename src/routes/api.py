from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    CustomerCreate, CustomerUpdate, CustomerResponse, CustomerListResponse,
    LoanApplicationCreate, LoanApplicationUpdate, LoanApplicationResponse, LoanApplicationListResponse,
    LoanApprovalRequest, LoanRejectionRequest,
    EMIPaymentCreate, EMIPaymentUpdate, EMIPaymentResponse, EMIPaymentListResponse,
    RecordPaymentRequest, DashboardSummary
)
from src.services import core

router = APIRouter()


# Customer Endpoints
@router.get("/customers", response_model=CustomerListResponse)
def get_customers(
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
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/customers/{customer_id}", response_model=CustomerResponse)
def get_customer(
    customer_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    customer = core.get_customer(store, customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer


@router.put("/customers/{customer_id}", response_model=CustomerResponse)
def update_customer(
    customer_id: str,
    body: CustomerUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_customer(store, customer_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Customer not found")
    if isinstance(result, dict) and "error" in result:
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
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return None


# Loan Application Endpoints
@router.get("/loan-applications", response_model=LoanApplicationListResponse)
def get_loan_applications(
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
    if isinstance(result, dict) and "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/loan-applications/{application_id}", response_model=LoanApplicationResponse)
def get_loan_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    application = core.get_loan_application(store, application_id)
    if not application:
        raise HTTPException(status_code=404, detail="Loan application not found")
    return application


@router.put("/loan-applications/{application_id}", response_model=LoanApplicationResponse)
def update_loan_application(
    application_id: str,
    body: LoanApplicationUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_loan_application(store, application_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Loan application not found")
    if isinstance(result, dict) and "error" in result:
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
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return None


@router.post("/loan-applications/{application_id}/submit", response_model=LoanApplicationResponse)
def submit_loan_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.submit_loan_application(store, application_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Loan application not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/loan-applications/{application_id}/approve", response_model=LoanApplicationResponse)
def approve_loan_application(
    application_id: str,
    body: LoanApprovalRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.approve_loan_application(store, application_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Loan application not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/loan-applications/{application_id}/reject", response_model=LoanApplicationResponse)
def reject_loan_application(
    application_id: str,
    body: LoanRejectionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.reject_loan_application(store, application_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Loan application not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# EMI Payment Endpoints
@router.get("/emi-payments", response_model=EMIPaymentListResponse)
def get_emi_payments(
    loan_application_id: Optional[str] = Query(default=None),
    customer_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    due_date_from: Optional[str] = Query(default=None),
    due_date_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="due_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_emi_payments(
        store,
        loan_application_id=loan_application_id,
        customer_id=customer_id,
        status=status,
        due_date_from=due_date_from,
        due_date_to=due_date_to,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/emi-payments", response_model=EMIPaymentResponse, status_code=201)
def create_emi_payment(
    body: EMIPaymentCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_emi_payment(store, body)
    if isinstance(result, dict) and "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/emi-payments/{payment_id}", response_model=EMIPaymentResponse)
def get_emi_payment(
    payment_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    payment = core.get_emi_payment(store, payment_id)
    if not payment:
        raise HTTPException(status_code=404, detail="EMI payment not found")
    return payment


@router.put("/emi-payments/{payment_id}", response_model=EMIPaymentResponse)
def update_emi_payment(
    payment_id: str,
    body: EMIPaymentUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_emi_payment(store, payment_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="EMI payment not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/emi-payments/{payment_id}/record-payment", response_model=EMIPaymentResponse)
def record_emi_payment(
    payment_id: str,
    body: RecordPaymentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.record_emi_payment(store, payment_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="EMI payment not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Dashboard Endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_summary(store)