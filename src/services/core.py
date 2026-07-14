import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from decimal import Decimal
from src.schemas import (
    CustomerRequest, CustomerUpdateRequest,
    ApplicationRequest, ApplicationUpdateRequest,
    DisbursementRequest,
    PaymentRequest
)

_CUSTOMERS = "customers"
_APPLICATIONS = "applications"
_DISBURSEMENTS = "disbursements"
_PAYMENTS = "payments"
_USERS = "users"

def _next_customer_number(store: dict[str, Any]) -> str:
    count = len(store[_CUSTOMERS])
    return f"CUST-{count + 1:06d}"

def _next_application_number(store: dict[str, Any]) -> str:
    count = len(store[_APPLICATIONS])
    return f"LOAN-{count + 1:06d}"

def _next_disbursement_number(store: dict[str, Any]) -> str:
    count = len(store[_DISBURSEMENTS])
    return f"DISB-{count + 1:06d}"

def _next_payment_number(store: dict[str, Any]) -> str:
    count = len(store[_PAYMENTS])
    return f"PAY-{count + 1:06d}"

def _calculate_age(birth_date: date) -> int:
    today = date.today()
    return today.year - birth_date.year - ((today.month, today.day) < (birth_date.month, birth_date.day))

def _calculate_risk_score(monthly_income: Decimal, employment_type: str, existing_emi: Decimal, age: int) -> int:
    base_score = 50
    
    # Income factor
    if monthly_income >= 100000:
        base_score += 30
    elif monthly_income >= 50000:
        base_score += 20
    elif monthly_income >= 25000:
        base_score += 10
    
    # Employment stability
    if employment_type == "salaried":
        base_score += 15
    elif employment_type == "business_owner":
        base_score += 10
    elif employment_type == "professional":
        base_score += 5
    
    # Age factor
    if 25 <= age <= 45:
        base_score += 10
    elif 21 <= age <= 60:
        base_score += 5
    
    # Debt burden
    debt_ratio = float(existing_emi) / float(monthly_income) if monthly_income > 0 else 1
    if debt_ratio < 0.3:
        base_score += 10
    elif debt_ratio > 0.5:
        base_score -= 20
    
    return max(0, min(100, base_score))

