import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Tuple

from src.schemas import (
    PatientCreate, PatientUpdate, EligibilityRequest,
    ClaimCreate, ClaimUpdate,
    ClaimLineItemCreate, ClaimLineItemUpdate,
    PaymentCreate, PaymentUpdate,
    DenialCreate, DenialUpdate, AppealRequest
)
from src.database import get_store


def _generate_mrn(store: dict[str, Any]) -> str:
    count = len(store["patients"]) + 1
    return f"MRN-{count:06d}"


def _generate_claim_number(store: dict[str, Any]) -> str:
    today = date.today().strftime("%Y%m%d")
    count = len(store["claims"]) + 1
    return f"CLM-{today}-{count:05d}"


def _generate_payment_reference(store: dict[str, Any]) -> str:
    today = date.today().strftime("%Y%m%d")
    count = len(store["payments"]) + 1
    return f"PAY-{today}-{count:05d}"


def _create_audit_log(store: dict[str, Any], entity_type: str, entity_id: str,
                      action: str, old_values: dict = None, new_values: dict = None) -> None:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "action": action,
        "user_id": None,
        "user_name": "System",
        "user_role": "admin",
        "ip_address": "127.0.0.1",
        "old_values": old_values,
        "new_values": new_values,
        "timestamp": now,
    }
    store["audit_logs"][record_id] = record


def _get_patient_name(store: dict[str, Any], patient_id: str) -> str:
    patient = store["patients"].get(patient_id)
    if patient:
        return f"{patient['first_name']} {patient['last_name']}"
    return ""


def _get_claim_number(store: dict[str, Any], claim_id: str) -> str:
    claim = store["claims"].get(claim_id)
    if claim:
        return claim["claim_number"]
    return ""


def _recalculate_claim_totals(store: dict[str, Any], claim_id: str) -> None:
    claim = store["claims"].get(claim_id)
    if not claim:
        return
    line_items = [li for li in store["claim_line_items"].values() if li["claim_id"] == claim_id]
    total_charge = sum(li["charge_amount"] * li["units"] for li in line_items)
    payments = [p for p in store["payments"].values() if p["claim_id"] == claim_id]
    total_paid = sum(p["amount"] for p in payments)
    claim["total_charge_amount"] = total_charge
    claim["total_paid_amount"] = total_paid
    claim["patient_responsibility"] = max(0, total_charge - claim["total_allowed_amount"] - total_paid)
    claim["updated_at"] = datetime.utcnow()


# Patient Functions
def create_patient(store: dict[str, Any], data: PatientCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "mrn": _generate_mrn(store),
        **data.model_dump(),
        "insurance_status": "pending",
        "last_eligibility_check": None,
        "created_at": now,
        "updated_at": now,
    }
    store["patients"][record_id] = record
    _create_audit_log(store, "patient", record_id, "create", new_values=record)
    return record


def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    patient = store["patients"].get(patient_id)
    if patient:
        _create_audit_log(store, "patient", patient_id, "read")
    return patient


def list_patients(store: dict[str, Any], search: str = None, insurance_status: str = None,
                  sort_by: str = "last_name", order: str = "asc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store["patients"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("first_name", "").lower() or
            search_lower in i.get("last_name", "").lower() or
            search_lower in i.get("mrn", "").lower() or
            search_lower in str(i.get("ssn_last_four", "")).lower()
        )]
    
    if insurance_status:
        items = [i for i in items if i.get("insurance_status") == insurance_status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdate) -> Optional[dict]:
    patient = store["patients"].get(patient_id)
    if not patient:
        return None
    old_values = dict(patient)
    for field, value in data.model_dump(exclude_unset=True).items():
        patient[field] = value
    patient["updated_at"] = datetime.utcnow()
    _create_audit_log(store, "patient", patient_id, "update", old_values=old_values, new_values=dict(patient))
    return patient


