import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    TravelRequestCreate, TravelRequestUpdate,
    DestinationCreate, DestinationUpdate,
    ApprovalDecision
)

_TRAVEL_REQUESTS = "travel_requests"
_DESTINATIONS = "destinations"
_APPROVALS = "approvals"
_EMPLOYEES = "employees"

# Counter for request_id generation
_request_counters: dict[str, int] = {}


def _get_flight_class_entitlement(travel_grade: int) -> str:
    if travel_grade >= 9:
        return "first"
    elif travel_grade >= 6:
        return "business"
    return "economy"


def _get_hotel_tier_entitlement(travel_grade: int) -> str:
    if travel_grade >= 8:
        return "premium"
    elif travel_grade >= 4:
        return "standard"
    return "budget"


def _generate_request_id(store: dict[str, Any]) -> str:
    today = date.today()
    date_str = today.strftime("%Y%m%d")
    key = date_str
    
    if key not in _request_counters:
        # Count existing requests for today
        count = 0
        for req in store[_TRAVEL_REQUESTS].values():
            if req.get("request_id", "").startswith(f"TR-{date_str}-"):
                count += 1
        _request_counters[key] = count
    
    _request_counters[key] += 1
    return f"TR-{date_str}-{_request_counters[key]:04d}"


def _get_employee_with_computed(store: dict[str, Any], employee_id: str) -> Optional[dict]:
    employee = store[_EMPLOYEES].get(employee_id)
    if not employee:
        return None
    
    result = dict(employee)
    result["flight_class_entitlement"] = _get_flight_class_entitlement(employee["travel_grade"])
    result["hotel_tier_entitlement"] = _get_hotel_tier_entitlement(employee["travel_grade"])
    
    # Get manager name if exists
    if employee.get("manager_id"):
        manager = store[_EMPLOYEES].get(employee["manager_id"])
        result["manager_name"] = manager["full_name"] if manager else None
    else:
        result["manager_name"] = None
    
    return result


def _get_destination_count(store: dict[str, Any], travel_request_id: str) -> int:
    return sum(1 for d in store[_DESTINATIONS].values() 
               if d["travel_request_id"] == travel_request_id)


def _get_travel_dates(store: dict[str, Any], travel_request_id: str) -> tuple[Optional[str], Optional[str]]:
    destinations = [d for d in store[_DESTINATIONS].values() 
                   if d["travel_request_id"] == travel_request_id]
    if not destinations:
        return None, None
    
    arrival_dates = [d["arrival_date"] for d in destinations]
    departure_dates = [d["departure_date"] for d in destinations]
    
    return min(arrival_dates), max(departure_dates)


def _calculate_business_days(start_date: str, end_date: str) -> int:
    if not start_date or not end_date:
        return 0
    
    start = datetime.strptime(start_date, "%Y-%m-%d").date()
    end = datetime.strptime(end_date, "%Y-%m-%d").date()
    
    business_days = 0
    current = start
    while current <= end:
        if current.weekday() < 5:  # Monday = 0, Friday = 4
            business_days += 1
        current += timedelta(days=1)
    
    return business_days


def _calculate_nights(arrival_date: str, departure_date: str) -> int:
    arrival = datetime.strptime(arrival_date, "%Y-%m-%d").date()
    departure = datetime.strptime(departure_date, "%Y-%m-%d").date()
    return (departure - arrival).days


def _enrich_travel_request(store: dict[str, Any], request: dict) -> dict:
    result = dict(request)
    employee = store[_EMPLOYEES].get(request["employee_id"])
    
    result["employee_name"] = employee["full_name"] if employee else "Unknown"
    result["department"] = employee["department"] if employee else "Unknown"
    result["travel_grade"] = employee["travel_grade"] if employee else 1
    result["destination_count"] = _get_destination_count(store, request["id"])
    
    departure_date, return_date = _get_travel_dates(store, request["id"])
    result["departure_date"] = departure_date
    result["return_date"] = return_date
    result["business_days"] = _calculate_business_days(departure_date, return_date) if departure_date and return_date else None
    
    return result


