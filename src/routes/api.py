from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from decimal import Decimal
from datetime import date
from src.database import get_store
from src.schemas import (
    TransactionRequest, TransactionResponse, TransactionListResponse, TransactionUpdate,
    CustomerRequest, CustomerResponse, CustomerListResponse, CustomerUpdate,
    GstReturnRequest, GstReturnResponse, GstReturnListResponse, GstReturnUpdate,
    ComplianceDashboardResponse, AnalyticsDashboardResponse
)
from src.services import core

router = APIRouter()

# Transaction endpoints
@router.get("/transactions", response_model=TransactionListResponse)
def get_transactions(
    search: Optional[str] = Query(None),
    type: Optional[str] = Query(None),
    gst_rate: Optional[float] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_transactions(
        store, search=search, transaction_type=type, gst_rate=gst_rate,
        date_from=date_from, date_to=date_to, page=page, page_size=page_size
    )

@router.post("/transactions", response_model=TransactionResponse, status_code=201)
def create_transaction(
    body: TransactionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_transaction(store, body)

@router.get("/transactions/{id}", response_model=TransactionResponse)
def get_transaction(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    transaction = core.get_transaction(store, id)
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")
    return transaction

@router.put("/transactions/{id}", response_model=TransactionResponse)
def update_transaction(
    id: str,
    body: TransactionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    transaction = core.update_transaction(store, id, body)
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")
    return transaction

@router.delete("/transactions/{id}", status_code=204)
def delete_transaction(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_transaction(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Transaction not found")

# Customer endpoints
@router.get("/customers", response_model=CustomerListResponse)
def get_customers(
    search: Optional[str] = Query(None),
    customer_type: Optional[str] = Query(None),
    state: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_customers(
        store, search=search, customer_type=customer_type, state=state,
        page=page, page_size=page_size
    )

@router.post("/customers", response_model=CustomerResponse, status_code=201)
def create_customer(
    body: CustomerRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_customer(store, body)

@router.get("/customers/{id}", response_model=CustomerResponse)
def get_customer(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    customer = core.get_customer(store, id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer

@router.put("/customers/{id}", response_model=CustomerResponse)
def update_customer(
    id: str,
    body: CustomerRequest,
    store: dict[str, Any] = Depends(get_store)
):
    customer = core.update_customer(store, id, body)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer

@router.delete("/customers/{id}", status_code=204)
def delete_customer(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_customer(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Customer not found")

# GST Return endpoints
@router.get("/gst-returns", response_model=GstReturnListResponse)
def get_gst_returns(
    return_type: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    period_from: Optional[str] = Query(None, regex=r"^\d{4}-\d{2}$"),
    period_to: Optional[str] = Query(None, regex=r"^\d{4}-\d{2}$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_gst_returns(
        store, return_type=return_type, status=status,
        period_from=period_from, period_to=period_to,
        page=page, page_size=page_size
    )

@router.post("/gst-returns", response_model=GstReturnResponse, status_code=201)
def create_gst_return(
    body: GstReturnRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_gst_return(store, body)

@router.get("/gst-returns/{id}", response_model=GstReturnResponse)
def get_gst_return(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    gst_return = core.get_gst_return(store, id)
    if not gst_return:
        raise HTTPException(status_code=404, detail="GST return not found")
    return gst_return

@router.put("/gst-returns/{id}", response_model=GstReturnResponse)
def update_gst_return(
    id: str,
    body: GstReturnRequest,
    store: dict[str, Any] = Depends(get_store)
):
    gst_return = core.update_gst_return(store, id, body)
    if not gst_return:
        raise HTTPException(status_code=404, detail="GST return not found")
    return gst_return

@router.delete("/gst-returns/{id}", status_code=204)
def delete_gst_return(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_gst_return(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="GST return not found")

@router.post("/gst-returns/{id}/file", response_model=GstReturnResponse)
def file_gst_return(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    gst_return = core.file_gst_return(store, id)
    if not gst_return:
        raise HTTPException(status_code=404, detail="GST return not found")
    return gst_return

# Dashboard endpoints
@router.get("/dashboard/compliance", response_model=ComplianceDashboardResponse)
def get_compliance_dashboard(store: dict[str, Any] = Depends(get_store)):
    return core.get_compliance_dashboard(store)

@router.get("/dashboard/analytics", response_model=AnalyticsDashboardResponse)
def get_analytics_dashboard(
    period: str = Query("monthly", regex="^(monthly|quarterly|yearly)$"),
    months: int = Query(6, ge=1, le=12),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_analytics_dashboard(store, period=period, months=months)