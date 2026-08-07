"""Core business logic for Invoice Workflow API using in-memory storage."""
import uuid
import random
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    InvoiceCreate,
    InvoiceUpdate,
    SupplierCreate,
    SupplierUpdate,
    ApprovalRuleCreate,
    ApprovalRuleUpdate,
)
from src.database import get_store

INVOICES = "invoices"
SUPPLIERS = "suppliers"
PAYMENTS = "payments"
APPROVAL_RULES = "approval_rules"


# ==================== HELPER FUNCTIONS ====================


def _get_supplier_name(store: dict[str, Any], supplier_id: str) -> str:
    """Get supplier name by ID."""
    supplier = store[SUPPLIERS].get(supplier_id)
    return supplier["name"] if supplier else "Unknown"


def _get_approval_level(store: dict[str, Any], amount: float) -> Optional[str]:
    """Determine required approval level based on amount and active rules."""
    rules = [r for r in store[APPROVAL_RULES].values() if r.get("is_active", True)]
    matching_rules = []
    for rule in rules:
        min_amt = rule.get("min_amount", 0)
        max_amt = rule.get("max_amount")
        if min_amt <= amount and (max_amt is None or max_amt >= amount):
            matching_rules.append(rule)
    if not matching_rules:
        return None
    matching_rules.sort(key=lambda r: r.get("min_amount", 0), reverse=True)
    return matching_rules[0].get("approval_level")


def _enrich_invoice(store: dict[str, Any], invoice: dict) -> dict:
    """Add supplier_name to invoice."""
    enriched = invoice.copy()
    enriched["supplier_name"] = _get_supplier_name(store, invoice.get("supplier_id", ""))
    return enriched


def _enrich_payment(store: dict[str, Any], payment: dict) -> dict:
    """Add invoice_number and supplier_name to payment."""
    enriched = payment.copy()
    invoice = store[INVOICES].get(payment.get("invoice_id", ""))
    if invoice:
        enriched["invoice_number"] = invoice.get("invoice_number", "")
        enriched["supplier_name"] = _get_supplier_name(store, invoice.get("supplier_id", ""))
    else:
        enriched["invoice_number"] = ""
        enriched["supplier_name"] = ""
    return enriched


# ==================== INVOICE FUNCTIONS ====================


def create_invoice(store: dict[str, Any], data: InvoiceCreate) -> Optional[dict]:
    """Create a new invoice."""
    supplier = store[SUPPLIERS].get(data.supplier_id)
    if not supplier:
        return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    approval_level = _get_approval_level(store, data.amount)

    record = {
        "id": record_id,
        "invoice_number": data.invoice_number,
        "supplier_id": data.supplier_id,
        "amount": data.amount,
        "currency": data.currency,
        "due_date": data.due_date,
        "description": data.description,
        "status": "pending_validation",
        "rejection_reason": None,
        "approval_notes": None,
        "required_approval_level": approval_level,
        "created_at": now,
        "updated_at": now,
    }
    store[INVOICES][record_id] = record
    return _enrich_invoice(store, record)


