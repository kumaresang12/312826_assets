import uuid
import hashlib
import random
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    LoanApplicationCreate, LoanApplicationUpdate,
    DocumentCreate, RiskAssessmentCreate, ManualReviewCreate,
    ApprovalDecision, EscalationRequest, AppealRequest,
    DisbursementCreate, ReversalRequest,
    PaymentCreate, PrepaymentRequest, ReminderCreate,
    UserCreate, UserUpdate
)


def _hash_value(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()


def _mask_pan(pan: str) -> str:
    if len(pan) >= 4:
        return "XXXXXX" + pan[-4:]
    return "XXXXXXXXXX"


def _mask_aadhaar(aadhaar: str) -> str:
    if len(aadhaar) >= 4:
        return "XXXXXXXX" + aadhaar[-4:]
    return "XXXXXXXXXXXX"


def _mask_account(account: str) -> str:
    if len(account) >= 4:
        return "X" * (len(account) - 4) + account[-4:]
    return "XXXX"


def _generate_application_number(store: dict[str, Any]) -> str:
    count = len(store["applications"]) + 1
    return f"APP-{datetime.utcnow().strftime('%Y%m%d')}-{count:04d}"


def _generate_loan_number(store: dict[str, Any]) -> str:
    count = len(store["loans"]) + 1
    return f"LN-{datetime.utcnow().strftime('%Y%m%d')}-{count:04d}"


def _generate_disbursement_reference(store: dict[str, Any]) -> str:
    count = len(store["disbursements"]) + 1
    return f"DIS-{datetime.utcnow().strftime('%Y%m%d')}-{count:04d}"


def _generate_payment_reference(store: dict[str, Any]) -> str:
    count = len(store["payments"]) + 1
    return f"PAY-{datetime.utcnow().strftime('%Y%m%d')}-{count:04d}"


def _calculate_emi(principal: float, annual_rate: float, tenure_months: int) -> float:
    if annual_rate == 0:
        return principal / tenure_months
    monthly_rate = annual_rate / 12 / 100
    emi = principal * monthly_rate * ((1 + monthly_rate) ** tenure_months) / (((1 + monthly_rate) ** tenure_months) - 1)
    return round(emi, 2)


def _get_interest_rate_by_grade(grade: str) -> float:
    rates = {"A": 12.0, "B": 14.0, "C": 16.0, "D": 18.0, "E": 20.0, "F": 24.0}
    return rates.get(grade, 18.0)


def _get_sla_hours_by_level(level: str) -> int:
    sla = {"auto": 1, "manager": 24, "director": 48, "committee": 72}
    return sla.get(level, 24)


# ============= Application Functions =============
def create_application(store: dict[str, Any], data: LoanApplicationCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    status = "draft" if data.is_draft else "submitted"
    submitted_at = None if data.is_draft else now
    
    record = {
        "id": record_id,
        "application_number": _generate_application_number(store),
        "applicant_name": data.applicant_name,
        "pan_number": data.pan_number,
        "pan_number_hash": _hash_value(data.pan_number),
        "pan_number_masked": _mask_pan(data.pan_number),
        "aadhaar_number": data.aadhaar_number,
        "aadhaar_number_hash": _hash_value(data.aadhaar_number),
        "aadhaar_number_masked": _mask_aadhaar(data.aadhaar_number),
        "mobile_number": data.mobile_number,
        "mobile_number_hash": _hash_value(data.mobile_number),
        "email": data.email,
        "date_of_birth": data.date_of_birth,
        "gender": data.gender,
        "marital_status": data.marital_status,
        "current_address": data.current_address,
        "current_city": data.current_city,
        "current_state": data.current_state,
        "current_pincode": data.current_pincode,
        "permanent_address": data.permanent_address,
        "permanent_city": data.permanent_city,
        "permanent_state": data.permanent_state,
        "permanent_pincode": data.permanent_pincode,
        "employment_type": data.employment_type,
        "employer_name": data.employer_name,
        "designation": data.designation,
        "work_experience_years": data.work_experience_years,
        "monthly_income": data.monthly_income,
        "other_income": data.other_income or 0,
        "existing_emi_amount": data.existing_emi_amount or 0,
        "requested_amount": data.requested_amount,
        "approved_amount": None,
        "tenure_months": data.tenure_months,
        "interest_rate": None,
        "emi_amount": None,
        "loan_purpose": data.loan_purpose,
        "channel": data.channel,
        "status": status,
        "bank_name": data.bank_name,
        "bank_account_number": data.bank_account_number,
        "bank_account_number_masked": _mask_account(data.bank_account_number) if data.bank_account_number else None,
        "ifsc_code": data.ifsc_code,
        "rejection_reason": None,
        "submitted_at": submitted_at,
        "created_at": now,
        "updated_at": now,
    }
    store["applications"][record_id] = record
    _create_audit_log(store, "application", record_id, "create", f"Application {record['application_number']} created")
    return record


def get_applications(store: dict[str, Any], status: str = None, channel: str = None,
                     applicant_name: str = None, pan_number: str = None,
                     date_from: date = None, date_to: date = None,
                     sort_by: str = "created_at", order: str = "desc",
                     page: int = 1, page_size: int = 20) -> dict:
    items = list(store["applications"].values())
    
    if status:
        items = [i for i in items if i.get("status") == status]
    if channel:
        items = [i for i in items if i.get("channel") == channel]
    if applicant_name:
        items = [i for i in items if applicant_name.lower() in i.get("applicant_name", "").lower()]
    if pan_number:
        pan_hash = _hash_value(pan_number)
        items = [i for i in items if i.get("pan_number_hash") == pan_hash]
    if date_from:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() >= date_from]
    if date_to:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() <= date_to]
    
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    return store["applications"].get(application_id)


def update_application(store: dict[str, Any], application_id: str, data: LoanApplicationUpdate):
    record = store["applications"].get(application_id)
    if not record:
        return None
    if record.get("status") != "draft":
        return "not_draft"
    
    old_values = dict(record)
    for field, value in data.model_dump(exclude_unset=True).items():
        if field == "bank_account_number" and value:
            record["bank_account_number"] = value
            record["bank_account_number_masked"] = _mask_account(value)
        else:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    _create_audit_log(store, "application", application_id, "update", 
                      f"Application {record['application_number']} updated", old_values=old_values, new_values=dict(record))
    return record


def delete_application(store: dict[str, Any], application_id: str):
    record = store["applications"].get(application_id)
    if not record:
        return None
    if record.get("status") != "draft":
        return "not_draft"
    
    # Delete associated documents
    doc_ids = [d["id"] for d in store["documents"].values() if d.get("application_id") == application_id]
    for doc_id in doc_ids:
        del store["documents"][doc_id]
    
    del store["applications"][application_id]
    _create_audit_log(store, "application", application_id, "delete", f"Application deleted")
    return True


