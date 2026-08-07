import uuid
from datetime import datetime, timedelta
from typing import Any, Optional
from src.schemas import CampaignCreate, CampaignUpdate, LeadCreate, LeadUpdate, SalesAlertCreate, SalesAlertUpdate
from src.database import get_store

# Campaign functions
_CAMPAIGNS_COLLECTION = "campaigns"

def create_campaign(store: dict[str, Any], data: CampaignCreate) -> dict:
    """Create a new marketing campaign"""
    # Check for name uniqueness
    campaigns = list(store[_CAMPAIGNS_COLLECTION].values())
    if any(c["name"] == data.name for c in campaigns):
        raise ValueError("Campaign name must be unique")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "type": data.type,
        "status": "draft",  # Default status
        "triggers": data.triggers,
        "constraints": data.constraints,
        "flow_steps": data.flow_steps,
        "created_at": now,
        "updated_at": now,
    }
    store[_CAMPAIGNS_COLLECTION][record_id] = record
    return record

def get_campaigns(store: dict[str, Any], status: str = None, type: str = None, 
                 page: int = 1, page_size: int = 20) -> dict:
    """List campaigns with filtering and pagination"""
    items = list(store[_CAMPAIGNS_COLLECTION].values())
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by type  
    if type:
        items = [i for i in items if i.get("type") == type]
    
    # Sort by created_at DESC
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "campaigns": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_campaign(store: dict[str, Any], campaign_id: str) -> Optional[dict]:
    """Get campaign by ID"""
    return store[_CAMPAIGNS_COLLECTION].get(campaign_id)

def update_campaign(store: dict[str, Any], campaign_id: str, data: CampaignUpdate) -> Optional[dict]:
    """Update campaign (partial)"""
    record = store[_CAMPAIGNS_COLLECTION].get(campaign_id)
    if not record:
        return None
    
    # Check name uniqueness if name is being updated
    if data.name and data.name != record["name"]:
        campaigns = list(store[_CAMPAIGNS_COLLECTION].values())
        if any(c["name"] == data.name and c["id"] != campaign_id for c in campaigns):
            raise ValueError("Campaign name must be unique")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_campaign(store: dict[str, Any], campaign_id: str) -> bool:
    """Delete campaign (soft delete by setting status to completed)"""
    record = store[_CAMPAIGNS_COLLECTION].get(campaign_id)
    if not record:
        return False
    record["status"] = "completed"
    record["updated_at"] = datetime.utcnow()
    return True

# Lead functions
_LEADS_COLLECTION = "leads"

def _assign_territory(company: str) -> str:
    """Auto-assign territory based on company name"""
    # Simple territory assignment logic
    if any(word in company.lower() for word in ["tech", "software", "digital"]):
        return "Technology"
    elif any(word in company.lower() for word in ["health", "medical", "pharma"]):
        return "Healthcare"
    elif any(word in company.lower() for word in ["finance", "bank", "capital"]):
        return "Financial"
    else:
        return "General"

def _calculate_lead_score(lead_data: dict) -> int:
    """Calculate lead score based on lead attributes"""
    score = 0
    
    # Company size scoring
    company_size = lead_data.get("company_size")
    if company_size == "10000+":
        score += 25
    elif company_size == "5001-10000":
        score += 20
    elif company_size == "1001-5000":
        score += 15
    elif company_size == "101-1000":
        score += 10
    
    # Job title scoring
    job_title = (lead_data.get("job_title") or "").lower()
    if any(word in job_title for word in ["ceo", "cto", "vp", "president", "director"]):
        score += 20
    elif any(word in job_title for word in ["manager", "lead", "head"]):
        score += 15
    
    # UTM source scoring
    utm_source = lead_data.get("utm_source")
    if utm_source in ["linkedin", "google-ads", "conference"]:
        score += 10
    
    return min(score, 100)  # Cap at 100

def _update_lead_status_by_score(lead_data: dict) -> str:
    """Auto-promote lead status based on score thresholds"""
    score = lead_data["lead_score"]
    current_status = lead_data.get("lead_status", "inquiry")
    
    if score >= 100 and current_status != "sql":
        return "sql"
    elif score >= 75 and current_status not in ["sal", "sql"]:
        return "sal" 
    elif score >= 50 and current_status not in ["mql", "sal", "sql"]:
        return "mql"
    elif score >= 25 and current_status == "inquiry":
        return "marketing_engaged"
    
    return current_status

def create_lead(store: dict[str, Any], data: LeadCreate) -> dict:
    """Create a new lead"""
    # Check email uniqueness
    leads = list(store[_LEADS_COLLECTION].values())
    if any(l["email"].lower() == data.email.lower() for l in leads):
        raise ValueError("Email must be unique")
    
    # Validate at least one consent flag is true
    if not (data.consent_gdpr or data.consent_ccpa or data.consent_casl):
        raise ValueError("At least one consent flag must be true")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Auto-assign territory
    territory = _assign_territory(data.company)
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "lead_score": 0,
        "lead_status": "inquiry",
        "territory": territory,
        "do_not_contact": False,
        "last_engagement_date": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Calculate initial lead score
    record["lead_score"] = _calculate_lead_score(record)
    record["lead_status"] = _update_lead_status_by_score(record)
    
    store[_LEADS_COLLECTION][record_id] = record
    return record

