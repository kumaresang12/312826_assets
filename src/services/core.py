import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Tuple
from src.schemas import (
    TenantCreate, TenantUpdate,
    InvoiceCreate, InvoiceUpdate, InvoiceApproval, InvoiceRejection,
    PaymentCreate, PaymentUpdate, ReconciliationRequest
)
from src.database import get_store


def _calculate_outstanding_balance(store: dict[str, Any], tenant_id: str) -> float:
    """Calculate outstanding balance from unpaid invoices."""
    total = 0.0
    for invoice in store["invoices"].values():
        if invoice["tenant_id"] == tenant_id and invoice["status"] not in ["PAID", "CANCELLED", "DRAFT"]:
            total += invoice["outstanding_amount"]
    return total


def _get_tenant_name(store: dict[str, Any], tenant_id: str) -> str:
    """Get tenant legal name by ID."""
    tenant = store["tenants"].get(tenant_id)
    return tenant["legal_name"] if tenant else "Unknown"


def _generate_invoice_number(store: dict[str, Any]) -> str:
    """Generate invoice number as INV-YYYYMM-NNN."""
    now = datetime.utcnow()
    prefix = f"INV-{now.strftime('%Y%m')}-"
    
    existing_numbers = [
        inv["invoice_number"] for inv in store["invoices"].values()
        if inv.get("invoice_number") and inv["invoice_number"].startswith(prefix)
    ]
    
    max_seq = 0
    for num in existing_numbers:
        try:
            seq = int(num.split("-")[-1])
            max_seq = max(max_seq, seq)
        except (ValueError, IndexError):
            pass
    
    return f"{prefix}{max_seq + 1:03d}"


def _build_tenant_response(store: dict[str, Any], tenant: dict) -> dict:
    """Build tenant response with computed fields."""
    return {
        **tenant,
        "outstanding_balance": _calculate_outstanding_balance(store, tenant["id"])
    }


def _build_invoice_response(store: dict[str, Any], invoice: dict) -> dict:
    """Build invoice response with computed fields."""
    today = date.today()
    due_date = invoice["due_date"]
    is_overdue = today > due_date and invoice["status"] not in ["PAID", "CANCELLED"]
    
    return {
        **invoice,
        "tenant_name": _get_tenant_name(store, invoice["tenant_id"]),
        "is_overdue": is_overdue
    }


def _build_payment_response(store: dict[str, Any], payment: dict) -> dict:
    """Build payment response with computed fields."""
    matched_invoice_number = None
    if payment.get("matched_invoice_id"):
        invoice = store["invoices"].get(payment["matched_invoice_id"])
        if invoice:
            matched_invoice_number = invoice.get("invoice_number")
    
    return {
        **payment,
        "tenant_name": _get_tenant_name(store, payment["tenant_id"]),
        "matched_invoice_number": matched_invoice_number
    }


# Tenant Functions
def create_tenant(store: dict[str, Any], data: TenantCreate) -> Optional[dict]:
    """Create a new tenant. Returns None if tenant_code already exists."""
    for tenant in store["tenants"].values():
        if tenant["tenant_code"] == data.tenant_code:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["tenants"][record_id] = record
    return _build_tenant_response(store, record)


def list_tenants(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    """List tenants with filtering, sorting, and pagination."""
    items = list(store["tenants"].values())
    
    if search:
        search_lower = search.lower()
        items = [
            t for t in items
            if search_lower in t.get("legal_name", "").lower()
            or search_lower in t.get("tenant_code", "").lower()
        ]
    
    if status:
        items = [t for t in items if t.get("status") == status]
    
    reverse = order == "desc"
    items.sort(key=lambda x: x.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_build_tenant_response(store, t) for t in paginated],
        "total": total,
        "page": page,
        "page_size": page_size
    }


def get_tenant(store: dict[str, Any], tenant_id: str) -> Optional[dict]:
    """Get tenant by ID."""
    tenant = store["tenants"].get(tenant_id)
    if not tenant:
        return None
    return _build_tenant_response(store, tenant)


