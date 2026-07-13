from pydantic import BaseModel, Field, ConfigDict, field_validator
from typing import Optional, Literal
from datetime import datetime, date
from decimal import Decimal

# Error Response Schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Doctor Schemas
class DoctorBase(BaseModel):
    name: str = Field(max_length=255)
    specialization: Literal['cardiology', 'neurology', 'orthopedics', 'pediatrics', 'general']
    email: str = Field(max_length=255)
    phone: str = Field(max_length=20)
    license_number: Optional[str] = Field(default=None, max_length=50)
    status: Literal['active', 'inactive', 'on_leave'] = 'active'

    @field_validator('email')
    @classmethod
    def validate_email(cls, v: str) -> str:
        if '@' not in v:
            raise ValueError('Invalid email format')
        return v

class DoctorCreate(DoctorBase):
    pass

class DoctorUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255)
    specialization: Optional[Literal['cardiology', 'neurology', 'orthopedics', 'pediatrics', 'general']] = None
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    license_number: Optional[str] = Field(default=None, max_length=50)
    status: Optional[Literal['active', 'inactive', 'on_leave']] = None

    @field_validator('email')
    @classmethod
    def validate_email(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and '@' not in v:
            raise ValueError('Invalid email format')
        return v

class DoctorResponse(DoctorBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Schedule Schemas
class ScheduleBase(BaseModel):
    doctor_id: str
    date: date
    start_time: str = Field(pattern=r'^([01]?[0-9]|2[0-3]):[0-5][0-9]$')
    end_time: str = Field(pattern=r'^([01]?[0-9]|2[0-3]):[0-5][0-9]$')
    status: Literal['available', 'booked', 'blocked'] = 'available'
    notes: Optional[str] = Field(default=None, max_length=500)

    @field_validator('end_time')
    @classmethod
    def validate_end_time(cls, v: str, info) -> str:
        if 'start_time' in info.data:
            start_time = info.data['start_time']
            if v <= start_time:
                raise ValueError('End time must be after start time')
        return v

class ScheduleCreate(ScheduleBase):
    pass

class ScheduleUpdate(BaseModel):
    doctor_id: Optional[str] = None
    date: Optional[date] = None
    start_time: Optional[str] = Field(default=None, pattern=r'^([01]?[0-9]|2[0-3]):[0-5][0-9]$')
    end_time: Optional[str] = Field(default=None, pattern=r'^([01]?[0-9]|2[0-3]):[0-5][0-9]$')
    status: Optional[Literal['available', 'booked', 'blocked']] = None
    notes: Optional[str] = Field(default=None, max_length=500)

    @field_validator('end_time')
    @classmethod
    def validate_end_time(cls, v: Optional[str], info) -> Optional[str]:
        if v is not None and 'start_time' in info.data and info.data['start_time'] is not None:
            start_time = info.data['start_time']
            if v <= start_time:
                raise ValueError('End time must be after start time')
        return v

class ScheduleResponse(ScheduleBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    doctor_name: str
    created_at: datetime
    updated_at: datetime

# Bill Schemas
class BillBase(BaseModel):
    patient_name: str = Field(max_length=255)
    patient_email: Optional[str] = Field(default=None, max_length=255)
    patient_phone: Optional[str] = Field(default=None, max_length=20)
    services: str = Field(max_length=1000)
    amount: Decimal = Field(ge=0)
    due_date: Optional[date] = None
    status: Literal['draft', 'sent', 'paid', 'overdue', 'cancelled'] = 'draft'
    notes: Optional[str] = Field(default=None, max_length=500)

    @field_validator('patient_email')
    @classmethod
    def validate_email(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and '@' not in v:
            raise ValueError('Invalid email format')
        return v

    @field_validator('amount')
    @classmethod
    def validate_amount(cls, v: Decimal) -> Decimal:
        if v <= 0:
            raise ValueError('Amount must be greater than 0')
        return v

class BillCreate(BillBase):
    pass

class BillUpdate(BaseModel):
    patient_name: Optional[str] = Field(default=None, max_length=255)
    patient_email: Optional[str] = Field(default=None, max_length=255)
    patient_phone: Optional[str] = Field(default=None, max_length=20)
    services: Optional[str] = Field(default=None, max_length=1000)
    amount: Optional[Decimal] = Field(default=None, ge=0)
    due_date: Optional[date] = None
    status: Optional[Literal['draft', 'sent', 'paid', 'overdue', 'cancelled']] = None
    notes: Optional[str] = Field(default=None, max_length=500)

    @field_validator('patient_email')
    @classmethod
    def validate_email(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and '@' not in v:
            raise ValueError('Invalid email format')
        return v

    @field_validator('amount')
    @classmethod
    def validate_amount(cls, v: Optional[Decimal]) -> Optional[Decimal]:
        if v is not None and v <= 0:
            raise ValueError('Amount must be greater than 0')
        return v

class BillResponse(BillBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    bill_number: str
    is_overdue: bool
    created_at: datetime
    updated_at: datetime