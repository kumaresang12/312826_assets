"""API route handlers for Invoice Workflow API."""
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    InvoiceCreate,
    InvoiceUpdate,
    InvoiceResponse,
    PaginatedInvoiceResponse,
    SupplierCreate,
    SupplierUpdate,
    SupplierResponse,
    PaginatedSupplierResponse,
    PaymentResponse,
    PaginatedPaymentResponse,
    ApprovalRuleCreate,
    ApprovalRuleUpdate,
    ApprovalRuleResponse,
    PaginatedApprovalRuleResponse,
    ApproveRequest,
    RejectRequest,
)
from src.services import core

router = APIRouter()


# ==================== INVOICE ENDPOINTS ====================


@router.get("/invoices", response_model=PaginatedInvoiceResponse)
def list_invoices(
    search: Optional[str] = Query(default=None, max_length=255),
    status: Optional[str] = Query(default=None),
    supplier_id: Optional[str] = Query(default=None),
    min_amount: Optional[float] = Query(default=None, ge=0),
    max_amount: Optional[float] = Query(default=None, ge=0),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """Retrieve a paginated list of invoices with optional filtering and sorting."""
    return core.list_invoices(
        store,
        search=search,
        status=status,
        supplier_id=supplier_id,
        min_amount=min_amount,
        max_amount=max_amount,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/invoices", response_model=InvoiceResponse, status_code=201)
def create_invoice(
    body: InvoiceCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Manually upload a new invoice for processing."""
    result = core.create_invoice(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Supplier not found")
    return result


@router.get("/invoices/{invoice_id}", response_model=InvoiceResponse)
def get_invoice(
    invoice_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Retrieve a single invoice by ID."""
    result = core.get_invoice(store, invoice_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return result


@router.put("/invoices/{invoice_id}", response_model=InvoiceResponse)
def update_invoice(
    invoice_id: str,
    body: InvoiceUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update invoice details (only allowed in pending_validation status)."""
    result = core.update_invoice(store, invoice_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Invoice not found")
    if result == "status_error":
        raise HTTPException(
            status_code=422,
            detail="Invoice can only be updated in pending_validation status",
        )
    return result


@router.delete("/invoices/{invoice_id}", status_code=204)
def delete_invoice(
    invoice_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete an invoice (only allowed in pending_validation status)."""
    result = core.delete_invoice(store, invoice_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Invoice not found")
    if result == "status_error":
        raise HTTPException(
            status_code=422,
            detail="Invoice can only be deleted in pending_validation status",
        )
    return None


@router.post("/invoices/{invoice_id}/validate", response_model=InvoiceResponse)
def validate_invoice(
    invoice_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Initiate bank account verification for the supplier associated with this invoice."""
    result = core.validate_invoice(store, invoice_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Invoice not found")
    if result == "status_error":
        raise HTTPException(
            status_code=422,
            detail="Invoice must be in pending_validation status to validate",
        )
    if result == "supplier_not_verified":
        raise HTTPException(
            status_code=422,
            detail="Supplier bank account is not verified",
        )
    return result


@router.post("/invoices/{invoice_id}/approve", response_model=InvoiceResponse)
def approve_invoice(
    invoice_id: str,
    body: Optional[ApproveRequest] = None,
    store: dict[str, Any] = Depends(get_store),
):
    """Approve an invoice for payment."""
    notes = body.notes if body else None
    result = core.approve_invoice(store, invoice_id, notes)
    if result is None:
        raise HTTPException(status_code=404, detail="Invoice not found")
    if result == "status_error":
        raise HTTPException(
            status_code=422,
            detail="Invoice must be in pending_approval status to approve",
        )
    return result


@router.post("/invoices/{invoice_id}/reject", response_model=InvoiceResponse)
def reject_invoice(
    invoice_id: str,
    body: RejectRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Reject an invoice with a reason."""
    result = core.reject_invoice(store, invoice_id, body.rejection_reason)
    if result is None:
        raise HTTPException(status_code=404, detail="Invoice not found")
    if result == "status_error":
        raise HTTPException(
            status_code=422,
            detail="Invoice must be in pending_approval status to reject",
        )
    return result


@router.post("/invoices/{invoice_id}/pay", response_model=InvoiceResponse)
def process_payment(
    invoice_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Initiate virtual card payment for an approved invoice."""
    result = core.process_payment(store, invoice_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Invoice not found")
    if result == "status_error":
        raise HTTPException(
            status_code=422,
            detail="Invoice must be in approved status to process payment",
        )
    return result


# ==================== SUPPLIER ENDPOINTS ====================


@router.get("/suppliers", response_model=PaginatedSupplierResponse)
def list_suppliers(
    search: Optional[str] = Query(default=None, max_length=255),
    verification_status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """Retrieve a paginated list of suppliers."""
    return core.list_suppliers(
        store,
        search=search,
        verification_status=verification_status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/suppliers", response_model=SupplierResponse, status_code=201)
def create_supplier(
    body: SupplierCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Add a new supplier to the system."""
    result = core.create_supplier(store, body)
    if result == "email_exists":
        raise HTTPException(status_code=422, detail="Email already exists")
    return result


@router.get("/suppliers/{supplier_id}", response_model=SupplierResponse)
def get_supplier(
    supplier_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Retrieve a single supplier by ID."""
    result = core.get_supplier(store, supplier_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Supplier not found")
    return result


@router.put("/suppliers/{supplier_id}", response_model=SupplierResponse)
def update_supplier(
    supplier_id: str,
    body: SupplierUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update supplier details."""
    result = core.update_supplier(store, supplier_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Supplier not found")
    if result == "email_exists":
        raise HTTPException(status_code=422, detail="Email already exists")
    return result


@router.delete("/suppliers/{supplier_id}", status_code=204)
def delete_supplier(
    supplier_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a supplier (only if no invoices are associated)."""
    result = core.delete_supplier(store, supplier_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Supplier not found")
    if result == "has_invoices":
        raise HTTPException(
            status_code=422,
            detail="Cannot delete supplier with associated invoices",
        )
    return None


@router.post("/suppliers/{supplier_id}/verify", response_model=SupplierResponse)
def verify_supplier_bank(
    supplier_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Trigger bank account verification for a supplier."""
    result = core.verify_supplier_bank(store, supplier_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Supplier not found")
    return result


# ==================== PAYMENT ENDPOINTS ====================


@router.get("/payments", response_model=PaginatedPaymentResponse)
def list_payments(
    search: Optional[str] = Query(default=None, max_length=255),
    status: Optional[str] = Query(default=None),
    invoice_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """Retrieve a paginated list of payment records."""
    return core.list_payments(
        store,
        search=search,
        status=status,
        invoice_id=invoice_id,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/payments/{payment_id}", response_model=PaymentResponse)
def get_payment(
    payment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Retrieve a single payment record by ID."""
    result = core.get_payment(store, payment_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Payment not found")
    return result


# ==================== APPROVAL RULE ENDPOINTS ====================


@router.get("/approval-rules", response_model=PaginatedApprovalRuleResponse)
def list_approval_rules(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """Retrieve all amount-based approval hierarchy rules."""
    return core.list_approval_rules(store, page=page, page_size=page_size)


@router.post("/approval-rules", response_model=ApprovalRuleResponse, status_code=201)
def create_approval_rule(
    body: ApprovalRuleCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Add a new amount-based approval rule."""
    result = core.create_approval_rule(store, body)
    if result == "invalid_range":
        raise HTTPException(
            status_code=422,
            detail="max_amount must be greater than or equal to min_amount",
        )
    return result


@router.get("/approval-rules/{rule_id}", response_model=ApprovalRuleResponse)
def get_approval_rule(
    rule_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Retrieve a single approval rule by ID."""
    result = core.get_approval_rule(store, rule_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Approval rule not found")
    return result


@router.put("/approval-rules/{rule_id}", response_model=ApprovalRuleResponse)
def update_approval_rule(
    rule_id: str,
    body: ApprovalRuleUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update an existing approval rule."""
    result = core.update_approval_rule(store, rule_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Approval rule not found")
    if result == "invalid_range":
        raise HTTPException(
            status_code=422,
            detail="max_amount must be greater than or equal to min_amount",
        )
    return result


@router.delete("/approval-rules/{rule_id}", status_code=204)
def delete_approval_rule(
    rule_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Remove an approval rule from the system."""
    result = core.delete_approval_rule(store, rule_id)
    if not result:
        raise HTTPException(status_code=404, detail="Approval rule not found")
    return None