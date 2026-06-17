import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    CustomerCreate, CustomerUpdate,
    LoanApplicationCreate, LoanApplicationUpdate, ApproveRequest, RejectRequest,
    RepaymentCreate, RepaymentUpdate, RecordPaymentRequest
)

_CUSTOMERS = "customers"
_LOAN_APPLICATIONS = "loan_applications"
_REPAYMENTS = "repayments"


def _next_customer_number(store: dict[str, Any]) -> str:
    count = len(store[_CUSTOMERS])
    return f"CUST-{count + 1:03d}"


def _next_application_number(store: dict[str, Any]) -> str:
    count = len(store[_LOAN_APPLICATIONS])
    return f"LOAN-{count + 1:03d}"


def _calculate_emi(principal: float, annual_rate: float, tenure_months: int) -> float:
    if annual_rate == 0:
        return principal / tenure_months
    monthly_rate = annual_rate / 100 / 12
    emi = principal * monthly_rate * ((1 + monthly_rate) ** tenure_months) / (((1 + monthly_rate) ** tenure_months) - 1)
    return round(emi, 2)


def _get_customer_name(store: dict[str, Any], customer_id: str) -> Optional[str]:
    customer = store[_CUSTOMERS].get(customer_id)
    if customer:
        return f"{customer['first_name']} {customer['last_name']}"
    return None


def _get_application_info(store: dict[str, Any], application_id: str) -> tuple[Optional[str], Optional[str]]:
    app = store[_LOAN_APPLICATIONS].get(application_id)
    if app:
        customer_name = _get_customer_name(store, app['customer_id'])
        return app['application_number'], customer_name
    return None, None


# Customer functions
def create_customer(store: dict[str, Any], data: CustomerCreate) -> dict:
    for cust in store[_CUSTOMERS].values():
        if cust['email'].lower() == data.email.lower():
            return {"error": "Email already exists"}
        if cust['phone'] == data.phone:
            return {"error": "Phone already exists"}
        if cust['pan_number'].upper() == data.pan_number.upper():
            return {"error": "PAN number already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "customer_number": _next_customer_number(store),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "email": data.email,
        "phone": data.phone,
        "date_of_birth": data.date_of_birth,
        "pan_number": data.pan_number.upper(),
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
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_CUSTOMERS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("first_name", "").lower() or
            search_lower in i.get("last_name", "").lower() or
            search_lower in i.get("email", "").lower() or
            search_lower in i.get("phone", "").lower()
        )]
    
    if kyc_status:
        items = [i for i in items if i.get("kyc_status") == kyc_status]
    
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