# Travel Request Functions
def create_travel_request(store: dict[str, Any], data: TravelRequestCreate) -> Optional[dict]:
    # Verify employee exists
    if data.employee_id not in store[_EMPLOYEES]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "request_id": _generate_request_id(store),
        "employee_id": data.employee_id,
        "purpose_category": data.purpose_category,
        "purpose_description": data.purpose_description,
        "business_justification": data.business_justification,
        "cost_center": data.cost_center,
        "hotel_tier": data.hotel_tier,
        "location_preference": data.location_preference,
        "room_type": data.room_type,
        "special_requests": data.special_requests,
        "status": "draft",
        "compliance_status": None,
        "estimated_total_cost": None,
        "version": 1,
        "created_at": now,
        "updated_at": now
    }
    
    store[_TRAVEL_REQUESTS][record_id] = record
    return _enrich_travel_request(store, record)


def get_travel_request(store: dict[str, Any], request_id: str) -> Optional[dict]:
    request = store[_TRAVEL_REQUESTS].get(request_id)
    if not request:
        return None
    return _enrich_travel_request(store, request)


def list_travel_requests(
    store: dict[str, Any],
    status: str = None,
    compliance_status: str = None,
    purpose_category: str = None,
    employee_id: str = None,
    department: str = None,
    date_from: str = None,
    date_to: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = [_enrich_travel_request(store, r) for r in store[_TRAVEL_REQUESTS].values()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    if compliance_status:
        items = [i for i in items if i.get("compliance_status") == compliance_status]
    if purpose_category:
        items = [i for i in items if i.get("purpose_category") == purpose_category]
    if employee_id:
        items = [i for i in items if i.get("employee_id") == employee_id]
    if department:
        items = [i for i in items if i.get("department") == department]
    if date_from:
        date_from_dt = datetime.strptime(date_from, "%Y-%m-%d")
        items = [i for i in items if i.get("created_at") and i["created_at"] >= date_from_dt]
    if date_to:
        date_to_dt = datetime.strptime(date_to, "%Y-%m-%d") + timedelta(days=1)
        items = [i for i in items if i.get("created_at") and i["created_at"] < date_to_dt]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "estimated_total_cost":
        items.sort(key=lambda i: i.get(sort_by) or 0, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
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


def update_travel_request(store: dict[str, Any], request_id: str, data: TravelRequestUpdate) -> Optional[Any]:
    record = store[_TRAVEL_REQUESTS].get(request_id)
    if not record:
        return None
    if record["status"] != "draft":
        return "not_draft"
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["version"] += 1
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_travel_request(store, record)


def delete_travel_request(store: dict[str, Any], request_id: str) -> Optional[Any]:
    record = store[_TRAVEL_REQUESTS].get(request_id)
    if not record:
        return None
    if record["status"] != "draft":
        return "not_draft"
    
    # Delete associated destinations
    dest_ids = [d["id"] for d in store[_DESTINATIONS].values() 
                if d["travel_request_id"] == request_id]
    for dest_id in dest_ids:
        del store[_DESTINATIONS][dest_id]
    
    # Delete associated approvals
    approval_ids = [a["id"] for a in store[_APPROVALS].values() 
                   if a["travel_request_id"] == request_id]
    for approval_id in approval_ids:
        del store[_APPROVALS][approval_id]
    
    del store[_TRAVEL_REQUESTS][request_id]
    return True


def _run_compliance_validation(store: dict[str, Any], request: dict) -> str:
    """Run compliance validation checkpoints and return compliance status."""
    destinations = [d for d in store[_DESTINATIONS].values() 
                   if d["travel_request_id"] == request["id"]]
    
    employee = store[_EMPLOYEES].get(request["employee_id"])
    if not employee:
        return "non_compliant"
    
    issues = []
    
    # Check advance booking
    today = date.today()
    for dest in destinations:
        arrival = datetime.strptime(dest["arrival_date"], "%Y-%m-%d").date()
        days_advance = (arrival - today).days
        
        if dest["is_international"] and days_advance < 14:
            issues.append("international_advance_booking")
        elif not dest["is_international"] and days_advance < 7:
            issues.append("domestic_advance_booking")
    
    # Check hotel tier entitlement
    entitled_tier = _get_hotel_tier_entitlement(employee["travel_grade"])
    tier_ranking = {"budget": 1, "standard": 2, "premium": 3}
    
    if request.get("hotel_tier"):
        requested_rank = tier_ranking.get(request["hotel_tier"], 0)
        entitled_rank = tier_ranking.get(entitled_tier, 0)
        if requested_rank > entitled_rank:
            issues.append("hotel_tier_exceeded")
    
    if not issues:
        return "compliant"
    elif "hotel_tier_exceeded" in issues:
        return "requires_exception"
    else:
        return "non_compliant"


def _create_approval_workflow(store: dict[str, Any], request: dict) -> None:
    """Create approval records based on compliance status and estimated cost."""
    now = datetime.utcnow()
    employee = store[_EMPLOYEES].get(request["employee_id"])
    
    approval_types = ["manager"]
    
    if request.get("estimated_total_cost", 0) > 5000:
        approval_types.append("finance")
    
    if request.get("estimated_total_cost", 0) > 10000:
        approval_types.append("department_head")
    
    if request.get("estimated_total_cost", 0) > 25000:
        approval_types.append("vp")
    
    if request.get("compliance_status") == "requires_exception":
        approval_types.append("exception")
    
    for seq, approval_type in enumerate(approval_types, 1):
        approval_id = str(uuid.uuid4())
        due_date = (today_date := date.today()) + timedelta(days=3)
        
        approval = {
            "id": approval_id,
            "travel_request_id": request["id"],
            "approval_type": approval_type,
            "approver_id": employee.get("manager_id") if approval_type == "manager" else None,
            "status": "pending",
            "comments": None,
            "decided_at": None,
            "due_date": due_date.isoformat(),
            "sequence_order": seq,
            "created_at": now,
            "updated_at": now
        }
        
        store[_APPROVALS][approval_id] = approval


def submit_travel_request(store: dict[str, Any], request_id: str) -> Optional[Any]:
    record = store[_TRAVEL_REQUESTS].get(request_id)
    if not record:
        return None
    if record["status"] != "draft":
        return "already_submitted"
    
    # Check at least 1 destination
    dest_count = _get_destination_count(store, request_id)
    if dest_count == 0:
        return "no_destinations"
    
    # Calculate estimated cost
    record["estimated_total_cost"] = _calculate_total_estimate(store, request_id)
    
    # Run compliance validation
    record["compliance_status"] = _run_compliance_validation(store, record)
    
    # Update status
    record["status"] = "pending_approval"
    record["updated_at"] = datetime.utcnow()
    
    # Create approval workflow
    _create_approval_workflow(store, record)
    
    return _enrich_travel_request(store, record)


def cancel_travel_request(store: dict[str, Any], request_id: str) -> Optional[Any]:
    record = store[_TRAVEL_REQUESTS].get(request_id)
    if not record:
        return None
    
    if record["status"] not in ["draft", "pending_validation", "pending_approval"]:
        return "cannot_cancel"
    
    record["status"] = "cancelled"
    record["updated_at"] = datetime.utcnow()
    
    # Cancel pending approvals
    for approval in store[_APPROVALS].values():
        if approval["travel_request_id"] == request_id and approval["status"] == "pending":
            approval["status"] = "rejected"
            approval["comments"] = "Request cancelled"
            approval["decided_at"] = datetime.utcnow()
            approval["updated_at"] = datetime.utcnow()
    
    return _enrich_travel_request(store, record)


# Destination Functions
def list_destinations(store: dict[str, Any], travel_request_id: str) -> Optional[list]:
    if travel_request_id not in store[_TRAVEL_REQUESTS]:
        return None
    
    destinations = [d for d in store[_DESTINATIONS].values() 
                   if d["travel_request_id"] == travel_request_id]
    
    destinations.sort(key=lambda d: d["sequence_order"])
    
    result = []
    for d in destinations:
        dest = dict(d)
        dest["nights"] = _calculate_nights(d["arrival_date"], d["departure_date"])
        result.append(dest)
    
    return result


def add_destination(store: dict[str, Any], travel_request_id: str, data: DestinationCreate) -> Optional[Any]:
    if travel_request_id not in store[_TRAVEL_REQUESTS]:
        return None
    
    # Check max destinations
    current_count = _get_destination_count(store, travel_request_id)
    if current_count >= 10:
        return "max_destinations"
    
    # Validate dates
    arrival = datetime.strptime(data.arrival_date, "%Y-%m-%d").date()
    departure = datetime.strptime(data.departure_date, "%Y-%m-%d").date()
    if departure < arrival:
        return "invalid_dates"
    
    # Check sequence order uniqueness
    existing_sequences = [d["sequence_order"] for d in store[_DESTINATIONS].values() 
                         if d["travel_request_id"] == travel_request_id]
    if data.sequence_order in existing_sequences:
        return "duplicate_sequence"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Auto-determine is_international
    is_international = data.is_international or data.country.lower() not in ["usa", "united states", "us"]
    
    record = {
        "id": record_id,
        "travel_request_id": travel_request_id,
        "city": data.city,
        "country": data.country,
        "arrival_date": data.arrival_date,
        "departure_date": data.departure_date,
        "sequence_order": data.sequence_order,
        "is_international": is_international,
        "created_at": now,
        "updated_at": now
    }
    
    store[_DESTINATIONS][record_id] = record
    
    # Update travel request
    store[_TRAVEL_REQUESTS][travel_request_id]["updated_at"] = now
    
    result = dict(record)
    result["nights"] = _calculate_nights(data.arrival_date, data.departure_date)
    return result


def update_destination(store: dict[str, Any], travel_request_id: str, destination_id: str, data: DestinationUpdate) -> Optional[Any]:
    record = store[_DESTINATIONS].get(destination_id)
    if not record or record["travel_request_id"] != travel_request_id:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate dates if both are being updated or one changes
    arrival_date = update_data.get("arrival_date", record["arrival_date"])
    departure_date = update_data.get("departure_date", record["departure_date"])
    
    arrival = datetime.strptime(arrival_date, "%Y-%m-%d").date()
    departure = datetime.strptime(departure_date, "%Y-%m-%d").date()
    if departure < arrival:
        return "invalid_dates"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Update travel request
    store[_TRAVEL_REQUESTS][travel_request_id]["updated_at"] = datetime.utcnow()
    
    result = dict(record)
    result["nights"] = _calculate_nights(record["arrival_date"], record["departure_date"])
    return result


def delete_destination(store: dict[str, Any], travel_request_id: str, destination_id: str) -> Optional[bool]:
    record = store[_DESTINATIONS].get(destination_id)
    if not record or record["travel_request_id"] != travel_request_id:
        return None
    
    del store[_DESTINATIONS][destination_id]
    
    # Update travel request
    store[_TRAVEL_REQUESTS][travel_request_id]["updated_at"] = datetime.utcnow()
    
    return True


# Expense Estimate Functions
def _calculate_total_estimate(store: dict[str, Any], travel_request_id: str) -> float:
    estimate = get_expense_estimate(store, travel_request_id)
    if estimate:
        return estimate["total_estimate"]
    return 0.0


def get_expense_estimate(store: dict[str, Any], travel_request_id: str) -> Optional[dict]:
    request = store[_TRAVEL_REQUESTS].get(travel_request_id)
    if not request:
        return None
    
    employee = store[_EMPLOYEES].get(request["employee_id"])
    travel_grade = employee["travel_grade"] if employee else 1
    
    destinations = [d for d in store[_DESTINATIONS].values() 
                   if d["travel_request_id"] == travel_request_id]
    
    # Rate tables based on travel grade
    airfare_rates = {
        "domestic": {"economy": 400, "business": 1200, "first": 2500},
        "international": {"economy": 1500, "business": 4500, "first": 10000}
    }
    
    hotel_rates = {"budget": 100, "standard": 200, "premium": 400}
    per_diem_rates = {"domestic": 75, "international": 125}
    ground_transport_daily = 50
    incidentals_daily = 25
    
    flight_class = _get_flight_class_entitlement(travel_grade)
    hotel_tier = request.get("hotel_tier") or _get_hotel_tier_entitlement(travel_grade)
    
    airfare_estimate = 0.0
    accommodation_estimate = 0.0
    meals_estimate = 0.0
    total_nights = 0
    
    for dest in destinations:
        nights = _calculate_nights(dest["arrival_date"], dest["departure_date"])
        total_nights += nights
        
        dest_type = "international" if dest["is_international"] else "domestic"
        airfare_estimate += airfare_rates[dest_type][flight_class]
        accommodation_estimate += hotel_rates[hotel_tier] * nights
        meals_estimate += per_diem_rates[dest_type] * (nights + 1)
    
    ground_transport_estimate = ground_transport_daily * (total_nights + 1) if destinations else 0
    incidentals_estimate = incidentals_daily * (total_nights + 1) if destinations else 0
    
    total_estimate = (airfare_estimate + accommodation_estimate + 
                     ground_transport_estimate + meals_estimate + incidentals_estimate)
    
    # Calculate percentages
    if total_estimate > 0:
        airfare_percentage = round((airfare_estimate / total_estimate) * 100, 2)
        accommodation_percentage = round((accommodation_estimate / total_estimate) * 100, 2)
        ground_transport_percentage = round((ground_transport_estimate / total_estimate) * 100, 2)
        meals_percentage = round((meals_estimate / total_estimate) * 100, 2)
        incidentals_percentage = round((incidentals_estimate / total_estimate) * 100, 2)
    else:
        airfare_percentage = accommodation_percentage = ground_transport_percentage = 0
        meals_percentage = incidentals_percentage = 0
    
    # Budget analysis (assume budget of $50000 for calculation)
    budget = 50000.0
    budget_remaining = budget - total_estimate
    budget_utilization_percent = round((total_estimate / budget) * 100, 2) if budget > 0 else 0
    
    if budget_utilization_percent < 80:
        budget_status = "green"
    elif budget_utilization_percent <= 95:
        budget_status = "amber"
    else:
        budget_status = "red"
    
    return {
        "travel_request_id": travel_request_id,
        "airfare_estimate": round(airfare_estimate, 2),
        "accommodation_estimate": round(accommodation_estimate, 2),
        "ground_transport_estimate": round(ground_transport_estimate, 2),
        "meals_per_diem_estimate": round(meals_estimate, 2),
        "incidentals_estimate": round(incidentals_estimate, 2),
        "total_estimate": round(total_estimate, 2),
        "airfare_percentage": airfare_percentage,
        "accommodation_percentage": accommodation_percentage,
        "ground_transport_percentage": ground_transport_percentage,
        "meals_percentage": meals_percentage,
        "incidentals_percentage": incidentals_percentage,
        "budget_remaining": round(budget_remaining, 2),
        "budget_utilization_percent": budget_utilization_percent,
        "budget_status": budget_status
    }


# Approval Functions
def _enrich_approval(store: dict[str, Any], approval: dict) -> dict:
    result = dict(approval)
    
    request = store[_TRAVEL_REQUESTS].get(approval["travel_request_id"])
    if request:
        result["request_id"] = request["request_id"]
        result["estimated_cost"] = request.get("estimated_total_cost")
        result["purpose_category"] = request["purpose_category"]
        
        employee = store[_EMPLOYEES].get(request["employee_id"])
        result["requester_name"] = employee["full_name"] if employee else "Unknown"
        result["department"] = employee["department"] if employee else "Unknown"
    else:
        result["request_id"] = "Unknown"
        result["estimated_cost"] = None
        result["purpose_category"] = "other"
        result["requester_name"] = "Unknown"
        result["department"] = "Unknown"
    
    if approval.get("approver_id"):
        approver = store[_EMPLOYEES].get(approval["approver_id"])
        result["approver_name"] = approver["full_name"] if approver else None
    else:
        result["approver_name"] = None
    
    return result


def list_approvals(
    store: dict[str, Any],
    status: str = None,
    approval_type: str = None,
    approver_id: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = [_enrich_approval(store, a) for a in store[_APPROVALS].values()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    if approval_type:
        items = [i for i in items if i.get("approval_type") == approval_type]
    if approver_id:
        items = [i for i in items if i.get("approver_id") == approver_id]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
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


def get_approval(store: dict[str, Any], approval_id: str) -> Optional[dict]:
    approval = store[_APPROVALS].get(approval_id)
    if not approval:
        return None
    return _enrich_approval(store, approval)


def approve_request(store: dict[str, Any], approval_id: str, data: ApprovalDecision) -> Optional[Any]:
    approval = store[_APPROVALS].get(approval_id)
    if not approval:
        return None
    if approval["status"] != "pending":
        return "already_decided"
    
    # Verify approver exists
    if data.approver_id not in store[_EMPLOYEES]:
        return "approver_not_found"
    
    now = datetime.utcnow()
    approval["status"] = "approved"
    approval["approver_id"] = data.approver_id
    approval["comments"] = data.comments
    approval["decided_at"] = now
    approval["updated_at"] = now
    
    # Check if all approvals for request are complete
    request_id = approval["travel_request_id"]
    request_approvals = [a for a in store[_APPROVALS].values() 
                        if a["travel_request_id"] == request_id]
    
    all_approved = all(a["status"] == "approved" for a in request_approvals)
    
    if all_approved:
        request = store[_TRAVEL_REQUESTS].get(request_id)
        if request:
            request["status"] = "approved"
            request["updated_at"] = now
    
    return _enrich_approval(store, approval)


def reject_request(store: dict[str, Any], approval_id: str, data: ApprovalDecision) -> Optional[Any]:
    approval = store[_APPROVALS].get(approval_id)
    if not approval:
        return None
    if approval["status"] != "pending":
        return "already_decided"
    
    # Verify approver exists
    if data.approver_id not in store[_EMPLOYEES]:
        return "approver_not_found"
    
    now = datetime.utcnow()
    approval["status"] = "rejected"
    approval["approver_id"] = data.approver_id
    approval["comments"] = data.comments
    approval["decided_at"] = now
    approval["updated_at"] = now
    
    # Set travel request to rejected
    request = store[_TRAVEL_REQUESTS].get(approval["travel_request_id"])
    if request:
        request["status"] = "rejected"
        request["updated_at"] = now
    
    return _enrich_approval(store, approval)


# Employee Functions
def list_employees(
    store: dict[str, Any],
    search: str = None,
    department: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = [_get_employee_with_computed(store, e["id"]) for e in store[_EMPLOYEES].values()]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("full_name", "").lower() or 
            search_lower in i.get("employee_code", "").lower()
        )]
    
    if department:
        items = [i for i in items if i.get("department") == department]
    
    items.sort(key=lambda i: i.get("full_name", ""))
    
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


def get_employee(store: dict[str, Any], employee_id: str) -> Optional[dict]:
    return _get_employee_with_computed(store, employee_id)


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    requests = list(store[_TRAVEL_REQUESTS].values())
    approvals = list(store[_APPROVALS].values())
    
    total_requests = len(requests)
    pending_requests = sum(1 for r in requests if r["status"] in ["pending_validation", "pending_approval"])
    approved_requests = sum(1 for r in requests if r["status"] == "approved")
    rejected_requests = sum(1 for r in requests if r["status"] == "rejected")
    pending_approvals = sum(1 for a in approvals if a["status"] == "pending")
    
    total_estimated_cost = sum(r.get("estimated_total_cost", 0) or 0 for r in requests)
    
    compliant_count = sum(1 for r in requests if r.get("compliance_status") == "compliant")
    compliant_percentage = round((compliant_count / total_requests) * 100, 2) if total_requests > 0 else 0
    
    # Calculate average processing days for approved/rejected requests
    processing_days = []
    for r in requests:
        if r["status"] in ["approved", "rejected"]:
            created = r["created_at"]
            updated = r["updated_at"]
            if isinstance(created, datetime) and isinstance(updated, datetime):
                days = (updated - created).days
                processing_days.append(days)
    
    avg_processing_days = round(sum(processing_days) / len(processing_days), 2) if processing_days else 0
    
    return {
        "total_requests": total_requests,
        "pending_requests": pending_requests,
        "approved_requests": approved_requests,
        "rejected_requests": rejected_requests,
        "pending_approvals": pending_approvals,
        "total_estimated_cost": round(total_estimated_cost, 2),
        "compliant_percentage": compliant_percentage,
        "avg_processing_days": avg_processing_days
    }


# Seed Data Function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[_EMPLOYEES]:
        return  # Already seeded
    
    now = datetime.utcnow()
    
    # Create employees
    emp1_id = str(uuid.uuid4())
    emp2_id = str(uuid.uuid4())
    emp3_id = str(uuid.uuid4())
    emp4_id = str(uuid.uuid4())
    emp5_id = str(uuid.uuid4())
    
    employees = [
        {
            "id": emp1_id,
            "employee_code": "EMP-001",
            "full_name": "Sarah Mitchell",
            "email": "sarah.mitchell@company.com",
            "department": "Sales",
            "manager_id": emp4_id,
            "travel_grade": 5,
            "cost_center": "CC-SALES-001",
            "created_at": now,
            "updated_at": now
        },
        {
            "id": emp2_id,
            "employee_code": "EMP-002",
            "full_name": "Michael Chen",
            "email": "michael.chen@company.com",
            "department": "Engineering",
            "manager_id": emp5_id,
            "travel_grade": 6,
            "cost_center": "CC-ENG-001",
            "created_at": now,
            "updated_at": now
        },
        {
            "id": emp3_id,
            "employee_code": "EMP-003",
            "full_name": "Emily Rodriguez",
            "email": "emily.rodriguez@company.com",
            "department": "Marketing",
            "manager_id": emp4_id,
            "travel_grade": 4,
            "cost_center": "CC-MKT-001",
            "created_at": now,
            "updated_at": now
        },
        {
            "id": emp4_id,
            "employee_code": "EMP-004",
            "full_name": "David Thompson",
            "email": "david.thompson@company.com",
            "department": "Sales",
            "manager_id": None,
            "travel_grade": 8,
            "cost_center": "CC-SALES-001",
            "created_at": now,
            "updated_at": now
        },
        {
            "id": emp5_id,
            "employee_code": "EMP-005",
            "full_name": "Jennifer Lee",
            "email": "jennifer.lee@company.com",
            "department": "Engineering",
            "manager_id": None,
            "travel_grade": 9,
            "cost_center": "CC-ENG-001",
            "created_at": now,
            "updated_at": now
        }
    ]
    
    for emp in employees:
        store[_EMPLOYEES][emp["id"]] = emp
    
    # Create travel requests
    today = date.today()
    
    req1_id = str(uuid.uuid4())
    req2_id = str(uuid.uuid4())
    req3_id = str(uuid.uuid4())
    
    requests = [
        {
            "id": req1_id,
            "request_id": f"TR-{today.strftime('%Y%m%d')}-0001",
            "employee_id": emp1_id,
            "purpose_category": "client_meeting",
            "purpose_description": "Q4 sales review with Acme Corp",
            "business_justification": "Critical client relationship meeting to review Q4 performance and discuss contract renewal worth $2M annually",
            "cost_center": "CC-SALES-001",
            "hotel_tier": "standard",
            "location_preference": "Downtown near client office",
            "room_type": "single",
            "special_requests": "Early check-in requested",
            "status": "pending_approval",
            "compliance_status": "compliant",
            "estimated_total_cost": 2850.00,
            "version": 1,
            "created_at": now - timedelta(days=2),
            "updated_at": now - timedelta(days=1)
        },
        {
            "id": req2_id,
            "request_id": f"TR-{today.strftime('%Y%m%d')}-0002",
            "employee_id": emp2_id,
            "purpose_category": "conference",
            "purpose_description": "AWS re:Invent 2024 Conference",
            "business_justification": "Annual cloud computing conference with key technical sessions on new services we plan to adopt",
            "cost_center": "CC-ENG-001",
            "hotel_tier": "standard",
            "location_preference": "On the strip for convenience",
            "room_type": "single",
            "special_requests": None,
            "status": "draft",
            "compliance_status": None,
            "estimated_total_cost": None,
            "version": 1,
            "created_at": now - timedelta(days=1),
            "updated_at": now - timedelta(days=1)
        },
        {
            "id": req3_id,
            "request_id": f"TR-{today.strftime('%Y%m%d')}-0003",
            "employee_id": emp3_id,
            "purpose_category": "training",
            "purpose_description": "Digital Marketing Masterclass",
            "business_justification": "Professional development training on latest digital marketing trends and tools",
            "cost_center": "CC-MKT-001",
            "hotel_tier": "budget",
            "location_preference": None,
            "room_type": "single",
            "special_requests": "Vegetarian meals preference",
            "status": "approved",
            "compliance_status": "compliant",
            "estimated_total_cost": 1650.00,
            "version": 2,
            "created_at": now - timedelta(days=5),
            "updated_at": now - timedelta(days=3)
        }
    ]
    
    for req in requests:
        store[_TRAVEL_REQUESTS][req["id"]] = req
    
    # Create destinations
    dest1_id = str(uuid.uuid4())
    dest2_id = str(uuid.uuid4())
    dest3_id = str(uuid.uuid4())
    dest4_id = str(uuid.uuid4())
    
    destinations = [
        {
            "id": dest1_id,
            "travel_request_id": req1_id,
            "city": "New York",
            "country": "USA",
            "arrival_date": (today + timedelta(days=14)).isoformat(),
            "departure_date": (today + timedelta(days=16)).isoformat(),
            "sequence_order": 1,
            "is_international": False,
            "created_at": now - timedelta(days=2),
            "updated_at": now - timedelta(days=2)
        },
        {
            "id": dest2_id,
            "travel_request_id": req2_id,
            "city": "Las Vegas",
            "country": "USA",
            "arrival_date": (today + timedelta(days=30)).isoformat(),
            "departure_date": (today + timedelta(days=34)).isoformat(),
            "sequence_order": 1,
            "is_international": False,
            "created_at": now - timedelta(days=1),
            "updated_at": now - timedelta(days=1)
        },
        {
            "id": dest3_id,
            "travel_request_id": req3_id,
            "city": "Chicago",
            "country": "USA",
            "arrival_date": (today - timedelta(days=10)).isoformat(),
            "departure_date": (today - timedelta(days=8)).isoformat(),
            "sequence_order": 1,
            "is_international": False,
            "created_at": now - timedelta(days=5),
            "updated_at": now - timedelta(days=5)
        },
        {
            "id": dest4_id,
            "travel_request_id": req1_id,
            "city": "Boston",
            "country": "USA",
            "arrival_date": (today + timedelta(days=16)).isoformat(),
            "departure_date": (today + timedelta(days=18)).isoformat(),
            "sequence_order": 2,
            "is_international": False,
            "created_at": now - timedelta(days=2),
            "updated_at": now - timedelta(days=2)
        }
    ]
    
    for dest in destinations:
        store[_DESTINATIONS][dest["id"]] = dest
    
    # Create approvals
    approval1_id = str(uuid.uuid4())
    approval2_id = str(uuid.uuid4())
    approval3_id = str(uuid.uuid4())
    
    approvals = [
        {
            "id": approval1_id,
            "travel_request_id": req1_id,
            "approval_type": "manager",
            "approver_id": None,
            "status": "pending",
            "comments": None,
            "decided_at": None,
            "due_date": (today + timedelta(days=3)).isoformat(),
            "sequence_order": 1,
            "created_at": now - timedelta(days=1),
            "updated_at": now - timedelta(days=1)
        },
        {
            "id": approval2_id,
            "travel_request_id": req3_id,
            "approval_type": "manager",
            "approver_id": emp4_id,
            "status": "approved",
            "comments": "Approved for professional development",
            "decided_at": now - timedelta(days=3),
            "due_date": (today - timedelta(days=2)).isoformat(),
            "sequence_order": 1,
            "created_at": now - timedelta(days=4),
            "updated_at": now - timedelta(days=3)
        },
        {
            "id": approval3_id,
            "travel_request_id": req1_id,
            "approval_type": "finance",
            "approver_id": None,
            "status": "pending",
            "comments": None,
            "decided_at": None,
            "due_date": (today + timedelta(days=5)).isoformat(),
            "sequence_order": 2,
            "created_at": now - timedelta(days=1),
            "updated_at": now - timedelta(days=1)
        }
    ]
    
    for approval in approvals:
        store[_APPROVALS][approval["id"]] = approval