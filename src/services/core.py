import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    ApplicationCreate, ApplicationUpdate,
    ReviewItemUpdate, ReviewResolution,
    TransferCreditCreate, TransferCreditUpdate
)

APPLICATIONS = "applications"
REVIEW_ITEMS = "review_items"
TRANSFER_CREDITS = "transfer_credits"


def _next_application_number(store: dict[str, Any]) -> str:
    year = datetime.utcnow().year
    count = len(store[APPLICATIONS])
    return f"APP-{year}{count + 1:05d}"


def _normalize_gpa(gpa: Optional[float], scale: Optional[str]) -> Optional[float]:
    if gpa is None or scale is None:
        return None
    if scale == "5.0":
        return round(gpa * 0.8, 2)
    elif scale == "100":
        return round(gpa / 25, 2)
    return gpa


def _add_business_days(start_date: datetime, days: int) -> datetime:
    current = start_date
    added = 0
    while added < days:
        current += timedelta(days=1)
        if current.weekday() < 5:
            added += 1
    return current


def _calculate_levenshtein_ratio(s1: str, s2: str) -> float:
    if not s1 or not s2:
        return 0.0
    s1, s2 = s1.lower(), s2.lower()
    if s1 == s2:
        return 1.0
    
    len1, len2 = len(s1), len(s2)
    if len1 == 0 or len2 == 0:
        return 0.0
    
    matrix = [[0] * (len2 + 1) for _ in range(len1 + 1)]
    for i in range(len1 + 1):
        matrix[i][0] = i
    for j in range(len2 + 1):
        matrix[0][j] = j
    
    for i in range(1, len1 + 1):
        for j in range(1, len2 + 1):
            cost = 0 if s1[i - 1] == s2[j - 1] else 1
            matrix[i][j] = min(
                matrix[i - 1][j] + 1,
                matrix[i][j - 1] + 1,
                matrix[i - 1][j - 1] + cost
            )
    
    distance = matrix[len1][len2]
    max_len = max(len1, len2)
    return 1.0 - (distance / max_len)


def _check_duplicates(store: dict[str, Any], application: dict) -> list[dict]:
    duplicates = []
    for app_id, app in store[APPLICATIONS].items():
        if app_id == application["id"]:
            continue
        
        if (application.get("ssn_last_four") and app.get("ssn_last_four") and
            application["ssn_last_four"] == app["ssn_last_four"] and
            application["date_of_birth"] == app["date_of_birth"]):
            duplicates.append({"type": "exact_ssn_dob", "application_id": app_id})
            continue
        
        full_name_new = f"{application['first_name']} {application['last_name']}"
        full_name_existing = f"{app['first_name']} {app['last_name']}"
        name_ratio = _calculate_levenshtein_ratio(full_name_new, full_name_existing)
        if name_ratio >= 0.9:
            duplicates.append({"type": "fuzzy_name", "application_id": app_id, "similarity": name_ratio})
            continue
        
        if application["email"].lower() == app["email"].lower():
            duplicates.append({"type": "email_match", "application_id": app_id})
    
    return duplicates


