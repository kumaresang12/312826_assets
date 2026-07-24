"""Calendar router with academic year, holidays, and events endpoints."""

from datetime import datetime, date
from typing import Optional, List
from fastapi import APIRouter, HTTPException, status, Depends

from src.calendar.schemas import (
    AcademicYearCreate,
    AcademicYearResponse,
    HolidayCreate,
    HolidayUpdate,
    HolidayResponse,
    EventCreate,
    EventUpdate,
    EventResponse,
    CalendarResponse,
)
from src.store import store
from src.dependencies import get_current_user, require_admin

router = APIRouter(prefix="/api/calendar", tags=["Calendar"])


@router.get("", response_model=CalendarResponse)
async def get_calendar(
    current_user: dict = Depends(get_current_user),
):
    """Get full calendar (holidays + events)."""
    # Get current academic year
    academic_year = next(
        (ay for ay in store.academic_years.values() if ay.get("is_current")), None
    )
    if not academic_year:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No active academic year",
        )

    # Get holidays for this academic year
    holidays = []
    for holiday in store.holidays.values():
        if holiday.get("academic_year_id") == academic_year["id"]:
            holidays.append(
                HolidayResponse(
                    id=holiday["id"],
                    name=holiday["name"],
                    start_date=date.fromisoformat(holiday["start_date"]),
                    end_date=date.fromisoformat(holiday["end_date"]),
                    type=holiday["type"],
                )
            )

    # Sort holidays by start date
    holidays.sort(key=lambda h: h.start_date)

    # Get events for this academic year
    events = []
    for event in store.events.values():
        if event.get("academic_year_id") == academic_year["id"]:
            events.append(
                EventResponse(
                    id=event["id"],
                    name=event["name"],
                    description=event.get("description"),
                    start_date=date.fromisoformat(event["start_date"]),
                    end_date=date.fromisoformat(event["end_date"]),
                    event_type=event["event_type"],
                )
            )

    # Sort events by start date
    events.sort(key=lambda e: e.start_date)

    # Get working days from settings
    working_days = store.school_settings.get("working_days", ["mon", "tue", "wed", "thu", "fri"])

    return CalendarResponse(
        academic_year=AcademicYearResponse(
            id=academic_year["id"],
            name=academic_year["name"],
            start_date=date.fromisoformat(academic_year["start_date"]),
            end_date=date.fromisoformat(academic_year["end_date"]),
            is_current=academic_year["is_current"],
        ),
        holidays=holidays,
        events=events,
        working_days=working_days,
    )


@router.get("/academic-year", response_model=AcademicYearResponse)
async def get_academic_year(
    current_user: dict = Depends(get_current_user),
):
    """Get current academic year."""
    academic_year = next(
        (ay for ay in store.academic_years.values() if ay.get("is_current")), None
    )
    if not academic_year:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No active academic year",
        )

    return AcademicYearResponse(
        id=academic_year["id"],
        name=academic_year["name"],
        start_date=date.fromisoformat(academic_year["start_date"]),
        end_date=date.fromisoformat(academic_year["end_date"]),
        is_current=academic_year["is_current"],
    )


@router.post("/academic-year", response_model=AcademicYearResponse)
async def create_academic_year(
    data: AcademicYearCreate,
    current_user: dict = Depends(require_admin),
):
    """Create or update academic year."""
    now = datetime.utcnow().isoformat()

    # If setting as current, unset other current years
    if data.is_current:
        for ay in store.academic_years.values():
            ay["is_current"] = False

    year_id = store.generate_id()
    store.academic_years[year_id] = {
        "id": year_id,
        "name": data.name,
        "start_date": data.start_date.isoformat(),
        "end_date": data.end_date.isoformat(),
        "is_current": data.is_current,
        "created_at": now,
        "updated_at": now,
    }

    return AcademicYearResponse(
        id=year_id,
        name=data.name,
        start_date=data.start_date,
        end_date=data.end_date,
        is_current=data.is_current,
    )


@router.get("/holidays", response_model=List[HolidayResponse])
async def list_holidays(
    current_user: dict = Depends(get_current_user),
):
    """List holidays."""
    academic_year = next(
        (ay for ay in store.academic_years.values() if ay.get("is_current")), None
    )

    holidays = []
    for holiday in store.holidays.values():
        if academic_year and holiday.get("academic_year_id") != academic_year["id"]:
            continue
        holidays.append(
            HolidayResponse(
                id=holiday["id"],
                name=holiday["name"],
                start_date=date.fromisoformat(holiday["start_date"]),
                end_date=date.fromisoformat(holiday["end_date"]),
                type=holiday["type"],
            )
        )

    holidays.sort(key=lambda h: h.start_date)
    return holidays


