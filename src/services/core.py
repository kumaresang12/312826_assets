import uuid
import random
from datetime import datetime, timedelta, date
from typing import Any, Optional
from src.schemas import (
    ApplicationCreate, ApplicationUpdate,
    DocumentCreate,
    ReviewUpdate, ReviewDecisionCreate,
    UserCreate, UserUpdate,
    BusinessRuleCreate, BusinessRuleUpdate
)

_APPLICATIONS = "applications"
_DOCUMENTS = "documents"
_REVIEWS = "reviews"
_DECISIONS = "decisions"
_USERS = "users"
_NOTIFICATIONS = "notifications"
_BUSINESS_RULES = "business_rules"


def _generate_application_number() -> str:
    return f"APP-{random.randint(100000, 999999)}"


def _mask_ssn(ssn: str) -> str:
    if len(ssn) >= 4:
        return f"***-**-{ssn[-4:]}"
    return "***-**-****"


def _calculate_risk_tier(credit_score: Optional[int]) -> Optional[str]:
    if credit_score is None:
        return None
    if credit_score < 620:
        return "very_high"
    elif credit_score < 670:
        return "high"
    elif credit_score < 720:
        return "medium"
    else:
        return "low"


def _calculate_dti_ratio(monthly_expenses: Optional[float], annual_income: float) -> Optional[float]:
    if monthly_expenses is None or annual_income <= 0:
        return None
    monthly_income = annual_income / 12
    return round((monthly_expenses / monthly_income) * 100, 2)


def _needs_dual_approval(credit_score: Optional[int], dti_ratio: Optional[float], loan_amount: float) -> bool:
    if credit_score is not None and credit_score < 620:
        return True
    if dti_ratio is not None and dti_ratio > 45:
        return True
    if loan_amount > 50000:
        return True
    return False


def _calculate_sla_due(priority: str) -> datetime:
    now = datetime.utcnow()
    hours_map = {"urgent": 24, "high": 48, "medium": 72, "low": 96}
    hours = hours_map.get(priority, 72)
    return now + timedelta(hours=hours)


def _determine_priority(risk_tier: Optional[str], loan_amount: float) -> str:
    if risk_tier == "very_high" or loan_amount > 75000:
        return "urgent"
    elif risk_tier == "high" or loan_amount > 50000:
        return "high"
    elif risk_tier == "medium":
        return "medium"
    else:
        return "low"


def _format_application_response(app: dict) -> dict:
    result = {**app}
    result["ssn_masked"] = _mask_ssn(app.get("ssn_encrypted", ""))
    if "ssn_encrypted" in result:
        del result["ssn_encrypted"]
    return result


def _format_user_response(user: dict) -> dict:
    result = {**user}
    result["full_name"] = f"{user['first_name']} {user['last_name']}"
    return result


def _format_review_response(store: dict[str, Any], review: dict) -> dict:
    result = {**review}
    now = datetime.utcnow()
    result["is_sla_breached"] = review["sla_due_at"] < now and review["status"] != "completed"
    
    app = store[_APPLICATIONS].get(review["application_id"])
    if app:
        result["application"] = _format_application_response(app)
    
    if review.get("reviewer_id"):
        reviewer = store[_USERS].get(review["reviewer_id"])
        if reviewer:
            result["reviewer_name"] = f"{reviewer['first_name']} {reviewer['last_name']}"
    
    return result


def _create_notification(store: dict[str, Any], user_id: str, notification_type: str,
                         title: str, message: str, reference_type: str, reference_id: str) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    notification = {
        "id": record_id,
        "user_id": user_id,
        "notification_type": notification_type,
        "title": title,
        "message": message,
        "reference_type": reference_type,
        "reference_id": reference_id,
        "is_read": False,
        "created_at": now,
    }
    store[_NOTIFICATIONS][record_id] = notification
    return notification


