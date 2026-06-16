import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    PatientCreate, PatientUpdate,
    ClaimCreate, ClaimUpdate,
    ClaimLineItemCreate, ClaimLineItemUpdate,
    PaymentCreate, PaymentUpdate,
    DenialUpdate, AppealCreate
)


# Patient Service
def _next_mrn(store: dict[str, Any]) -> str:
    count = len(store["patients"])
    return f"MRN-{count + 1:06d}"


def create_patient(store: dict[str, Any], data: PatientCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "mrn": _next_mrn(store),
        **data.model_dump(),
        "insurance_status": "pending",
        "eligibility_verified_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["patients"][record_id] = record
    return record


def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    return store["patients"].get(patient_id)


def get_patients(store: dict[str, Any], search: str = None, insurance_status: str = None,
                 sort_by: str = "last_name", order: str = "asc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["patients"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("first_name", "").lower()
                 or search_lower in i.get("last_name", "").lower()
                 or search_lower in i.get("mrn", "").lower()]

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
    record = store["patients"].get(patient_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_patient(store: dict[str, Any], patient_id: str) -> str:
    if patient_id not in store["patients"]:
        return "not_found"
    claims = [c for c in store["claims"].values() if c.get("patient_id") == patient_id]
    if claims:
        return "has_claims"
    del store["patients"][patient_id]
    return "deleted"


def verify_patient_eligibility(store: dict[str, Any], patient_id: str) -> Any:
    patient = store["patients"].get(patient_id)
    if not patient:
        return "not_found"
    if not patient.get("insurance_payer_id"):
        return "no_insurance"

    now = datetime.utcnow()
    today = date.today()
    coverage_active = True
    status = "verified"

    patient["insurance_status"] = status
    patient["eligibility_verified_at"] = now
    patient["updated_at"] = now

    return {
        "patient_id": patient_id,
        "status": status,
        "coverage_active": coverage_active,
        "coverage_start_date": today - timedelta(days=365),
        "coverage_end_date": today + timedelta(days=365),
        "copay_amount": 25.00,
        "deductible_remaining": 500.00,
        "verified_at": now
    }


# Claim Service
def _next_claim_number(store: dict[str, Any]) -> str:
    count = len(store["claims"])
    return f"CLM-{count + 1:06d}"


def _get_patient_name(store: dict[str, Any], patient_id: str) -> str:
    patient = store["patients"].get(patient_id)
    if patient:
        return f"{patient.get('first_name', '')} {patient.get('last_name', '')}".strip()
    return ""


def _calculate_claim_total(store: dict[str, Any], claim_id: str) -> float:
    line_items = [li for li in store["claim_line_items"].values() if li.get("claim_id") == claim_id]
    return sum(li.get("charge_amount", 0) * li.get("units", 1) for li in line_items)


def _enrich_claim(store: dict[str, Any], claim: dict) -> dict:
    enriched = claim.copy()
    enriched["patient_name"] = _get_patient_name(store, claim.get("patient_id", ""))
    enriched["total_amount"] = _calculate_claim_total(store, claim["id"])
    if enriched.get("total_amount") and enriched.get("paid_amount"):
        enriched["patient_responsibility"] = enriched["total_amount"] - enriched["paid_amount"]
    return enriched


def create_claim(store: dict[str, Any], data: ClaimCreate) -> Any:
    if data.patient_id not in store["patients"]:
        return "patient_not_found"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "claim_number": _next_claim_number(store),
        **data.model_dump(),
        "total_amount": 0.0,
        "allowed_amount": None,
        "paid_amount": None,
        "patient_responsibility": None,
        "status": "draft",
        "submission_date": None,
        "adjudication_date": None,
        "created_at": now,
        "updated_at": now,
    }
    store["claims"][record_id] = record
    return _enrich_claim(store, record)


def get_claim(store: dict[str, Any], claim_id: str) -> Optional[dict]:
    claim = store["claims"].get(claim_id)
    if claim:
        return _enrich_claim(store, claim)
    return None


def get_claims(store: dict[str, Any], search: str = None, status: str = None,
               patient_id: str = None, date_from: date = None, date_to: date = None,
               sort_by: str = "created_at", order: str = "desc",
               page: int = 1, page_size: int = 20) -> dict:
    items = [_enrich_claim(store, c) for c in store["claims"].values()]

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("claim_number", "").lower()
                 or search_lower in i.get("patient_name", "").lower()]

    if status:
        items = [i for i in items if i.get("status") == status]

    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]

    if date_from:
        items = [i for i in items if i.get("service_date") and i["service_date"] >= date_from]

    if date_to:
        items = [i for i in items if i.get("service_date") and i["service_date"] <= date_to]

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


