"""Settings schemas."""

from pydantic import BaseModel


class SettingsOut(BaseModel):
    """Schema for settings output."""

    school_name: str
    school_address: str
    academic_year: str
    attendance_lock_time: str
    late_threshold_minutes: int
    low_attendance_threshold: float
    weekend_days: list[str]


class SettingsUpdate(BaseModel):
    """Schema for updating settings."""

    school_name: str | None = None
    school_address: str | None = None
    academic_year: str | None = None
    attendance_lock_time: str | None = None
    late_threshold_minutes: int | None = None
    low_attendance_threshold: float | None = None
    weekend_days: list[str] | None = None