# Application Functions
def create_application(store: dict[str, Any], data: ApplicationCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "application_number": _generate_application_number(),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "email": data.email,
        "phone": data.phone,
        "date_of_birth": data.date_of_birth,
        "ssn_encrypted": data.ssn,
        "address_street": data.address_street,
        "address_city": data.address_city,
        "address_state": data.address_state,
        "address_zip": data.address_zip,
        "employment_status": data.employment_status,
        "employer_name": data.employer_name,
        "job_title": data.job_title,
        "years_employed": data.years_employed,
        "annual_income": data.annual_income,
        "monthly_expenses": data.monthly_expenses,
        "loan_amount": data.loan_amount,
        "loan_purpose": data.loan_purpose,
        "loan_term_months": data.loan_term_months,
        "status": "draft",
        "risk_tier": None,
        "credit_score": None,
        "dti_ratio": None,
        "assigned_reviewer_id": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_APPLICATIONS][record_id] = record
    return _format_application_response(record)


def get_applications(store: dict[str, Any], status: Optional[str] = None,
                     risk_tier: Optional[str] = None, assigned_to: Optional[str] = None,
                     search: Optional[str] = None, sort_by: str = "created_at",
                     order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_APPLICATIONS].values())
    
    if status:
        items = [i for i in items if i.get("status") == status]
    if risk_tier:
        items = [i for i in items if i.get("risk_tier") == risk_tier]
    if assigned_to:
        items = [i for i in items if i.get("assigned_reviewer_id") == assigned_to]
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("application_number", "").lower() or
            search_lower in i.get("email", "").lower() or
            search_lower in f"{i.get('first_name', '')} {i.get('last_name', '')}".lower()
        )]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_format_application_response(i) for i in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    app = store[_APPLICATIONS].get(application_id)
    if not app:
        return None
    return _format_application_response(app)


