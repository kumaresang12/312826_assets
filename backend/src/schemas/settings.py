from pydantic import BaseModel
from typing import Optional, List


class SchoolSettings(BaseModel):
    school_name: str = "My School"
    logo_url: Optional[str] = None
    address: str = ""
    city: str = ""
    state: str = ""
    pincode: str = ""
    phone: str = ""
    email: str = ""
    academic_year: str = "2024-25"
    timezone: str = "Asia/Kolkata"


class AttendanceSettings(BaseModel):
    lock_time_hours: int = 24
    late_threshold_minutes: int = 15
    low_attendance_threshold: int = 75
    working_days: List[int] = [0, 1, 2, 3, 4, 5]
    session_timeout_minutes: int = 30


class SettingsResponse(BaseModel):
    school: SchoolSettings
    attendance: AttendanceSettings