def submit_application(store: dict[str, Any], application_id: str):
    record = store["applications"].get(application_id)
    if not record:
        return None
    if record.get("status") != "draft":
        return "not_draft"
    
    record["status"] = "submitted"
    record["submitted_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    
    _create_audit_log(store, "application", application_id, "submit", f"Application {record['application_number']} submitted")
    return record


# ============= Document Functions =============
def create_document(store: dict[str, Any], application_id: str, data: DocumentCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "application_id": application_id,
        "document_type": data.document_type,
        "file_name": data.file_name,
        "file_url": data.file_url,
        "file_size": data.file_size,
        "mime_type": data.mime_type,
        "verification_status": "pending",
        "verification_notes": None,
        "uploaded_at": now,
        "created_at": now,
    }
    store["documents"][record_id] = record
    return record


def get_application_documents(store: dict[str, Any], application_id: str) -> dict:
    items = [d for d in store["documents"].values() if d.get("application_id") == application_id]
    return {"items": items}


def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    return store["documents"].get(document_id)


def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store["documents"]:
        return False
    del store["documents"][document_id]
    return True


# ============= Risk Assessment Functions =============
def create_risk_assessment(store: dict[str, Any], data: RiskAssessmentCreate):
    app = store["applications"].get(data.application_id)
    if not app or app.get("status") != "submitted":
        return "invalid_status"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Mock credit score (simulated Equifax call)
    credit_score = random.randint(550, 850)
    
    # Calculate DTI ratio
    monthly_income = app.get("monthly_income", 1)
    existing_emi = app.get("existing_emi_amount", 0)
    requested_amount = app.get("requested_amount", 0)
    tenure = app.get("tenure_months", 12)
    estimated_emi = _calculate_emi(requested_amount, 15.0, tenure)
    dti_ratio = round(((existing_emi + estimated_emi) / monthly_income) * 100, 2) if monthly_income > 0 else 100
    
    # Employment stability score
    work_exp = app.get("work_experience_years", 0) or 0
    emp_stability = min(100, work_exp * 10)
    
    # Fraud detection (mock)
    fraud_flags = []
    fraud_score = random.randint(0, 30)
    
    # Duplicate detection
    is_duplicate = False
    duplicate_ids = []
    pan_hash = app.get("pan_number_hash")
    aadhaar_hash = app.get("aadhaar_number_hash")
    cutoff = now - timedelta(days=90)
    
    for other_id, other_app in store["applications"].items():
        if other_id != data.application_id:
            if other_app.get("created_at", now) >= cutoff:
                if other_app.get("status") not in ["rejected", "closed"]:
                    if other_app.get("pan_number_hash") == pan_hash or other_app.get("aadhaar_number_hash") == aadhaar_hash:
                        is_duplicate = True
                        duplicate_ids.append(other_id)
    
    # Calculate risk score
    risk_score = int(
        (credit_score / 900) * 400 +
        max(0, (100 - dti_ratio)) * 2.5 +
        emp_stability * 2 +
        (100 - fraud_score) * 1.5
    )
    risk_score = min(1000, max(0, risk_score))
    
    # Determine risk grade
    if risk_score >= 900:
        risk_grade = "A"
    elif risk_score >= 750:
        risk_grade = "B"
    elif risk_score >= 600:
        risk_grade = "C"
    elif risk_score >= 450:
        risk_grade = "D"
    elif risk_score >= 300:
        risk_grade = "E"
    else:
        risk_grade = "F"
    
    # Check if manual review required
    manual_review_required = credit_score < 600 or fraud_score > 50 or is_duplicate
    manual_review_reason = None
    if credit_score < 600:
        manual_review_reason = "Low credit score"
    elif fraud_score > 50:
        manual_review_reason = "High fraud score"
    elif is_duplicate:
        manual_review_reason = "Duplicate application detected"
    
    assessment_status = "manual_review" if manual_review_required else "completed"
    
    record = {
        "id": record_id,
        "application_id": data.application_id,
        "credit_score": credit_score,
        "credit_score_source": "equifax",
        "credit_report_id": f"EQ-{uuid.uuid4().hex[:8].upper()}",
        "risk_score": risk_score,
        "risk_grade": risk_grade,
        "debt_to_income_ratio": dti_ratio,
        "employment_stability_score": emp_stability,
        "fraud_flags": fraud_flags,
        "fraud_score": fraud_score,
        "is_duplicate": is_duplicate,
        "duplicate_application_ids": duplicate_ids,
        "income_verified": random.choice([True, False]),
        "employment_verified": random.choice([True, False]),
        "assessment_status": assessment_status,
        "manual_review_required": manual_review_required,
        "manual_review_reason": manual_review_reason,
        "reviewed_by": None,
        "reviewer_notes": None,
        "assessed_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store["risk_assessments"][record_id] = record
    
    # Update application status
    app["status"] = "under_review"
    app["updated_at"] = now
    
    # If auto-approved, create approval
    if not manual_review_required and risk_grade != "F":
        _create_approval(store, data.application_id, record_id, "auto")
    
    return record


def get_risk_assessments(store: dict[str, Any], application_id: str = None, risk_grade: str = None,
                         fraud_flag: bool = None, date_from: date = None, date_to: date = None,
                         sort_by: str = "created_at", order: str = "desc",
                         page: int = 1, page_size: int = 20) -> dict:
    items = list(store["risk_assessments"].values())
    
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    if risk_grade:
        items = [i for i in items if i.get("risk_grade") == risk_grade]
    if fraud_flag is not None:
        items = [i for i in items if (i.get("fraud_score", 0) > 50) == fraud_flag]
    if date_from:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() >= date_from]
    if date_to:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() <= date_to]
    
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_risk_assessment(store: dict[str, Any], assessment_id: str) -> Optional[dict]:
    return store["risk_assessments"].get(assessment_id)


def submit_manual_review(store: dict[str, Any], assessment_id: str, data: ManualReviewCreate):
    record = store["risk_assessments"].get(assessment_id)
    if not record:
        return None
    if record.get("assessment_status") != "manual_review":
        return "invalid_status"
    
    now = datetime.utcnow()
    record["reviewer_notes"] = data.reviewer_notes
    record["reviewed_by"] = str(uuid.uuid4())  # Mock reviewer
    record["updated_at"] = now
    
    if data.adjusted_risk_score is not None:
        record["risk_score"] = data.adjusted_risk_score
    if data.adjusted_risk_grade:
        record["risk_grade"] = data.adjusted_risk_grade
    
    if data.decision == "approve":
        record["assessment_status"] = "completed"
        _create_approval(store, record["application_id"], assessment_id, "manager")
    elif data.decision == "reject":
        record["assessment_status"] = "completed"
        app = store["applications"].get(record["application_id"])
        if app:
            app["status"] = "rejected"
            app["rejection_reason"] = data.reviewer_notes
            app["updated_at"] = now
    # escalate keeps it in manual_review
    
    return record


