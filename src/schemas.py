from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal
from datetime import datetime, date

# Error Response Schema
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Patient Schemas
class PatientBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    phone: str = Field(..., max_length=20)
    email: str = Field(..., max_length=255)
    address: Optional[str] = Field(None, max_length=500)
    emergency_contact_name: Optional[str] = Field(None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    insurance_id: Optional[str] = Field(None, max_length=50)
    status: Literal["active", "inactive", "deceased"] = "active"

class PatientCreate(PatientBase):
    pass

class PatientUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal["male", "female", "other"]] = None
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    address: Optional[str] = Field(None, max_length=500)
    emergency_contact_name: Optional[str] = Field(None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    insurance_id: Optional[str] = Field(None, max_length=50)
    status: Optional[Literal["active", "inactive", "deceased"]] = None

class PatientResponse(PatientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    mrn: str
    created_at: datetime
    updated_at: datetime

# Appointment Schemas
class AppointmentBase(BaseModel):
    patient_id: str
    doctor_id: str
    appointment_date: datetime
    appointment_type: str = Field(..., max_length=100)
    duration_minutes: int = Field(30, ge=15, le=480)
    notes: Optional[str] = Field(None, max_length=1000)
    status: Literal["scheduled", "completed", "cancelled", "no_show"] = "scheduled"

class AppointmentCreate(AppointmentBase):
    pass

class AppointmentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    patient_id: Optional[str] = None
    doctor_id: Optional[str] = None
    appointment_date: Optional[datetime] = None
    appointment_type: Optional[str] = Field(None, max_length=100)
    duration_minutes: Optional[int] = Field(None, ge=15, le=480)
    notes: Optional[str] = Field(None, max_length=1000)
    status: Optional[Literal["scheduled", "completed", "cancelled", "no_show"]] = None

class AppointmentResponse(AppointmentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_name: str
    doctor_name: str
    created_at: datetime
    updated_at: datetime

# Staff Schemas
class StaffBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    role: Literal["doctor", "nurse", "admin", "lab_tech", "pharmacist"]
    department: str = Field(..., max_length=100)
    specialization: Optional[str] = Field(None, max_length=100)
    license_number: Optional[str] = Field(None, max_length=50)
    email: str = Field(..., max_length=255)
    phone: str = Field(..., max_length=20)
    hire_date: Optional[date] = None
    status: Literal["active", "inactive", "on_leave"] = "active"

class StaffCreate(StaffBase):
    pass

class StaffUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    role: Optional[Literal["doctor", "nurse", "admin", "lab_tech", "pharmacist"]] = None
    department: Optional[str] = Field(None, max_length=100)
    specialization: Optional[str] = Field(None, max_length=100)
    license_number: Optional[str] = Field(None, max_length=50)
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    hire_date: Optional[date] = None
    status: Optional[Literal["active", "inactive", "on_leave"]] = None

class StaffResponse(StaffBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_id: str
    created_at: datetime
    updated_at: datetime

# Lab Result Schemas
class LabResultBase(BaseModel):
    patient_id: str
    ordered_by: str
    test_type: str = Field(..., max_length=100)
    test_description: Optional[str] = Field(None, max_length=500)
    specimen_type: Optional[str] = Field(None, max_length=100)
    collection_date: Optional[datetime] = None
    results: Optional[str] = Field(None, max_length=2000)
    reference_range: Optional[str] = Field(None, max_length=200)
    abnormal_flag: bool = False
    notes: Optional[str] = Field(None, max_length=1000)
    status: Literal["pending", "completed", "cancelled"] = "pending"

class LabResultCreate(LabResultBase):
    pass

class LabResultUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    test_type: Optional[str] = Field(None, max_length=100)
    test_description: Optional[str] = Field(None, max_length=500)
    specimen_type: Optional[str] = Field(None, max_length=100)
    collection_date: Optional[datetime] = None
    results: Optional[str] = Field(None, max_length=2000)
    reference_range: Optional[str] = Field(None, max_length=200)
    abnormal_flag: Optional[bool] = None
    notes: Optional[str] = Field(None, max_length=1000)
    status: Optional[Literal["pending", "completed", "cancelled"]] = None

class LabResultResponse(LabResultBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    test_id: str
    patient_name: str
    doctor_name: str
    created_at: datetime
    updated_at: datetime