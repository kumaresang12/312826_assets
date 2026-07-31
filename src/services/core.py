import uuid
import re
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    ApplicationCreate, ApplicationUpdate,
    DocumentCreate, DocumentUpdate
)
from src.database import get_store

APPLICATIONS = "applications"
CREDIT_CHECKS = "credit_checks"
DOCUMENTS = "documents"
LOANS = "loans"
PAYMENTS = "payments"

PAN_PATTERN = re.compile(r'^[A-Z]{5}[0-9]{4}[A-Z]{1}$')


def _generate_reference_number(store: dict[str, Any]) -> str:
    today = datetime.utcnow().strftime("%Y%m%d")
    count = sum(1 for app in store[APPLICATIONS].values() if app["reference_number"].startswith(f"LA-{today}"))
    return f"LA-{today}-{count + 1:04d}"


def _generate_loan_account_number(store: dict[str, Any]) -> str:
    today = datetime.utcnow().strftime("%Y%m%d")
    count = sum(1 for loan in store[LOANS].values() if loan["loan_account_number"].startswith(f"PL-{today}"))
    return f"PL-{today}-{count + 1:04d}"


def _calculate_completion_percentage(data: dict) -> int:
    identity_fields = ["pan_number", "aadhaar_last_four", "full_name", "date_of_birth"]
    income_fields = ["gross_monthly_income", "net_monthly_income"]
    employment_fields = ["employment_type", "employer_name", "designation", "employment_tenure_months"]
    liability_fields = ["existing_emi_amount", "credit_card_obligations"]
    banking_fields = ["bank_name", "account_number", "ifsc_code", "account_type"]

    def calc_section(fields):
        filled = sum(1 for f in fields if data.get(f) is not None)
        return filled / len(fields) if fields else 0

    identity_pct = calc_section(identity_fields) * 20
    income_pct = calc_section(income_fields) * 20
    employment_pct = calc_section(employment_fields) * 20
    liability_pct = calc_section(liability_fields) * 20
    banking_pct = calc_section(banking_fields) * 20

    return int(identity_pct + income_pct + employment_pct + liability_pct + banking_pct)


def _calculate_emi(principal: float, annual_rate: float, tenure_months: int) -> float:
    if annual_rate == 0:
        return principal / tenure_months
    monthly_rate = annual_rate / 100 / 12
    emi = (principal * monthly_rate * ((1 + monthly_rate) ** tenure_months)) / (((1 + monthly_rate) ** tenure_months) - 1)
    return round(emi, 2)


def _get_score_range(score: int) -> str:
    if score < 550:
        return "poor"
    elif score < 650:
        return "fair"
    elif score < 750:
        return "good"
    else:
        return "excellent"


