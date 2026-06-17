import uuid
import random
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    CustomerCreate, CustomerUpdate,
    LoanApplicationCreate, LoanApplicationUpdate, LoanApprovalRequest, LoanRejectionRequest,
    DisbursementRequest, PaymentRecordRequest
)
from src.database import get_store


# Customer functions
def _next_customer_number(store: dict[str, Any]) -> str:
    count = len(store["customers"])
    return f"CUST-{count + 1:06d}"


def create_customer(store: dict[str, Any], data: CustomerCreate) -> dict:
    # Check unique email
    for c in store["customers"].values():
        if c["email"].lower() == data.email.lower():
            return {"error": "Customer with this email already exists"}
        if c["pan_number"].upper() == data.pan_number.upper():
            return {"error": "Customer with this PAN number already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "customer_number": _next_customer_number(store),
        "full_name": data.full_name,
        "email": data.email,
        "phone": data.phone,
        "date_of_birth": data.date_of_birth,
        "pan_number": data.pan_number.upper(),
        "address": data.address,
        "employment_type": data.employment_type,
        "annual_income": data.annual_income,
        "kyc_status": "pending",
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
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_customer(store: dict[str, Any], customer_id: str, data: CustomerUpdate) -> Optional[dict]:
    record = store["customers"].get(customer_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check if trying to update immutable fields after KYC verification
    if record.get("kyc_status") == "verified":
        if "date_of_birth" in update_data or "pan_number" in update_data:
            return {"error": "Cannot modify date_of_birth or pan_number after KYC verification"}
    
    # Check unique email if being changed
    if "email" in update_data and update_data["email"].lower() != record["email"].lower():
        for c in store["customers"].values():
            if c["id"] != customer_id and c["email"].lower() == update_data["email"].lower():
                return {"error": "Customer with this email already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_customer(store: dict[str, Any], customer_id: str) -> Optional[bool]:
    if customer_id not in store["customers"]:
        return None
    
    # Check if customer has loan applications
    for app in store["loan_applications"].values():
        if app.get("customer_id") == customer_id:
            return False
    
    del store["customers"][customer_id]
    return True


# Loan Application functions
def _next_application_number(store: dict[str, Any]) -> str:
    count = len(store["loan_applications"])
    return f"APP-{count + 1:06d}"


def _get_customer_name(store: dict[str, Any], customer_id: str) -> Optional[str]:
    customer = store["customers"].get(customer_id)
    return customer["full_name"] if customer else None


def create_loan_application(store: dict[str, Any], data: LoanApplicationCreate) -> dict:
    # Verify customer exists
    customer = store["customers"].get(data.customer_id)
    if not customer:
        return {"error": "Customer not found"}
    
    # Validate loan amount limits by type
    limits = {
        "personal": (10000, 5000000),
        "home": (500000, 50000000),
        "auto": (100000, 10000000),
        "sme": (500000, 100000000)
    }
    min_amt, max_amt = limits.get(data.loan_type, (10000, 50000000))
    if data.requested_amount < min_amt or data.requested_amount > max_amt:
        return {"error": f"Loan amount must be between {min_amt} and {max_amt} for {data.loan_type} loans"}
    
    # Validate tenure limits
    tenure_limits = {
        "personal": (6, 60),
        "home": (12, 360),
        "auto": (12, 84),
        "sme": (12, 120)
    }
    min_tenure, max_tenure = tenure_limits.get(data.loan_type, (6, 360))
    if data.tenure_months < min_tenure or data.tenure_months > max_tenure:
        return {"error": f"Tenure must be between {min_tenure} and {max_tenure} months for {data.loan_type} loans"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "application_number": _next_application_number(store),
        "customer_id": data.customer_id,
        "customer_name": customer["full_name"],
        "loan_type": data.loan_type,
        "requested_amount": data.requested_amount,
        "approved_amount": None,
        "tenure_months": data.tenure_months,
        "interest_rate": None,
        "purpose": data.purpose,
        "collateral_details": data.collateral_details,
        "status": "submitted",
        "credit_score": None,
        "rejection_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    store["loan_applications"][record_id] = record
    return record


def get_loan_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    app = store["loan_applications"].get(application_id)
    if app:
        app["customer_name"] = _get_customer_name(store, app["customer_id"])
    return app


def get_loan_applications(store: dict[str, Any], search: str = None, customer_id: str = None,
                          loan_type: str = None, status: str = None,
                          sort_by: str = "created_at", order: str = "desc",
                          page: int = 1, page_size: int = 20) -> dict:
    items = list(store["loan_applications"].values())
    
    # Populate customer_name
    for item in items:
        item["customer_name"] = _get_customer_name(store, item["customer_id"])
    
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
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_loan_application(store: dict[str, Any], application_id: str, data: LoanApplicationUpdate) -> Optional[dict]:
    record = store["loan_applications"].get(application_id)
    if not record:
        return None
    
    # Only allowed when status is draft or submitted
    if record.get("status") not in ["draft", "submitted"]:
        return {"error": "Can only update applications in draft or submitted status"}
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_loan_application(store: dict[str, Any], application_id: str) -> Optional[bool]:
    record = store["loan_applications"].get(application_id)
    if not record:
        return None
    
    if record.get("status") not in ["draft", "submitted"]:
        return False
    
    del store["loan_applications"][application_id]
    return True


def approve_loan_application(store: dict[str, Any], application_id: str, data: LoanApprovalRequest) -> Optional[dict]:
    record = store["loan_applications"].get(application_id)
    if not record:
        return None
    
    # Transition to under_review first if needed
    if record.get("status") == "submitted":
        record["status"] = "under_review"
        record["credit_score"] = random.randint(500, 850)
    
    if record.get("status") != "under_review":
        return {"error": "Can only approve applications in under_review status"}
    
    record["approved_amount"] = data.approved_amount
    record["interest_rate"] = data.interest_rate
    record["status"] = "approved"
    record["updated_at"] = datetime.utcnow()
    
    # Create loan record
    loan_id = str(uuid.uuid4())
    now = datetime.utcnow()
    customer = store["customers"].get(record["customer_id"])
    
    # Calculate EMI
    principal = data.approved_amount
    monthly_rate = data.interest_rate / 100 / 12
    tenure = record["tenure_months"]
    
    if monthly_rate > 0:
        emi = principal * monthly_rate * ((1 + monthly_rate) ** tenure) / (((1 + monthly_rate) ** tenure) - 1)
    else:
        emi = principal / tenure
    
    loan = {
        "id": loan_id,
        "loan_number": f"LN-{len(store['loans']) + 1:06d}",
        "application_id": application_id,
        "customer_id": record["customer_id"],
        "customer_name": customer["full_name"] if customer else None,
        "loan_type": record["loan_type"],
        "principal_amount": data.approved_amount,
        "interest_rate": data.interest_rate,
        "tenure_months": tenure,
        "emi_amount": round(emi, 2),
        "outstanding_balance": data.approved_amount,
        "disbursement_date": None,
        "disbursement_mode": None,
        "status": "active",
        "next_emi_date": None,
        "created_at": now,
        "updated_at": now,
    }
    store["loans"][loan_id] = loan
    
    return record


def reject_loan_application(store: dict[str, Any], application_id: str, data: LoanRejectionRequest) -> Optional[dict]:
    record = store["loan_applications"].get(application_id)
    if not record:
        return None
    
    # Transition to under_review first if needed for credit check
    if record.get("status") == "submitted":
        record["status"] = "under_review"
        record["credit_score"] = random.randint(500, 850)
    
    if record.get("status") not in ["under_review", "submitted"]:
        return {"error": "Can only reject applications in under_review or submitted status"}
    
    record["rejection_reason"] = data.rejection_reason
    record["status"] = "rejected"
    record["updated_at"] = datetime.utcnow()
    
    return record


# Loan functions
def get_loan(store: dict[str, Any], loan_id: str) -> Optional[dict]:
    loan = store["loans"].get(loan_id)
    if loan:
        customer = store["customers"].get(loan["customer_id"])
        loan["customer_name"] = customer["full_name"] if customer else None
        # Update next_emi_date
        loan["next_emi_date"] = _get_next_emi_date(store, loan_id)
    return loan


def _get_next_emi_date(store: dict[str, Any], loan_id: str) -> Optional[date]:
    repayments = [r for r in store["repayments"].values() 
                  if r.get("loan_id") == loan_id and r.get("status") in ["scheduled", "overdue"]]
    if not repayments:
        return None
    repayments.sort(key=lambda r: r["due_date"])
    return repayments[0]["due_date"]


def get_loans(store: dict[str, Any], search: str = None, customer_id: str = None,
              loan_type: str = None, status: str = None,
              sort_by: str = "created_at", order: str = "desc",
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store["loans"].values())
    
    # Populate customer_name and next_emi_date
    for item in items:
        customer = store["customers"].get(item["customer_id"])
        item["customer_name"] = customer["full_name"] if customer else None
        item["next_emi_date"] = _get_next_emi_date(store, item["id"])
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("loan_number", "").lower()]
    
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
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def disburse_loan(store: dict[str, Any], loan_id: str, data: DisbursementRequest) -> Optional[dict]:
    loan = store["loans"].get(loan_id)
    if not loan:
        return None
    
    if loan.get("disbursement_date"):
        return {"error": "Loan has already been disbursed"}
    
    # Update loan application status
    app = store["loan_applications"].get(loan["application_id"])
    if app:
        app["status"] = "disbursed"
        app["updated_at"] = datetime.utcnow()
    
    today = date.today()
    loan["disbursement_date"] = today
    loan["disbursement_mode"] = data.disbursement_mode
    loan["updated_at"] = datetime.utcnow()
    
    # Generate repayment schedule
    principal = loan["principal_amount"]
    monthly_rate = loan["interest_rate"] / 100 / 12
    tenure = loan["tenure_months"]
    emi = loan["emi_amount"]
    
    outstanding = principal
    for i in range(1, tenure + 1):
        due_date = today + timedelta(days=30 * i)
        interest_component = outstanding * monthly_rate
        principal_component = emi - interest_component
        
        if i == tenure:
            principal_component = outstanding
            emi_for_installment = principal_component + interest_component
        else:
            emi_for_installment = emi
        
        repayment_id = str(uuid.uuid4())
        now = datetime.utcnow()
        repayment = {
            "id": repayment_id,
            "loan_id": loan_id,
            "loan_number": loan["loan_number"],
            "installment_number": i,
            "due_date": due_date,
            "emi_amount": round(emi_for_installment, 2),
            "principal_component": round(principal_component, 2),
            "interest_component": round(interest_component, 2),
            "amount_paid": 0,
            "payment_date": None,
            "status": "scheduled",
            "late_fee": 0,
            "payment_reference": None,
            "created_at": now,
            "updated_at": now,
        }
        store["repayments"][repayment_id] = repayment
        outstanding -= principal_component
    
    loan["next_emi_date"] = today + timedelta(days=30)
    
    # Populate customer_name for response
    customer = store["customers"].get(loan["customer_id"])
    loan["customer_name"] = customer["full_name"] if customer else None
    
    return loan


# Repayment functions
def get_repayment(store: dict[str, Any], repayment_id: str) -> Optional[dict]:
    repayment = store["repayments"].get(repayment_id)
    if repayment:
        loan = store["loans"].get(repayment["loan_id"])
        repayment["loan_number"] = loan["loan_number"] if loan else None
        # Check for overdue
        _update_overdue_status(repayment)
    return repayment


def _update_overdue_status(repayment: dict) -> None:
    today = date.today()
    if repayment.get("status") == "scheduled" and repayment.get("due_date") < today:
        repayment["status"] = "overdue"
        # Calculate late fee if more than 7 days overdue
        days_overdue = (today - repayment["due_date"]).days
        if days_overdue > 7:
            repayment["late_fee"] = round(repayment["emi_amount"] * 0.02, 2)


def get_repayments(store: dict[str, Any], loan_id: str = None, status: str = None,
                   due_date_from: str = None, due_date_to: str = None,
                   sort_by: str = "due_date", order: str = "asc",
                   page: int = 1, page_size: int = 20) -> dict:
    items = list(store["repayments"].values())
    
    # Populate loan_number and update overdue status
    for item in items:
        loan = store["loans"].get(item["loan_id"])
        item["loan_number"] = loan["loan_number"] if loan else None
        _update_overdue_status(item)
    
    if loan_id:
        items = [i for i in items if i.get("loan_id") == loan_id]
    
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
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def record_payment(store: dict[str, Any], repayment_id: str, data: PaymentRecordRequest) -> Optional[dict]:
    repayment = store["repayments"].get(repayment_id)
    if not repayment:
        return None
    
    if repayment.get("status") == "paid":
        return {"error": "This repayment has already been fully paid"}
    
    total_due = repayment["emi_amount"] + repayment.get("late_fee", 0)
    new_amount_paid = repayment.get("amount_paid", 0) + data.amount_paid
    
    repayment["amount_paid"] = new_amount_paid
    repayment["payment_date"] = data.payment_date
    repayment["payment_reference"] = data.payment_reference
    repayment["updated_at"] = datetime.utcnow()
    
    if new_amount_paid >= total_due:
        repayment["status"] = "paid"
    else:
        repayment["status"] = "partially_paid"
    
    # Update loan outstanding balance
    loan = store["loans"].get(repayment["loan_id"])
    if loan:
        paid_principal = sum(r.get("principal_component", 0) for r in store["repayments"].values()
                             if r.get("loan_id") == repayment["loan_id"] and r.get("status") == "paid")
        loan["outstanding_balance"] = loan["principal_amount"] - paid_principal
        loan["next_emi_date"] = _get_next_emi_date(store, loan["id"])
        
        # Check if loan is fully paid
        all_paid = all(r.get("status") == "paid" for r in store["repayments"].values()
                       if r.get("loan_id") == repayment["loan_id"])
        if all_paid:
            loan["status"] = "closed"
            loan["outstanding_balance"] = 0
        
        loan["updated_at"] = datetime.utcnow()
    
    # Populate loan_number for response
    repayment["loan_number"] = loan["loan_number"] if loan else None
    
    return repayment


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    customers = list(store["customers"].values())
    applications = list(store["loan_applications"].values())
    loans = list(store["loans"].values())
    repayments = list(store["repayments"].values())
    
    # Update overdue status
    for r in repayments:
        _update_overdue_status(r)
    
    total_customers = len(customers)
    total_applications = len(applications)
    pending_applications = len([a for a in applications if a.get("status") in ["submitted", "under_review"]])
    active_loans = len([l for l in loans if l.get("status") == "active"])
    
    total_disbursed_amount = sum(l.get("principal_amount", 0) for l in loans if l.get("disbursement_date"))
    total_outstanding_amount = sum(l.get("outstanding_balance", 0) for l in loans if l.get("status") == "active")
    
    overdue_repayments = len([r for r in repayments if r.get("status") == "overdue"])
    
    applications_by_type = {
        "personal": len([a for a in applications if a.get("loan_type") == "personal"]),
        "home": len([a for a in applications if a.get("loan_type") == "home"]),
        "auto": len([a for a in applications if a.get("loan_type") == "auto"]),
        "sme": len([a for a in applications if a.get("loan_type") == "sme"]),
    }
    
    return {
        "total_customers": total_customers,
        "total_applications": total_applications,
        "pending_applications": pending_applications,
        "active_loans": active_loans,
        "total_disbursed_amount": total_disbursed_amount,
        "total_outstanding_amount": total_outstanding_amount,
        "overdue_repayments": overdue_repayments,
        "applications_by_type": applications_by_type
    }


# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store["customers"]:
        return
    
    # Create sample customers
    customer1 = create_customer(store, CustomerCreate(
        full_name="Rajesh Kumar Sharma",
        email="rajesh.sharma@email.com",
        phone="9876543210",
        date_of_birth=date(1985, 5, 15),
        pan_number="ABCDE1234F",
        address="123, MG Road, Bangalore, Karnataka 560001",
        employment_type="salaried",
        annual_income=1200000
    ))
    
    customer2 = create_customer(store, CustomerCreate(
        full_name="Priya Nair",
        email="priya.nair@email.com",
        phone="9988776655",
        date_of_birth=date(1990, 8, 22),
        pan_number="FGHIJ5678K",
        address="456, Anna Nagar, Chennai, Tamil Nadu 600040",
        employment_type="self_employed",
        annual_income=2500000
    ))
    
    customer3 = create_customer(store, CustomerCreate(
        full_name="Amit Patel",
        email="amit.patel@email.com",
        phone="9123456789",
        date_of_birth=date(1978, 12, 3),
        pan_number="KLMNO9012P",
        address="789, SG Highway, Ahmedabad, Gujarat 380054",
        employment_type="business_owner",
        annual_income=5000000
    ))
    
    customer4 = create_customer(store, CustomerCreate(
        full_name="Sneha Gupta",
        email="sneha.gupta@email.com",
        phone="9555666777",
        date_of_birth=date(1995, 3, 18),
        pan_number="PQRST3456U",
        address="321, Sector 15, Noida, Uttar Pradesh 201301",
        employment_type="salaried",
        annual_income=800000
    ))
    
    # Update KYC status for some customers
    if customer1 and "id" in customer1:
        store["customers"][customer1["id"]]["kyc_status"] = "verified"
    if customer2 and "id" in customer2:
        store["customers"][customer2["id"]]["kyc_status"] = "verified"
    if customer3 and "id" in customer3:
        store["customers"][customer3["id"]]["kyc_status"] = "verified"
    
    # Create sample loan applications
    if customer1 and "id" in customer1:
        app1 = create_loan_application(store, LoanApplicationCreate(
            customer_id=customer1["id"],
            loan_type="personal",
            requested_amount=500000,
            tenure_months=36,
            purpose="Home renovation and furniture purchase"
        ))
        
        # Approve and disburse first application
        if app1 and "id" in app1:
            approve_loan_application(store, app1["id"], LoanApprovalRequest(
                approved_amount=450000,
                interest_rate=12.5,
                remarks="Good credit history"
            ))
            # Find the created loan
            for loan in store["loans"].values():
                if loan.get("application_id") == app1["id"]:
                    disburse_loan(store, loan["id"], DisbursementRequest(
                        disbursement_mode="neft",
                        bank_account_number="1234567890123456",
                        ifsc_code="HDFC0001234"
                    ))
                    break
    
    if customer2 and "id" in customer2:
        app2 = create_loan_application(store, LoanApplicationCreate(
            customer_id=customer2["id"],
            loan_type="home",
            requested_amount=5000000,
            tenure_months=240,
            purpose="Purchase of residential apartment",
            collateral_details="Property at Anna Nagar, Chennai - 1200 sq ft"
        ))
        
        # Approve but don't disburse
        if app2 and "id" in app2:
            approve_loan_application(store, app2["id"], LoanApprovalRequest(
                approved_amount=4500000,
                interest_rate=8.5,
                remarks="Strong income profile"
            ))
    
    if customer3 and "id" in customer3:
        app3 = create_loan_application(store, LoanApplicationCreate(
            customer_id=customer3["id"],
            loan_type="sme",
            requested_amount=2500000,
            tenure_months=60,
            purpose="Business expansion and working capital",
            collateral_details="Commercial property at SG Highway, Ahmedabad"
        ))
        # Leave as submitted
    
    if customer4 and "id" in customer4:
        app4 = create_loan_application(store, LoanApplicationCreate(
            customer_id=customer4["id"],
            loan_type="auto",
            requested_amount=800000,
            tenure_months=48,
            purpose="Purchase of new car - Honda City"
        ))
        
        # Reject this application
        if app4 and "id" in app4:
            reject_loan_application(store, app4["id"], LoanRejectionRequest(
                rejection_reason="Insufficient income for requested loan amount"
            ))