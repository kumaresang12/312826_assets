from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Department Schemas
class DepartmentBase(BaseModel):
    name: str = Field(max_length=100)
    code: str = Field(max_length=20)
    description: Optional[str] = Field(default=None, max_length=500)
    floor: Optional[str] = Field(default=None, max_length=20)
    phone_extension: Optional[str] = Field(default=None, max_length=10)
    is_active: bool = True


class DepartmentCreate(DepartmentBase):
    pass


class DepartmentUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    code: Optional[str] = Field(default=None, max_length=20)
    description: Optional[str] = Field(default=None, max_length=500)
    floor: Optional[str] = Field(default=None, max_length=20)
    phone_extension: Optional[str] = Field(default=None, max_length=10)
    is_active: Optional[bool] = None


class DepartmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    code: str
    description: Optional[str] = None
    floor: Optional[str] = None
    phone_extension: Optional[str] = None
    is_active: bool
    patient_count: int
    staff_count: int
    created_at: datetime
    updated_at: datetime


# Staff Schemas
class StaffBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=200)
    phone: Optional[str] = Field(default=None, max_length=20)
    role: Literal["doctor", "nurse", "admin", "support"]
    department_id: str
    specialty: Optional[str] = Field(default=None, max_length=100)
    license_number: Optional[str] = Field(default=None, max_length=50)


class StaffCreate(StaffBase):
    pass


class StaffUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=200)
    phone: Optional[str] = Field(default=None, max_length=20)
    role: Optional[Literal["doctor", "nurse", "admin", "support"]] = None
    department_id: Optional[str] = None
    specialty: Optional[str] = Field(default=None, max_length=100)
    license_number: Optional[str] = Field(default=None, max_length=50)
    is_active: Optional[bool] = None


class StaffResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_id: str
    first_name: str
    last_name: str
    email: str
    phone: Optional[str] = None
    role: Literal["doctor", "nurse", "admin", "support"]
    department_id: str
    department_name: str
    specialty: Optional[str] = None
    license_number: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


# Patient Schemas
class PatientBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    department_id: str
    assigned_doctor_id: Optional[str] = None
    room_number: Optional[str] = Field(default=None, max_length=20)
    bed_number: Optional[str] = Field(default=None, max_length=10)
    diagnosis: Optional[str] = Field(default=None, max_length=500)
    allergies: Optional[str] = Field(default=None, max_length=500)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)


class PatientCreate(PatientBase):
    admission_date: Optional[datetime] = None


class PatientUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal["male", "female", "other"]] = None
    department_id: Optional[str] = None
    assigned_doctor_id: Optional[str] = None
    room_number: Optional[str] = Field(default=None, max_length=20)
    bed_number: Optional[str] = Field(default=None, max_length=10)
    status: Optional[Literal["admitted", "discharged", "transferred"]] = None
    diagnosis: Optional[str] = Field(default=None, max_length=500)
    allergies: Optional[str] = Field(default=None, max_length=500)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)


class PatientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    mrn: str
    first_name: str
    last_name: str
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    department_id: str
    department_name: str
    assigned_doctor_id: Optional[str] = None
    assigned_doctor_name: Optional[str] = None
    room_number: Optional[str] = None
    bed_number: Optional[str] = None
    status: Literal["admitted", "discharged", "transferred"]
    admission_date: Optional[datetime] = None
    diagnosis: Optional[str] = None
    allergies: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Clinical Note Schemas
class ClinicalNoteBase(BaseModel):
    patient_id: str
    note_type: Literal["admission", "progress", "discharge", "consultation"]
    content: str
    is_signed: bool = False


class ClinicalNoteCreate(ClinicalNoteBase):
    pass


class ClinicalNoteUpdate(BaseModel):
    note_type: Optional[Literal["admission", "progress", "discharge", "consultation"]] = None
    content: Optional[str] = None
    is_signed: Optional[bool] = None


class ClinicalNoteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_id: str
    patient_name: str
    author_id: str
    author_name: str
    note_type: Literal["admission", "progress", "discharge", "consultation"]
    content: str
    is_signed: bool
    signed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Task Schemas
class TaskBase(BaseModel):
    patient_id: str
    assigned_to_id: str
    title: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    priority: Literal["low", "medium", "high", "urgent"]
    due_date: Optional[datetime] = None


