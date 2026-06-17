import uuid
import re
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    CustomerCreateRequest, CustomerUpdateRequest, KYCVerificationRequest,
    LoanApplicationCreateRequest, LoanApplicationUpdateRequest,
    LoanApprovalRequest, LoanRejectionRequest, EMIScheduleRequest,
    EMIPaymentCreateRequest, EMIPaymentUpdateRequest, RecordPaymentRequest
)
from src.database import get_store

CUSTOMERS = "customers"
LOAN_APPLICATIONS = "loan_applications"
EMI_PAYMENTS = "emi_payments"


def _next_customer_number(store: dict[str, Any]) -> str:
    count = len(store[CUSTOMERS])
    return f"CUST-{count + 1:06d}"


def _next_application_number(store: dict[str, Any]) -> str:
    count = len(store[LOAN_APPLICATIONS])
    return f"LOAN-{count + 1:06d}"


def _validate_pan(pan: str) -> bool:
    pattern = r'^[A-Z]{5}[0-9]{4}[A-Z]{1}$'
    return bool(re.match(pattern, pan.upper()))


def _validate_email(email: str) -> bool:
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return bool(re.match(pattern, email))


def _calculate_emi(principal: float, annual_rate: float, tenure_months: int) -> float:
    if annual_rate == 0:
        return principal / tenure_months
    monthly_rate = annual_rate / 12 / 100
    emi = principal * monthly_rate * ((1 + monthly_rate) ** tenure_months) / (((1 + monthly_rate) ** tenure_months) - 1)
    return round(emi, 2)


def _get_loan_amount_limits(loan_type: str) -> tuple:
    limits = {
        'personal': (10000, 5000000),
        'home': (500000, 50000000),
        'auto': (100000, 5000000),
        'sme': (100000, 50000000)
    }
    return limits.get(loan_type, (10000, 50000000))


# Customer Functions
def create_customer(store: dict[str, Any], data: CustomerCreateRequest) -> dict:
    if not _validate_pan(data.pan_number):
        return {"error": "Invalid PAN format. Must be 5 letters + 4 digits + 1 letter"}
    
    if not _validate_email(data.email):
        return {"error": "Invalid email format"}
    
    for customer in store[CUSTOMERS].values():
        if customer["email"].lower() == data.email.lower():
            return {"error": "Email already exists"}
        if customer["pan_number"].upper() == data.pan_number.upper():
            return {"error": "PAN number already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "customer_number": _next_customer_number(store),
        "full_name": data.full_name,
        "email": data.email,
        "phone": data.phone,
        "pan_number": data.pan_number.upper(),
        "aadhaar_number": data.aadhaar_number,
        "date_of_birth": data.date_of_birth,
        "address": data.address,
        "city": data.city,
        "state": data.state,
        "pincode": data.pincode,
        "employment_type": data.employment_type,
        "monthly_income": data.monthly_income,
        "employer_name": data.employer_name,
        "kyc_status": "pending",
        "credit_score": None,
        "created_at": now,
        "updated_at": now,
    }
    store[CUSTOMERS][record_id] = record
    return record


def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    return store[CUSTOMERS].get(customer_id)


