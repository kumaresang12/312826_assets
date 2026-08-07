import uuid
from datetime import datetime, timedelta
from typing import Any, Optional
from src.schemas import (
    CandidateCreate,
    CandidateUpdate,
    EmailTemplateCreate,
    EmailTemplateUpdate,
    RejectionEmailCreate,
    RejectionEmailUpdate,
)

CANDIDATES = "candidates"
EMAIL_TEMPLATES = "email_templates"
REJECTION_EMAILS = "rejection_emails"
AUDIT_LOGS = "audit_logs"

SLA_HOURS = {
    "DT-01": 24,
    "DT-02": 24,
    "DT-03": 48,
    "DT-04": 48,
    "DT-05": 120,
    "DT-06": 120,
    "DT-07": 120,
}


def create_audit_log_entry(
    store: dict[str, Any],
    event_type: str,
    entity_type: str,
    entity_id: str,
    actor: str,
    description: str,
    metadata: Optional[dict] = None,
) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "event_type": event_type,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "actor": actor,
        "description": description,
        "metadata": metadata,
        "created_at": now,
    }
    store[AUDIT_LOGS][record_id] = record
    return record


def detect_exception_type(candidate: dict) -> str:
    if candidate.get("is_internal"):
        return "EX-01"
    if candidate.get("candidate_type") == "referral":
        return "EX-02"
    if candidate.get("has_legal_hold"):
        return "EX-03"
    if candidate.get("candidate_type") == "executive":
        return "EX-08"
    return "none"


def calculate_sla_status(scheduled_at: Optional[datetime]) -> str:
    if not scheduled_at:
        return "on_track"
    now = datetime.utcnow()
    if scheduled_at < now:
        return "breached"
    hours_remaining = (scheduled_at - now).total_seconds() / 3600
    if hours_remaining < 24:
        return "at_risk"
    return "on_track"


def render_template(template: dict, candidate: dict) -> tuple[str, str]:
    subject = template.get("subject", "")
    body_text = template.get("body_text", "")
    replacements = {
        "{{candidate_name}}": candidate.get("name", ""),
        "{{position_title}}": candidate.get("position_title", ""),
        "{{stage}}": candidate.get("current_stage", "").replace("_", " ").title(),
    }
    for token, value in replacements.items():
        subject = subject.replace(token, value)
        body_text = body_text.replace(token, value)
    body_preview = body_text[:1000] if len(body_text) > 1000 else body_text
    return subject, body_preview


# Candidate CRUD
def create_candidate(store: dict[str, Any], data: CandidateCreate) -> dict:
    for existing in store[CANDIDATES].values():
        if existing.get("email") == data.email:
            return {"error": "Email already exists"}
        if existing.get("ats_candidate_id") == data.ats_candidate_id:
            return {"error": "ATS candidate ID already exists"}
    if data.is_internal and not data.employee_id:
        return {"error": "Internal candidates must have employee_id"}
    if data.candidate_type == "referral" and not data.referrer_employee_id:
        return {"error": "Referral candidates must have referrer_employee_id"}
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store[CANDIDATES][record_id] = record
    create_audit_log_entry(
        store,
        "candidate_updated",
        "candidate",
        record_id,
        "system",
        f"Candidate {data.name} created",
        {"action": "create"},
    )
    return record


def get_candidate(store: dict[str, Any], candidate_id: str) -> Optional[dict]:
    return store[CANDIDATES].get(candidate_id)


def get_candidates(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    candidate_type: Optional[str] = None,
    region: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[CANDIDATES].values())
    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("email", "")).lower()
        ]
    if status:
        items = [i for i in items if i.get("status") == status]
    if candidate_type:
        items = [i for i in items if i.get("candidate_type") == candidate_type]
    if region:
        items = [i for i in items if i.get("region") == region]
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_candidate(
    store: dict[str, Any], candidate_id: str, data: CandidateUpdate
) -> Optional[dict]:
    record = store[CANDIDATES].get(candidate_id)
    if not record:
        return None
    update_data = data.model_dump(exclude_unset=True)
    if "is_internal" in update_data:
        if update_data["is_internal"] and not (
            update_data.get("employee_id") or record.get("employee_id")
        ):
            return {"error": "Internal candidates must have employee_id"}
    if "candidate_type" in update_data:
        if update_data["candidate_type"] == "referral" and not (
            update_data.get("referrer_employee_id") or record.get("referrer_employee_id")
        ):
            return {"error": "Referral candidates must have referrer_employee_id"}
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    create_audit_log_entry(
        store,
        "candidate_updated",
        "candidate",
        candidate_id,
        "system",
        f"Candidate {record['name']} updated",
        {"updated_fields": list(update_data.keys())},
    )
    return record


