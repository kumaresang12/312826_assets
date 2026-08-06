import uuid
import random
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ApplicationCreate, ApplicationUpdate,
    DocumentCreate,
    ReviewCreate, ReviewUpdate,
    NotificationCreate,
)


# Collection keys
APPLICATIONS = "applications"
DOCUMENTS = "documents"
REVIEWS = "reviews"
NOTIFICATIONS = "notifications"


def _mask_ssn(ssn: str) -> str:
    """Mask SSN to show only last 4 digits."""
    if len(ssn) >= 4:
        return f"***-**-{ssn[-4:]}"
    return "***-**-****"


def _next_application_number(store: dict[str, Any]) -> str:
    """Generate next sequential application number."""
    count = len(store[APPLICATIONS])
    return f"APP-{count + 1:06d}"


def _calculate_risk_score(data: dict) -> int:
    """Calculate risk score based on loan amount and employment status."""
    score = 0
    loan_amount = data.get("loan_amount", 0)
    if loan_amount > 75000:
        score += 40
    elif loan_amount > 50000:
        score += 30
    elif loan_amount > 25000:
        score += 20
    else:
        score += 10
    employment_status = data.get("employment_status", "employed")
    if employment_status == "unemployed":
        score += 40
    elif employment_status == "self_employed":
        score += 20
    elif employment_status == "retired":
        score += 15
    else:
        score += 5
    annual_income = data.get("annual_income", 0)
    if annual_income < 30000:
        score += 20
    elif annual_income < 50000:
        score += 10
    return min(score, 100)


def _determine_risk_tier(risk_score: int) -> str:
    """Determine risk tier based on risk score."""
    if risk_score <= 25:
        return "auto_approve"
    elif risk_score <= 50:
        return "single_review"
    elif risk_score <= 75:
        return "dual_approval"
    else:
        return "auto_reject"


def _compute_is_overdue(review: dict) -> bool:
    """Compute if a review is overdue."""
    if review.get("status") == "completed":
        return False
    due_date = review.get("due_date")
    if not due_date:
        return False
    if isinstance(due_date, str):
        due_date = datetime.fromisoformat(due_date.replace("Z", "+00:00"))
    return datetime.utcnow() > due_date.replace(tzinfo=None)


def _add_computed_fields_to_application(app: dict) -> dict:
    """Add computed fields to application response."""
    result = dict(app)
    result["applicant_ssn_masked"] = _mask_ssn(app.get("applicant_ssn", ""))
    if app.get("monthly_expenses") and app.get("annual_income") and app.get("annual_income") > 0:
        result["dti_ratio"] = round((app["monthly_expenses"] * 12) / app["annual_income"], 2)
    return result


def _add_computed_fields_to_review(review: dict) -> dict:
    """Add computed fields to review response."""
    result = dict(review)
    result["is_overdue"] = _compute_is_overdue(review)
    return result


