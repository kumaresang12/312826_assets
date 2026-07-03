import uuid
import re
import random
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    CustomerCreate, CustomerUpdate,
    LoanApplicationCreate, LoanApplicationUpdate,
    LoanApprovalRequest, LoanRejectionRequest,
    EMIPaymentCreate, EMIPaymentUpdate, RecordPaymentRequest
)
from src.database import get_store

_CUSTOMERS = "customers"
_LOAN_APPLICATIONS = "loan_applications"
_EMI_PAYMENTS = "emi_payments"

_application_counter = 0


def _validate_pan(pan: str) -> bool:
    """Validate PAN format: 5 letters + 4 digits + 1 letter"""
    pattern = r'^[A-Z]{5}[0-9]{4}[A-Z]{1}$'
    return bool(re.match(pattern, pan.upper()))


def _next_application_number(store: dict[str, Any]) -> str:
    global _application_counter
    _application_counter = max(_application_counter, len(store[_LOAN_APPLICATIONS]))
    _application_counter += 1
    return f"LA-{_application_counter:06d}"


def _calculate_risk_score(customer: dict, loan_application: dict) -> tuple[int, str]:
    """Calculate risk score based on customer and loan data"""
    credit_score = random.randint(300, 900)
    base_score = int((credit_score - 300) / 6)
    
    monthly_income = customer.get("monthly_income") or 0
    amount_requested = loan_application.get("amount_requested", 0)
    
    if monthly_income > 0:
        dti_ratio = amount_requested / (monthly_income * 12)
        if dti_ratio > 5:
            base_score = max(0, base_score - 20)
        elif dti_ratio < 2:
            base_score = min(100, base_score + 10)
    
    employment_type = customer.get("employment_type")
    if employment_type == "salaried":
        base_score = min(100, base_score + 5)
    elif employment_type == "student":
        base_score = max(0, base_score - 10)
    
    risk_score = max(0, min(100, base_score))
    
    if risk_score < 30:
        risk_category = "low"
    elif risk_score <= 70:
        risk_category = "medium"
    else:
        risk_category = "high"
    
    return risk_score, risk_category


def _apply_decision_rules(loan_type: str, risk_score: int, collateral_value: Optional[float],
                          vehicle_age: Optional[int], business_age: Optional[int]) -> str:
    """Return decision: auto_approve, manual_review, or auto_reject"""
    if risk_score > 80:
        return "auto_reject"
    
    if loan_type == "personal":
        if risk_score < 30:
            return "auto_approve"
        return "manual_review"
    
    elif loan_type == "home":
        if collateral_value and collateral_value > 0:
            if risk_score < 40:
                return "auto_approve"
        return "manual_review"
    
    elif loan_type == "auto":
        if vehicle_age is not None and vehicle_age <= 5 and risk_score < 40:
            return "auto_approve"
        elif vehicle_age is not None and vehicle_age > 10:
            return "auto_reject"
        return "manual_review"
    
    elif loan_type == "sme":
        if business_age is not None and business_age >= 3 and risk_score < 35:
            return "auto_approve"
        elif business_age is not None and business_age < 1:
            return "auto_reject"
        return "manual_review"
    
    return "manual_review"


# Customer Functions
def create_customer(store: dict[str, Any], data: CustomerCreate) -> dict:
    pan = data.pan_number.upper()
    if not _validate_pan(pan):
        return {"error": "Invalid PAN format. Must be 5 letters + 4 digits + 1 letter"}
    
    for customer in store[_CUSTOMERS].values():
        if customer["email"].lower() == data.email.lower():
            return {"error": "Email already exists"}
        if customer["pan_number"].upper() == pan:
            return {"error": "PAN number already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "full_name": data.full_name,
        "email": data.email,
        "phone": data.phone,
        "date_of_birth": data.date_of_birth,
        "pan_number": pan,
        "aadhaar_number": data.aadhaar_number,
        "address": data.address,
        "city": data.city,
        "state": data.state,
        "pincode": data.pincode,
        "employment_type": data.employment_type,
        "monthly_income": data.monthly_income,
        "kyc_status": "pending",
        "created_at": now,
        "updated_at": now,
    }
    store[_CUSTOMERS][record_id] = record
    return record


