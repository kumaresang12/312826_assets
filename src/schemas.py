from pydantic import BaseModel, ConfigDict, Field, field_validator
from typing import Optional, List, Literal, Any
from datetime import datetime, date
import re


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Auth Schemas
class LoginRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(..., max_length=255)
    password: str = Field(..., min_length=8, max_length=128)


class ChangePasswordRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    current_password: str = Field(..., min_length=8, max_length=128)
    new_password: str = Field(..., min_length=8, max_length=128)


# User Schemas
class UserBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(..., max_length=255)
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    role: Literal["admin", "registration_staff"]


class UserCreate(UserBase):
    password: str = Field(..., min_length=8, max_length=128)


class UserUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: Optional[str] = Field(default=None, max_length=255)
    first_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    last_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    role: Optional[Literal["admin", "registration_staff"]] = None
    is_active: Optional[bool] = None
    must_change_password: Optional[bool] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    first_name: str
    last_name: str
    role: Literal["admin", "registration_staff"]
    is_active: bool
    must_change_password: bool
    created_at: datetime
    updated_at: datetime


class LoginResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    token: str
    user: UserResponse
    must_change_password: bool


class UserListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[UserResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Patient Schemas
class PatientBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    middle_name: Optional[str] = Field(default=None, max_length=100)
    preferred_name: Optional[str] = Field(default=None, max_length=100)
    date_of_birth: date
    gender: Literal["male", "female", "other", "prefer_not_to_say"]
    mobile_phone: str = Field(..., max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    alternate_phone: Optional[str] = Field(default=None, max_length=20)
    address_line_1: Optional[str] = Field(default=None, max_length=255)
    address_line_2: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state_province: Optional[str] = Field(default=None, max_length=100)
    postal_code: Optional[str] = Field(default=None, max_length=20)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    emergency_contact_relationship: Optional[str] = Field(default=None, max_length=100)

    @field_validator("mobile_phone")
    @classmethod
    def validate_mobile_phone(cls, v: str) -> str:
        if not re.match(r"^\+[1-9]\d{1,14}$", v):
            raise ValueError("Mobile phone must be in E.164 format")
        return v

    @field_validator("alternate_phone")
    @classmethod
    def validate_alternate_phone(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and not re.match(r"^\+[1-9]\d{1,14}$", v):
            raise ValueError("Alternate phone must be in E.164 format")
        return v

    @field_validator("emergency_contact_phone")
    @classmethod
    def validate_emergency_contact_phone(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and not re.match(r"^\+[1-9]\d{1,14}$", v):
            raise ValueError("Emergency contact phone must be in E.164 format")
        return v

    @field_validator("date_of_birth")
    @classmethod
    def validate_date_of_birth(cls, v: date) -> date:
        from datetime import timedelta
        today = date.today()
        max_age = today - timedelta(days=120 * 365)
        if v > today:
            raise ValueError("Date of birth cannot be in the future")
        if v < max_age:
            raise ValueError("Date of birth cannot be more than 120 years ago")
        return v


class PatientCreate(PatientBase):
    force_create: bool = False


class PatientUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    last_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    middle_name: Optional[str] = Field(default=None, max_length=100)
    preferred_name: Optional[str] = Field(default=None, max_length=100)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal["male", "female", "other", "prefer_not_to_say"]] = None
    mobile_phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    alternate_phone: Optional[str] = Field(default=None, max_length=20)
    address_line_1: Optional[str] = Field(default=None, max_length=255)
    address_line_2: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state_province: Optional[str] = Field(default=None, max_length=100)
    postal_code: Optional[str] = Field(default=None, max_length=20)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    emergency_contact_relationship: Optional[str] = Field(default=None, max_length=100)

    @field_validator("mobile_phone")
    @classmethod
    def validate_mobile_phone(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and not re.match(r"^\+[1-9]\d{1,14}$", v):
            raise ValueError("Mobile phone must be in E.164 format")
        return v

    @field_validator("alternate_phone")
    @classmethod
    def validate_alternate_phone(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and not re.match(r"^\+[1-9]\d{1,14}$", v):
            raise ValueError("Alternate phone must be in E.164 format")
        return v

    @field_validator("emergency_contact_phone")
    @classmethod
    def validate_emergency_contact_phone(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and not re.match(r"^\+[1-9]\d{1,14}$", v):
            raise ValueError("Emergency contact phone must be in E.164 format")
        return v

    @field_validator("date_of_birth")
    @classmethod
    def validate_date_of_birth(cls, v: Optional[date]) -> Optional[date]:
        if v is None:
            return v
        from datetime import timedelta
        today = date.today()
        max_age = today - timedelta(days=120 * 365)
        if v > today:
            raise ValueError("Date of birth cannot be in the future")
        if v < max_age:
            raise ValueError("Date of birth cannot be more than 120 years ago")
        return v


class PatientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_number: str
    first_name: str
    last_name: str
    middle_name: Optional[str] = None
    preferred_name: Optional[str] = None
    date_of_birth: date
    gender: Literal["male", "female", "other", "prefer_not_to_say"]
    mobile_phone: str
    email: Optional[str] = None
    alternate_phone: Optional[str] = None
    address_line_1: Optional[str] = None
    address_line_2: Optional[str] = None
    city: Optional[str] = None
    state_province: Optional[str] = None
    postal_code: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    emergency_contact_relationship: Optional[str] = None
    is_active: bool
    created_by: Optional[str] = None
    updated_by: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class PatientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PatientResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class DuplicateCheckRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    date_of_birth: date
    mobile_phone: Optional[str] = Field(default=None, max_length=20)


class PotentialDuplicate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    patient: PatientResponse
    match_score: int = Field(..., ge=0, le=100)


class DuplicateCheckResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    has_potential_duplicates: bool
    potential_duplicates: List[PotentialDuplicate]


# Audit Log Schemas
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: Optional[str] = None
    user_email: Optional[str] = None
    user_name: Optional[str] = None
    action: Literal["CREATE", "UPDATE", "DELETE", "VIEW", "LOGIN", "LOGOUT"]
    entity_type: Literal["patient", "user", "session"]
    entity_id: Optional[str] = None
    before_value: Optional[dict[str, Any]] = None
    after_value: Optional[dict[str, Any]] = None
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    created_at: datetime


class AuditLogListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AuditLogResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_patients: int
    patients_registered_today: int
    patients_registered_this_week: int
    patients_registered_this_month: int
    total_active_users: int
    recent_registrations: List[PatientResponse]