def delete_candidate(store: dict[str, Any], candidate_id: str) -> bool:
    if candidate_id not in store[CANDIDATES]:
        return False
    to_delete = [
        rid
        for rid, r in store[REJECTION_EMAILS].items()
        if r.get("candidate_id") == candidate_id
    ]
    for rid in to_delete:
        del store[REJECTION_EMAILS][rid]
    del store[CANDIDATES][candidate_id]
    return True


# Email Template CRUD
def create_email_template(store: dict[str, Any], data: EmailTemplateCreate) -> dict:
    for existing in store[EMAIL_TEMPLATES].values():
        if (
            existing.get("tier") == data.tier
            and existing.get("stage") == data.stage
            and existing.get("audience_type") == data.audience_type
            and existing.get("version") == 1
            and existing.get("status") != "archived"
        ):
            return {"error": "Template with same tier, stage, audience_type already exists"}
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "draft",
        "version": 1,
        "created_at": now,
        "updated_at": now,
    }
    store[EMAIL_TEMPLATES][record_id] = record
    create_audit_log_entry(
        store,
        "template_created",
        "email_template",
        record_id,
        "system",
        f"Email template {data.name} created",
    )
    return record


def get_email_template(store: dict[str, Any], template_id: str) -> Optional[dict]:
    return store[EMAIL_TEMPLATES].get(template_id)


def get_email_templates(
    store: dict[str, Any],
    search: Optional[str] = None,
    tier: Optional[str] = None,
    stage: Optional[str] = None,
    audience_type: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[EMAIL_TEMPLATES].values())
    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("subject", "")).lower()
        ]
    if tier:
        items = [i for i in items if i.get("tier") == tier]
    if stage:
        items = [i for i in items if i.get("stage") == stage]
    if audience_type:
        items = [i for i in items if i.get("audience_type") == audience_type]
    if status:
        items = [i for i in items if i.get("status") == status]
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_email_template(
    store: dict[str, Any], template_id: str, data: EmailTemplateUpdate
) -> Optional[dict]:
    record = store[EMAIL_TEMPLATES].get(template_id)
    if not record:
        return None
    update_data = data.model_dump(exclude_unset=True)
    content_fields = {"subject", "body_html", "body_text"}
    if any(f in update_data for f in content_fields):
        record["version"] = record.get("version", 1) + 1
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    create_audit_log_entry(
        store,
        "template_updated",
        "email_template",
        template_id,
        "system",
        f"Email template {record['name']} updated",
        {"updated_fields": list(update_data.keys())},
    )
    return record


def delete_email_template(store: dict[str, Any], template_id: str) -> bool:
    record = store[EMAIL_TEMPLATES].get(template_id)
    if not record:
        return False
    record["status"] = "archived"
    record["updated_at"] = datetime.utcnow()
    return True


# Rejection Email CRUD
def create_rejection_email(store: dict[str, Any], data: RejectionEmailCreate) -> dict:
    candidate = store[CANDIDATES].get(data.candidate_id)
    if not candidate:
        return {"error": "Candidate not found"}
    template = store[EMAIL_TEMPLATES].get(data.template_id)
    if not template:
        return {"error": "Email template not found"}
    if template.get("status") != "approved":
        return {"error": "Email template must be approved"}
    exception_type = data.exception_type
    if exception_type == "none":
        exception_type = detect_exception_type(candidate)
    status = "pending"
    if exception_type != "none":
        status = "in_review"
    sla_hours = SLA_HOURS.get(data.trigger_point, 24)
    scheduled_at = data.scheduled_at or (datetime.utcnow() + timedelta(hours=sla_hours))
    subject, body_preview = render_template(template, candidate)
    sla_status = calculate_sla_status(scheduled_at)
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "candidate_id": data.candidate_id,
        "candidate_name": candidate.get("name"),
        "candidate_email": candidate.get("email"),
        "template_id": data.template_id,
        "template_name": template.get("name"),
        "trigger_point": data.trigger_point,
        "exception_type": exception_type,
        "status": status,
        "sla_status": sla_status,
        "rejection_reason": data.rejection_reason,
        "subject": subject,
        "body_preview": body_preview,
        "scheduled_at": scheduled_at,
        "sent_at": None,
        "approved_by": None,
        "approved_at": None,
        "approval_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[REJECTION_EMAILS][record_id] = record
    create_audit_log_entry(
        store,
        "email_created",
        "rejection_email",
        record_id,
        "system",
        f"Rejection email created for {candidate.get('name')}",
        {"trigger_point": data.trigger_point, "exception_type": exception_type},
    )
    if exception_type != "none":
        create_audit_log_entry(
            store,
            "exception_triggered",
            "rejection_email",
            record_id,
            "system",
            f"Exception {exception_type} triggered for {candidate.get('name')}",
            {"exception_type": exception_type},
        )
    return record


