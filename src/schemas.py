from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal
from datetime import datetime, date

# Error Response Schema
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    status_code: int = Field(..., example=422)
    error_type: str = Field(..., example="validation_error")
    message: str = Field(..., example="Invalid input")
    details: Optional[dict] = Field(None)

# Patient Schemas
class PatientBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    mrn: Optional[str] = Field(None, max_length=20)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    middle_name: Optional[str] = Field(None, max_length=100)
    date_of_birth: date
    gender: Literal["male", "female", "other", "unknown"]
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    address: Optional[str] = Field(None, max_length=500)
    emergency_contact_name: Optional[str] = Field(None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    insurance_provider: Optional[str] = Field(None, max_length=200)
    insurance_member_id: Optional[str] = Field(None, max_length=100)
    admission_status: Literal["admitted", "discharged", "observation"] = "admitted"
    department: Optional[Literal["emergency", "icu", "medical", "surgical", "pacu"]] = None

class PatientRequest(PatientBase):
    pass

class PatientUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    middle_name: Optional[str] = Field(None, max_length=100)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal["male", "female", "other", "unknown"]] = None
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    address: Optional[str] = Field(None, max_length=500)
    emergency_contact_name: Optional[str] = Field(None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    insurance_provider: Optional[str] = Field(None, max_length=200)
    insurance_member_id: Optional[str] = Field(None, max_length=100)
    admission_status: Optional[Literal["admitted", "discharged", "observation"]] = None
    department: Optional[Literal["emergency", "icu", "medical", "surgical", "pacu"]] = None

class PatientResponse(PatientBase):
    id: str
    mrn: str  # Auto-generated, so always present in response
    created_at: datetime
    updated_at: datetime

# Observation Schemas
class ObservationBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    patient_id: str
    observation_type: Literal["vital_signs", "assessment", "intake_output"]
    code: Optional[str] = Field(None, max_length=50)
    display: Optional[str] = Field(None, max_length=200)
    value: str = Field(..., max_length=500)
    unit: Optional[str] = Field(None, max_length=50)
    notes: Optional[str] = Field(None, max_length=1000)
    recorded_by: Optional[str] = Field(None, max_length=200)
    recorded_at: Optional[datetime] = None

class ObservationRequest(ObservationBase):
    pass

class ObservationUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    observation_type: Optional[Literal["vital_signs", "assessment", "intake_output"]] = None
    code: Optional[str] = Field(None, max_length=50)
    display: Optional[str] = Field(None, max_length=200)
    value: Optional[str] = Field(None, max_length=500)
    unit: Optional[str] = Field(None, max_length=50)
    notes: Optional[str] = Field(None, max_length=1000)
    recorded_by: Optional[str] = Field(None, max_length=200)
    recorded_at: Optional[datetime] = None

class ObservationResponse(ObservationBase):
    id: str
    created_at: datetime
    updated_at: datetime

# Medication Order Schemas
class MedicationOrderBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    patient_id: str
    medication_name: str = Field(..., max_length=200)
    rxnorm_code: Optional[str] = Field(None, max_length=50)
    dosage: str = Field(..., max_length=100)
    frequency: str = Field(..., max_length=100)
    route: Optional[str] = Field(None, max_length=50)
    instructions: Optional[str] = Field(None, max_length=1000)
    indication: Optional[str] = Field(None, max_length=500)
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    ordered_by: str = Field(..., max_length=200)
    status: Literal["active", "completed", "discontinued", "draft"] = "draft"

class MedicationOrderRequest(MedicationOrderBase):
    pass

class MedicationOrderUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    medication_name: Optional[str] = Field(None, max_length=200)
    rxnorm_code: Optional[str] = Field(None, max_length=50)
    dosage: Optional[str] = Field(None, max_length=100)
    frequency: Optional[str] = Field(None, max_length=100)
    route: Optional[str] = Field(None, max_length=50)
    instructions: Optional[str] = Field(None, max_length=1000)
    indication: Optional[str] = Field(None, max_length=500)
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    ordered_by: Optional[str] = Field(None, max_length=200)
    status: Optional[Literal["active", "completed", "discontinued", "draft"]] = None

class MedicationOrderResponse(MedicationOrderBase):
    id: str
    order_number: str  # Auto-generated, so always present in response
    created_at: datetime
    updated_at: datetime

# Status Update Schema
class MedicationOrderStatusUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    status: Literal["active", "completed", "discontinued", "draft"]
    reason: Optional[str] = Field(None, max_length=500)