def delete_patient(store: dict[str, Any], patient_id: str) -> Tuple[bool, Optional[str]]:
    if patient_id not in store["patients"]:
        return False, "not_found"
    
    claims = [c for c in store["claims"].values() if c["patient_id"] == patient_id]
    if claims:
        return False, "has_claims"
    
    _create_audit_log(store, "patient", patient_id, "delete", old_values=store["patients"][patient_id])
    del store["patients"][patient_id]
    return True, None


def verify_patient_eligibility(store: dict[str, Any], patient_id: str, data: EligibilityRequest) -> Optional[dict]:
    patient = store["patients"].get(patient_id)
    if not patient:
        return None
    
    now = datetime.utcnow()
    patient["insurance_status"] = "verified"
    patient["last_eligibility_check"] = now
    patient["updated_at"] = now
    
    _create_audit_log(store, "patient", patient_id, "verify")
    
    return {
        "patient_id": patient_id,
        "is_eligible": True,
        "coverage_status": "active",
        "effective_date": date.today() - timedelta(days=365),
        "termination_date": None,
        "copay_amount": 25.00,
        "deductible_remaining": 500.00,
        "out_of_pocket_remaining": 2500.00,
        "coverage_details": "Standard PPO coverage with in-network benefits",
        "verified_at": now
    }


