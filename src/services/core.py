import uuid
import hashlib
import random
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    CustomerCreate, CustomerUpdate,
    KycCreate, KycUpdate, KycVerify,
    LoanApplicationCreate, LoanApplicationUpdate,
    DocumentCreate,
    RiskAssessmentCreate,
    ApprovalDecision, ApprovalEscalate, ApprovalAssign,
    DisbursementCreate, DisbursementReverse,
    EmiScheduleCreate, EmiCalculateRequest,
    PaymentCreate,
    NotificationCreate,
    UserCreate, UserUpdate,
)
from src.database import get_store


def _hash_value(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()


def _mask_mobile(mobile: str) -> str:
    if len(mobile) >= 4:
        return "X" * (len(mobile) - 4) + mobile[-4:]
    return mobile


def _mask_pan(pan: str) -> str:
    if len(pan) == 10:
        return pan[:5] + "****" + pan[-1]
    return pan


def _mask_aadhaar(aadhaar: str) -> str:
    if len(aadhaar) == 12:
        return "XXXX-XXXX-" + aadhaar[-4:]
    return aadhaar


def _mask_account(account: str) -> str:
    if len(account) >= 4:
        return "X" * (len(account) - 4) + account[-4:]
    return account


def _next_customer_number(store: dict[str, Any]) -> str:
    count = len(store["customers"])
    return f"CUST-{count + 1:06d}"


def _next_application_number(store: dict[str, Any]) -> str:
    count = len(store["loan_applications"])
    now = datetime.utcnow()
    return f"LA-{now.strftime('%Y%m')}-{count + 1:06d}"


def _next_disbursement_number(store: dict[str, Any]) -> str:
    count = len(store["disbursements"])
    now = datetime.utcnow()
    return f"DISB-{now.strftime('%Y%m')}-{count + 1:06d}"


def _next_loan_number(store: dict[str, Any]) -> str:
    count = len(store["loans"])
    now = datetime.utcnow()
    return f"LN-{now.strftime('%Y%m')}-{count + 1:06d}"


def _next_payment_number(store: dict[str, Any]) -> str:
    count = len(store["payments"])
    now = datetime.utcnow()
    return f"PAY-{now.strftime('%Y%m')}-{count + 1:06d}"


def _paginate(items: list, page: int, page_size: int) -> dict:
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


# Customer Service
def create_customer(store: dict[str, Any], data: CustomerCreate) -> dict:
    for c in store["customers"].values():
        if c.get("email") == data.email:
            return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "customer_number": _next_customer_number(store),
        "full_name": data.full_name,
        "email": data.email,
        "email_hash": _hash_value(data.email),
        "mobile_number": data.mobile_number,
        "mobile_number_hash": _hash_value(data.mobile_number),
        "mobile_number_masked": _mask_mobile(data.mobile_number),
        "date_of_birth": data.date_of_birth,
        "gender": data.gender,
        "address_line1": data.address_line1,
        "address_line2": data.address_line2,
        "city": data.city,
        "state": data.state,
        "pincode": data.pincode,
        "employment_type": data.employment_type,
        "employer_name": data.employer_name,
        "monthly_income": data.monthly_income,
        "status": "active",
        "kyc_status": "pending",
        "created_at": now,
        "updated_at": now,
    }
    store["customers"][record_id] = record
    return record