def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    return store[_CUSTOMERS].get(customer_id)


def get_customers(store: dict[str, Any], search: str = None, kyc_status: str = None,
                  sort_by: str = "created_at", order: str = "desc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_CUSTOMERS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("full_name", "").lower() or
            search_lower in i.get("email", "").lower() or
            search_lower in i.get("phone", "").lower()
        )]
    
    if kyc_status:
        items = [i for i in items if i.get("kyc_status") == kyc_status]
    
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


def update_customer(store: dict[str, Any], customer_id: str, data: CustomerUpdate) -> Optional[dict]:
    record = store[_CUSTOMERS].get(customer_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data and update_data["email"]:
        for cust in store[_CUSTOMERS].values():
            if cust["id"] != customer_id and cust["email"].lower() == update_data["email"].lower():
                return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_customer(store: dict[str, Any], customer_id: str) -> Optional[bool]:
    if customer_id not in store[_CUSTOMERS]:
        return None
    
    for app in store[_LOAN_APPLICATIONS].values():
        if app.get("customer_id") == customer_id:
            return {"error": "Cannot delete customer with existing loan applications"}
    
    del store[_CUSTOMERS][customer_id]
    return True


# Loan Application Functions
def create_loan_application(store: dict[str, Any], data: LoanApplicationCreate) -> dict:
    customer = store[_CUSTOMERS].get(data.customer_id)
    if not customer:
        return {"error": "Customer not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    application_number = _next_application_number(store)
    
    record = {
        "id": record_id,
        "application_number": application_number,
        "customer_id": data.customer_id,
        "customer_name": customer["full_name"],
        "loan_type": data.loan_type,
        "amount_requested": data.amount_requested,
        "amount_approved": None,
        "interest_rate": None,
        "tenure_months": data.tenure_months,
        "purpose": data.purpose,
        "status": "draft",
        "risk_score": None,
        "risk_category": None,
        "collateral_value": data.collateral_value,
        "vehicle_age_years": data.vehicle_age_years,
        "business_age_years": data.business_age_years,
        "rejection_reason": None,
        "approved_by": None,
        "approved_at": None,
        "disbursed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_LOAN_APPLICATIONS][record_id] = record
    return record


def get_loan_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    app = store[_LOAN_APPLICATIONS].get(application_id)
    if app:
        customer = store[_CUSTOMERS].get(app.get("customer_id"))
        if customer:
            app["customer_name"] = customer["full_name"]
    return app


def get_loan_applications(store: dict[str, Any], search: str = None, customer_id: str = None,
                          loan_type: str = None, status: str = None,
                          sort_by: str = "created_at", order: str = "desc",
                          page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_LOAN_APPLICATIONS].values())
    
    for item in items:
        customer = store[_CUSTOMERS].get(item.get("customer_id"))
        if customer:
            item["customer_name"] = customer["full_name"]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("application_number", "").lower()]
    
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    
    if loan_type:
        items = [i for i in items if i.get("loan_type") == loan_type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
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


def update_loan_application(store: dict[str, Any], application_id: str, data: LoanApplicationUpdate) -> Optional[dict]:
    record = store[_LOAN_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record.get("status") != "draft":
        return {"error": "Can only update applications in draft status"}
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_loan_application(store: dict[str, Any], application_id: str) -> Optional[bool]:
    record = store[_LOAN_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record.get("status") != "draft":
        return {"error": "Can only delete applications in draft status"}
    
    del store[_LOAN_APPLICATIONS][application_id]
    return True


def submit_loan_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store[_LOAN_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record.get("status") != "draft":
        return {"error": "Can only submit applications in draft status"}
    
    customer = store[_CUSTOMERS].get(record.get("customer_id"))
    if not customer:
        return {"error": "Customer not found"}
    
    if customer.get("kyc_status") != "verified":
        return {"error": "Customer KYC must be verified before submitting loan application"}
    
    risk_score, risk_category = _calculate_risk_score(customer, record)
    record["risk_score"] = risk_score
    record["risk_category"] = risk_category
    
    decision = _apply_decision_rules(
        record.get("loan_type"),
        risk_score,
        record.get("collateral_value"),
        record.get("vehicle_age_years"),
        record.get("business_age_years")
    )
    
    if decision == "auto_reject":
        record["status"] = "rejected"
        record["rejection_reason"] = "Auto-rejected due to high risk score"
    elif decision == "auto_approve":
        record["status"] = "under_review"
    else:
        record["status"] = "submitted"
    
    record["updated_at"] = datetime.utcnow()
    return record


def approve_loan_application(store: dict[str, Any], application_id: str, data: LoanApprovalRequest) -> Optional[dict]:
    record = store[_LOAN_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record.get("status") not in ["submitted", "under_review"]:
        return {"error": "Can only approve applications in submitted or under_review status"}
    
    now = datetime.utcnow()
    record["status"] = "approved"
    record["amount_approved"] = data.amount_approved
    record["interest_rate"] = data.interest_rate
    record["approved_by"] = data.approved_by
    record["approved_at"] = now
    record["updated_at"] = now
    return record


def reject_loan_application(store: dict[str, Any], application_id: str, data: LoanRejectionRequest) -> Optional[dict]:
    record = store[_LOAN_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record.get("status") not in ["submitted", "under_review"]:
        return {"error": "Can only reject applications in submitted or under_review status"}
    
    record["status"] = "rejected"
    record["rejection_reason"] = data.rejection_reason
    record["updated_at"] = datetime.utcnow()
    return record


# EMI Payment Functions
def create_emi_payment(store: dict[str, Any], data: EMIPaymentCreate) -> dict:
    loan_app = store[_LOAN_APPLICATIONS].get(data.loan_application_id)
    if not loan_app:
        return {"error": "Loan application not found"}
    
    if loan_app.get("status") != "disbursed":
        return {"error": "Can only create EMI payments for disbursed loans"}
    
    for emi in store[_EMI_PAYMENTS].values():
        if (emi.get("loan_application_id") == data.loan_application_id and
            emi.get("emi_number") == data.emi_number):
            return {"error": f"EMI number {data.emi_number} already exists for this loan"}
    
    customer = store[_CUSTOMERS].get(loan_app.get("customer_id"))
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    total_amount = data.principal_amount + data.interest_amount
    
    record = {
        "id": record_id,
        "loan_application_id": data.loan_application_id,
        "application_number": loan_app.get("application_number"),
        "customer_name": customer.get("full_name") if customer else None,
        "emi_number": data.emi_number,
        "due_date": data.due_date,
        "principal_amount": data.principal_amount,
        "interest_amount": data.interest_amount,
        "total_amount": total_amount,
        "amount_paid": 0.0,
        "status": "scheduled",
        "payment_date": None,
        "payment_method": None,
        "transaction_reference": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_EMI_PAYMENTS][record_id] = record
    return record


def get_emi_payment(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    emi = store[_EMI_PAYMENTS].get(payment_id)
    if emi:
        loan_app = store[_LOAN_APPLICATIONS].get(emi.get("loan_application_id"))
        if loan_app:
            emi["application_number"] = loan_app.get("application_number")
            customer = store[_CUSTOMERS].get(loan_app.get("customer_id"))
            if customer:
                emi["customer_name"] = customer.get("full_name")
    return emi


def get_emi_payments(store: dict[str, Any], loan_application_id: str = None,
                     customer_id: str = None, status: str = None,
                     due_date_from: str = None, due_date_to: str = None,
                     sort_by: str = "due_date", order: str = "asc",
                     page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_EMI_PAYMENTS].values())
    
    for item in items:
        loan_app = store[_LOAN_APPLICATIONS].get(item.get("loan_application_id"))
        if loan_app:
            item["application_number"] = loan_app.get("application_number")
            customer = store[_CUSTOMERS].get(loan_app.get("customer_id"))
            if customer:
                item["customer_name"] = customer.get("full_name")
    
    if loan_application_id:
        items = [i for i in items if i.get("loan_application_id") == loan_application_id]
    
    if customer_id:
        filtered = []
        for item in items:
            loan_app = store[_LOAN_APPLICATIONS].get(item.get("loan_application_id"))
            if loan_app and loan_app.get("customer_id") == customer_id:
                filtered.append(item)
        items = filtered
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if due_date_from:
        try:
            from_date = date.fromisoformat(due_date_from)
            items = [i for i in items if i.get("due_date") and i["due_date"] >= from_date]
        except ValueError:
            pass
    
    if due_date_to:
        try:
            to_date = date.fromisoformat(due_date_to)
            items = [i for i in items if i.get("due_date") and i["due_date"] <= to_date]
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


def update_emi_payment(store: dict[str, Any], payment_id: str, data: EMIPaymentUpdate) -> Optional[dict]:
    record = store[_EMI_PAYMENTS].get(payment_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def record_emi_payment(store: dict[str, Any], payment_id: str, data: RecordPaymentRequest) -> Optional[dict]:
    record = store[_EMI_PAYMENTS].get(payment_id)
    if not record:
        return None
    
    current_paid = record.get("amount_paid", 0.0)
    new_amount_paid = current_paid + data.amount_paid
    total_amount = record.get("total_amount", 0.0)
    
    record["amount_paid"] = new_amount_paid
    record["payment_date"] = data.payment_date
    record["payment_method"] = data.payment_method
    record["transaction_reference"] = data.transaction_reference
    
    if new_amount_paid >= total_amount:
        record["status"] = "paid"
    elif new_amount_paid > 0:
        record["status"] = "partially_paid"
    
    record["updated_at"] = datetime.utcnow()
    return record


# Dashboard Function
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    customers = list(store[_CUSTOMERS].values())
    applications = list(store[_LOAN_APPLICATIONS].values())
    emi_payments = list(store[_EMI_PAYMENTS].values())
    
    total_customers = len(customers)
    total_applications = len(applications)
    
    pending_applications = sum(1 for app in applications if app.get("status") in ["draft", "submitted", "under_review"])
    approved_applications = sum(1 for app in applications if app.get("status") == "approved")
    rejected_applications = sum(1 for app in applications if app.get("status") == "rejected")
    
    total_disbursed_amount = sum(
        app.get("amount_approved", 0) or 0
        for app in applications
        if app.get("status") == "disbursed"
    )
    
    today = date.today()
    upcoming_emis = [
        emi for emi in emi_payments
        if emi.get("status") == "scheduled" and emi.get("due_date") and emi["due_date"] >= today
    ]
    upcoming_emis_count = len(upcoming_emis)
    
    overdue_emis = [
        emi for emi in emi_payments
        if emi.get("due_date") and emi["due_date"] < today and emi.get("status") in ["scheduled", "partially_paid"]
    ]
    overdue_emis_count = len(overdue_emis)
    overdue_amount = sum(
        (emi.get("total_amount", 0) - emi.get("amount_paid", 0))
        for emi in overdue_emis
    )
    
    return {
        "total_customers": total_customers,
        "total_applications": total_applications,
        "pending_applications": pending_applications,
        "approved_applications": approved_applications,
        "rejected_applications": rejected_applications,
        "total_disbursed_amount": total_disbursed_amount,
        "upcoming_emis_count": upcoming_emis_count,
        "overdue_emis_count": overdue_emis_count,
        "overdue_amount": overdue_amount
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_CUSTOMERS]:
        return
    
    # Create sample customers
    customer1_data = CustomerCreate(
        full_name="Rajesh Kumar Sharma",
        email="rajesh.sharma@email.com",
        phone="9876543210",
        date_of_birth=date(1985, 5, 15),
        pan_number="ABCDE1234F",
        aadhaar_number="123456789012",
        address="123 MG Road",
        city="Mumbai",
        state="Maharashtra",
        pincode="400001",
        employment_type="salaried",
        monthly_income=85000.0
    )
    customer1 = create_customer(store, customer1_data)
    customer1["kyc_status"] = "verified"
    
    customer2_data = CustomerCreate(
        full_name="Priya Patel",
        email="priya.patel@email.com",
        phone="9876543211",
        date_of_birth=date(1990, 8, 22),
        pan_number="FGHIJ5678K",
        aadhaar_number="234567890123",
        address="456 Park Street",
        city="Delhi",
        state="Delhi",
        pincode="110001",
        employment_type="self_employed",
        monthly_income=120000.0
    )
    customer2 = create_customer(store, customer2_data)
    customer2["kyc_status"] = "verified"
    
    customer3_data = CustomerCreate(
        full_name="Amit Singh",
        email="amit.singh@email.com",
        phone="9876543212",
        date_of_birth=date(1988, 3, 10),
        pan_number="KLMNO9012P",
        address="789 Nehru Nagar",
        city="Bangalore",
        state="Karnataka",
        pincode="560001",
        employment_type="business_owner",
        monthly_income=200000.0
    )
    customer3 = create_customer(store, customer3_data)
    customer3["kyc_status"] = "pending"
    
    customer4_data = CustomerCreate(
        full_name="Sneha Reddy",
        email="sneha.reddy@email.com",
        phone="9876543213",
        date_of_birth=date(1992, 11, 5),
        pan_number="PQRST3456U",
        aadhaar_number="345678901234",
        address="101 Anna Salai",
        city="Chennai",
        state="Tamil Nadu",
        pincode="600001",
        employment_type="salaried",
        monthly_income=65000.0
    )
    customer4 = create_customer(store, customer4_data)
    customer4["kyc_status"] = "verified"
    
    # Create sample loan applications
    loan1_data = LoanApplicationCreate(
        customer_id=customer1["id"],
        loan_type="personal",
        amount_requested=500000.0,
        tenure_months=36,
        purpose="Home renovation"
    )
    loan1 = create_loan_application(store, loan1_data)
    loan1["status"] = "disbursed"
    loan1["amount_approved"] = 450000.0
    loan1["interest_rate"] = 12.5
    loan1["approved_by"] = "Credit Manager"
    loan1["approved_at"] = datetime.utcnow() - timedelta(days=30)
    loan1["disbursed_at"] = datetime.utcnow() - timedelta(days=25)
    loan1["risk_score"] = 25
    loan1["risk_category"] = "low"
    
    loan2_data = LoanApplicationCreate(
        customer_id=customer2["id"],
        loan_type="home",
        amount_requested=5000000.0,
        tenure_months=240,
        purpose="Purchase new apartment",
        collateral_value=6000000.0
    )
    loan2 = create_loan_application(store, loan2_data)
    loan2["status"] = "approved"
    loan2["amount_approved"] = 4500000.0
    loan2["interest_rate"] = 8.5
    loan2["approved_by"] = "Senior Manager"
    loan2["approved_at"] = datetime.utcnow() - timedelta(days=5)
    loan2["risk_score"] = 35
    loan2["risk_category"] = "medium"
    
    loan3_data = LoanApplicationCreate(
        customer_id=customer4["id"],
        loan_type="auto",
        amount_requested=800000.0,
        tenure_months=60,
        purpose="Purchase new car",
        vehicle_age_years=0
    )
    loan3 = create_loan_application(store, loan3_data)
    loan3["status"] = "submitted"
    loan3["risk_score"] = 45
    loan3["risk_category"] = "medium"
    
    loan4_data = LoanApplicationCreate(
        customer_id=customer1["id"],
        loan_type="personal",
        amount_requested=200000.0,
        tenure_months=24,
        purpose="Education expenses"
    )
    create_loan_application(store, loan4_data)
    
    # Create sample EMI payments for disbursed loan
    today = date.today()
    for i in range(1, 4):
        emi_date = today - timedelta(days=30 * (3 - i))
        emi_data = EMIPaymentCreate(
            loan_application_id=loan1["id"],
            emi_number=i,
            due_date=emi_date,
            principal_amount=10000.0,
            interest_amount=4687.50
        )
        emi = create_emi_payment(store, emi_data)
        if i <= 2:
            emi["status"] = "paid"
            emi["amount_paid"] = 14687.50
            emi["payment_date"] = emi_date
            emi["payment_method"] = "nach"
            emi["transaction_reference"] = f"TXN{uuid.uuid4().hex[:8].upper()}"
        elif emi_date < today:
            emi["status"] = "overdue"
    
    # Create upcoming EMIs
    for i in range(4, 7):
        emi_date = today + timedelta(days=30 * (i - 3))
        emi_data = EMIPaymentCreate(
            loan_application_id=loan1["id"],
            emi_number=i,
            due_date=emi_date,
            principal_amount=10000.0,
            interest_amount=4687.50
        )
        create_emi_payment(store, emi_data)