class TaskCreate(TaskBase):
    pass


class TaskUpdate(BaseModel):
    assigned_to_id: Optional[str] = None
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    priority: Optional[Literal["low", "medium", "high", "urgent"]] = None
    status: Optional[Literal["assigned", "in_progress", "completed", "verified"]] = None
    due_date: Optional[datetime] = None
    completion_notes: Optional[str] = Field(default=None, max_length=500)


class TaskStatusUpdate(BaseModel):
    status: Literal["assigned", "in_progress", "completed", "verified"]


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_id: str
    patient_name: str
    created_by_id: str
    created_by_name: str
    assigned_to_id: str
    assigned_to_name: str
    title: str
    description: Optional[str] = None
    priority: Literal["low", "medium", "high", "urgent"]
    status: Literal["assigned", "in_progress", "completed", "verified"]
    due_date: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    completion_notes: Optional[str] = None
    is_overdue: bool
    created_at: datetime
    updated_at: datetime


# Medication Schemas
class MedicationBase(BaseModel):
    patient_id: str
    medication_name: str = Field(max_length=200)
    dosage: str = Field(max_length=100)
    route: Literal["oral", "iv", "im", "sc", "topical", "inhaled"]
    frequency: str = Field(max_length=100)
    start_date: datetime
    end_date: Optional[datetime] = None
    instructions: Optional[str] = Field(default=None, max_length=500)
    is_high_risk: bool = False


class MedicationCreate(MedicationBase):
    pass


class MedicationUpdate(BaseModel):
    medication_name: Optional[str] = Field(default=None, max_length=200)
    dosage: Optional[str] = Field(default=None, max_length=100)
    route: Optional[Literal["oral", "iv", "im", "sc", "topical", "inhaled"]] = None
    frequency: Optional[str] = Field(default=None, max_length=100)
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    status: Optional[Literal["active", "discontinued", "completed"]] = None
    instructions: Optional[str] = Field(default=None, max_length=500)
    is_high_risk: Optional[bool] = None


class MedicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_id: str
    patient_name: str
    prescribed_by_id: str
    prescribed_by_name: str
    medication_name: str
    dosage: str
    route: Literal["oral", "iv", "im", "sc", "topical", "inhaled"]
    frequency: str
    start_date: datetime
    end_date: Optional[datetime] = None
    status: Literal["active", "discontinued", "completed"]
    instructions: Optional[str] = None
    is_high_risk: bool
    created_at: datetime
    updated_at: datetime


# Medication Administration Schemas
class MedicationAdministrationBase(BaseModel):
    medication_id: str
    scheduled_time: datetime
    status: Literal["administered", "missed", "refused", "held"]
    administered_time: Optional[datetime] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class MedicationAdministrationCreate(MedicationAdministrationBase):
    pass


class MedicationAdministrationUpdate(BaseModel):
    status: Optional[Literal["administered", "missed", "refused", "held"]] = None
    administered_time: Optional[datetime] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class MedicationAdministrationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    medication_id: str
    medication_name: str
    patient_id: str
    patient_name: str
    administered_by_id: Optional[str] = None
    administered_by_name: Optional[str] = None
    scheduled_time: datetime
    administered_time: Optional[datetime] = None
    status: Literal["administered", "missed", "refused", "held"]
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Dashboard Summary
class DashboardSummary(BaseModel):
    total_patients: int
    admitted_patients: int
    total_staff: int
    active_doctors: int
    active_nurses: int
    pending_tasks: int
    overdue_tasks: int
    medications_due_today: int
    recent_admissions: int
    recent_discharges: int


# Paginated Response Schemas
class PaginatedPatientResponse(BaseModel):
    items: List[PatientResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedDepartmentResponse(BaseModel):
    items: List[DepartmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedStaffResponse(BaseModel):
    items: List[StaffResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedClinicalNoteResponse(BaseModel):
    items: List[ClinicalNoteResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedTaskResponse(BaseModel):
    items: List[TaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedMedicationResponse(BaseModel):
    items: List[MedicationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedMedicationAdministrationResponse(BaseModel):
    items: List[MedicationAdministrationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int