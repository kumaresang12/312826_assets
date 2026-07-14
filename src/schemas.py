from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime, date

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Patient schemas
class PatientBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    middle_name: Optional[str] = Field(None, max_length=100)
    date_of_birth: date
    gender: Literal['male', 'female', 'other', 'unknown']
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    address: Optional[str] = Field(None, max_length=500)
    emergency_contact_name: Optional[str] = Field(None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    insurance_provider: Optional[str] = Field(None, max_length=200)
    insurance_policy_number: Optional[str] = Field(None, max_length=100)

class PatientRequest(PatientBase):
    pass

class PatientUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    middle_name: Optional[str] = Field(None, max_length=100)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal['male', 'female', 'other', 'unknown']] = None
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    address: Optional[str] = Field(None, max_length=500)
    emergency_contact_name: Optional[str] = Field(None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    insurance_provider: Optional[str] = Field(None, max_length=200)
    insurance_policy_number: Optional[str] = Field(None, max_length=100)

class PatientResponse(PatientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    mrn: str
    admission_status: Literal['admitted', 'discharged', 'pending_discharge']
    created_at: datetime
    updated_at: datetime

class PatientVerificationRequest(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    date_of_birth: date
    address: str = Field(max_length=500)

class PatientVerificationResponse(BaseModel):
    matches: List[PatientResponse]
    verification_score: float = Field(ge=0, le=1)

# Admission schemas
class AdmissionBase(BaseModel):
    patient_id: str
    admission_source: Literal['emergency_room', 'physician_referral', 'transfer', 'direct_admit', 'other']
    chief_complaint: str = Field(max_length=1000)
    attending_physician: Optional[str] = Field(None, max_length=200)
    ward: Optional[str] = Field(None, max_length=50)
    bed_number: Optional[str] = Field(None, max_length=20)
    admission_notes: Optional[str] = Field(None, max_length=2000)

class AdmissionRequest(AdmissionBase):
    pass

class AdmissionUpdate(BaseModel):
    patient_id: Optional[str] = None
    admission_source: Optional[Literal['emergency_room', 'physician_referral', 'transfer', 'direct_admit', 'other']] = None
    chief_complaint: Optional[str] = Field(None, max_length=1000)
    attending_physician: Optional[str] = Field(None, max_length=200)
    ward: Optional[str] = Field(None, max_length=50)
    bed_number: Optional[str] = Field(None, max_length=20)
    admission_notes: Optional[str] = Field(None, max_length=2000)

class AdmissionResponse(AdmissionBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_name: str
    patient_mrn: str
    admission_date: datetime
    status: Literal['active', 'pending_discharge', 'discharged']
    discharge_date: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Clinical Assessment schemas
class ClinicalAssessmentBase(BaseModel):
    patient_id: str
    admission_id: Optional[str] = None
    assessment_type: Literal['initial', 'ongoing', 'discharge']
    temperature: Optional[float] = None
    heart_rate: Optional[int] = Field(None, ge=0)
    blood_pressure_systolic: Optional[int] = Field(None, ge=0)
    blood_pressure_diastolic: Optional[int] = Field(None, ge=0)
    respiratory_rate: Optional[int] = Field(None, ge=0)
    oxygen_saturation: Optional[int] = Field(None, ge=0, le=100)
    allergies: Optional[List[str]] = None
    no_known_allergies: bool = False
    current_medications: Optional[List[str]] = None
    medical_history: Optional[str] = Field(None, max_length=2000)
    language_needs: Optional[str] = Field(None, max_length=100)
    mobility_status: Optional[Literal['independent', 'assistance_needed', 'immobile']] = None
    fall_risk_score: Optional[int] = Field(None, ge=0, le=10)
    assessment_notes: Optional[str] = Field(None, max_length=2000)

class ClinicalAssessmentRequest(ClinicalAssessmentBase):
    pass

class ClinicalAssessmentUpdate(BaseModel):
    patient_id: Optional[str] = None
    admission_id: Optional[str] = None
    assessment_type: Optional[Literal['initial', 'ongoing', 'discharge']] = None
    temperature: Optional[float] = None
    heart_rate: Optional[int] = Field(None, ge=0)
    blood_pressure_systolic: Optional[int] = Field(None, ge=0)
    blood_pressure_diastolic: Optional[int] = Field(None, ge=0)
    respiratory_rate: Optional[int] = Field(None, ge=0)
    oxygen_saturation: Optional[int] = Field(None, ge=0, le=100)
    allergies: Optional[List[str]] = None
    no_known_allergies: Optional[bool] = None
    current_medications: Optional[List[str]] = None
    medical_history: Optional[str] = Field(None, max_length=2000)
    language_needs: Optional[str] = Field(None, max_length=100)
    mobility_status: Optional[Literal['independent', 'assistance_needed', 'immobile']] = None
    fall_risk_score: Optional[int] = Field(None, ge=0, le=10)
    assessment_notes: Optional[str] = Field(None, max_length=2000)

class ClinicalAssessmentResponse(ClinicalAssessmentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_name: str
    assessment_date: datetime
    assessed_by: str
    created_at: datetime
    updated_at: datetime

# Discharge Plan schemas
class DischargePlanBase(BaseModel):
    patient_id: str
    admission_id: Optional[str] = None
    discharge_destination: Literal['home', 'skilled_nursing', 'rehab_facility', 'home_health', 'hospice', 'other']
    target_discharge_date: Optional[date] = None
    discharge_barriers: Optional[List[str]] = None
    post_discharge_needs: Optional[List[str]] = None
    discharge_medications: Optional[List[str]] = None
    follow_up_appointments: Optional[List[str]] = None
    discharge_instructions: Optional[str] = Field(None, max_length=2000)
    transportation_arranged: bool = False
    equipment_needed: Optional[List[str]] = None
    plan_notes: Optional[str] = Field(None, max_length=2000)

class DischargePlanRequest(DischargePlanBase):
    pass

class DischargePlanUpdate(BaseModel):
    patient_id: Optional[str] = None
    admission_id: Optional[str] = None
    discharge_destination: Optional[Literal['home', 'skilled_nursing', 'rehab_facility', 'home_health', 'hospice', 'other']] = None
    target_discharge_date: Optional[date] = None
    discharge_barriers: Optional[List[str]] = None
    post_discharge_needs: Optional[List[str]] = None
    discharge_medications: Optional[List[str]] = None
    follow_up_appointments: Optional[List[str]] = None
    discharge_instructions: Optional[str] = Field(None, max_length=2000)
    transportation_arranged: Optional[bool] = None
    equipment_needed: Optional[List[str]] = None
    plan_notes: Optional[str] = Field(None, max_length=2000)

class DischargePlanResponse(DischargePlanBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_name: str
    status: Literal['draft', 'in_progress', 'ready', 'completed']
    created_by: str
    created_at: datetime
    updated_at: datetime

# Pagination response schemas
class PatientListResponse(BaseModel):
    patients: List[PatientResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class AdmissionListResponse(BaseModel):
    admissions: List[AdmissionResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class ClinicalAssessmentListResponse(BaseModel):
    assessments: List[ClinicalAssessmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class DischargePlanListResponse(BaseModel):
    discharge_plans: List[DischargePlanResponse]
    total: int
    page: int
    page_size: int
    total_pages: int