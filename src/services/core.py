import uuid
from datetime import datetime, timedelta
from typing import Any, Optional
from fastapi import HTTPException
from src.schemas import WebinarRequest, WebinarUpdate, RegistrationRequest
from src.database import get_store

WEBINARS_COLLECTION = "webinars"
REGISTRATIONS_COLLECTION = "registrations"

# Webinar functions
def create_webinar(store: dict[str, Any], data: WebinarRequest) -> dict:
    # Validate scheduled_at is in the future
    if data.scheduled_at <= datetime.utcnow():
        raise HTTPException(status_code=422, detail="Scheduled time must be in the future")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "registration_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[WEBINARS_COLLECTION][record_id] = record
    return record

def get_webinar(store: dict[str, Any], webinar_id: str) -> Optional[dict]:
    webinar = store[WEBINARS_COLLECTION].get(webinar_id)
    if webinar:
        # Calculate registration count
        webinar = webinar.copy()
        webinar["registration_count"] = _count_registrations_for_webinar(store, webinar_id)
    return webinar

def get_webinars(store: dict[str, Any], status: str = None, search: str = None,
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[WEBINARS_COLLECTION].values())
    
    # Add registration counts
    for item in items:
        item["registration_count"] = _count_registrations_for_webinar(store, item["id"])
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Search title and description
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in str(i.get("title", "")).lower() or 
                search_lower in str(i.get("description", "")).lower()]
    
    # Sort by scheduled_at desc
    items.sort(key=lambda i: i.get("scheduled_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "webinars": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_webinar(store: dict[str, Any], webinar_id: str, data: WebinarRequest) -> Optional[dict]:
    record = store[WEBINARS_COLLECTION].get(webinar_id)
    if not record:
        return None
    
    # Validate scheduled_at changes for draft/scheduled status only
    if data.scheduled_at != record["scheduled_at"]:
        if record["status"] not in ["draft", "scheduled"]:
            raise HTTPException(status_code=422, detail="Cannot change schedule for live, completed, or cancelled webinars")
        if data.scheduled_at <= datetime.utcnow():
            raise HTTPException(status_code=422, detail="Scheduled time must be in the future")
    
    # Update fields
    update_data = data.model_dump()
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["registration_count"] = _count_registrations_for_webinar(store, webinar_id)
    
    return record

def delete_webinar(store: dict[str, Any], webinar_id: str) -> bool:
    if webinar_id not in store[WEBINARS_COLLECTION]:
        return False
    
    # Delete all registrations for this webinar
    registrations_to_delete = [
        reg_id for reg_id, reg in store[REGISTRATIONS_COLLECTION].items()
        if reg.get("webinar_id") == webinar_id
    ]
    for reg_id in registrations_to_delete:
        del store[REGISTRATIONS_COLLECTION][reg_id]
    
    # Delete webinar
    del store[WEBINARS_COLLECTION][webinar_id]
    return True

# Registration functions
def create_registration(store: dict[str, Any], data: RegistrationRequest, 
                       ip_address: str, user_agent: str) -> dict:
    # Validate webinar exists
    webinar = store[WEBINARS_COLLECTION].get(data.webinar_id)
    if not webinar:
        raise HTTPException(status_code=404, detail="Webinar not found")
    
    # Prevent registration for completed/cancelled webinars
    if webinar["status"] in ["completed", "cancelled"]:
        raise HTTPException(status_code=422, detail="Cannot register for completed or cancelled webinars")
    
    # Check email uniqueness per webinar
    for registration in store[REGISTRATIONS_COLLECTION].values():
        if (registration["webinar_id"] == data.webinar_id and 
            registration["email"] == data.email):
            raise HTTPException(status_code=422, detail="Email already registered for this webinar")
    
    # Check max attendees limit
    if webinar.get("max_attendees"):
        current_count = _count_registrations_for_webinar(store, data.webinar_id)
        if current_count >= webinar["max_attendees"]:
            raise HTTPException(status_code=422, detail="Maximum attendees limit reached")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "ip_address": ip_address,
        "user_agent": user_agent,
        "created_at": now,
    }
    store[REGISTRATIONS_COLLECTION][record_id] = record
    return record

def get_registration(store: dict[str, Any], registration_id: str) -> Optional[dict]:
    return store[REGISTRATIONS_COLLECTION].get(registration_id)

def get_registrations(store: dict[str, Any], webinar_id: str = None, email: str = None,
                     language: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[REGISTRATIONS_COLLECTION].values())
    
    # Filter by webinar_id
    if webinar_id:
        items = [i for i in items if i.get("webinar_id") == webinar_id]
    
    # Filter by email
    if email:
        items = [i for i in items if i.get("email") == email]
    
    # Filter by language
    if language:
        items = [i for i in items if i.get("language") == language]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "registrations": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def delete_registration(store: dict[str, Any], registration_id: str) -> bool:
    if registration_id not in store[REGISTRATIONS_COLLECTION]:
        return False
    del store[REGISTRATIONS_COLLECTION][registration_id]
    return True

# Dashboard stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    webinars = list(store[WEBINARS_COLLECTION].values())
    registrations = list(store[REGISTRATIONS_COLLECTION].values())
    
    total_webinars = len(webinars)
    total_registrations = len(registrations)
    
    # Count upcoming webinars (scheduled or live)
    now = datetime.utcnow()
    upcoming_webinars = sum(
        1 for w in webinars 
        if w.get("status") in ["scheduled", "live"] and 
           w.get("scheduled_at") and w["scheduled_at"] > now
    )
    
    # Get recent registrations (last 5)
    recent_registrations = sorted(
        registrations,
        key=lambda r: r.get("created_at") or datetime.min,
        reverse=True
    )[:5]
    
    return {
        "total_webinars": total_webinars,
        "total_registrations": total_registrations,
        "upcoming_webinars": upcoming_webinars,
        "recent_registrations": recent_registrations
    }

# Helper functions
def _count_registrations_for_webinar(store: dict[str, Any], webinar_id: str) -> int:
    return sum(
        1 for reg in store[REGISTRATIONS_COLLECTION].values()
        if reg.get("webinar_id") == webinar_id
    )

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[WEBINARS_COLLECTION]:
        return  # Already seeded
    
    now = datetime.utcnow()
    
    # Create sample webinars
    webinars_data = [
        {
            "title": "Introduction to Cloud Computing",
            "description": "Learn the fundamentals of cloud computing, including key concepts, service models, and deployment strategies for modern applications.",
            "scheduled_at": now + timedelta(days=7),
            "duration_minutes": 60,
            "max_attendees": 100,
            "status": "scheduled"
        },
        {
            "title": "Advanced Python Programming",
            "description": "Deep dive into advanced Python concepts including decorators, metaclasses, async programming, and performance optimization techniques.",
            "scheduled_at": now + timedelta(days=14),
            "duration_minutes": 90,
            "max_attendees": 50,
            "status": "scheduled"
        },
        {
            "title": "DevOps Best Practices",
            "description": "Explore modern DevOps practices, CI/CD pipelines, infrastructure as code, monitoring, and automation strategies for enterprise environments.",
            "scheduled_at": now + timedelta(days=21),
            "duration_minutes": 75,
            "max_attendees": 200,
            "status": "draft"
        },
        {
            "title": "Machine Learning Fundamentals",
            "description": "Comprehensive introduction to machine learning algorithms, data preprocessing, model evaluation, and practical implementation using Python.",
            "scheduled_at": now - timedelta(days=7),
            "duration_minutes": 120,
            "max_attendees": 150,
            "status": "completed"
        }
    ]
    
    webinar_ids = []
    for webinar_data in webinars_data:
        webinar_id = str(uuid.uuid4())
        webinar = {
            "id": webinar_id,
            **webinar_data,
            "registration_count": 0,
            "created_at": now,
            "updated_at": now,
        }
        store[WEBINARS_COLLECTION][webinar_id] = webinar
        webinar_ids.append(webinar_id)
    
    # Create sample registrations
    registrations_data = [
        {
            "webinar_id": webinar_ids[0],
            "email": "alice.johnson@techcorp.com",
            "first_name": "Alice",
            "last_name": "Johnson",
            "company": "TechCorp Solutions",
            "phone": "+1234567890",
            "language": "en",
            "utm_source": "google",
            "utm_medium": "cpc",
            "utm_campaign": "cloud_webinar_2024"
        },
        {
            "webinar_id": webinar_ids[0],
            "email": "bob.smith@innovation.io",
            "first_name": "Bob",
            "last_name": "Smith",
            "company": "Innovation Labs",
            "language": "en",
            "utm_source": "linkedin",
            "utm_medium": "social"
        },
        {
            "webinar_id": webinar_ids[1],
            "email": "maria.garcia@datatech.es",
            "first_name": "Maria",
            "last_name": "Garcia",
            "company": "DataTech España",
            "phone": "+34612345678",
            "language": "es",
            "utm_source": "email",
            "utm_medium": "newsletter"
        },
        {
            "webinar_id": webinar_ids[3],
            "email": "david.wilson@airesearch.com",
            "first_name": "David",
            "last_name": "Wilson",
            "company": "AI Research Institute",
            "language": "en",
            "utm_source": "referral",
            "utm_medium": "partner"
        },
        {
            "webinar_id": webinar_ids[3],
            "email": "sophie.martin@univ-paris.fr",
            "first_name": "Sophie",
            "last_name": "Martin",
            "company": "Université de Paris",
            "language": "fr",
            "utm_source": "academic",
            "utm_medium": "education"
        }
    ]
    
    for reg_data in registrations_data:
        registration_id = str(uuid.uuid4())
        registration = {
            "id": registration_id,
            **reg_data,
            "ip_address": "192.168.1.100",
            "user_agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            "created_at": now - timedelta(days=3, hours=registration_id.__hash__() % 72),
        }
        store[REGISTRATIONS_COLLECTION][registration_id] = registration