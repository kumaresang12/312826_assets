import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    PatientCreate, PatientUpdate,
    InsurancePayerCreate, InsurancePayerUpdate,
    ClaimCreate, ClaimUpdate,
    ClaimLineItemCreate, ClaimLineItemUpdate,
    PaymentCreate, PaymentUpdate
)

PATIENTS = "patients"
INSURANCE_PAYERS = "insurance_payers"
CLAIMS = "claims"
CLAIM_LINE_ITEMS = "claim_line_items"
CLAIM_SUBMISSIONS = "claim_submissions"
PAYMENTS = "payments"


def _next_mrn(store: dict[str, Any]) -> str:
    count = len(store[PATIENTS])
    return f"MRN-{count + 1:06d}"


def _next_claim_number(store: dict[str, Any]) -> str:
    today = date.today()
    date_str = today.strftime("%Y%m%d")
    count = len(store[CLAIMS]) + 1
    return f"CLM-{date_str}-{count:04d}"


def _get_payer_name(store: dict[str, Any], payer_id: Optional[str]) -> Optional[str]:
    if not payer_id:
        return None
    payer = store[INSURANCE_PAYERS].get(payer_id)
    return payer["name"] if payer else None


def _get_patient_name(store: dict[str, Any], patient_id: str) -> Optional[str]:
    patient = store[PATIENTS].get(patient_id)
    if patient:
        return f"{patient['first_name']} {patient['last_name']}"
    return None


def _recalculate_claim_billed_amount(store: dict[str, Any], claim_id: str) -> None:
    line_items = [li for li in store[CLAIM_LINE_ITEMS].values() if li["claim_id"] == claim_id]
    total = sum(li["total_charge"] for li in line_items)
    if claim_id in store[CLAIMS]:
        store[CLAIMS][claim_id]["billed_amount"] = total
        store[CLAIMS][claim_id]["updated_at"] = datetime.utcnow()


def _recalculate_claim_paid_amount(store: dict[str, Any], claim_id: str) -> None:
    payments = [p for p in store[PAYMENTS].values() if p["claim_id"] == claim_id]
    total_paid = sum(p["amount"] for p in payments)
    if claim_id in store[CLAIMS]:
        claim = store[CLAIMS][claim_id]
        claim["paid_amount"] = total_paid
        claim["updated_at"] = datetime.utcnow()
        if total_paid >= claim["billed_amount"] and claim["billed_amount"] > 0:
            claim["status"] = "paid"


