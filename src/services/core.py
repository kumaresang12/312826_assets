import uuid
import re
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from src.schemas import ContentSectionRequest, LeadRequest, LeadUpdateRequest
from src.database import get_store

_CONTENT_COLLECTION = "content_sections"
_LEAD_COLLECTION = "leads"
_PAGE_VIEW_COLLECTION = "page_views"

# Content Section Services
def create_content_section(store: dict[str, Any], data: ContentSectionRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_CONTENT_COLLECTION][record_id] = record
    return record

def get_content_sections(store: dict[str, Any], section_type: Optional[str] = None, published: Optional[bool] = None) -> List[dict]:
    items = list(store[_CONTENT_COLLECTION].values())
    
    # Filter by section_type
    if section_type:
        items = [i for i in items if i.get("section_type") == section_type]
    
    # Filter by published status
    if published is not None:
        items = [i for i in items if i.get("published") == published]
    
    # Sort by display_order ASC by default
    items.sort(key=lambda i: i.get("display_order", 0))
    return items

def get_content_section(store: dict[str, Any], section_id: str) -> Optional[dict]:
    return store[_CONTENT_COLLECTION].get(section_id)

def update_content_section(store: dict[str, Any], section_id: str, data: ContentSectionRequest) -> Optional[dict]:
    record = store[_CONTENT_COLLECTION].get(section_id)
    if not record:
        return None
    
    # Update all fields from the request
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_content_section(store: dict[str, Any], section_id: str) -> bool:
    if section_id not in store[_CONTENT_COLLECTION]:
        return False
    del store[_CONTENT_COLLECTION][section_id]
    return True

# Lead Services
def create_lead(store: dict[str, Any], data: LeadRequest) -> dict:
    # Check for email uniqueness
    existing_leads = list(store[_LEAD_COLLECTION].values())
    for lead in existing_leads:
        if lead.get("email", "").lower() == data.email.lower():
            from fastapi import HTTPException
            raise HTTPException(status_code=400, detail="Email already exists")
    
    # Validate email format
    email_pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    if not re.match(email_pattern, data.email):
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail="Invalid email format")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "new",  # Default status
        "notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_LEAD_COLLECTION][record_id] = record
    return record

def get_leads(
    store: dict[str, Any],
    status: Optional[str] = None,
    source: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_LEAD_COLLECTION].values())
    
    # Search across email, first_name, last_name, company
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if (
                search_lower in str(i.get("email", "")).lower() or
                search_lower in str(i.get("first_name", "")).lower() or
                search_lower in str(i.get("last_name", "")).lower() or
                search_lower in str(i.get("company", "")).lower()
            )
        ]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by source
    if source:
        items = [i for i in items if i.get("source") == source]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "leads": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_lead(store: dict[str, Any], lead_id: str) -> Optional[dict]:
    return store[_LEAD_COLLECTION].get(lead_id)

def update_lead(store: dict[str, Any], lead_id: str, data: LeadUpdateRequest) -> Optional[dict]:
    record = store[_LEAD_COLLECTION].get(lead_id)
    if not record:
        return None
    
    # Update only provided fields
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_lead(store: dict[str, Any], lead_id: str) -> bool:
    if lead_id not in store[_LEAD_COLLECTION]:
        return False
    del store[_LEAD_COLLECTION][lead_id]
    return True

# Analytics Services
def get_analytics_dashboard(
    store: dict[str, Any],
    date_from: Optional[date] = None,
    date_to: Optional[date] = None
) -> dict:
    today = date.today()
    
    # Default to last 30 days if no date filters provided
    if not date_from:
        date_from = today - timedelta(days=30)
    if not date_to:
        date_to = today
    
    # Get leads within date range
    leads = list(store[_LEAD_COLLECTION].values())
    filtered_leads = []
    for lead in leads:
        lead_date = lead.get("created_at")
        if lead_date and isinstance(lead_date, datetime):
            if date_from <= lead_date.date() <= date_to:
                filtered_leads.append(lead)
    
    total_leads = len(filtered_leads)
    
    # Calculate conversion rate
    converted_leads = [l for l in filtered_leads if l.get("status") == "converted"]
    conversion_rate = (len(converted_leads) / total_leads * 100) if total_leads > 0 else 0.0
    
    # Top sources
    source_counts = {}
    for lead in filtered_leads:
        source = lead.get("source", "unknown")
        source_counts[source] = source_counts.get(source, 0) + 1
    
    top_sources = [
        {"source": source, "count": count}
        for source, count in sorted(source_counts.items(), key=lambda x: x[1], reverse=True)
    ]
    
    # Get page views within date range
    page_views = list(store[_PAGE_VIEW_COLLECTION].values())
    filtered_page_views = []
    for pv in page_views:
        pv_date = pv.get("date")
        if pv_date and isinstance(pv_date, date):
            if date_from <= pv_date <= date_to:
                filtered_page_views.append(pv)
    
    total_page_views = sum(pv.get("views", 0) for pv in filtered_page_views)
    
    # Mock bounce rate and session duration
    bounce_rate = 35.5  # Mock percentage
    avg_session_duration = 180  # Mock seconds
    
    return {
        "total_leads": total_leads,
        "conversion_rate": round(conversion_rate, 2),
        "top_sources": top_sources,
        "page_views": total_page_views,
        "bounce_rate": bounce_rate,
        "avg_session_duration": avg_session_duration
    }

