from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime

# Student schemas
class StudentBase(BaseModel):
    email: str = Field(max_length=255)
    full_name: str = Field(max_length=100)
    institution: str = Field(max_length=200)
    student_id: str = Field(max_length=50)

class StudentCreate(StudentBase):
    password: str = Field(min_length=8, max_length=128)

class StudentResponse(StudentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal['pending', 'verified', 'approved', 'rejected']
    email_verified_at: Optional[datetime] = None
    reviewed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

class StudentDetailResponse(StudentResponse):
    rejection_reason: Optional[str] = None
    admin_notes: Optional[str] = None
    audit_logs: List['AuditLogResponse'] = []

# Verification schemas
class EmailVerificationRequest(BaseModel):
    token: str = Field(min_length=32, max_length=32)

class ResendVerificationResponse(BaseModel):
    message: str

# Admin action schemas
class StudentApprovalRequest(BaseModel):
    admin_notes: str = Field(max_length=1000)

class StudentRejectionRequest(BaseModel):
    rejection_reason: str = Field(max_length=500)
    admin_notes: str = Field(max_length=1000)

# Audit log schema
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    action: str
    timestamp: datetime
    admin_id: Optional[str] = None
    ip_address: str
    details: Optional[dict[str, Any]] = None

# Paginated response schema
class StudentListResponse(BaseModel):
    data: List[StudentResponse]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    total_pages: int = Field(ge=0)

# Dashboard stats schema
class DashboardStatsResponse(BaseModel):
    total_registrations: int = Field(ge=0)
    pending_review: int = Field(ge=0)
    verified_students: int = Field(ge=0)
    approved_students: int = Field(ge=0)
    rejected_students: int = Field(ge=0)
    recent_registrations: int = Field(ge=0)

# Institution schema
class InstitutionResponse(BaseModel):
    name: str
    code: str

# Error response schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Health check schema
class HealthResponse(BaseModel):
    status: str