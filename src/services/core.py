import uuid
import random
from datetime import datetime, date, timedelta
from typing import Any, Optional
from decimal import Decimal
from src.schemas import (
    ApplicationRequest, CreditPullRequest, DecisionRequest,
    PaymentRequest, AutopayRequest
)
from src.database import get_store

# Collection keys
APPLICATIONS_COLLECTION = "applications"
APPLICANTS_COLLECTION = "applicants"
VEHICLES_COLLECTION = "vehicles"
CREDIT_REPORTS_COLLECTION = "credit_reports"
DECISIONS_COLLECTION = "decisions"
DOCUMENTS_COLLECTION = "documents"
PAYMENTS_COLLECTION = "payments"
AUTOPAYS_COLLECTION = "autopays"

def _next_application_number(store: dict[str, Any]) -> str:
    """Generate next application number in format LA-YYYYMMDD-NNNN"""
    today = datetime.utcnow()
    date_part = today.strftime("%Y%m%d")
    count = len(store[APPLICATIONS_COLLECTION])
    return f"LA-{date_part}-{count + 1:04d}"

def create_application(store: dict[str, Any], data: ApplicationRequest) -> dict:
    """Create new loan application with nested applicant and vehicle data"""
    application_id = str(uuid.uuid4())
    applicant_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Validate loan amount limits
    if data.loan_type == "personal" and (data.loan_amount < 1000 or data.loan_amount > 50000):
        raise ValueError("Personal loan amount must be between $1,000 and $50,000")
    elif data.loan_type == "auto" and (data.loan_amount < 5000 or data.loan_amount > 150000):
        raise ValueError("Auto loan amount must be between $5,000 and $150,000")
    
    # Create applicant record
    applicant_record = {
        "id": applicant_id,
        "application_id": application_id,
        **data.applicant.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[APPLICANTS_COLLECTION][applicant_id] = applicant_record
    
    # Create vehicle record if auto loan
    vehicle_id = None
    if data.loan_type == "auto" and data.vehicle:
        vehicle_id = str(uuid.uuid4())
        vehicle_record = {
            "id": vehicle_id,
            "application_id": application_id,
            **data.vehicle.model_dump(),
            "created_at": now,
            "updated_at": now,
        }
        store[VEHICLES_COLLECTION][vehicle_id] = vehicle_record
    
    # Create application record
    application_record = {
        "id": application_id,
        "application_number": _next_application_number(store),
        "status": "draft",
        "loan_type": data.loan_type,
        "loan_amount": data.loan_amount,
        "loan_term": data.loan_term,
        "purpose": data.purpose,
        "interest_rate": None,
        "monthly_payment": None,
        "applicant_id": applicant_id,
        "vehicle_id": vehicle_id,
        "created_at": now,
        "updated_at": now,
    }
    store[APPLICATIONS_COLLECTION][application_id] = application_record
    
    # Return full response with nested data
    response = {**application_record}
    response["applicant"] = data.applicant.model_dump()
    response["vehicle"] = data.vehicle.model_dump() if data.vehicle else None
    return response

def get_applications(store: dict[str, Any], status: str = None, loan_type: str = None,
                     search: str = None, sort_by: str = "created_at", order: str = "desc",
                     page: int = 1, page_size: int = 20) -> dict:
    """List applications with filtering, search, and pagination"""
    items = list(store[APPLICATIONS_COLLECTION].values())
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if loan_type:
        items = [i for i in items if i.get("loan_type") == loan_type]
    
    # Apply search across application number, applicant name, and email
    if search:
        search_lower = search.lower()
        filtered_items = []
        for item in items:
            # Search application number
            if search_lower in item.get("application_number", "").lower():
                filtered_items.append(item)
                continue
            
            # Search applicant name and email
            applicant_id = item.get("applicant_id")
            if applicant_id and applicant_id in store[APPLICANTS_COLLECTION]:
                applicant = store[APPLICANTS_COLLECTION][applicant_id]
                name = f"{applicant.get('first_name', '')} {applicant.get('last_name', '')}".lower()
                email = applicant.get("email", "").lower()
                if search_lower in name or search_lower in email:
                    filtered_items.append(item)
        items = filtered_items
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total_count = len(items)
    start = (page - 1) * page_size
    paginated_items = items[start : start + page_size]
    
    # Enrich with nested applicant and vehicle data
    enriched_items = []
    for item in paginated_items:
        enriched = {**item}
        
        # Add applicant data
        applicant_id = item.get("applicant_id")
        if applicant_id and applicant_id in store[APPLICANTS_COLLECTION]:
            applicant = store[APPLICANTS_COLLECTION][applicant_id]
            enriched["applicant"] = {k: v for k, v in applicant.items() 
                                   if k not in ["id", "application_id", "created_at", "updated_at"]}
        
        # Add vehicle data
        vehicle_id = item.get("vehicle_id")
        if vehicle_id and vehicle_id in store[VEHICLES_COLLECTION]:
            vehicle = store[VEHICLES_COLLECTION][vehicle_id]
            enriched["vehicle"] = {k: v for k, v in vehicle.items()
                                 if k not in ["id", "application_id", "created_at", "updated_at"]}
        else:
            enriched["vehicle"] = None
            
        enriched_items.append(enriched)
    
    return {
        "applications": enriched_items,
        "total_count": total_count,
        "page": page,
        "page_size": page_size
    }

def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    """Get application by ID with nested data"""
    application = store[APPLICATIONS_COLLECTION].get(application_id)
    if not application:
        return None
    
    enriched = {**application}
    
    # Add applicant data
    applicant_id = application.get("applicant_id")
    if applicant_id and applicant_id in store[APPLICANTS_COLLECTION]:
        applicant = store[APPLICANTS_COLLECTION][applicant_id]
        enriched["applicant"] = {k: v for k, v in applicant.items() 
                               if k not in ["id", "application_id", "created_at", "updated_at"]}
    
    # Add vehicle data
    vehicle_id = application.get("vehicle_id")
    if vehicle_id and vehicle_id in store[VEHICLES_COLLECTION]:
        vehicle = store[VEHICLES_COLLECTION][vehicle_id]
        enriched["vehicle"] = {k: v for k, v in vehicle.items()
                             if k not in ["id", "application_id", "created_at", "updated_at"]}
    else:
        enriched["vehicle"] = None
    
    return enriched

def update_application(store: dict[str, Any], application_id: str, data: ApplicationRequest) -> Optional[dict]:
    """Update application with validation"""
    application = store[APPLICATIONS_COLLECTION].get(application_id)
    if not application:
        return None
    
    # Check if application can be modified
    if application["status"] in ["funded", "declined"]:
        raise ValueError("Cannot modify application in funded or declined status")
    
    now = datetime.utcnow()
    
    # Update application fields
    application.update({
        "loan_type": data.loan_type,
        "loan_amount": data.loan_amount,
        "loan_term": data.loan_term,
        "purpose": data.purpose,
        "updated_at": now,
    })
    
    # Update applicant data
    applicant_id = application.get("applicant_id")
    if applicant_id and applicant_id in store[APPLICANTS_COLLECTION]:
        applicant = store[APPLICANTS_COLLECTION][applicant_id]
        applicant.update({
            **data.applicant.model_dump(),
            "updated_at": now,
        })
    
    # Update or create vehicle data
    if data.loan_type == "auto" and data.vehicle:
        vehicle_id = application.get("vehicle_id")
        if vehicle_id and vehicle_id in store[VEHICLES_COLLECTION]:
            vehicle = store[VEHICLES_COLLECTION][vehicle_id]
            vehicle.update({
                **data.vehicle.model_dump(),
                "updated_at": now,
            })
        else:
            # Create new vehicle record
            vehicle_id = str(uuid.uuid4())
            vehicle_record = {
                "id": vehicle_id,
                "application_id": application_id,
                **data.vehicle.model_dump(),
                "created_at": now,
                "updated_at": now,
            }
            store[VEHICLES_COLLECTION][vehicle_id] = vehicle_record
            application["vehicle_id"] = vehicle_id
    
    return get_application(store, application_id)

def submit_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    """Submit application for processing"""
    application = store[APPLICATIONS_COLLECTION].get(application_id)
    if not application:
        return None
    
    if application["status"] != "draft":
        raise ValueError("Application must be in draft status to submit")
    
    # Update status
    application["status"] = "submitted"
    application["updated_at"] = datetime.utcnow()
    
    # Trigger automated credit pull and decision evaluation
    applicant_id = application.get("applicant_id")
    if applicant_id:
        # Simulate credit pull
        credit_data = CreditPullRequest(
            applicant_id=applicant_id,
            inquiry_type="hard",
            permissible_purpose="credit_application"
        )
        pull_credit_report(store, credit_data)
        
        # Evaluate decision
        decision_data = DecisionRequest(application_id=application_id)
        evaluate_decision(store, decision_data)
    
    return get_application(store, application_id)

def pull_credit_report(store: dict[str, Any], data: CreditPullRequest) -> dict:
    """Pull tri-merge credit report"""
    # Check if applicant exists
    if data.applicant_id not in store[APPLICANTS_COLLECTION]:
        raise ValueError("Applicant not found")
    
    # Check for existing report within 24 hours
    now = datetime.utcnow()
    for report in store[CREDIT_REPORTS_COLLECTION].values():
        if (report["applicant_id"] == data.applicant_id and 
            (now - report["created_at"]).total_seconds() < 86400):  # 24 hours
            return report
    
    # Generate realistic credit scores
    base_score = random.randint(550, 800)
    equifax_score = max(300, min(850, base_score + random.randint(-30, 30)))
    experian_score = max(300, min(850, base_score + random.randint(-30, 30)))
    transunion_score = max(300, min(850, base_score + random.randint(-30, 30)))
    
    # Use highest score as merged score
    credit_score = max(equifax_score, experian_score, transunion_score)
    
    # Generate other credit data
    payment_histories = ["excellent", "good", "fair", "poor"]
    payment_history = random.choice(payment_histories)
    
    applicant = store[APPLICANTS_COLLECTION][data.applicant_id]
    annual_income = float(applicant["annual_income"])
    total_debt = annual_income * random.uniform(0.1, 0.6)  # 10-60% of income
    debt_to_income = total_debt / annual_income
    
    recent_delinquencies = 0 if credit_score > 700 else random.randint(0, 3)
    
    report_record = {
        "id": str(uuid.uuid4()),
        "applicant_id": data.applicant_id,
        "credit_score": credit_score,
        "equifax_score": equifax_score,
        "experian_score": experian_score,
        "transunion_score": transunion_score,
        "debt_to_income": Decimal(str(round(debt_to_income, 4))),
        "total_debt": Decimal(str(round(total_debt, 2))),
        "payment_history": payment_history,
        "recent_delinquencies": recent_delinquencies,
        "created_at": now,
    }
    
    store[CREDIT_REPORTS_COLLECTION][report_record["id"]] = report_record
    return report_record

def get_credit_report(store: dict[str, Any], applicant_id: str) -> Optional[dict]:
    """Get latest credit report for applicant"""
    reports = [r for r in store[CREDIT_REPORTS_COLLECTION].values() 
               if r["applicant_id"] == applicant_id]
    
    if not reports:
        return None
    
    # Return most recent report
    return max(reports, key=lambda r: r["created_at"])

def evaluate_decision(store: dict[str, Any], data: DecisionRequest) -> dict:
    """Evaluate loan decision using business rules"""
    application = store[APPLICATIONS_COLLECTION].get(data.application_id)
    if not application:
        raise ValueError("Application not found")
    
    applicant_id = application.get("applicant_id")
    credit_report = get_credit_report(store, applicant_id) if applicant_id else None
    
    if not credit_report:
        raise ValueError("Credit report required for decision")
    
    # Business rules for decisioning
    credit_score = credit_report["credit_score"]
    debt_to_income = float(credit_report["debt_to_income"])
    recent_delinquencies = credit_report["recent_delinquencies"]
    
    decision = "approved"
    reason_codes = []
    decision_factors = {
        "credit_score": credit_score,
        "debt_to_income": debt_to_income,
        "recent_delinquencies": recent_delinquencies,
    }
    
    # Decision logic
    if credit_score < 600 or debt_to_income > 0.50:
        decision = "declined"
        if credit_score < 600:
            reason_codes.append("CREDIT_SCORE_TOO_LOW")
        if debt_to_income > 0.50:
            reason_codes.append("DEBT_TO_INCOME_TOO_HIGH")
    elif credit_score < 650 and recent_delinquencies > 0:
        decision = "manual_review"
        reason_codes.append("RECENT_DELINQUENCIES")
    
    # Interest rate tiers
    interest_rate = None
    approved_amount = None
    
    if decision == "approved":
        if credit_score >= 750:
            interest_rate = Decimal("6.99")
        elif credit_score >= 700:
            interest_rate = Decimal("9.99")
        elif credit_score >= 650:
            interest_rate = Decimal("12.99")
        else:
            decision = "manual_review"
            reason_codes.append("CREDIT_SCORE_REQUIRES_REVIEW")
        
        if interest_rate:
            approved_amount = application["loan_amount"]
            
            # Calculate monthly payment
            principal = float(approved_amount)
            rate = float(interest_rate) / 100 / 12
            term = application["loan_term"]
            
            if rate > 0:
                monthly_payment = principal * (rate * (1 + rate) ** term) / ((1 + rate) ** term - 1)
            else:
                monthly_payment = principal / term
            
            # Update application with decision results
            application.update({
                "status": "approved",
                "interest_rate": interest_rate,
                "monthly_payment": Decimal(str(round(monthly_payment, 2))),
                "updated_at": datetime.utcnow(),
            })
    elif decision == "declined":
        application.update({
            "status": "declined",
            "updated_at": datetime.utcnow(),
        })
    else:  # manual_review
        application.update({
            "status": "under_review",
            "updated_at": datetime.utcnow(),
        })
    
    # Create decision record
    decision_record = {
        "id": str(uuid.uuid4()),
        "application_id": data.application_id,
        "decision": decision,
        "interest_rate": interest_rate,
        "approved_amount": approved_amount,
        "reason_codes": reason_codes,
        "decision_factors": decision_factors,
        "created_at": datetime.utcnow(),
    }
    
    store[DECISIONS_COLLECTION][decision_record["id"]] = decision_record
    return decision_record

def upload_document(store: dict[str, Any], file, application_id: str, document_type: str) -> dict:
    """Upload and process document"""
    if application_id not in store[APPLICATIONS_COLLECTION]:
        raise ValueError("Application not found")
    
    # Validate file type and size
    allowed_types = ["application/pdf", "image/jpeg", "image/png"]
    max_size = 10 * 1024 * 1024  # 10MB
    
    if file.content_type not in allowed_types:
        raise ValueError("Invalid file type. Only PDF, JPG, and PNG are allowed.")
    
    if file.size > max_size:
        raise ValueError("File size exceeds 10MB limit.")
    
    # Create document record
    document_record = {
        "id": str(uuid.uuid4()),
        "application_id": application_id,
        "document_type": document_type,
        "file_name": file.filename,
        "file_size": file.size,
        "mime_type": file.content_type,
        "status": "uploaded",
        "upload_url": f"/documents/{str(uuid.uuid4())}/download",
        "created_at": datetime.utcnow(),
    }
    
    store[DOCUMENTS_COLLECTION][document_record["id"]] = document_record
    return document_record

def initiate_signature(store: dict[str, Any], document_id: str, signer_email: str) -> Optional[dict]:
    """Initiate document e-signature process"""
    document = store[DOCUMENTS_COLLECTION].get(document_id)
    if not document:
        return None
    
    # Generate signature session
    signature_id = str(uuid.uuid4())
    signature_url = f"https://signature.example.com/sign/{signature_id}"
    
    return {
        "signature_url": signature_url,
        "signature_id": signature_id,
    }

def process_payment(store: dict[str, Any], data: PaymentRequest) -> dict:
    """Process payment transaction"""
    if data.application_id not in store[APPLICATIONS_COLLECTION]:
        raise ValueError("Application not found")
    
    application = store[APPLICATIONS_COLLECTION][data.application_id]
    if application["status"] != "funded":
        raise ValueError("Application must be funded to process payments")
    
    # Create payment record
    payment_record = {
        "id": str(uuid.uuid4()),
        "application_id": data.application_id,
        "amount": data.amount,
        "payment_method": data.payment_method,
        "status": "pending",
        "payment_date": datetime.utcnow(),
        "transaction_id": f"TXN-{str(uuid.uuid4())[:8].upper()}",
        "created_at": datetime.utcnow(),
    }
    
    # Simulate payment processing
    success_rate = 0.9 if data.payment_method == "ach" else 0.95
    if random.random() < success_rate:
        payment_record["status"] = "completed"
    else:
        payment_record["status"] = "failed"
    
    store[PAYMENTS_COLLECTION][payment_record["id"]] = payment_record
    return payment_record

def get_payments(store: dict[str, Any], application_id: str = None, status: str = None,
                 page: int = 1, page_size: int = 20) -> dict:
    """List payments with filtering"""
    items = list(store[PAYMENTS_COLLECTION].values())
    
    # Apply filters
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by payment date descending
    items.sort(key=lambda i: i.get("payment_date", datetime.min), reverse=True)
    
    # Paginate
    total_count = len(items)
    start = (page - 1) * page_size
    paginated_items = items[start : start + page_size]
    
    return {
        "payments": paginated_items,
        "total_count": total_count,
        "page": page,
        "page_size": page_size
    }

def setup_autopay(store: dict[str, Any], data: AutopayRequest) -> dict:
    """Set up automatic payment schedule"""
    if data.application_id not in store[APPLICATIONS_COLLECTION]:
        raise ValueError("Application not found")
    
    application = store[APPLICATIONS_COLLECTION][data.application_id]
    if application["status"] != "funded":
        raise ValueError("Application must be funded to set up autopay")
    
    # Calculate next payment date
    today = date.today()
    if data.payment_day <= today.day:
        # Next month
        if today.month == 12:
            next_payment_date = date(today.year + 1, 1, data.payment_day)
        else:
            next_payment_date = date(today.year, today.month + 1, data.payment_day)
    else:
        # This month
        next_payment_date = date(today.year, today.month, data.payment_day)
    
    # Create autopay record
    autopay_record = {
        "id": str(uuid.uuid4()),
        "application_id": data.application_id,
        "payment_method": data.payment_method,
        "payment_day": data.payment_day,
        "status": "active",
        "next_payment_date": next_payment_date,
        "created_at": datetime.utcnow(),
    }
    
    store[AUTOPAYS_COLLECTION][autopay_record["id"]] = autopay_record
    return autopay_record

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[APPLICATIONS_COLLECTION]:
        return  # Already seeded
    
    from src.schemas import ApplicationRequest, ApplicantData, AddressData, VehicleData
    
    # Sample applications
    sample_applications = [
        ApplicationRequest(
            loan_type="personal",
            loan_amount=Decimal("15000.00"),
            loan_term=36,
            purpose="Debt consolidation",
            applicant=ApplicantData(
                first_name="John",
                last_name="Smith",
                email="john.smith@email.com",
                phone="555-0101",
                ssn="123-45-6789",
                date_of_birth=date(1985, 3, 15),
                annual_income=Decimal("75000.00"),
                employment_status="employed",
                employer_name="Tech Corp",
                job_title="Software Engineer",
                address=AddressData(
                    street="123 Main St",
                    city="San Francisco",
                    state="CA",
                    zip_code="94102"
                )
            )
        ),
        ApplicationRequest(
            loan_type="auto",
            loan_amount=Decimal("25000.00"),
            loan_term=60,
            purpose="Vehicle purchase",
            applicant=ApplicantData(
                first_name="Sarah",
                last_name="Johnson",
                email="sarah.johnson@email.com",
                phone="555-0102",
                ssn="987-65-4321",
                date_of_birth=date(1990, 7, 22),
                annual_income=Decimal("65000.00"),
                employment_status="employed",
                employer_name="Healthcare Plus",
                job_title="Nurse",
                address=AddressData(
                    street="456 Oak Ave",
                    city="Austin",
                    state="TX",
                    zip_code="73301"
                )
            ),
            vehicle=VehicleData(
                vin="1HGBH41JXMN109186",
                year=2021,
                make="Honda",
                model="Civic",
                trim="EX",
                mileage=15000,
                estimated_value=Decimal("22000.00")
            )
        ),
        ApplicationRequest(
            loan_type="personal",
            loan_amount=Decimal("8000.00"),
            loan_term=24,
            purpose="Home improvement",
            applicant=ApplicantData(
                first_name="Michael",
                last_name="Davis",
                email="michael.davis@email.com",
                phone="555-0103",
                ssn="456-78-9012",
                date_of_birth=date(1975, 12, 8),
                annual_income=Decimal("85000.00"),
                employment_status="self_employed",
                employer_name="Davis Consulting",
                job_title="Consultant",
                address=AddressData(
                    street="789 Pine Blvd",
                    city="Denver",
                    state="CO",
                    zip_code="80202"
                )
            )
        ),
    ]
    
    # Create sample applications
    for app_data in sample_applications:
        create_application(store, app_data)
    
    # Submit and process first two applications
    applications = list(store[APPLICATIONS_COLLECTION].values())
    
    if len(applications) >= 2:
        # Submit first application and process it fully
        submit_application(store, applications[0]["id"])
        
        # Submit second application
        submit_application(store, applications[1]["id"])
        
        # Mark first application as funded
        applications[0]["status"] = "funded"
        applications[0]["updated_at"] = datetime.utcnow()