def get_page_views(
    store: dict[str, Any],
    page_path: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None
) -> List[dict]:
    page_views = list(store[_PAGE_VIEW_COLLECTION].values())
    
    # Filter by page_path
    if page_path:
        page_views = [pv for pv in page_views if pv.get("page_path") == page_path]
    
    # Filter by date range
    if date_from or date_to:
        filtered_views = []
        for pv in page_views:
            pv_date = pv.get("date")
            if isinstance(pv_date, date):
                if date_from and pv_date < date_from:
                    continue
                if date_to and pv_date > date_to:
                    continue
                filtered_views.append(pv)
        page_views = filtered_views
    
    return page_views

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed content sections
    if not store[_CONTENT_COLLECTION]:
        from src.schemas import ContentSectionRequest
        
        hero_data = ContentSectionRequest(
            section_type="hero",
            title="Launch Your Next Big Idea",
            subtitle="Transform your product vision into reality with our comprehensive launch platform",
            content="Get everything you need to successfully launch your product - from landing pages to lead capture, all in one powerful platform.",
            image_url="https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800",
            cta_text="Get Started Now",
            cta_url="/signup",
            display_order=1,
            published=True
        )
        create_content_section(store, hero_data)
        
        features_data = ContentSectionRequest(
            section_type="features",
            title="Everything You Need to Launch",
            subtitle="Powerful features designed for modern product teams",
            content="Built-in analytics, customizable templates, lead management, and seamless integrations with your favorite tools.",
            display_order=2,
            published=True
        )
        create_content_section(store, features_data)
        
        testimonials_data = ContentSectionRequest(
            section_type="testimonials",
            title="Trusted by Growing Companies",
            content="\"This platform helped us launch our product 50% faster than our previous launches. The analytics insights were game-changing.\" - Sarah Johnson, Product Manager",
            display_order=3,
            published=True
        )
        create_content_section(store, testimonials_data)
        
        cta_data = ContentSectionRequest(
            section_type="cta",
            title="Ready to Launch?",
            subtitle="Join thousands of successful product launches",
            content="Start your free trial today and see why product teams choose our platform for their most important launches.",
            cta_text="Start Free Trial",
            cta_url="/trial",
            display_order=4,
            published=True
        )
        create_content_section(store, cta_data)
    
    # Seed leads
    if not store[_LEAD_COLLECTION]:
        from src.schemas import LeadRequest
        
        leads_data = [
            LeadRequest(
                email="alex.chen@techstartup.com",
                first_name="Alex",
                last_name="Chen",
                company="Tech Startup Inc",
                phone="+1-555-0123",
                source="hero_cta",
                utm_campaign="product_launch_2024",
                utm_source="google",
                utm_medium="cpc"
            ),
            LeadRequest(
                email="maria.garcia@innovate.co",
                first_name="Maria",
                last_name="Garcia",
                company="Innovate Co",
                source="features_cta",
                utm_campaign="feature_announcement",
                utm_source="linkedin",
                utm_medium="social"
            ),
            LeadRequest(
                email="david.smith@enterprise.com",
                first_name="David",
                last_name="Smith",
                company="Enterprise Solutions",
                phone="+1-555-0456",
                source="footer_signup",
                utm_source="direct"
            ),
            LeadRequest(
                email="sarah.wilson@growth.io",
                first_name="Sarah",
                last_name="Wilson",
                company="Growth.io",
                source="social_share",
                utm_campaign="viral_campaign",
                utm_source="twitter",
                utm_medium="social"
            )
        ]
        
        for lead_data in leads_data:
            create_lead(store, lead_data)
    
    # Seed page views
    if not store[_PAGE_VIEW_COLLECTION]:
        today = date.today()
        
        page_views_data = [
            {
                "id": str(uuid.uuid4()),
                "page_path": "/",
                "views": 1250,
                "unique_visitors": 980,
                "date": today - timedelta(days=1),
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow()
            },
            {
                "id": str(uuid.uuid4()),
                "page_path": "/features",
                "views": 650,
                "unique_visitors": 520,
                "date": today - timedelta(days=1),
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow()
            },
            {
                "id": str(uuid.uuid4()),
                "page_path": "/pricing",
                "views": 340,
                "unique_visitors": 285,
                "date": today - timedelta(days=1),
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow()
            },
            {
                "id": str(uuid.uuid4()),
                "page_path": "/",
                "views": 1180,
                "unique_visitors": 945,
                "date": today - timedelta(days=2),
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow()
            },
            {
                "id": str(uuid.uuid4()),
                "page_path": "/features",
                "views": 580,
                "unique_visitors": 465,
                "date": today - timedelta(days=2),
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow()
            }
        ]
        
        for pv_data in page_views_data:
            store[_PAGE_VIEW_COLLECTION][pv_data["id"]] = pv_data