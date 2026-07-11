import uuid
import math
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from src.schemas import (
    ApplicationRequest, ReviewRequest, DocumentRequest,
    PaymentRequest
)

_APPLICATIONS = "applications"
_DOCUMENTS = "documents"
_LOANS = "loans"
_PAYMENTS = "payments"
_USERS = "users"

def _next_application_number(store: dict[str, Any]) -> str:
    count = len(store[_APPLICATIONS])
    return f"APP-{count + 1:06d}"

def _next_loan_number(store: dict[str, Any]) -> str:
    count = len(store[_LOANS])
    return f"LN-{count + 1:06d}"

def _calculate_risk_score(annual_income: float, loan_amount: float, employment_status: str, employment_years: Optional[int] = None) -> int:
    """Calculate risk score based on borrower profile (0-100 scale)"""
    score = 50  # Base score
    
    # Debt-to-income ratio impact
    if annual_income > 0:
        ratio = (loan_amount * 12) / annual_income  # Rough annual payment estimate
        if ratio < 0.2:
            score += 20
        elif ratio < 0.3:
            score += 10
        elif ratio > 0.5:
            score -= 20
        elif ratio > 0.4:
            score -= 10
    
    # Employment status impact
    if employment_status == "employed":
        score += 15
        if employment_years and employment_years >= 2:
            score += 10
    elif employment_status == "self_employed":
        score += 5
        if employment_years and employment_years >= 3:
            score += 5
    elif employment_status == "retired":
        score -= 5
    elif employment_status == "unemployed":
        score -= 30
    
    # Income level impact
    if annual_income >= 75000:
        score += 10
    elif annual_income >= 50000:
        score += 5
    elif annual_income < 30000:
        score -= 10
    
    return max(0, min(100, score))

def _get_risk_recommendation(risk_score: int) -> str:
    if risk_score >= 75:
        return "auto_approve"
    elif risk_score >= 50:
        return "manual_review"
    else:
        return "auto_decline"

def _calculate_monthly_payment(principal: float, annual_rate: float, term_months: int) -> float:
    """Calculate monthly payment using amortization formula"""
    if annual_rate == 0:
        return principal / term_months
    
    monthly_rate = annual_rate / 100 / 12
    payment = principal * (monthly_rate * (1 + monthly_rate) ** term_months) / ((1 + monthly_rate) ** term_months - 1)
    return round(payment, 2)

def create_application(store: dict[str, Any], data: ApplicationRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    risk_score = _calculate_risk_score(
        data.annual_income, data.loan_amount, data.employment_status, data.employment_years
    )
    
    record = {
        "id": record_id,
        "application_number": _next_application_number(store),
        "status": "draft",
        "risk_score": risk_score,
        "risk_recommendation": _get_risk_recommendation(risk_score),
        "officer_id": None,
        "officer_name": None,
        "approved_amount": None,
        "approved_rate": None,
        "review_notes": None,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_APPLICATIONS][record_id] = record
    return record

def get_applications(
    store: dict[str, Any], status: Optional[str] = None, officer_id: Optional[str] = None,
    risk_score_min: Optional[int] = None, risk_score_max: Optional[int] = None,
    loan_amount_min: Optional[float] = None, loan_amount_max: Optional[float] = None,
    sort_by: str = "created_at", order: str = "desc",
    page: int = 1, page_size: int = 20
) -> dict:
    items = list(store[_APPLICATIONS].values())

    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if officer_id:
        items = [i for i in items if i.get("officer_id") == officer_id]
    if risk_score_min is not None:
        items = [i for i in items if i.get("risk_score", 0) >= risk_score_min]
    if risk_score_max is not None:
        items = [i for i in items if i.get("risk_score", 0) <= risk_score_max]
    if loan_amount_min is not None:
        items = [i for i in items if i.get("loan_amount", 0) >= loan_amount_min]
    if loan_amount_max is not None:
        items = [i for i in items if i.get("loan_amount", 0) <= loan_amount_max]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "applications": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": math.ceil(total / page_size) if total > 0 else 0
        }
    }

