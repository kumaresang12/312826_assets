from datetime import datetime
from fastapi import APIRouter, Depends

from src.schemas.settings import SchoolSettings, AttendanceSettings, SettingsResponse
from src.store import store
from src.auth import get_current_user, require_roles

router = APIRouter()


@router.get("/", response_model=SettingsResponse)
async def get_all_settings(
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Get all system settings."""
    school = store["settings"].get("school", {})
    attendance = store["settings"].get("attendance", {})
    
    return SettingsResponse(
        school=SchoolSettings(**school) if school else SchoolSettings(),
        attendance=AttendanceSettings(**attendance) if attendance else AttendanceSettings()
    )


@router.put("/", response_model=SettingsResponse)
async def update_all_settings(
    settings_data: SettingsResponse,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Update all system settings."""
    store["settings"]["school"] = settings_data.school.model_dump()
    store["settings"]["attendance"] = settings_data.attendance.model_dump()
    
    return settings_data


@router.get("/school", response_model=SchoolSettings)
async def get_school_settings(
    current_user: dict = Depends(get_current_user)
):
    """Get school settings."""
    school = store["settings"].get("school", {})
    return SchoolSettings(**school) if school else SchoolSettings()


@router.put("/school", response_model=SchoolSettings)
async def update_school_settings(
    settings_data: SchoolSettings,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Update school settings."""
    store["settings"]["school"] = settings_data.model_dump()
    return settings_data


@router.get("/attendance", response_model=AttendanceSettings)
async def get_attendance_settings(
    current_user: dict = Depends(get_current_user)
):
    """Get attendance settings."""
    attendance = store["settings"].get("attendance", {})
    return AttendanceSettings(**attendance) if attendance else AttendanceSettings()


@router.put("/attendance", response_model=AttendanceSettings)
async def update_attendance_settings(
    settings_data: AttendanceSettings,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Update attendance settings."""
    store["settings"]["attendance"] = settings_data.model_dump()
    return settings_data
