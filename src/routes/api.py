from typing import Any, List, Optional
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query, Response

from src.database import get_store
from src.schemas import (
    ConversionRequest, ConversionResponse, ConversionsListResponse,
    FavoriteRequest, FavoriteUpdate, FavoriteResponse, FavoritesListResponse,
    MeetingRequest, MeetingUpdate, MeetingResponse, MeetingsListResponse,
    CalendarRequest, CalendarUpdate, CalendarResponse, CalendarsListResponse,
    TimezoneResponse, TimezonesListResponse
)
from src.services import core

router = APIRouter()

# Conversions endpoints
@router.get("/conversions", response_model=ConversionsListResponse)
def get_conversions(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    from_timezone: Optional[str] = Query(default=None),
    to_timezone: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_conversions(
        store,
        from_timezone=from_timezone,
        to_timezone=to_timezone,
        page=page,
        page_size=page_size
    )

@router.post("/conversions", response_model=ConversionResponse, status_code=201)
def create_conversion(
    body: ConversionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_conversion(store, body)

# Favorites endpoints
@router.get("/favorites", response_model=FavoritesListResponse)
def get_favorites(store: dict[str, Any] = Depends(get_store)):
    return core.get_favorites(store)

@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def create_favorite(
    body: FavoriteRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_favorite(store, body)

@router.put("/favorites/{id}", response_model=FavoriteResponse)
def update_favorite(
    id: str,
    body: FavoriteRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_favorite(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return result

@router.delete("/favorites/{id}", status_code=204)
def delete_favorite(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_favorite(store, id):
        raise HTTPException(status_code=404, detail="Favorite not found")
    return Response(status_code=204)

# Meetings endpoints
@router.get("/meetings", response_model=MeetingsListResponse)
def get_meetings(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    status: Optional[str] = Query(default=None),
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_meetings(
        store,
        status=status,
        start_date=start_date,
        end_date=end_date,
        page=page,
        page_size=page_size
    )

@router.post("/meetings", response_model=MeetingResponse, status_code=201)
def create_meeting(
    body: MeetingRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_meeting(store, body)

@router.get("/meetings/{id}", response_model=MeetingResponse)
def get_meeting(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_meeting(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Meeting not found")
    return result

@router.put("/meetings/{id}", response_model=MeetingResponse)
def update_meeting(
    id: str,
    body: MeetingRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_meeting(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Meeting not found")
    return result

@router.delete("/meetings/{id}", status_code=204)
def delete_meeting(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_meeting(store, id):
        raise HTTPException(status_code=404, detail="Meeting not found")
    return Response(status_code=204)

# Calendars endpoints
@router.get("/calendars", response_model=CalendarsListResponse)
def get_calendars(store: dict[str, Any] = Depends(get_store)):
    return core.get_calendars(store)

@router.post("/calendars", response_model=CalendarResponse, status_code=201)
def create_calendar(
    body: CalendarRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_calendar(store, body)

@router.put("/calendars/{id}", response_model=CalendarResponse)
def update_calendar(
    id: str,
    body: CalendarRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_calendar(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Calendar not found")
    return result

@router.delete("/calendars/{id}", status_code=204)
def delete_calendar(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_calendar(store, id):
        raise HTTPException(status_code=404, detail="Calendar not found")
    return Response(status_code=204)

# Timezones endpoint
@router.get("/timezones", response_model=TimezonesListResponse)
def get_timezones(
    search: Optional[str] = Query(default=None),
    region: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_timezones(search=search, region=region)