# Customer operations
def create_customer(store: dict[str, Any], data: CustomerRequest) -> dict:
    # Check for duplicate PAN
    for customer in store[_CUSTOMERS].values():
        if customer["pan_number"] == data.pan_number:
            raise ValueError("Customer with this PAN already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    age = _calculate_age(data.date_of_birth)
    
    record = {
        "id": record_id,
        "customer_number": _next_customer_number(store),
        **data.model_dump(),
        "kyc_status": "pending",
        "age": age,
        "total_applications": 0,
        "active_loans": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[_CUSTOMERS][record_id] = record
    return record

def get_customers(store: dict[str, Any], search: str = None, kyc_status: str = None, 
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_CUSTOMERS].values())
    
    if search:
        search_lower = search.lower()
        items = [
            item for item in items 
            if (search_lower in item.get("full_name", "").lower() or 
                search_lower in item.get("email", "").lower() or
                search_lower in item.get("phone", "").lower())
        ]
    
    if kyc_status:
        items = [item for item in items if item.get("kyc_status") == kyc_status]
    
    # Update computed fields
    for item in items:
        item["age"] = _calculate_age(item["date_of_birth"])
        item["total_applications"] = sum(
            1 for app in store[_APPLICATIONS].values() 
            if app["customer_id"] == item["id"]
        )
        item["active_loans"] = sum(
            1 for app in store[_APPLICATIONS].values()
            if app["customer_id"] == item["id"] and app["status"] in ["approved", "disbursed"]
        )
    
    items.sort(key=lambda x: x["created_at"], reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "customers": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    customer = store[_CUSTOMERS].get(customer_id)
    if customer:
        customer["age"] = _calculate_age(customer["date_of_birth"])
        customer["total_applications"] = sum(
            1 for app in store[_APPLICATIONS].values() 
            if app["customer_id"] == customer_id
        )
        customer["active_loans"] = sum(
            1 for app in store[_APPLICATIONS].values()
            if app["customer_id"] == customer_id and app["status"] in ["approved", "disbursed"]
        )
    return customer

def update_customer(store: dict[str, Any], customer_id: str, data: CustomerUpdateRequest) -> Optional[dict]:
    customer = store[_CUSTOMERS].get(customer_id)
    if not customer:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if changed
    if "email" in update_data and update_data["email"] != customer["email"]:
        for other_customer in store[_CUSTOMERS].values():
            if other_customer["id"] != customer_id and other_customer["email"] == update_data["email"]:
                raise ValueError("Email already exists")
    
    for field, value in update_data.items():
        customer[field] = value
    
    customer["updated_at"] = datetime.utcnow()
    return customer

# Application operations
def create_application(store: dict[str, Any], data: ApplicationRequest) -> dict:
    # Verify customer exists
    customer = store[_CUSTOMERS].get(data.customer_id)
    if not customer:
        raise ValueError("Customer not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    age = _calculate_age(customer["date_of_birth"])
    risk_score = _calculate_risk_score(data.monthly_income, data.employment_type, data.existing_emi, age)
    credit_score = 650 + (risk_score * 2)  # Simulated credit score
    
    record = {
        "id": record_id,
        "application_number": _next_application_number(store),
        **data.model_dump(),
        "approved_amount": None,
        "interest_rate": None,
        "status": "pending",
        "risk_score": risk_score,
        "credit_score": credit_score,
        "assigned_officer_id": None,
        "assigned_officer_name": None,
        "rejection_reason": None,
        "notes": None,
        "customer_name": customer["full_name"],
        "created_at": now,
        "updated_at": now,
    }
    
    store[_APPLICATIONS][record_id] = record
    return record

def get_applications(store: dict[str, Any], status: str = None, customer_id: str = None,
                    officer_id: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_APPLICATIONS].values())
    
    if status:
        items = [item for item in items if item.get("status") == status]
    
    if customer_id:
        items = [item for item in items if item.get("customer_id") == customer_id]
    
    if officer_id:
        items = [item for item in items if item.get("assigned_officer_id") == officer_id]
    
    # Add customer names
    for item in items:
        customer = store[_CUSTOMERS].get(item["customer_id"])
        if customer:
            item["customer_name"] = customer["full_name"]
    
    items.sort(key=lambda x: x["created_at"], reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "applications": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    application = store[_APPLICATIONS].get(application_id)
    if application:
        customer = store[_CUSTOMERS].get(application["customer_id"])
        if customer:
            application["customer_name"] = customer["full_name"]
    return application

def update_application(store: dict[str, Any], application_id: str, data: ApplicationUpdateRequest) -> Optional[dict]:
    application = store[_APPLICATIONS].get(application_id)
    if not application:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        application[field] = value
    
    application["updated_at"] = datetime.utcnow()
    return application

def approve_application(store: dict[str, Any], application_id: str, approved_amount: float,
                       interest_rate: float, tenure_months: int, notes: str = None) -> Optional[dict]:
    application = store[_APPLICATIONS].get(application_id)
    if not application:
        return None
    
    application.update({
        "status": "approved",
        "approved_amount": Decimal(str(approved_amount)),
        "interest_rate": Decimal(str(interest_rate)),
        "tenure_months": tenure_months,
        "notes": notes,
        "updated_at": datetime.utcnow()
    })
    
    return application

def reject_application(store: dict[str, Any], application_id: str, rejection_reason: str, 
                      notes: str = None) -> Optional[dict]:
    application = store[_APPLICATIONS].get(application_id)
    if not application:
        return None
    
    application.update({
        "status": "rejected",
        "rejection_reason": rejection_reason,
        "notes": notes,
        "updated_at": datetime.utcnow()
    })
    
    return application

# Disbursement operations
def create_disbursement(store: dict[str, Any], data: DisbursementRequest) -> dict:
    # Verify application exists and is approved
    application = store[_APPLICATIONS].get(data.application_id)
    if not application:
        raise ValueError("Application not found")
    
    if application["status"] != "approved":
        raise ValueError("Application must be approved for disbursement")
    
    customer = store[_CUSTOMERS].get(application["customer_id"])
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "disbursement_number": _next_disbursement_number(store),
        **data.model_dump(),
        "application_number": application["application_number"],
        "customer_name": customer["full_name"] if customer else "",
        "status": "pending",
        "transaction_id": None,
        "failure_reason": None,
        "notes": None,
        "processed_by": None,
        "processed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_DISBURSEMENTS][record_id] = record
    return record

def get_disbursements(store: dict[str, Any], status: str = None, application_id: str = None,
                     page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_DISBURSEMENTS].values())
    
    if status:
        items = [item for item in items if item.get("status") == status]
    
    if application_id:
        items = [item for item in items if item.get("application_id") == application_id]
    
    items.sort(key=lambda x: x["created_at"], reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "disbursements": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_disbursement(store: dict[str, Any], disbursement_id: str) -> Optional[dict]:
    return store[_DISBURSEMENTS].get(disbursement_id)

def update_disbursement(store: dict[str, Any], disbursement_id: str, status: str,
                       transaction_id: str = None, failure_reason: str = None, 
                       notes: str = None) -> Optional[dict]:
    disbursement = store[_DISBURSEMENTS].get(disbursement_id)
    if not disbursement:
        return None
    
    disbursement.update({
        "status": status,
        "transaction_id": transaction_id,
        "failure_reason": failure_reason,
        "notes": notes,
        "updated_at": datetime.utcnow()
    })
    
    if status == "completed":
        disbursement["processed_at"] = datetime.utcnow()
        disbursement["processed_by"] = "system"
        
        # Update application status to disbursed
        application = store[_APPLICATIONS].get(disbursement["application_id"])
        if application:
            application["status"] = "disbursed"
            application["updated_at"] = datetime.utcnow()
    
    return disbursement

# Payment operations
def create_payment(store: dict[str, Any], data: PaymentRequest) -> dict:
    # Verify application exists
    application = store[_APPLICATIONS].get(data.application_id)
    if not application:
        raise ValueError("Application not found")
    
    customer = store[_CUSTOMERS].get(application["customer_id"])
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Calculate due amount (simplified EMI calculation)
    if application.get("approved_amount") and application.get("interest_rate") and application.get("tenure_months"):
        principal = float(application["approved_amount"])
        rate = float(application["interest_rate"]) / 100 / 12
        tenure = int(application["tenure_months"])
        emi = principal * rate * (1 + rate) ** tenure / ((1 + rate) ** tenure - 1)
        due_amount = Decimal(str(round(emi, 2)))
    else:
        due_amount = Decimal("0")
    
    # Calculate due date
    due_date = data.payment_date if hasattr(data, 'due_date') else data.payment_date
    
    # Determine payment status
    if data.amount_paid >= due_amount and due_amount > 0:
        payment_status = "paid"
    elif data.amount_paid > 0 and data.amount_paid < due_amount:
        payment_status = "partial"
    elif data.payment_date > date.today():
        payment_status = "overdue"
    else:
        payment_status = "pending"
    
    days_overdue = None
    if payment_status == "overdue":
        days_overdue = (date.today() - due_date).days
    
    record = {
        "id": record_id,
        "payment_number": _next_payment_number(store),
        **data.model_dump(),
        "application_number": application["application_number"],
        "customer_name": customer["full_name"] if customer else "",
        "due_amount": due_amount,
        "due_date": due_date,
        "status": payment_status,
        "days_overdue": days_overdue,
        "recorded_by": "system",
        "created_at": now,
        "updated_at": now,
    }
    
    store[_PAYMENTS][record_id] = record
    return record

def get_payments(store: dict[str, Any], application_id: str = None, status: str = None,
                due_from: str = None, due_to: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_PAYMENTS].values())
    
    if application_id:
        items = [item for item in items if item.get("application_id") == application_id]
    
    if status:
        items = [item for item in items if item.get("status") == status]
    
    if due_from:
        due_from_date = datetime.strptime(due_from, "%Y-%m-%d").date()
        items = [item for item in items if item.get("due_date") and item["due_date"] >= due_from_date]
    
    if due_to:
        due_to_date = datetime.strptime(due_to, "%Y-%m-%d").date()
        items = [item for item in items if item.get("due_date") and item["due_date"] <= due_to_date]
    
    # Update overdue status
    today = date.today()
    for item in items:
        if item.get("due_date") and item["due_date"] < today and item["status"] == "pending":
            item["status"] = "overdue"
            item["days_overdue"] = (today - item["due_date"]).days
    
    items.sort(key=lambda x: x.get("due_date", date.today()), reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "payments": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_payment(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    return store[_PAYMENTS].get(payment_id)

# Dashboard operations
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    applications = list(store[_APPLICATIONS].values())
    disbursements = list(store[_DISBURSEMENTS].values())
    payments = list(store[_PAYMENTS].values())
    
    total_applications = len(applications)
    pending_applications = sum(1 for app in applications if app["status"] == "pending")
    approved_applications = sum(1 for app in applications if app["status"] == "approved")
    rejected_applications = sum(1 for app in applications if app["status"] == "rejected")
    
    total_disbursed = sum(
        float(d["amount"]) for d in disbursements if d["status"] == "completed"
    )
    
    pending_disbursements = sum(1 for d in disbursements if d["status"] == "pending")
    
    today = date.today()
    overdue_payments = sum(
        1 for p in payments 
        if p.get("due_date") and p["due_date"] < today and p["status"] in ["pending", "partial"]
    )
    
    # Collections this month
    current_month = today.replace(day=1)
    collections_this_month = sum(
        float(p["amount_paid"]) for p in payments
        if p.get("payment_date") and p["payment_date"] >= current_month and p["status"] in ["paid", "partial"]
    )
    
    return {
        "total_applications": total_applications,
        "pending_applications": pending_applications,
        "approved_applications": approved_applications,
        "rejected_applications": rejected_applications,
        "total_disbursed": total_disbursed,
        "pending_disbursements": pending_disbursements,
        "overdue_payments": overdue_payments,
        "collections_this_month": collections_this_month
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    # Seed customers
    if not store[_CUSTOMERS]:
        customers_data = [
            CustomerRequest(
                full_name="Rajesh Kumar",
                email="rajesh.kumar@email.com",
                phone="9876543210",
                date_of_birth=date(1985, 5, 15),
                gender="male",
                pan_number="ABCDE1234F",
                aadhaar_number="123456789012",
                marital_status="married",
                current_address="123 MG Road, Bangalore",
                permanent_address="123 MG Road, Bangalore",
                city="Bangalore",
                state="Karnataka",
                pincode="560001"
            ),
            CustomerRequest(
                full_name="Priya Sharma",
                email="priya.sharma@email.com",
                phone="9876543211",
                date_of_birth=date(1990, 8, 22),
                gender="female",
                pan_number="FGHIJ5678K",
                aadhaar_number="123456789013",
                marital_status="single",
                current_address="456 Park Street, Mumbai",
                permanent_address="789 Lake View, Pune",
                city="Mumbai",
                state="Maharashtra",
                pincode="400001"
            ),
            CustomerRequest(
                full_name="Amit Patel",
                email="amit.patel@email.com",
                phone="9876543212",
                date_of_birth=date(1982, 12, 10),
                gender="male",
                pan_number="KLMNO9012P",
                aadhaar_number="123456789014",
                marital_status="married",
                current_address="789 Civil Lines, Delhi",
                permanent_address="789 Civil Lines, Delhi",
                city="Delhi",
                state="Delhi",
                pincode="110001"
            )
        ]
        
        for customer_data in customers_data:
            create_customer(store, customer_data)
    
    # Seed applications
    if not store[_APPLICATIONS]:
        customer_ids = list(store[_CUSTOMERS].keys())
        
        applications_data = [
            ApplicationRequest(
                customer_id=customer_ids[0],
                loan_amount=Decimal("500000"),
                purpose="personal",
                tenure_months=24,
                monthly_income=Decimal("75000"),
                employment_type="salaried",
                employer_name="Tech Solutions Pvt Ltd",
                work_experience_years=8,
                existing_emi=Decimal("15000")
            ),
            ApplicationRequest(
                customer_id=customer_ids[1],
                loan_amount=Decimal("300000"),
                purpose="education",
                tenure_months=36,
                monthly_income=Decimal("45000"),
                employment_type="salaried",
                employer_name="Global Services Inc",
                work_experience_years=5,
                existing_emi=Decimal("8000")
            ),
            ApplicationRequest(
                customer_id=customer_ids[2],
                loan_amount=Decimal("750000"),
                purpose="home_improvement",
                tenure_months=48,
                monthly_income=Decimal("95000"),
                employment_type="business_owner",
                employer_name="Patel Enterprises",
                work_experience_years=12,
                existing_emi=Decimal("0")
            )
        ]
        
        for app_data in applications_data:
            create_application(store, app_data)