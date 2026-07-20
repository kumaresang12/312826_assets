from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, Literal
from datetime import datetime, date

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Patient schemas
class PatientBase(BaseModel):
    first_name: str = Field(..., max_length=50)
    last_name: str = Field(..., max_length=50)
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    phone: str = Field(..., max_length=20)
    email: Optional[str] = Field(None, max_length=100)
    address: Optional[str] = Field(None, max_length=200)
    emergency_contact_name: Optional[str] = Field(None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    insurance_provider: Optional[str] = Field(None, max_length=100)
    insurance_number: Optional[str] = Field(None, max_length=50)
    room_number: Optional[str] = Field(None, max_length=10)
    admission_status: Literal["active", "discharged", "admitted"] = "active"

class PatientRequest(PatientBase):
    pass

class PatientUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=50)
    last_name: Optional[str] = Field(None, max_length=50)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal["male", "female", "other"]] = None
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=100)
    address: Optional[str] = Field(None, max_length=200)
    emergency_contact_name: Optional[str] = Field(None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    insurance_provider: Optional[str] = Field(None, max_length=100)
    insurance_number: Optional[str] = Field(None, max_length=50)
    room_number: Optional[str] = Field(None, max_length=10)
    admission_status: Optional[Literal["active", "discharged", "admitted"]] = None

class PatientResponse(PatientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    mrn: str = Field(..., max_length=20)
    created_at: datetime
    updated_at: datetime

# Medication schemas
class MedicationBase(BaseModel):
    name: str = Field(..., max_length=100)
    ndc: str = Field(..., max_length=20)
    strength: str = Field(..., max_length=50)
    dosage_form: Literal["tablet", "capsule", "liquid", "injection", "topical"]
    therapeutic_class: str = Field(..., max_length=100)
    manufacturer: Optional[str] = Field(None, max_length=100)
    warnings: Optional[str] = None
    interactions: Optional[str] = None
    is_controlled: bool = False
    is_active: bool = True

class MedicationRequest(MedicationBase):
    pass

class MedicationUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    ndc: Optional[str] = Field(None, max_length=20)
    strength: Optional[str] = Field(None, max_length=50)
    dosage_form: Optional[Literal["tablet", "capsule", "liquid", "injection", "topical"]] = None
    therapeutic_class: Optional[str] = Field(None, max_length=100)
    manufacturer: Optional[str] = Field(None, max_length=100)
    warnings: Optional[str] = None
    interactions: Optional[str] = None
    is_controlled: Optional[bool] = None
    is_active: Optional[bool] = None

class MedicationResponse(MedicationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Vital Sign schemas
class VitalSignBase(BaseModel):
    patient_id: str
    type: Literal["blood_pressure", "heart_rate", "temperature", "respiratory_rate", "oxygen_saturation"]
    value: str = Field(..., max_length=50)
    unit: Optional[str] = Field(None, max_length=20)
    notes: Optional[str] = Field(None, max_length=500)
    recorded_by: Optional[str] = Field(None, max_length=100)

class VitalSignRequest(VitalSignBase):
    pass

class VitalSignUpdate(BaseModel):
    patient_id: Optional[str] = None
    type: Optional[Literal["blood_pressure", "heart_rate", "temperature", "respiratory_rate", "oxygen_saturation"]] = None
    value: Optional[str] = Field(None, max_length=50)
    unit: Optional[str] = Field(None, max_length=20)
    notes: Optional[str] = Field(None, max_length=500)
    recorded_by: Optional[str] = Field(None, max_length=100)

class VitalSignResponse(VitalSignBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    recorded_at: datetime
    created_at: datetime
    updated_at: datetime