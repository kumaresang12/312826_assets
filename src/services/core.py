import uuid
import hashlib
import random
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    CustomerCreateRequest, CustomerUpdateRequest,
    CustomerAddressCreateRequest,
    CustomerEmploymentCreateRequest, CustomerEmploymentUpdateRequest,
    CustomerFinancialDetailsCreateRequest, CustomerFinancialDetailsUpdateRequest,
    LoanApplicationCreateRequest, LoanApplicationUpdateRequest,
    LoanApplicationDocumentCreateRequest,
    RiskAssessmentCreateRequest,
    CreditScoreFetchRequest,
    ApprovalRuleCreateRequest, ApprovalRuleUpdateRequest,
    ApprovalWorkflowCreateRequest, ApprovalDecisionRequest, RejectionRequest, EscalationRequest,
    BeneficiaryCreateRequest, BeneficiaryUpdateRequest,
    DisbursementCreateRequest,
    EMIScheduleGenerateRequest,
    EMIPaymentCreateRequest,
    PrepaymentRequest,
    NotificationCreateRequest
)
from src.database import get_store


def _mask_mobile(mobile: str) -> str:
    if len(mobile) >= 4:
        return "X" * (len(mobile) - 4) + mobile[-4:]
    return mobile


def _mask_pan(pan: str) -> str:
    if len(pan) >= 4:
        return pan[:2] + "X" * (len(pan) - 4) + pan[-2:]
    return pan


def _mask_account(account: str) -> str:
    if len(account) >= 4:
        return "X" * (len(account) - 4) + account[-4:]
    return account


def _hash_value(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()


def _next_customer_number(store: dict[str, Any]) -> str:
    count = len(store["customers"])
    return f"CUST-{count + 1:06d}"


def _next_application_number(store: dict[str, Any]) -> str:
    count = len(store["loan_applications"])
    return f"LA-{datetime.utcnow().strftime('%Y%m%d')}-{count + 1:04d}"


def _next_loan_number(store: dict[str, Any]) -> str:
    count = len(store["loans"])
    return f"LN-{datetime.utcnow().strftime('%Y%m%d')}-{count + 1:04d}"


def _next_transaction_reference(store: dict[str, Any]) -> str:
    count = len(store["disbursements"])
    return f"DISB-{datetime.utcnow().strftime('%Y%m%d')}-{count + 1:06d}"


def _get_score_band(score: int) -> str:
    if score >= 750:
        return "EXCELLENT"
    elif score >= 700:
        return "GOOD"
    elif score >= 650:
        return "FAIR"
    elif score >= 550:
        return "POOR"
    return "VERY_POOR"


def _get_risk_grade(risk_score: int) -> str:
    if risk_score >= 800:
        return "A"
    elif risk_score >= 650:
        return "B"
    elif risk_score >= 500:
        return "C"
    elif risk_score >= 350:
        return "D"
    elif risk_score >= 200:
        return "E"
    return "F"


def _calculate_emi(principal: float, annual_rate: float, tenure_months: int) -> float:
    if annual_rate == 0:
        return principal / tenure_months
    r = annual_rate / 12 / 100
    n = tenure_months
    emi = principal * r * pow(1 + r, n) / (pow(1 + r, n) - 1)
    return round(emi, 2)


def _determine_approval_level(amount: float) -> str:
    if amount <= 200000:
        return "AUTO"
    elif amount <= 500000:
        return "JUNIOR_OFFICER"
    elif amount <= 1000000:
        return "SENIOR_OFFICER"
    elif amount <= 2500000:
        return "BRANCH_MANAGER"
    return "REGIONAL_HEAD"


def _select_disbursement_channel(amount: float) -> str:
    if amount <= 200000:
        return "IMPS"
    elif amount <= 1000000:
        return "RTGS"
    return "NEFT"


def _get_next_level(current_level: str) -> Optional[str]:
    levels = ["AUTO", "JUNIOR_OFFICER", "SENIOR_OFFICER", "BRANCH_MANAGER", "REGIONAL_HEAD"]
    try:
        idx = levels.index(current_level)
        if idx < len(levels) - 1:
            return levels[idx + 1]
    except ValueError:
        pass
    return None


# Customer Functions
def create_customer(store: dict[str, Any], data: CustomerCreateRequest) -> dict:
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
        "mobile_number_hash": _hash_value(data.mobile_number),
        "mobile_number_masked": _mask_mobile(data.mobile_number),
        "date_of_birth": data.date_of_birth,
        "pan_number_hash": _hash_value(data.pan_number),
        "pan_number_masked": _mask_pan(data.pan_number),
        "aadhaar_number_hash": _hash_value(data.aadhaar_number_hash) if data.aadhaar_number_hash else None,
        "gender": data.gender,
        "kyc_status": "PENDING",
        "created_at": now,
        "updated_at": now,
    }
    store["customers"][record_id] = record
    return record


def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    return store["customers"].get(customer_id)


def get_customers(store: dict[str, Any], search: str = None, kyc_status: str = None,
                  sort_by: str = "created_at", order: str = "desc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store["customers"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("full_name", "")).lower() or
                 search_lower in str(i.get("email", "")).lower() or
                 search_lower in str(i.get("mobile_number_masked", "")).lower()]
    
    if kyc_status:
        items = [i for i in items if i.get("kyc_status") == kyc_status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }


def update_customer(store: dict[str, Any], customer_id: str, data: CustomerUpdateRequest) -> Optional[dict]:
    record = store["customers"].get(customer_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field == "mobile_number" and value:
            record["mobile_number_hash"] = _hash_value(value)
            record["mobile_number_masked"] = _mask_mobile(value)
        else:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_customer(store: dict[str, Any], customer_id: str) -> bool:
    if customer_id not in store["customers"]:
        return False
    del store["customers"][customer_id]
    return True


# Customer Address Functions
def create_customer_address(store: dict[str, Any], customer_id: str, data: CustomerAddressCreateRequest) -> dict:
    if data.is_primary:
        for addr in store["customer_addresses"].values():
            if addr.get("customer_id") == customer_id:
                addr["is_primary"] = False
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "customer_id": customer_id,
        **data.model_dump(),
        "created_at": now,
    }
    store["customer_addresses"][record_id] = record
    return record


def list_customer_addresses(store: dict[str, Any], customer_id: str) -> list:
    return [a for a in store["customer_addresses"].values() if a.get("customer_id") == customer_id]