def get_customers(store: dict[str, Any], search: str = None, status: str = None,
                  kyc_status: str = None, sort_by: str = "created_at",
                  order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["customers"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("full_name", "")).lower()
                 or search_lower in str(i.get("email", "")).lower()
                 or search_lower in str(i.get("mobile_number", "")).lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if kyc_status:
        items = [i for i in items if i.get("kyc_status") == kyc_status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    return _paginate(items, page, page_size)


def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    return store["customers"].get(customer_id)


def update_customer(store: dict[str, Any], customer_id: str, data: CustomerUpdate) -> Optional[dict]:
    record = store["customers"].get(customer_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field == "mobile_number" and value:
            record["mobile_number"] = value
            record["mobile_number_hash"] = _hash_value(value)
            record["mobile_number_masked"] = _mask_mobile(value)
        else:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_customer(store: dict[str, Any], customer_id: str) -> bool:
    if customer_id not in store["customers"]:
        return False
    
    for loan in store["loans"].values():
        if loan.get("customer_id") == customer_id and loan.get("status") == "active":
            return False
    
    store["customers"][customer_id]["status"] = "inactive"
    store["customers"][customer_id]["updated_at"] = datetime.utcnow()
    return True


# KYC Service
def submit_customer_kyc(store: dict[str, Any], customer_id: str, data: KycCreate) -> dict:
    customer = store["customers"].get(customer_id)
    if not customer:
        return {"error": "Customer not found"}
    
    for kyc in store["customer_kycs"].values():
        if kyc.get("customer_id") == customer_id:
            return {"error": "KYC already exists for this customer"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "customer_id": customer_id,
        "pan_number_hash": _hash_value(data.pan_number),
        "pan_number_masked": _mask_pan(data.pan_number),
        "aadhaar_number_hash": _hash_value(data.aadhaar_number),
        "aadhaar_number_masked": _mask_aadhaar(data.aadhaar_number),
        "pan_name": data.pan_name,
        "aadhaar_name": data.aadhaar_name,
        "address_as_per_aadhaar": data.address_as_per_aadhaar,
        "pan_verified": False,
        "aadhaar_verified": False,
        "verification_status": "pending",
        "rejection_reason": None,
        "verified_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["customer_kycs"][record_id] = record
    return record


def get_customer_kyc(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    for kyc in store["customer_kycs"].values():
        if kyc.get("customer_id") == customer_id:
            return kyc
    return None


def update_customer_kyc(store: dict[str, Any], customer_id: str, data: KycUpdate) -> Optional[dict]:
    kyc = get_customer_kyc(store, customer_id)
    if not kyc:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        kyc[field] = value
    
    kyc["updated_at"] = datetime.utcnow()
    return kyc


def verify_customer_kyc(store: dict[str, Any], customer_id: str, data: KycVerify) -> Optional[dict]:
    kyc = get_customer_kyc(store, customer_id)
    if not kyc:
        return None
    
    customer = store["customers"].get(customer_id)
    if not customer:
        return {"error": "Customer not found"}
    
    now = datetime.utcnow()
    kyc["verification_status"] = data.verification_status
    kyc["pan_verified"] = data.verification_status == "verified"
    kyc["aadhaar_verified"] = data.verification_status == "verified"
    kyc["rejection_reason"] = data.rejection_reason if data.verification_status == "rejected" else None
    kyc["verified_at"] = now if data.verification_status == "verified" else None
    kyc["updated_at"] = now
    
    customer["kyc_status"] = data.verification_status
    customer["updated_at"] = now
    
    return kyc


# Loan Application Service
def create_loan_application(store: dict[str, Any], data: LoanApplicationCreate) -> dict:
    customer = store["customers"].get(data.customer_id)
    if not customer:
        return {"error": "Customer not found"}
    
    if customer.get("kyc_status") != "verified":
        return {"error": "Customer KYC must be verified before applying for a loan"}
    
    for app in store["loan_applications"].values():
        if (app.get("customer_id") == data.customer_id and
            app.get("status") in ["draft", "submitted", "under_review"]):
            return {"error": "Customer already has a pending application"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    status = "draft" if data.is_draft else "submitted"
    
    record = {
        "id": record_id,
        "application_number": _next_application_number(store),
        "customer_id": data.customer_id,
        "customer_name": customer.get("full_name"),
        "requested_amount": data.requested_amount,
        "approved_amount": None,
        "tenure_months": data.tenure_months,
        "interest_rate": None,
        "purpose": data.purpose,
        "purpose_details": data.purpose_details,
        "channel": data.channel,
        "status": status,
        "rejection_reason": None,
        "submitted_at": now if status == "submitted" else None,
        "approved_at": None,
        "documents_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["loan_applications"][record_id] = record
    return record


def get_loan_applications(store: dict[str, Any], search: str = None, status: str = None,
                          channel: str = None, customer_id: str = None,
                          min_amount: float = None, max_amount: float = None,
                          from_date: date = None, to_date: date = None,
                          sort_by: str = "created_at", order: str = "desc",
                          page: int = 1, page_size: int = 20) -> dict:
    items = list(store["loan_applications"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("application_number", "")).lower()
                 or search_lower in str(i.get("customer_name", "")).lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if channel:
        items = [i for i in items if i.get("channel") == channel]
    
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    
    if min_amount is not None:
        items = [i for i in items if (i.get("requested_amount") or 0) >= min_amount]
    
    if max_amount is not None:
        items = [i for i in items if (i.get("requested_amount") or 0) <= max_amount]
    
    if from_date:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() >= from_date]
    
    if to_date:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() <= to_date]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    return _paginate(items, page, page_size)


def get_loan_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    return store["loan_applications"].get(application_id)


def update_loan_application(store: dict[str, Any], application_id: str, data: LoanApplicationUpdate) -> Optional[dict]:
    record = store["loan_applications"].get(application_id)
    if not record:
        return None
    
    if record.get("status") != "draft":
        return {"error": "Only draft applications can be updated"}
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_loan_application(store: dict[str, Any], application_id: str) -> Optional[bool]:
    record = store["loan_applications"].get(application_id)
    if not record:
        return None
    
    if record.get("status") != "draft":
        return False
    
    del store["loan_applications"][application_id]
    return True


def submit_loan_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store["loan_applications"].get(application_id)
    if not record:
        return None
    
    if record.get("status") != "draft":
        return {"error": "Only draft applications can be submitted"}
    
    now = datetime.utcnow()
    record["status"] = "submitted"
    record["submitted_at"] = now
    record["updated_at"] = now
    
    return record


# Document Service
def upload_application_document(store: dict[str, Any], application_id: str, data: DocumentCreate) -> dict:
    application = store["loan_applications"].get(application_id)
    if not application:
        return {"error": "Loan application not found"}
    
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
        "rejection_reason": None,
        "uploaded_at": now,
    }
    store["documents"][record_id] = record
    
    application["documents_count"] = application.get("documents_count", 0) + 1
    application["updated_at"] = now
    
    return record


def list_application_documents(store: dict[str, Any], application_id: str) -> Optional[dict]:
    application = store["loan_applications"].get(application_id)
    if not application:
        return None
    
    items = [d for d in store["documents"].values() if d.get("application_id") == application_id]
    return {"items": items}


def get_application_document(store: dict[str, Any], application_id: str, document_id: str) -> Optional[dict]:
    doc = store["documents"].get(document_id)
    if doc and doc.get("application_id") == application_id:
        return doc
    return None


def delete_application_document(store: dict[str, Any], application_id: str, document_id: str) -> bool:
    doc = store["documents"].get(document_id)
    if not doc or doc.get("application_id") != application_id:
        return False
    
    if doc.get("verification_status") != "pending":
        return False
    
    del store["documents"][document_id]
    
    application = store["loan_applications"].get(application_id)
    if application:
        application["documents_count"] = max(0, application.get("documents_count", 1) - 1)
        application["updated_at"] = datetime.utcnow()
    
    return True


# Risk Assessment Service
def create_risk_assessment(store: dict[str, Any], data: RiskAssessmentCreate) -> dict:
    application = store["loan_applications"].get(data.application_id)
    if not application:
        return {"error": "Loan application not found"}
    
    if application.get("status") not in ["submitted", "under_review"]:
        return {"error": "Application must be submitted before risk assessment"}
    
    for ra in store["risk_assessments"].values():
        if ra.get("application_id") == data.application_id:
            return {"error": "Risk assessment already exists for this application"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "application_id": data.application_id,
        "application_number": application.get("application_number"),
        "credit_score": None,
        "credit_score_source": None,
        "risk_score": None,
        "risk_grade": None,
        "debt_to_income_ratio": None,
        "existing_obligations": None,
        "fraud_flag": False,
        "fraud_indicators": [],
        "duplicate_application_flag": False,
        "income_verified": False,
        "employment_verified": False,
        "recommendation": None,
        "recommended_amount": None,
        "recommended_rate": None,
        "risk_factors": [],
        "assessment_notes": None,
        "assessed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["risk_assessments"][record_id] = record
    
    application["status"] = "under_review"
    application["updated_at"] = now
    
    return record


def get_risk_assessments(store: dict[str, Any], application_id: str = None, risk_grade: str = None,
                         recommendation: str = None, fraud_flag: bool = None,
                         min_score: int = None, max_score: int = None,
                         from_date: date = None, to_date: date = None,
                         sort_by: str = "created_at", order: str = "desc",
                         page: int = 1, page_size: int = 20) -> dict:
    items = list(store["risk_assessments"].values())
    
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    if risk_grade:
        items = [i for i in items if i.get("risk_grade") == risk_grade]
    
    if recommendation:
        items = [i for i in items if i.get("recommendation") == recommendation]
    
    if fraud_flag is not None:
        items = [i for i in items if i.get("fraud_flag") == fraud_flag]
    
    if min_score is not None:
        items = [i for i in items if (i.get("risk_score") or 0) >= min_score]
    
    if max_score is not None:
        items = [i for i in items if (i.get("risk_score") or 1000) <= max_score]
    
    if from_date:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() >= from_date]
    
    if to_date:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() <= to_date]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    return _paginate(items, page, page_size)


def get_risk_assessment(store: dict[str, Any], assessment_id: str) -> Optional[dict]:
    return store["risk_assessments"].get(assessment_id)


def run_credit_check(store: dict[str, Any], assessment_id: str) -> Optional[dict]:
    record = store["risk_assessments"].get(assessment_id)
    if not record:
        return None
    
    application = store["loan_applications"].get(record.get("application_id"))
    if not application:
        return {"error": "Application not found"}
    
    customer = store["customers"].get(application.get("customer_id"))
    monthly_income = customer.get("monthly_income", 50000) if customer else 50000
    
    now = datetime.utcnow()
    credit_score = random.randint(600, 850)
    record["credit_score"] = credit_score
    record["credit_score_source"] = "Equifax"
    
    existing_obligations = random.uniform(5000, 30000)
    record["existing_obligations"] = round(existing_obligations, 2)
    
    if monthly_income > 0:
        dti = (existing_obligations + (application.get("requested_amount", 0) / application.get("tenure_months", 12))) / monthly_income
        record["debt_to_income_ratio"] = round(dti * 100, 2)
    
    record["updated_at"] = now
    return record


def run_fraud_check(store: dict[str, Any], assessment_id: str) -> Optional[dict]:
    record = store["risk_assessments"].get(assessment_id)
    if not record:
        return None
    
    application = store["loan_applications"].get(record.get("application_id"))
    if not application:
        return {"error": "Application not found"}
    
    customer_id = application.get("customer_id")
    duplicate_count = sum(1 for app in store["loan_applications"].values()
                         if app.get("customer_id") == customer_id
                         and app.get("status") in ["submitted", "under_review", "approved"])
    
    now = datetime.utcnow()
    record["fraud_flag"] = False
    record["fraud_indicators"] = []
    record["duplicate_application_flag"] = duplicate_count > 1
    
    if duplicate_count > 1:
        record["fraud_indicators"].append("Multiple pending applications")
    
    risk_score = random.randint(300, 900)
    record["risk_score"] = risk_score
    
    if risk_score >= 750:
        record["risk_grade"] = "A"
        record["recommendation"] = "approve"
    elif risk_score >= 650:
        record["risk_grade"] = "B"
        record["recommendation"] = "approve"
    elif risk_score >= 550:
        record["risk_grade"] = "C"
        record["recommendation"] = "review"
    elif risk_score >= 450:
        record["risk_grade"] = "D"
        record["recommendation"] = "review"
    elif risk_score >= 350:
        record["risk_grade"] = "E"
        record["recommendation"] = "reject"
    else:
        record["risk_grade"] = "F"
        record["recommendation"] = "reject"
    
    requested = application.get("requested_amount", 100000)
    record["recommended_amount"] = round(requested * 0.9, 2)
    record["recommended_rate"] = round(12 + (100 - risk_score / 10), 2)
    record["assessed_at"] = now
    record["income_verified"] = True
    record["employment_verified"] = True
    record["updated_at"] = now
    
    _create_approval_for_assessment(store, record, application)
    
    return record


def _create_approval_for_assessment(store: dict[str, Any], assessment: dict, application: dict):
    credit_score = assessment.get("credit_score", 0)
    risk_grade = assessment.get("risk_grade", "F")
    fraud_flag = assessment.get("fraud_flag", False)
    
    if risk_grade in ["A", "B"] and not fraud_flag and credit_score >= 700:
        level = "auto"
        sla_hours = 0
    elif risk_grade in ["C"]:
        level = "manager"
        sla_hours = 24
    elif risk_grade in ["D"]:
        level = "director"
        sla_hours = 48
    else:
        level = "committee"
        sla_hours = 72
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "application_id": application.get("id"),
        "application_number": application.get("application_number"),
        "customer_name": application.get("customer_name"),
        "requested_amount": application.get("requested_amount"),
        "approval_level": level,
        "status": "pending",
        "assigned_to": None,
        "assigned_to_name": None,
        "approved_amount": None,
        "approved_rate": None,
        "approved_tenure": None,
        "conditions": [],
        "rejection_reason": None,
        "decision_notes": None,
        "sla_due_date": now + timedelta(hours=sla_hours) if sla_hours > 0 else now,
        "sla_breached": False,
        "decided_at": None,
        "decided_by": None,
        "decided_by_name": None,
        "created_at": now,
        "updated_at": now,
    }
    store["approvals"][record_id] = record
    
    if level == "auto":
        record["status"] = "approved"
        record["approved_amount"] = assessment.get("recommended_amount")
        record["approved_rate"] = assessment.get("recommended_rate")
        record["approved_tenure"] = application.get("tenure_months")
        record["decided_at"] = now
        record["decision_notes"] = "Auto-approved based on risk assessment"
        
        application["status"] = "approved"
        application["approved_amount"] = record["approved_amount"]
        application["interest_rate"] = record["approved_rate"]
        application["approved_at"] = now
        application["updated_at"] = now


# Approval Service
def get_approvals(store: dict[str, Any], application_id: str = None, status: str = None,
                  approval_level: str = None, assigned_to: str = None,
                  from_date: date = None, to_date: date = None,
                  sort_by: str = "created_at", order: str = "desc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store["approvals"].values())
    
    now = datetime.utcnow()
    for item in items:
        if item.get("status") == "pending" and item.get("sla_due_date"):
            item["sla_breached"] = now > item["sla_due_date"]
    
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if approval_level:
        items = [i for i in items if i.get("approval_level") == approval_level]
    
    if assigned_to:
        items = [i for i in items if i.get("assigned_to") == assigned_to]
    
    if from_date:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() >= from_date]
    
    if to_date:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() <= to_date]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    return _paginate(items, page, page_size)


def get_approval(store: dict[str, Any], approval_id: str) -> Optional[dict]:
    approval = store["approvals"].get(approval_id)
    if approval:
        now = datetime.utcnow()
        if approval.get("status") == "pending" and approval.get("sla_due_date"):
            approval["sla_breached"] = now > approval["sla_due_date"]
    return approval


def submit_approval_decision(store: dict[str, Any], approval_id: str, data: ApprovalDecision) -> Optional[dict]:
    record = store["approvals"].get(approval_id)
    if not record:
        return None
    
    if record.get("status") not in ["pending"]:
        return {"error": "Approval is not in pending status"}
    
    application = store["loan_applications"].get(record.get("application_id"))
    if not application:
        return {"error": "Application not found"}
    
    now = datetime.utcnow()
    
    if data.decision == "approved":
        record["status"] = "approved"
        record["approved_amount"] = data.approved_amount
        record["approved_rate"] = data.approved_rate
        record["approved_tenure"] = data.approved_tenure
        
        application["status"] = "approved"
        application["approved_amount"] = data.approved_amount
        application["interest_rate"] = data.approved_rate
        application["approved_at"] = now
    elif data.decision == "rejected":
        record["status"] = "rejected"
        record["rejection_reason"] = data.rejection_reason
        
        application["status"] = "rejected"
        application["rejection_reason"] = data.rejection_reason
    else:
        record["status"] = "conditional"
        record["conditions"] = data.conditions or []
        record["approved_amount"] = data.approved_amount
        record["approved_rate"] = data.approved_rate
    
    record["decision_notes"] = data.decision_notes
    record["decided_at"] = now
    record["updated_at"] = now
    application["updated_at"] = now
    
    return record


def escalate_approval(store: dict[str, Any], approval_id: str, data: ApprovalEscalate) -> Optional[dict]:
    record = store["approvals"].get(approval_id)
    if not record:
        return None
    
    if record.get("status") != "pending":
        return {"error": "Only pending approvals can be escalated"}
    
    current_level = record.get("approval_level")
    level_order = ["auto", "manager", "director", "committee"]
    
    if data.target_level:
        target_level = data.target_level
    else:
        current_idx = level_order.index(current_level) if current_level in level_order else 0
        target_level = level_order[min(current_idx + 1, len(level_order) - 1)]
    
    sla_hours = {"manager": 24, "director": 48, "committee": 72}.get(target_level, 72)
    
    now = datetime.utcnow()
    record["status"] = "escalated"
    record["updated_at"] = now
    
    new_record_id = str(uuid.uuid4())
    new_record = {
        "id": new_record_id,
        "application_id": record.get("application_id"),
        "application_number": record.get("application_number"),
        "customer_name": record.get("customer_name"),
        "requested_amount": record.get("requested_amount"),
        "approval_level": target_level,
        "status": "pending",
        "assigned_to": None,
        "assigned_to_name": None,
        "approved_amount": None,
        "approved_rate": None,
        "approved_tenure": None,
        "conditions": [],
        "rejection_reason": None,
        "decision_notes": f"Escalated from {current_level}: {data.escalation_reason}",
        "sla_due_date": now + timedelta(hours=sla_hours),
        "sla_breached": False,
        "decided_at": None,
        "decided_by": None,
        "decided_by_name": None,
        "created_at": now,
        "updated_at": now,
    }
    store["approvals"][new_record_id] = new_record
    
    return record


def assign_approval(store: dict[str, Any], approval_id: str, data: ApprovalAssign) -> Optional[dict]:
    record = store["approvals"].get(approval_id)
    if not record:
        return None
    
    user = store["users"].get(data.assigned_to)
    if not user:
        return {"error": "User not found"}
    
    now = datetime.utcnow()
    record["assigned_to"] = data.assigned_to
    record["assigned_to_name"] = user.get("full_name")
    record["updated_at"] = now
    
    return record


# Disbursement Service
def create_disbursement(store: dict[str, Any], data: DisbursementCreate) -> dict:
    application = store["loan_applications"].get(data.application_id)
    if not application:
        return {"error": "Loan application not found"}
    
    if application.get("status") != "approved":
        return {"error": "Application must be approved before disbursement"}
    
    for d in store["disbursements"].values():
        if d.get("application_id") == data.application_id and d.get("status") != "reversed":
            return {"error": "Disbursement already exists for this application"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "disbursement_number": _next_disbursement_number(store),
        "application_id": data.application_id,
        "application_number": application.get("application_number"),
        "customer_name": application.get("customer_name"),
        "amount": data.amount,
        "channel": data.channel,
        "beneficiary_account_hash": _hash_value(data.beneficiary_account_number),
        "beneficiary_account_masked": _mask_account(data.beneficiary_account_number),
        "beneficiary_ifsc": data.beneficiary_ifsc,
        "beneficiary_name": data.beneficiary_name,
        "status": "pending",
        "bank_reference_number": None,
        "failure_reason": None,
        "reversal_reason": None,
        "scheduled_date": data.scheduled_date,
        "processed_at": None,
        "aml_check_passed": False,
        "account_verified": False,
        "created_at": now,
        "updated_at": now,
    }
    store["disbursements"][record_id] = record
    return record


def get_disbursements(store: dict[str, Any], application_id: str = None, status: str = None,
                      channel: str = None, from_date: date = None, to_date: date = None,
                      min_amount: float = None, max_amount: float = None,
                      sort_by: str = "created_at", order: str = "desc",
                      page: int = 1, page_size: int = 20) -> dict:
    items = list(store["disbursements"].values())
    
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if channel:
        items = [i for i in items if i.get("channel") == channel]
    
    if from_date:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() >= from_date]
    
    if to_date:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() <= to_date]
    
    if min_amount is not None:
        items = [i for i in items if (i.get("amount") or 0) >= min_amount]
    
    if max_amount is not None:
        items = [i for i in items if (i.get("amount") or 0) <= max_amount]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    return _paginate(items, page, page_size)