def update_claim(store: dict[str, Any], claim_id: str, data: ClaimUpdate) -> Any:
    record = store["claims"].get(claim_id)
    if not record:
        return "not_found"
    if record.get("status") != "draft":
        return "not_draft"
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_claim(store, record)


def delete_claim(store: dict[str, Any], claim_id: str) -> str:
    record = store["claims"].get(claim_id)
    if not record:
        return "not_found"
    if record.get("status") != "draft":
        return "not_draft"
    line_items_to_delete = [li_id for li_id, li in store["claim_line_items"].items() if li.get("claim_id") == claim_id]
    for li_id in line_items_to_delete:
        del store["claim_line_items"][li_id]
    del store["claims"][claim_id]
    return "deleted"


def submit_claim(store: dict[str, Any], claim_id: str) -> Any:
    claim = store["claims"].get(claim_id)
    if not claim:
        return "not_found"
    if claim.get("status") != "draft":
        return "not_draft"

    line_items = [li for li in store["claim_line_items"].values() if li.get("claim_id") == claim_id]
    if not line_items:
        return "no_line_items"

    now = datetime.utcnow()
    claim["status"] = "submitted"
    claim["submission_date"] = now
    claim["total_amount"] = _calculate_claim_total(store, claim_id)
    claim["updated_at"] = now

    return {
        "claim_id": claim_id,
        "claim_number": claim["claim_number"],
        "submission_status": "accepted",
        "clearinghouse_tracking_id": f"CH-{str(uuid.uuid4())[:8].upper()}",
        "submitted_at": now,
        "errors": None
    }


# Claim Line Item Service
def _next_line_number(store: dict[str, Any], claim_id: str) -> int:
    line_items = [li for li in store["claim_line_items"].values() if li.get("claim_id") == claim_id]
    if not line_items:
        return 1
    return max(li.get("line_number", 0) for li in line_items) + 1


def create_claim_line_item(store: dict[str, Any], claim_id: str, data: ClaimLineItemCreate) -> Any:
    claim = store["claims"].get(claim_id)
    if not claim:
        return "not_found"
    if claim.get("status") != "draft":
        return "not_draft"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "claim_id": claim_id,
        "line_number": _next_line_number(store, claim_id),
        **data.model_dump(),
        "allowed_amount": None,
        "paid_amount": None,
        "denial_code": None,
        "denial_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    store["claim_line_items"][record_id] = record
    return record


def list_claim_line_items(store: dict[str, Any], claim_id: str) -> Any:
    if claim_id not in store["claims"]:
        return "not_found"
    items = [li for li in store["claim_line_items"].values() if li.get("claim_id") == claim_id]
    items.sort(key=lambda x: x.get("line_number", 0))
    return {"items": items}


def update_claim_line_item(store: dict[str, Any], claim_id: str, line_item_id: str, data: ClaimLineItemUpdate) -> Any:
    claim = store["claims"].get(claim_id)
    if not claim:
        return "claim_not_found"
    if claim.get("status") != "draft":
        return "not_draft"

    line_item = store["claim_line_items"].get(line_item_id)
    if not line_item or line_item.get("claim_id") != claim_id:
        return "line_item_not_found"

    for field, value in data.model_dump(exclude_unset=True).items():
        line_item[field] = value
    line_item["updated_at"] = datetime.utcnow()
    return line_item


