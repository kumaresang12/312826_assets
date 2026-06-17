from datetime import datetime, date
from typing import Optional, List, Any
from pydantic import BaseModel, Field, ConfigDict
from typing import Literal


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Bed Schemas
class BedCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    bed_number: str = Field(..., max_length=20)
    ward: str = Field(..., max_length=100)
    room_number: str = Field(..., max_length=20)
    status: Literal["occupied", "vacant", "maintenance", "reserved"] = "vacant"
    is_isolation: bool = False
    notes: Optional[str] = Field(default=None, max_length=500)


class BedUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[Literal["occupied", "vacant", "maintenance", "reserved"]] = None
    is_isolation: Optional[bool] = None
    notes: Optional[str] = Field(default=None, max_length=500)
    patient_id: Optional[str] = None


class BedResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    bed_number: str
    ward: str
    room_number: str
    status: Literal["occupied", "vacant", "maintenance", "reserved"]
    is_isolation: bool
    notes: Optional[str] = None
    patient_id: Optional[str] = None
    patient_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class BedStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_beds: int
    occupied: int
    vacant: int
    maintenance: int
    reserved: int
    occupancy_rate: float
    isolation_beds_total: int
    isolation_beds_occupied: int


# Patient Schemas
class PatientCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    date_of_birth: date
    medical_record_number: str = Field(..., max_length=50)
    admission_diagnosis: Optional[str] = Field(default=None, max_length=500)
    allergies: Optional[str] = Field(default=None, max_length=500)
    bed_id: Optional[str] = None
    acuity_level: int = Field(default=3, ge=1, le=5)


class PatientUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    admission_diagnosis: Optional[str] = Field(default=None, max_length=500)
    allergies: Optional[str] = None
    bed_id: Optional[str] = None
    acuity_level: Optional[int] = Field(default=None, ge=1, le=5)
    status: Optional[Literal["admitted", "discharged", "pending_discharge"]] = None


class PatientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    first_name: str
    last_name: str
    full_name: str
    date_of_birth: date
    medical_record_number: str
    admission_diagnosis: Optional[str] = None
    allergies: Optional[str] = None
    bed_id: Optional[str] = None
    bed_number: Optional[str] = None
    ward: Optional[str] = None
    acuity_level: int
    status: Literal["admitted", "discharged", "pending_discharge"]
    admission_date: datetime
    created_at: datetime
    updated_at: datetime


# Medication Schemas
class MedicationCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    patient_id: str
    drug_name: str = Field(..., max_length=200)
    dose: str = Field(..., max_length=100)
    route: Literal["oral", "iv", "im", "sc", "topical", "inhalation"]
    frequency: str = Field(..., max_length=100)
    scheduled_time: datetime
    instructions: Optional[str] = Field(default=None, max_length=500)
    is_controlled: bool = False


class MedicationUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    dose: Optional[str] = Field(default=None, max_length=100)
    route: Optional[Literal["oral", "iv", "im", "sc", "topical", "inhalation"]] = None
    frequency: Optional[str] = Field(default=None, max_length=100)
    scheduled_time: Optional[datetime] = None
    instructions: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["scheduled", "administered", "missed", "held"]] = None


class MedicationAdminister(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    administered_by: str = Field(..., max_length=200)
    administered_at: Optional[datetime] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class MedicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_id: str
    patient_name: str
    drug_name: str
    dose: str
    route: Literal["oral", "iv", "im", "sc", "topical", "inhalation"]
    frequency: str
    scheduled_time: datetime
    instructions: Optional[str] = None
    status: Literal["scheduled", "administered", "missed", "held"]
    is_controlled: bool
    administered_by: Optional[str] = None
    administered_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Round Schemas
class RoundCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    patient_id: str
    nurse_name: str = Field(..., max_length=200)
    temperature: Optional[float] = None
    blood_pressure_systolic: Optional[int] = Field(default=None, ge=0, le=300)
    blood_pressure_diastolic: Optional[int] = Field(default=None, ge=0, le=200)
    heart_rate: Optional[int] = Field(default=None, ge=0, le=300)
    respiratory_rate: Optional[int] = Field(default=None, ge=0, le=100)
    oxygen_saturation: Optional[int] = Field(default=None, ge=0, le=100)
    pain_level: Optional[int] = Field(default=None, ge=0, le=10)
    assessment_notes: Optional[str] = Field(default=None, max_length=2000)
    abnormal_findings: bool = False


class RoundUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    temperature: Optional[float] = None
    blood_pressure_systolic: Optional[int] = Field(default=None, ge=0, le=300)
    blood_pressure_diastolic: Optional[int] = Field(default=None, ge=0, le=200)
    heart_rate: Optional[int] = Field(default=None, ge=0, le=300)
    respiratory_rate: Optional[int] = Field(default=None, ge=0, le=100)
    oxygen_saturation: Optional[int] = Field(default=None, ge=0, le=100)
    pain_level: Optional[int] = Field(default=None, ge=0, le=10)
    assessment_notes: Optional[str] = Field(default=None, max_length=2000)
    abnormal_findings: Optional[bool] = None


class RoundResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_id: str
    patient_name: str
    nurse_name: str
    temperature: Optional[float] = None
    blood_pressure_systolic: Optional[int] = None
    blood_pressure_diastolic: Optional[int] = None
    blood_pressure: Optional[str] = None
    heart_rate: Optional[int] = None
    respiratory_rate: Optional[int] = None
    oxygen_saturation: Optional[int] = None
    pain_level: Optional[int] = None
    assessment_notes: Optional[str] = None
    abnormal_findings: bool
    round_time: datetime
    created_at: datetime
    updated_at: datetime


# Discharge Schemas
class DischargeCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    patient_id: str
    planned_discharge_date: date
    discharge_destination: Literal["home", "skilled_nursing", "rehab", "hospice", "other"] = "home"
    follow_up_instructions: Optional[str] = Field(default=None, max_length=2000)
    medication_reconciliation_complete: bool = False
    insurance_cleared: bool = False


class DischargeUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    planned_discharge_date: Optional[date] = None
    discharge_destination: Optional[Literal["home", "skilled_nursing", "rehab", "hospice", "other"]] = None
    follow_up_instructions: Optional[str] = Field(default=None, max_length=2000)
    medication_reconciliation_complete: Optional[bool] = None
    insurance_cleared: Optional[bool] = None
    status: Optional[Literal["pending", "in_progress", "ready", "completed"]] = None


class DischargeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_id: str
    patient_name: str
    planned_discharge_date: date
    actual_discharge_date: Optional[date] = None
    discharge_destination: Literal["home", "skilled_nursing", "rehab", "hospice", "other"]
    follow_up_instructions: Optional[str] = None
    medication_reconciliation_complete: bool
    insurance_cleared: bool
    status: Literal["pending", "in_progress", "ready", "completed"]
    created_at: datetime
    updated_at: datetime


# Pagination Schemas
class PaginatedBedResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[BedResponse]
    total: int
    page: int
    page_size: int


class PaginatedPatientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PatientResponse]
    total: int
    page: int
    page_size: int


class PaginatedMedicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MedicationResponse]
    total: int
    page: int
    page_size: int


class PaginatedRoundResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[RoundResponse]
    total: int
    page: int
    page_size: int


class PaginatedDischargeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DischargeResponse]
    total: int
    page: int
    page_size: int