def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    return store[_APPLICATIONS].get(application_id)

def update_application(store: dict[str, Any], application_id: str, data: ApplicationRequest) -> Optional[dict]:
    record = store[_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    # Update fields
    for field, value in data.model_dump().items():
        record[field] = value
    
    # Recalculate risk score if relevant fields changed
    record["risk_score"] = _calculate_risk_score(
        record["annual_income"], record["loan_amount"], 
        record["employment_status"], record.get("employment_years")
    )
    record["risk_recommendation"] = _get_risk_recommendation(record["risk_score"])
    record["updated_at"] = datetime.utcnow()
    
    return record

def review_application(store: dict[str, Any], application_id: str, data: ReviewRequest) -> Optional[dict]:
    record = store[_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if data.decision == "approve":
        record["status"] = "approved"
        record["approved_amount"] = data.approved_amount or record["loan_amount"]
        record["approved_rate"] = data.approved_rate or record.get("requested_rate", 12.0)
        record["review_notes"] = data.review_notes
        
        # Create loan automatically
        create_loan_from_application(store, application_id)
    else:
        record["status"] = "declined"
        record["review_notes"] = data.review_notes
    
    record["updated_at"] = datetime.utcnow()
    return record

def create_document(store: dict[str, Any], application_id: str, data: DocumentRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "application_id": application_id,
        "status": "pending",
        "verification_notes": None,
        **data.model_dump(),
        "created_at": now,
    }
    store[_DOCUMENTS][record_id] = record
    return record

def get_application_documents(store: dict[str, Any], application_id: str) -> List[dict]:
    return [doc for doc in store[_DOCUMENTS].values() if doc["application_id"] == application_id]

def create_loan_from_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    application = get_application(store, application_id)
    if not application or application["status"] != "approved":
        return None
    
    approved_amount = application.get("approved_amount", application["loan_amount"])
    approved_rate = application.get("approved_rate", 12.0)
    term_months = application["loan_term_months"]
    
    return create_loan(store, application_id, approved_amount, approved_rate, term_months)

def create_loan(store: dict[str, Any], application_id: str, principal_amount: float, interest_rate: float, term_months: int) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    today = date.today()
    
    monthly_payment = _calculate_monthly_payment(principal_amount, interest_rate, term_months)
    maturity_date = today + timedelta(days=term_months * 30)  # Approximate
    next_due_date = today + timedelta(days=30)
    
    # Get borrower info from application
    application = store[_APPLICATIONS].get(application_id, {})
    
    record = {
        "id": record_id,
        "loan_number": _next_loan_number(store),
        "application_id": application_id,
        "borrower_name": application.get("borrower_name", ""),
        "borrower_email": application.get("email", ""),
        "principal_amount": principal_amount,
        "interest_rate": interest_rate,
        "term_months": term_months,
        "monthly_payment": monthly_payment,
        "outstanding_balance": principal_amount,
        "next_due_date": next_due_date,
        "days_overdue": 0,
        "status": "active",
        "funded_date": today,
        "maturity_date": maturity_date,
        "created_at": now,
    }
    store[_LOANS][record_id] = record
    
    # Update application status
    if application_id in store[_APPLICATIONS]:
        store[_APPLICATIONS][application_id]["status"] = "funded"
        store[_APPLICATIONS][application_id]["updated_at"] = now
    
    return record

def get_loans(
    store: dict[str, Any], status: Optional[str] = None, borrower_name: Optional[str] = None,
    overdue: Optional[bool] = None, sort_by: str = "created_at", order: str = "desc",
    page: int = 1, page_size: int = 20
) -> dict:
    items = list(store[_LOANS].values())
    today = date.today()

    # Calculate days overdue for each loan
    for item in items:
        next_due = item.get("next_due_date")
        if next_due and isinstance(next_due, date) and next_due < today and item.get("status") == "active":
            item["days_overdue"] = (today - next_due).days
        else:
            item["days_overdue"] = 0

    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if borrower_name:
        search_lower = borrower_name.lower()
        items = [i for i in items if search_lower in str(i.get("borrower_name", "")).lower()]
    if overdue is not None:
        if overdue:
            items = [i for i in items if i.get("days_overdue", 0) > 0]
        else:
            items = [i for i in items if i.get("days_overdue", 0) == 0]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "loans": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": math.ceil(total / page_size) if total > 0 else 0
        }
    }