# ============= Approval Functions =============
def _create_approval(store: dict[str, Any], application_id: str, risk_assessment_id: str, level: str) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    sla_hours = _get_sla_hours_by_level(level)
    
    record = {
        "id": record_id,
        "application_id": application_id,
        "risk_assessment_id": risk_assessment_id,
        "approval_level": level,
        "status": "pending",
        "assigned_to": None,
        "assigned_to_name": None,
        "approved_amount": None,
        "approved_tenure_months": None,
        "interest_rate": None,
        "emi_amount": None,
        "conditions": [],
        "rejection_reason": None,
        "decision_notes": None,
        "escalation_reason": None,
        "appeal_reason": None,
        "sla_deadline": now + timedelta(hours=sla_hours),
        "sla_breached": False,
        "decided_at": None,
        "decided_by": None,
        "decided_by_name": None,
        "created_at": now,
        "updated_at": now,
    }
    store["approvals"][record_id] = record
    return record


def get_approvals(store: dict[str, Any], application_id: str = None, status: str = None,
                  approval_level: str = None, assigned_to: str = None, sla_breached: bool = None,
                  date_from: date = None, date_to: date = None,
                  sort_by: str = "created_at", order: str = "desc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store["approvals"].values())
    now = datetime.utcnow()
    
    # Calculate sla_breached dynamically
    for item in items:
        if item.get("status") == "pending" and item.get("sla_deadline"):
            item["sla_breached"] = item["sla_deadline"] < now
    
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if approval_level:
        items = [i for i in items if i.get("approval_level") == approval_level]
    if assigned_to:
        items = [i for i in items if i.get("assigned_to") == assigned_to]
    if sla_breached is not None:
        items = [i for i in items if i.get("sla_breached") == sla_breached]
    if date_from:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() >= date_from]
    if date_to:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() <= date_to]
    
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_approval(store: dict[str, Any], approval_id: str) -> Optional[dict]:
    approval = store["approvals"].get(approval_id)
    if approval:
        now = datetime.utcnow()
        if approval.get("status") == "pending" and approval.get("sla_deadline"):
            approval["sla_breached"] = approval["sla_deadline"] < now
    return approval


def make_approval_decision(store: dict[str, Any], approval_id: str, data: ApprovalDecision):
    record = store["approvals"].get(approval_id)
    if not record:
        return None
    if record.get("status") != "pending":
        return "not_pending"
    
    now = datetime.utcnow()
    app = store["applications"].get(record["application_id"])
    risk = store["risk_assessments"].get(record["risk_assessment_id"])
    
    if data.decision in ["approve", "conditional_approve"]:
        requested = app.get("requested_amount", 0) if app else 0
        approved_amount = data.approved_amount if data.approved_amount else requested
        tenure = data.approved_tenure_months if data.approved_tenure_months else (app.get("tenure_months", 12) if app else 12)
        interest_rate = data.interest_rate if data.interest_rate else _get_interest_rate_by_grade(risk.get("risk_grade", "C") if risk else "C")
        emi = _calculate_emi(approved_amount, interest_rate, tenure)
        
        record["status"] = "approved"
        record["approved_amount"] = approved_amount
        record["approved_tenure_months"] = tenure
        record["interest_rate"] = interest_rate
        record["emi_amount"] = emi
        record["conditions"] = data.conditions or []
        record["decision_notes"] = data.decision_notes
        
        if app:
            app["status"] = "approved"
            app["approved_amount"] = approved_amount
            app["interest_rate"] = interest_rate
            app["emi_amount"] = emi
            app["updated_at"] = now
        
        _create_audit_log(store, "approval", approval_id, "approve", f"Application approved for {approved_amount}")
    else:
        record["status"] = "rejected"
        record["rejection_reason"] = data.rejection_reason
        record["decision_notes"] = data.decision_notes
        
        if app:
            app["status"] = "rejected"
            app["rejection_reason"] = data.rejection_reason
            app["updated_at"] = now
        
        _create_audit_log(store, "approval", approval_id, "reject", f"Application rejected: {data.rejection_reason}")
    
    record["decided_at"] = now
    record["decided_by"] = str(uuid.uuid4())
    record["decided_by_name"] = "System"
    record["updated_at"] = now
    
    return record


def escalate_approval(store: dict[str, Any], approval_id: str, data: EscalationRequest):
    record = store["approvals"].get(approval_id)
    if not record:
        return None
    
    levels = ["auto", "manager", "director", "committee"]
    current_idx = levels.index(record.get("approval_level", "manager"))
    
    if current_idx >= len(levels) - 1:
        return "already_highest"
    
    next_level = data.target_level if data.target_level else levels[current_idx + 1]
    now = datetime.utcnow()
    sla_hours = _get_sla_hours_by_level(next_level)
    
    record["status"] = "escalated"
    record["approval_level"] = next_level
    record["escalation_reason"] = data.escalation_reason
    record["sla_deadline"] = now + timedelta(hours=sla_hours)
    record["sla_breached"] = False
    record["updated_at"] = now
    
    # Create new approval at higher level
    new_approval = _create_approval(store, record["application_id"], record["risk_assessment_id"], next_level)
    new_approval["status"] = "pending"
    
    return record


def submit_appeal(store: dict[str, Any], approval_id: str, data: AppealRequest):
    record = store["approvals"].get(approval_id)
    if not record:
        return None
    if record.get("status") != "rejected":
        return "not_rejected"
    
    now = datetime.utcnow()
    levels = ["auto", "manager", "director", "committee"]
    current_idx = levels.index(record.get("approval_level", "manager"))
    next_level = levels[min(current_idx + 1, len(levels) - 1)]
    
    record["status"] = "appealed"
    record["appeal_reason"] = data.appeal_reason
    record["updated_at"] = now
    
    # Create new approval for appeal
    new_approval = _create_approval(store, record["application_id"], record["risk_assessment_id"], next_level)
    new_approval["status"] = "pending"
    
    # Update application status back to under_review
    app = store["applications"].get(record["application_id"])
    if app:
        app["status"] = "under_review"
        app["updated_at"] = now
    
    return record


