from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict

# Error Response
class ErrorResponse(BaseModel):
    status_code: int = Field(example=422)
    error_type: str = Field(example="validation_error")
    message: str = Field(example="Invalid input")
    details: Optional[dict[str, Any]] = None

# Patient Schemas
class PatientBase(BaseModel):
    legal_name: str = Field(max_length=100)
    date_of_birth: date
    gender: Literal['male', 'female', 'other', 'prefer_not_to_say']
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=100)
    address_line1: Optional[str] = Field(None, max_length=100)
    address_line2: Optional[str] = Field(None, max_length=100)
    city: Optional[str] = Field(None, max_length=50)
    state: Optional[str] = Field(None, max_length=50)
    zip_code: Optional[str] = Field(None, max_length=10)
    insurance_provider: Optional[str] = Field(None, max_length=100)
    insurance_id: Optional[str] = Field(None, max_length=50)
    emergency_contact_name: Optional[str] = Field(None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)

class PatientCreate(PatientBase):
    pass

class PatientUpdate(BaseModel):
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=100)
    address_line1: Optional[str] = Field(None, max_length=100)
    address_line2: Optional[str] = Field(None, max_length=100)
    city: Optional[str] = Field(None, max_length=50)
    state: Optional[str] = Field(None, max_length=50)
    zip_code: Optional[str] = Field(None, max_length=10)
    insurance_provider: Optional[str] = Field(None, max_length=100)
    insurance_id: Optional[str] = Field(None, max_length=50)
    emergency_contact_name: Optional[str] = Field(None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)

class Patient(PatientBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    mrn: str = Field(max_length=20)
    status: Literal['active', 'discharged', 'pending']
    created_at: datetime
    updated_at: datetime

# Identity Verification
class IdentityVerification(BaseModel):
    legal_name: str = Field(max_length=100)
    date_of_birth: date
    address_line1: str = Field(max_length=100)

# Admission Schemas
class AdmissionBase(BaseModel):
    patient_id: str
    triage_level: Literal['emergency', 'urgent', 'semi_urgent', 'non_urgent', 'elective']
    chief_complaint: Optional[str] = Field(None, max_length=500)
    ward: str = Field(max_length=50)
    bed_number: Optional[str] = Field(None, max_length=10)
    assigned_nurse_id: Optional[str] = None
    admission_notes: Optional[str] = None
    estimated_los_days: Optional[int] = Field(None, ge=1)

class AdmissionCreate(AdmissionBase):
    pass

class AdmissionUpdate(BaseModel):
    status: Optional[Literal['pending_assessment', 'in_progress', 'ready_for_discharge', 'discharged']] = None
    bed_number: Optional[str] = Field(None, max_length=10)
    assigned_nurse_id: Optional[str] = None
    admission_notes: Optional[str] = None
    estimated_los_days: Optional[int] = Field(None, ge=1)
    admitted_at: Optional[datetime] = None

class Admission(AdmissionBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    admission_number: str = Field(max_length=20)
    status: Literal['pending_assessment', 'in_progress', 'ready_for_discharge', 'discharged']
    admitted_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Clinical Assessment Schemas
class AssessmentBase(BaseModel):
    admission_id: str
    assessed_by: Optional[str] = None
    chief_complaint: Optional[str] = Field(None, max_length=500)
    vital_signs: Optional[dict[str, Any]] = None
    allergies: Optional[List[str]] = None
    current_medications: Optional[List[str]] = None
    medical_history: Optional[str] = None
    physical_exam_findings: Optional[str] = None
    assessment_notes: Optional[str] = None
    care_plan: Optional[str] = None

class AssessmentCreate(AssessmentBase):
    pass

class AssessmentUpdate(BaseModel):
    status: Optional[Literal['pending', 'in_progress', 'completed']] = None
    assessed_by: Optional[str] = None
    chief_complaint: Optional[str] = Field(None, max_length=500)
    vital_signs: Optional[dict[str, Any]] = None
    allergies: Optional[List[str]] = None
    current_medications: Optional[List[str]] = None
    medical_history: Optional[str] = None
    physical_exam_findings: Optional[str] = None
    assessment_notes: Optional[str] = None
    care_plan: Optional[str] = None
    assessment_completed_at: Optional[datetime] = None

class ClinicalAssessment(AssessmentBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    status: Literal['pending', 'in_progress', 'completed']
    assessment_completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Discharge Plan Schemas
class DischargePlanBase(BaseModel):
    admission_id: str
    coordinator_id: Optional[str] = None
    discharge_destination: Optional[Literal['home', 'skilled_nursing', 'rehabilitation', 'hospice', 'other_hospital']] = None
    post_discharge_needs: Optional[List[str]] = None
    medications_prescribed: Optional[List[str]] = None
    follow_up_appointments: Optional[str] = None
    discharge_instructions: Optional[str] = None
    planned_discharge_date: Optional[datetime] = None

class DischargePlanCreate(DischargePlanBase):
    pass

class DischargePlanUpdate(BaseModel):
    status: Optional[Literal['draft', 'under_review', 'approved', 'executed']] = None
    coordinator_id: Optional[str] = None
    discharge_destination: Optional[Literal['home', 'skilled_nursing', 'rehabilitation', 'hospice', 'other_hospital']] = None
    post_discharge_needs: Optional[List[str]] = None
    medications_prescribed: Optional[List[str]] = None
    follow_up_appointments: Optional[str] = None
    discharge_instructions: Optional[str] = None
    discharge_summary: Optional[str] = None
    planned_discharge_date: Optional[datetime] = None
    actual_discharge_date: Optional[datetime] = None

class DischargePlan(DischargePlanBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    status: Literal['draft', 'under_review', 'approved', 'executed']
    discharge_summary: Optional[str] = None
    actual_discharge_date: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime