from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date

# Error Response Schema
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Patient Schemas
class PatientBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    date_of_birth: date
    gender: Literal['male', 'female', 'other']
    phone: str = Field(max_length=20)
    email: str = Field(max_length=255)
    address: Optional[str] = Field(default=None, max_length=500)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    insurance_provider: Optional[str] = Field(default=None, max_length=100)
    insurance_policy_number: Optional[str] = Field(default=None, max_length=50)
    medical_history: Optional[str] = None

class PatientRequest(PatientBase):
    pass

class PatientUpdateRequest(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    address: Optional[str] = Field(default=None, max_length=500)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    insurance_provider: Optional[str] = Field(default=None, max_length=100)
    insurance_policy_number: Optional[str] = Field(default=None, max_length=50)
    medical_history: Optional[str] = None
    status: Optional[Literal['active', 'inactive', 'deceased']] = None

class PatientResponse(PatientBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    patient_number: str
    status: Literal['active', 'inactive', 'deceased']
    created_at: datetime
    updated_at: datetime

# Doctor Schemas
class DoctorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    specialization: str = Field(max_length=100)
    phone: str = Field(max_length=20)
    email: str = Field(max_length=255)

# Appointment Schemas
class AppointmentBase(BaseModel):
    patient_id: str
    doctor_id: str
    appointment_datetime: datetime
    reason: str = Field(max_length=500)
    notes: Optional[str] = None

class AppointmentRequest(AppointmentBase):
    pass

class AppointmentUpdateRequest(BaseModel):
    appointment_datetime: Optional[datetime] = None
    reason: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = None
    status: Optional[Literal['scheduled', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show']] = None

class AppointmentResponse(AppointmentBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    patient_name: str
    doctor_name: str
    status: Literal['scheduled', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show']
    created_at: datetime
    updated_at: datetime

# Bed Schemas
class BedResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    bed_number: str = Field(max_length=10)
    ward: str = Field(max_length=100)
    room_number: str = Field(max_length=10)
    bed_type: Literal['general', 'icu', 'private', 'semi_private']
    status: Literal['available', 'occupied', 'maintenance']
    patient_name: Optional[str] = None

# Admission Schemas
class AdmissionBase(BaseModel):
    patient_id: str
    bed_id: str
    admission_reason: str = Field(max_length=500)
    admitting_doctor_id: str
    expected_discharge_date: Optional[date] = None

class AdmissionRequest(AdmissionBase):
    pass

class AdmissionUpdateRequest(BaseModel):
    bed_id: Optional[str] = None
    admission_reason: Optional[str] = Field(default=None, max_length=500)
    expected_discharge_date: Optional[date] = None
    actual_discharge_date: Optional[date] = None
    discharge_notes: Optional[str] = None
    status: Optional[Literal['admitted', 'discharged', 'transferred']] = None

class AdmissionResponse(AdmissionBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    patient_name: str
    bed_number: str
    ward: str
    admission_date: datetime
    admitting_doctor_name: str
    actual_discharge_date: Optional[date] = None
    discharge_notes: Optional[str] = None
    status: Literal['admitted', 'discharged', 'transferred']
    created_at: datetime
    updated_at: datetime

# Prescription Schemas
class PrescriptionBase(BaseModel):
    patient_id: str
    doctor_id: str
    medication_name: str = Field(max_length=200)
    dosage: str = Field(max_length=100)
    frequency: str = Field(max_length=100)
    duration_days: int = Field(ge=1)
    instructions: Optional[str] = None
    notes: Optional[str] = None

class PrescriptionRequest(PrescriptionBase):
    pass

class PrescriptionUpdateRequest(BaseModel):
    dosage: Optional[str] = Field(default=None, max_length=100)
    frequency: Optional[str] = Field(default=None, max_length=100)
    duration_days: Optional[int] = Field(default=None, ge=1)
    instructions: Optional[str] = None
    notes: Optional[str] = None
    status: Optional[Literal['active', 'completed', 'cancelled']] = None

class PrescriptionResponse(PrescriptionBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    prescription_number: str
    patient_name: str
    doctor_name: str
    status: Literal['active', 'completed', 'cancelled']
    prescribed_date: date
    created_at: datetime
    updated_at: datetime

# Pagination Schema
class PaginationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    items: List[Any]
    total: int
    page: int
    page_size: int