# Customer Employment Functions
def create_customer_employment(store: dict[str, Any], customer_id: str, data: CustomerEmploymentCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    years_in_job = 0.0
    if data.employment_start_date:
        delta = now.date() - data.employment_start_date
        years_in_job = round(delta.days / 365.25, 2)
    
    record = {
        "id": record_id,
        "customer_id": customer_id,
        **data.model_dump(),
        "years_in_current_job": years_in_job,
        "created_at": now,
        "updated_at": now,
    }
    store["customer_employments"][record_id] = record
    return record


def get_customer_employment(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    for emp in store["customer_employments"].values():
        if emp.get("customer_id") == customer_id:
            if emp.get("employment_start_date"):
                delta = datetime.utcnow().date() - emp["employment_start_date"]
                emp["years_in_current_job"] = round(delta.days / 365.25, 2)
            return emp
    return None


def update_customer_employment(store: dict[str, Any], customer_id: str, data: CustomerEmploymentUpdateRequest) -> Optional[dict]:
    record = get_customer_employment(store, customer_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    if record.get("employment_start_date"):
        delta = datetime.utcnow().date() - record["employment_start_date"]
        record["years_in_current_job"] = round(delta.days / 365.25, 2)
    return record


# Customer Financial Details Functions
def create_customer_financial_details(store: dict[str, Any], customer_id: str, data: CustomerFinancialDetailsCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    emp = get_customer_employment(store, customer_id)
    monthly_income = emp.get("monthly_income", 1) if emp else 1
    debt = data.existing_emi_amount + (data.credit_card_outstanding or 0)
    dti = round(debt / monthly_income, 4) if monthly_income > 0 else 0
    
    record = {
        "id": record_id,
        "customer_id": customer_id,
        "bank_name": data.bank_name,
        "account_number_hash": _hash_value(data.account_number),
        "account_number_masked": _mask_account(data.account_number),
        "ifsc_code": data.ifsc_code,
        "existing_loans_count": data.existing_loans_count,
        "existing_emi_amount": data.existing_emi_amount,
        "credit_card_limit": data.credit_card_limit,
        "credit_card_outstanding": data.credit_card_outstanding,
        "debt_to_income_ratio": dti,
        "created_at": now,
        "updated_at": now,
    }
    store["customer_financial_details"][record_id] = record
    return record


def get_customer_financial_details(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    for fd in store["customer_financial_details"].values():
        if fd.get("customer_id") == customer_id:
            return fd
    return None


def update_customer_financial_details(store: dict[str, Any], customer_id: str, data: CustomerFinancialDetailsUpdateRequest) -> Optional[dict]:
    record = get_customer_financial_details(store, customer_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field == "account_number" and value:
            record["account_number_hash"] = _hash_value(value)
            record["account_number_masked"] = _mask_account(value)
        else:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    emp = get_customer_employment(store, customer_id)
    monthly_income = emp.get("monthly_income", 1) if emp else 1
    debt = record.get("existing_emi_amount", 0) + (record.get("credit_card_outstanding") or 0)
    record["debt_to_income_ratio"] = round(debt / monthly_income, 4) if monthly_income > 0 else 0
    return record


# Loan Application Functions
def create_loan_application(store: dict[str, Any], data: LoanApplicationCreateRequest) -> dict:
    customer = store["customers"].get(data.customer_id)
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "application_number": _next_application_number(store),
        "customer_id": data.customer_id,
        "customer_name": customer.get("full_name", "") if customer else "",
        "requested_amount": data.requested_amount,
        "approved_amount": None,
        "tenure_months": data.tenure_months,
        "interest_rate": None,
        "purpose": data.purpose,
        "channel": data.channel,
        "status": "DRAFT" if data.is_draft else "SUBMITTED",
        "rejection_reason": None,
        "is_draft": data.is_draft,
        "created_at": now,
        "updated_at": now,
    }
    store["loan_applications"][record_id] = record
    return record


def get_loan_applications(store: dict[str, Any], search: str = None, status: str = None,
                          channel: str = None, min_amount: float = None, max_amount: float = None,
                          from_date: date = None, to_date: date = None,
                          sort_by: str = "created_at", order: str = "desc",
                          page: int = 1, page_size: int = 20) -> dict:
    items = list(store["loan_applications"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("application_number", "")).lower() or
                 search_lower in str(i.get("customer_name", "")).lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if channel:
        items = [i for i in items if i.get("channel") == channel]
    
    if min_amount is not None:
        items = [i for i in items if i.get("requested_amount", 0) >= min_amount]
    
    if max_amount is not None:
        items = [i for i in items if i.get("requested_amount", 0) <= max_amount]
    
    if from_date:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() >= from_date]
    
    if to_date:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() <= to_date]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }


def get_loan_application_detail(store: dict[str, Any], application_id: str) -> Optional[dict]:
    app = store["loan_applications"].get(application_id)
    if not app:
        return None
    
    customer = store["customers"].get(app.get("customer_id"))
    documents = [d for d in store["loan_application_documents"].values() if d.get("application_id") == application_id]
    
    risk_assessment = None
    for ra in store["risk_assessments"].values():
        if ra.get("application_id") == application_id:
            risk_assessment = ra
            break
    
    approval_workflow = None
    for aw in store["approval_workflows"].values():
        if aw.get("application_id") == application_id:
            approval_workflow = aw
            break
    
    calculated_emi = None
    if app.get("approved_amount") and app.get("interest_rate"):
        calculated_emi = _calculate_emi(app["approved_amount"], app["interest_rate"], app["tenure_months"])
    
    return {
        **app,
        "customer": customer,
        "documents": documents,
        "risk_assessment": risk_assessment,
        "approval_workflow": approval_workflow,
        "calculated_emi": calculated_emi,
    }


def update_loan_application(store: dict[str, Any], application_id: str, data: LoanApplicationUpdateRequest) -> Optional[dict]:
    record = store["loan_applications"].get(application_id)
    if not record:
        return None
    if record.get("status") != "DRAFT":
        return {"error": "Can only update applications in DRAFT status"}
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_loan_application(store: dict[str, Any], application_id: str) -> bool:
    record = store["loan_applications"].get(application_id)
    if not record:
        return False
    if record.get("status") not in ["DRAFT", "SUBMITTED"]:
        return False
    record["status"] = "CANCELLED"
    record["updated_at"] = datetime.utcnow()
    return True


def submit_loan_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store["loan_applications"].get(application_id)
    if not record:
        return None
    if record.get("status") != "DRAFT":
        return {"error": "Can only submit applications in DRAFT status"}
    record["status"] = "SUBMITTED"
    record["updated_at"] = datetime.utcnow()
    return record


# Loan Application Document Functions
def upload_application_document(store: dict[str, Any], application_id: str, data: LoanApplicationDocumentCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    s3_key = f"documents/{application_id}/{record_id}/{data.file_name}"
    
    record = {
        "id": record_id,
        "application_id": application_id,
        **data.model_dump(),
        "s3_key": s3_key,
        "verification_status": "PENDING",
        "upload_url": f"https://s3.example.com/{s3_key}?presigned=true",
        "created_at": now,
    }
    store["loan_application_documents"][record_id] = record
    return record


def list_application_documents(store: dict[str, Any], application_id: str) -> list:
    return [d for d in store["loan_application_documents"].values() if d.get("application_id") == application_id]


def delete_application_document(store: dict[str, Any], application_id: str, document_id: str) -> bool:
    doc = store["loan_application_documents"].get(document_id)
    if not doc or doc.get("application_id") != application_id:
        return False
    del store["loan_application_documents"][document_id]
    return True


# Credit Score Functions
def fetch_credit_score(store: dict[str, Any], data: CreditScoreFetchRequest) -> dict:
    for cs in store["credit_scores"].values():
        if (cs.get("customer_id") == data.customer_id and 
            cs.get("bureau") == data.bureau and
            cs.get("expires_at") > datetime.utcnow()):
            return cs
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    score = random.randint(550, 850)
    
    record = {
        "id": record_id,
        "customer_id": data.customer_id,
        "bureau": data.bureau,
        "score": score,
        "score_band": _get_score_band(score),
        "active_accounts": random.randint(1, 5),
        "total_outstanding": round(random.uniform(10000, 500000), 2),
        "overdue_accounts": random.randint(0, 2),
        "enquiries_last_6_months": random.randint(0, 4),
        "fetched_at": now,
        "expires_at": now + timedelta(hours=24),
        "created_at": now,
    }
    store["credit_scores"][record_id] = record
    return record


def get_credit_score(store: dict[str, Any], score_id: str) -> Optional[dict]:
    return store["credit_scores"].get(score_id)


def get_credit_scores(store: dict[str, Any], customer_id: str = None, bureau: str = None,
                      min_score: int = None, max_score: int = None,
                      page: int = 1, page_size: int = 20) -> dict:
    items = list(store["credit_scores"].values())
    
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    
    if bureau:
        items = [i for i in items if i.get("bureau") == bureau]
    
    if min_score is not None:
        items = [i for i in items if i.get("score", 0) >= min_score]
    
    if max_score is not None:
        items = [i for i in items if i.get("score", 0) <= max_score]
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }


# Risk Assessment Functions
def create_risk_assessment(store: dict[str, Any], data: RiskAssessmentCreateRequest) -> dict:
    app = store["loan_applications"].get(data.application_id)
    customer_id = app.get("customer_id") if app else None
    
    credit_score = None
    if customer_id:
        for cs in store["credit_scores"].values():
            if cs.get("customer_id") == customer_id:
                credit_score = cs
                break
        if not credit_score:
            credit_score = fetch_credit_score(store, CreditScoreFetchRequest(customer_id=customer_id, bureau="CIBIL"))
    
    score_val = credit_score.get("score", 650) if credit_score else 650
    credit_component = (score_val - 300) / 6
    income_component = random.uniform(60, 95)
    debt_component = random.uniform(50, 90)
    behavioral_component = random.uniform(70, 100)
    fraud_component = random.uniform(85, 100)
    
    risk_score = int(
        credit_component * 0.4 +
        income_component * 0.25 +
        debt_component * 0.20 +
        behavioral_component * 0.10 +
        fraud_component * 0.05
    )
    risk_score = min(1000, max(0, risk_score * 10))
    
    fraud_flag = fraud_component < 90
    duplicate_flag = False
    
    recommendation = "APPROVE"
    if risk_score < 400:
        recommendation = "REJECT"
    elif risk_score < 600:
        recommendation = "MANUAL_REVIEW"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "application_id": data.application_id,
        "credit_score_id": credit_score.get("id") if credit_score else None,
        "risk_score": risk_score,
        "risk_grade": _get_risk_grade(risk_score),
        "credit_score_component": round(credit_component, 2),
        "income_stability_component": round(income_component, 2),
        "debt_burden_component": round(debt_component, 2),
        "behavioral_component": round(behavioral_component, 2),
        "fraud_risk_component": round(fraud_component, 2),
        "fraud_flag": fraud_flag,
        "fraud_indicators": ["Suspicious activity detected"] if fraud_flag else [],
        "duplicate_application_flag": duplicate_flag,
        "assessment_status": "COMPLETED",
        "recommendation": recommendation,
        "created_at": now,
    }
    store["risk_assessments"][record_id] = record
    return record


def get_risk_assessment_detail(store: dict[str, Any], assessment_id: str) -> Optional[dict]:
    ra = store["risk_assessments"].get(assessment_id)
    if not ra:
        return None
    
    app = store["loan_applications"].get(ra.get("application_id"))
    customer = store["customers"].get(app.get("customer_id")) if app else None
    credit_score = store["credit_scores"].get(ra.get("credit_score_id"))
    
    return {
        **ra,
        "application_number": app.get("application_number", "") if app else "",
        "customer_name": customer.get("full_name", "") if customer else "",
        "credit_score": credit_score,
    }


def get_risk_assessments(store: dict[str, Any], application_id: str = None, risk_grade: str = None,
                         min_score: int = None, max_score: int = None, fraud_flag: bool = None,
                         sort_by: str = "created_at", order: str = "desc",
                         page: int = 1, page_size: int = 20) -> dict:
    items = list(store["risk_assessments"].values())
    
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    if risk_grade:
        items = [i for i in items if i.get("risk_grade") == risk_grade]
    
    if min_score is not None:
        items = [i for i in items if i.get("risk_score", 0) >= min_score]
    
    if max_score is not None:
        items = [i for i in items if i.get("risk_score", 0) <= max_score]
    
    if fraud_flag is not None:
        items = [i for i in items if i.get("fraud_flag") == fraud_flag]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }


# Approval Rule Functions
def create_approval_rule(store: dict[str, Any], data: ApprovalRuleCreateRequest) -> dict:
    for rule in store["approval_rules"].values():
        if rule.get("rule_name") == data.rule_name:
            return {"error": "Rule name already exists"}
    
    if data.max_amount < data.min_amount:
        return {"error": "max_amount must be >= min_amount"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["approval_rules"][record_id] = record
    return record


def get_approval_rule(store: dict[str, Any], rule_id: str) -> Optional[dict]:
    return store["approval_rules"].get(rule_id)


def update_approval_rule(store: dict[str, Any], rule_id: str, data: ApprovalRuleUpdateRequest) -> Optional[dict]:
    record = store["approval_rules"].get(rule_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_approval_rule(store: dict[str, Any], rule_id: str) -> bool:
    if rule_id not in store["approval_rules"]:
        return False
    del store["approval_rules"][rule_id]
    return True


def get_approval_rules(store: dict[str, Any], is_active: bool = None, approval_level: str = None,
                       page: int = 1, page_size: int = 20) -> dict:
    items = list(store["approval_rules"].values())
    
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    if approval_level:
        items = [i for i in items if i.get("approval_level") == approval_level]
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }


# Approval Workflow Functions
def create_approval_workflow(store: dict[str, Any], data: ApprovalWorkflowCreateRequest) -> dict:
    app = store["loan_applications"].get(data.application_id)
    amount = app.get("requested_amount", 0) if app else 0
    required_level = _determine_approval_level(amount)
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    initial_status = "PENDING"
    if required_level == "AUTO" and amount <= 200000:
        initial_status = "APPROVED"
        if app:
            app["status"] = "APPROVED"
            app["approved_amount"] = amount
            app["interest_rate"] = 12.5
            app["updated_at"] = now
    
    record = {
        "id": record_id,
        "application_id": data.application_id,
        "application_number": app.get("application_number", "") if app else "",
        "requested_amount": amount,
        "status": initial_status,
        "current_level": required_level,
        "required_level": required_level,
        "approved_amount": amount if initial_status == "APPROVED" else None,
        "approved_interest_rate": 12.5 if initial_status == "APPROVED" else None,
        "created_at": now,
        "updated_at": now,
    }
    store["approval_workflows"][record_id] = record
    
    step_id = str(uuid.uuid4())
    step = {
        "id": step_id,
        "workflow_id": record_id,
        "step_number": 1,
        "approval_level": required_level,
        "status": "APPROVED" if initial_status == "APPROVED" else "PENDING",
        "approver_id": None,
        "approver_name": "AUTO" if initial_status == "APPROVED" else None,
        "comments": "Auto-approved" if initial_status == "APPROVED" else None,
        "decided_at": now if initial_status == "APPROVED" else None,
        "created_at": now,
    }
    store["approval_steps"][step_id] = step
    
    return record


def get_approval_workflow_detail(store: dict[str, Any], workflow_id: str) -> Optional[dict]:
    wf = store["approval_workflows"].get(workflow_id)
    if not wf:
        return None
    
    app = store["loan_applications"].get(wf.get("application_id"))
    customer = store["customers"].get(app.get("customer_id")) if app else None
    steps = [s for s in store["approval_steps"].values() if s.get("workflow_id") == workflow_id]
    steps.sort(key=lambda s: s.get("step_number", 0))
    
    risk_assessment = None
    for ra in store["risk_assessments"].values():
        if ra.get("application_id") == wf.get("application_id"):
            risk_assessment = ra
            break
    
    return {
        **wf,
        "customer_name": customer.get("full_name", "") if customer else "",
        "steps": steps,
        "risk_assessment": risk_assessment,
    }


def get_approval_workflows(store: dict[str, Any], application_id: str = None, status: str = None,
                           current_level: str = None, sort_by: str = "created_at", order: str = "desc",
                           page: int = 1, page_size: int = 20) -> dict:
    items = list(store["approval_workflows"].values())
    
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if current_level:
        items = [i for i in items if i.get("current_level") == current_level]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }


def approve_workflow_step(store: dict[str, Any], workflow_id: str, data: ApprovalDecisionRequest) -> Optional[dict]:
    wf = store["approval_workflows"].get(workflow_id)
    if not wf:
        return None
    
    if wf.get("status") not in ["PENDING", "IN_PROGRESS", "ESCALATED"]:
        return {"error": "Workflow is not in a state that can be approved"}
    
    now = datetime.utcnow()
    
    for step in store["approval_steps"].values():
        if step.get("workflow_id") == workflow_id and step.get("status") == "PENDING":
            step["status"] = "APPROVED"
            step["approver_id"] = data.approver_id
            step["approver_name"] = "Approver"
            step["comments"] = data.comments
            step["decided_at"] = now
            break
    
    wf["status"] = "APPROVED"
    wf["approved_amount"] = data.approved_amount or wf.get("requested_amount")
    wf["approved_interest_rate"] = data.approved_interest_rate or 12.5
    wf["updated_at"] = now
    
    app = store["loan_applications"].get(wf.get("application_id"))
    if app:
        app["status"] = "APPROVED"
        app["approved_amount"] = wf["approved_amount"]
        app["interest_rate"] = wf["approved_interest_rate"]
        app["updated_at"] = now
    
    return wf


def reject_workflow_step(store: dict[str, Any], workflow_id: str, data: RejectionRequest) -> Optional[dict]:
    wf = store["approval_workflows"].get(workflow_id)
    if not wf:
        return None
    
    now = datetime.utcnow()
    
    for step in store["approval_steps"].values():
        if step.get("workflow_id") == workflow_id and step.get("status") == "PENDING":
            step["status"] = "REJECTED"
            step["approver_id"] = data.approver_id
            step["approver_name"] = "Approver"
            step["comments"] = data.comments
            step["decided_at"] = now
            break
    
    wf["status"] = "REJECTED"
    wf["updated_at"] = now
    
    app = store["loan_applications"].get(wf.get("application_id"))
    if app:
        app["status"] = "REJECTED"
        app["rejection_reason"] = data.rejection_reason
        app["updated_at"] = now
    
    return wf


def escalate_workflow(store: dict[str, Any], workflow_id: str, data: EscalationRequest) -> Optional[dict]:
    wf = store["approval_workflows"].get(workflow_id)
    if not wf:
        return None
    
    next_level = _get_next_level(wf.get("current_level", "AUTO"))
    if not next_level:
        return {"error": "Cannot escalate beyond REGIONAL_HEAD"}
    
    now = datetime.utcnow()
    
    step_count = sum(1 for s in store["approval_steps"].values() if s.get("workflow_id") == workflow_id)
    step_id = str(uuid.uuid4())
    step = {
        "id": step_id,
        "workflow_id": workflow_id,
        "step_number": step_count + 1,
        "approval_level": next_level,
        "status": "PENDING",
        "approver_id": None,
        "approver_name": None,
        "comments": f"Escalated: {data.escalation_reason}",
        "decided_at": None,
        "created_at": now,
    }
    store["approval_steps"][step_id] = step
    
    wf["current_level"] = next_level
    wf["status"] = "ESCALATED"
    wf["updated_at"] = now
    
    return wf


# Beneficiary Functions
def create_beneficiary(store: dict[str, Any], data: BeneficiaryCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "customer_id": data.customer_id,
        "account_holder_name": data.account_holder_name,
        "account_number_hash": _hash_value(data.account_number),
        "account_number_masked": _mask_account(data.account_number),
        "ifsc_code": data.ifsc_code,
        "bank_name": data.bank_name,
        "branch_name": data.branch_name,
        "account_type": data.account_type,
        "is_verified": False,
        "verification_status": "PENDING",
        "verified_at": None,
        "created_at": now,
    }
    store["beneficiaries"][record_id] = record
    return record


def get_beneficiary(store: dict[str, Any], beneficiary_id: str) -> Optional[dict]:
    return store["beneficiaries"].get(beneficiary_id)


def update_beneficiary(store: dict[str, Any], beneficiary_id: str, data: BeneficiaryUpdateRequest) -> Optional[dict]:
    record = store["beneficiaries"].get(beneficiary_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    return record


def delete_beneficiary(store: dict[str, Any], beneficiary_id: str) -> bool:
    if beneficiary_id not in store["beneficiaries"]:
        return False
    for d in store["disbursements"].values():
        if d.get("beneficiary_id") == beneficiary_id:
            return False
    del store["beneficiaries"][beneficiary_id]
    return True


def verify_beneficiary(store: dict[str, Any], beneficiary_id: str) -> Optional[dict]:
    record = store["beneficiaries"].get(beneficiary_id)
    if not record:
        return None
    record["is_verified"] = True
    record["verification_status"] = "VERIFIED"
    record["verified_at"] = datetime.utcnow()
    return record


def get_beneficiaries(store: dict[str, Any], customer_id: str = None, is_verified: bool = None,
                      page: int = 1, page_size: int = 20) -> dict:
    items = list(store["beneficiaries"].values())
    
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    
    if is_verified is not None:
        items = [i for i in items if i.get("is_verified") == is_verified]
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }


# Disbursement Functions
def create_disbursement(store: dict[str, Any], data: DisbursementCreateRequest) -> dict:
    app = store["loan_applications"].get(data.application_id)
    if app and app.get("status") != "APPROVED":
        return {"error": "Application is not approved"}
    
    channel = data.preferred_channel or _select_disbursement_channel(data.amount)
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "transaction_reference": _next_transaction_reference(store),
        "application_id": data.application_id,
        "application_number": app.get("application_number", "") if app else "",
        "loan_id": None,
        "beneficiary_id": data.beneficiary_id,
        "amount": data.amount,
        "channel": channel,
        "status": "PROCESSING",
        "bank_reference_number": None,
        "failure_reason": None,
        "retry_count": 0,
        "aml_check_status": "PASSED",
        "kyc_check_status": "PASSED",
        "initiated_at": now,
        "completed_at": None,
        "created_at": now,
    }
    store["disbursements"][record_id] = record
    
    record["status"] = "COMPLETED"
    record["completed_at"] = datetime.utcnow()
    record["bank_reference_number"] = f"BNK{random.randint(100000, 999999)}"
    
    loan = _create_loan_from_disbursement(store, app, data.amount)
    if loan:
        record["loan_id"] = loan.get("id")
    
    return record