def get_loan(store: dict[str, Any], loan_id: str) -> Optional[dict]:
    loan = store[_LOANS].get(loan_id)
    if not loan:
        return None
    
    # Calculate days overdue
    today = date.today()
    next_due = loan.get("next_due_date")
    if next_due and isinstance(next_due, date) and next_due < today and loan.get("status") == "active":
        loan["days_overdue"] = (today - next_due).days
    else:
        loan["days_overdue"] = 0
    
    return loan

def create_payment(store: dict[str, Any], loan_id: str, data: PaymentRequest) -> dict:
    loan = get_loan(store, loan_id)
    if not loan or loan["status"] != "active":
        raise ValueError("Loan not found or not active")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    payment_date = data.scheduled_date or date.today()
    
    # Calculate payment allocation (simplified)
    amount = data.amount
    outstanding = loan["outstanding_balance"]
    monthly_payment = loan["monthly_payment"]
    
    # Simple allocation: 20% to interest, 80% to principal for this example
    interest_applied = min(amount * 0.2, outstanding * 0.02)  # 2% monthly interest estimate
    principal_applied = min(amount - interest_applied, outstanding)
    fees_applied = 0.0
    
    record = {
        "id": record_id,
        "loan_id": loan_id,
        "amount": amount,
        "payment_method": data.payment_method,
        "payment_source": data.payment_source,
        "status": "completed",  # Simplified - assume immediate processing
        "payment_date": payment_date,
        "processed_date": now,
        "transaction_id": f"TXN-{str(uuid.uuid4())[:8].upper()}",
        "failure_reason": None,
        "principal_applied": round(principal_applied, 2),
        "interest_applied": round(interest_applied, 2),
        "fees_applied": fees_applied,
        "notes": data.notes,
        "created_at": now,
    }
    store[_PAYMENTS][record_id] = record
    
    # Update loan balance
    new_balance = outstanding - principal_applied
    loan["outstanding_balance"] = round(new_balance, 2)
    
    if new_balance <= 0:
        loan["status"] = "paid_off"
        loan["next_due_date"] = None
    else:
        # Move next due date forward by one month
        current_due = loan.get("next_due_date", date.today())
        if isinstance(current_due, date):
            loan["next_due_date"] = current_due + timedelta(days=30)
    
    return record

