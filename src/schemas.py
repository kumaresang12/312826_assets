from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date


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
    address: Optional[str] = Field(default=None, max_length=500)
    allergies: Optional[str] = Field(default=None, max_length=1000)
    medical_conditions: Optional[str] = Field(default=None, max_length=2000)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)


class PatientCreate(PatientBase):
    pass


class PatientUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    address: Optional[str] = Field(default=None, max_length=500)
    allergies: Optional[str] = Field(default=None, max_length=1000)
    medical_conditions: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["active", "inactive", "deceased"]] = None
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)


class PatientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    mrn: str
    first_name: str
    last_name: str
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    phone: str
    email: Optional[str] = None
    address: Optional[str] = None
    allergies: Optional[str] = None
    medical_conditions: Optional[str] = None
    status: Literal["active", "inactive", "deceased"]
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Vitals Schemas
class VitalsCreate(BaseModel):
    blood_pressure_systolic: Optional[int] = Field(default=None, ge=50, le=300)
    blood_pressure_diastolic: Optional[int] = Field(default=None, ge=30, le=200)
    heart_rate: Optional[int] = Field(default=None, ge=30, le=250)
    temperature: Optional[float] = Field(default=None, ge=90, le=110)
    oxygen_saturation: Optional[int] = Field(default=None, ge=50, le=100)
    weight: Optional[float] = Field(default=None, ge=0.5, le=700)
    height: Optional[float] = Field(default=None, ge=20, le=300)
    respiratory_rate: Optional[int] = Field(default=None, ge=5, le=60)


class VitalsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    consultation_id: str
    blood_pressure_systolic: Optional[int] = None
    blood_pressure_diastolic: Optional[int] = None
    heart_rate: Optional[int] = None
    temperature: Optional[float] = None
    oxygen_saturation: Optional[int] = None
    weight: Optional[float] = None
    height: Optional[float] = None
    respiratory_rate: Optional[int] = None
    recorded_at: datetime


# Consultation Schemas
class ConsultationBase(BaseModel):
    patient_id: str
    visit_type: Literal["new_patient", "follow_up", "urgent", "routine"]
    chief_complaint: str = Field(max_length=500)
    scheduled_at: Optional[datetime] = None
    subjective_notes: Optional[str] = Field(default=None, max_length=5000)
    objective_notes: Optional[str] = Field(default=None, max_length=5000)
    assessment: Optional[str] = Field(default=None, max_length=5000)
    plan: Optional[str] = Field(default=None, max_length=5000)
    diagnosis_codes: Optional[str] = Field(default=None, max_length=500)


class ConsultationCreate(ConsultationBase):
    pass


class ConsultationUpdate(BaseModel):
    status: Optional[Literal["scheduled", "in_progress", "completed", "cancelled"]] = None
    chief_complaint: Optional[str] = Field(default=None, max_length=500)
    subjective_notes: Optional[str] = Field(default=None, max_length=5000)
    objective_notes: Optional[str] = Field(default=None, max_length=5000)
    assessment: Optional[str] = Field(default=None, max_length=5000)
    plan: Optional[str] = Field(default=None, max_length=5000)
    diagnosis_codes: Optional[str] = Field(default=None, max_length=500)


class ConsultationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    consultation_number: str
    patient_id: str
    patient_name: Optional[str] = None
    visit_type: Literal["new_patient", "follow_up", "urgent", "routine"]
    status: Literal["scheduled", "in_progress", "completed", "cancelled"]
    chief_complaint: str
    scheduled_at: Optional[datetime] = None
    subjective_notes: Optional[str] = None
    objective_notes: Optional[str] = None
    assessment: Optional[str] = None
    plan: Optional[str] = None
    diagnosis_codes: Optional[str] = None
    vitals: Optional[VitalsResponse] = None
    created_at: datetime
    updated_at: datetime