def update_application(store: dict[str, Any], application_id: str, data: ApplicationUpdate) -> Optional[dict]:
    record = store[_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record["status"] != "draft":
        immutable_fields = {"date_of_birth", "ssn"}
        update_data = data.model_dump(exclude_unset=True)
        for field in immutable_fields:
            if field in update_data:
                return {"error": f"Cannot modify {field} after submission"}
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field not in {"ssn", "date_of_birth"} or record["status"] == "draft":
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _format_application_response(record)


def delete_application(store: dict[str, Any], application_id: str) -> Optional[bool]:
    record = store[_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record["status"] != "draft":
        return {"error": "Only draft applications can be deleted"}
    
    docs_to_delete = [doc_id for doc_id, doc in store[_DOCUMENTS].items() 
                      if doc["application_id"] == application_id]
    for doc_id in docs_to_delete:
        del store[_DOCUMENTS][doc_id]
    
    del store[_APPLICATIONS][application_id]
    return True


def submit_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store[_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record["status"] != "draft":
        return {"error": "Only draft applications can be submitted"}
    
    docs = [d for d in store[_DOCUMENTS].values() if d["application_id"] == application_id]
    doc_types = {d["document_type"] for d in docs}
    
    required_docs = {"id_document", "proof_of_income"}
    missing_docs = required_docs - doc_types
    if missing_docs:
        return {"error": f"Missing required documents: {', '.join(missing_docs)}"}
    
    credit_score = random.randint(550, 800)
    dti_ratio = _calculate_dti_ratio(record.get("monthly_expenses"), record["annual_income"])
    risk_tier = _calculate_risk_tier(credit_score)
    
    record["status"] = "submitted"
    record["credit_score"] = credit_score
    record["dti_ratio"] = dti_ratio
    record["risk_tier"] = risk_tier
    record["updated_at"] = datetime.utcnow()
    
    needs_dual = _needs_dual_approval(credit_score, dti_ratio, record["loan_amount"])
    priority = _determine_priority(risk_tier, record["loan_amount"])
    
    review_id = str(uuid.uuid4())
    now = datetime.utcnow()
    review = {
        "id": review_id,
        "application_id": application_id,
        "review_type": "dual_first" if needs_dual else "single",
        "status": "pending",
        "priority": priority,
        "reviewer_id": None,
        "sla_due_at": _calculate_sla_due(priority),
        "started_at": None,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_REVIEWS][review_id] = review
    
    record["status"] = "under_review"
    
    return _format_application_response(record)


# Document Functions
def list_application_documents(store: dict[str, Any], application_id: str) -> Optional[dict]:
    if application_id not in store[_APPLICATIONS]:
        return None
    
    docs = [d for d in store[_DOCUMENTS].values() if d["application_id"] == application_id]
    return {"items": docs}


def upload_document(store: dict[str, Any], application_id: str, data: DocumentCreate) -> Optional[dict]:
    app = store[_APPLICATIONS].get(application_id)
    if not app:
        return None
    
    if app["status"] != "draft":
        return {"error": "Documents can only be uploaded for draft applications"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "application_id": application_id,
        "document_type": data.document_type,
        "file_name": data.file_name,
        "file_url": data.file_url,
        "validation_status": "pending",
        "validation_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_DOCUMENTS][record_id] = record
    return record


def delete_document(store: dict[str, Any], document_id: str) -> Optional[bool]:
    doc = store[_DOCUMENTS].get(document_id)
    if not doc:
        return None
    
    app = store[_APPLICATIONS].get(doc["application_id"])
    if app and app["status"] != "draft":
        return {"error": "Documents can only be deleted for draft applications"}
    
    del store[_DOCUMENTS][document_id]
    return True


# Review Functions
def get_reviews(store: dict[str, Any], status: Optional[str] = None,
                reviewer_id: Optional[str] = None, priority: Optional[str] = None,
                sort_by: str = "sla_due_at", order: str = "asc",
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_REVIEWS].values())
    
    if status:
        items = [i for i in items if i.get("status") == status]
    if reviewer_id:
        items = [i for i in items if i.get("reviewer_id") == reviewer_id]
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_format_review_response(store, i) for i in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_review(store: dict[str, Any], review_id: str) -> Optional[dict]:
    review = store[_REVIEWS].get(review_id)
    if not review:
        return None
    return _format_review_response(store, review)


def update_review(store: dict[str, Any], review_id: str, data: ReviewUpdate) -> Optional[dict]:
    record = store[_REVIEWS].get(review_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "status" in update_data and update_data["status"] == "in_progress" and record["status"] == "pending":
        record["started_at"] = datetime.utcnow()
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _format_review_response(store, record)


def assign_review(store: dict[str, Any], review_id: str, reviewer_id: str) -> Optional[dict]:
    review = store[_REVIEWS].get(review_id)
    if not review:
        return None
    
    user = store[_USERS].get(reviewer_id)
    if not user:
        return {"error": "Reviewer not found"}
    
    if user["role"] not in ["underwriter", "senior_underwriter"]:
        return {"error": "User must be an underwriter or senior underwriter"}
    
    review["reviewer_id"] = reviewer_id
    review["updated_at"] = datetime.utcnow()
    
    app = store[_APPLICATIONS].get(review["application_id"])
    if app:
        app["assigned_reviewer_id"] = reviewer_id
        app["updated_at"] = datetime.utcnow()
    
    _create_notification(
        store, reviewer_id, "assignment",
        "New Review Assignment",
        f"You have been assigned to review application {app['application_number'] if app else 'unknown'}",
        "review", review_id
    )
    
    return _format_review_response(store, review)


def submit_review_decision(store: dict[str, Any], review_id: str, data: ReviewDecisionCreate) -> Optional[dict]:
    review = store[_REVIEWS].get(review_id)
    if not review:
        return None
    
    if review["status"] == "completed":
        return {"error": "Review already completed"}
    
    if not review.get("reviewer_id"):
        return {"error": "Review must be assigned before submitting decision"}
    
    reviewer = store[_USERS].get(review["reviewer_id"])
    if not reviewer:
        return {"error": "Reviewer not found"}
    
    decision_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    decision = {
        "id": decision_id,
        "application_id": review["application_id"],
        "review_id": review_id,
        "decision_type": data.decision_type,
        "notes": data.notes,
        "conditions": data.conditions,
        "rejection_reasons": data.rejection_reasons,
        "decided_by_id": review["reviewer_id"],
        "decided_by_name": f"{reviewer['first_name']} {reviewer['last_name']}",
        "created_at": now,
    }
    store[_DECISIONS][decision_id] = decision
    
    review["status"] = "completed"
    review["completed_at"] = now
    review["updated_at"] = now
    
    app = store[_APPLICATIONS].get(review["application_id"])
    if app:
        if review["review_type"] == "dual_first" and data.decision_type == "approve":
            second_review_id = str(uuid.uuid4())
            second_review = {
                "id": second_review_id,
                "application_id": review["application_id"],
                "review_type": "dual_second",
                "status": "pending",
                "priority": review["priority"],
                "reviewer_id": None,
                "sla_due_at": _calculate_sla_due(review["priority"]),
                "started_at": None,
                "completed_at": None,
                "created_at": now,
                "updated_at": now,
            }
            store[_REVIEWS][second_review_id] = second_review
            app["status"] = "pending_approval"
        elif data.decision_type == "approve":
            app["status"] = "approved"
        elif data.decision_type == "reject":
            app["status"] = "rejected"
        elif data.decision_type == "request_info":
            app["status"] = "under_review"
        
        app["updated_at"] = now
    
    return _format_review_response(store, review)


# Decision Functions
def get_decisions(store: dict[str, Any], decision_type: Optional[str] = None,
                  application_id: Optional[str] = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_DECISIONS].values())
    
    if decision_type:
        items = [i for i in items if i.get("decision_type") == decision_type]
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


# User Functions
def create_user(store: dict[str, Any], data: UserCreate) -> dict:
    existing = [u for u in store[_USERS].values() if u["email"] == data.email]
    if existing:
        return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "email": data.email,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "role": data.role,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store[_USERS][record_id] = record
    return _format_user_response(record)


def get_users(store: dict[str, Any], role: Optional[str] = None,
              is_active: Optional[bool] = None, search: Optional[str] = None,
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_USERS].values())
    
    if role:
        items = [i for i in items if i.get("role") == role]
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("email", "").lower() or
            search_lower in f"{i.get('first_name', '')} {i.get('last_name', '')}".lower()
        )]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_format_user_response(i) for i in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    user = store[_USERS].get(user_id)
    if not user:
        return None
    return _format_user_response(user)


