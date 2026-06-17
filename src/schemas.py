from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Patient Schemas
class PatientBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    date_of_birth: date
    gender: Literal["male", "female", "other"] = "other"
    phone: Optional[str] = Field(default=None, max_length=20)
    chief_complaint: str = Field(..., max_length=500)
    allergies: Optional[str] = Field(default=None, max_length=500)
    triage_level: int = Field(default=3, ge=1, le=5)
    vital_heart_rate: Optional[int] = Field(default=None, ge=0, le=300)
    vital_blood_pressure: Optional[str] = Field(default=None, max_length=20)
    vital_temperature: Optional[float] = None
    vital_oxygen_saturation: Optional[int] = Field(default=None, ge=0, le=100)


class PatientCreate(PatientBase):
    pass


class PatientUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    chief_complaint: Optional[str] = Field(default=None, max_length=500)
    allergies: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["waiting", "in_treatment", "admitted", "discharged"]] = None
    vital_heart_rate: Optional[int] = Field(default=None, ge=0, le=300)
    vital_blood_pressure: Optional[str] = Field(default=None, max_length=20)
    vital_temperature: Optional[float] = None
    vital_oxygen_saturation: Optional[int] = Field(default=None, ge=0, le=100)


class TriageUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    triage_level: int = Field(..., ge=1, le=5)
    triage_notes: Optional[str] = Field(default=None, max_length=1000)


class PatientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    mrn: str
    first_name: str
    last_name: str
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    phone: Optional[str] = None
    chief_complaint: str
    allergies: Optional[str] = None
    triage_level: int
    triage_notes: Optional[str] = None
    status: Literal["waiting", "in_treatment", "admitted", "discharged"]
    vital_heart_rate: Optional[int] = None
    vital_blood_pressure: Optional[str] = None
    vital_temperature: Optional[float] = None
    vital_oxygen_saturation: Optional[int] = None
    bed_id: Optional[str] = None
    bed_number: Optional[str] = None
    arrival_time: datetime
    created_at: datetime
    updated_at: datetime


class PatientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PatientResponse]
    total: int
    page: int
    page_size: int


# Bed Schemas
class BedBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    bed_number: str = Field(..., max_length=20)
    zone: Literal["trauma", "general", "pediatric", "isolation"]
    has_monitoring: bool = False
    has_oxygen: bool = True


class BedCreate(BedBase):
    pass


class BedUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    zone: Optional[Literal["trauma", "general", "pediatric", "isolation"]] = None
    status: Optional[Literal["available", "occupied", "cleaning", "maintenance"]] = None
    has_monitoring: Optional[bool] = None
    has_oxygen: Optional[bool] = None


class BedResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    bed_number: str
    zone: Literal["trauma", "general", "pediatric", "isolation"]
    status: Literal["available", "occupied", "cleaning", "maintenance"]
    has_monitoring: bool
    has_oxygen: bool
    patient_id: Optional[str] = None
    patient_name: Optional[str] = None
    patient_triage_level: Optional[int] = None
    assigned_at: Optional[datetime] = None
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
class MedicationOrderBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    patient_id: str
    medication_name: str = Field(..., max_length=200)
    dosage: str = Field(..., max_length=100)
    route: Literal["oral", "iv", "im", "subcutaneous", "topical", "inhalation"]
    frequency: str = Field(..., max_length=100)
    ordered_by: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=500)


class MedicationOrderCreate(MedicationOrderBase):
    pass


class MedicationOrderUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    dosage: Optional[str] = Field(default=None, max_length=100)
    route: Optional[Literal["oral", "iv", "im", "subcutaneous", "topical", "inhalation"]] = None
    frequency: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal["pending", "dispensed", "administered", "cancelled"]] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class MedicationAdministerRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    administered_by: str = Field(..., max_length=100)
    notes: Optional[str] = Field(default=None, max_length=500)


class MedicationOrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    order_number: str
    patient_id: str
    patient_name: Optional[str] = None
    medication_name: str
    dosage: str
    route: Literal["oral", "iv", "im", "subcutaneous", "topical", "inhalation"]
    frequency: str
    status: Literal["pending", "dispensed", "administered", "cancelled"]
    ordered_by: Optional[str] = None
    administered_by: Optional[str] = None
    administered_at: Optional[datetime] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class MedicationOrderListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MedicationOrderResponse]
    total: int
    page: int
    page_size: int


# Dashboard Schemas
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_patients: int
    patients_waiting: int
    patients_in_treatment: int
    beds_available: int
    beds_total: int
    beds_occupied: int
    pending_medications: int
    critical_patients: int
    average_wait_time_minutes: int