def get_rejection_email(store: dict[str, Any], email_id: str) -> Optional[dict]:
    record = store[REJECTION_EMAILS].get(email_id)
    if record:
        record["sla_status"] = calculate_sla_status(record.get("scheduled_at"))
    return record


def get_rejection_emails(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    exception_type: Optional[str] = None,
    trigger_point: Optional[str] = None,
    sla_status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[REJECTION_EMAILS].values())
    for item in items:
        item["sla_status"] = calculate_sla_status(item.get("scheduled_at"))
    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in str(i.get("candidate_name", "")).lower()
            or search_lower in str(i.get("candidate_email", "")).lower()
        ]
    if status:
        items = [i for i in items if i.get("status") == status]
    if exception_type:
        items = [i for i in items if i.get("exception_type") == exception_type]
    if trigger_point:
        items = [i for i in items if i.get("trigger_point") == trigger_point]
    if sla_status:
        items = [i for i in items if i.get("sla_status") == sla_status]
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_rejection_email(
    store: dict[str, Any], email_id: str, data: RejectionEmailUpdate
) -> Optional[dict]:
    record = store[REJECTION_EMAILS].get(email_id)
    if not record:
        return None
    if record.get("status") not in ["pending", "in_review"]:
        return {"error": "Can only update pending or in_review rejection emails"}
    update_data = data.model_dump(exclude_unset=True)
    if "template_id" in update_data:
        template = store[EMAIL_TEMPLATES].get(update_data["template_id"])
        if not template:
            return {"error": "Email template not found"}
        candidate = store[CANDIDATES].get(record["candidate_id"])
        if candidate:
            subject, body_preview = render_template(template, candidate)
            record["subject"] = subject
            record["body_preview"] = body_preview
            record["template_name"] = template.get("name")
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["sla_status"] = calculate_sla_status(record.get("scheduled_at"))
    return record


def delete_rejection_email(store: dict[str, Any], email_id: str):
    record = store[REJECTION_EMAILS].get(email_id)
    if not record:
        return False
    if record.get("status") != "pending":
        return {"error": "Can only delete pending rejection emails"}
    del store[REJECTION_EMAILS][email_id]
    return True


def approve_rejection_email(
    store: dict[str, Any], email_id: str, approval_notes: Optional[str] = None
) -> Optional[dict]:
    record = store[REJECTION_EMAILS].get(email_id)
    if not record:
        return None
    if record.get("status") not in ["pending", "in_review"]:
        return {"error": "Can only approve pending or in_review rejection emails"}
    now = datetime.utcnow()
    record["status"] = "approved"
    record["approved_by"] = "system"
    record["approved_at"] = now
    record["approval_notes"] = approval_notes
    record["updated_at"] = now
    record["sla_status"] = calculate_sla_status(record.get("scheduled_at"))
    create_audit_log_entry(
        store,
        "email_approved",
        "rejection_email",
        email_id,
        "system",
        f"Rejection email approved for {record['candidate_name']}",
        {"approval_notes": approval_notes},
    )
    return record


def reject_rejection_email(
    store: dict[str, Any], email_id: str, rejection_reason: str
) -> Optional[dict]:
    record = store[REJECTION_EMAILS].get(email_id)
    if not record:
        return None
    if record.get("status") not in ["pending", "in_review"]:
        return {"error": "Can only reject pending or in_review rejection emails"}
    now = datetime.utcnow()
    record["status"] = "rejected"
    record["updated_at"] = now
    record["sla_status"] = calculate_sla_status(record.get("scheduled_at"))
    create_audit_log_entry(
        store,
        "email_rejected",
        "rejection_email",
        email_id,
        "system",
        f"Rejection email rejected for {record['candidate_name']}",
        {"rejection_reason": rejection_reason},
    )
    return record


