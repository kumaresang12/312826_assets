import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
import random

from src.schemas import ClaimRequest, ClaimUpdateRequest, PolicyRequest
from src.database import get_store

# Collection names
CLAIMS_COLLECTION = "claims"
POLICIES_COLLECTION = "policies" 
AUDIT_LOGS_COLLECTION = "audit_logs"

def _next_claim_number(store: dict[str, Any]) -> str:
    """Generate next claim number in format CLM-NNNNNN"""
    count = len(store[CLAIMS_COLLECTION])
    return f"CLM-{count + 1:06d}"

def _next_policy_number(store: dict[str, Any]) -> str:
    """Generate next policy number in format POL-NNNNNN"""
    count = len(store[POLICIES_COLLECTION])
    return f"POL-{count + 1:06d}"

def _calculate_complexity_score(claim_amount: float, claim_type: str, description: str) -> int:
    """Calculate complexity score 0-100 based on claim details"""
    score = 0
    
    # Amount-based scoring
    if claim_amount > 100000:
        score += 40
    elif claim_amount > 50000:
        score += 25
    elif claim_amount > 10000:
        score += 10
    
    # Type-based scoring
    if claim_type == "life":
        score += 20
    else:
        score += 5
        
    # Description complexity
    if description and len(description) > 500:
        score += 15
    elif description and len(description) > 200:
        score += 8
        
    # Add some randomness for realistic variance
    score += random.randint(-5, 15)
    
    return max(0, min(100, score))

def _determine_routing(complexity_score: int) -> tuple[str, str]:
    """Determine status and specialist assignment based on complexity"""
    if complexity_score < 25:
        return "approved", None
    elif complexity_score < 50:
        return "under_review", "Claims Specialist"
    elif complexity_score < 75:
        return "under_review", "Senior Claims Specialist"
    else:
        return "under_review", "Investigation Team"

def _compute_policy_status(effective_date: date, expiration_date: Optional[date]) -> str:
    """Compute policy status based on dates"""
    today = date.today()
    
    if effective_date > today:
        return "active"  # Future effective date still considered active
    
    if expiration_date and expiration_date < today:
        return "expired"
    
    return "active"

def create_audit_log(store: dict[str, Any], claim_id: Optional[str], event_type: str, 
                    description: str, user_id: Optional[str] = None, metadata: Optional[dict] = None):
    """Create an audit log entry"""
    log_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    log_entry = {
        "id": log_id,
        "claim_id": claim_id,
        "event_type": event_type,
        "description": description,
        "user_id": user_id or "system",
        "metadata": metadata or {},
        "created_at": now
    }
    
    store[AUDIT_LOGS_COLLECTION][log_id] = log_entry
    return log_entry

# Claim functions
def create_claim(store: dict[str, Any], data: ClaimRequest) -> dict:
    # Verify policy exists
    policy = store[POLICIES_COLLECTION].get(data.policy_id)
    if not policy:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Policy not found")
    
    claim_id = str(uuid.uuid4())
    now = datetime.utcnow()
    claim_number = _next_claim_number(store)
    complexity_score = _calculate_complexity_score(
        data.claim_amount, data.claim_type, data.description or ""
    )
    
    claim = {
        "id": claim_id,
        "claim_number": claim_number,
        "policy_id": data.policy_id,
        "policy_number": policy["policy_number"],
        "claim_type": data.claim_type,
        "claimant_name": data.claimant_name,
        "claimant_email": data.claimant_email,
        "claimant_phone": data.claimant_phone,
        "claim_amount": data.claim_amount,
        "incident_date": data.incident_date,
        "description": data.description,
        "status": "pending",
        "complexity_score": complexity_score,
        "assigned_specialist": None,
        "reviewer_notes": None,
        "service_details": data.service_details,
        "death_details": data.death_details,
        "created_at": now,
        "updated_at": now
    }
    
    store[CLAIMS_COLLECTION][claim_id] = claim
    
    # Create audit log
    create_audit_log(
        store, claim_id, "claim_created", 
        f"Claim {claim_number} created for policy {policy['policy_number']}",
        metadata={"claim_amount": data.claim_amount, "claim_type": data.claim_type}
    )
    
    return claim