# Patient functions
def create_patient(store: dict[str, Any], data: PatientCreate) -> dict:
    if data.insurance_payer_id:
        if data.insurance_payer_id not in store[INSURANCE_PAYERS]:
            return {"error": "Insurance payer not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    insurance_status = "pending" if data.insurance_payer_id else "uninsured"
    
    record = {
        "id": record_id,
        "mrn": _next_mrn(store),
        **data.model_dump(),
        "insurance_status": insurance_status,
        "insurance_payer_name": _get_payer_name(store, data.insurance_payer_id),
        "eligibility_verified_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[PATIENTS][record_id] = record
    return record


def list_patients(store: dict[str, Any], search: str = None, insurance_status: str = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[PATIENTS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("first_name", "").lower() or
                 search_lower in i.get("last_name", "").lower() or
                 search_lower in i.get("mrn", "").lower()]
    
    if insurance_status:
        items = [i for i in items if i.get("insurance_status") == insurance_status]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def get_patient(store: dict[str, Any], patient_id: str) -> Optional[dict]:
    patient = store[PATIENTS].get(patient_id)
    if patient:
        patient["insurance_payer_name"] = _get_payer_name(store, patient.get("insurance_payer_id"))
    return patient


def update_patient(store: dict[str, Any], patient_id: str, data: PatientUpdate) -> Optional[dict]:
    record = store[PATIENTS].get(patient_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "insurance_payer_id" in update_data:
        new_payer_id = update_data["insurance_payer_id"]
        if new_payer_id and new_payer_id not in store[INSURANCE_PAYERS]:
            return {"error": "Insurance payer not found"}
        if new_payer_id != record.get("insurance_payer_id"):
            record["insurance_status"] = "pending" if new_payer_id else "uninsured"
            record["eligibility_verified_at"] = None
    
    for field, value in update_data.items():
        record[field] = value
    
    record["insurance_payer_name"] = _get_payer_name(store, record.get("insurance_payer_id"))
    record["updated_at"] = datetime.utcnow()
    return record


def delete_patient(store: dict[str, Any], patient_id: str) -> Optional[bool]:
    if patient_id not in store[PATIENTS]:
        return None
    
    has_claims = any(c["patient_id"] == patient_id for c in store[CLAIMS].values())
    if has_claims:
        return {"error": "Cannot delete patient with associated claims"}
    
    del store[PATIENTS][patient_id]
    return True


def verify_patient_eligibility(store: dict[str, Any], patient_id: str) -> dict:
    patient = store[PATIENTS].get(patient_id)
    if not patient:
        return {"error": "Patient not found"}
    
    if not patient.get("insurance_payer_id"):
        return {"error": "Patient has no insurance payer assigned"}
    
    now = datetime.utcnow()
    patient["insurance_status"] = "verified"
    patient["eligibility_verified_at"] = now
    patient["updated_at"] = now
    
    return {
        "patient_id": patient_id,
        "is_eligible": True,
        "coverage_status": "active",
        "coverage_start_date": (date.today() - timedelta(days=180)),
        "coverage_end_date": None,
        "copay_amount": 25.00,
        "deductible_remaining": 500.00,
        "out_of_pocket_max_remaining": 3500.00,
        "verification_timestamp": now,
        "payer_response_code": "AAA"
    }


# Insurance Payer functions
def create_insurance_payer(store: dict[str, Any], data: InsurancePayerCreate) -> dict:
    existing = [p for p in store[INSURANCE_PAYERS].values() if p["payer_id_code"] == data.payer_id_code]
    if existing:
        return {"error": "Payer ID code already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[INSURANCE_PAYERS][record_id] = record
    return record


def list_insurance_payers(store: dict[str, Any], search: str = None, payer_type: str = None,
                          is_active: bool = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[INSURANCE_PAYERS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if payer_type:
        items = [i for i in items if i.get("payer_type") == payer_type]
    
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    items.sort(key=lambda i: i.get("name", ""))
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def get_insurance_payer(store: dict[str, Any], payer_id: str) -> Optional[dict]:
    return store[INSURANCE_PAYERS].get(payer_id)


def update_insurance_payer(store: dict[str, Any], payer_id: str, data: InsurancePayerUpdate) -> Optional[dict]:
    record = store[INSURANCE_PAYERS].get(payer_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_insurance_payer(store: dict[str, Any], payer_id: str) -> Optional[bool]:
    if payer_id not in store[INSURANCE_PAYERS]:
        return None
    
    has_claims = any(c["payer_id"] == payer_id for c in store[CLAIMS].values())
    has_patients = any(p.get("insurance_payer_id") == payer_id for p in store[PATIENTS].values())
    
    if has_claims or has_patients:
        return {"error": "Cannot delete payer with associated claims or patients"}
    
    del store[INSURANCE_PAYERS][payer_id]
    return True


# Claim functions
def create_claim(store: dict[str, Any], data: ClaimCreate) -> dict:
    if data.patient_id not in store[PATIENTS]:
        return {"error": "Patient not found"}
    if data.payer_id not in store[INSURANCE_PAYERS]:
        return {"error": "Insurance payer not found"}
    
    patient = store[PATIENTS][data.patient_id]
    payer = store[INSURANCE_PAYERS][data.payer_id]
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "claim_number": _next_claim_number(store),
        **data.model_dump(),
        "patient_name": f"{patient['first_name']} {patient['last_name']}",
        "payer_name": payer["name"],
        "billed_amount": 0.0,
        "allowed_amount": None,
        "paid_amount": 0.0,
        "patient_responsibility": 0.0,
        "status": "draft",
        "submitted_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[CLAIMS][record_id] = record
    return record


def list_claims(store: dict[str, Any], search: str = None, status: str = None,
                patient_id: str = None, payer_id: str = None,
                date_from: str = None, date_to: str = None,
                sort_by: str = "created_at", order: str = "desc",
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[CLAIMS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("claim_number", "").lower() or
                 search_lower in str(i.get("patient_name", "")).lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if patient_id:
        items = [i for i in items if i.get("patient_id") == patient_id]
    
    if payer_id:
        items = [i for i in items if i.get("payer_id") == payer_id]
    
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
        "page_size": page_size
    }


def get_claim(store: dict[str, Any], claim_id: str) -> Optional[dict]:
    return store[CLAIMS].get(claim_id)


def get_claim_detail(store: dict[str, Any], claim_id: str) -> Optional[dict]:
    claim = store[CLAIMS].get(claim_id)
    if not claim:
        return None
    
    patient = store[PATIENTS].get(claim["patient_id"])
    
    line_items = [li for li in store[CLAIM_LINE_ITEMS].values() if li["claim_id"] == claim_id]
    line_items.sort(key=lambda li: li["line_number"])
    
    submissions = [s for s in store[CLAIM_SUBMISSIONS].values() if s["claim_id"] == claim_id]
    submissions.sort(key=lambda s: s["submitted_at"], reverse=True)
    
    payments = [p for p in store[PAYMENTS].values() if p["claim_id"] == claim_id]
    for p in payments:
        p["claim_number"] = claim["claim_number"]
        p["patient_name"] = claim["patient_name"]
        p["payer_name"] = _get_payer_name(store, p.get("payer_id"))
    
    return {
        **claim,
        "patient_dob": patient["date_of_birth"] if patient else None,
        "patient_insurance_member_id": patient.get("insurance_member_id") if patient else None,
        "line_items": line_items,
        "submission_history": submissions,
        "payments": payments
    }


def update_claim(store: dict[str, Any], claim_id: str, data: ClaimUpdate) -> Optional[dict]:
    record = store[CLAIMS].get(claim_id)
    if not record:
        return None
    
    if record["status"] != "draft":
        return {"error": "Only draft claims can be updated"}
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_claim(store: dict[str, Any], claim_id: str) -> Optional[bool]:
    if claim_id not in store[CLAIMS]:
        return None
    
    if store[CLAIMS][claim_id]["status"] != "draft":
        return {"error": "Only draft claims can be deleted"}
    
    line_item_ids = [li["id"] for li in store[CLAIM_LINE_ITEMS].values() if li["claim_id"] == claim_id]
    for li_id in line_item_ids:
        del store[CLAIM_LINE_ITEMS][li_id]
    
    del store[CLAIMS][claim_id]
    return True


def submit_claim(store: dict[str, Any], claim_id: str) -> dict:
    claim = store[CLAIMS].get(claim_id)
    if not claim:
        return {"error": "Claim not found"}
    
    if claim["status"] != "draft":
        return {"error": "Only draft claims can be submitted"}
    
    line_items = [li for li in store[CLAIM_LINE_ITEMS].values() if li["claim_id"] == claim_id]
    if not line_items:
        return {"error": "Claim must have at least one line item"}
    
    now = datetime.utcnow()
    submission_id = str(uuid.uuid4())
    submission = {
        "id": submission_id,
        "claim_id": claim_id,
        "submission_type": "original",
        "clearinghouse": "Change Healthcare",
        "tracking_number": f"TRK-{uuid.uuid4().hex[:8].upper()}",
        "status": "pending",
        "rejection_reason": None,
        "submitted_at": now,
        "acknowledged_at": None
    }
    store[CLAIM_SUBMISSIONS][submission_id] = submission
    
    claim["status"] = "submitted"
    claim["submitted_at"] = now
    claim["updated_at"] = now
    
    return submission


# Claim Line Item functions
def create_claim_line_item(store: dict[str, Any], claim_id: str, data: ClaimLineItemCreate) -> dict:
    claim = store[CLAIMS].get(claim_id)
    if not claim:
        return {"error": "Claim not found"}
    
    if claim["status"] != "draft":
        return {"error": "Can only add line items to draft claims"}
    
    max_pointer = len(claim.get("diagnosis_codes", []))
    for ptr in data.diagnosis_pointer:
        if ptr > max_pointer:
            return {"error": f"Diagnosis pointer {ptr} exceeds available diagnosis codes"}
    
    existing_lines = [li for li in store[CLAIM_LINE_ITEMS].values() if li["claim_id"] == claim_id]
    line_number = max([li["line_number"] for li in existing_lines], default=0) + 1
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    total_charge = data.units * data.unit_charge
    
    record = {
        "id": record_id,
        "claim_id": claim_id,
        "line_number": line_number,
        **data.model_dump(),
        "total_charge": total_charge,
        "allowed_amount": None,
        "paid_amount": 0.0,
        "denial_code": None,
        "denial_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    store[CLAIM_LINE_ITEMS][record_id] = record
    _recalculate_claim_billed_amount(store, claim_id)
    return record


def list_claim_line_items(store: dict[str, Any], claim_id: str) -> dict:
    if claim_id not in store[CLAIMS]:
        return {"error": "Claim not found"}
    
    items = [li for li in store[CLAIM_LINE_ITEMS].values() if li["claim_id"] == claim_id]
    items.sort(key=lambda li: li["line_number"])
    return {"items": items}


def update_claim_line_item(store: dict[str, Any], claim_id: str, line_item_id: str, data: ClaimLineItemUpdate) -> Optional[dict]:
    claim = store[CLAIMS].get(claim_id)
    if not claim:
        return None
    
    if claim["status"] != "draft":
        return {"error": "Can only update line items on draft claims"}
    
    record = store[CLAIM_LINE_ITEMS].get(line_item_id)
    if not record or record["claim_id"] != claim_id:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "diagnosis_pointer" in update_data:
        max_pointer = len(claim.get("diagnosis_codes", []))
        for ptr in update_data["diagnosis_pointer"]:
            if ptr > max_pointer:
                return {"error": f"Diagnosis pointer {ptr} exceeds available diagnosis codes"}
    
    for field, value in update_data.items():
        record[field] = value
    
    units = record.get("units", 0)
    unit_charge = record.get("unit_charge", 0)
    record["total_charge"] = units * unit_charge
    record["updated_at"] = datetime.utcnow()
    
    _recalculate_claim_billed_amount(store, claim_id)
    return record


def delete_claim_line_item(store: dict[str, Any], claim_id: str, line_item_id: str) -> Optional[bool]:
    claim = store[CLAIMS].get(claim_id)
    if not claim:
        return None
    
    if claim["status"] != "draft":
        return {"error": "Can only delete line items from draft claims"}
    
    record = store[CLAIM_LINE_ITEMS].get(line_item_id)
    if not record or record["claim_id"] != claim_id:
        return None
    
    del store[CLAIM_LINE_ITEMS][line_item_id]
    _recalculate_claim_billed_amount(store, claim_id)
    return True


# Payment functions
def create_payment(store: dict[str, Any], data: PaymentCreate) -> dict:
    claim = store[CLAIMS].get(data.claim_id)
    if not claim:
        return {"error": "Claim not found"}
    
    if data.payer_id and data.payer_id not in store[INSURANCE_PAYERS]:
        return {"error": "Insurance payer not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "claim_number": claim["claim_number"],
        "patient_name": claim["patient_name"],
        "payer_name": _get_payer_name(store, data.payer_id),
        "created_at": now,
        "updated_at": now,
    }
    store[PAYMENTS][record_id] = record
    _recalculate_claim_paid_amount(store, data.claim_id)
    return record


def list_payments(store: dict[str, Any], search: str = None, claim_id: str = None,
                  payer_id: str = None, payment_type: str = None,
                  date_from: str = None, date_to: str = None,
                  sort_by: str = "payment_date", order: str = "desc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[PAYMENTS].values())
    
    for item in items:
        claim = store[CLAIMS].get(item["claim_id"])
        if claim:
            item["claim_number"] = claim["claim_number"]
            item["patient_name"] = claim["patient_name"]
        item["payer_name"] = _get_payer_name(store, item.get("payer_id"))
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in str(i.get("reference_number", "")).lower() or
                 search_lower in str(i.get("check_number", "")).lower()]
    
    if claim_id:
        items = [i for i in items if i.get("claim_id") == claim_id]
    
    if payer_id:
        items = [i for i in items if i.get("payer_id") == payer_id]
    
    if payment_type:
        items = [i for i in items if i.get("payment_type") == payment_type]
    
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
        "page_size": page_size
    }


def get_payment(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    payment = store[PAYMENTS].get(payment_id)
    if payment:
        claim = store[CLAIMS].get(payment["claim_id"])
        if claim:
            payment["claim_number"] = claim["claim_number"]
            payment["patient_name"] = claim["patient_name"]
        payment["payer_name"] = _get_payer_name(store, payment.get("payer_id"))
    return payment


def update_payment(store: dict[str, Any], payment_id: str, data: PaymentUpdate) -> Optional[dict]:
    record = store[PAYMENTS].get(payment_id)
    if not record:
        return None
    
    old_claim_id = record["claim_id"]
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    claim = store[CLAIMS].get(record["claim_id"])
    if claim:
        record["claim_number"] = claim["claim_number"]
        record["patient_name"] = claim["patient_name"]
    record["payer_name"] = _get_payer_name(store, record.get("payer_id"))
    
    _recalculate_claim_paid_amount(store, old_claim_id)
    return record


def delete_payment(store: dict[str, Any], payment_id: str) -> bool:
    if payment_id not in store[PAYMENTS]:
        return False
    
    claim_id = store[PAYMENTS][payment_id]["claim_id"]
    del store[PAYMENTS][payment_id]
    _recalculate_claim_paid_amount(store, claim_id)
    
    claim = store[CLAIMS].get(claim_id)
    if claim and claim["status"] == "paid" and claim["paid_amount"] < claim["billed_amount"]:
        claim["status"] = "submitted"
    
    return True


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any], date_from: str = None, date_to: str = None) -> dict:
    claims = list(store[CLAIMS].values())
    
    if date_from:
        try:
            from_date = date.fromisoformat(date_from)
            claims = [c for c in claims if c.get("service_date") and c["service_date"] >= from_date]
        except ValueError:
            pass
    
    if date_to:
        try:
            to_date = date.fromisoformat(date_to)
            claims = [c for c in claims if c.get("service_date") and c["service_date"] <= to_date]
        except ValueError:
            pass
    
    total_claims = len(claims)
    pending_claims = len([c for c in claims if c["status"] in ["draft", "submitted"]])
    denied_claims = len([c for c in claims if c["status"] == "denied"])
    
    total_billed = sum(c.get("billed_amount", 0) for c in claims)
    total_collected = sum(c.get("paid_amount", 0) for c in claims)
    
    collection_rate = (total_collected / total_billed * 100) if total_billed > 0 else 0
    denial_rate = (denied_claims / total_claims * 100) if total_claims > 0 else 0
    
    paid_claims = [c for c in claims if c["status"] == "paid" and c.get("submitted_at")]
    if paid_claims:
        total_days = 0
        for c in paid_claims:
            payments = [p for p in store[PAYMENTS].values() if p["claim_id"] == c["id"]]
            if payments:
                first_payment_date = min(p["payment_date"] for p in payments)
                submitted_date = c["submitted_at"].date() if isinstance(c["submitted_at"], datetime) else c["submitted_at"]
                days = (first_payment_date - submitted_date).days
                total_days += max(0, days)
        average_days_to_payment = total_days / len(paid_claims) if paid_claims else 0
    else:
        average_days_to_payment = 0
    
    return {
        "total_claims": total_claims,
        "pending_claims": pending_claims,
        "total_billed": round(total_billed, 2),
        "total_collected": round(total_collected, 2),
        "collection_rate": round(collection_rate, 2),
        "denied_claims": denied_claims,
        "denial_rate": round(denial_rate, 2),
        "average_days_to_payment": round(average_days_to_payment, 2)
    }


def get_claims_by_status(store: dict[str, Any], date_from: str = None, date_to: str = None) -> dict:
    claims = list(store[CLAIMS].values())
    
    if date_from:
        try:
            from_date = date.fromisoformat(date_from)
            claims = [c for c in claims if c.get("service_date") and c["service_date"] >= from_date]
        except ValueError:
            pass
    
    if date_to:
        try:
            to_date = date.fromisoformat(date_to)
            claims = [c for c in claims if c.get("service_date") and c["service_date"] <= to_date]
        except ValueError:
            pass
    
    by_status = {}
    for claim in claims:
        status = claim.get("status", "unknown")
        if status not in by_status:
            by_status[status] = {"count": 0, "total_amount": 0}
        by_status[status]["count"] += 1
        by_status[status]["total_amount"] += claim.get("billed_amount", 0)
    
    items = [
        {"status": status, "count": data["count"], "total_amount": round(data["total_amount"], 2)}
        for status, data in by_status.items()
    ]
    
    return {"items": items}


def get_recent_claims(store: dict[str, Any], limit: int = 5) -> dict:
    claims = list(store[CLAIMS].values())
    claims.sort(key=lambda c: c.get("created_at") or datetime.min, reverse=True)
    return {"items": claims[:limit]}


# Seed data
def seed_data() -> None:
    from src.database import get_store
    store = get_store()
    
    if store[PATIENTS]:
        return
    
    # Create insurance payers
    payer1_data = InsurancePayerCreate(
        name="Blue Cross Blue Shield",
        payer_id_code="BCBS001",
        payer_type="commercial",
        address="225 North Michigan Ave, Chicago, IL 60601",
        phone="1-800-262-2583",
        claims_submission_address="PO Box 660044, Dallas, TX 75266",
        electronic_payer_id="00070",
        is_active=True
    )
    payer1 = create_insurance_payer(store, payer1_data)
    
    payer2_data = InsurancePayerCreate(
        name="Medicare",
        payer_id_code="CMS001",
        payer_type="medicare",
        address="7500 Security Blvd, Baltimore, MD 21244",
        phone="1-800-633-4227",
        claims_submission_address="Medicare Claims, PO Box 100",
        electronic_payer_id="00882",
        is_active=True
    )
    payer2 = create_insurance_payer(store, payer2_data)
    
    payer3_data = InsurancePayerCreate(
        name="Aetna",
        payer_id_code="AETNA01",
        payer_type="commercial",
        address="151 Farmington Ave, Hartford, CT 06156",
        phone="1-800-872-3862",
        claims_submission_address="PO Box 981106, El Paso, TX 79998",
        electronic_payer_id="00060",
        is_active=True
    )
    payer3 = create_insurance_payer(store, payer3_data)
    
    # Create patients
    patient1_data = PatientCreate(
        first_name="John",
        last_name="Smith",
        date_of_birth=date(1965, 3, 15),
        gender="male",
        ssn_last_four="1234",
        phone="555-123-4567",
        email="john.smith@email.com",
        address="123 Main Street, Springfield, IL 62701",
        insurance_member_id="XYZ123456789",
        insurance_group_number="GRP001",
        insurance_payer_id=payer1["id"]
    )
    patient1 = create_patient(store, patient1_data)
    
    patient2_data = PatientCreate(
        first_name="Mary",
        last_name="Johnson",
        date_of_birth=date(1948, 7, 22),
        gender="female",
        ssn_last_four="5678",
        phone="555-234-5678",
        email="mary.johnson@email.com",
        address="456 Oak Avenue, Chicago, IL 60614",
        insurance_member_id="1EG4-TE5-MK72",
        insurance_group_number=None,
        insurance_payer_id=payer2["id"]
    )
    patient2 = create_patient(store, patient2_data)
    
    patient3_data = PatientCreate(
        first_name="Robert",
        last_name="Williams",
        date_of_birth=date(1980, 11, 8),
        gender="male",
        ssn_last_four="9012",
        phone="555-345-6789",
        email="robert.williams@email.com",
        address="789 Elm Street, Naperville, IL 60540",
        insurance_member_id="W203847561",
        insurance_group_number="GRP-TECH",
        insurance_payer_id=payer3["id"]
    )
    patient3 = create_patient(store, patient3_data)
    
    # Create claims
    claim1_data = ClaimCreate(
        patient_id=patient1["id"],
        payer_id=payer1["id"],
        service_date=date.today() - timedelta(days=14),
        place_of_service="11",
        diagnosis_codes=["J06.9", "R05.9"],
        rendering_provider_npi="1234567890",
        notes="Annual wellness visit with respiratory symptoms"
    )
    claim1 = create_claim(store, claim1_data)
    
    line1_data = ClaimLineItemCreate(
        cpt_code="99213",
        modifier_codes=["25"],
        description="Office visit, established patient",
        units=1.0,
        unit_charge=125.00,
        diagnosis_pointer=[1, 2]
    )
    create_claim_line_item(store, claim1["id"], line1_data)
    
    line2_data = ClaimLineItemCreate(
        cpt_code="87880",
        description="Strep test, rapid",
        units=1.0,
        unit_charge=35.00,
        diagnosis_pointer=[2]
    )
    create_claim_line_item(store, claim1["id"], line2_data)
    
    submit_claim(store, claim1["id"])
    
    claim2_data = ClaimCreate(
        patient_id=patient2["id"],
        payer_id=payer2["id"],
        service_date=date.today() - timedelta(days=7),
        place_of_service="11",
        diagnosis_codes=["I10", "E11.9"],
        rendering_provider_npi="1234567890",
        notes="Chronic condition management"
    )
    claim2 = create_claim(store, claim2_data)
    
    line3_data = ClaimLineItemCreate(
        cpt_code="99214",
        description="Office visit, established patient, moderate complexity",
        units=1.0,
        unit_charge=175.00,
        diagnosis_pointer=[1, 2]
    )
    create_claim_line_item(store, claim2["id"], line3_data)
    
    line4_data = ClaimLineItemCreate(
        cpt_code="82947",
        description="Glucose test",
        units=1.0,
        unit_charge=25.00,
        diagnosis_pointer=[2]
    )
    create_claim_line_item(store, claim2["id"], line4_data)
    
    submit_claim(store, claim2["id"])
    
    payment1_data = PaymentCreate(
        claim_id=claim2["id"],
        amount=160.00,
        payment_date=date.today() - timedelta(days=2),
        payment_type="insurance",
        payment_method="eft",
        reference_number="EFT-2024-001234",
        payer_id=payer2["id"],
        notes="Medicare payment for claim"
    )
    create_payment(store, payment1_data)
    
    claim3_data = ClaimCreate(
        patient_id=patient3["id"],
        payer_id=payer3["id"],
        service_date=date.today() - timedelta(days=3),
        place_of_service="11",
        diagnosis_codes=["M54.5"],
        rendering_provider_npi="1234567890",
        notes="Lower back pain evaluation"
    )
    claim3 = create_claim(store, claim3_data)
    
    line5_data = ClaimLineItemCreate(
        cpt_code="99213",
        description="Office visit, established patient",
        units=1.0,
        unit_charge=125.00,
        diagnosis_pointer=[1]
    )
    create_claim_line_item(store, claim3["id"], line5_data)
    
    claim4_data = ClaimCreate(
        patient_id=patient1["id"],
        payer_id=payer1["id"],
        service_date=date.today() - timedelta(days=30),
        place_of_service="11",
        diagnosis_codes=["Z00.00"],
        rendering_provider_npi="1234567890",
        notes="Annual physical exam"
    )
    claim4 = create_claim(store, claim4_data)
    
    line6_data = ClaimLineItemCreate(
        cpt_code="99395",
        description="Preventive visit, 18-39 years",
        units=1.0,
        unit_charge=250.00,
        diagnosis_pointer=[1]
    )
    create_claim_line_item(store, claim4["id"], line6_data)
    
    submit_claim(store, claim4["id"])
    
    payment2_data = PaymentCreate(
        claim_id=claim4["id"],
        amount=250.00,
        payment_date=date.today() - timedelta(days=10),
        payment_type="insurance",
        payment_method="eft",
        reference_number="EFT-2024-000987",
        payer_id=payer1["id"],
        notes="BCBS payment - preventive care 100% covered"
    )
    create_payment(store, payment2_data)