# Claim Functions
def create_claim(store: dict[str, Any], data: ClaimCreate) -> Optional[dict]:
    if data.patient_id not in store["patients"]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    patient = store["patients"][data.patient_id]
    
    record = {
        "id": record_id,
        "claim_number": _generate_claim_number(store),
        **data.model_dump(),
        "patient_name": f"{patient['first_name']} {patient['last_name']}",
        "status": "draft",
        "total_charge_amount": 0.0,
        "total_allowed_amount": 0.0,
        "total_paid_amount": 0.0,
        "patient_responsibility": 0.0,
        "submitted_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["claims"][record_id] = record
    _create_audit_log(store, "claim", record_id, "create", new_values=record)
    return record


def get_claim(store: dict[str, Any], claim_id: str) -> Optional[dict]:
    claim = store["claims"].get(claim_id)
    if claim:
        _create_audit_log(store, "claim", claim_id, "read")
    return claim


def get_claim_detail(store: dict[str, Any], claim_id: str) -> Optional[dict]:
    claim = store["claims"].get(claim_id)
    if not claim:
        return None
    
    _create_audit_log(store, "claim", claim_id, "read")
    
    patient = store["patients"].get(claim["patient_id"], {})
    line_items = [li for li in store["claim_line_items"].values() if li["claim_id"] == claim_id]
    line_items.sort(key=lambda x: x["line_number"])
    payments = [p for p in store["payments"].values() if p["claim_id"] == claim_id]
    denials = [d for d in store["denials"].values() if d["claim_id"] == claim_id]
    
    for denial in denials:
        if denial.get("appeal_deadline"):
            days = (denial["appeal_deadline"] - date.today()).days
            denial["days_until_appeal_deadline"] = days
    
    for payment in payments:
        payment["claim_number"] = claim["claim_number"]
    
    return {
        **claim,
        "patient_mrn": patient.get("mrn"),
        "patient_insurance_payer": patient.get("insurance_payer_name"),
        "patient_member_id": patient.get("insurance_member_id"),
        "line_items": line_items,
        "payments": payments,
        "denials": denials
    }


def list_claims(store: dict[str, Any], search: str = None, status: str = None,
                patient_id: str = None, date_from: str = None, date_to: str = None,
                sort_by: str = "created_at", order: str = "desc",
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store["claims"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("claim_number", "").lower() or
            search_lower in i.get("patient_name", "").lower()
        )]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    if date_from:
        try:
            from_date = date.fromisoformat(date_from)
            items = [i for i in items if i.get("service_date") and i["service_date"] >= from_date]
        except ValueError:
            pass
    
    if date_to:
        try:
            to_date = date.fromisoformat(date_to)
            items = [i for i in items if i.get("service_date") and i["service_date"] <= to_date]
        except ValueError:
            pass
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def update_claim(store: dict[str, Any], claim_id: str, data: ClaimUpdate) -> Tuple[Optional[dict], Optional[str]]:
    claim = store["claims"].get(claim_id)
    if not claim:
        return None, "not_found"
    
    if claim["status"] != "draft":
        return None, "not_draft"
    
    old_values = dict(claim)
    for field, value in data.model_dump(exclude_unset=True).items():
        claim[field] = value
    claim["updated_at"] = datetime.utcnow()
    _create_audit_log(store, "claim", claim_id, "update", old_values=old_values, new_values=dict(claim))
    return claim, None


def delete_claim(store: dict[str, Any], claim_id: str) -> Tuple[bool, Optional[str]]:
    claim = store["claims"].get(claim_id)
    if not claim:
        return False, "not_found"
    
    if claim["status"] != "draft":
        return False, "not_draft"
    
    line_item_ids = [li["id"] for li in store["claim_line_items"].values() if li["claim_id"] == claim_id]
    for li_id in line_item_ids:
        del store["claim_line_items"][li_id]
    
    _create_audit_log(store, "claim", claim_id, "delete", old_values=claim)
    del store["claims"][claim_id]
    return True, None


def submit_claim(store: dict[str, Any], claim_id: str) -> Tuple[Optional[dict], Optional[str]]:
    claim = store["claims"].get(claim_id)
    if not claim:
        return None, "not_found"
    
    if claim["status"] != "draft":
        return None, "not_draft"
    
    line_items = [li for li in store["claim_line_items"].values() if li["claim_id"] == claim_id]
    if not line_items:
        return None, "no_line_items"
    
    now = datetime.utcnow()
    old_values = dict(claim)
    claim["status"] = "submitted"
    claim["submitted_at"] = now
    claim["updated_at"] = now
    
    _create_audit_log(store, "claim", claim_id, "submit", old_values=old_values, new_values=dict(claim))
    return claim, None


# Claim Line Item Functions
def list_claim_line_items(store: dict[str, Any], claim_id: str) -> Optional[list]:
    if claim_id not in store["claims"]:
        return None
    
    items = [li for li in store["claim_line_items"].values() if li["claim_id"] == claim_id]
    items.sort(key=lambda x: x["line_number"])
    return items


def add_claim_line_item(store: dict[str, Any], claim_id: str, data: ClaimLineItemCreate) -> Tuple[Optional[dict], Optional[str]]:
    claim = store["claims"].get(claim_id)
    if not claim:
        return None, "not_found"
    
    if claim["status"] != "draft":
        return None, "not_draft"
    
    existing_items = [li for li in store["claim_line_items"].values() if li["claim_id"] == claim_id]
    line_number = len(existing_items) + 1
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "claim_id": claim_id,
        "line_number": line_number,
        **data.model_dump(),
        "allowed_amount": 0.0,
        "paid_amount": 0.0,
        "adjustment_amount": 0.0,
        "created_at": now,
        "updated_at": now,
    }
    store["claim_line_items"][record_id] = record
    _recalculate_claim_totals(store, claim_id)
    _create_audit_log(store, "claim", claim_id, "update", new_values={"line_item_added": record})
    return record, None


def update_claim_line_item(store: dict[str, Any], claim_id: str, line_item_id: str,
                           data: ClaimLineItemUpdate) -> Tuple[Optional[dict], Optional[str]]:
    claim = store["claims"].get(claim_id)
    if not claim:
        return None, "claim_not_found"
    
    if claim["status"] != "draft":
        return None, "not_draft"
    
    line_item = store["claim_line_items"].get(line_item_id)
    if not line_item or line_item["claim_id"] != claim_id:
        return None, "line_item_not_found"
    
    for field, value in data.model_dump(exclude_unset=True).items():
        line_item[field] = value
    line_item["updated_at"] = datetime.utcnow()
    
    _recalculate_claim_totals(store, claim_id)
    return line_item, None


