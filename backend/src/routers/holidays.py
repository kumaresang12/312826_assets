"""Holiday routes."""

from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException, status

from src.schemas.holiday import HolidayCreate, HolidayUpdate, HolidayOut
from src.schemas.common import MessageResponse
from src.store import DB
from src.deps import require_admin, get_current_user

router = APIRouter(prefix="/api/holidays", tags=["holidays"])


@router.get("", response_model=list[HolidayOut])
def list_holidays(
    current_user: dict = Depends(get_current_user),
) -> list[HolidayOut]:
    """List all holidays."""
    return [
        HolidayOut(**h)
        for h in DB["holidays"].values()
    ]


@router.post("", response_model=HolidayOut, status_code=status.HTTP_201_CREATED)
def create_holiday(
    data: HolidayCreate,
    current_user: dict = Depends(require_admin),
) -> HolidayOut:
    """Create a new holiday."""
    holiday_id = str(uuid4())
    
    holiday = {
        "id": holiday_id,
        "name": data.name,
        "type": data.type,
        "start_date": data.start_date,
        "end_date": data.end_date,
    }
    DB["holidays"][holiday_id] = holiday
    
    return HolidayOut(**holiday)


@router.get("/{holiday_id}", response_model=HolidayOut)
def get_holiday(
    holiday_id: str,
    current_user: dict = Depends(get_current_user),
) -> HolidayOut:
    """Get a specific holiday by ID."""
    holiday = DB["holidays"].get(holiday_id)
    if not holiday:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Holiday not found",
        )
    return HolidayOut(**holiday)


@router.put("/{holiday_id}", response_model=HolidayOut)
def update_holiday(
    holiday_id: str,
    data: HolidayUpdate,
    current_user: dict = Depends(require_admin),
) -> HolidayOut:
    """Update a holiday."""
    holiday = DB["holidays"].get(holiday_id)
    if not holiday:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Holiday not found",
        )
    
    if data.name is not None:
        holiday["name"] = data.name
    
    if data.type is not None:
        holiday["type"] = data.type
    
    if data.start_date is not None:
        holiday["start_date"] = data.start_date
    
    if data.end_date is not None:
        holiday["end_date"] = data.end_date
    
    return HolidayOut(**holiday)


@router.delete("/{holiday_id}", response_model=MessageResponse)
def delete_holiday(
    holiday_id: str,
    current_user: dict = Depends(require_admin),
) -> MessageResponse:
    """Delete a holiday."""
    if holiday_id not in DB["holidays"]:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Holiday not found",
        )
    
    del DB["holidays"][holiday_id]
    
    return MessageResponse(message="Holiday deleted successfully")