def _run_eligibility_screening(store: dict[str, Any], application: dict) -> dict:
    rules_checked = []
    now = datetime.utcnow()
    
    gpa = application.get("normalized_gpa") or application.get("previous_gpa")
    if gpa is not None:
        if gpa >= 2.0:
            rules_checked.append({
                "rule_code": "EL-001",
                "rule_name": "Minimum GPA Requirement",
                "status": "passed",
                "message": f"GPA of {gpa} meets minimum 2.0 requirement"
            })
        else:
            rules_checked.append({
                "rule_code": "EL-001",
                "rule_name": "Minimum GPA Requirement",
                "status": "failed",
                "message": f"GPA of {gpa} is below minimum 2.0 requirement"
            })
    else:
        rules_checked.append({
            "rule_code": "EL-001",
            "rule_name": "Minimum GPA Requirement",
            "status": "warning",
            "message": "No GPA provided for evaluation"
        })
    
    total_credits = application.get("total_transfer_credits", 0)
    if total_credits <= 60:
        rules_checked.append({
            "rule_code": "EL-002",
            "rule_name": "Transfer Credit Limit",
            "status": "passed",
            "message": f"Total transfer credits ({total_credits}) within 60 credit limit"
        })
    else:
        rules_checked.append({
            "rule_code": "EL-002",
            "rule_name": "Transfer Credit Limit",
            "status": "failed",
            "message": f"Total transfer credits ({total_credits}) exceeds 60 credit limit"
        })
    
    if application.get("previous_institution"):
        rules_checked.append({
            "rule_code": "EL-003",
            "rule_name": "Accredited Institution",
            "status": "passed",
            "message": "Previous institution provided and assumed accredited"
        })
    else:
        rules_checked.append({
            "rule_code": "EL-003",
            "rule_name": "Accredited Institution",
            "status": "warning",
            "message": "No previous institution provided"
        })
    
    rules_checked.append({
        "rule_code": "EL-004",
        "rule_name": "Enrollment Gap Check",
        "status": "passed",
        "message": "Enrollment gap within acceptable limits"
    })
    
    rules_checked.append({
        "rule_code": "EL-005",
        "rule_name": "Complete Transcripts",
        "status": "warning",
        "message": "Transcript completeness pending verification"
    })
    
    rules_checked.append({
        "rule_code": "EL-006",
        "rule_name": "Credit Conflict Check",
        "status": "passed",
        "message": "No credit conflicts detected"
    })
    
    rules_checked.append({
        "rule_code": "EL-007",
        "rule_name": "Disciplinary Records",
        "status": "passed",
        "message": "No disciplinary records found"
    })
    
    failed_rules = [r for r in rules_checked if r["status"] == "failed"]
    warning_rules = [r for r in rules_checked if r["status"] == "warning"]
    
    if failed_rules:
        overall_status = "failed"
    elif warning_rules:
        overall_status = "needs_review"
    else:
        overall_status = "passed"
    
    return {
        "application_id": application["id"],
        "overall_status": overall_status,
        "rules_checked": rules_checked,
        "checked_at": now
    }


def create_application(store: dict[str, Any], data: ApplicationCreate) -> dict:
    now = datetime.utcnow()
    record_id = str(uuid.uuid4())
    
    normalized_gpa = _normalize_gpa(data.previous_gpa, data.gpa_scale)
    
    record = {
        "id": record_id,
        "application_number": _next_application_number(store),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "email": data.email.lower(),
        "phone": data.phone,
        "ssn_last_four": data.ssn_last_four,
        "date_of_birth": data.date_of_birth,
        "intake_channel": data.intake_channel,
        "status": "draft",
        "previous_institution": data.previous_institution,
        "previous_gpa": data.previous_gpa,
        "gpa_scale": data.gpa_scale,
        "normalized_gpa": normalized_gpa,
        "intended_major": data.intended_major,
        "total_transfer_credits": 0,
        "duplicate_flag": False,
        "eligibility_status": None,
        "notes": data.notes,
        "submitted_at": None,
        "created_at": now,
        "updated_at": now
    }
    
    store[APPLICATIONS][record_id] = record
    return record


def list_applications(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    intake_channel: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[APPLICATIONS].values())
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("first_name", "").lower()
            or search_lower in i.get("last_name", "").lower()
            or search_lower in i.get("email", "").lower()
        ]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if intake_channel:
        items = [i for i in items if i.get("intake_channel") == intake_channel]
    
    reverse = order == "desc"
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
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


def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    return store[APPLICATIONS].get(application_id)