def delete_claim_line_item(store: dict[str, Any], claim_id: str, line_item_id: str) -> Tuple[bool, Optional[str]]:
    claim = store["claims"].get(claim_id)
    if not claim:
        return False, "claim_not_found"
    
    if claim["status"] != "draft":
        return False, "not_draft"
    
    line_item = store["claim_line_items"].get(line_item_id)
    if not line_item or line_item["claim_id"] != claim_id:
        return False, "line_item_not_found"
    
    del store["claim_line_items"][line_item_id]
    
    remaining = [li for li in store["claim_line_items"].values() if li["claim_id"] == claim_id]
    remaining.sort(key=lambda x: x["line_number"])
    for idx, li in enumerate(remaining, 1):
        li["line_number"] = idx
    
    _recalculate_claim_totals(store, claim_id)
    return True, None


# Payment Functions
def create_payment(store: dict[str, Any], data: PaymentCreate) -> Optional[dict]:
    claim = store["claims"].get(data.claim_id)
    if not claim:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "payment_reference": _generate_payment_reference(store),
        **data.model_dump(),
        "claim_number": claim["claim_number"],
        "status": "pending",
        "created_at": now,
        "updated_at": now,
    }
    store["payments"][record_id] = record
    
    _recalculate_claim_totals(store, data.claim_id)
    
    if claim["total_paid_amount"] >= claim["total_charge_amount"] and claim["total_charge_amount"] > 0:
        claim["status"] = "paid"
        claim["updated_at"] = now
    
    _create_audit_log(store, "payment", record_id, "create", new_values=record)
    return record