def get_leads(store: dict[str, Any], status: str = None, score_min: int = None,
             score_max: int = None, territory: str = None, page: int = 1, 
             page_size: int = 20) -> dict:
    """List leads with filtering and pagination"""
    items = list(store[_LEADS_COLLECTION].values())
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("lead_status") == status]
    
    # Filter by score range
    if score_min is not None:
        items = [i for i in items if i.get("lead_score", 0) >= score_min]
    
    if score_max is not None:
        items = [i for i in items if i.get("lead_score", 0) <= score_max]
    
    # Filter by territory
    if territory:
        items = [i for i in items if i.get("territory") == territory]
    
    # Sort by lead_score DESC then created_at DESC
    items.sort(key=lambda i: (i.get("lead_score", 0), i.get("created_at") or datetime.min), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "leads": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_lead(store: dict[str, Any], lead_id: str) -> Optional[dict]:
    """Get lead by ID"""
    return store[_LEADS_COLLECTION].get(lead_id)

def update_lead(store: dict[str, Any], lead_id: str, data: LeadUpdate) -> Optional[dict]:
    """Update lead (partial)"""
    record = store[_LEADS_COLLECTION].get(lead_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Update fields
    for field, value in update_data.items():
        record[field] = value
    
    # Recalculate lead score if engagement data changes
    if "last_engagement_date" in update_data:
        record["lead_score"] = _calculate_lead_score(record)
        record["lead_status"] = _update_lead_status_by_score(record)
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_lead(store: dict[str, Any], lead_id: str) -> bool:
    """Delete lead and cascade to related sales alerts"""
    if lead_id not in store[_LEADS_COLLECTION]:
        return False
    
    # Delete the lead
    del store[_LEADS_COLLECTION][lead_id]
    
    # Cascade delete related sales alerts
    sales_alerts = store.get(_SALES_ALERTS_COLLECTION, {})
    alert_ids_to_delete = [
        alert_id for alert_id, alert in sales_alerts.items() 
        if alert["lead_id"] == lead_id
    ]
    
    for alert_id in alert_ids_to_delete:
        del sales_alerts[alert_id]
    
    return True

# Sales Alert functions
_SALES_ALERTS_COLLECTION = "sales_alerts"

def _check_alert_deduplication(store: dict[str, Any], lead_id: str, alert_type: str) -> bool:
    """Check if similar alert exists within 24 hours"""
    alerts = list(store[_SALES_ALERTS_COLLECTION].values())
    cutoff_time = datetime.utcnow() - timedelta(hours=24)
    
    recent_alerts = [
        a for a in alerts 
        if (a["lead_id"] == lead_id and 
            a["alert_type"] == alert_type and 
            a["created_at"] > cutoff_time)
    ]
    
    return len(recent_alerts) == 0  # Return True if no duplicates found

def create_sales_alert(store: dict[str, Any], data: SalesAlertCreate) -> dict:
    """Create a new sales alert"""
    # Validate lead_id exists
    if data.lead_id not in store[_LEADS_COLLECTION]:
        raise ValueError("Lead not found")
    
    # Check lead's do_not_contact flag
    lead = store[_LEADS_COLLECTION][data.lead_id]
    if lead.get("do_not_contact", False):
        raise ValueError("Cannot create alert for leads with do_not_contact flag")
    
    # Check alert deduplication
    if not _check_alert_deduplication(store, data.lead_id, data.alert_type):
        raise ValueError("Similar alert already exists within 24 hours")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "sent_at": None,
        "acknowledged_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_SALES_ALERTS_COLLECTION][record_id] = record
    return record

def get_sales_alerts(store: dict[str, Any], status: str = None, alert_type: str = None,
                    territory: str = None, page: int = 1, page_size: int = 20) -> dict:
    """List sales alerts with filtering and pagination"""
    items = list(store[_SALES_ALERTS_COLLECTION].values())
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by alert_type
    if alert_type:
        items = [i for i in items if i.get("alert_type") == alert_type]
    
    # Filter by territory
    if territory:
        items = [i for i in items if i.get("territory") == territory]
    
    # Sort by created_at DESC
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "alerts": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_sales_alert(store: dict[str, Any], alert_id: str) -> Optional[dict]:
    """Get sales alert by ID"""
    return store[_SALES_ALERTS_COLLECTION].get(alert_id)

def update_sales_alert(store: dict[str, Any], alert_id: str, data: SalesAlertUpdate) -> Optional[dict]:
    """Update sales alert status and assignment"""
    record = store[_SALES_ALERTS_COLLECTION].get(alert_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    now = datetime.utcnow()
    
    # Auto-set sent_at when status changes to 'sent'
    if "status" in update_data and update_data["status"] == "sent" and not record.get("sent_at"):
        record["sent_at"] = now
    
    # Auto-set acknowledged_at when status changes to 'acknowledged'
    if "status" in update_data and update_data["status"] == "acknowledged":
        record["acknowledged_at"] = update_data.get("acknowledged_at", now)
    
    # Update fields
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = now
    return record

def seed_data() -> None:
    """Populate the store with sample data only if it is empty"""
    store = get_store()
    
    # Seed campaigns
    if not store[_CAMPAIGNS_COLLECTION]:
        campaigns_data = [
            {
                "name": "Welcome Series - Enterprise",
                "description": "Onboarding campaign for enterprise prospects",
                "type": "welcome",
                "triggers": ["form_submission", "demo_request"],
                "constraints": {"company_size": ["1001-5000", "5001-10000", "10000+"]},
                "flow_steps": [
                    {"type": "email", "template": "welcome_1", "delay_hours": 0},
                    {"type": "email", "template": "welcome_2", "delay_hours": 24},
                    {"type": "sales_alert", "alert_type": "demo_request", "delay_hours": 72}
                ]
            },
            {
                "name": "Lead Nurture - Technology Sector",
                "description": "Monthly nurture campaign for tech leads",
                "type": "nurture", 
                "triggers": ["lead_status_mql"],
                "constraints": {"industry": ["Technology", "Software"]},
                "flow_steps": [
                    {"type": "email", "template": "nurture_tech_1", "delay_hours": 0},
                    {"type": "email", "template": "nurture_tech_2", "delay_hours": 168}
                ]
            },
            {
                "name": "High Score Alert Campaign",
                "description": "Alerts sales team when leads reach 75+ score",
                "type": "scoring",
                "triggers": ["score_threshold_75"],
                "constraints": None,
                "flow_steps": [
                    {"type": "sales_alert", "alert_type": "high_score", "delay_hours": 0}
                ]
            }
        ]
        
        for campaign_data in campaigns_data:
            create_campaign(store, CampaignCreate(**campaign_data))
    
    # Seed leads
    if not store[_LEADS_COLLECTION]:
        leads_data = [
            {
                "email": "sarah.johnson@techcorp.com",
                "first_name": "Sarah",
                "last_name": "Johnson", 
                "company": "TechCorp Solutions",
                "job_title": "VP of Technology",
                "company_size": "1001-5000",
                "industry": "Technology",
                "phone": "+1-555-0123",
                "utm_source": "linkedin",
                "utm_medium": "social",
                "utm_campaign": "enterprise_q1",
                "consent_gdpr": True,
                "consent_ccpa": False,
                "consent_casl": False
            },
            {
                "email": "mike.chen@healthsys.com",
                "first_name": "Mike",
                "last_name": "Chen",
                "company": "HealthSys Medical",
                "job_title": "IT Director",
                "company_size": "5001-10000", 
                "industry": "Healthcare",
                "phone": "+1-555-0456",
                "utm_source": "google-ads",
                "utm_medium": "paid",
                "utm_campaign": "healthcare_demo",
                "consent_gdpr": False,
                "consent_ccpa": True,
                "consent_casl": False
            },
            {
                "email": "jennifer.martinez@financorp.com",
                "first_name": "Jennifer",
                "last_name": "Martinez",
                "company": "FinanCorp Bank",
                "job_title": "CTO",
                "company_size": "10000+",
                "industry": "Financial Services",
                "utm_source": "conference",
                "utm_medium": "event",
                "utm_campaign": "fintech_summit",
                "consent_gdpr": True,
                "consent_ccpa": True,
                "consent_casl": False
            },
            {
                "email": "david.wilson@startupco.com", 
                "first_name": "David",
                "last_name": "Wilson",
                "company": "StartupCo",
                "job_title": "Founder",
                "company_size": "1-100",
                "utm_source": "organic",
                "utm_medium": "search",
                "consent_gdpr": False,
                "consent_ccpa": False,
                "consent_casl": True
            }
        ]
        
        for lead_data in leads_data:
            create_lead(store, LeadCreate(**lead_data))
    
    # Seed sales alerts 
    if not store[_SALES_ALERTS_COLLECTION]:
        leads = list(store[_LEADS_COLLECTION].values())
        if leads:
            alerts_data = [
                {
                    "lead_id": leads[0]["id"],
                    "alert_type": "demo_request",
                    "territory": leads[0]["territory"],
                    "assigned_to": "sales.tech@company.com",
                    "message": "High-value enterprise prospect requested demo"
                },
                {
                    "lead_id": leads[1]["id"],
                    "alert_type": "high_score",
                    "territory": leads[1]["territory"],
                    "assigned_to": "sales.healthcare@company.com",
                    "message": "Lead score reached 85 - ready for sales engagement"
                },
                {
                    "lead_id": leads[2]["id"],
                    "alert_type": "pricing_visit",
                    "territory": leads[2]["territory"],
                    "assigned_to": "sales.financial@company.com",
                    "message": "CTO visited pricing page multiple times"
                }
            ]
            
            for alert_data in alerts_data:
                create_sales_alert(store, SalesAlertCreate(**alert_data))