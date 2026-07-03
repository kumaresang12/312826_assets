import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from decimal import Decimal
import math
from src.schemas import (
    RequestCreate, RequestUpdate, 
    ApprovalAction,
    TechnicianCreate, TechnicianUpdate,
    AssignmentCreate, AssignmentComplete
)

# Collection names
REQUESTS_COLLECTION = "requests"
APPROVALS_COLLECTION = "approvals"
TECHNICIANS_COLLECTION = "technicians"
ASSIGNMENTS_COLLECTION = "assignments"

# Request functions
def _next_request_number(store: dict[str, Any]) -> str:
    count = len(store[REQUESTS_COLLECTION])
    return f"REQ-{count + 1:04d}"

def create_request(store: dict[str, Any], data: RequestCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Calculate estimated cost if camera details provided
    estimated_cost = data.estimated_cost
    if not estimated_cost and data.camera_count:
        base_rate = 500  # Base rate per camera
        complexity_factor = {
            "indoor": 1.0,
            "outdoor": 1.2,
            "ptz": 1.5,
            "dome": 1.3
        }.get(data.camera_type or "indoor", 1.0)
        estimated_cost = Decimal(str(data.camera_count * base_rate * complexity_factor))
    
    record = {
        "id": record_id,
        "request_number": _next_request_number(store),
        "status": "draft",
        **data.model_dump(),
        "estimated_cost": estimated_cost,
        "created_at": now,
        "updated_at": now,
    }
    store[REQUESTS_COLLECTION][record_id] = record
    return record

def get_request(store: dict[str, Any], request_id: str) -> Optional[dict]:
    return store[REQUESTS_COLLECTION].get(request_id)

def get_requests(store: dict[str, Any], status: Optional[str] = None, 
                department: Optional[str] = None, priority: Optional[str] = None,
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[REQUESTS_COLLECTION].values())
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if department:
        items = [i for i in items if i.get("department") == department]
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Sort by created_at DESC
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
        "total_pages": math.ceil(total / page_size) if total > 0 else 0
    }

def update_request(store: dict[str, Any], request_id: str, data: RequestUpdate) -> Optional[dict]:
    record = store[REQUESTS_COLLECTION].get(request_id)
    if not record:
        return None
    
    # Only allow updates if status is draft
    if record.get("status") != "draft":
        return record
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field not in ["id", "request_number", "status", "created_at"]:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

def submit_request(store: dict[str, Any], request_id: str) -> Optional[dict]:
    record = store[REQUESTS_COLLECTION].get(request_id)
    if not record or record.get("status") != "draft":
        return None
    
    # Update status
    record["status"] = "submitted"
    record["updated_at"] = datetime.utcnow()
    
    # Create approval records for 3-level chain
    for level in range(1, 4):
        create_approval(store, request_id, level)
    
    # Update to under_review
    record["status"] = "under_review"
    return record

def create_approval(store: dict[str, Any], request_id: str, level: int) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "request_id": request_id,
        "level": level,
        "status": "pending",
        "comments": None,
        "approved_by": None,
        "created_at": now,
        "updated_at": now,
    }
    store[APPROVALS_COLLECTION][record_id] = record
    return record

def get_pending_approvals(store: dict[str, Any], level: Optional[int] = None, page: int = 1) -> dict:
    items = list(store[APPROVALS_COLLECTION].values())
    
    # Filter by pending status
    items = [i for i in items if i.get("status") == "pending"]
    
    if level:
        items = [i for i in items if i.get("level") == level]
    
    # Sort by created_at
    items.sort(key=lambda i: i.get("created_at") or datetime.min)
    
    return {
        "items": items,
        "total": len(items)
    }

def approve_request(store: dict[str, Any], request_id: str, action: ApprovalAction) -> Optional[dict]:
    # Find the first pending approval for this request
    approvals = [a for a in store[APPROVALS_COLLECTION].values() 
                if a.get("request_id") == request_id and a.get("status") == "pending"]
    
    if not approvals:
        return None
    
    # Sort by level and approve the first one
    approvals.sort(key=lambda a: a.get("level", 0))
    approval = approvals[0]
    
    # Update approval
    approval["status"] = "approved"
    approval["comments"] = action.comments
    approval["approved_by"] = "System User"
    approval["updated_at"] = datetime.utcnow()
    
    # Check if all approvals are complete
    all_approvals = [a for a in store[APPROVALS_COLLECTION].values() 
                    if a.get("request_id") == request_id]
    
    pending_count = len([a for a in all_approvals if a.get("status") == "pending"])
    
    # Update request status if all approved
    if pending_count == 0:
        request = store[REQUESTS_COLLECTION].get(request_id)
        if request:
            request["status"] = "approved"
            request["updated_at"] = datetime.utcnow()
    
    return approval

