import uuid
from datetime import datetime, date
from typing import Any, Optional
from src.schemas import (
    LeadCreate, LeadUpdate, LeadAssignment,
    TeamMemberCreate, TeamMemberUpdate
)

LEADS_COLLECTION = "leads"
TEAM_MEMBERS_COLLECTION = "team_members"
ASSIGNMENT_HISTORY_COLLECTION = "assignment_history"
NOTIFICATIONS_COLLECTION = "notifications"

BUDGET_SCORES = {
    "over_500k": 25,
    "100k_500k": 20,
    "50k_100k": 15,
    "10k_50k": 10,
    "under_10k": 5
}

TIMELINE_SCORES = {
    "immediate": 20,
    "1_3_months": 16,
    "3_6_months": 12,
    "6_12_months": 8,
    "over_12_months": 4
}

AUTHORITY_SCORES = {
    "decision_maker": 15,
    "influencer": 12,
    "evaluator": 8,
    "end_user": 4
}

REQUIRED_FIELDS = [
    "full_name", "email", "phone", "company_name", "industry",
    "lead_source", "budget_range", "timeline", "product_interest", "decision_authority"
]


def calculate_quality_score(data: dict) -> dict:
    """Calculate quality score breakdown for a lead."""
    missing_fields = []
    completed_fields = 0
    
    for field in REQUIRED_FIELDS:
        if data.get(field):
            completed_fields += 1
        else:
            missing_fields.append(field)
    
    field_completeness_score = completed_fields * 4
    budget_score = BUDGET_SCORES.get(data.get("budget_range", ""), 0)
    timeline_score = TIMELINE_SCORES.get(data.get("timeline", ""), 0)
    authority_score = AUTHORITY_SCORES.get(data.get("decision_authority", ""), 0)
    
    total_score = field_completeness_score + budget_score + timeline_score + authority_score
    total_score = min(100, max(0, total_score))
    
    return {
        "total_score": total_score,
        "field_completeness_score": field_completeness_score,
        "budget_score": budget_score,
        "timeline_score": timeline_score,
        "authority_score": authority_score,
        "is_submittable": total_score >= 70,
        "missing_fields": missing_fields
    }


def get_member_name(store: dict[str, Any], member_id: Optional[str]) -> Optional[str]:
    """Get team member name by ID."""
    if not member_id:
        return None
    member = store[TEAM_MEMBERS_COLLECTION].get(member_id)
    return member.get("full_name") if member else None


def enrich_lead_with_names(store: dict[str, Any], lead: dict) -> dict:
    """Add assigned_to_name and submitted_by_name to lead."""
    lead["assigned_to_name"] = get_member_name(store, lead.get("assigned_to_id"))
    lead["submitted_by_name"] = get_member_name(store, lead.get("submitted_by_id"))
    return lead


def create_notification(store: dict[str, Any], recipient_id: str, notification_type: str,
                        title: str, message: str, lead_id: Optional[str] = None) -> dict:
    """Create a notification."""
    notification_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    notification = {
        "id": notification_id,
        "recipient_id": recipient_id,
        "notification_type": notification_type,
        "title": title,
        "message": message,
        "lead_id": lead_id,
        "is_read": False,
        "created_at": now
    }
    
    store[NOTIFICATIONS_COLLECTION][notification_id] = notification
    return notification


