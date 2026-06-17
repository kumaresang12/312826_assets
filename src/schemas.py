from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Patient Schemas
class PatientCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    date_of_birth: date
    gender: Optional[Literal["male", "female", "other"]] = None
    chief_complaint: str = Field(..., max_length=500)
    allergies: Optional[str] = Field(default=None, max_length=1000)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)


class PatientUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    chief_complaint: Optional[str] = Field(default=None, max_length=500)
    allergies: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["waiting", "in_treatment", "admitted", "discharged"]] = None
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)


class PatientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    mrn: str
    first_name: str
    last_name: str
    date_of_birth: date
    gender: Optional[Literal["male", "female", "other"]] = None
    chief_complaint: str
    allergies: Optional[str] = None
    status: Literal["waiting", "in_treatment", "admitted", "discharged"]
    triage_level: Optional[int] = None
    assigned_bed_id: Optional[str] = None
    assigned_bed_number: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    arrival_time: datetime
    created_at: datetime
    updated_at: datetime


class PatientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PatientResponse]
    total: int
    page: int
    page_size: int


# Triage Assessment Schemas
class TriageAssessmentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    esi_level: int = Field(..., ge=1, le=5)
    blood_pressure_systolic: int = Field(..., ge=0, le=300)
    blood_pressure_diastolic: int = Field(..., ge=0, le=200)
    heart_rate: int = Field(..., ge=0, le=300)
    respiratory_rate: int = Field(..., ge=0, le=100)
    temperature: float = Field(..., ge=30.0, le=45.0)
    oxygen_saturation: int = Field(..., ge=0, le=100)
    pain_level: Optional[int] = Field(default=None, ge=0, le=10)
    notes: Optional[str] = Field(default=None, max_length=2000)


class TriageAssessmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_id: str
    esi_level: int
    blood_pressure_systolic: int
    blood_pressure_diastolic: int
    heart_rate: int
    respiratory_rate: int
    temperature: float
    oxygen_saturation: int
    pain_level: Optional[int] = None
    notes: Optional[str] = None
    assessed_by: Optional[str] = None
    created_at: datetime


# Bed Schemas
class BedCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    bed_number: str = Field(..., max_length=20)
    zone: Literal["trauma", "critical", "general", "pediatric", "isolation"]
    is_isolation: bool = False


class BedUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[Literal["available", "occupied", "cleaning", "maintenance"]] = None
    zone: Optional[Literal["trauma", "critical", "general", "pediatric", "isolation"]] = None
    is_isolation: Optional[bool] = None


class BedResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    bed_number: str
    zone: Literal["trauma", "critical", "general", "pediatric", "isolation"]
    status: Literal["available", "occupied", "cleaning", "maintenance"]
    is_isolation: bool
    current_patient_id: Optional[str] = None
    current_patient_name: Optional[str] = None
    occupied_since: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class BedListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[BedResponse]
    total: int
    page: int
    page_size: int


class BedAssignRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    patient_id: str


# Medication Order Schemas
class MedicationOrderCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    patient_id: str
    medication_name: str = Field(..., max_length=200)
    dosage: str = Field(..., max_length=100)
    route: Literal["oral", "iv", "im", "subcutaneous", "topical", "inhalation"]
    frequency: str = Field(..., max_length=100)
    instructions: Optional[str] = Field(default=None, max_length=1000)
    ordered_by: Optional[str] = Field(default=None, max_length=100)


class MedicationOrderUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    dosage: Optional[str] = Field(default=None, max_length=100)
    frequency: Optional[str] = Field(default=None, max_length=100)
    instructions: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["pending", "verified", "administered", "cancelled"]] = None


class MedicationOrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_id: str
    patient_name: Optional[str] = None
    medication_name: str
    dosage: str
    route: Literal["oral", "iv", "im", "subcutaneous", "topical", "inhalation"]
    frequency: str
    instructions: Optional[str] = None
    status: Literal["pending", "verified", "administered", "cancelled"]
    ordered_by: Optional[str] = None
    administered_by: Optional[str] = None
    administered_at: Optional[datetime] = None
    barcode_verified: Optional[bool] = None
    created_at: datetime
    updated_at: datetime


class MedicationOrderListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MedicationOrderResponse]
    total: int
    page: int
    page_size: int


class AdministerMedicationRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    administered_by: str = Field(..., max_length=100)
    barcode_verified: bool
    notes: Optional[str] = Field(default=None, max_length=500)


# Dashboard Stats
class PatientsByTriage(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    level_1: int = 0
    level_2: int = 0
    level_3: int = 0
    level_4: int = 0
    level_5: int = 0


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_patients: int
    patients_waiting: int
    patients_in_treatment: int
    beds_available: int
    beds_occupied: int
    beds_cleaning: int
    critical_patients: int
    pending_medications: int
    patients_by_triage: PatientsByTriage