def list_invoices(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    supplier_id: Optional[str] = None,
    min_amount: Optional[float] = None,
    max_amount: Optional[float] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List invoices with filtering, sorting, and pagination."""
    items = list(store[INVOICES].values())

    if search:
        search_lower = search.lower()
        filtered = []
        for inv in items:
            inv_number = str(inv.get("invoice_number", "")).lower()
            supplier_name = _get_supplier_name(store, inv.get("supplier_id", "")).lower()
            if search_lower in inv_number or search_lower in supplier_name:
                filtered.append(inv)
        items = filtered

    if status:
        items = [i for i in items if i.get("status") == status]

    if supplier_id:
        items = [i for i in items if i.get("supplier_id") == supplier_id]

    if min_amount is not None:
        items = [i for i in items if i.get("amount", 0) >= min_amount]

    if max_amount is not None:
        items = [i for i in items if i.get("amount", 0) <= max_amount]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    enriched = [_enrich_invoice(store, inv) for inv in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_invoice(store: dict[str, Any], invoice_id: str) -> Optional[dict]:
    """Get a single invoice by ID."""
    record = store[INVOICES].get(invoice_id)
    if not record:
        return None
    return _enrich_invoice(store, record)


def update_invoice(
    store: dict[str, Any], invoice_id: str, data: InvoiceUpdate
) -> Optional[Any]:
    """Update an invoice (only in pending_validation status)."""
    record = store[INVOICES].get(invoice_id)
    if not record:
        return None

    if record.get("status") != "pending_validation":
        return "status_error"

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value

    if "amount" in update_data:
        record["required_approval_level"] = _get_approval_level(store, record["amount"])

    record["updated_at"] = datetime.utcnow()
    return _enrich_invoice(store, record)


def delete_invoice(store: dict[str, Any], invoice_id: str) -> str:
    """Delete an invoice (only in pending_validation status)."""
    record = store[INVOICES].get(invoice_id)
    if not record:
        return "not_found"

    if record.get("status") != "pending_validation":
        return "status_error"

    del store[INVOICES][invoice_id]
    return "deleted"


def validate_invoice(store: dict[str, Any], invoice_id: str) -> Optional[Any]:
    """Validate invoice by checking supplier bank verification."""
    record = store[INVOICES].get(invoice_id)
    if not record:
        return None

    if record.get("status") != "pending_validation":
        return "status_error"

    supplier = store[SUPPLIERS].get(record.get("supplier_id", ""))
    if not supplier or supplier.get("verification_status") != "verified":
        return "supplier_not_verified"

    record["status"] = "pending_approval"
    record["updated_at"] = datetime.utcnow()
    return _enrich_invoice(store, record)


def approve_invoice(
    store: dict[str, Any], invoice_id: str, notes: Optional[str] = None
) -> Optional[Any]:
    """Approve an invoice."""
    record = store[INVOICES].get(invoice_id)
    if not record:
        return None

    if record.get("status") != "pending_approval":
        return "status_error"

    record["status"] = "approved"
    record["approval_notes"] = notes
    record["updated_at"] = datetime.utcnow()
    return _enrich_invoice(store, record)


def reject_invoice(
    store: dict[str, Any], invoice_id: str, rejection_reason: str
) -> Optional[Any]:
    """Reject an invoice."""
    record = store[INVOICES].get(invoice_id)
    if not record:
        return None

    if record.get("status") != "pending_approval":
        return "status_error"

    record["status"] = "rejected"
    record["rejection_reason"] = rejection_reason
    record["updated_at"] = datetime.utcnow()
    return _enrich_invoice(store, record)


def process_payment(store: dict[str, Any], invoice_id: str) -> Optional[Any]:
    """Process payment for an approved invoice."""
    record = store[INVOICES].get(invoice_id)
    if not record:
        return None

    if record.get("status") != "approved":
        return "status_error"

    now = datetime.utcnow()
    payment_id = str(uuid.uuid4())
    virtual_card_last_four = str(random.randint(1000, 9999))
    transaction_reference = f"TXN-{uuid.uuid4().hex[:12].upper()}"

    payment = {
        "id": payment_id,
        "invoice_id": invoice_id,
        "amount": record.get("amount"),
        "currency": record.get("currency"),
        "status": "completed",
        "virtual_card_last_four": virtual_card_last_four,
        "transaction_reference": transaction_reference,
        "settlement_confirmation": f"Settlement confirmed at {now.isoformat()}Z",
        "settled_at": now,
        "failure_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    store[PAYMENTS][payment_id] = payment

    record["status"] = "paid"
    record["updated_at"] = now
    return _enrich_invoice(store, record)


# ==================== SUPPLIER FUNCTIONS ====================


def create_supplier(store: dict[str, Any], data: SupplierCreate) -> Any:
    """Create a new supplier."""
    for supplier in store[SUPPLIERS].values():
        if supplier.get("email") == data.email:
            return "email_exists"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    record = {
        "id": record_id,
        "name": data.name,
        "email": data.email,
        "phone": data.phone,
        "address": data.address,
        "bank_account_number": data.bank_account_number,
        "bank_routing_number": data.bank_routing_number,
        "bank_name": data.bank_name,
        "verification_status": "unverified",
        "verification_date": None,
        "created_at": now,
        "updated_at": now,
    }
    store[SUPPLIERS][record_id] = record
    return record


def list_suppliers(
    store: dict[str, Any],
    search: Optional[str] = None,
    verification_status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List suppliers with filtering, sorting, and pagination."""
    items = list(store[SUPPLIERS].values())

    if search:
        search_lower = search.lower()
        items = [
            s
            for s in items
            if search_lower in str(s.get("name", "")).lower()
            or search_lower in str(s.get("email", "")).lower()
        ]

    if verification_status:
        items = [s for s in items if s.get("verification_status") == verification_status]

    reverse = order == "desc"
    items.sort(key=lambda s: s.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_supplier(store: dict[str, Any], supplier_id: str) -> Optional[dict]:
    """Get a single supplier by ID."""
    return store[SUPPLIERS].get(supplier_id)


def update_supplier(
    store: dict[str, Any], supplier_id: str, data: SupplierUpdate
) -> Optional[Any]:
    """Update a supplier."""
    record = store[SUPPLIERS].get(supplier_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    if "email" in update_data and update_data["email"] != record.get("email"):
        for supplier in store[SUPPLIERS].values():
            if supplier.get("id") != supplier_id and supplier.get("email") == update_data["email"]:
                return "email_exists"

    bank_fields = {"bank_account_number", "bank_routing_number"}
    reset_verification = False
    for field in bank_fields:
        if field in update_data and update_data[field] != record.get(field):
            reset_verification = True
            break

    for field, value in update_data.items():
        record[field] = value

    if reset_verification:
        record["verification_status"] = "unverified"
        record["verification_date"] = None

    record["updated_at"] = datetime.utcnow()
    return record


def delete_supplier(store: dict[str, Any], supplier_id: str) -> str:
    """Delete a supplier (only if no invoices reference it)."""
    record = store[SUPPLIERS].get(supplier_id)
    if not record:
        return "not_found"

    for invoice in store[INVOICES].values():
        if invoice.get("supplier_id") == supplier_id:
            return "has_invoices"

    del store[SUPPLIERS][supplier_id]
    return "deleted"


def verify_supplier_bank(store: dict[str, Any], supplier_id: str) -> Optional[dict]:
    """Verify supplier bank account (simulated)."""
    record = store[SUPPLIERS].get(supplier_id)
    if not record:
        return None

    now = datetime.utcnow()
    record["verification_status"] = "verified"
    record["verification_date"] = now
    record["updated_at"] = now
    return record


# ==================== PAYMENT FUNCTIONS ====================


def list_payments(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    invoice_id: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List payments with filtering, sorting, and pagination."""
    items = list(store[PAYMENTS].values())

    if search:
        search_lower = search.lower()
        items = [
            p
            for p in items
            if search_lower in str(p.get("transaction_reference", "")).lower()
        ]

    if status:
        items = [p for p in items if p.get("status") == status]

    if invoice_id:
        items = [p for p in items if p.get("invoice_id") == invoice_id]

    reverse = order == "desc"
    items.sort(key=lambda p: p.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    enriched = [_enrich_payment(store, p) for p in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_payment(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    """Get a single payment by ID."""
    record = store[PAYMENTS].get(payment_id)
    if not record:
        return None
    return _enrich_payment(store, record)


# ==================== APPROVAL RULE FUNCTIONS ====================


def create_approval_rule(store: dict[str, Any], data: ApprovalRuleCreate) -> Any:
    """Create a new approval rule."""
    if data.max_amount is not None and data.max_amount < data.min_amount:
        return "invalid_range"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    record = {
        "id": record_id,
        "name": data.name,
        "min_amount": data.min_amount,
        "max_amount": data.max_amount,
        "approval_level": data.approval_level,
        "is_active": data.is_active,
        "created_at": now,
        "updated_at": now,
    }
    store[APPROVAL_RULES][record_id] = record
    return record


def list_approval_rules(
    store: dict[str, Any],
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List approval rules ordered by min_amount ascending."""
    items = list(store[APPROVAL_RULES].values())
    items.sort(key=lambda r: r.get("min_amount", 0))

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_approval_rule(store: dict[str, Any], rule_id: str) -> Optional[dict]:
    """Get a single approval rule by ID."""
    return store[APPROVAL_RULES].get(rule_id)


def update_approval_rule(
    store: dict[str, Any], rule_id: str, data: ApprovalRuleUpdate
) -> Optional[Any]:
    """Update an approval rule."""
    record = store[APPROVAL_RULES].get(rule_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    new_min = update_data.get("min_amount", record.get("min_amount"))
    new_max = update_data.get("max_amount", record.get("max_amount"))

    if new_max is not None and new_max < new_min:
        return "invalid_range"

    for field, value in update_data.items():
        record[field] = value

    record["updated_at"] = datetime.utcnow()
    return record


def delete_approval_rule(store: dict[str, Any], rule_id: str) -> bool:
    """Delete an approval rule."""
    if rule_id not in store[APPROVAL_RULES]:
        return False
    del store[APPROVAL_RULES][rule_id]
    return True


# ==================== SEED DATA ====================


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()

    if store[APPROVAL_RULES]:
        return

    now = datetime.utcnow()

    # Create approval rules
    rules_data = [
        {"name": "Small Purchases", "min_amount": 0, "max_amount": 1000, "approval_level": "Manager", "is_active": True},
        {"name": "Medium Purchases", "min_amount": 1000.01, "max_amount": 10000, "approval_level": "Director", "is_active": True},
        {"name": "Large Purchases", "min_amount": 10000.01, "max_amount": 50000, "approval_level": "VP Finance", "is_active": True},
        {"name": "Executive Approval", "min_amount": 50000.01, "max_amount": None, "approval_level": "CFO", "is_active": True},
    ]

    for rule_data in rules_data:
        rule_id = str(uuid.uuid4())
        store[APPROVAL_RULES][rule_id] = {
            "id": rule_id,
            "name": rule_data["name"],
            "min_amount": rule_data["min_amount"],
            "max_amount": rule_data["max_amount"],
            "approval_level": rule_data["approval_level"],
            "is_active": rule_data["is_active"],
            "created_at": now,
            "updated_at": now,
        }

    # Create suppliers
    suppliers_data = [
        {
            "name": "Acme Office Supplies",
            "email": "billing@acmeoffice.com",
            "phone": "+1-555-0101",
            "address": "123 Commerce St, New York, NY 10001",
            "bank_account_number": "1234567890",
            "bank_routing_number": "021000021",
            "bank_name": "Chase Bank",
            "verification_status": "verified",
            "verification_date": now,
        },
        {
            "name": "TechPro Solutions",
            "email": "accounts@techpro.io",
            "phone": "+1-555-0202",
            "address": "456 Innovation Blvd, San Francisco, CA 94102",
            "bank_account_number": "9876543210",
            "bank_routing_number": "121000358",
            "bank_name": "Bank of America",
            "verification_status": "verified",
            "verification_date": now,
        },
        {
            "name": "Global Logistics Inc",
            "email": "finance@globallogistics.com",
            "phone": "+1-555-0303",
            "address": "789 Shipping Lane, Chicago, IL 60601",
            "bank_account_number": "5555666677",
            "bank_routing_number": "071000013",
            "bank_name": "Wells Fargo",
            "verification_status": "unverified",
            "verification_date": None,
        },
        {
            "name": "Premier Marketing Agency",
            "email": "ap@premiermarketing.com",
            "phone": "+1-555-0404",
            "address": "321 Creative Ave, Los Angeles, CA 90001",
            "bank_account_number": "1112223334",
            "bank_routing_number": "322271627",
            "bank_name": "US Bank",
            "verification_status": "verified",
            "verification_date": now,
        },
    ]

    supplier_ids = []
    for supplier_data in suppliers_data:
        supplier_id = str(uuid.uuid4())
        supplier_ids.append(supplier_id)
        store[SUPPLIERS][supplier_id] = {
            "id": supplier_id,
            **supplier_data,
            "created_at": now,
            "updated_at": now,
        }

    # Create invoices
    today = date.today()
    invoices_data = [
        {
            "invoice_number": "INV-2024-001",
            "supplier_id": supplier_ids[0],
            "amount": 750.00,
            "currency": "USD",
            "due_date": today + timedelta(days=30),
            "description": "Office supplies for Q1 2024",
            "status": "pending_validation",
        },
        {
            "invoice_number": "INV-2024-002",
            "supplier_id": supplier_ids[1],
            "amount": 5500.00,
            "currency": "USD",
            "due_date": today + timedelta(days=45),
            "description": "IT equipment maintenance contract",
            "status": "pending_approval",
        },
        {
            "invoice_number": "INV-2024-003",
            "supplier_id": supplier_ids[3],
            "amount": 12500.00,
            "currency": "USD",
            "due_date": today + timedelta(days=15),
            "description": "Marketing campaign Q1 2024",
            "status": "approved",
        },
        {
            "invoice_number": "INV-2024-004",
            "supplier_id": supplier_ids[0],
            "amount": 320.50,
            "currency": "USD",
            "due_date": today + timedelta(days=60),
            "description": "Printer paper and toner cartridges",
            "status": "paid",
        },
        {
            "invoice_number": "INV-2024-005",
            "supplier_id": supplier_ids[1],
            "amount": 8900.00,
            "currency": "USD",
            "due_date": today + timedelta(days=20),
            "description": "Software license renewal",
            "status": "rejected",
            "rejection_reason": "Budget exceeded for this quarter",
        },
    ]

    invoice_ids = []
    for inv_data in invoices_data:
        invoice_id = str(uuid.uuid4())
        invoice_ids.append(invoice_id)
        approval_level = _get_approval_level(store, inv_data["amount"])
        store[INVOICES][invoice_id] = {
            "id": invoice_id,
            "invoice_number": inv_data["invoice_number"],
            "supplier_id": inv_data["supplier_id"],
            "amount": inv_data["amount"],
            "currency": inv_data["currency"],
            "due_date": inv_data["due_date"],
            "description": inv_data["description"],
            "status": inv_data["status"],
            "rejection_reason": inv_data.get("rejection_reason"),
            "approval_notes": None,
            "required_approval_level": approval_level,
            "created_at": now,
            "updated_at": now,
        }

    # Create a payment for the paid invoice
    paid_invoice_idx = 3
    payment_id = str(uuid.uuid4())
    store[PAYMENTS][payment_id] = {
        "id": payment_id,
        "invoice_id": invoice_ids[paid_invoice_idx],
        "amount": invoices_data[paid_invoice_idx]["amount"],
        "currency": invoices_data[paid_invoice_idx]["currency"],
        "status": "completed",
        "virtual_card_last_four": "4532",
        "transaction_reference": "TXN-A1B2C3D4E5F6",
        "settlement_confirmation": f"Settlement confirmed at {now.isoformat()}Z",
        "settled_at": now,
        "failure_reason": None,
        "created_at": now,
        "updated_at": now,
    }