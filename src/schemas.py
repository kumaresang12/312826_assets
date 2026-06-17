from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, Literal
from datetime import datetime, date


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None


# Patient Schemas
class PatientBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    date_of_birth: date
    gender: Optional[Literal["male", "female", "other", "unknown"]] = "unknown"
    chief_complaint: str = Field(max_length=500)
    allergies: Optional[str] = Field(default=None, max_length=500)
    triage_level: Optional[int] = Field(default=3, ge=1, le=5)
    heart_rate: Optional[int] = Field(default=None, ge=0, le=300)
    blood_pressure_systolic: Optional[int] = Field(default=None, ge=0, le=300)
    blood_pressure_diastolic: Optional[int] = Field(default=None, ge=0, le=200)
    temperature: Optional[float] = Field(default=None, ge=90.0, le=110.0)
    respiratory_rate: Optional[int] = Field(default=None, ge=0, le=60)
    oxygen_saturation: Optional[int] = Field(default=None, ge=0, le=100)


class PatientCreate(PatientBase):
    pass


class PatientUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    chief_complaint: Optional[str] = Field(default=None, max_length=500)
    allergies: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["waiting", "in_treatment", "admitted", "discharged"]] = None
    heart_rate: Optional[int] = Field(default=None, ge=0, le=300)
    blood_pressure_systolic: Optional[int] = Field(default=None, ge=0, le=300)
    blood_pressure_diastolic: Optional[int] = Field(default=None, ge=0, le=200)
    temperature: Optional[float] = Field(default=None, ge=90.0, le=110.0)
    respiratory_rate: Optional[int] = Field(default=None, ge=0, le=60)
    oxygen_saturation: Optional[int] = Field(default=None, ge=0, le=100)


class TriageUpdate(BaseModel):
    triage_level: int = Field(ge=1, le=5)
    triage_notes: Optional[str] = Field(default=None, max_length=1000)
    heart_rate: Optional[int] = Field(default=None, ge=0, le=300)
    blood_pressure_systolic: Optional[int] = Field(default=None, ge=0, le=300)
    blood_pressure_diastolic: Optional[int] = Field(default=None, ge=0, le=200)
    temperature: Optional[float] = Field(default=None, ge=90.0, le=110.0)
    respiratory_rate: Optional[int] = Field(default=None, ge=0, le=60)
    oxygen_saturation: Optional[int] = Field(default=None, ge=0, le=100)


class PatientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    mrn: str
    first_name: str
    last_name: str
    date_of_birth: date
    gender: Optional[Literal["male", "female", "other", "unknown"]] = None
    chief_complaint: str
    allergies: Optional[str] = None
    triage_level: int
    triage_notes: Optional[str] = None
    status: Literal["waiting", "in_treatment", "admitted", "discharged"]
    heart_rate: Optional[int] = None
    blood_pressure_systolic: Optional[int] = None
    blood_pressure_diastolic: Optional[int] = None
    temperature: Optional[float] = None
    respiratory_rate: Optional[int] = None
    oxygen_saturation: Optional[int] = None
    bed_id: Optional[str] = None
    bed_number: Optional[str] = None
    arrival_time: datetime
    created_at: datetime
    updated_at: datetime


class PatientListResponse(BaseModel):
    items: list[PatientResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Bed Schemas
class BedBase(BaseModel):
    bed_number: str = Field(max_length=20)
    zone: str = Field(max_length=50)
    bed_type: Literal["standard", "isolation", "trauma", "pediatric"]


class BedCreate(BedBase):
    pass


class BedUpdate(BaseModel):
    zone: Optional[str] = Field(default=None, max_length=50)
    bed_type: Optional[Literal["standard", "isolation", "trauma", "pediatric"]] = None
    status: Optional[Literal["available", "occupied", "cleaning", "maintenance"]] = None


class BedResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    bed_number: str
    zone: str
    bed_type: Literal["standard", "isolation", "trauma", "pediatric"]
    status: Literal["available", "occupied", "cleaning", "maintenance"]
    patient_id: Optional[str] = None
    patient_name: Optional[str] = None
    patient_triage_level: Optional[int] = None
    occupied_since: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class BedListResponse(BaseModel):
    items: list[BedResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class BedAssignRequest(BaseModel):
    patient_id: str


# Medication Schemas
class MedicationOrderBase(BaseModel):
    patient_id: str
    medication_name: str = Field(max_length=200)
    dosage: str = Field(max_length=100)
    route: Literal["oral", "iv", "im", "subcutaneous", "topical", "inhalation"]
    frequency: str = Field(max_length=100)
    ordered_by: str = Field(max_length=100)
    instructions: Optional[str] = Field(default=None, max_length=500)


class MedicationOrderCreate(MedicationOrderBase):
    pass


class MedicationOrderUpdate(BaseModel):
    dosage: Optional[str] = Field(default=None, max_length=100)
    route: Optional[Literal["oral", "iv", "im", "subcutaneous", "topical", "inhalation"]] = None
    frequency: Optional[str] = Field(default=None, max_length=100)
    instructions: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["pending", "verified", "administered", "cancelled"]] = None


class MedicationOrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_id: str
    patient_name: str
    medication_name: str
    dosage: str
    route: Literal["oral", "iv", "im", "subcutaneous", "topical", "inhalation"]
    frequency: str
    ordered_by: str
    instructions: Optional[str] = None
    status: Literal["pending", "verified", "administered", "cancelled"]
    administered_by: Optional[str] = None
    administered_at: Optional[datetime] = None
    barcode_verified: Optional[bool] = None
    created_at: datetime
    updated_at: datetime


class MedicationListResponse(BaseModel):
    items: list[MedicationOrderResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class AdministerMedicationRequest(BaseModel):
    administered_by: str = Field(max_length=100)
    barcode_verified: bool
    notes: Optional[str] = Field(default=None, max_length=500)


# Handoff Schemas
class HandoffBase(BaseModel):
    patient_id: str
    from_provider: str = Field(max_length=100)
    to_provider: str = Field(max_length=100)
    situation: str = Field(max_length=1000)
    background: str = Field(max_length=1000)
    assessment: str = Field(max_length=1000)
    recommendation: str = Field(max_length=1000)


class HandoffCreate(HandoffBase):
    pass


class HandoffUpdate(BaseModel):
    situation: Optional[str] = Field(default=None, max_length=1000)
    background: Optional[str] = Field(default=None, max_length=1000)
    assessment: Optional[str] = Field(default=None, max_length=1000)
    recommendation: Optional[str] = Field(default=None, max_length=1000)


class HandoffResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_id: str
    patient_name: str
    from_provider: str
    to_provider: str
    situation: str
    background: str
    assessment: str
    recommendation: str
    status: Literal["pending", "acknowledged", "completed"]
    acknowledged_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class HandoffListResponse(BaseModel):
    items: list[HandoffResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class PatientsByTriageLevel(BaseModel):
    level_1: int = 0
    level_2: int = 0
    level_3: int = 0
    level_4: int = 0
    level_5: int = 0


class DashboardStats(BaseModel):
    total_patients: int
    waiting_patients: int
    in_treatment_patients: int
    total_beds: int
    available_beds: int
    occupied_beds: int
    pending_medications: int
    pending_handoffs: int
    patients_by_triage_level: PatientsByTriageLevel
    average_wait_time_minutes: int