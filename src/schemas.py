from pydantic import BaseModel, Field, ConfigDict, field_validator
from typing import Optional, List, Literal
from datetime import datetime, date
from enum import Enum

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Patient schemas
class PatientBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    middle_name: Optional[str] = Field(None, max_length=100)
    date_of_birth: date
    gender: Literal["male", "female", "other", "unknown"]
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    address: Optional[str] = Field(None, max_length=500)
    emergency_contact: Optional[str] = Field(None, max_length=200)
    insurance_info: Optional[str] = Field(None, max_length=300)
    primary_provider_id: Optional[str] = None
    status: Literal["active", "inactive", "deceased"] = "active"

class PatientCreate(PatientBase):
    pass

class PatientUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    middle_name: Optional[str] = Field(None, max_length=100)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal["male", "female", "other", "unknown"]] = None
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    address: Optional[str] = Field(None, max_length=500)
    emergency_contact: Optional[str] = Field(None, max_length=200)
    insurance_info: Optional[str] = Field(None, max_length=300)
    primary_provider_id: Optional[str] = None
    status: Optional[Literal["active", "inactive", "deceased"]] = None

class PatientResponse(PatientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    mrn: str
    primary_provider_name: Optional[str] = None
    age: int
    created_at: datetime
    updated_at: datetime

# Clinical Note schemas
class ClinicalNoteBase(BaseModel):
    patient_id: str
    provider_id: str
    note_type: Literal["progress", "consultation", "discharge", "admission"]
    content: str = Field(min_length=10)
    diagnosis: Optional[str] = Field(None, max_length=500)
    treatment_plan: Optional[str] = Field(None, max_length=1000)

class ClinicalNoteCreate(ClinicalNoteBase):
    pass

class ClinicalNoteUpdate(BaseModel):
    note_type: Optional[Literal["progress", "consultation", "discharge", "admission"]] = None
    content: Optional[str] = Field(None, min_length=10)
    diagnosis: Optional[str] = Field(None, max_length=500)
    treatment_plan: Optional[str] = Field(None, max_length=1000)

class ClinicalNoteResponse(ClinicalNoteBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_name: Optional[str] = None
    provider_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Provider schemas
class ProviderBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    specialty: Literal["cardiology", "neurology", "orthopedics", "pediatrics", "internal_medicine", "emergency_medicine"]
    license_number: str = Field(max_length=50)
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    department: Optional[str] = Field(None, max_length=100)
    status: Literal["active", "inactive"] = "active"

class ProviderCreate(ProviderBase):
    pass

class ProviderUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    specialty: Optional[Literal["cardiology", "neurology", "orthopedics", "pediatrics", "internal_medicine", "emergency_medicine"]] = None
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    department: Optional[str] = Field(None, max_length=100)
    status: Optional[Literal["active", "inactive"]] = None

class ProviderResponse(ProviderBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    full_name: str
    patient_count: int
    created_at: datetime
    updated_at: datetime