def get_payment(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    return store["payments"].get(payment_id)


def list_payments(store: dict[str, Any], search: str = None, payment_type: str = None,
                  status: str = None, claim_id: str = None,
                  date_from: str = None, date_to: str = None,
                  sort_by: str = "payment_date", order: str = "desc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store["payments"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("payment_reference", "").lower() or
            search_lower in i.get("claim_number", "").lower()
        )]
    
    if payment_type:
        items = [i for i in items if i.get("payment_type") == payment_type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if claim_id:
        items = [i for i in items if i.get("claim_id") == claim_id]
    
    if date_from:
        try:
            from_date = date.fromisoformat(date_from)
            items = [i for i in items if i.get("payment_date") and i["payment_date"] >= from_date]
        except ValueError:
            pass
    
    if date_to:
        try:
            to_date = date.fromisoformat(date_to)
            items = [i for i in items if i.get("payment_date") and i["payment_date"] <= to_date]
        except ValueError:
            pass
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def update_payment(store: dict[str, Any], payment_id: str, data: PaymentUpdate) -> Optional[dict]:
    payment = store["payments"].get(payment_id)
    if not payment:
        return None
    
    old_amount = payment["amount"]
    for field, value in data.model_dump(exclude_unset=True).items():
        payment[field] = value
    payment["updated_at"] = datetime.utcnow()
    
    if old_amount != payment["amount"]:
        _recalculate_claim_totals(store, payment["claim_id"])
    
    _create_audit_log(store, "payment", payment_id, "update")
    return payment


def reconcile_payment(store: dict[str, Any], payment_id: str) -> Tuple[Optional[dict], Optional[str]]:
    payment = store["payments"].get(payment_id)
    if not payment:
        return None, "not_found"
    
    if payment["status"] == "reconciled":
        return None, "already_reconciled"
    
    payment["status"] = "reconciled"
    payment["updated_at"] = datetime.utcnow()
    
    _create_audit_log(store, "payment", payment_id, "update")
    return payment, None


# Denial Functions
def create_denial(store: dict[str, Any], data: DenialCreate) -> Optional[dict]:
    claim = store["claims"].get(data.claim_id)
    if not claim:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    appeal_deadline = data.appeal_deadline
    if not appeal_deadline:
        appeal_deadline = data.denial_date + timedelta(days=180)
    
    patient_name = _get_patient_name(store, claim["patient_id"])
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "claim_number": claim["claim_number"],
        "patient_name": patient_name,
        "appeal_deadline": appeal_deadline,
        "status": "open",
        "appeal_reason": None,
        "appeal_filed_at": None,
        "supporting_documentation": None,
        "resolution_notes": None,
        "resolved_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    days = (appeal_deadline - date.today()).days
    record["days_until_appeal_deadline"] = days
    
    store["denials"][record_id] = record
    
    claim["status"] = "denied"
    claim["updated_at"] = now
    
    _create_audit_log(store, "denial", record_id, "create", new_values=record)
    return record


def get_denial(store: dict[str, Any], denial_id: str) -> Optional[dict]:
    denial = store["denials"].get(denial_id)
    if denial and denial.get("appeal_deadline"):
        days = (denial["appeal_deadline"] - date.today()).days
        denial["days_until_appeal_deadline"] = days
    return denial


def list_denials(store: dict[str, Any], search: str = None, status: str = None,
                 denial_category: str = None, date_from: str = None, date_to: str = None,
                 sort_by: str = "denial_date", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["denials"].values())
    
    for item in items:
        if item.get("appeal_deadline"):
            days = (item["appeal_deadline"] - date.today()).days
            item["days_until_appeal_deadline"] = days
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("claim_number", "").lower() or
            search_lower in i.get("denial_code", "").lower()
        )]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if denial_category:
        items = [i for i in items if i.get("denial_category") == denial_category]
    
    if date_from:
        try:
            from_date = date.fromisoformat(date_from)
            items = [i for i in items if i.get("denial_date") and i["denial_date"] >= from_date]
        except ValueError:
            pass
    
    if date_to:
        try:
            to_date = date.fromisoformat(date_to)
            items = [i for i in items if i.get("denial_date") and i["denial_date"] <= to_date]
        except ValueError:
            pass
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def update_denial(store: dict[str, Any], denial_id: str, data: DenialUpdate) -> Optional[dict]:
    denial = store["denials"].get(denial_id)
    if not denial:
        return None
    
    old_values = dict(denial)
    for field, value in data.model_dump(exclude_unset=True).items():
        denial[field] = value
    
    if data.status == "resolved" and not denial.get("resolved_at"):
        denial["resolved_at"] = datetime.utcnow()
    
    denial["updated_at"] = datetime.utcnow()
    
    if denial.get("appeal_deadline"):
        days = (denial["appeal_deadline"] - date.today()).days
        denial["days_until_appeal_deadline"] = days
    
    _create_audit_log(store, "denial", denial_id, "update", old_values=old_values, new_values=dict(denial))
    return denial


