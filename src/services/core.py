import uuid
import zoneinfo
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    ConversionRequest, FavoriteRequest, FavoriteUpdate,
    MeetingRequest, MeetingUpdate, CalendarRequest, CalendarUpdate
)

# Collection constants
CONVERSIONS_COLLECTION = "conversions"
FAVORITES_COLLECTION = "favorites"
MEETINGS_COLLECTION = "meetings"
CALENDARS_COLLECTION = "calendars"

# Maximum limits
MAX_FAVORITES = 10
MAX_CONVERSION_HISTORY = 100

# Timezone conversion functions
def _convert_timezone(dt: datetime, from_tz: str, to_tz: str) -> datetime:
    """Convert datetime from one timezone to another."""
    try:
        from_zone = zoneinfo.ZoneInfo(from_tz)
        to_zone = zoneinfo.ZoneInfo(to_tz)
        
        # If datetime is naive, assume it's in the from_timezone
        if dt.tzinfo is None:
            localized_dt = dt.replace(tzinfo=from_zone)
        else:
            localized_dt = dt.astimezone(from_zone)
        
        return localized_dt.astimezone(to_zone)
    except Exception:
        # Fallback - return original datetime
        return dt

def _is_valid_timezone(tz_name: str) -> bool:
    """Check if timezone name is valid."""
    try:
        zoneinfo.ZoneInfo(tz_name)
        return True
    except Exception:
        return False

# Conversion CRUD operations
def create_conversion(store: dict[str, Any], data: ConversionRequest) -> dict:
    """Create a new timezone conversion."""
    if not _is_valid_timezone(data.from_timezone):
        raise ValueError(f"Invalid from_timezone: {data.from_timezone}")
    if not _is_valid_timezone(data.to_timezone):
        raise ValueError(f"Invalid to_timezone: {data.to_timezone}")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Perform timezone conversion
    converted_dt = _convert_timezone(data.datetime, data.from_timezone, data.to_timezone)
    
    record = {
        "id": record_id,
        "from_timezone": data.from_timezone,
        "to_timezone": data.to_timezone,
        "from_datetime": data.datetime,
        "to_datetime": converted_dt,
        "created_at": now
    }
    
    store[CONVERSIONS_COLLECTION][record_id] = record
    
    # Maintain history limit
    _cleanup_conversion_history(store)
    
    return record

