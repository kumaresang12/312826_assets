"""Holiday routes."""

from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException, status, Query
from datetime import date

from src.schemas.holiday import HolidayCreate, HolidayUpdate, HolidayOut
from src.services.core import DB
from src.deps import get_current_user, require_admin

router = APIRouter()


def holiday_to_out(holiday: dict) -> HolidayOut:
    """Convert holiday dict to HolidayOut schema."""
    return HolidayOut(
        id=holiday["id"],
        name=holiday["name"],
        type=holiday["type"],
        start_date=holiday["start_date"],
        end_date=holiday["end_date"]
    )


@router.get("", response_model=list[HolidayOut])
async def list_holidays(
    type_filter: str | None = Query(None, alias="type"),
    start_date: date | None = Query(None),
    end_date: date | None = Query(None),
    user: dict = Depends(get_current_user)
):
    """List holidays with optional filtering."""
    holidays = list(DB["holidays"].values())
    
    # Filter by type
    if type_filter:
        holidays = [h for h in holidays if h["type"] == type_filter]
    
    # Filter by date range
    if start_date:
        holidays = [h for h in holidays if h["end_date"] >= start_date]
    if end_date:
        holidays = [h for h in holidays if h["start_date"] <= end_date]
    
    # Sort by start date
    holidays.sort(key=lambda h: h["start_date"])
    
    return [holiday_to_out(h) for h in holidays]


@router.post("", response_model=HolidayOut, status_code=status.HTTP_201_CREATED)
async def create_holiday(
    data: HolidayCreate,
    user: dict = Depends(require_admin)
):
    """Create a new holiday."""
    # Validate date range
    if data.end_date < data.start_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="End date must be after start date"
        )
    
    holiday_id = str(uuid4())
    
    holiday = {
        "id": holiday_id,
        "name": data.name,
        "type": data.type,
        "start_date": data.start_date,
        "end_date": data.end_date
    }
    
    DB["holidays"][holiday_id] = holiday
    
    return holiday_to_out(holiday)


@router.get("/{holiday_id}", response_model=HolidayOut)
async def get_holiday(
    holiday_id: str,
    user: dict = Depends(get_current_user)
):
    """Get a specific holiday."""
    holiday = DB["holidays"].get(holiday_id)
    if not holiday:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Holiday not found"
        )
    
    return holiday_to_out(holiday)


@router.put("/{holiday_id}", response_model=HolidayOut)
async def update_holiday(
    holiday_id: str,
    data: HolidayUpdate,
    user: dict = Depends(require_admin)
):
    """Update a holiday."""
    holiday = DB["holidays"].get(holiday_id)
    if not holiday:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Holiday not found"
        )
    
    if data.name is not None:
        holiday["name"] = data.name
    
    if data.type is not None:
        holiday["type"] = data.type
    
    if data.start_date is not None:
        holiday["start_date"] = data.start_date
    
    if data.end_date is not None:
        holiday["end_date"] = data.end_date
    
    # Validate date range after updates
    if holiday["end_date"] < holiday["start_date"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="End date must be after start date"
        )
    
    return holiday_to_out(holiday)


@router.delete("/{holiday_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_holiday(
    holiday_id: str,
    user: dict = Depends(require_admin)
):
    """Delete a holiday."""
    holiday = DB["holidays"].get(holiday_id)
    if not holiday:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Holiday not found"
        )
    
    del DB["holidays"][holiday_id]