def send_rejection_email(store: dict[str, Any], email_id: str) -> Optional[dict]:
    record = store[REJECTION_EMAILS].get(email_id)
    if not record:
        return None
    if record.get("status") != "approved":
        return {"error": "Can only send approved rejection emails"}
    now = datetime.utcnow()
    record["status"] = "sent"
    record["sent_at"] = now
    record["updated_at"] = now
    record["sla_status"] = calculate_sla_status(record.get("scheduled_at"))
    candidate = store[CANDIDATES].get(record["candidate_id"])
    if candidate:
        candidate["status"] = "rejected"
        candidate["updated_at"] = now
    create_audit_log_entry(
        store,
        "email_sent",
        "rejection_email",
        email_id,
        "system",
        f"Rejection email sent to {record['candidate_email']}",
    )
    return record


# Audit Log functions
def get_audit_log(store: dict[str, Any], log_id: str) -> Optional[dict]:
    return store[AUDIT_LOGS].get(log_id)


def get_audit_logs(
    store: dict[str, Any],
    search: Optional[str] = None,
    event_type: Optional[str] = None,
    entity_type: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[AUDIT_LOGS].values())
    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in str(i.get("entity_id", "")).lower()
            or search_lower in str(i.get("actor", "")).lower()
        ]
    if event_type:
        items = [i for i in items if i.get("event_type") == event_type]
    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]
    if date_from:
        try:
            from_date = datetime.strptime(date_from, "%Y-%m-%d")
            items = [i for i in items if i.get("created_at") and i["created_at"] >= from_date]
        except ValueError:
            pass
    if date_to:
        try:
            to_date = datetime.strptime(date_to, "%Y-%m-%d") + timedelta(days=1)
            items = [i for i in items if i.get("created_at") and i["created_at"] < to_date]
        except ValueError:
            pass
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    emails = list(store[REJECTION_EMAILS].values())
    for email in emails:
        email["sla_status"] = calculate_sla_status(email.get("scheduled_at"))
    total_pending = sum(1 for e in emails if e.get("status") == "pending")
    total_in_review = sum(1 for e in emails if e.get("status") == "in_review")
    total_failed = sum(1 for e in emails if e.get("status") == "failed")
    today = datetime.utcnow().date()
    total_sent_today = sum(
        1
        for e in emails
        if e.get("status") == "sent"
        and e.get("sent_at")
        and e["sent_at"].date() == today
    )
    sla_on_track = sum(1 for e in emails if e.get("sla_status") == "on_track")
    sla_at_risk = sum(1 for e in emails if e.get("sla_status") == "at_risk")
    sla_breached = sum(1 for e in emails if e.get("sla_status") == "breached")
    sent_emails = [e for e in emails if e.get("status") == "sent"]
    sent_without_exception = sum(1 for e in sent_emails if e.get("exception_type") == "none")
    automation_rate = 0.0
    if sent_emails:
        automation_rate = round((sent_without_exception / len(sent_emails)) * 100, 2)
    total_hours = 0.0
    count_with_times = 0
    for e in sent_emails:
        if e.get("sent_at") and e.get("created_at"):
            diff = (e["sent_at"] - e["created_at"]).total_seconds() / 3600
            total_hours += diff
            count_with_times += 1
    avg_time_to_rejection_hours = 0.0
    if count_with_times > 0:
        avg_time_to_rejection_hours = round(total_hours / count_with_times, 2)
    return {
        "total_pending": total_pending,
        "total_in_review": total_in_review,
        "total_sent_today": total_sent_today,
        "total_failed": total_failed,
        "sla_on_track": sla_on_track,
        "sla_at_risk": sla_at_risk,
        "sla_breached": sla_breached,
        "automation_rate": automation_rate,
        "avg_time_to_rejection_hours": avg_time_to_rejection_hours,
    }


