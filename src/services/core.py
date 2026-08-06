import uuid
import random
from datetime import datetime, timedelta
from typing import Any, Optional
from src.database import get_store
from src.schemas import (
    ResetRequestCreate, ResetRequestUpdate,
    TicketCreate, TicketUpdate,
    RiskAssessmentCreate
)

_RESET_REQUESTS = "reset_requests"
_TICKETS = "tickets"
_AUDIT_LOGS = "audit_logs"
_RISK_ASSESSMENTS = "risk_assessments"

def _next_request_number(store: dict[str, Any]) -> str:
    count = len(store[_RESET_REQUESTS])
    return f"RST-{count + 1:05d}"

def _next_ticket_number(store: dict[str, Any]) -> str:
    count = len(store[_TICKETS])
    return f"TKT-{count + 1:05d}"

def _calculate_sla_due_date(priority: str) -> datetime:
    now = datetime.utcnow()
    sla_hours = {"P1": 1, "P2": 2, "P3": 24, "P4": 72}
    return now + timedelta(hours=sla_hours[priority])

def _calculate_risk_score(ip_address: str, location: str, user_agent: str = None, is_vpn: bool = False, time_of_day: int = None) -> int:
    score = 0
    
    # Base score for new location (simulated)
    if "unknown" in location.lower() or "new" in location.lower():
        score += 25
    
    # Country change simulation
    if "international" in location.lower():
        score += 20
    
    # VPN/Proxy detection
    if is_vpn:
        score += 30
    
    # Off-hours detection (assuming 9-17 is business hours)
    if time_of_day is not None and (time_of_day < 9 or time_of_day > 17):
        score += 25
    
    # Add some randomness for simulation
    score += random.randint(0, 15)
    
    return min(score, 100)

def _get_risk_level(score: int) -> str:
    if score <= 30:
        return "low"
    elif score <= 70:
        return "medium"
    else:
        return "high"

# Reset Request functions
def create_reset_request(store: dict[str, Any], data: ResetRequestCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Calculate risk score
    risk_score = _calculate_risk_score(
        data.ip_address or "unknown",
        data.location or "unknown",
        data.user_agent,
        is_vpn=False,  # Would be detected in real implementation
        time_of_day=now.hour
    )
    
    record = {
        "id": record_id,
        "request_number": _next_request_number(store),
        **data.model_dump(),
        "status": "pending",
        "risk_score": risk_score,
        "risk_level": _get_risk_level(risk_score),
        "verification_step": 1,
        "failure_reason": None,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_RESET_REQUESTS][record_id] = record
    
    # Create audit log
    _create_audit_log(store, "reset_initiated", data.user_id, record_id, 
                     {"user_email": data.user_email, "ip_address": data.ip_address})
    
    return record

def get_reset_requests(store: dict[str, Any], status: str = None, risk_level: str = None,
                      user_email: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_RESET_REQUESTS].values())
    
    if status:
        items = [i for i in items if i.get("status") == status]
    if risk_level:
        items = [i for i in items if i.get("risk_level") == risk_level]
    if user_email:
        items = [i for i in items if user_email.lower() in i.get("user_email", "").lower()]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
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

def get_reset_request(store: dict[str, Any], request_id: str) -> Optional[dict]:
    return store[_RESET_REQUESTS].get(request_id)