def update_tenant(store: dict[str, Any], tenant_id: str, data: TenantUpdate) -> Optional[dict]:
    """Update tenant. tenant_code is immutable."""
    tenant = store["tenants"].get(tenant_id)
    if not tenant:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "tenant_code":
            tenant[field] = value
    tenant["updated_at"] = datetime.utcnow()
    
    return _build_tenant_response(store, tenant)


def delete_tenant(store: dict[str, Any], tenant_id: str) -> Tuple[bool, Optional[str]]:
    """Delete tenant. Block if outstanding invoices exist."""
    if tenant_id not in store["tenants"]:
        return False, "not_found"
    
    for invoice in store["invoices"].values():
        if invoice["tenant_id"] == tenant_id and invoice["status"] not in ["PAID", "CANCELLED"]:
            return False, "Cannot delete tenant with outstanding invoices"
    
    del store["tenants"][tenant_id]
    return True, None


# Invoice Functions
def create_invoice(store: dict[str, Any], data: InvoiceCreate) -> Tuple[Optional[dict], Optional[str]]:
    """Create a new invoice."""
    tenant = store["tenants"].get(data.tenant_id)
    if not tenant:
        return None, "tenant_not_found"
    
    if tenant["status"] != "ACTIVE":
        return None, "Tenant is not active"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    base_rent = data.base_rent_amount if data.base_rent_amount is not None else tenant["base_rent_monthly"]
    total_amount = base_rent + data.revenue_share_amount + data.adjustments
    due_date = data.billing_period_end + timedelta(days=30)
    
    record = {
        "id": record_id,
        "invoice_number": None,
        "tenant_id": data.tenant_id,
        "billing_period_start": data.billing_period_start,
        "billing_period_end": data.billing_period_end,
        "base_rent_amount": base_rent,
        "revenue_share_amount": data.revenue_share_amount,
        "adjustments": data.adjustments,
        "total_amount": total_amount,
        "paid_amount": 0.0,
        "outstanding_amount": total_amount,
        "status": "DRAFT",
        "submitted_by": None,
        "approved_by": None,
        "approval_notes": None,
        "rejection_reason": None,
        "notes": data.notes,
        "due_date": due_date,
        "created_at": now,
        "updated_at": now,
    }
    store["invoices"][record_id] = record
    return _build_invoice_response(store, record), None


def list_invoices(
    store: dict[str, Any],
    tenant_id: str = None,
    status: str = None,
    billing_period_from: str = None,
    billing_period_to: str = None,
    search: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    """List invoices with filtering, sorting, and pagination."""
    items = list(store["invoices"].values())
    
    if tenant_id:
        items = [i for i in items if i["tenant_id"] == tenant_id]
    
    if status:
        items = [i for i in items if i["status"] == status]
    
    if billing_period_from:
        try:
            from_date = date.fromisoformat(billing_period_from)
            items = [i for i in items if i["billing_period_start"] >= from_date]
        except ValueError:
            pass
    
    if billing_period_to:
        try:
            to_date = date.fromisoformat(billing_period_to)
            items = [i for i in items if i["billing_period_end"] <= to_date]
        except ValueError:
            pass
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if i.get("invoice_number") and search_lower in i["invoice_number"].lower()]
    
    def get_sort_key(item):
        val = item.get(sort_by)
        if sort_by == "billing_period":
            val = item.get("billing_period_start")
        if val is None:
            return ""
        return val
    
    reverse = order == "desc"
    items.sort(key=get_sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_build_invoice_response(store, i) for i in paginated],
        "total": total,
        "page": page,
        "page_size": page_size
    }


def get_invoice(store: dict[str, Any], invoice_id: str) -> Optional[dict]:
    """Get invoice by ID."""
    invoice = store["invoices"].get(invoice_id)
    if not invoice:
        return None
    return _build_invoice_response(store, invoice)


