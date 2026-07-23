from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, HTTPException, status, Depends, Query

from src.schemas.calendar import CalendarEventCreate, CalendarEventUpdate, CalendarEventResponse, EventType
from src.store import store, generate_id
from src.auth import get_current_user, require_roles

router = APIRouter()


@router.get("/events", response_model=List[CalendarEventResponse])
async def list_events(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    event_type: Optional[EventType] = None,
    class_id: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """List calendar events."""
    events = list(store["calendar_events"].values())
    
    if start_date:
        events = [e for e in events if e["end_date"] >= start_date]
    if end_date:
        events = [e for e in events if e["start_date"] <= end_date]
    if event_type:
        events = [e for e in events if e["event_type"] == event_type.value]
    if class_id:
        events = [e for e in events if not e["applicable_classes"] or class_id in e["applicable_classes"]]
    
    # Sort by start date
    events.sort(key=lambda x: x["start_date"])
    
    return [
        CalendarEventResponse(
            id=e["id"],
            title=e["title"],
            event_type=e["event_type"],
            start_date=e["start_date"],
            end_date=e["end_date"],
            description=e.get("description"),
            applicable_classes=e.get("applicable_classes", []),
            created_at=e["created_at"],
            updated_at=e["updated_at"]
        )
        for e in events
    ]


@router.post("/events", response_model=CalendarEventResponse, status_code=status.HTTP_201_CREATED)
async def create_event(
    event_data: CalendarEventCreate,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Create a new calendar event."""
    if event_data.start_date > event_data.end_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Start date must be before or equal to end date"
        )
    
    now = datetime.utcnow().isoformat()
    event_id = generate_id()
    
    event = {
        "id": event_id,
        "title": event_data.title,
        "event_type": event_data.event_type.value,
        "start_date": event_data.start_date,
        "end_date": event_data.end_date,
        "description": event_data.description,
        "applicable_classes": event_data.applicable_classes,
        "created_at": now,
        "updated_at": now,
    }
    
    store["calendar_events"][event_id] = event
    
    return CalendarEventResponse(
        id=event["id"],
        title=event["title"],
        event_type=event["event_type"],
        start_date=event["start_date"],
        end_date=event["end_date"],
        description=event.get("description"),
        applicable_classes=event.get("applicable_classes", []),
        created_at=event["created_at"],
        updated_at=event["updated_at"]
    )


@router.get("/events/{event_id}", response_model=CalendarEventResponse)
async def get_event(
    event_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get a calendar event by ID."""
    event = store["calendar_events"].get(event_id)
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found"
        )
    
    return CalendarEventResponse(
        id=event["id"],
        title=event["title"],
        event_type=event["event_type"],
        start_date=event["start_date"],
        end_date=event["end_date"],
        description=event.get("description"),
        applicable_classes=event.get("applicable_classes", []),
        created_at=event["created_at"],
        updated_at=event["updated_at"]
    )


@router.put("/events/{event_id}", response_model=CalendarEventResponse)
async def update_event(
    event_id: str,
    event_data: CalendarEventUpdate,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Update a calendar event."""
    event = store["calendar_events"].get(event_id)
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found"
        )
    
    if event_data.title is not None:
        event["title"] = event_data.title
    if event_data.event_type is not None:
        event["event_type"] = event_data.event_type.value
    if event_data.start_date is not None:
        event["start_date"] = event_data.start_date
    if event_data.end_date is not None:
        event["end_date"] = event_data.end_date
    if event_data.description is not None:
        event["description"] = event_data.description
    if event_data.applicable_classes is not None:
        event["applicable_classes"] = event_data.applicable_classes
    
    event["updated_at"] = datetime.utcnow().isoformat()
    
    return CalendarEventResponse(
        id=event["id"],
        title=event["title"],
        event_type=event["event_type"],
        start_date=event["start_date"],
        end_date=event["end_date"],
        description=event.get("description"),
        applicable_classes=event.get("applicable_classes", []),
        created_at=event["created_at"],
        updated_at=event["updated_at"]
    )


@router.delete("/events/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_event(
    event_id: str,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Delete a calendar event."""
    if event_id not in store["calendar_events"]:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found"
        )
    
    del store["calendar_events"][event_id]
    return None


@router.get("/month/{year}/{month}")
async def get_month_calendar(
    year: int,
    month: int,
    current_user: dict = Depends(get_current_user)
):
    """Get calendar data for a specific month."""
    from datetime import date
    import calendar as cal
    
    # Get the first and last day of the month
    first_day = date(year, month, 1)
    last_day = date(year, month, cal.monthrange(year, month)[1])
    
    month_str = f"{year}-{month:02d}"
    
    # Get holidays for this month
    holidays = [
        h for h in store["holidays"].values()
        if (h["start_date"][:7] <= month_str <= h["end_date"][:7])
    ]
    
    # Get events for this month
    events = [
        e for e in store["calendar_events"].values()
        if (e["start_date"][:7] <= month_str <= e["end_date"][:7])
    ]
    
    # Build calendar data
    calendar_data = []
    current = first_day
    while current <= last_day:
        date_str = current.isoformat()
        day_data = {
            "date": date_str,
            "day_of_week": current.weekday(),
            "is_holiday": False,
            "holiday_name": None,
            "events": [],
        }
        
        # Check for holidays
        for h in holidays:
            if h["start_date"] <= date_str <= h["end_date"]:
                day_data["is_holiday"] = True
                day_data["holiday_name"] = h["name"]
                break
        
        # Add events
        for e in events:
            if e["start_date"] <= date_str <= e["end_date"]:
                day_data["events"].append({
                    "id": e["id"],
                    "title": e["title"],
                    "type": e["event_type"],
                })
        
        calendar_data.append(day_data)
        current = date(current.year, current.month, current.day + 1) if current.day < last_day.day else last_day
        if current == last_day:
            break
        from datetime import timedelta
        current = current + timedelta(days=1)
    
    return {
        "year": year,
        "month": month,
        "days": calendar_data,
        "holidays_count": len(holidays),
        "events_count": len(events),
    }
