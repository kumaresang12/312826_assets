from datetime import datetime, date
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, Field, ConfigDict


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
    gender: Literal["MALE", "FEMALE", "OTHER", "UNKNOWN"]
    ssn: Optional[str] = Field(default=None, max_length=11)
    phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    address: Optional[str] = Field(default=None, max_length=500)
    insurance_provider: Optional[str] = Field(default=None, max_length=200)
    insurance_policy_number: Optional[str] = Field(default=None, max_length=100)


class PatientCreate(PatientBase):
    pass


class PatientUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal["MALE", "FEMALE", "OTHER", "UNKNOWN"]] = None
    ssn: Optional[str] = Field(default=None, max_length=11)
    phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    address: Optional[str] = Field(default=None, max_length=500)
    insurance_provider: Optional[str] = Field(default=None, max_length=200)
    insurance_policy_number: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal["ACTIVE", "INACTIVE", "DECEASED"]] = None


class PatientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    mrn: str
    first_name: str
    last_name: str
    date_of_birth: date
    gender: Literal["MALE", "FEMALE", "OTHER", "UNKNOWN"]
    ssn: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    insurance_provider: Optional[str] = None
    insurance_policy_number: Optional[str] = None
    status: Literal["ACTIVE", "INACTIVE", "DECEASED"]
    created_at: datetime
    updated_at: datetime


class PatientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PatientResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Allergy Schemas
class AllergyBase(BaseModel):
    allergen: str = Field(max_length=200)
    reaction_type: Literal["ALLERGY", "INTOLERANCE", "ADVERSE_REACTION"]
    severity: Literal["MILD", "MODERATE", "SEVERE", "LIFE_THREATENING"]
    reaction_description: Optional[str] = Field(default=None, max_length=500)
    onset_date: Optional[date] = None


class AllergyCreate(AllergyBase):
    pass


class AllergyResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_id: str
    allergen: str
    reaction_type: Literal["ALLERGY", "INTOLERANCE", "ADVERSE_REACTION"]
    severity: Literal["MILD", "MODERATE", "SEVERE", "LIFE_THREATENING"]
    reaction_description: Optional[str] = None
    onset_date: Optional[date] = None
    created_at: datetime


class AllergyListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AllergyResponse]


# Encounter Schemas
class EncounterBase(BaseModel):
    encounter_type: Literal["INPATIENT", "OUTPATIENT", "EMERGENCY", "TELEHEALTH"]
    encounter_date: datetime
    chief_complaint: str = Field(max_length=500)
    attending_physician: Optional[str] = Field(default=None, max_length=200)
    department: Optional[str] = Field(default=None, max_length=100)


class EncounterCreate(EncounterBase):
    patient_id: str


class EncounterUpdate(BaseModel):
    encounter_type: Optional[Literal["INPATIENT", "OUTPATIENT", "EMERGENCY", "TELEHEALTH"]] = None
    chief_complaint: Optional[str] = Field(default=None, max_length=500)
    attending_physician: Optional[str] = Field(default=None, max_length=200)
    department: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal["SCHEDULED", "IN_PROGRESS", "COMPLETED", "CANCELLED"]] = None
    discharge_date: Optional[datetime] = None
    discharge_disposition: Optional[str] = Field(default=None, max_length=200)
    clinical_notes: Optional[str] = None


class EncounterResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_id: str
    patient_name: str
    patient_mrn: str
    encounter_type: Literal["INPATIENT", "OUTPATIENT", "EMERGENCY", "TELEHEALTH"]
    encounter_date: datetime
    chief_complaint: str
    attending_physician: Optional[str] = None
    department: Optional[str] = None
    status: Literal["SCHEDULED", "IN_PROGRESS", "COMPLETED", "CANCELLED"]
    discharge_date: Optional[datetime] = None
    discharge_disposition: Optional[str] = None
    clinical_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class EncounterListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[EncounterResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Vital Signs Schemas
class VitalSignsCreate(BaseModel):
    blood_pressure_systolic: Optional[int] = Field(default=None, ge=50, le=300)
    blood_pressure_diastolic: Optional[int] = Field(default=None, ge=30, le=200)
    heart_rate: Optional[int] = Field(default=None, ge=20, le=300)
    respiratory_rate: Optional[int] = Field(default=None, ge=5, le=60)
    temperature: Optional[float] = Field(default=None, ge=90.0, le=110.0)
    oxygen_saturation: Optional[int] = Field(default=None, ge=50, le=100)
    weight_kg: Optional[float] = Field(default=None, ge=0.5, le=500.0)
    height_cm: Optional[float] = Field(default=None, ge=30.0, le=300.0)
    pain_score: Optional[int] = Field(default=None, ge=0, le=10)
    notes: Optional[str] = Field(default=None, max_length=500)


class VitalSignsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    encounter_id: str
    blood_pressure_systolic: Optional[int] = None
    blood_pressure_diastolic: Optional[int] = None
    heart_rate: Optional[int] = None
    respiratory_rate: Optional[int] = None
    temperature: Optional[float] = None
    oxygen_saturation: Optional[int] = None
    weight_kg: Optional[float] = None
    height_cm: Optional[float] = None
    bmi: Optional[float] = None
    pain_score: Optional[int] = None
    notes: Optional[str] = None
    recorded_at: datetime


class VitalSignsListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[VitalSignsResponse]


# Medication Order Schemas
class MedicationOrderBase(BaseModel):
    medication_name: str = Field(max_length=300)
    rxnorm_code: Optional[str] = Field(default=None, max_length=20)
    dosage: str = Field(max_length=100)
    dosage_unit: Optional[str] = Field(default=None, max_length=50)
    route: Literal["ORAL", "IV", "IM", "SUBCUTANEOUS", "TOPICAL", "INHALATION", "RECTAL", "OTHER"]
    frequency: str = Field(max_length=100)
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    instructions: Optional[str] = Field(default=None, max_length=500)
    ordering_physician: Optional[str] = Field(default=None, max_length=200)


class MedicationOrderCreate(MedicationOrderBase):
    patient_id: str
    encounter_id: str


class MedicationOrderUpdate(BaseModel):
    dosage: Optional[str] = Field(default=None, max_length=100)
    dosage_unit: Optional[str] = Field(default=None, max_length=50)
    route: Optional[Literal["ORAL", "IV", "IM", "SUBCUTANEOUS", "TOPICAL", "INHALATION", "RECTAL", "OTHER"]] = None
    frequency: Optional[str] = Field(default=None, max_length=100)
    end_date: Optional[datetime] = None
    instructions: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["PENDING", "VERIFIED", "ACTIVE", "COMPLETED", "DISCONTINUED", "CANCELLED"]] = None


class MedicationOrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_id: str
    patient_name: str
    encounter_id: str
    medication_name: str
    rxnorm_code: Optional[str] = None
    dosage: str
    dosage_unit: Optional[str] = None
    route: Literal["ORAL", "IV", "IM", "SUBCUTANEOUS", "TOPICAL", "INHALATION", "RECTAL", "OTHER"]
    frequency: str
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    instructions: Optional[str] = None
    ordering_physician: Optional[str] = None
    status: Literal["PENDING", "VERIFIED", "ACTIVE", "COMPLETED", "DISCONTINUED", "CANCELLED"]
    verified_by: Optional[str] = None
    verified_at: Optional[datetime] = None
    has_allergy_alert: bool
    allergy_alert_message: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class MedicationOrderListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MedicationOrderResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class MedicationVerification(BaseModel):
    verified_by: str = Field(max_length=200)
    verification_action: Literal["APPROVE", "REJECT"]
    verification_notes: Optional[str] = Field(default=None, max_length=500)


# Dashboard Schemas
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_patients: int
    active_encounters: int
    pending_medication_orders: int
    completed_encounters_today: int
    recent_encounters: List[EncounterResponse]