def update_invoice(store: dict[str, Any], invoice_id: str, data: InvoiceUpdate) -> Tuple[Optional[dict], Optional[str]]:
    """Update invoice. Only allowed for DRAFT or REJECTED status."""
    invoice = store["invoices"].get(invoice_id)
    if not invoice:
        return None, "not_found"
    
    if invoice["status"] not in ["DRAFT", "REJECTED"]:
        return None, "Can only update invoices in DRAFT or REJECTED status"
    
    for field, value in data.model_dump(exclude_unset=True).items():
        invoice[field] = value
    
    invoice["total_amount"] = invoice["base_rent_amount"] + invoice["revenue_share_amount"] + invoice["adjustments"]
    invoice["outstanding_amount"] = invoice["total_amount"] - invoice["paid_amount"]
    invoice["updated_at"] = datetime.utcnow()
    
    if invoice["status"] == "REJECTED":
        invoice["status"] = "DRAFT"
        invoice["rejection_reason"] = None
    
    return _build_invoice_response(store, invoice), None


def delete_invoice(store: dict[str, Any], invoice_id: str) -> Tuple[bool, Optional[str]]:
    """Delete invoice. Only allowed for DRAFT status."""
    invoice = store["invoices"].get(invoice_id)
    if not invoice:
        return False, "not_found"
    
    if invoice["status"] != "DRAFT":
        return False, "Can only delete invoices in DRAFT status"
    
    del store["invoices"][invoice_id]
    return True, None


def submit_invoice(store: dict[str, Any], invoice_id: str) -> Tuple[Optional[dict], Optional[str]]:
    """Submit invoice for approval."""
    invoice = store["invoices"].get(invoice_id)
    if not invoice:
        return None, "not_found"
    
    if invoice["status"] != "DRAFT":
        return None, "Can only submit invoices in DRAFT status"
    
    invoice["status"] = "SUBMITTED"
    invoice["submitted_by"] = "System"
    invoice["updated_at"] = datetime.utcnow()
    
    return _build_invoice_response(store, invoice), None


def approve_invoice(store: dict[str, Any], invoice_id: str, data: InvoiceApproval) -> Tuple[Optional[dict], Optional[str]]:
    """Approve submitted invoice."""
    invoice = store["invoices"].get(invoice_id)
    if not invoice:
        return None, "not_found"
    
    if invoice["status"] != "SUBMITTED":
        return None, "Can only approve invoices in SUBMITTED status"
    
    if invoice.get("submitted_by") == data.approved_by:
        return None, "Approver cannot be the same as submitter (maker-checker)"
    
    invoice["status"] = "ISSUED"
    invoice["approved_by"] = data.approved_by
    invoice["approval_notes"] = data.approval_notes
    invoice["invoice_number"] = _generate_invoice_number(store)
    invoice["updated_at"] = datetime.utcnow()
    
    return _build_invoice_response(store, invoice), None


def reject_invoice(store: dict[str, Any], invoice_id: str, data: InvoiceRejection) -> Tuple[Optional[dict], Optional[str]]:
    """Reject submitted invoice."""
    invoice = store["invoices"].get(invoice_id)
    if not invoice:
        return None, "not_found"
    
    if invoice["status"] != "SUBMITTED":
        return None, "Can only reject invoices in SUBMITTED status"
    
    invoice["status"] = "REJECTED"
    invoice["rejection_reason"] = data.rejection_reason
    invoice["updated_at"] = datetime.utcnow()
    
    return _build_invoice_response(store, invoice), None


# Payment Functions
def create_payment(store: dict[str, Any], data: PaymentCreate) -> Tuple[Optional[dict], Optional[str]]:
    """Create a new payment."""
    tenant = store["tenants"].get(data.tenant_id)
    if not tenant:
        return None, "tenant_not_found"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "payment_reference": data.payment_reference,
        "tenant_id": data.tenant_id,
        "payment_date": data.payment_date,
        "payment_amount": data.payment_amount,
        "payment_method": data.payment_method,
        "bank_reference": data.bank_reference,
        "reconciliation_status": "RECEIVED",
        "matched_amount": 0.0,
        "unmatched_amount": data.payment_amount,
        "matched_invoice_id": None,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store["payments"][record_id] = record
    return _build_payment_response(store, record), None