def _create_loan_from_disbursement(store: dict[str, Any], app: dict, amount: float) -> Optional[dict]:
    if not app:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    interest_rate = app.get("interest_rate", 12.5)
    tenure = app.get("tenure_months", 12)
    emi = _calculate_emi(amount, interest_rate, tenure)
    
    disbursement_date = now.date()
    maturity_date = disbursement_date + timedelta(days=tenure * 30)
    
    loan = {
        "id": record_id,
        "loan_number": _next_loan_number(store),
        "application_id": app.get("id"),
        "customer_id": app.get("customer_id"),
        "customer_name": app.get("customer_name", ""),
        "principal_amount": amount,
        "interest_rate": interest_rate,
        "tenure_months": tenure,
        "emi_amount": emi,
        "outstanding_balance": amount,
        "principal_paid": 0,
        "interest_paid": 0,
        "status": "ACTIVE",
        "disbursement_date": disbursement_date,
        "maturity_date": maturity_date,
        "next_emi_date": disbursement_date + timedelta(days=30),
        "emis_paid": 0,
        "emis_remaining": tenure,
        "overdue_amount": 0,
        "dpd": 0,
        "created_at": now,
    }
    store["loans"][record_id] = loan
    
    _add_loan_status_history(store, record_id, None, "ACTIVE", "Loan created upon disbursement")
    
    return loan