def update_user(store: dict[str, Any], user_id: str, data: UserUpdate) -> Optional[dict]:
    record = store[_USERS].get(user_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "email":
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _format_user_response(record)


def delete_user(store: dict[str, Any], user_id: str) -> bool:
    record = store[_USERS].get(user_id)
    if not record:
        return False
    
    record["is_active"] = False
    record["updated_at"] = datetime.utcnow()
    return True


# Notification Functions
def get_notifications(store: dict[str, Any], is_read: Optional[bool] = None,
                      notification_type: Optional[str] = None,
                      page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_NOTIFICATIONS].values())
    
    if is_read is not None:
        items = [i for i in items if i.get("is_read") == is_read]
    if notification_type:
        items = [i for i in items if i.get("notification_type") == notification_type]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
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
    record = store[_NOTIFICATIONS].get(notification_id)
    if not record:
        return None
    
    record["is_read"] = True
    return record


def mark_all_notifications_read(store: dict[str, Any]) -> dict:
    count = 0
    for notification in store[_NOTIFICATIONS].values():
        if not notification["is_read"]:
            notification["is_read"] = True
            count += 1
    return {"updated_count": count}


# Business Rule Functions
def create_business_rule(store: dict[str, Any], data: BusinessRuleCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "rule_type": data.rule_type,
        "condition": data.condition,
        "action": data.action,
        "priority": data.priority,
        "is_active": data.is_active,
        "created_at": now,
        "updated_at": now,
    }
    store[_BUSINESS_RULES][record_id] = record
    return record


