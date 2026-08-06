import uuid
from datetime import datetime, date, timedelta
from decimal import Decimal
from typing import Any, Optional
from src.schemas import TravelRequestCreate, TravelRequestUpdate, ActivityItem
from src.database import get_store

_TRAVEL_REQUESTS = "travel_requests"
_APPROVALS = "approvals"
_BOOKINGS = "bookings"

def _next_request_number(store: dict[str, Any]) -> str:
    today = date.today()
    date_str = today.strftime("%Y%m%d")
    existing = [r for r in store[_TRAVEL_REQUESTS].values() if r["request_number"].startswith(f"TR-{date_str}")]
    count = len(existing)
    return f"TR-{date_str}-{count + 1:03d}"

def _next_booking_number(store: dict[str, Any]) -> str:
    today = date.today()
    date_str = today.strftime("%Y%m%d")
    existing = [b for b in store[_BOOKINGS].values() if b["booking_number"].startswith(f"BK-{date_str}")]
    count = len(existing)
    return f"BK-{date_str}-{count + 1:03d}"

# Travel Request functions
def create_travel_request(store: dict[str, Any], data: TravelRequestCreate) -> dict:
    # Validate dates
    if data.return_date < data.departure_date:
        raise ValueError("Return date must be on or after departure date")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "request_number": _next_request_number(store),
        "status": "draft",
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_TRAVEL_REQUESTS][record_id] = record
    return record

def get_travel_request(store: dict[str, Any], request_id: str) -> Optional[dict]:
    return store[_TRAVEL_REQUESTS].get(request_id)

def get_travel_requests(store: dict[str, Any], status: str = None, traveler_email: str = None,
                       department: str = None, destination: str = None,
                       sort_by: str = "created_at", order: str = "desc",
                       page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_TRAVEL_REQUESTS].values())
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if traveler_email:
        items = [i for i in items if i.get("traveler_email") == traveler_email]
    if department:
        items = [i for i in items if i.get("department") == department]
    if destination:
        items = [i for i in items if i.get("destination") == destination]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "total_estimate":
        sort_by = "estimated_cost"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_travel_request(store: dict[str, Any], request_id: str, data: TravelRequestUpdate) -> Optional[dict]:
    record = store[_TRAVEL_REQUESTS].get(request_id)
    if not record:
        return None
    
    # Validate date constraints if both dates are being updated or present
    update_data = data.model_dump(exclude_unset=True)
    departure = update_data.get("departure_date", record.get("departure_date"))
    return_date = update_data.get("return_date", record.get("return_date"))
    
    if departure and return_date and return_date < departure:
        raise ValueError("Return date must be on or after departure date")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_travel_request(store: dict[str, Any], request_id: str) -> bool:
    record = store[_TRAVEL_REQUESTS].get(request_id)
    if not record:
        return False
    
    # Only allow deletion if status is draft
    if record.get("status") != "draft":
        raise ValueError("Only draft requests can be deleted")
    
    # Cascade delete approvals and bookings
    approvals_to_delete = [a_id for a_id, a in store[_APPROVALS].items() if a["travel_request_id"] == request_id]
    for a_id in approvals_to_delete:
        del store[_APPROVALS][a_id]
    
    bookings_to_delete = [b_id for b_id, b in store[_BOOKINGS].items() if b["travel_request_id"] == request_id]
    for b_id in bookings_to_delete:
        del store[_BOOKINGS][b_id]
    
    del store[_TRAVEL_REQUESTS][request_id]
    return True

def submit_travel_request(store: dict[str, Any], request_id: str) -> Optional[dict]:
    record = store[_TRAVEL_REQUESTS].get(request_id)
    if not record:
        return None
    
    if record.get("status") != "draft":
        raise ValueError("Only draft requests can be submitted")
    
    # Update status to pending
    record["status"] = "pending"
    record["updated_at"] = datetime.utcnow()
    
    # Create approval record (simplified - using requester as approver for demo)
    approval_id = str(uuid.uuid4())
    now = datetime.utcnow()
    due_date = now + timedelta(days=7)
    
    approval = {
        "id": approval_id,
        "travel_request_id": request_id,
        "approver_email": "manager@company.com",  # Simplified for demo
        "approver_name": "Travel Manager",
        "status": "pending",
        "priority": "medium",
        "due_date": due_date,
        "comments": None,
        "approved_at": None,
        "created_at": now,
        "updated_at": now
    }
    store[_APPROVALS][approval_id] = approval
    
    return record