# ============= Disbursement Functions =============
def create_disbursement(store: dict[str, Any], data: DisbursementCreate):
    app = store["applications"].get(data.application_id)
    if not app or app.get("status") != "approved":
        return "not_approved"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    status = "scheduled" if data.scheduled_date else "pending"
    
    record = {
        "id": record_id,
        "application_id": data.application_id,
        "loan_id": None,
        "disbursement_reference": _generate_disbursement_reference(store),
        "amount": app.get("approved_amount", 0),
        "channel": data.channel,
        "beneficiary_account_number": data.beneficiary_account_number,
        "beneficiary_account_number_masked": _mask_account(data.beneficiary_account_number),
        "beneficiary_ifsc": data.beneficiary_ifsc,
        "beneficiary_name": data.beneficiary_name,
        "account_verified": True,  # Mock verification
        "aml_check_status": "passed",  # Mock AML check
        "kyc_check_status": "passed",  # Mock KYC check
        "status": status,
        "scheduled_date": data.scheduled_date,
        "processed_date": None,
        "bank_reference_number": None,
        "failure_reason": None,
        "reversal_reason": None,
        "reversed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["disbursements"][record_id] = record
    return record


def get_disbursements(store: dict[str, Any], application_id: str = None, status: str = None,
                      channel: str = None, date_from: date = None, date_to: date = None,
                      sort_by: str = "created_at", order: str = "desc",
                      page: int = 1, page_size: int = 20) -> dict:
    items = list(store["disbursements"].values())
    
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if channel:
        items = [i for i in items if i.get("channel") == channel]
    if date_from:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() >= date_from]
    if date_to:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() <= date_to]
    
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_disbursement(store: dict[str, Any], disbursement_id: str) -> Optional[dict]:
    return store["disbursements"].get(disbursement_id)


def process_disbursement(store: dict[str, Any], disbursement_id: str):
    record = store["disbursements"].get(disbursement_id)
    if not record:
        return None
    if record.get("status") not in ["pending", "scheduled"]:
        return "invalid_status"
    if record.get("aml_check_status") != "passed" or record.get("kyc_check_status") != "passed":
        return "invalid_status"
    
    now = datetime.utcnow()
    record["status"] = "processing"
    record["updated_at"] = now
    
    # Simulate bank transfer (always successful in mock)
    record["status"] = "completed"
    record["processed_date"] = now
    record["bank_reference_number"] = f"BNK{uuid.uuid4().hex[:12].upper()}"
    
    # Create loan
    loan = _create_loan(store, record["application_id"], record["amount"])
    record["loan_id"] = loan["id"]
    
    # Update application status
    app = store["applications"].get(record["application_id"])
    if app:
        app["status"] = "disbursed"
        app["updated_at"] = now
    
    _create_audit_log(store, "disbursement", disbursement_id, "disburse", 
                      f"Disbursement completed: {record['disbursement_reference']}")
    
    return record


def reverse_disbursement(store: dict[str, Any], disbursement_id: str, data: ReversalRequest):
    record = store["disbursements"].get(disbursement_id)
    if not record:
        return None
    if record.get("status") != "completed":
        return "cannot_reverse"
    
    # Check if within 24 hours
    processed = record.get("processed_date")
    if processed and (datetime.utcnow() - processed) > timedelta(hours=24):
        return "cannot_reverse"
    
    now = datetime.utcnow()
    record["status"] = "reversed"
    record["reversal_reason"] = data.reversal_reason
    record["reversed_at"] = now
    record["updated_at"] = now
    
    # Close loan if created
    if record.get("loan_id"):
        loan = store["loans"].get(record["loan_id"])
        if loan:
            loan["status"] = "closed"
            loan["closure_date"] = now.date()
            loan["updated_at"] = now
    
    return record


# ============= Loan Functions =============
def _create_loan(store: dict[str, Any], application_id: str, amount: float) -> dict:
    app = store["applications"].get(application_id)
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    today = now.date()
    
    interest_rate = app.get("interest_rate", 15.0) if app else 15.0
    tenure = app.get("tenure_months", 12) if app else 12
    emi = app.get("emi_amount", _calculate_emi(amount, interest_rate, tenure)) if app else _calculate_emi(amount, interest_rate, tenure)
    total_amount = emi * tenure
    total_interest = total_amount - amount
    
    first_emi_date = today + timedelta(days=30)
    last_emi_date = first_emi_date + timedelta(days=30 * (tenure - 1))
    
    record = {
        "id": record_id,
        "application_id": application_id,
        "loan_number": _generate_loan_number(store),
        "customer_name": app.get("applicant_name", "Customer") if app else "Customer",
        "principal_amount": amount,
        "interest_rate": interest_rate,
        "tenure_months": tenure,
        "emi_amount": emi,
        "total_interest": round(total_interest, 2),
        "total_amount": round(total_amount, 2),
        "outstanding_principal": amount,
        "outstanding_interest": round(total_interest, 2),
        "outstanding_penalty": 0,
        "total_outstanding": round(total_amount, 2),
        "emis_paid": 0,
        "emis_remaining": tenure,
        "next_emi_date": first_emi_date,
        "next_emi_amount": emi,
        "last_payment_date": None,
        "last_payment_amount": None,
        "overdue_amount": 0,
        "overdue_days": 0,
        "is_overdue": False,
        "status": "active",
        "disbursement_date": today,
        "first_emi_date": first_emi_date,
        "last_emi_date": last_emi_date,
        "closure_date": None,
        "auto_debit_enabled": False,
        "auto_debit_account_masked": None,
        "auto_debit_ifsc": None,
        "created_at": now,
        "updated_at": now,
    }
    store["loans"][record_id] = record
    
    # Generate EMI schedule
    _generate_emi_schedule(store, record_id, amount, interest_rate, tenure, emi, first_emi_date)
    
    return record


def _generate_emi_schedule(store: dict[str, Any], loan_id: str, principal: float, 
                           annual_rate: float, tenure: int, emi: float, start_date: date):
    monthly_rate = annual_rate / 12 / 100
    balance = principal
    
    for i in range(1, tenure + 1):
        interest_component = round(balance * monthly_rate, 2)
        principal_component = round(emi - interest_component, 2)
        
        # Handle last EMI rounding
        if i == tenure:
            principal_component = round(balance, 2)
            interest_component = round(emi - principal_component, 2)
        
        closing_balance = round(max(0, balance - principal_component), 2)
        due_date = start_date + timedelta(days=30 * (i - 1))
        
        item = {
            "id": str(uuid.uuid4()),
            "loan_id": loan_id,
            "emi_number": i,
            "due_date": due_date,
            "emi_amount": emi,
            "principal_component": principal_component,
            "interest_component": interest_component,
            "opening_balance": round(balance, 2),
            "closing_balance": closing_balance,
            "status": "upcoming",
            "paid_amount": 0,
            "paid_date": None,
            "penalty_amount": 0,
            "waiver_amount": 0,
        }
        store["emi_schedule_items"][item["id"]] = item
        balance = closing_balance