def delete_claim_line_item(store: dict[str, Any], claim_id: str, line_item_id: str) -> str:
    if claim_id not in store["claims"]:
        return "claim_not_found"
    line_item = store["claim_line_items"].get(line_item_id)
    if not line_item or line_item.get("claim_id") != claim_id:
        return "line_item_not_found"
    del store["claim_line_items"][line_item_id]
    return "deleted"


# Payment Service
def _get_claim_info(store: dict[str, Any], claim_id: str) -> tuple:
    claim = store["claims"].get(claim_id)
    if claim:
        patient_name = _get_patient_name(store, claim.get("patient_id", ""))
        return claim.get("claim_number", ""), patient_name
    return "", ""


def _enrich_payment(store: dict[str, Any], payment: dict) -> dict:
    enriched = payment.copy()
    claim_number, patient_name = _get_claim_info(store, payment.get("claim_id", ""))
    enriched["claim_number"] = claim_number
    enriched["patient_name"] = patient_name
    return enriched


def create_payment(store: dict[str, Any], data: PaymentCreate) -> Any:
    if data.claim_id not in store["claims"]:
        return "claim_not_found"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    claim = store["claims"].get(data.claim_id)
    variance_amount = None
    if claim and claim.get("allowed_amount"):
        variance_amount = claim["allowed_amount"] - data.amount

    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "variance_amount": variance_amount,
        "variance_reason": None,
        "reconciled_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["payments"][record_id] = record
    return _enrich_payment(store, record)