def get_business_rules(store: dict[str, Any], rule_type: Optional[str] = None,
                       is_active: Optional[bool] = None,
                       page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_BUSINESS_RULES].values())
    
    if rule_type:
        items = [i for i in items if i.get("rule_type") == rule_type]
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    items.sort(key=lambda i: i.get("priority", 50))
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_business_rule(store: dict[str, Any], rule_id: str) -> Optional[dict]:
    return store[_BUSINESS_RULES].get(rule_id)


def update_business_rule(store: dict[str, Any], rule_id: str, data: BusinessRuleUpdate) -> Optional[dict]:
    record = store[_BUSINESS_RULES].get(rule_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_business_rule(store: dict[str, Any], rule_id: str) -> bool:
    if rule_id not in store[_BUSINESS_RULES]:
        return False
    del store[_BUSINESS_RULES][rule_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    apps = list(store[_APPLICATIONS].values())
    reviews = list(store[_REVIEWS].values())
    
    total_applications = len(apps)
    pending_review = len([r for r in reviews if r["status"] == "pending"])
    
    today = date.today()
    today_start = datetime.combine(today, datetime.min.time())
    
    approved_today = len([a for a in apps if a["status"] == "approved" and 
                          a["updated_at"] >= today_start])
    rejected_today = len([a for a in apps if a["status"] == "rejected" and 
                          a["updated_at"] >= today_start])
    
    completed_apps = [a for a in apps if a["status"] in ["approved", "rejected"]]
    if completed_apps:
        total_hours = sum(
            (a["updated_at"] - a["created_at"]).total_seconds() / 3600
            for a in completed_apps
        )
        average_processing_time_hours = round(total_hours / len(completed_apps), 2)
    else:
        average_processing_time_hours = 0.0
    
    now = datetime.utcnow()
    sla_breach_count = len([r for r in reviews if r["sla_due_at"] < now and r["status"] != "completed"])
    
    status_counts = {}
    for app in apps:
        status = app["status"]
        status_counts[status] = status_counts.get(status, 0) + 1
    applications_by_status = [{"status": k, "count": v} for k, v in status_counts.items()]
    
    risk_counts = {}
    for app in apps:
        risk_tier = app.get("risk_tier") or "unassessed"
        risk_counts[risk_tier] = risk_counts.get(risk_tier, 0) + 1
    applications_by_risk_tier = [{"risk_tier": k, "count": v} for k, v in risk_counts.items()]
    
    return {
        "total_applications": total_applications,
        "pending_review": pending_review,
        "approved_today": approved_today,
        "rejected_today": rejected_today,
        "average_processing_time_hours": average_processing_time_hours,
        "sla_breach_count": sla_breach_count,
        "applications_by_status": applications_by_status,
        "applications_by_risk_tier": applications_by_risk_tier,
    }


# Seed Data
def seed_data() -> None:
    from src.database import get_store
    store = get_store()
    
    if store[_USERS]:
        return
    
    now = datetime.utcnow()
    
    # Create users
    users_data = [
        {"email": "john.smith@loanreview.com", "first_name": "John", "last_name": "Smith", "role": "senior_underwriter"},
        {"email": "sarah.jones@loanreview.com", "first_name": "Sarah", "last_name": "Jones", "role": "underwriter"},
        {"email": "mike.wilson@loanreview.com", "first_name": "Mike", "last_name": "Wilson", "role": "underwriter"},
        {"email": "emily.davis@loanreview.com", "first_name": "Emily", "last_name": "Davis", "role": "manager"},
        {"email": "robert.brown@compliance.com", "first_name": "Robert", "last_name": "Brown", "role": "compliance_officer"},
    ]
    
    user_ids = []
    for user_data in users_data:
        user_id = str(uuid.uuid4())
        user_ids.append(user_id)
        store[_USERS][user_id] = {
            "id": user_id,
            **user_data,
            "is_active": True,
            "created_at": now - timedelta(days=30),
            "updated_at": now - timedelta(days=30),
        }
    
    # Create applications
    applications_data = [
        {
            "first_name": "Alice", "last_name": "Johnson", "email": "alice.johnson@email.com",
            "phone": "555-123-4567", "date_of_birth": date(1985, 3, 15),
            "ssn_encrypted": "123-45-6789", "address_street": "123 Oak Street",
            "address_city": "Springfield", "address_state": "IL", "address_zip": "62701",
            "employment_status": "employed", "employer_name": "Tech Corp",
            "job_title": "Software Engineer", "years_employed": 5,
            "annual_income": 95000.00, "monthly_expenses": 2500.00,
            "loan_amount": 25000.00, "loan_purpose": "home_improvement",
            "loan_term_months": 36, "status": "under_review",
            "credit_score": 740, "risk_tier": "low", "dti_ratio": 31.58,
        },
        {
            "first_name": "Bob", "last_name": "Martinez", "email": "bob.martinez@email.com",
            "phone": "555-234-5678", "date_of_birth": date(1978, 7, 22),
            "ssn_encrypted": "234-56-7890", "address_street": "456 Maple Avenue",
            "address_city": "Chicago", "address_state": "IL", "address_zip": "60601",
            "employment_status": "self_employed", "employer_name": "Martinez Consulting",
            "job_title": "Owner", "years_employed": 10,
            "annual_income": 120000.00, "monthly_expenses": 4500.00,
            "loan_amount": 50000.00, "loan_purpose": "debt_consolidation",
            "loan_term_months": 48, "status": "pending_approval",
            "credit_score": 680, "risk_tier": "medium", "dti_ratio": 45.00,
        },
        {
            "first_name": "Carol", "last_name": "Williams", "email": "carol.williams@email.com",
            "phone": "555-345-6789", "date_of_birth": date(1990, 11, 8),
            "ssn_encrypted": "345-67-8901", "address_street": "789 Pine Road",
            "address_city": "Peoria", "address_state": "IL", "address_zip": "61602",
            "employment_status": "employed", "employer_name": "Healthcare Plus",
            "job_title": "Registered Nurse", "years_employed": 3,
            "annual_income": 72000.00, "monthly_expenses": 1800.00,
            "loan_amount": 15000.00, "loan_purpose": "medical",
            "loan_term_months": 24, "status": "draft",
            "credit_score": None, "risk_tier": None, "dti_ratio": None,
        },
        {
            "first_name": "David", "last_name": "Thompson", "email": "david.thompson@email.com",
            "phone": "555-456-7890", "date_of_birth": date(1965, 5, 30),
            "ssn_encrypted": "456-78-9012", "address_street": "321 Elm Street",
            "address_city": "Rockford", "address_state": "IL", "address_zip": "61101",
            "employment_status": "retired", "employer_name": None,
            "job_title": None, "years_employed": None,
            "annual_income": 48000.00, "monthly_expenses": 1200.00,
            "loan_amount": 75000.00, "loan_purpose": "major_purchase",
            "loan_term_months": 60, "status": "approved",
            "credit_score": 780, "risk_tier": "low", "dti_ratio": 30.00,
        },
    ]
    
    app_ids = []
    for i, app_data in enumerate(applications_data):
        app_id = str(uuid.uuid4())
        app_ids.append(app_id)
        store[_APPLICATIONS][app_id] = {
            "id": app_id,
            "application_number": f"APP-{100001 + i}",
            **app_data,
            "assigned_reviewer_id": user_ids[1] if app_data["status"] in ["under_review", "pending_approval"] else None,
            "created_at": now - timedelta(days=10 - i),
            "updated_at": now - timedelta(days=5 - i),
        }
    
    # Create documents for submitted applications
    for i, app_id in enumerate(app_ids):
        app = store[_APPLICATIONS][app_id]
        if app["status"] != "draft":
            doc_types = ["id_document", "proof_of_income"]
            for doc_type in doc_types:
                doc_id = str(uuid.uuid4())
                store[_DOCUMENTS][doc_id] = {
                    "id": doc_id,
                    "application_id": app_id,
                    "document_type": doc_type,
                    "file_name": f"{doc_type}_{app['last_name'].lower()}.pdf",
                    "file_url": f"https://storage.example.com/docs/{doc_id}.pdf",
                    "validation_status": "validated",
                    "validation_notes": None,
                    "created_at": app["created_at"] + timedelta(hours=1),
                    "updated_at": app["created_at"] + timedelta(hours=2),
                }
    
    # Create reviews for applications under review
    for app_id in app_ids:
        app = store[_APPLICATIONS][app_id]
        if app["status"] in ["under_review", "pending_approval"]:
            review_id = str(uuid.uuid4())
            store[_REVIEWS][review_id] = {
                "id": review_id,
                "application_id": app_id,
                "review_type": "single" if app["loan_amount"] <= 50000 else "dual_first",
                "status": "in_progress" if app["status"] == "under_review" else "completed",
                "priority": "medium" if app["risk_tier"] in ["low", "medium"] else "high",
                "reviewer_id": user_ids[1],
                "sla_due_at": now + timedelta(hours=48),
                "started_at": now - timedelta(hours=12),
                "completed_at": now - timedelta(hours=6) if app["status"] == "pending_approval" else None,
                "created_at": app["created_at"] + timedelta(hours=3),
                "updated_at": now - timedelta(hours=6),
            }
    
    # Create business rules
    rules_data = [
        {
            "name": "High Risk Dual Approval",
            "description": "Require dual approval for high-risk applications",
            "rule_type": "approval_threshold",
            "condition": "credit_score < 620 OR dti_ratio > 45 OR loan_amount > 50000",
            "action": "require_dual_approval",
            "priority": 10,
            "is_active": True,
        },
        {
            "name": "Standard SLA",
            "description": "Standard SLA based on priority",
            "rule_type": "sla",
            "condition": "priority == 'medium'",
            "action": "set_sla_hours(72)",
            "priority": 50,
            "is_active": True,
        },
        {
            "name": "Income Validation",
            "description": "Validate annual income against loan amount",
            "rule_type": "validation",
            "condition": "loan_amount > annual_income * 2",
            "action": "flag_for_manual_review",
            "priority": 20,
            "is_active": True,
        },
    ]
    
    for rule_data in rules_data:
        rule_id = str(uuid.uuid4())
        store[_BUSINESS_RULES][rule_id] = {
            "id": rule_id,
            **rule_data,
            "created_at": now - timedelta(days=60),
            "updated_at": now - timedelta(days=60),
        }
    
    # Create notifications
    notifications_data = [
        {
            "user_id": user_ids[1],
            "notification_type": "assignment",
            "title": "New Review Assignment",
            "message": "You have been assigned to review application APP-100001",
            "reference_type": "application",
            "reference_id": app_ids[0],
            "is_read": False,
        },
        {
            "user_id": user_ids[0],
            "notification_type": "sla_warning",
            "title": "SLA Warning",
            "message": "Application APP-100002 is approaching SLA deadline",
            "reference_type": "application",
            "reference_id": app_ids[1],
            "is_read": True,
        },
    ]
    
    for notif_data in notifications_data:
        notif_id = str(uuid.uuid4())
        store[_NOTIFICATIONS][notif_id] = {
            "id": notif_id,
            **notif_data,
            "created_at": now - timedelta(hours=3),
        }