def file_appeal(store: dict[str, Any], denial_id: str, data: AppealRequest) -> Tuple[Optional[dict], Optional[str]]:
    denial = store["denials"].get(denial_id)
    if not denial:
        return None, "not_found"
    
    if denial["status"] == "appealed":
        return None, "already_appealed"
    
    now = datetime.utcnow()
    denial["status"] = "appealed"
    denial["appeal_reason"] = data.appeal_reason
    denial["supporting_documentation"] = data.supporting_documentation
    denial["appeal_filed_at"] = now
    denial["updated_at"] = now
    
    claim = store["claims"].get(denial["claim_id"])
    if claim:
        claim["status"] = "appealed"
        claim["updated_at"] = now
    
    if denial.get("appeal_deadline"):
        days = (denial["appeal_deadline"] - date.today()).days
        denial["days_until_appeal_deadline"] = days
    
    _create_audit_log(store, "denial", denial_id, "update")
    return denial, None


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any], period: str = "month") -> dict:
    today = date.today()
    
    if period == "today":
        start_date = today
    elif period == "week":
        start_date = today - timedelta(days=7)
    elif period == "quarter":
        start_date = today - timedelta(days=90)
    else:
        start_date = today - timedelta(days=30)
    
    claims = list(store["claims"].values())
    period_claims = [c for c in claims if c.get("service_date") and c["service_date"] >= start_date]
    
    total_claims = len(period_claims)
    claims_submitted = len([c for c in period_claims if c["status"] in ["submitted", "accepted"]])
    claims_paid = len([c for c in period_claims if c["status"] == "paid"])
    claims_denied = len([c for c in period_claims if c["status"] == "denied"])
    
    total_billed = sum(c["total_charge_amount"] for c in period_claims)
    total_collected = sum(c["total_paid_amount"] for c in period_claims)
    total_outstanding = total_billed - total_collected
    
    collection_rate = (total_collected / total_billed * 100) if total_billed > 0 else 0.0
    denial_rate = (claims_denied / total_claims * 100) if total_claims > 0 else 0.0
    
    paid_claims_with_dates = [c for c in period_claims if c["status"] == "paid" and c.get("submitted_at")]
    if paid_claims_with_dates:
        days_sum = 0
        for c in paid_claims_with_dates:
            submitted = c["submitted_at"]
            if isinstance(submitted, datetime):
                days_sum += (today - submitted.date()).days
        avg_days = days_sum / len(paid_claims_with_dates)
    else:
        avg_days = 0.0
    
    denials = list(store["denials"].values())
    pending_appeals = len([d for d in denials if d["status"] == "appealed"])
    
    week_from_now = today + timedelta(days=7)
    appeals_due_this_week = len([d for d in denials if d.get("appeal_deadline") and 
                                  d["status"] in ["open", "under_review"] and
                                  d["appeal_deadline"] <= week_from_now])
    
    patients = list(store["patients"].values())
    patients_pending_verification = len([p for p in patients if p.get("insurance_status") == "pending"])
    
    return {
        "total_claims": total_claims,
        "claims_submitted": claims_submitted,
        "claims_paid": claims_paid,
        "claims_denied": claims_denied,
        "total_billed_amount": round(total_billed, 2),
        "total_collected_amount": round(total_collected, 2),
        "total_outstanding_amount": round(total_outstanding, 2),
        "collection_rate_percentage": round(collection_rate, 2),
        "denial_rate_percentage": round(denial_rate, 2),
        "average_days_to_payment": round(avg_days, 2),
        "pending_appeals": pending_appeals,
        "appeals_due_this_week": appeals_due_this_week,
        "patients_pending_verification": patients_pending_verification
    }


def get_claims_by_status(store: dict[str, Any], period: str = "month") -> list:
    today = date.today()
    
    if period == "today":
        start_date = today
    elif period == "week":
        start_date = today - timedelta(days=7)
    elif period == "quarter":
        start_date = today - timedelta(days=90)
    else:
        start_date = today - timedelta(days=30)
    
    claims = list(store["claims"].values())
    period_claims = [c for c in claims if c.get("service_date") and c["service_date"] >= start_date]
    
    status_counts = {}
    for claim in period_claims:
        status = claim["status"]
        if status not in status_counts:
            status_counts[status] = {"count": 0, "total_amount": 0.0}
        status_counts[status]["count"] += 1
        status_counts[status]["total_amount"] += claim["total_charge_amount"]
    
    result = []
    for status, data in status_counts.items():
        result.append({
            "status": status,
            "count": data["count"],
            "total_amount": round(data["total_amount"], 2)
        })
    
    return result


def get_denial_trends(store: dict[str, Any], period: str = "month") -> list:
    today = date.today()
    
    if period == "week":
        start_date = today - timedelta(days=7)
    elif period == "quarter":
        start_date = today - timedelta(days=90)
    elif period == "year":
        start_date = today - timedelta(days=365)
    else:
        start_date = today - timedelta(days=30)
    
    denials = list(store["denials"].values())
    period_denials = [d for d in denials if d.get("denial_date") and d["denial_date"] >= start_date]
    
    trends = {}
    for denial in period_denials:
        denial_date = denial["denial_date"]
        category = denial.get("denial_category", "other")
        key = (denial_date, category)
        
        if key not in trends:
            trends[key] = {"count": 0, "amount": 0.0}
        trends[key]["count"] += 1
        trends[key]["amount"] += denial["denied_amount"]
    
    result = []
    for (denial_date, category), data in trends.items():
        result.append({
            "date": denial_date,
            "denial_count": data["count"],
            "denial_amount": round(data["amount"], 2),
            "category": category
        })
    
    result.sort(key=lambda x: x["date"], reverse=True)
    return result