def get_payment(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    payment = store["payments"].get(payment_id)
    if payment:
        return _enrich_payment(store, payment)
    return None


def get_payments(store: dict[str, Any], search: str = None, status: str = None,
                 claim_id: str = None, date_from: date = None, date_to: date = None,
                 sort_by: str = "payment_date", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = [_enrich_payment(store, p) for p in store["payments"].values()]

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in (i.get("check_number") or "").lower()
                 or search_lower in (i.get("claim_number") or "").lower()]

    if status:
        items = [i for i in items if i.get("status") == status]

    if claim_id:
        items = [i for i in items if i.get("claim_id") == claim_id]

    if date_from:
        items = [i for i in items if i.get("payment_date") and i["payment_date"] >= date_from]

    if date_to:
        items = [i for i in items if i.get("payment_date") and i["payment_date"] <= date_to]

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
    record = store["payments"].get(payment_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_payment(store, record)


def reconcile_payment(store: dict[str, Any], payment_id: str) -> Any:
    payment = store["payments"].get(payment_id)
    if not payment:
        return "not_found"
    if payment.get("status") in ["reconciled", "written_off"]:
        return "already_reconciled"

    now = datetime.utcnow()
    claim = store["claims"].get(payment.get("claim_id", ""))
    if claim:
        allowed = claim.get("allowed_amount") or claim.get("total_amount") or 0
        variance = allowed - payment.get("amount", 0)
        payment["variance_amount"] = variance

        if abs(variance) < 0.01:
            payment["status"] = "reconciled"
        else:
            payment["status"] = "variance"

        current_paid = claim.get("paid_amount") or 0
        claim["paid_amount"] = current_paid + payment.get("amount", 0)
        if claim["paid_amount"] >= (claim.get("total_amount") or 0):
            claim["status"] = "paid"
        claim["updated_at"] = now
    else:
        payment["status"] = "reconciled"

    payment["reconciled_at"] = now
    payment["updated_at"] = now
    return _enrich_payment(store, payment)


# Denial Service
def _enrich_denial(store: dict[str, Any], denial: dict) -> dict:
    enriched = denial.copy()
    claim_number, patient_name = _get_claim_info(store, denial.get("claim_id", ""))
    enriched["claim_number"] = claim_number
    enriched["patient_name"] = patient_name
    return enriched


def create_denial(store: dict[str, Any], claim_id: str, denial_code: str, denial_reason: str,
                  denial_description: str, denied_amount: float) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    today = date.today()
    record = {
        "id": record_id,
        "claim_id": claim_id,
        "denial_date": today,
        "denial_code": denial_code,
        "denial_reason": denial_reason,
        "denial_description": denial_description,
        "denied_amount": denied_amount,
        "status": "new",
        "appeal_deadline": today + timedelta(days=90),
        "appeal_filed_date": None,
        "appeal_notes": None,
        "resolution_date": None,
        "resolution_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store["denials"][record_id] = record
    return _enrich_denial(store, record)


def get_denial(store: dict[str, Any], denial_id: str) -> Optional[dict]:
    denial = store["denials"].get(denial_id)
    if denial:
        return _enrich_denial(store, denial)
    return None


def get_denials(store: dict[str, Any], search: str = None, status: str = None,
                denial_reason: str = None, claim_id: str = None,
                sort_by: str = "denial_date", order: str = "desc",
                page: int = 1, page_size: int = 20) -> dict:
    items = [_enrich_denial(store, d) for d in store["denials"].values()]

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in (i.get("claim_number") or "").lower()
                 or search_lower in (i.get("denial_code") or "").lower()]

    if status:
        items = [i for i in items if i.get("status") == status]

    if denial_reason:
        items = [i for i in items if i.get("denial_reason") == denial_reason]

    if claim_id:
        items = [i for i in items if i.get("claim_id") == claim_id]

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
    record = store["denials"].get(denial_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_denial(store, record)


def create_denial_appeal(store: dict[str, Any], denial_id: str, data: AppealCreate) -> Any:
    denial = store["denials"].get(denial_id)
    if not denial:
        return "not_found"
    if denial.get("status") in ["resolved", "written_off"]:
        return "already_resolved"

    today = date.today()
    if denial.get("appeal_deadline") and denial["appeal_deadline"] < today:
        return "deadline_passed"

    now = datetime.utcnow()
    denial["status"] = "appealed"
    denial["appeal_filed_date"] = today
    denial["appeal_notes"] = data.appeal_notes
    denial["updated_at"] = now

    claim = store["claims"].get(denial.get("claim_id", ""))
    if claim:
        claim["status"] = "appealed"
        claim["updated_at"] = now

    return _enrich_denial(store, denial)


# Dashboard Service
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    today = date.today()
    month_start = today.replace(day=1)
    claims = list(store["claims"].values())
    payments = list(store["payments"].values())
    denials = list(store["denials"].values())

    mtd_claims = [c for c in claims if c.get("created_at") and c["created_at"].date() >= month_start]
    total_claims_mtd = len(mtd_claims)
    total_billed_mtd = sum(_calculate_claim_total(store, c["id"]) for c in mtd_claims)

    mtd_payments = [p for p in payments if p.get("payment_date") and p["payment_date"] >= month_start]
    total_collected_mtd = sum(p.get("amount", 0) for p in mtd_payments)

    collection_rate = (total_collected_mtd / total_billed_mtd * 100) if total_billed_mtd > 0 else 0.0

    pending_claims = len([c for c in claims if c.get("status") in ["draft", "submitted"]])
    denied_claims = len([c for c in claims if c.get("status") == "denied"])
    denial_rate = (denied_claims / total_claims_mtd * 100) if total_claims_mtd > 0 else 0.0

    paid_claims = [c for c in claims if c.get("status") == "paid" and c.get("submission_date") and c.get("adjudication_date")]
    if paid_claims:
        days_to_payment = sum((c["adjudication_date"] - c["submission_date"]).days for c in paid_claims) / len(paid_claims)
    else:
        days_to_payment = 0.0

    outstanding_ar = sum(_calculate_claim_total(store, c["id"]) - (c.get("paid_amount") or 0)
                         for c in claims if c.get("status") not in ["draft", "paid"])

    ninety_days_ago = today - timedelta(days=90)
    ar_over_90_days = sum(_calculate_claim_total(store, c["id"]) - (c.get("paid_amount") or 0)
                          for c in claims
                          if c.get("status") not in ["draft", "paid"]
                          and c.get("service_date") and c["service_date"] < ninety_days_ago)

    return {
        "total_claims_mtd": total_claims_mtd,
        "total_billed_mtd": round(total_billed_mtd, 2),
        "total_collected_mtd": round(total_collected_mtd, 2),
        "collection_rate": round(collection_rate, 2),
        "pending_claims": pending_claims,
        "denied_claims": denied_claims,
        "denial_rate": round(denial_rate, 2),
        "average_days_to_payment": round(days_to_payment, 2),
        "outstanding_ar": round(outstanding_ar, 2),
        "ar_over_90_days": round(ar_over_90_days, 2)
    }


def get_claims_trend(store: dict[str, Any], period: str = "30d") -> dict:
    today = date.today()
    if period == "7d":
        days = 7
    elif period == "90d":
        days = 90
    else:
        days = 30

    claims = list(store["claims"].values())
    payments = list(store["payments"].values())
    data_points = []

    for i in range(days):
        current_date = today - timedelta(days=days - 1 - i)

        day_submitted = len([c for c in claims
                             if c.get("submission_date") and c["submission_date"].date() == current_date])
        day_paid = len([c for c in claims
                        if c.get("adjudication_date") and c["adjudication_date"].date() == current_date
                        and c.get("status") == "paid"])
        day_denied = len([c for c in claims
                          if c.get("adjudication_date") and c["adjudication_date"].date() == current_date
                          and c.get("status") == "denied"])

        day_billed = sum(_calculate_claim_total(store, c["id"]) for c in claims
                         if c.get("submission_date") and c["submission_date"].date() == current_date)
        day_collected = sum(p.get("amount", 0) for p in payments
                            if p.get("payment_date") == current_date)

        data_points.append({
            "date": current_date,
            "submitted": day_submitted,
            "paid": day_paid,
            "denied": day_denied,
            "amount_billed": round(day_billed, 2),
            "amount_collected": round(day_collected, 2)
        })

    return {
        "period": period,
        "data_points": data_points
    }


def get_denial_analysis(store: dict[str, Any]) -> dict:
    denials = list(store["denials"].values())
    total_denials = len(denials)
    total_denied_amount = sum(d.get("denied_amount", 0) for d in denials)

    by_reason_dict: dict[str, dict] = {}
    for d in denials:
        reason = d.get("denial_reason", "other")
        if reason not in by_reason_dict:
            by_reason_dict[reason] = {"count": 0, "amount": 0}
        by_reason_dict[reason]["count"] += 1
        by_reason_dict[reason]["amount"] += d.get("denied_amount", 0)

    by_reason = []
    for reason, data in by_reason_dict.items():
        percentage = (data["count"] / total_denials * 100) if total_denials > 0 else 0
        by_reason.append({
            "reason": reason,
            "count": data["count"],
            "amount": round(data["amount"], 2),
            "percentage": round(percentage, 2)
        })
    by_reason.sort(key=lambda x: x["count"], reverse=True)

    by_payer_dict: dict[str, dict] = {}
    for d in denials:
        claim = store["claims"].get(d.get("claim_id", ""))
        payer_name = claim.get("payer_name", "Unknown") if claim else "Unknown"
        if payer_name not in by_payer_dict:
            by_payer_dict[payer_name] = {"count": 0, "amount": 0}
        by_payer_dict[payer_name]["count"] += 1
        by_payer_dict[payer_name]["amount"] += d.get("denied_amount", 0)

    by_payer = []
    for payer_name, data in by_payer_dict.items():
        by_payer.append({
            "payer_name": payer_name,
            "count": data["count"],
            "amount": round(data["amount"], 2)
        })
    by_payer.sort(key=lambda x: x["count"], reverse=True)

    return {
        "total_denials": total_denials,
        "total_denied_amount": round(total_denied_amount, 2),
        "by_reason": by_reason,
        "by_payer": by_payer
    }


# Seed Data
def seed_data() -> None:
    from src.database import get_store
    store = get_store()

    if store["patients"]:
        return

    today = date.today()

    # Create patients
    p1 = create_patient(store, PatientCreate(
        first_name="John",
        last_name="Smith",
        date_of_birth=date(1985, 3, 15),
        gender="male",
        ssn_last_four="1234",
        phone="555-123-4567",
        email="john.smith@email.com",
        address="123 Main St, Springfield, IL 62701",
        insurance_payer_id="BCBS001",
        insurance_payer_name="Blue Cross Blue Shield",
        insurance_member_id="BCBS123456",
        insurance_group_number="GRP001"
    ))
    p1_id = p1["id"]
    store["patients"][p1_id]["insurance_status"] = "verified"
    store["patients"][p1_id]["eligibility_verified_at"] = datetime.utcnow()

    p2 = create_patient(store, PatientCreate(
        first_name="Mary",
        last_name="Johnson",
        date_of_birth=date(1972, 7, 22),
        gender="female",
        phone="555-234-5678",
        email="mary.johnson@email.com",
        address="456 Oak Ave, Chicago, IL 60601",
        insurance_payer_id="AETNA001",
        insurance_payer_name="Aetna Health",
        insurance_member_id="AET789012",
        insurance_group_number="GRP002"
    ))
    p2_id = p2["id"]

    p3 = create_patient(store, PatientCreate(
        first_name="Robert",
        last_name="Williams",
        date_of_birth=date(1990, 11, 8),
        gender="male",
        phone="555-345-6789",
        email="robert.williams@email.com",
        address="789 Pine Rd, Naperville, IL 60540",
        insurance_payer_id="UHC001",
        insurance_payer_name="United Healthcare",
        insurance_member_id="UHC345678",
        insurance_group_number="GRP003"
    ))
    p3_id = p3["id"]
    store["patients"][p3_id]["insurance_status"] = "verified"
    store["patients"][p3_id]["eligibility_verified_at"] = datetime.utcnow()

    p4 = create_patient(store, PatientCreate(
        first_name="Sarah",
        last_name="Davis",
        date_of_birth=date(1965, 4, 30),
        gender="female",
        phone="555-456-7890",
        email="sarah.davis@email.com",
        address="321 Elm St, Evanston, IL 60201"
    ))
    p4_id = p4["id"]
    store["patients"][p4_id]["insurance_status"] = "uninsured"

    # Create claims
    c1 = create_claim(store, ClaimCreate(
        patient_id=p1_id,
        service_date=today - timedelta(days=15),
        diagnosis_codes=["J06.9", "R05.9"],
        payer_id="BCBS001",
        payer_name="Blue Cross Blue Shield",
        provider_npi="1234567890",
        provider_name="Dr. Michael Chen",
        facility_npi="0987654321",
        facility_name="Springfield Medical Center",
        notes="Patient presented with upper respiratory symptoms"
    ))
    c1_id = c1["id"]

    create_claim_line_item(store, c1_id, ClaimLineItemCreate(
        cpt_code="99213",
        cpt_description="Office visit, established patient, moderate complexity",
        units=1,
        charge_amount=150.00
    ))
    create_claim_line_item(store, c1_id, ClaimLineItemCreate(
        cpt_code="87880",
        cpt_description="Strep test, rapid",
        units=1,
        charge_amount=45.00
    ))

    store["claims"][c1_id]["status"] = "paid"
    store["claims"][c1_id]["submission_date"] = datetime.utcnow() - timedelta(days=14)
    store["claims"][c1_id]["adjudication_date"] = datetime.utcnow() - timedelta(days=7)
    store["claims"][c1_id]["allowed_amount"] = 175.00
    store["claims"][c1_id]["paid_amount"] = 175.00

    c2 = create_claim(store, ClaimCreate(
        patient_id=p2_id,
        service_date=today - timedelta(days=10),
        diagnosis_codes=["M54.5"],
        payer_id="AETNA001",
        payer_name="Aetna Health",
        provider_npi="1234567890",
        provider_name="Dr. Michael Chen",
        facility_npi="0987654321",
        facility_name="Springfield Medical Center"
    ))
    c2_id = c2["id"]

    create_claim_line_item(store, c2_id, ClaimLineItemCreate(
        cpt_code="99214",
        cpt_description="Office visit, established patient, moderate-high complexity",
        units=1,
        charge_amount=200.00
    ))
    create_claim_line_item(store, c2_id, ClaimLineItemCreate(
        cpt_code="72148",
        cpt_description="MRI lumbar spine without contrast",
        units=1,
        charge_amount=1200.00
    ))

    store["claims"][c2_id]["status"] = "submitted"
    store["claims"][c2_id]["submission_date"] = datetime.utcnow() - timedelta(days=9)

    c3 = create_claim(store, ClaimCreate(
        patient_id=p3_id,
        service_date=today - timedelta(days=30),
        diagnosis_codes=["E11.9", "I10"],
        payer_id="UHC001",
        payer_name="United Healthcare",
        provider_npi="2345678901",
        provider_name="Dr. Emily Rodriguez",
        facility_npi="0987654321",
        facility_name="Springfield Medical Center"
    ))
    c3_id = c3["id"]

    create_claim_line_item(store, c3_id, ClaimLineItemCreate(
        cpt_code="99215",
        cpt_description="Office visit, established patient, high complexity",
        units=1,
        charge_amount=250.00
    ))
    create_claim_line_item(store, c3_id, ClaimLineItemCreate(
        cpt_code="80053",
        cpt_description="Comprehensive metabolic panel",
        units=1,
        charge_amount=85.00
    ))
    create_claim_line_item(store, c3_id, ClaimLineItemCreate(
        cpt_code="83036",
        cpt_description="Hemoglobin A1c",
        units=1,
        charge_amount=55.00
    ))

    store["claims"][c3_id]["status"] = "denied"
    store["claims"][c3_id]["submission_date"] = datetime.utcnow() - timedelta(days=29)
    store["claims"][c3_id]["adjudication_date"] = datetime.utcnow() - timedelta(days=20)

    c4 = create_claim(store, ClaimCreate(
        patient_id=p1_id,
        service_date=today - timedelta(days=5),
        diagnosis_codes=["Z00.00"],
        payer_id="BCBS001",
        payer_name="Blue Cross Blue Shield",
        provider_npi="1234567890",
        provider_name="Dr. Michael Chen",
        facility_npi="0987654321",
        facility_name="Springfield Medical Center",
        notes="Annual wellness visit"
    ))
    c4_id = c4["id"]

    create_claim_line_item(store, c4_id, ClaimLineItemCreate(
        cpt_code="99395",
        cpt_description="Preventive visit, 18-39 years",
        units=1,
        charge_amount=275.00
    ))

    # Create payments
    create_payment(store, PaymentCreate(
        claim_id=c1_id,
        payment_date=today - timedelta(days=7),
        amount=175.00,
        check_number="CHK-12345",
        payer_id="BCBS001",
        payer_name="Blue Cross Blue Shield",
        payment_method="check",
        notes="Payment received in full"
    ))

    # Create denials
    create_denial(store, c3_id, "CO-4", "pre_auth_required",
                  "Prior authorization required for comprehensive visit with labs",
                  390.00)

    create_denial(store, c2_id, "CO-11", "not_covered",
                  "MRI not covered under current plan",
                  1200.00)