def get_conversions(
    store: dict[str, Any],
    from_timezone: Optional[str] = None,
    to_timezone: Optional[str] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    """Get conversion history with filtering and pagination."""
    items = list(store[CONVERSIONS_COLLECTION].values())
    
    # Apply filters
    if from_timezone:
        items = [i for i in items if i.get("from_timezone") == from_timezone]
    if to_timezone:
        items = [i for i in items if i.get("to_timezone") == to_timezone]
    
    # Sort by created_at descending
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "conversions": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def _cleanup_conversion_history(store: dict[str, Any]) -> None:
    """Remove old conversions to maintain history limit."""
    conversions = list(store[CONVERSIONS_COLLECTION].values())
    if len(conversions) <= MAX_CONVERSION_HISTORY:
        return
    
    # Sort by created_at and keep only the newest MAX_CONVERSION_HISTORY
    conversions.sort(key=lambda x: x.get("created_at") or datetime.min, reverse=True)
    to_keep = conversions[:MAX_CONVERSION_HISTORY]
    
    # Rebuild the collection
    store[CONVERSIONS_COLLECTION] = {c["id"]: c for c in to_keep}

# Favorite CRUD operations
def create_favorite(store: dict[str, Any], data: FavoriteRequest) -> dict:
    """Create a new favorite timezone pair."""
    if not _is_valid_timezone(data.from_timezone):
        raise ValueError(f"Invalid from_timezone: {data.from_timezone}")
    if not _is_valid_timezone(data.to_timezone):
        raise ValueError(f"Invalid to_timezone: {data.to_timezone}")
    
    # Check for duplicate
    existing = [f for f in store[FAVORITES_COLLECTION].values() 
                if f["from_timezone"] == data.from_timezone and f["to_timezone"] == data.to_timezone]
    if existing:
        raise ValueError("Favorite with this timezone pair already exists")
    
    # Handle favorites limit
    _enforce_favorites_limit(store)
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # If this is the first favorite or is_primary is True, make it primary
    is_primary = data.is_primary or len(store[FAVORITES_COLLECTION]) == 0
    
    # If setting as primary, clear other primary flags
    if is_primary:
        _clear_primary_favorites(store)
    
    record = {
        "id": record_id,
        "label": data.label,
        "from_timezone": data.from_timezone,
        "to_timezone": data.to_timezone,
        "is_primary": is_primary,
        "usage_count": 0,
        "last_used": None,
        "created_at": now,
        "updated_at": now
    }
    
    store[FAVORITES_COLLECTION][record_id] = record
    return record

def get_favorites(store: dict[str, Any]) -> dict:
    """Get all favorite timezone pairs."""
    items = list(store[FAVORITES_COLLECTION].values())
    
    # Sort by usage_count desc, then last_used desc, then created_at desc
    def sort_key(item):
        return (
            item.get("usage_count", 0),
            item.get("last_used") or datetime.min,
            item.get("created_at") or datetime.min
        )
    
    items.sort(key=sort_key, reverse=True)
    
    return {"favorites": items}

def update_favorite(store: dict[str, Any], favorite_id: str, data: FavoriteRequest) -> Optional[dict]:
    """Update a favorite timezone pair."""
    record = store[FAVORITES_COLLECTION].get(favorite_id)
    if not record:
        return None
    
    # Validate timezones if provided
    if hasattr(data, 'from_timezone') and data.from_timezone and not _is_valid_timezone(data.from_timezone):
        raise ValueError(f"Invalid from_timezone: {data.from_timezone}")
    if hasattr(data, 'to_timezone') and data.to_timezone and not _is_valid_timezone(data.to_timezone):
        raise ValueError(f"Invalid to_timezone: {data.to_timezone}")
    
    # Update fields
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    # Handle primary flag
    if data.is_primary:
        _clear_primary_favorites(store, exclude_id=favorite_id)
    
    record["updated_at"] = datetime.utcnow()
    
    # Increment usage count and update last_used
    record["usage_count"] = record.get("usage_count", 0) + 1
    record["last_used"] = datetime.utcnow()
    
    return record

def delete_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    """Delete a favorite timezone pair."""
    if favorite_id not in store[FAVORITES_COLLECTION]:
        return False
    
    record = store[FAVORITES_COLLECTION][favorite_id]
    was_primary = record.get("is_primary", False)
    
    del store[FAVORITES_COLLECTION][favorite_id]
    
    # If we deleted the primary favorite, make another one primary
    if was_primary and store[FAVORITES_COLLECTION]:
        favorites = list(store[FAVORITES_COLLECTION].values())
        favorites.sort(key=lambda f: f.get("usage_count", 0), reverse=True)
        favorites[0]["is_primary"] = True
        favorites[0]["updated_at"] = datetime.utcnow()
    
    return True

def _enforce_favorites_limit(store: dict[str, Any]) -> None:
    """Enforce maximum favorites limit by removing oldest by usage."""
    favorites = list(store[FAVORITES_COLLECTION].values())
    if len(favorites) < MAX_FAVORITES:
        return
    
    # Sort by usage_count asc, then created_at asc (oldest first)
    favorites.sort(key=lambda f: (f.get("usage_count", 0), f.get("created_at", datetime.min)))
    
    # Remove the oldest/least used
    to_remove = favorites[0]
    del store[FAVORITES_COLLECTION][to_remove["id"]]

def _clear_primary_favorites(store: dict[str, Any], exclude_id: Optional[str] = None) -> None:
    """Clear primary flag from all favorites except the excluded one."""
    for fav_id, favorite in store[FAVORITES_COLLECTION].items():
        if fav_id != exclude_id and favorite.get("is_primary"):
            favorite["is_primary"] = False
            favorite["updated_at"] = datetime.utcnow()

# Meeting CRUD operations
def create_meeting(store: dict[str, Any], data: MeetingRequest) -> dict:
    """Create a new meeting."""
    if not _is_valid_timezone(data.timezone):
        raise ValueError(f"Invalid timezone: {data.timezone}")
    
    if data.end_time <= data.start_time:
        raise ValueError("End time must be after start time")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "title": data.title,
        "description": data.description,
        "start_time": data.start_time,
        "end_time": data.end_time,
        "timezone": data.timezone,
        "participant_emails": data.participant_emails or [],
        "location": data.location,
        "status": "scheduled",
        "calendar_event_id": None,
        "created_at": now,
        "updated_at": now
    }
    
    store[MEETINGS_COLLECTION][record_id] = record
    return record