def get_claims(store: dict[str, Any], status: Optional[str] = None, 
               claim_type: Optional[str] = None, policy_number: Optional[str] = None,
               claimant_name: Optional[str] = None, sort_by: str = "created_at", 
               order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    
    items = list(store[CLAIMS_COLLECTION].values())
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if claim_type:
        items = [i for i in items if i.get("claim_type") == claim_type]
    if policy_number:
        items = [i for i in items if policy_number.lower() in i.get("policy_number", "").lower()]
    if claimant_name:
        items = [i for i in items if claimant_name.lower() in i.get("claimant_name", "").lower()]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    elif sort_by == "claim_amount":
        items.sort(key=lambda i: i.get("claim_amount") or 0, reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda i: i.get("status") or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_claim(store: dict[str, Any], claim_id: str) -> Optional[dict]:
    return store[CLAIMS_COLLECTION].get(claim_id)

def update_claim(store: dict[str, Any], claim_id: str, data: ClaimUpdateRequest) -> Optional[dict]:
    claim = store[CLAIMS_COLLECTION].get(claim_id)
    if not claim:
        return None
    
    old_status = claim.get("status")
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        if field == "claim_amount" and value != claim.get("claim_amount"):
            # Recalculate complexity score if amount changes
            claim["complexity_score"] = _calculate_complexity_score(
                value, claim["claim_type"], claim.get("description", "")
            )
        claim[field] = value
    
    claim["updated_at"] = datetime.utcnow()
    
    # Create audit log if status changed
    new_status = claim.get("status")
    if new_status != old_status:
        create_audit_log(
            store, claim_id, new_status,
            f"Claim status changed from {old_status} to {new_status}",
            metadata={"old_status": old_status, "new_status": new_status}
        )
    
    return claim

def process_claim(store: dict[str, Any], claim_id: str) -> Optional[dict]:
    claim = store[CLAIMS_COLLECTION].get(claim_id)
    if not claim:
        return None
    
    # Run validation engine
    complexity_score = claim["complexity_score"]
    new_status, assigned_specialist = _determine_routing(complexity_score)
    
    claim["status"] = new_status
    claim["assigned_specialist"] = assigned_specialist
    claim["updated_at"] = datetime.utcnow()
    
    # Create audit logs
    create_audit_log(
        store, claim_id, "validation_completed",
        f"Claim validation completed with complexity score {complexity_score}",
        metadata={"complexity_score": complexity_score}
    )
    
    if assigned_specialist:
        create_audit_log(
            store, claim_id, "routed_to_specialist",
            f"Claim routed to {assigned_specialist}",
            metadata={"assigned_specialist": assigned_specialist}
        )
    
    if new_status == "approved":
        create_audit_log(
            store, claim_id, "approved",
            f"Claim auto-approved (low complexity: {complexity_score})",
            metadata={"complexity_score": complexity_score}
        )
    
    return claim

# Policy functions
def create_policy(store: dict[str, Any], data: PolicyRequest) -> dict:
    # Validate dates
    if data.expiration_date and data.effective_date >= data.expiration_date:
        from fastapi import HTTPException
        raise HTTPException(status_code=422, detail="Effective date must be before expiration date")
    
    policy_id = str(uuid.uuid4())
    now = datetime.utcnow()
    policy_number = _next_policy_number(store)
    status = _compute_policy_status(data.effective_date, data.expiration_date)
    
    policy = {
        "id": policy_id,
        "policy_number": policy_number,
        "policy_type": data.policy_type,
        "holder_name": data.holder_name,
        "holder_email": data.holder_email,
        "holder_phone": data.holder_phone,
        "status": status,
        "effective_date": data.effective_date,
        "expiration_date": data.expiration_date,
        "premium_amount": data.premium_amount,
        "deductible": data.deductible or 0,
        "coverage_limits": data.coverage_limits,
        "created_at": now,
        "updated_at": now
    }
    
    store[POLICIES_COLLECTION][policy_id] = policy
    return policy

def get_policies(store: dict[str, Any], policy_number: Optional[str] = None,
                policy_type: Optional[str] = None, status: Optional[str] = None,
                holder_name: Optional[str] = None, page: int = 1, page_size: int = 20) -> dict:
    
    items = list(store[POLICIES_COLLECTION].values())
    
    # Recompute status for each policy
    for item in items:
        item["status"] = _compute_policy_status(item["effective_date"], item.get("expiration_date"))
    
    # Apply filters
    if policy_number:
        items = [i for i in items if policy_number.lower() in i.get("policy_number", "").lower()]
    if policy_type:
        items = [i for i in items if i.get("policy_type") == policy_type]
    if status:
        items = [i for i in items if i.get("status") == status]
    if holder_name:
        items = [i for i in items if holder_name.lower() in i.get("holder_name", "").lower()]
    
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
        "total_pages": (total + page_size - 1) // page_size
    }

def get_policy(store: dict[str, Any], policy_id: str) -> Optional[dict]:
    policy = store[POLICIES_COLLECTION].get(policy_id)
    if policy:
        # Recompute status
        policy["status"] = _compute_policy_status(policy["effective_date"], policy.get("expiration_date"))
    return policy

# Audit log functions
def get_audit_logs(store: dict[str, Any], claim_id: Optional[str] = None,
                  event_type: Optional[str] = None, user_id: Optional[str] = None,
                  date_from: Optional[date] = None, date_to: Optional[date] = None,
                  page: int = 1, page_size: int = 50) -> dict:
    
    items = list(store[AUDIT_LOGS_COLLECTION].values())
    
    # Apply filters
    if claim_id:
        items = [i for i in items if i.get("claim_id") == claim_id]
    if event_type:
        items = [i for i in items if i.get("event_type") == event_type]
    if user_id:
        items = [i for i in items if i.get("user_id") == user_id]
    if date_from:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() >= date_from]
    if date_to:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() <= date_to]
    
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
        "total_pages": (total + page_size - 1) // page_size
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[POLICIES_COLLECTION]:
        return  # Already seeded
    
    today = date.today()
    
    # Create sample policies
    policies_data = [
        {
            "policy_type": "health",
            "holder_name": "John Smith",
            "holder_email": "john.smith@email.com",
            "holder_phone": "+1-555-0123",
            "effective_date": today - timedelta(days=365),
            "expiration_date": today + timedelta(days=365),
            "premium_amount": 450.00,
            "deductible": 1000.00,
            "coverage_limits": {"annual_max": 50000, "doctor_visits": 25}
        },
        {
            "policy_type": "life",
            "holder_name": "Sarah Johnson",
            "holder_email": "sarah.johnson@email.com",
            "holder_phone": "+1-555-0456",
            "effective_date": today - timedelta(days=180),
            "expiration_date": today + timedelta(days=1825),  # 5 years
            "premium_amount": 125.00,
            "deductible": 0.00,
            "coverage_limits": {"death_benefit": 250000}
        },
        {
            "policy_type": "health",
            "holder_name": "Michael Chen",
            "holder_email": "michael.chen@email.com",
            "effective_date": today - timedelta(days=90),
            "expiration_date": today + timedelta(days=275),
            "premium_amount": 320.00,
            "deductible": 500.00,
            "coverage_limits": {"annual_max": 25000, "prescription": 5000}
        },
        {
            "policy_type": "life",
            "holder_name": "Emily Davis",
            "holder_email": "emily.davis@email.com",
            "holder_phone": "+1-555-0789",
            "effective_date": today - timedelta(days=730),  # 2 years ago
            "expiration_date": None,  # Permanent policy
            "premium_amount": 200.00,
            "deductible": 0.00,
            "coverage_limits": {"death_benefit": 500000}
        }
    ]
    
    created_policies = []
    for policy_data in policies_data:
        from src.schemas import PolicyRequest
        policy_req = PolicyRequest(**policy_data)
        policy = create_policy(store, policy_req)
        created_policies.append(policy)
    
    # Create sample claims
    claims_data = [
        {
            "policy_id": created_policies[0]["id"],  # John Smith's health policy
            "claim_type": "health",
            "claimant_name": "John Smith",
            "claimant_email": "john.smith@email.com",
            "claimant_phone": "+1-555-0123",
            "claim_amount": 2500.00,
            "incident_date": today - timedelta(days=15),
            "description": "Emergency room visit for chest pain evaluation including EKG and blood tests",
            "service_details": {"facility": "City General Hospital", "provider": "Dr. Williams", "diagnosis": "Chest pain, unspecified"}
        },
        {
            "policy_id": created_policies[2]["id"],  # Michael Chen's health policy
            "claim_type": "health", 
            "claimant_name": "Michael Chen",
            "claimant_email": "michael.chen@email.com",
            "claim_amount": 850.00,
            "incident_date": today - timedelta(days=7),
            "description": "Annual physical exam and routine lab work",
            "service_details": {"facility": "Family Health Center", "provider": "Dr. Rodriguez", "preventive": True}
        },
        {
            "policy_id": created_policies[1]["id"],  # Sarah Johnson's life policy
            "claim_type": "life",
            "claimant_name": "Robert Johnson",
            "claimant_email": "robert.johnson@email.com",
            "claimant_phone": "+1-555-0234",
            "claim_amount": 250000.00,
            "incident_date": today - timedelta(days=30),
            "description": "Death benefit claim following natural death",
            "death_details": {"cause": "Natural causes", "certificate_number": "DC-2024-001", "beneficiary": "Robert Johnson (spouse)"}
        }
    ]
    
    for claim_data in claims_data:
        from src.schemas import ClaimRequest
        claim_req = ClaimRequest(**claim_data)
        create_claim(store, claim_req)