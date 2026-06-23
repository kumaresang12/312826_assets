from datetime import datetime, date
from typing import Optional, List, Any
from pydantic import BaseModel, Field, ConfigDict
from typing import Literal


# Error Response
class ErrorResponse(BaseModel):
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
    phone: str = Field(..., max_length=20)
    email: str = Field(..., max_length=255)
    address: Optional[str] = Field(default=None, max_length=500)
    blood_type: Optional[Literal["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]] = None
    allergies: Optional[str] = Field(default=None, max_length=1000)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    insurance_provider: Optional[str] = Field(default=None, max_length=200)
    insurance_number: Optional[str] = Field(default=None, max_length=100)


class PatientCreate(PatientBase):
    pass


class PatientUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal["male", "female", "other"]] = None
    phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    address: Optional[str] = Field(default=None, max_length=500)
    blood_type: Optional[Literal["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]] = None
    allergies: Optional[str] = Field(default=None, max_length=1000)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    insurance_provider: Optional[str] = Field(default=None, max_length=200)
    insurance_number: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal["active", "inactive", "discharged"]] = None


class PatientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    patient_number: str
    first_name: str
    last_name: str
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    phone: str
    email: str
    address: Optional[str] = None
    blood_type: Optional[Literal["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]] = None
    allergies: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    insurance_provider: Optional[str] = None
    insurance_number: Optional[str] = None
    status: Literal["active", "inactive", "discharged"]
    created_at: datetime
    updated_at: datetime


class PatientListResponse(BaseModel):
    items: List[PatientResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Doctor Schemas
class DoctorBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    specialization: Literal["general_practice", "cardiology", "neurology", "orthopedics", "pediatrics", "dermatology"]
    phone: str = Field(..., max_length=20)
    email: str = Field(..., max_length=255)
    license_number: str = Field(..., max_length=50)
    office_number: Optional[str] = Field(default=None, max_length=20)
    consultation_fee: Optional[float] = Field(default=None, ge=0)


class DoctorCreate(DoctorBase):
    pass


class DoctorUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    specialization: Optional[Literal["general_practice", "cardiology", "neurology", "orthopedics", "pediatrics", "dermatology"]] = None
    phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    license_number: Optional[str] = Field(default=None, max_length=50)
    office_number: Optional[str] = Field(default=None, max_length=20)
    consultation_fee: Optional[float] = Field(default=None, ge=0)
    status: Optional[Literal["available", "on_leave", "busy"]] = None


class DoctorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    employee_id: str
    first_name: str
    last_name: str
    specialization: Literal["general_practice", "cardiology", "neurology", "orthopedics", "pediatrics", "dermatology"]
    phone: str
    email: str
    license_number: str
    office_number: Optional[str] = None
    consultation_fee: Optional[float] = None
    status: Literal["available", "on_leave", "busy"]
    created_at: datetime
    updated_at: datetime


class DoctorListResponse(BaseModel):
    items: List[DoctorResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Appointment Schemas
class AppointmentBase(BaseModel):
    patient_id: str
    doctor_id: str
    appointment_date: date
    appointment_time: str = Field(..., pattern=r"^([01]?[0-9]|2[0-3]):[0-5][0-9]$")
    duration_minutes: int = Field(..., ge=15, le=120)
    reason: str = Field(..., max_length=500)
    notes: Optional[str] = Field(default=None, max_length=1000)


class AppointmentCreate(AppointmentBase):
    pass


class AppointmentUpdate(BaseModel):
    appointment_date: Optional[date] = None
    appointment_time: Optional[str] = Field(default=None, pattern=r"^([01]?[0-9]|2[0-3]):[0-5][0-9]$")
    duration_minutes: Optional[int] = Field(default=None, ge=15, le=120)
    reason: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["scheduled", "confirmed", "in_progress", "completed", "cancelled", "no_show"]] = None


class AppointmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    appointment_number: str
    patient_id: str
    patient_name: Optional[str] = None
    doctor_id: str
    doctor_name: Optional[str] = None
    appointment_date: date
    appointment_time: str
    duration_minutes: int
    reason: str
    notes: Optional[str] = None
    status: Literal["scheduled", "confirmed", "in_progress", "completed", "cancelled", "no_show"]
    created_at: datetime
    updated_at: datetime


class AppointmentListResponse(BaseModel):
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
    record_type: Literal["consultation", "diagnosis", "prescription", "lab_result", "procedure"]
    record_date: date
    diagnosis: str = Field(..., max_length=1000)
    symptoms: Optional[str] = Field(default=None, max_length=1000)
    treatment: Optional[str] = Field(default=None, max_length=1000)
    prescription: Optional[str] = Field(default=None, max_length=1000)
    notes: Optional[str] = Field(default=None, max_length=2000)


class MedicalRecordCreate(MedicalRecordBase):
    pass


class MedicalRecordUpdate(BaseModel):
    record_type: Optional[Literal["consultation", "diagnosis", "prescription", "lab_result", "procedure"]] = None
    record_date: Optional[date] = None
    diagnosis: Optional[str] = Field(default=None, max_length=1000)
    symptoms: Optional[str] = Field(default=None, max_length=1000)
    treatment: Optional[str] = Field(default=None, max_length=1000)
    prescription: Optional[str] = Field(default=None, max_length=1000)
    notes: Optional[str] = Field(default=None, max_length=2000)


class MedicalRecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    record_number: str
    patient_id: str
    patient_name: Optional[str] = None
    doctor_id: str
    doctor_name: Optional[str] = None
    appointment_id: Optional[str] = None
    record_type: Literal["consultation", "diagnosis", "prescription", "lab_result", "procedure"]
    record_date: date
    diagnosis: str
    symptoms: Optional[str] = None
    treatment: Optional[str] = None
    prescription: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class MedicalRecordListResponse(BaseModel):
    items: List[MedicalRecordResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Stats
class DashboardStats(BaseModel):
    total_patients: int
    active_patients: int
    total_doctors: int
    available_doctors: int
    todays_appointments: int
    pending_appointments: int
    completed_appointments_this_week: int
    recent_appointments: List[AppointmentResponse]