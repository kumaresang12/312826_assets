from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date
from decimal import Decimal

# Auth Schemas
class LoginRequest(BaseModel):
    email: str = Field(description="Email address")
    password: str = Field(min_length=8, description="Password")

class UserInfo(BaseModel):
    id: str
    email: str
    role: Literal['member', 'admin']

class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "Bearer"
    expires_in: int = 3600
    user: UserInfo

# Error Schemas
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Member Schemas
class MemberBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(description="Email address")
    phone: str = Field(max_length=20)
    date_of_birth: date
    address: Optional[str] = Field(default=None, max_length=500)
    plan_id: str = Field(description="Plan UUID")
    enrollment_date: Optional[date] = None

class CreateMemberRequest(MemberBase):
    pass

class UpdateMemberRequest(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = None
    phone: Optional[str] = Field(default=None, max_length=20)
    address: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal['active', 'inactive', 'suspended']] = None

class MemberResponse(MemberBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    member_number: str
    status: Literal['active', 'inactive', 'suspended']
    created_at: datetime
    updated_at: datetime

class MemberListResponse(BaseModel):
    items: List[MemberResponse]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)

# Dependent Schemas
class DependentBase(BaseModel):
    member_id: str = Field(description="Member UUID")
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    date_of_birth: date
    relationship: Literal['spouse', 'child', 'domestic_partner']
    is_covered: bool = True
    coverage_start_date: Optional[date] = None

class CreateDependentRequest(DependentBase):
    pass

class UpdateDependentRequest(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    relationship: Optional[Literal['spouse', 'child', 'domestic_partner']] = None
    is_covered: Optional[bool] = None
    coverage_start_date: Optional[date] = None

class DependentResponse(DependentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

class DependentListResponse(BaseModel):
    items: List[DependentResponse]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)

# Plan Schemas
class PlanBase(BaseModel):
    plan_name: str = Field(max_length=200)
    plan_code: str = Field(max_length=20)
    plan_type: Literal['individual', 'family', 'employer']
    description: Optional[str] = Field(default=None, max_length=1000)
    monthly_premium: Decimal = Field(ge=0)
    deductible_individual: Decimal = Field(ge=0)
    deductible_family: Decimal = Field(ge=0)
    out_of_pocket_max_individual: Decimal = Field(gt=0)
    out_of_pocket_max_family: Decimal = Field(gt=0)
    copay_primary_care: Decimal = Field(ge=0)
    copay_specialist: Decimal = Field(ge=0)

class CreatePlanRequest(PlanBase):
    pass

class UpdatePlanRequest(BaseModel):
    plan_name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    monthly_premium: Optional[Decimal] = Field(default=None, ge=0)
    deductible_individual: Optional[Decimal] = Field(default=None, ge=0)
    deductible_family: Optional[Decimal] = Field(default=None, ge=0)
    out_of_pocket_max_individual: Optional[Decimal] = Field(default=None, gt=0)
    out_of_pocket_max_family: Optional[Decimal] = Field(default=None, gt=0)
    copay_primary_care: Optional[Decimal] = Field(default=None, ge=0)
    copay_specialist: Optional[Decimal] = Field(default=None, ge=0)
    status: Optional[Literal['active', 'inactive']] = None

class PlanResponse(PlanBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal['active', 'inactive']
    created_at: datetime
    updated_at: datetime

class PlanListResponse(BaseModel):
    items: List[PlanResponse]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)

# Coverage Schemas
class CoverageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    member_id: str
    plan_id: str
    policy_number: str = Field(max_length=50)
    effective_date: date
    termination_date: Optional[date] = None
    deductible_individual: Decimal = Field(ge=0)
    deductible_family: Decimal = Field(ge=0)
    out_of_pocket_max_individual: Decimal = Field(ge=0)
    out_of_pocket_max_family: Decimal = Field(ge=0)
    copay_primary_care: Decimal = Field(ge=0)
    copay_specialist: Decimal = Field(ge=0)
    deductible_met_individual: Decimal = Field(ge=0)
    deductible_met_family: Decimal = Field(ge=0)
    created_at: datetime
    updated_at: datetime

# Claim Schemas
class ClaimResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    member_id: str
    claim_number: str
    service_date: date
    provider_name: str = Field(max_length=200)
    provider_npi: Optional[str] = Field(default=None, max_length=10)
    diagnosis: str = Field(max_length=500)
    procedure_code: Optional[str] = Field(default=None, max_length=10)
    total_amount: Decimal = Field(gt=0)
    covered_amount: Decimal = Field(ge=0)
    member_responsibility: Decimal = Field(ge=0)
    status: Literal['submitted', 'processing', 'approved', 'denied', 'paid']
    processed_date: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

class ClaimListResponse(BaseModel):
    items: List[ClaimResponse]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)