# Application Functions
def create_application(store: dict[str, Any], data: ApplicationCreate) -> dict:
    """Create new application in draft status."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "application_number": _next_application_number(store),
        **data.model_dump(),
        "status": "draft",
        "risk_tier": None,
        "risk_score": None,
        "credit_score": None,
        "dti_ratio": None,
        "decision": None,
        "decision_reason": None,
        "decided_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[APPLICATIONS][record_id] = record
    return _add_computed_fields_to_application(record)


def get_applications(
    store: dict[str, Any],
    status: str = None,
    risk_tier: str = None,
    applicant_email: str = None,
    min_amount: float = None,
    max_amount: float = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List applications with filtering, sorting, and pagination."""
    items = list(store[APPLICATIONS].values())
    if status:
        items = [i for i in items if i.get("status") == status]
    if risk_tier:
        items = [i for i in items if i.get("risk_tier") == risk_tier]
    if applicant_email:
        email_lower = applicant_email.lower()
        items = [i for i in items if email_lower in str(i.get("applicant_email", "")).lower()]
    if min_amount is not None:
        items = [i for i in items if i.get("loan_amount", 0) >= min_amount]
    if max_amount is not None:
        items = [i for i in items if i.get("loan_amount", 0) <= max_amount]
    if sort_by == "applicant_name":
        items.sort(
            key=lambda i: f"{i.get('applicant_last_name', '')} {i.get('applicant_first_name', '')}".lower(),
            reverse=(order == "desc")
        )
    else:
        reverse = (order == "desc")
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    return {
        "items": [_add_computed_fields_to_application(i) for i in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    """Return application by ID."""
    record = store[APPLICATIONS].get(application_id)
    if not record:
        return None
    return _add_computed_fields_to_application(record)


def update_application(store: dict[str, Any], application_id: str, data: ApplicationUpdate) -> Optional[dict]:
    """Update an application."""
    record = store[APPLICATIONS].get(application_id)
    if not record:
        return None
    if record.get("status") not in ["draft", "info_requested"]:
        return {"error": "Application can only be updated when status is draft or info_requested"}
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _add_computed_fields_to_application(record)


def delete_application(store: dict[str, Any], application_id: str) -> Optional[bool]:
    """Delete an application."""
    record = store[APPLICATIONS].get(application_id)
    if not record:
        return None
    if record.get("status") != "draft":
        return {"error": "Application can only be deleted when status is draft"}
    doc_ids_to_delete = [d["id"] for d in store[DOCUMENTS].values() if d.get("application_id") == application_id]
    for doc_id in doc_ids_to_delete:
        del store[DOCUMENTS][doc_id]
    review_ids_to_delete = [r["id"] for r in store[REVIEWS].values() if r.get("application_id") == application_id]
    for review_id in review_ids_to_delete:
        del store[REVIEWS][review_id]
    del store[APPLICATIONS][application_id]
    return True


def submit_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    """Submit application for review."""
    record = store[APPLICATIONS].get(application_id)
    if not record:
        return None
    if not record.get("fcra_consent"):
        return {"error": "FCRA consent is required to submit application"}
    if not record.get("tila_acknowledged"):
        return {"error": "TILA acknowledgment is required to submit application"}
    docs = [d for d in store[DOCUMENTS].values() if d.get("application_id") == application_id]
    if not docs:
        return {"error": "At least one document is required to submit application"}
    risk_score = _calculate_risk_score(record)
    risk_tier = _determine_risk_tier(risk_score)
    record["risk_score"] = risk_score
    record["risk_tier"] = risk_tier
    record["status"] = "submitted"
    record["updated_at"] = datetime.utcnow()
    return _add_computed_fields_to_application(record)


# Document Functions
def create_document(store: dict[str, Any], data: DocumentCreate) -> dict:
    """Create a new document."""
    if data.application_id not in store[APPLICATIONS]:
        return {"error": "Application not found"}
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "validation_status": "pending",
        "validation_score": None,
        "validation_flag": None,
        "validation_notes": None,
        "validated_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[DOCUMENTS][record_id] = record
    return record


def get_documents(
    store: dict[str, Any],
    application_id: str = None,
    document_type: str = None,
    validation_status: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List documents with filtering and pagination."""
    items = list(store[DOCUMENTS].values())
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    if validation_status:
        items = [i for i in items if i.get("validation_status") == validation_status]
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    """Return document by ID."""
    return store[DOCUMENTS].get(document_id)


def delete_document(store: dict[str, Any], document_id: str) -> Optional[bool]:
    """Delete a document."""
    record = store[DOCUMENTS].get(document_id)
    if not record:
        return None
    app = store[APPLICATIONS].get(record.get("application_id"))
    if app and app.get("status") != "draft":
        return {"error": "Document can only be deleted when parent application status is draft"}
    del store[DOCUMENTS][document_id]
    return True


def validate_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    """Trigger document validation."""
    record = store[DOCUMENTS].get(document_id)
    if not record:
        return None
    validation_score = random.randint(60, 100)
    if validation_score >= 80:
        validation_flag = "green"
        validation_status = "validated"
    elif validation_score >= 60:
        validation_flag = "amber"
        validation_status = "manual_review"
    else:
        validation_flag = "red"
        validation_status = "failed"
    record["validation_score"] = validation_score
    record["validation_flag"] = validation_flag
    record["validation_status"] = validation_status
    record["validation_notes"] = f"Automated validation completed with score {validation_score}"
    record["validated_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    return record


# Review Functions
def create_review(store: dict[str, Any], data: ReviewCreate) -> dict:
    """Create a review task."""
    if data.application_id not in store[APPLICATIONS]:
        return {"error": "Application not found"}
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    if data.due_date:
        due_date = data.due_date
    elif data.review_type == "first_approval":
        due_date = now + timedelta(hours=24)
    else:
        due_date = now + timedelta(hours=48)
    record = {
        "id": record_id,
        "application_id": data.application_id,
        "review_type": data.review_type,
        "reviewer_id": data.reviewer_id,
        "reviewer_name": None,
        "status": "pending",
        "decision": None,
        "decision_notes": None,
        "denial_reason_code": None,
        "due_date": due_date,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[REVIEWS][record_id] = record
    return _add_computed_fields_to_review(record)


def get_reviews(
    store: dict[str, Any],
    application_id: str = None,
    reviewer_id: str = None,
    status: str = None,
    decision: str = None,
    review_type: str = None,
    is_overdue: bool = None,
    sort_by: str = "created_at",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List reviews with filtering and pagination."""
    items = list(store[REVIEWS].values())
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    if reviewer_id:
        items = [i for i in items if i.get("reviewer_id") == reviewer_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if decision:
        items = [i for i in items if i.get("decision") == decision]
    if review_type:
        items = [i for i in items if i.get("review_type") == review_type]
    if is_overdue is not None:
        items = [i for i in items if _compute_is_overdue(i) == is_overdue]
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    return {
        "items": [_add_computed_fields_to_review(i) for i in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_review(store: dict[str, Any], review_id: str) -> Optional[dict]:
    """Return review by ID."""
    record = store[REVIEWS].get(review_id)
    if not record:
        return None
    return _add_computed_fields_to_review(record)


def update_review(store: dict[str, Any], review_id: str, data: ReviewUpdate) -> Optional[dict]:
    """Update review with decision."""
    record = store[REVIEWS].get(review_id)
    if not record:
        return None
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    if data.decision:
        record["completed_at"] = datetime.utcnow()
        record["status"] = "completed"
        app = store[APPLICATIONS].get(record.get("application_id"))
        if app:
            if data.decision == "rejected":
                app["status"] = "rejected"
                app["decision"] = "rejected"
                app["decision_reason"] = data.decision_notes
                app["decided_at"] = datetime.utcnow()
                app["updated_at"] = datetime.utcnow()
            elif data.decision == "request_info":
                app["status"] = "info_requested"
                app["updated_at"] = datetime.utcnow()
            elif data.decision == "approved":
                risk_tier = app.get("risk_tier")
                if risk_tier == "dual_approval":
                    reviews = [r for r in store[REVIEWS].values() if r.get("application_id") == app["id"]]
                    first_approved = any(r.get("review_type") == "first_approval" and r.get("decision") == "approved" for r in reviews)
                    second_approved = any(r.get("review_type") == "second_approval" and r.get("decision") == "approved" for r in reviews)
                    if first_approved and second_approved:
                        app["status"] = "approved"
                        app["decision"] = "approved"
                        app["decision_reason"] = "All required approvals completed"
                        app["decided_at"] = datetime.utcnow()
                        app["updated_at"] = datetime.utcnow()
                else:
                    app["status"] = "approved"
                    app["decision"] = "approved"
                    app["decision_reason"] = data.decision_notes
                    app["decided_at"] = datetime.utcnow()
                    app["updated_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    return _add_computed_fields_to_review(record)


def assign_review(store: dict[str, Any], review_id: str, reviewer_id: str) -> Optional[dict]:
    """Assign review to a reviewer."""
    record = store[REVIEWS].get(review_id)
    if not record:
        return None
    if not reviewer_id:
        return {"error": "Reviewer ID is required"}
    record["reviewer_id"] = reviewer_id
    record["status"] = "in_progress"
    record["updated_at"] = datetime.utcnow()
    return _add_computed_fields_to_review(record)


# Notification Functions
def create_notification(store: dict[str, Any], data: NotificationCreate) -> dict:
    """Create a notification."""
    if data.application_id and data.application_id not in store[APPLICATIONS]:
        return {"error": "Application not found"}
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "is_read": False,
        "read_at": None,
        "created_at": now,
    }
    store[NOTIFICATIONS][record_id] = record
    return record


def get_notifications(
    store: dict[str, Any],
    recipient_id: str,
    is_read: bool = None,
    notification_type: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List notifications for a recipient."""
    items = list(store[NOTIFICATIONS].values())
    items = [i for i in items if i.get("recipient_id") == recipient_id]
    if is_read is not None:
        items = [i for i in items if i.get("is_read") == is_read]
    if notification_type:
        items = [i for i in items if i.get("notification_type") == notification_type]
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    """Mark notification as read."""
    record = store[NOTIFICATIONS].get(notification_id)
    if not record:
        return None
    record["is_read"] = True
    record["read_at"] = datetime.utcnow()
    return record


def mark_all_notifications_read(store: dict[str, Any], recipient_id: str) -> dict:
    """Mark all notifications as read for a recipient."""
    count = 0
    now = datetime.utcnow()
    for record in store[NOTIFICATIONS].values():
        if record.get("recipient_id") == recipient_id and not record.get("is_read"):
            record["is_read"] = True
            record["read_at"] = now
            count += 1
    return {"updated_count": count}


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get dashboard statistics."""
    applications = list(store[APPLICATIONS].values())
    reviews = list(store[REVIEWS].values())
    total_applications = len(applications)
    pending_review = sum(1 for a in applications if a.get("status") == "under_review")
    now = datetime.utcnow()
    first_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    approved_this_month = sum(
        1 for a in applications
        if a.get("decision") == "approved" and a.get("decided_at") and a.get("decided_at") >= first_of_month
    )
    rejected_this_month = sum(
        1 for a in applications
        if a.get("decision") == "rejected" and a.get("decided_at") and a.get("decided_at") >= first_of_month
    )
    completed_reviews = [r for r in reviews if r.get("status") == "completed" and r.get("completed_at")]
    if completed_reviews:
        total_hours = sum(
            (r["completed_at"] - r["created_at"]).total_seconds() / 3600
            for r in completed_reviews
        )
        average_review_time_hours = round(total_hours / len(completed_reviews), 2)
    else:
        average_review_time_hours = 0.0
    overdue_reviews = sum(1 for r in reviews if _compute_is_overdue(r))
    applications_by_status = {}
    for app in applications:
        status = app.get("status", "unknown")
        applications_by_status[status] = applications_by_status.get(status, 0) + 1
    applications_by_risk_tier = {}
    for app in applications:
        risk_tier = app.get("risk_tier")
        if risk_tier:
            applications_by_risk_tier[risk_tier] = applications_by_risk_tier.get(risk_tier, 0) + 1
    return {
        "total_applications": total_applications,
        "pending_review": pending_review,
        "approved_this_month": approved_this_month,
        "rejected_this_month": rejected_this_month,
        "average_review_time_hours": average_review_time_hours,
        "overdue_reviews": overdue_reviews,
        "applications_by_status": applications_by_status,
        "applications_by_risk_tier": applications_by_risk_tier,
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    if store[APPLICATIONS]:
        return
    
    reviewer_id_1 = str(uuid.uuid4())
    reviewer_id_2 = str(uuid.uuid4())
    recipient_id = str(uuid.uuid4())
    
    app1 = create_application(store, ApplicationCreate(
        applicant_first_name="John",
        applicant_last_name="Smith",
        applicant_email="john.smith@email.com",
        applicant_phone="555-123-4567",
        applicant_ssn="123-45-6789",
        applicant_dob=date(1985, 3, 15),
        applicant_address="123 Main Street",
        applicant_city="Springfield",
        applicant_state="IL",
        applicant_zip="62701",
        employment_status="employed",
        employer_name="Acme Corporation",
        annual_income=75000.00,
        monthly_expenses=2500.00,
        loan_amount=15000.00,
        loan_purpose="debt_consolidation",
        loan_term_months=36,
        fcra_consent=True,
        tila_acknowledged=True,
    ))
    
    app2 = create_application(store, ApplicationCreate(
        applicant_first_name="Sarah",
        applicant_last_name="Johnson",
        applicant_email="sarah.johnson@email.com",
        applicant_phone="555-234-5678",
        applicant_ssn="234-56-7890",
        applicant_dob=date(1990, 7, 22),
        applicant_address="456 Oak Avenue",
        applicant_city="Chicago",
        applicant_state="IL",
        applicant_zip="60601",
        employment_status="self_employed",
        employer_name="Johnson Consulting LLC",
        annual_income=95000.00,
        monthly_expenses=3200.00,
        loan_amount=25000.00,
        loan_purpose="home_improvement",
        loan_term_months=48,
        fcra_consent=True,
        tila_acknowledged=True,
    ))
    
    app3 = create_application(store, ApplicationCreate(
        applicant_first_name="Michael",
        applicant_last_name="Williams",
        applicant_email="michael.williams@email.com",
        applicant_phone="555-345-6789",
        applicant_ssn="345-67-8901",
        applicant_dob=date(1978, 11, 8),
        applicant_address="789 Pine Road",
        applicant_city="Aurora",
        applicant_state="IL",
        applicant_zip="60502",
        employment_status="employed",
        employer_name="Tech Solutions Inc",
        annual_income=120000.00,
        monthly_expenses=4000.00,
        loan_amount=50000.00,
        loan_purpose="major_purchase",
        loan_term_months=60,
        fcra_consent=True,
        tila_acknowledged=True,
    ))
    
    app4 = create_application(store, ApplicationCreate(
        applicant_first_name="Emily",
        applicant_last_name="Brown",
        applicant_email="emily.brown@email.com",
        applicant_phone="555-456-7890",
        applicant_ssn="456-78-9012",
        applicant_dob=date(1995, 5, 30),
        applicant_address="321 Elm Street",
        applicant_city="Naperville",
        applicant_state="IL",
        applicant_zip="60540",
        employment_status="employed",
        employer_name="Healthcare Partners",
        annual_income=55000.00,
        monthly_expenses=1800.00,
        loan_amount=8000.00,
        loan_purpose="medical",
        loan_term_months=24,
        fcra_consent=False,
        tila_acknowledged=False,
    ))
    
    create_document(store, DocumentCreate(
        application_id=app1["id"],
        document_type="government_id",
        file_name="drivers_license_john_smith.pdf",
        file_url="https://storage.example.com/docs/dl_john_smith.pdf",
    ))
    
    create_document(store, DocumentCreate(
        application_id=app1["id"],
        document_type="income_proof",
        file_name="paystub_john_smith.pdf",
        file_url="https://storage.example.com/docs/paystub_john_smith.pdf",
    ))
    
    create_document(store, DocumentCreate(
        application_id=app2["id"],
        document_type="government_id",
        file_name="passport_sarah_johnson.pdf",
        file_url="https://storage.example.com/docs/passport_sarah_johnson.pdf",
    ))
    
    create_document(store, DocumentCreate(
        application_id=app2["id"],
        document_type="bank_statement",
        file_name="bank_statement_sarah_johnson.pdf",
        file_url="https://storage.example.com/docs/bank_sarah_johnson.pdf",
    ))
    
    create_document(store, DocumentCreate(
        application_id=app3["id"],
        document_type="government_id",
        file_name="drivers_license_michael_williams.pdf",
        file_url="https://storage.example.com/docs/dl_michael_williams.pdf",
    ))
    
    create_document(store, DocumentCreate(
        application_id=app3["id"],
        document_type="income_proof",
        file_name="w2_michael_williams.pdf",
        file_url="https://storage.example.com/docs/w2_michael_williams.pdf",
    ))
    
    create_document(store, DocumentCreate(
        application_id=app3["id"],
        document_type="address_proof",
        file_name="utility_bill_michael_williams.pdf",
        file_url="https://storage.example.com/docs/utility_michael_williams.pdf",
    ))
    
    submit_application(store, app1["id"])
    submit_application(store, app2["id"])
    submit_application(store, app3["id"])
    
    store[APPLICATIONS][app1["id"]]["status"] = "under_review"
    store[APPLICATIONS][app2["id"]]["status"] = "under_review"
    
    create_review(store, ReviewCreate(
        application_id=app1["id"],
        review_type="first_approval",
        reviewer_id=reviewer_id_1,
    ))
    
    create_review(store, ReviewCreate(
        application_id=app2["id"],
        review_type="first_approval",
        reviewer_id=reviewer_id_2,
    ))
    
    create_review(store, ReviewCreate(
        application_id=app3["id"],
        review_type="first_approval",
    ))
    
    create_notification(store, NotificationCreate(
        recipient_id=recipient_id,
        application_id=app1["id"],
        notification_type="application_submitted",
        title="Application Submitted",
        message="Your loan application APP-000001 has been submitted for review.",
    ))
    
    create_notification(store, NotificationCreate(
        recipient_id=recipient_id,
        application_id=app2["id"],
        notification_type="review_started",
        title="Review Started",
        message="A reviewer has started reviewing your application APP-000002.",
    ))
    
    create_notification(store, NotificationCreate(
        recipient_id=reviewer_id_1,
        application_id=app1["id"],
        notification_type="review_started",
        title="New Review Assigned",
        message="You have been assigned to review application APP-000001.",
    ))