def update_customer(store: dict[str, Any], customer_id: str, data: CustomerUpdate) -> Optional[dict]:
    record = store[_CUSTOMERS].get(customer_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if 'email' in update_data and update_data['email'] != record['email']:
        return {"error": "Email cannot be changed"}
    if 'phone' in update_data and update_data['phone'] != record['phone']:
        return {"error": "Phone cannot be changed"}
    
    for field, value in update_data.items():
        if field not in ['email', 'phone']:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_customer(store: dict[str, Any], customer_id: str) -> Optional[bool]:
    if customer_id not in store[_CUSTOMERS]:
        return None
    
    for app in store[_LOAN_APPLICATIONS].values():
        if app['customer_id'] == customer_id and app['status'] not in ['closed', 'rejected']:
            return False
    
    del store[_CUSTOMERS][customer_id]
    return True


# Loan Application functions
def create_loan_application(store: dict[str, Any], data: LoanApplicationCreate) -> dict:
    customer = store[_CUSTOMERS].get(data.customer_id)
    if not customer:
        return {"error": "Customer not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    customer_name = f"{customer['first_name']} {customer['last_name']}"
    
    record = {
        "id": record_id,
        "application_number": _next_application_number(store),
        "customer_id": data.customer_id,
        "customer_name": customer_name,
        "loan_type": data.loan_type,
        "requested_amount": data.requested_amount,
        "requested_tenure_months": data.requested_tenure_months,
        "approved_amount": None,
        "interest_rate": None,
        "approved_tenure_months": None,
        "emi_amount": None,
        "purpose": data.purpose,
        "collateral_details": data.collateral_details,
        "employer_name": data.employer_name,
        "years_at_current_job": data.years_at_current_job,
        "status": "draft",
        "rejection_reason": None,
        "disbursement_date": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_LOAN_APPLICATIONS][record_id] = record
    return record


def get_loan_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store[_LOAN_APPLICATIONS].get(application_id)
    if record:
        record['customer_name'] = _get_customer_name(store, record['customer_id'])
        if record.get('approved_amount') and record.get('interest_rate') and record.get('approved_tenure_months'):
            record['emi_amount'] = _calculate_emi(
                record['approved_amount'],
                record['interest_rate'],
                record['approved_tenure_months']
            )
    return record


def get_loan_applications(store: dict[str, Any], search: str = None, loan_type: str = None,
                          status: str = None, customer_id: str = None,
                          sort_by: str = "created_at", order: str = "desc",
                          page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_LOAN_APPLICATIONS].values())
    
    for item in items:
        item['customer_name'] = _get_customer_name(store, item['customer_id'])
        if item.get('approved_amount') and item.get('interest_rate') and item.get('approved_tenure_months'):
            item['emi_amount'] = _calculate_emi(
                item['approved_amount'],
                item['interest_rate'],
                item['approved_tenure_months']
            )
    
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
    if sort_by == "amount":
        items.sort(key=lambda i: i.get("requested_amount") or 0, reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda i: i.get("status") or "", reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    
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
    
    if record['status'] != 'draft':
        return {"error": "Can only update draft applications"}
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record['customer_name'] = _get_customer_name(store, record['customer_id'])
    return record


def delete_loan_application(store: dict[str, Any], application_id: str) -> Optional[bool]:
    if application_id not in store[_LOAN_APPLICATIONS]:
        return None
    
    record = store[_LOAN_APPLICATIONS][application_id]
    if record['status'] != 'draft':
        return False
    
    repayments_to_delete = [
        rid for rid, rep in store[_REPAYMENTS].items()
        if rep['application_id'] == application_id
    ]
    for rid in repayments_to_delete:
        del store[_REPAYMENTS][rid]
    
    del store[_LOAN_APPLICATIONS][application_id]
    return True


def submit_loan_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store[_LOAN_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record['status'] != 'draft':
        return {"error": "Can only submit draft applications"}
    
    record['status'] = 'submitted'
    record['updated_at'] = datetime.utcnow()
    record['customer_name'] = _get_customer_name(store, record['customer_id'])
    return record


def approve_loan_application(store: dict[str, Any], application_id: str, data: ApproveRequest) -> Optional[dict]:
    record = store[_LOAN_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record['status'] not in ['submitted', 'under_review']:
        return {"error": "Can only approve submitted or under review applications"}
    
    record['status'] = 'approved'
    record['approved_amount'] = data.approved_amount
    record['interest_rate'] = data.interest_rate
    record['approved_tenure_months'] = data.tenure_months
    record['emi_amount'] = _calculate_emi(data.approved_amount, data.interest_rate, data.tenure_months)
    record['updated_at'] = datetime.utcnow()
    record['customer_name'] = _get_customer_name(store, record['customer_id'])
    
    _generate_repayment_schedule(store, record)
    
    return record


def _generate_repayment_schedule(store: dict[str, Any], application: dict) -> None:
    emi = application['emi_amount']
    principal = application['approved_amount']
    rate = application['interest_rate']
    tenure = application['approved_tenure_months']
    monthly_rate = rate / 100 / 12 if rate > 0 else 0
    
    remaining_principal = principal
    today = date.today()
    
    for i in range(1, tenure + 1):
        due_date = today + timedelta(days=30 * i)
        
        if monthly_rate > 0:
            interest_amount = round(remaining_principal * monthly_rate, 2)
            principal_amount = round(emi - interest_amount, 2)
        else:
            interest_amount = 0
            principal_amount = round(principal / tenure, 2)
        
        if i == tenure:
            principal_amount = round(remaining_principal, 2)
        
        total_amount = round(principal_amount + interest_amount, 2)
        remaining_principal -= principal_amount
        
        repayment_id = str(uuid.uuid4())
        now = datetime.utcnow()
        
        app_number, customer_name = _get_application_info(store, application['id'])
        
        repayment = {
            "id": repayment_id,
            "application_id": application['id'],
            "application_number": app_number,
            "customer_name": customer_name,
            "emi_number": i,
            "due_date": due_date,
            "principal_amount": principal_amount,
            "interest_amount": interest_amount,
            "total_amount": total_amount,
            "amount_paid": 0,
            "payment_date": None,
            "payment_method": None,
            "transaction_reference": None,
            "status": "scheduled",
            "created_at": now,
            "updated_at": now,
        }
        store[_REPAYMENTS][repayment_id] = repayment


def reject_loan_application(store: dict[str, Any], application_id: str, data: RejectRequest) -> Optional[dict]:
    record = store[_LOAN_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record['status'] not in ['submitted', 'under_review']:
        return {"error": "Can only reject submitted or under review applications"}
    
    record['status'] = 'rejected'
    record['rejection_reason'] = data.rejection_reason
    record['updated_at'] = datetime.utcnow()
    record['customer_name'] = _get_customer_name(store, record['customer_id'])
    return record


# Repayment functions
def create_repayment(store: dict[str, Any], data: RepaymentCreate) -> dict:
    application = store[_LOAN_APPLICATIONS].get(data.application_id)
    if not application:
        return {"error": "Loan application not found"}
    
    if application['status'] not in ['approved', 'disbursed']:
        return {"error": "Loan application must be approved or disbursed"}
    
    for rep in store[_REPAYMENTS].values():
        if rep['application_id'] == data.application_id and rep['emi_number'] == data.emi_number:
            return {"error": "EMI number already exists for this application"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    app_number, customer_name = _get_application_info(store, data.application_id)
    
    record = {
        "id": record_id,
        "application_id": data.application_id,
        "application_number": app_number,
        "customer_name": customer_name,
        "emi_number": data.emi_number,
        "due_date": data.due_date,
        "principal_amount": data.principal_amount,
        "interest_amount": data.interest_amount,
        "total_amount": data.total_amount,
        "amount_paid": 0,
        "payment_date": None,
        "payment_method": None,
        "transaction_reference": None,
        "status": "scheduled",
        "created_at": now,
        "updated_at": now,
    }
    store[_REPAYMENTS][record_id] = record
    return record


def get_repayment(store: dict[str, Any], repayment_id: str) -> Optional[dict]:
    record = store[_REPAYMENTS].get(repayment_id)
    if record:
        app_number, customer_name = _get_application_info(store, record['application_id'])
        record['application_number'] = app_number
        record['customer_name'] = customer_name
        _update_overdue_status(record)
    return record


def _update_overdue_status(record: dict) -> None:
    if record['status'] == 'scheduled':
        due = record['due_date']
        if isinstance(due, datetime):
            due = due.date()
        if due < date.today():
            record['status'] = 'overdue'


def get_repayments(store: dict[str, Any], application_id: str = None, status: str = None,
                   due_date_from: str = None, due_date_to: str = None,
                   page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_REPAYMENTS].values())
    
    for item in items:
        app_number, customer_name = _get_application_info(store, item['application_id'])
        item['application_number'] = app_number
        item['customer_name'] = customer_name
        _update_overdue_status(item)
    
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if due_date_from:
        try:
            from_date = date.fromisoformat(due_date_from)
            items = [i for i in items if i.get("due_date") and (
                i["due_date"] if isinstance(i["due_date"], date) else i["due_date"].date()
            ) >= from_date]
        except ValueError:
            pass
    
    if due_date_to:
        try:
            to_date = date.fromisoformat(due_date_to)
            items = [i for i in items if i.get("due_date") and (
                i["due_date"] if isinstance(i["due_date"], date) else i["due_date"].date()
            ) <= to_date]
        except ValueError:
            pass
    
    items.sort(key=lambda i: (i.get("due_date") or date.min, i.get("emi_number") or 0))
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_repayment(store: dict[str, Any], repayment_id: str, data: RepaymentUpdate) -> Optional[dict]:
    record = store[_REPAYMENTS].get(repayment_id)
    if not record:
        return None
    
    if record['status'] != 'scheduled':
        return {"error": "Can only update scheduled repayments"}
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    app_number, customer_name = _get_application_info(store, record['application_id'])
    record['application_number'] = app_number
    record['customer_name'] = customer_name
    return record


def delete_repayment(store: dict[str, Any], repayment_id: str) -> Optional[bool]:
    if repayment_id not in store[_REPAYMENTS]:
        return None
    
    record = store[_REPAYMENTS][repayment_id]
    if record['status'] != 'scheduled':
        return False
    
    del store[_REPAYMENTS][repayment_id]
    return True


def record_payment(store: dict[str, Any], repayment_id: str, data: RecordPaymentRequest) -> Optional[dict]:
    record = store[_REPAYMENTS].get(repayment_id)
    if not record:
        return None
    
    new_amount_paid = record['amount_paid'] + data.amount_paid
    record['amount_paid'] = new_amount_paid
    record['payment_date'] = data.payment_date
    record['payment_method'] = data.payment_method
    record['transaction_reference'] = data.transaction_reference
    
    if new_amount_paid >= record['total_amount']:
        record['status'] = 'paid'
    elif new_amount_paid > 0:
        record['status'] = 'partially_paid'
    
    record['updated_at'] = datetime.utcnow()
    app_number, customer_name = _get_application_info(store, record['application_id'])
    record['application_number'] = app_number
    record['customer_name'] = customer_name
    return record


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    customers = list(store[_CUSTOMERS].values())
    applications = list(store[_LOAN_APPLICATIONS].values())
    repayments = list(store[_REPAYMENTS].values())
    
    total_customers = len(customers)
    total_applications = len(applications)
    
    pending_applications = sum(1 for a in applications if a['status'] in ['draft', 'submitted', 'under_review'])
    approved_applications = sum(1 for a in applications if a['status'] == 'approved')
    rejected_applications = sum(1 for a in applications if a['status'] == 'rejected')
    
    total_disbursed_amount = sum(
        a.get('approved_amount', 0) or 0 for a in applications if a['status'] in ['disbursed', 'closed']
    )
    
    total_outstanding_amount = 0
    for rep in repayments:
        _update_overdue_status(rep)
        if rep['status'] in ['scheduled', 'overdue', 'partially_paid']:
            total_outstanding_amount += (rep['total_amount'] - rep['amount_paid'])
    
    overdue_repayments = sum(1 for r in repayments if r['status'] == 'overdue')
    
    applications_by_type = {
        "personal": sum(1 for a in applications if a['loan_type'] == 'personal'),
        "home": sum(1 for a in applications if a['loan_type'] == 'home'),
        "auto": sum(1 for a in applications if a['loan_type'] == 'auto'),
        "sme": sum(1 for a in applications if a['loan_type'] == 'sme'),
    }
    
    return {
        "total_customers": total_customers,
        "total_applications": total_applications,
        "pending_applications": pending_applications,
        "approved_applications": approved_applications,
        "rejected_applications": rejected_applications,
        "total_disbursed_amount": total_disbursed_amount,
        "total_outstanding_amount": round(total_outstanding_amount, 2),
        "overdue_repayments": overdue_repayments,
        "applications_by_type": applications_by_type
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[_CUSTOMERS]:
        return
    
    # Create sample customers
    customer1_data = CustomerCreate(
        first_name="Rajesh",
        last_name="Kumar",
        email="rajesh.kumar@email.com",
        phone="9876543210",
        date_of_birth=date(1985, 5, 15),
        pan_number="ABCPK1234A",
        address="123 MG Road",
        city="Mumbai",
        state="Maharashtra",
        pincode="400001",
        employment_type="salaried",
        monthly_income=85000
    )
    customer1 = create_customer(store, customer1_data)
    
    customer2_data = CustomerCreate(
        first_name="Priya",
        last_name="Sharma",
        email="priya.sharma@email.com",
        phone="9876543211",
        date_of_birth=date(1990, 8, 22),
        pan_number="DEFPS5678B",
        address="456 Park Street",
        city="Delhi",
        state="Delhi",
        pincode="110001",
        employment_type="self_employed",
        monthly_income=120000
    )
    customer2 = create_customer(store, customer2_data)
    
    customer3_data = CustomerCreate(
        first_name="Amit",
        last_name="Patel",
        email="amit.patel@email.com",
        phone="9876543212",
        date_of_birth=date(1982, 3, 10),
        pan_number="GHIAP9012C",
        address="789 Brigade Road",
        city="Bangalore",
        state="Karnataka",
        pincode="560001",
        employment_type="business",
        monthly_income=200000
    )
    customer3 = create_customer(store, customer3_data)
    
    store[_CUSTOMERS][customer1['id']]['kyc_status'] = 'verified'
    store[_CUSTOMERS][customer2['id']]['kyc_status'] = 'verified'
    
    # Create sample loan applications
    app1_data = LoanApplicationCreate(
        customer_id=customer1['id'],
        loan_type="personal",
        requested_amount=500000,
        requested_tenure_months=36,
        purpose="Home renovation",
        employer_name="Tech Solutions Ltd",
        years_at_current_job=5
    )
    app1 = create_loan_application(store, app1_data)
    submit_loan_application(store, app1['id'])
    approve_data = ApproveRequest(approved_amount=450000, interest_rate=12.5, tenure_months=36)
    approve_loan_application(store, app1['id'], approve_data)
    
    app2_data = LoanApplicationCreate(
        customer_id=customer2['id'],
        loan_type="home",
        requested_amount=5000000,
        requested_tenure_months=240,
        purpose="Purchase of new apartment",
        collateral_details="Property at 456 Park Street, Delhi"
    )
    app2 = create_loan_application(store, app2_data)
    submit_loan_application(store, app2['id'])
    
    app3_data = LoanApplicationCreate(
        customer_id=customer3['id'],
        loan_type="sme",
        requested_amount=2000000,
        requested_tenure_months=60,
        purpose="Business expansion",
        collateral_details="Commercial property"
    )
    app3 = create_loan_application(store, app3_data)
    
    app4_data = LoanApplicationCreate(
        customer_id=customer1['id'],
        loan_type="auto",
        requested_amount=800000,
        requested_tenure_months=48,
        purpose="Purchase of new car",
        employer_name="Tech Solutions Ltd",
        years_at_current_job=5
    )
    create_loan_application(store, app4_data)