# Approval functions
def create_approval(store: dict[str, Any], travel_request_id: str, approver_email: str,
                   approver_name: str, priority: str, due_date: datetime) -> dict:
    # Verify travel request exists and is pending
    travel_request = store[_TRAVEL_REQUESTS].get(travel_request_id)
    if not travel_request:
        raise ValueError("Travel request not found")
    if travel_request.get("status") != "pending":
        raise ValueError("Travel request must be pending")
    
    approval_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    approval = {
        "id": approval_id,
        "travel_request_id": travel_request_id,
        "approver_email": approver_email,
        "approver_name": approver_name,
        "status": "pending",
        "priority": priority,
        "due_date": due_date,
        "comments": None,
        "approved_at": None,
        "created_at": now,
        "updated_at": now
    }
    store[_APPROVALS][approval_id] = approval
    return approval

def get_approval(store: dict[str, Any], approval_id: str) -> Optional[dict]:
    approval = store[_APPROVALS].get(approval_id)
    if not approval:
        return None
    
    # Include travel request details
    travel_request = store[_TRAVEL_REQUESTS].get(approval["travel_request_id"])
    if travel_request:
        approval = {**approval, "travel_request": travel_request}
    
    return approval

def get_approvals(store: dict[str, Any], approver_email: str = None, status: str = None,
                 priority: str = None, sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_APPROVALS].values())
    
    # Apply filters
    if approver_email:
        items = [i for i in items if i.get("approver_email") == approver_email]
    if status:
        items = [i for i in items if i.get("status") == status]
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Add travel request details
    for item in items:
        travel_request = store[_TRAVEL_REQUESTS].get(item["travel_request_id"])
        if travel_request:
            item["travel_request"] = travel_request
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def approve_request(store: dict[str, Any], approval_id: str, comments: str = None) -> Optional[dict]:
    approval = store[_APPROVALS].get(approval_id)
    if not approval:
        return None
    
    if approval.get("status") != "pending":
        raise ValueError("Approval must be pending")
    
    now = datetime.utcnow()
    approval["status"] = "approved"
    approval["comments"] = comments
    approval["approved_at"] = now
    approval["updated_at"] = now
    
    # Update travel request status if no other pending approvals
    travel_request_id = approval["travel_request_id"]
    pending_approvals = [a for a in store[_APPROVALS].values()
                        if a["travel_request_id"] == travel_request_id and a["status"] == "pending"]
    
    if not pending_approvals:
        travel_request = store[_TRAVEL_REQUESTS].get(travel_request_id)
        if travel_request:
            travel_request["status"] = "approved"
            travel_request["updated_at"] = now
    
    return approval

def reject_request(store: dict[str, Any], approval_id: str, comments: str) -> Optional[dict]:
    approval = store[_APPROVALS].get(approval_id)
    if not approval:
        return None
    
    if approval.get("status") != "pending":
        raise ValueError("Approval must be pending")
    
    now = datetime.utcnow()
    approval["status"] = "rejected"
    approval["comments"] = comments
    approval["updated_at"] = now
    
    # Update travel request status
    travel_request = store[_TRAVEL_REQUESTS].get(approval["travel_request_id"])
    if travel_request:
        travel_request["status"] = "rejected"
        travel_request["updated_at"] = now
    
    return approval

# Booking functions
def create_booking(store: dict[str, Any], travel_request_id: str, booking_type: str,
                  provider: str, confirmation_code: str, total_cost: Decimal,
                  booking_details: dict = None) -> dict:
    # Verify travel request exists and is approved
    travel_request = store[_TRAVEL_REQUESTS].get(travel_request_id)
    if not travel_request:
        raise ValueError("Travel request not found")
    if travel_request.get("status") != "approved":
        raise ValueError("Travel request must be approved")
    
    booking_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    booking = {
        "id": booking_id,
        "booking_number": _next_booking_number(store),
        "travel_request_id": travel_request_id,
        "booking_type": booking_type,
        "status": "pending",
        "provider": provider,
        "confirmation_code": confirmation_code,
        "total_cost": total_cost,
        "booking_details": booking_details or {},
        "cancelled_reason": None,
        "created_at": now,
        "updated_at": now
    }
    store[_BOOKINGS][booking_id] = booking
    
    # Update travel request status to booked
    travel_request["status"] = "booked"
    travel_request["updated_at"] = now
    
    return booking