def get_loan_payments(
    store: dict[str, Any], loan_id: str, status: Optional[str] = None,
    sort_by: str = "payment_date", order: str = "desc"
) -> List[dict]:
    payments = [p for p in store[_PAYMENTS].values() if p["loan_id"] == loan_id]
    
    if status:
        payments = [p for p in payments if p.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    payments.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    return payments

def get_analytics_dashboard(store: dict[str, Any], period: str = "30d") -> dict:
    # Calculate date range based on period
    today = date.today()
    if period == "7d":
        start_date = today - timedelta(days=7)
    elif period == "30d":
        start_date = today - timedelta(days=30)
    elif period == "90d":
        start_date = today - timedelta(days=90)
    elif period == "1y":
        start_date = today - timedelta(days=365)
    else:
        start_date = today - timedelta(days=30)  # Default to 30 days
    
    applications = list(store[_APPLICATIONS].values())
    loans = list(store[_LOANS].values())
    payments = list(store[_PAYMENTS].values())
    
    # Filter by date range
    period_applications = [
        a for a in applications 
        if isinstance(a.get("created_at"), datetime) and a["created_at"].date() >= start_date
    ]
    
    # Calculate metrics
    total_applications = len(period_applications)
    approved_apps = [a for a in period_applications if a.get("status") in ["approved", "funded"]]
    declined_apps = [a for a in period_applications if a.get("status") == "declined"]
    
    total_approved = len(approved_apps)
    total_declined = len(declined_apps)
    approval_rate = (total_approved / total_applications * 100) if total_applications > 0 else 0.0
    
    # Loan metrics
    active_loans = [l for l in loans if l.get("status") == "active"]
    active_loans_count = len(active_loans)
    
    total_portfolio_value = sum(l.get("outstanding_balance", 0) for l in active_loans)
    average_loan_amount = sum(l.get("principal_amount", 0) for l in loans) / len(loans) if loans else 0.0
    
    # Overdue calculations
    today_date = date.today()
    overdue_loans = []
    for loan in active_loans:
        next_due = loan.get("next_due_date")
        if next_due and isinstance(next_due, date) and next_due < today_date:
            overdue_loans.append(loan)
    
    overdue_loans_count = len(overdue_loans)
    overdue_loans_value = sum(l.get("outstanding_balance", 0) for l in overdue_loans)
    
    # Payments this month
    month_start = today.replace(day=1)
    month_payments = [
        p for p in payments 
        if isinstance(p.get("payment_date"), date) and p["payment_date"] >= month_start
        and p.get("status") == "completed"
    ]
    payments_this_month = sum(p.get("amount", 0) for p in month_payments)
    
    # Recent activity (last 10 events)
    recent_activity = []
    
    # Add recent applications
    for app in sorted(period_applications, key=lambda x: x["created_at"], reverse=True)[:3]:
        recent_activity.append({
            "type": "application",
            "description": f"New application from {app['borrower_name']}",
            "timestamp": app["created_at"],
            "amount": app.get("loan_amount")
        })
    
    # Add recent approvals
    for app in sorted(approved_apps, key=lambda x: x.get("updated_at", x["created_at"]), reverse=True)[:2]:
        recent_activity.append({
            "type": "approval",
            "description": f"Application approved for {app['borrower_name']}",
            "timestamp": app.get("updated_at", app["created_at"]),
            "amount": app.get("approved_amount")
        })
    
    # Add recent payments
    for payment in sorted(month_payments, key=lambda x: x["created_at"], reverse=True)[:3]:
        recent_activity.append({
            "type": "payment",
            "description": f"Payment received",
            "timestamp": payment["created_at"],
            "amount": payment.get("amount")
        })
    
    # Sort all recent activity by timestamp
    recent_activity.sort(key=lambda x: x["timestamp"], reverse=True)
    recent_activity = recent_activity[:10]  # Limit to 10 items
    
    return {
        "total_applications": total_applications,
        "total_approved": total_approved,
        "total_declined": total_declined,
        "approval_rate": round(approval_rate, 1),
        "average_loan_amount": round(average_loan_amount, 2),
        "total_portfolio_value": round(total_portfolio_value, 2),
        "active_loans_count": active_loans_count,
        "overdue_loans_count": overdue_loans_count,
        "overdue_loans_value": round(overdue_loans_value, 2),
        "payments_this_month": round(payments_this_month, 2),
        "recent_activity": recent_activity
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    if store[_APPLICATIONS]:
        return  # Already seeded
    
    # Create sample users (loan officers)
    officers = [
        {"id": str(uuid.uuid4()), "name": "Sarah Johnson", "role": "Senior Loan Officer"},
        {"id": str(uuid.uuid4()), "name": "Michael Chen", "role": "Loan Officer"},
        {"id": str(uuid.uuid4()), "name": "Amanda Rodriguez", "role": "Underwriter"},
    ]
    
    for officer in officers:
        store[_USERS][officer["id"]] = officer
    
    # Create sample applications
    sample_applications = [
        {
            "borrower_name": "John Smith",
            "email": "john.smith@email.com",
            "phone": "+1-555-0101",
            "annual_income": 75000.00,
            "employment_status": "employed",
            "employment_years": 5,
            "loan_amount": 25000.00,
            "loan_purpose": "debt_consolidation",
            "loan_term_months": 36,
            "requested_rate": 12.5
        },
        {
            "borrower_name": "Maria Garcia",
            "email": "maria.garcia@email.com",
            "phone": "+1-555-0102",
            "annual_income": 62000.00,
            "employment_status": "employed",
            "employment_years": 3,
            "loan_amount": 15000.00,
            "loan_purpose": "home_improvement",
            "loan_term_months": 24,
            "requested_rate": 11.0
        },
        {
            "borrower_name": "Robert Johnson",
            "email": "robert.johnson@email.com",
            "phone": "+1-555-0103",
            "annual_income": 95000.00,
            "employment_status": "self_employed",
            "employment_years": 8,
            "loan_amount": 40000.00,
            "loan_purpose": "business",
            "loan_term_months": 48,
            "requested_rate": 14.0
        },
        {
            "borrower_name": "Lisa Wong",
            "email": "lisa.wong@email.com",
            "phone": "+1-555-0104",
            "annual_income": 58000.00,
            "employment_status": "employed",
            "employment_years": 2,
            "loan_amount": 12000.00,
            "loan_purpose": "medical",
            "loan_term_months": 36,
            "requested_rate": 13.5
        }
    ]
    
    created_applications = []
    for i, app_data in enumerate(sample_applications):
        from src.schemas import ApplicationRequest
        app_request = ApplicationRequest(**app_data)
        application = create_application(store, app_request)
        created_applications.append(application)
        
        # Set some applications to different statuses
        if i == 0:  # First application - approved and funded
            application["status"] = "approved"
            application["officer_id"] = officers[0]["id"]
            application["officer_name"] = officers[0]["name"]
            application["approved_amount"] = 25000.00
            application["approved_rate"] = 12.0
            application["review_notes"] = "Strong employment history and good debt-to-income ratio"
            
            # Create a loan for this application
            loan = create_loan(store, application["id"], 25000.00, 12.0, 36)
            
            # Create some payments for this loan
            from src.schemas import PaymentRequest
            payment1 = PaymentRequest(
                amount=750.00,
                payment_method="ach",
                payment_source="Primary Checking",
                scheduled_date=date.today() - timedelta(days=30),
                notes="First payment"
            )
            create_payment(store, loan["id"], payment1)
            
            payment2 = PaymentRequest(
                amount=750.00,
                payment_method="ach", 
                payment_source="Primary Checking",
                scheduled_date=date.today() - timedelta(days=1),
                notes="Second payment"
            )
            create_payment(store, loan["id"], payment2)
            
        elif i == 1:  # Second application - under review
            application["status"] = "under_review"
            application["officer_id"] = officers[1]["id"]
            application["officer_name"] = officers[1]["name"]
            
        elif i == 2:  # Third application - declined
            application["status"] = "declined"
            application["officer_id"] = officers[2]["id"]
            application["officer_name"] = officers[2]["name"]
            application["review_notes"] = "Insufficient income documentation"
        
        # Create sample documents for each application
        from src.schemas import DocumentRequest
        doc1 = DocumentRequest(
            document_type="drivers_license",
            file_name=f"{application['borrower_name'].replace(' ', '_')}_license.pdf",
            file_url=f"https://documents.example.com/{application['id']}/license.pdf",
            file_size=245760,
            content_type="application/pdf"
        )
        create_document(store, application["id"], doc1)
        
        doc2 = DocumentRequest(
            document_type="income_statement",
            file_name=f"{application['borrower_name'].replace(' ', '_')}_income.pdf",
            file_url=f"https://documents.example.com/{application['id']}/income.pdf",
            file_size=156890,
            content_type="application/pdf"
        )
        create_document(store, application["id"], doc2)