def list_payments(
    store: dict[str, Any],
    tenant_id: str = None,
    reconciliation_status: str = None,
    payment_date_from: str = None,
    payment_date_to: str = None,
    search: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    """List payments with filtering, sorting, and pagination."""
    items = list(store["payments"].values())
    
    if tenant_id:
        items = [p for p in items if p["tenant_id"] == tenant_id]
    
    if reconciliation_status:
        items = [p for p in items if p["reconciliation_status"] == reconciliation_status]
    
    if payment_date_from:
        try:
            from_date = date.fromisoformat(payment_date_from)
            items = [p for p in items if p["payment_date"] >= from_date]
        except ValueError:
            pass
    
    if payment_date_to:
        try:
            to_date = date.fromisoformat(payment_date_to)
            items = [p for p in items if p["payment_date"] <= to_date]
        except ValueError:
            pass
    
    if search:
        search_lower = search.lower()
        items = [p for p in items if search_lower in p.get("payment_reference", "").lower()]
    
    reverse = order == "desc"
    items.sort(key=lambda x: x.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_build_payment_response(store, p) for p in paginated],
        "total": total,
        "page": page,
        "page_size": page_size
    }


def get_payment(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    """Get payment by ID."""
    payment = store["payments"].get(payment_id)
    if not payment:
        return None
    return _build_payment_response(store, payment)


def update_payment(store: dict[str, Any], payment_id: str, data: PaymentUpdate) -> Tuple[Optional[dict], Optional[str]]:
    """Update payment. Only allowed for RECEIVED status."""
    payment = store["payments"].get(payment_id)
    if not payment:
        return None, "not_found"
    
    if payment["reconciliation_status"] != "RECEIVED":
        return None, "Can only update payments in RECEIVED status"
    
    for field, value in data.model_dump(exclude_unset=True).items():
        payment[field] = value
    
    if "payment_amount" in data.model_dump(exclude_unset=True):
        payment["unmatched_amount"] = payment["payment_amount"] - payment["matched_amount"]
    
    payment["updated_at"] = datetime.utcnow()
    
    return _build_payment_response(store, payment), None


def delete_payment(store: dict[str, Any], payment_id: str) -> Tuple[bool, Optional[str]]:
    """Delete payment. Only allowed for RECEIVED status."""
    payment = store["payments"].get(payment_id)
    if not payment:
        return False, "not_found"
    
    if payment["reconciliation_status"] != "RECEIVED":
        return False, "Can only delete payments in RECEIVED status"
    
    del store["payments"][payment_id]
    return True, None


def reconcile_payment(store: dict[str, Any], payment_id: str, data: ReconciliationRequest) -> Tuple[Optional[dict], Optional[str]]:
    """Reconcile payment to invoice."""
    payment = store["payments"].get(payment_id)
    if not payment:
        return None, "payment_not_found"
    
    invoice = store["invoices"].get(data.invoice_id)
    if not invoice:
        return None, "invoice_not_found"
    
    if invoice["tenant_id"] != payment["tenant_id"]:
        return None, "Invoice does not belong to the same tenant"
    
    if invoice["status"] not in ["ISSUED", "PARTIALLY_PAID"]:
        return None, "Can only reconcile to ISSUED or PARTIALLY_PAID invoices"
    
    if data.allocated_amount > payment["unmatched_amount"]:
        return None, "Allocated amount exceeds unmatched amount"
    
    if data.allocated_amount > invoice["outstanding_amount"]:
        return None, "Allocated amount exceeds invoice outstanding amount"
    
    payment["matched_amount"] += data.allocated_amount
    payment["unmatched_amount"] = payment["payment_amount"] - payment["matched_amount"]
    payment["matched_invoice_id"] = data.invoice_id
    
    if payment["unmatched_amount"] == 0:
        payment["reconciliation_status"] = "RECONCILED"
    else:
        payment["reconciliation_status"] = "MATCHED"
    
    payment["updated_at"] = datetime.utcnow()
    
    invoice["paid_amount"] += data.allocated_amount
    invoice["outstanding_amount"] = invoice["total_amount"] - invoice["paid_amount"]
    
    if invoice["outstanding_amount"] <= 0:
        invoice["status"] = "PAID"
    else:
        invoice["status"] = "PARTIALLY_PAID"
    
    invoice["updated_at"] = datetime.utcnow()
    
    return _build_payment_response(store, payment), None


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    """Get dashboard summary statistics."""
    tenants = list(store["tenants"].values())
    invoices = list(store["invoices"].values())
    payments = list(store["payments"].values())
    
    total_tenants = len(tenants)
    active_tenants = sum(1 for t in tenants if t["status"] == "ACTIVE")
    
    today = date.today()
    current_month_start = today.replace(day=1)
    
    invoices_this_month = [
        i for i in invoices
        if i["created_at"].date() >= current_month_start
    ]
    total_invoices_this_month = len(invoices_this_month)
    
    total_invoiced_amount = sum(i["total_amount"] for i in invoices if i["status"] not in ["DRAFT", "CANCELLED"])
    total_collected_amount = sum(i["paid_amount"] for i in invoices)
    total_outstanding_amount = sum(i["outstanding_amount"] for i in invoices if i["status"] not in ["PAID", "CANCELLED", "DRAFT"])
    
    pending_approvals_count = sum(1 for i in invoices if i["status"] == "SUBMITTED")
    unreconciled_payments_count = sum(1 for p in payments if p["reconciliation_status"] in ["RECEIVED", "UNMATCHED"])
    
    overdue_invoices_count = sum(
        1 for i in invoices
        if i["due_date"] < today and i["status"] not in ["PAID", "CANCELLED"]
    )
    
    return {
        "total_tenants": total_tenants,
        "active_tenants": active_tenants,
        "total_invoices_this_month": total_invoices_this_month,
        "total_invoiced_amount": total_invoiced_amount,
        "total_collected_amount": total_collected_amount,
        "total_outstanding_amount": total_outstanding_amount,
        "pending_approvals_count": pending_approvals_count,
        "unreconciled_payments_count": unreconciled_payments_count,
        "overdue_invoices_count": overdue_invoices_count
    }


def get_recent_invoices(store: dict[str, Any], limit: int = 5) -> list:
    """Get recent invoices sorted by created_at desc."""
    invoices = list(store["invoices"].values())
    invoices.sort(key=lambda x: x["created_at"], reverse=True)
    return [_build_invoice_response(store, i) for i in invoices[:limit]]


def get_pending_approvals(store: dict[str, Any], limit: int = 5) -> list:
    """Get invoices pending approval."""
    invoices = [i for i in store["invoices"].values() if i["status"] == "SUBMITTED"]
    invoices.sort(key=lambda x: x["created_at"], reverse=True)
    return [_build_invoice_response(store, i) for i in invoices[:limit]]


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["tenants"]:
        return
    
    today = date.today()
    
    tenant1_data = TenantCreate(
        tenant_code="TNT001",
        legal_name="Acme Corporation",
        tax_id="12-3456789",
        email="billing@acme.com",
        phone="+1-555-0100",
        address="123 Business Ave, New York, NY 10001",
        base_rent_monthly=5000.00,
        revenue_share_percentage=5.0,
        status="ACTIVE"
    )
    tenant1 = create_tenant(store, tenant1_data)
    
    tenant2_data = TenantCreate(
        tenant_code="TNT002",
        legal_name="Global Retail Inc",
        tax_id="98-7654321",
        email="accounts@globalretail.com",
        phone="+1-555-0200",
        address="456 Commerce St, Los Angeles, CA 90001",
        base_rent_monthly=7500.00,
        revenue_share_percentage=7.5,
        status="ACTIVE"
    )
    tenant2 = create_tenant(store, tenant2_data)
    
    tenant3_data = TenantCreate(
        tenant_code="TNT003",
        legal_name="Tech Solutions LLC",
        tax_id="55-1234567",
        email="finance@techsolutions.com",
        phone="+1-555-0300",
        address="789 Innovation Blvd, San Francisco, CA 94102",
        base_rent_monthly=10000.00,
        revenue_share_percentage=10.0,
        status="ACTIVE"
    )
    tenant3 = create_tenant(store, tenant3_data)
    
    tenant4_data = TenantCreate(
        tenant_code="TNT004",
        legal_name="Sunset Cafe",
        tax_id="44-9876543",
        email="owner@sunsetcafe.com",
        phone="+1-555-0400",
        address="321 Main St, Chicago, IL 60601",
        base_rent_monthly=3000.00,
        revenue_share_percentage=3.0,
        status="INACTIVE"
    )
    create_tenant(store, tenant4_data)
    
    invoice1_data = InvoiceCreate(
        tenant_id=tenant1["id"],
        billing_period_start=today - timedelta(days=60),
        billing_period_end=today - timedelta(days=31),
        base_rent_amount=5000.00,
        revenue_share_amount=250.00,
        adjustments=0.0,
        notes="January billing"
    )
    invoice1, _ = create_invoice(store, invoice1_data)
    submit_invoice(store, invoice1["id"])
    approve_invoice(store, invoice1["id"], InvoiceApproval(approved_by="Finance Manager", approval_notes="Approved"))
    
    invoice2_data = InvoiceCreate(
        tenant_id=tenant1["id"],
        billing_period_start=today - timedelta(days=30),
        billing_period_end=today - timedelta(days=1),
        base_rent_amount=5000.00,
        revenue_share_amount=275.00,
        adjustments=-50.00,
        notes="February billing with discount"
    )
    invoice2, _ = create_invoice(store, invoice2_data)
    submit_invoice(store, invoice2["id"])
    
    invoice3_data = InvoiceCreate(
        tenant_id=tenant2["id"],
        billing_period_start=today - timedelta(days=60),
        billing_period_end=today - timedelta(days=31),
        base_rent_amount=7500.00,
        revenue_share_amount=562.50,
        adjustments=100.00,
        notes="January billing with late fee"
    )
    invoice3, _ = create_invoice(store, invoice3_data)
    submit_invoice(store, invoice3["id"])
    approve_invoice(store, invoice3["id"], InvoiceApproval(approved_by="CFO", approval_notes="Reviewed and approved"))
    
    invoice4_data = InvoiceCreate(
        tenant_id=tenant3["id"],
        billing_period_start=today - timedelta(days=30),
        billing_period_end=today - timedelta(days=1),
        base_rent_amount=10000.00,
        revenue_share_amount=1000.00,
        adjustments=0.0,
        notes="February billing"
    )
    invoice4, _ = create_invoice(store, invoice4_data)
    
    payment1_data = PaymentCreate(
        payment_reference="PAY-2024-001",
        tenant_id=tenant1["id"],
        payment_date=today - timedelta(days=15),
        payment_amount=5250.00,
        payment_method="BANK_TRANSFER",
        bank_reference="TRF-123456",
        notes="Payment for January invoice"
    )
    payment1, _ = create_payment(store, payment1_data)
    reconcile_payment(store, payment1["id"], ReconciliationRequest(
        invoice_id=invoice1["id"],
        allocated_amount=5250.00,
        notes="Full payment reconciled"
    ))
    
    payment2_data = PaymentCreate(
        payment_reference="PAY-2024-002",
        tenant_id=tenant2["id"],
        payment_date=today - timedelta(days=5),
        payment_amount=4000.00,
        payment_method="CHECK",
        bank_reference="CHK-789012",
        notes="Partial payment"
    )
    payment2, _ = create_payment(store, payment2_data)
    reconcile_payment(store, payment2["id"], ReconciliationRequest(
        invoice_id=invoice3["id"],
        allocated_amount=4000.00,
        notes="Partial payment applied"
    ))
    
    payment3_data = PaymentCreate(
        payment_reference="PAY-2024-003",
        tenant_id=tenant3["id"],
        payment_date=today - timedelta(days=2),
        payment_amount=11000.00,
        payment_method="BANK_TRANSFER",
        bank_reference="TRF-345678",
        notes="Advance payment"
    )
    create_payment(store, payment3_data)