def get_loans(store: dict[str, Any], application_id: str = None, status: str = None,
              customer_name: str = None, loan_number: str = None, overdue: bool = None,
              sort_by: str = "created_at", order: str = "desc",
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store["loans"].values())
    today = date.today()
    
    # Update is_overdue dynamically
    for item in items:
        next_emi = item.get("next_emi_date")
        if next_emi and item.get("status") == "active" and item.get("total_outstanding", 0) > 0:
            item["is_overdue"] = next_emi < today
            if item["is_overdue"]:
                item["overdue_days"] = (today - next_emi).days
        else:
            item["is_overdue"] = False
    
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if customer_name:
        items = [i for i in items if customer_name.lower() in i.get("customer_name", "").lower()]
    if loan_number:
        items = [i for i in items if loan_number.lower() in i.get("loan_number", "").lower()]
    if overdue is not None:
        items = [i for i in items if i.get("is_overdue") == overdue]
    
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_loan(store: dict[str, Any], loan_id: str) -> Optional[dict]:
    loan = store["loans"].get(loan_id)
    if loan:
        today = date.today()
        next_emi = loan.get("next_emi_date")
        if next_emi and loan.get("status") == "active" and loan.get("total_outstanding", 0) > 0:
            loan["is_overdue"] = next_emi < today
            if loan["is_overdue"]:
                loan["overdue_days"] = (today - next_emi).days
        loan["total_outstanding"] = loan.get("outstanding_principal", 0) + loan.get("outstanding_interest", 0) + loan.get("outstanding_penalty", 0)
    return loan


def get_emi_schedule(store: dict[str, Any], loan_id: str) -> dict:
    items = [i for i in store["emi_schedule_items"].values() if i.get("loan_id") == loan_id]
    items.sort(key=lambda i: i.get("emi_number", 0))
    return {"items": items}


def get_emi_schedule_item(store: dict[str, Any], emi_id: str) -> Optional[dict]:
    return store["emi_schedule_items"].get(emi_id)


