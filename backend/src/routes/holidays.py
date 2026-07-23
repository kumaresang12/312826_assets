"""Holiday management routes."""

import uuid
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, status

from src.schemas import (
    HolidayCreate,
    HolidayResponse,
    HolidayUpdate,
    MessageResponse,
    PaginatedResponse,
)
from src.routes.auth import get_current_user, require_roles
from src.services.core import _store

router = APIRouter()


def _get_holiday_response(holiday: dict) -> HolidayResponse:
    """Convert holiday dict to response model."""
    return HolidayResponse(
        id=holiday["id"],
        name=holiday["name"],
        holiday_type=holiday["holiday_type"],
        start_date=date.fromisoformat(holiday["start_date"]) if isinstance(holiday["start_date"], str) else holiday["start_date"],
        end_date=date.fromisoformat(holiday["end_date"]) if isinstance(holiday["end_date"], str) else holiday["end_date"],
        description=holiday.get("description"),
        affects_classes=holiday.get("affects_classes"),
    )


@router.get("", response_model=PaginatedResponse)
async def list_holidays(
    holiday_type: str | None = Query(None),
    start_date: str | None = Query(None),
    end_date: str | None = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: dict = Depends(get_current_user),
):
    """List all holidays."""
    holidays = list(_store["holidays"].values())
    
    if holiday_type:
        holidays = [h for h in holidays if h["holiday_type"] == holiday_type]
    if start_date:
        holidays = [h for h in holidays if h["end_date"] >= start_date]
    if end_date:
        holidays = [h for h in holidays if h["start_date"] <= end_date]
    
    # Sort by start_date
    holidays.sort(key=lambda x: x["start_date"])
    
    total = len(holidays)
    start = (page - 1) * page_size
    end = start + page_size
    paginated = holidays[start:end]
    
    items = [_get_holiday_response(h) for h in paginated]
    
    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=(total + page_size - 1) // page_size,
    )


@router.post("", response_model=HolidayResponse, status_code=status.HTTP_201_CREATED)
async def create_holiday(
    data: HolidayCreate,
    current_user: dict = Depends(require_roles("admin")),
):
    """Create a new holiday."""
    if data.end_date < data.start_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="End date must be after start date"
        )
    
    holiday_id = f"hol_{uuid.uuid4().hex[:12]}"
    
    holiday = {
        "id": holiday_id,
        "name": data.name,
        "holiday_type": data.holiday_type.value,
        "start_date": data.start_date.isoformat(),
        "end_date": data.end_date.isoformat(),
        "description": data.description,
        "affects_classes": data.affects_classes,
    }
    _store["holidays"][holiday_id] = holiday
    
    return _get_holiday_response(holiday)


@router.get("/{holiday_id}", response_model=HolidayResponse)
async def get_holiday(
    holiday_id: str,
    current_user: dict = Depends(get_current_user),
):
    """Get a specific holiday."""
    holiday = _store["holidays"].get(holiday_id)
    if not holiday:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Holiday not found"
        )
    
    return _get_holiday_response(holiday)


@router.put("/{holiday_id}", response_model=HolidayResponse)
async def update_holiday(
    holiday_id: str,
    data: HolidayUpdate,
    current_user: dict = Depends(require_roles("admin")),
):
    """Update a holiday."""
    holiday = _store["holidays"].get(holiday_id)
    if not holiday:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Holiday not found"
        )
    
    if data.name:
        holiday["name"] = data.name
    if data.holiday_type:
        holiday["holiday_type"] = data.holiday_type.value
    if data.start_date:
        holiday["start_date"] = data.start_date.isoformat()
    if data.end_date:
        holiday["end_date"] = data.end_date.isoformat()
    if data.description is not None:
        holiday["description"] = data.description
    if data.affects_classes is not None:
        holiday["affects_classes"] = data.affects_classes
    
    # Validate dates
    if holiday["end_date"] < holiday["start_date"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="End date must be after start date"
        )
    
    return _get_holiday_response(holiday)


@router.delete("/{holiday_id}", response_model=MessageResponse)
async def delete_holiday(
    holiday_id: str,
    current_user: dict = Depends(require_roles("admin")),
):
    """Delete a holiday."""
    if holiday_id not in _store["holidays"]:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Holiday not found"
        )
    
    del _store["holidays"][holiday_id]
    
    return MessageResponse(message="Holiday deleted successfully")