def get_meetings(
    store: dict[str, Any],
    status: Optional[str] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    """Get meetings with filtering and pagination."""
    items = list(store[MEETINGS_COLLECTION].values())
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if start_date:
        items = [i for i in items if i.get("start_time") and i["start_time"].date() >= start_date]
    
    if end_date:
        items = [i for i in items if i.get("start_time") and i["start_time"].date() <= end_date]
    
    # Sort by start_time ascending
    items.sort(key=lambda i: i.get("start_time") or datetime.min)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "meetings": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_meeting(store: dict[str, Any], meeting_id: str) -> Optional[dict]:
    """Get a meeting by ID."""
    return store[MEETINGS_COLLECTION].get(meeting_id)

def update_meeting(store: dict[str, Any], meeting_id: str, data: MeetingRequest) -> Optional[dict]:
    """Update a meeting."""
    record = store[MEETINGS_COLLECTION].get(meeting_id)
    if not record:
        return None
    
    if hasattr(data, 'timezone') and data.timezone and not _is_valid_timezone(data.timezone):
        raise ValueError(f"Invalid timezone: {data.timezone}")
    
    # Update fields
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    # Validate time range if both times are present
    if "start_time" in record and "end_time" in record and record["end_time"] <= record["start_time"]:
        raise ValueError("End time must be after start time")
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_meeting(store: dict[str, Any], meeting_id: str) -> bool:
    """Delete a meeting."""
    if meeting_id not in store[MEETINGS_COLLECTION]:
        return False
    
    del store[MEETINGS_COLLECTION][meeting_id]
    return True

# Calendar CRUD operations
def create_calendar(store: dict[str, Any], data: CalendarRequest) -> dict:
    """Create a new calendar connection."""
    # Check for duplicate external_id + provider combination
    existing = [c for c in store[CALENDARS_COLLECTION].values() 
                if c["provider"] == data.provider and c["external_id"] == data.external_id]
    if existing:
        raise ValueError("Calendar with this provider and external_id already exists")
    
    if data.timezone and not _is_valid_timezone(data.timezone):
        raise ValueError(f"Invalid timezone: {data.timezone}")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "provider": data.provider,
        "external_id": data.external_id,
        "name": data.name,
        "timezone": data.timezone,
        "sync_enabled": data.sync_enabled,
        "color": data.color,
        "last_sync": None,
        "sync_status": "pending",
        "created_at": now,
        "updated_at": now
    }
    
    store[CALENDARS_COLLECTION][record_id] = record
    return record

def get_calendars(store: dict[str, Any]) -> dict:
    """Get all connected calendars."""
    items = list(store[CALENDARS_COLLECTION].values())
    
    # Sort by created_at descending
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    return {"calendars": items}

def update_calendar(store: dict[str, Any], calendar_id: str, data: CalendarRequest) -> Optional[dict]:
    """Update a calendar."""
    record = store[CALENDARS_COLLECTION].get(calendar_id)
    if not record:
        return None
    
    if hasattr(data, 'timezone') and data.timezone and not _is_valid_timezone(data.timezone):
        raise ValueError(f"Invalid timezone: {data.timezone}")
    
    # Update fields
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_calendar(store: dict[str, Any], calendar_id: str) -> bool:
    """Delete a calendar connection."""
    if calendar_id not in store[CALENDARS_COLLECTION]:
        return False
    
    del store[CALENDARS_COLLECTION][calendar_id]
    return True

