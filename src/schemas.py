from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime, date

# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# User schemas
class UserBase(BaseModel):
    first_name: str = Field(max_length=50)
    last_name: str = Field(max_length=50)
    email: str = Field(max_length=255)
    date_of_birth: date

class UserCreate(UserBase):
    password: str = Field(min_length=8, max_length=100)

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["pending", "verified", "inactive"]
    created_at: datetime
    updated_at: datetime

# Address schemas
class AddressRequest(BaseModel):
    street_address: str = Field(min_length=5, max_length=100)
    address_line_2: Optional[str] = Field(None, max_length=100)
    city: str = Field(min_length=2, max_length=50)
    state_province: str = Field(max_length=50)
    postal_code: str = Field(max_length=20)
    country: str = Field(max_length=3)
    address_type: Literal["billing", "shipping", "both"]

class AddressResponse(AddressRequest):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    created_at: datetime
    updated_at: datetime

# Guardian schemas
class GuardianBase(BaseModel):
    first_name: str = Field(max_length=50)
    last_name: str = Field(max_length=50)
    email: str = Field(max_length=255)

class GuardianResponse(GuardianBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["pending", "verified", "inactive"]
    created_at: datetime
    updated_at: datetime

# Dependent schemas
class DependentRequest(BaseModel):
    first_name: str = Field(max_length=50)
    last_name: str = Field(max_length=50)
    date_of_birth: date
    relationship: Literal["child", "stepchild", "ward", "grandchild", "other"]

class DependentResponse(DependentRequest):
    model_config = ConfigDict(from_attributes=True)
    id: str
    guardian_id: str
    age: int
    created_at: datetime
    updated_at: datetime

# Guardian registration schema
class GuardianRegistrationRequest(GuardianBase):
    password: str = Field(min_length=8, max_length=100)
    dependent: DependentRequest
    consent_confirmed: bool

# Dashboard response
class GuardianDashboardSummary(BaseModel):
    total_dependents: int
    verified_dependents: int
    pending_verification: int

class GuardianDashboardResponse(BaseModel):
    guardian: GuardianResponse
    dependents: List[DependentResponse]
    summary: GuardianDashboardSummary

# Auth request schemas
class EmailVerificationRequest(BaseModel):
    token: str

class EmailCheckRequest(BaseModel):
    email: str

class PasswordResetRequest(BaseModel):
    email: str

# Response schemas
class MessageResponse(BaseModel):
    message: str

class EmailAvailabilityResponse(BaseModel):
    available: bool
    message: str

class HealthResponse(BaseModel):
    status: str

# User list response
class UserListResponse(BaseModel):
    users: List[UserResponse]
    total: int
    page: int
    page_size: int