def get_disbursement_detail(store: dict[str, Any], disbursement_id: str) -> Optional[dict]:
    d = store["disbursements"].get(disbursement_id)
    if not d:
        return None
    
    app = store["loan_applications"].get(d.get("application_id"))
    customer = store["customers"].get(app.get("customer_id")) if app else None
    beneficiary = store["beneficiaries"].get(d.get("beneficiary_id"))
    
    return {
        **d,
        "customer_name": customer.get("full_name", "") if customer else "",
        "beneficiary": beneficiary,
    }


def retry_disbursement(store: dict[str, Any], disbursement_id: str) -> Optional[dict]:
    d = store["disbursements"].get(disbursement_id)
    if not d:
        return None
    
    if d.get("status") != "FAILED":
        return {"error": "Can only retry failed disbursements"}
    
    if d.get("retry_count", 0) >= 3:
        return {"error": "Maximum retry attempts exceeded"}
    
    d["retry_count"] = d.get("retry_count", 0) + 1
    d["status"] = "PROCESSING"
    d["initiated_at"] = datetime.utcnow()
    
    d["status"] = "COMPLETED"
    d["completed_at"] = datetime.utcnow()
    d["bank_reference_number"] = f"BNK{random.randint(100000, 999999)}"
    
    return d


def get_disbursements(store: dict[str, Any], application_id: str = None, status: str = None,
                      channel: str = None, from_date: date = None, to_date: date = None,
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
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }


# EMI Schedule Functions
def generate_emi_schedule(store: dict[str, Any], data: EMIScheduleGenerateRequest) -> list:
    emi = _calculate_emi(data.principal_amount, data.interest_rate, data.tenure_months)
    outstanding = data.principal_amount
    monthly_rate = data.interest_rate / 12 / 100
    
    schedules = []
    current_date = data.start_date
    
    for i in range(1, data.tenure_months + 1):
        interest_component = round(outstanding * monthly_rate, 2)
        principal_component = round(emi - interest_component, 2)
        
        if i == data.tenure_months:
            principal_component = outstanding
            emi = principal_component + interest_component
        
        outstanding = max(0, outstanding - principal_component)
        
        record_id = str(uuid.uuid4())
        now = datetime.utcnow()
        
        schedule = {
            "id": record_id,
            "loan_id": data.loan_id,
            "installment_number": i,
            "due_date": current_date,
            "emi_amount": round(emi, 2),
            "principal_component": principal_component,
            "interest_component": interest_component,
            "outstanding_principal": round(outstanding, 2),
            "status": "SCHEDULED",
            "paid_amount": None,
            "paid_date": None,
            "penalty_amount": 0,
            "days_overdue": 0,
            "created_at": now,
        }
        store["emi_schedules"][record_id] = schedule
        schedules.append(schedule)
        
        current_date = current_date + timedelta(days=30)
    
    return schedules


def get_emi_schedule(store: dict[str, Any], schedule_id: str) -> Optional[dict]:
    schedule = store["emi_schedules"].get(schedule_id)
    if schedule:
        today = date.today()
        due = schedule.get("due_date")
        if due and schedule.get("status") not in ["PAID", "WAIVED"] and due < today:
            schedule["days_overdue"] = (today - due).days
            if schedule["status"] == "SCHEDULED":
                schedule["status"] = "OVERDUE"
    return schedule


def get_emi_schedules(store: dict[str, Any], loan_id: str = None, status: str = None,
                      from_date: date = None, to_date: date = None,
                      sort_by: str = "due_date", order: str = "asc",
                      page: int = 1, page_size: int = 20) -> dict:
    items = list(store["emi_schedules"].values())
    today = date.today()
    
    for item in items:
        due = item.get("due_date")
        if due and item.get("status") not in ["PAID", "WAIVED"] and due < today:
            item["days_overdue"] = (today - due).days
            if item["status"] == "SCHEDULED":
                item["status"] = "OVERDUE"
    
    if loan_id:
        items = [i for i in items if i.get("loan_id") == loan_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if from_date:
        items = [i for i in items if i.get("due_date") and i["due_date"] >= from_date]
    
    if to_date:
        items = [i for i in items if i.get("due_date") and i["due_date"] <= to_date]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }


# EMI Payment Functions
def record_emi_payment(store: dict[str, Any], data: EMIPaymentCreateRequest) -> dict:
    schedule = store["emi_schedules"].get(data.schedule_id)
    loan_id = schedule.get("loan_id") if schedule else None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "schedule_id": data.schedule_id,
        "loan_id": loan_id,
        "amount": data.amount,
        "payment_mode": data.payment_mode,
        "payment_reference": data.payment_reference,
        "status": "SUCCESS",
        "failure_reason": None,
        "payment_date": now,
        "created_at": now,
    }
    store["emi_payments"][record_id] = record
    
    if schedule:
        schedule["status"] = "PAID"
        schedule["paid_amount"] = data.amount
        schedule["paid_date"] = now.date()
        schedule["days_overdue"] = 0
    
    if loan_id:
        loan = store["loans"].get(loan_id)
        if loan:
            loan["emis_paid"] = loan.get("emis_paid", 0) + 1
            loan["emis_remaining"] = max(0, loan.get("emis_remaining", 0) - 1)
            loan["outstanding_balance"] = max(0, loan.get("outstanding_balance", 0) - schedule.get("principal_component", 0))
            loan["principal_paid"] = loan.get("principal_paid", 0) + schedule.get("principal_component", 0)
            loan["interest_paid"] = loan.get("interest_paid", 0) + schedule.get("interest_component", 0)
            
            next_schedules = [s for s in store["emi_schedules"].values() 
                            if s.get("loan_id") == loan_id and s.get("status") not in ["PAID", "WAIVED"]]
            next_schedules.sort(key=lambda s: s.get("due_date"))
            loan["next_emi_date"] = next_schedules[0].get("due_date") if next_schedules else None
            
            if loan["emis_remaining"] == 0:
                loan["status"] = "CLOSED"
                _add_loan_status_history(store, loan_id, "ACTIVE", "CLOSED", "All EMIs paid")
    
    return record


def get_emi_payment(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    return store["emi_payments"].get(payment_id)


def get_emi_payments(store: dict[str, Any], schedule_id: str = None, loan_id: str = None,
                     status: str = None, payment_mode: str = None,
                     from_date: date = None, to_date: date = None,
                     page: int = 1, page_size: int = 20) -> dict:
    items = list(store["emi_payments"].values())
    
    if schedule_id:
        items = [i for i in items if i.get("schedule_id") == schedule_id]
    
    if loan_id:
        items = [i for i in items if i.get("loan_id") == loan_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if payment_mode:
        items = [i for i in items if i.get("payment_mode") == payment_mode]
    
    if from_date:
        items = [i for i in items if i.get("payment_date") and i["payment_date"].date() >= from_date]
    
    if to_date:
        items = [i for i in items if i.get("payment_date") and i["payment_date"].date() <= to_date]
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }


# Loan Functions
def get_loans(store: dict[str, Any], customer_id: str = None, status: str = None,
              search: str = None, sort_by: str = "created_at", order: str = "desc",
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store["loans"].values())
    
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("loan_number", "")).lower()]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }


def get_loan_detail(store: dict[str, Any], loan_id: str) -> Optional[dict]:
    loan = store["loans"].get(loan_id)
    if not loan:
        return None
    
    customer = store["customers"].get(loan.get("customer_id"))
    schedules = [s for s in store["emi_schedules"].values() if s.get("loan_id") == loan_id]
    schedules.sort(key=lambda s: s.get("installment_number", 0))
    
    total_interest = sum(s.get("interest_component", 0) for s in schedules)
    total_payable = loan.get("principal_amount", 0) + total_interest
    
    return {
        **loan,
        "customer": customer,
        "total_interest_payable": round(total_interest, 2),
        "total_amount_payable": round(total_payable, 2),
        "emi_schedule": schedules,
    }


def prepay_loan(store: dict[str, Any], loan_id: str, data: PrepaymentRequest) -> Optional[dict]:
    loan = store["loans"].get(loan_id)
    if not loan:
        return None
    
    if data.amount > loan.get("outstanding_balance", 0):
        return {"error": "Prepayment amount exceeds outstanding balance"}
    
    charge_rate = 0.03 if data.prepayment_type == "FULL" else 0.02
    foreclosure_charges = round(data.amount * charge_rate, 2)
    
    principal_reduced = data.amount - foreclosure_charges
    new_balance = max(0, loan.get("outstanding_balance", 0) - principal_reduced)
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    prepayment = {
        "id": record_id,
        "loan_id": loan_id,
        "amount": data.amount,
        "prepayment_type": data.prepayment_type,
        "principal_reduced": principal_reduced,
        "new_outstanding_balance": new_balance,
        "new_emi_amount": None,
        "new_tenure_months": None,
        "foreclosure_charges": foreclosure_charges,
        "status": "COMPLETED",
        "created_at": now,
    }
    
    loan["outstanding_balance"] = new_balance
    loan["principal_paid"] = loan.get("principal_paid", 0) + principal_reduced
    
    if data.prepayment_type == "FULL" or new_balance == 0:
        loan["status"] = "CLOSED"
        loan["emis_remaining"] = 0
        _add_loan_status_history(store, loan_id, "ACTIVE", "CLOSED", "Full prepayment")
    else:
        new_emi = _calculate_emi(new_balance, loan.get("interest_rate", 12.5), loan.get("emis_remaining", 12))
        prepayment["new_emi_amount"] = new_emi
        prepayment["new_tenure_months"] = loan.get("emis_remaining")
        loan["emi_amount"] = new_emi
    
    return prepayment


def _add_loan_status_history(store: dict[str, Any], loan_id: str, from_status: Optional[str], 
                              to_status: str, reason: str = None) -> None:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    history = {
        "id": record_id,
        "loan_id": loan_id,
        "from_status": from_status,
        "to_status": to_status,
        "reason": reason,
        "changed_by": None,
        "created_at": now,
    }
    store["loan_status_histories"][record_id] = history


