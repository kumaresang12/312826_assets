from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date
from decimal import Decimal

# Error response schema
class ErrorResponse(BaseModel):
    status_code: int = Field(..., example=422)
    error_type: str = Field(..., example="validation_error") 
    message: str = Field(..., example="Invalid input")
    details: Optional[dict[str, Any]] = None

# Claim schemas
class ClaimBase(BaseModel):
    policy_id: str = Field(..., description="UUID of the policy")
    claim_type: Literal["health", "life"]
    claimant_name: str = Field(..., max_length=255)
    claimant_email: str = Field(..., max_length=255)
    claimant_phone: Optional[str] = Field(None, max_length=20)
    claim_amount: float = Field(..., ge=0)
    incident_date: date
    description: Optional[str] = Field(None, max_length=2000)
    service_details: Optional[dict[str, Any]] = None
    death_details: Optional[dict[str, Any]] = None

class ClaimRequest(ClaimBase):
    pass

class ClaimUpdateRequest(BaseModel):
    status: Optional[Literal["pending", "approved", "rejected", "under_review", "requires_documents"]] = None
    claim_amount: Optional[float] = Field(None, ge=0)
    description: Optional[str] = Field(None, max_length=2000)
    reviewer_notes: Optional[str] = Field(None, max_length=1000)

class ClaimResponse(ClaimBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    claim_number: str
    policy_number: str
    status: Literal["pending", "approved", "rejected", "under_review", "requires_documents"] = "pending"
    complexity_score: int = Field(..., ge=0, le=100)
    assigned_specialist: Optional[str] = None
    reviewer_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Policy schemas  
class PolicyBase(BaseModel):
    policy_type: Literal["health", "life"]
    holder_name: str = Field(..., max_length=255)
    holder_email: str = Field(..., max_length=255)
    holder_phone: Optional[str] = Field(None, max_length=20)
    effective_date: date
    expiration_date: Optional[date] = None
    premium_amount: float = Field(..., gt=0)
    deductible: Optional[float] = Field(0, ge=0)
    coverage_limits: Optional[dict[str, Any]] = None

class PolicyRequest(PolicyBase):
    pass

class PolicyResponse(PolicyBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    policy_number: str
    status: Literal["active", "expired", "cancelled"]
    created_at: datetime
    updated_at: datetime

# Audit log schemas
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    claim_id: Optional[str] = None
    event_type: str
    description: str
    user_id: Optional[str] = None
    metadata: Optional[dict[str, Any]] = None
    created_at: datetime

# Pagination response schemas
class ClaimListResponse(BaseModel):
    items: List[ClaimResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class PolicyListResponse(BaseModel):
    items: List[PolicyResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class AuditLogListResponse(BaseModel):
    items: List[AuditLogResponse]
    total: int
    page: int
    page_size: int
    total_pages: int