def create_application(store: dict[str, Any], data: ApplicationCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    data_dict = data.model_dump()

    if data_dict.get("pan_number") and not PAN_PATTERN.match(data_dict["pan_number"]):
        data_dict["pan_number"] = None

    if data_dict.get("date_of_birth"):
        data_dict["date_of_birth"] = data_dict["date_of_birth"].isoformat()

    record = {
        "id": record_id,
        "reference_number": _generate_reference_number(store),
        "customer_id": str(uuid.uuid4()),
        "status": "draft",
        "approved_amount": None,
        "interest_rate": None,
        "mobile_verified": False,
        "decision": None,
        "rejection_reason": None,
        "submitted_at": None,
        **data_dict,
        "created_at": now,
        "updated_at": now,
    }

    record["completion_percentage"] = _calculate_completion_percentage(record)
    store[APPLICATIONS][record_id] = record
    return record


def list_applications(store: dict[str, Any], status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[APPLICATIONS].values())

    if status:
        items = [i for i in items if i.get("status") == status]

    items.sort(key=lambda x: x.get("created_at") or datetime.min, reverse=True)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    return store[APPLICATIONS].get(application_id)


def update_application(store: dict[str, Any], application_id: str, data: ApplicationUpdate) -> Optional[dict]:
    record = store[APPLICATIONS].get(application_id)
    if not record:
        return None

    if record["status"] != "draft":
        return {"error": "Can only update applications in draft status"}

    update_data = data.model_dump(exclude_unset=True)

    if "pan_number" in update_data and update_data["pan_number"]:
        if not PAN_PATTERN.match(update_data["pan_number"]):
            return {"error": "Invalid PAN number format"}

    if "date_of_birth" in update_data and update_data["date_of_birth"]:
        update_data["date_of_birth"] = update_data["date_of_birth"].isoformat()

    for field, value in update_data.items():
        if field not in ["id", "reference_number", "customer_id", "created_at"]:
            record[field] = value

    record["completion_percentage"] = _calculate_completion_percentage(record)
    record["updated_at"] = datetime.utcnow()
    return record


def submit_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store[APPLICATIONS].get(application_id)
    if not record:
        return None

    if record["status"] != "draft":
        return {"error": "Can only submit applications in draft status"}

    if record["completion_percentage"] < 100:
        return {"error": "Application must be 100% complete before submission"}

    record["status"] = "submitted"
    record["submitted_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()

    _process_credit_check(store, application_id)

    return record


def withdraw_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store[APPLICATIONS].get(application_id)
    if not record:
        return None

    if record["status"] in ["approved", "rejected", "withdrawn"]:
        return {"error": "Cannot withdraw application in current status"}

    record["status"] = "withdrawn"
    record["updated_at"] = datetime.utcnow()
    return record


def _process_credit_check(store: dict[str, Any], application_id: str) -> dict:
    app = store[APPLICATIONS].get(application_id)
    if not app:
        return None

    import random
    credit_score = random.randint(550, 850)
    score_range = _get_score_range(credit_score)

    gross_income = app.get("gross_monthly_income") or 50000
    net_income = app.get("net_monthly_income") or 40000
    existing_emi = app.get("existing_emi_amount") or 0
    credit_card = app.get("credit_card_obligations") or 0

    proposed_emi = _calculate_emi(app["requested_amount"], 12.0, app["tenure_months"])
    dti_ratio = round(((existing_emi + proposed_emi) / gross_income) * 100, 2) if gross_income > 0 else 100
    foir_ratio = round(((existing_emi + credit_card + proposed_emi) / net_income) * 100, 2) if net_income > 0 else 100

    if credit_score >= 750 and dti_ratio <= 40:
        decision = "auto_approved"
        decision_reason = "Excellent credit score and low DTI ratio"
    elif credit_score < 650 or dti_ratio > 50:
        decision = "auto_rejected"
        decision_reason = "Credit score below threshold or DTI ratio too high"
    else:
        decision = "referred"
        decision_reason = "Manual review required due to moderate credit profile"

    check_id = str(uuid.uuid4())
    now = datetime.utcnow()

    credit_check = {
        "id": check_id,
        "application_id": application_id,
        "credit_score": credit_score,
        "score_range": score_range,
        "bureau_name": "CIBIL",
        "dti_ratio": dti_ratio,
        "foir_ratio": foir_ratio,
        "decision": decision,
        "decision_reason": decision_reason,
        "report_url": f"https://reports.example.com/credit/{check_id}",
        "checked_at": now
    }

    store[CREDIT_CHECKS][check_id] = credit_check

    app["status"] = "credit_check"
    app["decision"] = decision
    if decision == "auto_rejected":
        app["status"] = "rejected"
        app["rejection_reason"] = decision_reason
    elif decision == "auto_approved":
        app["status"] = "approved"
        app["approved_amount"] = app["requested_amount"]
        app["interest_rate"] = 12.0
        _create_loan_from_application(store, application_id)

    app["updated_at"] = now
    return credit_check


def get_credit_check(store: dict[str, Any], application_id: str) -> Optional[dict]:
    for check in store[CREDIT_CHECKS].values():
        if check["application_id"] == application_id:
            return check
    return None


def _create_loan_from_application(store: dict[str, Any], application_id: str) -> dict:
    app = store[APPLICATIONS].get(application_id)
    if not app:
        return None

    loan_id = str(uuid.uuid4())
    now = datetime.utcnow()
    today = date.today()
    first_emi = today + timedelta(days=30)

    principal = app["approved_amount"]
    interest_rate = app["interest_rate"]
    tenure = app["tenure_months"]
    emi = _calculate_emi(principal, interest_rate, tenure)

    loan = {
        "id": loan_id,
        "loan_account_number": _generate_loan_account_number(store),
        "application_id": application_id,
        "customer_id": app["customer_id"],
        "principal_amount": principal,
        "interest_rate": interest_rate,
        "tenure_months": tenure,
        "emi_amount": emi,
        "disbursement_date": today.isoformat(),
        "first_emi_date": first_emi.isoformat(),
        "outstanding_principal": principal,
        "total_paid": 0,
        "emis_paid": 0,
        "status": "active",
        "created_at": now
    }

    store[LOANS][loan_id] = loan

    for i in range(1, tenure + 1):
        due_date = first_emi + timedelta(days=30 * (i - 1))
        payment_id = str(uuid.uuid4())
        payment = {
            "id": payment_id,
            "loan_id": loan_id,
            "emi_number": i,
            "due_date": due_date.isoformat(),
            "payment_date": None,
            "emi_amount": emi,
            "principal_paid": None,
            "interest_paid": None,
            "late_fee": 0,
            "total_paid": None,
            "status": "pending",
            "payment_mode": None,
            "transaction_ref": None,
            "created_at": now
        }
        store[PAYMENTS][payment_id] = payment

    return loan


def upload_document(store: dict[str, Any], data: DocumentCreate) -> dict:
    app = store[APPLICATIONS].get(data.application_id)
    if not app:
        return {"error": "Application not found"}

    doc_id = str(uuid.uuid4())
    now = datetime.utcnow()

    document = {
        "id": doc_id,
        "application_id": data.application_id,
        "document_type": data.document_type,
        "file_name": data.file_name,
        "file_size": data.file_size,
        "content_type": data.content_type,
        "storage_key": f"documents/{doc_id}/{data.file_name}",
        "status": "uploaded",
        "rejection_reason": None,
        "download_url": f"https://storage.example.com/documents/{doc_id}/{data.file_name}",
        "uploaded_at": now,
        "verified_at": None
    }

    store[DOCUMENTS][doc_id] = document
    return document


def list_documents(store: dict[str, Any], application_id: str, status: str = None, document_type: str = None) -> dict:
    items = [d for d in store[DOCUMENTS].values() if d["application_id"] == application_id]

    if status:
        items = [d for d in items if d["status"] == status]
    if document_type:
        items = [d for d in items if d["document_type"] == document_type]

    return {
        "items": items,
        "total": len(items)
    }


def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    return store[DOCUMENTS].get(document_id)


def replace_document(store: dict[str, Any], document_id: str, data: DocumentUpdate) -> Optional[dict]:
    doc = store[DOCUMENTS].get(document_id)
    if not doc:
        return None

    doc["file_name"] = data.file_name
    doc["file_size"] = data.file_size
    doc["content_type"] = data.content_type
    doc["storage_key"] = f"documents/{document_id}/{data.file_name}"
    doc["download_url"] = f"https://storage.example.com/documents/{document_id}/{data.file_name}"
    doc["status"] = "uploaded"
    doc["rejection_reason"] = None
    doc["uploaded_at"] = datetime.utcnow()

    return doc


def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store[DOCUMENTS]:
        return False
    del store[DOCUMENTS][document_id]
    return True


def list_loans(store: dict[str, Any], status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[LOANS].values())

    for loan in items:
        loan = _enrich_loan(store, loan)

    if status:
        items = [i for i in items if i.get("status") == status]

    items.sort(key=lambda x: x.get("created_at") or datetime.min, reverse=True)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def _enrich_loan(store: dict[str, Any], loan: dict) -> dict:
    today = date.today()
    loan_payments = [p for p in store[PAYMENTS].values() if p["loan_id"] == loan["id"]]

    overdue_payments = []
    next_pending = None

    for p in sorted(loan_payments, key=lambda x: x["due_date"]):
        due = date.fromisoformat(p["due_date"]) if isinstance(p["due_date"], str) else p["due_date"]
        if p["status"] == "pending":
            if due < today:
                p["status"] = "overdue"
                overdue_payments.append(p)
            elif next_pending is None:
                next_pending = p

    loan["emis_remaining"] = loan["tenure_months"] - loan["emis_paid"]
    loan["is_overdue"] = len(overdue_payments) > 0

    if overdue_payments:
        loan["overdue_amount"] = sum(p["emi_amount"] for p in overdue_payments)
        oldest_due = min(date.fromisoformat(p["due_date"]) if isinstance(p["due_date"], str) else p["due_date"] for p in overdue_payments)
        loan["overdue_days"] = (today - oldest_due).days
        loan["status"] = "overdue"
    else:
        loan["overdue_amount"] = None
        loan["overdue_days"] = None

    if next_pending:
        loan["next_emi_date"] = next_pending["due_date"]
    else:
        loan["next_emi_date"] = None

    return loan


def get_loan(store: dict[str, Any], loan_id: str) -> Optional[dict]:
    loan = store[LOANS].get(loan_id)
    if not loan:
        return None
    return _enrich_loan(store, loan)


def get_emi_schedule(store: dict[str, Any], loan_id: str) -> Optional[dict]:
    loan = store[LOANS].get(loan_id)
    if not loan:
        return None

    loan_payments = [p for p in store[PAYMENTS].values() if p["loan_id"] == loan_id]
    loan_payments.sort(key=lambda x: x["emi_number"])

    principal = loan["principal_amount"]
    monthly_rate = loan["interest_rate"] / 100 / 12
    emi = loan["emi_amount"]
    balance = principal
    today = date.today()

    schedule = []
    next_emi_date = None
    next_emi_amount = None

    for payment in loan_payments:
        interest_component = round(balance * monthly_rate, 2)
        principal_component = round(emi - interest_component, 2)
        balance = round(balance - principal_component, 2)
        if balance < 0:
            balance = 0

        due = date.fromisoformat(payment["due_date"]) if isinstance(payment["due_date"], str) else payment["due_date"]
        status = payment["status"]
        if status == "pending" and due < today:
            status = "overdue"

        if status == "pending" and next_emi_date is None:
            next_emi_date = due
            next_emi_amount = emi

        schedule.append({
            "emi_number": payment["emi_number"],
            "due_date": payment["due_date"],
            "principal_component": principal_component,
            "interest_component": interest_component,
            "total_emi": emi,
            "outstanding_balance": balance,
            "status": status
        })

    return {
        "loan_id": loan_id,
        "total_emis": loan["tenure_months"],
        "emi_amount": emi,
        "next_emi_date": next_emi_date.isoformat() if next_emi_date else None,
        "next_emi_amount": next_emi_amount,
        "schedule": schedule
    }


def get_foreclosure_quote(store: dict[str, Any], loan_id: str) -> Optional[dict]:
    loan = store[LOANS].get(loan_id)
    if not loan:
        return None

    outstanding = loan["outstanding_principal"]
    monthly_rate = loan["interest_rate"] / 100 / 12
    accrued_interest = round(outstanding * monthly_rate, 2)
    foreclosure_charges = round(outstanding * 0.04, 2)
    total_payable = round(outstanding + accrued_interest + foreclosure_charges, 2)

    today = date.today()
    valid_until = today + timedelta(days=7)

    return {
        "loan_id": loan_id,
        "outstanding_principal": outstanding,
        "accrued_interest": accrued_interest,
        "foreclosure_charges": foreclosure_charges,
        "total_payable": total_payable,
        "valid_until": valid_until.isoformat(),
        "calculated_at": datetime.utcnow()
    }


def list_payments(store: dict[str, Any], loan_id: str, status: str = None,
                  from_date: str = None, to_date: str = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = [p for p in store[PAYMENTS].values() if p["loan_id"] == loan_id]

    if status:
        items = [p for p in items if p["status"] == status]

    if from_date:
        from_d = date.fromisoformat(from_date)
        items = [p for p in items if date.fromisoformat(p["due_date"]) >= from_d]

    if to_date:
        to_d = date.fromisoformat(to_date)
        items = [p for p in items if date.fromisoformat(p["due_date"]) <= to_d]

    items.sort(key=lambda x: x.get("due_date") or "", reverse=False)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    loan = store[LOANS].get(loan_id)
    total_paid = sum(p.get("total_paid") or 0 for p in items if p["status"] == "paid")
    principal_paid = sum(p.get("principal_paid") or 0 for p in items if p["status"] == "paid")
    interest_paid = sum(p.get("interest_paid") or 0 for p in items if p["status"] == "paid")
    outstanding = loan["outstanding_principal"] if loan else 0

    pending_payments = [p for p in items if p["status"] == "pending"]
    next_emi = pending_payments[0] if pending_payments else None

    summary = {
        "total_paid": total_paid,
        "principal_paid": principal_paid,
        "interest_paid": interest_paid,
        "outstanding_principal": outstanding,
        "next_emi_date": next_emi["due_date"] if next_emi else None,
        "next_emi_amount": next_emi["emi_amount"] if next_emi else None
    }

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "summary": summary
    }


def download_receipt(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    payment = store[PAYMENTS].get(payment_id)
    if not payment or payment["status"] != "paid":
        return None

    return {
        "download_url": f"https://receipts.example.com/payments/{payment_id}/receipt.pdf"
    }


def download_statement(store: dict[str, Any], loan_id: str, from_date: str = None, to_date: str = None) -> Optional[dict]:
    loan = store[LOANS].get(loan_id)
    if not loan:
        return None

    return {
        "download_url": f"https://statements.example.com/loans/{loan_id}/statement.pdf"
    }


def seed_data() -> None:
    store = get_store()
    if store[APPLICATIONS]:
        return

    now = datetime.utcnow()
    today = date.today()

    app1_id = str(uuid.uuid4())
    app1 = {
        "id": app1_id,
        "reference_number": "LA-20240115-0001",
        "customer_id": str(uuid.uuid4()),
        "status": "approved",
        "requested_amount": 500000,
        "approved_amount": 500000,
        "tenure_months": 36,
        "interest_rate": 12.0,
        "loan_purpose": "home_improvement",
        "pan_number": "ABCDE1234F",
        "aadhaar_last_four": "1234",
        "full_name": "Rahul Sharma",
        "date_of_birth": "1985-06-15",
        "mobile_number": "9876543210",
        "mobile_verified": True,
        "email": "rahul.sharma@email.com",
        "address_line1": "123 MG Road",
        "address_line2": "Koramangala",
        "city": "Bangalore",
        "state": "Karnataka",
        "pincode": "560001",
        "employment_type": "salaried",
        "employer_name": "Tech Solutions Pvt Ltd",
        "designation": "Senior Software Engineer",
        "employment_tenure_months": 48,
        "gross_monthly_income": 150000,
        "net_monthly_income": 120000,
        "existing_emi_amount": 15000,
        "credit_card_obligations": 5000,
        "bank_name": "HDFC Bank",
        "account_number": "50100123456789",
        "ifsc_code": "HDFC0001234",
        "account_type": "savings",
        "completion_percentage": 100,
        "decision": "auto_approved",
        "rejection_reason": None,
        "submitted_at": now - timedelta(days=30),
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=29)
    }
    store[APPLICATIONS][app1_id] = app1

    loan1_id = str(uuid.uuid4())
    first_emi = today - timedelta(days=60)
    loan1 = {
        "id": loan1_id,
        "loan_account_number": "PL-20240115-0001",
        "application_id": app1_id,
        "customer_id": app1["customer_id"],
        "principal_amount": 500000,
        "interest_rate": 12.0,
        "tenure_months": 36,
        "emi_amount": 16607.15,
        "disbursement_date": (today - timedelta(days=90)).isoformat(),
        "first_emi_date": first_emi.isoformat(),
        "outstanding_principal": 483392.85,
        "total_paid": 33214.30,
        "emis_paid": 2,
        "status": "active",
        "created_at": now - timedelta(days=29)
    }
    store[LOANS][loan1_id] = loan1

    for i in range(1, 37):
        due_date = first_emi + timedelta(days=30 * (i - 1))
        payment_id = str(uuid.uuid4())
        is_paid = i <= 2
        payment = {
            "id": payment_id,
            "loan_id": loan1_id,
            "emi_number": i,
            "due_date": due_date.isoformat(),
            "payment_date": (due_date - timedelta(days=2)).isoformat() if is_paid else None,
            "emi_amount": 16607.15,
            "principal_paid": 11607.15 if is_paid else None,
            "interest_paid": 5000.00 if is_paid else None,
            "late_fee": 0,
            "total_paid": 16607.15 if is_paid else None,
            "status": "paid" if is_paid else "pending",
            "payment_mode": "nach" if is_paid else None,
            "transaction_ref": f"TXN{i:06d}" if is_paid else None,
            "created_at": now - timedelta(days=29)
        }
        store[PAYMENTS][payment_id] = payment

    credit_check1_id = str(uuid.uuid4())
    credit_check1 = {
        "id": credit_check1_id,
        "application_id": app1_id,
        "credit_score": 780,
        "score_range": "excellent",
        "bureau_name": "CIBIL",
        "dti_ratio": 21.07,
        "foir_ratio": 30.51,
        "decision": "auto_approved",
        "decision_reason": "Excellent credit score and low DTI ratio",
        "report_url": f"https://reports.example.com/credit/{credit_check1_id}",
        "checked_at": now - timedelta(days=29)
    }
    store[CREDIT_CHECKS][credit_check1_id] = credit_check1

    doc1_id = str(uuid.uuid4())
    doc1 = {
        "id": doc1_id,
        "application_id": app1_id,
        "document_type": "pan_card",
        "file_name": "pan_card_rahul.pdf",
        "file_size": 512000,
        "content_type": "application/pdf",
        "storage_key": f"documents/{doc1_id}/pan_card_rahul.pdf",
        "status": "verified",
        "rejection_reason": None,
        "download_url": f"https://storage.example.com/documents/{doc1_id}/pan_card_rahul.pdf",
        "uploaded_at": now - timedelta(days=30),
        "verified_at": now - timedelta(days=29)
    }
    store[DOCUMENTS][doc1_id] = doc1

    app2_id = str(uuid.uuid4())
    app2 = {
        "id": app2_id,
        "reference_number": "LA-20240120-0001",
        "customer_id": str(uuid.uuid4()),
        "status": "draft",
        "requested_amount": 300000,
        "approved_amount": None,
        "tenure_months": 24,
        "interest_rate": None,
        "loan_purpose": "medical",
        "pan_number": "XYZAB5678C",
        "aadhaar_last_four": "5678",
        "full_name": "Priya Patel",
        "date_of_birth": "1990-03-22",
        "mobile_number": "9876543211",
        "mobile_verified": False,
        "email": "priya.patel@email.com",
        "address_line1": "456 Park Street",
        "address_line2": None,
        "city": "Mumbai",
        "state": "Maharashtra",
        "pincode": "400001",
        "employment_type": "salaried",
        "employer_name": "Healthcare Corp",
        "designation": "Manager",
        "employment_tenure_months": 36,
        "gross_monthly_income": 100000,
        "net_monthly_income": 80000,
        "existing_emi_amount": None,
        "credit_card_obligations": None,
        "bank_name": None,
        "account_number": None,
        "ifsc_code": None,
        "account_type": None,
        "completion_percentage": 60,
        "decision": None,
        "rejection_reason": None,
        "submitted_at": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5)
    }
    store[APPLICATIONS][app2_id] = app2

    app3_id = str(uuid.uuid4())
    app3 = {
        "id": app3_id,
        "reference_number": "LA-20240118-0001",
        "customer_id": str(uuid.uuid4()),
        "status": "rejected",
        "requested_amount": 1500000,
        "approved_amount": None,
        "tenure_months": 48,
        "interest_rate": None,
        "loan_purpose": "debt_consolidation",
        "pan_number": "QRSTU9012D",
        "aadhaar_last_four": "9012",
        "full_name": "Amit Kumar",
        "date_of_birth": "1982-11-08",
        "mobile_number": "9876543212",
        "mobile_verified": True,
        "email": "amit.kumar@email.com",
        "address_line1": "789 Lake View",
        "address_line2": "Sector 15",
        "city": "Gurgaon",
        "state": "Haryana",
        "pincode": "122001",
        "employment_type": "self_employed",
        "employer_name": "Kumar Enterprises",
        "designation": "Proprietor",
        "employment_tenure_months": 120,
        "gross_monthly_income": 80000,
        "net_monthly_income": 60000,
        "existing_emi_amount": 35000,
        "credit_card_obligations": 15000,
        "bank_name": "ICICI Bank",
        "account_number": "123456789012",
        "ifsc_code": "ICIC0001234",
        "account_type": "current",
        "completion_percentage": 100,
        "decision": "auto_rejected",
        "rejection_reason": "Credit score below threshold or DTI ratio too high",
        "submitted_at": now - timedelta(days=15),
        "created_at": now - timedelta(days=17),
        "updated_at": now - timedelta(days=15)
    }
    store[APPLICATIONS][app3_id] = app3

    credit_check3_id = str(uuid.uuid4())
    credit_check3 = {
        "id": credit_check3_id,
        "application_id": app3_id,
        "credit_score": 580,
        "score_range": "fair",
        "bureau_name": "CIBIL",
        "dti_ratio": 78.13,
        "foir_ratio": 111.67,
        "decision": "auto_rejected",
        "decision_reason": "Credit score below threshold or DTI ratio too high",
        "report_url": f"https://reports.example.com/credit/{credit_check3_id}",
        "checked_at": now - timedelta(days=15)
    }
    store[CREDIT_CHECKS][credit_check3_id] = credit_check3

    app4_id = str(uuid.uuid4())
    app4 = {
        "id": app4_id,
        "reference_number": "LA-20240122-0001",
        "customer_id": str(uuid.uuid4()),
        "status": "submitted",
        "requested_amount": 750000,
        "approved_amount": None,
        "tenure_months": 36,
        "interest_rate": None,
        "loan_purpose": "wedding",
        "pan_number": "LMNOP3456E",
        "aadhaar_last_four": "3456",
        "full_name": "Sneha Reddy",
        "date_of_birth": "1992-07-14",
        "mobile_number": "9876543213",
        "mobile_verified": True,
        "email": "sneha.reddy@email.com",
        "address_line1": "321 Garden City",
        "address_line2": "Phase 2",
        "city": "Hyderabad",
        "state": "Telangana",
        "pincode": "500001",
        "employment_type": "salaried",
        "employer_name": "Finance Plus Ltd",
        "designation": "Financial Analyst",
        "employment_tenure_months": 24,
        "gross_monthly_income": 120000,
        "net_monthly_income": 95000,
        "existing_emi_amount": 10000,
        "credit_card_obligations": 3000,
        "bank_name": "SBI",
        "account_number": "32165498700",
        "ifsc_code": "SBIN0001234",
        "account_type": "savings",
        "completion_percentage": 100,
        "decision": None,
        "rejection_reason": None,
        "submitted_at": now - timedelta(days=2),
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=2)
    }
    store[APPLICATIONS][app4_id] = app4

    doc2_id = str(uuid.uuid4())
    doc2 = {
        "id": doc2_id,
        "application_id": app4_id,
        "document_type": "salary_slip",
        "file_name": "salary_slip_sneha.pdf",
        "file_size": 256000,
        "content_type": "application/pdf",
        "storage_key": f"documents/{doc2_id}/salary_slip_sneha.pdf",
        "status": "uploaded",
        "rejection_reason": None,
        "download_url": f"https://storage.example.com/documents/{doc2_id}/salary_slip_sneha.pdf",
        "uploaded_at": now - timedelta(days=2),
        "verified_at": None
    }
    store[DOCUMENTS][doc2_id] = doc2