@router.post("/holidays", response_model=HolidayResponse, status_code=status.HTTP_201_CREATED)
async def create_holiday(
    data: HolidayCreate,
    current_user: dict = Depends(require_admin),
):
    """Create a holiday."""
    academic_year = next(
        (ay for ay in store.academic_years.values() if ay.get("is_current")), None
    )
    if not academic_year:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No active academic year",
        )

    now = datetime.utcnow().isoformat()

    holiday_id = store.generate_id()
    store.holidays[holiday_id] = {
        "id": holiday_id,
        "name": data.name,
        "start_date": data.start_date.isoformat(),
        "end_date": data.end_date.isoformat(),
        "type": data.type.value,
        "academic_year_id": academic_year["id"],
        "created_at": now,
        "updated_at": now,
    }

    return HolidayResponse(
        id=holiday_id,
        name=data.name,
        start_date=data.start_date,
        end_date=data.end_date,
        type=data.type,
    )


@router.put("/holidays/{holiday_id}", response_model=HolidayResponse)
async def update_holiday(
    holiday_id: str,
    data: HolidayUpdate,
    current_user: dict = Depends(require_admin),
):
    """Update a holiday."""
    holiday = store.holidays.get(holiday_id)
    if not holiday:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Holiday not found",
        )

    now = datetime.utcnow().isoformat()

    if data.name is not None:
        holiday["name"] = data.name
    if data.start_date is not None:
        holiday["start_date"] = data.start_date.isoformat()
    if data.end_date is not None:
        holiday["end_date"] = data.end_date.isoformat()
    if data.type is not None:
        holiday["type"] = data.type.value

    holiday["updated_at"] = now

    return HolidayResponse(
        id=holiday["id"],
        name=holiday["name"],
        start_date=date.fromisoformat(holiday["start_date"]),
        end_date=date.fromisoformat(holiday["end_date"]),
        type=holiday["type"],
    )


@router.delete("/holidays/{holiday_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_holiday(
    holiday_id: str,
    current_user: dict = Depends(require_admin),
):
    """Delete a holiday."""
    if holiday_id not in store.holidays:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Holiday not found",
        )

    del store.holidays[holiday_id]
    return None


@router.get("/events", response_model=List[EventResponse])
async def list_events(
    current_user: dict = Depends(get_current_user),
):
    """List events."""
    academic_year = next(
        (ay for ay in store.academic_years.values() if ay.get("is_current")), None
    )

    events = []
    for event in store.events.values():
        if academic_year and event.get("academic_year_id") != academic_year["id"]:
            continue
        events.append(
            EventResponse(
                id=event["id"],
                name=event["name"],
                description=event.get("description"),
                start_date=date.fromisoformat(event["start_date"]),
                end_date=date.fromisoformat(event["end_date"]),
                event_type=event["event_type"],
            )
        )

    events.sort(key=lambda e: e.start_date)
    return events


@router.post("/events", response_model=EventResponse, status_code=status.HTTP_201_CREATED)
async def create_event(
    data: EventCreate,
    current_user: dict = Depends(require_admin),
):
    """Create an event."""
    academic_year = next(
        (ay for ay in store.academic_years.values() if ay.get("is_current")), None
    )
    if not academic_year:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No active academic year",
        )

    now = datetime.utcnow().isoformat()

    event_id = store.generate_id()
    store.events[event_id] = {
        "id": event_id,
        "name": data.name,
        "description": data.description,
        "start_date": data.start_date.isoformat(),
        "end_date": data.end_date.isoformat(),
        "event_type": data.event_type,
        "academic_year_id": academic_year["id"],
        "created_at": now,
        "updated_at": now,
    }

    return EventResponse(
        id=event_id,
        name=data.name,
        description=data.description,
        start_date=data.start_date,
        end_date=data.end_date,
        event_type=data.event_type,
    )


@router.put("/events/{event_id}", response_model=EventResponse)
async def update_event(
    event_id: str,
    data: EventUpdate,
    current_user: dict = Depends(require_admin),
):
    """Update an event."""
    event = store.events.get(event_id)
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found",
        )

    now = datetime.utcnow().isoformat()

    if data.name is not None:
        event["name"] = data.name
    if data.description is not None:
        event["description"] = data.description
    if data.start_date is not None:
        event["start_date"] = data.start_date.isoformat()
    if data.end_date is not None:
        event["end_date"] = data.end_date.isoformat()
    if data.event_type is not None:
        event["event_type"] = data.event_type

    event["updated_at"] = now

    return EventResponse(
        id=event["id"],
        name=event["name"],
        description=event.get("description"),
        start_date=date.fromisoformat(event["start_date"]),
        end_date=date.fromisoformat(event["end_date"]),
        event_type=event["event_type"],
    )


@router.delete("/events/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_event(
    event_id: str,
    current_user: dict = Depends(require_admin),
):
    """Delete an event."""
    if event_id not in store.events:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found",
        )

    del store.events[event_id]
    return None
