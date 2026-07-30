import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import StudentProfileCreate, StudentProfileUpdate

_COLLECTION = "student_profiles"


def create_student_profile(store: dict[str, Any], data: StudentProfileCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "submitted_at": now,
        "confirmation_message": "Your registration has been submitted successfully"
    }
    store[_COLLECTION][record_id] = record
    return record


def get_student_profile(store: dict[str, Any], profile_id: str) -> Optional[dict]:
    return store[_COLLECTION].get(profile_id)


def update_student_profile(store: dict[str, Any], profile_id: str, data: StudentProfileUpdate) -> Optional[dict]:
    record = store[_COLLECTION].get(profile_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    # Ensure id and submitted_at are immutable
    update_data.pop('id', None)
    update_data.pop('submitted_at', None)
    
    for field, value in update_data.items():
        record[field] = value
    
    return record


def delete_student_profile(store: dict[str, Any], profile_id: str) -> bool:
    if profile_id not in store[_COLLECTION]:
        return False
    del store[_COLLECTION][profile_id]
    return True


def get_student_profiles(
    store: dict[str, Any],
    search: Optional[str] = None,
    city: Optional[str] = None,
    state_province: Optional[str] = None,
    sort_by: str = "submitted_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_COLLECTION].values())
    
    # Search by full_name or email (case-insensitive contains)
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("full_name", "")).lower()
            or search_lower in str(i.get("email", "")).lower()
        ]
    
    # Filter by city (exact match)
    if city:
        items = [i for i in items if i.get("city") == city]
    
    # Filter by state_province (exact match)
    if state_province:
        items = [i for i in items if i.get("state_province") == state_province]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, datetime):
            return val
        if isinstance(val, date):
            return val
        return str(val).lower()
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


def get_registration_stats(store: dict[str, Any]) -> dict:
    items = list(store[_COLLECTION].values())
    total = len(items)
    
    today = date.today()
    start_of_week = today - timedelta(days=today.weekday())
    start_of_month = today.replace(day=1)
    
    registrations_today = 0
    registrations_this_week = 0
    registrations_this_month = 0
    city_counts: dict[str, int] = {}
    state_counts: dict[str, int] = {}
    
    for item in items:
        submitted_at = item.get("submitted_at")
        if submitted_at:
            if isinstance(submitted_at, datetime):
                submitted_date = submitted_at.date()
            else:
                submitted_date = submitted_at
            
            if submitted_date == today:
                registrations_today += 1
            if submitted_date >= start_of_week:
                registrations_this_week += 1
            if submitted_date >= start_of_month:
                registrations_this_month += 1
        
        # Count cities
        city = item.get("city")
        if city:
            city_counts[city] = city_counts.get(city, 0) + 1
        
        # Count states
        state = item.get("state_province")
        if state:
            state_counts[state] = state_counts.get(state, 0) + 1
    
    # Get top 5 cities
    sorted_cities = sorted(city_counts.items(), key=lambda x: x[1], reverse=True)[:5]
    top_cities = [{"city": c, "count": cnt} for c, cnt in sorted_cities]
    
    # Get top 5 states
    sorted_states = sorted(state_counts.items(), key=lambda x: x[1], reverse=True)[:5]
    top_states = [{"state_province": s, "count": cnt} for s, cnt in sorted_states]
    
    return {
        "total_registrations": total,
        "registrations_today": registrations_today,
        "registrations_this_week": registrations_this_week,
        "registrations_this_month": registrations_this_month,
        "top_cities": top_cities,
        "top_states": top_states
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store.get(_COLLECTION):
        return  # Already seeded
    
    sample_profiles = [
        StudentProfileCreate(
            full_name="Emily Johnson",
            email="emily.johnson@university.edu",
            phone="+1-555-123-4567",
            date_of_birth=date(2002, 3, 15),
            street_address="123 Oak Street, Apt 4B",
            city="Boston",
            state_province="Massachusetts",
            postal_code="02108"
        ),
        StudentProfileCreate(
            full_name="Michael Chen",
            email="michael.chen@college.edu",
            phone="+1-555-234-5678",
            date_of_birth=date(2001, 7, 22),
            street_address="456 Maple Avenue",
            city="San Francisco",
            state_province="California",
            postal_code="94102"
        ),
        StudentProfileCreate(
            full_name="Sarah Williams",
            email="sarah.williams@school.edu",
            phone="+1-555-345-6789",
            date_of_birth=date(2003, 1, 8),
            street_address="789 Pine Road",
            city="Chicago",
            state_province="Illinois",
            postal_code="60601"
        ),
        StudentProfileCreate(
            full_name="David Martinez",
            email="david.martinez@academy.edu",
            phone="+1-555-456-7890",
            date_of_birth=date(2002, 11, 30),
            street_address="321 Elm Boulevard",
            city="Austin",
            state_province="Texas",
            postal_code="78701"
        ),
        StudentProfileCreate(
            full_name="Jessica Brown",
            email="jessica.brown@institute.edu",
            phone="+1-555-567-8901",
            date_of_birth=date(2001, 5, 17),
            street_address="654 Cedar Lane",
            city="Seattle",
            state_province="Washington",
            postal_code="98101"
        )
    ]
    
    for profile in sample_profiles:
        create_student_profile(store, profile)