# Audit Log Functions
def list_audit_logs(store: dict[str, Any], entity_type: str = None, entity_id: str = None,
                    action: str = None, user_id: str = None,
                    date_from: str = None, date_to: str = None,
                    page: int = 1, page_size: int = 50) -> dict:
    items = list(store["audit_logs"].values())
    
    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]
    
    if entity_id:
        items = [i for i in items if i.get("entity_id") == entity_id]
    
    if action:
        items = [i for i in items if i.get("action") == action]
    
    if user_id:
        items = [i for i in items if i.get("user_id") == user_id]
    
    if date_from:
        try:
            from_dt = datetime.fromisoformat(date_from.replace("Z", "+00:00"))
            items = [i for i in items if i.get("timestamp") and i["timestamp"] >= from_dt]
        except ValueError:
            pass
    
    if date_to:
        try:
            to_dt = datetime.fromisoformat(date_to.replace("Z", "+00:00"))
            items = [i for i in items if i.get("timestamp") and i["timestamp"] <= to_dt]
        except ValueError:
            pass
    
    items.sort(key=lambda i: i.get("timestamp") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


# Seed Data
def seed_data() -> None:
    store = get_store()
    
    if store["patients"]:
        return
    
    # Create patients
    patient1 = create_patient(store, PatientCreate(
        first_name="John",
        last_name="Smith",
        date_of_birth=date(1985, 3, 15),
        gender="male",
        ssn_last_four="1234",
        phone="555-123-4567",
        email="john.smith@email.com",
        address_line1="123 Main Street",
        city="Springfield",
        state="IL",
        zip_code="62701",
        insurance_payer_name="Blue Cross Blue Shield",
        insurance_payer_id="BCBS001",
        insurance_member_id="MEM123456789",
        insurance_group_number="GRP001",
        insurance_plan_type="ppo"
    ))
    
    patient2 = create_patient(store, PatientCreate(
        first_name="Maria",
        last_name="Garcia",
        date_of_birth=date(1978, 7, 22),
        gender="female",
        ssn_last_four="5678",
        phone="555-987-6543",
        email="maria.garcia@email.com",
        address_line1="456 Oak Avenue",
        city="Chicago",
        state="IL",
        zip_code="60601",
        insurance_payer_name="Aetna",
        insurance_payer_id="AETNA001",
        insurance_member_id="MEM987654321",
        insurance_group_number="GRP002",
        insurance_plan_type="hmo"
    ))
    
    patient3 = create_patient(store, PatientCreate(
        first_name="Robert",
        last_name="Johnson",
        date_of_birth=date(1960, 11, 8),
        gender="male",
        ssn_last_four="9012",
        phone="555-456-7890",
        email="robert.johnson@email.com",
        address_line1="789 Pine Road",
        city="Naperville",
        state="IL",
        zip_code="60540",
        insurance_payer_name="Medicare",
        insurance_payer_id="CMS001",
        insurance_member_id="1EG4-TE5-MK72",
        insurance_plan_type="medicare"
    ))
    
    patient4 = create_patient(store, PatientCreate(
        first_name="Sarah",
        last_name="Williams",
        date_of_birth=date(1992, 5, 30),
        gender="female",
        phone="555-321-0987",
        email="sarah.williams@email.com",
        address_line1="321 Elm Street",
        city="Evanston",
        state="IL",
        zip_code="60201"
    ))
    
    # Create claims
    claim1 = create_claim(store, ClaimCreate(
        patient_id=patient1["id"],
        service_date=date.today() - timedelta(days=10),
        provider_npi="1234567890",
        provider_name="Dr. Emily Chen",
        facility_npi="0987654321",
        facility_name="Springfield General Hospital",
        place_of_service_code="11",
        primary_diagnosis_code="J06.9",
        secondary_diagnosis_codes=["R05", "R50.9"],
        notes="Follow-up visit for respiratory infection"
    ))
    
    claim2 = create_claim(store, ClaimCreate(
        patient_id=patient2["id"],
        service_date=date.today() - timedelta(days=5),
        provider_npi="1234567890",
        provider_name="Dr. Emily Chen",
        facility_npi="0987654321",
        facility_name="Springfield General Hospital",
        place_of_service_code="11",
        primary_diagnosis_code="M54.5",
        notes="Lower back pain evaluation"
    ))
    
    claim3 = create_claim(store, ClaimCreate(
        patient_id=patient3["id"],
        service_date=date.today() - timedelta(days=30),
        provider_npi="2345678901",
        provider_name="Dr. Michael Torres",
        facility_npi="0987654321",
        facility_name="Springfield General Hospital",
        place_of_service_code="21",
        primary_diagnosis_code="I10",
        secondary_diagnosis_codes=["E11.9", "E78.5"],
        notes="Inpatient admission for hypertension management"
    ))
    
    # Add line items to claims
    add_claim_line_item(store, claim1["id"], ClaimLineItemCreate(
        cpt_code="99213",
        cpt_description="Office visit, established patient, low complexity",
        service_date=date.today() - timedelta(days=10),
        units=1,
        charge_amount=150.00,
        diagnosis_pointers=[1]
    ))
    
    add_claim_line_item(store, claim1["id"], ClaimLineItemCreate(
        cpt_code="87880",
        cpt_description="Strep test, rapid",
        service_date=date.today() - timedelta(days=10),
        units=1,
        charge_amount=35.00,
        diagnosis_pointers=[1, 2]
    ))
    
    add_claim_line_item(store, claim2["id"], ClaimLineItemCreate(
        cpt_code="99214",
        cpt_description="Office visit, established patient, moderate complexity",
        service_date=date.today() - timedelta(days=5),
        units=1,
        charge_amount=200.00,
        diagnosis_pointers=[1]
    ))
    
    add_claim_line_item(store, claim2["id"], ClaimLineItemCreate(
        cpt_code="72148",
        cpt_description="MRI lumbar spine without contrast",
        service_date=date.today() - timedelta(days=5),
        units=1,
        charge_amount=1500.00,
        diagnosis_pointers=[1]
    ))
    
    add_claim_line_item(store, claim3["id"], ClaimLineItemCreate(
        cpt_code="99223",
        cpt_description="Initial hospital care, high complexity",
        service_date=date.today() - timedelta(days=30),
        units=1,
        charge_amount=350.00,
        diagnosis_pointers=[1, 2, 3]
    ))
    
    add_claim_line_item(store, claim3["id"], ClaimLineItemCreate(
        cpt_code="93000",
        cpt_description="Electrocardiogram, complete",
        service_date=date.today() - timedelta(days=30),
        units=1,
        charge_amount=75.00,
        diagnosis_pointers=[1]
    ))
    
    # Submit claims
    submit_claim(store, claim1["id"])
    submit_claim(store, claim2["id"])
    submit_claim(store, claim3["id"])
    
    # Create payment for claim3
    create_payment(store, PaymentCreate(
        claim_id=claim3["id"],
        payment_type="insurance",
        amount=340.00,
        payment_date=date.today() - timedelta(days=15),
        payment_method="eft",
        era_file_reference="ERA-2024-001234",
        payer_claim_control_number="PCCN-789012"
    ))
    
    # Create denial for claim1
    create_denial(store, DenialCreate(
        claim_id=claim1["id"],
        denial_code="CO-4",
        denial_reason="The procedure code is inconsistent with the modifier used",
        denial_category="coding",
        denied_amount=35.00,
        denial_date=date.today() - timedelta(days=3),
        remark_codes=["N95", "MA130"]
    ))