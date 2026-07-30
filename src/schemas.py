from datetime import date, datetime
from typing import Optional, List, Any
from pydantic import BaseModel, ConfigDict, Field, EmailStr, field_validator


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


class StudentProfileBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    full_name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    phone: str = Field(..., max_length=20)
    date_of_birth: date
    street_address: str = Field(..., max_length=255)
    city: str = Field(..., max_length=100)
    state_province: str = Field(..., max_length=100)
    postal_code: str = Field(..., max_length=20)


class StudentProfileCreate(StudentProfileBase):
    @field_validator('full_name', 'email', 'phone', 'street_address', 'city', 'state_province', 'postal_code', mode='before')
    @classmethod
    def check_not_empty(cls, v: str, info) -> str:
        if v is None or (isinstance(v, str) and v.strip() == ''):
            raise ValueError(f'{info.field_name} cannot be empty')
        return v


class StudentProfileUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    full_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: Optional[date] = None
    street_address: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state_province: Optional[str] = Field(default=None, max_length=100)
    postal_code: Optional[str] = Field(default=None, max_length=20)


class StudentProfileResponse(StudentProfileBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    submitted_at: datetime
    confirmation_message: Optional[str] = None


class StudentProfileList(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StudentProfileResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class CityCount(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    city: str
    count: int


class StateCount(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    state_province: str
    count: int


class RegistrationStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_registrations: int
    registrations_today: int
    registrations_this_week: int
    registrations_this_month: int
    top_cities: List[CityCount]
    top_states: List[StateCount]