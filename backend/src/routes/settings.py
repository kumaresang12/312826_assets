"""Settings routes."""

from fastapi import APIRouter, Depends

from src.store import DB
from src.deps import require_admin, get_current_user
from src.schemas.settings import SettingsOut, SettingsUpdate

router = APIRouter()


@router.get("", response_model=SettingsOut)
async def get_settings(
    current_user: dict = Depends(get_current_user),
):
    """Get school settings."""
    settings = DB["settings"]
    return SettingsOut(
        school_name=settings.get("school_name", ""),
        school_address=settings.get("school_address", ""),
        academic_year=settings.get("academic_year", ""),
        attendance_lock_time=settings.get("attendance_lock_time", "18:00"),
        late_threshold_minutes=settings.get("late_threshold_minutes", 15),
        low_attendance_threshold=settings.get("low_attendance_threshold", 75.0),
        weekend_days=settings.get("weekend_days", ["saturday", "sunday"]),
    )


@router.put("", response_model=SettingsOut)
async def update_settings(
    data: SettingsUpdate,
    current_user: dict = Depends(require_admin),
):
    """Update school settings (admin only)."""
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

    return SettingsOut(
        school_name=settings.get("school_name", ""),
        school_address=settings.get("school_address", ""),
        academic_year=settings.get("academic_year", ""),
        attendance_lock_time=settings.get("attendance_lock_time", "18:00"),
        late_threshold_minutes=settings.get("late_threshold_minutes", 15),
        low_attendance_threshold=settings.get("low_attendance_threshold", 75.0),
        weekend_days=settings.get("weekend_days", ["saturday", "sunday"]),
    )
