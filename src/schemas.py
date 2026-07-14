from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date

# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# User schemas
class UserBase(BaseModel):
    username: str = Field(max_length=50)
    email: str = Field(max_length=100)
    first_name: str = Field(max_length=50)
    last_name: str = Field(max_length=50)
    role: Literal["admin", "doctor", "nurse", "receptionist"]
    department: Optional[str] = Field(None, max_length=50)

class CreateUserRequest(UserBase):
    password: str = Field(max_length=100)

class UpdateUserRequest(BaseModel):
    email: Optional[str] = Field(None, max_length=100)
    first_name: Optional[str] = Field(None, max_length=50)
    last_name: Optional[str] = Field(None, max_length=50)
    role: Optional[Literal["admin", "doctor", "nurse", "receptionist"]] = None
    department: Optional[str] = Field(None, max_length=50)
    status: Optional[Literal["active", "inactive"]] = None

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["active", "inactive"]
    last_login: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Patient schemas
class PatientBase(BaseModel):
    first_name: str = Field(max_length=50)
    last_name: str = Field(max_length=50)
    middle_name: Optional[str] = Field(None, max_length=50)
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    phone: str = Field(max_length=15)
    email: Optional[str] = Field(None, max_length=100)
    address: Optional[str] = Field(None, max_length=200)
    city: Optional[str] = Field(None, max_length=50)
    state: Optional[str] = Field(None, max_length=30)
    zip_code: Optional[str] = Field(None, max_length=10)
    emergency_contact_name: Optional[str] = Field(None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(None, max_length=15)
    insurance_provider: Optional[str] = Field(None, max_length=100)
    insurance_policy_number: Optional[str] = Field(None, max_length=50)

class CreatePatientRequest(PatientBase):
    pass

class UpdatePatientRequest(BaseModel):
    first_name: Optional[str] = Field(None, max_length=50)
    last_name: Optional[str] = Field(None, max_length=50)
    middle_name: Optional[str] = Field(None, max_length=50)
    phone: Optional[str] = Field(None, max_length=15)
    email: Optional[str] = Field(None, max_length=100)
    address: Optional[str] = Field(None, max_length=200)
    city: Optional[str] = Field(None, max_length=50)
    state: Optional[str] = Field(None, max_length=30)
    zip_code: Optional[str] = Field(None, max_length=10)
    emergency_contact_name: Optional[str] = Field(None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(None, max_length=15)
    insurance_provider: Optional[str] = Field(None, max_length=100)
    insurance_policy_number: Optional[str] = Field(None, max_length=50)
    status: Optional[Literal["active", "inactive", "discharged"]] = None
    version: Optional[int] = Field(None, ge=0)

class PatientResponse(PatientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    mrn: str = Field(max_length=20)
    status: Literal["active", "inactive", "discharged"]
    version: int = Field(ge=0)
    created_at: datetime
    updated_at: datetime

# Audit Log schemas
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_id: str
    action: Literal["created", "updated", "status_changed"]
    field_changes: dict[str, Any]
    performed_by: str = Field(max_length=100)
    performed_by_role: Literal["admin", "doctor", "nurse", "receptionist"]
    timestamp: datetime
    ip_address: Optional[str] = Field(None, max_length=45)

# Pagination
class PaginationResponse(BaseModel):
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    total_items: int = Field(ge=0)
    total_pages: int = Field(ge=0)

# List responses
class PatientListResponse(BaseModel):
    data: List[PatientResponse]
    pagination: PaginationResponse

class UserListResponse(BaseModel):
    data: List[UserResponse]
    pagination: PaginationResponse

class HistoryListResponse(BaseModel):
    data: List[AuditLogResponse]
    pagination: PaginationResponse

# Auth schemas
class LoginRequest(BaseModel):
    username: str = Field(max_length=50)
    password: str = Field(max_length=100)

class LoginResponse(BaseModel):
    token: str
    user: UserResponse
    expires_at: datetime

# Duplicate validation schemas
class ValidateDuplicateRequest(BaseModel):
    first_name: str = Field(max_length=50)
    last_name: str = Field(max_length=50)
    date_of_birth: date
    phone: Optional[str] = Field(None, max_length=15)

class ValidateDuplicateResponse(BaseModel):
    has_duplicates: bool
    potential_matches: List[PatientResponse]