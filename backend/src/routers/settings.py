"""Settings routes."""

from fastapi import APIRouter, Depends

from src.schemas.settings import SettingsOut, SettingsUpdate
from src.store import DB
from src.deps import require_admin, get_current_user

router = APIRouter(prefix="/api/settings", tags=["settings"])


@router.get("", response_model=SettingsOut)
def get_settings(
    current_user: dict = Depends(get_current_user),
) -> SettingsOut:
    """Get school settings."""
    return SettingsOut(**DB["settings"])


@router.put("", response_model=SettingsOut)
def update_settings(
    data: SettingsUpdate,
    current_user: dict = Depends(require_admin),
) -> SettingsOut:
    """Update school settings."""
    settings = DB["settings"]
    
    if data.school_name is not None:
        settings["school_name"] = data.school_name
    
    if data.school_address is not None:
        settings["school_address"] = data.school_address
    
    if data.academic_year is not None:
        settings["academic_year"] = data.academic_year
    
    if data.attendance_lock_time is not None:
        settings["attendance_lock_time"] = data.attendance_lock_time
    
    if data.late_threshold_minutes is not None:
        settings["late_threshold_minutes"] = data.late_threshold_minutes
    
    if data.low_attendance_threshold is not None:
        settings["low_attendance_threshold"] = data.low_attendance_threshold
    
    if data.weekend_days is not None:
        settings["weekend_days"] = data.weekend_days
    
    return SettingsOut(**settings)
