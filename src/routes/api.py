from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List
from src.database import get_store
from src.schemas import (
    TenantCreate, TenantUpdate, TenantResponse, TenantListResponse,
    InvoiceCreate, InvoiceUpdate, InvoiceApproval, InvoiceRejection, InvoiceResponse, InvoiceListResponse,
    PaymentCreate, PaymentUpdate, ReconciliationRequest, PaymentResponse, PaymentListResponse,
    DashboardSummary, HealthResponse
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health", response_model=HealthResponse)
def get_health():
    return {"status": "healthy"}


# Tenant Routes
@router.get("/tenants", response_model=TenantListResponse)
def list_tenants(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_tenants(store, search=search, status=status, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/tenants", response_model=TenantResponse, status_code=201)
def create_tenant(body: TenantCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_tenant(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Tenant code already exists")
    return result


@router.get("/tenants/{tenant_id}", response_model=TenantResponse)
def get_tenant(tenant_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_tenant(store, tenant_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return result


@router.put("/tenants/{tenant_id}", response_model=TenantResponse)
def update_tenant(tenant_id: str, body: TenantUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_tenant(store, tenant_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return result


@router.delete("/tenants/{tenant_id}", status_code=204)
def delete_tenant(tenant_id: str, store: dict[str, Any] = Depends(get_store)):
    success, error = core.delete_tenant(store, tenant_id)
    if not success:
        if error == "not_found":
            raise HTTPException(status_code=404, detail="Tenant not found")
        raise HTTPException(status_code=422, detail=error)
    return None


# Invoice Routes
@router.get("/invoices", response_model=InvoiceListResponse)
def list_invoices(
    tenant_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    billing_period_from: Optional[str] = Query(default=None),
    billing_period_to: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_invoices(
        store, tenant_id=tenant_id, status=status, 
        billing_period_from=billing_period_from, billing_period_to=billing_period_to,
        search=search, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/invoices", response_model=InvoiceResponse, status_code=201)
def create_invoice(body: InvoiceCreate, store: dict[str, Any] = Depends(get_store)):
    result, error = core.create_invoice(store, body)
    if result is None:
        if error == "tenant_not_found":
            raise HTTPException(status_code=404, detail="Tenant not found")
        raise HTTPException(status_code=422, detail=error)
    return result


@router.get("/invoices/{invoice_id}", response_model=InvoiceResponse)
def get_invoice(invoice_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_invoice(store, invoice_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return result


@router.put("/invoices/{invoice_id}", response_model=InvoiceResponse)
def update_invoice(invoice_id: str, body: InvoiceUpdate, store: dict[str, Any] = Depends(get_store)):
    result, error = core.update_invoice(store, invoice_id, body)
    if result is None:
        if error == "not_found":
            raise HTTPException(status_code=404, detail="Invoice not found")
        raise HTTPException(status_code=422, detail=error)
    return result


@router.delete("/invoices/{invoice_id}", status_code=204)
def delete_invoice(invoice_id: str, store: dict[str, Any] = Depends(get_store)):
    success, error = core.delete_invoice(store, invoice_id)
    if not success:
        if error == "not_found":
            raise HTTPException(status_code=404, detail="Invoice not found")
        raise HTTPException(status_code=422, detail=error)
    return None


@router.post("/invoices/{invoice_id}/submit", response_model=InvoiceResponse)
def submit_invoice(invoice_id: str, store: dict[str, Any] = Depends(get_store)):
    result, error = core.submit_invoice(store, invoice_id)
    if result is None:
        if error == "not_found":
            raise HTTPException(status_code=404, detail="Invoice not found")
        raise HTTPException(status_code=422, detail=error)
    return result


@router.post("/invoices/{invoice_id}/approve", response_model=InvoiceResponse)
def approve_invoice(invoice_id: str, body: InvoiceApproval, store: dict[str, Any] = Depends(get_store)):
    result, error = core.approve_invoice(store, invoice_id, body)
    if result is None:
        if error == "not_found":
            raise HTTPException(status_code=404, detail="Invoice not found")
        raise HTTPException(status_code=422, detail=error)
    return result


@router.post("/invoices/{invoice_id}/reject", response_model=InvoiceResponse)
def reject_invoice(invoice_id: str, body: InvoiceRejection, store: dict[str, Any] = Depends(get_store)):
    result, error = core.reject_invoice(store, invoice_id, body)
    if result is None:
        if error == "not_found":
            raise HTTPException(status_code=404, detail="Invoice not found")
        raise HTTPException(status_code=422, detail=error)
    return result


# Payment Routes
@router.get("/payments", response_model=PaymentListResponse)
def list_payments(
    tenant_id: Optional[str] = Query(default=None),
    reconciliation_status: Optional[str] = Query(default=None),
    payment_date_from: Optional[str] = Query(default=None),
    payment_date_to: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_payments(
        store, tenant_id=tenant_id, reconciliation_status=reconciliation_status,
        payment_date_from=payment_date_from, payment_date_to=payment_date_to,
        search=search, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/payments", response_model=PaymentResponse, status_code=201)
def create_payment(body: PaymentCreate, store: dict[str, Any] = Depends(get_store)):
    result, error = core.create_payment(store, body)
    if result is None:
        if error == "tenant_not_found":
            raise HTTPException(status_code=404, detail="Tenant not found")
        raise HTTPException(status_code=422, detail=error)
    return result


@router.get("/payments/{payment_id}", response_model=PaymentResponse)
def get_payment(payment_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_payment(store, payment_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Payment not found")
    return result


@router.put("/payments/{payment_id}", response_model=PaymentResponse)
def update_payment(payment_id: str, body: PaymentUpdate, store: dict[str, Any] = Depends(get_store)):
    result, error = core.update_payment(store, payment_id, body)
    if result is None:
        if error == "not_found":
            raise HTTPException(status_code=404, detail="Payment not found")
        raise HTTPException(status_code=422, detail=error)
    return result


@router.delete("/payments/{payment_id}", status_code=204)
def delete_payment(payment_id: str, store: dict[str, Any] = Depends(get_store)):
    success, error = core.delete_payment(store, payment_id)
    if not success:
        if error == "not_found":
            raise HTTPException(status_code=404, detail="Payment not found")
        raise HTTPException(status_code=422, detail=error)
    return None


@router.post("/payments/{payment_id}/reconcile", response_model=PaymentResponse)
def reconcile_payment(payment_id: str, body: ReconciliationRequest, store: dict[str, Any] = Depends(get_store)):
    result, error = core.reconcile_payment(store, payment_id, body)
    if result is None:
        if error == "payment_not_found" or error == "invoice_not_found":
            raise HTTPException(status_code=404, detail=error.replace("_", " ").title())
        raise HTTPException(status_code=422, detail=error)
    return result


# Dashboard Routes
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_summary(store)


@router.get("/dashboard/recent-invoices", response_model=List[InvoiceResponse])
def get_recent_invoices(
    limit: int = Query(default=5, ge=1, le=10),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_recent_invoices(store, limit)


@router.get("/dashboard/pending-approvals", response_model=List[InvoiceResponse])
def get_pending_approvals(
    limit: int = Query(default=5, ge=1, le=10),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_pending_approvals(store, limit)