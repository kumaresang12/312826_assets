import uuid
import random
from datetime import datetime, timedelta, date
from typing import Any, Optional
from src.schemas import KbDraftCreateRequest, KbDraftUpdateRequest
from src.database import get_store

_INCIDENTS_COLLECTION = "incidents"
_KB_DRAFTS_COLLECTION = "kb_drafts"

# Incident functions
def create_incident(store: dict[str, Any], data: dict) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data,
        "created_at": now,
        "updated_at": now,
    }
    store[_INCIDENTS_COLLECTION][record_id] = record
    return record

def get_incident(store: dict[str, Any], incident_id: str) -> Optional[dict]:
    return store[_INCIDENTS_COLLECTION].get(incident_id)

def get_incidents(store: dict[str, Any], priority: Optional[str] = None, 
                 status: Optional[str] = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_INCIDENTS_COLLECTION].values())
    
    # Apply filters
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "incidents": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def is_incident_eligible(incident: dict) -> bool:
    """Check if incident is eligible for KB draft generation"""
    priority = incident.get("priority")
    occurrence_count = incident.get("occurrence_count", 0)
    return priority in ["P1", "P2"] or occurrence_count >= 5

# KB Draft functions
def create_kb_draft(store: dict[str, Any], incident_id: str) -> dict:
    incident = get_incident(store, incident_id)
    if not incident:
        raise ValueError("Incident not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Generate LLM-style content based on incident
    short_desc = incident.get("short_description", "Unknown issue")
    description = incident.get("description", short_desc)
    resolution = incident.get("resolution_notes", "Standard resolution applied")
    component = incident.get("affected_component", "System component")
    
    # Simulate quality scores
    accuracy_score = random.randint(65, 95)
    similarity_score = round(random.uniform(0.7, 0.98), 4)
    content_deviation = round(random.uniform(5, 25), 2)
    
    # Auto-flag for manual review if quality thresholds not met
    status = "pending"
    if accuracy_score < 70 or content_deviation > 20:
        status = "manual_review"
    
    record = {
        "id": record_id,
        "incident_id": incident_id,
        "status": status,
        "accuracy_score": accuracy_score,
        "similarity_score": similarity_score,
        "content_deviation": content_deviation,
        "template_compliant": similarity_score >= 0.75,
        "problem_headline": f"Issue with {short_desc}",
        "problem_description": f"Users experience issues related to: {description}",
        "problem_symptoms": f"The following symptoms are observed: {short_desc}. Users may experience degraded performance or service interruption.",
        "cause_root_cause": f"Root cause analysis indicates that the issue stems from {component} configuration or performance problems.",
        "cause_contributing_factors": f"Contributing factors include system load, configuration changes, or environmental conditions affecting {component}.",
        "cause_affected_components": component or "Multiple system components",
        "resolution_steps": f"1. Identify the affected {component}\n2. Apply the following resolution: {resolution}\n3. Verify system functionality\n4. Monitor for recurrence",
        "resolution_prerequisites": "Administrative access to the system and maintenance window if required.",
        "resolution_rollback": "If issues persist, revert changes and escalate to senior technical team for further investigation.",
        "validation_steps": "1. Test system functionality\n2. Verify user access\n3. Check system logs for errors\n4. Confirm resolution with affected users",
        "validation_success_criteria": "System operates normally, users can access services without issues, and no related errors appear in system logs.",
        "reviewer_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_KB_DRAFTS_COLLECTION][record_id] = record
    return record

def get_kb_draft(store: dict[str, Any], draft_id: str) -> Optional[dict]:
    draft = store[_KB_DRAFTS_COLLECTION].get(draft_id)
    if not draft:
        return None
    
    # Add incident_number from related incident
    incident = get_incident(store, draft["incident_id"])
    draft_with_incident = dict(draft)
    draft_with_incident["incident_number"] = incident.get("incident_number", "UNKNOWN") if incident else "UNKNOWN"
    
    return draft_with_incident

def get_kb_drafts(store: dict[str, Any], status: Optional[str] = None,
                 accuracy_min: Optional[int] = None, page: int = 1, page_size: int = 20) -> dict:
    items = []
    
    # Join with incident data to get incident_number
    for draft in store[_KB_DRAFTS_COLLECTION].values():
        incident = get_incident(store, draft["incident_id"])
        draft_with_incident = dict(draft)
        draft_with_incident["incident_number"] = incident.get("incident_number", "UNKNOWN") if incident else "UNKNOWN"
        items.append(draft_with_incident)
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if accuracy_min is not None:
        items = [i for i in items if i.get("accuracy_score", 0) >= accuracy_min]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "drafts": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_kb_draft(store: dict[str, Any], draft_id: str, data: KbDraftUpdateRequest) -> Optional[dict]:
    record = store[_KB_DRAFTS_COLLECTION].get(draft_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Return with incident_number
    incident = get_incident(store, record["incident_id"])
    record_with_incident = dict(record)
    record_with_incident["incident_number"] = incident.get("incident_number", "UNKNOWN") if incident else "UNKNOWN"
    
    return record_with_incident

def delete_kb_draft(store: dict[str, Any], draft_id: str) -> bool:
    if draft_id not in store[_KB_DRAFTS_COLLECTION]:
        return False
    del store[_KB_DRAFTS_COLLECTION][draft_id]
    return True

def get_metrics(store: dict[str, Any], date_from: Optional[date] = None, 
               date_to: Optional[date] = None) -> dict:
    incidents = list(store[_INCIDENTS_COLLECTION].values())
    drafts = list(store[_KB_DRAFTS_COLLECTION].values())
    
    # Filter by date range if provided
    if date_from or date_to:
        filtered_drafts = []
        for draft in drafts:
            draft_date = draft.get("created_at")
            if isinstance(draft_date, datetime):
                draft_date = draft_date.date()
            elif isinstance(draft_date, str):
                draft_date = datetime.fromisoformat(draft_date.replace('Z', '+00:00')).date()
            else:
                continue
                
            if date_from and draft_date < date_from:
                continue
            if date_to and draft_date > date_to:
                continue
            filtered_drafts.append(draft)
        drafts = filtered_drafts
    
    # Calculate eligible incidents (P1/P2 or occurrence_count >= 5)
    eligible_incidents = [i for i in incidents if is_incident_eligible(i)]
    
    # Calculate metrics
    total_drafts = len(drafts)
    total_eligible = len(eligible_incidents)
    generation_success_rate = (total_drafts / total_eligible * 100) if total_eligible > 0 else 0
    
    accuracy_scores = [d.get("accuracy_score", 0) for d in drafts]
    average_accuracy = sum(accuracy_scores) / len(accuracy_scores) if accuracy_scores else 0
    
    review_queue_count = len([d for d in drafts if d.get("status") == "manual_review"])
    approved_count = len([d for d in drafts if d.get("status") == "approved"])
    rejected_count = len([d for d in drafts if d.get("status") == "rejected"])
    
    # Category analysis
    categories = {}
    for incident in incidents:
        category = incident.get("category") or "Uncategorized"
        if category not in categories:
            categories[category] = {"incidents": 0, "drafts": 0}
        categories[category]["incidents"] += 1
    
    # Count drafts per category
    for draft in drafts:
        incident = get_incident(store, draft["incident_id"])
        category = (incident.get("category") if incident else None) or "Uncategorized"
        if category in categories:
            categories[category]["drafts"] += 1
    
    category_metrics = []
    for name, data in categories.items():
        coverage = (data["drafts"] / data["incidents"] * 100) if data["incidents"] > 0 else 0
        category_metrics.append({
            "name": name,
            "draft_count": data["drafts"],
            "coverage_percentage": round(coverage, 2)
        })
    
    return {
        "generation_success_rate": round(generation_success_rate, 2),
        "average_accuracy": round(average_accuracy, 2),
        "review_queue_count": review_queue_count,
        "approved_count": approved_count,
        "rejected_count": rejected_count,
        "categories": category_metrics
    }

def _next_incident_number(store: dict[str, Any]) -> str:
    """Generate next incident number"""
    count = len(store[_INCIDENTS_COLLECTION])
    return f"INC-{count + 1:06d}"

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_INCIDENTS_COLLECTION]:
        return  # Already seeded
    
    # Create sample incidents
    base_time = datetime.utcnow()
    
    sample_incidents = [
        {
            "incident_number": "INC-000001",
            "short_description": "Email service outage affecting all users",
            "description": "Complete email service outage reported by multiple users across all departments. Users cannot send or receive emails.",
            "resolution_notes": "Restarted email server service and cleared message queue. Service restored within 30 minutes.",
            "close_code": "Service Restart Required",
            "priority": "P1",
            "status": "closed",
            "occurrence_count": 1,
            "category": "Email Services",
            "affected_component": "Email Server"
        },
        {
            "incident_number": "INC-000002", 
            "short_description": "Database connection timeout errors",
            "description": "Multiple applications reporting database connection timeout errors during peak usage hours.",
            "resolution_notes": "Increased database connection pool size and optimized slow queries.",
            "close_code": "Configuration Change",
            "priority": "P2",
            "status": "closed",
            "occurrence_count": 8,
            "category": "Database",
            "affected_component": "Primary Database"
        },
        {
            "incident_number": "INC-000003",
            "short_description": "VPN connection failures for remote users", 
            "description": "Remote users experiencing intermittent VPN connection failures, particularly during morning hours.",
            "resolution_notes": "Updated VPN server certificates and increased concurrent connection limits.",
            "close_code": "Certificate Update",
            "priority": "P3",
            "status": "closed",
            "occurrence_count": 12,
            "category": "Network",
            "affected_component": "VPN Gateway"
        },
        {
            "incident_number": "INC-000004",
            "short_description": "Web application slow response times",
            "description": "Customer portal experiencing significantly slow response times during business hours.",
            "resolution_notes": "Implemented caching layer and optimized database queries. Performance improved by 60%.",
            "close_code": "Performance Optimization",
            "priority": "P2",
            "status": "resolved",
            "occurrence_count": 3,
            "category": "Web Applications", 
            "affected_component": "Customer Portal"
        },
        {
            "incident_number": "INC-000005",
            "short_description": "Print server not responding",
            "description": "Office printers not responding to print jobs. Print server appears to be unresponsive.",
            "resolution_notes": "Restarted print spooler service and cleared print queue. All printers operational.",
            "close_code": "Service Restart Required",
            "priority": "P4",
            "status": "closed", 
            "occurrence_count": 6,
            "category": "Print Services",
            "affected_component": "Print Server"
        }
    ]
    
    incident_ids = []
    for i, incident_data in enumerate(sample_incidents):
        created_at = base_time - timedelta(days=i*2, hours=i*3)
        record_id = str(uuid.uuid4())
        record = {
            "id": record_id,
            **incident_data,
            "created_at": created_at,
            "updated_at": created_at + timedelta(hours=2)
        }
        store[_INCIDENTS_COLLECTION][record_id] = record
        incident_ids.append(record_id)
    
    # Create sample KB drafts for eligible incidents (P1/P2 or occurrence_count >= 5)
    eligible_incident_ids = []
    for incident_id in incident_ids:
        incident = store[_INCIDENTS_COLLECTION][incident_id]
        if is_incident_eligible(incident):
            eligible_incident_ids.append(incident_id)
    
    # Create KB drafts for first 3 eligible incidents
    for i, incident_id in enumerate(eligible_incident_ids[:3]):
        draft_created_at = base_time - timedelta(days=i*2-1, hours=i*2)
        create_kb_draft(store, incident_id)
        # Update created_at to be realistic
        draft_id = list(store[_KB_DRAFTS_COLLECTION].keys())[-1]
        store[_KB_DRAFTS_COLLECTION][draft_id]["created_at"] = draft_created_at
        store[_KB_DRAFTS_COLLECTION][draft_id]["updated_at"] = draft_created_at + timedelta(minutes=30)