def get_booking(store: dict[str, Any], booking_id: str) -> Optional[dict]:
    booking = store[_BOOKINGS].get(booking_id)
    if not booking:
        return None
    
    # Include travel request details
    travel_request = store[_TRAVEL_REQUESTS].get(booking["travel_request_id"])
    if travel_request:
        booking = {**booking, "travel_request": travel_request}
    
    return booking

def get_bookings(store: dict[str, Any], travel_request_id: str = None, traveler_email: str = None,
                booking_type: str = None, status: str = None,
                sort_by: str = "created_at", order: str = "desc",
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_BOOKINGS].values())
    
    # Apply filters
    if travel_request_id:
        items = [i for i in items if i.get("travel_request_id") == travel_request_id]
    if booking_type:
        items = [i for i in items if i.get("booking_type") == booking_type]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by traveler_email requires joining with travel_requests
    if traveler_email:
        filtered_items = []
        for item in items:
            travel_request = store[_TRAVEL_REQUESTS].get(item["travel_request_id"])
            if travel_request and travel_request.get("traveler_email") == traveler_email:
                filtered_items.append(item)
        items = filtered_items
    
    # Add travel request details
    for item in items:
        travel_request = store[_TRAVEL_REQUESTS].get(item["travel_request_id"])
        if travel_request:
            item["travel_request"] = travel_request
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def cancel_booking(store: dict[str, Any], booking_id: str, reason: str) -> Optional[dict]:
    booking = store[_BOOKINGS].get(booking_id)
    if not booking:
        return None
    
    if booking.get("status") == "cancelled":
        raise ValueError("Booking is already cancelled")
    
    booking["status"] = "cancelled"
    booking["cancelled_reason"] = reason
    booking["updated_at"] = datetime.utcnow()
    
    return booking

