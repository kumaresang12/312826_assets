from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, HTTPException, status, Depends, Query

from src.schemas.holiday import HolidayCreate, HolidayUpdate, HolidayResponse, HolidayType
from src.store import store, generate_id
from src.auth import get_current_user, require_roles

router = APIRouter()


@router.get("/", response_model=List[HolidayResponse])
async def list_holidays(
    year: Optional[int] = None,
    holiday_type: Optional[HolidayType] = None,
    current_user: dict = Depends(get_current_user)
):
    """List all holidays."""
    holidays = list(store["holidays"].values())
    
    if year:
        holidays = [
            h for h in holidays
            if h["start_date"].startswith(str(year)) or h["end_date"].startswith(str(year))
        ]
    
    if holiday_type:
        holidays = [h for h in holidays if h["type"] == holiday_type.value]
    
    # Sort by start date
    holidays.sort(key=lambda x: x["start_date"])
    
    return [
        HolidayResponse(
            id=h["id"],
            name=h["name"],
            type=h["type"],
            start_date=h["start_date"],
            end_date=h["end_date"],
            description=h.get("description"),
            created_at=h["created_at"],
            updated_at=h["updated_at"]
        )
        for h in holidays
    ]


@router.post("/", response_model=HolidayResponse, status_code=status.HTTP_201_CREATED)
async def create_holiday(
    holiday_data: HolidayCreate,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Create a new holiday."""
    # Validate dates
    if holiday_data.start_date > holiday_data.end_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Start date must be before or equal to end date"
        )
    
    now = datetime.utcnow().isoformat()
    holiday_id = generate_id()
    
    holiday = {
        "id": holiday_id,
        "name": holiday_data.name,
        "type": holiday_data.type.value,
        "start_date": holiday_data.start_date,
        "end_date": holiday_data.end_date,
        "description": holiday_data.description,
        "created_at": now,
        "updated_at": now,
    }
    
    store["holidays"][holiday_id] = holiday
    
    return HolidayResponse(
        id=holiday["id"],
        name=holiday["name"],
        type=holiday["type"],
        start_date=holiday["start_date"],
        end_date=holiday["end_date"],
        description=holiday.get("description"),
        created_at=holiday["created_at"],
        updated_at=holiday["updated_at"]
    )


@router.get("/{holiday_id}", response_model=HolidayResponse)
async def get_holiday(
    holiday_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get a holiday by ID."""
    holiday = store["holidays"].get(holiday_id)
    if not holiday:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Holiday not found"
        )
    
    return HolidayResponse(
        id=holiday["id"],
        name=holiday["name"],
        type=holiday["type"],
        start_date=holiday["start_date"],
        end_date=holiday["end_date"],
        description=holiday.get("description"),
        created_at=holiday["created_at"],
        updated_at=holiday["updated_at"]
    )


@router.put("/{holiday_id}", response_model=HolidayResponse)
async def update_holiday(
    holiday_id: str,
    holiday_data: HolidayUpdate,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Update a holiday."""
    holiday = store["holidays"].get(holiday_id)
    if not holiday:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Holiday not found"
        )
    
    # Update fields
    if holiday_data.name is not None:
        holiday["name"] = holiday_data.name
    if holiday_data.type is not None:
        holiday["type"] = holiday_data.type.value
    if holiday_data.start_date is not None:
        holiday["start_date"] = holiday_data.start_date
    if holiday_data.end_date is not None:
        holiday["end_date"] = holiday_data.end_date
    if holiday_data.description is not None:
        holiday["description"] = holiday_data.description
    
    holiday["updated_at"] = datetime.utcnow().isoformat()
    
    return HolidayResponse(
        id=holiday["id"],
        name=holiday["name"],
        type=holiday["type"],
        start_date=holiday["start_date"],
        end_date=holiday["end_date"],
        description=holiday.get("description"),
        created_at=holiday["created_at"],
        updated_at=holiday["updated_at"]
    )


@router.delete("/{holiday_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_holiday(
    holiday_id: str,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Delete a holiday."""
    if holiday_id not in store["holidays"]:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Holiday not found"
        )
    
    del store["holidays"][holiday_id]
    return None


@router.get("/calendar", response_model=List[HolidayResponse])
async def get_holiday_calendar(
    year: Optional[int] = None,
    month: Optional[int] = None,
    current_user: dict = Depends(get_current_user)
):
    """Get holidays for calendar view."""
    holidays = list(store["holidays"].values())
    
    if year:
        if month:
            # Filter by specific month
            month_str = f"{year}-{month:02d}"
            holidays = [
                h for h in holidays
                if h["start_date"].startswith(month_str) or h["end_date"].startswith(month_str)
                or (h["start_date"] < month_str and h["end_date"] > month_str)
            ]
        else:
            # Filter by year
            holidays = [
                h for h in holidays
                if h["start_date"].startswith(str(year)) or h["end_date"].startswith(str(year))
            ]
    
    holidays.sort(key=lambda x: x["start_date"])
    
    return [
        HolidayResponse(
            id=h["id"],
            name=h["name"],
            type=h["type"],
            start_date=h["start_date"],
            end_date=h["end_date"],
            description=h.get("description"),
            created_at=h["created_at"],
            updated_at=h["updated_at"]
        )
        for h in holidays
    ]
