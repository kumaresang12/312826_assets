from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, Literal
from datetime import datetime, date

# Error Response
class ErrorResponse(BaseModel):
    status_code: int = Field(example=422)
    error_type: str = Field(example="validation_error")
    message: str = Field(example="Invalid input")
    details: Optional[dict] = None

# Patient schemas
class PatientBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    date_of_birth: date
    gender: Literal['male', 'female', 'other']
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    address: Optional[str] = Field(None, max_length=500)
    emergency_contact: Optional[str] = Field(None, max_length=200)
    insurance_id: Optional[str] = Field(None, max_length=50)
    status: Optional[Literal['active', 'inactive', 'admitted']] = 'active'

class PatientCreate(PatientBase):
    pass

class PatientUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal['male', 'female', 'other']] = None
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    address: Optional[str] = Field(None, max_length=500)
    emergency_contact: Optional[str] = Field(None, max_length=200)
    insurance_id: Optional[str] = Field(None, max_length=50)
    status: Optional[Literal['active', 'inactive', 'admitted']] = None

class PatientResponse(PatientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    mrn: str
    created_at: datetime
    updated_at: datetime

# Medication schemas
class MedicationBase(BaseModel):
    patient_id: str
    medication_name: str = Field(max_length=200)
    dosage: str = Field(max_length=100)
    frequency: str = Field(max_length=100)
    route: Literal['oral', 'iv', 'im', 'topical', 'sublingual']
    prescribed_by: str
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    instructions: Optional[str] = Field(None, max_length=1000)
    status: Optional[Literal['active', 'completed', 'held', 'discontinued']] = 'active'

class MedicationCreate(MedicationBase):
    pass

class MedicationUpdate(BaseModel):
    patient_id: Optional[str] = None
    medication_name: Optional[str] = Field(None, max_length=200)
    dosage: Optional[str] = Field(None, max_length=100)
    frequency: Optional[str] = Field(None, max_length=100)
    route: Optional[Literal['oral', 'iv', 'im', 'topical', 'sublingual']] = None
    prescribed_by: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    instructions: Optional[str] = Field(None, max_length=1000)
    status: Optional[Literal['active', 'completed', 'held', 'discontinued']] = None

class MedicationResponse(MedicationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    order_number: str
    patient_name: str
    prescriber_name: str
    last_administered: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

class MedicationAdminister(BaseModel):
    administered_by: str
    barcode: str
    notes: Optional[str] = Field(None, max_length=500)

# Lab Order schemas
class LabOrderBase(BaseModel):
    patient_id: str
    test_name: str = Field(max_length=200)
    test_code: Optional[str] = Field(None, max_length=50)
    ordered_by: str
    priority: Literal['routine', 'urgent', 'stat']
    clinical_notes: Optional[str] = Field(None, max_length=1000)
    collection_date: Optional[datetime] = None
    status: Optional[Literal['pending', 'collected', 'processing', 'completed', 'cancelled']] = 'pending'

class LabOrderCreate(LabOrderBase):
    pass

class LabOrderUpdate(BaseModel):
    patient_id: Optional[str] = None
    test_name: Optional[str] = Field(None, max_length=200)
    test_code: Optional[str] = Field(None, max_length=50)
    ordered_by: Optional[str] = None
    priority: Optional[Literal['routine', 'urgent', 'stat']] = None
    clinical_notes: Optional[str] = Field(None, max_length=1000)
    collection_date: Optional[datetime] = None
    status: Optional[Literal['pending', 'collected', 'processing', 'completed', 'cancelled']] = None

class LabOrderResponse(LabOrderBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    order_number: str
    patient_name: str
    ordering_physician: str
    results: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# User schemas
class UserBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    role: Literal['physician', 'nurse', 'lab_tech', 'pharmacist', 'admin']
    department: Optional[str] = Field(None, max_length=100)
    license_number: Optional[str] = Field(None, max_length=50)
    phone: Optional[str] = Field(None, max_length=20)
    status: Optional[Literal['active', 'inactive']] = 'active'

class UserCreate(UserBase):
    pass

class UserUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=255)
    role: Optional[Literal['physician', 'nurse', 'lab_tech', 'pharmacist', 'admin']] = None
    department: Optional[str] = Field(None, max_length=100)
    license_number: Optional[str] = Field(None, max_length=50)
    phone: Optional[str] = Field(None, max_length=20)
    status: Optional[Literal['active', 'inactive']] = None

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_id: str
    last_login: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Pagination schemas
class PatientListResponse(BaseModel):
    items: list[PatientResponse]
    total: int
    page: int
    page_size: int

class MedicationListResponse(BaseModel):
    items: list[MedicationResponse]
    total: int
    page: int
    page_size: int

class LabOrderListResponse(BaseModel):
    items: list[LabOrderResponse]
    total: int
    page: int
    page_size: int

class UserListResponse(BaseModel):
    items: list[UserResponse]
    total: int
    page: int
    page_size: int