def get_loan_payments(store: dict[str, Any], loan_id: str, status: str = None,
                      page: int = 1, page_size: int = 20) -> dict:
    items = [p for p in store["payments"].values() if p.get("loan_id") == loan_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def record_payment(store: dict[str, Any], loan_id: str, data: PaymentCreate) -> dict:
    loan = store["loans"].get(loan_id)
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    today = now.date()
    payment_date = data.payment_date or today
    
    # Find oldest unpaid EMI
    emis = [e for e in store["emi_schedule_items"].values() 
            if e.get("loan_id") == loan_id and e.get("status") in ["upcoming", "due", "overdue", "partially_paid"]]
    emis.sort(key=lambda e: e.get("emi_number", 0))
    
    emi_id = emis[0]["id"] if emis else None
    emi = emis[0] if emis else None
    
    remaining = data.amount
    principal_paid = 0
    interest_paid = 0
    penalty_paid = 0
    
    if emi:
        # Pay penalty first
        if emi.get("penalty_amount", 0) > 0:
            penalty_to_pay = min(remaining, emi["penalty_amount"])
            penalty_paid = penalty_to_pay
            remaining -= penalty_to_pay
        
        # Pay interest
        interest_due = emi.get("interest_component", 0) - (emi.get("paid_amount", 0) * emi.get("interest_component", 0) / emi.get("emi_amount", 1) if emi.get("emi_amount") else 0)
        interest_to_pay = min(remaining, max(0, interest_due))
        interest_paid = interest_to_pay
        remaining -= interest_to_pay
        
        # Pay principal
        principal_paid = remaining
        
        # Update EMI
        new_paid = emi.get("paid_amount", 0) + data.amount
        emi["paid_amount"] = new_paid
        emi["paid_date"] = payment_date
        
        if new_paid >= emi.get("emi_amount", 0):
            emi["status"] = "paid"
        else:
            emi["status"] = "partially_paid"
    
    # Update loan
    if loan:
        loan["outstanding_principal"] = max(0, loan.get("outstanding_principal", 0) - principal_paid)
        loan["outstanding_interest"] = max(0, loan.get("outstanding_interest", 0) - interest_paid)
        loan["outstanding_penalty"] = max(0, loan.get("outstanding_penalty", 0) - penalty_paid)
        loan["total_outstanding"] = loan["outstanding_principal"] + loan["outstanding_interest"] + loan["outstanding_penalty"]
        loan["last_payment_date"] = payment_date
        loan["last_payment_amount"] = data.amount
        
        if emi and emi.get("status") == "paid":
            loan["emis_paid"] = loan.get("emis_paid", 0) + 1
            loan["emis_remaining"] = max(0, loan.get("emis_remaining", 0) - 1)
            
            # Find next unpaid EMI
            next_emis = [e for e in store["emi_schedule_items"].values()
                        if e.get("loan_id") == loan_id and e.get("status") in ["upcoming", "due"]]
            next_emis.sort(key=lambda e: e.get("emi_number", 0))
            if next_emis:
                loan["next_emi_date"] = next_emis[0]["due_date"]
                loan["next_emi_amount"] = next_emis[0]["emi_amount"]
            else:
                loan["next_emi_date"] = None
                loan["next_emi_amount"] = None
        
        # Check if loan is fully paid
        if loan["total_outstanding"] <= 0:
            loan["status"] = "closed"
            loan["closure_date"] = today
        
        loan["updated_at"] = now
    
    record = {
        "id": record_id,
        "loan_id": loan_id,
        "emi_schedule_id": emi_id,
        "payment_reference": data.payment_reference or _generate_payment_reference(store),
        "amount": data.amount,
        "principal_component": principal_paid,
        "interest_component": interest_paid,
        "penalty_component": penalty_paid,
        "payment_mode": data.payment_mode,
        "payment_type": "emi",
        "status": "completed",
        "payment_date": payment_date,
        "processed_at": now,
        "bank_reference": f"BNK{uuid.uuid4().hex[:8].upper()}",
        "failure_reason": None,
        "remarks": data.remarks,
        "created_at": now,
    }
    store["payments"][record_id] = record
    
    _create_audit_log(store, "payment", record_id, "payment", f"Payment of {data.amount} recorded for loan {loan_id}")
    
    return record


def prepay_loan(store: dict[str, Any], loan_id: str, data: PrepaymentRequest):
    loan = store["loans"].get(loan_id)
    if not loan:
        return None
    
    outstanding = loan.get("total_outstanding", 0)
    if data.amount > outstanding:
        return "invalid_amount"
    
    now = datetime.utcnow()
    today = now.date()
    
    # Calculate prepayment charges
    disbursement_date = loan.get("disbursement_date")
    if disbursement_date:
        months_elapsed = (today - disbursement_date).days // 30
        charge_rate = 0.02 if months_elapsed < 6 else 0.01
    else:
        charge_rate = 0.01
    
    if data.prepayment_type == "full_closure":
        # Full closure
        principal_paid = loan.get("outstanding_principal", 0)
        interest_paid = loan.get("outstanding_interest", 0)
        prepayment_charge = round(principal_paid * charge_rate, 2)
        
        loan["outstanding_principal"] = 0
        loan["outstanding_interest"] = 0
        loan["outstanding_penalty"] = 0
        loan["total_outstanding"] = 0
        loan["status"] = "closed"
        loan["closure_date"] = today
        
        # Mark all pending EMIs as paid
        for emi in store["emi_schedule_items"].values():
            if emi.get("loan_id") == loan_id and emi.get("status") in ["upcoming", "due", "overdue", "partially_paid"]:
                emi["status"] = "paid"
                emi["paid_date"] = today
                emi["paid_amount"] = emi.get("emi_amount", 0)
        
        payment_type = "full_closure"
    else:
        # Partial prepayment
        principal_paid = data.amount
        interest_paid = 0
        prepayment_charge = round(data.amount * charge_rate, 2)
        
        loan["outstanding_principal"] = max(0, loan.get("outstanding_principal", 0) - data.amount)
        loan["total_outstanding"] = loan["outstanding_principal"] + loan.get("outstanding_interest", 0) + loan.get("outstanding_penalty", 0)
        
        # Recalculate EMI schedule if needed
        if data.reduce_tenure:
            # Reduce remaining tenure
            remaining_emis = [e for e in store["emi_schedule_items"].values()
                            if e.get("loan_id") == loan_id and e.get("status") in ["upcoming", "due"]]
            if remaining_emis and loan["outstanding_principal"] > 0:
                new_tenure = int(loan["outstanding_principal"] / (loan.get("emi_amount", 1) - loan.get("emi_amount", 0) * (loan.get("interest_rate", 15) / 12 / 100)))
                loan["emis_remaining"] = max(1, new_tenure)
        
        payment_type = "partial_prepayment"
    
    loan["last_payment_date"] = today
    loan["last_payment_amount"] = data.amount
    loan["updated_at"] = now
    
    # Record payment
    payment = {
        "id": str(uuid.uuid4()),
        "loan_id": loan_id,
        "emi_schedule_id": None,
        "payment_reference": data.payment_reference or _generate_payment_reference(store),
        "amount": data.amount,
        "principal_component": principal_paid,
        "interest_component": interest_paid,
        "penalty_component": prepayment_charge,
        "payment_mode": data.payment_mode or "neft",
        "payment_type": payment_type,
        "status": "completed",
        "payment_date": today,
        "processed_at": now,
        "bank_reference": f"BNK{uuid.uuid4().hex[:8].upper()}",
        "failure_reason": None,
        "remarks": f"Prepayment - {payment_type}",
        "created_at": now,
    }
    store["payments"][payment["id"]] = payment
    
    return loan


def get_payment(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    return store["payments"].get(payment_id)


# ============= Reminder Functions =============
def get_reminders(store: dict[str, Any], loan_id: str = None, status: str = None,
                  reminder_type: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["reminders"].values())
    
    if loan_id:
        items = [i for i in items if i.get("loan_id") == loan_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if reminder_type:
        items = [i for i in items if i.get("reminder_type") == reminder_type]
    
    items.sort(key=lambda i: i.get("scheduled_date") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def create_reminder(store: dict[str, Any], data: ReminderCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "loan_id": data.loan_id,
        "emi_schedule_id": data.emi_schedule_id,
        "reminder_type": data.reminder_type,
        "channel": data.channel or "all",
        "status": "pending",
        "scheduled_date": data.scheduled_date,
        "sent_at": None,
        "failure_reason": None,
        "created_at": now,
    }
    store["reminders"][record_id] = record
    return record


def send_reminder(store: dict[str, Any], reminder_id: str):
    record = store["reminders"].get(reminder_id)
    if not record:
        return None
    if record.get("status") == "sent":
        return "already_sent"
    
    now = datetime.utcnow()
    record["status"] = "sent"
    record["sent_at"] = now
    
    return record


# ============= Audit Log Functions =============
def _create_audit_log(store: dict[str, Any], entity_type: str, entity_id: str, action: str,
                      description: str, user_id: str = None, old_values: dict = None, new_values: dict = None):
    record = {
        "id": str(uuid.uuid4()),
        "entity_type": entity_type,
        "entity_id": entity_id,
        "action": action,
        "user_id": user_id,
        "user_name": None,
        "ip_address": None,
        "user_agent": None,
        "old_values": old_values,
        "new_values": new_values,
        "description": description,
        "created_at": datetime.utcnow(),
    }
    store["audit_logs"][record["id"]] = record


def get_audit_logs(store: dict[str, Any], entity_type: str = None, entity_id: str = None,
                   action: str = None, user_id: str = None, date_from: date = None,
                   date_to: date = None, sort_by: str = "created_at", order: str = "desc",
                   page: int = 1, page_size: int = 20) -> dict:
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
        items = [i for i in items if i.get("created_at") and i["created_at"].date() >= date_from]
    if date_to:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() <= date_to]
    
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


# ============= User Functions =============
def create_user(store: dict[str, Any], data: UserCreate):
    # Check email uniqueness
    for user in store["users"].values():
        if user.get("email") == data.email:
            return "email_exists"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "email": data.email,
        "full_name": data.full_name,
        "mobile_number": data.mobile_number,
        "role": data.role,
        "department": data.department,
        "employee_id": data.employee_id,
        "status": "active",
        "last_login_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][record_id] = record
    return record


def get_users(store: dict[str, Any], role: str = None, status: str = None,
              search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["users"].values())
    
    if role:
        items = [i for i in items if i.get("role") == role]
    if status:
        items = [i for i in items if i.get("status") == status]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("full_name", "").lower() or search_lower in i.get("email", "").lower()]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


def update_user(store: dict[str, Any], user_id: str, data: UserUpdate) -> Optional[dict]:
    record = store["users"].get(user_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return record


def delete_user(store: dict[str, Any], user_id: str) -> bool:
    record = store["users"].get(user_id)
    if not record:
        return False
    record["status"] = "inactive"
    record["updated_at"] = datetime.utcnow()
    return True


# ============= Dashboard & Reports =============
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    apps = list(store["applications"].values())
    loans = list(store["loans"].values())
    payments = list(store["payments"].values())
    disbursements = list(store["disbursements"].values())
    
    total_apps = len(apps)
    pending_apps = len([a for a in apps if a.get("status") in ["draft", "submitted", "under_review"]])
    approved_apps = len([a for a in apps if a.get("status") == "approved"])
    rejected_apps = len([a for a in apps if a.get("status") == "rejected"])
    
    total_disbursed = sum(d.get("amount", 0) for d in disbursements if d.get("status") == "completed")
    total_outstanding = sum(l.get("total_outstanding", 0) for l in loans if l.get("status") == "active")
    total_collected = sum(p.get("amount", 0) for p in payments if p.get("status") == "completed")
    
    active_loans = len([l for l in loans if l.get("status") == "active"])
    overdue_loans = len([l for l in loans if l.get("is_overdue")])
    npa_amount = sum(l.get("total_outstanding", 0) for l in loans if l.get("overdue_days", 0) > 90)
    
    # Calculate avg processing time (mock)
    avg_processing_time = 24.5
    
    # Calculate approval rate
    decided_apps = approved_apps + rejected_apps
    approval_rate = (approved_apps / decided_apps * 100) if decided_apps > 0 else 0
    
    # Calculate collection efficiency
    expected_collection = sum(l.get("emi_amount", 0) * l.get("emis_paid", 0) for l in loans)
    collection_efficiency = (total_collected / expected_collection * 100) if expected_collection > 0 else 100
    
    return {
        "total_applications": total_apps,
        "pending_applications": pending_apps,
        "approved_applications": approved_apps,
        "rejected_applications": rejected_apps,
        "total_disbursed_amount": round(total_disbursed, 2),
        "total_outstanding_amount": round(total_outstanding, 2),
        "total_collected_amount": round(total_collected, 2),
        "active_loans": active_loans,
        "overdue_loans": overdue_loans,
        "npa_amount": round(npa_amount, 2),
        "avg_processing_time_hours": round(avg_processing_time, 2),
        "approval_rate_percentage": round(approval_rate, 2),
        "collection_efficiency_percentage": round(min(100, collection_efficiency), 2),
    }


def get_pipeline_stats(store: dict[str, Any]) -> dict:
    apps = list(store["applications"].values())
    approvals = list(store["approvals"].values())
    disbursements = list(store["disbursements"].values())
    
    pending_approval = len([a for a in approvals if a.get("status") == "pending"])
    pending_disbursement = len([d for d in disbursements if d.get("status") in ["pending", "scheduled"]])
    
    return {
        "draft": len([a for a in apps if a.get("status") == "draft"]),
        "submitted": len([a for a in apps if a.get("status") == "submitted"]),
        "under_review": len([a for a in apps if a.get("status") == "under_review"]),
        "pending_approval": pending_approval,
        "approved": len([a for a in apps if a.get("status") == "approved"]),
        "pending_disbursement": pending_disbursement,
        "disbursed": len([a for a in apps if a.get("status") == "disbursed"]),
        "rejected": len([a for a in apps if a.get("status") == "rejected"]),
    }


def get_disbursement_report(store: dict[str, Any], date_from: date, date_to: date, channel: str = None) -> dict:
    items = [d for d in store["disbursements"].values() if d.get("status") == "completed"]
    
    # Filter by date
    items = [i for i in items if i.get("processed_date") and date_from <= i["processed_date"].date() <= date_to]
    
    if channel:
        items = [i for i in items if i.get("channel") == channel]
    
    total_amount = sum(i.get("amount", 0) for i in items)
    
    # By channel
    by_channel = {}
    for item in items:
        ch = item.get("channel", "unknown")
        if ch not in by_channel:
            by_channel[ch] = {"channel": ch, "count": 0, "amount": 0}
        by_channel[ch]["count"] += 1
        by_channel[ch]["amount"] += item.get("amount", 0)
    
    # By date
    by_date = {}
    for item in items:
        d = item["processed_date"].date().isoformat()
        if d not in by_date:
            by_date[d] = {"date": item["processed_date"].date(), "count": 0, "amount": 0}
        by_date[d]["count"] += 1
        by_date[d]["amount"] += item.get("amount", 0)
    
    return {
        "date_from": date_from,
        "date_to": date_to,
        "total_disbursements": len(items),
        "total_amount": round(total_amount, 2),
        "by_channel": list(by_channel.values()),
        "by_date": sorted(by_date.values(), key=lambda x: x["date"]),
    }


def get_collection_report(store: dict[str, Any], date_from: date, date_to: date) -> dict:
    items = [p for p in store["payments"].values() if p.get("status") == "completed"]
    
    # Filter by date
    items = [i for i in items if i.get("payment_date") and date_from <= i["payment_date"] <= date_to]
    
    total_amount = sum(i.get("amount", 0) for i in items)
    principal = sum(i.get("principal_component", 0) for i in items)
    interest = sum(i.get("interest_component", 0) for i in items)
    penalty = sum(i.get("penalty_component", 0) for i in items)
    
    # On-time vs late (mock - check if payment was before due date)
    on_time = 0
    late = 0
    for item in items:
        if item.get("emi_schedule_id"):
            emi = store["emi_schedule_items"].get(item["emi_schedule_id"])
            if emi:
                if item.get("payment_date") and emi.get("due_date"):
                    if item["payment_date"] <= emi["due_date"]:
                        on_time += 1
                    else:
                        late += 1
            else:
                on_time += 1
        else:
            on_time += 1
    
    # By date
    by_date = {}
    for item in items:
        d = item["payment_date"].isoformat()
        if d not in by_date:
            by_date[d] = {"date": item["payment_date"], "count": 0, "amount": 0}
        by_date[d]["count"] += 1
        by_date[d]["amount"] += item.get("amount", 0)
    
    total_payments = len(items)
    efficiency = (on_time / total_payments * 100) if total_payments > 0 else 100
    
    return {
        "date_from": date_from,
        "date_to": date_to,
        "total_collections": total_payments,
        "total_amount": round(total_amount, 2),
        "principal_collected": round(principal, 2),
        "interest_collected": round(interest, 2),
        "penalty_collected": round(penalty, 2),
        "on_time_payments": on_time,
        "late_payments": late,
        "collection_efficiency": round(efficiency, 2),
        "by_date": sorted(by_date.values(), key=lambda x: x["date"]),
    }


def get_risk_analysis_report(store: dict[str, Any], date_from: date, date_to: date) -> dict:
    items = list(store["risk_assessments"].values())
    
    # Filter by date
    items = [i for i in items if i.get("created_at") and date_from <= i["created_at"].date() <= date_to]
    
    total = len(items)
    avg_credit = sum(i.get("credit_score", 0) or 0 for i in items) / total if total > 0 else 0
    avg_risk = sum(i.get("risk_score", 0) for i in items) / total if total > 0 else 0
    
    # By grade
    by_grade = {}
    for item in items:
        grade = item.get("risk_grade", "unknown")
        if grade not in by_grade:
            by_grade[grade] = {"grade": grade, "count": 0, "percentage": 0}
        by_grade[grade]["count"] += 1
    
    for grade_data in by_grade.values():
        grade_data["percentage"] = round((grade_data["count"] / total * 100) if total > 0 else 0, 2)
    
    fraud_count = len([i for i in items if i.get("fraud_score", 0) > 50])
    duplicate_count = len([i for i in items if i.get("is_duplicate")])
    manual_review_count = len([i for i in items if i.get("manual_review_required")])
    
    return {
        "date_from": date_from,
        "date_to": date_to,
        "total_assessments": total,
        "avg_credit_score": round(avg_credit, 2),
        "avg_risk_score": round(avg_risk, 2),
        "by_risk_grade": sorted(by_grade.values(), key=lambda x: x["grade"]),
        "fraud_flags_count": fraud_count,
        "duplicate_applications_count": duplicate_count,
        "manual_review_count": manual_review_count,
    }


# ============= Notification Functions =============
def get_notifications(store: dict[str, Any], user_id: str = None, status: str = None,
                      notification_type: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["notifications"].values())
    
    if user_id:
        items = [i for i in items if i.get("user_id") == user_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if notification_type:
        items = [i for i in items if i.get("notification_type") == notification_type]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    record = store["notifications"].get(notification_id)
    if not record:
        return None
    record["status"] = "read"
    record["read_at"] = datetime.utcnow()
    return record


# ============= Seed Data =============
def seed_data() -> None:
    from src.database import get_store
    store = get_store()
    
    if store["applications"]:
        return
    
    # Create users
    users = [
        UserCreate(email="admin@loanms.com", full_name="System Admin", role="admin", department="IT", employee_id="EMP001"),
        UserCreate(email="manager@loanms.com", full_name="Loan Manager", role="manager", department="Operations", employee_id="EMP002"),
        UserCreate(email="officer@loanms.com", full_name="Loan Officer", role="officer", department="Operations", employee_id="EMP003"),
    ]
    for user_data in users:
        create_user(store, user_data)
    
    # Create applications
    apps_data = [
        LoanApplicationCreate(
            applicant_name="Rajesh Kumar", pan_number="ABCDE1234F", aadhaar_number="123456789012",
            mobile_number="9876543210", email="rajesh.kumar@email.com", date_of_birth=date(1985, 5, 15),
            gender="male", marital_status="married", employment_type="salaried",
            employer_name="Tech Solutions Ltd", designation="Senior Engineer", work_experience_years=10,
            monthly_income=85000, existing_emi_amount=15000, requested_amount=500000, tenure_months=36,
            loan_purpose="home_improvement", channel="web", bank_name="HDFC Bank",
            bank_account_number="1234567890", ifsc_code="HDFC0001234", is_draft=False
        ),
        LoanApplicationCreate(
            applicant_name="Priya Sharma", pan_number="FGHIJ5678K", aadhaar_number="234567890123",
            mobile_number="9876543211", email="priya.sharma@email.com", date_of_birth=date(1990, 8, 20),
            gender="female", marital_status="single", employment_type="salaried",
            employer_name="Global Services Inc", designation="Manager", work_experience_years=7,
            monthly_income=120000, existing_emi_amount=0, requested_amount=300000, tenure_months=24,
            loan_purpose="education", channel="mobile", bank_name="ICICI Bank",
            bank_account_number="0987654321", ifsc_code="ICIC0001234", is_draft=True
        ),
        LoanApplicationCreate(
            applicant_name="Amit Patel", pan_number="KLMNO9012P", aadhaar_number="345678901234",
            mobile_number="9876543212", email="amit.patel@email.com", date_of_birth=date(1982, 3, 10),
            gender="male", marital_status="married", employment_type="business",
            employer_name="Patel Enterprises", designation="Owner", work_experience_years=15,
            monthly_income=200000, existing_emi_amount=30000, requested_amount=1000000, tenure_months=60,
            loan_purpose="business", channel="api", bank_name="SBI",
            bank_account_number="5678901234", ifsc_code="SBIN0001234", is_draft=False
        ),
    ]
    
    for app_data in apps_data:
        app = create_application(store, app_data)
        
        # Create risk assessment for submitted apps
        if app["status"] == "submitted":
            risk = create_risk_assessment(store, RiskAssessmentCreate(application_id=app["id"]))
            
            # For first app, process through approval and disbursement
            if app["applicant_name"] == "Rajesh Kumar":
                approvals = [a for a in store["approvals"].values() if a.get("application_id") == app["id"]]
                if approvals:
                    approval = approvals[0]
                    make_approval_decision(store, approval["id"], ApprovalDecision(
                        decision="approve",
                        approved_amount=500000,
                        approved_tenure_months=36,
                        interest_rate=14.0,
                        decision_notes="Good credit profile"
                    ))
                    
                    # Create and process disbursement
                    disb = create_disbursement(store, DisbursementCreate(
                        application_id=app["id"],
                        channel="neft",
                        beneficiary_account_number="1234567890",
                        beneficiary_ifsc="HDFC0001234",
                        beneficiary_name="Rajesh Kumar"
                    ))
                    
                    if isinstance(disb, dict):
                        process_disbursement(store, disb["id"])
                        
                        # Record a payment
                        loans = [l for l in store["loans"].values() if l.get("application_id") == app["id"]]
                        if loans:
                            record_payment(store, loans[0]["id"], PaymentCreate(
                                amount=16500,
                                payment_mode="auto_debit",
                                payment_date=date.today()
                            ))
    
    # Create some notifications
    user_ids = list(store["users"].keys())
    if user_ids:
        store["notifications"][str(uuid.uuid4())] = {
            "id": str(uuid.uuid4()),
            "user_id": user_ids[0],
            "notification_type": "system",
            "title": "Welcome to Loan Management System",
            "message": "Your account has been set up successfully.",
            "entity_type": None,
            "entity_id": None,
            "status": "unread",
            "read_at": None,
            "created_at": datetime.utcnow(),
        }