def update_reset_request(store: dict[str, Any], request_id: str, data: ResetRequestUpdate) -> Optional[dict]:
    record = store[_RESET_REQUESTS].get(request_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return record

# Ticket functions
def create_ticket(store: dict[str, Any], data: TicketCreate) -> dict:
    # Verify reset request exists if provided
    if data.reset_request_id and not store[_RESET_REQUESTS].get(data.reset_request_id):
        raise ValueError("Reset request not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Auto-assign team based on priority
    team_mapping = {"P1": "L2 Support", "P2": "Identity Team", "P3": "L3 Support", "P4": "L3 Support"}
    assigned_team = data.assigned_team or team_mapping.get(data.priority, "L3 Support")
    
    record = {
        "id": record_id,
        "ticket_number": _next_ticket_number(store),
        **data.model_dump(),
        "status": "open",
        "assigned_team": assigned_team,
        "assignee": None,
        "resolution_notes": None,
        "sla_due_date": _calculate_sla_due_date(data.priority),
        "resolved_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_TICKETS][record_id] = record
    
    # Create audit log
    _create_audit_log(store, "ticket_created", None, data.reset_request_id, 
                     {"ticket_id": record_id, "category": data.category, "priority": data.priority},
                     ticket_id=record_id)
    
    return record

def get_tickets(store: dict[str, Any], status: str = None, priority: str = None,
               category: str = None, assigned_team: str = None,
               page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_TICKETS].values())
    
    if status:
        items = [i for i in items if i.get("status") == status]
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    if category:
        items = [i for i in items if i.get("category") == category]
    if assigned_team:
        items = [i for i in items if assigned_team.lower() in i.get("assigned_team", "").lower()]
    
    # Sort by priority (P1 highest) then created_at
    priority_order = {"P1": 1, "P2": 2, "P3": 3, "P4": 4}
    items.sort(key=lambda i: (priority_order.get(i.get("priority"), 5), i.get("created_at") or datetime.min))
    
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

def get_ticket(store: dict[str, Any], ticket_id: str) -> Optional[dict]:
    return store[_TICKETS].get(ticket_id)

def update_ticket(store: dict[str, Any], ticket_id: str, data: TicketUpdate) -> Optional[dict]:
    record = store[_TICKETS].get(ticket_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Set resolved_at when status becomes resolved
    if update_data.get("status") == "resolved" and not record.get("resolved_at"):
        update_data["resolved_at"] = datetime.utcnow()
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return record

# Audit Log functions
def _create_audit_log(store: dict[str, Any], event_type: str, user_id: str = None,
                     reset_request_id: str = None, details: dict = None,
                     ticket_id: str = None) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "event_type": event_type,
        "user_id": user_id,
        "reset_request_id": reset_request_id,
        "ticket_id": ticket_id,
        "user_context": {"user_id": user_id} if user_id else {},
        "request_context": None,
        "risk_context": None,
        "details": details,
        "timestamp": now,
        "created_at": now,
    }
    store[_AUDIT_LOGS][record_id] = record
    return record

def get_audit_logs(store: dict[str, Any], event_type: str = None, user_id: str = None,
                  reset_request_id: str = None, start_date: datetime = None,
                  end_date: datetime = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_AUDIT_LOGS].values())
    
    if event_type:
        items = [i for i in items if i.get("event_type") == event_type]
    if user_id:
        items = [i for i in items if i.get("user_id") == user_id]
    if reset_request_id:
        items = [i for i in items if i.get("reset_request_id") == reset_request_id]
    if start_date:
        items = [i for i in items if i.get("timestamp") >= start_date]
    if end_date:
        items = [i for i in items if i.get("timestamp") <= end_date]
    
    items.sort(key=lambda i: i.get("timestamp") or datetime.min, reverse=True)
    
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

# Risk Assessment functions
def create_risk_assessment(store: dict[str, Any], data: RiskAssessmentCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    risk_score = _calculate_risk_score(
        data.ip_address, data.location, data.user_agent,
        data.is_vpn, data.time_of_day
    )
    
    # Simulate location change distance
    location_distance = random.uniform(0, 1000) if "change" in data.location.lower() else 0
    
    # Generate anomaly flags
    anomalies = []
    if data.is_vpn:
        anomalies.append("vpn_detected")
    if data.time_of_day and (data.time_of_day < 6 or data.time_of_day > 22):
        anomalies.append("unusual_time")
    if location_distance > 500:
        anomalies.append("significant_location_change")
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "risk_score": risk_score,
        "risk_level": _get_risk_level(risk_score),
        "location_change_distance": location_distance if location_distance > 0 else None,
        "anomaly_flags": anomalies if anomalies else None,
        "created_at": now,
    }
    store[_RISK_ASSESSMENTS][record_id] = record
    
    # Create audit log
    _create_audit_log(store, "risk_calculated", data.user_id, None,
                     {"risk_score": risk_score, "risk_level": _get_risk_level(risk_score)})
    
    return record

def get_risk_assessments(store: dict[str, Any], risk_level: str = None, user_id: str = None,
                        min_score: int = None, max_score: int = None,
                        page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_RISK_ASSESSMENTS].values())
    
    if risk_level:
        items = [i for i in items if i.get("risk_level") == risk_level]
    if user_id:
        items = [i for i in items if i.get("user_id") == user_id]
    if min_score is not None:
        items = [i for i in items if i.get("risk_score", 0) >= min_score]
    if max_score is not None:
        items = [i for i in items if i.get("risk_score", 100) <= max_score]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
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
    
    # Seed reset requests
    if not store[_RESET_REQUESTS]:
        from src.schemas import ResetRequestCreate
        
        sample_requests = [
            ResetRequestCreate(
                user_email="john.doe@company.com",
                user_id="jdoe",
                ip_address="192.168.1.100",
                user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
                location="New York, NY, USA"
            ),
            ResetRequestCreate(
                user_email="jane.smith@company.com",
                user_id="jsmith",
                ip_address="10.0.0.50",
                user_agent="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
                location="London, UK"
            ),
            ResetRequestCreate(
                user_email="bob.wilson@company.com",
                user_id="bwilson",
                ip_address="203.0.113.45",
                user_agent="Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36",
                location="Sydney, Australia"
            ),
        ]
        
        for req in sample_requests:
            create_reset_request(store, req)
    
    # Seed tickets
    if not store[_TICKETS]:
        from src.schemas import TicketCreate
        
        reset_request_ids = list(store[_RESET_REQUESTS].keys())
        
        sample_tickets = [
            TicketCreate(
                category="account_locked",
                priority="P2",
                title="Account locked after multiple failed attempts",
                description="User account locked due to multiple failed password attempts. User requesting immediate unlock.",
                user_email="john.doe@company.com",
                reset_request_id=reset_request_ids[0] if reset_request_ids else None
            ),
            TicketCreate(
                category="verification_failure",
                priority="P3",
                title="Unable to complete phone verification",
                description="User unable to receive SMS verification code for password reset.",
                user_email="jane.smith@company.com",
                reset_request_id=reset_request_ids[1] if len(reset_request_ids) > 1 else None
            ),
        ]
        
        for ticket in sample_tickets:
            create_ticket(store, ticket)
    
    # Seed risk assessments
    if not store[_RISK_ASSESSMENTS]:
        from src.schemas import RiskAssessmentCreate
        
        sample_assessments = [
            RiskAssessmentCreate(
                user_id="jdoe",
                ip_address="192.168.1.100",
                location="New York, NY, USA",
                device_fingerprint="fp_abc123def456",
                user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
                is_vpn=False,
                time_of_day=14
            ),
            RiskAssessmentCreate(
                user_id="jsmith",
                ip_address="185.220.100.240",
                location="Unknown Location",
                device_fingerprint="fp_xyz789ghi012",
                user_agent="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
                is_vpn=True,
                time_of_day=2
            ),
            RiskAssessmentCreate(
                user_id="bwilson",
                ip_address="203.0.113.45",
                location="Sydney, Australia",
                device_fingerprint="fp_mno345pqr678",
                user_agent="Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36",
                is_vpn=False,
                time_of_day=9
            ),
        ]
        
        for assessment in sample_assessments:
            create_risk_assessment(store, assessment)