# Lead Functions
def create_lead(store: dict[str, Any], data: LeadCreate) -> dict:
    """Create a new lead with calculated quality score."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    lead_data = data.model_dump()
    score_breakdown = calculate_quality_score(lead_data)
    
    record = {
        "id": record_id,
        **lead_data,
        "quality_score": score_breakdown["total_score"],
        "status": "new",
        "assigned_to_id": None,
        "submitted_by_id": None,
        "assignment_reason": None,
        "assignment_notes": None,
        "assignment_date": None,
        "submitted_at": None,
        "reassignment_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    
    store[LEADS_COLLECTION][record_id] = record
    return enrich_lead_with_names(store, record.copy())


def get_lead(store: dict[str, Any], lead_id: str) -> Optional[dict]:
    """Get a lead by ID with enriched names."""
    lead = store[LEADS_COLLECTION].get(lead_id)
    if lead:
        return enrich_lead_with_names(store, lead.copy())
    return None


def get_leads(store: dict[str, Any], status: Optional[str] = None,
              lead_source: Optional[str] = None, product_interest: Optional[str] = None,
              min_quality_score: Optional[int] = None, max_quality_score: Optional[int] = None,
              assigned_to_id: Optional[str] = None, submitted_by_id: Optional[str] = None,
              date_from: Optional[str] = None, date_to: Optional[str] = None,
              search: Optional[str] = None, sort_by: str = "created_at",
              order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    """List leads with filtering, sorting, and pagination."""
    items = list(store[LEADS_COLLECTION].values())
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if lead_source:
        items = [i for i in items if i.get("lead_source") == lead_source]
    
    if product_interest:
        items = [i for i in items if i.get("product_interest") == product_interest]
    
    if min_quality_score is not None:
        items = [i for i in items if i.get("quality_score", 0) >= min_quality_score]
    
    if max_quality_score is not None:
        items = [i for i in items if i.get("quality_score", 0) <= max_quality_score]
    
    if assigned_to_id:
        items = [i for i in items if i.get("assigned_to_id") == assigned_to_id]
    
    if submitted_by_id:
        items = [i for i in items if i.get("submitted_by_id") == submitted_by_id]
    
    if date_from:
        try:
            from_date = datetime.strptime(date_from, "%Y-%m-%d").date()
            items = [i for i in items if i.get("created_at") and i["created_at"].date() >= from_date]
        except ValueError:
            pass
    
    if date_to:
        try:
            to_date = datetime.strptime(date_to, "%Y-%m-%d").date()
            items = [i for i in items if i.get("created_at") and i["created_at"].date() <= to_date]
        except ValueError:
            pass
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("full_name", "")).lower() or
            search_lower in str(i.get("company_name", "")).lower() or
            search_lower in str(i.get("email", "")).lower()
        )]
    
    valid_sort_fields = ["quality_score", "company_name", "created_at", "submitted_at"]
    if sort_by not in valid_sort_fields:
        sort_by = "created_at"
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched_items = [enrich_lead_with_names(store, item.copy()) for item in paginated]
    
    return {
        "items": enriched_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def update_lead(store: dict[str, Any], lead_id: str, data: LeadUpdate) -> Optional[dict]:
    """Update a lead and recalculate quality score if needed."""
    record = store[LEADS_COLLECTION].get(lead_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    recalculate_fields = {"budget_range", "timeline", "decision_authority", "full_name",
                          "email", "phone", "company_name", "industry", "lead_source",
                          "product_interest"}
    
    needs_recalc = bool(recalculate_fields & set(update_data.keys()))
    
    for field, value in update_data.items():
        if field not in ("id", "created_at"):
            record[field] = value
    
    if needs_recalc:
        score_breakdown = calculate_quality_score(record)
        record["quality_score"] = score_breakdown["total_score"]
    
    record["updated_at"] = datetime.utcnow()
    
    return enrich_lead_with_names(store, record.copy())


def delete_lead(store: dict[str, Any], lead_id: str) -> bool:
    """Delete a lead and its assignment history."""
    if lead_id not in store[LEADS_COLLECTION]:
        return False
    
    del store[LEADS_COLLECTION][lead_id]
    
    history_to_delete = [
        h_id for h_id, h in store[ASSIGNMENT_HISTORY_COLLECTION].items()
        if h.get("lead_id") == lead_id
    ]
    for h_id in history_to_delete:
        del store[ASSIGNMENT_HISTORY_COLLECTION][h_id]
    
    return True


def submit_lead_for_review(store: dict[str, Any], lead_id: str) -> dict:
    """Submit a lead for manager review."""
    lead = store[LEADS_COLLECTION].get(lead_id)
    if not lead:
        return {"error": "not_found", "message": "Lead not found"}
    
    if lead.get("status") != "new":
        return {"error": "invalid_status", "message": "Lead can only be submitted when status is 'new'"}
    
    if lead.get("quality_score", 0) < 70:
        return {"error": "low_score", "message": f"Quality score must be at least 70 to submit. Current score: {lead.get('quality_score', 0)}"}
    
    now = datetime.utcnow()
    lead["status"] = "pending_review"
    lead["submitted_at"] = now
    lead["updated_at"] = now
    
    managers = [m for m in store[TEAM_MEMBERS_COLLECTION].values()
                if m.get("role") == "manager" and m.get("is_active")]
    
    for manager in managers:
        create_notification(
            store,
            recipient_id=manager["id"],
            notification_type="lead_submitted",
            title="New Lead Submitted for Review",
            message=f"Lead '{lead.get('full_name')}' from {lead.get('company_name')} has been submitted for review.",
            lead_id=lead_id
        )
    
    return enrich_lead_with_names(store, lead.copy())


def assign_lead(store: dict[str, Any], lead_id: str, data: LeadAssignment) -> dict:
    """Assign a lead to a team member."""
    lead = store[LEADS_COLLECTION].get(lead_id)
    if not lead:
        return {"error": "not_found", "message": "Lead not found"}
    
    if lead.get("status") != "pending_review":
        return {"error": "invalid_status", "message": "Lead can only be assigned when status is 'pending_review'"}
    
    assignee = store[TEAM_MEMBERS_COLLECTION].get(data.assigned_to_id)
    if not assignee:
        return {"error": "invalid_assignee", "message": "Assignee not found"}
    
    if not assignee.get("is_active"):
        return {"error": "invalid_assignee", "message": "Assignee is not active"}
    
    now = datetime.utcnow()
    previous_owner_id = lead.get("assigned_to_id")
    
    if previous_owner_id:
        lead["reassignment_count"] = lead.get("reassignment_count", 0) + 1
    
    history_id = str(uuid.uuid4())
    managers = [m for m in store[TEAM_MEMBERS_COLLECTION].values()
                if m.get("role") == "manager" and m.get("is_active")]
    assigned_by_id = managers[0]["id"] if managers else data.assigned_to_id
    
    history_record = {
        "id": history_id,
        "lead_id": lead_id,
        "previous_owner_id": previous_owner_id,
        "new_owner_id": data.assigned_to_id,
        "assignment_reason": data.assignment_reason,
        "assignment_notes": data.assignment_notes,
        "assigned_by_id": assigned_by_id,
        "created_at": now
    }
    store[ASSIGNMENT_HISTORY_COLLECTION][history_id] = history_record
    
    lead["assigned_to_id"] = data.assigned_to_id
    lead["assignment_reason"] = data.assignment_reason
    lead["assignment_notes"] = data.assignment_notes
    lead["assignment_date"] = now
    lead["status"] = "in_progress"
    lead["updated_at"] = now
    
    create_notification(
        store,
        recipient_id=data.assigned_to_id,
        notification_type="lead_assigned",
        title="New Lead Assigned to You",
        message=f"Lead '{lead.get('full_name')}' from {lead.get('company_name')} has been assigned to you.",
        lead_id=lead_id
    )
    
    create_notification(
        store,
        recipient_id=assigned_by_id,
        notification_type="assignment_confirmed",
        title="Lead Assignment Confirmed",
        message=f"Lead '{lead.get('full_name')}' has been assigned to {assignee.get('full_name')}.",
        lead_id=lead_id
    )
    
    return enrich_lead_with_names(store, lead.copy())


def get_quality_score_breakdown(store: dict[str, Any], lead_id: str) -> Optional[dict]:
    """Get quality score breakdown for a lead."""
    lead = store[LEADS_COLLECTION].get(lead_id)
    if not lead:
        return None
    return calculate_quality_score(lead)


def get_assignment_history(store: dict[str, Any], lead_id: str) -> list:
    """Get assignment history for a lead with enriched names."""
    history = [h for h in store[ASSIGNMENT_HISTORY_COLLECTION].values()
               if h.get("lead_id") == lead_id]
    
    history.sort(key=lambda h: h.get("created_at") or "", reverse=True)
    
    enriched_history = []
    for h in history:
        h_copy = h.copy()
        h_copy["previous_owner_name"] = get_member_name(store, h.get("previous_owner_id"))
        h_copy["new_owner_name"] = get_member_name(store, h.get("new_owner_id"))
        h_copy["assigned_by_name"] = get_member_name(store, h.get("assigned_by_id"))
        enriched_history.append(h_copy)
    
    return enriched_history


# Team Member Functions
def create_team_member(store: dict[str, Any], data: TeamMemberCreate) -> dict:
    """Create a new team member."""
    existing = [m for m in store[TEAM_MEMBERS_COLLECTION].values()
                if m.get("email", "").lower() == data.email.lower()]
    if existing:
        return {"error": "duplicate_email", "message": "Email already exists"}
    
    member_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": member_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    
    store[TEAM_MEMBERS_COLLECTION][member_id] = record
    return enrich_team_member_with_counts(store, record.copy())


def get_team_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    """Get a team member by ID with counts."""
    member = store[TEAM_MEMBERS_COLLECTION].get(member_id)
    if member:
        return enrich_team_member_with_counts(store, member.copy())
    return None


def enrich_team_member_with_counts(store: dict[str, Any], member: dict) -> dict:
    """Add active_leads_count, total_assigned_count, has_high_workload to member."""
    member_id = member.get("id")
    
    active_leads = [l for l in store[LEADS_COLLECTION].values()
                    if l.get("assigned_to_id") == member_id and l.get("status") == "in_progress"]
    total_assigned = [l for l in store[LEADS_COLLECTION].values()
                      if l.get("assigned_to_id") == member_id]
    
    member["active_leads_count"] = len(active_leads)
    member["total_assigned_count"] = len(total_assigned)
    member["has_high_workload"] = len(active_leads) > 15
    
    return member


def get_team_members(store: dict[str, Any], role: Optional[str] = None,
                     is_active: Optional[bool] = None, search: Optional[str] = None,
                     page: int = 1, page_size: int = 20) -> dict:
    """List team members with filtering and pagination."""
    items = list(store[TEAM_MEMBERS_COLLECTION].values())
    
    if role:
        items = [i for i in items if i.get("role") == role]
    
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("full_name", "")).lower() or
            search_lower in str(i.get("email", "")).lower()
        )]
    
    items.sort(key=lambda i: i.get("full_name", ""))
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched_items = [enrich_team_member_with_counts(store, item.copy()) for item in paginated]
    
    return {
        "items": enriched_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def update_team_member(store: dict[str, Any], member_id: str, data: TeamMemberUpdate) -> Optional[dict]:
    """Update a team member."""
    record = store[TEAM_MEMBERS_COLLECTION].get(member_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data:
        existing = [m for m in store[TEAM_MEMBERS_COLLECTION].values()
                    if m.get("email", "").lower() == update_data["email"].lower()
                    and m.get("id") != member_id]
        if existing:
            return {"error": "duplicate_email", "message": "Email already exists"}
    
    for field, value in update_data.items():
        if field not in ("id", "created_at"):
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    return enrich_team_member_with_counts(store, record.copy())


def delete_team_member(store: dict[str, Any], member_id: str) -> Optional[bool]:
    """Delete a team member if they have no active assigned leads."""
    if member_id not in store[TEAM_MEMBERS_COLLECTION]:
        return None
    
    active_leads = [l for l in store[LEADS_COLLECTION].values()
                    if l.get("assigned_to_id") == member_id and l.get("status") == "in_progress"]
    
    if active_leads:
        return False
    
    del store[TEAM_MEMBERS_COLLECTION][member_id]
    return True


# Notification Functions
def get_notifications(store: dict[str, Any], is_read: Optional[bool] = None,
                      notification_type: Optional[str] = None,
                      page: int = 1, page_size: int = 20) -> dict:
    """List notifications with filtering and pagination."""
    items = list(store[NOTIFICATIONS_COLLECTION].values())
    
    if is_read is not None:
        items = [i for i in items if i.get("is_read") == is_read]
    
    if notification_type:
        items = [i for i in items if i.get("notification_type") == notification_type]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    unread_count = sum(1 for i in store[NOTIFICATIONS_COLLECTION].values() if not i.get("is_read"))
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "unread_count": unread_count,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    """Mark a notification as read."""
    notification = store[NOTIFICATIONS_COLLECTION].get(notification_id)
    if not notification:
        return None
    
    notification["is_read"] = True
    return notification


def mark_all_notifications_read(store: dict[str, Any]) -> int:
    """Mark all notifications as read and return count."""
    count = 0
    for notification in store[NOTIFICATIONS_COLLECTION].values():
        if not notification.get("is_read"):
            notification["is_read"] = True
            count += 1
    return count


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get dashboard statistics."""
    leads = list(store[LEADS_COLLECTION].values())
    total = len(leads)
    
    pending_review = sum(1 for l in leads if l.get("status") == "pending_review")
    in_progress = sum(1 for l in leads if l.get("status") == "in_progress")
    qualified = sum(1 for l in leads if l.get("status") == "qualified")
    disqualified = sum(1 for l in leads if l.get("status") == "disqualified")
    
    quality_scores = [l.get("quality_score", 0) for l in leads if l.get("quality_score") is not None]
    avg_quality = sum(quality_scores) / len(quality_scores) if quality_scores else 0.0
    
    today = date.today()
    submitted_today = sum(1 for l in leads
                          if l.get("submitted_at") and l["submitted_at"].date() == today)
    assigned_today = sum(1 for l in leads
                         if l.get("assignment_date") and l["assignment_date"].date() == today)
    
    return {
        "total_leads": total,
        "pending_review_count": pending_review,
        "in_progress_count": in_progress,
        "qualified_count": qualified,
        "disqualified_count": disqualified,
        "average_quality_score": round(avg_quality, 2),
        "leads_submitted_today": submitted_today,
        "leads_assigned_today": assigned_today
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[TEAM_MEMBERS_COLLECTION]:
        return
    
    now = datetime.utcnow()
    
    manager1_id = str(uuid.uuid4())
    manager2_id = str(uuid.uuid4())
    rep1_id = str(uuid.uuid4())
    rep2_id = str(uuid.uuid4())
    rep3_id = str(uuid.uuid4())
    
    store[TEAM_MEMBERS_COLLECTION][manager1_id] = {
        "id": manager1_id,
        "full_name": "Sarah Johnson",
        "email": "sarah.johnson@company.com",
        "role": "manager",
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    
    store[TEAM_MEMBERS_COLLECTION][manager2_id] = {
        "id": manager2_id,
        "full_name": "Michael Chen",
        "email": "michael.chen@company.com",
        "role": "manager",
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    
    store[TEAM_MEMBERS_COLLECTION][rep1_id] = {
        "id": rep1_id,
        "full_name": "Emily Davis",
        "email": "emily.davis@company.com",
        "role": "sales_rep",
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    
    store[TEAM_MEMBERS_COLLECTION][rep2_id] = {
        "id": rep2_id,
        "full_name": "James Wilson",
        "email": "james.wilson@company.com",
        "role": "sales_rep",
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    
    store[TEAM_MEMBERS_COLLECTION][rep3_id] = {
        "id": rep3_id,
        "full_name": "Lisa Thompson",
        "email": "lisa.thompson@company.com",
        "role": "sales_rep",
        "is_active": False,
        "created_at": now,
        "updated_at": now
    }
    
    lead1_id = str(uuid.uuid4())
    lead2_id = str(uuid.uuid4())
    lead3_id = str(uuid.uuid4())
    lead4_id = str(uuid.uuid4())
    lead5_id = str(uuid.uuid4())
    
    lead1_data = {
        "full_name": "John Smith",
        "email": "john.smith@techcorp.com",
        "phone": "+1-555-123-4567",
        "company_name": "TechCorp Industries",
        "industry": "technology",
        "lead_source": "website",
        "budget_range": "100k_500k",
        "timeline": "1_3_months",
        "product_interest": "crm",
        "decision_authority": "decision_maker",
        "qualification_notes": "Looking for a comprehensive CRM solution to replace their legacy system. Has budget approval and timeline is aggressive. Key decision maker with full authority to sign contracts."
    }
    score1 = calculate_quality_score(lead1_data)
    store[LEADS_COLLECTION][lead1_id] = {
        "id": lead1_id,
        **lead1_data,
        "quality_score": score1["total_score"],
        "status": "new",
        "assigned_to_id": None,
        "submitted_by_id": None,
        "assignment_reason": None,
        "assignment_notes": None,
        "assignment_date": None,
        "submitted_at": None,
        "reassignment_count": 0,
        "created_at": now,
        "updated_at": now
    }
    
    lead2_data = {
        "full_name": "Maria Garcia",
        "email": "maria.garcia@healthplus.org",
        "phone": "+1-555-234-5678",
        "company_name": "HealthPlus Medical",
        "industry": "healthcare",
        "lead_source": "referral",
        "budget_range": "over_500k",
        "timeline": "immediate",
        "product_interest": "erp",
        "decision_authority": "decision_maker",
        "qualification_notes": "Healthcare organization seeking integrated ERP solution for patient management and billing. Urgent need due to regulatory compliance requirements. Strong budget and executive sponsorship confirmed."
    }
    score2 = calculate_quality_score(lead2_data)
    store[LEADS_COLLECTION][lead2_id] = {
        "id": lead2_id,
        **lead2_data,
        "quality_score": score2["total_score"],
        "status": "pending_review",
        "assigned_to_id": None,
        "submitted_by_id": manager1_id,
        "assignment_reason": None,
        "assignment_notes": None,
        "assignment_date": None,
        "submitted_at": now,
        "reassignment_count": 0,
        "created_at": now,
        "updated_at": now
    }
    
    lead3_data = {
        "full_name": "Robert Brown",
        "email": "robert.brown@finserv.com",
        "phone": "+1-555-345-6789",
        "company_name": "FinServ Solutions",
        "industry": "finance",
        "lead_source": "trade_show",
        "budget_range": "50k_100k",
        "timeline": "3_6_months",
        "product_interest": "analytics",
        "decision_authority": "influencer",
        "qualification_notes": "Financial services company looking for advanced analytics and reporting tools. Has influence over purchasing decisions but final approval needed from CFO. Good fit for our mid-tier analytics package."
    }
    score3 = calculate_quality_score(lead3_data)
    store[LEADS_COLLECTION][lead3_id] = {
        "id": lead3_id,
        **lead3_data,
        "quality_score": score3["total_score"],
        "status": "in_progress",
        "assigned_to_id": rep1_id,
        "submitted_by_id": manager1_id,
        "assignment_reason": "expertise",
        "assignment_notes": "Emily has experience with financial services clients",
        "assignment_date": now,
        "submitted_at": now,
        "reassignment_count": 0,
        "created_at": now,
        "updated_at": now
    }
    
    history1_id = str(uuid.uuid4())
    store[ASSIGNMENT_HISTORY_COLLECTION][history1_id] = {
        "id": history1_id,
        "lead_id": lead3_id,
        "previous_owner_id": None,
        "new_owner_id": rep1_id,
        "assignment_reason": "expertise",
        "assignment_notes": "Emily has experience with financial services clients",
        "assigned_by_id": manager1_id,
        "created_at": now
    }
    
    lead4_data = {
        "full_name": "Jennifer Lee",
        "email": "jennifer.lee@retailmax.com",
        "phone": "+1-555-456-7890",
        "company_name": "RetailMax Stores",
        "industry": "retail",
        "lead_source": "cold_call",
        "budget_range": "10k_50k",
        "timeline": "6_12_months",
        "product_interest": "customer_service",
        "decision_authority": "evaluator",
        "qualification_notes": "Retail chain exploring customer service platform options. Currently in early evaluation phase. Budget is limited but they have multiple locations that could scale. Contact is leading the evaluation team but not final decision maker."
    }
    score4 = calculate_quality_score(lead4_data)
    store[LEADS_COLLECTION][lead4_id] = {
        "id": lead4_id,
        **lead4_data,
        "quality_score": score4["total_score"],
        "status": "new",
        "assigned_to_id": None,
        "submitted_by_id": None,
        "assignment_reason": None,
        "assignment_notes": None,
        "assignment_date": None,
        "submitted_at": None,
        "reassignment_count": 0,
        "created_at": now,
        "updated_at": now
    }
    
    lead5_data = {
        "full_name": "David Miller",
        "email": "david.miller@manufacorp.com",
        "phone": "+1-555-567-8901",
        "company_name": "ManuCorp Manufacturing",
        "industry": "manufacturing",
        "lead_source": "partner",
        "budget_range": "100k_500k",
        "timeline": "1_3_months",
        "product_interest": "field_service",
        "decision_authority": "decision_maker",
        "qualification_notes": "Manufacturing company needs field service management solution for their technicians. Partner referral with warm introduction. Has budget allocated for this fiscal year and wants to implement before Q4. Primary decision maker for technology purchases."
    }
    score5 = calculate_quality_score(lead5_data)
    store[LEADS_COLLECTION][lead5_id] = {
        "id": lead5_id,
        **lead5_data,
        "quality_score": score5["total_score"],
        "status": "qualified",
        "assigned_to_id": rep2_id,
        "submitted_by_id": manager2_id,
        "assignment_reason": "territory",
        "assignment_notes": "James covers the manufacturing sector in this region",
        "assignment_date": now,
        "submitted_at": now,
        "reassignment_count": 0,
        "created_at": now,
        "updated_at": now
    }
    
    history2_id = str(uuid.uuid4())
    store[ASSIGNMENT_HISTORY_COLLECTION][history2_id] = {
        "id": history2_id,
        "lead_id": lead5_id,
        "previous_owner_id": None,
        "new_owner_id": rep2_id,
        "assignment_reason": "territory",
        "assignment_notes": "James covers the manufacturing sector in this region",
        "assigned_by_id": manager2_id,
        "created_at": now
    }
    
    notif1_id = str(uuid.uuid4())
    store[NOTIFICATIONS_COLLECTION][notif1_id] = {
        "id": notif1_id,
        "recipient_id": manager1_id,
        "notification_type": "lead_submitted",
        "title": "New Lead Submitted for Review",
        "message": "Lead 'Maria Garcia' from HealthPlus Medical has been submitted for review.",
        "lead_id": lead2_id,
        "is_read": False,
        "created_at": now
    }
    
    notif2_id = str(uuid.uuid4())
    store[NOTIFICATIONS_COLLECTION][notif2_id] = {
        "id": notif2_id,
        "recipient_id": rep1_id,
        "notification_type": "lead_assigned",
        "title": "New Lead Assigned to You",
        "message": "Lead 'Robert Brown' from FinServ Solutions has been assigned to you.",
        "lead_id": lead3_id,
        "is_read": True,
        "created_at": now
    }
    
    notif3_id = str(uuid.uuid4())
    store[NOTIFICATIONS_COLLECTION][notif3_id] = {
        "id": notif3_id,
        "recipient_id": rep2_id,
        "notification_type": "lead_assigned",
        "title": "New Lead Assigned to You",
        "message": "Lead 'David Miller' from ManuCorp Manufacturing has been assigned to you.",
        "lead_id": lead5_id,
        "is_read": False,
        "created_at": now
    }
    
    notif4_id = str(uuid.uuid4())
    store[NOTIFICATIONS_COLLECTION][notif4_id] = {
        "id": notif4_id,
        "recipient_id": manager2_id,
        "notification_type": "assignment_confirmed",
        "title": "Lead Assignment Confirmed",
        "message": "Lead 'David Miller' has been assigned to James Wilson.",
        "lead_id": lead5_id,
        "is_read": False,
        "created_at": now
    }