def get_recent_activity(store: dict[str, Any], limit: int = 10) -> dict:
    items = list(store[AUDIT_LOGS].values())
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    return {"items": items[:limit]}


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store

    store = get_store()
    if store[CANDIDATES]:
        return
    candidates_data = [
        CandidateCreate(
            name="John Smith",
            email="john.smith@example.com",
            candidate_type="external",
            region="US",
            current_stage="technical_interview",
            position_title="Senior Software Engineer",
            is_internal=False,
            is_silver_medalist=False,
            has_legal_hold=False,
            ats_candidate_id="ATS-001",
        ),
        CandidateCreate(
            name="Sarah Johnson",
            email="sarah.johnson@company.com",
            candidate_type="internal",
            region="US",
            current_stage="final_round",
            position_title="Product Manager",
            is_internal=True,
            is_silver_medalist=False,
            has_legal_hold=False,
            employee_id="EMP-123",
            ats_candidate_id="ATS-002",
        ),
        CandidateCreate(
            name="Michael Chen",
            email="michael.chen@example.com",
            candidate_type="referral",
            region="APAC",
            current_stage="phone_screen",
            position_title="Data Scientist",
            is_internal=False,
            is_silver_medalist=True,
            has_legal_hold=False,
            referrer_employee_id="EMP-456",
            ats_candidate_id="ATS-003",
        ),
        CandidateCreate(
            name="Emma Wilson",
            email="emma.wilson@agency.com",
            candidate_type="agency",
            region="EU",
            current_stage="application_review",
            position_title="UX Designer",
            is_internal=False,
            is_silver_medalist=False,
            has_legal_hold=True,
            ats_candidate_id="ATS-004",
        ),
    ]
    for data in candidates_data:
        create_candidate(store, data)
    templates_data = [
        EmailTemplateCreate(
            name="Standard External Rejection - Application Review",
            tier="tier_1",
            stage="application_review",
            audience_type="external",
            subject="Update on your application for {{position_title}}",
            body_html="<p>Dear {{candidate_name}},</p><p>Thank you for your interest in the {{position_title}} position. After careful review, we have decided to move forward with other candidates.</p>",
            body_text="Dear {{candidate_name}},\n\nThank you for your interest in the {{position_title}} position. After careful review, we have decided to move forward with other candidates.",
        ),
        EmailTemplateCreate(
            name="Internal Candidate Rejection - Final Round",
            tier="tier_2",
            stage="final_round",
            audience_type="internal",
            subject="Update on your internal application for {{position_title}}",
            body_html="<p>Dear {{candidate_name}},</p><p>We appreciate your interest in the {{position_title}} role. While we were impressed with your qualifications, we have selected another candidate.</p>",
            body_text="Dear {{candidate_name}},\n\nWe appreciate your interest in the {{position_title}} role. While we were impressed with your qualifications, we have selected another candidate.",
        ),
        EmailTemplateCreate(
            name="Referral Rejection - Phone Screen",
            tier="tier_2",
            stage="phone_screen",
            audience_type="referral",
            subject="Update on your referred application for {{position_title}}",
            body_html="<p>Dear {{candidate_name}},</p><p>Thank you for taking the time to speak with us about the {{position_title}} position. After our conversation, we have decided to pursue other candidates.</p>",
            body_text="Dear {{candidate_name}},\n\nThank you for taking the time to speak with us about the {{position_title}} position. After our conversation, we have decided to pursue other candidates.",
        ),
        EmailTemplateCreate(
            name="Technical Interview Rejection - External",
            tier="tier_3",
            stage="technical_interview",
            audience_type="external",
            subject="Feedback on your {{stage}} for {{position_title}}",
            body_html="<p>Dear {{candidate_name}},</p><p>Thank you for completing the technical interview for the {{position_title}} role. We have decided to move forward with other candidates whose skills more closely match our current needs.</p>",
            body_text="Dear {{candidate_name}},\n\nThank you for completing the technical interview for the {{position_title}} role. We have decided to move forward with other candidates whose skills more closely match our current needs.",
        ),
    ]
    for data in templates_data:
        result = create_email_template(store, data)
        if "id" in result:
            result["status"] = "approved"
    candidates = list(store[CANDIDATES].values())
    templates = list(store[EMAIL_TEMPLATES].values())
    if candidates and templates:
        rejection_data = RejectionEmailCreate(
            candidate_id=candidates[0]["id"],
            template_id=templates[3]["id"],
            trigger_point="DT-03",
            exception_type="none",
            rejection_reason="Did not meet technical requirements for the role",
        )
        create_rejection_email(store, rejection_data)
        if len(candidates) > 1 and len(templates) > 1:
            rejection_data2 = RejectionEmailCreate(
                candidate_id=candidates[1]["id"],
                template_id=templates[1]["id"],
                trigger_point="DT-05",
                exception_type="none",
                rejection_reason="Selected another internal candidate with more relevant experience",
            )
            create_rejection_email(store, rejection_data2)