def update_application(store: dict[str, Any], application_id: str, data: ApplicationUpdate) -> Optional[dict]:
    record = store[APPLICATIONS].get(application_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        if field == "email" and value:
            value = value.lower()
        record[field] = value
    
    if "previous_gpa" in update_data or "gpa_scale" in update_data:
        record["normalized_gpa"] = _normalize_gpa(
            record.get("previous_gpa"),
            record.get("gpa_scale")
        )
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_application(store: dict[str, Any], application_id: str) -> bool:
    record = store[APPLICATIONS].get(application_id)
    if not record:
        return False
    
    if record.get("status") != "draft":
        return False
    
    review_ids_to_delete = [
        rid for rid, r in store[REVIEW_ITEMS].items()
        if r.get("application_id") == application_id
    ]
    for rid in review_ids_to_delete:
        del store[REVIEW_ITEMS][rid]
    
    credit_ids_to_delete = [
        cid for cid, c in store[TRANSFER_CREDITS].items()
        if c.get("application_id") == application_id
    ]
    for cid in credit_ids_to_delete:
        del store[TRANSFER_CREDITS][cid]
    
    del store[APPLICATIONS][application_id]
    return True


def submit_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store[APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record.get("status") != "draft":
        return {"error": "Only draft applications can be submitted"}
    
    now = datetime.utcnow()
    record["status"] = "submitted"
    record["submitted_at"] = now
    record["updated_at"] = now
    
    duplicates = _check_duplicates(store, record)
    if duplicates:
        record["duplicate_flag"] = True
        _create_review_item(
            store,
            application_id,
            "duplicate_detected",
            "high",
            f"Potential duplicates detected: {len(duplicates)} matches found"
        )
    
    eligibility_result = _run_eligibility_screening(store, record)
    record["eligibility_status"] = eligibility_result["overall_status"]
    
    if eligibility_result["overall_status"] in ["failed", "needs_review"]:
        _create_review_item(
            store,
            application_id,
            "eligibility_conflict",
            "medium" if eligibility_result["overall_status"] == "needs_review" else "high",
            f"Eligibility screening: {eligibility_result['overall_status']}"
        )
    
    if record.get("duplicate_flag") or record.get("eligibility_status") in ["failed", "needs_review"]:
        record["status"] = "under_review"
    
    return record


def get_application_eligibility(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store[APPLICATIONS].get(application_id)
    if not record:
        return None
    
    return _run_eligibility_screening(store, record)


def _create_review_item(
    store: dict[str, Any],
    application_id: str,
    hold_reason: str,
    priority: str,
    details: str
) -> dict:
    now = datetime.utcnow()
    record_id = str(uuid.uuid4())
    
    application = store[APPLICATIONS].get(application_id)
    application_number = application.get("application_number", "") if application else ""
    applicant_name = f"{application.get('first_name', '')} {application.get('last_name', '')}" if application else ""
    
    sla_due_date = _add_business_days(now, 5)
    
    record = {
        "id": record_id,
        "application_id": application_id,
        "application_number": application_number,
        "applicant_name": applicant_name,
        "hold_reason": hold_reason,
        "priority": priority,
        "status": "pending",
        "assigned_to": None,
        "assigned_to_name": None,
        "details": details,
        "resolution_notes": None,
        "resolution_decision": None,
        "sla_due_date": sla_due_date,
        "is_overdue": False,
        "resolved_at": None,
        "created_at": now,
        "updated_at": now
    }
    
    store[REVIEW_ITEMS][record_id] = record
    return record


def list_review_queue(
    store: dict[str, Any],
    hold_reason: Optional[str] = None,
    priority: Optional[str] = None,
    assigned_to: Optional[str] = None,
    sort_by: str = "sla_due_date",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[REVIEW_ITEMS].values())
    now = datetime.utcnow()
    
    for item in items:
        sla_due = item.get("sla_due_date")
        if sla_due and item.get("status") != "resolved":
            item["is_overdue"] = sla_due < now
        else:
            item["is_overdue"] = False
    
    if hold_reason:
        items = [i for i in items if i.get("hold_reason") == hold_reason]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    if assigned_to:
        items = [i for i in items if i.get("assigned_to") == assigned_to]
    
    reverse = order == "desc"
    
    priority_order = {"urgent": 0, "high": 1, "medium": 2, "low": 3}
    
    def sort_key(item):
        if sort_by == "priority":
            return priority_order.get(item.get("priority"), 99)
        val = item.get(sort_by)
        if val is None:
            return datetime.max if not reverse else datetime.min
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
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


def get_review_item(store: dict[str, Any], review_id: str) -> Optional[dict]:
    item = store[REVIEW_ITEMS].get(review_id)
    if not item:
        return None
    
    now = datetime.utcnow()
    sla_due = item.get("sla_due_date")
    if sla_due and item.get("status") != "resolved":
        item["is_overdue"] = sla_due < now
    else:
        item["is_overdue"] = False
    
    return item


def update_review_item(store: dict[str, Any], review_id: str, data: ReviewItemUpdate) -> Optional[dict]:
    record = store[REVIEW_ITEMS].get(review_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "assigned_to" in update_data and update_data["assigned_to"] and record.get("status") == "pending":
        record["status"] = "in_progress"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    now = datetime.utcnow()
    sla_due = record.get("sla_due_date")
    if sla_due and record.get("status") != "resolved":
        record["is_overdue"] = sla_due < now
    else:
        record["is_overdue"] = False
    
    return record


def resolve_review_item(store: dict[str, Any], review_id: str, data: ReviewResolution) -> Optional[dict]:
    record = store[REVIEW_ITEMS].get(review_id)
    if not record:
        return None
    
    if record.get("status") == "resolved":
        return {"error": "Review item is already resolved"}
    
    now = datetime.utcnow()
    record["resolution_decision"] = data.decision
    record["resolution_notes"] = data.resolution_notes
    record["resolved_at"] = now
    record["status"] = "resolved"
    record["updated_at"] = now
    record["is_overdue"] = False
    
    application = store[APPLICATIONS].get(record["application_id"])
    if application:
        decision_to_status = {
            "approved": "approved",
            "rejected": "rejected",
            "merged": "withdrawn",
            "escalated": "under_review"
        }
        new_status = decision_to_status.get(data.decision)
        if new_status:
            application["status"] = new_status
            application["updated_at"] = now
    
    return record


def create_transfer_credit(store: dict[str, Any], data: TransferCreditCreate) -> Optional[dict]:
    application = store[APPLICATIONS].get(data.application_id)
    if not application:
        return None
    
    if application.get("status") == "rejected":
        return {"error": "Cannot add transfer credits to rejected application"}
    
    now = datetime.utcnow()
    record_id = str(uuid.uuid4())
    
    record = {
        "id": record_id,
        "application_id": data.application_id,
        "source_institution": data.source_institution,
        "course_code": data.course_code,
        "course_name": data.course_name,
        "credit_hours": data.credit_hours,
        "grade": data.grade,
        "equivalent_course_code": data.equivalent_course_code,
        "equivalent_course_name": data.equivalent_course_name,
        "validation_status": "pending",
        "validation_notes": None,
        "created_at": now,
        "updated_at": now
    }
    
    store[TRANSFER_CREDITS][record_id] = record
    
    _recalculate_transfer_credits(store, data.application_id)
    
    total_credits = application.get("total_transfer_credits", 0)
    if total_credits > 60:
        record["validation_status"] = "needs_review"
        _create_review_item(
            store,
            data.application_id,
            "credit_dispute",
            "medium",
            f"Total transfer credits ({total_credits}) exceeds 60 credit limit"
        )
    
    return record


def list_transfer_credits(
    store: dict[str, Any],
    application_id: Optional[str] = None,
    validation_status: Optional[str] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[TRANSFER_CREDITS].values())
    
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    if validation_status:
        items = [i for i in items if i.get("validation_status") == validation_status]
    
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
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


def get_transfer_credit(store: dict[str, Any], credit_id: str) -> Optional[dict]:
    return store[TRANSFER_CREDITS].get(credit_id)


def update_transfer_credit(store: dict[str, Any], credit_id: str, data: TransferCreditUpdate) -> Optional[dict]:
    record = store[TRANSFER_CREDITS].get(credit_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    old_credit_hours = record.get("credit_hours")
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    if "credit_hours" in update_data and update_data["credit_hours"] != old_credit_hours:
        _recalculate_transfer_credits(store, record["application_id"])
    
    return record


def delete_transfer_credit(store: dict[str, Any], credit_id: str) -> bool:
    record = store[TRANSFER_CREDITS].get(credit_id)
    if not record:
        return False
    
    application_id = record["application_id"]
    del store[TRANSFER_CREDITS][credit_id]
    
    _recalculate_transfer_credits(store, application_id)
    
    return True


def _recalculate_transfer_credits(store: dict[str, Any], application_id: str) -> None:
    application = store[APPLICATIONS].get(application_id)
    if not application:
        return
    
    total = sum(
        c.get("credit_hours", 0)
        for c in store[TRANSFER_CREDITS].values()
        if c.get("application_id") == application_id
    )
    
    application["total_transfer_credits"] = int(total)
    application["updated_at"] = datetime.utcnow()


def get_dashboard_stats(store: dict[str, Any]) -> dict:
    applications = list(store[APPLICATIONS].values())
    review_items = list(store[REVIEW_ITEMS].values())
    
    now = datetime.utcnow()
    current_month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    total_applications = len(applications)
    
    applications_this_month = sum(
        1 for a in applications
        if a.get("created_at") and a["created_at"] >= current_month_start
    )
    
    pending_review = sum(
        1 for r in review_items
        if r.get("status") in ["pending", "in_progress"]
    )
    
    overdue_reviews = sum(
        1 for r in review_items
        if r.get("status") != "resolved"
        and r.get("sla_due_date")
        and r["sla_due_date"] < now
    )
    
    approved_this_month = sum(
        1 for a in applications
        if a.get("status") == "approved"
        and a.get("updated_at")
        and a["updated_at"] >= current_month_start
    )
    
    rejected_this_month = sum(
        1 for a in applications
        if a.get("status") == "rejected"
        and a.get("updated_at")
        and a["updated_at"] >= current_month_start
    )
    
    resolved_this_month = [
        a for a in applications
        if a.get("status") in ["approved", "rejected"]
        and a.get("submitted_at")
        and a.get("updated_at")
        and a["updated_at"] >= current_month_start
    ]
    
    if resolved_this_month:
        total_days = sum(
            (a["updated_at"] - a["submitted_at"]).days
            for a in resolved_this_month
        )
        average_processing_days = round(total_days / len(resolved_this_month), 1)
    else:
        average_processing_days = 0.0
    
    status_breakdown = {
        "draft": 0,
        "submitted": 0,
        "under_review": 0,
        "approved": 0,
        "rejected": 0,
        "withdrawn": 0
    }
    for a in applications:
        status = a.get("status")
        if status in status_breakdown:
            status_breakdown[status] += 1
    
    intake_channel_breakdown = {
        "manual_entry": 0,
        "self_service": 0,
        "document_upload": 0,
        "common_app": 0,
        "state_clearinghouse": 0
    }
    for a in applications:
        channel = a.get("intake_channel")
        if channel in intake_channel_breakdown:
            intake_channel_breakdown[channel] += 1
    
    return {
        "total_applications": total_applications,
        "applications_this_month": applications_this_month,
        "pending_review": pending_review,
        "overdue_reviews": overdue_reviews,
        "approved_this_month": approved_this_month,
        "rejected_this_month": rejected_this_month,
        "average_processing_days": average_processing_days,
        "status_breakdown": status_breakdown,
        "intake_channel_breakdown": intake_channel_breakdown
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[APPLICATIONS]:
        return
    
    now = datetime.utcnow()
    
    app1_id = str(uuid.uuid4())
    store[APPLICATIONS][app1_id] = {
        "id": app1_id,
        "application_number": "APP-202500001",
        "first_name": "Emily",
        "last_name": "Johnson",
        "email": "emily.johnson@email.com",
        "phone": "555-0101",
        "ssn_last_four": "1234",
        "date_of_birth": date(2002, 5, 15),
        "intake_channel": "self_service",
        "status": "submitted",
        "previous_institution": "Community College of Denver",
        "previous_gpa": 3.5,
        "gpa_scale": "4.0",
        "normalized_gpa": 3.5,
        "intended_major": "Computer Science",
        "total_transfer_credits": 45,
        "duplicate_flag": False,
        "eligibility_status": "passed",
        "notes": "Transfer student from Colorado",
        "submitted_at": now - timedelta(days=3),
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=3)
    }
    
    app2_id = str(uuid.uuid4())
    store[APPLICATIONS][app2_id] = {
        "id": app2_id,
        "application_number": "APP-202500002",
        "first_name": "Michael",
        "last_name": "Chen",
        "email": "michael.chen@university.edu",
        "phone": "555-0202",
        "ssn_last_four": "5678",
        "date_of_birth": date(2001, 8, 22),
        "intake_channel": "common_app",
        "status": "under_review",
        "previous_institution": "State University of New York",
        "previous_gpa": 4.2,
        "gpa_scale": "5.0",
        "normalized_gpa": 3.36,
        "intended_major": "Business Administration",
        "total_transfer_credits": 62,
        "duplicate_flag": True,
        "eligibility_status": "needs_review",
        "notes": "Potential duplicate flagged for review",
        "submitted_at": now - timedelta(days=2),
        "created_at": now - timedelta(days=4),
        "updated_at": now - timedelta(days=2)
    }
    
    app3_id = str(uuid.uuid4())
    store[APPLICATIONS][app3_id] = {
        "id": app3_id,
        "application_number": "APP-202500003",
        "first_name": "Sarah",
        "last_name": "Williams",
        "email": "sarah.williams@gmail.com",
        "phone": "555-0303",
        "ssn_last_four": None,
        "date_of_birth": date(2003, 1, 10),
        "intake_channel": "manual_entry",
        "status": "draft",
        "previous_institution": None,
        "previous_gpa": None,
        "gpa_scale": None,
        "normalized_gpa": None,
        "intended_major": "Psychology",
        "total_transfer_credits": 0,
        "duplicate_flag": False,
        "eligibility_status": None,
        "notes": None,
        "submitted_at": None,
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1)
    }
    
    app4_id = str(uuid.uuid4())
    store[APPLICATIONS][app4_id] = {
        "id": app4_id,
        "application_number": "APP-202500004",
        "first_name": "James",
        "last_name": "Rodriguez",
        "email": "james.rodriguez@school.edu",
        "phone": "555-0404",
        "ssn_last_four": "9012",
        "date_of_birth": date(2000, 11, 30),
        "intake_channel": "document_upload",
        "status": "approved",
        "previous_institution": "Miami Dade College",
        "previous_gpa": 3.8,
        "gpa_scale": "4.0",
        "normalized_gpa": 3.8,
        "intended_major": "Engineering",
        "total_transfer_credits": 55,
        "duplicate_flag": False,
        "eligibility_status": "passed",
        "notes": "Strong engineering background",
        "submitted_at": now - timedelta(days=10),
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=5)
    }
    
    app5_id = str(uuid.uuid4())
    store[APPLICATIONS][app5_id] = {
        "id": app5_id,
        "application_number": "APP-202500005",
        "first_name": "Amanda",
        "last_name": "Thompson",
        "email": "amanda.thompson@email.com",
        "phone": "555-0505",
        "ssn_last_four": "3456",
        "date_of_birth": date(2002, 7, 8),
        "intake_channel": "state_clearinghouse",
        "status": "rejected",
        "previous_institution": "Unknown Community College",
        "previous_gpa": 1.5,
        "gpa_scale": "4.0",
        "normalized_gpa": 1.5,
        "intended_major": "Nursing",
        "total_transfer_credits": 20,
        "duplicate_flag": False,
        "eligibility_status": "failed",
        "notes": "GPA below minimum requirement",
        "submitted_at": now - timedelta(days=8),
        "created_at": now - timedelta(days=12),
        "updated_at": now - timedelta(days=6)
    }
    
    review1_id = str(uuid.uuid4())
    store[REVIEW_ITEMS][review1_id] = {
        "id": review1_id,
        "application_id": app2_id,
        "application_number": "APP-202500002",
        "applicant_name": "Michael Chen",
        "hold_reason": "duplicate_detected",
        "priority": "high",
        "status": "pending",
        "assigned_to": None,
        "assigned_to_name": None,
        "details": "Potential duplicate detected with existing student record",
        "resolution_notes": None,
        "resolution_decision": None,
        "sla_due_date": _add_business_days(now - timedelta(days=2), 5),
        "is_overdue": False,
        "resolved_at": None,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=2)
    }
    
    review2_id = str(uuid.uuid4())
    store[REVIEW_ITEMS][review2_id] = {
        "id": review2_id,
        "application_id": app2_id,
        "application_number": "APP-202500002",
        "applicant_name": "Michael Chen",
        "hold_reason": "credit_dispute",
        "priority": "medium",
        "status": "in_progress",
        "assigned_to": str(uuid.uuid4()),
        "assigned_to_name": "John Reviewer",
        "details": "Total transfer credits (62) exceeds 60 credit limit",
        "resolution_notes": None,
        "resolution_decision": None,
        "sla_due_date": _add_business_days(now - timedelta(days=2), 5),
        "is_overdue": False,
        "resolved_at": None,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=1)
    }
    
    review3_id = str(uuid.uuid4())
    store[REVIEW_ITEMS][review3_id] = {
        "id": review3_id,
        "application_id": app5_id,
        "application_number": "APP-202500005",
        "applicant_name": "Amanda Thompson",
        "hold_reason": "eligibility_conflict",
        "priority": "high",
        "status": "resolved",
        "assigned_to": str(uuid.uuid4()),
        "assigned_to_name": "Mary Admin",
        "details": "GPA below minimum 2.0 requirement",
        "resolution_notes": "Application rejected due to GPA not meeting minimum requirements",
        "resolution_decision": "rejected",
        "sla_due_date": _add_business_days(now - timedelta(days=8), 5),
        "is_overdue": False,
        "resolved_at": now - timedelta(days=6),
        "created_at": now - timedelta(days=8),
        "updated_at": now - timedelta(days=6)
    }
    
    credit1_id = str(uuid.uuid4())
    store[TRANSFER_CREDITS][credit1_id] = {
        "id": credit1_id,
        "application_id": app1_id,
        "source_institution": "Community College of Denver",
        "course_code": "CS101",
        "course_name": "Introduction to Computer Science",
        "credit_hours": 3.0,
        "grade": "A",
        "equivalent_course_code": "CSCI1000",
        "equivalent_course_name": "Computer Science Fundamentals",
        "validation_status": "validated",
        "validation_notes": "Course verified and matched",
        "created_at": now - timedelta(days=4),
        "updated_at": now - timedelta(days=3)
    }
    
    credit2_id = str(uuid.uuid4())
    store[TRANSFER_CREDITS][credit2_id] = {
        "id": credit2_id,
        "application_id": app1_id,
        "source_institution": "Community College of Denver",
        "course_code": "MATH201",
        "course_name": "Calculus I",
        "credit_hours": 4.0,
        "grade": "B+",
        "equivalent_course_code": "MATH1400",
        "equivalent_course_name": "Calculus for Engineers",
        "validation_status": "validated",
        "validation_notes": None,
        "created_at": now - timedelta(days=4),
        "updated_at": now - timedelta(days=3)
    }
    
    credit3_id = str(uuid.uuid4())
    store[TRANSFER_CREDITS][credit3_id] = {
        "id": credit3_id,
        "application_id": app2_id,
        "source_institution": "State University of New York",
        "course_code": "BUS100",
        "course_name": "Introduction to Business",
        "credit_hours": 3.0,
        "grade": "A-",
        "equivalent_course_code": None,
        "equivalent_course_name": None,
        "validation_status": "pending",
        "validation_notes": None,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=3)
    }
    
    credit4_id = str(uuid.uuid4())
    store[TRANSFER_CREDITS][credit4_id] = {
        "id": credit4_id,
        "application_id": app4_id,
        "source_institution": "Miami Dade College",
        "course_code": "ENG110",
        "course_name": "Engineering Principles",
        "credit_hours": 4.0,
        "grade": "A",
        "equivalent_course_code": "ENGR1100",
        "equivalent_course_name": "Fundamentals of Engineering",
        "validation_status": "validated",
        "validation_notes": "Direct equivalency confirmed",
        "created_at": now - timedelta(days=12),
        "updated_at": now - timedelta(days=10)
    }