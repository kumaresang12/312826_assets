from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Bed Schemas
class BedBase(BaseModel):
    bed_number: str = Field(..., max_length=20)
    ward: str = Field(..., max_length=100)
    room_number: str = Field(..., max_length=20)
    is_isolation: bool = False
    notes: Optional[str] = Field(default=None, max_length=500)


class BedCreate(BedBase):
    pass


class BedUpdate(BaseModel):
    status: Optional[Literal["occupied", "vacant", "maintenance", "reserved"]] = None
    patient_id: Optional[str] = None
    is_isolation: Optional[bool] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class BedResponse(BedBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["occupied", "vacant", "maintenance", "reserved"]
    patient_id: Optional[str] = None
    patient_name: Optional[str] = None
    last_cleaned_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class BedListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[BedResponse]
    total: int
    page: int
    page_size: int
    occupancy_rate: float


# Patient Schemas
class PatientBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    date_of_birth: date
    medical_record_number: str = Field(..., max_length=50)
    allergies: Optional[str] = Field(default=None, max_length=1000)
    diagnosis: Optional[str] = Field(default=None, max_length=500)
    acuity_level: Optional[int] = Field(default=None, ge=1, le=5)
    attending_physician: Optional[str] = Field(default=None, max_length=200)


class PatientCreate(PatientBase):
    bed_id: Optional[str] = None


class PatientUpdate(BaseModel):
    allergies: Optional[str] = Field(default=None, max_length=1000)
    diagnosis: Optional[str] = Field(default=None, max_length=500)
    acuity_level: Optional[int] = Field(default=None, ge=1, le=5)
    bed_id: Optional[str] = None
    status: Optional[Literal["admitted", "discharged", "pending_discharge"]] = None
    attending_physician: Optional[str] = Field(default=None, max_length=200)


class PatientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    first_name: str
    last_name: str
    date_of_birth: date
    medical_record_number: str
    allergies: Optional[str] = None
    diagnosis: Optional[str] = None
    acuity_level: Optional[int] = None
    bed_id: Optional[str] = None
    bed_number: Optional[str] = None
    ward: Optional[str] = None
    status: Literal["admitted", "discharged", "pending_discharge"]
    attending_physician: Optional[str] = None
    admission_date: datetime
    created_at: datetime
    updated_at: datetime


class PatientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PatientResponse]
    total: int
    page: int
    page_size: int


# Medication Administration Schemas
class MedicationAdministrationBase(BaseModel):
    patient_id: str
    medication_name: str = Field(..., max_length=200)
    dosage: str = Field(..., max_length=100)
    route: Literal["oral", "iv", "im", "subcutaneous", "topical", "inhalation"]
    scheduled_time: datetime


class MedicationAdministrationCreate(MedicationAdministrationBase):
    administered_time: Optional[datetime] = None
    administered_by: Optional[str] = Field(default=None, max_length=200)
    status: Optional[Literal["scheduled", "administered", "missed", "refused", "held"]] = "scheduled"
    notes: Optional[str] = Field(default=None, max_length=500)


class MedicationAdministrationUpdate(BaseModel):
    administered_time: Optional[datetime] = None
    administered_by: Optional[str] = Field(default=None, max_length=200)
    status: Optional[Literal["scheduled", "administered", "missed", "refused", "held"]] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class MedicationAdministrationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_id: str
    patient_name: Optional[str] = None
    medication_name: str
    dosage: str
    route: Literal["oral", "iv", "im", "subcutaneous", "topical", "inhalation"]
    scheduled_time: datetime
    administered_time: Optional[datetime] = None
    administered_by: Optional[str] = None
    status: Literal["scheduled", "administered", "missed", "refused", "held"]
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class MedicationAdministrationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MedicationAdministrationResponse]
    total: int
    page: int
    page_size: int


# Nurse Round Schemas
class NurseRoundBase(BaseModel):
    patient_id: str
    nurse_name: str = Field(..., max_length=200)
    round_time: datetime


class NurseRoundCreate(NurseRoundBase):
    temperature: Optional[float] = None
    blood_pressure_systolic: Optional[int] = None
    blood_pressure_diastolic: Optional[int] = None
    heart_rate: Optional[int] = None
    respiratory_rate: Optional[int] = None
    oxygen_saturation: Optional[int] = None
    pain_level: Optional[int] = Field(default=None, ge=0, le=10)
    assessment_notes: Optional[str] = Field(default=None, max_length=2000)
    has_abnormal_findings: bool = False


class NurseRoundUpdate(BaseModel):
    temperature: Optional[float] = None
    blood_pressure_systolic: Optional[int] = None
    blood_pressure_diastolic: Optional[int] = None
    heart_rate: Optional[int] = None
    respiratory_rate: Optional[int] = None
    oxygen_saturation: Optional[int] = None
    pain_level: Optional[int] = Field(default=None, ge=0, le=10)
    assessment_notes: Optional[str] = Field(default=None, max_length=2000)
    has_abnormal_findings: Optional[bool] = None


class NurseRoundResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_id: str
    patient_name: Optional[str] = None
    nurse_name: str
    round_time: datetime
    temperature: Optional[float] = None
    blood_pressure_systolic: Optional[int] = None
    blood_pressure_diastolic: Optional[int] = None
    heart_rate: Optional[int] = None
    respiratory_rate: Optional[int] = None
    oxygen_saturation: Optional[int] = None
    pain_level: Optional[int] = None
    assessment_notes: Optional[str] = None
    has_abnormal_findings: bool
    created_at: datetime
    updated_at: datetime


class NurseRoundListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NurseRoundResponse]
    total: int
    page: int
    page_size: int


# Discharge Plan Schemas
class DischargePlanBase(BaseModel):
    patient_id: str
    estimated_discharge_date: date


class DischargePlanCreate(DischargePlanBase):
    discharge_instructions: Optional[str] = Field(default=None, max_length=5000)
    follow_up_appointments: Optional[str] = Field(default=None, max_length=1000)
    medication_reconciliation: Optional[str] = Field(default=None, max_length=2000)
    insurance_cleared: bool = False
    status: Optional[Literal["initiated", "in_progress", "pending_approval", "approved", "completed"]] = "initiated"


class DischargePlanUpdate(BaseModel):
    estimated_discharge_date: Optional[date] = None
    actual_discharge_date: Optional[date] = None
    discharge_instructions: Optional[str] = Field(default=None, max_length=5000)
    follow_up_appointments: Optional[str] = Field(default=None, max_length=1000)
    medication_reconciliation: Optional[str] = Field(default=None, max_length=2000)
    insurance_cleared: Optional[bool] = None
    status: Optional[Literal["initiated", "in_progress", "pending_approval", "approved", "completed"]] = None


class DischargePlanResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_id: str
    patient_name: Optional[str] = None
    estimated_discharge_date: date
    actual_discharge_date: Optional[date] = None
    discharge_instructions: Optional[str] = None
    follow_up_appointments: Optional[str] = None
    medication_reconciliation: Optional[str] = None
    insurance_cleared: bool
    status: Literal["initiated", "in_progress", "pending_approval", "approved", "completed"]
    created_at: datetime
    updated_at: datetime


class DischargePlanListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DischargePlanResponse]
    total: int
    page: int
    page_size: int


# Dashboard Stats Schema
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_beds: int
    occupied_beds: int
    vacant_beds: int
    maintenance_beds: int
    occupancy_rate: float
    total_patients: int
    pending_discharges: int
    scheduled_medications: int
    overdue_medications: int
    rounds_today: int
    abnormal_findings_today: int