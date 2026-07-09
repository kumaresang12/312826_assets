from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date
from decimal import Decimal

# Base schemas for candidates
class CandidateBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    phone: str = Field(..., max_length=20)
    position: str = Field(..., max_length=150)
    department: Optional[str] = Field(None, max_length=100)
    start_date: Optional[date] = None
    manager_email: Optional[str] = Field(None, max_length=255)

class CandidateCreate(CandidateBase):
    pass

class CandidateUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    position: Optional[str] = Field(None, max_length=150)
    department: Optional[str] = Field(None, max_length=100)
    start_date: Optional[date] = None
    manager_email: Optional[str] = Field(None, max_length=255)
    status: Optional[Literal['registered', 'document_review', 'background_check', 'hr_approval', 'asset_allocation', 'completed']] = None

class CandidateResponse(CandidateBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal['registered', 'document_review', 'background_check', 'hr_approval', 'asset_allocation', 'completed']
    created_at: datetime
    updated_at: datetime

# Document schemas
class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    candidate_id: str
    document_type: Literal['id_document', 'resume', 'diploma', 'certificate']
    filename: str = Field(..., max_length=255)
    file_size: int = Field(..., ge=0)
    validation_status: Literal['pending', 'valid', 'invalid', 'manual_review']
    confidence_score: Optional[float] = Field(None, ge=0, le=1)
    validation_notes: Optional[str] = Field(None, max_length=500)
    created_at: datetime
    updated_at: datetime

class DocumentValidation(BaseModel):
    validation_status: Literal['valid', 'invalid']
    notes: Optional[str] = Field(None, max_length=500)

# Approval schemas
class ApprovalResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    candidate_id: str
    workflow_type: Literal['hr_screening', 'background_check', 'final_approval']
    status: Literal['pending', 'approved', 'rejected']
    assigned_to: Optional[str] = None
    priority: Literal['low', 'medium', 'high'] = 'medium'
    due_date: Optional[datetime] = None
    comments: Optional[str] = Field(None, max_length=500)
    rejection_reason: Optional[str] = Field(None, max_length=200)
    created_at: datetime
    updated_at: datetime

class ApprovalApprove(BaseModel):
    comments: Optional[str] = Field(None, max_length=500)

class ApprovalReject(BaseModel):
    rejection_reason: str = Field(..., max_length=200)
    comments: Optional[str] = Field(None, max_length=500)

# Asset schemas
class AssetBase(BaseModel):
    name: str = Field(..., max_length=200)
    asset_type: Literal['hardware', 'software', 'physical']
    serial_number: str = Field(..., max_length=100)
    model: Optional[str] = Field(None, max_length=100)
    manufacturer: Optional[str] = Field(None, max_length=100)
    purchase_date: Optional[date] = None
    purchase_cost: Optional[float] = Field(None, ge=0)
    location: Optional[str] = Field(None, max_length=150)

class AssetCreate(AssetBase):
    pass

class AssetUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    model: Optional[str] = Field(None, max_length=100)
    manufacturer: Optional[str] = Field(None, max_length=100)
    purchase_date: Optional[date] = None
    purchase_cost: Optional[float] = Field(None, ge=0)
    location: Optional[str] = Field(None, max_length=150)
    status: Optional[Literal['available', 'allocated', 'maintenance', 'decommissioned']] = None

class AssetResponse(AssetBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal['available', 'allocated', 'maintenance', 'decommissioned']
    assigned_to: Optional[str] = None
    allocation_date: Optional[datetime] = None
    allocation_notes: Optional[str] = Field(None, max_length=300)
    created_at: datetime
    updated_at: datetime

class AssetAllocate(BaseModel):
    candidate_id: str
    notes: Optional[str] = Field(None, max_length=300)

# Pagination response schemas
class CandidateListResponse(BaseModel):
    items: List[CandidateResponse]
    total: int
    page: int
    page_size: int

class DocumentListResponse(BaseModel):
    items: List[DocumentResponse]
    total: int
    page: int
    page_size: int

class ApprovalListResponse(BaseModel):
    items: List[ApprovalResponse]
    total: int
    page: int
    page_size: int

class AssetListResponse(BaseModel):
    items: List[AssetResponse]
    total: int
    page: int
    page_size: int

# Error schemas
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None