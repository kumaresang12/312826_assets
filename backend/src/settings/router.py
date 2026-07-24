"""Settings router with school and attendance rules endpoints."""

from datetime import datetime
from fastapi import APIRouter, HTTPException, status, Depends

from src.settings.schemas import (
    SchoolSettingsUpdate,
    SchoolSettingsResponse,
    AttendanceRulesUpdate,
    AttendanceRulesResponse,
)
from src.store import store
from src.dependencies import get_current_user, require_admin

router = APIRouter(prefix="/api/settings", tags=["Settings"])


@router.get("/school", response_model=SchoolSettingsResponse)
async def get_school_settings(
    current_user: dict = Depends(get_current_user),
):
    """Get school settings."""
    settings = store.school_settings

    return SchoolSettingsResponse(
        school_name=settings.get("school_name", "School"),
        logo_url=settings.get("logo_url"),
        address=settings.get("address"),
        timezone=settings.get("timezone", "UTC"),
    )


@router.put("/school", response_model=SchoolSettingsResponse)
async def update_school_settings(
    data: SchoolSettingsUpdate,
    current_user: dict = Depends(require_admin),
):
    """Update school settings."""
    settings = store.school_settings

    if data.school_name is not None:
        settings["school_name"] = data.school_name
    if data.logo_url is not None:
        settings["logo_url"] = data.logo_url
    if data.address is not None:
        settings["address"] = data.address
    if data.timezone is not None:
        settings["timezone"] = data.timezone

    return SchoolSettingsResponse(
        school_name=settings.get("school_name", "School"),
        logo_url=settings.get("logo_url"),
        address=settings.get("address"),
        timezone=settings.get("timezone", "UTC"),
    )


@router.get("/attendance-rules", response_model=AttendanceRulesResponse)
async def get_attendance_rules(
    current_user: dict = Depends(get_current_user),
):
    """Get attendance rules."""
    settings = store.school_settings

    return AttendanceRulesResponse(
        late_threshold_minutes=settings.get("late_threshold_minutes", 15),
        half_day_threshold_time=settings.get("half_day_threshold_time", "11:00"),
        attendance_lock_time=settings.get("attendance_lock_time", "18:00"),
        attendance_threshold_percentage=settings.get("attendance_threshold_percentage", 75),
        working_days=settings.get("working_days", ["mon", "tue", "wed", "thu", "fri"]),
    )


@router.put("/attendance-rules", response_model=AttendanceRulesResponse)
async def update_attendance_rules(
    data: AttendanceRulesUpdate,
    current_user: dict = Depends(require_admin),
):
    """Update attendance rules."""
    settings = store.school_settings

    if data.late_threshold_minutes is not None:
        settings["late_threshold_minutes"] = data.late_threshold_minutes
    if data.half_day_threshold_time is not None:
        settings["half_day_threshold_time"] = data.half_day_threshold_time
    if data.attendance_lock_time is not None:
        settings["attendance_lock_time"] = data.attendance_lock_time
    if data.attendance_threshold_percentage is not None:
        settings["attendance_threshold_percentage"] = data.attendance_threshold_percentage
    if data.working_days is not None:
        settings["working_days"] = data.working_days

    return AttendanceRulesResponse(
        late_threshold_minutes=settings.get("late_threshold_minutes", 15),
        half_day_threshold_time=settings.get("half_day_threshold_time", "11:00"),
        attendance_lock_time=settings.get("attendance_lock_time", "18:00"),
        attendance_threshold_percentage=settings.get("attendance_threshold_percentage", 75),
        working_days=settings.get("working_days", ["mon", "tue", "wed", "thu", "fri"]),
    )