# Dashboard functions
def get_dashboard_stats(store: dict[str, Any], period: str = "month") -> dict:
    now = datetime.utcnow()
    
    # Calculate period start date
    if period == "week":
        start_date = now - timedelta(days=7)
    elif period == "quarter":
        start_date = now - timedelta(days=90)
    elif period == "year":
        start_date = now - timedelta(days=365)
    else:  # month
        start_date = now - timedelta(days=30)
    
    # Filter items by period
    travel_requests = [r for r in store[_TRAVEL_REQUESTS].values()
                      if datetime.fromisoformat(r["created_at"].replace('Z', '+00:00')) >= start_date]
    approvals = [a for a in store[_APPROVALS].values()
                if datetime.fromisoformat(a["created_at"].replace('Z', '+00:00')) >= start_date]
    bookings = [b for b in store[_BOOKINGS].values()
               if datetime.fromisoformat(b["created_at"].replace('Z', '+00:00')) >= start_date]
    
    # Calculate stats
    pending_requests = len([r for r in travel_requests if r["status"] == "pending"])
    pending_approvals = len([a for a in approvals if a["status"] == "pending"])
    active_bookings = len([b for b in bookings if b["status"] in ["pending", "confirmed"]])
    
    total_spend = sum(Decimal(str(b["total_cost"])) for b in bookings if b["status"] == "confirmed")
    
    # Calculate compliance rate (simplified - based on approved vs total requests)
    total_requests = len(travel_requests)
    approved_requests = len([r for r in travel_requests if r["status"] in ["approved", "booked"]])
    compliance_rate = Decimal("100.0") if total_requests == 0 else Decimal(str(approved_requests / total_requests * 100))
    
    # Generate recent activity
    recent_activity = []
    
    # Add recent submissions
    for request in sorted(travel_requests, key=lambda x: x["created_at"], reverse=True)[:3]:
        if request["status"] != "draft":
            recent_activity.append({
                "type": "request_submitted",
                "message": f"Travel request {request['request_number']} submitted by {request['traveler_name']}",
                "timestamp": request["created_at"]
            })
    
    # Add recent approvals
    completed_approvals = [a for a in approvals if a["status"] in ["approved", "rejected"]]
    for approval in sorted(completed_approvals, key=lambda x: x["updated_at"], reverse=True)[:2]:
        recent_activity.append({
            "type": "approval_completed",
            "message": f"Travel request approval {approval['status']} by {approval['approver_name']}",
            "timestamp": approval["updated_at"]
        })
    
    # Add recent bookings
    confirmed_bookings = [b for b in bookings if b["status"] == "confirmed"]
    for booking in sorted(confirmed_bookings, key=lambda x: x["created_at"], reverse=True)[:2]:
        recent_activity.append({
            "type": "booking_confirmed",
            "message": f"{booking['booking_type'].title()} booking {booking['booking_number']} confirmed",
            "timestamp": booking["created_at"]
        })
    
    # Sort by timestamp and take top 5
    recent_activity.sort(key=lambda x: x["timestamp"], reverse=True)
    recent_activity = recent_activity[:5]
    
    return {
        "pending_requests": pending_requests,
        "pending_approvals": pending_approvals,
        "active_bookings": active_bookings,
        "total_spend": total_spend,
        "compliance_rate": compliance_rate,
        "recent_activity": recent_activity
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_TRAVEL_REQUESTS]:
        return  # Already seeded
    
    from decimal import Decimal
    
    # Create sample travel requests
    sample_requests = [
        TravelRequestCreate(
            traveler_email="john.doe@company.com",
            traveler_name="John Doe",
            purpose="Client meeting for Q4 planning session",
            departure_date=date.today() + timedelta(days=14),
            return_date=date.today() + timedelta(days=16),
            origin="New York, NY",
            destination="San Francisco, CA",
            department="Sales",
            cost_center="SALES001",
            flight_class="economy",
            hotel_rating=3,
            estimated_cost=Decimal("1200.00"),
            notes="Need rental car at destination"
        ),
        TravelRequestCreate(
            traveler_email="jane.smith@company.com",
            traveler_name="Jane Smith",
            purpose="Technical conference attendance",
            departure_date=date.today() + timedelta(days=21),
            return_date=date.today() + timedelta(days=24),
            origin="Boston, MA",
            destination="Austin, TX",
            department="Engineering",
            cost_center="ENG002",
            flight_class="economy",
            hotel_rating=4,
            estimated_cost=Decimal("1800.00"),
            notes="Conference registration already paid"
        ),
        TravelRequestCreate(
            traveler_email="mike.johnson@company.com",
            traveler_name="Mike Johnson",
            purpose="Partner onboarding and training",
            departure_date=date.today() + timedelta(days=30),
            return_date=date.today() + timedelta(days=33),
            origin="Chicago, IL",
            destination="London, UK",
            department="Business Development",
            cost_center="BD003",
            flight_class="business",
            hotel_rating=4,
            estimated_cost=Decimal("3500.00"),
            notes="International travel, need visa support"
        ),
        TravelRequestCreate(
            traveler_email="sarah.wilson@company.com",
            traveler_name="Sarah Wilson",
            purpose="Regional sales review meeting",
            departure_date=date.today() + timedelta(days=7),
            return_date=date.today() + timedelta(days=9),
            origin="Seattle, WA",
            destination="Denver, CO",
            department="Sales",
            cost_center="SALES001",
            flight_class="economy",
            hotel_rating=3,
            estimated_cost=Decimal("950.00"),
            notes="Day meetings only"
        )
    ]
    
    # Create travel requests and submit some
    request_ids = []
    for req_data in sample_requests:
        request = create_travel_request(store, req_data)
        request_ids.append(request["id"])
    
    # Submit first three requests (creates approvals)
    for request_id in request_ids[:3]:
        submit_travel_request(store, request_id)
    
    # Approve first two requests
    approvals = list(store[_APPROVALS].values())
    if len(approvals) >= 2:
        approve_request(store, approvals[0]["id"], "Approved for business critical meeting")
        approve_request(store, approvals[1]["id"], "Conference aligns with team objectives")
        
        # Create sample bookings for approved requests
        approved_requests = [r for r in store[_TRAVEL_REQUESTS].values() if r["status"] == "approved"]
        for i, request in enumerate(approved_requests[:2]):
            # Create flight booking
            create_booking(
                store,
                request["id"],
                "flight",
                "United Airlines",
                f"UA{12345 + i}",
                Decimal("650.00"),
                {"departure_time": "08:00", "arrival_time": "11:30", "seat": f"12{chr(65+i)}"}
            )
            
            # Create hotel booking
            create_booking(
                store,
                request["id"],
                "hotel",
                "Marriott Hotels",
                f"MAR{98765 + i}",
                Decimal("450.00"),
                {"room_type": "Standard King", "check_in": request["departure_date"].isoformat(), "check_out": request["return_date"].isoformat()}
            )
        
        # Confirm bookings
        bookings_list = list(store[_BOOKINGS].values())
        for booking in bookings_list:
            booking["status"] = "confirmed"