from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Bed Schemas
class BedBase(BaseModel):
    bed_number: str = Field(max_length=20)
    ward: str = Field(max_length=100)
    room_number: str = Field(max_length=20)
    status: Literal["occupied", "vacant", "maintenance", "reserved"] = "vacant"
    is_isolation: bool = False
    patient_id: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class BedCreate(BaseModel):
    bed_number: str = Field(max_length=20)
    ward: str = Field(max_length=100)
    room_number: str = Field(max_length=20)
    status: Literal["occupied", "vacant", "maintenance", "reserved"] = "vacant"
    is_isolation: bool = False
    patient_id: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class BedUpdate(BaseModel):
    status: Optional[Literal["occupied", "vacant", "maintenance", "reserved"]] = None
    is_isolation: Optional[bool] = None
    patient_id: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class BedResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    bed_number: str
    ward: str
    room_number: str
    status: Literal["occupied", "vacant", "maintenance", "reserved"]
    is_isolation: bool
    patient_id: Optional[str] = None
    patient_name: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class BedListResponse(BaseModel):
    items: List[BedResponse]
    total: int
    page: int
    page_size: int


class BedStats(BaseModel):
    total_beds: int
    occupied: int
    vacant: int
    maintenance: int
    reserved: int
    occupancy_rate: float
    isolation_beds_total: int
    isolation_beds_occupied: int


# Patient Schemas
class PatientBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    diagnosis: str = Field(max_length=500)
    allergies: Optional[str] = Field(default=None, max_length=500)
    acuity_level: int = Field(ge=1, le=5)
    attending_physician: str = Field(max_length=200)


class PatientCreate(PatientBase):
    bed_id: Optional[str] = None


class PatientUpdate(BaseModel):
    diagnosis: Optional[str] = Field(default=None, max_length=500)
    allergies: Optional[str] = Field(default=None, max_length=500)
    acuity_level: Optional[int] = Field(default=None, ge=1, le=5)
    attending_physician: Optional[str] = Field(default=None, max_length=200)
    status: Optional[Literal["admitted", "discharged", "pending_discharge"]] = None
    bed_id: Optional[str] = None


class PatientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    mrn: str
    first_name: str
    last_name: str
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    status: Literal["admitted", "discharged", "pending_discharge"]
    admission_date: datetime
    diagnosis: str
    allergies: Optional[str] = None
    acuity_level: int
    attending_physician: str
    bed_id: Optional[str] = None
    bed_number: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class PatientListResponse(BaseModel):
    items: List[PatientResponse]
    total: int
    page: int
    page_size: int


# Medication Schemas
class MedicationBase(BaseModel):
    patient_id: str
    drug_name: str = Field(max_length=200)
    dosage: str = Field(max_length=100)
    route: Literal["oral", "iv", "im", "subcutaneous", "topical", "inhaled"]
    scheduled_time: datetime
    is_controlled: bool = False
    notes: Optional[str] = Field(default=None, max_length=500)


class MedicationCreate(MedicationBase):
    pass


class MedicationUpdate(BaseModel):
    status: Optional[Literal["scheduled", "administered", "missed", "held"]] = None
    administered_time: Optional[datetime] = None
    administered_by: Optional[str] = Field(default=None, max_length=200)
    notes: Optional[str] = Field(default=None, max_length=500)


class MedicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_id: str
    patient_name: Optional[str] = None
    drug_name: str
    dosage: str
    route: Literal["oral", "iv", "im", "subcutaneous", "topical", "inhaled"]
    scheduled_time: datetime
    administered_time: Optional[datetime] = None
    status: Literal["scheduled", "administered", "missed", "held"]
    administered_by: Optional[str] = None
    notes: Optional[str] = None
    is_controlled: bool
    created_at: datetime
    updated_at: datetime


class MedicationListResponse(BaseModel):
    items: List[MedicationResponse]
    total: int
    page: int
    page_size: int


# Round Schemas
class RoundBase(BaseModel):
    patient_id: str
    nurse_name: str = Field(max_length=200)
    round_time: datetime
    temperature: Optional[float] = None
    blood_pressure_systolic: Optional[int] = None
    blood_pressure_diastolic: Optional[int] = None
    heart_rate: Optional[int] = None
    respiratory_rate: Optional[int] = None
    oxygen_saturation: Optional[int] = None
    pain_level: Optional[int] = Field(default=None, ge=0, le=10)
    assessment_notes: Optional[str] = Field(default=None, max_length=1000)


class RoundCreate(RoundBase):
    pass


class RoundUpdate(BaseModel):
    temperature: Optional[float] = None
    blood_pressure_systolic: Optional[int] = None
    blood_pressure_diastolic: Optional[int] = None
    heart_rate: Optional[int] = None
    respiratory_rate: Optional[int] = None
    oxygen_saturation: Optional[int] = None
    pain_level: Optional[int] = Field(default=None, ge=0, le=10)
    assessment_notes: Optional[str] = Field(default=None, max_length=1000)


class RoundResponse(BaseModel):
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
    has_alerts: bool = False
    alert_details: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class RoundListResponse(BaseModel):
    items: List[RoundResponse]
    total: int
    page: int
    page_size: int


# Discharge Schemas
class DischargeBase(BaseModel):
    patient_id: str
    planned_date: date
    discharge_diagnosis: str = Field(max_length=500)
    discharge_instructions: Optional[str] = Field(default=None, max_length=2000)
    follow_up_appointment: Optional[date] = None


class DischargeCreate(DischargeBase):
    pass


class DischargeUpdate(BaseModel):
    status: Optional[Literal["pending", "ready", "completed", "cancelled"]] = None
    planned_date: Optional[date] = None
    actual_date: Optional[date] = None
    discharge_diagnosis: Optional[str] = Field(default=None, max_length=500)
    discharge_instructions: Optional[str] = Field(default=None, max_length=2000)
    follow_up_appointment: Optional[date] = None
    medication_reconciled: Optional[bool] = None
    insurance_cleared: Optional[bool] = None
    transport_arranged: Optional[bool] = None
    discharge_summary: Optional[str] = Field(default=None, max_length=2000)


class DischargeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_id: str
    patient_name: Optional[str] = None
    status: Literal["pending", "ready", "completed", "cancelled"]
    planned_date: date
    actual_date: Optional[date] = None
    discharge_diagnosis: str
    discharge_instructions: Optional[str] = None
    follow_up_appointment: Optional[date] = None
    medication_reconciled: bool
    insurance_cleared: bool
    transport_arranged: bool
    discharge_summary: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DischargeListResponse(BaseModel):
    items: List[DischargeResponse]
    total: int
    page: int
    page_size: int