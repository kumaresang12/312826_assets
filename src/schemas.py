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
    gender: Literal["Male", "Female", "Other"]
    ssn: Optional[str] = Field(default=None, max_length=11)
    phone: str = Field(max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    address_line1: Optional[str] = Field(default=None, max_length=255)
    address_city: Optional[str] = Field(default=None, max_length=100)
    address_state: Optional[str] = Field(default=None, max_length=50)
    address_zip: Optional[str] = Field(default=None, max_length=20)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    insurance_provider: Optional[str] = Field(default=None, max_length=200)
    insurance_policy_number: Optional[str] = Field(default=None, max_length=100)
    insurance_group_number: Optional[str] = Field(default=None, max_length=100)


class PatientCreate(PatientBase):
    pass


class PatientUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal["Male", "Female", "Other"]] = None
    ssn: Optional[str] = Field(default=None, max_length=11)
    phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    address_line1: Optional[str] = Field(default=None, max_length=255)
    address_city: Optional[str] = Field(default=None, max_length=100)
    address_state: Optional[str] = Field(default=None, max_length=50)
    address_zip: Optional[str] = Field(default=None, max_length=20)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    insurance_provider: Optional[str] = Field(default=None, max_length=200)
    insurance_policy_number: Optional[str] = Field(default=None, max_length=100)
    insurance_group_number: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal["Active", "Inactive", "Deceased"]] = None


class PatientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    mrn: str
    first_name: str
    last_name: str
    date_of_birth: date
    gender: Literal["Male", "Female", "Other"]
    ssn: Optional[str] = None
    phone: str
    email: Optional[str] = None
    address_line1: Optional[str] = None
    address_city: Optional[str] = None
    address_state: Optional[str] = None
    address_zip: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    insurance_provider: Optional[str] = None
    insurance_policy_number: Optional[str] = None
    insurance_group_number: Optional[str] = None
    status: Literal["Active", "Inactive", "Deceased"]
    created_at: datetime
    updated_at: datetime


class PatientListResponse(BaseModel):
    items: List[PatientResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Encounter Schemas
class EncounterBase(BaseModel):
    encounter_date: datetime
    chief_complaint: str = Field(max_length=500)
    vitals_blood_pressure: Optional[str] = Field(default=None, max_length=20)
    vitals_temperature: Optional[float] = None
    vitals_pulse: Optional[int] = Field(default=None, ge=0)
    vitals_weight: Optional[float] = None
    vitals_height: Optional[float] = None
    vitals_o2_saturation: Optional[int] = Field(default=None, ge=0, le=100)
    soap_subjective: Optional[str] = None
    soap_objective: Optional[str] = None
    soap_assessment: Optional[str] = None
    soap_plan: Optional[str] = None
    icd10_codes: Optional[str] = Field(default=None, max_length=500)


class EncounterCreate(EncounterBase):
    patient_id: str


class EncounterUpdate(BaseModel):
    encounter_date: Optional[datetime] = None
    chief_complaint: Optional[str] = Field(default=None, max_length=500)
    vitals_blood_pressure: Optional[str] = Field(default=None, max_length=20)
    vitals_temperature: Optional[float] = None
    vitals_pulse: Optional[int] = Field(default=None, ge=0)
    vitals_weight: Optional[float] = None
    vitals_height: Optional[float] = None
    vitals_o2_saturation: Optional[int] = Field(default=None, ge=0, le=100)
    soap_subjective: Optional[str] = None
    soap_objective: Optional[str] = None
    soap_assessment: Optional[str] = None
    soap_plan: Optional[str] = None
    icd10_codes: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["Draft", "In Progress", "Completed", "Signed"]] = None


class EncounterResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_id: str
    patient_name: str
    patient_mrn: str
    encounter_date: datetime
    chief_complaint: str
    vitals_blood_pressure: Optional[str] = None
    vitals_temperature: Optional[float] = None
    vitals_pulse: Optional[int] = None
    vitals_weight: Optional[float] = None
    vitals_height: Optional[float] = None
    vitals_o2_saturation: Optional[int] = None
    soap_subjective: Optional[str] = None
    soap_objective: Optional[str] = None
    soap_assessment: Optional[str] = None
    soap_plan: Optional[str] = None
    icd10_codes: Optional[str] = None
    status: Literal["Draft", "In Progress", "Completed", "Signed"]
    created_at: datetime
    updated_at: datetime


class EncounterListResponse(BaseModel):
    items: List[EncounterResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Prescription Schemas
class PrescriptionBase(BaseModel):
    medication_name: str = Field(max_length=255)
    dosage: str = Field(max_length=100)
    frequency: str = Field(max_length=100)
    route: Literal["Oral", "Topical", "Intravenous", "Intramuscular", "Subcutaneous", "Inhalation", "Rectal", "Ophthalmic"] = "Oral"
    duration_days: int = Field(ge=1)
    quantity: int = Field(ge=1)
    refills: int = Field(default=0, ge=0)
    instructions: Optional[str] = None


class PrescriptionCreate(PrescriptionBase):
    patient_id: str
    encounter_id: str


class PrescriptionUpdate(BaseModel):
    medication_name: Optional[str] = Field(default=None, max_length=255)
    dosage: Optional[str] = Field(default=None, max_length=100)
    frequency: Optional[str] = Field(default=None, max_length=100)
    route: Optional[Literal["Oral", "Topical", "Intravenous", "Intramuscular", "Subcutaneous", "Inhalation", "Rectal", "Ophthalmic"]] = None
    duration_days: Optional[int] = Field(default=None, ge=1)
    quantity: Optional[int] = Field(default=None, ge=1)
    refills: Optional[int] = Field(default=None, ge=0)
    instructions: Optional[str] = None
    status: Optional[Literal["Active", "Completed", "Cancelled", "Expired"]] = None


class PrescriptionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    rx_number: str
    patient_id: str
    patient_name: str
    patient_mrn: str
    encounter_id: str
    medication_name: str
    dosage: str
    frequency: str
    route: Literal["Oral", "Topical", "Intravenous", "Intramuscular", "Subcutaneous", "Inhalation", "Rectal", "Ophthalmic"]
    duration_days: int
    quantity: int
    refills: int
    instructions: Optional[str] = None
    prescribed_date: datetime
    status: Literal["Active", "Completed", "Cancelled", "Expired"]
    created_at: datetime
    updated_at: datetime


class PrescriptionListResponse(BaseModel):
    items: List[PrescriptionResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class EncounterPrescriptionListResponse(BaseModel):
    items: List[PrescriptionResponse]
    total: int


# Dashboard Schema
class DashboardStats(BaseModel):
    total_patients: int
    active_patients: int
    todays_encounters: int
    pending_encounters: int
    active_prescriptions: int
    recent_patients: List[PatientResponse]
    recent_encounters: List[EncounterResponse]


# Audit Log Schema
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    action: Literal["CREATE", "READ", "UPDATE", "DELETE"]
    entity_type: Literal["Patient", "Encounter", "Prescription"]
    entity_id: str
    user_id: str
    user_name: str
    ip_address: Optional[str] = None
    changes: Optional[dict[str, Any]] = None
    created_at: datetime


class AuditLogListResponse(BaseModel):
    items: List[AuditLogResponse]
    total: int
    page: int
    page_size: int
    total_pages: int