# Timezone operations
def get_timezones(search: Optional[str] = None, region: Optional[str] = None) -> dict:
    """Get available timezones."""
    # Get all IANA timezones
    all_timezones = list(zoneinfo.available_timezones())
    
    timezones = []
    for tz_name in sorted(all_timezones):
        try:
            zone = zoneinfo.ZoneInfo(tz_name)
            now = datetime.now(zone)
            
            # Split timezone name into region and city
            parts = tz_name.split('/')
            region_name = parts[0] if parts else "Other"
            display_name = tz_name.replace('_', ' ')
            
            # Apply filters
            if search and search.lower() not in display_name.lower():
                continue
            
            if region and region.lower() != region_name.lower():
                continue
            
            tz_data = {
                "id": tz_name,
                "name": display_name,
                "region": region_name,
                "offset": now.strftime("%z"),
                "dst_active": bool(now.dst())
            }
            
            timezones.append(tz_data)
            
        except Exception:
            # Skip invalid timezones
            continue
    
    return {"timezones": timezones}

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed conversions
    if not store[CONVERSIONS_COLLECTION]:
        base_time = datetime.utcnow()
        
        # Create sample conversions
        conversions = [
            {
                "from_timezone": "America/New_York",
                "to_timezone": "Europe/London",
                "datetime": base_time - timedelta(hours=2)
            },
            {
                "from_timezone": "America/Los_Angeles", 
                "to_timezone": "Asia/Tokyo",
                "datetime": base_time - timedelta(hours=5)
            },
            {
                "from_timezone": "Europe/Paris",
                "to_timezone": "Australia/Sydney", 
                "datetime": base_time - timedelta(hours=1)
            }
        ]
        
        for conv_data in conversions:
            req = ConversionRequest(**conv_data)
            create_conversion(store, req)
    
    # Seed favorites
    if not store[FAVORITES_COLLECTION]:
        favorites = [
            {
                "label": "Work Hours (NY to London)",
                "from_timezone": "America/New_York",
                "to_timezone": "Europe/London",
                "is_primary": True
            },
            {
                "label": "West Coast to Japan",
                "from_timezone": "America/Los_Angeles",
                "to_timezone": "Asia/Tokyo", 
                "is_primary": False
            },
            {
                "label": "European Business Hours",
                "from_timezone": "Europe/Paris",
                "to_timezone": "Europe/Berlin",
                "is_primary": False
            }
        ]
        
        for fav_data in favorites:
            req = FavoriteRequest(**fav_data)
            create_favorite(store, req)
    
    # Seed meetings
    if not store[MEETINGS_COLLECTION]:
        now = datetime.utcnow()
        meetings = [
            {
                "title": "Weekly Team Standup",
                "description": "Regular team synchronization meeting",
                "start_time": now + timedelta(days=1, hours=2),
                "end_time": now + timedelta(days=1, hours=3),
                "timezone": "America/New_York",
                "participant_emails": ["alice@company.com", "bob@company.com"],
                "location": "Conference Room A"
            },
            {
                "title": "Product Review",
                "description": "Monthly product roadmap review",
                "start_time": now + timedelta(days=7, hours=4),
                "end_time": now + timedelta(days=7, hours=6),
                "timezone": "Europe/London",
                "participant_emails": ["product@company.com", "engineering@company.com"],
                "location": "Virtual"
            },
            {
                "title": "Client Presentation",
                "description": "Q4 results presentation for key client",
                "start_time": now + timedelta(days=3, hours=6),
                "end_time": now + timedelta(days=3, hours=7),
                "timezone": "America/Los_Angeles",
                "participant_emails": ["sales@company.com", "client@external.com"],
                "location": "Client Office"
            }
        ]
        
        for meeting_data in meetings:
            req = MeetingRequest(**meeting_data)
            create_meeting(store, req)
    
    # Seed calendars
    if not store[CALENDARS_COLLECTION]:
        calendars = [
            {
                "provider": "google",
                "external_id": "primary",
                "name": "Primary Calendar",
                "timezone": "America/New_York",
                "sync_enabled": True,
                "color": "#1f87d7"
            },
            {
                "provider": "outlook",
                "external_id": "work-calendar-123",
                "name": "Work Calendar",
                "timezone": "Europe/London", 
                "sync_enabled": True,
                "color": "#e74c3c"
            },
            {
                "provider": "google",
                "external_id": "personal-456",
                "name": "Personal Events",
                "timezone": "America/Los_Angeles",
                "sync_enabled": False,
                "color": "#27ae60"
            }
        ]
        
        for cal_data in calendars:
            req = CalendarRequest(**cal_data)
            create_calendar(store, req)