def get_disbursement(store: dict[str, Any], disbursement_id: str) -> Optional[dict]:
    return store["disbursements"].get(disbursement_id)


def process_disbursement(store: dict[str, Any], disbursement_id: str) -> Optional[dict]:
    record = store["disbursements"].get(disbursement_id)
    if not record:
        return None
    
    if record.get("status") != "pending":
        return {"error": "Only pending disbursements can be processed"}
    
    now = datetime.utcnow()
    record["status"] = "processing"
    record["aml_check_passed"] = True
    record["updated_at"] = now
    
    record["status"] = "completed"
    record["bank_reference_number"] = f"REF{uuid.uuid4().hex[:12].upper()}"
    record["processed_at"] = now
    record["updated_at"] = now
    
    application = store["loan_applications"].get(record.get("application_id"))
    if application:
        application["status"] = "disbursed"
        application["updated_at"] = now
        
        _create_loan_from_disbursement(store, record, application)
    
    return record


def _create_loan_from_disbursement(store: dict[str, Any], disbursement: dict, application: dict):
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    today = date.today()
    
    amount = disbursement.get("amount")
    rate = application.get("interest_rate", 12)
    tenure = application.get("tenure_months", 12)
    
    monthly_rate = rate / 100 / 12
    if monthly_rate > 0:
        emi = amount * monthly_rate * ((1 + monthly_rate) ** tenure) / (((1 + monthly_rate) ** tenure) - 1)
    else:
        emi = amount / tenure
    
    first_emi = today + timedelta(days=30)
    last_emi = today + timedelta(days=30 * tenure)
    
    record = {
        "id": record_id,
        "loan_number": _next_loan_number(store),
        "application_id": application.get("id"),
        "customer_id": application.get("customer_id"),
        "customer_name": application.get("customer_name"),
        "disbursed_amount": amount,
        "interest_rate": rate,
        "tenure_months": tenure,
        "emi_amount": round(emi, 2),
        "disbursement_date": today,
        "first_emi_date": first_emi,
        "last_emi_date": last_emi,
        "status": "active",
        "principal_outstanding": amount,
        "interest_outstanding": 0,
        "penalty_outstanding": 0,
        "total_outstanding": amount,
        "emis_paid": 0,
        "emis_remaining": tenure,
        "next_emi_date": first_emi,
        "next_emi_amount": round(emi, 2),
        "dpd": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["loans"][record_id] = record


def reverse_disbursement(store: dict[str, Any], disbursement_id: str, data: DisbursementReverse) -> Optional[dict]:
    record = store["disbursements"].get(disbursement_id)
    if not record:
        return None
    
    if record.get("status") != "completed":
        return {"error": "Only completed disbursements can be reversed"}
    
    processed_at = record.get("processed_at")
    if processed_at and (datetime.utcnow() - processed_at).total_seconds() > 86400:
        return {"error": "Disbursement can only be reversed within 24 hours"}
    
    now = datetime.utcnow()
    record["status"] = "reversed"
    record["reversal_reason"] = data.reversal_reason
    record["updated_at"] = now
    
    return record


def verify_beneficiary_account(store: dict[str, Any], disbursement_id: str) -> Optional[dict]:
    record = store["disbursements"].get(disbursement_id)
    if not record:
        return None
    
    now = datetime.utcnow()
    record["account_verified"] = True
    record["updated_at"] = now
    
    return {
        "verified": True,
        "account_holder_name": record.get("beneficiary_name"),
        "verification_status": "verified"
    }


# EMI Schedule Service
def create_emi_schedule(store: dict[str, Any], data: EmiScheduleCreate) -> dict:
    application = store["loan_applications"].get(data.application_id)
    if not application:
        return {"error": "Loan application not found"}
    
    for s in store["emi_schedules"].values():
        if s.get("application_id") == data.application_id:
            return {"error": "EMI schedule already exists for this application"}
    
    principal = data.principal_amount
    rate = data.interest_rate
    tenure = data.tenure_months
    
    monthly_rate = rate / 100 / 12
    if monthly_rate > 0:
        emi = principal * monthly_rate * ((1 + monthly_rate) ** tenure) / (((1 + monthly_rate) ** tenure) - 1)
    else:
        emi = principal / tenure
    
    total_payment = emi * tenure
    total_interest = total_payment - principal
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    end_date = data.start_date + timedelta(days=30 * tenure)
    
    record = {
        "id": record_id,
        "application_id": data.application_id,
        "loan_number": None,
        "customer_name": application.get("customer_name"),
        "principal_amount": principal,
        "interest_rate": rate,
        "tenure_months": tenure,
        "emi_amount": round(emi, 2),
        "total_interest": round(total_interest, 2),
        "total_payment": round(total_payment, 2),
        "start_date": data.start_date,
        "end_date": end_date,
        "emi_day": data.emi_day or 5,
        "status": "active",
        "emis_paid": 0,
        "emis_remaining": tenure,
        "principal_paid": 0,
        "interest_paid": 0,
        "principal_outstanding": principal,
        "nach_mandate_id": None,
        "nach_status": None,
        "created_at": now,
        "updated_at": now,
    }
    store["emi_schedules"][record_id] = record
    
    balance = principal
    current_date = data.start_date
    for i in range(1, tenure + 1):
        interest_component = balance * monthly_rate
        principal_component = emi - interest_component
        closing_balance = balance - principal_component
        
        installment = {
            "id": str(uuid.uuid4()),
            "schedule_id": record_id,
            "installment_number": i,
            "due_date": current_date,
            "emi_amount": round(emi, 2),
            "principal_component": round(principal_component, 2),
            "interest_component": round(interest_component, 2),
            "opening_balance": round(balance, 2),
            "closing_balance": round(max(0, closing_balance), 2),
            "amount_paid": 0,
            "penalty_amount": 0,
            "status": "pending",
            "paid_date": None,
            "days_overdue": 0,
        }
        store["emi_installments"][installment["id"]] = installment
        
        balance = closing_balance
        current_date = current_date + timedelta(days=30)
    
    return record


def get_emi_schedules(store: dict[str, Any], application_id: str = None, customer_id: str = None,
                      status: str = None, sort_by: str = "created_at", order: str = "desc",
                      page: int = 1, page_size: int = 20) -> dict:
    items = list(store["emi_schedules"].values())
    
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    if customer_id:
        customer_apps = [a["id"] for a in store["loan_applications"].values() if a.get("customer_id") == customer_id]
        items = [i for i in items if i.get("application_id") in customer_apps]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    return _paginate(items, page, page_size)


def get_emi_schedule(store: dict[str, Any], schedule_id: str) -> Optional[dict]:
    return store["emi_schedules"].get(schedule_id)


def list_emi_installments(store: dict[str, Any], schedule_id: str, status: str = None,
                          from_date: date = None, to_date: date = None) -> Optional[dict]:
    schedule = store["emi_schedules"].get(schedule_id)
    if not schedule:
        return None
    
    items = [i for i in store["emi_installments"].values() if i.get("schedule_id") == schedule_id]
    
    today = date.today()
    for item in items:
        if item.get("status") == "pending" and item.get("due_date") and item["due_date"] < today:
            item["status"] = "overdue"
            item["days_overdue"] = (today - item["due_date"]).days
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if from_date:
        items = [i for i in items if i.get("due_date") and i["due_date"] >= from_date]
    
    if to_date:
        items = [i for i in items if i.get("due_date") and i["due_date"] <= to_date]
    
    items.sort(key=lambda i: i.get("installment_number", 0))
    
    return {"items": items}


def calculate_emi(data: EmiCalculateRequest) -> dict:
    principal = data.principal
    rate = data.interest_rate
    tenure = data.tenure_months
    
    monthly_rate = rate / 100 / 12
    if monthly_rate > 0:
        emi = principal * monthly_rate * ((1 + monthly_rate) ** tenure) / (((1 + monthly_rate) ** tenure) - 1)
    else:
        emi = principal / tenure
    
    total_payment = emi * tenure
    total_interest = total_payment - principal
    
    return {
        "emi_amount": round(emi, 2),
        "total_interest": round(total_interest, 2),
        "total_payment": round(total_payment, 2)
    }


# Payment Service
def record_payment(store: dict[str, Any], data: PaymentCreate) -> dict:
    application = store["loan_applications"].get(data.application_id)
    if not application:
        return {"error": "Loan application not found"}
    
    loan = None
    for l in store["loans"].values():
        if l.get("application_id") == data.application_id:
            loan = l
            break
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    principal_component = data.amount * 0.7
    interest_component = data.amount * 0.25
    penalty_component = data.amount * 0.05
    
    installment_number = None
    if data.installment_id:
        installment = store["emi_installments"].get(data.installment_id)
        if installment:
            installment_number = installment.get("installment_number")
            installment["amount_paid"] = data.amount
            installment["status"] = "paid"
            installment["paid_date"] = data.payment_date
            
            principal_component = installment.get("principal_component", principal_component)
            interest_component = installment.get("interest_component", interest_component)
            penalty_component = installment.get("penalty_amount", 0)
    
    record = {
        "id": record_id,
        "payment_number": _next_payment_number(store),
        "application_id": data.application_id,
        "loan_number": loan.get("loan_number") if loan else None,
        "customer_name": application.get("customer_name"),
        "schedule_id": data.schedule_id,
        "installment_id": data.installment_id,
        "installment_number": installment_number,
        "amount": data.amount,
        "principal_component": round(principal_component, 2),
        "interest_component": round(interest_component, 2),
        "penalty_component": round(penalty_component, 2),
        "payment_type": data.payment_type,
        "payment_mode": data.payment_mode,
        "payment_reference": data.payment_reference,
        "status": "completed",
        "failure_reason": None,
        "payment_date": data.payment_date,
        "processed_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store["payments"][record_id] = record
    
    if loan:
        loan["principal_outstanding"] = max(0, loan.get("principal_outstanding", 0) - principal_component)
        loan["interest_outstanding"] = max(0, loan.get("interest_outstanding", 0) - interest_component)
        loan["penalty_outstanding"] = max(0, loan.get("penalty_outstanding", 0) - penalty_component)
        loan["total_outstanding"] = loan["principal_outstanding"] + loan["interest_outstanding"] + loan["penalty_outstanding"]
        loan["emis_paid"] = loan.get("emis_paid", 0) + 1
        loan["emis_remaining"] = max(0, loan.get("emis_remaining", 0) - 1)
        loan["updated_at"] = now
        
        if loan["principal_outstanding"] <= 0:
            loan["status"] = "closed"
    
    if data.schedule_id:
        schedule = store["emi_schedules"].get(data.schedule_id)
        if schedule:
            schedule["emis_paid"] = schedule.get("emis_paid", 0) + 1
            schedule["emis_remaining"] = max(0, schedule.get("emis_remaining", 0) - 1)
            schedule["principal_paid"] = schedule.get("principal_paid", 0) + principal_component
            schedule["interest_paid"] = schedule.get("interest_paid", 0) + interest_component
            schedule["principal_outstanding"] = max(0, schedule.get("principal_outstanding", 0) - principal_component)
            schedule["updated_at"] = now
    
    return record


def get_payments(store: dict[str, Any], application_id: str = None, customer_id: str = None,
                 schedule_id: str = None, status: str = None, payment_type: str = None,
                 payment_mode: str = None, from_date: date = None, to_date: date = None,
                 sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["payments"].values())
    
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    if customer_id:
        customer_apps = [a["id"] for a in store["loan_applications"].values() if a.get("customer_id") == customer_id]
        items = [i for i in items if i.get("application_id") in customer_apps]
    
    if schedule_id:
        items = [i for i in items if i.get("schedule_id") == schedule_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if payment_type:
        items = [i for i in items if i.get("payment_type") == payment_type]
    
    if payment_mode:
        items = [i for i in items if i.get("payment_mode") == payment_mode]
    
    if from_date:
        items = [i for i in items if i.get("payment_date") and i["payment_date"] >= from_date]
    
    if to_date:
        items = [i for i in items if i.get("payment_date") and i["payment_date"] <= to_date]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    return _paginate(items, page, page_size)


def get_payment(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    return store["payments"].get(payment_id)


def get_payment_receipt(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    payment = store["payments"].get(payment_id)
    if not payment:
        return None
    
    loan = None
    for l in store["loans"].values():
        if l.get("application_id") == payment.get("application_id"):
            loan = l
            break
    
    return {
        "receipt_number": f"RCP-{payment['payment_number']}",
        "payment_id": payment["id"],
        "loan_number": payment.get("loan_number"),
        "customer_name": payment.get("customer_name"),
        "payment_date": payment.get("payment_date"),
        "amount": payment.get("amount"),
        "payment_mode": payment.get("payment_mode"),
        "payment_reference": payment.get("payment_reference"),
        "principal_component": payment.get("principal_component"),
        "interest_component": payment.get("interest_component"),
        "penalty_component": payment.get("penalty_component"),
        "outstanding_after_payment": loan.get("total_outstanding", 0) if loan else 0,
        "generated_at": datetime.utcnow(),
    }


# Loan Service
def get_loans(store: dict[str, Any], customer_id: str = None, status: str = None,
              search: str = None, min_outstanding: float = None, max_outstanding: float = None,
              sort_by: str = "created_at", order: str = "desc",
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store["loans"].values())
    
    for item in items:
        item["total_outstanding"] = (item.get("principal_outstanding", 0) +
                                     item.get("interest_outstanding", 0) +
                                     item.get("penalty_outstanding", 0))
    
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("loan_number", "")).lower()
                 or search_lower in str(i.get("customer_name", "")).lower()]
    
    if min_outstanding is not None:
        items = [i for i in items if i.get("total_outstanding", 0) >= min_outstanding]
    
    if max_outstanding is not None:
        items = [i for i in items if i.get("total_outstanding", 0) <= max_outstanding]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    return _paginate(items, page, page_size)


def get_loan(store: dict[str, Any], loan_id: str) -> Optional[dict]:
    loan = store["loans"].get(loan_id)
    if loan:
        loan["total_outstanding"] = (loan.get("principal_outstanding", 0) +
                                     loan.get("interest_outstanding", 0) +
                                     loan.get("penalty_outstanding", 0))
    return loan


def get_loan_statement(store: dict[str, Any], loan_id: str, from_date: date = None, to_date: date = None) -> Optional[dict]:
    loan = store["loans"].get(loan_id)
    if not loan:
        return None
    
    if not from_date:
        from_date = loan.get("disbursement_date", date.today() - timedelta(days=90))
    if not to_date:
        to_date = date.today()
    
    payments = [p for p in store["payments"].values()
                if p.get("application_id") == loan.get("application_id")
                and p.get("payment_date")
                and from_date <= p["payment_date"] <= to_date]
    
    transactions = []
    balance = loan.get("disbursed_amount", 0)
    
    transactions.append({
        "date": loan.get("disbursement_date", from_date),
        "description": "Loan Disbursement",
        "debit": loan.get("disbursed_amount"),
        "credit": None,
        "balance": balance,
        "reference": loan.get("loan_number"),
    })
    
    for payment in sorted(payments, key=lambda p: p["payment_date"]):
        balance = balance - payment.get("amount", 0)
        transactions.append({
            "date": payment["payment_date"],
            "description": f"{payment.get('payment_type', 'Payment').upper()} Payment",
            "debit": None,
            "credit": payment.get("amount"),
            "balance": max(0, balance),
            "reference": payment.get("payment_number"),
        })
    
    total_debits = sum(t.get("debit") or 0 for t in transactions)
    total_credits = sum(t.get("credit") or 0 for t in transactions)
    
    return {
        "loan_id": loan_id,
        "loan_number": loan.get("loan_number"),
        "customer_name": loan.get("customer_name"),
        "statement_from": from_date,
        "statement_to": to_date,
        "opening_balance": loan.get("disbursed_amount", 0),
        "closing_balance": max(0, transactions[-1]["balance"]) if transactions else 0,
        "total_debits": total_debits,
        "total_credits": total_credits,
        "transactions": transactions,
        "generated_at": datetime.utcnow(),
    }


def get_foreclosure_quote(store: dict[str, Any], loan_id: str, as_of_date: date = None) -> Optional[dict]:
    loan = store["loans"].get(loan_id)
    if not loan:
        return None
    
    if not as_of_date:
        as_of_date = date.today()
    
    principal = loan.get("principal_outstanding", 0)
    interest = loan.get("interest_outstanding", 0)
    penalty = loan.get("penalty_outstanding", 0)
    foreclosure_charges = principal * 0.02
    
    total = principal + interest + penalty + foreclosure_charges
    
    return {
        "loan_id": loan_id,
        "quote_date": as_of_date,
        "principal_outstanding": round(principal, 2),
        "interest_due": round(interest, 2),
        "penalty_due": round(penalty, 2),
        "foreclosure_charges": round(foreclosure_charges, 2),
        "total_amount": round(total, 2),
        "valid_until": as_of_date + timedelta(days=7),
    }


# Audit Log Service
def get_audit_logs(store: dict[str, Any], entity_type: str = None, entity_id: str = None,
                   action: str = None, performed_by: str = None,
                   from_date: datetime = None, to_date: datetime = None,
                   sort_by: str = "created_at", order: str = "desc",
                   page: int = 1, page_size: int = 20) -> dict:
    items = list(store["audit_logs"].values())
    
    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]
    
    if entity_id:
        items = [i for i in items if i.get("entity_id") == entity_id]
    
    if action:
        items = [i for i in items if i.get("action") == action]
    
    if performed_by:
        items = [i for i in items if i.get("performed_by") == performed_by]
    
    if from_date:
        items = [i for i in items if i.get("created_at") and i["created_at"] >= from_date]
    
    if to_date:
        items = [i for i in items if i.get("created_at") and i["created_at"] <= to_date]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    return _paginate(items, page, page_size)


def get_audit_log(store: dict[str, Any], log_id: str) -> Optional[dict]:
    return store["audit_logs"].get(log_id)


# Dashboard Service
def get_dashboard_stats(store: dict[str, Any], from_date: date = None, to_date: date = None) -> dict:
    applications = list(store["loan_applications"].values())
    loans = list(store["loans"].values())
    payments = list(store["payments"].values())
    approvals = list(store["approvals"].values())
    disbursements = list(store["disbursements"].values())
    installments = list(store["emi_installments"].values())
    
    if from_date:
        applications = [a for a in applications if a.get("created_at") and a["created_at"].date() >= from_date]
    if to_date:
        applications = [a for a in applications if a.get("created_at") and a["created_at"].date() <= to_date]
    
    total_apps = len(applications)
    pending_apps = len([a for a in applications if a.get("status") in ["draft", "submitted", "under_review"]])
    approved_apps = len([a for a in applications if a.get("status") == "approved"])
    rejected_apps = len([a for a in applications if a.get("status") == "rejected"])
    
    total_disbursed = sum(d.get("amount", 0) for d in disbursements if d.get("status") == "completed")
    total_outstanding = sum(l.get("principal_outstanding", 0) + l.get("interest_outstanding", 0) + l.get("penalty_outstanding", 0) for l in loans)
    
    today = date.today()
    month_start = today.replace(day=1)
    mtd_payments = [p for p in payments if p.get("payment_date") and p["payment_date"] >= month_start]
    total_collections_mtd = sum(p.get("amount", 0) for p in mtd_payments)
    
    active_loans = len([l for l in loans if l.get("status") == "active"])
    delinquent_loans = len([l for l in loans if l.get("dpd", 0) > 0])
    npa_amount = sum(l.get("principal_outstanding", 0) for l in loans if l.get("dpd", 0) > 90)
    
    approval_rate = (approved_apps / total_apps * 100) if total_apps > 0 else 0
    avg_ticket = (total_disbursed / len([d for d in disbursements if d.get("status") == "completed"])) if disbursements else 0
    
    pending_approvals = len([a for a in approvals if a.get("status") == "pending"])
    pending_disbursements = len([d for d in disbursements if d.get("status") == "pending"])
    
    overdue_emis = len([i for i in installments if i.get("status") == "overdue" or
                        (i.get("status") == "pending" and i.get("due_date") and i["due_date"] < today)])
    
    return {
        "total_applications": total_apps,
        "pending_applications": pending_apps,
        "approved_applications": approved_apps,
        "rejected_applications": rejected_apps,
        "total_disbursed_amount": round(total_disbursed, 2),
        "total_outstanding": round(total_outstanding, 2),
        "total_collections_mtd": round(total_collections_mtd, 2),
        "active_loans": active_loans,
        "delinquent_loans": delinquent_loans,
        "npa_amount": round(npa_amount, 2),
        "approval_rate": round(approval_rate, 2),
        "average_ticket_size": round(avg_ticket, 2),
        "average_processing_time_hours": 24.5,
        "pending_approvals": pending_approvals,
        "pending_disbursements": pending_disbursements,
        "overdue_emis": overdue_emis,
    }


def get_applications_trend(store: dict[str, Any], period: str, from_date: date = None, to_date: date = None) -> dict:
    applications = list(store["loan_applications"].values())
    disbursements = list(store["disbursements"].values())
    
    if not from_date:
        from_date = date.today() - timedelta(days=30)
    if not to_date:
        to_date = date.today()
    
    applications = [a for a in applications if a.get("created_at") and from_date <= a["created_at"].date() <= to_date]
    
    data = []
    current = from_date
    while current <= to_date:
        if period == "daily":
            period_apps = [a for a in applications if a["created_at"].date() == current]
            period_label = current.strftime("%Y-%m-%d")
            next_date = current + timedelta(days=1)
        elif period == "weekly":
            week_end = current + timedelta(days=7)
            period_apps = [a for a in applications if current <= a["created_at"].date() < week_end]
            period_label = f"Week of {current.strftime('%Y-%m-%d')}"
            next_date = week_end
        else:
            month_end = (current.replace(day=28) + timedelta(days=4)).replace(day=1) - timedelta(days=1)
            period_apps = [a for a in applications if current.month == a["created_at"].month and current.year == a["created_at"].year]
            period_label = current.strftime("%Y-%m")
            next_date = (current.replace(day=28) + timedelta(days=4)).replace(day=1)
        
        approved = len([a for a in period_apps if a.get("status") == "approved"])
        rejected = len([a for a in period_apps if a.get("status") == "rejected"])
        
        period_disb = [d for d in disbursements if d.get("processed_at") and
                       d["processed_at"].date() >= current and d["processed_at"].date() < next_date]
        disbursed_amount = sum(d.get("amount", 0) for d in period_disb if d.get("status") == "completed")
        
        data.append({
            "period": period_label,
            "applications": len(period_apps),
            "approved": approved,
            "rejected": rejected,
            "disbursed_amount": round(disbursed_amount, 2),
        })
        
        current = next_date
        if period == "monthly" and current > to_date:
            break
    
    return {"data": data}


def get_risk_distribution(store: dict[str, Any], from_date: date = None, to_date: date = None) -> dict:
    assessments = list(store["risk_assessments"].values())
    
    if from_date:
        assessments = [a for a in assessments if a.get("created_at") and a["created_at"].date() >= from_date]
    if to_date:
        assessments = [a for a in assessments if a.get("created_at") and a["created_at"].date() <= to_date]
    
    grades = ["A", "B", "C", "D", "E", "F"]
    total = len(assessments)
    
    distribution = []
    for grade in grades:
        count = len([a for a in assessments if a.get("risk_grade") == grade])
        percentage = (count / total * 100) if total > 0 else 0
        distribution.append({
            "grade": grade,
            "count": count,
            "percentage": round(percentage, 2),
        })
    
    return {"distribution": distribution}


# Notification Service
def create_notification(store: dict[str, Any], data: NotificationCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    recipient_name = None
    customer = store["customers"].get(data.recipient_id)
    if customer:
        recipient_name = customer.get("full_name")
    else:
        user = store["users"].get(data.recipient_id)
        if user:
            recipient_name = user.get("full_name")
    
    record = {
        "id": record_id,
        "recipient_id": data.recipient_id,
        "recipient_name": recipient_name,
        "type": data.type,
        "channel": data.channel,
        "subject": data.subject,
        "content": data.content,
        "status": "pending",
        "failure_reason": None,
        "scheduled_at": data.scheduled_at,
        "sent_at": None,
        "read_at": None,
        "created_at": now,
    }
    store["notifications"][record_id] = record
    
    if not data.scheduled_at or data.scheduled_at <= now:
        record["status"] = "sent"
        record["sent_at"] = now
    
    return record


def get_notifications(store: dict[str, Any], recipient_id: str = None, type: str = None,
                      status: str = None, channel: str = None,
                      from_date: date = None, to_date: date = None,
                      page: int = 1, page_size: int = 20) -> dict:
    items = list(store["notifications"].values())
    
    if recipient_id:
        items = [i for i in items if i.get("recipient_id") == recipient_id]
    
    if type:
        items = [i for i in items if i.get("type") == type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if channel:
        items = [i for i in items if i.get("channel") == channel]
    
    if from_date:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() >= from_date]
    
    if to_date:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() <= to_date]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    return _paginate(items, page, page_size)


def get_notification(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    return store["notifications"].get(notification_id)


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    record = store["notifications"].get(notification_id)
    if not record:
        return None
    
    record["status"] = "read"
    record["read_at"] = datetime.utcnow()
    return record


# User Service
def create_user(store: dict[str, Any], data: UserCreate) -> dict:
    for u in store["users"].values():
        if u.get("email") == data.email:
            return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "email": data.email,
        "full_name": data.full_name,
        "role": data.role,
        "department": data.department,
        "mobile_number": data.mobile_number,
        "status": "active",
        "last_login_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][record_id] = record
    return record


def get_users(store: dict[str, Any], search: str = None, role: str = None,
              status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["users"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("full_name", "")).lower()
                 or search_lower in str(i.get("email", "")).lower()]
    
    if role:
        items = [i for i in items if i.get("role") == role]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    return _paginate(items, page, page_size)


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
    if user_id not in store["users"]:
        return False
    
    store["users"][user_id]["status"] = "inactive"
    store["users"][user_id]["updated_at"] = datetime.utcnow()
    return True


# Report Services
def get_disbursement_summary_report(store: dict[str, Any], from_date: date, to_date: date, group_by: str = None) -> dict:
    disbursements = [d for d in store["disbursements"].values()
                     if d.get("status") == "completed"
                     and d.get("processed_at")
                     and from_date <= d["processed_at"].date() <= to_date]
    
    total_count = len(disbursements)
    total_amount = sum(d.get("amount", 0) for d in disbursements)
    
    by_channel = {}
    for d in disbursements:
        channel = d.get("channel", "unknown")
        if channel not in by_channel:
            by_channel[channel] = {"channel": channel, "count": 0, "amount": 0}
        by_channel[channel]["count"] += 1
        by_channel[channel]["amount"] += d.get("amount", 0)
    
    by_period = []
    if group_by == "daily":
        current = from_date
        while current <= to_date:
            period_disb = [d for d in disbursements if d["processed_at"].date() == current]
            by_period.append({
                "period": current.strftime("%Y-%m-%d"),
                "count": len(period_disb),
                "amount": sum(d.get("amount", 0) for d in period_disb),
            })
            current += timedelta(days=1)
    
    return {
        "from_date": from_date,
        "to_date": to_date,
        "total_disbursements": total_count,
        "total_amount": round(total_amount, 2),
        "by_channel": list(by_channel.values()),
        "by_period": by_period,
    }


def get_collection_summary_report(store: dict[str, Any], from_date: date, to_date: date, group_by: str = None) -> dict:
    payments = [p for p in store["payments"].values()
                if p.get("status") == "completed"
                and p.get("payment_date")
                and from_date <= p["payment_date"] <= to_date]
    
    total_count = len(payments)
    total_amount = sum(p.get("amount", 0) for p in payments)
    principal = sum(p.get("principal_component", 0) for p in payments)
    interest = sum(p.get("interest_component", 0) for p in payments)
    penalty = sum(p.get("penalty_component", 0) for p in payments)
    
    by_mode = {}
    for p in payments:
        mode = p.get("payment_mode", "unknown")
        if mode not in by_mode:
            by_mode[mode] = {"mode": mode, "count": 0, "amount": 0}
        by_mode[mode]["count"] += 1
        by_mode[mode]["amount"] += p.get("amount", 0)
    
    by_period = []
    
    return {
        "from_date": from_date,
        "to_date": to_date,
        "total_collections": total_count,
        "total_amount": round(total_amount, 2),
        "principal_collected": round(principal, 2),
        "interest_collected": round(interest, 2),
        "penalty_collected": round(penalty, 2),
        "by_mode": list(by_mode.values()),
        "by_period": by_period,
    }


def get_delinquency_report(store: dict[str, Any], as_of_date: date = None, bucket: str = None) -> dict:
    if not as_of_date:
        as_of_date = date.today()
    
    loans = [l for l in store["loans"].values() if l.get("status") == "active"]
    
    delinquent_loans = [l for l in loans if l.get("dpd", 0) > 0]
    total_delinquent = sum(l.get("principal_outstanding", 0) for l in delinquent_loans)
    
    buckets = {
        "0-30": {"bucket": "0-30", "loan_count": 0, "principal_outstanding": 0, "percentage_of_portfolio": 0},
        "31-60": {"bucket": "31-60", "loan_count": 0, "principal_outstanding": 0, "percentage_of_portfolio": 0},
        "61-90": {"bucket": "61-90", "loan_count": 0, "principal_outstanding": 0, "percentage_of_portfolio": 0},
        "90+": {"bucket": "90+", "loan_count": 0, "principal_outstanding": 0, "percentage_of_portfolio": 0},
    }
    
    total_portfolio = sum(l.get("principal_outstanding", 0) for l in loans)
    
    for loan in delinquent_loans:
        dpd = loan.get("dpd", 0)
        principal = loan.get("principal_outstanding", 0)
        
        if dpd <= 30:
            buckets["0-30"]["loan_count"] += 1
            buckets["0-30"]["principal_outstanding"] += principal
        elif dpd <= 60:
            buckets["31-60"]["loan_count"] += 1
            buckets["31-60"]["principal_outstanding"] += principal
        elif dpd <= 90:
            buckets["61-90"]["loan_count"] += 1
            buckets["61-90"]["principal_outstanding"] += principal
        else:
            buckets["90+"]["loan_count"] += 1
            buckets["90+"]["principal_outstanding"] += principal
    
    for b in buckets.values():
        b["percentage_of_portfolio"] = round((b["principal_outstanding"] / total_portfolio * 100) if total_portfolio > 0 else 0, 2)
    
    bucket_list = list(buckets.values())
    if bucket:
        bucket_list = [b for b in bucket_list if b["bucket"] == bucket]
    
    return {
        "as_of_date": as_of_date,
        "total_delinquent_loans": len(delinquent_loans),
        "total_delinquent_amount": round(total_delinquent, 2),
        "by_bucket": bucket_list,
    }


def get_portfolio_summary_report(store: dict[str, Any], as_of_date: date = None) -> dict:
    if not as_of_date:
        as_of_date = date.today()
    
    loans = list(store["loans"].values())
    active_loans = [l for l in loans if l.get("status") == "active"]
    
    total_loans = len(loans)
    active_count = len(active_loans)
    total_portfolio = sum(l.get("disbursed_amount", 0) for l in loans)
    total_outstanding = sum(l.get("principal_outstanding", 0) + l.get("interest_outstanding", 0) + l.get("penalty_outstanding", 0) for l in active_loans)
    
    avg_loan_size = (total_portfolio / total_loans) if total_loans > 0 else 0
    avg_rate = (sum(l.get("interest_rate", 0) for l in active_loans) / active_count) if active_count > 0 else 0
    avg_tenure = (sum(l.get("tenure_months", 0) for l in active_loans) / active_count) if active_count > 0 else 0
    
    npa_loans = [l for l in active_loans if l.get("dpd", 0) > 90]
    npa_amount = sum(l.get("principal_outstanding", 0) for l in npa_loans)
    npa_percentage = (npa_amount / total_outstanding * 100) if total_outstanding > 0 else 0
    
    return {
        "as_of_date": as_of_date,
        "total_loans": total_loans,
        "active_loans": active_count,
        "total_portfolio_value": round(total_portfolio, 2),
        "total_outstanding": round(total_outstanding, 2),
        "average_loan_size": round(avg_loan_size, 2),
        "average_interest_rate": round(avg_rate, 2),
        "average_tenure_months": int(avg_tenure),
        "npa_percentage": round(npa_percentage, 2),
        "collection_efficiency": 95.5,
    }


# Seed Data
def seed_data() -> None:
    store = get_store()
    
    if store["customers"]:
        return
    
    # Create Users
    users_data = [
        UserCreate(email="admin@loanportal.com", full_name="System Administrator", role="admin", department="IT"),
        UserCreate(email="john.manager@loanportal.com", full_name="John Smith", role="manager", department="Credit"),
        UserCreate(email="sarah.director@loanportal.com", full_name="Sarah Johnson", role="director", department="Risk"),
        UserCreate(email="mike.officer@loanportal.com", full_name="Mike Wilson", role="officer", department="Operations"),
    ]
    created_users = []
    for user_data in users_data:
        created_users.append(create_user(store, user_data))
    
    # Create Customers
    customers_data = [
        CustomerCreate(
            full_name="Rahul Sharma",
            email="rahul.sharma@email.com",
            mobile_number="9876543210",
            date_of_birth=date(1985, 5, 15),
            gender="male",
            address_line1="123 MG Road",
            city="Mumbai",
            state="Maharashtra",
            pincode="400001",
            employment_type="salaried",
            employer_name="Tech Solutions Pvt Ltd",
            monthly_income=85000
        ),
        CustomerCreate(
            full_name="Priya Patel",
            email="priya.patel@email.com",
            mobile_number="9876543211",
            date_of_birth=date(1990, 8, 22),
            gender="female",
            address_line1="456 Park Street",
            city="Bangalore",
            state="Karnataka",
            pincode="560001",
            employment_type="self_employed",
            employer_name="Patel Enterprises",
            monthly_income=120000
        ),
        CustomerCreate(
            full_name="Amit Kumar",
            email="amit.kumar@email.com",
            mobile_number="9876543212",
            date_of_birth=date(1988, 3, 10),
            gender="male",
            address_line1="789 Lake View",
            city="Delhi",
            state="Delhi",
            pincode="110001",
            employment_type="business",
            employer_name="Kumar Trading Co",
            monthly_income=150000
        ),
    ]
    
    created_customers = []
    for customer_data in customers_data:
        created_customers.append(create_customer(store, customer_data))
    
    # Submit KYC for customers
    kyc_data = [
        KycCreate(pan_number="ABCDE1234F", aadhaar_number="123456789012", pan_name="Rahul Sharma", aadhaar_name="Rahul Sharma"),
        KycCreate(pan_number="FGHIJ5678K", aadhaar_number="234567890123", pan_name="Priya Patel", aadhaar_name="Priya Patel"),
        KycCreate(pan_number="KLMNO9012P", aadhaar_number="345678901234", pan_name="Amit Kumar", aadhaar_name="Amit Kumar"),
    ]
    
    for i, customer in enumerate(created_customers):
        if "error" not in customer:
            submit_customer_kyc(store, customer["id"], kyc_data[i])
            verify_customer_kyc(store, customer["id"], KycVerify(verification_status="verified"))
    
    # Create Loan Applications
    loan_apps_data = [
        LoanApplicationCreate(
            customer_id=created_customers[0]["id"],
            requested_amount=500000,
            tenure_months=36,
            purpose="home_renovation",
            purpose_details="Kitchen and bathroom renovation",
            channel="web",
            is_draft=False
        ),
        LoanApplicationCreate(
            customer_id=created_customers[1]["id"],
            requested_amount=300000,
            tenure_months=24,
            purpose="business",
            purpose_details="Business expansion",
            channel="mobile",
            is_draft=False
        ),
        LoanApplicationCreate(
            customer_id=created_customers[2]["id"],
            requested_amount=200000,
            tenure_months=12,
            purpose="medical",
            purpose_details="Medical treatment",
            channel="api",
            is_draft=False
        ),
    ]
    
    created_applications = []
    for app_data in loan_apps_data:
        app = create_loan_application(store, app_data)
        if "error" not in app:
            created_applications.append(app)
    
    # Create Risk Assessments and trigger approvals
    for app in created_applications:
        assessment = create_risk_assessment(store, RiskAssessmentCreate(application_id=app["id"]))
        if "error" not in assessment:
            run_credit_check(store, assessment["id"])
            run_fraud_check(store, assessment["id"])
    
    # Process first disbursement
    first_app = store["loan_applications"].get(created_applications[0]["id"])
    if first_app and first_app.get("status") == "approved":
        disb = create_disbursement(store, DisbursementCreate(
            application_id=first_app["id"],
            amount=first_app.get("approved_amount", 450000),
            channel="neft",
            beneficiary_account_number="1234567890123456",
            beneficiary_ifsc="HDFC0001234",
            beneficiary_name="Rahul Sharma"
        ))
        if "error" not in disb:
            process_disbursement(store, disb["id"])
    
    # Create EMI schedule for disbursed loan
    first_loan = None
    for loan in store["loans"].values():
        if loan.get("application_id") == created_applications[0]["id"]:
            first_loan = loan
            break
    
    if first_loan:
        create_emi_schedule(store, EmiScheduleCreate(
            application_id=created_applications[0]["id"],
            principal_amount=first_loan["disbursed_amount"],
            interest_rate=first_loan["interest_rate"],
            tenure_months=first_loan["tenure_months"],
            start_date=date.today() + timedelta(days=30),
            emi_day=5
        ))
    
    # Create some notifications
    for customer in created_customers:
        if "error" not in customer:
            create_notification(store, NotificationCreate(
                recipient_id=customer["id"],
                type="application_status",
                channel="email",
                subject="Loan Application Update",
                content="Your loan application has been received and is being processed."
            ))
    
    # Create audit logs
    now = datetime.utcnow()
    for app in created_applications:
        log_id = str(uuid.uuid4())
        store["audit_logs"][log_id] = {
            "id": log_id,
            "entity_type": "loan_application",
            "entity_id": app["id"],
            "action": "create",
            "performed_by": created_users[0]["id"] if created_users else None,
            "performed_by_name": created_users[0]["full_name"] if created_users else None,
            "old_values": None,
            "new_values": {"status": "submitted"},
            "ip_address": "127.0.0.1",
            "user_agent": "Seed Script",
            "created_at": now,
        }