# Medication Schemas
class MedicationBase(BaseModel):
    name: str = Field(max_length=200)
    generic_name: str = Field(max_length=200)
    category: str = Field(max_length=100)
    form: Optional[Literal["tablet", "capsule", "liquid", "injection", "topical", "inhaler", "patch", "other"]] = None
    strength: Optional[str] = Field(default=None, max_length=50)
    manufacturer: Optional[str] = Field(default=None, max_length=200)
    contraindications: Optional[str] = Field(default=None, max_length=2000)
    side_effects: Optional[str] = Field(default=None, max_length=2000)
    interactions: Optional[str] = Field(default=None, max_length=2000)


class MedicationCreate(MedicationBase):
    pass


class MedicationUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    generic_name: Optional[str] = Field(default=None, max_length=200)
    category: Optional[str] = Field(default=None, max_length=100)
    form: Optional[Literal["tablet", "capsule", "liquid", "injection", "topical", "inhaler", "patch", "other"]] = None
    strength: Optional[str] = Field(default=None, max_length=50)
    manufacturer: Optional[str] = Field(default=None, max_length=200)
    contraindications: Optional[str] = Field(default=None, max_length=2000)
    side_effects: Optional[str] = Field(default=None, max_length=2000)
    interactions: Optional[str] = Field(default=None, max_length=2000)
    is_active: Optional[bool] = None


class MedicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    generic_name: str
    category: str
    form: Optional[Literal["tablet", "capsule", "liquid", "injection", "topical", "inhaler", "patch", "other"]] = None
    strength: Optional[str] = None
    manufacturer: Optional[str] = None
    contraindications: Optional[str] = None
    side_effects: Optional[str] = None
    interactions: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


# Prescription Schemas
class PrescriptionBase(BaseModel):
    patient_id: str
    consultation_id: Optional[str] = None
    medication_id: str
    dosage: str = Field(max_length=100)
    frequency: str = Field(max_length=100)
    quantity: int = Field(ge=1)
    refills: int = Field(default=0, ge=0, le=12)
    instructions: Optional[str] = Field(default=None, max_length=1000)
    start_date: Optional[date] = None
    end_date: Optional[date] = None


class PrescriptionCreate(PrescriptionBase):
    pass


class PrescriptionUpdate(BaseModel):
    status: Optional[Literal["active", "completed", "cancelled", "expired"]] = None
    dosage: Optional[str] = Field(default=None, max_length=100)
    frequency: Optional[str] = Field(default=None, max_length=100)
    quantity: Optional[int] = Field(default=None, ge=1)
    refills: Optional[int] = Field(default=None, ge=0, le=12)
    instructions: Optional[str] = Field(default=None, max_length=1000)
    end_date: Optional[date] = None


class PrescriptionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    prescription_number: str
    patient_id: str
    patient_name: Optional[str] = None
    consultation_id: Optional[str] = None
    medication_id: str
    medication_name: Optional[str] = None
    dosage: str
    frequency: str
    quantity: int
    refills: int
    refills_remaining: int
    instructions: Optional[str] = None
    status: Literal["active", "completed", "cancelled", "expired"]
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    created_at: datetime
    updated_at: datetime


# Patient Summary Schema
class PatientSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    patient: PatientResponse
    active_medications_count: int
    recent_consultations: List[ConsultationResponse]
    active_prescriptions: List[PrescriptionResponse]


# Dashboard Stats Schema
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_patients: int
    active_patients: int
    consultations_today: int
    consultations_this_week: int
    pending_consultations: int
    active_prescriptions: int
    recent_consultations: List[ConsultationResponse]


# Paginated Response Schemas
class PaginatedPatients(BaseModel):
    items: List[PatientResponse]
    total: int
    page: int
    page_size: int


class PaginatedConsultations(BaseModel):
    items: List[ConsultationResponse]
    total: int
    page: int
    page_size: int


class PaginatedPrescriptions(BaseModel):
    items: List[PrescriptionResponse]
    total: int
    page: int
    page_size: int


class PaginatedMedications(BaseModel):
    items: List[MedicationResponse]
    total: int
    page: int
    page_size: int