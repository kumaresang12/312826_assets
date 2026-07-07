from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date

class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

class PatientBase(BaseModel):
    mrn: Optional[str] = Field(None, max_length=20)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    date_of_birth: date
    gender: Literal['male', 'female', 'other', 'unknown']
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    address: Optional[str] = Field(None, max_length=500)
    emergency_contact_name: Optional[str] = Field(None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    insurance_provider: Optional[str] = Field(None, max_length=100)
    insurance_id: Optional[str] = Field(None, max_length=50)
    status: Literal['active', 'inactive', 'deceased'] = 'active'

class PatientCreate(PatientBase):
    pass

class PatientUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    mrn: Optional[str] = Field(None, max_length=20)
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal['male', 'female', 'other', 'unknown']] = None
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    address: Optional[str] = Field(None, max_length=500)
    emergency_contact_name: Optional[str] = Field(None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    insurance_provider: Optional[str] = Field(None, max_length=100)
    insurance_id: Optional[str] = Field(None, max_length=50)
    status: Optional[Literal['active', 'inactive', 'deceased']] = None

class PatientResponse(PatientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

class EncounterBase(BaseModel):
    patient_id: str
    type: Literal['inpatient', 'outpatient', 'emergency', 'telehealth']
    scheduled_date: datetime
    provider_name: Optional[str] = Field(None, max_length=200)
    department: Optional[str] = Field(None, max_length=100)
    chief_complaint: Optional[str] = Field(None, max_length=500)
    notes: Optional[str] = None
    status: Literal['scheduled', 'in_progress', 'completed', 'cancelled'] = 'scheduled'

class EncounterCreate(EncounterBase):
    pass

class EncounterUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    patient_id: Optional[str] = None
    type: Optional[Literal['inpatient', 'outpatient', 'emergency', 'telehealth']] = None
    scheduled_date: Optional[datetime] = None
    provider_name: Optional[str] = Field(None, max_length=200)
    department: Optional[str] = Field(None, max_length=100)
    chief_complaint: Optional[str] = Field(None, max_length=500)
    notes: Optional[str] = None
    status: Optional[Literal['scheduled', 'in_progress', 'completed', 'cancelled']] = None

class EncounterResponse(EncounterBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    encounter_number: str
    created_at: datetime
    updated_at: datetime

class OrderBase(BaseModel):
    patient_id: str
    encounter_id: str
    type: Literal['lab', 'imaging', 'medication', 'procedure']
    description: str = Field(..., max_length=500)
    provider_name: Optional[str] = Field(None, max_length=200)
    priority: Literal['routine', 'urgent', 'stat'] = 'routine'
    instructions: Optional[str] = None
    status: Literal['ordered', 'in_progress', 'completed', 'cancelled'] = 'ordered'

class OrderCreate(OrderBase):
    pass

class OrderUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    patient_id: Optional[str] = None
    encounter_id: Optional[str] = None
    type: Optional[Literal['lab', 'imaging', 'medication', 'procedure']] = None
    description: Optional[str] = Field(None, max_length=500)
    provider_name: Optional[str] = Field(None, max_length=200)
    priority: Optional[Literal['routine', 'urgent', 'stat']] = None
    instructions: Optional[str] = None
    status: Optional[Literal['ordered', 'in_progress', 'completed', 'cancelled']] = None

class OrderResponse(OrderBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    order_number: str
    created_at: datetime
    updated_at: datetime