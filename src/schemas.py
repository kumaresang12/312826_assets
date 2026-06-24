"""Pydantic schemas for request/response validation."""
from datetime import datetime, date
from typing import Optional, List, Any
from pydantic import BaseModel, ConfigDict, Field
from typing import Literal


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Patient Schemas
class PatientBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    phone_number: str = Field(..., max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    address: Optional[str] = Field(default=None, max_length=500)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    insurance_provider: Optional[str] = Field(default=None, max_length=200)
    insurance_policy_number: Optional[str] = Field(default=None, max_length=100)
    blood_type: Optional[Literal["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]] = None
    allergies: Optional[str] = Field(default=None, max_length=1000)


class PatientCreate(PatientBase):
    pass


class PatientUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal["male", "female", "other"]] = None
    phone_number: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    address: Optional[str] = Field(default=None, max_length=500)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    insurance_provider: Optional[str] = Field(default=None, max_length=200)
    insurance_policy_number: Optional[str] = Field(default=None, max_length=100)
    blood_type: Optional[Literal["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]] = None
    allergies: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["active", "discharged", "deceased"]] = None


class PatientResponse(PatientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    mrn: str
    status: Literal["active", "discharged", "deceased"]
    created_at: datetime
    updated_at: datetime


class PatientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PatientResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Doctor Schemas
class DoctorBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    department: Literal["cardiology", "neurology", "orthopedics", "pediatrics", "general_medicine", "emergency", "surgery"]
    specialization: str = Field(..., max_length=200)
    phone_number: str = Field(..., max_length=20)
    email: str = Field(..., max_length=255)
    license_number: Optional[str] = Field(default=None, max_length=50)
    years_of_experience: Optional[int] = Field(default=None, ge=0)


class DoctorCreate(DoctorBase):
    pass


class DoctorUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    department: Optional[Literal["cardiology", "neurology", "orthopedics", "pediatrics", "general_medicine", "emergency", "surgery"]] = None
    specialization: Optional[str] = Field(default=None, max_length=200)
    phone_number: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    license_number: Optional[str] = Field(default=None, max_length=50)
    years_of_experience: Optional[int] = Field(default=None, ge=0)
    status: Optional[Literal["active", "on_leave", "inactive"]] = None


class DoctorResponse(DoctorBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_id: str
    status: Literal["active", "on_leave", "inactive"]
    created_at: datetime
    updated_at: datetime


class DoctorListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DoctorResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Appointment Schemas
class AppointmentBase(BaseModel):
    patient_id: str
    doctor_id: str
    scheduled_at: datetime
    appointment_type: Literal["consultation", "follow_up", "emergency", "routine_checkup", "procedure"]
    duration_minutes: int = Field(..., ge=15, le=480)
    reason: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=2000)


class AppointmentCreate(AppointmentBase):
    pass


class AppointmentUpdate(BaseModel):
    doctor_id: Optional[str] = None
    scheduled_at: Optional[datetime] = None
    appointment_type: Optional[Literal["consultation", "follow_up", "emergency", "routine_checkup", "procedure"]] = None
    duration_minutes: Optional[int] = Field(default=None, ge=15, le=480)
    reason: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["scheduled", "checked_in", "in_progress", "completed", "cancelled", "no_show"]] = None


class AppointmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    appointment_number: str
    patient_id: str
    patient_name: str
    doctor_id: str
    doctor_name: str
    scheduled_at: datetime
    appointment_type: Literal["consultation", "follow_up", "emergency", "routine_checkup", "procedure"]
    duration_minutes: int
    reason: Optional[str] = None
    notes: Optional[str] = None
    status: Literal["scheduled", "checked_in", "in_progress", "completed", "cancelled", "no_show"]
    created_at: datetime
    updated_at: datetime


class AppointmentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AppointmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Medical Record Schemas
class MedicalRecordBase(BaseModel):
    patient_id: str
    doctor_id: str
    appointment_id: Optional[str] = None
    record_type: Literal["consultation", "lab_result", "prescription", "diagnosis", "procedure"]
    record_date: date
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=5000)
    diagnosis: Optional[str] = Field(default=None, max_length=1000)
    treatment: Optional[str] = Field(default=None, max_length=2000)
    medications: Optional[str] = Field(default=None, max_length=2000)
    follow_up_instructions: Optional[str] = Field(default=None, max_length=1000)


class MedicalRecordCreate(MedicalRecordBase):
    pass


class MedicalRecordUpdate(BaseModel):
    record_type: Optional[Literal["consultation", "lab_result", "prescription", "diagnosis", "procedure"]] = None
    record_date: Optional[date] = None
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=5000)
    diagnosis: Optional[str] = Field(default=None, max_length=1000)
    treatment: Optional[str] = Field(default=None, max_length=2000)
    medications: Optional[str] = Field(default=None, max_length=2000)
    follow_up_instructions: Optional[str] = Field(default=None, max_length=1000)


class MedicalRecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    record_number: str
    patient_id: str
    patient_name: str
    doctor_id: str
    doctor_name: str
    appointment_id: Optional[str] = None
    record_type: Literal["consultation", "lab_result", "prescription", "diagnosis", "procedure"]
    record_date: date
    title: str
    description: Optional[str] = None
    diagnosis: Optional[str] = None
    treatment: Optional[str] = None
    medications: Optional[str] = None
    follow_up_instructions: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class MedicalRecordListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MedicalRecordResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Stats
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_patients: int
    active_patients: int
    total_doctors: int
    active_doctors: int
    appointments_today: int
    appointments_scheduled: int
    appointments_completed_today: int
    recent_records: int