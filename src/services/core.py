import uuid
from datetime import datetime, date
from typing import Any, Optional, Union

from src.schemas import (
    LeadCreate, LeadUpdate,
    CampaignCreate, CampaignUpdate,
    EmailTemplateCreate, EmailTemplateUpdate
)
from src.database import get_store

LEADS_COLLECTION = "leads"
CAMPAIGNS_COLLECTION = "campaigns"
ENROLLMENTS_COLLECTION = "enrollments"
EMAIL_TEMPLATES_COLLECTION = "email_templates"

SEGMENTS = ["S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8", "S9", "S10"]


def _calculate_segment(score: int) -> str:
    """Calculate segment based on score."""
    if score >= 90:
        return "S1"
    elif score >= 80:
        return "S2"
    elif score >= 70:
        return "S3"
    elif score >= 60:
        return "S4"
    elif score >= 50:
        return "S5"
    elif score >= 40:
        return "S6"
    elif score >= 30:
        return "S7"
    elif score >= 20:
        return "S8"
    elif score >= 10:
        return "S9"
    else:
        return "S10"


def _calculate_initial_score(data: LeadCreate) -> int:
    """Calculate initial lead score based on source and provided fields."""
    score = 0
    
    # Source tier bonus
    source_scores = {
        "LC-01": 15, "LC-06": 15,
        "LC-02": 10, "LC-04": 10,
        "LC-03": 5, "LC-07": 5,
        "LC-05": 2
    }
    score += source_scores.get(data.source, 0)
    
    # Corporate email bonus (not free email providers)
    free_domains = ["gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "aol.com"]
    email_domain = data.email.split("@")[-1].lower()
    if email_domain not in free_domains:
        score += 10
    
    # Phone provided bonus
    if data.phone:
        score += 5
    
    # Additional fields bonus
    if data.company_name:
        score += 5
    if data.job_title:
        score += 5
    if data.first_name and data.last_name:
        score += 5
    
    return min(score, 100)


def _recalculate_score(lead: dict) -> int:
    """Recalculate lead score based on demographic, behavioral, and firmographic factors."""
    # Demographic score (40%)
    demographic = 0
    if lead.get("first_name") and lead.get("last_name"):
        demographic += 15
    if lead.get("job_title"):
        demographic += 15
    if lead.get("phone"):
        demographic += 10
    demographic_weighted = demographic * 0.4
    
    # Behavioral score (35%) - simplified for in-memory
    behavioral = 0
    if lead.get("status") in ["contacted", "qualified"]:
        behavioral += 20
    if lead.get("status") == "nurturing":
        behavioral += 15
    if lead.get("last_activity_at"):
        behavioral += 15
    behavioral_weighted = behavioral * 0.35
    
    # Firmographic score (25%)
    firmographic = 0
    if lead.get("company_name"):
        firmographic += 15
    email_domain = lead.get("email", "").split("@")[-1].lower()
    free_domains = ["gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "aol.com"]
    if email_domain not in free_domains:
        firmographic += 10
    
    # Source tier bonus
    source_scores = {
        "LC-01": 15, "LC-06": 15,
        "LC-02": 10, "LC-04": 10,
        "LC-03": 5, "LC-07": 5,
        "LC-05": 2
    }
    firmographic += source_scores.get(lead.get("source", ""), 0)
    firmographic_weighted = firmographic * 0.25
    
    total = int(demographic_weighted + behavioral_weighted + firmographic_weighted)
    return min(max(total, 0), 100)


# Lead Functions
def create_lead(store: dict[str, Any], data: LeadCreate) -> Optional[dict]:
    """Create a new lead with automatic scoring and segmentation."""
    # Check for duplicate email
    for lead in store[LEADS_COLLECTION].values():
        if lead.get("email", "").lower() == data.email.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    score = _calculate_initial_score(data)
    segment = _calculate_segment(score)
    
    record = {
        "id": record_id,
        "email": data.email.lower(),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "company_name": data.company_name,
        "phone": data.phone,
        "job_title": data.job_title,
        "source": data.source,
        "score": score,
        "segment": segment,
        "status": "new",
        "assigned_to": None,
        "gdpr_consent": data.gdpr_consent,
        "ccpa_do_not_sell": data.ccpa_do_not_sell,
        "consent_timestamp": now if data.gdpr_consent else None,
        "last_activity_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[LEADS_COLLECTION][record_id] = record
    return record


def get_lead(store: dict[str, Any], lead_id: str) -> Optional[dict]:
    """Get a lead by ID."""
    return store[LEADS_COLLECTION].get(lead_id)


def get_leads(
    store: dict[str, Any],
    search: str = None,
    segment: str = None,
    source: str = None,
    status: str = None,
    min_score: int = None,
    max_score: int = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    """Get leads with filtering, sorting, and pagination."""
    items = list(store[LEADS_COLLECTION].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("email", "")).lower()
            or search_lower in str(i.get("first_name", "")).lower()
            or search_lower in str(i.get("last_name", "")).lower()
            or search_lower in str(i.get("company_name", "")).lower()
        ]
    
    # Segment filter
    if segment:
        items = [i for i in items if i.get("segment") == segment]
    
    # Source filter
    if source:
        items = [i for i in items if i.get("source") == source]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Score range filter
    if min_score is not None:
        items = [i for i in items if i.get("score", 0) >= min_score]
    if max_score is not None:
        items = [i for i in items if i.get("score", 0) <= max_score]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "score":
        items.sort(key=lambda i: i.get("score", 0), reverse=reverse)
    elif sort_by == "company_name":
        items.sort(key=lambda i: str(i.get("company_name") or "").lower(), reverse=reverse)
    elif sort_by == "last_activity_at":
        items.sort(key=lambda i: i.get("last_activity_at") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    
    # Paginate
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


def update_lead(store: dict[str, Any], lead_id: str, data: LeadUpdate) -> Optional[dict]:
    """Update a lead (email and source are immutable)."""
    record = store[LEADS_COLLECTION].get(lead_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    score_relevant_fields = ["first_name", "last_name", "company_name", "phone", "job_title", "status"]
    recalculate = any(field in update_data for field in score_relevant_fields)
    
    for field, value in update_data.items():
        record[field] = value
    
    if recalculate:
        record["score"] = _recalculate_score(record)
        record["segment"] = _calculate_segment(record["score"])
    
    if data.gdpr_consent and not record.get("consent_timestamp"):
        record["consent_timestamp"] = datetime.utcnow()
    
    record["updated_at"] = datetime.utcnow()
    record["last_activity_at"] = datetime.utcnow()
    return record


def delete_lead(store: dict[str, Any], lead_id: str) -> bool:
    """Delete a lead and cascade delete enrollments."""
    if lead_id not in store[LEADS_COLLECTION]:
        return False
    
    # Cascade delete enrollments
    enrollments_to_delete = [
        eid for eid, e in store[ENROLLMENTS_COLLECTION].items()
        if e.get("lead_id") == lead_id
    ]
    for eid in enrollments_to_delete:
        enrollment = store[ENROLLMENTS_COLLECTION][eid]
        campaign_id = enrollment.get("campaign_id")
        del store[ENROLLMENTS_COLLECTION][eid]
        # Update campaign enrolled count
        if campaign_id and campaign_id in store[CAMPAIGNS_COLLECTION]:
            _update_enrolled_count(store, campaign_id)
    
    del store[LEADS_COLLECTION][lead_id]
    return True


def recalculate_lead_score(store: dict[str, Any], lead_id: str) -> Optional[dict]:
    """Manually recalculate a lead's score."""
    record = store[LEADS_COLLECTION].get(lead_id)
    if not record:
        return None
    
    record["score"] = _recalculate_score(record)
    record["segment"] = _calculate_segment(record["score"])
    record["updated_at"] = datetime.utcnow()
    return record


# Campaign Functions
def create_campaign(store: dict[str, Any], data: CampaignCreate) -> dict:
    """Create a new campaign."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "track": data.track,
        "target_segments": data.target_segments or [],
        "status": data.status,
        "enrolled_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[CAMPAIGNS_COLLECTION][record_id] = record
    return record


def get_campaign(store: dict[str, Any], campaign_id: str) -> Optional[dict]:
    """Get a campaign by ID."""
    return store[CAMPAIGNS_COLLECTION].get(campaign_id)


def get_campaigns(
    store: dict[str, Any],
    search: str = None,
    track: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    """Get campaigns with filtering, sorting, and pagination."""
    items = list(store[CAMPAIGNS_COLLECTION].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Track filter
    if track:
        items = [i for i in items if i.get("track") == track]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "name":
        items.sort(key=lambda i: str(i.get("name", "")).lower(), reverse=reverse)
    elif sort_by == "enrolled_count":
        items.sort(key=lambda i: i.get("enrolled_count", 0), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    
    # Paginate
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


def update_campaign(store: dict[str, Any], campaign_id: str, data: CampaignUpdate) -> Optional[Union[dict, str]]:
    """Update a campaign with status transition validation."""
    record = store[CAMPAIGNS_COLLECTION].get(campaign_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate status transitions
    if "status" in update_data:
        current_status = record.get("status")
        new_status = update_data["status"]
        valid_transitions = {
            "draft": ["active"],
            "active": ["paused", "completed"],
            "paused": ["active"],
            "completed": []
        }
        if new_status != current_status and new_status not in valid_transitions.get(current_status, []):
            return f"Invalid status transition from {current_status} to {new_status}"
    
    # Track is immutable once active
    if "track" in update_data and record.get("status") != "draft":
        del update_data["track"]
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_campaign(store: dict[str, Any], campaign_id: str) -> Optional[Union[bool, str]]:
    """Delete a campaign (only if draft)."""
    record = store[CAMPAIGNS_COLLECTION].get(campaign_id)
    if not record:
        return None
    
    if record.get("status") != "draft":
        return "Can only delete campaigns in draft status"
    
    # Cascade delete enrollments
    enrollments_to_delete = [
        eid for eid, e in store[ENROLLMENTS_COLLECTION].items()
        if e.get("campaign_id") == campaign_id
    ]
    for eid in enrollments_to_delete:
        del store[ENROLLMENTS_COLLECTION][eid]
    
    del store[CAMPAIGNS_COLLECTION][campaign_id]
    return True


def _update_enrolled_count(store: dict[str, Any], campaign_id: str) -> None:
    """Update the enrolled count for a campaign."""
    campaign = store[CAMPAIGNS_COLLECTION].get(campaign_id)
    if campaign:
        count = sum(
            1 for e in store[ENROLLMENTS_COLLECTION].values()
            if e.get("campaign_id") == campaign_id and e.get("status") == "active"
        )
        campaign["enrolled_count"] = count


def enroll_lead_in_campaign(
    store: dict[str, Any],
    campaign_id: str,
    lead_id: str
) -> Optional[Union[dict, str]]:
    """Enroll a lead in a campaign."""
    campaign = store[CAMPAIGNS_COLLECTION].get(campaign_id)
    if not campaign:
        return None
    
    lead = store[LEADS_COLLECTION].get(lead_id)
    if not lead:
        return None
    
    if campaign.get("status") != "active":
        return "Campaign is not active"
    
    # Check for duplicate enrollment
    for enrollment in store[ENROLLMENTS_COLLECTION].values():
        if enrollment.get("lead_id") == lead_id and enrollment.get("campaign_id") == campaign_id:
            return "Lead is already enrolled in this campaign"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "lead_id": lead_id,
        "campaign_id": campaign_id,
        "status": "active",
        "enrolled_at": now,
        "completed_at": None,
    }
    store[ENROLLMENTS_COLLECTION][record_id] = record
    
    # Update campaign enrolled count
    _update_enrolled_count(store, campaign_id)
    
    # Update lead status to nurturing
    lead["status"] = "nurturing"
    lead["last_activity_at"] = now
    lead["updated_at"] = now
    
    return record


# Email Template Functions
def create_email_template(store: dict[str, Any], data: EmailTemplateCreate) -> Optional[Union[dict, str]]:
    """Create a new email template."""
    # Check template_code uniqueness
    if data.template_code:
        for template in store[EMAIL_TEMPLATES_COLLECTION].values():
            if template.get("template_code") == data.template_code:
                return None
    
    # Validate track+sequence_order uniqueness for nurture templates
    if data.template_type == "nurture" and data.track and data.sequence_order:
        for template in store[EMAIL_TEMPLATES_COLLECTION].values():
            if (template.get("template_type") == "nurture" and
                template.get("track") == data.track and
                template.get("sequence_order") == data.sequence_order):
                return "Sequence order already exists for this track"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "template_code": data.template_code,
        "subject": data.subject,
        "body_html": data.body_html,
        "body_text": data.body_text,
        "template_type": data.template_type,
        "track": data.track,
        "sequence_order": data.sequence_order,
        "created_at": now,
        "updated_at": now,
    }
    store[EMAIL_TEMPLATES_COLLECTION][record_id] = record
    return record


def get_email_template(store: dict[str, Any], template_id: str) -> Optional[dict]:
    """Get an email template by ID."""
    return store[EMAIL_TEMPLATES_COLLECTION].get(template_id)


def get_email_templates(
    store: dict[str, Any],
    search: str = None,
    template_type: str = None,
    track: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    """Get email templates with filtering and pagination."""
    items = list(store[EMAIL_TEMPLATES_COLLECTION].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("subject", "")).lower()
        ]
    
    # Template type filter
    if template_type:
        items = [i for i in items if i.get("template_type") == template_type]
    
    # Track filter
    if track:
        items = [i for i in items if i.get("track") == track]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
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


def update_email_template(
    store: dict[str, Any],
    template_id: str,
    data: EmailTemplateUpdate
) -> Optional[Union[dict, str]]:
    """Update an email template."""
    record = store[EMAIL_TEMPLATES_COLLECTION].get(template_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate sequence_order uniqueness within track
    if "sequence_order" in update_data and record.get("template_type") == "nurture":
        track = update_data.get("track", record.get("track"))
        seq = update_data["sequence_order"]
        for tid, template in store[EMAIL_TEMPLATES_COLLECTION].items():
            if tid != template_id and template.get("template_type") == "nurture":
                if template.get("track") == track and template.get("sequence_order") == seq:
                    return "Sequence order already exists for this track"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_email_template(store: dict[str, Any], template_id: str) -> bool:
    """Delete an email template."""
    if template_id not in store[EMAIL_TEMPLATES_COLLECTION]:
        return False
    del store[EMAIL_TEMPLATES_COLLECTION][template_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get dashboard statistics."""
    leads = list(store[LEADS_COLLECTION].values())
    campaigns = list(store[CAMPAIGNS_COLLECTION].values())
    templates = list(store[EMAIL_TEMPLATES_COLLECTION].values())
    
    total_leads = len(leads)
    hot_leads = sum(1 for l in leads if l.get("score", 0) >= 80)
    active_campaigns = sum(1 for c in campaigns if c.get("status") == "active")
    email_templates = len(templates)
    
    avg_score = 0.0
    if total_leads > 0:
        avg_score = round(sum(l.get("score", 0) for l in leads) / total_leads, 2)
    
    today = date.today()
    leads_today = sum(
        1 for l in leads
        if l.get("created_at") and l["created_at"].date() == today
    )
    
    converted = sum(1 for l in leads if l.get("status") == "converted")
    conversion_rate = 0.0
    if total_leads > 0:
        conversion_rate = round((converted / total_leads) * 100, 2)
    
    return {
        "total_leads": total_leads,
        "hot_leads": hot_leads,
        "active_campaigns": active_campaigns,
        "email_templates": email_templates,
        "avg_score": avg_score,
        "leads_today": leads_today,
        "conversion_rate": conversion_rate
    }


def get_segment_distribution(store: dict[str, Any]) -> list:
    """Get lead distribution by segment."""
    leads = list(store[LEADS_COLLECTION].values())
    total = len(leads)
    
    distribution = {}
    for segment in SEGMENTS:
        distribution[segment] = 0
    
    for lead in leads:
        segment = lead.get("segment")
        if segment in distribution:
            distribution[segment] += 1
    
    result = []
    for segment in SEGMENTS:
        count = distribution[segment]
        percentage = round((count / total * 100), 2) if total > 0 else 0.0
        result.append({
            "segment": segment,
            "count": count,
            "percentage": percentage
        })
    
    return result


def get_recent_leads(store: dict[str, Any], limit: int = 5) -> list:
    """Get most recent leads."""
    leads = list(store[LEADS_COLLECTION].values())
    leads.sort(key=lambda l: l.get("created_at") or datetime.min, reverse=True)
    return leads[:limit]


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[LEADS_COLLECTION]:
        return
    
    from src.schemas import LeadCreate, CampaignCreate, EmailTemplateCreate
    
    # Create sample leads
    leads_data = [
        LeadCreate(
            email="john.smith@techcorp.com",
            first_name="John",
            last_name="Smith",
            company_name="TechCorp Inc",
            phone="+1-555-0101",
            job_title="VP of Engineering",
            source="LC-01",
            gdpr_consent=True
        ),
        LeadCreate(
            email="sarah.jones@innovate.io",
            first_name="Sarah",
            last_name="Jones",
            company_name="Innovate.io",
            phone="+1-555-0102",
            job_title="CTO",
            source="LC-02",
            gdpr_consent=True
        ),
        LeadCreate(
            email="mike.wilson@startup.co",
            first_name="Mike",
            last_name="Wilson",
            company_name="Startup Co",
            job_title="Founder",
            source="LC-03",
            gdpr_consent=False
        ),
        LeadCreate(
            email="emily.brown@enterprise.com",
            first_name="Emily",
            last_name="Brown",
            company_name="Enterprise Solutions",
            phone="+1-555-0104",
            job_title="Director of IT",
            source="LC-04",
            gdpr_consent=True
        ),
        LeadCreate(
            email="david.lee@globaltech.net",
            first_name="David",
            last_name="Lee",
            company_name="GlobalTech",
            phone="+1-555-0105",
            job_title="Engineering Manager",
            source="LC-06",
            gdpr_consent=True
        ),
    ]
    
    created_leads = []
    for lead_data in leads_data:
        lead = create_lead(store, lead_data)
        if lead:
            created_leads.append(lead)
    
    # Update some leads to different statuses
    if len(created_leads) > 1:
        update_lead(store, created_leads[1]["id"], LeadUpdate(status="contacted"))
    if len(created_leads) > 3:
        update_lead(store, created_leads[3]["id"], LeadUpdate(status="qualified"))
    
    # Create sample campaigns
    campaigns_data = [
        CampaignCreate(
            name="Enterprise Welcome Series",
            description="Welcome campaign for enterprise leads",
            track="A",
            target_segments=["S1", "S2", "S3"],
            status="active"
        ),
        CampaignCreate(
            name="SMB Nurture Track",
            description="Nurturing campaign for small and medium businesses",
            track="B",
            target_segments=["S4", "S5", "S6"],
            status="active"
        ),
        CampaignCreate(
            name="Product Launch Announcement",
            description="Campaign for new product launch",
            track="C",
            target_segments=["S1", "S2"],
            status="draft"
        ),
        CampaignCreate(
            name="Re-engagement Campaign",
            description="Re-engage cold leads",
            track="D",
            target_segments=["S7", "S8", "S9", "S10"],
            status="paused"
        ),
    ]
    
    created_campaigns = []
    for campaign_data in campaigns_data:
        campaign = create_campaign(store, campaign_data)
        created_campaigns.append(campaign)
    
    # Enroll some leads in campaigns
    if created_leads and created_campaigns:
        for i, lead in enumerate(created_leads[:2]):
            active_campaign = next((c for c in created_campaigns if c["status"] == "active"), None)
            if active_campaign:
                enroll_lead_in_campaign(store, active_campaign["id"], lead["id"])
    
    # Create sample email templates
    templates_data = [
        EmailTemplateCreate(
            name="Welcome Email - Track A",
            template_code="WEL-A-001",
            subject="Welcome to Our Platform!",
            body_html="<html><body><h1>Welcome {{first_name}}!</h1><p>We're excited to have you.</p></body></html>",
            body_text="Welcome {{first_name}}! We're excited to have you.",
            template_type="welcome",
            track="A",
            sequence_order=1
        ),
        EmailTemplateCreate(
            name="Nurture Email 1 - Track A",
            template_code="NUR-A-001",
            subject="Discover Our Key Features",
            body_html="<html><body><h1>Hi {{first_name}}</h1><p>Check out our features.</p></body></html>",
            body_text="Hi {{first_name}}, Check out our features.",
            template_type="nurture",
            track="A",
            sequence_order=2
        ),
        EmailTemplateCreate(
            name="Nurture Email 2 - Track A",
            template_code="NUR-A-002",
            subject="Success Stories",
            body_html="<html><body><h1>See How Others Succeed</h1><p>Customer success stories.</p></body></html>",
            body_text="See How Others Succeed - Customer success stories.",
            template_type="nurture",
            track="A",
            sequence_order=3
        ),
        EmailTemplateCreate(
            name="High Score Alert",
            template_code="TRG-001",
            subject="Hot Lead Alert: {{lead_name}}",
            body_html="<html><body><h1>New Hot Lead!</h1><p>{{lead_name}} has scored {{score}}.</p></body></html>",
            body_text="New Hot Lead! {{lead_name}} has scored {{score}}.",
            template_type="trigger"
        ),
        EmailTemplateCreate(
            name="Weekly Digest",
            template_code="NOT-001",
            subject="Your Weekly Lead Summary",
            body_html="<html><body><h1>Weekly Summary</h1><p>Here's your lead activity this week.</p></body></html>",
            body_text="Weekly Summary - Here's your lead activity this week.",
            template_type="notification"
        ),
    ]
    
    for template_data in templates_data:
        create_email_template(store, template_data)