def reject_request(store: dict[str, Any], request_id: str, action: ApprovalAction) -> Optional[dict]:
    # Find the first pending approval for this request
    approvals = [a for a in store[APPROVALS_COLLECTION].values() 
                if a.get("request_id") == request_id and a.get("status") == "pending"]
    
    if not approvals:
        return None
    
    approvals.sort(key=lambda a: a.get("level", 0))
    approval = approvals[0]
    
    # Update approval
    approval["status"] = "rejected"
    approval["comments"] = action.comments
    approval["approved_by"] = "System User"
    approval["updated_at"] = datetime.utcnow()
    
    # Update request status to closed
    request = store[REQUESTS_COLLECTION].get(request_id)
    if request:
        request["status"] = "closed"
        request["updated_at"] = datetime.utcnow()
    
    return approval

# Technician functions
def create_technician(store: dict[str, Any], data: TechnicianCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Check email uniqueness
    existing = [t for t in store[TECHNICIANS_COLLECTION].values() 
               if t.get("email") == data.email]
    if existing:
        raise ValueError("Email already exists")
    
    record = {
        "id": record_id,
        "status": "active",
        "total_assignments": 0,
        "rating": None,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[TECHNICIANS_COLLECTION][record_id] = record
    return record

def get_technician(store: dict[str, Any], technician_id: str) -> Optional[dict]:
    technician = store[TECHNICIANS_COLLECTION].get(technician_id)
    if not technician:
        return None
    
    # Calculate computed fields
    assignments = [a for a in store[ASSIGNMENTS_COLLECTION].values() 
                  if a.get("technician_id") == technician_id]
    
    technician = dict(technician)  # Create a copy
    technician["total_assignments"] = len(assignments)
    
    # Calculate average rating (placeholder - would come from feedback)
    if assignments:
        technician["rating"] = Decimal("4.2")  # Mock rating
    
    return technician

def get_technicians(store: dict[str, Any], status: Optional[str] = None,
                   skill: Optional[str] = None, page: int = 1) -> dict:
    items = list(store[TECHNICIANS_COLLECTION].values())
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if skill:
        items = [i for i in items if skill in (i.get("skills") or [])]
    
    # Add computed fields
    for item in items:
        assignments = [a for a in store[ASSIGNMENTS_COLLECTION].values() 
                      if a.get("technician_id") == item["id"]]
        item["total_assignments"] = len(assignments)
        if assignments:
            item["rating"] = Decimal("4.2")  # Mock rating
        else:
            item["rating"] = None
    
    # Sort by rating DESC
    items.sort(key=lambda i: i.get("rating") or Decimal("0"), reverse=True)
    
    return {
        "items": items,
        "total": len(items)
    }

def update_technician(store: dict[str, Any], technician_id: str, data: TechnicianUpdate) -> Optional[dict]:
    record = store[TECHNICIANS_COLLECTION].get(technician_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field not in ["id", "total_assignments", "rating", "created_at"]:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

# Assignment functions
def create_assignment(store: dict[str, Any], data: AssignmentCreate) -> dict:
    # Validate request exists
    if not store[REQUESTS_COLLECTION].get(data.request_id):
        raise ValueError("Request not found")
    
    # Validate technician exists and is active
    technician = store[TECHNICIANS_COLLECTION].get(data.technician_id)
    if not technician or technician.get("status") != "active":
        raise ValueError("Technician not found or inactive")
    
    # Check for scheduling conflicts (2-hour buffer)
    scheduled_time = data.scheduled_date
    buffer_start = scheduled_time - timedelta(hours=2)
    buffer_end = scheduled_time + timedelta(hours=2)
    
    conflicts = [a for a in store[ASSIGNMENTS_COLLECTION].values()
                if (a.get("technician_id") == data.technician_id and
                    a.get("status") in ["scheduled", "in_progress"] and
                    buffer_start <= a.get("scheduled_date") <= buffer_end)]
    
    if conflicts:
        raise ValueError("Technician has conflicting assignment")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "status": "scheduled",
        **data.model_dump(),
        "actual_hours": None,
        "completion_notes": None,
        "photo_urls": None,
        "created_at": now,
        "updated_at": now,
    }
    store[ASSIGNMENTS_COLLECTION][record_id] = record
    
    # Update request status
    request = store[REQUESTS_COLLECTION].get(data.request_id)
    if request and request.get("status") == "approved":
        request["status"] = "scheduled"
        request["updated_at"] = now
    
    return _enrich_assignment(store, record)

def get_assignments(store: dict[str, Any], technician_id: Optional[str] = None,
                   status: Optional[str] = None, date_from: Optional[date] = None,
                   date_to: Optional[date] = None, page: int = 1) -> dict:
    items = list(store[ASSIGNMENTS_COLLECTION].values())
    
    # Apply filters
    if technician_id:
        items = [i for i in items if i.get("technician_id") == technician_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if date_from:
        items = [i for i in items if i.get("scheduled_date") and 
                i["scheduled_date"].date() >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("scheduled_date") and 
                i["scheduled_date"].date() <= date_to]
    
    # Enrich with related data
    enriched_items = [_enrich_assignment(store, item) for item in items]
    
    # Sort by scheduled_date
    enriched_items.sort(key=lambda i: i.get("scheduled_date") or datetime.min)
    
    return {
        "items": enriched_items,
        "total": len(enriched_items)
    }

def _enrich_assignment(store: dict[str, Any], assignment: dict) -> dict:
    """Add technician_name and request_title to assignment"""
    enriched = dict(assignment)
    
    technician = store[TECHNICIANS_COLLECTION].get(assignment.get("technician_id"))
    if technician:
        enriched["technician_name"] = technician.get("name", "Unknown")
    
    request = store[REQUESTS_COLLECTION].get(assignment.get("request_id"))
    if request:
        enriched["request_title"] = request.get("title", "Unknown")
    
    return enriched

def start_assignment(store: dict[str, Any], assignment_id: str) -> Optional[dict]:
    assignment = store[ASSIGNMENTS_COLLECTION].get(assignment_id)
    if not assignment or assignment.get("status") != "scheduled":
        return None
    
    assignment["status"] = "in_progress"
    assignment["updated_at"] = datetime.utcnow()
    
    # Update request status
    request = store[REQUESTS_COLLECTION].get(assignment.get("request_id"))
    if request:
        request["status"] = "in_progress"
        request["updated_at"] = datetime.utcnow()
    
    return _enrich_assignment(store, assignment)

def complete_assignment(store: dict[str, Any], assignment_id: str, data: AssignmentComplete) -> Optional[dict]:
    assignment = store[ASSIGNMENTS_COLLECTION].get(assignment_id)
    if not assignment or assignment.get("status") != "in_progress":
        return None
    
    assignment["status"] = "completed"
    assignment["actual_hours"] = data.actual_hours
    assignment["completion_notes"] = data.completion_notes
    assignment["photo_urls"] = data.photo_urls
    assignment["updated_at"] = datetime.utcnow()
    
    # Update request status
    request = store[REQUESTS_COLLECTION].get(assignment.get("request_id"))
    if request:
        request["status"] = "completed"
        request["updated_at"] = datetime.utcnow()
    
    return _enrich_assignment(store, assignment)

# Dashboard function
def get_dashboard_metrics(store: dict[str, Any], period: str = "30d") -> dict:
    # Parse period
    days = {"7d": 7, "30d": 30, "90d": 90}.get(period, 30)
    cutoff_date = datetime.utcnow() - timedelta(days=days)
    
    requests = list(store[REQUESTS_COLLECTION].values())
    approvals = list(store[APPROVALS_COLLECTION].values())
    assignments = list(store[ASSIGNMENTS_COLLECTION].values())
    
    # Period requests
    period_requests = [r for r in requests if r.get("created_at", datetime.min) >= cutoff_date]
    
    # Total metrics
    total_requests = len(requests)
    pending_approvals = len([a for a in approvals if a.get("status") == "pending"])
    active_assignments = len([a for a in assignments if a.get("status") in ["scheduled", "in_progress"]])
    
    # Completion rate
    completed_requests = len([r for r in requests if r.get("status") == "completed"])
    completion_rate = Decimal(str(completed_requests / total_requests if total_requests > 0 else 0))
    
    # Average approval time (mock)
    avg_approval_time_hours = Decimal("24.5")
    
    # Monthly cost (mock)
    monthly_cost = Decimal("15000.00")
    
    # Request trend
    request_trend = []
    for i in range(min(days, 30)):  # Last 30 days max
        trend_date = date.today() - timedelta(days=i)
        day_requests = len([r for r in requests 
                           if r.get("created_at", datetime.min).date() == trend_date])
        request_trend.append({
            "date": trend_date.isoformat(),
            "count": day_requests
        })
    request_trend.reverse()  # Oldest first
    
    # Status breakdown
    status_breakdown = {}
    for status in ["draft", "submitted", "under_review", "approved", "scheduled", "in_progress", "completed"]:
        status_breakdown[status] = len([r for r in requests if r.get("status") == status])
    
    return {
        "total_requests": total_requests,
        "pending_approvals": pending_approvals,
        "active_assignments": active_assignments,
        "completion_rate": completion_rate,
        "avg_approval_time_hours": avg_approval_time_hours,
        "monthly_cost": monthly_cost,
        "request_trend": request_trend,
        "status_breakdown": status_breakdown
    }

# Reports function
def export_requests_report(store: dict[str, Any], date_from: Optional[date] = None,
                          date_to: Optional[date] = None, format: str = "csv") -> str:
    requests = list(store[REQUESTS_COLLECTION].values())
    
    # Apply date filters
    if date_from:
        requests = [r for r in requests if r.get("created_at", datetime.min).date() >= date_from]
    
    if date_to:
        requests = [r for r in requests if r.get("created_at", datetime.min).date() <= date_to]
    
    if format == "csv":
        # Simple CSV export
        lines = ["ID,Request Number,Title,Department,Status,Priority,Created At"]
        for req in requests:
            lines.append(f'{req.get("id","")},{req.get("request_number","")},{req.get("title","")},{req.get("department","")},{req.get("status","")},{req.get("priority","")},{req.get("created_at","")}')
        return "\n".join(lines)
    else:
        # Mock PDF content
        return f"PDF Report: {len(requests)} requests from {date_from} to {date_to}"

# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    if store[REQUESTS_COLLECTION]:
        return  # Already seeded
    
    # Create sample requests
    sample_requests = [
        {
            "title": "Main Entrance Security Upgrade",
            "description": "Install CCTV cameras at the main entrance for enhanced security monitoring",
            "department": "Security",
            "location_address": "123 Main St, Building A Entrance",
            "camera_count": 4,
            "camera_type": "outdoor",
            "priority": "high",
            "estimated_cost": Decimal("2400.00"),
            "notes": "Requires night vision capability"
        },
        {
            "title": "Parking Lot Surveillance",
            "description": "Monitor parking areas for theft prevention and vehicle security", 
            "department": "Facilities",
            "location_address": "Employee Parking Lot, North Side",
            "camera_count": 8,
            "camera_type": "outdoor",
            "priority": "medium",
            "estimated_cost": Decimal("4800.00")
        },
        {
            "title": "Executive Floor Monitoring",
            "description": "Discrete indoor cameras for executive office floor",
            "department": "Executive",
            "location_address": "15th Floor Executive Suites",
            "camera_count": 6,
            "camera_type": "indoor",
            "priority": "high",
            "estimated_cost": Decimal("3000.00")
        }
    ]
    
    for req_data in sample_requests:
        data = RequestCreate(**req_data)
        create_request(store, data)
    
    # Create sample technicians
    sample_technicians = [
        {
            "name": "John Martinez",
            "email": "j.martinez@techsecurity.com",
            "phone": "+1-555-0101",
            "skills": ["CCTV Installation", "Network Setup", "Electrical Work"],
            "hourly_rate": Decimal("75.00")
        },
        {
            "name": "Sarah Chen",
            "email": "s.chen@techsecurity.com", 
            "phone": "+1-555-0102",
            "skills": ["Security Systems", "CCTV Installation", "Maintenance"],
            "hourly_rate": Decimal("80.00")
        },
        {
            "name": "Mike Thompson",
            "email": "m.thompson@techsecurity.com",
            "phone": "+1-555-0103", 
            "skills": ["Advanced CCTV", "PTZ Systems", "Network Security"],
            "hourly_rate": Decimal("90.00")
        }
    ]
    
    for tech_data in sample_technicians:
        data = TechnicianCreate(**tech_data)
        create_technician(store, data)
    
    # Create sample assignments
    requests = list(store[REQUESTS_COLLECTION].values())
    technicians = list(store[TECHNICIANS_COLLECTION].values())
    
    if requests and technicians:
        # Submit and approve first request
        first_request = requests[0]
        submit_request(store, first_request["id"])
        
        # Approve it through all levels
        for _ in range(3):
            action = ApprovalAction(comments="Approved for installation")
            approve_request(store, first_request["id"], action)
        
        # Create assignment
        assignment_data = AssignmentCreate(
            request_id=first_request["id"],
            technician_id=technicians[0]["id"],
            scheduled_date=datetime.utcnow() + timedelta(days=3),
            estimated_hours=Decimal("8.0")
        )
        create_assignment(store, assignment_data)