def get_loan_status_history(store: dict[str, Any], loan_id: str) -> list:
    histories = [h for h in store["loan_status_histories"].values() if h.get("loan_id") == loan_id]
    histories.sort(key=lambda h: h.get("created_at"))
    return histories


# Notification Functions
def send_notification(store: dict[str, Any], data: NotificationCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    templates = {
        "LOAN_APPROVED": "Congratulations! Your loan application has been approved.",
        "LOAN_REJECTED": "We regret to inform you that your loan application has been rejected.",
        "EMI_DUE": "Your EMI payment is due. Please ensure timely payment.",
        "EMI_OVERDUE": "Your EMI payment is overdue. Please make the payment immediately.",
        "DISBURSEMENT_COMPLETE": "Your loan amount has been disbursed to your account.",
    }
    
    content = templates.get(data.template_code, f"Notification: {data.template_code}")
    if data.variables:
        for key, value in data.variables.items():
            content = content.replace(f"{{{key}}}", value)
    
    record = {
        "id": record_id,
        "customer_id": data.customer_id,
        "type": data.type,
        "template_code": data.template_code,
        "subject": data.subject,
        "content": content,
        "status": "SENT",
        "is_read": False,
        "read_at": None,
        "sent_at": now,
        "created_at": now,
    }
    store["notifications"][record_id] = record
    return record


def get_notification(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    return store["notifications"].get(notification_id)


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    record = store["notifications"].get(notification_id)
    if not record:
        return None
    record["is_read"] = True
    record["read_at"] = datetime.utcnow()
    record["status"] = "READ"
    return record


def get_notifications(store: dict[str, Any], customer_id: str = None, type: str = None,
                      status: str = None, is_read: bool = None,
                      page: int = 1, page_size: int = 20) -> dict:
    items = list(store["notifications"].values())
    
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    
    if type:
        items = [i for i in items if i.get("type") == type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if is_read is not None:
        items = [i for i in items if i.get("is_read") == is_read]
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    apps = list(store["loan_applications"].values())
    loans = list(store["loans"].values())
    disbursements = list(store["disbursements"].values())
    schedules = list(store["emi_schedules"].values())
    
    total_apps = len(apps)
    pending = sum(1 for a in apps if a.get("status") in ["DRAFT", "SUBMITTED", "UNDER_REVIEW", "PENDING_DOCUMENTS"])
    approved = sum(1 for a in apps if a.get("status") == "APPROVED")
    rejected = sum(1 for a in apps if a.get("status") == "REJECTED")
    
    total_disbursed = sum(d.get("amount", 0) for d in disbursements if d.get("status") == "COMPLETED")
    total_outstanding = sum(l.get("outstanding_balance", 0) for l in loans if l.get("status") == "ACTIVE")
    active_loans = sum(1 for l in loans if l.get("status") == "ACTIVE")
    total_customers = len(store["customers"])
    
    avg_loan = total_disbursed / len(disbursements) if disbursements else 0
    approval_rate = (approved / total_apps * 100) if total_apps > 0 else 0
    
    npa_loans = sum(1 for l in loans if l.get("dpd", 0) > 90)
    npa_pct = (npa_loans / active_loans * 100) if active_loans > 0 else 0
    
    today = date.today()
    overdue_emis = sum(1 for s in schedules if s.get("status") not in ["PAID", "WAIVED"] and s.get("due_date") and s["due_date"] < today)
    
    total_due = sum(s.get("emi_amount", 0) for s in schedules if s.get("due_date") and s["due_date"] <= today)
    total_collected = sum(s.get("paid_amount", 0) for s in schedules if s.get("status") == "PAID")
    collection_eff = (total_collected / total_due * 100) if total_due > 0 else 100
    
    pending_disb = sum(1 for d in disbursements if d.get("status") in ["PENDING", "PROCESSING"])
    
    return {
        "total_applications": total_apps,
        "pending_applications": pending,
        "approved_applications": approved,
        "rejected_applications": rejected,
        "total_disbursed_amount": round(total_disbursed, 2),
        "total_outstanding_amount": round(total_outstanding, 2),
        "total_active_loans": active_loans,
        "total_customers": total_customers,
        "average_loan_amount": round(avg_loan, 2),
        "approval_rate": round(approval_rate, 2),
        "npa_percentage": round(npa_pct, 2),
        "collection_efficiency": round(collection_eff, 2),
        "pending_disbursements": pending_disb,
        "overdue_emis": overdue_emis,
    }


def get_application_trends(store: dict[str, Any], period: str) -> dict:
    days = {"7d": 7, "30d": 30, "90d": 90, "1y": 365}.get(period, 30)
    apps = list(store["loan_applications"].values())
    today = date.today()
    
    data_points = []
    for i in range(days):
        d = today - timedelta(days=days - 1 - i)
        day_apps = [a for a in apps if a.get("created_at") and a["created_at"].date() == d]
        data_points.append({
            "date": d,
            "total_applications": len(day_apps),
            "approved": sum(1 for a in day_apps if a.get("status") == "APPROVED"),
            "rejected": sum(1 for a in day_apps if a.get("status") == "REJECTED"),
            "pending": sum(1 for a in day_apps if a.get("status") in ["DRAFT", "SUBMITTED", "UNDER_REVIEW"]),
        })
    
    return {
        "period": period,
        "data_points": data_points,
    }


def get_disbursement_stats(store: dict[str, Any], period: str) -> dict:
    days = {"7d": 7, "30d": 30, "90d": 90, "1y": 365}.get(period, 30)
    disbursements = list(store["disbursements"].values())
    today = date.today()
    start_date = today - timedelta(days=days)
    
    filtered = [d for d in disbursements if d.get("created_at") and d["created_at"].date() >= start_date]
    completed = [d for d in filtered if d.get("status") == "COMPLETED"]
    
    total_disbursed = sum(d.get("amount", 0) for d in completed)
    total_trans = len(completed)
    avg_disb = total_disbursed / total_trans if total_trans > 0 else 0
    
    by_channel = {}
    for d in completed:
        ch = d.get("channel", "OTHER")
        if ch not in by_channel:
            by_channel[ch] = {"channel": ch, "amount": 0, "count": 0}
        by_channel[ch]["amount"] += d.get("amount", 0)
        by_channel[ch]["count"] += 1
    
    data_points = []
    for i in range(days):
        d = today - timedelta(days=days - 1 - i)
        day_disb = [di for di in completed if di.get("created_at") and di["created_at"].date() == d]
        data_points.append({
            "date": d,
            "amount": sum(di.get("amount", 0) for di in day_disb),
            "count": len(day_disb),
        })
    
    return {
        "period": period,
        "total_disbursed": round(total_disbursed, 2),
        "total_transactions": total_trans,
        "average_disbursement": round(avg_disb, 2),
        "by_channel": list(by_channel.values()),
        "data_points": data_points,
    }


def get_collection_performance(store: dict[str, Any], period: str) -> dict:
    days = {"7d": 7, "30d": 30, "90d": 90, "1y": 365}.get(period, 30)
    schedules = list(store["emi_schedules"].values())
    today = date.today()
    start_date = today - timedelta(days=days)
    
    filtered = [s for s in schedules if s.get("due_date") and s["due_date"] >= start_date and s["due_date"] <= today]
    
    total_due = sum(s.get("emi_amount", 0) for s in filtered)
    total_collected = sum(s.get("paid_amount", 0) for s in filtered if s.get("status") == "PAID")
    overdue = [s for s in filtered if s.get("status") not in ["PAID", "WAIVED"]]
    overdue_amount = sum(s.get("emi_amount", 0) for s in overdue)
    collection_rate = (total_collected / total_due * 100) if total_due > 0 else 100
    
    buckets = {"0-30": 0, "31-60": 0, "61-90": 0, "90+": 0}
    bucket_amounts = {"0-30": 0, "31-60": 0, "61-90": 0, "90+": 0}
    
    for s in overdue:
        days_over = (today - s.get("due_date")).days if s.get("due_date") else 0
        if days_over <= 30:
            bucket = "0-30"
        elif days_over <= 60:
            bucket = "31-60"
        elif days_over <= 90:
            bucket = "61-90"
        else:
            bucket = "90+"
        buckets[bucket] += 1
        bucket_amounts[bucket] += s.get("emi_amount", 0)
    
    dpd_buckets = [{"bucket": k, "count": v, "amount": bucket_amounts[k]} for k, v in buckets.items()]
    
    return {
        "period": period,
        "total_due": round(total_due, 2),
        "total_collected": round(total_collected, 2),
        "collection_rate": round(collection_rate, 2),
        "overdue_amount": round(overdue_amount, 2),
        "dpd_buckets": dpd_buckets,
    }


def get_loan_portfolio_report(store: dict[str, Any], as_of_date: date = None) -> dict:
    if not as_of_date:
        as_of_date = date.today()
    
    loans = list(store["loans"].values())
    
    total_value = sum(l.get("outstanding_balance", 0) for l in loans)
    active = [l for l in loans if l.get("status") == "ACTIVE"]
    total_active = len(active)
    avg_size = total_value / total_active if total_active > 0 else 0
    
    weighted_sum = sum(l.get("outstanding_balance", 0) * l.get("interest_rate", 0) for l in active)
    weighted_rate = weighted_sum / total_value if total_value > 0 else 0
    
    by_status = {}
    for l in loans:
        st = l.get("status", "UNKNOWN")
        if st not in by_status:
            by_status[st] = {"status": st, "count": 0, "amount": 0}
        by_status[st]["count"] += 1
        by_status[st]["amount"] += l.get("outstanding_balance", 0)
    
    by_tenure = {"0-12": {"tenure_range": "0-12 months", "count": 0, "amount": 0},
                 "13-24": {"tenure_range": "13-24 months", "count": 0, "amount": 0},
                 "25-36": {"tenure_range": "25-36 months", "count": 0, "amount": 0},
                 "37+": {"tenure_range": "37+ months", "count": 0, "amount": 0}}
    
    for l in loans:
        tenure = l.get("tenure_months", 0)
        if tenure <= 12:
            key = "0-12"
        elif tenure <= 24:
            key = "13-24"
        elif tenure <= 36:
            key = "25-36"
        else:
            key = "37+"
        by_tenure[key]["count"] += 1
        by_tenure[key]["amount"] += l.get("outstanding_balance", 0)
    
    return {
        "as_of_date": as_of_date,
        "total_portfolio_value": round(total_value, 2),
        "total_active_loans": total_active,
        "average_loan_size": round(avg_size, 2),
        "weighted_average_rate": round(weighted_rate, 2),
        "by_status": list(by_status.values()),
        "by_tenure": list(by_tenure.values()),
    }


def get_delinquency_report(store: dict[str, Any], as_of_date: date = None) -> dict:
    if not as_of_date:
        as_of_date = date.today()
    
    loans = list(store["loans"].values())
    active = [l for l in loans if l.get("status") == "ACTIVE"]
    
    delinquent = [l for l in active if l.get("dpd", 0) > 0]
    total_delinquent = len(delinquent)
    total_delinquent_amount = sum(l.get("overdue_amount", 0) for l in delinquent)
    delinquency_rate = (total_delinquent / len(active) * 100) if active else 0
    
    npa = [l for l in active if l.get("dpd", 0) > 90]
    npa_loans = len(npa)
    npa_amount = sum(l.get("outstanding_balance", 0) for l in npa)
    npa_rate = (npa_loans / len(active) * 100) if active else 0
    
    buckets = {"0-30": {"bucket": "0-30 DPD", "loans_count": 0, "principal_outstanding": 0, "overdue_amount": 0},
               "31-60": {"bucket": "31-60 DPD", "loans_count": 0, "principal_outstanding": 0, "overdue_amount": 0},
               "61-90": {"bucket": "61-90 DPD", "loans_count": 0, "principal_outstanding": 0, "overdue_amount": 0},
               "90+": {"bucket": "90+ DPD", "loans_count": 0, "principal_outstanding": 0, "overdue_amount": 0}}
    
    for l in delinquent:
        dpd = l.get("dpd", 0)
        if dpd <= 30:
            key = "0-30"
        elif dpd <= 60:
            key = "31-60"
        elif dpd <= 90:
            key = "61-90"
        else:
            key = "90+"
        buckets[key]["loans_count"] += 1
        buckets[key]["principal_outstanding"] += l.get("outstanding_balance", 0)
        buckets[key]["overdue_amount"] += l.get("overdue_amount", 0)
    
    return {
        "as_of_date": as_of_date,
        "total_delinquent_loans": total_delinquent,
        "total_delinquent_amount": round(total_delinquent_amount, 2),
        "delinquency_rate": round(delinquency_rate, 2),
        "npa_loans": npa_loans,
        "npa_amount": round(npa_amount, 2),
        "npa_rate": round(npa_rate, 2),
        "dpd_buckets": list(buckets.values()),
    }


def get_disbursement_report(store: dict[str, Any], from_date: date, to_date: date) -> dict:
    disbursements = list(store["disbursements"].values())
    filtered = [d for d in disbursements if d.get("created_at") and 
                from_date <= d["created_at"].date() <= to_date]
    
    total = len(filtered)
    total_amount = sum(d.get("amount", 0) for d in filtered)
    successful = sum(1 for d in filtered if d.get("status") == "COMPLETED")
    failed = sum(1 for d in filtered if d.get("status") == "FAILED")
    
    by_channel = {}
    for d in filtered:
        ch = d.get("channel", "OTHER")
        if ch not in by_channel:
            by_channel[ch] = {"channel": ch, "count": 0, "amount": 0, "avg_processing_time_seconds": 300}
        by_channel[ch]["count"] += 1
        by_channel[ch]["amount"] += d.get("amount", 0)
    
    return {
        "from_date": from_date,
        "to_date": to_date,
        "total_disbursements": total,
        "total_amount": round(total_amount, 2),
        "successful_disbursements": successful,
        "failed_disbursements": failed,
        "by_channel": list(by_channel.values()),
    }


# Audit Log Functions
def get_audit_logs(store: dict[str, Any], entity_type: str = None, entity_id: str = None,
                   action: str = None, from_date: datetime = None, to_date: datetime = None,
                   page: int = 1, page_size: int = 20) -> dict:
    items = list(store["audit_logs"].values())
    
    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]
    
    if entity_id:
        items = [i for i in items if i.get("entity_id") == entity_id]
    
    if action:
        items = [i for i in items if i.get("action") == action]
    
    if from_date:
        items = [i for i in items if i.get("created_at") and i["created_at"] >= from_date]
    
    if to_date:
        items = [i for i in items if i.get("created_at") and i["created_at"] <= to_date]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }


# Seed Data
def seed_data() -> None:
    store = get_store()
    if store["customers"]:
        return
    
    # Create customers
    c1 = create_customer(store, CustomerCreateRequest(
        full_name="Rajesh Kumar",
        email="rajesh.kumar@example.com",
        mobile_number="9876543210",
        date_of_birth=date(1985, 5, 15),
        pan_number="ABCDE1234F",
        gender="MALE"
    ))
    
    c2 = create_customer(store, CustomerCreateRequest(
        full_name="Priya Sharma",
        email="priya.sharma@example.com",
        mobile_number="9876543211",
        date_of_birth=date(1990, 8, 22),
        pan_number="FGHIJ5678K",
        gender="FEMALE"
    ))
    
    c3 = create_customer(store, CustomerCreateRequest(
        full_name="Amit Patel",
        email="amit.patel@example.com",
        mobile_number="9876543212",
        date_of_birth=date(1988, 3, 10),
        pan_number="KLMNO9012P",
        gender="MALE"
    ))
    
    # Update KYC status
    store["customers"][c1["id"]]["kyc_status"] = "VERIFIED"
    store["customers"][c2["id"]]["kyc_status"] = "VERIFIED"
    
    # Create addresses
    create_customer_address(store, c1["id"], CustomerAddressCreateRequest(
        address_type="CURRENT",
        address_line1="123 MG Road",
        address_line2="Near City Mall",
        city="Mumbai",
        state="Maharashtra",
        pincode="400001",
        is_primary=True
    ))
    
    create_customer_address(store, c2["id"], CustomerAddressCreateRequest(
        address_type="CURRENT",
        address_line1="456 Brigade Road",
        city="Bangalore",
        state="Karnataka",
        pincode="560001",
        is_primary=True
    ))
    
    # Create employment
    create_customer_employment(store, c1["id"], CustomerEmploymentCreateRequest(
        employment_type="SALARIED",
        employer_name="Tech Solutions Pvt Ltd",
        designation="Senior Software Engineer",
        employment_start_date=date(2018, 6, 1),
        monthly_income=150000,
        office_email="rajesh@techsolutions.com"
    ))
    
    create_customer_employment(store, c2["id"], CustomerEmploymentCreateRequest(
        employment_type="SALARIED",
        employer_name="Global Finance Corp",
        designation="Financial Analyst",
        employment_start_date=date(2019, 3, 15),
        monthly_income=120000,
        office_email="priya@globalfinance.com"
    ))
    
    # Create financial details
    create_customer_financial_details(store, c1["id"], CustomerFinancialDetailsCreateRequest(
        bank_name="HDFC Bank",
        account_number="12345678901234",
        ifsc_code="HDFC0001234",
        existing_loans_count=1,
        existing_emi_amount=25000,
        credit_card_limit=300000,
        credit_card_outstanding=50000
    ))
    
    create_customer_financial_details(store, c2["id"], CustomerFinancialDetailsCreateRequest(
        bank_name="ICICI Bank",
        account_number="98765432109876",
        ifsc_code="ICIC0005678",
        existing_loans_count=0,
        existing_emi_amount=0,
        credit_card_limit=200000,
        credit_card_outstanding=20000
    ))
    
    # Create beneficiaries
    b1 = create_beneficiary(store, BeneficiaryCreateRequest(
        customer_id=c1["id"],
        account_holder_name="Rajesh Kumar",
        account_number="12345678901234",
        ifsc_code="HDFC0001234",
        bank_name="HDFC Bank",
        branch_name="Mumbai Main Branch",
        account_type="SAVINGS"
    ))
    verify_beneficiary(store, b1["id"])
    
    b2 = create_beneficiary(store, BeneficiaryCreateRequest(
        customer_id=c2["id"],
        account_holder_name="Priya Sharma",
        account_number="98765432109876",
        ifsc_code="ICIC0005678",
        bank_name="ICICI Bank",
        branch_name="Bangalore MG Road",
        account_type="SAVINGS"
    ))
    verify_beneficiary(store, b2["id"])
    
    # Create loan applications
    app1 = create_loan_application(store, LoanApplicationCreateRequest(
        customer_id=c1["id"],
        requested_amount=500000,
        tenure_months=36,
        purpose="HOME_RENOVATION",
        channel="WEB",
        is_draft=False
    ))
    
    app2 = create_loan_application(store, LoanApplicationCreateRequest(
        customer_id=c2["id"],
        requested_amount=300000,
        tenure_months=24,
        purpose="EDUCATION",
        channel="MOBILE",
        is_draft=False
    ))
    
    app3 = create_loan_application(store, LoanApplicationCreateRequest(
        customer_id=c3["id"],
        requested_amount=150000,
        tenure_months=12,
        purpose="MEDICAL",
        channel="BRANCH",
        is_draft=True
    ))
    
    # Upload documents
    upload_application_document(store, app1["id"], LoanApplicationDocumentCreateRequest(
        document_type="PAN_CARD",
        file_name="pan_card.pdf",
        file_size=102400,
        content_type="application/pdf"
    ))
    
    upload_application_document(store, app1["id"], LoanApplicationDocumentCreateRequest(
        document_type="SALARY_SLIP",
        file_name="salary_slip.pdf",
        file_size=204800,
        content_type="application/pdf"
    ))
    
    # Create credit scores
    fetch_credit_score(store, CreditScoreFetchRequest(customer_id=c1["id"], bureau="CIBIL"))
    fetch_credit_score(store, CreditScoreFetchRequest(customer_id=c2["id"], bureau="CIBIL"))
    
    # Create risk assessments
    ra1 = create_risk_assessment(store, RiskAssessmentCreateRequest(application_id=app1["id"]))
    ra2 = create_risk_assessment(store, RiskAssessmentCreateRequest(application_id=app2["id"]))
    
    # Create approval rules
    create_approval_rule(store, ApprovalRuleCreateRequest(
        rule_name="Auto Approval - Small Loans",
        description="Auto approve loans up to 2L with good credit",
        approval_level="AUTO",
        min_amount=0,
        max_amount=200000,
        min_credit_score=700,
        max_risk_grade="C",
        is_active=True,
        priority=1
    ))
    
    create_approval_rule(store, ApprovalRuleCreateRequest(
        rule_name="Junior Officer - Medium Loans",
        description="Junior officer approval for 2L-5L loans",
        approval_level="JUNIOR_OFFICER",
        min_amount=200001,
        max_amount=500000,
        min_credit_score=650,
        max_risk_grade="D",
        is_active=True,
        priority=2
    ))
    
    # Create approval workflows
    wf1 = create_approval_workflow(store, ApprovalWorkflowCreateRequest(application_id=app1["id"]))
    wf2 = create_approval_workflow(store, ApprovalWorkflowCreateRequest(application_id=app2["id"]))
    
    # Approve workflows
    approve_workflow_step(store, wf1["id"], ApprovalDecisionRequest(
        approver_id=str(uuid.uuid4()),
        approved_amount=500000,
        approved_interest_rate=13.5,
        comments="Good credit profile, approved"
    ))
    
    approve_workflow_step(store, wf2["id"], ApprovalDecisionRequest(
        approver_id=str(uuid.uuid4()),
        approved_amount=300000,
        approved_interest_rate=12.5,
        comments="Approved after review"
    ))
    
    # Create disbursements
    d1 = create_disbursement(store, DisbursementCreateRequest(
        application_id=app1["id"],
        beneficiary_id=b1["id"],
        amount=500000
    ))
    
    d2 = create_disbursement(store, DisbursementCreateRequest(
        application_id=app2["id"],
        beneficiary_id=b2["id"],
        amount=300000
    ))
    
    # Generate EMI schedules for created loans
    for loan in store["loans"].values():
        generate_emi_schedule(store, EMIScheduleGenerateRequest(
            loan_id=loan["id"],
            principal_amount=loan["principal_amount"],
            interest_rate=loan["interest_rate"],
            tenure_months=loan["tenure_months"],
            start_date=loan["disbursement_date"] + timedelta(days=30)
        ))
    
    # Record some EMI payments
    for loan in store["loans"].values():
        schedules = [s for s in store["emi_schedules"].values() if s.get("loan_id") == loan["id"]]
        schedules.sort(key=lambda s: s.get("installment_number", 0))
        if schedules:
            record_emi_payment(store, EMIPaymentCreateRequest(
                schedule_id=schedules[0]["id"],
                amount=schedules[0]["emi_amount"],
                payment_mode="NACH",
                payment_reference=f"NACH{random.randint(100000, 999999)}"
            ))
    
    # Send notifications
    send_notification(store, NotificationCreateRequest(
        customer_id=c1["id"],
        type="EMAIL",
        template_code="LOAN_APPROVED",
        subject="Your Loan Has Been Approved!"
    ))
    
    send_notification(store, NotificationCreateRequest(
        customer_id=c2["id"],
        type="SMS",
        template_code="DISBURSEMENT_COMPLETE",
        subject="Loan Disbursement Complete"
    ))
    
    # Create audit logs
    now = datetime.utcnow()
    for i, app in enumerate(store["loan_applications"].values()):
        log_id = str(uuid.uuid4())
        store["audit_logs"][log_id] = {
            "id": log_id,
            "entity_type": "LOAN_APPLICATION",
            "entity_id": app["id"],
            "action": "CREATE",
            "actor_id": None,
            "actor_name": "System",
            "old_values": None,
            "new_values": {"status": app.get("status")},
            "ip_address": "127.0.0.1",
            "user_agent": "Mozilla/5.0",
            "created_at": now - timedelta(hours=i),
        }