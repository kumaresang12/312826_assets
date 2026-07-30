from datetime import date, datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field, EmailStr


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Patient Schemas
class PatientBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    phone: str = Field(max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    address_street: Optional[str] = Field(default=None, max_length=255)
    address_city: Optional[str] = Field(default=None, max_length=100)
    address_state: Optional[str] = Field(default=None, max_length=50)
    address_zip: Optional[str] = Field(default=None, max_length=20)


class PatientCreate(PatientBase):
    pass


class PatientUpdate(BaseModel):
    phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    address_street: Optional[str] = Field(default=None, max_length=255)
    address_city: Optional[str] = Field(default=None, max_length=100)
    address_state: Optional[str] = Field(default=None, max_length=50)
    address_zip: Optional[str] = Field(default=None, max_length=20)


class PatientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    patient_number: str
    first_name: str
    last_name: str
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    phone: str
    email: Optional[str] = None
    address_street: Optional[str] = None
    address_city: Optional[str] = None
    address_state: Optional[str] = None
    address_zip: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class PatientListResponse(BaseModel):
    items: List[PatientResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Provider Schemas
class ProviderBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    specialty: Literal["general_practice", "cardiology", "dermatology", "orthopedics", "pediatrics"]
    phone: str = Field(max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    is_active: bool = True


class ProviderCreate(ProviderBase):
    pass


class ProviderUpdate(BaseModel):
    phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    is_active: Optional[bool] = None


class ProviderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    first_name: str
    last_name: str
    specialty: Literal["general_practice", "cardiology", "dermatology", "orthopedics", "pediatrics"]
    phone: str
    email: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class ProviderListResponse(BaseModel):
    items: List[ProviderResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class AvailabilitySlot(BaseModel):
    date: date
    start_time: str
    end_time: str
    is_available: bool


class ProviderAvailabilityResponse(BaseModel):
    provider_id: str
    provider_name: str
    slots: List[AvailabilitySlot]


# Appointment Schemas
class AppointmentBase(BaseModel):
    patient_id: str
    provider_id: str
    appointment_date: date
    start_time: str
    appointment_type: Literal["consultation", "follow_up", "procedure", "checkup"]
    reason: Optional[str] = Field(default=None, max_length=500)


class AppointmentCreate(AppointmentBase):
    pass


class AppointmentUpdate(BaseModel):
    appointment_date: Optional[date] = None
    start_time: Optional[str] = None
    appointment_type: Optional[Literal["consultation", "follow_up", "procedure", "checkup"]] = None
    reason: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["scheduled", "completed", "no_show"]] = None


class AppointmentCancelRequest(BaseModel):
    cancellation_reason: str = Field(max_length=500)


class AppointmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    patient_id: str
    patient_name: str
    provider_id: str
    provider_name: str
    appointment_date: date
    start_time: str
    end_time: str
    appointment_type: Literal["consultation", "follow_up", "procedure", "checkup"]
    status: Literal["scheduled", "completed", "cancelled", "no_show"]
    reason: Optional[str] = None
    cancellation_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class AppointmentListResponse(BaseModel):
    items: List[AppointmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int