def get_customers(store: dict[str, Any], search: str = None, kyc_status: str = None,
                  sort_by: str = "created_at", order: str = "desc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[CUSTOMERS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("full_name", "").lower() or
                 search_lower in i.get("email", "").lower() or
                 search_lower in i.get("phone", "").lower()]
    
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
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_customer(store: dict[str, Any], customer_id: str, data: CustomerUpdateRequest) -> Optional[dict]:
    record = store[CUSTOMERS].get(customer_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data and update_data["email"]:
        if not _validate_email(update_data["email"]):
            return {"error": "Invalid email format"}
        for cust in store[CUSTOMERS].values():
            if cust["id"] != customer_id and cust["email"].lower() == update_data["email"].lower():
                return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_customer(store: dict[str, Any], customer_id: str) -> Optional[bool]:
    if customer_id not in store[CUSTOMERS]:
        return None
    
    for app in store[LOAN_APPLICATIONS].values():
        if app["customer_id"] == customer_id:
            return False
    
    del store[CUSTOMERS][customer_id]
    return True


def verify_customer_kyc(store: dict[str, Any], customer_id: str, data: KYCVerificationRequest) -> Optional[dict]:
    record = store[CUSTOMERS].get(customer_id)
    if not record:
        return None
    
    if data.kyc_status == "rejected" and not data.rejection_reason:
        return {"error": "Rejection reason is required when rejecting KYC"}
    
    record["kyc_status"] = data.kyc_status
    record["updated_at"] = datetime.utcnow()
    return record


# Loan Application Functions
def create_loan_application(store: dict[str, Any], data: LoanApplicationCreateRequest) -> dict:
    customer = store[CUSTOMERS].get(data.customer_id)
    if not customer:
        return {"error": "Customer not found"}
    
    min_amount, max_amount = _get_loan_amount_limits(data.loan_type)
    if data.loan_amount < min_amount or data.loan_amount > max_amount:
        return {"error": f"Loan amount must be between {min_amount} and {max_amount} for {data.loan_type} loans"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "application_number": _next_application_number(store),
        "customer_id": data.customer_id,
        "customer_name": customer["full_name"],
        "loan_type": data.loan_type,
        "loan_amount": data.loan_amount,
        "approved_amount": None,
        "interest_rate": None,
        "tenure_months": data.tenure_months,
        "emi_amount": None,
        "purpose": data.purpose,
        "status": "draft",
        "collateral_type": data.collateral_type,
        "collateral_value": data.collateral_value,
        "collateral_description": data.collateral_description,
        "rejection_reason": None,
        "remarks": None,
        "submitted_at": None,
        "approved_at": None,
        "disbursed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[LOAN_APPLICATIONS][record_id] = record
    return record


def get_loan_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store[LOAN_APPLICATIONS].get(application_id)
    if record:
        customer = store[CUSTOMERS].get(record["customer_id"])
        if customer:
            record["customer_name"] = customer["full_name"]
    return record


def get_loan_applications(store: dict[str, Any], search: str = None, loan_type: str = None,
                          status: str = None, customer_id: str = None,
                          sort_by: str = "created_at", order: str = "desc",
                          page: int = 1, page_size: int = 20) -> dict:
    items = list(store[LOAN_APPLICATIONS].values())
    
    for item in items:
        customer = store[CUSTOMERS].get(item["customer_id"])
        item["customer_name"] = customer["full_name"] if customer else "Unknown"
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("application_number", "").lower()]
    
    if loan_type:
        items = [i for i in items if i.get("loan_type") == loan_type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    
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


def update_loan_application(store: dict[str, Any], application_id: str, data: LoanApplicationUpdateRequest) -> Optional[dict]:
    record = store[LOAN_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record["status"] != "draft":
        return {"error": "Can only update applications in draft status"}
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "loan_amount" in update_data:
        min_amount, max_amount = _get_loan_amount_limits(record["loan_type"])
        if update_data["loan_amount"] < min_amount or update_data["loan_amount"] > max_amount:
            return {"error": f"Loan amount must be between {min_amount} and {max_amount}"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    customer = store[CUSTOMERS].get(record["customer_id"])
    record["customer_name"] = customer["full_name"] if customer else "Unknown"
    
    return record


def delete_loan_application(store: dict[str, Any], application_id: str) -> Optional[bool]:
    record = store[LOAN_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record["status"] != "draft":
        return False
    
    for emi_id in list(store[EMI_PAYMENTS].keys()):
        if store[EMI_PAYMENTS][emi_id]["loan_application_id"] == application_id:
            del store[EMI_PAYMENTS][emi_id]
    
    del store[LOAN_APPLICATIONS][application_id]
    return True


def submit_loan_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store[LOAN_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record["status"] != "draft":
        return {"error": "Can only submit applications in draft status"}
    
    record["status"] = "submitted"
    record["submitted_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    
    customer = store[CUSTOMERS].get(record["customer_id"])
    record["customer_name"] = customer["full_name"] if customer else "Unknown"
    
    return record


def approve_loan_application(store: dict[str, Any], application_id: str, data: LoanApprovalRequest) -> Optional[dict]:
    record = store[LOAN_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record["status"] not in ["submitted", "under_review"]:
        return {"error": "Can only approve applications in submitted or under_review status"}
    
    customer = store[CUSTOMERS].get(record["customer_id"])
    if customer and customer["kyc_status"] != "verified":
        return {"error": "Customer KYC must be verified before loan approval"}
    
    emi_amount = _calculate_emi(data.approved_amount, data.interest_rate, data.tenure_months)
    
    record["status"] = "approved"
    record["approved_amount"] = data.approved_amount
    record["interest_rate"] = data.interest_rate
    record["tenure_months"] = data.tenure_months
    record["emi_amount"] = emi_amount
    record["remarks"] = data.remarks
    record["approved_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    
    record["customer_name"] = customer["full_name"] if customer else "Unknown"
    
    return record


def reject_loan_application(store: dict[str, Any], application_id: str, data: LoanRejectionRequest) -> Optional[dict]:
    record = store[LOAN_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record["status"] not in ["submitted", "under_review"]:
        return {"error": "Can only reject applications in submitted or under_review status"}
    
    record["status"] = "rejected"
    record["rejection_reason"] = data.rejection_reason
    record["updated_at"] = datetime.utcnow()
    
    customer = store[CUSTOMERS].get(record["customer_id"])
    record["customer_name"] = customer["full_name"] if customer else "Unknown"
    
    return record


def generate_emi_schedule(store: dict[str, Any], application_id: str, data: EMIScheduleRequest) -> Optional[dict]:
    record = store[LOAN_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record["status"] not in ["approved", "disbursed"]:
        return {"error": "Can only generate EMI schedule for approved or disbursed loans"}
    
    if not record["approved_amount"] or not record["interest_rate"]:
        return {"error": "Loan must have approved amount and interest rate"}
    
    existing_emis = [e for e in store[EMI_PAYMENTS].values() if e["loan_application_id"] == application_id]
    if existing_emis:
        return {"error": "EMI schedule already exists for this loan"}
    
    principal = record["approved_amount"]
    annual_rate = record["interest_rate"]
    tenure = record["tenure_months"]
    monthly_rate = annual_rate / 12 / 100
    emi_amount = record["emi_amount"]
    
    outstanding = principal
    current_date = data.first_emi_date
    
    customer = store[CUSTOMERS].get(record["customer_id"])
    customer_name = customer["full_name"] if customer else "Unknown"
    
    for i in range(1, tenure + 1):
        interest_component = round(outstanding * monthly_rate, 2)
        principal_component = round(emi_amount - interest_component, 2)
        
        if i == tenure:
            principal_component = outstanding
            emi_total = principal_component + interest_component
        else:
            emi_total = emi_amount
        
        emi_id = str(uuid.uuid4())
        now = datetime.utcnow()
        
        emi_record = {
            "id": emi_id,
            "loan_application_id": application_id,
            "application_number": record["application_number"],
            "customer_name": customer_name,
            "emi_number": i,
            "due_date": current_date,
            "principal_amount": principal_component,
            "interest_amount": interest_component,
            "total_amount": round(emi_total, 2),
            "amount_paid": None,
            "payment_date": None,
            "payment_method": None,
            "transaction_reference": None,
            "status": "pending",
            "late_fee": None,
            "outstanding_balance": round(outstanding - principal_component, 2),
            "created_at": now,
            "updated_at": now,
        }
        store[EMI_PAYMENTS][emi_id] = emi_record
        
        outstanding -= principal_component
        if current_date.month == 12:
            current_date = date(current_date.year + 1, 1, current_date.day)
        else:
            try:
                current_date = date(current_date.year, current_date.month + 1, current_date.day)
            except ValueError:
                next_month = current_date.month + 1
                next_year = current_date.year
                if next_month > 12:
                    next_month = 1
                    next_year += 1
                last_day = 28
                if next_month in [1, 3, 5, 7, 8, 10, 12]:
                    last_day = 31
                elif next_month in [4, 6, 9, 11]:
                    last_day = 30
                current_date = date(next_year, next_month, min(current_date.day, last_day))
    
    return {
        "loan_application_id": application_id,
        "total_emis": tenure,
        "emi_amount": emi_amount,
        "schedules_created": tenure
    }


# EMI Payment Functions
def create_emi_payment(store: dict[str, Any], data: EMIPaymentCreateRequest) -> dict:
    loan = store[LOAN_APPLICATIONS].get(data.loan_application_id)
    if not loan:
        return {"error": "Loan application not found"}
    
    if loan["status"] not in ["approved", "disbursed"]:
        return {"error": "Loan must be approved or disbursed to create EMI payment"}
    
    for emi in store[EMI_PAYMENTS].values():
        if emi["loan_application_id"] == data.loan_application_id and emi["emi_number"] == data.emi_number:
            return {"error": f"EMI number {data.emi_number} already exists for this loan"}
    
    customer = store[CUSTOMERS].get(loan["customer_id"])
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "loan_application_id": data.loan_application_id,
        "application_number": loan["application_number"],
        "customer_name": customer["full_name"] if customer else "Unknown",
        "emi_number": data.emi_number,
        "due_date": data.due_date,
        "principal_amount": data.principal_amount,
        "interest_amount": data.interest_amount,
        "total_amount": data.total_amount,
        "amount_paid": None,
        "payment_date": None,
        "payment_method": None,
        "transaction_reference": None,
        "status": "pending",
        "late_fee": None,
        "outstanding_balance": data.total_amount,
        "created_at": now,
        "updated_at": now,
    }
    store[EMI_PAYMENTS][record_id] = record
    return record


def get_emi_payment(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    record = store[EMI_PAYMENTS].get(payment_id)
    if record:
        loan = store[LOAN_APPLICATIONS].get(record["loan_application_id"])
        if loan:
            record["application_number"] = loan["application_number"]
            customer = store[CUSTOMERS].get(loan["customer_id"])
            record["customer_name"] = customer["full_name"] if customer else "Unknown"
        
        today = date.today()
        if record["status"] == "pending" and record["due_date"] < today:
            record["status"] = "overdue"
    return record


def get_emi_payments(store: dict[str, Any], loan_application_id: str = None,
                     status: str = None, due_date_from: str = None,
                     due_date_to: str = None, sort_by: str = "due_date",
                     order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[EMI_PAYMENTS].values())
    today = date.today()
    
    for item in items:
        loan = store[LOAN_APPLICATIONS].get(item["loan_application_id"])
        if loan:
            item["application_number"] = loan["application_number"]
            customer = store[CUSTOMERS].get(loan["customer_id"])
            item["customer_name"] = customer["full_name"] if customer else "Unknown"
        
        if item["status"] == "pending" and item["due_date"] < today:
            item["status"] = "overdue"
            store[EMI_PAYMENTS][item["id"]]["status"] = "overdue"
    
    if loan_application_id:
        items = [i for i in items if i.get("loan_application_id") == loan_application_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if due_date_from:
        try:
            from_date = date.fromisoformat(due_date_from)
            items = [i for i in items if i.get("due_date") >= from_date]
        except ValueError:
            pass
    
    if due_date_to:
        try:
            to_date = date.fromisoformat(due_date_to)
            items = [i for i in items if i.get("due_date") <= to_date]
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_emi_payment(store: dict[str, Any], payment_id: str, data: EMIPaymentUpdateRequest) -> Optional[dict]:
    record = store[EMI_PAYMENTS].get(payment_id)
    if not record:
        return None
    
    if record["status"] not in ["pending", "overdue"]:
        return {"error": "Can only update pending or overdue EMI payments"}
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    loan = store[LOAN_APPLICATIONS].get(record["loan_application_id"])
    if loan:
        record["application_number"] = loan["application_number"]
        customer = store[CUSTOMERS].get(loan["customer_id"])
        record["customer_name"] = customer["full_name"] if customer else "Unknown"
    
    return record


def delete_emi_payment(store: dict[str, Any], payment_id: str) -> Optional[bool]:
    record = store[EMI_PAYMENTS].get(payment_id)
    if not record:
        return None
    
    if record["status"] not in ["pending", "overdue"]:
        return False
    
    del store[EMI_PAYMENTS][payment_id]
    return True


def record_emi_payment(store: dict[str, Any], payment_id: str, data: RecordPaymentRequest) -> Optional[dict]:
    record = store[EMI_PAYMENTS].get(payment_id)
    if not record:
        return None
    
    if record["status"] == "paid":
        return {"error": "EMI is already fully paid"}
    
    late_fee = 0
    if data.payment_date > record["due_date"]:
        days_late = (data.payment_date - record["due_date"]).days
        months_late = max(1, days_late // 30)
        late_fee_rate = min(0.24, 0.02 * months_late)
        late_fee = round(record["total_amount"] * late_fee_rate, 2)
    
    previous_paid = record.get("amount_paid") or 0
    total_paid = previous_paid + data.amount_paid
    total_due = record["total_amount"] + late_fee
    
    if total_paid >= total_due:
        record["status"] = "paid"
        record["outstanding_balance"] = 0
    else:
        record["status"] = "partially_paid"
        record["outstanding_balance"] = round(total_due - total_paid, 2)
    
    record["amount_paid"] = total_paid
    record["payment_date"] = data.payment_date
    record["payment_method"] = data.payment_method
    record["transaction_reference"] = data.transaction_reference
    record["late_fee"] = late_fee
    record["updated_at"] = datetime.utcnow()
    
    loan = store[LOAN_APPLICATIONS].get(record["loan_application_id"])
    if loan:
        record["application_number"] = loan["application_number"]
        customer = store[CUSTOMERS].get(loan["customer_id"])
        record["customer_name"] = customer["full_name"] if customer else "Unknown"
    
    return record


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    customers = list(store[CUSTOMERS].values())
    applications = list(store[LOAN_APPLICATIONS].values())
    emi_payments = list(store[EMI_PAYMENTS].values())
    today = date.today()
    
    total_customers = len(customers)
    verified_customers = sum(1 for c in customers if c.get("kyc_status") == "verified")
    pending_kyc = sum(1 for c in customers if c.get("kyc_status") == "pending")
    
    total_applications = len(applications)
    
    applications_by_status = {
        "draft": 0, "submitted": 0, "under_review": 0,
        "approved": 0, "rejected": 0, "disbursed": 0
    }
    applications_by_type = {"personal": 0, "home": 0, "auto": 0, "sme": 0}
    
    total_disbursed_amount = 0
    
    for app in applications:
        status = app.get("status")
        if status in applications_by_status:
            applications_by_status[status] += 1
        
        loan_type = app.get("loan_type")
        if loan_type in applications_by_type:
            applications_by_type[loan_type] += 1
        
        if status == "disbursed" and app.get("approved_amount"):
            total_disbursed_amount += app["approved_amount"]
    
    total_pending_emis = 0
    total_overdue_emis = 0
    overdue_amount = 0
    
    for emi in emi_payments:
        emi_status = emi.get("status")
        due_date = emi.get("due_date")
        
        if emi_status == "pending":
            if due_date and due_date < today:
                total_overdue_emis += 1
                overdue_amount += emi.get("total_amount", 0)
            else:
                total_pending_emis += 1
        elif emi_status == "overdue":
            total_overdue_emis += 1
            overdue_amount += emi.get("outstanding_balance", 0) or emi.get("total_amount", 0)
        elif emi_status == "partially_paid":
            total_pending_emis += 1
    
    return {
        "total_customers": total_customers,
        "verified_customers": verified_customers,
        "pending_kyc": pending_kyc,
        "total_applications": total_applications,
        "applications_by_status": applications_by_status,
        "applications_by_type": applications_by_type,
        "total_disbursed_amount": total_disbursed_amount,
        "total_pending_emis": total_pending_emis,
        "total_overdue_emis": total_overdue_emis,
        "overdue_amount": overdue_amount
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[CUSTOMERS]:
        return
    
    from src.schemas import (
        CustomerCreateRequest, LoanApplicationCreateRequest,
        LoanApprovalRequest, EMIScheduleRequest, KYCVerificationRequest
    )
    
    customer1_data = CustomerCreateRequest(
        full_name="Rajesh Kumar Sharma",
        email="rajesh.sharma@email.com",
        phone="9876543210",
        pan_number="ABCDE1234F",
        aadhaar_number="123456789012",
        date_of_birth=date(1985, 5, 15),
        address="123 MG Road, Sector 5",
        city="Mumbai",
        state="Maharashtra",
        pincode="400001",
        employment_type="salaried",
        monthly_income=85000,
        employer_name="Tata Consultancy Services"
    )
    customer1 = create_customer(store, customer1_data)
    
    customer2_data = CustomerCreateRequest(
        full_name="Priya Venkatesh",
        email="priya.v@email.com",
        phone="9876543211",
        pan_number="FGHIJ5678K",
        aadhaar_number="234567890123",
        date_of_birth=date(1990, 8, 22),
        address="456 Anna Nagar",
        city="Chennai",
        state="Tamil Nadu",
        pincode="600040",
        employment_type="self_employed",
        monthly_income=120000,
        employer_name=None
    )
    customer2 = create_customer(store, customer2_data)
    
    customer3_data = CustomerCreateRequest(
        full_name="Amit Singh Rathore",
        email="amit.rathore@email.com",
        phone="9876543212",
        pan_number="KLMNO9012P",
        date_of_birth=date(1982, 12, 3),
        address="789 Civil Lines",
        city="Delhi",
        state="Delhi",
        pincode="110001",
        employment_type="business_owner",
        monthly_income=250000,
        employer_name="Rathore Enterprises"
    )
    customer3 = create_customer(store, customer3_data)
    
    customer4_data = CustomerCreateRequest(
        full_name="Sneha Patil",
        email="sneha.patil@email.com",
        phone="9876543213",
        pan_number="PQRST3456U",
        aadhaar_number="345678901234",
        date_of_birth=date(1995, 3, 28),
        address="234 FC Road",
        city="Pune",
        state="Maharashtra",
        pincode="411001",
        employment_type="salaried",
        monthly_income=55000,
        employer_name="Infosys Ltd"
    )
    customer4 = create_customer(store, customer4_data)
    
    verify_customer_kyc(store, customer1["id"], KYCVerificationRequest(kyc_status="verified"))
    verify_customer_kyc(store, customer2["id"], KYCVerificationRequest(kyc_status="verified"))
    verify_customer_kyc(store, customer3["id"], KYCVerificationRequest(kyc_status="verified"))
    
    loan1_data = LoanApplicationCreateRequest(
        customer_id=customer1["id"],
        loan_type="personal",
        loan_amount=500000,
        tenure_months=36,
        purpose="Home renovation and furniture purchase"
    )
    loan1 = create_loan_application(store, loan1_data)
    submit_loan_application(store, loan1["id"])
    approve_loan_application(store, loan1["id"], LoanApprovalRequest(
        approved_amount=500000,
        interest_rate=12.5,
        tenure_months=36,
        remarks="Good credit history, approved as requested"
    ))
    generate_emi_schedule(store, loan1["id"], EMIScheduleRequest(
        first_emi_date=date.today() + timedelta(days=30)
    ))
    
    loan2_data = LoanApplicationCreateRequest(
        customer_id=customer2["id"],
        loan_type="home",
        loan_amount=5000000,
        tenure_months=240,
        purpose="Purchase of 3BHK apartment",
        collateral_type="property",
        collateral_value=6500000,
        collateral_description="3BHK apartment in Anna Nagar, Chennai"
    )
    loan2 = create_loan_application(store, loan2_data)
    submit_loan_application(store, loan2["id"])
    approve_loan_application(store, loan2["id"], LoanApprovalRequest(
        approved_amount=4500000,
        interest_rate=8.5,
        tenure_months=240,
        remarks="Approved with 90% LTV ratio"
    ))
    
    loan3_data = LoanApplicationCreateRequest(
        customer_id=customer3["id"],
        loan_type="sme",
        loan_amount=2000000,
        tenure_months=60,
        purpose="Business expansion - new manufacturing unit"
    )
    loan3 = create_loan_application(store, loan3_data)
    submit_loan_application(store, loan3["id"])
    
    loan4_data = LoanApplicationCreateRequest(
        customer_id=customer4["id"],
        loan_type="auto",
        loan_amount=800000,
        tenure_months=60,
        purpose="Purchase of new car - Honda City",
        collateral_type="vehicle",
        collateral_value=1000000,
        collateral_description="Honda City 2024 model"
    )
    loan4 = create_loan_application(store, loan4_data)