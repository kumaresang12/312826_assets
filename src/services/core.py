import uuid
import random
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from decimal import Decimal
from src.schemas import (
    CustomerCreate, CustomerUpdate, LoanApplicationCreate, LoanApplicationUpdate,
    PaymentCreate, ApprovalRequest, RejectionRequest
)

_CUSTOMERS_COLLECTION = "customers"
_LOAN_APPLICATIONS_COLLECTION = "loan_applications"
_LOANS_COLLECTION = "loans"
_PAYMENTS_COLLECTION = "payments"

# Customer functions
def create_customer(store: dict[str, Any], data: CustomerCreate) -> dict:
    # Check for duplicate email
    for customer in store[_CUSTOMERS_COLLECTION].values():
        if customer["email"] == data.email:
            raise ValueError("Email already exists")
        if data.pan_number and customer.get("pan_number") == data.pan_number:
            raise ValueError("PAN number already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "kyc_status": "pending",
        "credit_score": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_CUSTOMERS_COLLECTION][record_id] = record
    return record

def get_customers(store: dict[str, Any], search: Optional[str] = None,
                  kyc_status: Optional[List[str]] = None,
                  customer_type: Optional[List[str]] = None,
                  sort_by: str = "created_at", order: str = "desc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_CUSTOMERS_COLLECTION].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("name", "")).lower() or
            search_lower in str(i.get("email", "")).lower() or
            search_lower in str(i.get("phone", "")).lower()
        )]
    
    # Filters
    if kyc_status:
        items = [i for i in items if i.get("kyc_status") in kyc_status]
    
    if customer_type:
        items = [i for i in items if i.get("customer_type") in customer_type]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: str(i.get(sort_by) or ""), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "customers": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_customer(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    return store[_CUSTOMERS_COLLECTION].get(customer_id)

def update_customer(store: dict[str, Any], customer_id: str, data: CustomerUpdate) -> Optional[dict]:
    record = store[_CUSTOMERS_COLLECTION].get(customer_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for duplicate email
    if "email" in update_data:
        for cid, customer in store[_CUSTOMERS_COLLECTION].items():
            if cid != customer_id and customer["email"] == update_data["email"]:
                raise ValueError("Email already exists")
    
    # Check for duplicate PAN
    if "pan_number" in update_data and update_data["pan_number"]:
        for cid, customer in store[_CUSTOMERS_COLLECTION].items():
            if cid != customer_id and customer.get("pan_number") == update_data["pan_number"]:
                raise ValueError("PAN number already exists")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def check_credit_score(store: dict[str, Any], customer_id: str) -> Optional[dict]:
    customer = store[_CUSTOMERS_COLLECTION].get(customer_id)
    if not customer:
        return None
    
    # Simulate credit score check
    credit_score = random.randint(350, 850)
    bureau = random.choice(["CIBIL", "Equifax", "Experian"])
    checked_at = datetime.utcnow()
    
    # Update customer record
    customer["credit_score"] = credit_score
    customer["updated_at"] = checked_at
    
    return {
        "credit_score": credit_score,
        "bureau": bureau,
        "checked_at": checked_at
    }

# Loan Application functions
def _next_application_number(store: dict[str, Any]) -> str:
    count = len(store[_LOAN_APPLICATIONS_COLLECTION])
    return f"APP-{count + 1:06d}"

def _calculate_risk_score(customer: dict, application: dict) -> float:
    """Calculate risk score based on customer and application data"""
    score = 50.0  # Base score
    
    # Credit score impact
    credit_score = customer.get("credit_score")
    if credit_score:
        if credit_score >= 750:
            score -= 20
        elif credit_score >= 650:
            score -= 10
        elif credit_score < 500:
            score += 30
    
    # Income vs EMI ratio
    monthly_income = application.get("monthly_income")
    existing_emi = application.get("existing_emi", 0)
    requested_amount = float(application.get("requested_amount", 0))
    
    if monthly_income and monthly_income > 0:
        # Simple EMI calculation (approximate)
        estimated_emi = requested_amount * 0.01  # Rough 1% per month
        total_emi = existing_emi + estimated_emi
        emi_ratio = total_emi / float(monthly_income)
        
        if emi_ratio > 0.6:
            score += 25
        elif emi_ratio > 0.4:
            score += 10
        elif emi_ratio < 0.2:
            score -= 10
    
    return max(0.0, min(100.0, score))

def create_loan_application(store: dict[str, Any], data: LoanApplicationCreate) -> dict:
    # Verify customer exists
    customer = store[_CUSTOMERS_COLLECTION].get(data.customer_id)
    if not customer:
        raise ValueError("Customer not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    application_data = data.model_dump()
    risk_score = _calculate_risk_score(customer, application_data)
    
    record = {
        "id": record_id,
        **application_data,
        "application_number": _next_application_number(store),
        "approved_amount": None,
        "interest_rate": None,
        "status": "draft",
        "risk_score": risk_score,
        "customer_name": customer["name"],
        "created_at": now,
        "updated_at": now,
    }
    store[_LOAN_APPLICATIONS_COLLECTION][record_id] = record
    return record

def get_loan_applications(store: dict[str, Any], search: Optional[str] = None,
                         loan_type: Optional[List[str]] = None,
                         status: Optional[List[str]] = None,
                         customer_id: Optional[str] = None,
                         sort_by: str = "created_at", order: str = "desc",
                         page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_LOAN_APPLICATIONS_COLLECTION].values())
    
    # Ensure customer_name is populated
    for item in items:
        if "customer_name" not in item or not item["customer_name"]:
            customer = store[_CUSTOMERS_COLLECTION].get(item["customer_id"])
            if customer:
                item["customer_name"] = customer["name"]
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("customer_name", "")).lower() or
            search_lower in str(i.get("application_number", "")).lower()
        )]
    
    # Filters
    if loan_type:
        items = [i for i in items if i.get("loan_type") in loan_type]
    
    if status:
        items = [i for i in items if i.get("status") in status]
    
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    elif sort_by == "amount":
        items.sort(key=lambda i: float(i.get("requested_amount") or 0), reverse=reverse)
    else:
        items.sort(key=lambda i: str(i.get(sort_by) or ""), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "applications": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_loan_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    application = store[_LOAN_APPLICATIONS_COLLECTION].get(application_id)
    if application:
        # Ensure customer_name is populated
        if "customer_name" not in application or not application["customer_name"]:
            customer = store[_CUSTOMERS_COLLECTION].get(application["customer_id"])
            if customer:
                application["customer_name"] = customer["name"]
    return application

def update_loan_application(store: dict[str, Any], application_id: str, data: LoanApplicationUpdate) -> Optional[dict]:
    record = store[_LOAN_APPLICATIONS_COLLECTION].get(application_id)
    if not record:
        return None
    
    # Only allow updates if status is draft or submitted
    if record["status"] not in ["draft", "submitted"]:
        raise ValueError("Cannot update application in current status")
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Verify new customer_id if provided
    if "customer_id" in update_data:
        customer = store[_CUSTOMERS_COLLECTION].get(update_data["customer_id"])
        if not customer:
            raise ValueError("Customer not found")
        update_data["customer_name"] = customer["name"]
    
    for field, value in update_data.items():
        if field not in ["id", "application_number", "status", "created_at"]:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Recalculate risk score if relevant fields changed
    customer = store[_CUSTOMERS_COLLECTION].get(record["customer_id"])
    if customer:
        record["risk_score"] = _calculate_risk_score(customer, record)
    
    return record

def approve_loan_application(store: dict[str, Any], application_id: str, approval: ApprovalRequest) -> Optional[dict]:
    application = store[_LOAN_APPLICATIONS_COLLECTION].get(application_id)
    if not application:
        return None
    
    if application["status"] != "under_review":
        raise ValueError("Application must be under review to approve")
    
    # Update application
    application["approved_amount"] = approval.approved_amount
    application["interest_rate"] = approval.interest_rate
    application["tenure_months"] = approval.tenure_months
    application["status"] = "approved"
    application["updated_at"] = datetime.utcnow()
    
    # Create loan record
    _create_loan_from_application(store, application)
    
    return application

def reject_loan_application(store: dict[str, Any], application_id: str, rejection: RejectionRequest) -> Optional[dict]:
    application = store[_LOAN_APPLICATIONS_COLLECTION].get(application_id)
    if not application:
        return None
    
    if application["status"] != "under_review":
        raise ValueError("Application must be under review to reject")
    
    application["status"] = "rejected"
    application["updated_at"] = datetime.utcnow()
    # Note: reason is not stored in the application schema, but could be logged
    
    return application

# Loan functions
def _next_loan_number(store: dict[str, Any]) -> str:
    count = len(store[_LOANS_COLLECTION])
    return f"LN-{count + 1:06d}"

def _calculate_emi(principal: float, rate: float, tenure: int) -> float:
    """Calculate EMI using reducing balance method"""
    monthly_rate = rate / (12 * 100)
    if monthly_rate == 0:
        return principal / tenure
    
    emi = (principal * monthly_rate * ((1 + monthly_rate) ** tenure)) / (((1 + monthly_rate) ** tenure) - 1)
    return round(emi, 2)

def _create_loan_from_application(store: dict[str, Any], application: dict) -> dict:
    customer = store[_CUSTOMERS_COLLECTION].get(application["customer_id"])
    
    principal = float(application["approved_amount"])
    rate = float(application["interest_rate"])
    tenure = application["tenure_months"]
    emi = _calculate_emi(principal, rate, tenure)
    
    loan_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    loan = {
        "id": loan_id,
        "customer_id": application["customer_id"],
        "application_id": application["id"],
        "loan_number": _next_loan_number(store),
        "loan_type": application["loan_type"],
        "principal_amount": Decimal(str(principal)),
        "interest_rate": Decimal(str(rate)),
        "tenure_months": tenure,
        "emi_amount": Decimal(str(emi)),
        "outstanding_balance": Decimal(str(principal)),
        "next_due_date": (now + timedelta(days=30)).date(),
        "status": "active",
        "customer_name": customer["name"] if customer else "",
        "disbursed_at": now,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_LOANS_COLLECTION][loan_id] = loan
    
    # Update application status
    application["status"] = "disbursed"
    application["updated_at"] = now
    
    return loan

def get_loans(store: dict[str, Any], search: Optional[str] = None,
              loan_type: Optional[List[str]] = None,
              status: Optional[List[str]] = None,
              customer_id: Optional[str] = None,
              sort_by: str = "disbursed_at", order: str = "desc",
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_LOANS_COLLECTION].values())
    
    # Update overdue status and ensure customer_name
    today = date.today()
    for item in items:
        # Ensure customer_name is populated
        if "customer_name" not in item or not item["customer_name"]:
            customer = store[_CUSTOMERS_COLLECTION].get(item["customer_id"])
            if customer:
                item["customer_name"] = customer["name"]
        
        # Update overdue status
        if (item["status"] == "active" and 
            item.get("next_due_date") and 
            item["next_due_date"] < today):
            item["status"] = "overdue"
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("customer_name", "")).lower() or
            search_lower in str(i.get("loan_number", "")).lower()
        )]
    
    # Filters
    if loan_type:
        items = [i for i in items if i.get("loan_type") in loan_type]
    
    if status:
        items = [i for i in items if i.get("status") in status]
    
    if customer_id:
        items = [i for i in items if i.get("customer_id") == customer_id]
    
    # Sort
    reverse = (order == "desc")
    if sort_by in ["disbursed_at", "next_due_date"]:
        items.sort(key=lambda i: i.get(sort_by) or date.min, reverse=reverse)
    elif sort_by == "amount":
        items.sort(key=lambda i: float(i.get("principal_amount") or 0), reverse=reverse)
    else:
        items.sort(key=lambda i: str(i.get(sort_by) or ""), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "loans": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_loan(store: dict[str, Any], loan_id: str) -> Optional[dict]:
    loan = store[_LOANS_COLLECTION].get(loan_id)
    if loan:
        # Ensure customer_name is populated
        if "customer_name" not in loan or not loan["customer_name"]:
            customer = store[_CUSTOMERS_COLLECTION].get(loan["customer_id"])
            if customer:
                loan["customer_name"] = customer["name"]
        
        # Update overdue status if needed
        today = date.today()
        if (loan["status"] == "active" and 
            loan.get("next_due_date") and 
            loan["next_due_date"] < today):
            loan["status"] = "overdue"
    
    return loan

# Payment functions
def create_loan_payment(store: dict[str, Any], loan_id: str, data: PaymentCreate) -> Optional[dict]:
    loan = store[_LOANS_COLLECTION].get(loan_id)
    if not loan:
        return None
    
    if loan["status"] not in ["active", "overdue"]:
        raise ValueError("Cannot make payment for loan in current status")
    
    payment_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Calculate principal/interest split (simplified)
    amount = float(data.amount)
    outstanding = float(loan["outstanding_balance"])
    monthly_rate = float(loan["interest_rate"]) / (12 * 100)
    
    # Interest for current period
    interest_amount = outstanding * monthly_rate
    principal_amount = max(0, amount - interest_amount)
    
    # Ensure we don't pay more principal than outstanding
    if principal_amount > outstanding:
        principal_amount = outstanding
        interest_amount = amount - principal_amount
    
    payment = {
        "id": payment_id,
        "loan_id": loan_id,
        "amount": Decimal(str(amount)),
        "payment_method": data.payment_method,
        "transaction_reference": data.transaction_reference,
        "status": "completed",
        "principal_amount": Decimal(str(principal_amount)),
        "interest_amount": Decimal(str(interest_amount)),
        "notes": data.notes,
        "payment_date": now,
        "created_at": now,
    }
    
    store[_PAYMENTS_COLLECTION][payment_id] = payment
    
    # Update loan balance
    new_balance = outstanding - principal_amount
    loan["outstanding_balance"] = Decimal(str(max(0, new_balance)))
    loan["updated_at"] = now
    
    # Update next due date (simplified - just add 1 month)
    if loan.get("next_due_date"):
        loan["next_due_date"] = loan["next_due_date"] + timedelta(days=30)
    
    # Close loan if fully paid
    if new_balance <= 0:
        loan["status"] = "closed"
        loan["next_due_date"] = None
    
    return payment

def get_loan_payments(store: dict[str, Any], loan_id: str, page: int = 1, page_size: int = 20) -> Optional[dict]:
    # Check if loan exists
    if loan_id not in store[_LOANS_COLLECTION]:
        return None
    
    # Get payments for this loan
    payments = [p for p in store[_PAYMENTS_COLLECTION].values() if p["loan_id"] == loan_id]
    
    # Sort by payment date (newest first)
    payments.sort(key=lambda p: p.get("payment_date") or datetime.min, reverse=True)
    
    # Paginate
    total = len(payments)
    start = (page - 1) * page_size
    paginated = payments[start : start + page_size]
    
    return {
        "payments": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_loan_schedule(store: dict[str, Any], loan_id: str) -> Optional[List[dict]]:
    loan = store[_LOANS_COLLECTION].get(loan_id)
    if not loan:
        return None
    
    schedule = []
    principal = float(loan["principal_amount"])
    rate = float(loan["interest_rate"])
    tenure = loan["tenure_months"]
    emi = float(loan["emi_amount"])
    
    balance = principal
    monthly_rate = rate / (12 * 100)
    start_date = loan["disbursed_at"].date()
    
    # Get payments for this loan to mark paid installments
    payments = [p for p in store[_PAYMENTS_COLLECTION].values() 
               if p["loan_id"] == loan_id and p["status"] == "completed"]
    total_paid = sum(float(p["amount"]) for p in payments)
    
    for month in range(1, tenure + 1):
        due_date = start_date + timedelta(days=30 * month)
        
        if balance > 0:
            interest_part = balance * monthly_rate
            principal_part = min(emi - interest_part, balance)
            balance -= principal_part
        else:
            interest_part = principal_part = 0
        
        # Determine status based on payments and dates
        today = date.today()
        if total_paid >= (emi * month):
            status = "paid"
            payment_date = due_date  # Simplified
        elif due_date < today:
            status = "overdue"
            payment_date = None
        else:
            status = "pending"
            payment_date = None
        
        schedule.append({
            "installment_number": month,
            "due_date": due_date,
            "emi_amount": Decimal(str(emi)),
            "principal_amount": Decimal(str(round(principal_part, 2))),
            "interest_amount": Decimal(str(round(interest_part, 2))),
            "outstanding_balance": Decimal(str(round(max(0, balance), 2))),
            "status": status,
            "payment_date": payment_date
        })
    
    return schedule

# Dashboard functions
def get_dashboard_stats(store: dict[str, Any], period: str = "30d") -> dict:
    # Calculate date range based on period
    today = date.today()
    if period == "7d":
        start_date = today - timedelta(days=7)
    elif period == "90d":
        start_date = today - timedelta(days=90)
    elif period == "1y":
        start_date = today - timedelta(days=365)
    else:  # 30d default
        start_date = today - timedelta(days=30)
    
    # Total customers
    total_customers = len(store[_CUSTOMERS_COLLECTION])
    
    # Active loans
    active_loans = len([l for l in store[_LOANS_COLLECTION].values() 
                       if l["status"] in ["active", "overdue"]])
    
    # Pending applications
    pending_applications = len([a for a in store[_LOAN_APPLICATIONS_COLLECTION].values()
                               if a["status"] in ["draft", "submitted", "under_review"]])
    
    # Total disbursed
    total_disbursed = sum(float(l["principal_amount"]) 
                         for l in store[_LOANS_COLLECTION].values())
    
    # Overdue amount
    today_date = date.today()
    overdue_loans = [l for l in store[_LOANS_COLLECTION].values()
                    if (l["status"] == "overdue" or 
                        (l["status"] == "active" and 
                         l.get("next_due_date") and 
                         l["next_due_date"] < today_date))]
    overdue_amount = sum(float(l["outstanding_balance"]) for l in overdue_loans)
    
    # Collection rate (simplified calculation)
    total_payments = sum(float(p["amount"]) 
                        for p in store[_PAYMENTS_COLLECTION].values()
                        if p["status"] == "completed")
    expected_collections = total_disbursed  # Simplified
    collection_rate = (total_payments / expected_collections * 100) if expected_collections > 0 else 100.0
    
    return {
        "total_customers": total_customers,
        "active_loans": active_loans,
        "pending_applications": pending_applications,
        "total_disbursed": Decimal(str(round(total_disbursed, 2))),
        "overdue_amount": Decimal(str(round(overdue_amount, 2))),
        "collection_rate": Decimal(str(round(min(100.0, collection_rate), 2)))
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    # Only seed if customers collection is empty
    if store[_CUSTOMERS_COLLECTION]:
        return
    
    # Create sample customers
    customers_data = [
        {
            "name": "Rajesh Kumar",
            "email": "rajesh.kumar@email.com",
            "phone": "9876543210",
            "customer_type": "individual",
            "date_of_birth": date(1985, 6, 15),
            "address": "123 MG Road, Bangalore, Karnataka 560001",
            "annual_income": Decimal("800000"),
            "employment_type": "salaried",
            "pan_number": "ABCDE1234F"
        },
        {
            "name": "Priya Sharma",
            "email": "priya.sharma@email.com",
            "phone": "9876543211",
            "customer_type": "individual",
            "date_of_birth": date(1990, 3, 22),
            "address": "456 Park Street, Mumbai, Maharashtra 400001",
            "annual_income": Decimal("1200000"),
            "employment_type": "self_employed",
            "pan_number": "FGHIJ5678K"
        },
        {
            "name": "Tech Solutions Pvt Ltd",
            "email": "contact@techsolutions.com",
            "phone": "9876543212",
            "customer_type": "business",
            "address": "789 Cyber City, Gurgaon, Haryana 122001",
            "annual_income": Decimal("5000000"),
            "employment_type": "business",
            "pan_number": "LMNOP9012Q"
        },
        {
            "name": "Amit Patel",
            "email": "amit.patel@email.com",
            "phone": "9876543213",
            "customer_type": "individual",
            "date_of_birth": date(1982, 11, 8),
            "address": "321 SG Highway, Ahmedabad, Gujarat 380001",
            "annual_income": Decimal("600000"),
            "employment_type": "salaried",
            "pan_number": "QRSTU3456V"
        },
        {
            "name": "Sneha Reddy",
            "email": "sneha.reddy@email.com",
            "phone": "9876543214",
            "customer_type": "individual",
            "date_of_birth": date(1988, 9, 12),
            "address": "654 Banjara Hills, Hyderabad, Telangana 500001",
            "annual_income": Decimal("950000"),
            "employment_type": "salaried",
            "pan_number": "WXYZP7890B"
        }
    ]
    
    customer_ids = []
    for data in customers_data:
        from src.schemas import CustomerCreate
        customer = create_customer(store, CustomerCreate(**data))
        customer_ids.append(customer["id"])
        
        # Set some customers as verified
        if len(customer_ids) <= 3:
            customer["kyc_status"] = "verified"
            customer["credit_score"] = random.randint(650, 800)
    
    # Create sample loan applications
    applications_data = [
        {
            "customer_id": customer_ids[0],
            "loan_type": "personal",
            "requested_amount": Decimal("500000"),
            "purpose": "Home renovation and furniture",
            "tenure_months": 36,
            "monthly_income": Decimal("75000"),
            "existing_emi": Decimal("15000")
        },
        {
            "customer_id": customer_ids[1],
            "loan_type": "auto",
            "requested_amount": Decimal("800000"),
            "purpose": "Purchase of new car",
            "tenure_months": 60,
            "monthly_income": Decimal("95000"),
            "existing_emi": Decimal("0")
        },
        {
            "customer_id": customer_ids[2],
            "loan_type": "sme",
            "requested_amount": Decimal("2000000"),
            "purpose": "Business expansion and equipment purchase",
            "tenure_months": 84,
            "monthly_income": Decimal("400000"),
            "existing_emi": Decimal("50000"),
            "collateral_details": "Office property worth Rs. 3 Crores"
        }
    ]
    
    application_ids = []
    for data in applications_data:
        from src.schemas import LoanApplicationCreate
        application = create_loan_application(store, LoanApplicationCreate(**data))
        application_ids.append(application["id"])
        
        # Approve first two applications
        if len(application_ids) <= 2:
            application["status"] = "under_review"
            
            # Approve the first application
            if len(application_ids) == 1:
                from src.schemas import ApprovalRequest
                approve_loan_application(store, application["id"], ApprovalRequest(
                    approved_amount=application["requested_amount"],
                    interest_rate=Decimal("12.5"),
                    tenure_months=application["tenure_months"],
                    comments="Application approved after credit verification"
                ))
    
    # Create some sample payments for the first loan
    loans = list(store[_LOANS_COLLECTION].values())
    if loans:
        loan = loans[0]
        from src.schemas import PaymentCreate
        
        # Create a few payments
        payment_data = [
            {
                "amount": loan["emi_amount"],
                "payment_method": "auto_debit",
                "transaction_reference": "TXN123456789",
                "notes": "Monthly EMI payment"
            },
            {
                "amount": loan["emi_amount"],
                "payment_method": "online",
                "transaction_reference": "TXN987654321",
                "notes": "Monthly EMI payment"
            }
        ]
        
        for data in payment_data:
            create_loan_payment(store, loan["id"], PaymentCreate(**data))